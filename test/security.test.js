// test/security.test.js — Security & regression test suite: Login Lockout, CSRF Guard, Webhook SSRF, MIME Sanitization, and Guest HTML Isolation
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import worker, {
  generatePersona,
  localPartFromPersona,
  generateFixedPassword,
  getPersonaPoolStats,
  isValidCsrfRequest,
  isSafeWebhookUrl,
  isSafePublicIpv6,
  resolveAndValidateWebhookHost,
  safeAttachmentMime,
  cspForHtml,
  hitRate,
  hitLogin,
  failLogin,
  clearLogin,
  canSee,
  isVaultConfigured,
  encryptVaultField,
  decryptVaultField,
  extractOtpServer,
  detectServiceFromEmail,
  classifyEmail,
  ensureInbox,
  inboxRowOrRestoreFromMatrix,
  derToP1363,
  verifyClientData,
  verifyAuthenticatorData,
  verifyAssertionSignature,
} from "../src/index.js";
import { parseEmail } from "../src/mime.js";
import { hashPassword, sha256Hex } from "../src/auth.js";

// Lightweight in-memory D1 mock for auth/lockout integration tests
function createMockEnv() {
  const loginAttempts = new Map();
  const rateLimits = new Map();
  const users = new Map();

  const db = {
    prepare(sql) {
      return {
        _args: [],
        bind(...args) {
          this._args = args;
          return this;
        },
        async first() {
          if (sql.includes("INSERT INTO login_attempts") && sql.includes("RETURNING")) {
            const [key, t, windowMs, maxAttempts, lockMs] = this._args;
            const prev = loginAttempts.get(key);
            if (!prev || (t - prev.window_start) > windowMs) {
              const row = { count: 1, window_start: t, locked_until: 0 };
              loginAttempts.set(key, row);
              return { count: row.count, locked_until: row.locked_until };
            }
            prev.count += 1;
            if (prev.count >= maxAttempts) prev.locked_until = t + lockMs;
            return { count: prev.count, locked_until: prev.locked_until };
          }
          if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
            const [key, t, windowMs] = this._args;
            const prev = rateLimits.get(key);
            if (!prev || t - prev.window_start > windowMs) {
              const row = { count: 1, window_start: t };
              rateLimits.set(key, row);
              return { ...row };
            }
            prev.count += 1;
            return { ...prev };
          }
          if (sql.includes("FROM login_attempts WHERE rl_key")) {
            return loginAttempts.get(this._args[0]) || null;
          }
          if (sql.includes("FROM rate_limits WHERE rl_key")) {
            return rateLimits.get(this._args[0]) || null;
          }
          if (sql.includes("FROM users WHERE email")) {
            return users.get(this._args[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.includes("INSERT INTO login_attempts")) {
            const [key, t] = this._args;
            loginAttempts.set(key, { count: 1, window_start: t, locked_until: 0 });
            return { success: true };
          }
          if (sql.includes("UPDATE login_attempts SET count")) {
            const [key, count, locked] = this._args;
            const prev = loginAttempts.get(key) || { window_start: Date.now() };
            loginAttempts.set(key, { count, window_start: prev.window_start, locked_until: locked });
            return { success: true };
          }
          if (sql.includes("DELETE FROM login_attempts")) {
            loginAttempts.delete(this._args[0]);
            return { success: true };
          }
          if (sql.includes("INSERT INTO rate_limits")) {
            const [key, t] = this._args;
            rateLimits.set(key, { count: 1, window_start: t });
            return { success: true };
          }
          if (sql.includes("UPDATE rate_limits SET count = count + 1")) {
            const [key] = this._args;
            const prev = rateLimits.get(key);
            if (prev) prev.count += 1;
            return { success: true };
          }
          return { success: true };
        },
        async all() {
          return { results: [] };
        },
      };
    },
    async batch(stmts) {
      for (const s of stmts) await s.run();
    },
  };

  return { DB: db, _users: users, _loginAttempts: loginAttempts };
}

describe("1. Login + Lockout & Guest /api/auth/me", () => {
  it("returns 200 { user: null } on GET /api/auth/me for unauthenticated guests", async () => {
    const env = createMockEnv();
    const req = new Request("https://menyurat.me/api/auth/me", { method: "GET" });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ user: null });
  });

  it("blocks unauthenticated guests from /api/app-shell and /api/announcement with 401", async () => {
    const env = createMockEnv();
    const resShell = await worker.fetch(new Request("https://menyurat.me/api/app-shell"), env);
    expect(resShell.status).toBe(401);

    const resAnn = await worker.fetch(new Request("https://menyurat.me/api/announcement"), env);
    expect(resAnn.status).toBe(401);
  });

  it("locks account for 15 minutes after 5 failed login attempts and clears on clearLogin", async () => {
    const env = createMockEnv();
    const ip = "203.0.113.42";
    const email = "user@example.com";

    for (let i = 1; i <= 4; i++) {
      const state = await hitLogin(env, ip, email);
      expect(state.blocked).toBe(false);
      const res = await failLogin(env, state.key, state.acctKey);
      expect(res.remaining).toBe(5 - i);
    }

    // 5th failure triggers 15-minute lockout (900 seconds)
    const fifth = await hitLogin(env, ip, email);
    expect(fifth.blocked).toBe(false);
    const lockRes = await failLogin(env, fifth.key, fifth.acctKey);
    expect(lockRes.locked_for).toBe(900);

    // Subsequent check must be blocked
    const blockedState = await hitLogin(env, ip, email);
    expect(blockedState.blocked).toBe(true);
    expect(blockedState.retry).toBeGreaterThan(800);

    // Full end-to-end POST /api/auth/login while locked returns 429 too_many_attempts
    const loginReq = new Request("https://menyurat.me/api/auth/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "origin": "https://menyurat.me",
        "cf-connecting-ip": ip,
      },
      body: JSON.stringify({ email, password: "wrongpassword" }),
    });
    const loginRes = await worker.fetch(loginReq, env);
    expect(loginRes.status).toBe(429);
    const loginJson = await loginRes.json();
    expect(loginJson.error).toBe("too_many_attempts");

    // Clearing login resets lockout
    await clearLogin(env, fifth.key);
    const afterClear = await hitLogin(env, ip, email);
    expect(afterClear.blocked).toBe(false);
  });
});

describe("2. CSRF Guard (isValidCsrfRequest)", () => {
  it("allows safe read methods (GET, HEAD, OPTIONS)", () => {
    const req = new Request("https://menyurat.me/api/domains", {
      method: "GET",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(isValidCsrfRequest(req)).toBe(true);
  });

  it("blocks cross-site state-changing requests (Sec-Fetch-Site: cross-site)", () => {
    const req = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(isValidCsrfRequest(req)).toBe(false);
  });

  it("blocks state-changing requests from untrusted Origin", () => {
    const req = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "origin": "https://evil-attacker.com" },
    });
    expect(isValidCsrfRequest(req)).toBe(false);
  });

  it("allows state-changing requests from same origin or www subdomain", () => {
    const req1 = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "origin": "https://menyurat.me", "sec-fetch-site": "same-origin" },
    });
    const req2 = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "origin": "https://www.menyurat.me" },
    });
    expect(isValidCsrfRequest(req1)).toBe(true);
    expect(isValidCsrfRequest(req2)).toBe(true);
  });

  it("allows state-changing requests authenticated via x-api-key or Bearer mn_ token", () => {
    const reqKey = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "x-api-key": "mn_testkey123", "sec-fetch-site": "cross-site" },
    });
    const reqBearer = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { "authorization": "Bearer mn_testkey123", "origin": "https://cli.example.com" },
    });
    expect(isValidCsrfRequest(reqKey)).toBe(true);
    expect(isValidCsrfRequest(reqBearer)).toBe(true);
  });
});

describe("3. Webhook SSRF Filter (isSafeWebhookUrl)", () => {
  it("blocks loopback, private RFC1918, link-local metadata, CGNAT, IPv6, and integer IP encodings", () => {
    const blockedUrls = [
      "http://127.0.0.1:8080/hook",
      "http://localhost/hook",
      "https://sub.localhost/hook",
      "http://internal.local/hook",
      "http://service.internal/hook",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/hook",
      "http://172.16.0.1/hook",
      "http://172.31.255.255/hook",
      "http://192.168.1.1/hook",
      "http://100.64.0.1/hook",
      "http://0.0.0.0/hook",
      "http://224.0.0.1/hook",
      "http://[::1]/hook",
      "http://[fe80::1]/hook",
      "http://[fc00::1]/hook",
      "http://0x7f000001/hook",
      "http://2130706433/hook",
      "https://my-worker.workers.dev/hook",
      "https://menyurat.me/api/webhook",
      "https://sub.menyurat.me/hook",
      "ftp://example.com/hook",
      "https://user:pass@example.com/hook",
    ];
    for (const u of blockedUrls) {
      expect(isSafeWebhookUrl(u, "menyurat.me")).toBe(false);
    }
  });

  it("allows valid public HTTP/HTTPS webhook destinations", () => {
    expect(isSafeWebhookUrl("https://hooks.slack.com/services/T00/B00/X00", "menyurat.me")).toBe(true);
    expect(isSafeWebhookUrl("https://discord.com/api/webhooks/123456/abcdef", "menyurat.me")).toBe(true);
    expect(isSafeWebhookUrl("https://8.8.8.8/webhook", "menyurat.me")).toBe(true);
  });

  it("blocks DNS rebinding domains that resolve to private/loopback IPs via DoH", async () => {
    const dohFetch = (aRecords, aaaaRecords = []) => async (url) => {
      const isAAAA = String(url).includes("type=AAAA");
      const list = isAAAA
        ? aaaaRecords.map((d) => ({ type: 28, data: d }))
        : aRecords.map((d) => ({ type: 1, data: d }));
      return new Response(JSON.stringify({ Status: 0, Answer: list }), { status: 200 });
    };

    expect(await resolveAndValidateWebhookHost("https://rebind.attacker.com/hook", "menyurat.me", dohFetch(["127.0.0.1"]))).toBe(false);
    expect(await resolveAndValidateWebhookHost("https://meta.attacker.com/hook", "menyurat.me", dohFetch(["169.254.169.254"]))).toBe(false);
    expect(await resolveAndValidateWebhookHost("https://webhook.example.com/hook", "menyurat.me", dohFetch(["93.184.216.34"]))).toBe(true);

    // Dual-stack: public A + private AAAA must be blocked
    expect(await resolveAndValidateWebhookHost("https://dual.attacker.com/hook", "menyurat.me", dohFetch(["93.184.216.34"], ["::1"]))).toBe(false);
    expect(await resolveAndValidateWebhookHost("https://dual2.attacker.com/hook", "menyurat.me", dohFetch(["93.184.216.34"], ["fe80::1"]))).toBe(false);
    expect(await resolveAndValidateWebhookHost("https://dual3.attacker.com/hook", "menyurat.me", dohFetch(["93.184.216.34"], ["::ffff:127.0.0.1"]))).toBe(false);

    // IPv6-only private vs IPv6-only public
    expect(await resolveAndValidateWebhookHost("https://v6priv.attacker.com/hook", "menyurat.me", dohFetch([], ["fc00::1"]))).toBe(false);
    expect(await resolveAndValidateWebhookHost("https://v6pub.example.com/hook", "menyurat.me", dohFetch([], ["2606:2800:220:1:248:1893:25c8:1946"]))).toBe(true);
    expect(isSafePublicIpv6("2606:2800:220:1:248:1893:25c8:1946")).toBe(true);
    expect(isSafePublicIpv6("fd12:3456:789a::1")).toBe(false);
  });
});

