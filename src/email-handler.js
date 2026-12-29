// src/email-handler.js — Cloudflare Email Routing handler & MIME ingestion pipeline
import { parseEmail } from "./mime.js";
import { sha256Hex } from "./auth.js";
import { fireWebhook } from "./routes/webhooks.js";
import { pushTelegramForEmail } from "./routes/outbound.js";
import { autoRegisterMatrixFromEmail, extractOtpServer } from "./routes/inbox.js";
import {
  now, num, hitRate, ttlSeconds, maxMailBytes, rawKeepBytes, clipBody,
  getDomain, inboxRow, inboxRowOrRestoreFromMatrix, store, filePut, deleteFilesBatched, streamToBytes
} from "./utils.js";

export const maxInboundPerHour = (env) => num(env, "MAX_INBOUND_PER_HOUR", 200);
export const maxInboundPerSenderDomain = (env) => num(env, "MAX_INBOUND_PER_SENDER_DOMAIN", 25);
export const maxInboundOtpPerHour = (env) => num(env, "MAX_INBOUND_OTP_PER_HOUR", 100);
export const maxInboundOtpPerSenderDomain = (env) => num(env, "MAX_INBOUND_OTP_PER_SENDER_DOMAIN", 25);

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
  if (/\b(yes|true)\b/.test(spamFlag)) spamScore += 5;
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

const TWO_LABEL_TLDS = new Set([
  "co.uk", "org.uk", "ac.uk", "co.id", "or.id", "ac.id", "go.id", "my.id", "web.id",
  "com.au", "net.au", "org.au", "com.br", "co.jp", "ne.jp", "or.jp", "com.sg",
  "com.my", "co.kr", "com.tw", "com.hk", "co.in", "co.nz", "co.za",
  "eu.cc", "loc.cc", "us.to", "uk.to"
]);

export function registrableDomain(host) {
  const h = String(host || "").trim().toLowerCase().replace(/\.$/, "");
  if (!h || h === "unknown") return "unknown";
  const parts = h.split(".").filter(Boolean);
  if (parts.length <= 2) return h;
  const last2 = parts.slice(-2).join(".");
  if (TWO_LABEL_TLDS.has(last2) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return last2;
}

function bytesToBinaryString(bytes) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunks = [];
  for (let i = 0; i < u.length; i += 8192) {
    chunks.push(String.fromCharCode(...u.subarray(i, i + 8192)));
  }
  return chunks.join("");
}

