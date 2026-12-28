// src/index.js — Main router for menyurat (Cloudflare Workers + D1 + KV)
import { APP_SHELL_HTML } from "./app-shell.js";
import { handleAuth } from "./routes/auth.js";
import { handleAdmin } from "./routes/admin.js";
import { handleOutboundRoutes } from "./routes/outbound.js";
import {
  handleInboxRoutes, extractOtpServer, extractMagicLinkServer, detectServiceFromEmail
} from "./routes/inbox.js";
import { isSafeWebhookUrl, isSafePublicIpv6, resolveAndValidateWebhookHost } from "./routes/webhooks.js";
import { handleEmail, ingest, classifyEmail } from "./email-handler.js";
import { derToP1363, verifyClientData, verifyAuthenticatorData, verifyAssertionSignature } from "./webauthn.js";
import { generatePersona, localPartFromPersona, generateFixedPassword, getPersonaPoolStats } from "./persona.js";
import { handleScheduled } from "./cron.js";
import {
  now, json, corsFor, isValidCsrfRequest, currentUser, maxMailBytes,
  cspForHtml, harden, hitRate, isRateLimitExempt, hitLogin, failLogin, clearLogin, safeAttachmentMime,
  canSee, isVaultConfigured, encryptVaultField, decryptVaultField,
  ensureInbox, inboxRowOrRestoreFromMatrix
} from "./utils.js";

export {
  isValidCsrfRequest, isSafeWebhookUrl, isSafePublicIpv6, resolveAndValidateWebhookHost, safeAttachmentMime,
  cspForHtml, hitRate, isRateLimitExempt, hitLogin, failLogin, clearLogin, canSee, isVaultConfigured, encryptVaultField, decryptVaultField,
  extractOtpServer, extractMagicLinkServer, detectServiceFromEmail, ingest, classifyEmail,
  ensureInbox, inboxRowOrRestoreFromMatrix,
  derToP1363, verifyClientData, verifyAuthenticatorData, verifyAssertionSignature,
  generatePersona, localPartFromPersona, generateFixedPassword, getPersonaPoolStats
};

async function readBodyWithLimit(request, maxBytes = 1048576) {
  const cl = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(cl) && cl > maxBytes) return { tooLarge: true };
  if (!request.body) return { tooLarge: false, request };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return {
    tooLarge: false,
    request: new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: buf,
    }),
  };
}

