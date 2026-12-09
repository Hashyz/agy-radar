import {
  App,
  applyDocumentTheme,
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'Antigravity Quota Radar', version: '1.0.0' }, {});

let currentState = null;
let lastStateMs = 0;
let setupTab = 'join';
let showInviteBox = false;
let showHiddenCards = false;
let sortMode = 'best5h'; // 'best5h' | 'recent'
let sideViewMode = 'simple'; // 'simple' | 'cards' | 'analysis'
let sideAnaRange = '24h'; // '6h' | '24h' | '7d'
let sideChartMode = 'g5'; // 'g5' | 'gw' | 'vel' | 'users'
const SIDE_RANGE_MS = { '6h': 6 * 3600000, '24h': 24 * 3600000, '7d': 7 * 86400000 };
const sideMutedIds = new Set();
const dismissedSideRotKeys = new Set();
const SIDE_PALETTE = ['#38bdf8', '#10b981', '#f59e0b', '#a78bfa', '#fb7185', '#e4e4e7'];
let activeSidePlot = null;
let openMenuMemberId = '';
let renamingMemberId = '';
let editingMyName = false;
let busy = false;
let canOpenLinks = false;
let pointerX = -999;
let pointerY = -999;

function updateSpotlights() {
  document.querySelectorAll('.spotlight-box').forEach((el) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(pointerX - r.left).toFixed(1)}px`);
    el.style.setProperty('--my', `${(pointerY - r.top).toFixed(1)}px`);
  });
}

window.addEventListener(
  'pointermove',
  (ev) => {
    pointerX = ev.clientX;
    pointerY = ev.clientY;
    updateSpotlights();
  },
  { passive: true }
);
window.addEventListener('pointerleave', () => {
  pointerX = -999;
  pointerY = -999;
  updateSpotlights();
});

const ICONS = {
  radar: `<svg viewBox="0 0 32 32" fill="none"><defs><linearGradient id="spBrandArc" x1="16" y1="4" x2="5" y2="19" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FAFAFA"/><stop offset="55%" stop-color="#6EE7B7"/><stop offset="100%" stop-color="#10B981"/></linearGradient><linearGradient id="spBrandSwp" x1="13.5" y1="5" x2="25.5" y2="10.2" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#10B981" stop-opacity="0"/><stop offset="100%" stop-color="#10B981" stop-opacity="0.42"/></linearGradient></defs><circle cx="16" cy="16" r="11.5" stroke="#1E1E26" stroke-width="2.1"/><path d="M 12.2 22.8 A 7.8 7.8 0 0 1 18.2 8.5" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round"/><g class="radar-sweep-group"><path d="M 16 16 L 13.6 5.1 A 11.2 11.2 0 0 1 25.5 10.1 Z" fill="url(#spBrandSwp)"/><line x1="16" y1="16" x2="25.5" y2="10.1" stroke="#A7F3D0" stroke-width="1.35" stroke-linecap="round"/></g><path d="M 16 4.5 A 11.5 11.5 0 1 1 5 19.2" stroke="url(#spBrandArc)" stroke-width="2.2" stroke-linecap="round"/><circle cx="21.2" cy="10.1" r="1.55" fill="#10B981"/><circle cx="21.3" cy="19.6" r="1.25" fill="#38BDF8"/><circle cx="9.4" cy="11.8" r="1.15" fill="#FAFAFA"/><circle cx="16" cy="16" r="2.3" fill="#09090B" stroke="#3F3F48" stroke-width="1"/><circle cx="16" cy="16" r="1.15" fill="#10B981"/></svg>`,
  sync: `<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>`,
  plus: `<svg class="svg-icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
  ext: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
  swap: `<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>`,
  dots: `<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle><circle cx="5" cy="12" r="1.5"></circle></svg>`,
};

document.addEventListener('click', (ev) => {
  if (openMenuMemberId && !ev.target.closest('.menu-wrap')) {
    openMenuMemberId = '';
    render();
  }
});

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.style.display = 'none';
  }, 2400);
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusColor(frac) {
  if (frac < 0.15) return 'var(--red)';
  if (frac < 0.4) return 'var(--amber)';
  return 'var(--green)';
}

function shortBucket(name, win) {
  if (win === '5h' || /five hour|5h/i.test(name)) return '5h window';
  if (win === 'weekly' || /weekly/i.test(name)) return 'Weekly';
  return name;
}

function orderBuckets5hFirst(buckets) {
  return [...(buckets || [])].sort((a, b) => {
    const a5 = a.window === '5h' || String(a.id || '').endsWith('-5h') ? 0 : 1;
    const b5 = b.window === '5h' || String(b.id || '').endsWith('-5h') ? 0 : 1;
    return a5 - b5;
  });
}

function formatShortDur(sec) {
  if (!sec || sec <= 0) return 'Ready';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${sec}s`;
}

function formatAgo(ts) {
  if (!ts) return 'never';
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 15) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function getSideBucketResetMs(m, metric) {
  const sel = (Array.isArray(m?.accounts) && m.accounts[0]) || null;
  const groups = sel?.groups?.length ? sel.groups : m?.groups || [];
  const wantId = metric === 'gw' ? 'gemini-weekly' : 'gemini-5h';
  const wantWin = metric === 'gw' ? 'weekly' : '5h';
  for (const g of groups) {
    const gName = String(g.name || '').toLowerCase();
    for (const b of g.buckets || []) {
      if (b.id === wantId || (gName.includes('gemini') && b.window === wantWin)) {
        const ms = Date.parse(b.reset_time || '');
        if (!Number.isNaN(ms) && ms > 86400000) return ms;
      }
    }
  }
  return 0;
}

function synthesizeSideNodes(rawPts, minT, nowT, liveVal, opts = {}) {
  const windowMs = opts.windowMs || 5 * 3600 * 1000;
  const resetAtMs = opts.resetAtMs || 0;
  if (!rawPts || rawPts.length === 0) {
    if (liveVal !== null && liveVal !== undefined) {
      return [
        { t: Math.max(minT, nowT - 60000), val: liveVal },
        { t: nowT, val: liveVal },
      ];
    }
    return [];
  }
  const sorted = [...rawPts].sort((a, b) => a.t - b.t);
  const full = [{ t: sorted[0].t, val: sorted[0].val }];
  for (let i = 0; i < sorted.length - 1; i++) {
    const A = sorted[i];
    const B = sorted[i + 1];
    const dt = B.t - A.t;
    if (dt <= 0) continue;
    const dv = B.val - A.val;
    if (dt > windowMs && A.val < 99.5) {
      const estResetT = A.t + windowMs;
      full.push({ t: Math.max(A.t + 1, estResetT - 500), val: A.val });
      full.push({ t: estResetT, val: 100, isReset: true });
      if (B.val < 99.6) {
        const newStart =
          resetAtMs > B.t && resetAtMs - windowMs > estResetT && resetAtMs - windowMs < B.t
            ? resetAtMs - windowMs
            : Math.max(estResetT + 1000, B.t - Math.min(20 * 60000, (B.t - estResetT) * 0.25));
        full.push({ t: newStart, val: 100 });
      }
      full.push({ t: B.t, val: B.val });
    } else if (dv >= 2.5) {
      full.push({ t: Math.max(A.t + 1, B.t - 500), val: A.val });
      full.push({ t: B.t, val: B.val, isReset: true });
    } else if (dt > 40 * 60 * 1000 && Math.abs(dv) > 0.35) {
      full.push({ t: Math.max(A.t + 1000, B.t - 14 * 60 * 1000), val: A.val });
      full.push({ t: B.t, val: B.val });
    } else {
      full.push({ t: B.t, val: B.val });
    }
  }
  const last = full[full.length - 1];
  if (liveVal !== null && liveVal !== undefined && nowT > last.t + 3000) {
    if (liveVal - last.val >= 2.5) {
      const actualResetT =
        resetAtMs > last.t && resetAtMs <= nowT ? resetAtMs : Math.min(nowT, last.t + windowMs);
      full.push({ t: Math.max(last.t + 1, actualResetT - 500), val: last.val });
      full.push({ t: actualResetT, val: liveVal, isReset: true });
      if (nowT > actualResetT + 1000) full.push({ t: nowT, val: liveVal });
    } else if (nowT - last.t > windowMs && last.val < 99.5 && liveVal >= 99.5) {
      const actualResetT =
        resetAtMs > last.t && resetAtMs <= nowT ? resetAtMs : Math.min(nowT, last.t + windowMs);
      full.push({ t: Math.max(last.t + 1, actualResetT - 500), val: last.val });
      full.push({ t: actualResetT, val: 100, isReset: true });
      if (nowT > actualResetT + 1000) full.push({ t: nowT, val: liveVal });
    } else if (nowT - last.t > 25 * 60 * 1000 && Math.abs(liveVal - last.val) > 0.35) {
      full.push({ t: Math.max(last.t + 1000, nowT - 8 * 60 * 1000), val: last.val });
      full.push({ t: nowT, val: liveVal });
    } else {
      full.push({ t: nowT, val: liveVal });
    }
  }
  const clipped = [];
  for (let i = 0; i < full.length; i++) {
    const cur = full[i];
    const nxt = full[i + 1];
    if (cur.t < minT && nxt && nxt.t >= minT) {
      const r = (minT - cur.t) / Math.max(1, nxt.t - cur.t);
      clipped.push({ t: minT, val: nxt.isReset ? cur.val : cur.val + (nxt.val - cur.val) * r });
    } else if (cur.t >= minT && cur.t <= nowT) {
      clipped.push(cur);
    }
  }
  return clipped;
}

function extractSideBurnSessions(seqNodes) {
  if (!seqNodes || seqNodes.length < 2) return [];
  const list = [];
  let cur = null;
  function flush() {
    if (cur && cur.peakVal - cur.floorVal >= 1.2) {
      const endEff = cur.endT - cur.floorT > 8 * 60000 ? cur.floorT : cur.endT;
      list.push({
        startT: cur.startT,
        endT: Math.max(cur.startT + 30000, endEff),
        floorT: cur.floorT,
        peakVal: cur.peakVal,
        floorVal: cur.floorVal,
        dropVal: cur.peakVal - cur.floorVal,
        durMs: Math.max(60000, endEff - cur.startT),
      });
    }
    cur = null;
  }
  for (let i = 0; i < seqNodes.length - 1; i++) {
    const A = seqNodes[i];
    const B = seqNodes[i + 1];
    const dt = B.t - A.t;
    if (dt <= 0) continue;
    const dv = B.val - A.val;
    if (B.isReset || dv >= 2.0 || (dt > 40 * 60000 && Math.abs(dv) < 0.25)) {
      flush();
      continue;
    }
    if (dv < -0.05) {
      if (!cur) cur = { startT: A.t, endT: B.t, floorT: B.t, peakVal: A.val, floorVal: B.val };
      else {
        cur.endT = B.t;
        if (A.val > cur.peakVal) cur.peakVal = A.val;
        if (B.val <= cur.floorVal) {
          cur.floorVal = B.val;
          cur.floorT = B.t;
        }
      }
    } else if (cur) {
      cur.endT = B.t;
      if (B.val <= cur.floorVal) {
        cur.floorVal = B.val;
        cur.floorT = B.t;
      }
    }
  }
  flush();
  return list;
}