describe("4. Owner vs Admin Hierarchy & AES-256-GCM Vault Encryption", () => {
  it("prevents Admin from seeing or modifying Owner or fellow Admin inboxes (canSee)", async () => {
    const env = {
      DB: {
        prepare() {
          return {
            _id: null,
            bind(id) { this._id = id; return this; },
            async first() {
              if (this._id === "owner-1") return { role: "owner" };
              if (this._id === "admin-2") return { role: "admin" };
              if (this._id === "vip-1") return { role: "vip" };
              return { role: "member" };
            },
          };
        },
      },
    };
    const adminUser = { id: "admin-1", role: "admin", authType: "session" };
    const ownerUser = { id: "owner-1", role: "owner", authType: "session" };

    // Admin CANNOT see or touch Owner's inbox or another Admin's inbox
    expect(await canSee(env, adminUser, { address: "god@menyurat.me", user_id: "owner-1" })).toBe(false);
    expect(await canSee(env, adminUser, { address: "peer@menyurat.me", user_id: "admin-2" })).toBe(false);
    // Admin CAN see VIP/Member or their own inbox
    expect(await canSee(env, adminUser, { address: "vip@menyurat.me", user_id: "vip-1" })).toBe(true);
    expect(await canSee(env, adminUser, { address: "own@menyurat.me", user_id: "admin-1" })).toBe(true);
    // Owner CAN see everything
    expect(await canSee(env, ownerUser, { address: "peer@menyurat.me", user_id: "admin-2" })).toBe(true);
  });

  it("encrypts and decrypts AccountMatrix vault fields with AES-256-GCM (enc:v1:...)", async () => {
    const env = { VAULT_SECRET: "unit-test-vault-secret-key-2026" };
    const rawPass = "K9#mP2$vL8@xQ4!zR7";
    const cipher = await encryptVaultField(env, rawPass);
    expect(cipher).toMatch(/^enc:v1:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
    expect(cipher).not.toContain(rawPass);

    const decrypted = await decryptVaultField(env, cipher);
    expect(decrypted).toBe(rawPass);

    // Backward compatibility with legacy plaintext
    expect(await decryptVaultField(env, "legacy-plain")).toBe("legacy-plain");
  });

  it("fails closed when VAULT_SECRET is missing (never falls back to TURNSTILE_SECRET, TURNSTILE_SITE_KEY, or OWNER_EMAIL)", async () => {
    const unconfiguredEnv = {
      TURNSTILE_SECRET: "turnstile-secret-should-not-be-used",
      TURNSTILE_SITE_KEY: "0x4AAAAAAGNUDG7zF2BQ0yYk",
      OWNER_EMAIL: "owner@menyurat.me",
    };
    expect(isVaultConfigured(unconfiguredEnv)).toBe(false);
    expect(await encryptVaultField(unconfiguredEnv, "SensitivePass123!")).toBeNull();

    const validEnv = { VAULT_SECRET: "32-byte-dedicated-vault-secret-key-2026" };
    expect(isVaultConfigured(validEnv)).toBe(true);
    const cipher = await encryptVaultField(validEnv, "SensitivePass123!");
    expect(cipher).toMatch(/^enc:v1:/);
    // Without VAULT_SECRET, decryptVaultField returns null without crashing
    expect(await decryptVaultField(unconfiguredEnv, cipher)).toBeNull();

    // /api/health returns minimal liveness status without leaking vault state or clock
    const resUnconf = await worker.fetch(new Request("https://menyurat.me/api/health"), unconfiguredEnv);
    const unconfBody = await resUnconf.json();
    expect(unconfBody).toEqual({ ok: true });
    expect(unconfBody.vault).toBeUndefined();
    expect(unconfBody.time).toBeUndefined();

    const resConf = await worker.fetch(new Request("https://menyurat.me/api/health"), validEnv);
    expect(await resConf.json()).toEqual({ ok: true });
  });

  it("enforces canonical 301 redirects for http, www, and .html aliases", async () => {
    const env = createMockEnv();

    const httpRes = await worker.fetch(new Request("http://menyurat.me/"), env);
    expect(httpRes.status).toBe(301);
    expect(httpRes.headers.get("location")).toBe("https://menyurat.me/");

    const wwwRes = await worker.fetch(new Request("https://www.menyurat.me/privacy?src=1"), env);
    expect(wwwRes.status).toBe(301);
    expect(wwwRes.headers.get("location")).toBe("https://menyurat.me/privacy?src=1");

    const idxRes = await worker.fetch(new Request("https://menyurat.me/index.html"), env);
    expect(idxRes.status).toBe(301);
    expect(idxRes.headers.get("location")).toBe("https://menyurat.me/");

    const termsRes = await worker.fetch(new Request("https://menyurat.me/terms.html"), env);
    expect(termsRes.status).toBe(301);
    expect(termsRes.headers.get("location")).toBe("https://menyurat.me/terms");
  });

  it("prevents email enumeration on /api/auth/register by returning 201 generic pending message", async () => {
    const env = createMockEnv();
    env._users.set("existing@menyurat.me", { id: "u-1", email: "existing@menyurat.me" });

    const req = new Request("https://menyurat.me/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json", "origin": "https://menyurat.me" },
      body: JSON.stringify({ email: "existing@menyurat.me", password: "ValidPassword123!" }),
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe("pending");
  });
});

describe("5. MIME & Attachment Sanitization", () => {
  it("strips <style>, <script>, and comments from HTML-only emails and extracts real OTP instead of CSS hex codes", () => {
    const rawEmail = [
      "From: IONOS Customer Service <customer@ionos.com>",
      "To: test.user@example.com",
      "Subject: Temporary password request",
      "Content-Type: text/html; charset=utf-8",
      "",
      "<!doctype html><html><head><style>body{color:#333333;background:#001a3c}</style></head>",
      "<body><!-- comment 123456 --><script>var x = 999999;</script>",
      "<p>544654 is your verification code for IONOS.</p></body></html>",
    ].join("\r\n");

    const parsed = parseEmail(rawEmail);
    expect(parsed.text).not.toContain("#333333");
    expect(parsed.text).not.toContain("999999");
    expect(parsed.text).toContain("544654 is your verification code");

    const otp = extractOtpServer(parsed.subject, parsed.text, parsed.html);
    expect(otp).toBe("544654");
  });

  it("downgrades dangerous attachment MIME types (HTML, SVG, JS) to application/octet-stream", () => {
    expect(safeAttachmentMime("text/html; charset=utf-8")).toBe("application/octet-stream");
    expect(safeAttachmentMime("image/svg+xml")).toBe("application/octet-stream");
    expect(safeAttachmentMime("application/javascript")).toBe("application/octet-stream");
    expect(safeAttachmentMime("application/xhtml+xml")).toBe("application/octet-stream");

    expect(safeAttachmentMime("image/png")).toBe("image/png");
    expect(safeAttachmentMime("application/pdf")).toBe("application/pdf");
    expect(safeAttachmentMime("text/plain; charset=utf-8")).toBe("text/plain");
  });
});

describe("5. Guest Landing HTML Isolation ([P1])", () => {
  it("ensures public/index.html contains no dashboard modals, endpoint lists, or dashboard shell markup", () => {
    const indexHtml = fs.readFileSync(path.resolve("public/index.html"), "utf8");
    expect(indexHtml).not.toContain('id="appShell"');
    expect(indexHtml).not.toContain("<dialog");
    expect(indexHtml).not.toContain("/api/new");
    expect(indexHtml).not.toContain("/api/custom");
    expect(indexHtml).not.toContain("/api/inbox/:alamat");
    expect(indexHtml).toContain('href="/privacy"');
    expect(indexHtml).toContain('href="/terms"');
    expect(indexHtml).toContain('id="mobileLoginJump"');
  });
});

describe("6. Hardening Regressions (Atomic hitRate, CSP Hash Key, Schema Completeness)", () => {
  it("enforces atomic hitRate up to limit and blocks on limit + 1", async () => {
    const env = createMockEnv();
    const key = "create|user-1";
    expect((await hitRate(env, key, 3, 60_000)).ok).toBe(true);
    expect((await hitRate(env, key, 3, 60_000)).ok).toBe(true);
    expect((await hitRate(env, key, 3, 60_000)).ok).toBe(true);
    const blocked = await hitRate(env, key, 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retry).toBeGreaterThan(0);
  });

  it("does not collide CSP cache entries for HTML pages with identical length and boundary chars", async () => {
    const htmlA = "<html><script>console.log('aaaa')</script></html>";
    const htmlB = "<html><script>console.log('bbbb')</script></html>";
    expect(htmlA.length).toBe(htmlB.length);
    const cspA = await cspForHtml(htmlA);
    const cspB = await cspForHtml(htmlB);
    expect(cspA).not.toBe(cspB);
  });

  it("keeps schema.sql complete for fresh deployments", () => {
    const schema = fs.readFileSync(path.resolve("schema.sql"), "utf8");
    for (const token of [
      "pinned",
      "is_premium",
      "totp_secret",
      "totp_enabled",
      "recovery_codes",
      "login_tickets",
      "webhooks",
      "announcements",
    ]) {
      expect(schema).toContain(token);
    }
  });

  it("encrypts and decrypts secrets backward-compatibly for 2FA & webhooks (A3)", async () => {
    const env = { VAULT_SECRET: "test-vault-secret-for-unit-tests" };
    const secret = "JBSWY3DPEHPK3PXP";
    const enc = await encryptVaultField(env, secret);
    expect(enc).toMatch(/^enc:v1:/);
    expect(await decryptVaultField(env, enc)).toBe(secret);
    // Legacy plaintext stored before A3 still decrypts cleanly
    expect(await decryptVaultField(env, secret)).toBe(secret);
  });

  it("prevents PATCH /api/inbox/:address from silently unpinning on empty/unrelated body (B1)", () => {
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    expect(inboxSrc).toContain('error: "nothing_to_update"');
    expect(inboxSrc).toContain("if (hasPinned)");
  });

  it("does not cache '/' HTML and returns explicit 503 offline fallback in public/sw.js (B2)", () => {
    const swSrc = fs.readFileSync(path.resolve("public/sw.js"), "utf8");
    expect(swSrc).not.toContain('caches.open(CACHE).then((c) => c.put("/", copy))');
    expect(swSrc).toContain('new Response("Offline", { status: 503');
  });

  it("hides owner/admin reset requests and owner counts from non-owner staff", () => {
    const adminSrc = fs.readFileSync(path.resolve("src/routes/admin.js"), "utf8");
    expect(adminSrc).toContain("AND u.role IN ('vip', 'member')");
    expect(adminSrc).toContain("AND role != 'owner'");
  });

  it("consumes password reset tokens atomically before updating credentials", () => {
    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    expect(authSrc).toContain("UPDATE password_resets SET used_at = ?2 WHERE id = ?1 AND used_at IS NULL AND expires_at > ?2");
    expect(authSrc).toContain("claim.meta.changes !== 1");
  });

  it("enforces strict Content-Security-Policy inside email reader iframe when external images are blocked", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain('http-equiv="Content-Security-Policy"');
    expect(appSrc).toContain('allowExternalImages ? "data: https:" : "data:"');
  });

  it("prevents cross-tenant Matrix email/OTP leaks on expired address reuse", () => {
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const utilsSrc = fs.readFileSync(path.resolve("src/utils.js"), "utf8");
    expect(inboxSrc).toContain("JOIN inboxes i ON i.address = m.inbox");
    expect(inboxSrc).toContain("WHERE m.inbox = ?1 AND i.user_id = ?2");
    expect(utilsSrc).toContain("UPDATE matrix_accounts SET status = 'archived', updated_at = ?3 WHERE address = ?1 AND user_id != ?2 AND status != 'archived'");
  });

  it("enforces permanent address tombstones in ensureInbox (prevents expired address takeover)", async () => {
    const expiredBox = {
      address: "alice@moffe.eu.cc",
      domain: "moffe.eu.cc",
      user_id: "user-a",
      created_at: Date.now() - 86400_000 * 14,
      expires_at: Date.now() - 1000,
      pinned: 0,
      note: "Old owner note",
    };
    const queries = [];
    const mockEnv = {
      INBOX_TTL_SECONDS: "604800",
      DB: {
        prepare(sql) {
          return {
            bind(...args) {
              return {
                async first() {
                  queries.push({ sql, args });
                  if (sql.includes("FROM inboxes WHERE address")) return { ...expiredBox };
                  return null;
                },
                async all() {
                  queries.push({ sql, args });
                  return { results: [] };
                },
                async run() {
                  queries.push({ sql, args });
                  return { meta: { changes: 1 } };
                },
              };
            },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
          return [];
        },
      },
    };

    const takeover = await ensureInbox(mockEnv, "alice@moffe.eu.cc", "moffe.eu.cc", "user-b");
    expect(takeover).toEqual({ conflict: true, address: "alice@moffe.eu.cc", domain: "moffe.eu.cc" });
    expect(queries.some((q) => q.sql.includes("UPDATE inboxes"))).toBe(false);

    const ownerRenew = await ensureInbox(mockEnv, "alice@moffe.eu.cc", "moffe.eu.cc", "user-a");
    expect(ownerRenew.conflict).toBeUndefined();
    expect(ownerRenew.address).toBe("alice@moffe.eu.cc");
    expect(queries.some((q) => q.sql.includes("UPDATE inboxes SET last_seen"))).toBe(true);
  });

  it("blocks unauthorized users from auto-restoring or pinning another user's expired inbox via Matrix", async () => {
    const writes = [];
    const mockEnv = {
      DB: {
        prepare(sql) {
          return {
            bind(...args) {
              return {
                async first() {
                  if (sql.includes("totp_enabled FROM users WHERE id")) {
              return { totp_enabled: 1 };
            }
            if (sql.includes("FROM inboxes WHERE address")) {
                    return {
                      address: "alice@moffe.eu.cc",
                      domain: "moffe.eu.cc",
                      user_id: "user-a",
                      expires_at: Date.now() - 5000,
                      pinned: 0,
                    };
                  }
                  if (sql.includes("FROM matrix_accounts")) {
                    return { user_id: "user-a", service: "Claude", tag: "#VIP" };
                  }
                  return null;
                },
                async run() {
                  writes.push({ sql, args });
                  return { meta: { changes: 1 } };
                },
              };
            },
          };
        },
      },
    };

    const res = await inboxRowOrRestoreFromMatrix(mockEnv, "alice@moffe.eu.cc", { id: "user-b", role: "member" });
    expect(res.user_id).toBe("user-a");
    expect(writes.length).toBe(0);
  });

  it("enforces fail-closed 2FA TOTP setup and owner-scoped SSE single-inbox polling", () => {
    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    expect(authSrc).toContain('if (!isVaultConfigured(env)) return json({ error: "vault_unconfigured" }, 503);');
    expect(authSrc).not.toContain("(await encryptVaultField(env, secret)) || secret");
    expect(inboxSrc).toContain("WHERE m.inbox = ?1 AND i.user_id = ?2 ORDER BY m.received_at DESC LIMIT 200");
  });

  it("blocks takeover of deleted addresses via permanent address_tombstones", async () => {
    const mockEnv = {
      INBOX_TTL_SECONDS: "604800",
      DB: {
        prepare(sql) {
          return {
            bind() {
              return {
                async first() {
                  if (sql.includes("FROM address_tombstones")) {
                    return { address: "deleted@moffe.eu.cc", user_id: "user-a", created_at: Date.now() - 10000 };
                  }
                  return null; // inboxes row was physically deleted
                },
                async run() { return { meta: { changes: 1 } }; },
              };
            },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
          return [];
        },
      },
    };

    const resB = await ensureInbox(mockEnv, "deleted@moffe.eu.cc", "moffe.eu.cc", "user-b");
    expect(resB).toEqual({ conflict: true, address: "deleted@moffe.eu.cc", domain: "moffe.eu.cc" });

    const resA = await ensureInbox(mockEnv, "deleted@moffe.eu.cc", "moffe.eu.cc", "user-a");
    expect(resA.conflict).toBeUndefined();
    expect(resA.address).toBe("deleted@moffe.eu.cc");
  });

  it("enforces TTL message cleanup in cron.js and skips foreign tombstones in Matrix random spawn", () => {
    const cronSrc = fs.readFileSync(path.resolve("src/cron.js"), "utf8");
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const deadQuery = cronSrc.slice(cronSrc.indexOf("FROM messages"), cronSrc.indexOf("LIMIT 25"));
    expect(deadQuery).not.toContain("matrix_accounts");
    expect(inboxSrc).toContain("tombstoneRow(env, candAddr)");
    expect(inboxSrc).not.toContain("ex.expires_at <= t && ex.pinned !== 1");
  });

  it("returns conflict instead of 500 when concurrent ensureInbox hits UNIQUE constraint", async () => {
    const mockEnv = {
      INBOX_TTL_SECONDS: "604800",
      DB: {
        prepare() {
          return {
            bind() {
              return {
                async first() { return null; },
                async run() { return { meta: { changes: 0 } }; },
              };
            },
          };
        },
        async batch() {
          throw new Error("D1_ERROR: UNIQUE constraint failed: inboxes.address");
        },
      },
    };
    const res = await ensureInbox(mockEnv, "race@moffe.eu.cc", "moffe.eu.cc", "user-b");
    expect(res).toEqual({ conflict: true, address: "race@moffe.eu.cc", domain: "moffe.eu.cc" });
  });

  it("cleans up inbox_log on inbox purge, user deletion, and cron retention", () => {
    const utilsSrc = fs.readFileSync(path.resolve("src/utils.js"), "utf8");
    const adminSrc = fs.readFileSync(path.resolve("src/routes/admin.js"), "utf8");
    const cronSrc = fs.readFileSync(path.resolve("src/cron.js"), "utf8");
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    expect(utilsSrc).toContain("DELETE FROM inbox_log WHERE inbox = ?1");
    expect(adminSrc).toContain("DELETE FROM inbox_log WHERE inbox IN");
    expect(cronSrc).toContain("DELETE FROM inbox_log");
    expect(inboxSrc).toContain("DELETE FROM inbox_log WHERE inbox = ?1 AND message_id = ?2");
  });

  it("rejects localhost Origin CSRF on production hosts while allowing local dev", () => {
    const prodReq = new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect(isValidCsrfRequest(prodReq)).toBe(false);

    const localReq = new Request("http://127.0.0.1:8788/api/new", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect(isValidCsrfRequest(localReq)).toBe(true);
  });

  it("hardens webhooks.js with owner-scoped restore, fail-closed vault secret, and dispatch domain check", () => {
    const whSrc = fs.readFileSync(path.resolve("src/routes/webhooks.js"), "utf8");
    expect(whSrc).toContain("inboxRowOrRestoreFromMatrix(env, address, user)");
    expect(whSrc).toContain('if (!isVaultConfigured(env)) return json({ error: "vault_unconfigured" }, 503);');
    expect(whSrc).not.toContain("(await encryptVaultField(env, secret)) || secret");
    expect(whSrc).toContain("if (!whHost || ownDom || !(await resolveAndValidateWebhookHost(h.url, env.APP_HOST || \"menyurat.me\", fetch, env)))");
  });

  it("strips HTML payloads in detectServiceFromEmail and revokes API keys on password change", () => {
    const svc = detectServiceFromEmail("alert@example.com", "<img src=x onerror=alert(1)>", "Verify");
    expect(svc).toBe("Example");
    expect(svc).not.toMatch(/[<>"'&`]|onerror/i);

    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    const pwSection = authSrc.slice(authSrc.indexOf('p === "/api/auth/password"'));
    expect(pwSection).toContain("UPDATE api_keys SET revoked_at = ?2 WHERE user_id = ?1 AND revoked_at IS NULL");
  });

  it("classifies primary OTP, promotional newsletters, and high-spam-score emails accurately", () => {
    const primaryRes = classifyEmail({
      subject: "Your login code is 492811",
      headers: { authResults: "spf=pass dkim=pass", listUnsub: "", precedence: "", spamFlag: "", spamScore: "" },
    }, true);
    expect(primaryRes.category).toBe("primary");

    const promoRes = classifyEmail({
      subject: "Weekly Developer Digest",
      headers: { authResults: "spf=pass", listUnsub: "<https://example.com/unsub>", precedence: "bulk", spamFlag: "", spamScore: "" },
    }, false);
    expect(promoRes.category).toBe("promo");

    const spamRes = classifyEmail({
      subject: "Urgent wire million dollars",
      headers: { authResults: "spf=fail dkim=fail dmarc=fail", listUnsub: "", precedence: "", spamFlag: "YES", spamScore: "9.5" },
    }, false);
    expect(spamRes.category).toBe("spam");
    expect(spamRes.spam_score).toBeGreaterThanOrEqual(5);
  });

  it("closes owner bootstrap after first user and provides session management endpoints", () => {
    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    expect(authSrc).toContain("(await countUsers(env)) === 0 && normalizeEmail(env.OWNER_EMAIL || \"\") === email");
    expect(authSrc).toContain('p === "/api/auth/sessions" && method === "GET"');
    expect(authSrc).toContain('p === "/api/auth/sessions" && method === "DELETE"');
    expect(authSrc).toContain("login.new_device");
  });

  it("verifies real WebCrypto ES256 WebAuthn assertion and rejects tampered signature/origin", async () => {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const spki = new Uint8Array(await crypto.subtle.exportKey("spki", kp.publicKey));
    const spkiB64u = Buffer.from(spki).toString("base64url");

    const challenge = "test_challenge_12345";
    const clientDataBytes = new TextEncoder().encode(JSON.stringify({
      type: "webauthn.get",
      challenge,
      origin: "https://menyurat.me",
    }));

    const rpHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("menyurat.me")));
    const authData = new Uint8Array(37);
    authData.set(rpHash, 0);
    authData[32] = 0x05; // UP + UV
    new DataView(authData.buffer).setUint32(33, 42, false);

    const clientHash = new Uint8Array(await crypto.subtle.digest("SHA-256", clientDataBytes));
    const signedData = new Uint8Array(authData.length + clientHash.length);
    signedData.set(authData, 0);
    signedData.set(clientHash, authData.length);

    const p1363Sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kp.privateKey, signedData));
    const encodeInt = (bytes) => {
      let s = bytes;
      while (s.length > 1 && s[0] === 0) s = s.slice(1);
      if (s[0] & 0x80) s = Uint8Array.from([0, ...s]);
      return Uint8Array.from([0x02, s.length, ...s]);
    };
    const rDer = encodeInt(p1363Sig.slice(0, 32));
    const sDer = encodeInt(p1363Sig.slice(32, 64));
    const derSig = Uint8Array.from([0x30, rDer.length + sDer.length, ...rDer, ...sDer]);

    expect(derToP1363(derSig)).toEqual(p1363Sig);
    expect(verifyClientData(clientDataBytes, "webauthn.get", challenge, new Set(["https://menyurat.me"]), "menyurat.me").ok).toBe(true);
    expect(verifyClientData(clientDataBytes, "webauthn.get", challenge, new Set(["https://evil.test"]), "menyurat.me").ok).toBe(false);

    const ad = await verifyAuthenticatorData(authData, "menyurat.me");
    expect(ad.ok).toBe(true);
    expect(ad.signCount).toBe(42);

    expect(await verifyAssertionSignature(spkiB64u, -7, authData, clientDataBytes, derSig)).toBe(true);
    const badSig = new Uint8Array(derSig);
    badSig[badSig.length - 1] ^= 0xff;
    expect(await verifyAssertionSignature(spkiB64u, -7, authData, clientDataBytes, badSig)).toBe(false);
  });
});

describe("Worldwide Persona Generator", () => {
  it("generates complete Google-Maps-valid 3-word personas across all 18 countries, eu, and random with large pools", () => {
    const regions = ["id", "us", "gb", "de", "fr", "nl", "es", "it", "jp", "kr", "cn", "sg", "my", "th", "au", "ca", "br", "ae"];
    const poolStats = getPersonaPoolStats();
    for (const r of regions) {
      expect(poolStats[r].maleFirst).toBeGreaterThanOrEqual(50);
      expect(poolStats[r].femaleFirst).toBeGreaterThanOrEqual(50);
      expect(poolStats[r].maleMiddle).toBeGreaterThanOrEqual(30);
      expect(poolStats[r].femaleMiddle).toBeGreaterThanOrEqual(30);
      expect(poolStats[r].last).toBeGreaterThanOrEqual(50);

      const p = generatePersona(r);
      expect(p.region).toBe(r);
      expect(p.first_name).toBeTruthy();
      expect(p.middle_name).toBeTruthy();
      expect(p.last_name).toBeTruthy();
      expect(p.first_name.toLowerCase()).not.toBe(p.middle_name.toLowerCase());
      expect(p.first_name.toLowerCase()).not.toBe(p.last_name.toLowerCase());
      expect(p.middle_name.toLowerCase()).not.toBe(p.last_name.toLowerCase());
      expect(p.full_name.trim().split(/\s+/).length).toBeGreaterThanOrEqual(3);
      expect(p.username).toMatch(/^[a-z0-9]+$/);
      expect(["Male", "Female"]).toContain(p.gender);
      expect(p.dob).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.phone).toMatch(/^\+\d+/);
      expect(p.street).toBeTruthy();
      expect(p.city).toBeTruthy();
      expect(p.state.length).toBeGreaterThan(3);
      expect(p.zip).toBeTruthy();
      expect(p.country_code).toMatch(/^[A-Z]{2}$/);
      expect(p.timezone).toContain("/");
      expect(p.currency).toMatch(/^[A-Z]{3}$/);
      expect(typeof p.lat).toBe("number");
      expect(typeof p.lng).toBe("number");
      expect(p.maps_url).toBe(`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`);

      const local = localPartFromPersona(p);
      expect(local).toMatch(/^[a-z0-9]+(?:\.[a-z0-9]+){1,2}\d{2,3}$/);
      expect(local.length).toBeGreaterThanOrEqual(3);
      expect(local.length).toBeLessThanOrEqual(64);
    }

    for (const sampleRegion of ["id", "us", "jp", "de", "random"]) {
      const seen = new Set();
      for (let i = 0; i < 100; i++) {
        seen.add(generatePersona(sampleRegion).full_name);
      }
      expect(seen.size).toBeGreaterThanOrEqual(95);
    }

    const eu = generatePersona("eu");
    expect(["gb", "de", "fr", "nl", "es", "it"]).toContain(eu.region);

    const rand = generatePersona("random");
    expect(regions).toContain(rand.region);
    expect(rand.maps_url).toContain("https://www.google.com/maps/search/?api=1&query=");
  });
});

