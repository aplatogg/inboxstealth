// src/email-handler.js — Cloudflare Email Routing handler & MIME ingestion pipeline
import { parseEmail } from "./mime.js";
import { sha256Hex } from "./auth.js";
import { fireWebhook } from "./routes/webhooks.js";
import { pushTelegramForEmail } from "./routes/outbound.js";
import { autoRegisterMatrixFromEmail, extractOtpServer } from "./routes/inbox.js";
import {
  now, ttlSeconds, maxMailBytes, rawKeepBytes, clipBody,
  getDomain, inboxRow, inboxRowOrRestoreFromMatrix, store, filePut, streamToBytes
} from "./utils.js";

export function classifyEmail(parsed, hasOtp = false) {
  const hdr = (parsed && parsed.headers) || {};
  const auth = String(hdr.authResults || "").toLowerCase();
  const listUnsub = String(hdr.listUnsub || "").trim();
  const prec = String(hdr.precedence || "").toLowerCase();
  const spamFlag = String(hdr.spamFlag || "").trim().toLowerCase();
  const spamNum = parseFloat(String(hdr.spamScore || ""));
  const subj = String((parsed && parsed.subject) || "");

  let spamScore = 0;
  if (/\bspf=(fail|softfail)\b/.test(auth)) spamScore += 3;
  if (/\bdkim=fail\b/.test(auth)) spamScore += 2;
  if (/\bdmarc=fail\b/.test(auth)) spamScore += 3;
  if (spamFlag === "yes" || spamFlag === "true") spamScore += 5;
  if (Number.isFinite(spamNum) && spamNum >= 5) spamScore += 4;
  if (/\b(viagra|casino|lottery|crypto\s+giveaway|urgent\s+wire|million\s+dollars)\b/i.test(subj)) spamScore += 4;
  if (spamScore > 10) spamScore = 10;

  const primaryRe = /\b(verify|verifikasi|code|kode|otp|reset|password|sandi|sign[\s-]?in|log[\s-]?in|magic\s*link|security|keamanan|alert|invoice|receipt|tagihan|pembayaran|confirm|konfirmasi|activate|aktivasi|2fa)\b/i;
  const promoRe = /\b(newsletter|promo|promosi|diskon|discount|sale|%\s*off|digest|weekly|offer|webinar|unsubscribe|berhenti\s+berlangganan)\b/i;
  const promoSignal = Boolean(listUnsub) || /\b(bulk|list|junk)\b/.test(prec) || promoRe.test(subj);

  if (spamScore >= 5) return { category: "spam", spam_score: spamScore };
  if (hasOtp || primaryRe.test(subj)) return { category: "primary", spam_score: spamScore };
  if (promoSignal) return { category: "promo", spam_score: spamScore };
  return { category: "primary", spam_score: spamScore };
}

function bytesToBinaryString(bytes) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunks = [];
  for (let i = 0; i < u.length; i += 8192) {
    chunks.push(String.fromCharCode(...u.subarray(i, i + 8192)));
  }
  return chunks.join("");
}

export async function ingest(env, to, bytes, preloadedBox = null) {
  const box = preloadedBox || await inboxRow(env, to);
  if (!box) return null;
  const t = now();
  if (box.expires_at <= t && !box.pinned) return null;

  const raw = bytesToBinaryString(bytes);
  const parsed = parseEmail(raw);
  parsed.to = to;
  const boundedAttachments = parsed.attachments.slice(0, 20);

  const msgId = parsed.messageId ? await sha256Hex(parsed.messageId) : crypto.randomUUID();

  const existingMsg = await env.DB.prepare(`SELECT id FROM messages WHERE inbox = ?1 AND id = ?2`).bind(to, msgId).first();
  if (existingMsg) return msgId;

  let rawKey = null;
  if (store(env) && bytes.length <= rawKeepBytes(env)) {
    rawKey = `raw/${to}/${msgId}.eml`;
    await filePut(env, rawKey, bytes, "message/rfc822");
  }

  const detectedOtp = extractOtpServer(parsed.subject, parsed.text, parsed.html);
  const { category, spam_score } = classifyEmail(parsed, Boolean(detectedOtp));
  const rawSubj = parsed.subject || "(no subject)";
  const finalSubj = parsed.headers?.injected && !/^\[Injected\]\s/i.test(rawSubj)
    ? `[Injected] ${rawSubj}`
    : rawSubj;
  const exp = box.expires_at && box.expires_at > t ? box.expires_at : t + ttlSeconds(env) * 1000;
  const ins = await env.DB.prepare(
    `INSERT OR IGNORE INTO messages
       (id, inbox, from_addr, from_name, to_addr, subject, text_body, html_body,
        raw_size, received_at, expires_at, raw_key, attach_count, category, spam_score)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)`
  ).bind(
    msgId, to, parsed.from?.address || null, parsed.from?.name || null,
    to, finalSubj, clipBody(parsed.text) || null, clipBody(parsed.html) || null,
    bytes.length, t, exp, rawKey, boundedAttachments.length, category, spam_score
  ).run();
  if (ins && ins.meta && ins.meta.changes === 0) return msgId;

  await env.DB.prepare(
    `INSERT OR IGNORE INTO inbox_log (inbox, domain, peer, peer_name, subject, message_id, first_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7)`
  ).bind(to, to.split("@")[1] || null, parsed.from?.address || null, parsed.from?.name || null,
    finalSubj, msgId, t).run();

  for (const a of boundedAttachments) {
    const attId = crypto.randomUUID();
    const key = `att/${to}/${msgId}/${attId}`;
    if (store(env)) {
      await filePut(env, key, a.bytes, a.mime);
      await env.DB.prepare(
        `INSERT INTO attachments (id, message_id, inbox, filename, mime, size, r2_key, created_at, expires_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`
      ).bind(attId, msgId, to, a.filename.slice(0, 180), a.mime, a.bytes.length, key, t, exp).run();
    }
  }
  if (box.user_id && category !== "spam") {
    try {
      await autoRegisterMatrixFromEmail(
        env,
        box.user_id,
        to,
        parsed.from?.address || null,
        parsed.from?.name || null,
        finalSubj,
        t
      );
    } catch {}
  }
  await fireWebhook(env, to, {
    id: msgId,
    from: parsed.from?.address || null,
    subject: finalSubj,
    received_at: t,
    attachments: boundedAttachments.length,
  });
  await pushTelegramForEmail(env, box.user_id, {
    to,
    from: parsed.from?.address || null,
    subject: finalSubj,
    otp: detectedOtp || null,
    preview: clipBody(parsed.text) || "",
    category,
  });
  return msgId;
}

export async function handleEmail(message, env) {
  const to = (message.to || "").trim().toLowerCase();
  if (!to.includes("@")) return;
  const row = await getDomain(env, to.split("@")[1]);
  if (!row || !row.is_active) return;
  const box = await inboxRowOrRestoreFromMatrix(env, to);
  if (!box || (box.expires_at <= now() && !box.pinned)) return;
  const maxBytes = maxMailBytes(env);
  const bytes = await streamToBytes(message.raw, maxBytes + 1);
  if (bytes.length > maxBytes) return;
  await ingest(env, to, bytes, box);
}