function buildSideMonotoneSpline(nodes, toX, toY, maxVal = 100) {
  if (!nodes || nodes.length === 0) return null;
  const pts = nodes.map((n) => {
    const v = Math.max(0, Math.min(maxVal, n.val));
    return { t: n.t, val: v, x: toX(n.t), y: toY(v), isReset: Boolean(n.isReset) };
  });
  if (pts.length === 1) {
    return { pts, lineD: `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`, areaD: '', evalAt: () => pts[0].val };
  }
  const n = pts.length;
  const dx = new Array(n - 1);
  const sec = new Array(n - 1);
  const step = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].t - pts[i].t;
    step[i] = pts[i + 1].isReset || dx[i] <= 1200 || Math.abs(pts[i + 1].x - pts[i].x) < 0.45;
    sec[i] = step[i] ? 0 : (pts[i + 1].val - pts[i].val) / Math.max(1, dx[i]);
  }
  const m = new Array(n).fill(0);
  m[0] = step[0] ? 0 : sec[0];
  m[n - 1] = step[n - 2] ? 0 : sec[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = step[i - 1] || step[i] || sec[i - 1] * sec[i] <= 0 ? 0 : (sec[i - 1] + sec[i]) * 0.5;
  }
  for (let i = 0; i < n - 1; i++) {
    if (step[i] || sec[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / sec[i];
      const b = m[i + 1] / sec[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const tau = 3 / h;
        m[i] = tau * a * sec[i];
        m[i + 1] = tau * b * sec[i];
      }
    }
  }
  const scaleX = (pts[n - 1].x - pts[0].x) / Math.max(1, pts[n - 1].t - pts[0].t);
  const scaleY = (toY(maxVal) - toY(0)) / Math.max(1e-6, maxVal);
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    if (step[i]) {
      d += ` L ${p1.x.toFixed(1)} ${p0.y.toFixed(1)} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    } else {
      const m0s = scaleX !== 0 ? (m[i] * scaleY) / scaleX : 0;
      const m1s = scaleX !== 0 ? (m[i + 1] * scaleY) / scaleX : 0;
      const dxs = p1.x - p0.x;
      d += ` C ${(p0.x + dxs / 3).toFixed(1)} ${(p0.y + (m0s * dxs) / 3).toFixed(1)}, ${(p1.x - dxs / 3).toFixed(1)} ${(p1.y - (m1s * dxs) / 3).toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
  }
  const baseY = toY(0).toFixed(1);
  const areaD = `${d} L ${pts[n - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(1)} ${baseY} Z`;
  function evalAt(t) {
    if (t <= pts[0].t) return pts[0].val;
    if (t >= pts[n - 1].t) return pts[n - 1].val;
    let lo = 0, hi = n - 2;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (t < pts[mid].t) hi = mid - 1;
      else if (t > pts[mid + 1].t) lo = mid + 1;
      else { lo = mid; break; }
    }
    const idx = Math.max(0, Math.min(n - 2, lo));
    if (step[idx]) return t < pts[idx + 1].t ? pts[idx].val : pts[idx + 1].val;
    const h = Math.max(1, dx[idx]);
    const s = Math.max(0, Math.min(1, (t - pts[idx].t) / h));
    const s2 = s * s, s3 = s2 * s;
    const v =
      (2 * s3 - 3 * s2 + 1) * pts[idx].val +
      (s3 - 2 * s2 + s) * h * m[idx] +
      (-2 * s3 + 3 * s2) * pts[idx + 1].val +
      (s3 - s2) * h * m[idx + 1];
    return Math.max(0, Math.min(maxVal, v));
  }
  return { pts, lineD: d, areaD, evalAt };
}

function getSideLivePct(m, metric, elapsedSec) {
  if (!m?.hasSynced) return null;
  const sel = (Array.isArray(m.accounts) && m.accounts[0]) || null;
  const s = sel?.summary || m.summary || {};
  const f = metric === 'gw' ? s.geminiWeekly : s.gemini5h;
  const origR = (metric === 'gw' ? s.geminiWeeklyResetSec : s.gemini5hResetSec) || 0;
  if (f === null || f === undefined) return null;
  const rem = Math.max(0, origR - elapsedSec);
  if (origR > 0 && rem === 0) return 100;
  return Math.max(0, Math.min(100, f * 100));
}

