-- Migration: Phase 1 UX & Security (email category/spam_score + session IP tracking)
ALTER TABLE messages ADD COLUMN category TEXT NOT NULL DEFAULT 'primary';
ALTER TABLE messages ADD COLUMN spam_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN ip TEXT;