describe("9. Post-Audit Security Regressions (Vault AAD, MIME, WebAuthn UV, 2FA, Pin)", () => {
  it("encryptVaultField does not skip strings prefixed with enc:v1: and enforces enc:v2: AAD", async () => {
    const env = { VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };
    const literal = "enc:v1:not-actually-encrypted";
    const stored = await encryptVaultField(env, literal, "matrix:u1:pass");
    expect(stored.startsWith("enc:v2:")).toBe(true);
    expect(stored).not.toBe(literal);

    const decrypted = await decryptVaultField(env, stored, "matrix:u1:pass");
    expect(decrypted).toBe(literal);

    expect(await decryptVaultField(env, stored, "matrix:u2:pass")).toBe(null);
  });

  it("parseEmail rejects image/svg+xml cid: inline parts and preserves 8bit latin1 bytes", async () => {
    const boundary = "b123";
    const raw =
      `From: sender@example.com\r\n` +
      `To: test@menyurat.me\r\n` +
      `Subject: CID Test\r\n` +
      `MIME-Version: 1.0\r\n` +
      `Content-Type: multipart/related; boundary="${boundary}"\r\n\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: text/html; charset=utf-8\r\n\r\n` +
      `<p>Hi <img src="cid:evil.svg"><img src="cid:ok.png"></p>\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: image/svg+xml\r\n` +
      `Content-ID: <evil.svg>\r\n\r\n` +
      `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: image/png\r\n` +
      `Content-ID: <ok.png>\r\n` +
      `Content-Transfer-Encoding: base64\r\n\r\n` +
      `iVBORw0KGgo=\r\n` +
      `--${boundary}--\r\n`;

    const parsed = parseEmail(raw);
    expect(parsed.html).not.toContain("data:image/svg+xml");
    expect(parsed.html).toContain("data:image/png;base64,iVBORw0KGgo=");
  });

  it("verifyAuthenticatorData enforces userVerification (UV) bit when requireUV is true", async () => {
    const rpId = "menyurat.me";
    const rpHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rpId)));
    const makeAuthData = (flags, signCount) => {
      const buf = new Uint8Array(37);
      buf.set(rpHash, 0);
      buf[32] = flags;
      buf[33] = (signCount >>> 24) & 0xff;
      buf[34] = (signCount >>> 16) & 0xff;
      buf[35] = (signCount >>> 8) & 0xff;
      buf[36] = signCount & 0xff;
      return buf;
    };
    const upOnly = makeAuthData(0x01, 5);
    const upAndUv = makeAuthData(0x05, 5);
    expect((await verifyAuthenticatorData(upOnly, rpId, null, { requireUV: true })).ok).toBe(false);
    expect((await verifyAuthenticatorData(upAndUv, rpId, null, { requireUV: true })).ok).toBe(true);
  });

  it("blocks POST /api/auth/2fa/setup when totp_enabled = 1 and blocks member pinning", async () => {
    const token = "test-session-token-1234567890abcdef";
    const tokenHash = await sha256Hex(token);
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              if (this._args[0] === tokenHash) {
                return {
                  id: "u1",
                  email: "m@example.com",
                  name: "Member",
                  role: "member",
                  status: "approved",
                  totp_enabled: 1,
                  expires_at: Date.now() + 60_000,
                };
              }
              return null;
            }
            if (sql.includes("totp_enabled FROM users WHERE id")) {
              return { totp_enabled: 1 };
            }
            if (sql.includes("FROM inboxes WHERE address")) {
              return { address: "a@menyurat.me", user_id: "u1", pinned: 0, expires_at: Date.now() + 60_000 };
            }
            return null;
          },
          async run() { return { success: true }; },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };

    const res2fa = await worker.fetch(new Request("https://menyurat.me/api/auth/2fa/setup", {
      method: "POST",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: `__Host-mn_session=${token}`,
      },
    }), env);
    expect(res2fa.status).toBe(403);
    const body2fa = await res2fa.json();
    expect(body2fa.error).toBe("totp_already_enabled");

    const resPin = await worker.fetch(new Request("https://menyurat.me/api/inbox/a%40menyurat.me", {
      method: "PATCH",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: `__Host-mn_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pinned: true }),
    }), env);
    expect(resPin.status).toBe(403);
    const bodyPin = await resPin.json();
    expect(bodyPin.error).toBe("pin_requires_vip");
  });

  it("POST /api/webhook/:address executes hitRate without ReferenceError", async () => {
    const token = "wh-session-token-1234567890abcdefgh";
    const tokenHash = await sha256Hex(token);
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              if (this._args[0] === tokenHash) {
                return {
                  id: "u1",
                  email: "vip@example.com",
                  name: "VIP",
                  role: "vip",
                  status: "approved",
                  totp_enabled: 0,
                  expires_at: Date.now() + 60_000,
                };
              }
              return null;
            }
            if (sql.includes("FROM inboxes WHERE address")) {
              return { address: "a@menyurat.me", user_id: "u1", pinned: 1, expires_at: Date.now() + 60_000 };
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              return { count: 1, window_start: Date.now() };
            }
            return null;
          },
          async run() { return { success: true }; },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };
    const res = await worker.fetch(new Request("https://menyurat.me/api/webhook/a%40menyurat.me", {
      method: "POST",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: `__Host-mn_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: "http://127.0.0.1/hook" }),
    }), env);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("invalid_url");
  });

  it("src/cron.js excludes pinned inboxes from orphan attachments and filters dead attachments by inbox+message_id", () => {
    const cronSrc = fs.readFileSync(path.resolve("src/cron.js"), "utf8");
    expect(cronSrc).toContain("SELECT id, r2_key FROM attachments");
    expect(cronSrc).toContain("AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1)");
    expect(cronSrc).toContain("deadKeySet.has");
  });

  it("parseEmail decodes latin1 raw UTF-8 headers (RFC 6532) and raw UTF-8 QP bodies cleanly", () => {
    const rawUtf8 =
      "From: \"Budi 😊\" <budi@example.com>\r\n" +
      "To: test@menyurat.me\r\n" +
      "Subject: Halo Dunia 🚀\r\n" +
      "MIME-Version: 1.0\r\n" +
      "Content-Type: text/plain; charset=utf-8\r\n" +
      "Content-Transfer-Encoding: quoted-printable\r\n\r\n" +
      "Pesan emoji: 🎉\r\n";
    const latin1Bytes = new TextEncoder().encode(rawUtf8);
    let latin1Raw = "";
    for (let i = 0; i < latin1Bytes.length; i++) latin1Raw += String.fromCharCode(latin1Bytes[i]);
    const parsed = parseEmail(latin1Raw);
    expect(parsed.subject).toBe("Halo Dunia 🚀");
    expect(parsed.from.name).toBe("Budi 😊");
    expect(parsed.text).toContain("Pesan emoji: 🎉");
  });

  it("blocks POST /api/auth/2fa/enable when totp_enabled = 1 and avoids partial note update on rejected PATCH", async () => {
    const token = "reg2-session-token-1234567890abcdef";
    const tokenHash = await sha256Hex(token);
    let updatedNote = false;
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              if (this._args[0] === tokenHash) {
                return {
                  id: "u1",
                  email: "m@example.com",
                  name: "Member",
                  role: "member",
                  status: "approved",
                  totp_enabled: 1,
                  expires_at: Date.now() + 60_000,
                };
              }
              return null;
            }
            if (sql.includes("totp_secret, totp_enabled FROM users")) {
              return { totp_secret: "enc:v1:dummy", totp_enabled: 1 };
            }
            if (sql.includes("FROM inboxes WHERE address")) {
              return { address: "a@menyurat.me", user_id: "u1", pinned: 0, expires_at: Date.now() + 60_000 };
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              return { count: 1, window_start: Date.now() };
            }
            return null;
          },
          async run() {
            if (sql.includes("UPDATE inboxes SET note")) updatedNote = true;
            return { success: true };
          },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };

    const resEnable = await worker.fetch(new Request("https://menyurat.me/api/auth/2fa/enable", {
      method: "POST",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: `__Host-mn_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code: "123456" }),
    }), env);
    expect(resEnable.status).toBe(403);
    const bodyEnable = await resEnable.json();
    expect(bodyEnable.error).toBe("totp_already_enabled");

    const resPatch = await worker.fetch(new Request("https://menyurat.me/api/inbox/a%40menyurat.me", {
      method: "PATCH",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: `__Host-mn_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ note: "should-not-save", pinned: true }),
    }), env);
    expect(resPatch.status).toBe(403);
    expect(updatedNote).toBe(false);
  });

  it("parseEmail preserves RFC 5987 filename*= UTF-8 attachment names without double-decoding", () => {
    const boundary = "att5987";
    const raw =
      `From: sender@example.com\r\n` +
      `To: test@menyurat.me\r\n` +
      `Subject: Attachments\r\n` +
      `MIME-Version: 1.0\r\n` +
      `Content-Type: multipart/mixed; boundary="${boundary}"\r\n\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: text/plain; charset=utf-8\r\n\r\n` +
      `Body\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/pdf\r\n` +
      `Content-Disposition: attachment; filename*=UTF-8''caf%C3%A9.pdf\r\n` +
      `Content-Transfer-Encoding: base64\r\n\r\n` +
      `JVBERi0=\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: text/plain\r\n` +
      `Content-Disposition: attachment; filename*=UTF-8''%E6%97%A5%E6%9C%AC%E8%AA%9E.txt\r\n` +
      `Content-Transfer-Encoding: base64\r\n\r\n` +
      `aGVsbG8=\r\n` +
      `--${boundary}--\r\n`;
    const parsed = parseEmail(raw);
    expect(parsed.attachments.map((a) => a.filename)).toEqual(["café.pdf", "日本語.txt"]);
  });

  it("prepareEmailHtml strips <meta> tags and admin endpoints clamp limit >= 1", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain(".replace(/<(?:base|meta|link)\\b[^>]*>/gi");

    const adminSrc = fs.readFileSync(path.resolve("src/routes/admin.js"), "utf8");
    const matches = adminSrc.match(/Math\.max\(1,\s*Math\.min\(/g) || [];
    expect(matches.length).toBeGreaterThanOrEqual(3);
  });
});