function renderSparkline(m, elapsedSec) {
  if (!m?.hasSynced) return '';
  const nowT = Date.now();
  const raw = (m.history || [])
    .filter((p) => p.g5 !== null && p.g5 !== undefined)
    .map((p) => ({ t: p.t, val: Number(p.g5) }));
  const inWinRaw = raw.filter((p) => p.t >= nowT - 86400000);
  const live = getSideLivePct(m, 'g5', elapsedSec);
  if (raw.length === 0 && live === null) return '';
  const minT = inWinRaw.length > 0 ? Math.min(inWinRaw[0].t, nowT - 15 * 60000) : nowT - 86400000;
  const nodes = synthesizeSideNodes(raw, minT, nowT, live, {
    resetAtMs: getSideBucketResetMs(m, 'g5'),
    windowMs: 5 * 3600 * 1000,
  });
  if (nodes.length < 2) return '';
  const W = 74, H = 19, pad = 2;
  const toX = (t) => pad + ((t - minT) / Math.max(1, nowT - minT)) * (W - pad * 2);
  const toY = (v) => pad + (1 - v / 100) * (H - pad * 2);
  const sp = buildSideMonotoneSpline(nodes, toX, toY, 100);
  if (!sp) return '';
  const lastPt = sp.pts[sp.pts.length - 1];
  const minV = Math.round(Math.min(...nodes.map((n) => n.val)));
  const nowV = Math.round(lastPt.val);
  const col = nowV < 15 ? '#ef4444' : nowV < 40 ? '#f59e0b' : '#10b981';
  const gid = `spGrad_${String(m.id || '').replace(/[^a-zA-Z0-9]/g, '')}`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible;" title="24h Gemini 5h · Min ${minV}% → Now ${nowV}%">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${col}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${col}" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    ${sp.areaD ? `<path d="${sp.areaD}" fill="url(#${gid})" />` : ''}
    <path d="${sp.lineD}" fill="none" stroke="${col}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="1.9" fill="${col}" />
  </svg>`;
}

function renderSideTelemetryCard(visibleMembers, elapsedSec) {
  const synced = visibleMembers.filter((m) => m.hasSynced);
  if (synced.length === 0) {
    activeSidePlot = null;
    return '';
  }
  const nowT = Date.now();
  const winMs = sideViewMode === 'analysis' ? (SIDE_RANGE_MS[sideAnaRange] || 86400000) : 86400000;
  const winFloor = nowT - winMs;
  const rangeLabel = sideViewMode === 'analysis' ? sideAnaRange : '24h';
  const metricKey = sideChartMode === 'gw' ? 'gw' : 'g5';
  let firstT = Infinity;

  const metricWinMs = metricKey === 'gw' ? 7 * 86400 * 1000 : 5 * 3600 * 1000;
  const metas = synced.map((m, i) => {
    const stroke = SIDE_PALETTE[i % SIDE_PALETTE.length];
    const allPts = (m.history || [])
      .filter((p) => p[metricKey] !== null && p[metricKey] !== undefined)
      .map((p) => ({ t: p.t, val: Number(p[metricKey]) }))
      .sort((a, b) => a.t - b.t);
    const pts = allPts.filter((p) => p.t >= winFloor);
    if (pts.length > 0 && pts[0].t < firstT) firstT = pts[0].t;
    const liveVal = getSideLivePct(m, metricKey, elapsedSec);
    const resetAtMs = getSideBucketResetMs(m, metricKey);
    return {
      id: m.id,
      name: m.displayName,
      stroke,
      allPts,
      pts,
      liveVal,
      resetAtMs,
      windowMs: metricWinMs,
      muted: sideMutedIds.has(m.id),
    };
  });

  const minT = Number.isFinite(firstT)
    ? Math.max(winFloor, firstT - Math.max(15 * 60000, (nowT - firstT) * 0.04))
    : nowT - 3600000;
  const span = Math.max(60000, nowT - minT);
  const W = 320, H = 114, padL = 28, padR = 8, padT = 8, padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const toX = (t) => padL + ((t - minT) / span) * plotW;

  let defs = '';
  let grid = '';
  let body = '';
  const evalSeries = [];

  // X ticks (3 clean clock ticks + Now)
  [0.25, 0.55].forEach((f) => {
    const t = minT + span * f;
    const x = toX(t).toFixed(1);
    const lbl = new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="#16161b" stroke-width="1" />`;
    grid += `<text x="${x}" y="${H - 3}" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">${escapeHtml(lbl)}</text>`;
  });
  grid += `<text x="${W - padR}" y="${H - 3}" fill="#a1a1aa" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="end">Now</text>`;

  const activeMetas = metas.filter((s) => !s.muted);

  let legHtml = '';
  let userFooterHtml = '';

  if (sideChartMode === 'users') {
    const ot = currentState?.roomData?.operatorTelemetry || { operators: [], accounts: [], events: [] };
    const opNames = ot.operators || [];
    const acctNames = ot.accounts || [];
    const byOp = opNames.map((name, idx) => ({
      id: `sop_${idx}`,
      name,
      stroke: SIDE_PALETTE[idx % SIDE_PALETTE.length],
      tot: 0,
      accts: new Set(),
      evs: [],
      muted: sideMutedIds.has(`sop_${idx}`),
    }));
    let squadTot = 0;
    for (const ev of ot.events || []) {
      const [t, oIdx, aIdx, , g5] = ev;
      if (t < winFloor || t > nowT || !g5 || g5 <= 0) continue;
      const op = byOp[oIdx];
      if (!op) continue;
      op.tot += g5;
      squadTot += g5;
      if (acctNames[aIdx]) op.accts.add(acctNames[aIdx]);
      op.evs.push({ t, val: g5 });
    }
    const rankedOps = byOp.filter((o) => o.tot > 0).sort((a, b) => b.tot - a.tot);
    const activeOps = rankedOps.filter((o) => !o.muted);
    let maxCum = 20;
    activeOps.forEach((o) => { if (o.tot > maxCum) maxCum = o.tot; });
    const niceMax = Math.ceil((maxCum * 1.16) / 10) * 10;
    const toY = (v) => padT + (1 - Math.max(0, Math.min(niceMax, v)) / niceMax) * plotH;

    [0, Math.round(niceMax * 0.5), niceMax].forEach((yv) => {
      const y = toY(yv).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1c1c21" stroke-width="1" />`;
      grid += `<text x="${padL - 4}" y="${Number(y) + 3}" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="end">${yv}%</text>`;
    });

    activeOps.forEach((op, idx) => {
      const nodes = [{ t: minT, val: 0 }];
      let run = 0;
      for (const e of op.evs) {
        const prevT = nodes[nodes.length - 1].t;
        if (e.t - prevT > 25 * 60000) nodes.push({ t: Math.max(prevT + 1000, e.t - 10 * 60000), val: run });
        run += e.val;
        nodes.push({ t: e.t, val: run });
      }
      if (nowT > nodes[nodes.length - 1].t + 1000) nodes.push({ t: nowT, val: run });
      const sp = buildSideMonotoneSpline(nodes, toX, toY, niceMax);
      if (!sp) return;
      const gid = `sideUsrGrad_${idx}`;
      defs += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${op.stroke}" stop-opacity="0.22"/><stop offset="100%" stop-color="${op.stroke}" stop-opacity="0"/></linearGradient>`;
      if (sp.pts.length > 1 && sp.areaD) body += `<path d="${sp.areaD}" fill="url(#${gid})" />`;
      body += `<path d="${sp.lineD}" fill="none" stroke="${op.stroke}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" />`;
      const endPt = sp.pts[sp.pts.length - 1];
      body += `<circle cx="${endPt.x.toFixed(1)}" cy="${endPt.y.toFixed(1)}" r="2.3" fill="${op.stroke}" />`;
      evalSeries.push({ name: op.name, stroke: op.stroke, unit: '%', toY, evalAt: sp.evalAt });
    });

    legHtml = rankedOps
      .map((o) => {
        const share = squadTot > 0 ? Math.round((o.tot / squadTot) * 100) : 0;
        return `<span class="sp-leg-pill ${o.muted ? 'muted' : ''}" data-side-leg="${escapeHtml(o.id)}" title="Used ${escapeHtml(Array.from(o.accts).join(', ') || 'account')}">
          <span style="width:7px;height:2.5px;border-radius:1px;background:${o.stroke};"></span>
          <span>${escapeHtml(o.name)}</span>
          <span class="mono" style="color:var(--fg-muted);">${o.tot.toFixed(0)}% (${share}%)</span>
        </span>`;
      })
      .join('');

    // Optimal Next Account advisor line
    const candidates = synced
      .map((m) => {
        const g5 = getSideLivePct(m, 'g5', elapsedSec) ?? 0;
        const occOther = Boolean(m.isOnline && m.activeUsers?.length && !m.isSelf);
        return { name: m.displayName, g5, occOther, score: g5 - (occOther ? 30 : 0) };
      })
      .sort((a, b) => b.score - a.score);
    if (candidates[0]) {
      const b = candidates[0];
      userFooterHtml = `<div style="margin-top:7px;padding-top:6px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;font-size:10.5px;color:var(--fg-muted);">
        <span>Best Next Pool</span>
        <span class="mono" style="color:#6ee7b7;">${escapeHtml(b.name)} · ${Math.round(b.g5)}%${b.occOther ? '' : ' (free)'}</span>
      </div>`;
    }
  } else if (sideChartMode === 'vel') {
    const bucketCount = 18;
    const bucketMs = span / bucketCount;
    const buckets = Array.from({ length: bucketCount }, (_, k) => ({
      sT: minT + k * bucketMs,
      eT: minT + (k + 1) * bucketMs,
      rates: {},
      tot: 0,
    }));
    let peak = 5;
    activeMetas.forEach((s) => {
      const pts = [...s.pts];
      if (s.liveVal !== null && pts.length > 0 && nowT > pts[pts.length - 1].t) pts.push({ t: nowT, val: s.liveVal });
      for (let i = 1; i < pts.length; i++) {
        const burned = pts[i - 1].val - pts[i].val;
        if (burned <= 0.05) continue;
        const effS = Math.max(pts[i - 1].t, pts[i].t - 20 * 60000);
        const dur = Math.max(60000, pts[i].t - effS);
        buckets.forEach((b) => {
          const ov = Math.min(b.eT, pts[i].t) - Math.max(b.sT, effS);
          if (ov > 0) b.rates[s.id] = (b.rates[s.id] || 0) + burned * (ov / dur);
        });
      }
    });
    const bHrs = Math.max(0.08, bucketMs / 3600000);
    buckets.forEach((b) => {
      let tot = 0;
      activeMetas.forEach((s) => {
        b.rates[s.id] = (b.rates[s.id] || 0) / bHrs;
        tot += b.rates[s.id];
      });
      b.tot = tot;
      if (tot > peak) peak = tot;
    });
    const maxVel = Math.ceil((peak * 1.15) / 5) * 5;
    const toY = (v) => padT + (1 - Math.max(0, Math.min(maxVel, v)) / maxVel) * plotH;
    [0, Math.round(maxVel * 0.5), maxVel].forEach((yv) => {
      const y = toY(yv).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1c1c21" stroke-width="1" />`;
      grid += `<text x="${padL - 4}" y="${Number(y) + 3}" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="end">${yv}</text>`;
    });
    buckets.forEach((b) => {
      const x0 = toX(b.sT) + 0.8;
      const bw = Math.max(2, toX(b.eT) - 0.8 - x0);
      let st = 0;
      activeMetas.forEach((s) => {
        const r = b.rates[s.id] || 0;
        if (r <= 0.05) return;
        const yT = toY(st + r);
        const yB = toY(st);
        body += `<rect x="${x0.toFixed(1)}" y="${yT.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, yB - yT).toFixed(1)}" rx="1" fill="${s.stroke}" fill-opacity="0.85" />`;
        st += r;
      });
    });
    activeMetas.forEach((s) => {
      evalSeries.push({
        name: s.name,
        stroke: s.stroke,
        unit: '%/h',
        toY,
        evalAt: (t) => {
          const bk = buckets.find((b) => t >= b.sT && t <= b.eT);
          return bk ? bk.rates[s.id] || 0 : 0;
        },
      });
    });
  } else {
    const toY = (v) => padT + (1 - Math.max(0, Math.min(100, v)) / 100) * plotH;
    [0, 50, 100].forEach((yv) => {
      const y = toY(yv).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1c1c21" stroke-width="1" />`;
      grid += `<text x="${padL - 4}" y="${Number(y) + 3}" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="end">${yv}%</text>`;
    });
    const ty = toY(15).toFixed(1);
    grid += `<line x1="${padL}" y1="${ty}" x2="${W - padR}" y2="${ty}" stroke="rgba(239,68,68,0.34)" stroke-width="1" stroke-dasharray="3 2" />`;

    const showSideFill = activeMetas.length <= 2;
    const sideOt = currentState?.roomData?.operatorTelemetry || { operators: [], accounts: [], models: [], events: [] };
    const sideEvByAcct = {};
    (sideOt.events || []).forEach((ev) => {
      const aName = (sideOt.accounts || [])[ev[2]];
      const modName = (sideOt.models || [])[ev[3]] || '';
      if (!aName || modName === 'Pre-sync (Tagged)') return;
      const opName = (sideOt.operators || [])[ev[1]] || '';
      if (!sideEvByAcct[aName]) sideEvByAcct[aName] = [];
      sideEvByAcct[aName].push({ t: ev[0], op: opName });
    });

    activeMetas.forEach((s, idx) => {
      const nodes = synthesizeSideNodes(s.allPts, minT, nowT, s.liveVal, {
        resetAtMs: s.resetAtMs,
        windowMs: s.windowMs,
      });
      if (nodes.length === 0) return;
      const sp = buildSideMonotoneSpline(nodes, toX, toY, 100);
      if (!sp) return;
      if (showSideFill && sp.pts.length > 1 && sp.areaD) {
        const gid = `sideMainGrad_${idx}`;
        defs += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.stroke}" stop-opacity="0.14"/><stop offset="100%" stop-color="${s.stroke}" stop-opacity="0"/></linearGradient>`;
        body += `<path d="${sp.areaD}" fill="url(#${gid})" />`;
      }

      let preSyncEval = null;
      let preSyncMinT = sp.pts[0].t;
      const firstRaw = s.allPts[0] || null;
      const startPt = sp.pts[0];
      const winStartT = s.resetAtMs > nowT && s.windowMs > 0 ? s.resetAtMs - s.windowMs : 0;
      if (
        firstRaw &&
        startPt &&
        winStartT > 0 &&
        firstRaw.t > winStartT + 60000 &&
        firstRaw.t - winStartT < s.windowMs &&
        firstRaw.val < 98.5 &&
        startPt.t > minT + 15000
      ) {
        const aT0 = Math.max(minT, winStartT);
        const aV0 =
          winStartT >= minT
            ? 100
            : 100 + (firstRaw.val - 100) * ((minT - winStartT) / Math.max(1, firstRaw.t - winStartT));
        const xA0 = toX(aT0).toFixed(1);
        const yA0 = toY(aV0).toFixed(1);
        body += `<line x1="${xA0}" y1="${yA0}" x2="${startPt.x.toFixed(1)}" y2="${startPt.y.toFixed(1)}" stroke="${s.stroke}" stroke-width="1.25" stroke-dasharray="2.5 2.5" stroke-opacity="0.52" />`;
        preSyncMinT = aT0;
        preSyncEval = (t) => {
          const r = (t - winStartT) / Math.max(1, firstRaw.t - winStartT);
          return Math.max(0, Math.min(100, 100 + (firstRaw.val - 100) * Math.max(0, Math.min(1, r))));
        };
      }

      body += `<path d="${sp.lineD}" fill="none" stroke="${s.stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />`;
      if (startPt && startPt.t > minT + span * 0.05) {
        body += `<circle cx="${startPt.x.toFixed(1)}" cy="${startPt.y.toFixed(1)}" r="1.9" fill="#09090b" stroke="${s.stroke}" stroke-width="1.3" />`;
      }
      const endPt = sp.pts[sp.pts.length - 1];
      body += `<circle cx="${endPt.x.toFixed(1)}" cy="${endPt.y.toFixed(1)}" r="2.2" fill="${s.stroke}" stroke="#09090b" stroke-width="1" />`;
      const evList = sideEvByAcct[s.name] || [];
      const sideSeq = [];
      if (preSyncEval && preSyncMinT < sp.pts[0].t - 1000) {
        sideSeq.push({ t: preSyncMinT, val: preSyncEval(preSyncMinT), isReset: false });
      }
      sp.pts.forEach((pt) => sideSeq.push(pt));
      const burnSessions = extractSideBurnSessions(sideSeq);

      evalSeries.push({
        name: s.name,
        stroke: s.stroke,
        unit: '%',
        toY,
        burnSessions,
        evalAt: (t) => (preSyncEval && t < sp.pts[0].t ? preSyncEval(t) : sp.evalAt(t)),
        whoAt: (t) => {
          if (preSyncEval && t < sp.pts[0].t - 15000) return 'Pre';
          let bestOp = '';
          let bestDist = 30 * 60 * 1000;
          for (let k = 0; k < evList.length; k++) {
            const d = Math.abs(evList[k].t - t);
            if (d <= bestDist) {
              bestDist = d;
              bestOp = evList[k].op;
            }
          }
          return bestOp;
        },
      });
    });
  }

  activeSidePlot = { W, H, padL, padR, padT, plotW, plotH, minT, span, series: evalSeries };

  if (sideChartMode !== 'users') {
    legHtml = metas
      .map(
        (s) => `<span class="sp-leg-pill ${s.muted ? 'muted' : ''}" data-side-leg="${escapeHtml(s.id)}">
          <span style="width:7px;height:2.5px;border-radius:1px;background:${s.stroke};"></span>
          <span>${escapeHtml(s.name)}</span>
          ${s.liveVal !== null && sideChartMode !== 'vel' ? `<span class="mono" style="color:var(--fg-muted);">${Math.round(s.liveVal)}%</span>` : ''}
        </span>`
      )
      .join('');
  }

  return `<div class="card spotlight-box">
    <div class="sp-chart-head">
      <span class="sp-chart-title">${sideChartMode === 'users' ? `${rangeLabel} User Burn` : `${rangeLabel} Telemetry`}</span>
      <div class="seg-group">
        <button class="seg-btn ${sideChartMode === 'g5' ? 'active' : ''}" data-side-cm="g5">5h</button>
        <button class="seg-btn ${sideChartMode === 'gw' ? 'active' : ''}" data-side-cm="gw">Wk</button>
        <button class="seg-btn ${sideChartMode === 'vel' ? 'active' : ''}" data-side-cm="vel">%/h</button>
        <button class="seg-btn ${sideChartMode === 'users' ? 'active' : ''}" data-side-cm="users">Users</button>
      </div>
    </div>
    <div class="sp-leg">${legHtml}</div>
    <div class="sp-readout" id="spChartReadout"><span>Hover plot to scrub exact values</span></div>
    <svg id="spTelemetrySvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;cursor:crosshair;touch-action:none;">
      <defs>${defs}</defs>
      ${grid}
      ${body}
      <g id="spScrubGroup" style="display:none;pointer-events:none;"></g>
    </svg>
    ${sideViewMode === 'analysis' ? '' : userFooterHtml}
  </div>`;
}

