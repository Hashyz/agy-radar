import { Env, MemberAccountRow, MemberRow, QuotaGroup, RoomRow } from './types';

export interface AlertDeliveryResult {
  discord?: { sent: boolean; error?: string };
  telegram?: { sent: boolean; error?: string };
}

export async function dispatchRoomAlert(
  room: RoomRow,
  title: string,
  message: string,
  colorHex: number = 0x8b5cf6
): Promise<AlertDeliveryResult> {
  const result: AlertDeliveryResult = {};

  if (room.discord_webhook_url && room.discord_webhook_url.startsWith('https://')) {
    try {
      const resp = await fetch(room.discord_webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'Antigravity Quota Radar',
          embeds: [
            {
              title,
              description: message,
              color: colorHex,
              footer: { text: `Room: ${room.name} (${room.invite_code})` },
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
      if (!resp.ok) {
        result.discord = { sent: false, error: `HTTP ${resp.status}` };
      } else {
        result.discord = { sent: true };
      }
    } catch (err: any) {
      result.discord = { sent: false, error: err?.message || 'Network error' };
    }
  }

  if (room.telegram_bot_token && room.telegram_chat_id) {
    try {
      const tgUrl = `https://api.telegram.org/bot${room.telegram_bot_token}/sendMessage`;
      const text = `<b>${escapeHtml(title)}</b>\n${escapeHtml(message)}\n\n<i>Room: ${escapeHtml(room.name)}</i>`;
      const resp = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: room.telegram_chat_id,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
      if (!resp.ok) {
        const body = await resp.text();
        result.telegram = { sent: false, error: `HTTP ${resp.status}: ${body.slice(0, 120)}` };
      } else {
        result.telegram = { sent: true };
      }
    } catch (err: any) {
      result.telegram = { sent: false, error: err?.message || 'Network error' };
    }
  }

  return result;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function claimAlertDedup(db: D1Database, dedupKey: string, roomId: string, now: number): Promise<boolean> {
  const res = await db
    .prepare('INSERT OR IGNORE INTO alert_events (dedup_key, room_id, created_at) VALUES (?, ?, ?)')
    .bind(dedupKey, roomId, now)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function evaluatePushAlerts(
  env: Env,
  room: RoomRow,
  member: MemberRow,
  accountKey: string,
  maskedEmail: string,
  prevGroups: QuotaGroup[],
  nextGroups: QuotaGroup[],
  now: number
): Promise<void> {
  const hasAlertChannel =
    Boolean(room.discord_webhook_url) || Boolean(room.telegram_bot_token && room.telegram_chat_id);
  if (!hasAlertChannel) return;

  const prevMap = new Map<string, { frac: number; resetTime: string }>();
  for (const g of prevGroups) {
    for (const b of g.buckets || []) {
      prevMap.set(b.id, { frac: b.remaining_fraction, resetTime: b.reset_time || '' });
    }
  }

  const threshold = room.low_threshold > 0 ? room.low_threshold : 0.15;
  const acctScope = accountKey || 'default';
  const whoLabel = maskedEmail ? `${member.display_name} (${maskedEmail})` : member.display_name;

  for (const group of nextGroups) {
    for (const bucket of group.buckets || []) {
      const pct = Math.round(bucket.remaining_fraction * 100);
      const resetKey = bucket.reset_time || 'no-reset';

      // 1. Low quota threshold alert
      if (bucket.remaining_fraction <= threshold) {
        const dedupKey = `${member.id}:${acctScope}:${bucket.id}:${resetKey}:low`;
        if (await claimAlertDedup(env.DB, dedupKey, room.id, now)) {
          const resetLabel = formatResetCountdown(bucket.reset_time, now);
          await dispatchRoomAlert(
            room,
            `⚠️ Low Quota: ${whoLabel} (${pct}% left)`,
            `${whoLabel}'s ${group.name} — ${bucket.name} dropped to ${pct}%.\n${resetLabel}`,
            0xf59e0b
          );
        }
      }

      // 2. Quota reset back to ~100% detected on push (same accountKey only)
      const prev = prevMap.get(bucket.id);
      if (prev && prev.frac < 0.85 && bucket.remaining_fraction >= 0.98) {
        const prevResetKey = prev.resetTime || 'prev-window';
        const dedupKey = `${member.id}:${acctScope}:${bucket.id}:${prevResetKey}:reset100`;
        if (await claimAlertDedup(env.DB, dedupKey, room.id, now)) {
          await dispatchRoomAlert(
            room,
            `⚡ Quota Refreshed: ${whoLabel} (100%)`,
            `${whoLabel}'s ${group.name} — ${bucket.name} is back at ${pct}%!`,
            0x10b981
          );
        }
      }
    }
  }
}

export async function runScheduledResetChecks(env: Env): Promise<number> {
  const now = Date.now();
  let alertsSent = 0;

  const roomsRes = await env.DB.prepare(
    `SELECT * FROM rooms WHERE discord_webhook_url != '' OR (telegram_bot_token != '' AND telegram_chat_id != '')`
  ).all<RoomRow>();

  for (const room of roomsRes.results || []) {
    const membersRes = await env.DB.prepare('SELECT * FROM members WHERE room_id = ?')
      .bind(room.id)
      .all<MemberRow>();
    const memberMap = new Map<string, MemberRow>();
    for (const m of membersRes.results || []) memberMap.set(m.id, m);

    // Check ALL tracked accounts (including switched/inactive accounts!)
    const acctsRes = await env.DB.prepare('SELECT * FROM member_accounts WHERE room_id = ?')
      .bind(room.id)
      .all<MemberAccountRow>();
    const membersWithAccts = new Set<string>();

    for (const acct of acctsRes.results || []) {
      membersWithAccts.add(acct.member_id);
      const member = memberMap.get(acct.member_id);
      if (!member) continue;
      let parsed: { groups?: QuotaGroup[] } = {};
      try {
        parsed = JSON.parse(acct.quotas_json || '{}');
      } catch {
        continue;
      }

      const whoLabel = acct.masked_email
        ? `${member.display_name} (${acct.masked_email})`
        : member.display_name;

      for (const group of parsed.groups || []) {
        for (const bucket of group.buckets || []) {
          if (typeof bucket.remaining_fraction !== 'number' || bucket.remaining_fraction >= 0.90) {
            continue;
          }
          const resetMs = Date.parse(bucket.reset_time || '');
          if (!isNaN(resetMs) && resetMs > 86400000 && now >= resetMs) {
            const dedupKey = `${member.id}:${acct.account_key}:${bucket.id}:${bucket.reset_time}:reset100`;
            if (await claimAlertDedup(env.DB, dedupKey, room.id, now)) {
              await dispatchRoomAlert(
                room,
                `⚡ Quota Reset to 100%: ${whoLabel}`,
                `${whoLabel}'s ${group.name} — ${bucket.name} reset timer completed and is back at 100%!`,
                0x10b981
              );
              alertsSent++;
            }
          }
        }
      }
    }

    // Fallback for legacy members that haven't pushed a multi-account row yet
    for (const member of membersRes.results || []) {
      if (membersWithAccts.has(member.id)) continue;
      let parsed: { groups?: QuotaGroup[] } = {};
      try {
        parsed = JSON.parse(member.quotas_json || '{}');
      } catch {
        continue;
      }

      for (const group of parsed.groups || []) {
        for (const bucket of group.buckets || []) {
          if (typeof bucket.remaining_fraction !== 'number' || bucket.remaining_fraction >= 0.90) {
            continue;
          }
          const resetMs = Date.parse(bucket.reset_time || '');
          if (!isNaN(resetMs) && resetMs > 86400000 && now >= resetMs) {
            const dedupKey = `${member.id}:default:${bucket.id}:${bucket.reset_time}:reset100`;
            if (await claimAlertDedup(env.DB, dedupKey, room.id, now)) {
              await dispatchRoomAlert(
                room,
                `⚡ Quota Reset to 100%: ${member.display_name}`,
                `${member.display_name}'s ${group.name} — ${bucket.name} reset timer completed and is back at 100%!`,
                0x10b981
              );
              alertsSent++;
            }
          }
        }
      }
    }
  }

  // Purge transient rate-limit keys (> 1h) and alert dedup keys (> 14d)
  await env.DB.prepare(`DELETE FROM alert_events WHERE dedup_key LIKE 'rl_room:%' AND created_at < ?`)
    .bind(now - 3600 * 1000)
    .run();
  await env.DB.prepare('DELETE FROM alert_events WHERE created_at < ?')
    .bind(now - 14 * 86400 * 1000)
    .run();
  await env.DB.prepare('DELETE FROM usage_snapshots WHERE recorded_at < ?')
    .bind(now - 14 * 86400 * 1000)
    .run();

  // Auto-prune abandoned empty rooms (> 7 days old where 0 members have ever synced a quota reading)
  await env.DB.prepare(
    `DELETE FROM rooms
     WHERE created_at < ?
       AND id NOT IN (SELECT DISTINCT room_id FROM members WHERE last_synced_at > 0)`
  )
    .bind(now - 7 * 86400 * 1000)
    .run();
  await env.DB.prepare(
    `DELETE FROM members WHERE last_synced_at = 0 AND room_id NOT IN (SELECT id FROM rooms)`
  ).run();

  return alertsSent;
}

function formatResetCountdown(resetTime: string, now: number): string {
  const ms = Date.parse(resetTime || '');
  if (isNaN(ms) || ms <= 86400000) return '';
  const diffSec = Math.max(0, Math.floor((ms - now) / 1000));
  if (diffSec === 0) return 'Resets right now.';
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (days > 0) return `Resets in ${days}d ${hours}h.`;
  if (hours > 0) return `Resets in ${hours}h ${mins}m.`;
  return `Resets in ${mins}m.`;
}
