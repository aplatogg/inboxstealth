-- Telegram Bot push settings (bot_token encrypted via AES-256-GCM vault) and Resend outbound log.
CREATE TABLE IF NOT EXISTS telegram_settings (
  user_id TEXT PRIMARY KEY,
  bot_token TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  otp_only INTEGER NOT NULL DEFAULT 0,
  skip_spam INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sent_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  from_addr TEXT NOT NULL,
  to_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT,
  resend_id TEXT,
  status TEXT NOT NULL DEFAULT 'sent',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sent_messages_user ON sent_messages(user_id, created_at DESC);