describe("10. Defensive Endpoint & Client Hardening Verification", () => {
  it("rejects API key authentication (Bearer mn_) with 403 session_required on /api/matrix and sensitive admin reads", async () => {
    const apiKey = "mn_test_key_1234567890abcdefghijklmno";
    const keyHash = await sha256Hex(apiKey);
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM api_keys k") && sql.includes("JOIN users u")) {
              if (this._args[0] === keyHash) {
                return {
                  key_id: "k1",
                  id: "u-admin",
                  email: "admin@example.com",
                  name: "Admin",
                  role: "admin",
                  status: "approved",
                  totp_enabled: 0,
                };
              }
              return null;
            }
            return null;
          },
          async run() { return { success: true }; },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };
    for (const p of ["/api/matrix", "/api/admin/users", "/api/admin/resets", "/api/admin/audit", "/api/admin/log"]) {
      const res = await worker.fetch(new Request(`https://menyurat.me${p}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      }), env);
      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.error).toBe("session_required");
    }
  });

  it("enforces MAX_CREATE_PER_HOUR on POST /api/new and returns 429 when exceeded", async () => {
    const token = "rate-session-token-1234567890abcdef";
    const tokenHash = await sha256Hex(token);
    let rlCount = 0;
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              if (this._args[0] === tokenHash) {
                return {
                  id: "u1",
                  email: "vip@example.com",
                  name: "VIP",
                  role: "vip",
                  status: "approved",
                  totp_enabled: 0,
                  expires_at: Date.now() + 60_000,
                };
              }
              return null;
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              rlCount += 1;
              return { count: rlCount, window_start: Date.now() };
            }
            return null;
          },
          async run() { return { success: true }; },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, MAX_CREATE_PER_HOUR: "1" };
    const req1 = await worker.fetch(new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}` },
    }), env);
    expect(req1.status).not.toBe(429);

    const req2 = await worker.fetch(new Request("https://menyurat.me/api/new", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}` },
    }), env);
    expect(req2.status).toBe(429);
    const body2 = await req2.json();
    expect(body2.error).toBe("too_many_requests");
  });

  it("enforces address_tombstones boundary in admin/log and clears vault DOM + defaults allowImages=false in app.js", () => {
    const adminSrc = fs.readFileSync(path.resolve("src/routes/admin.js"), "utf8");
    expect(adminSrc).toContain("FROM address_tombstones t JOIN users tu");

    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    expect(authSrc).toContain('audit(env, null, "password.reset", uRow ? uRow.email : null');

    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain('if ($("matrixRows")) $("matrixRows").innerHTML = "";');
    expect(appSrc).toContain('if ($("totpQrImg")) $("totpQrImg").removeAttribute("src");');
    expect(appSrc).toContain("let allowImages = false;");
  });
});

describe("10. F1-F9 PoC Security Hardening", () => {
  it("F1, N1 & F1': locks IPv6 /48 rotation and 20 rotating IPv4s while letting known session IPs through", async () => {
    const { verifyTurnstile } = await import("../src/utils.js");
    const capRes = await verifyTurnstile({ TURNSTILE_SITE_KEY: "0xsitekey" }, new Request("https://menyurat.me/api/auth/login"), "");
    expect(capRes.ok).toBe(false);
    expect(capRes.error).toBe("captcha_misconfigured");

    const env = createMockEnv();
    // 5 fails across different /64s inside the same /48 locks that /48
    for (let i = 0; i < 5; i++) {
      const rl = await hitLogin(env, `2001:db8:0:${i}::1`, "victim@menyurat.me");
      expect(rl.blocked).toBe(false);
      await failLogin(env, rl.key, rl.acctKey);
    }
    const blockedV6 = await hitLogin(env, "2001:db8:0:99::5", "victim@menyurat.me");
    expect(blockedV6.blocked).toBe(true);

    // 20 fails across 20 distinct IPv4s applies progressive delay (delayMs > 0) without locking unknown new IPv4s (SEC-21)
    for (let i = 0; i < 20; i++) {
      const rl = await hitLogin(env, `198.51.100.${i + 1}`, "victim2@menyurat.me");
      await failLogin(env, rl.key, rl.acctKey);
    }
    const unknownV4 = await hitLogin(env, "203.0.113.55", "victim2@menyurat.me");
    expect(unknownV4.blocked).toBe(false);
    expect(unknownV4.delayMs).toBeGreaterThan(0);
  });

  it("F2, F8, N0 & N2: passkeys & 2fa/disable use decryptVaultField, enforce 2FA step-up, and prevent TOTP/recovery replay", async () => {
    const authSrc = fs.readFileSync(path.resolve("src/routes/auth.js"), "utf8");
    expect(authSrc).not.toContain("decryptTotpSecret");
    expect(authSrc).toContain("DELETE FROM passkeys WHERE user_id = ?1");
    expect(authSrc).toContain("login.passkey_otp_required");
    expect(authSrc).toContain("verifyStepUp2fa(env, me.id, row.totp_secret, b.code)");
    expect(authSrc).toContain("verifyStepUp2fa(env, me.id, uRow.totp_secret, b.code)");
    expect(authSrc).toContain("UPDATE recovery_codes SET used_at = ?3 WHERE user_id = ?1 AND code_hash = ?2 AND used_at IS NULL");
    expect(authSrc).toContain("DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2");
  });

  it("F3, N4 & N6: owner-only reset, header-safe X-Menyurat-Injected, and unbounded KV key cleanup on user delete", async () => {
    const adminSrc = fs.readFileSync(path.resolve("src/routes/admin.js"), "utf8");
    expect(adminSrc).toContain('if (user.role !== "owner") return json({ error: "owner_only" }, 403);');
    expect(adminSrc).toContain("X-Menyurat-Injected: 1");
    expect(adminSrc).not.toContain("LIMIT 25");
    expect(adminSrc).not.toContain("slice(0, 20)");
  });

  it("F4 & F5: deletes all KV keys in batches instead of truncating at 25", async () => {
    const { deleteFilesBatched } = await import("../src/utils.js");
    const deleted = [];
    const env = { FILE_KV: { delete: async (k) => { deleted.push(k); } } };
    const keys = Array.from({ length: 45 }, (_, i) => `eml/test/${i}`);
    await deleteFilesBatched(env, keys);
    expect(deleted).toHaveLength(45);

    const cronSrc = fs.readFileSync(path.resolve("src/cron.js"), "utf8");
    expect(cronSrc).not.toContain("slice(0, 25)");
    expect(cronSrc).not.toContain("slice(0, 20)");
  });

  it("F6 & N5: spoofed SPF+DMARC fail with 6-digit OTP still classifies as spam", () => {
    const res = classifyEmail(
      {
        subject: "Your code is 482913",
        headers: {
          authResults: "spf=fail dkim=pass dmarc=fail",
        },
      },
      true,
    );
    expect(res.category).toBe("spam");
    expect(res.spam_score).toBe(6);
  });

  it("F7: ignores cookie session when x-api-key header is present", async () => {
    const { currentUser } = await import("../src/utils.js");
    const env = createMockEnv();
    const res = await currentUser(
      env,
      new Request("https://menyurat.me/api/keys", {
        method: "POST",
        headers: { "x-api-key": "junk", Cookie: "__Host-mn_session=anything" },
      }),
    );
    expect(res).toBeNull();
  });

  it("F9, N3 & N3': caps member TTL extensions across PATCH, /api/custom, /api/matrix, and Matrix restore", async () => {
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const utilsSrc = fs.readFileSync(path.resolve("src/utils.js"), "utf8");
    expect(inboxSrc).toContain("extend_limit_reached");
    expect(inboxSrc).toContain("TTL_ROLE.member * 2 * 1000");
    expect(inboxSrc).toContain("const memberCap = user.role === \"member\" ? TTL_ROLE.member * 2 : null;");
    expect(utilsSrc).toContain("const memberCap = role === \"member\" ? TTL_ROLE.member * 2 : null;");
  });

  it("N7, N8, R2 & N4': protects manual Matrix from burn, caps #Auto flood, atomizes /api/keys, and marks [Injected]", async () => {
    const { parseEmail } = await import("../src/mime.js");
    const parsed = parseEmail("X-Menyurat-Injected: 1\r\nFrom: admin@menyurat.me\r\nSubject: Hello\r\n\r\nTest");
    expect(parsed.headers.injected).toBe(true);

    const emailSrc = fs.readFileSync(path.resolve("src/email-handler.js"), "utf8");
    expect(emailSrc).toContain("`[Injected] ${rawSubj}`");
    expect(emailSrc).toContain('if (box.user_id && category !== "spam")');

    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    expect(inboxSrc).toContain('if (matched.tag !== "#Auto")');
    expect(inboxSrc).toContain("if (inboxAutoCount >= 5) return;");
    expect(inboxSrc).toContain("if ((totalAuto ? totalAuto.n : 0) >= 25) return;");
    expect(inboxSrc).toContain("WHERE (SELECT COUNT(*) FROM api_keys WHERE user_id = ?2 AND revoked_at IS NULL) < 5");
    expect(inboxSrc).toContain('"apikey-create|" + user.id');
  });
});

describe("11. Telegram Bot Push & Resend Outbound", () => {
  it("validates Telegram tokens, chat IDs, and escapes HTML payloads", async () => {
    const { TG_TOKEN_RE, TG_CHAT_RE, escapeTgHtml } = await import("../src/routes/outbound.js");
    expect(TG_TOKEN_RE.test("123456789:AAHfakeTokenValue_1234567890abcdef")).toBe(true);
    expect(TG_TOKEN_RE.test("bad-token")).toBe(false);
    expect(TG_CHAT_RE.test("-1001234567890")).toBe(true);
    expect(TG_CHAT_RE.test("abc")).toBe(false);
    expect(escapeTgHtml('<script>&"test"</script>')).toBe('&lt;script&gt;&amp;"test"&lt;/script&gt;');
  });

  it("enforces Resend config, ownership on from_addr, and encrypted Telegram token storage", async () => {
    const { handleOutboundRoutes } = await import("../src/routes/outbound.js");
    const envNoKey = createMockEnv();
    const user = { id: "u-1", email: "u@menyurat.me", role: "member", authType: "session" };

    const unconfRes = await handleOutboundRoutes(
      new Request("https://menyurat.me/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ from: "a@moffe.eu.cc", to: "b@example.com", subject: "Hi", text: "Body" }),
      }),
      envNoKey,
      new URL("https://menyurat.me/api/send"),
      user,
    );
    expect(unconfRes.status).toBe(503);

    const envWithKey = { ...createMockEnv(), RESEND_API_KEY: "re_test_key" };
    const origPrep = envWithKey.DB.prepare.bind(envWithKey.DB);
    envWithKey.DB = {
      ...envWithKey.DB,
      prepare(sql) {
        if (sql.includes("FROM domains WHERE domain")) {
          return { bind() { return this; }, async first() { return { domain: "moffe.eu.cc", is_active: 1, is_premium: 0 }; } };
        }
        return origPrep(sql);
      },
    };
    const spoofRes = await handleOutboundRoutes(
      new Request("https://menyurat.me/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ from: "other@moffe.eu.cc", to: "b@example.com", subject: "Hi", text: "Body" }),
      }),
      envWithKey,
      new URL("https://menyurat.me/api/send"),
      user,
    );
    expect(spoofRes.status).toBe(403);
    expect((await spoofRes.json()).error).toBe("from_not_owned");

    const outSrc = fs.readFileSync(path.resolve("src/routes/outbound.js"), "utf8");
    expect(outSrc).toContain("encryptVaultField(env, rawToken, `tg:${user.id}`)");
    expect(outSrc).not.toContain("bot_token: row.bot_token");
  });
});

describe("12. Post-Audit P0/P1/P2 Regression Suite", () => {
  it("P0: defines uiPrompt, binds Telegram & Compose inside bindAppShellEvents, removes method=dialog on composeForm, and bumps SW v45", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    const shellSrc = fs.readFileSync(path.resolve("src/app-shell.js"), "utf8");
    const swSrc = fs.readFileSync(path.resolve("public/sw.js"), "utf8");

    expect(appSrc).toContain("function uiPrompt(");
    const bindStart = appSrc.indexOf("function bindAppShellEvents");
    const bootStart = appSrc.indexOf("(async function boot()");
    expect(bindStart).toBeGreaterThan(-1);
    expect(bootStart).toBeGreaterThan(bindStart);

    const bindBlock = appSrc.slice(bindStart, bootStart);
    const bootBlock = appSrc.slice(bootStart);
    for (const id of ["tgSaveBtn", "tgTestBtn", "tgDelBtn", "composeOpenBtn", "cmpCancel", "composeForm"]) {
      expect(bindBlock).toContain(`on("${id}"`);
      expect(bootBlock).not.toContain(`on("${id}"`);
    }

    expect(shellSrc).toContain('<form id="composeForm">');
    expect(shellSrc).not.toContain('method="dialog" id="composeForm"');
    expect(shellSrc).toContain('id="uiPromptDlg"');
    expect(shellSrc).toContain('id="addrPinFilter"');
    expect(appSrc).toContain('on("addrPinFilter"');
    expect(appSrc).toContain('data-fav=');
    expect(appSrc).toContain('favorite: next');
    expect(swSrc).toContain('const CACHE = "menyurat-v56";');
  });

  it("P1: destroys both __Host-mn_session and legacy mn_session on logout and keeps first cookie occurrence", async () => {
    const { parseCookies, destroySession } = await import("../src/auth.js");
    const parsed = parseCookies(new Request("https://menyurat.me/", {
      headers: { Cookie: "__Host-mn_session=first_tok; __Host-mn_session=shadow_tok; mn_session=legacy_tok" },
    }));
    expect(parsed["__Host-mn_session"]).toBe("first_tok");
    expect(parsed["mn_session"]).toBe("legacy_tok");

    const deletedHashes = [];
    const env = {
      DB: {
        prepare(sql) {
          return {
            bind(h) {
              return {
                async first() { return null; },
                async run() {
                  if (sql.includes("DELETE FROM sessions")) deletedHashes.push(h);
                  return { meta: { changes: 1 } };
                },
              };
            },
          };
        },
      },
    };
    const req = new Request("https://menyurat.me/api/auth/logout", {
      method: "POST",
      headers: {
        Origin: "https://menyurat.me",
        Cookie: "__Host-mn_session=tok_new; mn_session=tok_old",
      },
    });
    await destroySession(env, req);
    expect(deletedHashes).toContain(await sha256Hex("tok_new"));
    expect(deletedHashes).toContain(await sha256Hex("tok_old"));

    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie") || ""];
    const joined = setCookies.join(" | ");
    expect(joined).toContain("__Host-mn_session=;");
    expect(joined).toContain("mn_session=;");
  });

  it("P1: blocks member 14-day TTL cap bypass via delete + recreate on own tombstone", async () => {
    const fifteenDaysAgo = Date.now() - 15 * 86400 * 1000;
    const mockEnv = {
      INBOX_TTL_SECONDS: "604800",
      DB: {
        prepare(sql) {
          return {
            bind() {
              return {
                async first() {
                  if (sql.includes("FROM address_tombstones")) {
                    return { address: "custom@moffe.eu.cc", user_id: "member-1", created_at: fifteenDaysAgo };
                  }
                  return null;
                },
                async run() { return { meta: { changes: 1 } }; },
              };
            },
          };
        },
        async batch() {},
      },
    };
    const memberCapSec = 14 * 86400;
    const res = await ensureInbox(mockEnv, "custom@moffe.eu.cc", "moffe.eu.cc", "member-1", 7 * 86400, null, null, memberCapSec);
    expect(res.conflict).toBe(true);
    expect(res.expired_cap).toBe(true);
  });

  it("P1/P2: eliminates .slice(0, 25) KV leaks, adds PUT to CORS, blocks API-key outbound send, and keeps exempt emails out of source code", async () => {
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const utilsSrc = fs.readFileSync(path.resolve("src/utils.js"), "utf8");
    const outSrc = fs.readFileSync(path.resolve("src/routes/outbound.js"), "utf8");
    const whSrc = fs.readFileSync(path.resolve("src/routes/webhooks.js"), "utf8");

    expect(inboxSrc).not.toContain("slice(0, 25)");
    expect(utilsSrc).not.toContain("hermes@");
    expect(outSrc).toContain("WHERE t.user_id = ?1 AND u.status = 'approved'");
    expect(whSrc).toContain("AND (i.user_id IS NULL OR (u.status = 'approved' AND u.role != 'member'))");

    const optRes = await worker.fetch(new Request("https://menyurat.me/api/telegram", {
      method: "OPTIONS",
      headers: { Origin: "https://menyurat.me" },
    }), createMockEnv());
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get("access-control-allow-methods")).toContain("PUT");

    const { handleOutboundRoutes } = await import("../src/routes/outbound.js");
    const apiKeySendRes = await handleOutboundRoutes(
      new Request("https://menyurat.me/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ from: "a@moffe.eu.cc", to: "b@example.com", subject: "Hi", text: "Body" }),
      }),
      { ...createMockEnv(), RESEND_API_KEY: "re_test" },
      new URL("https://menyurat.me/api/send"),
      { id: "u-1", email: "u@menyurat.me", role: "vip", authType: "api_key" },
    );
    expect(apiKeySendRes.status).toBe(403);
    expect((await apiKeySendRes.json()).error).toBe("session_required");
  });

  it("13. Deep Audit Regressions: blocks external X-Menyurat-Injected spoofing, Unicode filename HTTP 500, dark-mode pin token, and GET /api/telegram API-key access", async () => {
    const emailSrc = fs.readFileSync(path.resolve("src/email-handler.js"), "utf8");
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const utilsSrc = fs.readFileSync(path.resolve("src/utils.js"), "utf8");
    const indexSrc = fs.readFileSync(path.resolve("public/index.html"), "utf8");
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");

    expect(emailSrc).toContain("const isInjected = Boolean(options?.injected);");
    expect(emailSrc).not.toContain("parsed.headers?.injected");
    expect(inboxSrc).toContain("const asciiSafe =");
    expect(inboxSrc).toContain("COALESCE(m.category, 'primary') != 'spam'");
    expect(utilsSrc).toContain("pinned = 0, favorite = 0");
    expect(indexSrc).not.toContain("--accent-soft");
    expect(appSrc).toContain("if (!state.me || !$(\"appShell\")) return;");
    expect(appSrc).toContain("x-dns-prefetch-control");

    const { handleOutboundRoutes } = await import("../src/routes/outbound.js");
    const tgGetRes = await handleOutboundRoutes(
      new Request("https://menyurat.me/api/telegram", { method: "GET" }),
      createMockEnv(),
      new URL("https://menyurat.me/api/telegram"),
      { id: "u-1", email: "u@menyurat.me", role: "vip", authType: "api_key" },
    );
    expect(tgGetRes.status).toBe(403);
    expect((await tgGetRes.json()).error).toBe("session_required");
  });

  it("14. Fixed Inbox Password: encrypted at rest, preserved across persona reroll, hidden on admin peek, cleared on unowned claim, and synced on first Matrix account", async () => {
    for (let i = 0; i < 10; i++) {
      const pw = generateFixedPassword(14);
      expect(pw.length).toBeGreaterThanOrEqual(12);
      expect(pw).toMatch(/[A-Z]/);
      expect(pw).toMatch(/[a-z]/);
      expect(pw).toMatch(/[0-9]/);
      expect(pw).toContain("!");
      expect(pw).toContain("@");
      expect(pw).not.toMatch(/[Il10O]/);
      expect(pw).not.toMatch(/[^A-Za-z0-9!@]/);
    }

    const inboxState = {
      address: "luna.dev@moffe.eu.cc",
      local_part: "luna.dev",
      domain: "moffe.eu.cc",
      user_id: "u-owner",
      created_at: Date.now() - 1000,
      expires_at: Date.now() + 86400_000,
      last_seen: Date.now(),
      pinned: 0,
      favorite: 0,
      note: null,
      persona_json: null,
      fixed_password: null,
    };
    const matrixRows = [];
    const env = {
      VAULT_SECRET: "unit-test-vault-secret-32chars!!",
      DB: {
        prepare(sql) {
          let bound = [];
          const stmt = {
            bind(...args) { bound = args; return stmt; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return bound[0] === inboxState.address ? { ...inboxState } : null;
              }
              if (sql.includes("SELECT fixed_password FROM inboxes WHERE address")) {
                return bound[0] === inboxState.address ? { fixed_password: inboxState.fixed_password } : null;
              }
              if (sql.includes("FROM address_tombstones")) return null;
              if (sql.includes("FROM domains WHERE domain")) {
                return { domain: "moffe.eu.cc", is_active: 1, is_default: 1, is_premium: 0 };
              }
              if (sql.includes("SELECT COUNT(*) AS n FROM matrix_accounts")) {
                const cnt = matrixRows.filter((r) => r.user_id === bound[0] && r.address === bound[1] && r.status !== "archived").length;
                return { n: cnt };
              }
              if (sql.includes("SELECT * FROM matrix_accounts WHERE id")) {
                return matrixRows.find((r) => r.id === bound[0]) || null;
              }
              if (sql.includes("SELECT role FROM users WHERE id")) {
                return { role: "member" };
              }
              return null;
            },
            async all() {
              if (sql.includes("FROM messages WHERE inbox")) return { results: [] };
              if (sql.includes("FROM matrix_accounts WHERE user_id = ?1 AND address = ?2")) {
                return { results: matrixRows.filter((r) => r.user_id === bound[0] && r.address === bound[1]) };
              }
              if (sql.includes("FROM messages m")) return { results: [] };
              return { results: [] };
            },
            async run() {
              if (sql.includes("UPDATE inboxes SET fixed_password = ?2 WHERE address = ?1 AND (fixed_password IS NULL OR fixed_password = '')")) {
                if (inboxState.address === bound[0] && (!inboxState.fixed_password || inboxState.fixed_password === "")) {
                  inboxState.fixed_password = bound[1];
                  return { meta: { changes: 1 } };
                }
                return { meta: { changes: 0 } };
              }
              if (sql.includes("UPDATE inboxes SET persona_json = ?2 WHERE address = ?1")) {
                inboxState.persona_json = bound[1];
                return { meta: { changes: 1 } };
              }
              if (sql.includes("UPDATE inboxes SET user_id = ?2") && sql.includes("fixed_password = NULL")) {
                if (inboxState.user_id === null) {
                  inboxState.user_id = bound[1];
                  inboxState.fixed_password = null;
                  return { meta: { changes: 1 } };
                }
                return { meta: { changes: 0 } };
              }
              if (sql.includes("INSERT INTO matrix_accounts")) {
                matrixRows.push({
                  id: bound[0],
                  user_id: bound[1],
                  service: bound[2],
                  tag: bound[3],
                  address: bound[4],
                  username: bound[5],
                  password: bound[6],
                  totp_secret: bound[7],
                  api_key: bound[8],
                  recovery_codes: bound[9],
                  opsec_note: bound[10],
                  status: bound[11],
                  expires_at: bound[12],
                  created_at: bound[13],
                  updated_at: bound[13],
                });
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            },
          };
          return stmt;
        },
        async batch(stmts) {
          for (const s of stmts) {
            if (s && typeof s.run === "function") await s.run();
          }
          return [];
        },
      },
      FILE_KV: { async get() { return null; }, async put() {}, async delete() {} },
    };

    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const ownerUser = { id: "u-owner", email: "member@menyurat.me", role: "member", authType: "session" };
    const adminUser = { id: "u-admin", email: "admin@menyurat.me", role: "admin", authType: "session" };

    // 1. First GET /api/inbox/:addr generates & encrypts fixed_password at rest
    const getRes1 = await handleInboxRoutes(
      new Request(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}`, { method: "GET" }),
      env,
      new URL(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}`),
      ownerUser,
    );
    expect(getRes1.status).toBe(200);
    const getBody1 = await getRes1.json();
    expect(getBody1.fixed_password).toBeTruthy();
    expect(getBody1.fixed_password.length).toBeGreaterThanOrEqual(12);
    expect(inboxState.fixed_password).toMatch(/^enc:v2:/);

    // 2. Reroll persona ("Acak ulang") changes persona name but preserves exact fixed_password
    const prevName = getBody1.persona.full_name;
    const rerollRes = await handleInboxRoutes(
      new Request(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}/persona`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ region: "jp" }),
      }),
      env,
      new URL(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}/persona`),
      ownerUser,
    );
    expect(rerollRes.status).toBe(200);
    const rerollBody = await rerollRes.json();
    expect(rerollBody.fixed_password).toBe(getBody1.fixed_password);
    expect(rerollBody.persona.country_code).toBe("JP");
    expect(rerollBody.persona.full_name).not.toBe(prevName);

    // 3. Admin peek must NOT receive owner's fixed_password
    const peekRes = await handleInboxRoutes(
      new Request(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}`, { method: "GET" }),
      env,
      new URL(`https://menyurat.me/api/inbox/${encodeURIComponent(inboxState.address)}`),
      adminUser,
    );
    expect(peekRes.status).toBe(200);
    const peekBody = await peekRes.json();
    expect(peekBody.fixed_password).toBeNull();

    // 4. First Matrix account on this inbox syncs with fixed_password; second gets unique 18-char password
    const mxRes1 = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: inboxState.address, service: "GitHub" }),
      }),
      env,
      new URL("https://menyurat.me/api/matrix"),
      ownerUser,
    );
    expect(mxRes1.status).toBe(201);
    const mxBody1 = await mxRes1.json();
    expect(mxBody1.account.password).toBe(getBody1.fixed_password);

    const mxRes2 = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: inboxState.address, service: "Vercel" }),
      }),
      env,
      new URL("https://menyurat.me/api/matrix"),
      ownerUser,
    );
    expect(mxRes2.status).toBe(201);
    const mxBody2 = await mxRes2.json();
    expect(mxBody2.account.password).toBeTruthy();
    expect(mxBody2.account.password).not.toBe(getBody1.fixed_password);
    expect(mxBody2.account.password.length).toBe(18);

    // 5. Same-owner ensureInbox keeps fixed_password; unowned claim resets fixed_password = NULL
    const sameRes = await ensureInbox(env, inboxState.address, "moffe.eu.cc", "u-owner", 3600);
    expect(sameRes.fixed_password).toMatch(/^enc:v2:/);

    inboxState.user_id = null;
    const claimRes = await ensureInbox(env, inboxState.address, "moffe.eu.cc", "u-new-owner", 3600);
    expect(claimRes.fixed_password).toBeNull();
    expect(inboxState.fixed_password).toBeNull();
  });

  it("15. Domain Expiry: admin POST/PATCH validates expires_at, supports null reset, and keeps public /api/domains free of expires_at", async () => {
    const domStore = new Map([
      ["moffe.eu.cc", { domain: "moffe.eu.cc", label: "moffe", is_active: 1, is_default: 1, is_premium: 0, expires_at: "2027-11-15" }],
    ]);
    const env = {
      DB: {
        prepare(sql) {
          let bound = [];
          const stmt = {
            bind(...args) { bound = args; return stmt; },
            async first() {
              if (sql.includes("FROM domains WHERE domain = ?1")) {
                return domStore.get(bound[0]) ? { ...domStore.get(bound[0]) } : null;
              }
              return null;
            },
            async all() {
              if (sql.includes("FROM domains WHERE is_active = 1")) {
                return {
                  results: [...domStore.values()]
                    .filter((d) => d.is_active === 1)
                    .map(({ domain, label, is_default, is_premium }) => ({ domain, label, is_default, is_premium })),
                };
              }
              if (sql.includes("FROM domains ORDER BY domain")) {
                return { results: [...domStore.values()].map((d) => ({ ...d })) };
              }
              return { results: [] };
            },
            async run() {
              if (sql.startsWith("INSERT INTO domains")) {
                domStore.set(bound[0], {
                  domain: bound[0],
                  is_active: 1,
                  is_default: bound[1],
                  label: bound[2],
                  is_premium: bound[4],
                  expires_at: bound[5],
                  created_at: bound[3],
                });
                return { meta: { changes: 1 } };
              }
              if (sql.startsWith("UPDATE domains SET is_active")) {
                const cur = domStore.get(bound[0]);
                if (cur) {
                  if (bound[1] !== null) cur.is_active = bound[1];
                  if (bound[2] !== null) cur.is_default = bound[2];
                  if (bound[3] !== null) cur.label = bound[3];
                  if (bound[4] !== null) cur.is_premium = bound[4];
                  if (bound[5] === 1) cur.expires_at = bound[6];
                }
                return { meta: { changes: cur ? 1 : 0 } };
              }
              return { meta: { changes: 1 } };
            },
          };
          return stmt;
        },
      },
    };

    const { handleAdmin } = await import("../src/routes/admin.js");
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const ownerUser = { id: "u-owner", email: "owner@menyurat.me", role: "owner", authType: "session" };
    const memberUser = { id: "u-mem", email: "member@menyurat.me", role: "member", authType: "session" };

    // Invalid date rejected on POST
    const badPost = await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "bad.eu.cc", expires_at: "2027-02-30" }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/domains"),
      ownerUser,
    );
    expect(badPost.status).toBe(400);
    expect((await badPost.json()).error).toBe("invalid_expires_at");

    // Valid date saved on POST
    const okPost = await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "prideai.loc.cc", label: "prideai", expires_at: "2126-12-16" }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/domains"),
      ownerUser,
    );
    expect(okPost.status).toBe(200);
    expect(domStore.get("prideai.loc.cc").expires_at).toBe("2126-12-16");

    // PATCH updates and clears expires_at
    const patchNew = await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains/moffe.eu.cc", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expires_at: "2028-01-10" }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/domains/moffe.eu.cc"),
      ownerUser,
    );
    expect(patchNew.status).toBe(200);
    expect(domStore.get("moffe.eu.cc").expires_at).toBe("2028-01-10");

    const patchClear = await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains/moffe.eu.cc", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expires_at: null }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/domains/moffe.eu.cc"),
      ownerUser,
    );
    expect(patchClear.status).toBe(200);
    expect(domStore.get("moffe.eu.cc").expires_at).toBeNull();

    // Admin list returns expires_at, public /api/domains omits expires_at
    const adminList = await (await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains", { method: "GET" }),
      env,
      new URL("https://menyurat.me/api/admin/domains"),
      ownerUser,
    )).json();
    expect(adminList.domains.find((d) => d.domain === "prideai.loc.cc").expires_at).toBe("2126-12-16");

    const pubList = await (await handleInboxRoutes(
      new Request("https://menyurat.me/api/domains", { method: "GET" }),
      env,
      new URL("https://menyurat.me/api/domains"),
      memberUser,
    )).json();
    expect(pubList.domains[0]).not.toHaveProperty("expires_at");
  });

  it("16. Anti-DDoS Fast-Reject: rejects malformed session cookies and API keys in memory with 0 D1 queries", async () => {
    const { getSessionUser } = await import("../src/auth.js");
    const { currentUser } = await import("../src/utils.js");
    let dbCalls = 0;
    const env = {
      DB: {
        prepare() {
          dbCalls++;
          return { bind() { return this; }, async first() { return null; } };
        },
      },
    };

    const badCookies = [
      "__Host-mn_session=short",
      "__Host-mn_session=invalid!chars$here_123456789012345678901234567890",
      "mn_session=" + "a".repeat(129),
    ];
    for (const cookie of badCookies) {
      const r1 = await getSessionUser(env, new Request("https://menyurat.me/api/my/inboxes", { headers: { cookie } }));
      expect(r1).toBeNull();
      const r2 = await currentUser(env, new Request("https://menyurat.me/api/my/inboxes", { headers: { cookie } }));
      expect(r2).toBeNull();
    }

    const badApiKeys = [
      { "x-api-key": "mn_short" },
      { "x-api-key": "not_mn_prefix_12345678901234567890123456789012" },
      { authorization: "Bearer mn_bad!chars_123456789012345678901234567890" },
    ];
    for (const headers of badApiKeys) {
      const r = await currentUser(env, new Request("https://menyurat.me/api/my/inboxes", { headers }));
      expect(r).toBeNull();
    }

    const bigReq = await worker.fetch(new Request("https://menyurat.me/api/auth/login", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", "Content-Length": "2097152" },
      body: "{}",
    }), env);
    expect(bigReq.status).toBe(413);
    expect((await bigReq.json()).error).toBe("payload_too_large");

    expect(dbCalls).toBe(0);

    const personaSrc = fs.readFileSync(path.resolve("src/persona.js"), "utf8");
    expect(/[^\x00-\x7F]/.test(personaSrc)).toBe(false);
  });
});

