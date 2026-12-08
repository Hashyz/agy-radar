import { dispatchRoomAlert, evaluatePushAlerts } from './alerts';
import { analyzeRoomPools, PoolEntityInput, WEEKLY_TO_5H_RATIO } from './pools';
import {
  Env,
  MemberAccountRow,
  MemberRow,
  QuotaBucket,
  QuotaGroup,
  RoomRow,
  SnapshotRow,
  UsedBySession,
} from './types';

let schemaInitialized = false;
const LIVE_PULSE_WINDOW_MS = 15 * 60 * 1000; // <15m: pulsing live dot & bar sheen
const ACTIVE_OPERATOR_WINDOW_MS = 5 * 3600 * 1000; // <5h: signed-in active operator across 5h quota window

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

export async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      view_token TEXT NOT NULL UNIQUE,
      discord_webhook_url TEXT NOT NULL DEFAULT '',
      telegram_bot_token TEXT NOT NULL DEFAULT '',
      telegram_chat_id TEXT NOT NULL DEFAULT '',
      low_threshold REAL NOT NULL DEFAULT 0.15,
      created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_rooms_invite_code ON rooms(invite_code)`,
    `CREATE INDEX IF NOT EXISTS idx_rooms_view_token ON rooms(view_token)`,
    `CREATE TABLE IF NOT EXISTS members (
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
      pre_sync_cook TEXT NOT NULL DEFAULT '',
      used_by_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_members_room_id ON members(room_id)`,
    `CREATE TABLE IF NOT EXISTS member_accounts (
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
    )`,
    `CREATE INDEX IF NOT EXISTS idx_member_accounts_room ON member_accounts(room_id)`,
    `CREATE INDEX IF NOT EXISTS idx_member_accounts_member ON member_accounts(member_id)`,
    `CREATE TABLE IF NOT EXISTS usage_snapshots (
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
    )`,
    `CREATE INDEX IF NOT EXISTS idx_snapshots_room_time ON usage_snapshots(room_id, recorded_at)`,
    `CREATE INDEX IF NOT EXISTS idx_snapshots_member_time ON usage_snapshots(member_id, recorded_at)`,
    `CREATE TABLE IF NOT EXISTS alert_events (
      dedup_key TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_alert_events_created_at ON alert_events(created_at)`,
  ];

  await db.batch(statements.map((sql) => db.prepare(sql)));
  // Auto-migrate existing D1 tables smoothly with zero data loss
  await db.prepare(`ALTER TABLE members ADD COLUMN masked_email TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN active_account_key TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN last_used_at INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN sync_state TEXT NOT NULL DEFAULT 'active'`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN is_hidden INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN last_device_member_id TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN plan_override TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN pre_sync_cook TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN used_by_json TEXT NOT NULL DEFAULT '[]'`).run().catch(() => {});
  await db.prepare(`ALTER TABLE member_accounts ADD COLUMN last_used_at INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
  await db.prepare(`ALTER TABLE member_accounts ADD COLUMN sync_state TEXT NOT NULL DEFAULT 'active'`).run().catch(() => {});
  await db.prepare(`ALTER TABLE member_accounts ADD COLUMN is_hidden INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
  await db.prepare(`ALTER TABLE usage_snapshots ADD COLUMN sync_trigger TEXT NOT NULL DEFAULT 'prompt'`).run().catch(() => {});
  await db.prepare(`ALTER TABLE usage_snapshots ADD COLUMN operator_name TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE usage_snapshots ADD COLUMN device_key TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE usage_snapshots ADD COLUMN model_name TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  schemaInitialized = true;
}

function randomCode(len: number, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function randomHex(bytesLen: number): string {
  const bytes = new Uint8Array(bytesLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const AVATAR_PALETTE = [
  '#8b5cf6',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#3b82f6',
  '#14b8a6',
  '#f97316',
];

function pickColor(preferred?: string): string {
  if (preferred && /^#[0-9a-fA-F]{6}$/.test(preferred.trim())) {
    return preferred.trim();
  }
  const idx = Math.floor(Math.random() * AVATAR_PALETTE.length);
  return AVATAR_PALETTE[idx];
}

function extractBearerToken(request: Request, body?: any): string {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  if (body && typeof body.memberToken === 'string') {
    return body.memberToken.trim();
  }
  return '';
}

function clamp01(val: unknown, fallback = 1): number {
  if (typeof val !== 'number' || isNaN(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function sanitizeGroups(rawGroups: unknown): QuotaGroup[] {
  if (!Array.isArray(rawGroups)) return [];
  const out: QuotaGroup[] = [];
  for (const g of rawGroups.slice(0, 8)) {
    if (!g || typeof g !== 'object') continue;
    const buckets: QuotaBucket[] = [];
    if (Array.isArray((g as any).buckets)) {
      for (const b of (g as any).buckets.slice(0, 8)) {
        if (!b || typeof b !== 'object') continue;
        buckets.push({
          id: String((b as any).id || '').slice(0, 64),
          name: String((b as any).name || '').slice(0, 80),
          description: (b as any).description ? String((b as any).description).slice(0, 240) : undefined,
          window: String((b as any).window || '').slice(0, 24),
          remaining_fraction: clamp01((b as any).remaining_fraction, 1),
          reset_time: String((b as any).reset_time || '1970-01-01T00:00:00Z').slice(0, 48),
        });
      }
    }
    out.push({
      name: String((g as any).name || 'Models').slice(0, 80),
      description: (g as any).description ? String((g as any).description).slice(0, 280) : undefined,
      buckets,
    });
  }
  return out;
}

function extractBucketFractions(groups: QuotaGroup[]): {
  gemini5h: number | null;
  geminiWeekly: number | null;
  claude5h: number | null;
  claudeWeekly: number | null;
} {
  let gemini5h: number | null = null;
  let geminiWeekly: number | null = null;
  let claude5h: number | null = null;
  let claudeWeekly: number | null = null;

  for (const g of groups) {
    const gName = g.name.toLowerCase();
    for (const b of g.buckets) {
      const val = typeof b.effective_remaining_fraction === 'number'
        ? b.effective_remaining_fraction
        : b.remaining_fraction;
      if (b.id === 'gemini-5h' || (gName.includes('gemini') && b.window === '5h')) {
        gemini5h = val;
      } else if (b.id === 'gemini-weekly' || (gName.includes('gemini') && b.window === 'weekly')) {
        geminiWeekly = val;
      } else if (b.id === '3p-5h' || ((gName.includes('claude') || gName.includes('gpt')) && b.window === '5h')) {
        claude5h = val;
      } else if (
        b.id === '3p-weekly' ||
        ((gName.includes('claude') || gName.includes('gpt')) && b.window === 'weekly')
      ) {
        claudeWeekly = val;
      }
    }
  }

  return { gemini5h, geminiWeekly, claude5h, claudeWeekly };
}

function computeEffectiveGroups(rawGroups: QuotaGroup[], now: number): QuotaGroup[] {
  return rawGroups.map((group) => ({
    ...group,
    buckets: (group.buckets || []).map((b) => {
      const resetMs = Date.parse(b.reset_time || '');
      const hasValidReset = !isNaN(resetMs) && resetMs > 86400000;
      if (hasValidReset && now >= resetMs) {
        return {
          ...b,
          effective_remaining_fraction: 1,
          was_auto_reset: b.remaining_fraction < 0.999,
          resets_in_seconds: 0,
        };
      }
      return {
        ...b,
        effective_remaining_fraction: clamp01(b.remaining_fraction, 1),
        was_auto_reset: false,
        resets_in_seconds: hasValidReset ? Math.max(0, Math.floor((resetMs - now) / 1000)) : 0,
      };
    }),
  }));
}

function computeBurnRate(
  snapshots: SnapshotRow[],
  currentGemini5h: number | null,
  currentGeminiWeekly: number | null,
  geminiWeeklyResetSec: number,
  now: number
) {
  let drop5h = 0;
  let span5hMs = 0;
  let dropWeekly = 0;
  let spanWeeklyMs = 0;

  const sixHoursAgo = now - 6 * 3600 * 1000;
  const twoDaysAgo = now - 48 * 3600 * 1000;

  for (let i = 1; i < snapshots.length; i++) {
    const prev = snapshots[i - 1];
    const curr = snapshots[i];
    const dt = curr.recorded_at - prev.recorded_at;
    if (dt <= 0 || dt > 12 * 3600 * 1000) continue;

    if (curr.recorded_at >= sixHoursAgo && prev.gemini_5h !== null && curr.gemini_5h !== null) {
      const diff = prev.gemini_5h - curr.gemini_5h;
      if (diff > 0) drop5h += diff;
      span5hMs += dt;
    }

    if (curr.recorded_at >= twoDaysAgo && prev.gemini_weekly !== null && curr.gemini_weekly !== null) {
      const diff = prev.gemini_weekly - curr.gemini_weekly;
      if (diff > 0) dropWeekly += diff;
      spanWeeklyMs += dt;
    }
  }

  const gemini5hPctPerHour =
    span5hMs >= 10 * 60 * 1000 ? Number(((drop5h * 100) / (span5hMs / 3600000)).toFixed(1)) : 0;
  const geminiWeeklyPctPerDay =
    spanWeeklyMs >= 30 * 60 * 1000 ? Number(((dropWeekly * 100) / (spanWeeklyMs / 86400000)).toFixed(1)) : 0;

  let paceNote = 'Steady / idle';
  if (geminiWeeklyPctPerDay > 0.5 && currentGeminiWeekly !== null) {
    const remPct = currentGeminiWeekly * 100;
    const daysToZero = remPct / geminiWeeklyPctPerDay;
    const resetDays = geminiWeeklyResetSec > 0 ? geminiWeeklyResetSec / 86400 : 7;
    if (daysToZero < resetDays) {
      const hoursLeft = Math.max(1, Math.round(daysToZero * 24));
      paceNote = hoursLeft >= 48
        ? `~${(hoursLeft / 24).toFixed(1)}d left at ${geminiWeeklyPctPerDay}%/d`
        : `~${hoursLeft}h left at ${geminiWeeklyPctPerDay}%/d`;
    } else {
      paceNote = `On track (${geminiWeeklyPctPerDay}%/d)`;
    }
  } else if (gemini5hPctPerHour > 1 && currentGemini5h !== null) {
    paceNote = `Burning ${gemini5hPctPerHour}%/h (5h window)`;
  }

  return {
    gemini5hPctPerHour,
    geminiWeeklyPctPerDay,
    paceNote,
  };
}

function didQuotaBurn(prevGroups: QuotaGroup[], nextGroups: QuotaGroup[]): boolean {
  if (!prevGroups || prevGroups.length === 0) return nextGroups.length > 0;
  const prevMap = new Map<string, QuotaBucket>();
  for (const g of prevGroups) {
    for (const b of g.buckets || []) {
      prevMap.set(`${b.id || g.name}:${b.window}`, b);
    }
  }
  if (prevMap.size === 0) return nextGroups.length > 0;

  for (const g of nextGroups) {
    for (const b of g.buckets || []) {
      const key = `${b.id || g.name}:${b.window}`;
      const prev = prevMap.get(key);
      if (!prev) return true;
      const currFrac = b.remaining_fraction ?? 1;
      const prevFrac = prev.remaining_fraction ?? 1;
      // Quota decreased -> account actively burned tokens
      if (currFrac < prevFrac - 0.00001) {
        return true;
      }
      // A new active cooldown window started (not a passive reset to 1970-01-01 / 100%)
      const currResetMs = Date.parse(b.reset_time || '');
      if (
        (b.reset_time || '') !== (prev.reset_time || '') &&
        !isNaN(currResetMs) &&
        currResetMs > 86400000 &&
        currFrac < 0.99999
      ) {
        return true;
      }
    }
  }
  return false;
}

function inferLastUsedFromSnapshots(snapshots: SnapshotRow[]): number {
  if (!snapshots || snapshots.length === 0) return 0;
  let lastMovedAt = snapshots[0].recorded_at;
  for (let i = 1; i < snapshots.length; i++) {
    const prev = snapshots[i - 1];
    const curr = snapshots[i];
    const moved =
      Math.abs((curr.gemini_5h ?? 1) - (prev.gemini_5h ?? 1)) > 0.0005 ||
      Math.abs((curr.gemini_weekly ?? 1) - (prev.gemini_weekly ?? 1)) > 0.0005 ||
      Math.abs((curr.claude_5h ?? 1) - (prev.claude_5h ?? 1)) > 0.0005 ||
      Math.abs((curr.claude_weekly ?? 1) - (prev.claude_weekly ?? 1)) > 0.0005 ||
      curr.remaining_credits !== prev.remaining_credits;
    if (moved) {
      lastMovedAt = curr.recorded_at;
    }
  }
  return lastMovedAt;
}

function parseUsedBy(raw?: string): UsedBySession[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.userName === 'string' && x.userName.trim())
      .map((x) => ({
        deviceKey: String(x.deviceKey || x.userName).slice(0, 40),
        userName: String(x.userName).trim().slice(0, 40),
        lastActiveAt: typeof x.lastActiveAt === 'number' ? x.lastActiveAt : 0,
        isSignedIn: Boolean(x.isSignedIn),
      }));
  } catch {
    return [];
  }
}

function resolveSnapshotOperator(
  snap: SnapshotRow,
  sessionsAsc: UsedBySession[],
  fallbackName: string
): string {
  if (snap.operator_name && snap.operator_name.trim()) {
    return snap.operator_name.trim();
  }
  if (sessionsAsc.length === 1) return sessionsAsc[0].userName;
  if (sessionsAsc.length >= 2) {
    const match = sessionsAsc.find((s) => (s.lastActiveAt || 0) >= snap.recorded_at - 10 * 60 * 1000);
    return match ? match.userName : sessionsAsc[sessionsAsc.length - 1].userName;
  }
  return fallbackName || 'Operator';
}

function computeUsableGemini5h(
  g5Frac: number | null,
  gwFrac: number | null,
  lowThreshold: number
): { usableGemini5h: number | null; isWeeklyCapped: boolean } {
  if (g5Frac === null) return { usableGemini5h: null, isWeeklyCapped: false };
  if (gwFrac === null) return { usableGemini5h: g5Frac, isWeeklyCapped: false };
  const usable = Math.min(g5Frac, Math.min(1, gwFrac * WEEKLY_TO_5H_RATIO));
  const isWeeklyCapped =
    gwFrac <= lowThreshold || (g5Frac - usable >= 0.15 && gwFrac < 0.25);
  return {
    usableGemini5h: Math.round(usable * 1000) / 1000,
    isWeeklyCapped,
  };
}

function upsertUsedBy(
  existing: UsedBySession[],
  patch: { deviceKey: string; userName: string; lastActiveAt?: number; isSignedIn: boolean }
): UsedBySession[] {
  const list = [...existing];
  const idx = list.findIndex((s) => s.deviceKey === patch.deviceKey);
  if (idx >= 0) {
    const prev = list[idx];
    list[idx] = {
      deviceKey: patch.deviceKey,
      userName: patch.userName || prev.userName,
      lastActiveAt: patch.lastActiveAt !== undefined ? patch.lastActiveAt : prev.lastActiveAt,
      isSignedIn: patch.isSignedIn,
    };
  } else if (patch.userName) {
    list.push({
      deviceKey: patch.deviceKey,
      userName: patch.userName,
      lastActiveAt: patch.lastActiveAt || 0,
      isSignedIn: patch.isSignedIn,
    });
  }
  list.sort((a, b) => {
    if (a.isSignedIn !== b.isSignedIn) return a.isSignedIn ? -1 : 1;
    return b.lastActiveAt - a.lastActiveAt;
  });
  return list.slice(0, 6);
}

export async function handleApiRequest(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  await ensureSchema(env.DB);
  const path = url.pathname;
  const origin = url.origin;
  const now = Date.now();

  if (path === '/api/health' && request.method === 'GET') {
    return jsonResponse({ ok: true, service: 'agy-radar', time: now });
  }

  // POST /api/rooms/create
  if (path === '/api/rooms/create' && request.method === 'POST') {
    // Public Hosted Instance Anti-Spam Guard (privacy-safe hashed fingerprint + global burst cap)
    const tenMinAgo = now - 10 * 60 * 1000;
    const globalBurst = await env.DB.prepare(
      `SELECT COUNT(*) as cnt FROM rooms WHERE created_at > ?`
    )
      .bind(tenMinAgo)
      .first<{ cnt: number }>();
    if ((globalBurst?.cnt ?? 0) >= 100) {
      return jsonResponse(
        { ok: false, error: 'Too many rooms created recently. Please wait a few minutes and try again.' },
        429
      );
    }

    const rawClientIp = (
      request.headers.get('X-Radar-Client-Ip') ||
      request.headers.get('CF-Connecting-IP') ||
      'anon'
    )
      .split(',')[0]
      .trim();
    const rawUa = (request.headers.get('User-Agent') || '').slice(0, 120);
    const clientFp = (await sha256Hex(`rl_v1:${rawClientIp}:${rawUa}`)).slice(0, 20);
    const clientBurst = await env.DB.prepare(
      `SELECT COUNT(*) as cnt FROM alert_events WHERE dedup_key LIKE ? AND created_at > ?`
    )
      .bind(`rl_room:${clientFp}:%`, tenMinAgo)
      .first<{ cnt: number }>();
    if ((clientBurst?.cnt ?? 0) >= 8) {
      return jsonResponse(
        { ok: false, error: 'Rate limit reached (max 8 new rooms per 10 minutes). Reuse an existing room or wait briefly.' },
        429
      );
    }

    const body: any = await request.json().catch(() => ({}));
    const roomName = String(body.roomName || 'Antigravity Squad').trim().slice(0, 60) || 'Antigravity Squad';
    const displayName = String(body.displayName || 'Captain').trim().slice(0, 40) || 'Captain';
    const avatarColor = pickColor(body.avatarColor);

    const roomId = `room_${randomHex(10)}`;
    const inviteCode = `AGY-${randomCode(6)}`;
    const viewToken = `agyv_${randomHex(14)}`;
    const memberId = `mem_${randomHex(10)}`;
    const memberToken = `agym_${randomHex(20)}`;
    const memberTokenHash = await sha256Hex(memberToken);

    await env.DB.batch([
      env.DB.prepare(
        `INSERT OR IGNORE INTO alert_events (dedup_key, room_id, created_at) VALUES (?, ?, ?)`
      ).bind(`rl_room:${clientFp}:${roomId}`, roomId, now),
      env.DB.prepare(
        `INSERT INTO rooms (id, name, invite_code, view_token, created_at) VALUES (?, ?, ?, ?, ?)`
      ).bind(roomId, roomName, inviteCode, viewToken, now),
      env.DB.prepare(
        `INSERT INTO members (id, room_id, display_name, avatar_color, member_token_hash, last_synced_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(memberId, roomId, displayName, avatarColor, memberTokenHash, 0, now),
    ]);

    return jsonResponse({
      ok: true,
      room: {
        id: roomId,
        name: roomName,
        inviteCode,
        viewToken,
        dashboardUrl: `${origin}/?room=${encodeURIComponent(viewToken)}`,
      },
      member: {
        id: memberId,
        displayName,
        avatarColor,
        memberToken,
      },
    });
  }

  // POST /api/rooms/join
  if (path === '/api/rooms/join' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.inviteCode || '').trim().toUpperCase();
    const displayName = String(body.displayName || '').trim().slice(0, 40);
    if (!rawCode || !displayName) {
      return jsonResponse({ ok: false, error: 'Both inviteCode and displayName are required.' }, 400);
    }

    const room = await env.DB.prepare(
      `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
    )
      .bind(rawCode, String(body.inviteCode || '').trim())
      .first<RoomRow>();

    if (!room) {
      return jsonResponse({ ok: false, error: `Room not found for code "${rawCode}".` }, 404);
    }

    const avatarColor = pickColor(body.avatarColor);
    const memberToken = `agym_${randomHex(20)}`;
    const memberTokenHash = await sha256Hex(memberToken);

    // If an unsynced placeholder exists with the exact same display name (e.g. room creator from web UI), claim it cleanly
    const existingUnsynced = await env.DB.prepare(
      `SELECT * FROM members WHERE room_id = ? AND LOWER(display_name) = LOWER(?) AND last_synced_at = 0 LIMIT 1`
    )
      .bind(room.id, displayName)
      .first<MemberRow>();

    let memberId = `mem_${randomHex(10)}`;
    let finalColor = avatarColor;
    if (existingUnsynced) {
      memberId = existingUnsynced.id;
      finalColor = existingUnsynced.avatar_color || avatarColor;
      await env.DB.prepare(`UPDATE members SET member_token_hash = ?, display_name = ? WHERE id = ?`)
        .bind(memberTokenHash, displayName, memberId)
        .run();
    } else {
      await env.DB.prepare(
        `INSERT INTO members (id, room_id, display_name, avatar_color, member_token_hash, last_synced_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(memberId, room.id, displayName, finalColor, memberTokenHash, 0, now)
        .run();
    }

    return jsonResponse({
      ok: true,
      room: {
        id: room.id,
        name: room.name,
        inviteCode: room.invite_code,
        viewToken: room.view_token,
        dashboardUrl: `${origin}/?room=${encodeURIComponent(room.view_token)}`,
      },
      member: {
        id: memberId,
        displayName,
        avatarColor: finalColor,
        memberToken,
      },
    });
  }

  // POST /api/usage/push
  if (path === '/api/usage/push' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const memberToken = extractBearerToken(request, body);
    if (!memberToken) {
      return jsonResponse({ ok: false, error: 'Missing memberToken.' }, 401);
    }

    const tokenHash = await sha256Hex(memberToken);
    const member = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
      .bind(tokenHash)
      .first<MemberRow>();

    if (!member) {
      return jsonResponse({ ok: false, error: 'Invalid or expired memberToken.' }, 401);
    }

    const room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
      .bind(member.room_id)
      .first<RoomRow>();

    if (!room) {
      return jsonResponse({ ok: false, error: 'Room no longer exists.' }, 404);
    }

    const deviceKey =
      typeof body.deviceId === 'string' && body.deviceId.trim()
        ? body.deviceId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36)
        : member.id;
    const usedByName =
      typeof body.usedBy === 'string' && body.usedBy.trim()
        ? body.usedBy.trim().slice(0, 40)
        : member.display_name;

    if (body.loggedOut === true || body.trigger === 'logout') {
      const roomCardsRes = await env.DB.prepare(`SELECT * FROM members WHERE room_id = ?`)
        .bind(room.id)
        .all<MemberRow>();
      const stmts: D1PreparedStatement[] = [];
      for (const card of roomCardsRes.results || []) {
        const sessions = parseUsedBy(card.used_by_json);
        const hadDevice =
          card.id === member.id ||
          card.last_device_member_id === member.id ||
          sessions.some((s) => s.deviceKey === deviceKey);
        if (!hadDevice) continue;
        const updatedSessions = sessions.map((s) =>
          s.deviceKey === deviceKey ? { ...s, isSignedIn: false } : s
        );
        const anyoneStillActive = updatedSessions.some(
          (s) => s.isSignedIn && now - s.lastActiveAt < ACTIVE_OPERATOR_WINDOW_MS
        );
        stmts.push(
          env.DB.prepare(
            `UPDATE members SET sync_state = ?, used_by_json = ? WHERE id = ?`
          ).bind(
            anyoneStillActive ? 'active' : 'logged_out',
            JSON.stringify(updatedSessions),
            card.id
          )
        );
        if (!anyoneStillActive) {
          stmts.push(
            env.DB.prepare(
              `UPDATE member_accounts SET is_active = 0, sync_state = 'logged_out' WHERE member_id = ?`
            ).bind(card.id)
          );
        }
      }
      if (stmts.length > 0) await env.DB.batch(stmts);
      return jsonResponse({
        ok: true,
        loggedOut: true,
        syncState: 'logged_out',
        syncedAt: now,
        memberId: member.id,
        displayName: member.display_name,
        room: {
          id: room.id,
          name: room.name,
          inviteCode: room.invite_code,
          viewToken: room.view_token,
          dashboardUrl: `${origin}/?room=${encodeURIComponent(room.view_token)}`,
        },
      });
    }

    const rawMaskedEmail =
      typeof body.maskedEmail === 'string'
        ? body.maskedEmail.trim().replace(/[^a-zA-Z0-9._*+-]/g, '').slice(0, 24)
        : '';
    const rawAccountKey =
      typeof body.accountKey === 'string'
        ? body.accountKey.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
        : '';

    // Server-side guard: never overwrite an anchored account card if caller failed to supply accountKey
    if (!rawAccountKey && member.active_account_key) {
      return jsonResponse(
        { ok: false, error: 'Missing accountKey; skipping unverified push to protect card state.' },
        400
      );
    }

    let targetMember: MemberRow = member;
    let deviceSwitchedFromOtherCard = false;
    if (rawAccountKey) {
      // 1. Mark this device signed-out on any OTHER card in the room if switching Google accounts
      const allCardsRes = await env.DB.prepare(`SELECT * FROM members WHERE room_id = ?`)
        .bind(room.id)
        .all<MemberRow>();

      const freezeStmts: D1PreparedStatement[] = [];
      for (const row of allCardsRes.results || []) {
        if (row.active_account_key && row.active_account_key !== rawAccountKey) {
          const rowSessions = parseUsedBy(row.used_by_json);
          const touched =
            row.id === member.id ||
            row.last_device_member_id === member.id ||
            rowSessions.some((s) => s.deviceKey === deviceKey && s.isSignedIn);
          if (!touched) continue;
          deviceSwitchedFromOtherCard = true;

          const nextRowSessions = rowSessions.map((s) =>
            s.deviceKey === deviceKey ? { ...s, isSignedIn: false } : s
          );
          const stillHasOtherActiveUser = nextRowSessions.some(
            (s) => s.isSignedIn && now - s.lastActiveAt < ACTIVE_OPERATOR_WINDOW_MS
          );

          freezeStmts.push(
            env.DB.prepare(
              `UPDATE members
               SET sync_state = ?,
                   last_device_member_id = CASE WHEN last_device_member_id = ? THEN '' ELSE last_device_member_id END,
                   used_by_json = ?
               WHERE id = ?`
            ).bind(
              stillHasOtherActiveUser ? 'active' : 'inactive',
              member.id,
              JSON.stringify(nextRowSessions),
              row.id
            )
          );
          if (!stillHasOtherActiveUser) {
            freezeStmts.push(
              env.DB.prepare(
                `UPDATE member_accounts SET is_active = 0, sync_state = 'inactive' WHERE member_id = ?`
              ).bind(row.id)
            );
          }
        }
      }
      if (freezeStmts.length > 0) {
        await env.DB.batch(freezeStmts);
      }

      // 2. One Card Per Account: route to existing card for this accountKey in the room, or create a new card
      const existingAcctCard = (allCardsRes.results || []).find(
        (r) => r.active_account_key === rawAccountKey
      );

      if (existingAcctCard) {
        targetMember = existingAcctCard;
      } else if (!member.active_account_key) {
        targetMember = member;
      } else {
        // Brand-new Google account never seen in this room -> auto-title card by email handle!
        const newCardId = `mem_${randomHex(10)}`;
        const placeholderHash = `acctcard_${newCardId}_${randomHex(8)}`;
        const newColor = pickColor();
        const newMasked = rawMaskedEmail || '';
        const autoCardTitle = newMasked || member.display_name;
        await env.DB.prepare(
          `INSERT INTO members
           (id, room_id, display_name, avatar_color, member_token_hash, last_model, masked_email, active_account_key, remaining_credits, quotas_json, last_synced_at, last_used_at, sync_state, is_hidden, last_device_member_id, used_by_json, created_at)
           VALUES (?, ?, ?, ?, ?, '', ?, ?, 0, '{}', 0, 0, 'active', 0, ?, '[]', ?)`
        )
          .bind(
            newCardId,
            room.id,
            autoCardTitle,
            newColor,
            placeholderHash,
            newMasked,
            rawAccountKey,
            member.id,
            now
          )
          .run();
        const created = await env.DB.prepare(`SELECT * FROM members WHERE id = ?`)
          .bind(newCardId)
          .first<MemberRow>();
        if (created) targetMember = created;
      }
    }

    const maskedEmail = rawMaskedEmail || targetMember.masked_email || '';
    const accountKey = rawAccountKey || targetMember.active_account_key || '';

    let prevGroups: QuotaGroup[] = [];
    let prevAcct: MemberAccountRow | null = null;
    if (accountKey) {
      prevAcct = await env.DB.prepare(`SELECT * FROM member_accounts WHERE id = ?`)
        .bind(`${targetMember.id}:${accountKey}`)
        .first<MemberAccountRow>();
      if (prevAcct?.quotas_json) {
        try {
          const parsedPrev = JSON.parse(prevAcct.quotas_json);
          if (Array.isArray(parsedPrev.groups)) prevGroups = parsedPrev.groups;
        } catch {}
      }
    }
    if (prevGroups.length === 0 && targetMember.quotas_json) {
      try {
        const parsedPrev = JSON.parse(targetMember.quotas_json || '{}');
        if (Array.isArray(parsedPrev.groups)) prevGroups = parsedPrev.groups;
      } catch {}
    }

    const groups = sanitizeGroups(body.groups);
    const nextGroups = groups.length > 0 ? groups : prevGroups;
    const incomingModel =
      typeof body.lastModel === 'string' && body.lastModel.trim()
        ? body.lastModel.trim().slice(0, 80)
        : '';
    const remainingCredits =
      typeof body.remainingCredits === 'number' && !isNaN(body.remainingCredits)
        ? Math.max(0, Math.round(body.remainingCredits))
        : prevAcct?.remaining_credits ?? targetMember.remaining_credits;

    const quotaMoved = didQuotaBurn(prevGroups, nextGroups);
    const creditsMoved = prevAcct
      ? remainingCredits !== prevAcct.remaining_credits
      : prevGroups.length === 0;
    const actuallyUsed = quotaMoved || creditsMoved;

    // Backfill historical last_used_at from snapshots if migrating an older account row
    let fallbackUsedAt = prevAcct?.last_used_at || targetMember.last_used_at || 0;
    if (!fallbackUsedAt && prevGroups.length > 0) {
      const histRes = await env.DB.prepare(
        `SELECT * FROM usage_snapshots WHERE member_id = ? ORDER BY recorded_at ASC`
      )
        .bind(targetMember.id)
        .all<SnapshotRow>();
      fallbackUsedAt =
        inferLastUsedFromSnapshots(histRes.results || []) ||
        prevAcct?.last_synced_at ||
        targetMember.last_synced_at ||
        now;
    }

    const syncTrigger: 'prompt' | 'manual' | 'login' | 'poll' =
      body.trigger === 'login'
        ? 'login'
        : body.trigger === 'manual'
        ? 'manual'
        : body.trigger === 'poll'
        ? 'poll'
        : 'prompt';
    const isExplicitClaim =
      syncTrigger === 'login' || syncTrigger === 'manual' || deviceSwitchedFromOtherCard;
    const cliAccountMismatch =
      !actuallyUsed && !isExplicitClaim && syncTrigger === 'prompt' && prevGroups.length > 0;
    const claimedOrUsed = actuallyUsed || isExplicitClaim;

    const nextLastUsedAt = claimedOrUsed ? now : fallbackUsedAt || now;
    const prevModel = prevAcct?.last_model || targetMember.last_model || '';
    const nextLastModel = actuallyUsed
      ? incomingModel || prevModel
      : isExplicitClaim && incomingModel
      ? incomingModel
      : prevModel;

    const prevTargetSessions = parseUsedBy(targetMember.used_by_json);
    const otherOperatorStillActive = prevTargetSessions.some(
      (s) =>
        s.deviceKey !== deviceKey &&
        s.isSignedIn &&
        s.lastActiveAt > 0 &&
        now - s.lastActiveAt < ACTIVE_OPERATOR_WINDOW_MS
    );

    let nextSyncState: 'active' | 'inactive' | 'logged_out' | 'mismatch' = 'active';
    let nextIsActive = 1;
    if (claimedOrUsed) {
      nextSyncState = 'active';
      nextIsActive = 1;
    } else if (cliAccountMismatch) {
      // Prompt ran in Antigravity IDE, yet 0.0000% moved on this CLI account -> IDE switched accounts without switching CLI!
      if (otherOperatorStillActive) {
        nextSyncState = 'active';
        nextIsActive = 1;
      } else {
        nextSyncState = 'mismatch';
        nextIsActive = 0;
      }
    } else {
      const prevState = prevAcct?.sync_state || targetMember.sync_state || 'active';
      if (prevState === 'logged_out' || prevState === 'inactive' || prevState === 'mismatch') {
        nextSyncState = prevState as 'logged_out' | 'inactive' | 'mismatch';
        nextIsActive = 0;
      } else if (now - nextLastUsedAt > ACTIVE_OPERATOR_WINDOW_MS) {
        nextSyncState = 'active';
        nextIsActive = 0;
      } else {
        nextSyncState = 'active';
        nextIsActive = 1;
      }
    }

    const thisDeviceSignedIn = claimedOrUsed
      ? true
      : cliAccountMismatch
      ? false
      : nextSyncState === 'active';

    const quotasJson = JSON.stringify({ groups: nextGroups });
    const nextTargetSessions = upsertUsedBy(prevTargetSessions, {
      deviceKey,
      userName: usedByName,
      lastActiveAt: claimedOrUsed ? now : undefined,
      isSignedIn: thisDeviceSignedIn,
    });
    const nextUsedByJson = JSON.stringify(nextTargetSessions);

    // If this was the member's very first account sync ever and card title still equals person's name, auto-title card by email handle
    const autoInitialTitle =
      !targetMember.active_account_key && maskedEmail ? maskedEmail : targetMember.display_name;

    // Auto-clear manual pre_sync_cook tag if Gemini Weekly experienced a new cycle reset (>= +20% jump)
    const prevFracsForReset = extractBucketFractions(prevGroups);
    const nextFracsForReset = extractBucketFractions(nextGroups);
    const weeklyResetOccurred =
      prevFracsForReset.geminiWeekly !== null &&
      nextFracsForReset.geminiWeekly !== null &&
      nextFracsForReset.geminiWeekly - prevFracsForReset.geminiWeekly >= 0.2;
    const nextPreSyncCook = weeklyResetOccurred ? '' : targetMember.pre_sync_cook || '';

    await env.DB.batch([
      env.DB.prepare(
        `UPDATE members SET last_device_member_id = '' WHERE room_id = ? AND last_device_member_id = ? AND id != ?`
      ).bind(room.id, member.id, targetMember.id),
      env.DB.prepare(
        `UPDATE members
         SET display_name = ?, last_model = ?, masked_email = ?, active_account_key = ?, remaining_credits = ?, quotas_json = ?, last_synced_at = ?, last_used_at = ?, sync_state = ?, last_device_member_id = ?, pre_sync_cook = ?, used_by_json = ?
         WHERE id = ?`
      ).bind(
        autoInitialTitle,
        nextLastModel,
        maskedEmail,
        accountKey,
        remainingCredits,
        quotasJson,
        now,
        nextLastUsedAt,
        nextSyncState,
        member.id,
        nextPreSyncCook,
        nextUsedByJson,
        targetMember.id
      ),
    ]);

    if (accountKey && maskedEmail && nextGroups.length > 0) {
      const acctRowId = `${targetMember.id}:${accountKey}`;
      await env.DB.batch([
        // Strict One Card Per Account: keep only this card's own accountKey row
        env.DB.prepare(`DELETE FROM member_accounts WHERE member_id = ? AND account_key != ?`).bind(
          targetMember.id,
          accountKey
        ),
        env.DB.prepare(
          `INSERT INTO member_accounts
           (id, member_id, room_id, account_key, masked_email, last_model, remaining_credits, quotas_json, last_synced_at, last_used_at, sync_state, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             masked_email = excluded.masked_email,
             last_model = excluded.last_model,
             remaining_credits = excluded.remaining_credits,
             quotas_json = excluded.quotas_json,
             last_synced_at = excluded.last_synced_at,
             last_used_at = excluded.last_used_at,
             sync_state = excluded.sync_state,
             is_active = excluded.is_active`
        ).bind(
          acctRowId,
          targetMember.id,
          room.id,
          accountKey,
          maskedEmail,
          nextLastModel,
          remainingCredits,
          quotasJson,
          now,
          nextLastUsedAt,
          nextSyncState,
          nextIsActive
        ),
      ]);
    }

    // Only record a historical snapshot when quota/credits actually moved (or initial baseline)
    const fracs = extractBucketFractions(nextGroups);
    const lastSnap = await env.DB.prepare(
      `SELECT * FROM usage_snapshots WHERE member_id = ? ORDER BY recorded_at DESC LIMIT 1`
    )
      .bind(targetMember.id)
      .first<SnapshotRow>();

    const operatorHandoff =
      Boolean(claimedOrUsed && lastSnap && lastSnap.operator_name && lastSnap.operator_name !== usedByName);
    const changedSignificantly =
      !lastSnap ||
      operatorHandoff ||
      Math.abs((fracs.gemini5h ?? 1) - (lastSnap.gemini_5h ?? 1)) >= 0.002 ||
      Math.abs((fracs.geminiWeekly ?? 1) - (lastSnap.gemini_weekly ?? 1)) >= 0.002 ||
      Math.abs((fracs.claude5h ?? 1) - (lastSnap.claude_5h ?? 1)) >= 0.002 ||
      Math.abs((fracs.claudeWeekly ?? 1) - (lastSnap.claude_weekly ?? 1)) >= 0.002 ||
      remainingCredits !== lastSnap.remaining_credits;

    if (changedSignificantly && nextGroups.length > 0) {
      await env.DB.prepare(
        `INSERT INTO usage_snapshots
         (member_id, room_id, recorded_at, gemini_5h, gemini_weekly, claude_5h, claude_weekly, remaining_credits, sync_trigger, operator_name, device_key, model_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          targetMember.id,
          room.id,
          now,
          fracs.gemini5h,
          fracs.geminiWeekly,
          fracs.claude5h,
          fracs.claudeWeekly,
          remainingCredits,
          syncTrigger,
          usedByName,
          deviceKey,
          nextLastModel
        )
        .run();
    }

    if (nextGroups.length > 0) {
      await evaluatePushAlerts(
        env,
        room,
        targetMember,
        accountKey,
        maskedEmail,
        prevGroups,
        nextGroups,
        now
      );
    }

    return jsonResponse({
      ok: true,
      syncedAt: now,
      lastUsedAt: nextLastUsedAt,
      syncState: nextSyncState,
      cliAccountMismatch,
      maskedEmail,
      memberId: targetMember.id,
      displayName: targetMember.display_name,
      room: {
        id: room.id,
        name: room.name,
        inviteCode: room.invite_code,
        viewToken: room.view_token,
        dashboardUrl: `${origin}/?room=${encodeURIComponent(room.view_token)}`,
      },
    });
  }

  // GET /api/rooms/view?code=...
  if (path === '/api/rooms/view' && request.method === 'GET') {
    const rawCode = (url.searchParams.get('code') || '').trim();
    const memberToken = extractBearerToken(request);

    let room: RoomRow | null = null;
    let callerMemberId: string | null = null;

    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        callerMemberId = caller.id;
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }

    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE view_token = ? OR UPPER(invite_code) = ?`
      )
        .bind(rawCode, rawCode.toUpperCase())
        .first<RoomRow>();
    }

    if (!room) {
      return jsonResponse({ ok: false, error: 'Room not found. Check your invite code or room link.' }, 404);
    }

    const membersRes = await env.DB.prepare(
      `SELECT * FROM members WHERE room_id = ? ORDER BY created_at ASC`
    )
      .bind(room.id)
      .all<MemberRow>();

    const acctsRes = await env.DB.prepare(
      `SELECT * FROM member_accounts WHERE room_id = ? ORDER BY is_active DESC, last_synced_at DESC`
    )
      .bind(room.id)
      .all<MemberAccountRow>();

    const acctsByMember = new Map<string, MemberAccountRow[]>();
    for (const a of acctsRes.results || []) {
      let list = acctsByMember.get(a.member_id);
      if (!list) {
        list = [];
        acctsByMember.set(a.member_id, list);
      }
      list.push(a);
    }

    const historyCutoff = now - 14 * 86400 * 1000;
    const snapsRes = await env.DB.prepare(
      `SELECT * FROM usage_snapshots WHERE room_id = ? AND recorded_at >= ? ORDER BY recorded_at ASC`
    )
      .bind(room.id, historyCutoff)
      .all<SnapshotRow>();

    const snapsByMember = new Map<string, SnapshotRow[]>();
    for (const s of snapsRes.results || []) {
      let arr = snapsByMember.get(s.member_id);
      if (!arr) {
        arr = [];
        snapsByMember.set(s.member_id, arr);
      }
      arr.push(s);
    }

    const allMemberRows = membersRes.results || [];
    const routedSelfRow = callerMemberId
      ? allMemberRows.find((r) => r.last_device_member_id === callerMemberId)
      : undefined;
    const effectiveSelfMemberId = routedSelfRow ? routedSelfRow.id : callerMemberId;

    // Suppress un-anchored join token-holder placeholder rows once that member has routed to an account card
    const visibleBoardRows = allMemberRows.filter((row) => {
      if (row.sync_state === 'detached') return false;
      if (!row.active_account_key && row.last_synced_at === 0) {
        const rowNameLower = (row.display_name || '').trim().toLowerCase();
        const hasRoutedElsewhere = allMemberRows.some((other) => {
          if (other.id === row.id || !other.active_account_key) return false;
          if (other.last_device_member_id === row.id) return true;
          const sess = parseUsedBy(other.used_by_json);
          return sess.some(
            (s) => s.deviceKey === row.id || (rowNameLower && s.userName.toLowerCase() === rowNameLower)
          );
        });
        if (hasRoutedElsewhere) return false;
      }
      return true;
    });

    const members = visibleBoardRows.map((m) => {
      let rawGroups: QuotaGroup[] = [];
      try {
        const parsed = JSON.parse(m.quotas_json || '{}');
        if (Array.isArray(parsed.groups)) rawGroups = parsed.groups;
      } catch {
        // ignore
      }

      const effectiveGroups = computeEffectiveGroups(rawGroups, now);
      const fracs = extractBucketFractions(effectiveGroups);

      let gemini5hResetSec = 0;
      let geminiWeeklyResetSec = 0;
      let claude5hResetSec = 0;
      let claudeWeeklyResetSec = 0;

      for (const g of effectiveGroups) {
        for (const b of g.buckets) {
          if (b.id === 'gemini-5h') gemini5hResetSec = b.resets_in_seconds || 0;
          if (b.id === 'gemini-weekly') geminiWeeklyResetSec = b.resets_in_seconds || 0;
          if (b.id === '3p-5h') claude5hResetSec = b.resets_in_seconds || 0;
          if (b.id === '3p-weekly') claudeWeeklyResetSec = b.resets_in_seconds || 0;
        }
      }

      const memberSnaps = snapsByMember.get(m.id) || [];
      // Extrema & reset-jump preserving downsampler (up to 240 points per member)
      let sampledSnaps = memberSnaps;
      if (memberSnaps.length > 240) {
        const mustKeep = new Set<number>([0, memberSnaps.length - 1]);
        for (let idx = 1; idx < memberSnaps.length; idx++) {
          const prev = memberSnaps[idx - 1];
          const cur = memberSnaps[idx];
          const g5Jump =
            prev.gemini_5h !== null && cur.gemini_5h !== null && cur.gemini_5h - prev.gemini_5h >= 0.025;
          const gwJump =
            prev.gemini_weekly !== null && cur.gemini_weekly !== null && cur.gemini_weekly - prev.gemini_weekly >= 0.025;
          const c5Jump =
            prev.claude_5h !== null && cur.claude_5h !== null && cur.claude_5h - prev.claude_5h >= 0.025;
          const longGap = cur.recorded_at - prev.recorded_at >= 35 * 60 * 1000;
          if (g5Jump || gwJump || c5Jump || longGap) {
            mustKeep.add(idx - 1);
            mustKeep.add(idx);
          }
        }
        const remainingBudget = Math.max(20, 240 - mustKeep.size);
        const step = Math.max(1, Math.ceil(memberSnaps.length / remainingBudget));
        for (let idx = 0; idx < memberSnaps.length; idx += step) {
          mustKeep.add(idx);
        }
        sampledSnaps = Array.from(mustKeep)
          .sort((a, b) => a - b)
          .map((idx) => memberSnaps[idx]);
      }
      const compactHistory = sampledSnaps.map((s) => ({
        t: s.recorded_at,
        g5: s.gemini_5h !== null ? Math.round(s.gemini_5h * 1000) / 10 : null,
        gw: s.gemini_weekly !== null ? Math.round(s.gemini_weekly * 1000) / 10 : null,
        c5: s.claude_5h !== null ? Math.round(s.claude_5h * 1000) / 10 : null,
        cw: s.claude_weekly !== null ? Math.round(s.claude_weekly * 1000) / 10 : null,
        cr: s.remaining_credits,
      }));

      const burnRate = computeBurnRate(
        memberSnaps,
        fracs.gemini5h,
        fracs.geminiWeekly,
        geminiWeeklyResetSec,
        now
      );

      const rawMemberAccts = acctsByMember.get(m.id) || [];
      const snapLastUsedAt = inferLastUsedFromSnapshots(memberSnaps);
      const labelCounts = new Map<string, number>();
      for (const a of rawMemberAccts) {
        labelCounts.set(a.masked_email, (labelCounts.get(a.masked_email) || 0) + 1);
      }
      const seenLabelIdx = new Map<string, number>();

      const accounts = rawMemberAccts.map((a) => {
        let aRawGroups: QuotaGroup[] = [];
        try {
          const p = JSON.parse(a.quotas_json || '{}');
          if (Array.isArray(p.groups)) aRawGroups = p.groups;
        } catch {}
        const aEffGroups = computeEffectiveGroups(aRawGroups, now);
        const aFracs = extractBucketFractions(aEffGroups);
        let aG5ResetSec = 0;
        let aGwResetSec = 0;
        let aC5ResetSec = 0;
        let aCwResetSec = 0;
        for (const g of aEffGroups) {
          for (const b of g.buckets) {
            if (b.id === 'gemini-5h') aG5ResetSec = b.resets_in_seconds || 0;
            if (b.id === 'gemini-weekly') aGwResetSec = b.resets_in_seconds || 0;
            if (b.id === '3p-5h') aC5ResetSec = b.resets_in_seconds || 0;
            if (b.id === '3p-weekly') aCwResetSec = b.resets_in_seconds || 0;
          }
        }

        let displayEmail = a.masked_email;
        if ((labelCounts.get(a.masked_email) || 0) > 1) {
          const nextIdx = (seenLabelIdx.get(a.masked_email) || 0) + 1;
          seenLabelIdx.set(a.masked_email, nextIdx);
          displayEmail = `${a.masked_email} #${nextIdx}`;
        }

        const acctLastUsedAt = a.last_used_at && a.last_used_at > 0
          ? a.last_used_at
          : (snapLastUsedAt || a.last_synced_at);
        const acctSyncState = a.sync_state || (a.is_active === 1 ? 'active' : 'inactive');
        const acctIsHidden = a.is_hidden === 1;
        const acctIsNoSync =
          acctSyncState === 'inactive' || acctSyncState === 'logged_out' || acctSyncState === 'mismatch';
        const acctIsActive =
          !acctIsNoSync &&
          acctLastUsedAt > 0 &&
          now - acctLastUsedAt < ACTIVE_OPERATOR_WINDOW_MS;
        const acctIsLiveNow =
          acctIsActive && now - acctLastUsedAt < LIVE_PULSE_WINDOW_MS;

        const aUsable = computeUsableGemini5h(
          aFracs.gemini5h,
          aFracs.geminiWeekly,
          room.low_threshold
        );

        return {
          accountKey: a.account_key,
          maskedEmail: displayEmail,
          isActive: acctIsActive,
          isLiveNow: acctIsLiveNow,
          isNoSync: acctIsNoSync,
          isCurrentCli: a.is_active === 1 && !acctIsNoSync,
          syncState: acctSyncState,
          isHidden: acctIsHidden,
          lastModel: a.last_model,
          remainingCredits: a.remaining_credits,
          lastSyncedAt: a.last_synced_at,
          lastUsedAt: acctLastUsedAt,
          groups: aEffGroups,
          summary: {
            gemini5h: aFracs.gemini5h,
            usableGemini5h: aUsable.usableGemini5h,
            isWeeklyCapped: aUsable.isWeeklyCapped,
            geminiWeekly: aFracs.geminiWeekly,
            claude5h: aFracs.claude5h,
            claudeWeekly: aFracs.claudeWeekly,
            gemini5hResetSec: aG5ResetSec,
            geminiWeeklyResetSec: aGwResetSec,
            claude5hResetSec: aC5ResetSec,
            claudeWeeklyResetSec: aCwResetSec,
          },
        };
      });

      const memLastUsedAt =
        m.last_used_at && m.last_used_at > 0
          ? m.last_used_at
          : (snapLastUsedAt || m.last_synced_at);
      const memSyncState = m.sync_state || 'active';
      const memIsNoSync =
        memSyncState === 'inactive' || memSyncState === 'logged_out' || memSyncState === 'mismatch';
      const isCliMismatch =
        memSyncState === 'mismatch' || accounts.some((a) => a.syncState === 'mismatch');
      const memIsHidden = m.is_hidden === 1;
      const visibleAccounts = accounts.filter((a) => !a.isHidden);
      const allAcctsHidden = accounts.length > 0 && visibleAccounts.length === 0;
      const effectiveHidden = memIsHidden || allAcctsHidden;
      const isOnline =
        !effectiveHidden &&
        (accounts.length > 0
          ? visibleAccounts.some((a) => a.isActive)
          : !memIsNoSync && memLastUsedAt > 0 && now - memLastUsedAt < ACTIVE_OPERATOR_WINDOW_MS);
      const isLiveNow =
        !effectiveHidden &&
        (accounts.length > 0
          ? visibleAccounts.some((a) => a.isLiveNow)
          : isOnline && now - memLastUsedAt < LIVE_PULSE_WINDOW_MS);

      const sessions = parseUsedBy(m.used_by_json);
      const sessionsAscForLedger = [...sessions].sort(
        (a, b) => (a.lastActiveAt || 0) - (b.lastActiveAt || 0)
      );
      const activeUserSet = new Set<string>();
      if (!memIsNoSync) {
        for (const s of sessions) {
          if (s.isSignedIn && s.lastActiveAt > 0 && now - s.lastActiveAt < ACTIVE_OPERATOR_WINDOW_MS) {
            activeUserSet.add(s.userName);
          }
        }
      }
      const activeUsers = Array.from(activeUserSet);
      const sortedByRecent = [...sessions].sort((a, b) => b.lastActiveAt - a.lastActiveAt);
      const lastUser = sortedByRecent[0]
        ? { name: sortedByRecent[0].userName, at: sortedByRecent[0].lastActiveAt || memLastUsedAt }
        : null;

      // Build Per-Account Current-Weekly-Cycle Cook Ledger + Last-Cook vs Checked(0%) detector
      const hasSynced = m.last_synced_at > 0;
      const mUsable = computeUsableGemini5h(
        fracs.gemini5h,
        fracs.geminiWeekly,
        room.low_threshold
      );
      const cycleUsedGwPct =
        hasSynced && fracs.geminiWeekly !== null
          ? Math.max(0, Math.round((1 - fracs.geminiWeekly) * 1000) / 10)
          : 0;
      const cycleUsedCwPct =
        hasSynced && fracs.claudeWeekly !== null
          ? Math.max(0, Math.round((1 - fracs.claudeWeekly) * 1000) / 10)
          : 0;

      let cycleStartAt =
        geminiWeeklyResetSec > 0
          ? now + geminiWeeklyResetSec * 1000 - 7 * 86400 * 1000 - 20 * 60 * 1000
          : now - 7 * 86400 * 1000;
      for (let idx = 1; idx < memberSnaps.length; idx++) {
        const prev = memberSnaps[idx - 1];
        const cur = memberSnaps[idx];
        if (
          prev.gemini_weekly !== null &&
          cur.gemini_weekly !== null &&
          cur.gemini_weekly - prev.gemini_weekly >= 0.15
        ) {
          cycleStartAt = Math.max(cycleStartAt, cur.recorded_at - 1000);
        }
      }

      let lastCook: { name: string; at: number; g5Pct: number; gwPct: number; model: string } | null =
        null;
      const cycleOpMap = new Map<
        string,
        {
          name: string;
          gwPct: number;
          g5Pct: number;
          cwPct: number;
          bursts: number;
          lastAt: number;
          taggedGwPct: number;
        }
      >();

      for (let idx = 1; idx < memberSnaps.length; idx++) {
        const prev = memberSnaps[idx - 1];
        const curr = memberSnaps[idx];
        const g5Drop =
          prev.gemini_5h !== null && curr.gemini_5h !== null && prev.gemini_5h - curr.gemini_5h > 0.0005
            ? Math.round((prev.gemini_5h - curr.gemini_5h) * 1000) / 10
            : 0;
        const gwDrop =
          prev.gemini_weekly !== null &&
          curr.gemini_weekly !== null &&
          prev.gemini_weekly - curr.gemini_weekly > 0.0005
            ? Math.round((prev.gemini_weekly - curr.gemini_weekly) * 1000) / 10
            : 0;
        const c5Drop =
          prev.claude_5h !== null && curr.claude_5h !== null && prev.claude_5h - curr.claude_5h > 0.0005
            ? Math.round((prev.claude_5h - curr.claude_5h) * 1000) / 10
            : 0;
        const cwDrop =
          prev.claude_weekly !== null &&
          curr.claude_weekly !== null &&
          prev.claude_weekly - curr.claude_weekly > 0.0005
            ? Math.round((prev.claude_weekly - curr.claude_weekly) * 1000) / 10
            : 0;
        const crDrop =
          prev.remaining_credits > curr.remaining_credits
            ? prev.remaining_credits - curr.remaining_credits
            : 0;

        if (g5Drop > 0 || gwDrop > 0 || c5Drop > 0 || cwDrop > 0 || crDrop > 0) {
          const opName = resolveSnapshotOperator(curr, sessionsAscForLedger, m.display_name);
          const modName = (curr.model_name && curr.model_name.trim()) || m.last_model || 'Gemini';
          lastCook = {
            name: opName,
            at: curr.recorded_at,
            g5Pct: g5Drop,
            gwPct: gwDrop,
            model: modName,
          };

          if (curr.recorded_at >= cycleStartAt) {
            const existing = cycleOpMap.get(opName) || {
              name: opName,
              gwPct: 0,
              g5Pct: 0,
              cwPct: 0,
              bursts: 0,
              lastAt: 0,
              taggedGwPct: 0,
            };
            existing.gwPct = Math.round((existing.gwPct + gwDrop) * 10) / 10;
            existing.g5Pct = Math.round((existing.g5Pct + g5Drop) * 10) / 10;
            existing.cwPct = Math.round((existing.cwPct + cwDrop) * 10) / 10;
            existing.bursts += 1;
            existing.lastAt = Math.max(existing.lastAt, curr.recorded_at);
            cycleOpMap.set(opName, existing);
          }
        }
      }

      let trackedGwSum = 0;
      let trackedCwSum = 0;
      for (const v of cycleOpMap.values()) {
        trackedGwSum += v.gwPct;
        trackedCwSum += v.cwPct;
      }
      const rawPreSyncGwPct =
        cycleUsedGwPct >= 0.4
          ? Math.max(0, Math.round((cycleUsedGwPct - trackedGwSum) * 10) / 10)
          : 0;
      const rawPreSyncCwPct =
        cycleUsedCwPct >= 0.4
          ? Math.max(0, Math.round((cycleUsedCwPct - trackedCwSum) * 10) / 10)
          : 0;

      const preSyncCook = (m.pre_sync_cook || '').trim();
      let untrackedGwPct = rawPreSyncGwPct;
      if (preSyncCook && rawPreSyncGwPct > 0) {
        const targetEntry = cycleOpMap.get(preSyncCook) || {
          name: preSyncCook,
          gwPct: 0,
          g5Pct: 0,
          cwPct: 0,
          bursts: 0,
          lastAt: memberSnaps[0]?.recorded_at || m.last_synced_at || 0,
          taggedGwPct: 0,
        };
        targetEntry.gwPct = Math.round((targetEntry.gwPct + rawPreSyncGwPct) * 10) / 10;
        targetEntry.cwPct = Math.round((targetEntry.cwPct + rawPreSyncCwPct) * 10) / 10;
        targetEntry.taggedGwPct = rawPreSyncGwPct;
        cycleOpMap.set(preSyncCook, targetEntry);
        untrackedGwPct = 0;
      }

      const cycleCooks = Array.from(cycleOpMap.values()).sort(
        (a, b) => b.gwPct - a.gwPct || b.g5Pct - a.g5Pct || b.lastAt - a.lastAt
      );

      const lastTouchWasCheckOnly = Boolean(
        hasSynced &&
          !isOnline &&
          lastUser &&
          (!lastCook ||
            (lastUser.at - lastCook.at > 20 * 60 * 1000 && lastCook.name !== lastUser.name) ||
            lastUser.at - lastCook.at > 45 * 60 * 1000)
      );

      const firstCycleSnap =
        memberSnaps.find((s) => s.recorded_at >= cycleStartAt) || memberSnaps[0] || null;

      return {
        id: m.id,
        isSelf: m.id === effectiveSelfMemberId,
        displayName: m.display_name,
        avatarColor: m.avatar_color,
        maskedEmail: m.masked_email || (accounts[0]?.maskedEmail ?? ''),
        activeAccountKey: m.active_account_key || (accounts[0]?.accountKey ?? ''),
        lastModel: m.last_model,
        remainingCredits: m.remaining_credits,
        lastSyncedAt: m.last_synced_at,
        lastUsedAt: memLastUsedAt,
        syncState: memSyncState,
        isNoSync: memIsNoSync,
        isCliMismatch,
        cliMismatchBy: isCliMismatch ? (lastUser?.name || '') : '',
        isHidden: memIsHidden,
        effectiveHidden,
        planOverride: m.plan_override || '',
        preSyncCook,
        activeUsers,
        userCollision: activeUsers.length >= 2,
        lastUser,
        lastCook,
        lastTouchWasCheckOnly,
        cookLedger: {
          cycleUsedGwPct,
          cycleUsedCwPct,
          trackedGwPct: Math.round(trackedGwSum * 10) / 10,
          rawPreSyncGwPct,
          rawPreSyncCwPct,
          untrackedGwPct,
          preSyncCook,
          firstCycleAt: firstCycleSnap ? firstCycleSnap.recorded_at : m.last_synced_at,
          cooks: cycleCooks,
        },
        hasSynced,
        isOnline,
        isLiveNow,
        groups: effectiveGroups,
        accounts,
        summary: {
          gemini5h: fracs.gemini5h,
          usableGemini5h: mUsable.usableGemini5h,
          isWeeklyCapped: mUsable.isWeeklyCapped,
          geminiWeekly: fracs.geminiWeekly,
          claude5h: fracs.claude5h,
          claudeWeekly: fracs.claudeWeekly,
          gemini5hResetSec,
          geminiWeeklyResetSec,
          claude5hResetSec,
          claudeWeeklyResetSec,
        },
        burnRate,
        history: compactHistory,
      };
    });

    // Run Shared vs Independent Pool Fingerprinting & Per-Member Burn Attribution (excluding hidden accounts from active room total)
    const poolInputs: PoolEntityInput[] = [];
    for (const m of members) {
      if (m.isHidden) continue;
      if (m.accounts && m.accounts.length > 0) {
        for (const a of m.accounts) {
          if (a.isHidden) continue;
          poolInputs.push({
            entityId: `${m.id}:${a.accountKey}`,
            memberId: m.id,
            displayName: m.displayName,
            maskedEmail: a.maskedEmail,
            hasSynced: m.hasSynced,
            lastSyncedAt: a.lastUsedAt || a.lastSyncedAt,
            remainingCredits: a.remainingCredits,
            groups: a.groups,
          });
        }
      } else {
        poolInputs.push({
          entityId: `${m.id}:primary`,
          memberId: m.id,
          displayName: m.displayName,
          maskedEmail: m.maskedEmail || '',
          hasSynced: m.hasSynced,
          lastSyncedAt: m.lastUsedAt || m.lastSyncedAt,
          remainingCredits: m.remainingCredits,
          groups: m.groups,
        });
      }
    }

    const poolRes = analyzeRoomPools(poolInputs, snapsRes.results || []);
    const enrichedMembers = members.map((m) => {
      const validOverride =
        m.planOverride === 'Ultra' || m.planOverride === 'Pro' || m.planOverride === 'Free'
          ? m.planOverride
          : null;
      const applyOverride = (p: any) => (p && validOverride ? { ...p, planTier: validOverride } : p);
      const enrichedAccounts = (m.accounts || []).map((a) => ({
        ...a,
        pool: applyOverride(poolRes.byEntityId.get(`${m.id}:${a.accountKey}`) || null),
      }));
      const primaryKey =
        m.accounts && m.accounts.length > 0
          ? `${m.id}:${m.activeAccountKey || m.accounts[0].accountKey}`
          : `${m.id}:primary`;
      return {
        ...m,
        accounts: enrichedAccounts,
        pool: applyOverride(poolRes.byEntityId.get(primaryKey)) || enrichedAccounts[0]?.pool || null,
      };
    });

    // Build Cross-Account Per-Operator Burn Attribution + Historical Backfill
    const opNames: string[] = [];
    const opIdxMap = new Map<string, number>();
    const getOpIdx = (name: string): number => {
      const clean = (name || 'Unknown').trim() || 'Unknown';
      let idx = opIdxMap.get(clean);
      if (idx === undefined) {
        idx = opNames.length;
        opNames.push(clean);
        opIdxMap.set(clean, idx);
      }
      return idx;
    };

    const acctLabels: string[] = [];
    const acctIdxMap = new Map<string, number>();
    const getAcctIdx = (id: string, label: string): number => {
      let idx = acctIdxMap.get(id);
      if (idx === undefined) {
        idx = acctLabels.length;
        acctLabels.push(label);
        acctIdxMap.set(id, idx);
      }
      return idx;
    };

    const modelNames: string[] = [];
    const modelIdxMap = new Map<string, number>();
    const getModelIdx = (mod: string): number => {
      const clean = (mod || '').trim() || 'Gemini';
      let idx = modelIdxMap.get(clean);
      if (idx === undefined) {
        idx = modelNames.length;
        modelNames.push(clean);
        modelIdxMap.set(clean, idx);
      }
      return idx;
    };

    const opLiveMap = new Map<
      string,
      {
        name: string;
        isOnline: boolean;
        isLiveNow: boolean;
        currentAccounts: string[];
        lastAccount: string;
        lastActiveAt: number;
      }
    >();

    // Seed operator roster & live presence from all visible cards' used_by sessions
    const rowById = new Map<string, MemberRow>();
    for (const r of visibleBoardRows) rowById.set(r.id, r);

    for (const em of enrichedMembers) {
      if (em.effectiveHidden || !em.hasSynced) continue;
      getAcctIdx(em.id, em.displayName);
      const rawRow = rowById.get(em.id);
      const sessList = parseUsedBy(rawRow?.used_by_json);
      for (const s of sessList) {
        getOpIdx(s.userName);
        const cur = opLiveMap.get(s.userName) || {
          name: s.userName,
          isOnline: false,
          isLiveNow: false,
          currentAccounts: [],
          lastAccount: em.displayName,
          lastActiveAt: 0,
        };
        const activeHere =
          !em.isNoSync &&
          s.isSignedIn &&
          s.lastActiveAt > 0 &&
          now - s.lastActiveAt < ACTIVE_OPERATOR_WINDOW_MS;
        if (activeHere) {
          cur.isOnline = true;
          if (now - s.lastActiveAt < LIVE_PULSE_WINDOW_MS) cur.isLiveNow = true;
          if (!cur.currentAccounts.includes(em.displayName)) {
            cur.currentAccounts.push(em.displayName);
          }
        }
        if ((s.lastActiveAt || 0) >= cur.lastActiveAt) {
          cur.lastActiveAt = s.lastActiveAt || em.lastUsedAt || 0;
          cur.lastAccount = em.displayName;
        }
        opLiveMap.set(s.userName, cur);
      }
    }

    // Extract lossless positive burn events [t, opIdx, acctIdx, modIdx, g5Pct, gwPct, c5Pct, cwPct, crSpent]
    const burnEvents: Array<[number, number, number, number, number, number, number, number, number]> = [];
    const checkIns: Array<{
      t: number;
      operator: string;
      account: string;
      preSyncGwPct: number;
      preSyncCook: string;
    }> = [];

    for (const em of enrichedMembers) {
      if (em.effectiveHidden || !em.hasSynced) continue;
      const rawRow = rowById.get(em.id);
      const snaps = snapsByMember.get(em.id) || [];
      const acctIdx = getAcctIdx(em.id, em.displayName);

      if (em.lastTouchWasCheckOnly && em.lastUser) {
        checkIns.push({
          t: em.lastUser.at || em.lastSyncedAt,
          operator: em.lastUser.name,
          account: em.displayName,
          preSyncGwPct: em.cookLedger?.rawPreSyncGwPct || 0,
          preSyncCook: em.preSyncCook || '',
        });
      }

      if (em.preSyncCook && em.cookLedger && em.cookLedger.rawPreSyncGwPct > 0) {
        const taggedOpIdx = getOpIdx(em.preSyncCook);
        const taggedModIdx = getModelIdx('Pre-sync (Tagged)');
        burnEvents.push([
          em.cookLedger.firstCycleAt || em.lastSyncedAt,
          taggedOpIdx,
          acctIdx,
          taggedModIdx,
          0,
          em.cookLedger.rawPreSyncGwPct,
          0,
          em.cookLedger.rawPreSyncCwPct || 0,
          0,
        ]);
        if (!opLiveMap.has(em.preSyncCook)) {
          opLiveMap.set(em.preSyncCook, {
            name: em.preSyncCook,
            isOnline: false,
            isLiveNow: false,
            currentAccounts: [],
            lastAccount: em.displayName,
            lastActiveAt: em.cookLedger.firstCycleAt || 0,
          });
        }
      }

      if (snaps.length < 2) continue;

      const sessionsAsc = parseUsedBy(rawRow?.used_by_json).sort(
        (a, b) => (a.lastActiveAt || 0) - (b.lastActiveAt || 0)
      );

      for (let i = 1; i < snaps.length; i++) {
        const prev = snaps[i - 1];
        const curr = snaps[i];
        const g5 =
          prev.gemini_5h !== null && curr.gemini_5h !== null && prev.gemini_5h - curr.gemini_5h > 0.0005
            ? Math.round((prev.gemini_5h - curr.gemini_5h) * 1000) / 10
            : 0;
        const gw =
          prev.gemini_weekly !== null && curr.gemini_weekly !== null && prev.gemini_weekly - curr.gemini_weekly > 0.0005
            ? Math.round((prev.gemini_weekly - curr.gemini_weekly) * 1000) / 10
            : 0;
        const c5 =
          prev.claude_5h !== null && curr.claude_5h !== null && prev.claude_5h - curr.claude_5h > 0.0005
            ? Math.round((prev.claude_5h - curr.claude_5h) * 1000) / 10
            : 0;
        const cw =
          prev.claude_weekly !== null && curr.claude_weekly !== null && prev.claude_weekly - curr.claude_weekly > 0.0005
            ? Math.round((prev.claude_weekly - curr.claude_weekly) * 1000) / 10
            : 0;
        const cr =
          prev.remaining_credits > curr.remaining_credits
            ? prev.remaining_credits - curr.remaining_credits
            : 0;

        if (g5 > 0 || gw > 0 || c5 > 0 || cw > 0 || cr > 0) {
          const opName = resolveSnapshotOperator(curr, sessionsAsc, em.displayName);
          const modName = (curr.model_name && curr.model_name.trim()) || em.lastModel || 'Gemini';
          const oIdx = getOpIdx(opName);
          const mIdx = getModelIdx(modName);
          burnEvents.push([curr.recorded_at, oIdx, acctIdx, mIdx, g5, gw, c5, cw, cr]);

          if (!opLiveMap.has(opName)) {
            opLiveMap.set(opName, {
              name: opName,
              isOnline: false,
              isLiveNow: false,
              currentAccounts: [],
              lastAccount: em.displayName,
              lastActiveAt: curr.recorded_at,
            });
          }
        }
      }
    }
    burnEvents.sort((a, b) => a[0] - b[0]);
    checkIns.sort((a, b) => b.t - a.t);

    const operatorTelemetry = {
      operators: opNames,
      accounts: acctLabels,
      models: modelNames,
      roster: opNames.map(
        (n) =>
          opLiveMap.get(n) || {
            name: n,
            isOnline: false,
            isLiveNow: false,
            currentAccounts: [],
            lastAccount: '',
            lastActiveAt: 0,
          }
      ),
      checkIns,
      // Compact tuple format: [timestamp, opIdx, acctIdx, modelIdx, g5BurnPct, gwBurnPct, c5BurnPct, cwBurnPct, creditsSpent]
      events: burnEvents,
    };

    return jsonResponse({
      ok: true,
      serverTime: now,
      poolSummary: {
        distinctPoolCount: poolRes.distinctPoolCount,
        sharedPoolCount: poolRes.sharedPoolCount,
        weeklyCappedPoolCount: poolRes.weeklyCappedPoolCount,
        deduplicatedGemini5hTotalPct: poolRes.deduplicatedGemini5hTotalPct,
        deduplicatedUsableGemini5hTotalPct: poolRes.deduplicatedUsableGemini5hTotalPct,
        deduplicatedGeminiWeeklyAvgPct: poolRes.deduplicatedGeminiWeeklyAvgPct,
      },
      operatorTelemetry,
      room: {
        id: room.id,
        name: room.name,
        inviteCode: room.invite_code,
        viewToken: room.view_token,
        dashboardUrl: `${origin}/?room=${encodeURIComponent(room.view_token)}`,
        lowThreshold: room.low_threshold,
        hasDiscordWebhook: Boolean(room.discord_webhook_url),
        hasTelegramAlert: Boolean(room.telegram_bot_token && room.telegram_chat_id),
        telegramChatId: room.telegram_chat_id || '',
        createdAt: room.created_at,
      },
      callerMemberId,
      members: enrichedMembers,
    });
  }

  // POST /api/rooms/settings
  if (path === '/api/rooms/settings' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const memberToken = extractBearerToken(request, body);
    const rawCode = String(body.code || body.inviteCode || '').trim();

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }

    if (!room) {
      return jsonResponse({ ok: false, error: 'Unauthorized or room not found.' }, 404);
    }

    const nextName =
      typeof body.roomName === 'string' && body.roomName.trim()
        ? body.roomName.trim().slice(0, 60)
        : room.name;
    const nextThreshold =
      typeof body.lowThreshold === 'number' && !isNaN(body.lowThreshold)
        ? Math.max(0.05, Math.min(0.5, body.lowThreshold))
        : room.low_threshold;

    const nextDiscord =
      typeof body.discordWebhookUrl === 'string'
        ? body.discordWebhookUrl.trim().slice(0, 300)
        : room.discord_webhook_url;
    const nextTgToken =
      typeof body.telegramBotToken === 'string'
        ? body.telegramBotToken === '__KEEP__'
          ? room.telegram_bot_token
          : body.telegramBotToken.trim().slice(0, 140)
        : room.telegram_bot_token;
    const nextTgChat =
      typeof body.telegramChatId === 'string'
        ? body.telegramChatId.trim().slice(0, 80)
        : room.telegram_chat_id;

    await env.DB.prepare(
      `UPDATE rooms
       SET name = ?, low_threshold = ?, discord_webhook_url = ?, telegram_bot_token = ?, telegram_chat_id = ?
       WHERE id = ?`
    )
      .bind(nextName, nextThreshold, nextDiscord, nextTgToken, nextTgChat, room.id)
      .run();

    const updatedRoom: RoomRow = {
      ...room,
      name: nextName,
      low_threshold: nextThreshold,
      discord_webhook_url: nextDiscord,
      telegram_bot_token: nextTgToken,
      telegram_chat_id: nextTgChat,
    };

    let testDelivery = undefined;
    if (body.testAlert) {
      testDelivery = await dispatchRoomAlert(
        updatedRoom,
        '✅ Antigravity Quota Radar Connected!',
        `Webhook alerts are active for "${updatedRoom.name}". You'll get notified when any member's quota drops below ${Math.round(nextThreshold * 100)}% or resets back to 100%.`
      );
    }

    return jsonResponse({
      ok: true,
      testDelivery,
      room: {
        name: updatedRoom.name,
        lowThreshold: updatedRoom.low_threshold,
        hasDiscordWebhook: Boolean(updatedRoom.discord_webhook_url),
        hasTelegramAlert: Boolean(updatedRoom.telegram_bot_token && updatedRoom.telegram_chat_id),
        telegramChatId: updatedRoom.telegram_chat_id,
      },
    });
  }

  // POST /api/members/profile
  if (path === '/api/members/profile' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const memberToken = extractBearerToken(request, body);
    if (!memberToken) return jsonResponse({ ok: false, error: 'Missing memberToken.' }, 401);

    const tokenHash = await sha256Hex(memberToken);
    const member = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
      .bind(tokenHash)
      .first<MemberRow>();
    if (!member) return jsonResponse({ ok: false, error: 'Invalid memberToken.' }, 401);

    const nextName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 40)
        : member.display_name;
    const nextColor = body.avatarColor ? pickColor(body.avatarColor) : member.avatar_color;

    await env.DB.prepare(`UPDATE members SET display_name = ?, avatar_color = ? WHERE id = ?`)
      .bind(nextName, nextColor, member.id)
      .run();

    return jsonResponse({ ok: true, displayName: nextName, avatarColor: nextColor });
  }

  // DELETE /api/rooms/member
  if (path === '/api/rooms/member' && request.method === 'DELETE') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    if (!rawCode || !targetMemberId) {
      return jsonResponse({ ok: false, error: 'Missing code or memberId.' }, 400);
    }

    const room = await env.DB.prepare(
      `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
    )
      .bind(rawCode.toUpperCase(), rawCode)
      .first<RoomRow>();
    if (!room) return jsonResponse({ ok: false, error: 'Room not found.' }, 404);

    const targetRow = await env.DB.prepare(`SELECT * FROM members WHERE id = ? AND room_id = ?`)
      .bind(targetMemberId, room.id)
      .first<MemberRow>();

    if (targetRow && !String(targetRow.member_token_hash || '').startsWith('acctcard_')) {
      // Preserve real device auth token row as a detached invisible token-holder so the member's plugin never breaks
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM member_accounts WHERE member_id = ? AND room_id = ?`).bind(
          targetMemberId,
          room.id
        ),
        env.DB.prepare(`DELETE FROM usage_snapshots WHERE member_id = ? AND room_id = ?`).bind(
          targetMemberId,
          room.id
        ),
        env.DB.prepare(
          `UPDATE members
           SET active_account_key = '', masked_email = '', quotas_json = '{}', last_synced_at = 0, last_used_at = 0, sync_state = 'detached', used_by_json = '[]'
           WHERE id = ? AND room_id = ?`
        ).bind(targetMemberId, room.id),
      ]);
    } else {
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM member_accounts WHERE member_id = ? AND room_id = ?`).bind(
          targetMemberId,
          room.id
        ),
        env.DB.prepare(`DELETE FROM usage_snapshots WHERE member_id = ? AND room_id = ?`).bind(
          targetMemberId,
          room.id
        ),
        env.DB.prepare(`DELETE FROM members WHERE id = ? AND room_id = ?`).bind(targetMemberId, room.id),
      ]);
    }

    return jsonResponse({ ok: true });
  }

  // DELETE /api/rooms/account (remove an old/unused switched account tab)
  if (path === '/api/rooms/account' && request.method === 'DELETE') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    const targetAccountKey = String(body.accountKey || '').trim();
    const memberToken = extractBearerToken(request, body);

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }
    if (!room || !targetMemberId || !targetAccountKey) {
      return jsonResponse({ ok: false, error: 'Missing room, memberId, or accountKey.' }, 400);
    }

    await env.DB.prepare(
      `DELETE FROM member_accounts WHERE room_id = ? AND member_id = ? AND account_key = ?`
    )
      .bind(room.id, targetMemberId, targetAccountKey)
      .run();

    return jsonResponse({ ok: true });
  }

  // POST /api/rooms/visibility (toggle room-wide hide/unhide on an account or member card)
  if (path === '/api/rooms/visibility' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    const targetAccountKey = typeof body.accountKey === 'string' ? body.accountKey.trim() : '';
    const hiddenFlag = body.hidden ? 1 : 0;
    const memberToken = extractBearerToken(request, body);

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }
    if (!room || !targetMemberId) {
      return jsonResponse({ ok: false, error: 'Missing room or memberId.' }, 400);
    }

    if (targetAccountKey && targetAccountKey !== 'primary') {
      await env.DB.prepare(
        `UPDATE member_accounts SET is_hidden = ? WHERE room_id = ? AND member_id = ? AND account_key = ?`
      )
        .bind(hiddenFlag, room.id, targetMemberId, targetAccountKey)
        .run();
      if (!hiddenFlag) {
        // Unhiding a child account also unhides the parent member card if it was hidden
        await env.DB.prepare(`UPDATE members SET is_hidden = 0 WHERE room_id = ? AND id = ?`)
          .bind(room.id, targetMemberId)
          .run();
      }
    } else {
      await env.DB.prepare(`UPDATE members SET is_hidden = ? WHERE room_id = ? AND id = ?`)
        .bind(hiddenFlag, room.id, targetMemberId)
        .run();
      if (!hiddenFlag) {
        // Unhiding a member card whose accounts were all hidden also unhides its accounts
        await env.DB.prepare(
          `UPDATE member_accounts SET is_hidden = 0 WHERE room_id = ? AND member_id = ?`
        )
          .bind(room.id, targetMemberId)
          .run();
      }
    }

    return jsonResponse({ ok: true, hidden: Boolean(hiddenFlag) });
  }

  // POST /api/rooms/rename (rename any account card title in the room)
  if (path === '/api/rooms/rename' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    const nextName = String(body.displayName || '').trim().slice(0, 40);
    const memberToken = extractBearerToken(request, body);

    if (!targetMemberId || !nextName) {
      return jsonResponse({ ok: false, error: 'Missing memberId or displayName.' }, 400);
    }

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }
    if (!room) {
      return jsonResponse({ ok: false, error: 'Unauthorized or room not found.' }, 404);
    }

    await env.DB.prepare(`UPDATE members SET display_name = ? WHERE room_id = ? AND id = ?`)
      .bind(nextName, room.id, targetMemberId)
      .run();

    return jsonResponse({ ok: true, memberId: targetMemberId, displayName: nextName });
  }

  // POST /api/rooms/plan (set exact plan badge override: '' = Auto, 'Ultra', 'Pro', 'Free')
  if (path === '/api/rooms/plan' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    const rawPlan = String(body.planOverride ?? '').trim();
    const allowed = new Set(['', 'Ultra', 'Pro', 'Free']);
    const nextPlan = allowed.has(rawPlan) ? rawPlan : '';
    const memberToken = extractBearerToken(request, body);

    if (!targetMemberId) {
      return jsonResponse({ ok: false, error: 'Missing memberId.' }, 400);
    }

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }
    if (!room) {
      return jsonResponse({ ok: false, error: 'Unauthorized or room not found.' }, 404);
    }

    await env.DB.prepare(`UPDATE members SET plan_override = ? WHERE room_id = ? AND id = ?`)
      .bind(nextPlan, room.id, targetMemberId)
      .run();

    return jsonResponse({ ok: true, memberId: targetMemberId, planOverride: nextPlan });
  }

  // POST /api/rooms/pre-sync-cook (tag or clear who cooked an account's pre-sync weekly deficit)
  if (path === '/api/rooms/pre-sync-cook' && request.method === 'POST') {
    const body: any = await request.json().catch(() => ({}));
    const rawCode = String(body.code || body.inviteCode || '').trim();
    const targetMemberId = String(body.memberId || '').trim();
    const nextCook = String(body.cookName ?? '')
      .trim()
      .replace(/[<>]/g, '')
      .slice(0, 40);
    const memberToken = extractBearerToken(request, body);

    if (!targetMemberId) {
      return jsonResponse({ ok: false, error: 'Missing memberId.' }, 400);
    }

    let room: RoomRow | null = null;
    if (memberToken) {
      const tokenHash = await sha256Hex(memberToken);
      const caller = await env.DB.prepare(`SELECT * FROM members WHERE member_token_hash = ?`)
        .bind(tokenHash)
        .first<MemberRow>();
      if (caller) {
        room = await env.DB.prepare(`SELECT * FROM rooms WHERE id = ?`)
          .bind(caller.room_id)
          .first<RoomRow>();
      }
    }
    if (!room && rawCode) {
      room = await env.DB.prepare(
        `SELECT * FROM rooms WHERE UPPER(invite_code) = ? OR view_token = ?`
      )
        .bind(rawCode.toUpperCase(), rawCode)
        .first<RoomRow>();
    }
    if (!room) {
      return jsonResponse({ ok: false, error: 'Unauthorized or room not found.' }, 404);
    }

    await env.DB.prepare(`UPDATE members SET pre_sync_cook = ? WHERE room_id = ? AND id = ?`)
      .bind(nextCook, room.id, targetMemberId)
      .run();

    return jsonResponse({ ok: true, memberId: targetMemberId, preSyncCook: nextCook });
  }

  return jsonResponse({ ok: false, error: `Unknown endpoint: ${path}` }, 404);
}
