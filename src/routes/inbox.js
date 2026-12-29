// src/routes/inbox.js — Inbox, messages, attachments, API keys, SSE events, and AccountMatrix routes
import { randomToken, sha256Hex } from "../auth.js";
import { stripHtmlLinear } from "../mime.js";
import { totpAt, b32decode } from "../totp.js";
import { handleWebhookRoutes } from "./webhooks.js";
import { generatePersona, localPartFromPersona, parsePersonaJson, generateFixedPassword } from "../persona.js";
import {
  now, isStaff, rank, TTL_ROLE, TTL_MAX, TTL_MAX_ROLE, TTL_MIN, ttlFor,
  json, randLocal, digits, validLocal, normalizeLocal, ipOf, normalizeClientIpBucket,
  zipStore, csvCell, paramsFor, isReservedLocal, hitRate, audit,
  listDomains, getDomain, resolveDomain, inboxRow, tombstoneRow, purgeInboxContents, deleteFilesBatched,
  ensureInbox, inboxRowOrRestoreFromMatrix, canSee, listMessages, getMessage,
  quotaCheck, MEMBER_QUOTA_PER_DOMAIN, store, fileGet, fileDel, safeAttachmentMime,
  isVaultConfigured, encryptVaultField, decryptVaultField, readJsonObject, decodePathParam
} from "../utils.js";

/* ---------------- SSE ---------------- */
export async function handleEvents(request, env, url, user) {
  const rl = await hitRate(env, "sse|" + normalizeClientIpBucket(ipOf(request)), 180, 5 * 60_000, user);
  if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
  const address = (url.searchParams.get("address") || "").toLowerCase();
  const isAll = address === "__all__";
  let box = null;
  if (!isAll) {
    box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box || (box.expires_at <= now() && !box.pinned)) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
  }

  const encoder = new TextEncoder();
  let closed = false;
  let timer = null;
  let ctrl = null;
  const finish = () => {
    if (closed) return;
    closed = true;
    if (timer) clearInterval(timer);
    try { ctrl?.close(); } catch {}
  };
  const stream = new ReadableStream({
    start(controller) {
      ctrl = controller;
      let ticks = 0;
      const send = (obj) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)); } catch { finish(); }
      };
      send({ type: "open", address });

      const isPinned = box && box.pinned === 1;
      const boxOwnerId = box ? box.user_id : null;
      let prevSig = "";
      timer = setInterval(async () => {
        ticks++;
        try {
          let stmt;
          if (isAll) {
            const t = Date.now();
            stmt = env.DB.prepare(
              `SELECT m.id, m.inbox, m.received_at
                 FROM messages m
                 JOIN inboxes i ON i.address = m.inbox
                WHERE i.user_id = ?1
                  AND (i.expires_at > ?2 OR i.pinned = 1)
                  AND (m.expires_at > ?2 OR i.pinned = 1)
                ORDER BY m.received_at DESC LIMIT 300`
            ).bind(user.id, t);
          } else if (boxOwnerId) {
            stmt = isPinned
              ? env.DB.prepare(
                  `SELECT m.id, m.received_at FROM messages m JOIN inboxes i ON i.address = m.inbox
                    WHERE m.inbox = ?1 AND i.user_id = ?2 ORDER BY m.received_at DESC LIMIT 200`
                ).bind(address, boxOwnerId)
              : env.DB.prepare(
                  `SELECT m.id, m.received_at FROM messages m JOIN inboxes i ON i.address = m.inbox
                    WHERE m.inbox = ?1 AND i.user_id = ?2 AND (m.expires_at > ?3 OR i.pinned = 1)
                    ORDER BY m.received_at DESC LIMIT 200`
                ).bind(address, boxOwnerId, Date.now());
          } else {
            stmt = isPinned
              ? env.DB.prepare(`SELECT id, received_at FROM messages WHERE inbox = ?1 ORDER BY received_at DESC LIMIT 200`).bind(address)
              : env.DB.prepare(`SELECT id, received_at FROM messages WHERE inbox = ?1 AND expires_at > ?2 ORDER BY received_at DESC LIMIT 200`).bind(address, Date.now());
          }
          const { results } = await stmt.all();
          const rows = results || [];
          const latest = rows[0] || null;
          const sig = `${rows.length}:${rows.slice(0, 5).map((r) => `${r.inbox || address}\0${r.id}`).join(",")}`;
          if (sig !== prevSig) {
            prevSig = sig;
            send({ type: "state", count: rows.length, latest });
          } else {
            send({ type: "ping" });
          }
        } catch {
          send({ type: "ping" });
        }
        if (ticks >= 6) finish();
      }, 3000);

      request.signal?.addEventListener?.("abort", finish);
    },
    cancel() {
      finish();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
      "connection": "keep-alive",
    },
  });
}

/* ---------------- AccountMatrix helpers & router ---------------- */
export function parseTotpSecretInput(raw) {
  if (!raw) return null;
  let str = String(raw).trim();
  if (/^otpauth:\/\//i.test(str)) {
    try {
      const u = new URL(str);
      str = u.searchParams.get("secret") || "";
    } catch {
      const m = str.match(/[?&]secret=([A-Za-z2-7=\s-]+)/i);
      str = m ? m[1] : "";
    }
  }
  const clean = str.toUpperCase().replace(/[\s-]+/g, "").replace(/=+$/, "");
  if (!/^[A-Z2-7]{16,128}$/.test(clean) || b32decode(clean).length === 0) return null;
  return clean;
}

export function generateStrongPassword(len = 18) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const nums  = "23456789";
  const syms  = "!@#$%^&*_-+=";
  const all   = upper + lower + nums + syms;
  const rnd   = new Uint32Array(len + 4);
  crypto.getRandomValues(rnd);
  const chars = [
    upper[rnd[0] % upper.length],
    lower[rnd[1] % lower.length],
    nums[rnd[2] % nums.length],
    syms[rnd[3] % syms.length],
  ];
  for (let i = 4; i < len; i++) {
    chars.push(all[rnd[i] % all.length]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd[i] % (i + 1);
    const tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
  }
  return chars.join("");
}

export function cleanHtmlToPlainText(html) {
  return stripHtmlLinear(html);
}