describe("17. Security Audit Remediation Suite (SEC-04..SEC-22)", () => {
  it("SEC-04: password change & reset disable webhooks and Telegram settings", async () => {
    const { handleAuth } = await import("../src/routes/auth.js");
    const { hashPassword } = await import("../src/auth.js");
    const passHash = await hashPassword("correcthorse123");
    const token = "sec04-sess-token-1234567890abcdefghij";
    const tokenHash = await sha256Hex(token);
    const resetToken = "sec04-reset-token-1234567890";
    const resetHash = await sha256Hex(resetToken);
    let whActive = 1;
    let tgEnabled = 1;
    let resetUsed = false;

    const db = {
      prepare(sql) {
        return {
          _sql: sql,
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              return this._args[0] === tokenHash
                ? { id: "u-sec04", email: "sec04@menyurat.me", name: "Sec04", role: "vip", status: "approved", totp_enabled: 0, expires_at: Date.now() + 60_000 }
                : null;
            }
            if (sql.includes("SELECT pass_hash, totp_secret, totp_enabled FROM users")) {
              return { pass_hash: passHash, totp_secret: null, totp_enabled: 0 };
            }
            if (sql.includes("FROM password_resets WHERE token_hash")) {
              return this._args[0] === resetHash
                ? { id: "pr-1", user_id: "u-sec04", expires_at: Date.now() + 60_000, used_at: resetUsed ? Date.now() : null }
                : null;
            }
            if (sql.includes("SELECT email, role, status FROM users WHERE id")) {
              return { email: "sec04@menyurat.me", role: "vip", status: "approved" };
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              return { count: 1, window_start: Date.now() };
            }
            return null;
          },
          async run() {
            if (sql.includes("UPDATE password_resets SET used_at")) {
              resetUsed = true;
              return { success: true, meta: { changes: 1 } };
            }
            if (sql.includes("UPDATE webhooks SET active = 0")) whActive = 0;
            if (sql.includes("UPDATE telegram_settings SET enabled = 0")) tgEnabled = 0;
            return { success: true, meta: { changes: 1 } };
          },
          async all() { return { results: [] }; },
        };
      },
      async batch(stmts) {
        for (const s of stmts) await s.run();
      },
    };
    const env = { DB: db };

    const resPw = await handleAuth(new Request("https://menyurat.me/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}` },
      body: JSON.stringify({ current: "correcthorse123", next: "newpass123456" }),
    }), env, new URL("https://menyurat.me/api/auth/password"));
    expect(resPw.status).toBe(200);
    expect(whActive).toBe(0);
    expect(tgEnabled).toBe(0);

    whActive = 1;
    tgEnabled = 1;
    const resReset = await handleAuth(new Request("https://menyurat.me/api/auth/reset", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: "https://menyurat.me" },
      body: JSON.stringify({ token: resetToken, next: "resetpass1234" }),
    }), env, new URL("https://menyurat.me/api/auth/reset"));
    expect(resReset.status).toBe(200);
    expect(whActive).toBe(0);
    expect(tgEnabled).toBe(0);
  });

  it("SEC-05: linear HTML stripping and link extraction finish 400KB pathological input in < 100ms", async () => {
    const { cleanHtmlToPlainText, extractMagicLinkServer } = await import("../src/routes/inbox.js");
    const samples = [
      "<".repeat(400_000),
      "<!--".repeat(100_000),
      "<style".repeat(66_667),
    ];
    for (const html of samples) {
      const raw = `From: ${"a".repeat(2000)} <test@example.com>\r\nTo: u@menyurat.me\r\nSubject: Perf\r\nContent-Type: text/html; charset=utf-8\r\n\r\n${html}`;
      const t0 = performance.now();
      const parsed = parseEmail(raw);
      const cleaned = cleanHtmlToPlainText(html);
      const link = extractMagicLinkServer("Confirm", "", html, false);
      const dt = performance.now() - t0;
      expect(dt).toBeLessThan(100);
      expect(typeof parsed.text).toBe("string");
      expect(typeof cleaned).toBe("string");
      expect(link).toBeNull();
    }
  });

  it("SEC-06 & SEC-12: enforces 60 inbound/hr rate limit and deduplicates only identical deliveries (allows distinct emails with same Message-ID)", async () => {
    const { ingest } = await import("../src/email-handler.js");
    const rlStore = new Map();
    const msgs = [];
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("SELECT address, domain, user_id")) {
              return { address: "flood@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: 1 };
            }
            if (sql.includes("SELECT id FROM messages WHERE inbox")) {
              return msgs.find((m) => m.inbox === this._args[0] && m.id === this._args[1]) || null;
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              const [k, t, w] = this._args;
              const prev = rlStore.get(k);
              const next = (!prev || (t - prev.window_start > w))
                ? { count: 1, window_start: t }
                : { count: prev.count + 1, window_start: prev.window_start };
              rlStore.set(k, next);
              return next;
            }
            return null;
          },
          async run() {
            if (sql.includes("INSERT OR IGNORE INTO messages")) {
              msgs.push({ id: this._args[0], inbox: this._args[1], subject: this._args[5] });
              return { success: true, meta: { changes: 1 } };
            }
            return { success: true, meta: { changes: 1 } };
          },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, MAX_INBOUND_PER_HOUR: "60" };

    // SEC-12: two distinct emails sharing the same Message-ID are both saved
    const emlA = new TextEncoder().encode("Message-ID: <shared@example.com>\r\nFrom: a@ex.com\r\nSubject: First\r\n\r\nBody A");
    const emlB = new TextEncoder().encode("Message-ID: <shared@example.com>\r\nFrom: b@ex.com\r\nSubject: Second\r\n\r\nBody B");
    const idA = await ingest(env, "flood@menyurat.me", emlA);
    const idB = await ingest(env, "flood@menyurat.me", emlB);
    expect(idA).toBeTruthy();
    expect(idB).toBeTruthy();
    expect(idA).not.toBe(idB);

    // SEC-06 + #1: per-sender-domain caps spam at 25/hr while legit domain OTP still lands, and total inbox cap at 60/hr
    for (let i = 2; i < 40; i++) {
      const spamEml = new TextEncoder().encode(`Message-ID: <spam${i}@evil.example>\r\nFrom: s@evil.example\r\nSubject: Spam ${i}\r\n\r\nBody ${i}`);
      await ingest(env, "flood@menyurat.me", spamEml);
    }
    const legitAfterSpam = await ingest(
      env,
      "flood@menyurat.me",
      new TextEncoder().encode("Message-ID: <otp@google.com>\r\nFrom: noreply@google.com\r\nSubject: OTP 123456\r\n\r\nCode 123456"),
    );
    expect(legitAfterSpam).toBeTruthy();

    for (let i = 0; i < 100; i++) {
      const eml = new TextEncoder().encode(`Message-ID: <m${i}@dom${i % 10}.example>\r\nFrom: s@dom${i % 10}.example\r\nSubject: S${i}\r\n\r\nBody ${i}`);
      await ingest(env, "flood@menyurat.me", eml);
    }
    expect(msgs.length).toBe(61); // 60 regular + 1 OTP in separate quota
  });

  it("SEC-07: owner can still access other user's Matrix vault secrets, and audit_log records matrix.owner_peek", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const audits = [];
    const env = {
      VAULT_SECRET: "test-vault-secret-32bytes-minimum!!",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM matrix_accounts WHERE id")) {
                return { id: "mx-other", user_id: "u-other", service: "GitHub", address: "x@menyurat.me", password: "pw-1", totp_secret: null, api_key: null, recovery_codes: null };
              }
              return null;
            },
            async run() {
              if (sql.includes("INSERT INTO audit_log")) audits.push({ action: this._args[3], target: this._args[4], meta: this._args[5] });
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
      },
    };
    const ownerUser = { id: "u-owner", email: "owner@menyurat.me", role: "owner", authType: "session" };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/mx-other/secrets"),
      env,
      new URL("https://menyurat.me/api/matrix/mx-other/secrets"),
      ownerUser,
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.password).toBe("pw-1");
    expect(audits.some((a) => a.action === "matrix.owner_peek")).toBe(true);
  });

  it("SEC-11: returns 413 for chunked 3MB body without Content-Length", async () => {
    const stream = new ReadableStream({
      start(ctrl) {
        const chunk = new Uint8Array(512 * 1024).fill(65);
        for (let i = 0; i < 6; i++) ctrl.enqueue(chunk);
        ctrl.close();
      },
    });
    const req = new Request("https://menyurat.me/api/auth/login", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", "Content-Type": "application/json" },
      body: stream,
      duplex: "half",
    });
    const res = await worker.fetch(req, createMockEnv());
    expect(res.status).toBe(413);
    expect((await res.json()).error).toBe("payload_too_large");
  });

  it("SEC-13: generates 80-bit 21-char recovery codes, supports both new and legacy codes, and sets #otpCode maxlength=24", async () => {
    const { recoveryCodes } = await import("../src/totp.js");
    const { handleAuth } = await import("../src/routes/auth.js");
    const codes = recoveryCodes(8);
    expect(codes.length).toBe(8);
    expect(codes[0]).toMatch(/^[0-9a-f]{10}-[0-9a-f]{10}$/);
    expect(codes[0].length).toBe(21);

    const html = fs.readFileSync(path.resolve("public/index.html"), "utf8");
    expect(html).toMatch(/id="otpCode"[^>]*maxlength="24"/);

    const newHash = await sha256Hex("u1|" + codes[0].replace(/-/g, "").toLowerCase());
    const legacyHash = await sha256Hex("u1|abcd1234");
    const usedHashes = new Set();
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              if (sql.includes("FROM login_tickets WHERE token_hash")) return { token_hash: this._args[0], user_id: "u1", expires_at: Date.now() + 60_000, used_at: null };
              if (sql.includes("FROM users WHERE id")) return { id: "u1", email: "u1@menyurat.me", name: "U1", role: "member", status: "approved", totp_secret: null, totp_enabled: 1 };
              return null;
            },
            async run() {
              if (sql.includes("UPDATE recovery_codes SET used_at")) {
                const h = this._args[1];
                if ((h === newHash || h === legacyHash) && !usedHashes.has(h)) {
                  usedHashes.add(h);
                  return { success: true, meta: { changes: 1 } };
                }
                return { success: true, meta: { changes: 0 } };
              }
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
      },
    };
    const rNew = await handleAuth(new Request("https://menyurat.me/api/auth/2fa/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket: "tok1", code: codes[0] }),
    }), env, new URL("https://menyurat.me/api/auth/2fa/verify"));
    expect(rNew.status).toBe(200);

    const rLegacy = await handleAuth(new Request("https://menyurat.me/api/auth/2fa/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket: "tok2", code: "abcd-1234" }),
    }), env, new URL("https://menyurat.me/api/auth/2fa/verify"));
    expect(rLegacy.status).toBe(200);
  });

  it("SEC-14: rejects http:// webhook URLs and allows https://", () => {
    expect(isSafeWebhookUrl("http://hooks.example.com/webhook", "menyurat.me")).toBe(false);
    expect(isSafeWebhookUrl("https://hooks.example.com/webhook", "menyurat.me")).toBe(true);
  });

  it("SEC-15: schema.sql creates idx_sent_from exactly once after sent_messages table", () => {
    const schema = fs.readFileSync(path.resolve("schema.sql"), "utf8");
    const idxMatches = [...schema.matchAll(/CREATE INDEX IF NOT EXISTS idx_sent_from/g)];
    expect(idxMatches.length).toBe(1);
    const tblPos = schema.indexOf("CREATE TABLE IF NOT EXISTS sent_messages");
    expect(tblPos).toBeGreaterThan(-1);
    expect(idxMatches[0].index).toBeGreaterThan(tblPos);
  });

  it("SEC-16: enforces 8-char minimum passwords for all roles including admin/owner and existing hashes", async () => {
    const { handleAdmin } = await import("../src/routes/admin.js");
    const { hashPassword, verifyPassword } = await import("../src/auth.js");
    const oldShortHash = await hashPassword("12345678");
    expect(await verifyPassword("12345678", oldShortHash)).toBe(true);

    const owner = { id: "u-own", email: "own@menyurat.me", role: "owner", authType: "session" };
    const env = { DB: createMockEnv().DB };
    const badAdmin = await handleAdmin(
      new Request("https://menyurat.me/api/admin/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "adm@menyurat.me", password: "7chars!", role: "admin" }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/users"),
      owner,
    );
    expect(badAdmin.status).toBe(400);
    const badJson = await badAdmin.json();
    expect(badJson.error).toBe("password_too_short");
    expect(badJson.min).toBe(8);
  });

  it("SEC-17: never stores plaintext fixed_password when VAULT_SECRET is missing", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    let storedFixedPw = null;
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM domains WHERE domain")) return { domain: "moffe.eu.cc", is_active: 1, is_premium: 0 };
              if (sql.includes("FROM inboxes WHERE address")) return null;
              if (sql.includes("FROM address_tombstones")) return null;
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              return { n: 0 };
            },
            async run() {
              if (sql.includes("UPDATE inboxes SET fixed_password")) storedFixedPw = this._args[1];
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
        async batch() {},
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/new", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }),
      env,
      new URL("https://menyurat.me/api/new"),
      { id: "u1", role: "owner", authType: "session" },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.fixed_password).toBeNull();
    expect(storedFixedPw).toBeNull();
  });

  it("SEC-18: GET /api/matrix omits raw secrets and exposes per-item /secrets and /export endpoints", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const { newSecret } = await import("../src/totp.js");
    const secret = newSecret();
    const row = {
      id: "mx-1", user_id: "u1", service: "GitHub", tag: null, address: "gh@menyurat.me",
      username: "ghuser", password: "my-secret-password", totp_secret: secret,
      api_key: "sk-secret", recovery_codes: "rc-1", opsec_note: null,
      status: "active", expires_at: null, created_at: 1000, updated_at: 1000,
    };
    const env = {
      VAULT_SECRET: "test-vault-secret-32bytes-minimum!!",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM matrix_accounts WHERE id")) return row;
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              return null;
            },
            async run() { return { success: true, meta: { changes: 1 } }; },
            async all() {
              if (sql.includes("FROM matrix_accounts")) return { results: [row] };
              return { results: [] };
            },
          };
        },
      },
    };
    const user = { id: "u1", email: "u1@menyurat.me", role: "owner", authType: "session" };

    const listRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix"),
      env,
      new URL("https://menyurat.me/api/matrix"),
      user,
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    const item = listBody.accounts[0];
    expect(item.has_password).toBe(true);
    expect(item.has_totp).toBe(true);
    expect(item.totp_code).toMatch(/^\d{6}$/);
    expect(item.password).toBeUndefined();
    expect(item.totp_secret).toBeUndefined();
    expect(item.api_key).toBeUndefined();
    expect(item.recovery_codes).toBeUndefined();

    const expRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/export"),
      env,
      new URL("https://menyurat.me/api/matrix/export"),
      user,
    );
    expect(expRes.status).toBe(200);
    const expBody = await expRes.json();
    expect(expBody.accounts[0].password).toBe("my-secret-password");
    expect(expBody.accounts[0].totp_secret).toBe(secret);
  });

  it("SEC-19: rejects expired API keys while keeping legacy non-expiring keys valid", async () => {
    const { currentUser } = await import("../src/utils.js");
    const expiredKey = "mn_expired_key_1234567890123456789012";
    const legacyKey = "mn_legacy_key_12345678901234567890123";
    const expHash = await sha256Hex(expiredKey);
    const legHash = await sha256Hex(legacyKey);
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM api_keys k")) {
                const [h, nowMs] = this._args;
                const row = h === expHash
                  ? { key_id: "k1", id: "u1", email: "u1@menyurat.me", name: "U1", role: "member", status: "approved", totp_enabled: 0, expires_at: Date.now() - 1000 }
                  : (h === legHash
                    ? { key_id: "k2", id: "u1", email: "u1@menyurat.me", name: "U1", role: "member", status: "approved", totp_enabled: 0, expires_at: null }
                    : null);
                if (!row) return null;
                if (row.expires_at !== null && row.expires_at <= nowMs) return null;
                return row;
              }
              return null;
            },
            async run() { return { success: true }; },
            async all() { return { results: [] }; },
          };
        },
      },
    };
    const rExp = await currentUser(env, new Request("https://menyurat.me/api/domains", { headers: { "x-api-key": expiredKey } }));
    const rLeg = await currentUser(env, new Request("https://menyurat.me/api/domains", { headers: { "x-api-key": legacyKey } }));
    expect(rExp).toBeNull();
    expect(rLeg).not.toBeNull();
    expect(rLeg.id).toBe("u1");
  });

  it("SEC-20: hides verify link on spam messages and displays hostname in renderMessageIntoColumn", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain('(m.category || "primary") === "spam"');
    expect(appSrc).toContain("vLinkHost = new URL(vLink.url).hostname");
    expect(appSrc).toContain('(" + esc(vLinkHost) + ")');
  });

  it("SEC-22: accepts legacy mn_session cookie only on http://localhost and rejects it on HTTPS", async () => {
    const { currentUser } = await import("../src/utils.js");
    const tok = "sec22-session-token-1234567890abcdef";
    const tokHash = await sha256Hex(tok);
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM sessions s") && this._args[0] === tokHash) {
                return { id: "u1", email: "u1@menyurat.me", name: "U1", role: "member", status: "approved", totp_enabled: 0, expires_at: Date.now() + 60_000 };
              }
              return null;
            },
          };
        },
      },
    };
    const httpsLegacy = await currentUser(env, new Request("https://menyurat.me/api/domains", {
      headers: { Cookie: `mn_session=${tok}` },
    }));
    const httpLocalLegacy = await currentUser(env, new Request("http://localhost:8787/api/domains", {
      headers: { Cookie: `mn_session=${tok}` },
    }));
    const httpsHost = await currentUser(env, new Request("https://menyurat.me/api/domains", {
      headers: { Cookie: `__Host-mn_session=${tok}` },
    }));
    expect(httpsLegacy).toBeNull();
    expect(httpLocalLegacy).not.toBeNull();
    expect(httpsHost).not.toBeNull();
  });

  it("SEC-03: deploy.ps1 fails closed when wrangler secret list returns non-zero exit code", () => {
    const deploySrc = fs.readFileSync(path.resolve("deploy.ps1"), "utf8");
    expect(deploySrc).toContain("$LASTEXITCODE -ne 0");
    expect(deploySrc).toContain("ConvertFrom-Json");
    expect(deploySrc).toContain("VAULT_SECRET tidak tertimpa");
  });
});