function renderSideAnalysisView(visibleMembers, elapsedSec) {
  const synced = visibleMembers.filter((m) => m.hasSynced);
  if (synced.length === 0) {
    return `<div class="card" style="text-align:center;color:var(--fg-subtle);">No synced accounts yet.</div>`;
  }
  const nowT = Date.now();
  const winMs = SIDE_RANGE_MS[sideAnaRange] || 86400000;
  const floorT = nowT - winMs;
  const ot = currentState?.roomData?.operatorTelemetry || { operators: [], accounts: [], models: [], roster: [], events: [] };
  const opNames = ot.operators || [];
  const acctNames = ot.accounts || [];
  const modNames = ot.models || [];
  const roster = ot.roster || [];

  const acctColors = {};
  synced.forEach((m, idx) => {
    acctColors[m.displayName] = SIDE_PALETTE[idx % SIDE_PALETTE.length];
  });

  const byOp = opNames.map((name, idx) => {
    const r = roster[idx] || {};
    return {
      idx,
      name,
      isOnline: Boolean(r.isOnline),
      isLiveNow: Boolean(r.isLiveNow),
      curAccts: r.currentAccounts || [],
      lastAcct: r.lastAccount || '',
      totG5: 0,
      totGw: 0,
      bursts: 0,
      byAcct: {},
      byMod: {},
    };
  });

  const squadHourly = new Array(24).fill(0);
  let squadTot = 0;
  let firstEvT = Infinity;

  for (const ev of ot.events || []) {
    const [t, oIdx, aIdx, mIdx, g5, gw] = ev;
    if (t < floorT || t > nowT) continue;
    const op = byOp[oIdx];
    if (!op) continue;
    if (t < firstEvT) firstEvT = t;
    const g5v = Number(g5 || 0);
    const gwv = Number(gw || 0);
    op.totGw += gwv;
    if (g5v > 0) {
      op.totG5 += g5v;
      squadTot += g5v;
      op.bursts += 1;
      const aName = acctNames[aIdx] || 'Account';
      const mName = modNames[mIdx] || 'Gemini';
      op.byAcct[aName] = (op.byAcct[aName] || 0) + g5v;
      op.byMod[mName] = (op.byMod[mName] || 0) + g5v;
      squadHourly[new Date(t).getHours()] += g5v;
    }
  }

  const ranked = byOp
    .filter((o) => o.totG5 > 0 || o.isOnline)
    .sort((a, b) => b.totG5 - a.totG5 || (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0));

  // Smart Next Pool Advisor (Weekly-Bottleneck aware)
  const cands = synced
    .map((m) => {
      const sel = (Array.isArray(m.accounts) && m.accounts[0]) || null;
      const s = sel?.summary || m.summary || {};
      const origR = s.gemini5hResetSec || 0;
      const remR = Math.max(0, origR - elapsedSec);
      const uInfo = getSideUsable5h(m, elapsedSec);
      const g5 = uInfo.usable5h >= 0 ? uInfo.usable5h * 100 : (getSideLivePct(m, 'g5', elapsedSec) ?? 0);
      const wkCapped = Boolean(uInfo.isWeeklyCapped);
      const occOther = Boolean(m.isOnline && m.activeUsers?.length && !m.isSelf);
      const expiringBonus = !wkCapped && !occOther && g5 >= 18 && remR > 0 && remR <= 4500;
      let score =
        g5 +
        (expiringBonus ? 55 : 0) -
        (wkCapped ? 45 : 0) -
        (occOther ? 32 : 0) -
        (m.userCollision ? 50 : 0);
      return { m, name: m.displayName, g5, remR, occOther, expiringBonus, wkCapped, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = cands[0];
  const ps = currentState?.roomData?.poolSummary || {};
  const usablePoolCap = ps.deduplicatedUsableGemini5hTotalPct ?? ps.deduplicatedGemini5hTotalPct ?? 100;
  const poolCount = Math.max(1, ps.distinctPoolCount || synced.length);
  const activeHrs = Math.max(0.5, Math.min(winMs, nowT - (Number.isFinite(firstEvT) ? firstEvT : nowT - 3600000)) / 3600000);
  const velHr = squadTot / activeHrs;
  const rechargeHr = poolCount * 20;
  const runwayStr = velHr <= rechargeHr * 0.92 ? 'Continuous' : `~${(usablePoolCap / Math.max(1, velHr - rechargeHr * 0.5)).toFixed(1)}h`;

  const advisorCardHtml = best
    ? `<div class="card spotlight-box">
        <div class="sp-adv-kicker">
          <span>Smart Rotation Advisor</span>
          <span class="sp-adv-badge ${best.expiringBonus ? 'amber' : ''}">${best.expiringBonus ? 'EXPIRING BONUS' : best.occOther ? 'SHARED' : 'COLLISION-FREE'}</span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
          <span style="font-size:14px;font-weight:600;color:var(--fg);">${escapeHtml(best.name)}</span>
          <span class="mono" style="font-size:12px;font-weight:600;color:#6ee7b7;">${Math.round(best.g5)}% 5h · ${best.remR > 0 ? formatShortDur(best.remR) : 'Ready'}</span>
        </div>
        <div style="margin-top:5px;padding-top:5px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;font-size:10.5px;color:var(--fg-muted);">
          <span>Runway: <b style="color:var(--fg-secondary);">${escapeHtml(runwayStr)}</b></span>
          <span class="mono">${velHr.toFixed(1)}%/h vs ${rechargeHr}%/h</span>
        </div>
      </div>`
    : '';

  const maxOp = Math.max(0.1, ...ranked.map((o) => o.totG5));
  const opRowsHtml = ranked.length
    ? ranked
        .map((op) => {
          const share = squadTot > 0 ? Math.round((op.totG5 / squadTot) * 100) : 0;
          const entries = Object.entries(op.byAcct).sort((a, b) => b[1] - a[1]);
          const ratio = op.totG5 / maxOp;
          const segs = entries.length
            ? entries
                .map(([aN, aV], k) => {
                  const w = (aV / Math.max(0.01, op.totG5)) * (ratio * 100);
                  const c = acctColors[aN] || SIDE_PALETTE[(op.idx + k) % SIDE_PALETTE.length];
                  return `<div style="width:${Math.max(2, w).toFixed(1)}%;height:100%;background:${c};" title="${escapeHtml(`${aN}: ${aV.toFixed(1)}%`)}"></div>`;
                })
                .join('')
            : `<div style="width:2%;height:100%;background:#27272a;"></div>`;

          const acctPills = entries
            .map(([aN, aV], k) => {
              const c = acctColors[aN] || SIDE_PALETTE[(op.idx + k) % SIDE_PALETTE.length];
              return `<span class="mono-tag" style="display:inline-flex;align-items:center;gap:4px;"><span style="width:5px;height:5px;border-radius:50%;background:${c};"></span>${escapeHtml(aN)} ${aV.toFixed(0)}%</span>`;
            })
            .join('');

          const topMod = Object.entries(op.byMod).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
          const where = op.isOnline && op.curAccts.length ? `on ${op.curAccts.join(', ')}` : op.lastAcct ? `last ${op.lastAcct}` : '';

          return `<div class="sp-op-item">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="display:inline-flex;align-items:center;gap:5px;min-width:0;">
                <span class="dot ${op.isOnline ? 'online' : ''} ${op.isLiveNow ? 'live' : ''}"></span>
                <b style="font-size:12px;color:var(--fg);">${escapeHtml(op.name)}</b>
                <span style="font-size:10px;color:var(--fg-subtle);">${escapeHtml(where)}</span>
              </span>
              <span class="mono" style="font-size:11px;color:var(--fg-secondary);"><b>${op.totG5.toFixed(1)}%</b> <span style="color:var(--fg-subtle);">(${share}%)</span></span>
            </div>
            <div class="sp-op-bar">${segs}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
              <span style="display:inline-flex;gap:4px;flex-wrap:wrap;">${acctPills || '<span style="font-size:10px;color:var(--fg-subtle);">0% in window</span>'}</span>
              ${topMod ? `<span class="mono" style="font-size:9.5px;color:var(--fg-subtle);">${escapeHtml(topMod)}</span>` : ''}
            </div>
          </div>`;
        })
        .join('')
    : `<div style="font-size:11px;color:var(--fg-subtle);padding:6px 0;">No burn events in ${escapeHtml(sideAnaRange)} window.</div>`;

  const maxHr = Math.max(0.5, ...squadHourly);
  let peakHr = -1, peakV = 0;
  squadHourly.forEach((v, h) => { if (v > peakV) { peakV = v; peakHr = h; } });
  const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);
  const hmCells = squadHourly
    .map((v, hr) => {
      const bg = v <= 0 ? '#131317' : `rgba(16,185,129,${(0.18 + Math.min(1, v / maxHr) * 0.76).toFixed(2)})`;
      return `<div class="sp-hm-cell" style="background:${bg};" title="${pad2(hr)}:00 · ${v.toFixed(1)}% burned"></div>`;
    })
    .join('');

  return `${advisorCardHtml}
    <div class="card spotlight-box">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:11.5px;font-weight:600;color:var(--fg);">Operator × Account (${escapeHtml(sideAnaRange)})</span>
        <span class="mono" style="font-size:10.5px;color:var(--fg-muted);">${squadTot.toFixed(1)}% tot</span>
      </div>
      ${opRowsHtml}
    </div>
    <div class="card spotlight-box">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:11.5px;font-weight:600;color:var(--fg);">24h Activity Rhythm</span>
        <span class="mono" style="font-size:10px;color:#6ee7b7;">${peakHr >= 0 ? `Peak ${pad2(peakHr)}:00` : 'Idle'}</span>
      </div>
      <div class="sp-hm-grid">${hmCells}</div>
      <div style="display:flex;justify-content:space-between;margin-top:3px;font-family:var(--font-mono);font-size:9px;color:var(--fg-subtle);">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
      </div>
    </div>`;
}

const SIDE_RING_CIRC = 41.469; // 2 * Math.PI * 6.6

function simpleRingColor(frac) {
  if (frac < 0.15) return '#e5534b';
  if (frac < 0.4) return '#e5a03b';
  return '#63b86b';
}

function nativeGroupTitle(name) {
  const s = String(name || '');
  if (/claude|gpt/i.test(s)) return 'Claude and GPT models';
  if (/gemini/i.test(s)) return 'Gemini Models';
  return s;
}

function nativeBucketLabel(name, windowStr) {
  if (windowStr === 'weekly' || /weekly/i.test(name)) return 'Weekly limit';
  if (windowStr === '5h' || /five hour|5h/i.test(name)) return '5h limit';
  return name;
}

function orderBucketsWeeklyFirst(buckets) {
  return [...(buckets || [])].sort((a, b) => {
    const aW = a.window === 'weekly' || String(a.id || '').endsWith('-weekly') ? 0 : 1;
    const bW = b.window === 'weekly' || String(b.id || '').endsWith('-weekly') ? 0 : 1;
    return aW - bW;
  });
}

function renderLocalPreviewCard(localPreview) {
  if (!localPreview || !Array.isArray(localPreview.groups) || localPreview.groups.length === 0) {
    return '';
  }
  const now = Date.now();
  const groupsHtml = localPreview.groups
    .map((g) => {
      const rows = orderBuckets5hFirst(g.buckets || [])
        .map((b) => {
          const frac = b.remaining_fraction ?? 1;
          const pct = Math.round(frac * 100);
          const resetMs = Date.parse(b.reset_time || '');
          const remSec = !Number.isNaN(resetMs) && resetMs > 86400000 ? Math.max(0, Math.floor((resetMs - now) / 1000)) : 0;
          return `<div class="q-item">
            <div class="q-head">
              <div class="q-left">
                <span class="q-name">${escapeHtml(shortBucket(b.name, b.window))}</span>
                <span class="q-reset">${escapeHtml(remSec > 0 ? formatShortDur(remSec) : 'Ready')}</span>
              </div>
              <span class="q-pct">${pct}%</span>
            </div>
            <div class="q-track">
              <div class="q-fill" style="width:${(frac * 100).toFixed(1)}%; background:${statusColor(frac)};"></div>
            </div>
          </div>`;
        })
        .join('');
      return `<div class="g-sec"><div class="g-title">${escapeHtml(g.name)}</div>${rows}</div>`;
    })
    .join('');

  return `<div class="card">
    <div class="card-top">
      <div class="id-group">
        <span class="dot online"></span>
        <span class="u-name">Local Quota</span>
        ${localPreview.maskedEmail ? `<span class="mono-tag">${escapeHtml(localPreview.maskedEmail)}</span>` : ''}
      </div>
      <span class="mono" style="font-size:10.5px; color:var(--fg-subtle);">${localPreview.remainingCredits ?? 0} cr</span>
    </div>
    ${groupsHtml}
  </div>`;
}

function getEffective5h(m, elapsedSec) {
  if (!m.hasSynced) return -1;
  const sel = (Array.isArray(m.accounts) && m.accounts[0]) || null;
  const s = sel?.summary || m.summary || {};
  const rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
  if (s.gemini5hResetSec > 0 && rem === 0) return 1;
  return s.gemini5h ?? 1;
}

function getSideUsable5h(m, elapsedSec) {
  if (!m.hasSynced) return { raw5h: -1, usable5h: -1, effGw: null, isWeeklyCapped: false };
  const raw5h = getEffective5h(m, elapsedSec);
  const sel = (Array.isArray(m.accounts) && m.accounts[0]) || null;
  const s = sel?.summary || m.summary || {};
  if (s.geminiWeekly === null || s.geminiWeekly === undefined) {
    return { raw5h, usable5h: raw5h, effGw: null, isWeeklyCapped: false };
  }
  const gwRem = Math.max(0, (s.geminiWeeklyResetSec || 0) - elapsedSec);
  const effGw = s.geminiWeeklyResetSec > 0 && gwRem === 0 ? 1 : s.geminiWeekly;
  const lowThresh = currentState?.roomData?.room?.lowThreshold || 0.15;
  const usable5h = Math.min(raw5h, Math.min(1, effGw * 3.2));
  const isWeeklyCapped = effGw <= lowThresh || (raw5h - usable5h >= 0.15 && effGw < 0.25);
  return { raw5h, usable5h, effGw, isWeeklyCapped };
}

function sortMembers(list, elapsedSec) {
  return [...list].sort((a, b) => {
    if (sortMode === 'recent') {
      if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
      return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
    }
    const aU = getSideUsable5h(a, elapsedSec);
    const bU = getSideUsable5h(b, elapsedSec);
    if (Math.abs(bU.usable5h - aU.usable5h) > 0.005) return bU.usable5h - aU.usable5h;
    const aGw = aU.effGw ?? 1;
    const bGw = bU.effGw ?? 1;
    if (Math.abs(bGw - aGw) > 0.01) return bGw - aGw;
    if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
    return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
  });
}

function render() {
  const root = document.getElementById('root');
  if (!root || !currentState) return;

  if (!currentState.configured) {
    const srvDefault = currentState.serverUrl || '';
    const invDefault = currentState.defaultInviteCode || '';
    root.innerHTML = `
      <div class="head">
        <div class="brand-line">
          <div class="brand-mark">${ICONS.radar}</div>
          <div>
            <div class="room-title">Quota Radar</div>
            <div class="sub-line" style="margin-top:1px;">Connect shared room telemetry</div>
          </div>
        </div>
      </div>
      ${currentState.actionError ? `<div class="err-banner">${escapeHtml(currentState.actionError)}</div>` : ''}
      <div class="card">
        <div class="tabs">
          <button class="tab ${setupTab === 'join' ? 'active' : ''}" data-action="tab-join">Join Room</button>
          <button class="tab ${setupTab === 'create' ? 'active' : ''}" data-action="tab-create">Create Room</button>
        </div>
        <div class="field">
          <label>Server URL</label>
          <input id="fServerUrl" class="mono" placeholder="https://agy-radar.vercel.app" value="${escapeHtml(srvDefault)}" />
        </div>
        ${
          setupTab === 'join'
            ? `<div class="field">
                <label>Invite Code</label>
                <input id="fInviteCode" class="mono" placeholder="AGY-XXXXXX" value="${escapeHtml(invDefault)}" />
              </div>`
            : `<div class="field">
                <label>Room Name</label>
                <input id="fRoomName" value="Antigravity Squad" />
              </div>`
        }
        <div class="field">
          <label>Your Name</label>
          <input id="fDisplayName" placeholder="e.g. Mt Hyz" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center; height:30px;"
          ${busy ? 'disabled' : ''} data-action="${setupTab === 'join' ? 'submit-join' : 'submit-create'}">
          ${busy ? 'Connecting...' : setupTab === 'join' ? 'Join Room' : 'Create Room'}
        </button>
      </div>
      ${renderLocalPreviewCard(currentState.localPreview)}
    `;
    bindEvents();
    return;
  }

  const room = currentState.roomData?.room || currentState.profile || {};
  const members = currentState.roomData?.members || [];
  const elapsedSec = Math.max(0, Math.floor((Date.now() - lastStateMs) / 1000));
  const serverOrigin = (currentState.serverUrl || '').replace(/\/+$/, '');
  const inviteCode = room.inviteCode || '';
  const ps1Cmd = `curl.exe -fsSL "${serverOrigin}/install.ps1?invite=${inviteCode}" | Out-String | iex`;
  const shCmd = `curl -fsSL "${serverOrigin}/install.sh?invite=${inviteCode}" | sh`;

  const inviteDrawer = showInviteBox
    ? `<div class="card">
        <div style="font-weight:600; font-size:12px; margin-bottom:4px;">Invite Friends (${escapeHtml(inviteCode)})</div>
        <div style="font-size:11px; color:var(--fg-muted); margin-bottom:7px;">
          Click any snippet to copy:
        </div>
        <div style="font-size:10.5px; color:var(--fg-subtle);">Windows PowerShell</div>
        <div class="code-snippet" data-copy="${escapeHtml(ps1Cmd)}">${escapeHtml(ps1Cmd)}</div>
        <div style="font-size:10.5px; color:var(--fg-subtle); margin-top:6px;">macOS / Linux</div>
        <div class="code-snippet" data-copy="${escapeHtml(shCmd)}">${escapeHtml(shCmd)}</div>
        ${
          room.dashboardUrl
            ? `<div style="font-size:10.5px; color:var(--fg-subtle); margin-top:6px;">Web Dashboard</div>
               <div class="code-snippet" data-copy="${escapeHtml(room.dashboardUrl)}">${escapeHtml(room.dashboardUrl)}</div>`
            : ''
        }
      </div>`
    : '';

  const visibleMembers = sortMembers(members.filter((m) => !m.effectiveHidden), elapsedSec);
  const hiddenMembers = sortMembers(members.filter((m) => m.effectiveHidden), elapsedSec);
  const selfMember = members.find((m) => m.isSelf) || null;

  let bestAvail = null;
  for (const m of visibleMembers) {
    if (!m.hasSynced) continue;
    const u = getSideUsable5h(m, elapsedSec);
    if (!bestAvail || u.usable5h > bestAvail.val) bestAvail = { name: m.displayName, val: u.usable5h };
  }
  const ps = currentState.roomData?.poolSummary || {};
  const sideUsableCap = ps.deduplicatedUsableGemini5hTotalPct ?? ps.deduplicatedGemini5hTotalPct ?? 0;

  const miniRibbonHtml =
    visibleMembers.length >= 1
      ? `${
          sideViewMode !== 'simple' && visibleMembers.length >= 2
            ? `<div class="mini-ribbon spotlight-box">
                <div class="mini-cell">
                  <div class="mini-kicker">Best Usable 5h</div>
                  <div class="mini-val-row">
                    <span class="mini-val" id="spBestVal">${bestAvail ? `${Math.round(bestAvail.val * 100)}%` : '—'}</span>
                    <span class="mini-sub" id="spBestSub">${bestAvail ? escapeHtml(bestAvail.name) : ''}</span>
                  </div>
                </div>
                <div class="mini-cell">
                  <div class="mini-kicker">Usable 5h</div>
                  <div class="mini-val-row">
                    <span class="mini-val">${ps.distinctPoolCount ? `${sideUsableCap}%` : '—'}</span>
                    <span class="mini-sub">${ps.distinctPoolCount || visibleMembers.length} pools</span>
                  </div>
                </div>
              </div>`
            : ''
        }
        <div class="bar-row">
          <div class="seg-group">
            <button class="seg-btn ${sideViewMode === 'simple' ? 'active' : ''}" data-side-view="simple">Simple</button>
            <button class="seg-btn ${sideViewMode === 'cards' ? 'active' : ''}" data-side-view="cards">Cards</button>
            <button class="seg-btn ${sideViewMode === 'analysis' ? 'active' : ''}" data-side-view="analysis">Analysis</button>
          </div>
          ${
            sideViewMode === 'analysis'
              ? `<div class="seg-group">
                  <button class="seg-btn ${sideAnaRange === '6h' ? 'active' : ''}" data-side-range="6h">6h</button>
                  <button class="seg-btn ${sideAnaRange === '24h' ? 'active' : ''}" data-side-range="24h">24h</button>
                  <button class="seg-btn ${sideAnaRange === '7d' ? 'active' : ''}" data-side-range="7d">7d</button>
                </div>`
              : `<div class="seg-group">
                  <button class="seg-btn ${sortMode === 'best5h' ? 'active' : ''}" data-sort="best5h">Best 5h</button>
                  <button class="seg-btn ${sortMode === 'recent' ? 'active' : ''}" data-sort="recent">Recent</button>
                </div>`
          }
        </div>`
      : '';

  function renderMemberCard(m, inHiddenTray) {
    const selAcct = (Array.isArray(m.accounts) && m.accounts[0]) || null;
    const dispGroups = selAcct?.groups?.length ? selAcct.groups : m.groups || [];
    const dispCredits = selAcct ? selAcct.remainingCredits ?? 0 : m.remainingCredits ?? 0;
    const dispModel = selAcct ? selAcct.lastModel || '' : m.lastModel || '';
    const dispUsedAt = selAcct
      ? selAcct.lastUsedAt || selAcct.lastSyncedAt || m.lastUsedAt || m.lastSyncedAt
      : m.lastUsedAt || m.lastSyncedAt;
    const isAcctActive = selAcct ? Boolean(selAcct.isActive) : Boolean(m.isOnline);
    const isAcctLiveNow = selAcct ? Boolean(selAcct.isLiveNow) : Boolean(m.isLiveNow);
    const isAcctNoSync = selAcct
      ? selAcct.isNoSync !== undefined
        ? Boolean(selAcct.isNoSync)
        : selAcct.syncState !== 'active'
      : Boolean(m.isNoSync);
    const dispEmail = selAcct?.maskedEmail || m.maskedEmail || '';
    const showEmailTag = dispEmail && dispEmail.toLowerCase() !== String(m.displayName || '').toLowerCase();

    const poolInfo = selAcct?.pool || m.pool || null;
    const tierStr =
      m.planOverride ||
      (poolInfo?.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '');
    const tierCls = tierStr === 'Ultra' ? 'ultra' : '';

    const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
    const lastUser = m.lastUser || null;
    const agoHtml = `<span data-live-ago="${dispUsedAt || 0}">${escapeHtml(formatAgo(dispUsedAt))}</span>`;

    let metaStripHtml = '';
    if (!m.hasSynced) {
      metaStripHtml = `<div class="meta-strip"><span>Awaiting sync</span></div>`;
    } else if (m.userCollision && activeUsers.length >= 2) {
      metaStripHtml = `<div class="meta-strip collision">
        <span>Collision: <b style="color:#fecaca;">${escapeHtml(activeUsers.join(' & '))}</b> · ${agoHtml}</span>
        ${dispModel ? `<span class="model-tag">${escapeHtml(dispModel)}</span>` : ''}
      </div>`;
    } else if (isAcctActive) {
      const who = activeUsers[0]
        ? `In use by <span class="op-name">${escapeHtml(activeUsers[0])}</span> · `
        : 'Active · ';
      metaStripHtml = `<div class="meta-strip">
        <span>${who}${agoHtml}</span>
        ${dispModel ? `<span class="model-tag">${escapeHtml(dispModel)}</span>` : ''}
      </div>`;
    } else if (!isAcctNoSync) {
      const idleWho = lastUser?.name
        ? `Idle: <span class="op-name">${escapeHtml(lastUser.name)}</span> · `
        : 'Idle · ';
      metaStripHtml = `<div class="meta-strip">
        <span>${idleWho}${agoHtml}</span>
        ${dispModel ? `<span class="model-tag">${escapeHtml(dispModel)}</span>` : ''}
      </div>`;
    } else {
      const verb = m.lastTouchWasCheckOnly ? 'Checked:' : m.lastCook ? 'Cooked:' : 'Last:';
      const lastWho = lastUser?.name
        ? `${verb} <span class="op-name">${escapeHtml(lastUser.name)}</span> · `
        : 'Used ';
      metaStripHtml = `<div class="meta-strip">
        <span>${lastWho}${agoHtml}<span class="nosync-badge">No sync</span></span>
        ${dispModel ? `<span class="model-tag">${escapeHtml(dispModel)}</span>` : ''}
      </div>`;
    }

    const sharedNoteHtml =
      m.hasSynced && poolInfo?.status === 'shared'
        ? `<div class="shared-note" title="${escapeHtml(poolInfo.tooltip || '')}">Shared family pool${
            poolInfo.sharedBurnBreakdown?.length
              ? ` · ${poolInfo.sharedBurnBreakdown.map((b) => `${escapeHtml(b.name)} ${b.weeklyUsedPct}% wk`).join(' / ')}`
              : ''
          }</div>`
        : '';

    const groupsHtml = dispGroups
      .map((g) => {
        const rows = orderBuckets5hFirst(g.buckets || [])
          .map((b) => {
            const origSec = b.resets_in_seconds || 0;
            const remSec = Math.max(0, origSec - elapsedSec);
            const autoReset = b.was_auto_reset || (origSec > 0 && remSec === 0);
            const baseFrac = b.effective_remaining_fraction ?? b.remaining_fraction ?? 1;
            const frac = !m.hasSynced ? 1 : autoReset ? 1 : baseFrac;
            const pct = Math.round(frac * 100);
            const resetStr = !m.hasSynced
              ? '—'
              : autoReset
              ? 'Reset 100%'
              : remSec > 0
              ? formatShortDur(remSec)
              : 'Ready';
            return `<div class="q-item" data-bucket-synced="${m.hasSynced ? '1' : '0'}" data-orig-sec="${origSec}" data-orig-frac="${baseFrac}" data-auto-reset="${b.was_auto_reset ? '1' : '0'}">
              <div class="q-head">
                <div class="q-left">
                  <span class="q-name">${escapeHtml(shortBucket(b.name, b.window))}</span>
                  <span class="q-reset" data-role="reset">${escapeHtml(resetStr)}</span>
                </div>
                <span class="q-pct" data-role="pct">${m.hasSynced ? `${pct}%` : '—'}</span>
              </div>
              <div class="q-track">
                <div class="q-fill ${isAcctLiveNow ? 'live-sheen' : ''}" data-role="fill" style="width:${m.hasSynced ? (frac * 100).toFixed(1) : '0'}%; background:${statusColor(frac)};"></div>
              </div>
            </div>`;
          })
          .join('');
        return `<div class="g-sec"><div class="g-title">${escapeHtml(g.name)}</div>${rows}</div>`;
      })
      .join('');

    const isMenuOpen = openMenuMemberId === m.id;
    const menuHtml = `<div class="menu-wrap">
      <button class="menu-btn ${isMenuOpen ? 'open' : ''}" data-open-menu="${escapeHtml(m.id)}" title="Options">${ICONS.dots}</button>
      ${
        isMenuOpen
          ? `<div class="menu-pop">
              <button class="menu-item" data-start-rename="${escapeHtml(m.id)}"><span>Rename card</span></button>
              <button class="menu-item" data-cycle-plan="${escapeHtml(m.id)}" data-cur-plan="${escapeHtml(m.planOverride || '')}"><span>Cycle plan</span><span class="mono" style="font-size:10px;color:var(--fg-subtle);">${escapeHtml(m.planOverride || 'Auto')}</span></button>
              ${
                m.isSelf
                  ? `<button class="menu-item" data-action="switch-cli"><span>Switch CLI account</span></button>`
                  : ''
              }
              <div class="menu-sep"></div>
              <button class="menu-item" data-vis-mem="${escapeHtml(m.id)}" data-vis-acct="" data-vis-hide="${inHiddenTray ? '0' : '1'}"><span>${inHiddenTray ? 'Unhide card' : 'Hide from room'}</span></button>
            </div>`
          : ''
      }
    </div>`;

    const titleHtml =
      renamingMemberId === m.id
        ? `<input id="renameInput" class="inline-inp" value="${escapeHtml(m.displayName)}" maxlength="40" />
           <button class="btn btn-primary" style="height:21px;padding:0 6px;font-size:10.5px;" data-save-rename="${escapeHtml(m.id)}">Save</button>
           <button class="btn" style="height:21px;padding:0 6px;font-size:10.5px;" data-cancel-rename="1">Cancel</button>`
        : `<span class="dot ${isAcctActive ? 'online' : ''} ${isAcctLiveNow ? 'live' : ''}" title="${isAcctLiveNow ? 'Prompted <15m ago' : isAcctActive ? 'Signed in (5h window)' : isAcctNoSync ? 'Switched / No sync' : 'Idle >5h'}"></span>
           <span class="u-name">${escapeHtml(m.displayName)}</span>
           ${m.isSelf ? `<span class="you-tag">(you)</span>` : ''}
           ${showEmailTag ? `<span class="mono-tag">${escapeHtml(dispEmail)}</span>` : ''}`;

    return `<div class="card spotlight-box ${isMenuOpen ? 'menu-open' : ''} ${inHiddenTray ? 'dimmed' : ''}">
      <div class="card-top">
        <div class="id-group">${titleHtml}</div>
        <div class="card-top-right">
          ${
            tierStr
              ? `<span class="tier-tag ${tierCls}" title="Click to cycle plan" data-cycle-plan="${escapeHtml(m.id)}" data-cur-plan="${escapeHtml(m.planOverride || '')}">${escapeHtml(tierStr)}</span>`
              : ''
          }
          ${menuHtml}
        </div>
      </div>
      ${metaStripHtml}
      ${sharedNoteHtml}
      ${groupsHtml}
      <div class="foot">
        <span>${escapeHtml(m.burnRate?.paceNote || 'Idle')}</span>
        <span style="display:inline-flex; align-items:center; gap:8px;">
          ${renderSparkline(m, elapsedSec)}
          <span style="${dispCredits > 0 ? 'color:var(--fg-secondary);' : ''}">${dispCredits} cr</span>
        </span>
      </div>
    </div>`;
  }

  function renderSimpleMemberCard(m, inHiddenTray) {
    const selAcct = (Array.isArray(m.accounts) && m.accounts[0]) || null;
    const dispGroups = selAcct?.groups?.length ? selAcct.groups : m.groups || [];
    const dispCredits = selAcct ? selAcct.remainingCredits ?? 0 : m.remainingCredits ?? 0;
    const isAcctActive = selAcct ? Boolean(selAcct.isActive) : Boolean(m.isOnline);
    const isAcctLiveNow = selAcct ? Boolean(selAcct.isLiveNow) : Boolean(m.isLiveNow);
    const isAcctNoSync = selAcct
      ? selAcct.isNoSync !== undefined
        ? Boolean(selAcct.isNoSync)
        : selAcct.syncState !== 'active'
      : Boolean(m.isNoSync);
    const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
    const lastUser = m.lastUser || null;

    let whoSub = '';
    if (!m.hasSynced) {
      whoSub = '· Awaiting sync';
    } else if (m.userCollision && activeUsers.length >= 2) {
      whoSub = `· <span style="color:#f87171;">${escapeHtml(activeUsers.join(' & '))}</span>`;
    } else if (isAcctActive && activeUsers[0]) {
      whoSub = `· ${escapeHtml(activeUsers[0])}`;
    } else if (isAcctNoSync) {
      whoSub = lastUser?.name ? `· ${escapeHtml(lastUser.name)} (no sync)` : '· No sync';
    } else if (lastUser?.name) {
      whoSub = `· ${escapeHtml(lastUser.name)}`;
    }

    const isMenuOpen = openMenuMemberId === m.id;
    const menuHtml = `<div class="menu-wrap">
      <button class="menu-btn ${isMenuOpen ? 'open' : ''}" data-open-menu="${escapeHtml(m.id)}" title="Options">${ICONS.dots}</button>
      ${
        isMenuOpen
          ? `<div class="menu-pop">
              <button class="menu-item" data-start-rename="${escapeHtml(m.id)}"><span>Rename card</span></button>
              <button class="menu-item" data-cycle-plan="${escapeHtml(m.id)}" data-cur-plan="${escapeHtml(m.planOverride || '')}"><span>Cycle plan</span><span class="mono" style="font-size:10px;color:var(--fg-subtle);">${escapeHtml(m.planOverride || 'Auto')}</span></button>
              ${
                m.isSelf
                  ? `<button class="menu-item" data-action="switch-cli"><span>Switch CLI account</span></button>`
                  : ''
              }
              <div class="menu-sep"></div>
              <button class="menu-item" data-vis-mem="${escapeHtml(m.id)}" data-vis-acct="" data-vis-hide="${inHiddenTray ? '0' : '1'}"><span>${inHiddenTray ? 'Unhide card' : 'Hide from room'}</span></button>
            </div>`
          : ''
      }
    </div>`;

    const headLeftHtml =
      renamingMemberId === m.id
        ? `<input id="renameInput" class="inline-inp" value="${escapeHtml(m.displayName)}" maxlength="40" />
           <button class="btn btn-primary" style="height:21px;padding:0 6px;font-size:10.5px;" data-save-rename="${escapeHtml(m.id)}">Save</button>
           <button class="btn" style="height:21px;padding:0 6px;font-size:10.5px;" data-cancel-rename="1">Cancel</button>`
        : `<span class="ag-s-dot ${isAcctActive ? 'online' : ''} ${isAcctLiveNow ? 'live' : ''}"></span>
           <span class="ag-s-acct ${m.isSelf ? 'self' : ''}">${escapeHtml(m.displayName)}</span>
           ${whoSub ? `<span class="ag-s-who">${whoSub}</span>` : ''}`;

    const groupsHtml = !m.hasSynced
      ? `<div style="font-size:11.5px;color:#76767f;padding:3px 0;">Awaiting initial sync</div>`
      : dispGroups
          .map((g) => {
            const rows = orderBucketsWeeklyFirst(g.buckets || [])
              .map((b) => {
                const origSec = b.resets_in_seconds || 0;
                const remSec = Math.max(0, origSec - elapsedSec);
                const autoReset = b.was_auto_reset || (origSec > 0 && remSec === 0);
                const baseFrac = b.effective_remaining_fraction ?? b.remaining_fraction ?? 1;
                const frac = Math.max(0, Math.min(1, autoReset ? 1 : baseFrac));
                const pct = Math.round(frac * 100);
                const showReset = remSec > 0 && pct < 100 && !autoReset;
                const dashOffset = (SIDE_RING_CIRC * (1 - frac)).toFixed(2);
                const ringCol = simpleRingColor(frac);

                return `<div class="ag-s-row" data-simple-synced="1" data-orig-sec="${origSec}" data-orig-frac="${baseFrac}" data-auto-reset="${b.was_auto_reset ? '1' : '0'}">
                  <div class="ag-s-left">
                    <span class="ag-s-bname">${escapeHtml(nativeBucketLabel(b.name, b.window))}</span>
                    <span class="ag-s-reset" data-role="s-reset" style="${showReset ? '' : 'display:none;'}">${showReset ? escapeHtml(`Resets in ${formatShortDur(remSec)}`) : ''}</span>
                  </div>
                  <div class="ag-s-right">
                    <span class="ag-s-pct" data-role="s-pct">${pct}% left</span>
                    <svg class="ag-s-ring" viewBox="0 0 18 18" aria-hidden="true">
                      <circle cx="9" cy="9" r="6.6" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="2.1" />
                      <circle data-role="s-arc" cx="9" cy="9" r="6.6" fill="none" stroke="${ringCol}" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="41.47" stroke-dashoffset="${dashOffset}" transform="rotate(-90 9 9)" />
                    </svg>
                  </div>
                </div>`;
              })
              .join('');
            return `<div class="ag-s-group"><div class="ag-s-gtitle">${escapeHtml(nativeGroupTitle(g.name))}</div>${rows}</div>`;
          })
          .join('');

    const creditsHtml =
      m.hasSynced && dispCredits > 0
        ? `<div class="ag-s-group"><div class="ag-s-row"><div class="ag-s-left"><span class="ag-s-bname">AI Credits</span></div><div class="ag-s-right"><span class="ag-s-pct">${dispCredits} left</span></div></div></div>`
        : '';

    return `<div class="ag-simple-card ${inHiddenTray ? 'dimmed' : ''}">
      <div class="ag-s-head">
        <div class="ag-s-ident">${headLeftHtml}</div>
        ${menuHtml}
      </div>
      ${groupsHtml}
      ${creditsHtml}
    </div>`;
  }

  const activeCardRenderer = sideViewMode === 'simple' ? renderSimpleMemberCard : renderMemberCard;
  const cardsHtml = visibleMembers.map((m) => activeCardRenderer(m, false)).join('');
  const hiddenSectionHtml =
    hiddenMembers.length > 0
      ? `<button class="hidden-toggle" data-action="toggle-hidden-cards">${
          showHiddenCards
            ? `Hide ${hiddenMembers.length} archived card${hiddenMembers.length === 1 ? '' : 's'}`
            : `Show ${hiddenMembers.length} hidden card${hiddenMembers.length === 1 ? '' : 's'}`
        }</button>${showHiddenCards ? hiddenMembers.map((m) => activeCardRenderer(m, true)).join('') : ''}`
      : '';

  let rotationBannerHtml = '';
  if (selfMember && selfMember.hasSynced && !currentState.cliAccountMismatch) {
    const selfU = getSideUsable5h(selfMember, elapsedSec);
    if (selfU.usable5h >= 0 && selfU.usable5h <= 0.30) {
      const altPool = visibleMembers
        .filter((cand) => {
          if (cand.id === selfMember.id || !cand.hasSynced || cand.userCollision) return false;
          const occOther = Boolean(cand.isOnline && cand.activeUsers?.length && !cand.isSelf);
          if (occOther) return false;
          const u = getSideUsable5h(cand, elapsedSec);
          return !u.isWeeklyCapped && u.usable5h >= 0.75;
        })
        .map((cand) => {
          const u = getSideUsable5h(cand, elapsedSec);
          return {
            name: cand.displayName,
            usablePct: Math.round(u.usable5h * 100),
            gwPct: u.effGw !== null ? Math.round(u.effGw * 100) : 100,
          };
        })
        .sort((a, b) => b.usablePct - a.usablePct || b.gwPct - a.gwPct)[0];

      if (altPool) {
        const rotKey = `${selfMember.id}:${getSideBucketResetMs(selfMember, 'g5') || 'cur'}`;
        if (!dismissedSideRotKeys.has(rotKey)) {
          rotationBannerHtml = `<div class="rot-banner">
            <span style="min-width:0;">
              <b>${escapeHtml(selfMember.displayName)}</b> at <b class="mono">${Math.round(selfU.usable5h * 100)}%</b> 5h · Free pool: <b>${escapeHtml(altPool.name)}</b> (<b class="mono" style="color:#6ee7b7;">${altPool.usablePct}%</b>)
            </span>
            <span class="btn-row" style="flex-shrink:0;">
              <button class="btn" style="height:22px;padding:0 6px;font-size:10.5px;" ${busy ? 'disabled' : ''} data-action="switch-cli" title="Switch CLI after changing IDE account">Switch CLI</button>
              <button class="btn btn-icon" style="height:22px;width:22px;" data-dismiss-rot="${escapeHtml(rotKey)}" title="Dismiss for this 5h window">&times;</button>
            </span>
          </div>`;
        }
      }
    }
  }

  const mismatchBannerHtml = currentState.cliAccountMismatch
    ? `<div class="warn-banner">
        <div><b>Account switched in IDE?</b> <code class="mono">${escapeHtml(currentState.mismatchEmail || 'CLI')}</code> had 0% quota change on your last prompt and is frozen at <b>No sync</b>.</div>
        <div class="btn-row">
          <button class="btn btn-primary" ${busy ? 'disabled' : ''} data-action="switch-cli">Switch CLI Account</button>
          ${
            selfMember
              ? `<button class="btn" data-vis-mem="${escapeHtml(selfMember.id)}" data-vis-acct="" data-vis-hide="1">Hide card</button>`
              : ''
          }
        </div>
      </div>`
    : '';

  root.innerHTML = `
    <div class="head">
      <div class="brand-col">
        <div class="brand-line">
          <div class="brand-mark">${ICONS.radar}</div>
          <span class="room-title">${escapeHtml(room.name || 'Quota Radar')}</span>
          ${inviteCode ? `<button class="code-chip" data-copy="${escapeHtml(inviteCode)}" title="Copy invite code">${escapeHtml(inviteCode)}</button>` : ''}
        </div>
        <div class="sub-line">
          ${
            editingMyName
              ? `<input id="myNameInput" class="inline-inp" style="width:92px;" value="${escapeHtml(currentState.myUserName || '')}" maxlength="32" />
                 <button class="btn btn-primary" style="height:20px;padding:0 6px;font-size:10px;" data-action="save-my-name">Save</button>
                 <button class="btn" style="height:20px;padding:0 5px;font-size:10px;" data-action="cancel-my-name">Cancel</button>`
              : `<span class="me-chip" title="Edit your personal Used-by name" data-action="edit-my-name">Operator: <b style="color:var(--fg-secondary);">${escapeHtml(currentState.myUserName || 'Member')}</b></span>
                 <span style="color:var(--border-strong);">·</span>
                 <span class="me-chip" title="Toggle silent background post-prompt sync (60s cooldown)" data-action="toggle-auto-sync" style="display:inline-flex;align-items:center;gap:4px;"><span class="dot ${currentState.autoSyncEnabled !== false ? 'online' : ''}" style="width:5px;height:5px;box-shadow:none;"></span><span>Auto: <b style="color:var(--fg-secondary);">${currentState.autoSyncEnabled !== false ? 'Silent' : 'Paused'}</b></span></span>`
          }
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" ${busy ? 'disabled' : ''} data-action="sync">${ICONS.sync}<span>${busy ? 'Syncing' : 'Sync'}</span></button>
        <button class="btn btn-icon" data-action="toggle-invite" title="Invite">${ICONS.plus}</button>
        ${canOpenLinks && room.dashboardUrl ? `<button class="btn btn-icon" data-action="open-web" title="Open Web Dashboard">${ICONS.ext}</button>` : ''}
        <button class="btn btn-icon" data-action="disconnect" title="Switch Room">${ICONS.swap}</button>
      </div>
    </div>
    ${currentState.roomError ? `<div class="err-banner">${escapeHtml(currentState.roomError)}</div>` : ''}
    ${currentState.actionError ? `<div class="err-banner">${escapeHtml(currentState.actionError)}</div>` : ''}
    ${mismatchBannerHtml}
    ${rotationBannerHtml}
    ${inviteDrawer}
    ${miniRibbonHtml}
    ${
      sideViewMode === 'analysis'
        ? renderSideAnalysisView(visibleMembers, elapsedSec)
        : `${cardsHtml || (hiddenMembers.length === 0 ? renderLocalPreviewCard(currentState.localPreview) : '')}${hiddenSectionHtml}`
    }
    ${sideViewMode === 'simple' ? '' : renderSideTelemetryCard(visibleMembers, elapsedSec)}
  `;
  bindEvents();
  updateSpotlights();
}

function tickLiveDomOnly() {
  if (!currentState?.configured) return;
  const elapsedSec = Math.max(0, Math.floor((Date.now() - lastStateMs) / 1000));

  document.querySelectorAll('[data-live-ago]').forEach((el) => {
    const ts = Number(el.getAttribute('data-live-ago') || 0);
    if (ts > 0) el.textContent = formatAgo(ts);
  });

  document.querySelectorAll('[data-bucket-synced="1"]').forEach((wrap) => {
    const origSec = Number(wrap.getAttribute('data-orig-sec') || 0);
    const origFrac = Number(wrap.getAttribute('data-orig-frac') || 1);
    const autoR = wrap.getAttribute('data-auto-reset') === '1';
    const remSec = Math.max(0, origSec - elapsedSec);
    const justReset = origSec > 0 && remSec === 0;
    const frac = autoR || justReset ? 1 : origFrac;
    const pct = Math.round(frac * 100);

    const resetEl = wrap.querySelector('[data-role="reset"]');
    const pctEl = wrap.querySelector('[data-role="pct"]');
    const fillEl = wrap.querySelector('[data-role="fill"]');
    if (resetEl) {
      resetEl.textContent = autoR || justReset ? 'Reset 100%' : remSec > 0 ? formatShortDur(remSec) : 'Ready';
    }
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) {
      fillEl.style.width = `${Math.max(0, Math.min(100, frac * 100)).toFixed(1)}%`;
      fillEl.style.background = statusColor(frac);
    }
  });

  document.querySelectorAll('[data-simple-synced="1"]').forEach((wrap) => {
    const origSec = Number(wrap.getAttribute('data-orig-sec') || 0);
    const origFrac = Number(wrap.getAttribute('data-orig-frac') || 1);
    const autoR = wrap.getAttribute('data-auto-reset') === '1';
    const remSec = Math.max(0, origSec - elapsedSec);
    const justReset = origSec > 0 && remSec === 0;
    const frac = Math.max(0, Math.min(1, autoR || justReset ? 1 : origFrac));
    const pct = Math.round(frac * 100);

    const resetEl = wrap.querySelector('[data-role="s-reset"]');
    const pctEl = wrap.querySelector('[data-role="s-pct"]');
    const arcEl = wrap.querySelector('[data-role="s-arc"]');

    if (resetEl) {
      if (remSec > 0 && pct < 100 && !autoR && !justReset) {
        resetEl.textContent = `Resets in ${formatShortDur(remSec)}`;
        resetEl.style.display = '';
      } else {
        resetEl.textContent = '';
        resetEl.style.display = 'none';
      }
    }
    if (pctEl) pctEl.textContent = `${pct}% left`;
    if (arcEl) {
      arcEl.setAttribute('stroke-dashoffset', (SIDE_RING_CIRC * (1 - frac)).toFixed(2));
      arcEl.setAttribute('stroke', simpleRingColor(frac));
    }
  });
}

function bindEvents() {
  document.querySelectorAll('[data-dismiss-rot]').forEach((btn) => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const rk = btn.getAttribute('data-dismiss-rot') || '';
      if (rk) dismissedSideRotKeys.add(rk);
      render();
    };
  });

  document.querySelectorAll('[data-open-menu]').forEach((btn) => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const id = btn.getAttribute('data-open-menu') || '';
      openMenuMemberId = openMenuMemberId === id ? '' : id;
      render();
    };
  });

  document.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.onclick = () => {
      sortMode = btn.getAttribute('data-sort') || 'best5h';
      render();
    };
  });

  document.querySelectorAll('[data-side-view]').forEach((btn) => {
    btn.onclick = () => {
      const next = btn.getAttribute('data-side-view') || 'simple';
      sideViewMode = next;
      if (next === 'analysis' && sideChartMode !== 'users') sideChartMode = 'users';
      else if (next !== 'analysis' && sideChartMode === 'users') sideChartMode = 'g5';
      render();
    };
  });

  document.querySelectorAll('[data-side-range]').forEach((btn) => {
    btn.onclick = () => {
      sideAnaRange = btn.getAttribute('data-side-range') || '24h';
      render();
    };
  });

  document.querySelectorAll('[data-side-cm]').forEach((btn) => {
    btn.onclick = () => {
      sideChartMode = btn.getAttribute('data-side-cm') || 'g5';
      render();
    };
  });

  const allSideIds = Array.from(document.querySelectorAll('[data-side-leg]')).map((el) =>
    el.getAttribute('data-side-leg')
  );
  document.querySelectorAll('[data-side-leg]').forEach((pill) => {
    pill.onclick = () => {
      const id = pill.getAttribute('data-side-leg') || '';
      if (!id) return;
      if (sideMutedIds.has(id)) {
        sideMutedIds.delete(id);
      } else {
        const visCount = allSideIds.filter((x) => !sideMutedIds.has(x)).length;
        if (visCount <= 1) sideMutedIds.clear();
        else sideMutedIds.add(id);
      }
      render();
    };
  });

  const spSvg = document.getElementById('spTelemetrySvg');
  const spScrub = document.getElementById('spScrubGroup');
  const spReadout = document.getElementById('spChartReadout');
  if (spSvg && spScrub && spReadout && activeSidePlot) {
    spSvg.onpointermove = (ev) => {
      if (!activeSidePlot || activeSidePlot.series.length === 0) return;
      const rect = spSvg.getBoundingClientRect();
      const rawX = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * activeSidePlot.W;
      const rawY = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * activeSidePlot.H;
      const cx = Math.max(activeSidePlot.padL, Math.min(activeSidePlot.W - activeSidePlot.padR, rawX));
      const hoverT = activeSidePlot.minT + ((cx - activeSidePlot.padL) / activeSidePlot.plotW) * activeSidePlot.span;
      let ov = `<line x1="${cx.toFixed(1)}" y1="${activeSidePlot.padT}" x2="${cx.toFixed(1)}" y2="${activeSidePlot.padT + activeSidePlot.plotH}" stroke="#71717a" stroke-width="1" stroke-dasharray="2 2" />`;
      const parts = [];
      let sideGapCands = [];
      activeSidePlot.series.forEach((s) => {
        const v = s.evalAt(hoverT);
        const cy = s.toY(v);
        if (sideChartMode !== 'vel') {
          ov += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3" fill="#09090b" stroke="${s.stroke}" stroke-width="1.6" />`;
        }
        if ((sideChartMode === 'g5' || sideChartMode === 'gw') && Array.isArray(s.burnSessions)) {
          const padMs = Math.max(120000, activeSidePlot.span * 0.015);
          s.burnSessions.forEach((bs) => {
            if (hoverT >= bs.startT - padMs && hoverT <= bs.endT + padMs) {
              sideGapCands.push({ s, bs, yDist: Math.abs(cy - rawY) });
            }
          });
        }
        let opNote = '';
        if (typeof s.whoAt === 'function') {
          const prevV = s.evalAt(Math.max(activeSidePlot.minT, hoverT - 15 * 60000));
          const who = s.whoAt(hoverT);
          if (who && (v - prevV <= -0.3 || who === 'Pre')) {
            opNote = `<span style="color:var(--fg-subtle);font-size:9px;">${escapeHtml(who)}</span>`;
          }
        }
        parts.push(
          `<span style="display:inline-flex;align-items:center;gap:3.5px;"><span style="width:5px;height:5px;border-radius:50%;background:${s.stroke};"></span>${opNote}<b style="color:var(--fg);">${v.toFixed(1)}${s.unit}</b></span>`
        );
      });

      let gapBadgeHtml = '';
      if (sideGapCands.length > 0) {
        sideGapCands.sort((a, b) => a.yDist - b.yDist || b.bs.dropVal - a.bs.dropVal);
        const win = sideGapCands[0];
        const sToX = (t) => activeSidePlot.padL + ((t - activeSidePlot.minT) / activeSidePlot.span) * activeSidePlot.plotW;
        const xS = Math.max(activeSidePlot.padL, sToX(win.bs.startT));
        const xE = Math.min(activeSidePlot.W - activeSidePlot.padR, sToX(win.bs.endT));
        const yP = win.s.toY(win.bs.peakVal);
        const yF = win.s.toY(win.bs.floorVal);
        const xB = xE > activeSidePlot.W - activeSidePlot.padR - 14 ? Math.max(activeSidePlot.padL + 3, xS - 3) : Math.min(activeSidePlot.W - activeSidePlot.padR - 3, xE + 3);
        ov =
          `<rect x="${xS.toFixed(1)}" y="${yP.toFixed(1)}" width="${Math.max(2, xE - xS).toFixed(1)}" height="${Math.max(2, yF - yP).toFixed(1)}" rx="1.5" fill="${win.s.stroke}" fill-opacity="0.075" />` +
          `<line x1="${xB.toFixed(1)}" y1="${yP.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yF.toFixed(1)}" stroke="${win.s.stroke}" stroke-width="1.2" />` +
          `<line x1="${(xB - 2.5).toFixed(1)}" y1="${yP.toFixed(1)}" x2="${(xB + 2.5).toFixed(1)}" y2="${yP.toFixed(1)}" stroke="${win.s.stroke}" stroke-width="1.2" />` +
          `<line x1="${(xB - 2.5).toFixed(1)}" y1="${yF.toFixed(1)}" x2="${(xB + 2.5).toFixed(1)}" y2="${yF.toFixed(1)}" stroke="${win.s.stroke}" stroke-width="1.2" />` +
          ov;
        gapBadgeHtml = `<span style="color:${win.s.stroke};font-weight:600;">\u2195 -${win.bs.dropVal.toFixed(1)}% (${formatShortDur(Math.round(win.bs.durMs / 1000))})</span>`;
      }

      spScrub.innerHTML = ov;
      spScrub.style.display = 'block';
      const tStr = new Date(hoverT).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      spReadout.innerHTML = `<span>${escapeHtml(tStr)}${gapBadgeHtml ? ` · ${gapBadgeHtml}` : ''}</span><span style="display:inline-flex;gap:8px;">${parts.join('')}</span>`;
    };
    spSvg.onpointerleave = () => {
      spScrub.style.display = 'none';
      spReadout.innerHTML = `<span>Hover plot to scrub exact values</span>`;
    };
  }

  document.querySelectorAll('[data-cycle-plan]').forEach((el) => {
    el.onclick = async (ev) => {
      ev.stopPropagation();
      openMenuMemberId = '';
      const memberId = el.getAttribute('data-cycle-plan') || '';
      const cur = el.getAttribute('data-cur-plan') || '';
      const order = ['', 'Ultra', 'Pro', 'Free'];
      const next = order[(order.indexOf(cur) + 1) % order.length];
      if (!memberId) return;
      try {
        const res = await app.callServerTool({
          name: 'app_set_plan',
          arguments: { memberId, planOverride: next },
        });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          showToast(`Plan: ${next || 'Auto'}`);
          render();
        }
      } catch {}
    };
  });

  document.querySelectorAll('[data-start-rename]').forEach((el) => {
    el.onclick = (ev) => {
      ev.stopPropagation();
      openMenuMemberId = '';
      renamingMemberId = el.getAttribute('data-start-rename') || '';
      render();
      const inp = document.getElementById('renameInput');
      if (inp) {
        inp.focus();
        inp.select();
        inp.onkeydown = (ke) => {
          if (ke.key === 'Enter') {
            document.querySelector(`[data-save-rename="${renamingMemberId}"]`)?.click();
          } else if (ke.key === 'Escape') {
            renamingMemberId = '';
            render();
          }
        };
      }
    };
  });

  document.querySelectorAll('[data-cancel-rename]').forEach((el) => {
    el.onclick = () => {
      renamingMemberId = '';
      render();
    };
  });

  document.querySelectorAll('[data-save-rename]').forEach((el) => {
    el.onclick = async () => {
      const memberId = el.getAttribute('data-save-rename') || '';
      const displayName = document.getElementById('renameInput')?.value?.trim() || '';
      renamingMemberId = '';
      if (!memberId || !displayName) {
        render();
        return;
      }
      try {
        const res = await app.callServerTool({
          name: 'app_rename_member',
          arguments: { memberId, displayName },
        });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          showToast('Card renamed');
        }
      } catch {}
      render();
    };
  });

  document.querySelectorAll('[data-vis-mem]').forEach((el) => {
    el.onclick = async (ev) => {
      ev.stopPropagation();
      openMenuMemberId = '';
      const memberId = el.getAttribute('data-vis-mem') || '';
      const accountKey = el.getAttribute('data-vis-acct') || '';
      const hidden = el.getAttribute('data-vis-hide') === '1';
      if (!memberId) return;
      try {
        const res = await app.callServerTool({
          name: 'app_toggle_visibility',
          arguments: { memberId, accountKey, hidden },
        });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          showToast(hidden ? 'Hidden from room' : 'Restored to room');
          render();
        }
      } catch {}
    };
  });

  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.onclick = () => {
      const text = el.getAttribute('data-copy') || '';
      navigator.clipboard?.writeText(text).then(() => showToast('Copied'));
    };
  });

  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.onclick = async () => {
      const act = btn.getAttribute('data-action');
      openMenuMemberId = '';
      if (act === 'tab-join') {
        setupTab = 'join';
        render();
      } else if (act === 'tab-create') {
        setupTab = 'create';
        render();
      } else if (act === 'toggle-invite') {
        showInviteBox = !showInviteBox;
        render();
      } else if (act === 'edit-my-name') {
        editingMyName = true;
        render();
        const inp = document.getElementById('myNameInput');
        if (inp) {
          inp.focus();
          inp.select();
          inp.onkeydown = (ke) => {
            if (ke.key === 'Enter') document.querySelector('[data-action="save-my-name"]')?.click();
            if (ke.key === 'Escape') {
              editingMyName = false;
              render();
            }
          };
        }
      } else if (act === 'cancel-my-name') {
        editingMyName = false;
        render();
      } else if (act === 'save-my-name') {
        const val = document.getElementById('myNameInput')?.value?.trim() || '';
        editingMyName = false;
        if (val) {
          try {
            const res = await app.callServerTool({ name: 'app_set_my_name', arguments: { userName: val } });
            if (res?.structuredContent) {
              currentState = res.structuredContent;
              lastStateMs = Date.now();
              showToast(`Operator: ${val}`);
            }
          } catch {}
        }
        render();
      } else if (act === 'toggle-auto-sync') {
        const nextEnabled = currentState?.autoSyncEnabled === false;
        try {
          const res = await app.callServerTool({
            name: 'app_set_auto_sync',
            arguments: { enabled: nextEnabled },
          });
          if (res?.structuredContent) {
            currentState = res.structuredContent;
            lastStateMs = Date.now();
            showToast(nextEnabled ? 'Silent auto-sync enabled' : 'Auto-sync paused');
            render();
          }
        } catch {}
      } else if (act === 'toggle-hidden-cards') {
        showHiddenCards = !showHiddenCards;
        render();
      } else if (act === 'switch-cli') {
        busy = true;
        render();
        try {
          const res = await app.callServerTool({ name: 'app_switch_cli_account', arguments: {} });
          if (res?.structuredContent) {
            currentState = res.structuredContent;
            lastStateMs = Date.now();
          }
          showToast('CLI sign-in opened — sign in & /exit');
        } catch {
          showToast('Failed to open CLI sign-in');
        }
        busy = false;
        render();
      } else if (act === 'open-web') {
        const url = currentState?.roomData?.room?.dashboardUrl || currentState?.profile?.dashboardUrl;
        if (url) app.openLink({ url }).catch(() => {});
      } else if (act === 'sync') {
        busy = true;
        render();
        try {
          const res = await app.callServerTool({ name: 'sync_my_usage', arguments: {} });
          if (res?.structuredContent) {
            currentState = res.structuredContent;
            lastStateMs = Date.now();
            showToast('Synced');
          }
        } catch {
          showToast('Sync failed');
        }
        busy = false;
        render();
      } else if (act === 'disconnect') {
        busy = true;
        render();
        try {
          const res = await app.callServerTool({ name: 'app_disconnect_room', arguments: {} });
          if (res?.structuredContent) {
            currentState = res.structuredContent;
            lastStateMs = Date.now();
          }
        } catch {}
        busy = false;
        render();
      } else if (act === 'submit-join') {
        const serverUrl = document.getElementById('fServerUrl')?.value?.trim() || '';
        const inviteCode = document.getElementById('fInviteCode')?.value?.trim() || '';
        const displayName = document.getElementById('fDisplayName')?.value?.trim() || '';
        busy = true;
        render();
        try {
          const res = await app.callServerTool({
            name: 'app_join_room',
            arguments: { serverUrl, inviteCode, displayName },
          });
          if (res?.structuredContent) {
            currentState = { ...currentState, ...res.structuredContent };
            lastStateMs = Date.now();
          }
        } catch (e) {
          currentState.actionError = e?.message || 'Join failed';
        }
        busy = false;
        render();
      } else if (act === 'submit-create') {
        const serverUrl = document.getElementById('fServerUrl')?.value?.trim() || '';
        const roomName = document.getElementById('fRoomName')?.value?.trim() || 'Antigravity Squad';
        const displayName = document.getElementById('fDisplayName')?.value?.trim() || 'Captain';
        busy = true;
        render();
        try {
          const res = await app.callServerTool({
            name: 'app_create_room',
            arguments: { serverUrl, roomName, displayName },
          });
          if (res?.structuredContent) {
            currentState = { ...currentState, ...res.structuredContent };
            lastStateMs = Date.now();
            showInviteBox = true;
          }
        } catch (e) {
          currentState.actionError = e?.message || 'Create failed';
        }
        busy = false;
        render();
      }
    };
  });
}

