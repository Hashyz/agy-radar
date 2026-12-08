export interface Env {
  DB: D1Database;
}

export interface QuotaBucket {
  id: string;
  name: string;
  description?: string;
  window: string;
  remaining_fraction: number;
  reset_time: string;
  effective_remaining_fraction?: number;
  was_auto_reset?: boolean;
  resets_in_seconds?: number;
}

export interface QuotaGroup {
  name: string;
  description?: string;
  buckets: QuotaBucket[];
}

export interface QuotasPayload {
  groups: QuotaGroup[];
}

export interface RoomRow {
  id: string;
  name: string;
  invite_code: string;
  view_token: string;
  discord_webhook_url: string;
  telegram_bot_token: string;
  telegram_chat_id: string;
  low_threshold: number;
  created_at: number;
}

export interface MemberRow {
  id: string;
  room_id: string;
  display_name: string;
  avatar_color: string;
  member_token_hash: string;
  last_model: string;
  masked_email?: string;
  active_account_key?: string;
  remaining_credits: number;
  quotas_json: string;
  last_synced_at: number;
  last_used_at?: number;
  sync_state?: string;
  is_hidden?: number;
  last_device_member_id?: string;
  plan_override?: string;
  pre_sync_cook?: string;
  used_by_json?: string;
  created_at: number;
}

export interface UsedBySession {
  deviceKey: string;
  userName: string;
  lastActiveAt: number;
  isSignedIn: boolean;
}

export interface MemberAccountRow {
  id: string;
  member_id: string;
  room_id: string;
  account_key: string;
  masked_email: string;
  last_model: string;
  remaining_credits: number;
  quotas_json: string;
  last_synced_at: number;
  last_used_at?: number;
  sync_state?: string;
  is_active: number;
  is_hidden?: number;
}

export interface SnapshotRow {
  id: number;
  member_id: string;
  room_id: string;
  recorded_at: number;
  gemini_5h: number | null;
  gemini_weekly: number | null;
  claude_5h: number | null;
  claude_weekly: number | null;
  remaining_credits: number;
  sync_trigger?: string;
  operator_name?: string;
  device_key?: string;
  model_name?: string;
}
