// src/routes/outbound.js — Telegram Bot push notifications & Resend outbound email
import {
  now, json, audit, hitRate, EMAIL_RE, inboxRow,
  isVaultConfigured, encryptVaultField, decryptVaultField,
} from "../utils.js";

export const TG_TOKEN_RE = /^\d{6,14}:[A-Za-z0-9_-]{25,64}$/;
export const TG_CHAT_RE = /^-?\d{5,20}$/;

const SEND_LIMIT_BY_ROLE = { member: 5, vip: 30, admin: 30, owner: 100 };

export function escapeTgHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function sendTelegramMessage(token, chatId, htmlText) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: Boolean(res.ok && data.ok), detail: data.description || `HTTP ${res.status}` };
}

export async function pushTelegramForEmail(env, userId, payload) {
  if (!userId || !env.DB) return false;
  try {
    const row = await env.DB.prepare(
      `SELECT bot_token, chat_id, enabled, otp_only, skip_spam FROM telegram_settings WHERE user_id = ?1`
    ).bind(userId).first();
    if (!row || !row.enabled) return false;
    if (row.skip_spam && payload.category === "spam") return false;
    if (row.otp_only && !payload.otp) return false;

    const token = await decryptVaultField(env, row.bot_token, `tg:${userId}`);
    if (!token || !TG_TOKEN_RE.test(token)) return false;

    const lines = [
      `<b>Email Masuk — menyurat.me</b>`,
      `<b>Ke:</b> <code>${escapeTgHtml(payload.to)}</code>`,
      `<b>Dari:</b> ${escapeTgHtml(payload.from || "-")}`,
      `<b>Subjek:</b> ${escapeTgHtml(payload.subject || "(tanpa subjek)")}`,
    ];
    if (payload.otp) {
      lines.push(`<b>Kode OTP:</b> <code>${escapeTgHtml(payload.otp)}</code>`);
    }
    if (payload.preview) {
      lines.push("", escapeTgHtml(String(payload.preview).slice(0, 220)));
    }
    const res = await sendTelegramMessage(token, row.chat_id, lines.join("\n"));
    return res.ok;
  } catch {
    return false;
  }
}

