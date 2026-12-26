ALTER TABLE taikhoan ADD COLUMN IF NOT EXISTS full_name VARCHAR(100);
UPDATE taikhoan SET password_hash = '$2a$10$eSrtVJBr7KbRuyBBqnjOVeAVYUirid0MBKMxH8aa4bksCEjokWjDi'
WHERE password_hash = '$2a$10$demo_hash_123' AND username IN ('giaovu','gv01','gv02','hs01','hs02');
UPDATE taikhoan SET full_name = 'Nguyễn Thị Minh (Giáo vụ)'
WHERE username = 'giaovu' AND role = 'GIAO_VU' AND full_name IS NULL
  AND password_hash = '$2a$10$eSrtVJBr7KbRuyBBqnjOVeAVYUirid0MBKMxH8aa4bksCEjokWjDi';
CREATE UNIQUE INDEX IF NOT EXISTS uq_taikhoan_username_ci ON taikhoan (lower(username));

CREATE TABLE IF NOT EXISTS auth_session (
    id UUID PRIMARY KEY,
    taikhoan_id BIGINT NOT NULL REFERENCES taikhoan(id) ON DELETE CASCADE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_auth_session_account ON auth_session (taikhoan_id);
CREATE INDEX IF NOT EXISTS ix_auth_session_expiry ON auth_session (expires_at);