describe("18. Reliability & Edge-Case Remediation Suite (#1..#8)", () => {
  it("#1 & #2: handleEmail calls setReject() on rate limit and re-throws DB errors in worker.email()", async () => {
    const { handleEmail } = await import("../src/email-handler.js");
    const rlStore = new Map();
    const envRate = {
      MAX_INBOUND_PER_SENDER_DOMAIN: "1",
      MAX_INBOUND_PER_HOUR: "200",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM domains WHERE domain")) return { domain: "menyurat.me", is_active: 1 };
              if (sql.includes("FROM inboxes WHERE address")) return { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 60_000, pinned: 1 };
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
                const [k, t, w] = this._args;
                const prev = rlStore.get(k);
                const next = (!prev || (t - prev.window_start > w)) ? { count: 1, window_start: t } : { count: prev.count + 1, window_start: prev.window_start };
                rlStore.set(k, next);
                return next;
              }
              return null;
            },
            async run() { return { success: true, meta: { changes: 1 } }; },
            async all() { return { results: [] }; },
          };
        },
      },
    };
    const mkMsg = (id) => {
      const rawBytes = new TextEncoder().encode(`Message-ID: <${id}@spam.test>\r\nFrom: s@spam.test\r\nSubject: Hi\r\n\r\nBody`);
      let rejectedReason = null;
      return {
        to: "a@menyurat.me",
        from: "s@spam.test",
        raw: new ReadableStream({ start(c) { c.enqueue(rawBytes); c.close(); } }),
        setReject(r) { rejectedReason = r; },
        getRejected: () => rejectedReason,
      };
    };
    const m1 = mkMsg("1");
    await handleEmail(m1, envRate, null);
    expect(m1.getRejected()).toBeNull();

    const m2 = mkMsg("2");
    await handleEmail(m2, envRate, null);
    expect(m2.getRejected()).toContain("Rate limit exceeded");

    const envErr = {
      DB: {
        prepare() {
          return {
            bind() { return this; },
            async first() { throw new Error("D1_TRANSIENT_FAILURE"); },
          };
        },
      },
    };
    await expect(worker.email({ to: "a@menyurat.me", raw: new ReadableStream() }, envErr, null)).rejects.toThrow("D1_TRANSIENT_FAILURE");
  });

  it("#3: Matrix TOTP countdown and refresh schedule are anchored to server totp_rem", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain("stampMatrixTotpExpiry");
    expect(appSrc).toContain("data-mx-totp-exp");
    expect(appSrc).toContain("fetchedAt + acc.totp_rem * 1000 + 400");
  });

  it("#4: unpinning an expired inbox grants fresh expires_at to inbox, messages, and attachments", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const pastExp = Date.now() - 86400_000;
    let updatedInboxExp = null;
    let updatedMsgExp = null;
    let updatedAttExp = null;
    const env = {
      DB: {
        prepare(sql) {
          return {
            _sql: sql,
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "old@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1000, expires_at: pastExp, pinned: 1, favorite: 0, note: null, persona_json: null, fixed_password: null };
              }
              return null;
            },
            async run() {
              if (sql.includes("UPDATE inboxes SET pinned = 0, expires_at")) updatedInboxExp = this._args[1];
              if (sql.includes("UPDATE messages SET expires_at")) updatedMsgExp = this._args[1];
              if (sql.includes("UPDATE attachments SET expires_at")) updatedAttExp = this._args[1];
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
        },
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/inbox/old%40menyurat.me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pinned: false }),
      }),
      env,
      new URL("https://menyurat.me/api/inbox/old%40menyurat.me"),
      { id: "u1", email: "u1@menyurat.me", role: "vip", authType: "session" },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.pinned).toBe(0);
    expect(body.expires_at).toBeGreaterThan(Date.now() + 86400_000);
    expect(updatedInboxExp).toBe(body.expires_at);
    expect(updatedMsgExp).toBe(body.expires_at);
    expect(updatedAttExp).toBe(body.expires_at);

    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain("Lepas simpanan permanen untuk ");
  });

  it("#5: unclosed <head> and stray <!-- preserve following OTP text while keeping 400KB pathological HTML < 100ms", async () => {
    const { stripHtmlLinear } = await import("../src/mime.js");
    const brokenHead = "<head><meta charset='utf-8'>Your OTP code is 778899";
    const brokenComment = "Hello <!-- unclosed comment Your OTP is 445566";
    expect(stripHtmlLinear(brokenHead)).toContain("778899");
    expect(stripHtmlLinear(brokenComment)).toContain("445566");

    const t0 = performance.now();
    stripHtmlLinear("<head>".repeat(66_667));
    stripHtmlLinear("<!--".repeat(100_000));
    expect(performance.now() - t0).toBeLessThan(100);
  });

  it("#6: null JSON body and invalid %ZZ URL encoding return 400 (never 500)", async () => {
    const env = createMockEnv();
    const token = "sec-badreq-tok-1234567890abcdefghij";
    const tokHash = await sha256Hex(token);
    const origPrepare = env.DB.prepare.bind(env.DB);
    env.DB.prepare = (sql) => {
      const stmt = origPrepare(sql);
      const origFirst = stmt.first.bind(stmt);
      stmt.first = async () => {
        if (sql.includes("FROM sessions s") && stmt._args[0] === tokHash) {
          return { id: "u1", email: "u1@menyurat.me", name: "U1", role: "member", status: "approved", totp_enabled: 0, expires_at: Date.now() + 60_000 };
        }
        return origFirst();
      };
      return stmt;
    };

    const nullBodyRes = await worker.fetch(new Request("https://menyurat.me/api/auth/login", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", "Content-Type": "application/json" },
      body: "null",
    }), env);
    expect(nullBodyRes.status).toBe(400);
    expect((await nullBodyRes.json()).error).toBe("invalid_json");

    const badUrlRes = await worker.fetch(new Request("https://menyurat.me/api/inbox/%ZZ", {
      method: "GET",
      headers: { Cookie: `__Host-mn_session=${token}` },
    }), env);
    expect(badUrlRes.status).toBe(400);
    expect((await badUrlRes.json()).error).toBe("invalid_url_encoding");
  });

  it("#7: resolveDomain prioritizes DB is_default = 1 over env.DEFAULT_DOMAIN", async () => {
    const { resolveDomain } = await import("../src/utils.js");
    const env = {
      DEFAULT_DOMAIN: "old-env.eu.cc",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("is_default = 1")) return { domain: "admin-picked.eu.cc" };
              if (sql.includes("WHERE domain = ?1")) return { domain: this._args[0], is_active: 1 };
              return null;
            },
          };
        },
      },
    };
    const r = await resolveDomain(env, "");
    expect(r.domain).toBe("admin-picked.eu.cc");
  });

  it("#8: handleScheduled deletes > 20 expired messages across batches in a single run", async () => {
    const { handleScheduled } = await import("../src/cron.js");
    const expiredIds = Array.from({ length: 45 }, (_, i) => ({ id: `m-${i}`, inbox: "a@menyurat.me", raw_key: null }));
    const deletedIds = new Set();
    let d1Queries = 0;
    const env = {
      DB: {
        prepare(sql) {
          return {
            _sql: sql,
            _args: [],
            bind(...args) { this._args = args; return this; },
            async all() {
              d1Queries++;
              if (sql.includes("SELECT id, inbox, raw_key FROM messages")) {
                const rem = expiredIds.filter((m) => !deletedIds.has(m.id)).slice(0, 25);
                return { results: rem };
              }
              return { results: [] };
            },
            async run() {
              d1Queries++;
              if (sql.includes("DELETE FROM messages WHERE (inbox, id) IN")) {
                for (let i = 1; i < this._args.length; i += 2) deletedIds.add(this._args[i]);
              }
              return { success: true, meta: { changes: 1 } };
            },
            async first() { d1Queries++; return null; },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
        },
      },
    };
    await handleScheduled({}, env);
    expect(deletedIds.size).toBe(45);
    expect(d1Queries).toBeLessThanOrEqual(40);
  });
});

describe("19. Edge-Case Follow-up Fixes (B..E)", () => {
  it("B: OTP emails bypass sender-domain/regular flood and never trigger setReject()", async () => {
    const { handleEmail } = await import("../src/email-handler.js");
    const rlStore = new Map();
    const msgs = [];
    const env = {
      MAX_INBOUND_PER_SENDER_DOMAIN: "3",
      MAX_INBOUND_PER_HOUR: "5",
      MAX_INBOUND_OTP_PER_HOUR: "50",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM domains WHERE domain")) return { domain: "menyurat.me", is_active: 1 };
              if (sql.includes("FROM inboxes WHERE address")) return { address: "victim@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: 1 };
              if (sql.includes("SELECT id FROM messages WHERE inbox")) return msgs.find((m) => m.id === this._args[1]) || null;
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
                const [k, t, w] = this._args;
                const prev = rlStore.get(k);
                const next = (!prev || (t - prev.window_start > w)) ? { count: 1, window_start: t } : { count: prev.count + 1, window_start: prev.window_start };
                rlStore.set(k, next);
                return next;
              }
              return null;
            },
            async run() {
              if (sql.includes("INSERT OR IGNORE INTO messages")) {
                msgs.push({ id: this._args[0], subject: this._args[5] });
                return { success: true, meta: { changes: 1 } };
              }
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
        async batch() {},
      },
    };
    const mkMsg = (rawStr, from) => {
      const b = new TextEncoder().encode(rawStr);
      let rej = null;
      return {
        to: "victim@menyurat.me",
        from,
        raw: new ReadableStream({ start(c) { c.enqueue(b); c.close(); } }),
        setReject(r) { rej = r; },
        getRejected: () => rej,
      };
    };

    // Flood 5 spoofed non-OTP emails from bank.test (exceeds MAX_INBOUND_PER_SENDER_DOMAIN=3)
    for (let i = 0; i < 5; i++) {
      await handleEmail(mkMsg(`Message-ID: <f${i}@bank.test>\r\nFrom: spoof@bank.test\r\nSubject: Hello ${i}\r\n\r\nNoise`, "spoof@bank.test"), env, null);
    }
    expect(msgs.length).toBe(3);

    // Genuine OTP email from the exact same flooded domain bank.test STILL succeeds without setReject
    const otpMsg = mkMsg("Message-ID: <real-otp@bank.test>\r\nFrom: noreply@bank.test\r\nSubject: Verification code 654321\r\n\r\nYour verification code is 654321", "noreply@bank.test");
    await handleEmail(otpMsg, env, null);
    expect(otpMsg.getRejected()).toBeNull();
    expect(msgs.some((m) => m.subject.includes("654321"))).toBe(true);
  });

  it("C: inbox_log failure is non-fatal, and attachment DB failure rolls back message so retry completes", async () => {
    const { ingest } = await import("../src/email-handler.js");
    const msgs = new Map();
    const atts = [];
    let failAttInsert = true;
    let failInboxLog = true;
    const kv = new Map();
    const env = {
      FILE_KV: {
        async put(k, v) { kv.set(k, v); },
        async delete(k) { kv.delete(k); },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "c@menyurat.me", domain: "menyurat.me", user_id: null, created_at: 1, expires_at: Date.now() + 3600_000, pinned: 1 };
              }
              if (sql.includes("SELECT id FROM messages WHERE inbox")) {
                return msgs.has(this._args[1]) ? { id: this._args[1] } : null;
              }
              return null;
            },
            async run() {
              if (sql.includes("INSERT OR IGNORE INTO messages")) {
                msgs.set(this._args[0], { id: this._args[0], attach_count: this._args[12] });
                return { success: true, meta: { changes: 1 } };
              }
              if (sql.includes("INSERT INTO attachments")) {
                if (failAttInsert) throw new Error("ATT_DB_ERR");
                atts.push({ id: this._args[0], message_id: this._args[1] });
                return { success: true, meta: { changes: 1 } };
              }
              if (sql.includes("DELETE FROM messages WHERE inbox")) {
                msgs.delete(this._args[1]);
                return { success: true, meta: { changes: 1 } };
              }
              if (sql.includes("INSERT OR IGNORE INTO inbox_log")) {
                if (failInboxLog) throw new Error("INBOX_LOG_ERR");
              }
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
        async batch() {},
      },
    };
    const emlWithAtt = new TextEncoder().encode(
      "Message-ID: <att1@ex.com>\r\nFrom: a@ex.com\r\nSubject: Doc\r\nContent-Type: multipart/mixed; boundary=b1\r\n\r\n--b1\r\nContent-Type: text/plain\r\n\r\nHi\r\n--b1\r\nContent-Type: text/plain; name=\"a.txt\"\r\nContent-Disposition: attachment; filename=\"a.txt\"\r\n\r\nhello\r\n--b1--\r\n"
    );

    await expect(ingest(env, "c@menyurat.me", emlWithAtt, null, { skipRateLimit: true })).rejects.toThrow("ATT_DB_ERR");
    expect(msgs.size).toBe(0); // Rolled back cleanly

    // Retry succeeds even if inbox_log fails
    failAttInsert = false;
    const msgId = await ingest(env, "c@menyurat.me", emlWithAtt, null, { skipRateLimit: true });
    expect(msgId).toBeTruthy();
    expect(msgs.size).toBe(1);
    expect(atts.length).toBe(1);
  });

  it("D: cron advances OFFSET past KV-delete failures so subsequent expired messages still get cleaned", async () => {
    const { handleScheduled } = await import("../src/cron.js");
    const rows = Array.from({ length: 40 }, (_, i) => ({
      id: `m-${String(i).padStart(3, "0")}`,
      inbox: "a@menyurat.me",
      raw_key: `raw/a@menyurat.me/m-${i}.eml`,
      expires_at: 1000 + i,
    }));
    const deletedIds = new Set();
    const env = {
      FILE_KV: {
        async delete(key) {
          for (let i = 0; i < 25; i++) {
            if (key === `raw/a@menyurat.me/m-${i}.eml`) throw new Error("KV_FAIL");
          }
        },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async all() {
              if (sql.includes("SELECT id, inbox, raw_key FROM messages")) {
                const offset = Number(this._args[1] || 0);
                const rem = rows.filter((r) => !deletedIds.has(r.id)).slice(offset, offset + 25);
                return { results: rem };
              }
              return { results: [] };
            },
            async run() {
              if (sql.includes("DELETE FROM messages WHERE (inbox, id) IN")) {
                for (let i = 1; i < this._args.length; i += 2) deletedIds.add(this._args[i]);
              }
              return { success: true, meta: { changes: 1 } };
            },
            async first() { return null; },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
        },
      },
    };
    await handleScheduled({}, env);
    expect(deletedIds.size).toBe(15);
  });

  it("E: non-string email/domain inputs (e.g. arrays/objects) do not throw 500", async () => {
    const { normalizeEmail, normalizeDomain, normalizeLocal } = await import("../src/utils.js");
    expect(normalizeEmail([])).toBe("");
    expect(normalizeDomain(["x"])).toBe("");
    expect(normalizeLocal({})).toBe("");

    const env = createMockEnv();
    const res = await worker.fetch(new Request("https://menyurat.me/api/auth/login", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", "Content-Type": "application/json" },
      body: JSON.stringify({ email: [], password: "x" }),
    }), env);
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(401);
  });
});

