-- SEC-19: optional expiration timestamp (ms epoch) for API keys
ALTER TABLE api_keys ADD COLUMN expires_at INTEGER;