export async function ingest(env, to, bytes, preloadedBox = null, options = {}) {
  const box = preloadedBox || await inboxRow(env, to);
  if (!box) return null;
  const t = now();
  if (box.expires_at <= t && !box.pinned) return null;

  const raw = bytesToBinaryString(bytes);
  const parsed = parseEmail(raw);
  parsed.to = to;
  const boundedAttachments = parsed.attachments.slice(0, 20);

  const msgId = parsed.messageId
    ? await sha256Hex([
        parsed.messageId,
        parsed.from?.address || "",
        parsed.subject || "",
        (parsed.text || "").slice(0, 4096),
        (parsed.html || "").slice(0, 4096),
      ].join("\0"))
    : crypto.randomUUID();

  const existingMsg = await env.DB.prepare(`SELECT id FROM messages WHERE inbox = ?1 AND id = ?2`).bind(to, msgId).first();
  if (existingMsg) return msgId;

  const detectedOtp = extractOtpServer(parsed.subject, parsed.text, parsed.html);
  const { category, spam_score } = classifyEmail(parsed, Boolean(detectedOtp));

  if (!options?.injected && !options?.skipRateLimit) {
    const senderAddr = String(options?.envelopeFrom || parsed.from?.address || "").trim().toLowerCase();
    const rawSenderDomain = senderAddr.includes("@") ? (senderAddr.split("@")[1] || "unknown") : "unknown";
    const senderDomain = rawSenderDomain === "unknown" ? "unknown" : registrableDomain(rawSenderDomain);
    if (detectedOtp && category !== "spam") {
      const otpDomRl = await hitRate(env, `inb-otp-dom|${to}|${senderDomain}`, maxInboundOtpPerSenderDomain(env), 3600_000);
      if (!otpDomRl.ok) {
        if (typeof options?.onRateLimited === "function") options.onRateLimited("otp_sender_domain_rate_limited");
        return null;
      }
      const otpRl = await hitRate(env, `inb-otp|${to}`, maxInboundOtpPerHour(env), 3600_000);
      if (!otpRl.ok) {
        if (box.pinned) {
          if (typeof options?.onRateLimited === "function") options.onRateLimited("otp_inbox_rate_limited");
          return null;
        }
        const evictCap = await hitRate(env, `inb-otp-evict|${to}`, 20, 3600_000);
        if (!evictCap.ok) {
          if (typeof options?.onRateLimited === "function") options.onRateLimited("otp_inbox_rate_limited");
          return null;
        }
        const evict = await env.DB.prepare(
          `SELECT id, raw_key FROM messages
            WHERE inbox = ?1 AND category = 'spam'
            ORDER BY received_at ASC
            LIMIT 1`
        ).bind(to).first();
        if (evict) {
          if (store(env)) {
            const { results: evAtts } = await env.DB.prepare(
              `SELECT r2_key FROM attachments WHERE message_id = ?1 AND inbox = ?2`
            ).bind(evict.id, to).all().catch(() => ({ results: [] }));
            const evKeys = [evict.raw_key, ...(evAtts || []).map((a) => a.r2_key)].filter(Boolean);
            if (evKeys.length) await deleteFilesBatched(env, evKeys).catch(() => {});
          }
          await env.DB.prepare(`DELETE FROM attachments WHERE message_id = ?1 AND inbox = ?2`).bind(evict.id, to).run().catch(() => {});
          await env.DB.prepare(`DELETE FROM messages WHERE id = ?1 AND inbox = ?2`).bind(evict.id, to).run();
        } else {
          if (typeof options?.onRateLimited === "function") options.onRateLimited("otp_inbox_rate_limited");
          return null;
        }
      }
    } else {
      const domRl = await hitRate(env, `inb-dom|${to}|${senderDomain}`, maxInboundPerSenderDomain(env), 3600_000);
      if (!domRl.ok) {
        if (typeof options?.onRateLimited === "function") options.onRateLimited("sender_domain_rate_limited");
        return null;
      }
      const rl = await hitRate(env, `inb|${to}`, maxInboundPerHour(env), 3600_000);
      if (!rl.ok) {
        if (typeof options?.onRateLimited === "function") options.onRateLimited("inbox_rate_limited");
        return null;
      }
    }
  }

  const canStoreRaw = Boolean(store(env) && bytes.length <= rawKeepBytes(env));
  let rawKey = canStoreRaw ? `raw/${to}/${msgId}.eml` : null;
  if (rawKey) {
    try {
      await filePut(env, rawKey, bytes, "message/rfc822");
    } catch (e) {
      console.warn("raw eml put failed:", e?.message || e);
      rawKey = null;
    }
  }

  const uploadedAtts = [];
  if (store(env)) {
    for (const a of boundedAttachments) {
      const attId = crypto.randomUUID();
      const key = `att/${to}/${msgId}/${attId}`;
      try {
        await filePut(env, key, a.bytes, a.mime);
        uploadedAtts.push({
          attId,
          filename: a.filename.slice(0, 180),
          mime: a.mime,
          size: a.bytes.length,
          key,
        });
      } catch (e) {
        console.warn("attachment put failed:", e?.message || e);
      }
    }
  }

  const rawSubj = parsed.subject || "(no subject)";
  const isInjected = Boolean(options?.injected);
  const finalSubj = isInjected && !/^\[Injected\]\s/i.test(rawSubj)
    ? `[Injected] ${rawSubj}`
    : rawSubj;
  const exp = box.expires_at && box.expires_at > t ? box.expires_at : t + ttlSeconds(env) * 1000;
  const ins = await env.DB.prepare(
    `INSERT OR IGNORE INTO messages
       (id, inbox, from_addr, from_name, to_addr, subject, text_body, html_body,
        raw_size, received_at, expires_at, raw_key, attach_count, category, spam_score, rfc_message_id)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)`
  ).bind(
    msgId, to, parsed.from?.address || null, parsed.from?.name || null,
    to, finalSubj, clipBody(parsed.text) || null, clipBody(parsed.html) || null,
    bytes.length, t, exp, rawKey, uploadedAtts.length, category, spam_score, parsed.messageId || null
  ).run();
  if (ins && ins.meta && ins.meta.changes === 0) {
    if (store(env) && uploadedAtts.length) {
      await deleteFilesBatched(env, uploadedAtts.map((a) => a.key)).catch(() => {});
    }
    return msgId;
  }

  try {
    for (const a of uploadedAtts) {
      await env.DB.prepare(
        `INSERT INTO attachments (id, message_id, inbox, filename, mime, size, r2_key, created_at, expires_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`
      ).bind(a.attId, msgId, to, a.filename, a.mime, a.size, a.key, t, exp).run();
    }
  } catch (attDbErr) {
    const orphanKvKeys = [rawKey, ...uploadedAtts.map((a) => a.key)].filter(Boolean);
    if (store(env) && orphanKvKeys.length) {
      await deleteFilesBatched(env, orphanKvKeys).catch(() => {});
    }
    await env.DB.prepare(`DELETE FROM attachments WHERE message_id = ?1 AND inbox = ?2`).bind(msgId, to).run().catch(() => {});
    await env.DB.prepare(`DELETE FROM messages WHERE inbox = ?1 AND id = ?2`).bind(to, msgId).run().catch(() => {});
    throw attDbErr;
  }

  await env.DB.prepare(`UPDATE inboxes SET last_seen = ?2 WHERE address = ?1`).bind(to, t).run().catch(() => {});

  try {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO inbox_log (inbox, domain, peer, peer_name, subject, message_id, first_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7)`
    ).bind(to, to.split("@")[1] || null, parsed.from?.address || null, parsed.from?.name || null,
      finalSubj, msgId, t).run();
  } catch (e) {
    console.warn("inbox_log insert failed:", e?.message || e);
  }

  const savedAtts = uploadedAtts.length;
  if (box.user_id && category !== "spam") {
    if (!isInjected) {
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
  }
  if (!isInjected) {
    const notifyWork = Promise.allSettled([
      fireWebhook(env, to, {
        id: msgId,
        from: parsed.from?.address || null,
        subject: finalSubj,
        received_at: t,
        attachments: savedAtts,
      }),
      pushTelegramForEmail(env, box.user_id, {
        to,
        from: parsed.from?.address || null,
        subject: finalSubj,
        otp: detectedOtp || null,
        preview: clipBody(parsed.text) || "",
        category,
      }),
    ]);
    if (options?.ctx && typeof options.ctx.waitUntil === "function") {
      options.ctx.waitUntil(notifyWork);
    } else {
      await notifyWork;
    }
  }
  return msgId;
}

export async function handleEmail(message, env, ctx = null) {
  const to = (message.to || "").trim().toLowerCase();
  if (!to.includes("@")) return;
  const row = await getDomain(env, to.split("@")[1]);
  if (!row || !row.is_active) return;
  const box = await inboxRowOrRestoreFromMatrix(env, to);
  if (!box || (box.expires_at <= now() && !box.pinned)) return;
  if (box.user_id) {
    const ownerRow = await env.DB.prepare(`SELECT status FROM users WHERE id = ?1`).bind(box.user_id).first();
    if (ownerRow && ownerRow.status !== "approved") return;
  }
  const maxBytes = maxMailBytes(env);
  const bytes = await streamToBytes(message.raw, maxBytes);
  if (!bytes || bytes.length > maxBytes) return;
  await ingest(env, to, bytes, box, {
    ctx,
    envelopeFrom: message.from || "",
    onRateLimited: (reason) => {
      if (typeof message.setReject === "function") {
        message.setReject(`Rate limit exceeded (${reason})`);
      }
    },
  });
}