describe("20. Second-Pass Reliability & UI Fixes (#2..#14)", () => {
  it("#2 & #3: OTP per-sender-domain cap triggers onRateLimited, and pinned inbox skips eviction while non-pinned evicts spam + attachment KV keys", async () => {
    const { handleEmail } = await import("../src/email-handler.js");
    const rlStore = new Map();
    const deletedKv = [];
    const deletedMsgs = [];
    let isPinned = 1;
    const env = {
      MAX_INBOUND_OTP_PER_SENDER_DOMAIN: "2",
      MAX_INBOUND_OTP_PER_HOUR: "2",
      FILE_KV: {
        async put() {},
        async delete(k) { deletedKv.push(k); },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM domains WHERE domain")) return { domain: "menyurat.me", is_active: 1 };
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: isPinned };
              }
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
                const [k, t, w] = this._args;
                const prev = rlStore.get(k);
                const next = (!prev || (t - prev.window_start > w)) ? { count: 1, window_start: t } : { count: prev.count + 1, window_start: prev.window_start };
                rlStore.set(k, next);
                return next;
              }
              if (sql.includes("FROM messages") && sql.includes("category = 'spam'")) {
                return { id: "old-spam-1", raw_key: "raw/a@menyurat.me/old-spam-1.eml" };
              }
              return null;
            },
            async all() {
              if (sql.includes("SELECT r2_key FROM attachments")) {
                return { results: [{ r2_key: "att/a@menyurat.me/old-spam-1/att1" }] };
              }
              return { results: [] };
            },
            async run() {
              if (sql.includes("DELETE FROM messages WHERE id = ?1")) deletedMsgs.push(this._args[0]);
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
        async batch() {},
      },
    };
    const mkOtp = (id, dom) => {
      const b = new TextEncoder().encode(`Message-ID: <${id}@${dom}>\r\nFrom: s@${dom}\r\nSubject: OTP 123456\r\n\r\nYour verification code is 123456`);
      let rej = null;
      return {
        to: "a@menyurat.me",
        from: `s@${dom}`,
        raw: new ReadableStream({ start(c) { c.enqueue(b); c.close(); } }),
        setReject(r) { rej = r; },
        getRejected: () => rej,
      };
    };

    // 2 OTPs from evil.test succeed; 3rd from evil.test hits per-sender-domain OTP cap and calls setReject()
    await handleEmail(mkOtp("1", "evil.test"), env, null);
    await handleEmail(mkOtp("2", "evil.test"), env, null);
    const m3 = mkOtp("3", "evil.test");
    await handleEmail(m3, env, null);
    expect(m3.getRejected()).toContain("otp_sender_domain_rate_limited");

    // On pinned inbox with full OTP quota (2/2), new domain triggers setReject() and does NOT delete spam
    const mPinned = mkOtp("4", "good.test");
    await handleEmail(mPinned, env, null);
    expect(mPinned.getRejected()).toContain("otp_inbox_rate_limited");
    expect(deletedMsgs.length).toBe(0);

    // On non-pinned inbox with full OTP quota, evicts oldest spam + its raw/attachment KV keys and accepts OTP
    isPinned = 0;
    const mUnpinned = mkOtp("5", "good2.test");
    await handleEmail(mUnpinned, env, null);
    expect(mUnpinned.getRejected()).toBeNull();
    expect(deletedMsgs).toContain("old-spam-1");
    expect(deletedKv).toContain("raw/a@menyurat.me/old-spam-1.eml");
    expect(deletedKv).toContain("att/a@menyurat.me/old-spam-1/att1");
  });

  it("#14: cleans up uploaded raw & attachment KV files when attachment DB insert throws", async () => {
    const { ingest } = await import("../src/email-handler.js");
    const kv = new Map();
    const env = {
      FILE_KV: {
        async put(k, v) { kv.set(k, v); },
        async delete(k) { kv.delete(k); },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "c@menyurat.me", domain: "menyurat.me", user_id: null, created_at: 1, expires_at: Date.now() + 3600_000, pinned: 1 };
              }
              return null;
            },
            async run() {
              if (sql.includes("INSERT INTO attachments")) throw new Error("ATT_DB_BOOM");
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [] }; },
          };
        },
        async batch() {},
      },
    };
    const emlWithAtt = new TextEncoder().encode(
      "Message-ID: <kv-clean@ex.com>\r\nFrom: a@ex.com\r\nSubject: Doc\r\nContent-Type: multipart/mixed; boundary=b1\r\n\r\n--b1\r\nContent-Type: text/plain\r\n\r\nHi\r\n--b1\r\nContent-Type: text/plain; name=\"a.txt\"\r\nContent-Disposition: attachment; filename=\"a.txt\"\r\n\r\nhello\r\n--b1--\r\n"
    );
    await expect(ingest(env, "c@menyurat.me", emlWithAtt, null, { skipRateLimit: true })).rejects.toThrow("ATT_DB_BOOM");
    expect(kv.size).toBe(0);
  });

  it("#13: parseTotpSecretInput strictly rejects invalid Base32 typos and short strings", async () => {
    const { parseTotpSecretInput } = await import("../src/routes/inbox.js");
    expect(parseTotpSecretInput("JBSWY3DPEHPK3PXP")).toBe("JBSWY3DPEHPK3PXP");
    expect(parseTotpSecretInput("otpauth://totp/x?secret=JBSW%20Y3DP-EHPK%203PXP==")).toBe("JBSWY3DPEHPK3PXP");
    expect(parseTotpSecretInput("JBSWY3DPEHPK3PXP089")).toBeNull();
    expect(parseTotpSecretInput("ABCD")).toBeNull();
  });

  it("#11: GET /api/message/:addr/:id returns rfc_message_id and app.js passes in_reply_to on Reply", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const rawEml = new TextEncoder().encode("Message-ID: <orig-123@example.com>\r\nFrom: a@example.com\r\nSubject: Hi\r\n\r\nHello");
    const env = {
      FILE_KV: {
        async get() { return rawEml.buffer; },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 60_000, pinned: 1 };
              }
              if (sql.includes("SELECT m.* FROM messages")) {
                return { id: "m1", inbox: "a@menyurat.me", from_addr: "a@example.com", subject: "Hi", raw_key: "raw/a@menyurat.me/m1.eml", read_at: 100 };
              }
              return null;
            },
            async all() { return { results: [] }; },
            async run() { return { success: true }; },
          };
        },
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/message/a%40menyurat.me/m1"),
      env,
      new URL("https://menyurat.me/api/message/a%40menyurat.me/m1"),
      { id: "u1", email: "u1@menyurat.me", role: "member", authType: "session" },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.rfc_message_id).toBe("<orig-123@example.com>");

    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    expect(appSrc).toContain("in_reply_to: m.rfc_message_id || \"\"");
  });

  it("#4..#10 & #12: verifies app.js session expiry redirect, e.min forwarding, address-scoped read/delete, menu refresh guards, unpin state.expires, tab reset, and TOTP stamp", () => {
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    const createUserSrc = appSrc.slice(appSrc.indexOf("async function createUser"), appSrc.indexOf("function renderUsers"));
    expect(createUserSrc).not.toContain("err.min");
    expect(createUserSrc).toContain("e.min");
    expect(appSrc).toContain("e.min = j.min || 0;");
    expect(appSrc).toContain("resetClientSession({ expired: true });");
    expect(appSrc).toContain("msgReadKey(addr, id)");
    expect(appSrc).not.toContain("state.read.has(m.id)");
    expect(appSrc).toContain("const isUnread = !isMsgRead(state.address, m.id);");
    expect(appSrc).toContain("(x.inbox || \"\").toLowerCase() === targetLower && x.id === id");
    expect(appSrc).toContain("#matrixRows details.rowmenu[open]");
    expect(appSrc).toContain("#userTable details.rowmenu[open]");
    expect(appSrc).toContain("state.expires = j.expires_at;");
    expect(appSrc).toContain("stampMatrixTotpExpiry([acc], Date.now());");
    expect(appSrc).toContain("stampMatrixTotpExpiry([a], Date.now());");
  });

  it("UI/UX + i18n: supports ID/EN language toggle, Premium/Standard optgroups, copy feedback, and keyboard shortcuts", () => {
    const htmlSrc = fs.readFileSync(path.resolve("public/index.html"), "utf8");
    const shellSrc = fs.readFileSync(path.resolve("src/app-shell.js"), "utf8");
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");

    expect(htmlSrc).toContain('id="authLangBtn"');
    expect(htmlSrc).toContain('id="authThemeBtn"');
    expect(htmlSrc).toContain('data-peek="loginPassword"');
    expect(htmlSrc).toContain("auth-preview");
    expect(htmlSrc).toContain("menyurat.lang");
    expect(shellSrc).toContain('id="acctLang"');
    expect(shellSrc).toContain('id="langSelect"');
    expect(appSrc).toContain("function applyI18n(");
    expect(appSrc).toContain("function setLang(");
    expect(appSrc).toContain("function flashCopied(");
    expect(appSrc).toContain('document.createElement("optgroup")');
    expect(appSrc).toContain('e.key === "/"');
    expect(appSrc).toContain('e.key === "c"');
    expect(appSrc).toContain('e.key === "r"');
  });

  it("Matrix remediation: raises list/export limits, drops plaintext password toast & dead TOTP code, guards spawn, and adds flashCopied", () => {
    const inboxSrc = fs.readFileSync(path.resolve("src/routes/inbox.js"), "utf8");
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");

    expect(inboxSrc).toContain("LIMIT 2000");
    expect(inboxSrc).toContain("LIMIT 500");
    expect(inboxSrc).toContain("inbox: { pinned: inboxPinned, expires_at: ensured.expires_at }");
    expect(appSrc).not.toContain("mxB32Decode");
    expect(appSrc).not.toContain("clientTotpAt");
    expect(appSrc).not.toContain("disalin: \" + acc.password");
    expect(appSrc).toContain("spawnMatrixAccount._busy");
    expect(appSrc).toContain("flashCopied(b)");
  });

  it("Matrix pagination, server-side search, bulk actions, and favorite domains", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    const shellSrc = fs.readFileSync(path.resolve("src/app-shell.js"), "utf8");

    expect(shellSrc).toContain('id="mxPager"');
    expect(shellSrc).toContain('id="mxBulkBar"');
    expect(appSrc).toContain("function runMatrixBulk(");
    expect(appSrc).toContain("function toggleFavDomain(");
    expect(appSrc).toContain("menyurat.favDomains");

    let bulkSql = "";
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              if (sql.includes("SELECT COUNT(*) AS n FROM matrix_accounts")) return { n: 120 };
              return { n: 0 };
            },
            async all() {
              if (sql.includes("GROUP BY status")) return { results: [{ status: "active", n: 100 }, { status: "burned", n: 20 }] };
              if (sql.includes("FROM matrix_accounts")) return { results: [] };
              return { results: [] };
            },
            async run() {
              if (sql.includes("UPDATE matrix_accounts")) bulkSql = sql;
              return { success: true, meta: { changes: 2 } };
            },
          };
        },
        async batch() {},
      },
    };
    const user = { id: "u1", email: "u1@menyurat.me", role: "owner", authType: "session" };

    // 1. Paginated GET /api/matrix
    const pgRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix?page=2&limit=25&status=active&q=github"),
      env,
      new URL("https://menyurat.me/api/matrix?page=2&limit=25&status=active&q=github"),
      user,
    );
    expect(pgRes.status).toBe(200);
    const pgJson = await pgRes.json();
    expect(pgJson.page).toBe(2);
    expect(pgJson.limit).toBe(25);
    expect(pgJson.total_all).toBe(120);
    expect(pgJson.pages).toBe(Math.ceil(120 / 25));
    expect(pgJson.counts.active).toBe(100);
    expect(pgJson.counts.burned).toBe(20);

    // 2. POST /api/matrix/bulk guards and batch update
    const emptyBulk = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: [], action: "delete" }),
      }),
      env,
      new URL("https://menyurat.me/api/matrix/bulk"),
      user,
    );
    expect(emptyBulk.status).toBe(400);

    const badAction = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: ["id1"], action: "nuke" }),
      }),
      env,
      new URL("https://menyurat.me/api/matrix/bulk"),
      user,
    );
    expect(badAction.status).toBe(400);

    const okBulk = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: ["id1", "id2"], action: "status", status: "burned" }),
      }),
      env,
      new URL("https://menyurat.me/api/matrix/bulk"),
      user,
    );
    expect(okBulk.status).toBe(200);
    const okBulkJson = await okBulk.json();
    expect(okBulkJson.affected).toBe(2);
    expect(bulkSql).toContain("UPDATE matrix_accounts SET status = ?1");
  });

  it("Batch spawn, expiring filter, webhook PUT test, and domain expiry alert", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const { handleWebhookRoutes } = await import("../src/routes/webhooks.js");
    const appSrc = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    const shellSrc = fs.readFileSync(path.resolve("src/app-shell.js"), "utf8");

    expect(shellSrc).toContain('id="mxCount"');
    expect(shellSrc).toContain('id="mxBatchOut"');
    expect(appSrc).toContain("mxBatchCopyBtn");
    expect(appSrc).toContain("data-wh-test");
    expect(appSrc).toContain("dom-exp-banner");

    // 1. GET /api/matrix?status=expiring includes expiring count and filter
    let expQuerySql = "";
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              if (sql.includes("expires_at <=")) return { n: 4 };
              if (sql.includes("SELECT COUNT(*) AS n FROM matrix_accounts")) return { n: 40 };
              return { n: 0 };
            },
            async all() {
              if (sql.includes("GROUP BY status")) return { results: [{ status: "trial", n: 10 }, { status: "active", n: 30 }] };
              if (sql.includes("FROM matrix_accounts")) { expQuerySql = sql; return { results: [] }; }
              return { results: [] };
            },
            async run() { return { success: true }; },
          };
        },
        async batch() {},
      },
    };
    const user = { id: "u1", email: "u1@menyurat.me", role: "owner", authType: "session" };
    const expRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix?status=expiring"),
      env,
      new URL("https://menyurat.me/api/matrix?status=expiring"),
      user,
    );
    expect(expRes.status).toBe(200);
    const expJson = await expRes.json();
    expect(expJson.counts.expiring).toBe(4);
    expect(expQuerySql).toContain("ORDER BY expires_at ASC");

    // 2. PUT /api/webhook/:addr rejects member (403)
    const whEnv = {
      DB: {
        prepare(sql) {
          return {
            bind() { return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) return { address: "a@menyurat.me", user_id: "m1" };
              return null;
            },
          };
        },
      },
    };
    const whForbidden = await handleWebhookRoutes(
      new Request("https://menyurat.me/api/webhook/a%40menyurat.me", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: "w1" }),
      }),
      whEnv,
      new URL("https://menyurat.me/api/webhook/a%40menyurat.me"),
      { id: "m1", email: "m1@menyurat.me", role: "member", authType: "session" },
      "a@menyurat.me",
    );
    expect(whForbidden.status).toBe(403);
  });
});

describe("24. Security Review Batch (Medium #1-#4 & Low #5-#11)", () => {
  it("Medium #1: prefers envelopeFrom, folds subdomains to eTLD+1, and OTP eviction only deletes spam", async () => {
    const { ingest, registrableDomain } = await import("../src/email-handler.js");
    expect(registrableDomain("a.b.attacker.com")).toBe("attacker.com");
    expect(registrableDomain("mail.sub.victim.co.uk")).toBe("victim.co.uk");

    const rlStore = new Map();
    let hasSpam = false;
    const deletedMsgs = [];
    const env = {
      MAX_INBOUND_OTP_PER_SENDER_DOMAIN: "2",
      MAX_INBOUND_OTP_PER_HOUR: "2",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) {
                return { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: 0 };
              }
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
                const [k, t, w] = this._args;
                const prev = rlStore.get(k);
                const next = (!prev || (t - prev.window_start > w)) ? { count: 1, window_start: t } : { count: prev.count + 1, window_start: prev.window_start };
                rlStore.set(k, next);
                return next;
              }
              if (sql.includes("FROM messages") && sql.includes("category = 'spam'")) {
                return hasSpam ? { id: "spam-1", raw_key: null } : null;
              }
              return null;
            },
            async all() { return { results: [] }; },
            async run() {
              if (sql.includes("DELETE FROM messages WHERE id = ?1")) deletedMsgs.push(this._args[0]);
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
        async batch() {},
      },
    };

    const mkRaw = (id, fromHdr) => new TextEncoder().encode(
      `Message-ID: <${id}@example.com>\r\nFrom: ${fromHdr}\r\nSubject: OTP 654321\r\n\r\nYour code is 654321`
    );
    const box = { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: 0 };

    // Rotating MIME From subdomains still hit the same eTLD+1 bucket via envelopeFrom
    await ingest(env, "a@menyurat.me", mkRaw("1", "s@sub1.spoof.test"), box, { envelopeFrom: "bounce@a.evil.com" });
    await ingest(env, "a@menyurat.me", mkRaw("2", "s@sub2.spoof.test"), box, { envelopeFrom: "bounce@b.evil.com" });
    const reasons = [];
    const r3 = await ingest(env, "a@menyurat.me", mkRaw("3", "s@sub3.spoof.test"), box, {
      envelopeFrom: "bounce@c.evil.com",
      onRateLimited: (r) => reasons.push(r),
    });
    expect(r3).toBeNull();
    expect(reasons).toContain("otp_sender_domain_rate_limited");

    // Full OTP inbox quota with NO spam row must NOT evict primary emails
    const rNoSpam = await ingest(env, "a@menyurat.me", mkRaw("4", "s@other.org"), box, {
      envelopeFrom: "bounce@other.org",
      onRateLimited: (r) => reasons.push(r),
    });
    expect(rNoSpam).toBeNull();
    expect(reasons).toContain("otp_inbox_rate_limited");
    expect(deletedMsgs.length).toBe(0);
  });

  it("Medium #2: 2FA setup & enable require valid current password", async () => {
    const { hashPassword } = await import("../src/auth.js");
    const token = "2fa-stepup-session-token-1234567890";
    const tokenHash = await sha256Hex(token);
    const passHash = await hashPassword("SecretPass1!");
    const db = {
      prepare(sql) {
        return {
          _args: [],
          bind(...args) { this._args = args; return this; },
          async first() {
            if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
              if (this._args[0] === tokenHash) {
                return { id: "u1", email: "u1@example.com", name: "U1", role: "member", status: "approved", totp_enabled: 0, expires_at: Date.now() + 60_000 };
              }
              return null;
            }
            if (sql.includes("SELECT pass_hash, totp_enabled FROM users WHERE id")) {
              return { pass_hash: passHash, totp_enabled: 0 };
            }
            if (sql.includes("SELECT pass_hash, totp_secret, totp_enabled FROM users WHERE id")) {
              return { pass_hash: passHash, totp_secret: "enc:v1:dummy", totp_enabled: 0 };
            }
            if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
              return { count: 1, window_start: Date.now() };
            }
            return null;
          },
          async run() { return { success: true }; },
          async all() { return { results: [] }; },
        };
      },
      async batch() {},
    };
    const env = { DB: db, VAULT_SECRET: "test-vault-secret-32bytes-minimum!!" };

    const badSetup = await worker.fetch(new Request("https://menyurat.me/api/auth/2fa/setup", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ password: "WrongPassword!" }),
    }), env);
    expect(badSetup.status).toBe(401);

    const goodSetup = await worker.fetch(new Request("https://menyurat.me/api/auth/2fa/setup", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ password: "SecretPass1!" }),
    }), env);
    expect(goodSetup.status).toBe(200);

    const badEnable = await worker.fetch(new Request("https://menyurat.me/api/auth/2fa/enable", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ code: "123456", password: "WrongPassword!" }),
    }), env);
    expect(badEnable.status).toBe(401);
  });

  it("Medium #3 & Low #7/#8: webhook rejects non-443 ports, CNAME to own domain, and enforces atomic PATCH limit", async () => {
    expect(isSafeWebhookUrl("https://hooks.example.com:8443/hook", "menyurat.me")).toBe(false);
    expect(isSafeWebhookUrl("https://hooks.example.com:443/hook", "menyurat.me")).toBe(true);

    const cnameFetch = async () => new Response(JSON.stringify({
      Status: 0,
      Answer: [
        { type: 5, data: "mail.menyurat.me." },
        { type: 1, data: "93.184.216.34" },
      ],
    }), { status: 200 });
    const cnameEnv = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM domains WHERE domain")) {
                return this._args[0].endsWith("menyurat.me") ? { domain: "menyurat.me" } : null;
              }
              return null;
            },
          };
        },
      },
    };
    expect(await resolveAndValidateWebhookHost("https://alias.attacker.com/hook", "otherhost.test", cnameFetch, cnameEnv)).toBe(false);

    const { handleWebhookRoutes } = await import("../src/routes/webhooks.js");
    const patchEnv = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM inboxes WHERE address")) return { address: "a@menyurat.me", user_id: "u1" };
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              if (sql.includes("SELECT id, url, active FROM webhooks")) return { id: "w4", url: "https://8.8.8.8/hook", active: 0 };
              return null;
            },
            async run() {
              if (sql.includes("UPDATE webhooks SET active = 1")) return { success: true, meta: { changes: 0 } };
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
      },
    };
    const patchRes = await handleWebhookRoutes(
      new Request("https://menyurat.me/api/webhook/a%40menyurat.me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "w4", active: true }),
      }),
      patchEnv,
      new URL("https://menyurat.me/api/webhook/a%40menyurat.me"),
      { id: "u1", email: "u1@menyurat.me", role: "vip", authType: "session" },
      "a@menyurat.me",
    );
    expect(patchRes.status).toBe(400);
    expect((await patchRes.json()).error).toBe("webhook_limit");
  });

  it("Medium #4 & Low #5/#6: /api/admin/inject enforces body limit, matrix/bulk caps at 90 IDs, and parseEmail bounds parts", async () => {
    const token = "owner-inject-session-token-123456";
    const tokenHash = await sha256Hex(token);
    const injectEnv = {
      MAX_MESSAGE_BYTES: "1024",
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM sessions s") && sql.includes("JOIN users u")) {
                if (this._args[0] === tokenHash) {
                  return { id: "o1", email: "o@menyurat.me", name: "Owner", role: "owner", status: "approved", totp_enabled: 0, expires_at: Date.now() + 60_000 };
                }
                return null;
              }
              return null;
            },
          };
        },
      },
    };
    const hugeBody = JSON.stringify({ to: "a@menyurat.me", raw: "A".repeat(600 * 1024) });
    const injectRes = await worker.fetch(new Request("https://menyurat.me/api/admin/inject", {
      method: "POST",
      headers: { Origin: "https://menyurat.me", Cookie: `__Host-mn_session=${token}`, "Content-Type": "application/json" },
      body: hugeBody,
    }), injectEnv);
    expect(injectRes.status).toBe(413);

    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    let boundCount = 0;
    const bulkEnv = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) {
              if (sql.includes("UPDATE matrix_accounts")) boundCount = args.length;
              return this;
            },
            async first() {
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) return { count: 1, window_start: Date.now() };
              return null;
            },
            async run() { return { success: true, meta: { changes: 90 } }; },
          };
        },
      },
    };
    const ids = Array.from({ length: 120 }, (_, i) => `mx-${i}`);
    const bulkRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action: "status", status: "burned" }),
      }),
      bulkEnv,
      new URL("https://menyurat.me/api/matrix/bulk"),
      { id: "u1", email: "u1@menyurat.me", role: "owner", authType: "session" },
    );
    expect(bulkRes.status).toBe(200);
    expect(boundCount).toBe(93); // 90 ids + nextStatus + t + user.id <= 100 D1 param limit

    const { parseEmail } = await import("../src/mime.js");
    const manyParts = Array.from({ length: 40 }, (_, i) =>
      `--B1\r\nContent-Type: application/octet-stream; name="f${i}.bin"\r\nContent-Disposition: attachment; filename="f${i}.bin"\r\n\r\nDATA${i}`
    ).join("\r\n");
    const parsed = parseEmail(`From: a@b.com\r\nSubject: Many\r\nContent-Type: multipart/mixed; boundary="B1"\r\n\r\n${manyParts}\r\n--B1--`);
    expect(parsed.attachments.length).toBeLessThanOrEqual(20);
  });
});

