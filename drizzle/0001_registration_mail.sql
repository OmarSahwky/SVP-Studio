CREATE TABLE IF NOT EXISTS registration_mail (
 slot TEXT PRIMARY KEY CHECK (slot IN ('pending','active')),
 sealed TEXT NOT NULL,
 proof TEXT,
 expires INTEGER NOT NULL
);
