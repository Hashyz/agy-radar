import { QuotaGroup, SnapshotRow } from './types';

export interface PoolEntityInput {
  entityId: string; // `${memberId}:${accountKey || 'primary'}`
  memberId: string;
  displayName: string;
  maskedEmail: string;
  hasSynced: boolean;
  lastSyncedAt: number;
  remainingCredits: number;
  groups: QuotaGroup[];
}

export interface PoolAnalysisEntry {
  planTier: 'Ultra' | 'Pro' | 'Pro / Ultra' | 'Free' | 'Unknown';
  poolId: string; // shared cluster key so callers can deduplicate team capacity
  status: 'shared' | 'independent' | 'idle' | 'single';
  statusLabel: string;
  tooltip: string;
  shared5hWith: string[];
  sharedWeeklyWith: string[];
  sharedCreditsWith: string[];
  sharedBurnBreakdown: Array<{ name: string; weeklyUsedPct: number; fiveHourUsedPct: number }>;
}

export const WEEKLY_TO_5H_RATIO = 3.2; // 1% Gemini Weekly supports ~3.2% of one 5h window (~31.25% wk = 1 full 5h window)

export interface RoomPoolSummary {
  distinctPoolCount: number;
  sharedPoolCount: number;
  weeklyCappedPoolCount: number;
  deduplicatedGemini5hTotalPct: number; // raw 5h sum across distinct pools
  deduplicatedUsableGemini5hTotalPct: number; // weekly-bottleneck-capped usable 5h sum
  deduplicatedGeminiWeeklyAvgPct: number;
  byEntityId: Map<string, PoolAnalysisEntry>;
}

export function inferPlanTier(groups: QuotaGroup[]): 'Pro / Ultra' | 'Free' | 'Unknown' {
  if (!groups || groups.length === 0) return 'Unknown';
  for (const g of groups) {
    const gLower = (g.name || '').toLowerCase();
    const dLower = (g.description || '').toLowerCase();
    if (gLower.includes('claude') || gLower.includes('gpt')) {
      return 'Pro / Ultra';
    }
    if (
      dLower.includes('gemini 4 carbon') ||
      dLower.includes('gemini 4 neon') ||
      dLower.includes('orchestrator')
    ) {
      return 'Pro / Ultra';
    }
    for (const b of g.buckets || []) {
      if (b.id.startsWith('3p-')) return 'Pro / Ultra';
    }
  }
  return 'Free';
}

function getBucketInfo(groups: QuotaGroup[], targetId: string, winFallback: string) {
  for (const g of groups || []) {
    const gLower = (g.name || '').toLowerCase();
    for (const b of g.buckets || []) {
      if (
        b.id === targetId ||
        (targetId.startsWith('gemini') && gLower.includes('gemini') && b.window === winFallback)
      ) {
        const resetMs = Date.parse(b.reset_time || '');
        const validReset = !isNaN(resetMs) && resetMs > 86400000;
        const effFrac =
          typeof b.effective_remaining_fraction === 'number'
            ? b.effective_remaining_fraction
            : b.remaining_fraction;
        return {
          rawFrac: b.remaining_fraction,
          effFrac,
          resetTime: b.reset_time || '',
          resetMs: validReset ? resetMs : 0,
          isActiveWindow: validReset && b.remaining_fraction < 0.9999,
        };
      }
    }
  }
  return null;
}

