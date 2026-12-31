// src/cron.js — Scheduled 10-minute cleanup for expired messages, attachments, inboxes, and sessions
import { purgeExpiredSessions } from "./auth.js";
import { now, num, store, deleteFilesBatched } from "./utils.js";

export async function handleScheduled(event, env) {
  const t = now();
  const hasStore = Boolean(store(env));
  const dailyCap = num(env, "MAX_CRON_KV_DELETES_PER_DAY", 700);
  const utcDay = new Date(t).toISOString().slice(0, 10);
  const dailyKey = `cron-kv-del|${utcDay}`;
  let usedToday = 0;
  if (hasStore) {
    try {
      const row = await env.DB.prepare(`SELECT count FROM rate_limits WHERE rl_key = ?1`).bind(dailyKey).first();
      if (row && Number.isFinite(Number(row.count))) usedToday = Number(row.count);
    } catch {}
  }
  let totalKvDeleted = 0;
  const MAX_KV_DELETES = hasStore ? Math.min(120, Math.max(0, dailyCap - usedToday)) : 120;
  let offset = 0;
  try {
    for (let round = 0; round < 5 && totalKvDeleted < MAX_KV_DELETES; round++) {
      const { results: dead } = await env.DB.prepare(
        `SELECT id, inbox, raw_key FROM messages
          WHERE expires_at <= ?1
            AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1)
          ORDER BY expires_at ASC, id ASC
          LIMIT 25 OFFSET ?2`
      ).bind(t, offset).all();
      const deadRows = dead || [];
      if (!deadRows.length) break;
      const deadKeySet = new Set(deadRows.map((m) => `${m.inbox}\0${m.id}`));
      let attsByMsg = new Map();
      if (store(env)) {
        const msgIds = deadRows.map((m) => m.id);
        const placeholders = msgIds.map((_, idx) => `?${idx + 1}`).join(",");
        const { results: atts } = await env.DB.prepare(
          `SELECT inbox, message_id, r2_key FROM attachments WHERE message_id IN (${placeholders})`
        ).bind(...msgIds).all();
        for (const a of atts || []) {
          const k = `${a.inbox}\0${a.message_id}`;
          if (a.r2_key && deadKeySet.has(k)) {
            if (!attsByMsg.has(k)) attsByMsg.set(k, []);
            attsByMsg.get(k).push(a.r2_key);
          }
        }
      }
      const chosenRows = [];
      const kvKeys = [];
      for (const m of deadRows) {
        const extra = attsByMsg.get(`${m.inbox}\0${m.id}`) || [];
        const need = (m.raw_key ? 1 : 0) + extra.length;
        if (chosenRows.length > 0 && totalKvDeleted + kvKeys.length + need > MAX_KV_DELETES) break;
        chosenRows.push(m);
        if (m.raw_key) kvKeys.push(m.raw_key);
        kvKeys.push(...extra);
      }
      if (!chosenRows.length) break;
      let failedKv = new Set();
      if (store(env) && kvKeys.length) {
        const res = await deleteFilesBatched(env, kvKeys, 20);
        failedKv = res?.failed || new Set();
        totalKvDeleted += kvKeys.length;
      }
      const deletable = [];
      let skippedInRound = 0;
      for (const m of chosenRows) {
        const extra = attsByMsg.get(`${m.inbox}\0${m.id}`) || [];
        if ((m.raw_key && failedKv.has(m.raw_key)) || extra.some((k) => failedKv.has(k))) {
          skippedInRound++;
          continue;
        }
        deletable.push(m);
      }
      if (deletable.length) {
        const tuples = deletable.map((_, idx) => `(?${idx * 2 + 1},?${idx * 2 + 2})`).join(",");
        const params = deletable.flatMap((m) => [m.inbox, m.id]);
        await env.DB.batch([
          env.DB.prepare(`DELETE FROM attachments WHERE (inbox, message_id) IN (${tuples})`).bind(...params),
          env.DB.prepare(`DELETE FROM messages WHERE (inbox, id) IN (${tuples})`).bind(...params),
        ]);
      }
      offset += skippedInRound;
      if (deadRows.length < 25) break;
    }
  } catch {}

  if (!hasStore || totalKvDeleted < MAX_KV_DELETES) {
    try {
      const budgetLeft = Math.max(0, MAX_KV_DELETES - totalKvDeleted);
      const { results: orphanAtts } = await env.DB.prepare(
        `SELECT id, r2_key FROM attachments
          WHERE expires_at <= ?1
            AND inbox NOT IN (SELECT address FROM inboxes WHERE pinned = 1)
          LIMIT 50`
      ).bind(t).all();
      const orphanList = hasStore ? (orphanAtts || []).slice(0, budgetLeft) : (orphanAtts || []);
      if (orphanList.length) {
        let failedAttKv = new Set();
        if (hasStore) {
          const keys = orphanList.map((a) => a.r2_key).filter(Boolean);
          if (keys.length) {
            const res = await deleteFilesBatched(env, keys);
            failedAttKv = res?.failed || new Set();
            totalKvDeleted += keys.length;
          }
        }
        const delIds = orphanList
          .filter((a) => !a.r2_key || !failedAttKv.has(a.r2_key))
          .map((a) => a.id);
        if (delIds.length) {
          const ph = delIds.map((_, idx) => `?${idx + 1}`).join(",");
          await env.DB.prepare(`DELETE FROM attachments WHERE id IN (${ph})`).bind(...delIds).run();
        }
      }
    } catch {}
  }

  if (hasStore && totalKvDeleted > 0) {
    try {
      await env.DB.prepare(
        `INSERT INTO rate_limits (rl_key, count, window_start) VALUES (?1, ?2, ?3)
         ON CONFLICT(rl_key) DO UPDATE SET count = count + excluded.count`
      ).bind(dailyKey, totalKvDeleted, t).run();
    } catch {}
  }

  const cleanups = [
    env.DB.prepare(
      `UPDATE matrix_accounts SET status = 'archived', updated_at = ?1
        WHERE status != 'archived'
          AND (tag = '#Auto' OR tag = '#Inbox' OR tag LIKE '#Alt-%')
          AND totp_secret IS NULL AND api_key IS NULL AND recovery_codes IS NULL
          AND address IN (SELECT address FROM inboxes WHERE expires_at <= ?1 AND pinned = 0)`
    ).bind(t),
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
    env.DB.prepare(
      `DELETE FROM sent_messages
        WHERE from_addr NOT IN (SELECT address FROM inboxes)
           OR (created_at <= ?1 AND from_addr NOT IN (SELECT address FROM inboxes WHERE pinned = 1))`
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
