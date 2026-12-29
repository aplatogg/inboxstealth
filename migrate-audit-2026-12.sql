-- Audit migration (2026-12): rfc_message_id column & missing D1 indexes
ALTER TABLE messages ADD COLUMN rfc_message_id TEXT;
CREATE INDEX IF NOT EXISTS idx_messages_received ON messages(received_at DESC);
CREATE INDEX IF NOT EXISTS idx_inboxes_pinned ON inboxes(address) WHERE pinned = 1;
CREATE INDEX IF NOT EXISTS idx_matrix_user_status_upd ON matrix_accounts(user_id, status, updated_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matrix_status_addr ON matrix_accounts(status, address);
CREATE INDEX IF NOT EXISTS idx_inbox_log_time ON inbox_log(first_at DESC);
