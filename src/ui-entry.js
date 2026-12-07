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
  radar: `<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="3" x2="12" y2="5"></line><line x1="21" y1="12" x2="19" y2="12"></line></svg>`,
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

function renderSparkline(history) {
  const pts = (history || []).filter((p) => p.g5 !== null && p.g5 !== undefined);
  if (pts.length < 2) return '';
  const minT = pts[0].t;
  const maxT = Math.max(pts[pts.length - 1].t, minT + 1);
  const W = 68, H = 16;
  const coords = pts.map((p) => {
    const x = ((p.t - minT) / (maxT - minT)) * W;
    const y = (1 - Math.max(0, Math.min(100, p.g5)) / 100) * (H - 3) + 1.5;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <polyline fill="none" stroke="#71717a" stroke-width="1.4" points="${coords.join(' ')}" />
  </svg>`;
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
  const s = m.summary || {};
  const rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
  if (s.gemini5hResetSec > 0 && rem === 0) return 1;
  return s.gemini5h ?? 1;
}

function sortMembers(list, elapsedSec) {
  return [...list].sort((a, b) => {
    if (sortMode === 'recent') {
      if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
      return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
    }
    const a5 = getEffective5h(a, elapsedSec);
    const b5 = getEffective5h(b, elapsedSec);
    if (Math.abs(b5 - a5) > 0.005) return b5 - a5;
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
    const v = getEffective5h(m, elapsedSec);
    if (!bestAvail || v > bestAvail.val) bestAvail = { name: m.displayName, val: v };
  }
  const ps = currentState.roomData?.poolSummary || {};

  const miniRibbonHtml =
    visibleMembers.length >= 2
      ? `<div class="mini-ribbon spotlight-box">
          <div class="mini-cell">
            <div class="mini-kicker">Best 5h Headroom</div>
            <div class="mini-val-row">
              <span class="mini-val" id="spBestVal">${bestAvail ? `${Math.round(bestAvail.val * 100)}%` : '—'}</span>
              <span class="mini-sub" id="spBestSub">${bestAvail ? escapeHtml(bestAvail.name) : ''}</span>
            </div>
          </div>
          <div class="mini-cell">
            <div class="mini-kicker">Combined 5h</div>
            <div class="mini-val-row">
              <span class="mini-val">${ps.distinctPoolCount ? `${ps.deduplicatedGemini5hTotalPct ?? 0}%` : '—'}</span>
              <span class="mini-sub">${ps.distinctPoolCount || visibleMembers.length} pools</span>
            </div>
          </div>
        </div>
        <div class="bar-row">
          <span style="font-size:10.5px; color:var(--fg-subtle);">${visibleMembers.length} active cards</span>
          <div class="seg-group">
            <button class="seg-btn ${sortMode === 'best5h' ? 'active' : ''}" data-sort="best5h">Best 5h</button>
            <button class="seg-btn ${sortMode === 'recent' ? 'active' : ''}" data-sort="recent">Recent</button>
          </div>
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
      const lastWho = lastUser?.name
        ? `Last: <span class="op-name">${escapeHtml(lastUser.name)}</span> · `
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
          ${renderSparkline(m.history)}
          <span style="${dispCredits > 0 ? 'color:var(--fg-secondary);' : ''}">${dispCredits} cr</span>
        </span>
      </div>
    </div>`;
  }

  const cardsHtml = visibleMembers.map((m) => renderMemberCard(m, false)).join('');
  const hiddenSectionHtml =
    hiddenMembers.length > 0
      ? `<button class="hidden-toggle" data-action="toggle-hidden-cards">${
          showHiddenCards
            ? `Hide ${hiddenMembers.length} archived card${hiddenMembers.length === 1 ? '' : 's'}`
            : `Show ${hiddenMembers.length} hidden card${hiddenMembers.length === 1 ? '' : 's'}`
        }</button>${showHiddenCards ? hiddenMembers.map((m) => renderMemberCard(m, true)).join('') : ''}`
      : '';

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
              : `<span class="me-chip" title="Edit your personal Used-by name" data-action="edit-my-name">Operator: <b style="color:var(--fg-secondary);">${escapeHtml(currentState.myUserName || 'Member')}</b></span>`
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
    ${inviteDrawer}
    ${miniRibbonHtml}
    ${cardsHtml || (hiddenMembers.length === 0 ? renderLocalPreviewCard(currentState.localPreview) : '')}
    ${hiddenSectionHtml}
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
}

function bindEvents() {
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
    currentState = result.structuredContent;
    lastStateMs = Date.now();
    render();
  }
};
app.onhostcontextchanged = (ctx) => applyThemeContext(ctx);

(async () => {
  await app.connect();
  applyThemeContext(app.getHostContext());
  const caps = app.getHostCapabilities();
  canOpenLinks = Boolean(caps?.openLinks);

  setTimeout(async () => {
    if (!currentState) {
      try {
        const res = await app.callServerTool({ name: 'app_get_state', arguments: { initialOpen: true } });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          render();
        }
      } catch {}
    }
  }, 500);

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