export async function handleOutboundRoutes(request, env, url, user) {
  const p = url.pathname, method = request.method;

  /* ---------- Telegram Bot Settings ---------- */
  if (p === "/api/telegram" && method === "GET") {
    const row = await env.DB.prepare(
      `SELECT chat_id, enabled, otp_only, skip_spam, updated_at FROM telegram_settings WHERE user_id = ?1`
    ).bind(user.id).first();
    if (!row) {
      return json({ configured: false, chat_id: "", enabled: true, otp_only: false, skip_spam: true });
    }
    return json({
      configured: true,
      chat_id: row.chat_id,
      enabled: Boolean(row.enabled),
      otp_only: Boolean(row.otp_only),
      skip_spam: Boolean(row.skip_spam),
      updated_at: row.updated_at,
    });
  }

  if (p === "/api/telegram" && method === "PUT") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    if (!isVaultConfigured(env)) {
      return json({ error: "vault_unconfigured", note: "Enkripsi vault gagal karena VAULT_SECRET belum dikonfigurasi." }, 503);
    }
    const b = await request.json().catch(() => ({}));
    const chatId = String(b.chat_id || "").trim();
    if (!TG_CHAT_RE.test(chatId)) {
      return json({ error: "invalid_chat_id", note: "Format Chat ID Telegram tidak valid (angka atau -100...)." }, 400);
    }

    const rawToken = String(b.bot_token || "").trim();
    let encToken = null;
    if (rawToken) {
      if (!TG_TOKEN_RE.test(rawToken)) {
        return json({ error: "invalid_bot_token", note: "Format Bot Token Telegram tidak valid." }, 400);
      }
      encToken = await encryptVaultField(env, rawToken, `tg:${user.id}`);
    } else {
      const existing = await env.DB.prepare(
        `SELECT bot_token FROM telegram_settings WHERE user_id = ?1`
      ).bind(user.id).first();
      if (!existing || !existing.bot_token) {
        return json({ error: "bot_token_required", note: "Masukkan Bot Token Telegram." }, 400);
      }
      encToken = existing.bot_token;
    }

    const enabled = b.enabled === false ? 0 : 1;
    const otpOnly = b.otp_only ? 1 : 0;
    const skipSpam = b.skip_spam === false ? 0 : 1;
    const t = now();

    await env.DB.prepare(
      `INSERT INTO telegram_settings (user_id, bot_token, chat_id, enabled, otp_only, skip_spam, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT(user_id) DO UPDATE SET
         bot_token = excluded.bot_token,
         chat_id = excluded.chat_id,
         enabled = excluded.enabled,
         otp_only = excluded.otp_only,
         skip_spam = excluded.skip_spam,
         updated_at = excluded.updated_at`
    ).bind(user.id, encToken, chatId, enabled, otpOnly, skipSpam, t).run();

    await audit(env, user, "telegram.save", chatId, { enabled: Boolean(enabled), otp_only: Boolean(otpOnly) }, request);
    return json({ ok: true, configured: true, chat_id: chatId, enabled: Boolean(enabled), otp_only: Boolean(otpOnly), skip_spam: Boolean(skipSpam) });
  }

  if (p === "/api/telegram" && method === "DELETE") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    await env.DB.prepare(`DELETE FROM telegram_settings WHERE user_id = ?1`).bind(user.id).run();
    await audit(env, user, "telegram.delete", null, null, request);
    return json({ ok: true });
  }

  if (p === "/api/telegram/test" && method === "POST") {
    if (user.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "tg-test|" + user.id, 5, 10 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);

    const row = await env.DB.prepare(
      `SELECT bot_token, chat_id FROM telegram_settings WHERE user_id = ?1`
    ).bind(user.id).first();
    if (!row) return json({ error: "telegram_not_configured" }, 400);

    const token = await decryptVaultField(env, row.bot_token, `tg:${user.id}`);
    if (!token) return json({ error: "vault_decrypt_failed" }, 500);

    const sent = await sendTelegramMessage(
      token,
      row.chat_id,
      `<b>Tes Notifikasi — menyurat.me</b>\nTerhubung untuk akun <code>${escapeTgHtml(user.email)}</code>.`,
    );
    if (!sent.ok) {
      return json({ error: "telegram_failed", note: sent.detail }, 502);
    }
    return json({ ok: true });
  }

  /* ---------- Outbound Email via Resend ---------- */
  if (p === "/api/send" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, from_addr, to_addr, subject, resend_id, status, created_at
         FROM sent_messages WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 30`
    ).bind(user.id).all();
    return json({ configured: Boolean(env.RESEND_API_KEY), sent: results || [] });
  }

  if (p === "/api/send" && method === "POST") {
    if (!env.RESEND_API_KEY) {
      return json({ error: "resend_unconfigured", note: "RESEND_API_KEY belum diset di Worker secret." }, 503);
    }
    const maxPerHour = SEND_LIMIT_BY_ROLE[user.role] || 5;
    const rl = await hitRate(env, "send|" + user.id, maxPerHour, 3600_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429, { "retry-after": String(rl.retry) });

    const b = await request.json().catch(() => ({}));
    const from = String(b.from || "").trim().toLowerCase();
    const to = String(b.to || "").trim().toLowerCase();
    const subject = String(b.subject || "").trim().slice(0, 200);
    const text = String(b.text || "").trim().slice(0, 50_000);
    const inReplyTo = b.in_reply_to ? String(b.in_reply_to).replace(/[\r\n]/g, "").slice(0, 200) : "";

    if (!EMAIL_RE.test(from) || !EMAIL_RE.test(to)) {
      return json({ error: "invalid_email", note: "Alamat pengirim atau tujuan tidak valid." }, 400);
    }
    if (!subject || !text) {
      return json({ error: "subject_and_body_required", note: "Subjek dan isi pesan wajib diisi." }, 400);
    }

    const box = await inboxRow(env, from);
    if (!box || box.user_id !== user.id || (box.expires_at <= now() && !box.pinned)) {
      return json({ error: "from_not_owned", note: "Alamat pengirim harus milik Anda dan masih aktif." }, 403);
    }

    const resendPayload = { from, to: [to], subject, text };
    if (inReplyTo) resendPayload.headers = { "In-Reply-To": inReplyTo };

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(resendPayload),
    });
    const resBody = await res.json().catch(() => ({}));
    if (!res.ok) {
      return json({ error: "resend_failed", note: resBody.message || `Resend HTTP ${res.status}` }, 502);
    }

    const id = crypto.randomUUID();
    const t = now();
    await env.DB.prepare(
      `INSERT INTO sent_messages (id, user_id, from_addr, to_addr, subject, text_body, resend_id, status, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'sent', ?8)`
    ).bind(id, user.id, from, to, subject, text.slice(0, 4000), resBody.id || null, t).run();

    await audit(env, user, "email.send", to, { from, resend_id: resBody.id || null }, request);
    return json({ ok: true, id, resend_id: resBody.id || null, created_at: t }, 201);
  }

  return null;
}
