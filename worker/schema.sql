-- Antigravity Quota Radar (agy-radar) D1 Schema

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  view_token TEXT NOT NULL UNIQUE,
  discord_webhook_url TEXT NOT NULL DEFAULT '',
  telegram_bot_token TEXT NOT NULL DEFAULT '',
  telegram_chat_id TEXT NOT NULL DEFAULT '',
  low_threshold REAL NOT NULL DEFAULT 0.15,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rooms_invite_code ON rooms(invite_code);
CREATE INDEX IF NOT EXISTS idx_rooms_view_token ON rooms(view_token);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#8b5cf6',
  member_token_hash TEXT NOT NULL UNIQUE,
  last_model TEXT NOT NULL DEFAULT '',
  masked_email TEXT NOT NULL DEFAULT '',
  active_account_key TEXT NOT NULL DEFAULT '',
  remaining_credits INTEGER NOT NULL DEFAULT 0,
  quotas_json TEXT NOT NULL DEFAULT '{}',
  last_synced_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL DEFAULT 0,
  sync_state TEXT NOT NULL DEFAULT 'active',
  is_hidden INTEGER NOT NULL DEFAULT 0,
  last_device_member_id TEXT NOT NULL DEFAULT '',
  plan_override TEXT NOT NULL DEFAULT '',
  used_by_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_members_room_id ON members(room_id);

CREATE TABLE IF NOT EXISTS member_accounts (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  account_key TEXT NOT NULL,
  masked_email TEXT NOT NULL,
  last_model TEXT NOT NULL DEFAULT '',
  remaining_credits INTEGER NOT NULL DEFAULT 0,
  quotas_json TEXT NOT NULL DEFAULT '{}',
  last_synced_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL DEFAULT 0,
  sync_state TEXT NOT NULL DEFAULT 'active',
  is_active INTEGER NOT NULL DEFAULT 1,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_member_accounts_room ON member_accounts(room_id);
CREATE INDEX IF NOT EXISTS idx_member_accounts_member ON member_accounts(member_id);

CREATE TABLE IF NOT EXISTS usage_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  recorded_at INTEGER NOT NULL,
  gemini_5h REAL,
  gemini_weekly REAL,
  claude_5h REAL,
  claude_weekly REAL,
  remaining_credits INTEGER NOT NULL DEFAULT 0,
  sync_trigger TEXT NOT NULL DEFAULT 'prompt',
  operator_name TEXT NOT NULL DEFAULT '',
  device_key TEXT NOT NULL DEFAULT '',
  model_name TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_snapshots_room_time ON usage_snapshots(room_id, recorded_at);
CREATE INDEX IF NOT EXISTS idx_snapshots_member_time ON usage_snapshots(member_id, recorded_at);

CREATE TABLE IF NOT EXISTS alert_events (
  dedup_key TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alert_events_created_at ON alert_events(created_at);
