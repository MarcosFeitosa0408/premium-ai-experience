-- Execute no banco D1 privado, nunca em banco público.
CREATE TABLE IF NOT EXISTS leads (
 id TEXT PRIMARY KEY, company TEXT NOT NULL, contact TEXT NOT NULL, phone TEXT NOT NULL,
 email TEXT NOT NULL DEFAULT '', need TEXT NOT NULL, created_at INTEGER NOT NULL,
 contact_consent_at INTEGER NOT NULL, contact_consent_text TEXT NOT NULL,
 share_consent_at INTEGER, share_consent_text TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','revoked')),
 access_hash TEXT UNIQUE, access_expires INTEGER
);
CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at DESC);
CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rate_expiry ON rate_limits(expires);

CREATE TABLE IF NOT EXISTS consent_events (
 event_id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 action TEXT NOT NULL CHECK(action IN ('grant','withdraw')), recorded_at INTEGER NOT NULL,
 notice TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS consent_lead ON consent_events(lead_id, recorded_at DESC);