function bucketsMatchSharedPool(
  a: ReturnType<typeof getBucketInfo>,
  aSyncedAt: number,
  b: ReturnType<typeof getBucketInfo>,
  bSyncedAt: number
): boolean {
  if (!a || !b || !a.isActiveWindow || !b.isActiveWindow) return false;

  // 1. Exact rolling window expiration anchor match (within 5 seconds out of 604,800s/week)
  if (Math.abs(a.resetMs - b.resetMs) > 5000) return false;

  // 2. Remaining fraction consistency:
  // If synced within 2 minutes of each other, fraction should match closely (within 2.5%).
  // If synced further apart, the later-synced reading cannot be meaningfully HIGHER than the earlier reading in the same window.
  const dt = Math.abs(aSyncedAt - bSyncedAt);
  if (dt <= 2 * 60 * 1000) {
    return Math.abs(a.rawFrac - b.rawFrac) <= 0.025;
  }
  const [earlier, later] = aSyncedAt <= bSyncedAt ? [a, b] : [b, a];
  return later.rawFrac <= earlier.rawFrac + 0.005;
}

export function analyzeRoomPools(
  entities: PoolEntityInput[],
  snapshots: SnapshotRow[]
): RoomPoolSummary {
  const synced = entities.filter((e) => e.hasSynced && e.groups.length > 0);
  const byEntityId = new Map<string, PoolAnalysisEntry>();

  // Union-Find over synced entities to group shared pools cleanly
  const parent = new Map<string, string>();
  for (const e of synced) parent.set(e.entityId, e.entityId);
  const find = (x: string): string => {
    let p = parent.get(x) || x;
    if (p !== x) {
      p = find(p);
      parent.set(x, p);
    }
    return p;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  const shared5hPairs = new Map<string, Set<string>>();
  const sharedWeeklyPairs = new Map<string, Set<string>>();
  const sharedCreditsPairs = new Map<string, Set<string>>();

  for (const e of synced) {
    shared5hPairs.set(e.entityId, new Set());
    sharedWeeklyPairs.set(e.entityId, new Set());
    sharedCreditsPairs.set(e.entityId, new Set());
  }

  for (let i = 0; i < synced.length; i++) {
    for (let j = i + 1; j < synced.length; j++) {
      const A = synced[i];
      const B = synced[j];
      // Skip comparing the exact same account key against itself
      if (A.entityId === B.entityId) continue;

      const aLabel = A.maskedEmail ? `${A.displayName} (${A.maskedEmail})` : A.displayName;
      const bLabel = B.maskedEmail ? `${B.displayName} (${B.maskedEmail})` : B.displayName;

      const a5h = getBucketInfo(A.groups, 'gemini-5h', '5h');
      const b5h = getBucketInfo(B.groups, 'gemini-5h', '5h');
      const match5h = bucketsMatchSharedPool(a5h, A.lastSyncedAt, b5h, B.lastSyncedAt);

      const aWk = getBucketInfo(A.groups, 'gemini-weekly', 'weekly');
      const bWk = getBucketInfo(B.groups, 'gemini-weekly', 'weekly');
      const matchWk = bucketsMatchSharedPool(aWk, A.lastSyncedAt, bWk, B.lastSyncedAt);

      if (match5h) {
        shared5hPairs.get(A.entityId)!.add(bLabel);
        shared5hPairs.get(B.entityId)!.add(aLabel);
        union(A.entityId, B.entityId);
      }
      if (matchWk) {
        sharedWeeklyPairs.get(A.entityId)!.add(bLabel);
        sharedWeeklyPairs.get(B.entityId)!.add(aLabel);
        union(A.entityId, B.entityId);
      }

      // Check shared non-zero AI Credits (Google One Family AI credits pool)
      if (
        A.remainingCredits > 0 &&
        A.remainingCredits === B.remainingCredits &&
        A.memberId !== B.memberId
      ) {
        sharedCreditsPairs.get(A.entityId)!.add(bLabel);
        sharedCreditsPairs.get(B.entityId)!.add(aLabel);
      }
    }
  }

  // Compute per-member burn attribution from snapshots (prompt-triggered drops prioritized)
  const snapsByMember = new Map<string, SnapshotRow[]>();
  for (const s of snapshots) {
    let arr = snapsByMember.get(s.member_id);
    if (!arr) {
      arr = [];
      snapsByMember.set(s.member_id, arr);
    }
    arr.push(s);
  }

  const memberBurnTotals = new Map<string, { weeklyDrop: number; fiveHourDrop: number }>();
  const now = Date.now();
  const fiveHoursAgo = now - 5 * 3600 * 1000;

  for (const [memId, list] of snapsByMember.entries()) {
    let wkDrop = 0;
    let fhDrop = 0;
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const curr = list[i];
      // Attribute drops recorded on prompt turns (or when trigger wasn't 'poll' passive echo)
      const isPassivePoll = (curr as any).sync_trigger === 'poll';
      if (isPassivePoll) continue;

      if (prev.gemini_weekly !== null && curr.gemini_weekly !== null) {
        const d = prev.gemini_weekly - curr.gemini_weekly;
        if (d > 0 && d < 0.5) wkDrop += d;
      }
      if (curr.recorded_at >= fiveHoursAgo && prev.gemini_5h !== null && curr.gemini_5h !== null) {
        const d = prev.gemini_5h - curr.gemini_5h;
        if (d > 0 && d < 0.8) fhDrop += d;
      }
    }
    memberBurnTotals.set(memId, {
      weeklyDrop: Math.round(wkDrop * 1000) / 10,
      fiveHourDrop: Math.round(fhDrop * 1000) / 10,
    });
  }

  // Group synced entities by pool root
  const clusters = new Map<string, PoolEntityInput[]>();
  for (const e of synced) {
    const root = find(e.entityId);
    let arr = clusters.get(root);
    if (!arr) {
      arr = [];
      clusters.set(root, arr);
    }
    arr.push(e);
  }

  let sharedPoolCount = 0;
  let weeklyCappedPoolCount = 0;
  let deduplicated5hSum = 0;
  let deduplicatedUsable5hSum = 0;
  let deduplicatedWeeklySum = 0;
  let countedPools = 0;

  for (const [rootId, membersInPool] of clusters.entries()) {
    if (membersInPool.length > 1) sharedPoolCount++;

    // For deduplicated capacity, take the most recently synced reading of this pool
    const freshest = [...membersInPool].sort((a, b) => b.lastSyncedAt - a.lastSyncedAt)[0];
    const f5h = getBucketInfo(freshest.groups, 'gemini-5h', '5h');
    const fWk = getBucketInfo(freshest.groups, 'gemini-weekly', 'weekly');
    const raw5hPct = f5h ? f5h.effFrac * 100 : 0;
    const wkPct = fWk ? fWk.effFrac * 100 : null;
    const usable5hPct =
      wkPct !== null ? Math.min(raw5hPct, Math.min(100, wkPct * WEEKLY_TO_5H_RATIO)) : raw5hPct;
    if (f5h) {
      deduplicated5hSum += raw5hPct;
      deduplicatedUsable5hSum += usable5hPct;
      if (wkPct !== null && (wkPct <= 15 || (raw5hPct - usable5hPct >= 15 && wkPct < 25))) {
        weeklyCappedPoolCount++;
      }
    }
    if (fWk) deduplicatedWeeklySum += fWk.effFrac * 100;
    countedPools++;

    // Build shared burn breakdown across distinct members in this shared pool
    const seenMembers = new Map<string, string>();
    for (const m of membersInPool) {
      if (!seenMembers.has(m.memberId)) seenMembers.set(m.memberId, m.displayName);
    }
    const breakdown =
      membersInPool.length > 1
        ? Array.from(seenMembers.entries()).map(([mId, mName]) => {
            const b = memberBurnTotals.get(mId) || { weeklyDrop: 0, fiveHourDrop: 0 };
            return {
              name: mName,
              weeklyUsedPct: b.weeklyDrop,
              fiveHourUsedPct: b.fiveHourDrop,
            };
          })
        : [];

    for (const e of membersInPool) {
      const s5 = Array.from(shared5hPairs.get(e.entityId) || []);
      const sW = Array.from(sharedWeeklyPairs.get(e.entityId) || []);
      const sC = Array.from(sharedCreditsPairs.get(e.entityId) || []);
      const tier = inferPlanTier(e.groups);

      const e5h = getBucketInfo(e.groups, 'gemini-5h', '5h');
      const eWk = getBucketInfo(e.groups, 'gemini-weekly', 'weekly');
      const bothUntouched100 = (!e5h || !e5h.isActiveWindow) && (!eWk || !eWk.isActiveWindow);

      let status: PoolAnalysisEntry['status'] = 'independent';
      let statusLabel = '✓ Independent Pool';
      let tooltip =
        'Verified unique quota window anchor — not sharing 5h or weekly limits with other members.';

      if (s5.length > 0 || sW.length > 0) {
        status = 'shared';
        const partners = Array.from(new Set([...sW, ...s5]));
        const scope =
          s5.length > 0 && sW.length > 0
            ? '5h & Weekly'
            : sW.length > 0
            ? 'Weekly'
            : '5h';
        statusLabel = `🔗 Shared ${scope} with ${partners.join(', ')}`;
        tooltip = `Matching second-precision reset_time & quota level detected (${scope} family/shared pool).`;
      } else if (sC.length > 0) {
        status = 'shared';
        statusLabel = `🔗 Shared Credits with ${sC.join(', ')}`;
        tooltip = `Model 5h/Weekly limits are separate, but AI Credits balance matches ${sC.join(', ')}.`;
      } else if (synced.length <= 1) {
        status = 'single';
        statusLabel = 'Solo Pool';
        tooltip = 'Add a friend or second account to compare pool fingerprints.';
      } else if (bothUntouched100) {
        // Check if any OTHER synced entity has an active burned window — if so, this 100% account is proven separate from them!
        const someoneElseBurned = synced.some((other) => {
          if (other.entityId === e.entityId) return false;
          const oWk = getBucketInfo(other.groups, 'gemini-weekly', 'weekly');
          const o5h = getBucketInfo(other.groups, 'gemini-5h', '5h');
          return Boolean(oWk?.isActiveWindow || o5h?.isActiveWindow);
        });
        if (someoneElseBurned) {
          status = 'independent';
          statusLabel = '✓ Independent Pool';
          tooltip = 'Sitting at 100% while other room members have consumed quota — separate pool.';
        } else {
          status = 'idle';
          statusLabel = '100% Untouched';
          tooltip = 'Send 1 prompt to generate a window reset timestamp for pool comparison.';
        }
      }

      byEntityId.set(e.entityId, {
        planTier: tier,
        poolId: rootId,
        status,
        statusLabel,
        tooltip,
        shared5hWith: s5,
        sharedWeeklyWith: sW,
        sharedCreditsWith: sC,
        sharedBurnBreakdown: breakdown,
      });
    }
  }

  for (const e of entities) {
    if (!byEntityId.has(e.entityId)) {
      byEntityId.set(e.entityId, {
        planTier: inferPlanTier(e.groups),
        poolId: e.entityId,
        status: 'idle',
        statusLabel: 'Awaiting Sync',
        tooltip: 'Sync usage once to fingerprint quota pool.',
        shared5hWith: [],
        sharedWeeklyWith: [],
        sharedCreditsWith: [],
        sharedBurnBreakdown: [],
      });
    }
  }

  return {
    distinctPoolCount: countedPools,
    sharedPoolCount,
    weeklyCappedPoolCount,
    deduplicatedGemini5hTotalPct: Math.round(deduplicated5hSum),
    deduplicatedUsableGemini5hTotalPct: Math.round(deduplicatedUsable5hSum),
    deduplicatedGeminiWeeklyAvgPct:
      countedPools > 0 ? Math.round(deduplicatedWeeklySum / countedPools) : 0,
    byEntityId,
  };
}
