// src/routes/webhooks.js — Webhook SSRF guard, HMAC signing, dispatch, and CRUD routes
import { randomToken } from "../auth.js";
import {
  now, json, rank, audit, hitRate, inboxRowOrRestoreFromMatrix,
  isVaultConfigured, encryptVaultField, decryptVaultField, readJsonObject
} from "../utils.js";

// Tolak URL tujuan internal/loopback/self-domain (SSRF & loop protection).
export function isSafeWebhookUrl(u, selfHost = "") {
  let x;
  try { x = new URL(u); } catch { return false; }
  if (x.protocol !== "https:") return false;
  if (x.port && x.port !== "443") return false;
  if (x.username || x.password) return false;
  const rawHost = (x.hostname || "").toLowerCase();
  const h = rawHost.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (h.endsWith(".workers.dev")) return false;
  if (selfHost && (h === selfHost || h.endsWith("." + selfHost))) return false;
  // Block all IPv6 literals (loopback [::1], link-local [fe80::], unique-local [fc00::/fd00::], IPv4-mapped [::ffff:...])
  if (h.includes(":")) return false;
  // Block integer/hex/octal single-number IPv4 encodings
  if (/^(0x[0-9a-f]+|\d+)$/i.test(h)) return false;
  // If numeric dotted-quad IPv4, strictly validate public ranges
  if (/^[0-9.]+$/.test(h)) {
    const parts = h.split(".");
    if (parts.length !== 4) return false;
    const nums = parts.map((p) => (/^(0|[1-9]\d*)$/.test(p) ? Number(p) : -1));
    if (nums.some((n) => n < 0 || n > 255)) return false;
    const [a, b] = nums;
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0 && (nums[2] === 0 || nums[2] === 2)) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    if (a === 198 && b === 51 && nums[2] === 100) return false;
    if (a === 203 && b === 0 && nums[2] === 113) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a >= 224) return false;
  }
  return true;
}

// Parse and validate that an IPv6 literal is globally routable (reject unspecified, loopback, ULA, link-local, multicast, IPv4-mapped/compatible, NAT64, docs, Teredo, 6to4).
export function isSafePublicIpv6(ip) {
  let s = String(ip || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  const zoneIdx = s.indexOf("%");
  if (zoneIdx !== -1) s = s.slice(0, zoneIdx);
  if (!s || !s.includes(":")) return false;

  // Handle embedded dotted-quad IPv4 suffix (e.g. ::ffff:127.0.0.1)
  const lastColon = s.lastIndexOf(":");
  const tail = s.slice(lastColon + 1);
  let tailGroups = null;
  if (tail.includes(".")) {
    const parts = tail.split(".");
    if (parts.length !== 4) return false;
    const nums = parts.map((p) => (/^(0|[1-9]\d*)$/.test(p) ? Number(p) : -1));
    if (nums.some((n) => n < 0 || n > 255)) return false;
    tailGroups = [(nums[0] << 8) | nums[1], (nums[2] << 8) | nums[3]];
    s = s.slice(0, lastColon);
    if (s.endsWith(":")) s += ":";
    // If prefix was just "::" (e.g. "::127.0.0.1"), s is now "::"
    if (s === "") return false;
  }

  const halves = s.split("::");
  if (halves.length > 2) return false;

  const parseGroups = (part) => {
    if (!part) return [];
    const items = part.split(":");
    const out = [];
    for (const g of items) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      out.push(parseInt(g, 16));
    }
    return out;
  };

  const left = parseGroups(halves[0]);
  if (!left) return false;
  const right = halves.length === 2 ? parseGroups(halves[1]) : [];
  if (!right) return false;

  const targetLen = tailGroups ? 6 : 8;
  let groups;
  if (halves.length === 2) {
    const missing = targetLen - (left.length + right.length);
    if (missing < 1) return false;
    groups = [...left, ...new Array(missing).fill(0), ...right];
  } else {
    if (left.length !== targetLen) return false;
    groups = left;
  }
  if (tailGroups) groups = [...groups, ...tailGroups];
  if (groups.length !== 8) return false;

  const allZeroPrefix = (n) => {
    for (let i = 0; i < n; i++) if (groups[i] !== 0) return false;
    return true;
  };

  // ::/128 (unspecified) and ::1/128 (loopback)
  if (allZeroPrefix(7) && (groups[7] === 0 || groups[7] === 1)) return false;
  // ::/96 (IPv4-compatible) and ::ffff:0:0/96 (IPv4-mapped)
  if (allZeroPrefix(5) && (groups[5] === 0 || groups[5] === 0xffff)) return false;
  // 100::/64 (discard-only)
  if (groups[0] === 0x0100 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0) return false;
  // 64:ff9b::/96 and 64:ff9b:1::/48 (NAT64)
  if (groups[0] === 0x0064 && groups[1] === 0xff9b && ((groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) || groups[2] === 1)) return false;
  // 2001::/32 (Teredo) and 2001:db8::/32 (documentation)
  if (groups[0] === 0x2001 && (groups[1] === 0x0000 || groups[1] === 0x0db8)) return false;
  // 2002::/16 (6to4)
  if (groups[0] === 0x2002) return false;
  // fc00::/7 (unique local), fe80::/10 (link-local), fec0::/10 (site-local), ff00::/8 (multicast)
  if ((groups[0] & 0xfe00) === 0xfc00) return false;
  if ((groups[0] & 0xffc0) === 0xfe80) return false;
  if ((groups[0] & 0xffc0) === 0xfec0) return false;
  if ((groups[0] & 0xff00) === 0xff00) return false;

  return true;
}

