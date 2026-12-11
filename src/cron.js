// src/cron.js — Scheduled 10-minute cleanup for expired messages, attachments, inboxes, and sessions
import { purgeExpiredSessions } from "./auth.js";
import { now, store, fileDel } from "./utils.js";

export async function handleScheduled(event, env) {
  const t = now();
  try {
    const { results: dead } = await env.DB.prepare(
      `SELECT id, inbox, raw_key FROM messages
        WHERE expires_at <= ?1
          AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1)
        LIMIT 20`
    ).bind(t).all();
    const deadRows = dead || [];
    if (deadRows.length) {
      const kvKeys = [];
      for (const m of deadRows) {
        if (m.raw_key) kvKeys.push(m.raw_key);
      }
      if (store(env)) {
        const msgIds = deadRows.map((m) => m.id);
        const deadKeySet = new Set(deadRows.map((m) => `${m.inbox}\0${m.id}`));
        const placeholders = msgIds.map((_, idx) => `?${idx + 1}`).join(",");
        const { results: atts } = await env.DB.prepare(
          `SELECT inbox, message_id, r2_key FROM attachments WHERE message_id IN (${placeholders})`
        ).bind(...msgIds).all();
        for (const a of atts || []) {
          if (a.r2_key && deadKeySet.has(`${a.inbox}\0${a.message_id}`)) kvKeys.push(a.r2_key);
        }
        if (kvKeys.length) {
          await Promise.allSettled(kvKeys.slice(0, 25).map((k) => fileDel(env, k)));
        }
      }
      const delStmts = [];
      for (const m of deadRows) {
        delStmts.push(env.DB.prepare(`DELETE FROM attachments WHERE message_id = ?1 AND inbox = ?2`).bind(m.id, m.inbox));
        delStmts.push(env.DB.prepare(`DELETE FROM messages WHERE id = ?1 AND inbox = ?2`).bind(m.id, m.inbox));
      }
      if (delStmts.length) await env.DB.batch(delStmts);
    }
  } catch {}

  try {
    const { results: orphanAtts } = await env.DB.prepare(
      `SELECT id, r2_key FROM attachments
        WHERE expires_at <= ?1
          AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1)
        LIMIT 20`
    ).bind(t).all();
    if ((orphanAtts || []).length) {
      if (store(env)) {
        const keys = orphanAtts.map((a) => a.r2_key).filter(Boolean).slice(0, 20);
        if (keys.length) await Promise.allSettled(keys.map((k) => fileDel(env, k)));
      }
      await env.DB.batch(
        orphanAtts.map((a) => env.DB.prepare(`DELETE FROM attachments WHERE id = ?1`).bind(a.id)),
      );
    }
  } catch {}

  const cleanups = [
    env.DB.prepare(
      `INSERT OR IGNORE INTO address_tombstones (address, user_id, created_at)
       SELECT address, user_id, created_at FROM inboxes
        WHERE expires_at <= ?1 AND pinned = 0 AND user_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM messages m WHERE m.inbox = inboxes.address)
          AND address NOT IN (SELECT address FROM matrix_accounts WHERE status != 'archived')`
    ).bind(t),
    env.DB.prepare(
      `DELETE FROM inboxes WHERE expires_at <= ?1 AND pinned = 0
       AND NOT EXISTS (SELECT 1 FROM messages m WHERE m.inbox = inboxes.address)
       AND address NOT IN (SELECT address FROM matrix_accounts WHERE status != 'archived')`
    ).bind(t),
    env.DB.prepare(
      `DELETE FROM inbox_log
        WHERE inbox NOT IN (SELECT address FROM inboxes)
           OR (first_at <= ?1 AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1))`
    ).bind(t - 30 * 86400_000),
    env.DB.prepare(`DELETE FROM webhooks WHERE address NOT IN (SELECT address FROM inboxes)`),
    env.DB.prepare(`DELETE FROM password_resets WHERE (expires_at > 0 AND expires_at <= ?1) OR created_at <= ?2`).bind(t, t - 7 * 86400_000),
    env.DB.prepare(`DELETE FROM audit_log WHERE created_at <= ?1`).bind(t - 90 * 86400_000),
    env.DB.prepare(`DELETE FROM login_attempts WHERE window_start <= ?1`).bind(t - 86400_000),
    env.DB.prepare(`DELETE FROM rate_limits WHERE window_start <= ?1`).bind(t - 86400_000),
    env.DB.prepare(`DELETE FROM login_tickets WHERE expires_at <= ?1`).bind(t),
    env.DB.prepare(`DELETE FROM webauthn_challenges WHERE expires_at <= ?1`).bind(t),
  ];
  for (const stmt of cleanups) {
    try { await stmt.run(); } catch {}
  }
  try { await purgeExpiredSessions(env); } catch {}
}
