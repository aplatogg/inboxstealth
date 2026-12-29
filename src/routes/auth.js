// src/routes/auth.js — Authentication routes: me, register, login, 2FA, logout, forgot, reset, password
import {
  hashPassword, verifyPassword, createSession, destroySession, getCurrentSessionHash,
  sessionCookie, clearCookie, sessionCookieHeaders, clearCookieHeaders, countUsers, randomToken, sha256Hex
} from "../auth.js";
import { newSecret, verifyTotp, otpauthUri, recoveryCodes } from "../totp.js";
import {
  now, isStaff, minPasswordLengthForRole, json, normalizeEmail, EMAIL_RE, ipOf, normalizeClientIpBucket,
  verifyTurnstile, hitRate, audit, currentUser, hitLogin, failLogin, clearLogin,
  encryptVaultField, decryptVaultField, isVaultConfigured, allowedOriginsFor, readJsonObject, decodePathParam
} from "../utils.js";
import {
  b64uToBytes, bytesToB64u, rpIdFor, verifyClientData, verifyAuthenticatorData,
  importSpkiKey, verifyAssertionSignature
} from "../webauthn.js";

function jsonWithCookies(data, status, cookieHeaders) {
  const res = json(data, status);
  const h = new Headers(res.headers);
  for (const [k, v] of cookieHeaders.entries()) {
    if (k.toLowerCase() === "set-cookie") h.append("set-cookie", v);
    else h.set(k, v);
  }
  return new Response(res.body, { status: res.status, headers: h });
}

async function detectNewDevice(env, userId, ip, ua) {
  try {
    const prior = await env.DB.prepare(
      `SELECT 1 AS ok FROM audit_log WHERE actor_id = ?1 AND action IN ('login.ok','login.2fa_ok','login.passkey_ok') LIMIT 1`
    ).bind(userId).first();
    if (!prior) return false;
    const knownSess = await env.DB.prepare(
      `SELECT 1 AS ok FROM sessions WHERE user_id = ?1 AND (ip = ?2 OR user_agent = ?3) LIMIT 1`
    ).bind(userId, ip || "", ua || "").first();
    if (knownSess) return false;
    const knownIp = ip
      ? await env.DB.prepare(
          `SELECT 1 AS ok FROM audit_log WHERE actor_id = ?1 AND action IN ('login.ok','login.2fa_ok','login.passkey_ok') AND ip = ?2 LIMIT 1`
        ).bind(userId, ip).first()
      : null;
    return !knownIp;
  } catch {
    return false;
  }
}

async function verifyStepUp2fa(env, userId, totpSecret, rawCode) {
  const code = String(rawCode || "").trim();
  if (!code) return { ok: false, error: "totp_required" };

  const plainSecret = totpSecret ? await decryptVaultField(env, totpSecret, `totp:${userId}`) : null;
  const cleanCode = code.replace(/\D/g, "");
  if (plainSecret && cleanCode.length === 6 && (await verifyTotp(plainSecret, cleanCode))) {
    const replay = await hitRate(env, `totp-used|${userId}|${cleanCode}`, 1, 90_000);
    if (!replay.ok) return { ok: false, error: "totp_replayed" };
    return { ok: true };
  }

  const cleanRc = code.replace(/-/g, "").toLowerCase();
  if (cleanRc) {
    const rcHash = await sha256Hex(userId + "|" + cleanRc);
    const claim = await env.DB.prepare(
      `UPDATE recovery_codes SET used_at = ?3 WHERE user_id = ?1 AND code_hash = ?2 AND used_at IS NULL`
    ).bind(userId, rcHash, now()).run();
    if (claim && claim.meta && claim.meta.changes === 1) {
      return { ok: true };
    }
  }

  return { ok: false, error: "invalid_totp" };
}