// Verifikasi DNS (A & AAAA) via Cloudflare DoH untuk mencegah DNS Rebinding ke IP privat/loopback/metadata
export async function resolveAndValidateWebhookHost(u, selfHost = "", fetchFn = fetch, env = null) {
  if (!isSafeWebhookUrl(u, selfHost)) return false;
  const h = new URL(u).hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (/^[0-9.]+$/.test(h)) return true; // sudah divalidasi sebagai IPv4 publik oleh isSafeWebhookUrl
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const queryDoh = async (rrType) => {
      const dohUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(h)}&type=${rrType}`;
      const res = await fetchFn(dohUrl, {
        headers: { accept: "application/dns-json" },
        signal: ctrl.signal,
      });
      if (!res.ok) return { ok: false, records: [] };
      const data = await res.json().catch(() => null);
      if (!data || data.Status !== 0) return { ok: false, records: [] };
      return { ok: true, records: Array.isArray(data.Answer) ? data.Answer : [] };
    };

    const [resA, resAAAA] = await Promise.all([
      queryDoh("A").catch(() => ({ ok: false, records: [] })),
      queryDoh("AAAA").catch(() => ({ ok: false, records: [] })),
    ]);

    if (!resA.ok || !resAAAA.ok) return false;

    const aRecords = resA.records.filter((a) => a && a.type === 1 && typeof a.data === "string");
    const aaaaRecords = resAAAA.records.filter((a) => a && a.type === 28 && typeof a.data === "string");
    const cnameRecords = [...resA.records, ...resAAAA.records].filter((a) => a && a.type === 5 && typeof a.data === "string");

    for (const rec of cnameRecords) {
      const target = rec.data.trim().toLowerCase().replace(/\.$/, "");
      if (!isSafeWebhookUrl(`https://${target}/`, selfHost)) return false;
      if (env && env.DB) {
        const ownCname = await env.DB.prepare(
          `SELECT domain FROM domains WHERE domain = ?1 OR ?1 LIKE '%.' || domain LIMIT 1`
        ).bind(target).first();
        if (ownCname) return false;
      }
    }

    for (const rec of aRecords) {
      if (!isSafeWebhookUrl(`https://${rec.data.trim()}/`, selfHost)) return false;
    }
    for (const rec of aaaaRecords) {
      if (!isSafePublicIpv6(rec.data)) return false;
    }

    return aRecords.length + aaaaRecords.length > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function fireWebhook(env, address, msg) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT w.id, w.url, w.secret
         FROM webhooks w
         LEFT JOIN inboxes i ON i.address = w.address
         LEFT JOIN users u ON u.id = i.user_id
        WHERE w.address = ?1 AND w.active = 1
          AND (i.user_id IS NULL OR (u.status = 'approved' AND u.role != 'member'))
        LIMIT 5`
    ).bind(address).all();
    if (!results || !results.length) return;
    await Promise.allSettled(
      results.map(async (h) => {
        let whHost = "";
        try { whHost = new URL(h.url).hostname.toLowerCase().replace(/\.$/, ""); } catch {}
        const ownDom = whHost
          ? await env.DB.prepare(`SELECT domain FROM domains WHERE domain = ?1 OR ?1 LIKE '%.' || domain LIMIT 1`).bind(whHost).first()
          : null;
        if (!whHost || ownDom || !(await resolveAndValidateWebhookHost(h.url, env.APP_HOST || "menyurat.me", fetch, env))) {
          await env.DB.prepare(`UPDATE webhooks SET last_status = -2, last_at = ?2 WHERE id = ?1`)
            .bind(h.id, now()).run();
          return;
        }
        const payload = JSON.stringify({
          event: "message.new", inbox: address,
          id: msg.id, from: msg.from, subject: msg.subject,
          received_at: msg.received_at, attachments: msg.attachments || 0,
        });
        const headers = { "content-type": "application/json", "user-agent": "menyurat-webhook/1" };
        if (h.secret) {
          const plainSecret = await decryptVaultField(env, h.secret, `webhook:${address}`);
          if (plainSecret) {
            const ts = String(now());
            headers["x-menyurat-timestamp"] = ts;
            headers["x-menyurat-signature"] = "sha256=" + await hmacHex(plainSecret, ts + "." + payload);
          }
        }
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 3500);
        try {
          const res = await fetch(h.url, { method: "POST", headers, body: payload, redirect: "manual", signal: ctrl.signal });
          await env.DB.prepare(`UPDATE webhooks SET last_status = ?2, last_at = ?3 WHERE id = ?1`)
            .bind(h.id, res.status, now()).run();
        } catch {
          await env.DB.prepare(`UPDATE webhooks SET last_status = -1, last_at = ?2 WHERE id = ?1`)
            .bind(h.id, now()).run();
        } finally { clearTimeout(to); }
      }),
    );
  } catch (e) { console.error("webhook error:", e); }
}

export async function handleWebhookRoutes(request, env, url, user, address) {
  const method = request.method;
  const box = await inboxRowOrRestoreFromMatrix(env, address, user);
  if (!box) return json({ error: "not_found" }, 404);
  const own = box.user_id && box.user_id === user.id;
  if (!own && (user.role !== "owner" || user.authType !== "session")) return json({ error: "not_found" }, 404);

  if (method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, url, active, last_status, last_at, created_at FROM webhooks WHERE address = ?1 ORDER BY created_at DESC`
    ).bind(address).all();
    return json({ webhooks: results || [] });
  }
  if (method === "POST") {
    if (rank(user.role) < 2) return json({ error: "vip_required", note: "webhook hanya untuk VIP ke atas" }, 403);
    const rl = await hitRate(env, "wh-add|" + user.id, 20, 15 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const whUrl = String(b.url || "").trim();
    if (whUrl.length > 500) {
      return json({ error: "invalid_url", note: "URL webhook maksimal 500 karakter" }, 400);
    }
    const selfHost = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!isSafeWebhookUrl(whUrl, selfHost))
      return json({ error: "invalid_url", note: "URL harus https:// publik, bukan alamat internal" }, 400);
    if (!(await resolveAndValidateWebhookHost(whUrl, selfHost, fetch, env)))
      return json({ error: "invalid_url", note: "Domain webhook tidak memiliki IP publik yang valid (atau mengarah ke IP privat)" }, 400);
    const whHost = new URL(whUrl).hostname.toLowerCase().replace(/\.$/, "");
    const ownDom = await env.DB.prepare(`SELECT domain FROM domains WHERE domain = ?1 OR ?1 LIKE '%.' || domain LIMIT 1`).bind(whHost).first();
    if (ownDom) return json({ error: "invalid_url", note: "Webhook tidak boleh mengarah ke domain menyurat sendiri" }, 400);
    const cnt = await env.DB.prepare(`SELECT COUNT(*) AS n FROM webhooks WHERE address = ?1 AND active = 1`).bind(address).first();
    if ((cnt ? cnt.n : 0) >= 3) return json({ error: "webhook_limit", max: 3 }, 400);
    if (!isVaultConfigured(env)) return json({ error: "vault_unconfigured" }, 503);
    const id = crypto.randomUUID(), secret = randomToken(24);
    const storedSecret = await encryptVaultField(env, secret, `webhook:${address}`);
    if (!storedSecret) return json({ error: "vault_unconfigured" }, 503);
    const ins = await env.DB.prepare(
      `INSERT INTO webhooks (id,address,url,secret,active,created_at)
       SELECT ?1,?2,?3,?4,1,?5
        WHERE (SELECT COUNT(*) FROM webhooks WHERE address = ?2 AND active = 1) < 3`
    ).bind(id, address, whUrl, storedSecret, now()).run();
    if (ins && ins.meta && ins.meta.changes === 0) {
      return json({ error: "webhook_limit", max: 3 }, 400);
    }
    await audit(env, user, "webhook.create", address, { url: whUrl }, request);
    return json({ ok: true, id, secret, note: "Simpan secret untuk verifikasi signature." }, 201);
  }
  if (method === "PATCH") {
    const rl = await hitRate(env, "wh-tog|" + user.id, 30, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const whId = String(b.id || "").trim();
    if (!whId) return json({ error: "id_required" }, 400);
    const nextActive = b.active ? 1 : 0;
    const row = await env.DB.prepare(
      `SELECT id, url, active FROM webhooks WHERE id = ?1 AND address = ?2`
    ).bind(whId, address).first();
    if (!row) return json({ error: "not_found" }, 404);
    if (nextActive) {
      if (rank(user.role) < 2) return json({ error: "vip_required", note: "webhook hanya untuk VIP ke atas" }, 403);
      const selfHost = url.hostname.toLowerCase().replace(/^www\./, "");
      if (!isSafeWebhookUrl(row.url, selfHost) || !(await resolveAndValidateWebhookHost(row.url, selfHost, fetch, env))) {
        return json({ error: "invalid_url", note: "URL harus https:// publik yang valid" }, 400);
      }
      const whHost = new URL(row.url).hostname.toLowerCase().replace(/\.$/, "");
      const ownDom = await env.DB.prepare(`SELECT domain FROM domains WHERE domain = ?1 OR ?1 LIKE '%.' || domain LIMIT 1`).bind(whHost).first();
      if (ownDom) return json({ error: "invalid_url", note: "Webhook tidak boleh mengarah ke domain menyurat sendiri" }, 400);
      if (!row.active) {
        const upd = await env.DB.prepare(
          `UPDATE webhooks SET active = 1
            WHERE id = ?1 AND address = ?2
              AND (SELECT COUNT(*) FROM webhooks WHERE address = ?2 AND active = 1) < 3`
        ).bind(whId, address).run();
        if (upd && upd.meta && upd.meta.changes === 0) {
          return json({ error: "webhook_limit", max: 3 }, 400);
        }
        await audit(env, user, "webhook.toggle", address, { id: whId, active: true }, request);
        return json({ ok: true, id: whId, active: 1 });
      }
    }
    await env.DB.prepare(`UPDATE webhooks SET active = ?3 WHERE id = ?1 AND address = ?2`).bind(whId, address, nextActive).run();
    await audit(env, user, "webhook.toggle", address, { id: whId, active: Boolean(nextActive) }, request);
    return json({ ok: true, id: whId, active: nextActive });
  }
  if (method === "PUT") {
    if (rank(user.role) < 2) return json({ error: "vip_required", note: "webhook hanya untuk VIP ke atas" }, 403);
    const rl = await hitRate(env, "wh-test|" + user.id, 15, 5 * 60_000, user);
    if (!rl.ok) return json({ error: "too_many_requests", retry_after: rl.retry }, 429);
    const b = await readJsonObject(request);
    const whId = String(b.id || "").trim();
    if (!whId) return json({ error: "id_required" }, 400);
    const row = await env.DB.prepare(
      `SELECT id, url, secret FROM webhooks WHERE id = ?1 AND address = ?2`
    ).bind(whId, address).first();
    if (!row) return json({ error: "not_found" }, 404);
    const selfHost = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!isSafeWebhookUrl(row.url, selfHost) || !(await resolveAndValidateWebhookHost(row.url, selfHost, fetch, env))) {
      return json({ error: "invalid_url", note: "URL webhook tidak valid atau mengarah ke alamat privat" }, 400);
    }
    const whHost = new URL(row.url).hostname.toLowerCase().replace(/\.$/, "");
    const ownDom = await env.DB.prepare(`SELECT domain FROM domains WHERE domain = ?1 OR ?1 LIKE '%.' || domain LIMIT 1`).bind(whHost).first();
    if (ownDom) return json({ error: "invalid_url", note: "Webhook tidak boleh mengarah ke domain menyurat sendiri" }, 400);

    const payload = JSON.stringify({
      event: "webhook.test",
      inbox: address,
      sent_at: new Date(now()).toISOString(),
      test: true,
    });
    const headers = { "content-type": "application/json", "user-agent": "menyurat-webhook/1" };
    if (row.secret) {
      const plainSecret = await decryptVaultField(env, row.secret, `webhook:${address}`);
      if (plainSecret) {
        const ts = String(now());
        headers["x-menyurat-timestamp"] = ts;
        headers["x-menyurat-signature"] = "sha256=" + await hmacHex(plainSecret, ts + "." + payload);
      }
    }
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch(row.url, { method: "POST", headers, body: payload, redirect: "manual", signal: ctrl.signal });
      await env.DB.prepare(`UPDATE webhooks SET last_status = ?2, last_at = ?3 WHERE id = ?1`).bind(row.id, res.status, now()).run();
      await audit(env, user, "webhook.test", address, { id: row.id, status: res.status }, request);
      return json({ ok: res.ok, status: res.status });
    } catch {
      await env.DB.prepare(`UPDATE webhooks SET last_status = -1, last_at = ?2 WHERE id = ?1`).bind(row.id, now()).run();
      return json({ ok: false, status: -1, error: "delivery_failed" }, 502);
    } finally {
      clearTimeout(to);
    }
  }
  if (method === "DELETE") {
    const whId = (url.searchParams.get("id") || "").trim();
    if (!whId) return json({ error: "id_required" }, 400);
    await env.DB.prepare(`DELETE FROM webhooks WHERE id = ?1 AND address = ?2`).bind(whId, address).run();
    await audit(env, user, "webhook.delete", address, { id: whId }, request);
    return json({ ok: true });
  }
  return json({ error: "not_found" }, 404);
}
