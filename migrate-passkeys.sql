-- Migration: Phase 2 Passkeys / WebAuthn
CREATE TABLE IF NOT EXISTS passkeys (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  label       TEXT,
  public_key  TEXT NOT NULL,
  alg         INTEGER NOT NULL DEFAULT -7,
  sign_count  INTEGER NOT NULL DEFAULT 0,
  transports  TEXT,
  created_at  INTEGER NOT NULL,
  last_used   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id);

CREATE TABLE IF NOT EXISTS webauthn_challenges (
  challenge   TEXT PRIMARY KEY,
  user_id     TEXT,
  kind        TEXT NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_webauthn_exp ON webauthn_challenges(expires_at);