export function extractOtpServer(subject, textBody, htmlBody) {
  const subj = String(subject || "").trim();
  const cleanHtml = htmlBody ? cleanHtmlToPlainText(htmlBody) : "";
  const rawTxt = String(textBody || "");
  const cssPolluted = /@font-face|\bbox-sizing\s*:|mso-table-lspace|\bmargin\s*:\s*0/i.test(rawTxt);
  const body = ((cssPolluted && cleanHtml) ? cleanHtml : (rawTxt || cleanHtml))
    .replace(/#[0-9a-fA-F]{3,8}\b/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .slice(0, 12000);
  const combined = `${subj} \n ${body}`;
  const hasCtx = /\b(otp|kode|code|pin|verifikasi|verification|verify|passcode|token|authenticat|masuk|login|sign[\s-]?in|confirm|konfirmasi|sandi|password|security|aktivasi|activate)\b/i.test(combined);
  if (!hasCtx) return null;

  const explicitRe = /\b(?:kode\s*(?:otp|verifikasi|keamanan|akses)?|verification\s*code|security\s*code|confirmation\s*code|login\s*code|sign[-\s]?in\s*code|passcode|one[-\s]?time\s*(?:password|code)|otp|pin|code|kode)\b[^0-9A-Za-z\n]{0,32}(?:G-)?\b(\d{4,8}|[A-Z0-9]{6,8})\b/gi;
  let m;
  while ((m = explicitRe.exec(combined)) !== null) {
    const cand = m[1];
    if (/^\d{4,8}$/.test(cand)) {
      const n = Number(cand);
      if (cand.length === 4 && n >= 1990 && n <= 2035) continue;
      return cand;
    }
    if (/^(?=.*\d)[A-Z0-9]{6,8}$/.test(cand)) return cand;
  }

  const beforeRe = /\b(\d{4,8})\b[^0-9A-Za-z\n]{0,24}\b(?:adalah\s+kode|is\s+your\s+(?:verification|security|login|sign[-\s]?in|confirmation|one-time|temporary)?\s*(?:code|otp|pin))\b/i.exec(combined);
  if (beforeRe) return beforeRe[1];

  const sixSubj = /\b(\d{6})\b/.exec(subj);
  if (sixSubj && !/^(19\d\d|20[2-3]\d|000000)$/.test(sixSubj[1])) return sixSubj[1];
  const sixRe = /\b([0-9]{6})\b/g;
  while ((m = sixRe.exec(body)) !== null) {
    const c = m[1];
    if (!/^(19\d\d|20[2-3]\d|000000)$/.test(c)) return c;
  }
  return null;
}

export function extractMagicLinkServer(subject, textBody, htmlBody, hasExtractedOtp = false) {
  const subj = String(subject || "");
  if (hasExtractedOtp && /\b(verification\s+code|sign[-\s]?in\s+code|login\s+code|kode\s+otp|is\s+your\s+verification\s+code)\b/i.test(subj)) {
    return null;
  }

  const skipHostRe = /^(click|links?|trk|track|metrics|pixel|open|ablink|email\.mg|url\d+)\.|mandrillapp\.com|sendgrid\.net|list-manage\.com|customeriomail\.com|braze\.com|aklamio\.com/i;
  const skipUrlRe = /\.(png|jpe?g|gif|svg|webp|css|js|woff2?|ttf|eot|ico|pdf)(\?|$)|unsubscribe|berhenti|privacy|privasi|terms|ketentuan|help\.|support\.|status\.|preferences|manage|billing|invoice|mailto:|w3\.org|schema\.org|schemas\.microsoft|facebook\.com|twitter\.com|x\.com|instagram\.com|linkedin\.com|youtube\.com|tiktok\.com|fonts\.googleapis|fonts\.gstatic/i;
  const tokenQueryRe = /([?&](token|code|key|ticket|magic|verify|confirmation|confirmation_token|access_token|auth|state)=|\/verify\/|\/confirm\/|\/activate\/|\/magic[-_]?link|\/auth\/callback|\/reset[-_]?password)/i;
  const labelActionRe = /\b(verify|verifikasi|confirm|konfirmasi|activate|aktivasi|magic\s*link|secure\s*link|sign\s*in\s*to|log\s*in\s*to|masuk\s*ke|reset\s*password|accept\s*invite|complete\s*registration)\b/i;

  const candidates = [];

  if (htmlBody) {
    const htmlStr = String(htmlBody).slice(0, 200000);
    const htmlLower = htmlStr.toLowerCase();
    let pos = 0;
    let anchorCount = 0;
    while (pos < htmlStr.length && anchorCount < 200) {
      const start = htmlLower.indexOf("<a", pos);
      if (start === -1) break;
      const nextCh = htmlLower[start + 2] || "";
      if (nextCh !== ">" && nextCh !== " " && nextCh !== "\t" && nextCh !== "\r" && nextCh !== "\n") {
        pos = start + 2;
        continue;
      }
      const tagEnd = htmlStr.indexOf(">", start + 2);
      if (tagEnd === -1) break;
      const closeIdx = htmlLower.indexOf("</a>", tagEnd + 1);
      if (closeIdx === -1) break;
      anchorCount++;
      const openTag = htmlStr.slice(start, tagEnd + 1);
      const inner = htmlStr.slice(tagEnd + 1, closeIdx);
      pos = closeIdx + 4;

      const hrefM = /\bhref\s*=\s*(?:"([^"]{1,2048})"|'([^']{1,2048})')/i.exec(openTag);
      if (!hrefM) continue;
      const rawUrl = (hrefM[1] || hrefM[2] || "").replace(/&amp;/g, "&").trim();
      const label = cleanHtmlToPlainText(inner);
      if (!/^https?:\/\//i.test(rawUrl) || rawUrl.length < 22) continue;
      if (skipUrlRe.test(rawUrl) || skipUrlRe.test(label)) continue;
      let uObj;
      try { uObj = new URL(rawUrl); } catch { continue; }
      const host = uObj.hostname.toLowerCase();
      if (skipHostRe.test(host) && !tokenQueryRe.test(rawUrl)) continue;
      const pathAndQuery = (uObj.pathname || "") + (uObj.search || "");
      if (pathAndQuery.length <= 6) continue;

      let score = 0;
      if (tokenQueryRe.test(rawUrl)) score += 6;
      if (labelActionRe.test(label)) score += 5;
      if (/\b(secure\s+link|confirm\s+your\s+email|verify\s+your)\b/i.test(subj) && label.length > 2) score += 3;
      if (score >= 6) {
        candidates.push({ url: rawUrl, score });
      }
    }
  }

  if (!candidates.length && textBody) {
    const txtStr = String(textBody).slice(0, 100000);
    const uRe = /https?:\/\/[^\s"'<>)\]]+/gi;
    let m;
    let urlCount = 0;
    while ((m = uRe.exec(txtStr)) !== null && urlCount < 100) {
      urlCount++;
      const rawUrl = m[0].replace(/[.,;:'")\]>]+$/, "").replace(/&amp;/g, "&");
      if (rawUrl.length < 24 || skipUrlRe.test(rawUrl)) continue;
      let uObj;
      try { uObj = new URL(rawUrl); } catch { continue; }
      if (skipHostRe.test(uObj.hostname.toLowerCase()) && !tokenQueryRe.test(rawUrl)) continue;
      if (tokenQueryRe.test(rawUrl)) {
        candidates.push({ url: rawUrl, score: 6 });
      }
    }
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].url;
}

const MATRIX_SERVICE_RULES = [
  { re: /anthropic\.com|claude\.com|claude\.ai/i, name: "Claude (Anthropic)" },
  { re: /openai\.com|chatgpt\.com/i, name: "OpenAI" },
  { re: /mistral\.ai/i, name: "Mistral AI" },
  { re: /qwenlm\.ai|qwen\.ai|\bqwen\b/i, name: "Qwen AI" },
  { re: /orcarouter\.ai/i, name: "OrcaRouter" },
  { re: /zenmux\.ai/i, name: "ZenMux" },
  { re: /langdock\.com/i, name: "Langdock" },
  { re: /opper\.ai/i, name: "Opper" },
  { re: /experientiallabs\.ai/i, name: "Experiential Labs" },
  { re: /mlaiworld\.com|withmlai\.com|@ml\.ai\b|ml\s*ai\s*code/i, name: "ML AI Code" },
  { re: /awsapps\.com|signin\.aws|quick\.aws\.com|amazonaws\.com|amazon\.com|\baws\b/i, name: "AWS" },
  { re: /supabase\.(io|com)/i, name: "Supabase" },
  { re: /oxylabs\.(io|us)/i, name: "Oxylabs" },
  { re: /ionos\.com|\bionos\b/i, name: "IONOS" },
  { re: /bluehost\.com/i, name: "Bluehost" },
  { re: /namecheap\.com/i, name: "Namecheap" },
  { re: /godaddy\.com/i, name: "GoDaddy" },
  { re: /share-dns\.net|\bgname\b/i, name: "GNAME" },
  { re: /playstation\.com|account\.sony\.com|\bplaystation\b|\bsony\b/i, name: "Sony PlayStation" },
  { re: /viktor\.com/i, name: "Viktor" },
  { re: /capskip\.com/i, name: "CapSkip" },
  { re: /starz\.com/i, name: "STARZ" },
  { re: /umich\.edu/i, name: "UMICH EDU" },
  { re: /cursor\.(sh|com)/i, name: "Cursor" },
  { re: /github\.com/i, name: "GitHub" },
  { re: /steampowered\.com|valvesoftware\.com|\bsteam\b/i, name: "Steam" },
  { re: /vercel\.com/i, name: "Vercel" },
  { re: /cloudflare\.com/i, name: "Cloudflare" },
  { re: /discord\.com/i, name: "Discord" },
  { re: /digitalocean\.com/i, name: "DigitalOcean" },
  { re: /railway\.app/i, name: "Railway" },
  { re: /huggingface\.co/i, name: "Hugging Face" },
  { re: /replicate\.com/i, name: "Replicate" },
  { re: /google\.com/i, name: "Google" },
  { re: /microsoft\.com/i, name: "Microsoft" },
  { re: /netflix\.com/i, name: "Netflix" },
  { re: /spotify\.com/i, name: "Spotify" },
];

export function detectServiceFromEmail(fromAddr, fromName, subject) {
  const addr = String(fromAddr || "").trim().toLowerCase();
  const name = String(fromName || "").trim();
  const subj = String(subject || "").trim();
  const combined = `${addr} | ${name} | ${subj}`;
  for (const r of MATRIX_SERVICE_RULES) {
    if (r.re.test(combined)) return r.name;
  }
  const cleanText = (s) => String(s || "").replace(/<[^>]*>/g, "").replace(/[<>"'&`]/g, "").replace(/\s+/g, " ").trim();
  if (name) {
    const safeName = cleanText(name);
    const fromMatch = safeName.match(/\bfrom\s+([A-Za-z0-9 ._-]{2,36})$/i);
    if (fromMatch) {
      const m = cleanText(fromMatch[1]);
      if (m.length >= 2) return m;
    }
    const cleaned = cleanText(
      safeName.replace(/\b(customer\s+service|support|team|auth|notifications?|no-?reply|security|account|verify|mail)\b/gi, "")
    );
    if (cleaned.length >= 2 && cleaned.length <= 32 && !/^[A-Z][a-z]+\s+[A-Z][a-z]+$/.test(cleaned)) {
      return cleaned;
    }
  }
  if (addr.includes("@")) {
    const host = addr.split("@")[1]
      .replace(/^(mail|email|emails|notifications?|updates?|tm|auth|account|service|login|signin|app|txn-email|email\d+)\./gi, "")
      .replace(/^(mail|app|account)\./gi, "");
    const base = cleanText(host.split(".")[0] || "");
    if (base.length >= 2) {
      return base.charAt(0).toUpperCase() + base.slice(1);
    }
  }
  return null;
}

export function detectStatusFromSubjects(subjects) {
  const joined = (subjects || []).join(" \n ");
  if (/\b(deactivated|suspended|terminated|banned|disabled|blocked|account\s+closed)\b/i.test(joined)) {
    return "burned";
  }
  if (/\b(action\s+needed|response\s+required|unable\s+to\s+process|did\s+not\s+go\s+through|payment\s+failed)\b/i.test(joined)) {
    return "cooldown";
  }
  if (/\b(trial|still\s+meaning\s+to\s+try|bonus\s+credits|free\s+credits?)\b/i.test(joined)) {
    return "trial";
  }
  return "active";
}

export function isAutoDetectPlaceholder(svc) {
  const s = String(svc || "").trim().toLowerCase();
  return !s || s === "auto-detect" || s === "auto" || s.startsWith("auto-detect ");
}

export function matchServiceFuzzy(targetSvcRaw, detectedSvcRaw, fromAddr, fromName, subject) {
  const targetSvc = String(targetSvcRaw || "").trim().toLowerCase();
  if (!targetSvc || isAutoDetectPlaceholder(targetSvc)) return false;
  const det = String(detectedSvcRaw || "").trim().toLowerCase();
  if (det && (det === targetSvc || det.includes(targetSvc) || targetSvc.includes(det))) return true;
  const hay = `${fromAddr || ""} ${fromName || ""} ${subject || ""} ${det}`.toLowerCase();
  if (targetSvc.length >= 3 && hay.includes(targetSvc)) return true;
  const stopWords = new Set(["akun", "account", "utama", "baru", "test", "testing", "pro", "vip", "free", "trial", "bot", "web", "app", "ai"]);
  const tokens = targetSvc.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !stopWords.has(w));
  return tokens.some((tk) => hay.includes(tk));
}

function isAutoMatrixTag(tag) {
  return tag === "#Auto" || tag === "#Inbox" || /^#Alt-\d+$/i.test(String(tag || ""));
}

async function ensureInboxFixedPassword(env, address, storedValue = null) {
  const addr = String(address || "").toLowerCase();
  if (!addr) return null;
  const aad = `inbox:${addr}:fixed_password`;
  const isEnc = (v) => Boolean(v && (String(v).startsWith("enc:v1:") || String(v).startsWith("enc:v2:")));
  if (storedValue !== null && storedValue !== undefined && String(storedValue) !== "") {
    const plain = await decryptVaultField(env, storedValue, aad);
    if (plain) {
      if (!isEnc(storedValue) && isVaultConfigured(env)) {
        const enc = await encryptVaultField(env, plain, aad);
        if (enc) {
          await env.DB.prepare(`UPDATE inboxes SET fixed_password = ?2 WHERE address = ?1`).bind(addr, enc).run();
        }
      }
      return plain;
    }
    return null;
  }
  if (!isVaultConfigured(env)) return null;
  const pw = generateFixedPassword(14);
  const toStore = await encryptVaultField(env, pw, aad);
  if (!toStore) return null;
  const upd = await env.DB.prepare(
    `UPDATE inboxes SET fixed_password = ?2 WHERE address = ?1 AND (fixed_password IS NULL OR fixed_password = '')`
  ).bind(addr, toStore).run();
  if (upd && upd.meta && upd.meta.changes === 0) {
    const latest = await env.DB.prepare(`SELECT fixed_password FROM inboxes WHERE address = ?1`).bind(addr).first();
    if (latest && latest.fixed_password) {
      return await decryptVaultField(env, latest.fixed_password, aad);
    }
  }
  return pw;
}

export async function ensureMatrixForInbox(env, userId, address, note = null, nowMs = now(), fixedPassword = null) {
  if (!userId || !address) return;
  try {
    const existing = await env.DB.prepare(
      `SELECT id FROM matrix_accounts WHERE user_id = ?1 AND address = ?2 AND status != 'archived' LIMIT 1`
    ).bind(userId, address).first();
    if (existing) return;
    const cleanSvc = (note && String(note).trim()) ? String(note).trim().slice(0, 60) : "Auto-Detect";
    const localPart = address.split("@")[0] || "user";
    const username = localPart.replace(/[._-]/g, "");
    const seedPw = fixedPassword || generateStrongPassword(18);
    const encPw = isVaultConfigured(env) ? await encryptVaultField(env, seedPw, `matrix:${userId}:password`) : null;
    await env.DB.prepare(
      `INSERT INTO matrix_accounts
         (id, user_id, service, tag, address, username, password, totp_secret,
          api_key, recovery_codes, opsec_note, status, expires_at, created_at, updated_at)
       VALUES (?1,?2,?3,'#Inbox',?4,?5,?6,NULL,NULL,NULL,'Dibuat dari Inbox menyurat.me','active',NULL,?7,?7)`
    ).bind(crypto.randomUUID(), userId, cleanSvc, address, username, encPw, nowMs).run();
  } catch {}
}

export async function autoRegisterMatrixFromEmail(env, userId, inboxAddr, fromAddr, fromName, subject, receivedAt = now()) {
  if (!userId || !inboxAddr) return;
  const service = detectServiceFromEmail(fromAddr, fromName, subject);
  if (!service) return;
  const { results: addrRows } = await env.DB.prepare(
    `SELECT id, service, tag, status FROM matrix_accounts WHERE user_id = ?1 AND address = ?2`
  ).bind(userId, inboxAddr).all();
  const rows = addrRows || [];

  const detStatus = detectStatusFromSubjects([subject || ""]);

  const matched = rows.find((r) =>
    String(r.service || "").toLowerCase() === service.toLowerCase() ||
    matchServiceFuzzy(r.service, service, fromAddr, fromName, subject)
  );
  if (matched) {
    if (matched.status === "archived") return;
    // Never let incoming third-party emails mutate status of manually saved Matrix entries.
    if (matched.tag !== "#Auto") {
      await env.DB.prepare(`UPDATE matrix_accounts SET updated_at = ?2 WHERE id = ?1`)
        .bind(matched.id, receivedAt).run();
      return;
    }
    const nextStatus = detStatus === "burned" ? "burned" : (detStatus === "cooldown" && matched.status === "active" ? "cooldown" : matched.status);
    await env.DB.prepare(
      `UPDATE matrix_accounts SET status = ?2, updated_at = ?3 WHERE id = ?1`
    ).bind(matched.id, nextStatus, receivedAt).run();
    return;
  }

  const placeholder = rows.find((r) => r.status !== "archived" && isAutoMatrixTag(r.tag) && isAutoDetectPlaceholder(r.service));
  if (placeholder) {
    const nextStatus = detStatus === "burned" ? "burned" : (detStatus === "cooldown" && placeholder.status === "active" ? "cooldown" : placeholder.status);
    await env.DB.batch([
      env.DB.prepare(`UPDATE matrix_accounts SET service = ?2, status = ?3, updated_at = ?4 WHERE id = ?1`)
        .bind(placeholder.id, service, nextStatus, receivedAt),
      env.DB.prepare(`UPDATE inboxes SET note = ?2 WHERE address = ?1 AND (note IS NULL OR note = '' OR LOWER(note) LIKE 'auto-detect%')`)
        .bind(inboxAddr, service),
    ]);
    return;
  }

  const activeRows = rows.filter((r) => r.status !== "archived");
  if (activeRows.length === 1 && activeRows[0].tag !== "#Auto") {
    await env.DB.prepare(`UPDATE matrix_accounts SET updated_at = ?2 WHERE id = ?1`)
      .bind(activeRows[0].id, receivedAt).run();
    return;
  }

  const inboxAutoCount = rows.filter((r) => r.tag === "#Auto").length;
  if (inboxAutoCount >= 5) return;
  const totalAuto = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND tag = '#Auto'`
  ).bind(userId).first();
  if ((totalAuto ? totalAuto.n : 0) >= 25) return;

  const localPart = inboxAddr.split("@")[0] || "user";
  const username = localPart.replace(/[._-]/g, "");
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO matrix_accounts
         (id, user_id, service, tag, address, username, password, totp_secret,
          api_key, recovery_codes, opsec_note, status, expires_at, created_at, updated_at)
       VALUES (?1,?2,?3,'#Auto',?4,?5,NULL,NULL,NULL,NULL,'Auto-detected dari email masuk',?6,NULL,?7,?7)`
    ).bind(crypto.randomUUID(), userId, service, inboxAddr, username, detStatus, receivedAt),
    env.DB.prepare(`UPDATE inboxes SET note = ?2 WHERE address = ?1 AND (note IS NULL OR note = '')`)
      .bind(inboxAddr, service),
  ]);
}

export async function syncMatrixFromInboxes(env, userId, nowMs = now()) {
  const { results: msgs } = await env.DB.prepare(
    `SELECT m.inbox, m.from_addr, m.from_name, m.subject, m.received_at, i.note
       FROM messages m
       JOIN inboxes i ON i.address = m.inbox
      WHERE i.user_id = ?1
        AND COALESCE(m.category, 'primary') != 'spam'
        AND (m.expires_at > ?2 OR i.pinned = 1)
        AND COALESCE(m.subject, '') NOT LIKE '[Injected] %'
      ORDER BY m.received_at DESC LIMIT 1000`
  ).bind(userId, nowMs).all();

  const { results: existingRows } = await env.DB.prepare(
    `SELECT id, service, tag, address, status FROM matrix_accounts WHERE user_id = ?1`
  ).bind(userId).all();

  const existingList = existingRows || [];
  const existingSet = new Set(existingList.map((r) => `${r.address.toLowerCase()}||${(r.service || "").toLowerCase()}`));
  const byAddr = new Map();
  for (const r of existingList) {
    const a = r.address.toLowerCase();
    if (!byAddr.has(a)) byAddr.set(a, []);
    byAddr.get(a).push(r);
  }
  const groups = new Map();

  for (const m of (msgs || []).slice().reverse()) {
    const svc = detectServiceFromEmail(m.from_addr, m.from_name, m.subject);
    if (!svc) continue;
    const key = `${m.inbox.toLowerCase()}||${svc.toLowerCase()}`;
    if (!groups.has(key)) {
      groups.set(key, {
        address: m.inbox.toLowerCase(),
        service: svc,
        first_at: m.received_at || nowMs,
        last_at: m.received_at || nowMs,
        subjects: [],
        note: m.note || null,
      });
    }
    const g = groups.get(key);
    if (m.received_at && m.received_at > g.last_at) g.last_at = m.received_at;
    if (m.subject) g.subjects.push(m.subject);
  }

  const svcCounts = new Map();
  for (const r of existingList) {
    const k = (r.service || "").toLowerCase();
    svcCounts.set(k, (svcCounts.get(k) || 0) + 1);
  }
  const svcTotals = new Map();
  for (const g of groups.values()) {
    const k = g.service.toLowerCase();
    svcTotals.set(k, (svcTotals.get(k) || 0) + 1);
  }

  let totalAutoCount = existingList.filter((r) => r.tag === "#Auto" || /^#Alt-\d+$/i.test(String(r.tag || ""))).length;
  let added = 0;
  for (const [key, g] of groups.entries()) {
    if (existingSet.has(key)) continue;
    const addrRows = byAddr.get(g.address) || [];
    const placeholder = addrRows.find((r) => r.status !== "archived" && isAutoMatrixTag(r.tag) && isAutoDetectPlaceholder(r.service));
    if (placeholder) {
      placeholder.service = g.service;
      existingSet.add(key);
      await env.DB.prepare(`UPDATE matrix_accounts SET service = ?2, updated_at = ?3 WHERE id = ?1`)
        .bind(placeholder.id, g.service, g.last_at).run();
      continue;
    }
    const fuzzyMatch = addrRows.find((r) => matchServiceFuzzy(r.service, g.service, "", "", g.subjects.join(" ")));
    if (fuzzyMatch) continue;
    const activeManual = addrRows.filter((r) => r.status !== "archived" && !isAutoMatrixTag(r.tag));
    if (activeManual.length === 1 && addrRows.length === 1) continue;

    const addrAutoCount = addrRows.filter((r) => r.tag === "#Auto" || /^#Alt-\d+$/i.test(String(r.tag || ""))).length;
    if (addrAutoCount >= 5 || totalAutoCount >= 25) continue;

    existingSet.add(key);
    totalAutoCount++;
    const svcKey = g.service.toLowerCase();
    const nextIdx = (svcCounts.get(svcKey) || 0) + 1;
    svcCounts.set(svcKey, nextIdx);
    const totalForSvc = svcTotals.get(svcKey) || 1;
    const tag = totalForSvc > 1 ? `#Alt-${String(nextIdx).padStart(2, "0")}` : "#Auto";
    const status = detectStatusFromSubjects(g.subjects);
    const localPart = g.address.split("@")[0] || "user";
    const username = localPart.replace(/[._-]/g, "");

    await env.DB.prepare(
      `INSERT INTO matrix_accounts
         (id, user_id, service, tag, address, username, password, totp_secret,
          api_key, recovery_codes, opsec_note, status, expires_at, created_at, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,NULL,NULL,NULL,NULL,?7,?8,NULL,?9,?10)`
    ).bind(
      crypto.randomUUID(),
      userId,
      g.service,
      tag,
      g.address,
      username,
      g.note || "Auto-synced dari inbox menyurat.me",
      status,
      g.first_at,
      g.last_at
    ).run();
    byAddr.set(g.address, (byAddr.get(g.address) || []).concat([{ address: g.address, service: g.service, tag, status }]));
    added++;
  }

  const { results: activeBoxes } = await env.DB.prepare(
    `SELECT address, note, created_at, fixed_password FROM inboxes WHERE user_id = ?1 AND (expires_at > ?2 OR pinned = 1)`
  ).bind(userId, nowMs).all();
  for (const b of activeBoxes || []) {
    const addr = b.address.toLowerCase();
    if (byAddr.has(addr)) continue;
    const svc = (b.note && String(b.note).trim()) ? String(b.note).trim().slice(0, 60) : "Auto-Detect";
    const localPart = addr.split("@")[0] || "user";
    const username = localPart.replace(/[._-]/g, "");
    const t = b.created_at || nowMs;
    const fixedPw = await ensureInboxFixedPassword(env, addr, b.fixed_password);
    const seedPw = fixedPw || generateStrongPassword(18);
    const encPw = isVaultConfigured(env) ? await encryptVaultField(env, seedPw, `matrix:${userId}:password`) : null;
    await env.DB.prepare(
      `INSERT INTO matrix_accounts
         (id, user_id, service, tag, address, username, password, totp_secret,
          api_key, recovery_codes, opsec_note, status, expires_at, created_at, updated_at)
       VALUES (?1,?2,?3,'#Inbox',?4,?5,?6,NULL,NULL,NULL,'Auto-synced dari daftar alamat menyurat.me','active',NULL,?7,?7)`
    ).bind(crypto.randomUUID(), userId, svc, addr, username, encPw, t).run();
    byAddr.set(addr, [{ address: addr, service: svc, tag: "#Inbox", status: "active" }]);
    added++;
  }
  return added;
}

async function fetchInboxMessagesForMatrix(env, address, ownerUserId) {
  if (!ownerUserId) return [];
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.from_addr, m.from_name, m.subject, m.received_at,
            SUBSTR(COALESCE(m.text_body, ''), 1, 12000) AS text_body,
            SUBSTR(COALESCE(m.html_body, ''), 1, 65000) AS html_body
       FROM messages m
       JOIN inboxes i ON i.address = m.inbox
      WHERE m.inbox = ?1 AND i.user_id = ?2
        AND COALESCE(m.category, 'primary') != 'spam'
        AND (m.expires_at > ?3 OR i.pinned = 1)
      ORDER BY m.received_at DESC LIMIT 25`
  ).bind(address, ownerUserId, now()).all();
  return results || [];
}

async function enrichMatrixAccount(env, row, nowMs = now(), preloadedMsgs = null, peerServicesOnAddr = null, opts = {}) {
  const includeSecrets = Boolean(opts && opts.includeSecrets);
  // Decrypt sensitive vault fields (and auto-migrate legacy plaintext rows in D1 to AES-256-GCM only when VAULT_SECRET is configured)
  const uid = row.user_id || "";
  const isEncrypted = (v) => Boolean(v && (String(v).startsWith("enc:v1:") || String(v).startsWith("enc:v2:")));
  const needsEncryptMigration =
    isVaultConfigured(env) && (
      (row.password && !isEncrypted(row.password)) ||
      (row.totp_secret && !isEncrypted(row.totp_secret)) ||
      (row.api_key && !isEncrypted(row.api_key)) ||
      (row.recovery_codes && !isEncrypted(row.recovery_codes))
    );

  const [plainPassword, plainTotpSecret, plainApiKey, plainRecovery] = await Promise.all([
    decryptVaultField(env, row.password, `matrix:${uid}:password`),
    decryptVaultField(env, row.totp_secret, `matrix:${uid}:totp_secret`),
    decryptVaultField(env, row.api_key, `matrix:${uid}:api_key`),
    decryptVaultField(env, row.recovery_codes, `matrix:${uid}:recovery_codes`),
  ]);

  if (needsEncryptMigration) {
    try {
      const [ePw, eTotp, eKey, eRec] = await Promise.all([
        encryptVaultField(env, plainPassword, `matrix:${uid}:password`),
        encryptVaultField(env, plainTotpSecret, `matrix:${uid}:totp_secret`),
        encryptVaultField(env, plainApiKey, `matrix:${uid}:api_key`),
        encryptVaultField(env, plainRecovery, `matrix:${uid}:recovery_codes`),
      ]);
      const ok =
        (!plainPassword || isEncrypted(ePw)) &&
        (!plainTotpSecret || isEncrypted(eTotp)) &&
        (!plainApiKey || isEncrypted(eKey)) &&
        (!plainRecovery || isEncrypted(eRec));
      if (ok) {
        await env.DB.prepare(
          `UPDATE matrix_accounts SET password = ?2, totp_secret = ?3, api_key = ?4, recovery_codes = ?5 WHERE id = ?1`
        ).bind(row.id, ePw, eTotp, eKey, eRec).run();
      }
    } catch {}
  }

  let totpCode = null;
  let totpRem  = null;
  if (plainTotpSecret) {
    try {
      totpCode = await totpAt(plainTotpSecret, nowMs);
      totpRem  = 30 - (Math.floor(nowMs / 1000) % 30);
    } catch {}
  }
  const allMsgs = preloadedMsgs || await fetchInboxMessagesForMatrix(env, row.address, row.user_id);

  let currentService = String(row.service || "").trim() || "Auto-Detect";
  if (isAutoDetectPlaceholder(currentService) && allMsgs.length > 0) {
    const firstDetected = detectServiceFromEmail(allMsgs[0].from_addr, allMsgs[0].from_name, allMsgs[0].subject);
    if (firstDetected) {
      currentService = firstDetected;
      row.service = firstDetected;
      try {
        await env.DB.batch([
          env.DB.prepare(`UPDATE matrix_accounts SET service = ?2, updated_at = ?3 WHERE id = ?1`)
            .bind(row.id, firstDetected, allMsgs[0].received_at || nowMs),
          env.DB.prepare(`UPDATE inboxes SET note = ?2 WHERE address = ?1 AND user_id = ?3 AND (note IS NULL OR note = '' OR LOWER(note) LIKE 'auto-detect%')`)
            .bind(row.address, firstDetected, row.user_id),
        ]);
      } catch {}
    }
  }

  const svcMsgs = allMsgs.filter((m) => {
    const det = detectServiceFromEmail(m.from_addr, m.from_name, m.subject);
    return matchServiceFuzzy(currentService, det, m.from_addr, m.from_name, m.subject);
  });

  const otherPeers = (peerServicesOnAddr || []).filter((s) => s.toLowerCase() !== currentService.toLowerCase());
  const isDedicatedInbox = otherPeers.length === 0;
  let fallbackMsgs = [];
  if (!svcMsgs.length) {
    if (isDedicatedInbox || isAutoDetectPlaceholder(currentService)) {
      fallbackMsgs = allMsgs;
    } else {
      fallbackMsgs = allMsgs.filter((m) => {
        const det = detectServiceFromEmail(m.from_addr, m.from_name, m.subject);
        return !otherPeers.some((peerSvc) => matchServiceFuzzy(peerSvc, det, m.from_addr, m.from_name, m.subject));
      });
    }
  }
  const pool = svcMsgs.length ? svcMsgs : fallbackMsgs;
  const latest = pool[0] || null;

  let emailOtp  = null;
  let magicLink = null;
  for (const m of pool.slice(0, 6)) {
    const mOtp = !emailOtp ? extractOtpServer(m.subject, m.text_body, m.html_body) : null;
    if (mOtp) emailOtp = mOtp;
    if (!magicLink) magicLink = extractMagicLinkServer(m.subject, m.text_body, m.html_body, Boolean(mOtp || emailOtp));
    if (emailOtp && magicLink) break;
  }

  const item = {
    id: row.id,
    service: currentService,
    tag: row.tag || null,
    address: row.address,
    username: row.username || null,
    has_password: Boolean(plainPassword),
    has_totp: Boolean(plainTotpSecret),
    has_api_key: Boolean(plainApiKey),
    has_recovery: Boolean(plainRecovery),
    totp_code: totpCode,
    totp_rem: totpRem,
    opsec_note: row.opsec_note || null,
    status: row.status || "active",
    expires_at: row.expires_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    message_count: pool.length,
    email_otp: emailOtp,
    magic_link: magicLink,
    latest_message_id: latest ? latest.id : null,
    latest_subject: latest ? latest.subject : null,
    latest_from: latest ? (latest.from_name || latest.from_addr) : null,
    latest_at: latest ? latest.received_at : null,
  };
  if (includeSecrets) {
    item.password = plainPassword || null;
    item.totp_secret = plainTotpSecret || null;
    item.api_key = plainApiKey || null;
    item.recovery_codes = plainRecovery || null;
  }
  return item;
}

async function enrichMatrixAccountList(env, rows, nowMs = now(), opts = {}) {
  const arr = rows || [];
  if (!arr.length) return [];
  const uniquePairs = new Map();
  const peerMap = new Map();
  for (const r of arr) {
    const a = r.address;
    const key = `${r.user_id || ""}|${a}`;
    if (!uniquePairs.has(key)) uniquePairs.set(key, { uid: r.user_id, addr: a });
    if (!peerMap.has(a)) peerMap.set(a, []);
    peerMap.get(a).push(String(r.service || ""));
  }
  const msgMap = new Map();
  const pairList = [...uniquePairs.entries()];
  for (let i = 0; i < pairList.length; i += 10) {
    await Promise.all(
      pairList.slice(i, i + 10).map(async ([key, { uid, addr }]) => {
        msgMap.set(key, await fetchInboxMessagesForMatrix(env, addr, uid));
      }),
    );
  }
  return Promise.all(arr.map((r) => enrichMatrixAccount(env, r, nowMs, msgMap.get(`${r.user_id || ""}|${r.address}`), peerMap.get(r.address), opts)));
}

async function handleMatrixApi(request, env, url, user, p, method) {
  if (user.authType !== "session") {
    return json({ error: "session_required", note: "Account Matrix hanya dapat diakses dari sesi browser." }, 403);
  }
  const t = now();

  if (p === "/api/matrix/export" && method === "GET") {
    const rl = await hitRate(env, "mx-export|" + user.id, 10, 15 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const { results } = await env.DB.prepare(
      `SELECT * FROM matrix_accounts WHERE user_id = ?1 AND status != 'archived' ORDER BY updated_at DESC, created_at DESC LIMIT 2000`
    ).bind(user.id).all();
    const rows = results || [];
    const list = [];
    for (let i = 0; i < rows.length; i += 25) {
      const chunk = await Promise.all(
        rows.slice(i, i + 25).map((row) => enrichMatrixAccount(env, row, t, [], [], { includeSecrets: true })),
      );
      list.push(...chunk);
    }
    await audit(env, user, "matrix.export", user.email, { count: list.length }, request);
    return json({ ok: true, exported_at: new Date(t).toISOString(), total_accounts: list.length, accounts: list });
  }

  if (p === "/api/matrix/sync" && method === "POST") {
    const rl = await hitRate(env, "mx-sync|" + user.id, 10, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const added = await syncMatrixFromInboxes(env, user.id, t);
    return json({ ok: true, added });
  }

  if (p === "/api/matrix/bulk" && method === "POST") {
    const rl = await hitRate(env, "mx-bulk|" + user.id, 30, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const ids = Array.isArray(b.ids)
      ? Array.from(new Set(b.ids.map((x) => String(x || "").trim()).filter(Boolean))).slice(0, 90)
      : [];
    if (!ids.length) return json({ error: "empty_ids", note: "Pilih minimal satu akun." }, 400);
    const action = String(b.action || "").trim().toLowerCase();
    const placeholders = ids.map((_, idx) => `?${idx + 3}`).join(",");
    if (action === "status") {
      const nextStatus = String(b.status || "").trim().toLowerCase();
      if (!["active", "trial", "cooldown", "burned"].includes(nextStatus)) {
        return json({ error: "invalid_status" }, 400);
      }
      const res = await env.DB.prepare(
        `UPDATE matrix_accounts SET status = ?1, updated_at = ?2 WHERE user_id = ?${ids.length + 3} AND id IN (${placeholders.replace(/\?(\d+)/g, (_, n) => "?" + (Number(n)))})`
      ).bind(nextStatus, t, ...ids, user.id).run();
      await audit(env, user, "matrix.bulk", user.email, { action, status: nextStatus, count: ids.length }, request);
      return json({ ok: true, action, affected: Number(res?.meta?.changes ?? ids.length) });
    }
    if (action === "delete") {
      const res = await env.DB.prepare(
        `UPDATE matrix_accounts SET status = 'archived', updated_at = ?1 WHERE user_id = ?2 AND id IN (${ids.map((_, i) => `?${i + 3}`).join(",")})`
      ).bind(t, user.id, ...ids).run();
      await audit(env, user, "matrix.bulk", user.email, { action, count: ids.length }, request);
      return json({ ok: true, action, affected: Number(res?.meta?.changes ?? ids.length) });
    }
    return json({ error: "invalid_action" }, 400);
  }

  if (p === "/api/matrix" && method === "GET") {
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.max(1, Math.min(200, Number.parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 120);
    const statusFilter = String(url.searchParams.get("status") || "all").trim().toLowerCase();

    const totalRow = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND status != 'archived'`
    ).bind(user.id).first();
    let totalAll = Number(totalRow ? totalRow.n : 0);
    let autoSynced = 0;

    if (totalAll === 0 || url.searchParams.get("sync") === "1") {
      if (url.searchParams.get("sync") === "1") {
        const rl = await hitRate(env, "mx-sync|" + user.id, 10, 5 * 60_000, user);
        if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
      }
      autoSynced = await syncMatrixFromInboxes(env, user.id, t);
      if (autoSynced > 0) {
        const rowAfter = await env.DB.prepare(
          `SELECT COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND status != 'archived'`
        ).bind(user.id).first();
        totalAll = Number(rowAfter ? rowAfter.n : totalAll);
      }
    }

    const { results: stRows } = await env.DB.prepare(
      `SELECT status, COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND status != 'archived' GROUP BY status`
    ).bind(user.id).all();
    const expiringCutoff = t + 48 * 3600_000;
    const expRow = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND status != 'archived' AND status != 'burned' AND expires_at IS NOT NULL AND expires_at > 0 AND expires_at <= ?2`
    ).bind(user.id, expiringCutoff).first();
    const counts = { all: 0, active: 0, trial: 0, cooldown: 0, burned: 0, otp: 0, expiring: Number(expRow ? expRow.n : 0) };
    for (const sr of stRows || []) {
      const k = String(sr.status || "active");
      const cnt = Number(sr.n || 0);
      counts.all += cnt;
      if (k in counts) counts[k] += cnt;
    }
    if (totalAll === 0 && counts.all > 0) totalAll = counts.all;

    const where = ["user_id = ?1", "status != 'archived'"];
    const params = [user.id];
    if (["active", "trial", "cooldown", "burned"].includes(statusFilter)) {
      params.push(statusFilter);
      where.push(`status = ?${params.length}`);
    } else if (statusFilter === "expiring") {
      params.push(expiringCutoff);
      where.push(`status != 'burned' AND expires_at IS NOT NULL AND expires_at > 0 AND expires_at <= ?${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const pIdx = params.length;
      where.push(`(LOWER(service) LIKE ?${pIdx} OR LOWER(COALESCE(tag,'')) LIKE ?${pIdx} OR LOWER(address) LIKE ?${pIdx} OR LOWER(COALESCE(username,'')) LIKE ?${pIdx} OR LOWER(COALESCE(opsec_note,'')) LIKE ?${pIdx})`);
    }
    const whereSql = where.join(" AND ");

    let list = [];
    let total = 0;
    if (statusFilter === "otp") {
      const otpRl = await hitRate(env, "mx-otp|" + user.id, 30, 5 * 60_000, user);
      if (!otpRl.ok) return json({ error: "too_many_requests", retry_after: otpRl.retry }, 429);
      const { results } = await env.DB.prepare(
        `SELECT * FROM matrix_accounts WHERE ${whereSql} ORDER BY updated_at DESC, created_at DESC LIMIT 500`
      ).bind(...params).all();
      const enriched = await enrichMatrixAccountList(env, results || [], t);
      const otpOnly = enriched.filter((a) => !!(a.email_otp || a.totp_code));
      total = otpOnly.length;
      counts.otp = total;
      const offset = (page - 1) * limit;
      list = otpOnly.slice(offset, offset + limit);
    } else {
      const cntRow = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM matrix_accounts WHERE ${whereSql}`
      ).bind(...params).first();
      total = Number(cntRow ? cntRow.n : 0);
      const offset = (page - 1) * limit;
      const orderSql = statusFilter === "expiring"
        ? "expires_at ASC, updated_at DESC"
        : "updated_at DESC, created_at DESC";
      const { results } = await env.DB.prepare(
        `SELECT * FROM matrix_accounts WHERE ${whereSql} ORDER BY ${orderSql} LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`
      ).bind(...params, limit, offset).all();
      list = await enrichMatrixAccountList(env, results || [], t);
      counts.otp = list.filter((a) => !!(a.email_otp || a.totp_code)).length;
    }

    return json({
      accounts: list,
      total,
      total_all: totalAll,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
      counts,
      auto_synced: autoSynced,
    });
  }

  if (p === "/api/matrix" && method === "POST") {
    const rl = await hitRate(env, "create|" + user.id, Math.max(1, Number(env.MAX_CREATE_PER_HOUR) || 30), 3600_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    if (!isVaultConfigured(env)) {
      return json({ error: "vault_unconfigured", note: "VAULT_SECRET belum dikonfigurasi di server." }, 503);
    }
    const b = await readJsonObject(request);
    const service = String(b.service || "").trim().slice(0, 60) || "Auto-Detect";
    const tag = String(b.tag || "").trim().slice(0, 40) || null;

    let fullAddress = "";
    let domainName  = "";
    let localPart   = "";

    if (b.address && String(b.address).includes("@")) {
      const parts = String(b.address).trim().toLowerCase().split("@");
      localPart = normalizeLocal(parts[0]);
      const dom = await resolveDomain(env, parts[1]);
      if (dom.error) return json(dom, 400);
      domainName = dom.domain;
      if (!validLocal(localPart)) return json({ error: "invalid_local", note: "Bagian lokal email minimal 3 karakter." }, 400);
      if (!isStaff(user) && isReservedLocal(localPart)) {
        return json({ error: "local_reserved", note: "Nama alamat ini dicadangkan sistem." }, 400);
      }
      fullAddress = `${localPart}@${domainName}`;
    } else {
      const dom = await resolveDomain(env, b.domain);
      if (dom.error) return json(dom, 400);
      domainName = dom.domain;
      if (b.local && String(b.local).trim()) {
        localPart = normalizeLocal(b.local);
        if (!validLocal(localPart)) return json({ error: "invalid_local", note: "Nama lokal minimal 3 karakter (a-z, 0-9, ., _, -)." }, 400);
        if (!isStaff(user) && isReservedLocal(localPart)) {
          return json({ error: "local_reserved", note: "Nama alamat ini dicadangkan sistem." }, 400);
        }
        fullAddress = `${localPart}@${domainName}`;
      } else {
        for (let attempt = 0; attempt < 6; attempt++) {
          const candPersona = generatePersona(b.region || "random");
          const candLocal = localPartFromPersona(candPersona);
          const candAddr  = `${candLocal}@${domainName}`;
          const ex = await inboxRow(env, candAddr);
          const tomb = await tombstoneRow(env, candAddr);
          if ((!ex || ex.user_id === user.id) && (!tomb || !tomb.user_id || tomb.user_id === user.id)) {
            localPart   = candLocal;
            fullAddress = candAddr;
            b._matchedPersona = candPersona;
            break;
          }
        }
        if (!fullAddress) {
          const candPersona = generatePersona(b.region || "random");
          localPart   = `${localPartFromPersona(candPersona)}${digits(2)}`;
          fullAddress = `${localPart}@${domainName}`;
          b._matchedPersona = candPersona;
        }
      }
    }

    const domInfo = await getDomain(env, domainName);
    if (domInfo && domInfo.is_premium && user.role === "member") {
      return json({ error: "domain_premium", note: "Domain ini khusus untuk pengguna VIP ke atas." }, 403);
    }
    const existingBox = await inboxRow(env, fullAddress);
    const alreadyOwnActive = existingBox && existingBox.user_id === user.id && (existingBox.expires_at > t || existingBox.pinned === 1);
    if (!alreadyOwnActive) {
      const q = await quotaCheck(env, user, domainName);
      if (q) return json(q, 429);
    }

    const totpSecret = parseTotpSecretInput(b.totp_secret);
    if (b.totp_secret && String(b.totp_secret).trim() && !totpSecret) {
      return json({ error: "invalid_totp_secret", note: "Format secret 2FA TOTP (Base32 / otpauth://) tidak valid." }, 400);
    }

    const boxNote = tag ? `${service} (${tag})` : service;
    const matrixPersona = b._matchedPersona || generatePersona(b.region || "random");
    const memberCap = user.role === "member" ? TTL_ROLE.member * 2 : null;
    const ensured = await ensureInbox(env, fullAddress, domainName, user.id, ttlFor(user, null), boxNote, JSON.stringify(matrixPersona), memberCap);
    if (ensured.expired_cap) {
      return json({ error: "extend_limit_reached", note: "Batas masa aktif maksimum 14 hari alamat ini untuk Member telah tercapai." }, 403);
    }
    if (ensured.quota_exceeded) {
      return json({ error: "inbox_quota_reached", scope: "domain", domain: domainName, max: 10 }, 429);
    }
    if (ensured.conflict) {
      return json({ error: "address_taken", note: "Alamat inbox sudah dipakai pengguna lain." }, 409);
    }
    const inboxPinned = b.auto_pin !== false && user.role !== "member";
    if (inboxPinned) {
      await env.DB.prepare(`UPDATE inboxes SET pinned = 1 WHERE address = ?1`).bind(fullAddress).run();
    }

    const fixedPw = await ensureInboxFixedPassword(env, fullAddress, ensured.fixed_password);
    let defaultGenPw = null;
    if (!(b.password && String(b.password).trim()) && b.generate_password !== false) {
      const cntRow = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM matrix_accounts WHERE user_id = ?1 AND address = ?2 AND status != 'archived'`
      ).bind(user.id, fullAddress).first();
      defaultGenPw = (cntRow && cntRow.n === 0 && fixedPw) ? fixedPw : generateStrongPassword(18);
    }
    const username = String(b.username || "").trim().slice(0, 80) || localPart.replace(/[._-]/g, "");
    const password = (b.password && String(b.password).trim())
      ? String(b.password).trim().slice(0, 200)
      : defaultGenPw;
    const apiKey        = String(b.api_key || "").trim().slice(0, 500) || null;
    const recCodes      = String(b.recovery_codes || "").trim().slice(0, 1000) || null;
    const opsecNote     = String(b.opsec_note || "").trim().slice(0, 300) || null;
    const allowedStatus = ["active", "trial", "cooldown", "burned"];
    const status        = allowedStatus.includes(b.status) ? b.status : (b.trial_days ? "trial" : "active");

    let expiresAt = null;
    if (b.expires_at && Number.isFinite(Number(b.expires_at))) {
      expiresAt = Number(b.expires_at);
    } else if (b.trial_days && Number.isFinite(Number(b.trial_days)) && Number(b.trial_days) > 0) {
      expiresAt = t + Math.min(3650, Number(b.trial_days)) * 86400_000;
    }

    const [encPassword, encTotp, encApiKey, encRecCodes] = await Promise.all([
      encryptVaultField(env, password, `matrix:${user.id}:password`),
      encryptVaultField(env, totpSecret, `matrix:${user.id}:totp_secret`),
      encryptVaultField(env, apiKey, `matrix:${user.id}:api_key`),
      encryptVaultField(env, recCodes, `matrix:${user.id}:recovery_codes`),
    ]);
    if (
      (password && !encPassword) ||
      (totpSecret && !encTotp) ||
      (apiKey && !encApiKey) ||
      (recCodes && !encRecCodes)
    ) {
      return json({ error: "vault_unconfigured", note: "Enkripsi vault gagal karena VAULT_SECRET belum dikonfigurasi." }, 503);
    }

    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO matrix_accounts
         (id, user_id, service, tag, address, username, password, totp_secret,
          api_key, recovery_codes, opsec_note, status, expires_at, created_at, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?14)`
    ).bind(
      id, user.id, service, tag, fullAddress, username, encPassword, encTotp,
      encApiKey, encRecCodes, opsecNote, status, expiresAt, t
    ).run();

    await audit(env, user, "matrix.spawn", fullAddress, { id, service, tag }, request);
    const createdRow = await env.DB.prepare(`SELECT * FROM matrix_accounts WHERE id = ?1`).bind(id).first();
    return json({
      ok: true,
      account: await enrichMatrixAccount(env, createdRow, t, null, null, { includeSecrets: true }),
      inbox: { pinned: inboxPinned, expires_at: ensured.expires_at },
    }, 201);
  }

  const mSecrets = p.match(/^\/api\/matrix\/([^/]+)\/secrets$/);
  if (mSecrets && method === "GET") {
    const id = decodePathParam(mSecrets[1]);
    const row = await env.DB.prepare(`SELECT * FROM matrix_accounts WHERE id = ?1`).bind(id).first();
    if (!row || (row.user_id !== user.id && user.role !== "owner")) {
      return json({ error: "not_found" }, 404);
    }
    if (row.user_id !== user.id) {
      await audit(env, user, "matrix.owner_peek", row.address, { id: row.id, target_user_id: row.user_id, endpoint: "secrets" }, request);
    }
    const uid = row.user_id || "";
    const [plainPassword, plainTotpSecret, plainApiKey, plainRecovery] = await Promise.all([
      decryptVaultField(env, row.password, `matrix:${uid}:password`),
      decryptVaultField(env, row.totp_secret, `matrix:${uid}:totp_secret`),
      decryptVaultField(env, row.api_key, `matrix:${uid}:api_key`),
      decryptVaultField(env, row.recovery_codes, `matrix:${uid}:recovery_codes`),
    ]);
    let totpCode = null, totpRem = null;
    if (plainTotpSecret) {
      try {
        totpCode = await totpAt(plainTotpSecret, t);
        totpRem = 30 - (Math.floor(t / 1000) % 30);
      } catch {}
    }
    return json({
      ok: true,
      id: row.id,
      password: plainPassword || null,
      totp_secret: plainTotpSecret || null,
      totp_code: totpCode,
      totp_rem: totpRem,
      api_key: plainApiKey || null,
      recovery_codes: plainRecovery || null,
    });
  }

  const mOtp = p.match(/^\/api\/matrix\/([^/]+)\/otp$/);
  if (mOtp && method === "GET") {
    const id = decodePathParam(mOtp[1]);
    const row = await env.DB.prepare(`SELECT * FROM matrix_accounts WHERE id = ?1`).bind(id).first();
    if (!row || (row.user_id !== user.id && user.role !== "owner")) {
      return json({ error: "not_found" }, 404);
    }
    if (row.user_id !== user.id) {
      await audit(env, user, "matrix.owner_peek", row.address, { id: row.id, target_user_id: row.user_id, endpoint: "otp" }, request);
    }
    const { results: peerRows } = await env.DB.prepare(
      `SELECT service FROM matrix_accounts WHERE user_id = ?1 AND address = ?2 AND status != 'archived'`
    ).bind(row.user_id, row.address).all();
    const peerServices = (peerRows || []).map((r) => String(r.service || ""));
    const enriched = await enrichMatrixAccount(env, row, t, null, peerServices);
    return json({
      ok: true,
      id: enriched.id,
      service: enriched.service,
      address: enriched.address,
      totp_code: enriched.totp_code,
      totp_rem: enriched.totp_rem,
      email_otp: enriched.email_otp,
      magic_link: enriched.magic_link,
      message_count: enriched.message_count,
      latest_message_id: enriched.latest_message_id,
      latest_subject: enriched.latest_subject,
      latest_from: enriched.latest_from,
      latest_at: enriched.latest_at,
    });
  }

  const mItem = p.match(/^\/api\/matrix\/([^/]+)$/);
  if (mItem) {
    const id = decodePathParam(mItem[1]);
    const row = await env.DB.prepare(`SELECT * FROM matrix_accounts WHERE id = ?1`).bind(id).first();
    if (!row || (row.user_id !== user.id && user.role !== "owner")) {
      return json({ error: "not_found" }, 404);
    }

    if (method === "PATCH") {
      if (!isVaultConfigured(env)) {
        return json({ error: "vault_unconfigured", note: "VAULT_SECRET belum dikonfigurasi di server." }, 503);
      }
      const b = await readJsonObject(request);
      const service = b.service !== undefined ? (String(b.service || "").trim().slice(0, 60) || row.service) : row.service;
      const hasManualSecretEdit =
        b.password !== undefined || b.totp_secret !== undefined ||
        b.api_key !== undefined || b.recovery_codes !== undefined ||
        b.username !== undefined || b.opsec_note !== undefined;
      const tag = b.tag !== undefined
        ? (String(b.tag || "").trim().slice(0, 40) || null)
        : (hasManualSecretEdit && isAutoMatrixTag(row.tag) ? null : row.tag);
      const username = b.username !== undefined ? (String(b.username || "").trim().slice(0, 80) || null) : row.username;
      const password = b.password !== undefined
        ? (b.password === "__GENERATE__" ? generateStrongPassword(18) : (String(b.password || "").trim().slice(0, 200) || null))
        : row.password;

      let totpSecret = row.totp_secret;
      if (b.totp_secret !== undefined) {
        const rawT = String(b.totp_secret || "").trim();
        if (!rawT) {
          totpSecret = null;
        } else {
          totpSecret = parseTotpSecretInput(rawT);
          if (!totpSecret) return json({ error: "invalid_totp_secret", note: "Secret TOTP Base32 tidak valid." }, 400);
        }
      }

      const apiKey   = b.api_key !== undefined ? (String(b.api_key || "").trim().slice(0, 500) || null) : row.api_key;
      const recCodes = b.recovery_codes !== undefined ? (String(b.recovery_codes || "").trim().slice(0, 1000) || null) : row.recovery_codes;
      const opsecNote = b.opsec_note !== undefined ? (String(b.opsec_note || "").trim().slice(0, 300) || null) : row.opsec_note;
      const allowedStatus = ["active", "trial", "cooldown", "burned", "archived"];
      const status = (b.status && allowedStatus.includes(b.status)) ? b.status : row.status;

      let expiresAt = row.expires_at;
      if (b.expires_at !== undefined) {
        if (b.expires_at === null || b.expires_at === "") {
          expiresAt = null;
        } else {
          const parsedExp = Number(b.expires_at);
          if (!Number.isFinite(parsedExp) || parsedExp <= 0) {
            return json({ error: "invalid_expires_at" }, 400);
          }
          expiresAt = parsedExp;
        }
      } else if (b.trial_days !== undefined) {
        const td = Number(b.trial_days);
        expiresAt = (Number.isFinite(td) && td > 0) ? (t + Math.min(3650, td) * 86400_000) : null;
      }

      const uid = row.user_id || user.id;
      const [encPassword, encTotp, encApiKey, encRecCodes] = await Promise.all([
        b.password !== undefined ? encryptVaultField(env, password, `matrix:${uid}:password`) : Promise.resolve(row.password),
        b.totp_secret !== undefined ? encryptVaultField(env, totpSecret, `matrix:${uid}:totp_secret`) : Promise.resolve(row.totp_secret),
        b.api_key !== undefined ? encryptVaultField(env, apiKey, `matrix:${uid}:api_key`) : Promise.resolve(row.api_key),
        b.recovery_codes !== undefined ? encryptVaultField(env, recCodes, `matrix:${uid}:recovery_codes`) : Promise.resolve(row.recovery_codes),
      ]);
      if (
        (b.password !== undefined && password && !encPassword) ||
        (b.totp_secret !== undefined && totpSecret && !encTotp) ||
        (b.api_key !== undefined && apiKey && !encApiKey) ||
        (b.recovery_codes !== undefined && recCodes && !encRecCodes)
      ) {
        return json({ error: "vault_unconfigured", note: "Enkripsi vault gagal karena VAULT_SECRET belum dikonfigurasi." }, 503);
      }

      await env.DB.prepare(
        `UPDATE matrix_accounts
            SET service = ?2, tag = ?3, username = ?4, password = ?5, totp_secret = ?6,
                api_key = ?7, recovery_codes = ?8, opsec_note = ?9, status = ?10,
                expires_at = ?11, updated_at = ?12
          WHERE id = ?1`
      ).bind(
        id, service, tag, username, encPassword, encTotp,
        encApiKey, encRecCodes, opsecNote, status, expiresAt, t
      ).run();

      if (b.service !== undefined || b.tag !== undefined) {
        try {
          const boxNote = (tag && tag !== "#Auto" && tag !== "#Inbox") ? `${service} (${tag})` : service;
          await env.DB.prepare(`UPDATE inboxes SET note = ?2 WHERE address = ?1 AND user_id = ?3`)
            .bind(row.address, boxNote.slice(0, 120), row.user_id).run();
        } catch {}
      }

      if (row.user_id !== user.id) {
        await audit(env, user, "matrix.owner_edit", row.address, { id: row.id, target_user_id: row.user_id }, request);
      }

      const updated = await env.DB.prepare(`SELECT * FROM matrix_accounts WHERE id = ?1`).bind(id).first();
      const wantGenerated = b.password === "__GENERATE__";
      const enriched = await enrichMatrixAccount(env, updated, t, null, null, { includeSecrets: false });
      return json(wantGenerated ? { ok: true, account: enriched, generated_password: password } : { ok: true, account: enriched });
    }

    if (method === "DELETE") {
      if (url.searchParams.get("hard") === "1") {
        await env.DB.prepare(`DELETE FROM matrix_accounts WHERE id = ?1`).bind(id).run();
      } else {
        await env.DB.prepare(`UPDATE matrix_accounts SET status = 'archived', updated_at = ?2 WHERE id = ?1`).bind(id, t).run();
      }
      if (url.searchParams.get("delete_inbox") === "1") {
        const box = await inboxRow(env, row.address);
        if (box && box.user_id === user.id) {
          await purgeInboxContents(env, row.address);
          await env.DB.batch([
            env.DB.prepare(`INSERT OR IGNORE INTO address_tombstones (address, user_id, created_at) VALUES (?1, ?2, ?3)`).bind(row.address, user.id, box.created_at || t),
            env.DB.prepare(`DELETE FROM inboxes WHERE address = ?1`).bind(row.address),
          ]);
        }
      }
      await audit(env, user, "matrix.delete", row.address, { id, service: row.service }, request);
      return json({ ok: true, id });
    }
  }

  return json({ error: "not_found" }, 404);
}

/* ---------------- main member/inbox router ---------------- */
export async function handleInboxRoutes(request, env, url, user) {
  const p = url.pathname, method = request.method;

  if (p === "/api/domains" && method === "GET") return json({ domains: await listDomains(env, true) });

  /* --- api keys --- */
  if (p === "/api/keys" && method === "GET") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    const { results } = await env.DB.prepare(
      `SELECT id, name, prefix, created_at, last_used, revoked_at, expires_at FROM api_keys
        WHERE user_id = ?1 ORDER BY created_at DESC`
    ).bind(user.id).all();
    return json({ keys: results || [] });
  }
  if (p === "/api/keys" && method === "POST") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "apikey-create|" + user.id, 10, 15 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429, { "retry-after": String(rl.retry) });
    const b = await readJsonObject(request);
    const t = now();
    let expiresAt = null;
    if (b.expires_in_days !== undefined && b.expires_in_days !== null && b.expires_in_days !== "") {
      const days = Number(b.expires_in_days);
      if (!Number.isFinite(days) || days < 1 || days > 365) {
        return json({ error: "invalid_expires_at" }, 400);
      }
      expiresAt = t + Math.floor(days) * 86400_000;
    } else if (b.expires_at !== undefined && b.expires_at !== null && b.expires_at !== "") {
      const exp = Number(b.expires_at);
      if (!Number.isFinite(exp) || exp <= t) {
        return json({ error: "invalid_expires_at" }, 400);
      }
      expiresAt = Math.floor(exp);
    }
    const raw = "mn_" + randomToken(32);
    const id = crypto.randomUUID();
    const ins = await env.DB.prepare(
      `INSERT INTO api_keys (id,user_id,name,key_hash,prefix,created_at,expires_at)
       SELECT ?1,?2,?3,?4,?5,?6,?7
        WHERE (SELECT COUNT(*) FROM api_keys WHERE user_id = ?2 AND revoked_at IS NULL) < 5`
    ).bind(id, user.id, (b.name || "").trim().slice(0, 40) || "kunci", await sha256Hex(raw), raw.slice(0, 11), t, expiresAt).run();
    if (!ins || !ins.meta || ins.meta.changes !== 1) {
      return json({ error: "key_limit_reached", max: 5 }, 400);
    }
    await audit(env, user, "key.create", raw.slice(0, 11), expiresAt ? { expires_at: expiresAt } : null, request);
    return json({ ok: true, id, key: raw, expires_at: expiresAt, note: "Simpan sekarang, tidak ditampilkan lagi." }, 201);
  }
  const mKey = p.match(/^\/api\/keys\/([^/]+)$/);
  if (mKey && method === "DELETE") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    const id = decodePathParam(mKey[1]);
    const purge = url.searchParams.get("purge") === "1";
    if (purge) {
      await env.DB.prepare(`DELETE FROM api_keys WHERE id = ?1 AND user_id = ?2 AND revoked_at IS NOT NULL`)
        .bind(id, user.id).run();
      await audit(env, user, "key.delete", id, null, request);
      return json({ ok: true, deleted: true });
    }
    await env.DB.prepare(`UPDATE api_keys SET revoked_at = ?3 WHERE id = ?1 AND user_id = ?2`)
      .bind(id, user.id, now()).run();
    await audit(env, user, "key.revoke", id, null, request);
    return json({ ok: true });
  }

  /* --- inbox creation & listing --- */
  if (p === "/api/new" && method === "POST") {
    const rl = await hitRate(env, "create|" + user.id, Math.max(1, Number(env.MAX_CREATE_PER_HOUR) || 30), 3600_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const qp = await paramsFor(request, url);
    const r = await resolveDomain(env, qp.get("domain"));
    if (r.error) return json(r, r.error === "domain_not_available" ? 400 : 500);
    const dom = await getDomain(env, r.domain);
    if (dom && dom.is_premium && user.role === "member")
      return json({ error: "domain_premium", note: "domain ini khusus VIP ke atas" }, 403);
    const q = await quotaCheck(env, user, r.domain);
    if (q) return json(q, 429);
    const ttl = ttlFor(user, qp.get("ttl"));
    const note = qp.get("note") || null;
    const region = qp.get("region") || "random";
    let info = null;
    let persona = null;
    const memberCapNew = user.role === "member" ? TTL_ROLE.member * 2 : null;
    for (let attempt = 0; attempt < 6; attempt++) {
      persona = generatePersona(region);
      const address = `${localPartFromPersona(persona)}@${r.domain}`;
      const res = await ensureInbox(env, address, r.domain, user.id, ttl, note, JSON.stringify(persona), memberCapNew);
      if (res.quota_exceeded) return json({ error: "inbox_quota_reached", scope: "domain", domain: r.domain, max: 10 }, 429);
      if (!res.conflict) { info = res; break; }
    }
    if (!info) return json({ error: "address_collision_retry" }, 409);
    const fixedPassword = await ensureInboxFixedPassword(env, info.address, info.fixed_password);
    await ensureMatrixForInbox(env, user.id, info.address, note, now(), fixedPassword);
    await audit(env, user, "inbox.create", info.address, null, request);
    return json({ ...info, persona, fixed_password: fixedPassword, ttl_seconds: Math.round((info.expires_at - info.created_at) / 1000) });
  }

  if (p === "/api/custom" && method === "POST") {
    const rl = await hitRate(env, "create|" + user.id, Math.max(1, Number(env.MAX_CREATE_PER_HOUR) || 30), 3600_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const qp = await paramsFor(request, url);
    const local = normalizeLocal(qp.get("local"));
    if (!local) return json({ error: "local_part_required" }, 400);
    if (!validLocal(local)) return json({ error: "local_invalid", note: "3-64 karakter, huruf/angka/titik, tidak diawali/diakhiri titik, tanpa titik ganda" }, 400);
    if (!isStaff(user) && isReservedLocal(local))
      return json({ error: "local_reserved", note: "nama alamat ini dicadangkan" }, 400);
    const r = await resolveDomain(env, qp.get("domain"));
    if (r.error) return json(r, r.error === "domain_not_available" ? 400 : 500);
    const dom = await getDomain(env, r.domain);
    if (dom && dom.is_premium && user.role === "member")
      return json({ error: "domain_premium", note: "domain ini khusus VIP ke atas" }, 403);
    const address = `${local}@${r.domain}`;
    const existingBox = await inboxRow(env, address);
    const alreadyOwnActive = existingBox && existingBox.user_id === user.id && (existingBox.expires_at > now() || existingBox.pinned === 1);
    if (!alreadyOwnActive) {
      const q = await quotaCheck(env, user, r.domain);
      if (q) return json(q, 429);
    }
    const note = qp.get("note") || null;
    const region = qp.get("region") || "random";
    const persona = generatePersona(region);
    const memberCap = user.role === "member" ? TTL_ROLE.member * 2 : null;
    const info = await ensureInbox(env, address, r.domain, user.id, ttlFor(user, qp.get("ttl")), note, JSON.stringify(persona), memberCap);
    if (info.expired_cap) {
      return json({ error: "extend_limit_reached", note: "Batas masa aktif maksimum 14 hari alamat ini untuk Member telah tercapai." }, 403);
    }
    if (info.quota_exceeded) {
      return json({ error: "inbox_quota_reached", scope: "domain", domain: r.domain, max: 10 }, 429);
    }
    if (info.conflict) {
      return json({ error: "address_taken", note: "Alamat ini sedang digunakan oleh pengguna lain." }, 409);
    }
    const fixedPassword = await ensureInboxFixedPassword(env, address, info.fixed_password);
    await ensureMatrixForInbox(env, user.id, address, note, now(), fixedPassword);
    await audit(env, user, "inbox.create", address, null, request);
    return json({ ...info, persona: parsePersonaJson(info.persona_json) || persona, fixed_password: fixedPassword, ttl_seconds: Math.round((info.expires_at - info.created_at) / 1000) });
  }

  if (p === "/api/my/inboxes" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT i.address, i.domain, i.created_at, i.expires_at, i.pinned, i.favorite, i.note,
              (SELECT COUNT(*) FROM messages m WHERE m.inbox = i.address AND (m.expires_at > ?2 OR i.pinned = 1)) AS messages
         FROM inboxes i WHERE i.user_id = ?1 AND (i.expires_at > ?2 OR i.pinned = 1)
        ORDER BY i.favorite DESC, i.last_seen DESC LIMIT 300`
    ).bind(user.id, now()).all();
    return json({ inboxes: results || [] });
  }

  if (p === "/api/my/messages" && method === "GET") {
    const t = now();
    const rawLimit = Number(url.searchParams.get("limit") || 300);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.floor(rawLimit)), 400) : 300;
    const filterAddr = (url.searchParams.get("address") || "").trim().toLowerCase();
    let stmt;
    let cntStmt;
    if (filterAddr) {
      stmt = env.DB.prepare(
        `SELECT m.id, m.inbox, m.from_addr, m.from_name, m.to_addr, m.subject,
                m.received_at, m.raw_size, m.attach_count, m.read_at,
                COALESCE(m.category, 'primary') AS category, COALESCE(m.spam_score, 0) AS spam_score,
                SUBSTR(COALESCE(m.text_body, m.html_body, ''), 1, 1200) AS snippet,
                i.note AS inbox_note
           FROM messages m
           JOIN inboxes i ON i.address = m.inbox
          WHERE i.user_id = ?1
            AND m.inbox = ?2
            AND (i.expires_at > ?3 OR i.pinned = 1)
            AND (m.expires_at > ?3 OR i.pinned = 1)
          ORDER BY m.received_at DESC
          LIMIT ?4`
      ).bind(user.id, filterAddr, t, limit);
      cntStmt = env.DB.prepare(
        `SELECT COUNT(*) AS total
           FROM messages m
           JOIN inboxes i ON i.address = m.inbox
          WHERE i.user_id = ?1
            AND m.inbox = ?2
            AND (i.expires_at > ?3 OR i.pinned = 1)
            AND (m.expires_at > ?3 OR i.pinned = 1)`
      ).bind(user.id, filterAddr, t);
    } else {
      stmt = env.DB.prepare(
        `SELECT m.id, m.inbox, m.from_addr, m.from_name, m.to_addr, m.subject,
                m.received_at, m.raw_size, m.attach_count, m.read_at,
                COALESCE(m.category, 'primary') AS category, COALESCE(m.spam_score, 0) AS spam_score,
                SUBSTR(COALESCE(m.text_body, m.html_body, ''), 1, 1200) AS snippet,
                i.note AS inbox_note
           FROM messages m
           JOIN inboxes i ON i.address = m.inbox
          WHERE i.user_id = ?1
            AND (i.expires_at > ?2 OR i.pinned = 1)
            AND (m.expires_at > ?2 OR i.pinned = 1)
          ORDER BY m.received_at DESC
          LIMIT ?3`
      ).bind(user.id, t, limit);
      cntStmt = env.DB.prepare(
        `SELECT COUNT(*) AS total
           FROM messages m
           JOIN inboxes i ON i.address = m.inbox
          WHERE i.user_id = ?1
            AND (i.expires_at > ?2 OR i.pinned = 1)
            AND (m.expires_at > ?2 OR i.pinned = 1)`
      ).bind(user.id, t);
    }
    const [{ results }, cntRow] = await Promise.all([stmt.all(), cntStmt.first()]);
    const rows = results || [];
    const total = Number(cntRow && cntRow.total !== undefined ? cntRow.total : rows.length);
    return json({ total, shown: rows.length, messages: rows });
  }

  if (p === "/api/my/messages/read-all" && method === "POST") {
    const rl = await hitRate(env, "read-all|" + user.id, 30, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const t = now();
    await env.DB.prepare(
      `UPDATE messages SET read_at = ?2
        WHERE read_at IS NULL AND inbox IN (SELECT address FROM inboxes WHERE user_id = ?1)`
    ).bind(user.id, t).run();
    return json({ ok: true, read_at: t });
  }

  const mInboxReadAll = p.match(/^\/api\/inbox\/([^/]+)\/read-all$/);
  if (mInboxReadAll && method === "POST") {
    const rl = await hitRate(env, "read-all|" + user.id, 30, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const address = decodePathParam(mInboxReadAll[1]).toLowerCase();
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const t = now();
    await env.DB.prepare(
      `UPDATE messages SET read_at = ?2 WHERE inbox = ?1 AND read_at IS NULL`
    ).bind(address, t).run();
    return json({ ok: true, read_at: t });
  }

  const mClearMsgs = p.match(/^\/api\/inbox\/([^/]+)\/messages$/);
  if (mClearMsgs && method === "DELETE") {
    const address = decodePathParam(mClearMsgs[1]).toLowerCase();
    const box = await inboxRow(env, address);
    if (!box) return json({ error: "not_found" }, 404);
    // Prinsip Owner = Dewa: Admin hanya boleh mengosongkan inbox miliknya sendiri atau member/vip
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const { results: msgs } = await env.DB.prepare(`SELECT raw_key FROM messages WHERE inbox = ?1`).bind(address).all();
    const { results: atts } = await env.DB.prepare(`SELECT r2_key FROM attachments WHERE inbox = ?1`).bind(address).all();
    const kvKeys = [...(msgs || []).map((m) => m.raw_key), ...(atts || []).map((a) => a.r2_key)].filter(Boolean);
    if (kvKeys.length) await deleteFilesBatched(env, kvKeys);
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM attachments WHERE inbox = ?1`).bind(address),
      env.DB.prepare(`DELETE FROM messages WHERE inbox = ?1`).bind(address),
      env.DB.prepare(`DELETE FROM inbox_log WHERE inbox = ?1`).bind(address),
    ]);
    await audit(env, user, "inbox.clear", address, { deleted: (msgs || []).length }, request);
    return json({ ok: true, address, deleted: (msgs || []).length });
  }

  const mExport = p.match(/^\/api\/inbox\/([^/]+)\/export$/);
  if (mExport && method === "GET") {
    const rl = await hitRate(env, "export|" + user.id, 10, 15 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const address = decodePathParam(mExport[1]).toLowerCase();
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const fmt = (url.searchParams.get("format") || "json").toLowerCase();
    const { results: msgs } = await env.DB.prepare(
      `SELECT m.id, m.from_addr, m.from_name, m.to_addr, m.subject, m.text_body, m.html_body,
              m.raw_size, m.received_at, m.attach_count, m.raw_key
         FROM messages m
         LEFT JOIN inboxes i ON i.address = m.inbox
        WHERE m.inbox = ?1 AND (m.expires_at > ?2 OR i.pinned = 1)
        ORDER BY m.received_at DESC LIMIT 200`
    ).bind(address, now()).all();
    const rows = msgs || [];
    await audit(env, user, "inbox.export", address, { format: fmt, count: rows.length }, request);
    const base = address.replace(/[@.]/g, "_");
    const HEADER = ["id", "from", "from_name", "subject", "received_at", "size_bytes", "attachments"];
    const csvLine = (m) => [m.id, m.from_addr, m.from_name, m.subject,
      new Date(m.received_at).toISOString(), m.raw_size, m.attach_count].map(csvCell).join(",");
    if (fmt === "csv") {
      const body = "\uFEFF" + [HEADER.join(",")].concat(rows.map(csvLine)).join("\r\n");
      return new Response(body, {
        headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${base}.csv"`, "cache-control": "no-store" },
      });
    }
    if (fmt === "zip") {
      const MAX_ZIP_BYTES = 18 * 1024 * 1024;
      const csvBytes = new TextEncoder().encode("\uFEFF" + [HEADER.join(",")].concat(rows.map(csvLine)).join("\r\n"));
      const jsonBytes = new TextEncoder().encode(JSON.stringify(
        rows.map(({ raw_key, html_body, text_body, ...m }) => ({
          ...m,
          text_preview: text_body ? String(text_body).slice(0, 4096) : null,
          has_html: Boolean(html_body),
          has_eml: !!raw_key,
        })),
        null,
        2,
      ));
      let totalZipBytes = csvBytes.byteLength + jsonBytes.byteLength;
      let truncated = 0;
      const files = [
        { name: "messages.csv", bytes: csvBytes },
        { name: "messages.json", bytes: jsonBytes },
      ];
      let emlFetched = 0;
      for (const m of rows) {
        if (!m.raw_key) continue;
        if (emlFetched >= 35 || (m.raw_size && totalZipBytes + Number(m.raw_size) > MAX_ZIP_BYTES)) {
          truncated++;
          continue;
        }
        const obj = await fileGet(env, m.raw_key);
        emlFetched++;
        if (!obj) continue;
        const buf = obj.body instanceof Uint8Array
          ? obj.body
          : new Uint8Array(await new Response(obj.body).arrayBuffer());
        if (totalZipBytes + buf.byteLength > MAX_ZIP_BYTES) {
          truncated++;
          continue;
        }
        totalZipBytes += buf.byteLength;
        files.push({ name: `eml/${m.id}.eml`, bytes: buf });
      }
      if (truncated > 0) {
        files.push({ name: "TRUNCATED.txt", bytes: `${truncated} older .eml file(s) omitted to stay within the 18 MB archive limit.` });
      }
      return new Response(zipStore(files), {
        headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${base}.zip"`, "cache-control": "no-store" },
      });
    }
    const pub = rows.map(({ raw_key, ...m }) => ({ ...m, has_eml: !!raw_key }));
    return new Response(JSON.stringify({ address, exported_at: now(), messages: pub }, null, 2), {
      headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="${base}.json"`, "cache-control": "no-store" },
    });
  }

  /* --- webhook per inbox --- */
  const mWh = p.match(/^\/api\/webhook\/([^/]+)$/);
  if (mWh) {
    const address = decodePathParam(mWh[1]).toLowerCase();
    return handleWebhookRoutes(request, env, url, user, address);
  }

  const mInboxPersona = p.match(/^\/api\/inbox\/([^/]+)\/persona$/);
  if (mInboxPersona && method === "POST") {
    if (!user) return json({ error: "auth_required" }, 401);
    const rl = await hitRate(env, "persona|" + user.id, 30, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const address = decodePathParam(mInboxPersona[1]).toLowerCase();
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box || (box.expires_at <= now() && !box.pinned)) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const body = await readJsonObject(request);
    const persona = generatePersona(body?.region || "random");
    await env.DB.prepare(`UPDATE inboxes SET persona_json = ?2 WHERE address = ?1`).bind(address, JSON.stringify(persona)).run();
    const isOwnBox = !box.user_id || box.user_id === user.id;
    const fixedPassword = isOwnBox ? await ensureInboxFixedPassword(env, address, box.fixed_password) : null;
    return json({ ok: true, address, persona, fixed_password: fixedPassword });
  }

  const mInbox = p.match(/^\/api\/inbox\/([^/]+)$/);
  if (mInbox && method === "GET") {
    const address = decodePathParam(mInbox[1]).toLowerCase();
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box || (box.expires_at <= now() && !box.pinned)) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    if (box.user_id && box.user_id !== user.id) {
      await audit(env, user, "inbox.peek", address, { owner: box.user_id }, request);
    }
    let persona = parsePersonaJson(box.persona_json);
    if (!persona) {
      persona = generatePersona("random");
      await env.DB.prepare(`UPDATE inboxes SET persona_json = ?2 WHERE address = ?1`).bind(address, JSON.stringify(persona)).run();
    }
    const isOwnBox = !box.user_id || box.user_id === user.id;
    const fixedPassword = isOwnBox ? await ensureInboxFixedPassword(env, address, box.fixed_password) : null;
    return json({ address, domain: box.domain, expires_at: box.expires_at, pinned: box.pinned, favorite: box.favorite || 0, note: box.note || null, persona, fixed_password: fixedPassword, messages: await listMessages(env, address) });
  }

  if (mInbox && method === "DELETE") {
    const address = decodePathParam(mInbox[1]).toLowerCase();
    const box = await inboxRow(env, address);
    if (!box) return json({ error: "not_found" }, 404);

    const own = box.user_id && box.user_id === user.id;
    let allowed = !!own;
    if (!allowed && user.authType === "session") {
      if (user.role === "owner") allowed = true;
      else if (user.role === "admin") {
        if (!box.user_id) allowed = true;
        else {
          const o = await env.DB.prepare(`SELECT role FROM users WHERE id = ?1`).bind(box.user_id).first();
          allowed = !!o && rank(o.role) < rank("admin");
        }
      }
    }
    if (!allowed) return json({ error: "not_found" }, 404);

    await purgeInboxContents(env, address);
    if (box.user_id) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO address_tombstones (address, user_id, created_at) VALUES (?1, ?2, ?3)`
      ).bind(address, box.user_id, box.created_at || now()).run();
    }
    await env.DB.prepare(`DELETE FROM inboxes WHERE address = ?1`).bind(address).run();
    try {
      await env.DB.prepare(
        `UPDATE matrix_accounts SET status = 'archived', updated_at = ?2
          WHERE address = ?1 AND (tag = '#Auto' OR tag = '#Inbox' OR tag LIKE '#Alt-%')
            AND totp_secret IS NULL AND api_key IS NULL AND recovery_codes IS NULL`
      ).bind(address, now()).run();
    } catch {}
    await audit(env, user, "inbox.delete", address, { owner: box.user_id }, request);
    return json({ ok: true, address });
  }

  if (mInbox && method === "PATCH") {
    const address = decodePathParam(mInbox[1]).toLowerCase();
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    // Prinsip Owner = Dewa: Admin tidak boleh mengubah label, pin, atau TTL inbox milik Owner/Admin lain
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const body = await readJsonObject(request);
    const hasNote = body && body.note !== undefined;
    const hasTtl = body && (body.ttl !== undefined || body.days !== undefined);
    const hasPinned = body && body.pinned !== undefined;
    const hasFavorite = body && body.favorite !== undefined;
    if (!hasNote && !hasTtl && !hasPinned && !hasFavorite) {
      return json({ error: "nothing_to_update" }, 400);
    }

    let targetRole = user.role;
    if (user.role === "admin" && box.user_id && box.user_id !== user.id) {
      const targetUser = await env.DB.prepare(`SELECT role FROM users WHERE id = ?1`).bind(box.user_id).first();
      if (targetUser && targetUser.role) targetRole = targetUser.role;
    }

    const wantPinTrue = hasPinned && (body.pinned === true || body.pinned === 1 || body.pinned === "1");
    if (wantPinTrue && targetRole === "member") {
      return json({ error: "pin_requires_vip", note: "Fitur simpan permanen khusus untuk VIP ke atas." }, 403);
    }
    const wasActive = box.expires_at > now() || box.pinned === 1;
    if (!wasActive && !hasTtl && !wantPinTrue) {
      return json({ error: "not_found" }, 404);
    }
    if (hasTtl || wantPinTrue) {
      const dom = await getDomain(env, box.domain);
      if (!dom || !dom.is_active) {
        return json({ error: "domain_not_available", note: "Domain ini sedang tidak aktif." }, 403);
      }
      if (dom.is_premium && targetRole === "member") {
        return json({ error: "domain_premium", note: "Domain ini khusus untuk pengguna VIP ke atas." }, 403);
      }
    }
    if (!wasActive && (hasTtl || wantPinTrue)) {
      const quotaUser = box.user_id && box.user_id !== user.id
        ? { id: box.user_id, role: targetRole }
        : user;
      const q = await quotaCheck(env, quotaUser, box.domain);
      if (q) return json(q, 429);
    }

    let ttlPlan = null;
    if (hasTtl) {
      const role = targetRole;
      const requested = body.days !== undefined ? Number(body.days) * 86400 : Number(body.ttl);
      let ttl;
      if (role === "member") ttl = TTL_ROLE.member;
      else if (!Number.isFinite(requested) || requested <= 0) ttl = TTL_ROLE[role] || 14 * 86400;
      else ttl = Math.min(Math.max(requested, TTL_MIN), TTL_MAX_ROLE[role] || TTL_MAX);
      const t = now();
      let newExp = Math.max(Number(box.expires_at) || 0, t + ttl * 1000);
      if (role === "member") {
        const maxExp = Number(box.created_at) + TTL_ROLE.member * 2 * 1000;
        if (Number(box.expires_at) >= maxExp || maxExp <= t) {
          return json({ error: "extend_limit_reached", max_expires_at: maxExp }, 403);
        }
        newExp = Math.min(newExp, maxExp);
      }
      ttlPlan = { ttl, newExp, t };
    }

    if (!wasActive && targetRole === "member" && hasTtl && ttlPlan) {
      const quotaUid = box.user_id || user.id;
      const revRes = await env.DB.prepare(
        `UPDATE inboxes SET expires_at = ?2
          WHERE address = ?1
            AND (SELECT COUNT(*) FROM inboxes WHERE user_id = ?3 AND domain = ?4 AND (expires_at > ?5 OR pinned = 1)) < ?6`
      ).bind(address, ttlPlan.newExp, quotaUid, box.domain, ttlPlan.t, MEMBER_QUOTA_PER_DOMAIN).run();
      if (revRes && revRes.meta && revRes.meta.changes === 0) {
        return json({ error: "inbox_quota_reached", scope: "domain", domain: box.domain, max: MEMBER_QUOTA_PER_DOMAIN }, 429);
      }
    }

    const out = { ok: true, address };
    if (hasNote) {
      const cleanNote = String(body.note || "").trim().slice(0, 120) || null;
      await env.DB.prepare(`UPDATE inboxes SET note = ?2 WHERE address = ?1`).bind(address, cleanNote).run();
      if (cleanNote && box.user_id && box.user_id === user.id) {
        try {
          const { results: mxRows } = await env.DB.prepare(
            `SELECT id, service, tag FROM matrix_accounts WHERE user_id = ?1 AND address = ?2 AND status != 'archived'`
          ).bind(box.user_id, address).all();
          const autoList = (mxRows || []).filter((r) => isAutoMatrixTag(r.tag));
          const targetRow = autoList.find((r) => isAutoDetectPlaceholder(r.service)) || (autoList.length === 1 && (mxRows || []).length === 1 ? autoList[0] : null);
          if (targetRow) {
            await env.DB.prepare(`UPDATE matrix_accounts SET service = ?2, updated_at = ?3 WHERE id = ?1`)
              .bind(targetRow.id, cleanNote.slice(0, 60), now()).run();
          }
        } catch {}
      }
      await audit(env, user, "inbox.note", address, { note: cleanNote }, request);
      out.note = cleanNote;
    }

    if (ttlPlan) {
      const { ttl, newExp } = ttlPlan;
      await env.DB.batch([
        env.DB.prepare(`UPDATE inboxes SET expires_at = ?2 WHERE address = ?1`).bind(address, newExp),
        env.DB.prepare(`UPDATE messages SET expires_at = ?2 WHERE inbox = ?1 AND expires_at < ?2`).bind(address, newExp),
        env.DB.prepare(`UPDATE attachments SET expires_at = ?2 WHERE inbox = ?1 AND expires_at < ?2`).bind(address, newExp),
      ]);
      await audit(env, user, "inbox.extend", address, { ttl, expires_at: newExp }, request);
      out.expires_at = newExp;
      out.ttl_seconds = ttl;
    }

    if (hasPinned) {
      const pinned = wantPinTrue ? 1 : 0;
      let extendedOnUnpin = false;
      if (!pinned && Number(box.pinned) === 1 && !ttlPlan) {
        const t = now();
        const freshTtl = ttlFor({ role: targetRole }, null);
        let minExp = t + freshTtl * 1000;
        if (targetRole === "member") {
          const maxMemberExp = Number(box.created_at || t) + TTL_ROLE.member * 2 * 1000;
          minExp = Math.min(minExp, maxMemberExp);
        }
        if (Number(box.expires_at || 0) < minExp) {
          extendedOnUnpin = true;
          await env.DB.batch([
            env.DB.prepare(`UPDATE inboxes SET pinned = 0, expires_at = ?2 WHERE address = ?1`).bind(address, minExp),
            env.DB.prepare(`UPDATE messages SET expires_at = ?2 WHERE inbox = ?1 AND expires_at < ?2`).bind(address, minExp),
            env.DB.prepare(`UPDATE attachments SET expires_at = ?2 WHERE inbox = ?1 AND expires_at < ?2`).bind(address, minExp),
          ]);
          out.expires_at = minExp;
        } else {
          await env.DB.prepare(`UPDATE inboxes SET pinned = 0 WHERE address = ?1`).bind(address).run();
        }
      } else {
        await env.DB.prepare(`UPDATE inboxes SET pinned = ?2 WHERE address = ?1`).bind(address, pinned).run();
      }
      await audit(env, user, "inbox.pin", address, extendedOnUnpin ? { pinned, extended_on_unpin: true, expires_at: out.expires_at } : { pinned }, request);
      out.pinned = pinned;
    }

    if (hasFavorite) {
      const favorite = (body.favorite === true || body.favorite === 1 || body.favorite === "1") ? 1 : 0;
      await env.DB.prepare(`UPDATE inboxes SET favorite = ?2 WHERE address = ?1`).bind(address, favorite).run();
      await audit(env, user, "inbox.favorite", address, { favorite }, request);
      out.favorite = favorite;
    }

    return json(out);
  }

  if (p === "/api/events" && method === "GET") return handleEvents(request, env, url, user);

  const mMsg = p.match(/^\/api\/message\/([^/]+)\/([^/]+)$/);
  if (mMsg) {
    const address = decodePathParam(mMsg[1]).toLowerCase();
    const id = decodePathParam(mMsg[2]);
    const box = method === "DELETE"
      ? await inboxRow(env, address)
      : await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);

    if (method === "GET") {
      const msg = await getMessage(env, address, id);
      if (!msg) return json({ error: "message_not_found" }, 404);
      const isOwnerOfBox = !box.user_id || box.user_id === user.id;
      if (!isOwnerOfBox) {
        await audit(env, user, "message.peek", `${address}/${id}`, { owner: box.user_id }, request);
      } else if (!msg.read_at) {
        const t = now();
        await env.DB.prepare(`UPDATE messages SET read_at = ?3 WHERE inbox = ?1 AND id = ?2 AND read_at IS NULL`).bind(address, id, t).run();
        msg.read_at = t;
      }
      const { results: atts } = await env.DB.prepare(
        `SELECT id, filename, mime, size FROM attachments WHERE message_id = ?1 AND inbox = ?2`
      ).bind(id, address).all();
      const { raw_key, rfc_message_id, ...pub } = msg;
      let rfcMessageId = rfc_message_id || null;
      if (!rfcMessageId && raw_key && store(env)) {
        try {
          const emlObj = await fileGet(env, raw_key);
          if (emlObj && emlObj.body) {
            let headBytes = null;
            if (emlObj.body instanceof Uint8Array) headBytes = emlObj.body.subarray(0, 8192);
            else if (emlObj.body instanceof ArrayBuffer) headBytes = new Uint8Array(emlObj.body, 0, Math.min(8192, emlObj.body.byteLength));
            else if (typeof emlObj.body.getReader === "function") {
              const rdr = emlObj.body.getReader();
              const chunks = [];
              let tot = 0;
              while (tot < 8192) {
                const { done, value } = await rdr.read();
                if (done || !value) break;
                const take = value.subarray(0, Math.min(value.length, 8192 - tot));
                chunks.push(take);
                tot += take.length;
              }
              await rdr.cancel().catch(() => {});
              headBytes = new Uint8Array(tot);
              let off = 0;
              for (const c of chunks) { headBytes.set(c, off); off += c.length; }
            }
            if (headBytes && headBytes.length) {
              const hdrText = new TextDecoder("utf-8", { fatal: false }).decode(headBytes).replace(/\r?\n[ \t]+/g, " ");
              const mId = /^message-id:\s*(<[^>\r\n]+>|[^\r\n]+)/im.exec(hdrText);
              if (mId && mId[1]) rfcMessageId = mId[1].trim();
            }
          }
        } catch {}
      }
      return json({ ...pub, has_eml: !!raw_key, rfc_message_id: rfcMessageId, attachments: atts || [] });
    }
    if (method === "DELETE") {
      const msgRow = await env.DB.prepare(`SELECT raw_key FROM messages WHERE id = ?1 AND inbox = ?2`).bind(id, address).first();
      const { results: attRows } = await env.DB.prepare(`SELECT r2_key FROM attachments WHERE message_id = ?1 AND inbox = ?2`).bind(id, address).all();
      const kvKeys = [msgRow?.raw_key, ...(attRows || []).map((a) => a.r2_key)].filter(Boolean);
      if (kvKeys.length) await deleteFilesBatched(env, kvKeys);
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM messages WHERE id = ?1 AND inbox = ?2`).bind(id, address),
        env.DB.prepare(`DELETE FROM attachments WHERE message_id = ?1 AND inbox = ?2`).bind(id, address),
        env.DB.prepare(`DELETE FROM inbox_log WHERE inbox = ?1 AND message_id = ?2`).bind(address, id),
      ]);
      await audit(env, user, "message.delete", `${address}/${id}`, null, request);
      return json({ ok: true });
    }
  }

  const mEml = p.match(/^\/api\/message\/([^/]+)\/([^/]+)\/eml$/);
  if (mEml && method === "GET") {
    if (!store(env)) return json({ error: "storage_unavailable" }, 503);
    const address = decodePathParam(mEml[1]).toLowerCase();
    const id = decodePathParam(mEml[2]);
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const msg = await getMessage(env, address, id);
    if (!msg || !msg.raw_key) return json({ error: "eml_not_found" }, 404);
    const obj = await fileGet(env, msg.raw_key);
    if (!obj) return json({ error: "eml_not_found" }, 404);
    await audit(env, user, "message.download_eml", `${address}/${id}`, null, request);
    return new Response(obj.body, {
      headers: {
        "content-type": "message/rfc822",
        "content-disposition": `attachment; filename="${id}.eml"`,
        "cache-control": "no-store",
      },
    });
  }

  const mAtt = p.match(/^\/api\/attachment\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (mAtt && method === "GET") {
    if (!store(env)) return json({ error: "storage_unavailable" }, 503);
    const address = decodePathParam(mAtt[1]).toLowerCase();
    const messageId = decodePathParam(mAtt[2]);
    const attId = decodePathParam(mAtt[3]);
    const box = await inboxRowOrRestoreFromMatrix(env, address, user);
    if (!box) return json({ error: "not_found" }, 404);
    if (!(await canSee(env, user, box))) return json({ error: "not_found" }, 404);
    const att = await env.DB.prepare(
      `SELECT a.* FROM attachments a
         JOIN messages m ON m.id = a.message_id AND m.inbox = a.inbox
         LEFT JOIN inboxes i ON i.address = a.inbox
        WHERE a.id = ?1 AND a.message_id = ?2 AND a.inbox = ?3
          AND (m.expires_at > ?4 OR i.pinned = 1)`
    ).bind(attId, messageId, address, now()).first();
    if (!att) return json({ error: "attachment_not_found" }, 404);
    const obj = await fileGet(env, att.r2_key);
    if (!obj) return json({ error: "attachment_not_found" }, 404);
    const safe = String(att.filename || "lampiran").replace(/["\\\r\n]/g, "_");
    const asciiSafe = safe.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "lampiran";
    const safeMime = safeAttachmentMime(att.mime);
    await audit(env, user, "attachment.download", `${address}/${attId}`, null, request);
    return new Response(obj.body, {
      headers: {
        "content-type": safeMime,
        "content-disposition": `attachment; filename="${asciiSafe}"; filename*=UTF-8''${encodeURIComponent(safe)}`,
        "cache-control": "no-store",
      },
    });
  }

  /* ---------------- AccountMatrix (/api/matrix) ---------------- */
  if (p === "/api/matrix" || p.startsWith("/api/matrix/")) {
    return handleMatrixApi(request, env, url, user, p, method);
  }

  return json({ error: "not_found" }, 404);
}