function applyThemeContext(ctx) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
}

app.ontoolinput = () => {};
app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    window.__agyAppReady = true;
    currentState = result.structuredContent;
    lastStateMs = Date.now();
    render();
  }
};
app.onhostcontextchanged = (ctx) => applyThemeContext(ctx);

async function fetchInitialStateWithRetry() {
  const delays = [120, 750, 1800, 3500];
  for (let attempt = 0; attempt < delays.length; attempt++) {
    await new Promise((r) => setTimeout(r, delays[attempt]));
    if (currentState) return;
    try {
      const res = await app.callServerTool({ name: 'app_get_state', arguments: { initialOpen: attempt === 0 } });
      if (res?.structuredContent) {
        window.__agyAppReady = true;
        currentState = res.structuredContent;
        lastStateMs = Date.now();
        render();
        return;
      }
    } catch {}
  }
  if (!currentState) {
    const root = document.getElementById('root');
    if (root) {
      root.innerHTML = `<div class="card" style="text-align:center; padding:18px;">
        <div style="font-weight:600; color:var(--fg); margin-bottom:4px;">MCP Server Reconnecting</div>
        <div style="font-size:11px; color:var(--fg-muted); margin-bottom:10px;">Click Reconnect to load your live squad telemetry.</div>
        <button class="btn btn-primary" id="btnManualReconnect" style="margin:0 auto;">Reconnect</button>
      </div>`;
      const btn = document.getElementById('btnManualReconnect');
      if (btn) {
        btn.onclick = async () => {
          btn.textContent = 'Connecting...';
          try {
            const res = await app.callServerTool({ name: 'app_get_state', arguments: { initialOpen: true } });
            if (res?.structuredContent) {
              window.__agyAppReady = true;
              currentState = res.structuredContent;
              lastStateMs = Date.now();
              render();
            } else {
              btn.textContent = 'Reconnect';
            }
          } catch {
            btn.textContent = 'Reconnect';
          }
        };
      }
    }
  }
}

(async () => {
  window.__agyAppReady = true;
  await app.connect();
  applyThemeContext(app.getHostContext());
  const caps = app.getHostCapabilities();
  canOpenLinks = Boolean(caps?.openLinks);

  fetchInitialStateWithRetry();

  setInterval(async () => {
    if (!busy && !openMenuMemberId && !renamingMemberId && !editingMyName && currentState?.configured) {
      try {
        const res = await app.callServerTool({ name: 'app_get_state', arguments: {} });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          render();
        }
      } catch {}
    }
  }, 30000);

  setInterval(() => {
    if (!busy && !openMenuMemberId && !renamingMemberId && !editingMyName && currentState?.configured) {
      tickLiveDomOnly();
    }
  }, 1000);
})();