export async function handleAuth(request, env, url) {
  const p = url.pathname, method = request.method;

  if (p === "/api/auth/me" && method === "GET") {
    const user = await currentUser(env, request);
    if (!user) return json({ user: null }, 200);
    return json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, totp: !!user.totp_enabled },
      pending_approvals: isStaff(user) ? await countUsers(env, "pending") : 0,
    });
  }

  if (p === "/api/auth/register" && method === "POST") {
    const rlIp = await hitRate(env, "reg|" + normalizeClientIpBucket(ipOf(request)), 5, 3600_000);
    if (!rlIp.ok) return json({ error: "too_many_requests", retry_after: rlIp.retry }, 429, { "retry-after": String(rlIp.retry) });
    const b = await readJsonObject(request);
    const cap = await verifyTurnstile(env, request, b.captcha);
    if (!cap.ok) return json({ error: cap.error }, 400);

    const email = normalizeEmail(b.email);
    const password = String(b.password || "");
    const name = (b.name || "").trim().slice(0, 60) || null;
    if (!EMAIL_RE.test(email)) return json({ error: "invalid_email" }, 400);
    const isOwner = (await countUsers(env)) === 0 && normalizeEmail(env.OWNER_EMAIL || "") === email;
    const minLen = minPasswordLengthForRole(isOwner ? "owner" : "member");
    if (password.length < minLen) return json({ error: "password_too_short", min: minLen }, 400);

    const passHash = await hashPassword(password);
    if (await env.DB.prepare(`SELECT id FROM users WHERE email = ?1`).bind(email).first()) {
      // Cegah enumerasi email terdaftar: tetap jalankan PBKDF2 di atas dan balas pesan generik yang sama
      return json({ ok: true, status: "pending", message: "Pendaftaran diterima. Tunggu persetujuan owner." }, 201);
    }

    const id = crypto.randomUUID(), t = now();
    const ins = await env.DB.prepare(
      `INSERT OR IGNORE INTO users (id,email,name,pass_hash,role,status,created_at,approved_at,approved_by)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`
    ).bind(id, email, name, passHash, isOwner ? "owner" : "member",
      isOwner ? "approved" : "pending", t, isOwner ? t : null, isOwner ? "bootstrap" : null).run();
    if (ins && ins.meta && ins.meta.changes === 0) {
      return json({ ok: true, status: "pending", message: "Pendaftaran diterima. Tunggu persetujuan owner." }, 201);
    }

    await audit(env, { id, email }, "user.register", email, { owner: isOwner }, request);

    if (!isOwner) return json({ ok: true, status: "pending", message: "Pendaftaran diterima. Tunggu persetujuan owner." }, 201);
    const token = await createSession(env, id, request, ipOf(request));
    return jsonWithCookies(
      { ok: true, status: "approved", user: { id, email, name, role: "owner", totp: false } },
      201,
      sessionCookieHeaders(token, request),
    );
  }

  if (p === "/api/auth/login" && method === "POST") {
    const b = await readJsonObject(request);
    const email = normalizeEmail(b.email);
    const password = String(b.password || "");
    const ip = ipOf(request);

    const rlIp = await hitRate(env, "login|" + normalizeClientIpBucket(ip), 30, 15 * 60_000);
    if (!rlIp.ok) return json({ error: "too_many_requests", retry_after: rlIp.retry }, 429, { "retry-after": String(rlIp.retry) });

    const cap = await verifyTurnstile(env, request, b.captcha);
    if (!cap.ok) return json({ error: cap.error }, 400);

    const rl = await hitLogin(env, ip, email);
    if (rl.blocked) return json({ error: "too_many_attempts", retry_after: rl.retry }, 429, { "retry-after": String(rl.retry) });
    if (rl.delayMs > 0 && env.SKIP_LOGIN_DELAY !== "1") {
      await new Promise((r) => setTimeout(r, rl.delayMs));
    }

    const user = await env.DB.prepare(
      `SELECT id,email,name,role,status,pass_hash,totp_enabled FROM users WHERE email = ?1`
    ).bind(email).first();

    let ok = false;
    if (user) ok = await verifyPassword(password, user.pass_hash);
    else await hashPassword(password);
    if (!user || !ok) {
      const f = await failLogin(env, rl.key, rl.acctKey);
      await audit(env, null, "login.fail", email, { ip }, request);
      return json({ error: "invalid_credentials", ...f }, 401);
    }

    if (user.status === "pending") return json({ error: "pending_approval" }, 403);
    if (user.status === "rejected") return json({ error: "registration_rejected" }, 403);
    if (user.status === "suspended") return json({ error: "account_suspended" }, 403);

    await clearLogin(env, rl.key, rl.acctKey);

    if (user.totp_enabled) {
      const ticket = randomToken(24);
      await env.DB.prepare(
        `INSERT INTO login_tickets (token_hash,user_id,created_at,expires_at) VALUES (?1,?2,?3,?4)`
      ).bind(await sha256Hex(ticket), user.id, now(), now() + 5 * 60_000).run();
      await audit(env, user, "login.otp_required", user.email, null, request);
      return json({ ok: true, otp_required: true, ticket });
    }

    const ua = (request.headers.get("user-agent") || "").slice(0, 200);
    const newDevice = await detectNewDevice(env, user.id, ip, ua);
    const token = await createSession(env, user.id, request, ip);
    await audit(env, user, "login.ok", user.email, newDevice ? { new_device: true } : null, request);
    if (newDevice) await audit(env, user, "login.new_device", user.email, { ip, ua: ua.slice(0, 100) }, request);
    return jsonWithCookies(
      { ok: true, new_device: newDevice, user: { id: user.id, email: user.email, name: user.name, role: user.role, totp: false } },
      200,
      sessionCookieHeaders(token, request),
    );
  }

  /* ---------- 2FA opsional (TOTP) ---------- */
  if (p === "/api/auth/2fa" && method === "GET") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const row = await env.DB.prepare(`SELECT totp_enabled FROM users WHERE id = ?1`).bind(me.id).first();
    const left = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM recovery_codes WHERE user_id = ?1 AND used_at IS NULL`
    ).bind(me.id).first();
    return json({ enabled: !!(row && row.totp_enabled), recovery_left: left ? left.n : 0 });
  }

  if (p === "/api/auth/2fa/setup" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "2fa-set|" + me.id, 10, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const existing2fa = await env.DB.prepare(`SELECT pass_hash, totp_enabled FROM users WHERE id = ?1`).bind(me.id).first();
    if (existing2fa && existing2fa.totp_enabled) {
      return json({ error: "totp_already_enabled", note: "Nonaktifkan 2FA dengan password terlebih dahulu." }, 403);
    }
    if (!existing2fa || !(await verifyPassword(String(b.password || ""), existing2fa.pass_hash))) {
      return json({ error: "invalid_credentials" }, 401);
    }
    if (!isVaultConfigured(env)) return json({ error: "vault_unconfigured" }, 503);
    const secret = newSecret();
    const storedSecret = await encryptVaultField(env, secret, `totp:${me.id}`);
    if (!storedSecret) return json({ error: "vault_unconfigured" }, 503);
    await env.DB.prepare(`UPDATE users SET totp_secret = ?2, totp_enabled = 0 WHERE id = ?1`)
      .bind(me.id, storedSecret).run();
    await audit(env, me, "2fa.setup", me.email, null, request);
    return json({ ok: true, secret, otpauth: otpauthUri(secret, me.email) });
  }

  if (p === "/api/auth/2fa/enable" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "2fa-en|" + me.id, 10, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const row = await env.DB.prepare(`SELECT pass_hash, totp_secret, totp_enabled FROM users WHERE id = ?1`).bind(me.id).first();
    if (row && row.totp_enabled) return json({ error: "totp_already_enabled", note: "2FA sudah aktif." }, 403);
    if (!row || !(await verifyPassword(String(b.password || ""), row.pass_hash))) {
      return json({ error: "invalid_credentials" }, 401);
    }
    if (!row.totp_secret) return json({ error: "setup_required" }, 400);
    const plainSecret = await decryptVaultField(env, row.totp_secret, `totp:${me.id}`);
    const cleanCode = String(b.code || "").replace(/\D/g, "");
    if (!plainSecret || !(await verifyTotp(plainSecret, cleanCode))) return json({ error: "invalid_code" }, 400);
    const once = await hitRate(env, `totp-used|${me.id}|${cleanCode}`, 1, 90_000);
    if (!once.ok) return json({ error: "invalid_code" }, 400);

    const codes = recoveryCodes(8);
    const curHash = await getCurrentSessionHash(request);
    const stmts = [
      env.DB.prepare(`DELETE FROM recovery_codes WHERE user_id = ?1`).bind(me.id),
    ];
    for (const c of codes) {
      stmts.push(
        env.DB.prepare(`INSERT INTO recovery_codes (id,user_id,code_hash) VALUES (?1,?2,?3)`)
          .bind(crypto.randomUUID(), me.id, await sha256Hex(me.id + "|" + c.replace(/-/g, "").toLowerCase())),
      );
    }
    stmts.push(
      env.DB.prepare(`UPDATE users SET totp_enabled = 1 WHERE id = ?1`).bind(me.id),
      env.DB.prepare(`DELETE FROM login_tickets WHERE user_id = ?1`).bind(me.id),
      curHash
        ? env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2`).bind(me.id, curHash)
        : env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1`).bind(me.id),
    );
    await env.DB.batch(stmts);
    await audit(env, me, "2fa.enable", me.email, null, request);
    return json({ ok: true, recovery_codes: codes, note: "Simpan kode cadangan; hanya tampil sekali." });
  }

  if (p === "/api/auth/2fa/disable" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "2fa-dis|" + me.id, 10, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const row = await env.DB.prepare(
      `SELECT pass_hash, totp_secret, totp_enabled FROM users WHERE id = ?1`
    ).bind(me.id).first();
    if (!row || !(await verifyPassword(String(b.password || ""), row.pass_hash)))
      return json({ error: "invalid_credentials" }, 401);

    if (row.totp_enabled) {
      const step = await verifyStepUp2fa(env, me.id, row.totp_secret, b.code);
      if (!step.ok) return json({ error: step.error }, 401);
    }

    const curHash = await getCurrentSessionHash(request);
    const stmts = [
      env.DB.prepare(`UPDATE users SET totp_secret = NULL, totp_enabled = 0 WHERE id = ?1`).bind(me.id),
      env.DB.prepare(`DELETE FROM recovery_codes WHERE user_id = ?1`).bind(me.id),
      curHash
        ? env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2`).bind(me.id, curHash)
        : env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1`).bind(me.id),
    ];
    await env.DB.batch(stmts);
    await audit(env, me, "2fa.disable", me.email, null, request);
    return json({ ok: true });
  }

  if (p === "/api/auth/2fa/verify" && method === "POST") {
    const rl = await hitRate(env, "2fa|" + normalizeClientIpBucket(ipOf(request)), 20, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const ticket = String(b.ticket || "");
    const code = String(b.code || "").trim();
    if (!ticket || !code) return json({ error: "ticket_and_code_required" }, 400);

    const tHash = await sha256Hex(ticket);
    const t = await env.DB.prepare(
      `SELECT token_hash, user_id, expires_at, used_at FROM login_tickets WHERE token_hash = ?1`
    ).bind(tHash).first();
    if (!t) return json({ error: "invalid_ticket" }, 400);
    if (t.used_at) return json({ error: "ticket_used" }, 400);
    if (t.expires_at <= now()) return json({ error: "ticket_expired" }, 400);

    const u = await env.DB.prepare(
      `SELECT id,email,name,role,status,totp_secret,totp_enabled FROM users WHERE id = ?1`
    ).bind(t.user_id).first();
    if (!u || u.status !== "approved") return json({ error: "account_unavailable" }, 403);
    const userRl = await hitRate(env, `2fa-user|${u.id}`, 15, 15 * 60_000);
    if (!userRl.ok) return json({ error: "too_many_requests", retry_after: userRl.retry }, 429);

    const cleanCode = code.replace(/\D/g, "");
    const plainSecret = u.totp_secret ? await decryptVaultField(env, u.totp_secret, `totp:${u.id}`) : null;
    let passed = plainSecret ? await verifyTotp(plainSecret, cleanCode) : false;
    if (passed) {
      const once = await hitRate(env, `totp-used|${u.id}|${cleanCode}`, 1, 90_000);
      if (!once.ok) passed = false;
    }
    if (!passed) {
      const rcHash = await sha256Hex(u.id + "|" + code.replace(/-/g, "").toLowerCase());
      const rcRes = await env.DB.prepare(
        `UPDATE recovery_codes SET used_at = ?3 WHERE user_id = ?1 AND code_hash = ?2 AND used_at IS NULL`
      ).bind(u.id, rcHash, now()).run();
      if (rcRes && rcRes.meta && rcRes.meta.changes === 1) {
        passed = true;
      }
    }
    if (!passed) {
      // Ikat brute-force counter langsung ke ticket: hanguskan ticket pada kegagalan ke-5
      const ticketTry = await hitRate(env, `2fa-ticket-fail|${tHash}`, 4, 10 * 60_000);
      if (!ticketTry.ok) {
        await env.DB.prepare(`UPDATE login_tickets SET used_at = ?2 WHERE token_hash = ?1`).bind(tHash, now()).run();
        await audit(env, u, "login.2fa_burned", u.email, null, request);
        return json({ error: "ticket_expired", note: "Terlalu banyak percobaan salah, tiket hangus. Login ulang." }, 401);
      }
      return json({ error: "invalid_code" }, 401);
    }

    const tRes = await env.DB.prepare(
      `UPDATE login_tickets SET used_at = ?2 WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2`
    ).bind(tHash, now()).run();
    if (!tRes || !tRes.meta || tRes.meta.changes !== 1) {
      return json({ error: "ticket_used" }, 400);
    }
    const ip = ipOf(request);
    const ua = (request.headers.get("user-agent") || "").slice(0, 200);
    const newDevice = await detectNewDevice(env, u.id, ip, ua);
    const token = await createSession(env, u.id, request, ip);
    await audit(env, u, "login.2fa_ok", u.email, newDevice ? { new_device: true } : null, request);
    if (newDevice) await audit(env, u, "login.new_device", u.email, { ip, ua: ua.slice(0, 100) }, request);
    return jsonWithCookies({
      ok: true,
      new_device: newDevice,
      user: { id: u.id, email: u.email, name: u.name, role: u.role, totp: true },
    }, 200, sessionCookieHeaders(token, request));
  }

  if (p === "/api/auth/logout" && method === "POST") {
    await destroySession(env, request);
    return jsonWithCookies({ ok: true }, 200, clearCookieHeaders(request));
  }

  if (p === "/api/auth/forgot" && method === "POST") {
    const rlIp = await hitRate(env, "forgot|" + normalizeClientIpBucket(ipOf(request)), 3, 3600_000);
    if (!rlIp.ok) return json({ error: "too_many_requests", retry_after: rlIp.retry }, 429, { "retry-after": String(rlIp.retry) });
    const b = await readJsonObject(request);
    const cap = await verifyTurnstile(env, request, b.captcha);
    if (!cap.ok) return json({ error: cap.error }, 400);

    const email = normalizeEmail(b.email);
    const user = await env.DB.prepare(`SELECT id,email FROM users WHERE email = ?1`).bind(email).first();
    if (user) {
      const open = await env.DB.prepare(
        `SELECT id FROM password_resets WHERE user_id = ?1 AND used_at IS NULL AND token_hash IS NULL`
      ).bind(user.id).first();
      if (!open) {
        await env.DB.prepare(
          `INSERT INTO password_resets (id,user_id,token_hash,source,created_at,expires_at,used_at)
           VALUES (?1,?2,NULL,'self',?3,0,NULL)`
        ).bind(crypto.randomUUID(), user.id, now()).run();
      }
      await audit(env, null, "password.forgot", email, null, request);
    }
    return json({ ok: true, message: "Permintaan dikirim. Owner akan mengirim tautan reset." });
  }

  if (p === "/api/auth/reset" && method === "POST") {
    const rlIp = await hitRate(env, "reset|" + normalizeClientIpBucket(ipOf(request)), 10, 15 * 60_000);
    if (!rlIp.ok) return json({ error: "too_many_requests", retry_after: rlIp.retry }, 429, { "retry-after": String(rlIp.retry) });
    const b = await readJsonObject(request);
    const token = String(b.token || "").trim();
    const next = String(b.next || "");
    if (!token) return json({ error: "token_required" }, 400);

    const row = await env.DB.prepare(
      `SELECT id,user_id,expires_at,used_at FROM password_resets WHERE token_hash = ?1`
    ).bind(await sha256Hex(token)).first();
    if (!row) return json({ error: "invalid_token" }, 400);
    if (row.used_at) return json({ error: "token_used" }, 400);
    if (row.expires_at <= now()) return json({ error: "token_expired" }, 400);

    const uRow = await env.DB.prepare(`SELECT email, role, status FROM users WHERE id = ?1`).bind(row.user_id).first();
    if (!uRow || uRow.status !== "approved") {
      return json({ error: "account_unavailable" }, 403);
    }
    const minLen = minPasswordLengthForRole(uRow.role || "member");
    if (next.length < minLen) return json({ error: "password_too_short", min: minLen }, 400);

    const t = now();
    const claim = await env.DB.prepare(
      `UPDATE password_resets SET used_at = ?2 WHERE id = ?1 AND used_at IS NULL AND expires_at > ?2`
    ).bind(row.id, t).run();
    if (!claim || !claim.meta || claim.meta.changes !== 1) {
      return json({ error: "token_used" }, 400);
    }
    await env.DB.batch([
      env.DB.prepare(`UPDATE users SET pass_hash = ?2 WHERE id = ?1`).bind(row.user_id, await hashPassword(next)),
      env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1`).bind(row.user_id),
      env.DB.prepare(`DELETE FROM login_tickets WHERE user_id = ?1`).bind(row.user_id),
      env.DB.prepare(`DELETE FROM passkeys WHERE user_id = ?1`).bind(row.user_id),
      env.DB.prepare(`DELETE FROM webauthn_challenges WHERE user_id = ?1`).bind(row.user_id),
      env.DB.prepare(`UPDATE api_keys SET revoked_at = ?2 WHERE user_id = ?1 AND revoked_at IS NULL`).bind(row.user_id, t),
      env.DB.prepare(`UPDATE webhooks SET active = 0 WHERE address IN (SELECT address FROM inboxes WHERE user_id = ?1) AND active = 1`).bind(row.user_id),
      env.DB.prepare(`UPDATE telegram_settings SET enabled = 0, updated_at = ?2 WHERE user_id = ?1 AND enabled = 1`).bind(row.user_id, t),
      env.DB.prepare(`DELETE FROM password_resets WHERE user_id = ?1 AND used_at IS NULL`).bind(row.user_id),
    ]);
    await audit(env, null, "password.reset", uRow ? uRow.email : null, { user_id: row.user_id }, request);
    return json({ ok: true, webhooks_disabled: true, telegram_disabled: true });
  }

  if (p === "/api/auth/password" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "pw|" + me.id, 10, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const next = String(b.next || "");
    const minLen = minPasswordLengthForRole(me.role);
    if (next.length < minLen) return json({ error: "password_too_short", min: minLen }, 400);
    const row = await env.DB.prepare(
      `SELECT pass_hash, totp_secret, totp_enabled FROM users WHERE id = ?1`
    ).bind(me.id).first();
    if (!row || !(await verifyPassword(String(b.current || ""), row.pass_hash)))
      return json({ error: "invalid_credentials" }, 401);
    if (row.totp_enabled) {
      const step = await verifyStepUp2fa(env, me.id, row.totp_secret, b.code);
      if (!step.ok) return json({ error: step.error }, 401);
    }

    const t = now();
    await env.DB.batch([
      env.DB.prepare(`UPDATE users SET pass_hash = ?2 WHERE id = ?1`).bind(me.id, await hashPassword(next)),
      env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1`).bind(me.id),
      env.DB.prepare(`DELETE FROM login_tickets WHERE user_id = ?1`).bind(me.id),
      env.DB.prepare(`DELETE FROM passkeys WHERE user_id = ?1`).bind(me.id),
      env.DB.prepare(`DELETE FROM webauthn_challenges WHERE user_id = ?1`).bind(me.id),
      env.DB.prepare(`UPDATE api_keys SET revoked_at = ?2 WHERE user_id = ?1 AND revoked_at IS NULL`).bind(me.id, t),
      env.DB.prepare(`UPDATE webhooks SET active = 0 WHERE address IN (SELECT address FROM inboxes WHERE user_id = ?1) AND active = 1`).bind(me.id),
      env.DB.prepare(`UPDATE telegram_settings SET enabled = 0, updated_at = ?2 WHERE user_id = ?1 AND enabled = 1`).bind(me.id, t),
      env.DB.prepare(`DELETE FROM password_resets WHERE user_id = ?1 AND used_at IS NULL`).bind(me.id),
    ]);
    await audit(env, me, "password.change", me.email, null, request);
    const nextTok = await createSession(env, me.id, request, ipOf(request));
    return jsonWithCookies({ ok: true, webhooks_disabled: true, telegram_disabled: true }, 200, sessionCookieHeaders(nextTok, request));
  }

  if (p === "/api/auth/sessions" && method === "GET") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const curHash = await getCurrentSessionHash(request);
    const { results } = await env.DB.prepare(
      `SELECT token_hash, user_agent, ip, created_at, expires_at
         FROM sessions WHERE user_id = ?1 AND expires_at > ?2
        ORDER BY created_at DESC LIMIT 30`
    ).bind(me.id, now()).all();
    return json({
      sessions: (results || []).map((s) => ({
        id: String(s.token_hash || "").slice(0, 12),
        user_agent: s.user_agent || "Perangkat tidak dikenal",
        ip: s.ip || "—",
        created_at: s.created_at,
        expires_at: s.expires_at,
        current: !!curHash && s.token_hash === curHash,
      })),
    });
  }

  if (p === "/api/auth/sessions" && method === "DELETE") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const curHash = await getCurrentSessionHash(request);
    const res = curHash
      ? await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2`).bind(me.id, curHash).run()
      : await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1`).bind(me.id).run();
    const revoked = (res && res.meta && res.meta.changes) || 0;
    await audit(env, me, "session.revoke_others", me.email, { revoked }, request);
    return json({ ok: true, revoked });
  }

  /* ---------- Passkeys / WebAuthn ---------- */
  if (p === "/api/auth/passkeys" && method === "GET") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const { results } = await env.DB.prepare(
      `SELECT id, label, alg, created_at, last_used FROM passkeys WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 20`
    ).bind(me.id).all();
    return json({ passkeys: results || [] });
  }

  if (p === "/api/auth/passkeys/register/options" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "pk-reg-opt|" + me.id, 15, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);

    const b = await readJsonObject(request);
    const uRow = await env.DB.prepare(
      `SELECT pass_hash, totp_secret, totp_enabled FROM users WHERE id = ?1`
    ).bind(me.id).first();
    if (!uRow || !(await verifyPassword(String(b.password || ""), uRow.pass_hash))) {
      return json({ error: "invalid_credentials" }, 401);
    }
    if (uRow.totp_enabled) {
      const step = await verifyStepUp2fa(env, me.id, uRow.totp_secret, b.code);
      if (!step.ok) return json({ error: step.error }, 401);
    }

    const cnt = await env.DB.prepare(`SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?1`).bind(me.id).first();
    if ((cnt ? cnt.n : 0) >= 10) return json({ error: "passkey_limit_reached", max: 10 }, 400);

    const chBytes = new Uint8Array(32);
    crypto.getRandomValues(chBytes);
    const challenge = bytesToB64u(chBytes);
    const t = now();
    await env.DB.prepare(
      `INSERT INTO webauthn_challenges (challenge, user_id, kind, expires_at) VALUES (?1, ?2, 'register', ?3)`
    ).bind(challenge, me.id, t + 5 * 60_000).run();

    const { results: existing } = await env.DB.prepare(
      `SELECT id, transports FROM passkeys WHERE user_id = ?1`
    ).bind(me.id).all();
    const rpId = rpIdFor(request);
    return json({
      rp: { name: "menyurat", id: rpId },
      user: {
        id: bytesToB64u(new TextEncoder().encode(me.id)),
        name: me.email,
        displayName: me.name || me.email,
      },
      challenge,
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      timeout: 60000,
      attestation: "none",
      authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" },
      excludeCredentials: (existing || []).map((x) => {
        let tr = [];
        try { if (x.transports) tr = JSON.parse(x.transports); } catch {}
        return { type: "public-key", id: x.id, transports: Array.isArray(tr) ? tr : [] };
      }),
    });
  }

  if (p === "/api/auth/passkeys/register/verify" && method === "POST") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const rl = await hitRate(env, "pk-reg-ver|" + me.id, 15, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);

    const b = await readJsonObject(request);
    const id = String(b.id || "").trim();
    const clientDataB64 = String(b.clientDataJSON || "");
    const authDataB64 = String(b.authenticatorData || "");
    const pubKeyB64 = String(b.publicKey || "");
    const alg = Number(b.alg);
    const label = String(b.label || "").trim().slice(0, 60) || "Passkey";
    if (!id || !clientDataB64 || !authDataB64 || !pubKeyB64 || (alg !== -7 && alg !== -257)) {
      return json({ error: "invalid_passkey_payload" }, 400);
    }

    let clientDataBytes, authDataBytes, credIdBytes;
    try {
      clientDataBytes = b64uToBytes(clientDataB64);
      authDataBytes = b64uToBytes(authDataB64);
      credIdBytes = b64uToBytes(id);
    } catch {
      return json({ error: "invalid_encoding" }, 400);
    }

    let chFromClient = "";
    try { chFromClient = String(JSON.parse(new TextDecoder().decode(clientDataBytes)).challenge || ""); } catch {}
    if (!chFromClient) return json({ error: "invalid_client_data" }, 400);

    const t = now();
    const claim = await env.DB.prepare(
      `DELETE FROM webauthn_challenges WHERE challenge = ?1 AND user_id = ?2 AND kind = 'register' AND expires_at > ?3`
    ).bind(chFromClient, me.id, t).run();
    if (!claim || !claim.meta || claim.meta.changes !== 1) {
      return json({ error: "challenge_invalid_or_expired" }, 400);
    }

    const rpId = rpIdFor(request);
    const cd = verifyClientData(clientDataBytes, "webauthn.create", chFromClient, allowedOriginsFor(request), rpId);
    if (!cd.ok) return json({ error: cd.error }, 400);

    const ad = await verifyAuthenticatorData(authDataBytes, rpId, credIdBytes, {
      requireUV: true,
      expectedSpkiB64u: pubKeyB64,
      alg,
    });
    if (!ad.ok) return json({ error: ad.error }, 400);

    try { await importSpkiKey(pubKeyB64, alg); }
    catch { return json({ error: "invalid_public_key" }, 400); }

    const cnt = await env.DB.prepare(`SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?1`).bind(me.id).first();
    if ((cnt ? cnt.n : 0) >= 10) return json({ error: "passkey_limit_reached", max: 10 }, 400);
    if (await env.DB.prepare(`SELECT id FROM passkeys WHERE id = ?1`).bind(id).first()) {
      return json({ error: "passkey_already_registered" }, 409);
    }

    const transports = Array.isArray(b.transports) ? JSON.stringify(b.transports.slice(0, 6)) : null;
    await env.DB.prepare(
      `INSERT INTO passkeys (id, user_id, label, public_key, alg, sign_count, transports, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
    ).bind(id, me.id, label, pubKeyB64, alg, ad.signCount, transports, t).run();
    await audit(env, me, "passkey.register", me.email, { label, alg }, request);
    return json({ ok: true, id, label }, 201);
  }

  const mPk = p.match(/^\/api\/auth\/passkeys\/([^/]+)$/);
  if (mPk && method === "DELETE") {
    const me = await currentUser(env, request);
    if (!me) return json({ error: "unauthorized" }, 401);
    if (me.authType !== "session") return json({ error: "session_required" }, 403);
    const pkId = decodePathParam(mPk[1]);
    const res = await env.DB.prepare(`DELETE FROM passkeys WHERE id = ?1 AND user_id = ?2`).bind(pkId, me.id).run();
    if (!res || !res.meta || res.meta.changes !== 1) return json({ error: "not_found" }, 404);
    await audit(env, me, "passkey.delete", me.email, { id: pkId.slice(0, 16) }, request);
    return json({ ok: true });
  }

  if (p === "/api/auth/passkeys/login/options" && method === "POST") {
    const rl = await hitRate(env, "pk-log-opt|" + normalizeClientIpBucket(ipOf(request)), 30, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const chBytes = new Uint8Array(32);
    crypto.getRandomValues(chBytes);
    const challenge = bytesToB64u(chBytes);
    const t = now();
    await env.DB.prepare(
      `INSERT INTO webauthn_challenges (challenge, user_id, kind, expires_at) VALUES (?1, NULL, 'login', ?2)`
    ).bind(challenge, t + 5 * 60_000).run();

    // Return empty allowCredentials (discoverable passkey flow) so unauthenticated
    // callers cannot enumerate passkey enrollment or credential IDs by email.
    return json({
      challenge,
      rpId: rpIdFor(request),
      timeout: 60000,
      userVerification: "required",
      allowCredentials: [],
    });
  }

  if (p === "/api/auth/passkeys/login/verify" && method === "POST") {
    const ip = ipOf(request);
    const rl = await hitRate(env, "pk-log-ver|" + normalizeClientIpBucket(ip), 30, 15 * 60_000);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);

    const b = await readJsonObject(request);
    const id = String(b.id || "").trim();
    const clientDataB64 = String(b.clientDataJSON || "");
    const authDataB64 = String(b.authenticatorData || "");
    const sigB64 = String(b.signature || "");
    if (!id || !clientDataB64 || !authDataB64 || !sigB64) {
      return json({ error: "invalid_passkey_payload" }, 400);
    }

    let clientDataBytes, authDataBytes, sigBytes;
    try {
      clientDataBytes = b64uToBytes(clientDataB64);
      authDataBytes = b64uToBytes(authDataB64);
      sigBytes = b64uToBytes(sigB64);
    } catch {
      return json({ error: "invalid_encoding" }, 400);
    }

    let chFromClient = "";
    try { chFromClient = String(JSON.parse(new TextDecoder().decode(clientDataBytes)).challenge || ""); } catch {}
    if (!chFromClient) return json({ error: "invalid_client_data" }, 400);

    const t = now();
    const claim = await env.DB.prepare(
      `DELETE FROM webauthn_challenges WHERE challenge = ?1 AND kind = 'login' AND expires_at > ?2`
    ).bind(chFromClient, t).run();
    if (!claim || !claim.meta || claim.meta.changes !== 1) {
      return json({ error: "challenge_invalid_or_expired" }, 400);
    }

    const rpId = rpIdFor(request);
    const cd = verifyClientData(clientDataBytes, "webauthn.get", chFromClient, allowedOriginsFor(request), rpId);
    if (!cd.ok) return json({ error: cd.error }, 400);

    const pk = await env.DB.prepare(
      `SELECT id, user_id, public_key, alg, sign_count FROM passkeys WHERE id = ?1`
    ).bind(id).first();
    if (!pk) return json({ error: "passkey_not_found" }, 401);

    const u = await env.DB.prepare(
      `SELECT id, email, name, role, status, totp_enabled FROM users WHERE id = ?1`
    ).bind(pk.user_id).first();
    if (!u || u.status !== "approved") return json({ error: "account_unavailable" }, 403);

    const ad = await verifyAuthenticatorData(authDataBytes, rpId, null, { requireUV: true });
    if (!ad.ok) return json({ error: ad.error }, 401);

    const sigOk = await verifyAssertionSignature(pk.public_key, pk.alg, authDataBytes, clientDataBytes, sigBytes);
    if (!sigOk) {
      await audit(env, u, "login.passkey_fail", u.email, { ip }, request);
      return json({ error: "invalid_signature" }, 401);
    }

    if ((pk.sign_count > 0 || ad.signCount > 0) && ad.signCount <= pk.sign_count) {
      await audit(env, u, "login.passkey_cloned", u.email, { stored: pk.sign_count, got: ad.signCount }, request);
      return json({ error: "passkey_sign_count_anomaly" }, 401);
    }

    const nextCount = Math.max(pk.sign_count || 0, ad.signCount || 0);
    await env.DB.prepare(`UPDATE passkeys SET sign_count = ?2, last_used = ?3 WHERE id = ?1`).bind(pk.id, nextCount, t).run();

    if (u.totp_enabled) {
      const ticket = randomToken(24);
      await env.DB.prepare(
        `INSERT INTO login_tickets (token_hash,user_id,created_at,expires_at) VALUES (?1,?2,?3,?4)`
      ).bind(await sha256Hex(ticket), u.id, t, t + 5 * 60_000).run();
      await audit(env, u, "login.passkey_otp_required", u.email, null, request);
      return json({ ok: true, otp_required: true, ticket });
    }

    const ua = (request.headers.get("user-agent") || "").slice(0, 200);
    const newDevice = await detectNewDevice(env, u.id, ip, ua);
    const token = await createSession(env, u.id, request, ip);
    await audit(env, u, "login.passkey_ok", u.email, newDevice ? { new_device: true } : null, request);
    if (newDevice) await audit(env, u, "login.new_device", u.email, { ip, ua: ua.slice(0, 100) }, request);
    return jsonWithCookies({
      ok: true,
      new_device: newDevice,
      user: { id: u.id, email: u.email, name: u.name, role: u.role, totp: !!u.totp_enabled },
    }, 200, sessionCookieHeaders(token, request));
  }

  return json({ error: "not_found" }, 404);
}
