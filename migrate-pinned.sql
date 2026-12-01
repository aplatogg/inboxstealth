-- Tambah kolom pinned untuk inbox permanen (bagi instalasi lama yang belum punya)
ALTER TABLE inboxes ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
