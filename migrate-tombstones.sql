-- Migration: permanent address tombstones to prevent cross-user reuse after deletion or expiry
CREATE TABLE IF NOT EXISTS address_tombstones (
  address    TEXT PRIMARY KEY,
  user_id    TEXT,
  created_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO address_tombstones (address, user_id, created_at)
SELECT address, user_id, created_at FROM inboxes WHERE user_id IS NOT NULL;

INSERT OR IGNORE INTO address_tombstones (address, user_id, created_at)
SELECT address, user_id, created_at FROM matrix_accounts WHERE user_id IS NOT NULL
ORDER BY (status = 'archived') ASC, updated_at DESC;
