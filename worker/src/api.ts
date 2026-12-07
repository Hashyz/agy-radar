import { dispatchRoomAlert, evaluatePushAlerts } from './alerts';
import { analyzeRoomPools, PoolEntityInput } from './pools';
import {
  Env,
  MemberAccountRow,
  MemberRow,
  QuotaBucket,
  QuotaGroup,
  RoomRow,
  SnapshotRow,
} from './types';

let schemaInitialized = false;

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
      is_active INTEGER NOT NULL DEFAULT 1,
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
  // Auto-migrate existing D1 members table if created before multi-account support
  await db.prepare(`ALTER TABLE members ADD COLUMN masked_email TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE members ADD COLUMN active_account_key TEXT NOT NULL DEFAULT ''`).run().catch(() => {});
  await db.prepare(`ALTER TABLE usage_snapshots ADD COLUMN sync_trigger TEXT NOT NULL DEFAULT 'prompt'`).run().catch(() => {});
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

    const rawMaskedEmail =
      typeof body.maskedEmail === 'string'
        ? body.maskedEmail.trim().replace(/[^a-zA-Z0-9._*+-]/g, '').slice(0, 24)
        : '';
    const rawAccountKey =
      typeof body.accountKey === 'string'
        ? body.accountKey.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
        : '';

    const maskedEmail = rawMaskedEmail || member.masked_email || '';
    const accountKey = rawAccountKey || member.active_account_key || '';

    let prevGroups: QuotaGroup[] = [];
    if (accountKey) {
      const prevAcct = await env.DB.prepare(`SELECT quotas_json FROM member_accounts WHERE id = ?`)
        .bind(`${member.id}:${accountKey}`)
        .first<{ quotas_json: string }>();
      if (prevAcct?.quotas_json) {
        try {
          const parsedPrev = JSON.parse(prevAcct.quotas_json);
          if (Array.isArray(parsedPrev.groups)) prevGroups = parsedPrev.groups;
        } catch {}
      }
    } else {
      try {
        const parsedPrev = JSON.parse(member.quotas_json || '{}');
        if (Array.isArray(parsedPrev.groups)) prevGroups = parsedPrev.groups;
      } catch {}
    }

    const groups = sanitizeGroups(body.groups);
    const nextGroups = groups.length > 0 ? groups : prevGroups;
    const lastModel =
      typeof body.lastModel === 'string' && body.lastModel.trim()
        ? body.lastModel.trim().slice(0, 80)
        : member.last_model;
    const remainingCredits =
      typeof body.remainingCredits === 'number' && !isNaN(body.remainingCredits)
        ? Math.max(0, Math.round(body.remainingCredits))
        : member.remaining_credits;

    const quotasJson = JSON.stringify({ groups: nextGroups });

    await env.DB.prepare(
      `UPDATE members
       SET last_model = ?, masked_email = ?, active_account_key = ?, remaining_credits = ?, quotas_json = ?, last_synced_at = ?
       WHERE id = ?`
    )
      .bind(lastModel, maskedEmail, accountKey, remainingCredits, quotasJson, now, member.id)
      .run();

    if (accountKey && maskedEmail && nextGroups.length > 0) {
      const acctRowId = `${member.id}:${accountKey}`;
      await env.DB.batch([
        env.DB.prepare(`UPDATE member_accounts SET is_active = 0 WHERE member_id = ?`).bind(member.id),
        env.DB.prepare(
          `INSERT INTO member_accounts
           (id, member_id, room_id, account_key, masked_email, last_model, remaining_credits, quotas_json, last_synced_at, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET
             masked_email = excluded.masked_email,
             last_model = CASE WHEN excluded.last_model != '' THEN excluded.last_model ELSE member_accounts.last_model END,
             remaining_credits = excluded.remaining_credits,
             quotas_json = excluded.quotas_json,
             last_synced_at = excluded.last_synced_at,
             is_active = 1`
        ).bind(
          acctRowId,
          member.id,
          room.id,
          accountKey,
          maskedEmail,
          lastModel,
          remainingCredits,
          quotasJson,
          now
        ),
      ]);
    }

    // Decide whether to record a historical snapshot (max every 10 mins OR >= 1% change OR credit change)
    const fracs = extractBucketFractions(nextGroups);
    const lastSnap = await env.DB.prepare(
      `SELECT * FROM usage_snapshots WHERE member_id = ? ORDER BY recorded_at DESC LIMIT 1`
    )
      .bind(member.id)
      .first<SnapshotRow>();

    const changedSignificantly =
      !lastSnap ||
      now - lastSnap.recorded_at >= 10 * 60 * 1000 ||
      Math.abs((fracs.gemini5h ?? 1) - (lastSnap.gemini_5h ?? 1)) >= 0.01 ||
      Math.abs((fracs.geminiWeekly ?? 1) - (lastSnap.gemini_weekly ?? 1)) >= 0.01 ||
      Math.abs((fracs.claude5h ?? 1) - (lastSnap.claude_5h ?? 1)) >= 0.01 ||
      Math.abs((fracs.claudeWeekly ?? 1) - (lastSnap.claude_weekly ?? 1)) >= 0.01 ||
      remainingCredits !== lastSnap.remaining_credits;

    const syncTrigger = body.trigger === 'poll' ? 'poll' : 'prompt';

    if (changedSignificantly && nextGroups.length > 0) {
      await env.DB.prepare(
        `INSERT INTO usage_snapshots
         (member_id, room_id, recorded_at, gemini_5h, gemini_weekly, claude_5h, claude_weekly, remaining_credits, sync_trigger)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          member.id,
          room.id,
          now,
          fracs.gemini5h,
          fracs.geminiWeekly,
          fracs.claude5h,
          fracs.claudeWeekly,
          remainingCredits,
          syncTrigger
        )
        .run();
    }

    if (nextGroups.length > 0) {
      await evaluatePushAlerts(env, room, member, accountKey, maskedEmail, prevGroups, nextGroups, now);
    }

    return jsonResponse({
      ok: true,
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

    const sevenDaysAgo = now - 7 * 86400 * 1000;
    const snapsRes = await env.DB.prepare(
      `SELECT * FROM usage_snapshots WHERE room_id = ? AND recorded_at >= ? ORDER BY recorded_at ASC`
    )
      .bind(room.id, sevenDaysAgo)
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

    const members = (membersRes.results || []).map((m) => {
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
      // Downsample history to at most 140 points per member for fast rendering
      const step = Math.max(1, Math.ceil(memberSnaps.length / 140));
      const compactHistory = memberSnaps
        .filter((_, idx) => idx % step === 0 || idx === memberSnaps.length - 1)
        .map((s) => ({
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

        return {
          accountKey: a.account_key,
          maskedEmail: displayEmail,
          isActive: a.is_active === 1,
          lastModel: a.last_model,
          remainingCredits: a.remaining_credits,
          lastSyncedAt: a.last_synced_at,
          groups: aEffGroups,
          summary: {
            gemini5h: aFracs.gemini5h,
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

      return {
        id: m.id,
        isSelf: m.id === callerMemberId,
        displayName: m.display_name,
        avatarColor: m.avatar_color,
        maskedEmail: m.masked_email || (accounts[0]?.maskedEmail ?? ''),
        activeAccountKey: m.active_account_key || (accounts[0]?.accountKey ?? ''),
        lastModel: m.last_model,
        remainingCredits: m.remaining_credits,
        lastSyncedAt: m.last_synced_at,
        hasSynced: m.last_synced_at > 0,
        isOnline: m.last_synced_at > 0 && now - m.last_synced_at < 12 * 60 * 1000,
        groups: effectiveGroups,
        accounts,
        summary: {
          gemini5h: fracs.gemini5h,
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

    // Run Shared vs Independent Pool Fingerprinting & Per-Member Burn Attribution
    const poolInputs: PoolEntityInput[] = [];
    for (const m of members) {
      if (m.accounts && m.accounts.length > 0) {
        for (const a of m.accounts) {
          poolInputs.push({
            entityId: `${m.id}:${a.accountKey}`,
            memberId: m.id,
            displayName: m.displayName,
            maskedEmail: a.maskedEmail,
            hasSynced: m.hasSynced,
            lastSyncedAt: a.lastSyncedAt,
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
          lastSyncedAt: m.lastSyncedAt,
          remainingCredits: m.remainingCredits,
          groups: m.groups,
        });
      }
    }

    const poolRes = analyzeRoomPools(poolInputs, snapsRes.results || []);
    const enrichedMembers = members.map((m) => {
      const enrichedAccounts = (m.accounts || []).map((a) => ({
        ...a,
        pool: poolRes.byEntityId.get(`${m.id}:${a.accountKey}`) || null,
      }));
      const primaryKey =
        m.accounts && m.accounts.length > 0
          ? `${m.id}:${m.activeAccountKey || m.accounts[0].accountKey}`
          : `${m.id}:primary`;
      return {
        ...m,
        accounts: enrichedAccounts,
        pool: poolRes.byEntityId.get(primaryKey) || enrichedAccounts[0]?.pool || null,
      };
    });

    return jsonResponse({
      ok: true,
      serverTime: now,
      poolSummary: {
        distinctPoolCount: poolRes.distinctPoolCount,
        sharedPoolCount: poolRes.sharedPoolCount,
        deduplicatedGemini5hTotalPct: poolRes.deduplicatedGemini5hTotalPct,
        deduplicatedGeminiWeeklyAvgPct: poolRes.deduplicatedGeminiWeeklyAvgPct,
      },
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

  return jsonResponse({ ok: false, error: `Unknown endpoint: ${path}` }, 404);
}