describe("25. Full Audit Follow-up (High #1-#3, Medium #4-#7, Low #8-#14)", () => {
  it("High #1: unauthenticated /api/admin/inject returns 401 before buffering body", async () => {
    let pullCount = 0;
    const hugeStream = new ReadableStream({
      pull(ctrl) {
        pullCount += 1;
        if (pullCount > 40) { ctrl.close(); return; }
        ctrl.enqueue(new Uint8Array(64 * 1024));
      },
    });
    const res = await worker.fetch(new Request("https://menyurat.me/api/admin/inject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: hugeStream,
      duplex: "half",
    }), { DB: { prepare() { return { bind() { return this; }, async first() { return null; } }; } } });
    expect(res.status).toBe(401);
    expect(pullCount).toBeLessThanOrEqual(1);
  });

  it("Medium #7 & Low #8/#10: streamToBytes cancels oversized stream, ingest cleans orphan attachments on duplicate race, and parseEmail caps 300 parts", async () => {
    const { streamToBytes } = await import("../src/utils.js");
    let cancelled = false;
    const bigStream = new ReadableStream({
      pull(ctrl) { ctrl.enqueue(new Uint8Array(1024)); },
      cancel() { cancelled = true; },
    });
    const out = await streamToBytes(bigStream, 512);
    expect(out).toBeNull();
    expect(cancelled).toBe(true);

    const { ingest } = await import("../src/email-handler.js");
    const kv = new Map();
    const env = {
      FILE_KV: {
        async put(k, v) { kv.set(k, v); },
        async delete(k) { kv.delete(k); },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() { return null; },
            async run() {
              if (sql.includes("INSERT OR IGNORE INTO messages")) return { success: true, meta: { changes: 0 } };
              return { success: true, meta: { changes: 1 } };
            },
          };
        },
      },
    };
    const box = { address: "a@menyurat.me", domain: "menyurat.me", user_id: "u1", created_at: 1, expires_at: Date.now() + 3600_000, pinned: 0 };
    const rawWithAtt = new TextEncoder().encode(
      `Message-ID: <dup@ex.test>\r\nFrom: s@ex.test\r\nContent-Type: multipart/mixed; boundary="B2"\r\n\r\n--B2\r\nContent-Type: application/octet-stream; name="a.bin"\r\nContent-Disposition: attachment; filename="a.bin"\r\n\r\nHELLO\r\n--B2--`
    );
    await ingest(env, "a@menyurat.me", rawWithAtt, box, { skipRateLimit: true });
    const attKeys = [...kv.keys()].filter((k) => k.startsWith("att/"));
    expect(attKeys.length).toBe(0);

    const { parseEmail } = await import("../src/mime.js");
    const parts300 = Array.from({ length: 300 }, (_, i) =>
      `--B3\r\nContent-Type: application/octet-stream; name="f${i}.bin"\r\nContent-Disposition: attachment; filename="f${i}.bin"\r\n\r\nD${i}`
    ).join("\r\n");
    const p300 = parseEmail(`From: a@b.com\r\nSubject: P300\r\nContent-Type: multipart/mixed; boundary="B3"\r\n\r\n${parts300}\r\n--B3--`);
    expect(p300.attachments.length).toBeLessThanOrEqual(20);
  });

  it("Low #9: GET /api/matrix?status=otp enforces per-user rate limit", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const env = {
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("SELECT COUNT(*) AS n FROM matrix_accounts")) return { n: 1 };
              if (sql.includes("INSERT INTO rate_limits") && sql.includes("RETURNING")) {
                return { count: 99, window_start: Date.now() };
              }
              return null;
            },
            async all() { return { results: [{ status: "active", n: 1 }] }; },
          };
        },
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix?status=otp"),
      env,
      new URL("https://menyurat.me/api/matrix?status=otp"),
      { id: "u1", email: "u1@menyurat.me", role: "owner", authType: "session" },
    );
    expect(res.status).toBe(429);
  });

  it("High #2/#3, Medium #4/#5, Low #11-#14: frontend secret hygiene, 2FA cancel, URIError guard, and private package.json", () => {
    const appJs = fs.readFileSync(path.resolve("public/app.js"), "utf8");
    const shellJs = fs.readFileSync(path.resolve("src/app-shell.js"), "utf8");
    const pkg = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8"));

    expect(pkg.private).toBe(true);
    expect(shellJs).toContain('id="totpCancel"');
    expect(appJs).toContain("function clearAuthForms()");
    expect(appJs).toContain("function clearTotpSetupState()");
    expect(appJs).toContain("personaPwVisible: false");
    expect(appJs).toContain('state._lastBatchText = ""');
    expect(appJs).toContain('try { tok = decodeURIComponent(rm[1]); } catch {}');
    expect(appJs).toContain("state.mxPage = 1;");
  });

  it("RATE_LIMIT_EXEMPT_EMAILS bypasses operational hitRate for exempt accounts while enforcing normal users", async () => {
    const { hitRate, isRateLimitExempt } = await import("../src/utils.js");
    const db = {
      prepare() {
        return {
          bind() { return this; },
          async first() { return { count: 99, window_start: Date.now() }; },
        };
      },
    };
    const env = { DB: db, RATE_LIMIT_EXEMPT_EMAILS: " other@x.com , Hermes@Hermes.com " };
    expect(isRateLimitExempt(env, { id: "h1", email: "hermes@hermes.com" })).toBe(true);
    expect(isRateLimitExempt(env, { id: "u1", email: "normal@x.com" })).toBe(false);

    const okExempt = await hitRate(env, "create|h1", 1, 3600_000, { id: "h1", email: "hermes@hermes.com" });
    expect(okExempt.ok).toBe(true);

    const blockedNormal = await hitRate(env, "create|u1", 1, 3600_000, { id: "u1", email: "normal@x.com" });
    expect(blockedNormal.ok).toBe(false);
  });

  it("Member cannot extend an already-unpinned inbox by sending PATCH { pinned: false }", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const nowMs = Date.now();
    const box = {
      address: "m@menyurat.me",
      domain: "menyurat.me",
      user_id: "m1",
      created_at: nowMs - 6 * 86400_000,
      expires_at: nowMs + 86400_000,
      pinned: 0,
    };
    let batchCalled = false;
    const env = {
      DB: {
        prepare() {
          return {
            bind() { return this; },
            async first() { return box; },
            async run() { return { success: true }; },
          };
        },
        async batch() { batchCalled = true; },
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/inbox/m%40menyurat.me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pinned: false }),
      }),
      env,
      new URL("https://menyurat.me/api/inbox/m%40menyurat.me"),
      { id: "m1", email: "m1@x.com", role: "member", authType: "session" },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.expires_at).toBeUndefined();
    expect(batchCalled).toBe(false);
  });

  it("Business Logic: blocks API key cross-user canSee/webhooks, blocks member PATCH on premium domain, and restricts domain mutations to owner", async () => {
    const apiOwner = { id: "owner-1", role: "owner", authType: "apikey" };
    const victimBox = { address: "v@menyurat.me", user_id: "victim-1", domain: "menyurat.me" };
    expect(await canSee(createMockEnv(), apiOwner, victimBox)).toBe(false);

    const { handleWebhookRoutes } = await import("../src/routes/webhooks.js");
    const whRes = await handleWebhookRoutes(
      new Request("https://menyurat.me/api/webhook/v%40menyurat.me"),
      {
        DB: {
          prepare(sql) {
            return {
              bind() { return this; },
              async first() {
                if (sql.includes("FROM inboxes")) return { address: "v@menyurat.me", user_id: "victim-1", expires_at: Date.now() + 60_000, pinned: 0 };
                return null;
              },
            };
          },
        },
      },
      new URL("https://menyurat.me/api/webhook/v%40menyurat.me"),
      apiOwner,
      "v@menyurat.me",
    );
    expect(whRes.status).toBe(404);

    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const premRes = await handleInboxRoutes(
      new Request("https://menyurat.me/api/inbox/p%40prem.com", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ days: 7 }),
      }),
      {
        DB: {
          prepare(sql) {
            return {
              bind() { return this; },
              async first() {
                if (sql.includes("FROM inboxes")) return { address: "p@prem.com", domain: "prem.com", user_id: "m1", created_at: Date.now() - 1000, expires_at: Date.now() + 86400_000, pinned: 0 };
                if (sql.includes("FROM domains")) return { domain: "prem.com", is_active: 1, is_premium: 1 };
                return null;
              },
            };
          },
        },
      },
      new URL("https://menyurat.me/api/inbox/p%40prem.com"),
      { id: "m1", email: "m1@x.com", role: "member", authType: "session" },
    );
    expect(premRes.status).toBe(403);
    expect((await premRes.json()).error).toBe("domain_premium");

    const { handleAdmin } = await import("../src/routes/admin.js");
    const admDomRes = await handleAdmin(
      new Request("https://menyurat.me/api/admin/domains", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "evil.com" }),
      }),
      createMockEnv(),
      new URL("https://menyurat.me/api/admin/domains"),
      { id: "adm-1", email: "adm@x.com", role: "admin", authType: "session" },
    );
    expect(admDomRes.status).toBe(403);
    expect((await admDomRes.json()).error).toBe("owner_only");
  });

  it("WebAuthn & MIME: verifyClientData rejects crossOrigin=true and qpToBytes/splitParts decode cleanly", async () => {
    const cdCross = new TextEncoder().encode(JSON.stringify({
      type: "webauthn.create",
      challenge: "ch1",
      origin: "https://menyurat.me",
      crossOrigin: true,
    }));
    const vcd = verifyClientData(cdCross, "webauthn.create", "ch1", new Set(["https://menyurat.me"]), "menyurat.me");
    expect(vcd.ok).toBe(false);
    expect(vcd.error).toBe("cross_origin_not_allowed");

    const { parseEmail } = await import("../src/mime.js");
    const qpMsg = parseEmail(
      `From: a@b.com\r\nSubject: QP\r\nContent-Type: multipart/mixed; boundary="BQP"\r\n\r\n` +
      `--BQP\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n` +
      `Code=3D123456 =\r\nVerified=21\r\n--BQP--`
    );
    expect(qpMsg.text).toContain("Code=123456 Verified!");
  });

  it("Admin cannot deactivate an active owner announcement via PATCH active:true", async () => {
    const { handleAdmin } = await import("../src/routes/admin.js");
    const env = {
      DB: {
        prepare(sql) {
          return {
            bind() { return this; },
            async first() {
              if (sql.includes("FROM announcements a LEFT JOIN users")) {
                return { id: "ann-adm", author_role: "admin" };
              }
              if (sql.includes("FROM announcements a JOIN users")) {
                return { id: "ann-owner" };
              }
              return null;
            },
            async run() { return { success: true }; },
          };
        },
      },
    };
    const res = await handleAdmin(
      new Request("https://menyurat.me/api/admin/announcements/ann-adm", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: true }),
      }),
      env,
      new URL("https://menyurat.me/api/admin/announcements/ann-adm"),
      { id: "adm-1", email: "adm@x.com", role: "admin", authType: "session" },
    );
    expect(res.status).toBe(403);
    expect((await res.json()).reason).toBe("owner_announcement_active");
  });

  it("GET /api/matrix/export decrypts secrets in batches without querying messages", async () => {
    const { handleInboxRoutes } = await import("../src/routes/inbox.js");
    const { encryptVaultField } = await import("../src/utils.js");
    let msgQueries = 0;
    const baseEnv = { VAULT_SECRET: "0123456789abcdef0123456789abcdef" };
    const encPw = await encryptVaultField(baseEnv, "SecretPass!99", "matrix:u1:password");
    const env = {
      ...baseEnv,
      DB: {
        prepare(sql) {
          return {
            bind() { return this; },
            async first() { return null; },
            async all() {
              if (sql.includes("FROM messages")) { msgQueries++; return { results: [] }; }
              if (sql.includes("FROM matrix_accounts")) {
                return {
                  results: [{
                    id: "mx-1", user_id: "u1", service: "GitHub", tag: null,
                    address: "a@menyurat.me", username: "octo", password: encPw,
                    totp_secret: null, api_key: null, recovery_codes: null,
                    opsec_note: null, status: "active", expires_at: null, created_at: 1, updated_at: 1,
                  }],
                };
              }
              return { results: [] };
            },
            async run() { return { success: true }; },
          };
        },
      },
    };
    const res = await handleInboxRoutes(
      new Request("https://menyurat.me/api/matrix/export"),
      env,
      new URL("https://menyurat.me/api/matrix/export"),
      { id: "u1", email: "u1@x.com", role: "member", authType: "session" },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(msgQueries).toBe(0);
    expect(body.accounts[0].password).toBe("SecretPass!99");
  });

  it("verifyAuthenticatorData checks RS256 (alg -257) SPKI modulus against COSE key", async () => {
    const { verifyAuthenticatorData } = await import("../src/webauthn.js");
    const kp1 = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"],
    );
    const kp2 = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"],
    );
    const spki1 = new Uint8Array(await crypto.subtle.exportKey("spki", kp1.publicKey));
    const spki2 = new Uint8Array(await crypto.subtle.exportKey("spki", kp2.publicKey));
    const jwk1 = await crypto.subtle.exportKey("jwk", kp1.publicKey);
    const n1Bytes = Buffer.from(jwk1.n, "base64url");
    const spki1B64u = Buffer.from(spki1).toString("base64url");
    const spki2B64u = Buffer.from(spki2).toString("base64url");

    const rpHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("menyurat.me")));
    const credId = new Uint8Array(16).fill(7);
    const coseMock = new Uint8Array(12 + n1Bytes.length);
    coseMock.set([0xa4, 0x01, 0x03, 0x03, 0x39, 0x01, 0x00, 0x20, 0x59, 0x01, 0x00], 0);
    coseMock.set(n1Bytes, 11);

    const authData = new Uint8Array(37 + 16 + 2 + credId.length + coseMock.length);
    authData.set(rpHash, 0);
    authData[32] = 0x45; // UP | UV | AT
    authData[53] = 0; authData[54] = credId.length;
    authData.set(credId, 55);
    authData.set(coseMock, 55 + credId.length);

    const okRes = await verifyAuthenticatorData(authData, "menyurat.me", credId, {
      requireUV: true, expectedSpkiB64u: spki1B64u, alg: -257,
    });
    expect(okRes.ok).toBe(true);

    const badRes = await verifyAuthenticatorData(authData, "menyurat.me", credId, {
      requireUV: true, expectedSpkiB64u: spki2B64u, alg: -257,
    });
    expect(badRes.ok).toBe(false);
    expect(badRes.error).toBe("cose_key_mismatch");
  });

  it("Cron daily KV-delete cap stops KV/D1 message deletes once daily budget is reached", async () => {
    const { handleScheduled } = await import("../src/cron.js");
    const utcDay = new Date().toISOString().slice(0, 10);
    let kvDeletes = 0;
    let msgDeletes = 0;
    const env = {
      FILE_KV: {
        async delete() { kvDeletes++; },
      },
      DB: {
        prepare(sql) {
          return {
            _args: [],
            bind(...args) { this._args = args; return this; },
            async first() {
              if (sql.includes("FROM rate_limits WHERE rl_key") && this._args[0] === `cron-kv-del|${utcDay}`) {
                return { count: 700 };
              }
              return null;
            },
            async all() {
              if (sql.includes("SELECT id, inbox, raw_key FROM messages")) {
                return { results: [{ id: "m-exp", inbox: "a@menyurat.me", raw_key: "raw/a@menyurat.me/m-exp.eml" }] };
              }
              return { results: [] };
            },
            async run() {
              if (sql.includes("DELETE FROM messages")) msgDeletes++;
              return { success: true };
            },
          };
        },
        async batch(stmts) {
          for (const s of stmts) await s.run();
        },
      },
    };
    await handleScheduled({}, env);
    expect(kvDeletes).toBe(0);
    expect(msgDeletes).toBe(0);
  });
});