async function handleApi(request, env, url, user) {
  const p = url.pathname, method = request.method;

  if (p.startsWith("/api/admin/")) {
    if (!user) return json({ error: "unauthorized" }, 401);
    if (user.role !== "owner" && user.role !== "admin") return json({ error: "forbidden" }, 403);
  }

  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const isStaffSession = Boolean(user && user.authType === "session" && (user.role === "owner" || user.role === "admin"));
    const bodyLimit = (p === "/api/admin/inject" && isStaffSession)
      ? Math.min(maxMailBytes(env) + 524288, 25 * 1024 * 1024)
      : 1048576;
    const limited = await readBodyWithLimit(request, bodyLimit);
    if (limited.tooLarge) {
      return json({ error: "payload_too_large", max_bytes: bodyLimit }, 413);
    }
    request = limited.request;
  }

  if (p === "/api/health" && method === "GET") {
    return json({ ok: true });
  }
  if (p.startsWith("/api/auth/")) return handleAuth(request, env, url);
  if (p.startsWith("/api/admin/")) return handleAdmin(request, env, url, user);

  // Semua endpoint di bawah ini wajib login (termasuk /api/app-shell & /api/announcement)
  if (!user) return json({ error: "unauthorized" }, 401);

  if (p === "/api/app-shell" && method === "GET") {
    return new Response(APP_SHELL_HTML, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  if (p === "/api/announcement" && method === "GET") {
    const row = await env.DB.prepare(
      `SELECT id, message, level, created_at FROM announcements WHERE active = 1 ORDER BY created_at DESC LIMIT 1`
    ).first();
    return json({ announcement: row || null });
  }

  if (p.startsWith("/api/telegram") || p.startsWith("/api/send")) {
    const out = await handleOutboundRoutes(request, env, url, user);
    if (out) return out;
  }
  return handleInboxRoutes(request, env, url, user);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Canonical 301 redirects for production host: enforce HTTPS, apex domain,
    // and extensionless clean routes (/index.html -> /, /privacy.html -> /privacy, /terms.html -> /terms).
    if (url.hostname === "menyurat.me" || url.hostname === "www.menyurat.me") {
      const canonical = new URL(url.toString());
      let redirect = false;

      if (canonical.protocol === "http:") {
        canonical.protocol = "https:";
        redirect = true;
      }
      if (canonical.hostname === "www.menyurat.me") {
        canonical.hostname = "menyurat.me";
        redirect = true;
      }
      if (request.method === "GET" || request.method === "HEAD") {
        if (canonical.pathname === "/index.html") {
          canonical.pathname = "/";
          redirect = true;
        } else if (canonical.pathname === "/privacy.html") {
          canonical.pathname = "/privacy";
          redirect = true;
        } else if (canonical.pathname === "/terms.html") {
          canonical.pathname = "/terms";
          redirect = true;
        }
      }
      if (redirect) {
        return new Response(null, {
          status: 301,
          headers: {
            location: canonical.toString(),
            "cache-control": "public, max-age=3600",
          },
        });
      }
    }

    if (request.method === "OPTIONS") {
      const cors = corsFor(request);
      const allowed = !!cors["access-control-allow-origin"];
      return harden(new Response(null, {
        status: allowed ? 204 : 403,
        headers: {
          ...cors,
          "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
          "access-control-allow-headers": "content-type, authorization, x-api-key",
          "access-control-max-age": "600",
        },
      }), null);
    }

    if (url.pathname.startsWith("/api/")) {
      try {
        if (!isValidCsrfRequest(request)) {
          return harden(json({ error: "csrf_blocked", note: "Origin atau Sec-Fetch-Site tidak diizinkan." }, 403), request);
        }
        const user = await currentUser(env, request);
        return harden(await handleApi(request, env, url, user), request);
      } catch (e) {
        if (e instanceof URIError || e?.name === "BadRequestError") {
          return harden(json({ error: e.code || "bad_request" }, 400), request);
        }
        console.error("internal error:", e);
        return harden(json({ error: "internal" }, 500), request);
      }
    }

    if (env.ASSETS) {
      const assetUrl = new URL(request.url);
      if (assetUrl.pathname === "/privacy") assetUrl.pathname = "/privacy.html";
      else if (assetUrl.pathname === "/terms") assetUrl.pathname = "/terms.html";

      const isHead = request.method === "HEAD";
      const assetReq = new Request(assetUrl, {
        method: isHead ? "GET" : request.method,
        headers: request.headers,
      });
      const res = await env.ASSETS.fetch(assetReq);
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("text/html")) {
        let html = await res.text();
        if (env.TURNSTILE_SITE_KEY) {
          const safeKey = String(env.TURNSTILE_SITE_KEY).replace(/["<>]/g, "");
          html = html.replace(
            /(<meta\s+name="turnstile-sitekey"\s+content=")[^"]*(")/i,
            `$1${safeKey}$2`
          );
        }
        const csp = await cspForHtml(html);
        const out = new Headers(res.headers);
        out.delete("content-length");
        out.delete("etag");
        out.delete("last-modified");
        out.set("cache-control", "no-store, must-revalidate");
        return harden(new Response(isHead ? null : html, { status: res.status, statusText: res.statusText, headers: out }), null, csp);
      }
      if (assetUrl.pathname === "/sw.js") {
        const swHeaders = new Headers(res.headers);
        swHeaders.set("cache-control", "no-cache, must-revalidate");
        return harden(new Response(isHead ? null : res.body, { status: res.status, statusText: res.statusText, headers: swHeaders }), null);
      }
      return harden(res, null);
    }
    return harden(new Response("Not found", { status: 404 }), null);
  },

  async email(message, env, ctx) {
    try { await handleEmail(message, env, ctx); }
    catch (e) {
      console.error("email handler error:", e);
      throw e;
    }
  },

  async scheduled(event, env, ctx) {
    await handleScheduled(event, env, ctx);
  },
};
