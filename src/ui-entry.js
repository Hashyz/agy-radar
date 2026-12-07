import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'Antigravity Quota Radar', version: '1.0.0' }, {});

let currentState = null;
let lastStateMs = 0;
let setupTab = 'join'; // 'join' | 'create'
let showInviteBox = false;
let showHiddenCards = false;
let renamingMemberId = '';
let editingMyName = false;
let busy = false;
let canOpenLinks = false;
const selectedAcctByMember = {};
const showHiddenAcctsByMember = {};

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.style.display = 'none';
  }, 2600);
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ringColor(frac) {
  if (frac < 0.15) return 'var(--red)';
  if (frac < 0.4) return 'var(--amber)';
  return 'var(--green)';
}

function renderRing(frac) {
  const r = 7.5;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, frac));
  const offset = c * (1 - clamped);
  return `<svg class="ring-svg" viewBox="0 0 20 20">
    <circle class="ring-bg" cx="10" cy="10" r="${r}"></circle>
    <circle class="ring-fg" cx="10" cy="10" r="${r}" stroke="${ringColor(clamped)}"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
  </svg>`;
}

function shortBucket(name, win) {
  if (win === '5h' || /five hour|5h/i.test(name)) return '5h limit';
  if (win === 'weekly' || /weekly/i.test(name)) return 'Weekly limit';
  return name;
}

function formatCountdown(sec) {
  if (!sec || sec <= 0) return '';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `Resets in ${d}d ${h}h`;
  if (h > 0) return `Resets in ${h}h ${m}m`;
  if (m > 0) return `Resets in ${m}m`;
  return `Resets in ${sec}s`;
}

function formatAgo(ts) {
  if (!ts) return 'Waiting for sync';
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 15) return 'Just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || '?').slice(0, 2).toUpperCase();
}

function renderSparkline(history, color) {
  const pts = (history || []).filter((p) => p.g5 !== null && p.g5 !== undefined);
  if (pts.length < 2) return '';
  const minT = pts[0].t;
  const maxT = Math.max(pts[pts.length - 1].t, minT + 1);
  const W = 90, H = 22;
  const coords = pts.map((p) => {
    const x = ((p.t - minT) / (maxT - minT)) * W;
    const y = (1 - Math.max(0, Math.min(100, p.g5)) / 100) * (H - 4) + 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <polyline fill="none" stroke="${escapeHtml(color)}" stroke-width="1.8" points="${coords.join(' ')}" />
  </svg>`;
}

function renderLocalPreviewCard(localPreview) {
  if (!localPreview || !Array.isArray(localPreview.groups) || localPreview.groups.length === 0) {
    return '';
  }
  const now = Date.now();
  const groupsHtml = localPreview.groups
    .map((g) => {
      const rows = (g.buckets || [])
        .map((b) => {
          const frac = b.remaining_fraction ?? 1;
          const pct = Math.round(frac * 100);
          const resetMs = Date.parse(b.reset_time || '');
          const remSec = !Number.isNaN(resetMs) && resetMs > 86400000 ? Math.max(0, Math.floor((resetMs - now) / 1000)) : 0;
          return `<div class="b-row">
            <div>
              <div class="b-name">${escapeHtml(shortBucket(b.name, b.window))}</div>
              <div class="b-sub">${escapeHtml(remSec > 0 ? formatCountdown(remSec) : 'Full quota ready')}</div>
            </div>
            <div class="b-right">
              <span class="b-pct">${pct}% left</span>
              ${renderRing(frac)}
            </div>
          </div>`;
        })
        .join('');
      return `<div class="g-title">${escapeHtml(g.name)}</div>${rows}`;
    })
    .join('');

  return `<div class="card">
    <div class="card-head">
      <div class="u-row">
        <div class="avatar" style="background:#8b5cf6;">ME</div>
        <div>
          <div class="u-name">My Local Quota ${localPreview.maskedEmail ? `<span class="pill pill-email">${escapeHtml(localPreview.maskedEmail)}</span>` : ''}</div>
          <div class="u-meta">Live from local Antigravity CLI</div>
        </div>
      </div>
      <div class="pills">
        <span class="pill">⚡ ${localPreview.remainingCredits ?? 0} Credits</span>
      </div>
    </div>
    ${groupsHtml}
  </div>`;
}

function render() {
  const root = document.getElementById('root');
  if (!root || !currentState) return;

  if (!currentState.configured) {
    const srvDefault = currentState.serverUrl || '';
    const invDefault = currentState.defaultInviteCode || '';
    root.innerHTML = `
      <div class="head">
        <div class="title-wrap">
          <div class="badge-icon">✦</div>
          <div>
            <div class="room-title">Antigravity Quota Radar</div>
            <div class="room-sub">Connect to share live usage with friends</div>
          </div>
        </div>
      </div>
      ${currentState.actionError ? `<div class="err-banner">${escapeHtml(currentState.actionError)}</div>` : ''}
      <div class="card">
        <div class="tabs">
          <button class="tab ${setupTab === 'join' ? 'active' : ''}" data-action="tab-join">Join Friend Room</button>
          <button class="tab ${setupTab === 'create' ? 'active' : ''}" data-action="tab-create">Create New Room</button>
        </div>
        <div class="field">
          <label>Watching Server URL</label>
          <input id="fServerUrl" placeholder="https://agy-radar.<you>.workers.dev" value="${escapeHtml(srvDefault)}" />
        </div>
        ${
          setupTab === 'join'
            ? `<div class="field">
                <label>Room Invite Code</label>
                <input id="fInviteCode" placeholder="AGY-XXXXXX" value="${escapeHtml(invDefault)}" />
              </div>`
            : `<div class="field">
                <label>Room Name</label>
                <input id="fRoomName" value="Antigravity Squad" />
              </div>`
        }
        <div class="field">
          <label>Your Display Name</label>
          <input id="fDisplayName" placeholder="e.g. Mt Hyz" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center; padding:8px;"
          ${busy ? 'disabled' : ''} data-action="${setupTab === 'join' ? 'submit-join' : 'submit-create'}">
          ${busy ? 'Connecting...' : setupTab === 'join' ? 'Join Room & Sync Usage →' : 'Create Room & Sync Usage →'}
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
        <div style="font-weight:700; margin-bottom:6px;">Invite Friends (${escapeHtml(inviteCode)})</div>
        <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px;">
          Click any box below to copy. Running the command installs this plugin and joins your room automatically:
        </div>
        <div style="font-size:11px; font-weight:600; color:var(--text-muted);">Windows PowerShell</div>
        <div class="code-snippet" data-copy="${escapeHtml(ps1Cmd)}">${escapeHtml(ps1Cmd)}</div>
        <div style="font-size:11px; font-weight:600; color:var(--text-muted); margin-top:8px;">macOS / Linux</div>
        <div class="code-snippet" data-copy="${escapeHtml(shCmd)}">${escapeHtml(shCmd)}</div>
        ${
          room.dashboardUrl
            ? `<div style="font-size:11px; font-weight:600; color:var(--text-muted); margin-top:8px;">Web Dashboard Link</div>
               <div class="code-snippet" data-copy="${escapeHtml(room.dashboardUrl)}">${escapeHtml(room.dashboardUrl)}</div>`
            : ''
        }
      </div>`
    : '';

  const visibleMembers = members.filter((m) => !m.effectiveHidden);
  const hiddenMembers = members.filter((m) => m.effectiveHidden);
  const selfMember = members.find((m) => m.isSelf) || null;

  function renderMemberCard(m, inHiddenTray) {
    const allAccts = Array.isArray(m.accounts) ? m.accounts : [];
    const visAccts = allAccts.filter((a) => !a.isHidden);
    const hidAccts = allAccts.filter((a) => a.isHidden);
    const expandHiddenTabs = inHiddenTray || Boolean(showHiddenAcctsByMember[m.id]);
    const poolOfTabs = expandHiddenTabs ? allAccts : visAccts;

    const selKey =
      selectedAcctByMember[m.id] ||
      poolOfTabs.find((a) => a.isCurrentCli)?.accountKey ||
      poolOfTabs[0]?.accountKey ||
      m.activeAccountKey ||
      allAccts[0]?.accountKey ||
      '';
    const selAcct =
      poolOfTabs.find((a) => a.accountKey === selKey) ||
      poolOfTabs[0] ||
      allAccts[0] ||
      null;

    const dispGroups = selAcct?.groups?.length ? selAcct.groups : m.groups || [];
    const dispCredits = selAcct ? selAcct.remainingCredits ?? 0 : m.remainingCredits ?? 0;
    const dispModel = selAcct ? selAcct.lastModel || '' : m.lastModel || '';
    const dispUsedAt = selAcct
      ? selAcct.lastUsedAt || selAcct.lastSyncedAt || m.lastUsedAt || m.lastSyncedAt
      : m.lastUsedAt || m.lastSyncedAt;
    const isAcctActive = selAcct ? Boolean(selAcct.isActive) : Boolean(m.isOnline);
    const dispEmail = selAcct?.maskedEmail || m.maskedEmail || '';
    const dispAcctKey = selAcct?.accountKey || '';
    const isSelHidden = selAcct ? Boolean(selAcct.isHidden) : Boolean(m.isHidden);

    const showTabRow = poolOfTabs.length >= 2 || hidAccts.length > 0;
    const acctTabsHtml = showTabRow
      ? `<div class="acct-tabs">${poolOfTabs
          .map((a) => {
            const s = a.summary || {};
            const g5Rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
            const g5Eff = s.gemini5hResetSec > 0 && g5Rem === 0 ? 1 : s.gemini5h ?? 1;
            const g5Pct = Math.round(g5Eff * 100);
            const isSel = selAcct && selAcct.accountKey === a.accountKey;
            const isReady = !a.isActive && g5Pct >= 99;
            const prefix = a.isHidden ? '🙈 ' : a.isActive ? '🟢 ' : isReady ? '⚡ ' : '';
            const hideBtn = `<span class="acct-x" title="${a.isHidden ? 'Unhide account' : 'Hide unused account'}" data-vis-mem="${escapeHtml(m.id)}" data-vis-acct="${escapeHtml(a.accountKey)}" data-vis-hide="${a.isHidden ? '0' : '1'}">${a.isHidden ? 'Unhide' : '👁'}</span>`;
            const remBtn = !a.isActive
              ? `<span class="acct-x" title="Delete account tab" data-rm-acct="${escapeHtml(a.accountKey)}" data-rm-mem="${escapeHtml(m.id)}">×</span>`
              : '';
            return `<button class="acct-tab ${isSel ? 'selected' : ''} ${isReady ? 'ready' : ''}" data-sel-mem="${escapeHtml(m.id)}" data-sel-acct="${escapeHtml(a.accountKey)}">${prefix}${escapeHtml(a.maskedEmail)} · ${g5Pct}%${hideBtn}${remBtn}</button>`;
          })
          .join('')}${
          hidAccts.length > 0 && !inHiddenTray
            ? `<button class="acct-tab" data-toggle-hid-accts="${escapeHtml(m.id)}">${expandHiddenTabs ? 'Hide hidden' : `👁 Hidden (${hidAccts.length})`}</button>`
            : ''
        }</div>`
      : '';

    const groups = dispGroups
      .map((g) => {
        const rows = (g.buckets || [])
          .map((b) => {
            const origSec = b.resets_in_seconds || 0;
            const remSec = Math.max(0, origSec - elapsedSec);
            const autoReset = b.was_auto_reset || (origSec > 0 && remSec === 0);
            const frac = !m.hasSynced ? 1 : autoReset ? 1 : b.effective_remaining_fraction ?? b.remaining_fraction ?? 1;
            const pct = Math.round(frac * 100);
            const sub = !m.hasSynced
              ? 'Awaiting first sync'
              : autoReset
              ? '⚡ Reset to 100%'
              : remSec > 0
              ? formatCountdown(remSec)
              : 'Full quota ready';
            return `<div class="b-row">
              <div>
                <div class="b-name">${escapeHtml(shortBucket(b.name, b.window))}</div>
                <div class="b-sub">${escapeHtml(sub)}</div>
              </div>
              <div class="b-right">
                <span class="b-pct">${m.hasSynced ? `${pct}% left` : '—'}</span>
                ${renderRing(frac)}
              </div>
            </div>`;
          })
          .join('');
        return `<div class="g-title">${escapeHtml(g.name)}</div>${rows}`;
      })
      .join('');

    const poolInfo = selAcct?.pool || m.pool || null;
    const tierStr =
      m.planOverride ||
      (poolInfo?.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '');
    const tierCls =
      tierStr === 'Ultra'
        ? 'pill-tier-ultra'
        : tierStr.includes('Pro')
        ? 'pill-tier-pro'
        : 'pill-tier-free';
    let poolBarHtml = '';
    if (m.hasSynced && poolInfo) {
      const cls = poolInfo.status === 'shared' ? 'shared' : poolInfo.status === 'independent' ? '' : 'idle';
      const burnHtml =
        poolInfo.status === 'shared' && poolInfo.sharedBurnBreakdown?.length
          ? `<div class="pool-burn">Burn: ${poolInfo.sharedBurnBreakdown
              .map((b) => `${escapeHtml(b.name)} ${b.weeklyUsedPct}% wk`)
              .join(' · ')}</div>`
          : '';
      poolBarHtml = `<div class="pool-bar ${cls}" title="${escapeHtml(poolInfo.tooltip || '')}">
        <span>${escapeHtml(poolInfo.statusLabel)}</span>
        ${
          tierStr
            ? `<span class="pill pill-tier ${tierCls}" title="Click to cycle plan badge (Auto → Ultra → Pro → Free)" data-cycle-plan="${escapeHtml(m.id)}" data-cur-plan="${escapeHtml(m.planOverride || '')}">${escapeHtml(tierStr)} ▾</span>`
            : ''
        }
        ${burnHtml}
      </div>`;
    }

    const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
    const lastUser = m.lastUser || null;
    const usedByBadgeHtml =
      m.userCollision && activeUsers.length >= 2
        ? `<span class="pill pill-collision" title="Multiple people actively using this account!">👥 Used by ${escapeHtml(activeUsers.join(' & '))}</span>`
        : isAcctActive && activeUsers.length === 1
        ? `<span class="pill pill-user">👤 Used by ${escapeHtml(activeUsers[0])}</span>`
        : '';

    const metaLine = !m.hasSynced
      ? 'Waiting for sync'
      : isAcctActive
      ? `Used ${formatAgo(dispUsedAt)}`
      : lastUser?.name
      ? `Last: ${lastUser.name} · ${formatAgo(dispUsedAt)} · No sync`
      : `Used ${formatAgo(dispUsedAt)} · No sync`;

    const showEmailPill = dispEmail && dispEmail.toLowerCase() !== String(m.displayName || '').toLowerCase();

    const nameRowHtml =
      renamingMemberId === m.id
        ? `<div class="u-name" style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
             <input id="renameInput" value="${escapeHtml(m.displayName)}" maxlength="40" style="width:115px; padding:2px 6px; font-size:12px; border-radius:5px; border:1px solid var(--accent); background:var(--bg); color:var(--text);" />
             <button class="btn btn-primary" style="padding:2px 7px; font-size:10.5px;" data-save-rename="${escapeHtml(m.id)}">Save</button>
             <button class="icon-btn" data-cancel-rename="1">✕</button>
           </div>`
        : `<div class="u-name" style="display:flex; align-items:center; gap:3px; flex-wrap:wrap;"><span>${escapeHtml(m.displayName)}${m.isSelf ? ' (You)' : ''}</span><button class="icon-btn" title="Rename account card title" data-start-rename="${escapeHtml(m.id)}">✎</button><span class="dot ${isAcctActive ? 'online' : ''}"></span>${showEmailPill ? `<span class="pill pill-email ${!isAcctActive ? 'inactive' : ''}">${escapeHtml(dispEmail)}</span>` : ''}${usedByBadgeHtml}${m.hasSynced && !isAcctActive ? `<span class="pill pill-nosync">No sync</span>` : ''}</div>`;

    return `<div class="card ${inHiddenTray ? 'dimmed' : ''}">
      <div class="card-head">
        <div class="u-row">
          <div class="avatar" style="background:${escapeHtml(m.avatarColor || '#8b5cf6')}">${escapeHtml(initials(m.displayName))}</div>
          <div style="min-width:0;">
            ${nameRowHtml}
            <div class="u-meta">${escapeHtml(metaLine)}</div>
          </div>
        </div>
        <div class="pills">
          <span class="pill">⚡ ${dispCredits} Credits</span>
          ${dispModel ? `<span class="pill">✦ ${escapeHtml(dispModel)}</span>` : ''}
        </div>
      </div>
      ${acctTabsHtml}
      ${poolBarHtml}
      ${groups}
      <div class="foot">
        <span>🔥 ${escapeHtml(m.burnRate?.paceNote || 'Steady')}</span>
        <span style="display:inline-flex; align-items:center; gap:6px;">
          ${renderSparkline(m.history, m.avatarColor || '#8b5cf6')}
          ${m.isSelf ? `<button class="icon-btn" title="Switch signed-in Antigravity CLI account" data-action="switch-cli">⇄ Switch Acct</button>` : ''}
          <button class="icon-btn" title="${inHiddenTray ? 'Unhide card' : 'Hide card'}" data-vis-mem="${escapeHtml(m.id)}" data-vis-acct="" data-vis-hide="${inHiddenTray ? '0' : '1'}">${inHiddenTray ? 'Unhide' : '👁'}</button>
        </span>
      </div>
    </div>`;
  }

  const cardsHtml = visibleMembers.map((m) => renderMemberCard(m, false)).join('');
  const hiddenSectionHtml =
    hiddenMembers.length > 0
      ? `<button class="hidden-toggle" data-action="toggle-hidden-cards">${
          showHiddenCards ? `▾ Hide hidden (${hiddenMembers.length})` : `👁 Show hidden (${hiddenMembers.length})`
        }</button>${showHiddenCards ? hiddenMembers.map((m) => renderMemberCard(m, true)).join('') : ''}`
      : '';

  const mismatchBannerHtml = currentState.cliAccountMismatch
    ? `<div class="warn-banner">
        <div><b>Account switched in IDE?</b> <code>${escapeHtml(currentState.mismatchEmail || 'CLI account')}</code> had 0% quota change on your last prompt and is frozen at <b>No sync</b>.</div>
        <div class="btn-row">
          <button class="btn btn-primary" ${busy ? 'disabled' : ''} data-action="switch-cli">⇄ Switch CLI Account</button>
          ${
            selfMember && currentState.activeAccountKey
              ? `<button class="btn" data-vis-mem="${escapeHtml(selfMember.id)}" data-vis-acct="${escapeHtml(currentState.activeAccountKey)}" data-vis-hide="1">👁 Hide ${escapeHtml(currentState.mismatchEmail || 'Account')}</button>`
              : ''
          }
        </div>
      </div>`
    : '';

  root.innerHTML = `
    <div class="head">
      <div class="title-wrap">
        <div class="badge-icon">✦</div>
        <div style="min-width:0;">
          <div class="room-title">${escapeHtml(room.name || 'Quota Radar')}</div>
          <div class="room-sub">Code: <b>${escapeHtml(inviteCode)}</b> · ${
            currentState.roomData?.poolSummary?.distinctPoolCount
              ? `${currentState.roomData.poolSummary.distinctPoolCount} pool${currentState.roomData.poolSummary.distinctPoolCount === 1 ? '' : 's'} (${currentState.roomData.poolSummary.deduplicatedGemini5hTotalPct}% total 5h)`
              : `${members.length} member${members.length === 1 ? '' : 's'}`
          } · ${
            editingMyName
              ? `<input id="myNameInput" value="${escapeHtml(currentState.myUserName || '')}" maxlength="32" style="width:90px; padding:1px 5px; font-size:11px; border-radius:4px; border:1px solid var(--accent); background:var(--bg); color:var(--text);" /> <button class="icon-btn" data-action="save-my-name">✓</button><button class="icon-btn" data-action="cancel-my-name">✕</button>`
              : `<span style="cursor:pointer; color:var(--text);" title="Click to edit your personal Used-by name" data-action="edit-my-name">👤 Me: <b>${escapeHtml(currentState.myUserName || 'Member')}</b> ✎</span>`
          }</div>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" ${busy ? 'disabled' : ''} data-action="sync">${busy ? 'Syncing...' : '↻ Sync'}</button>
        <button class="btn" data-action="toggle-invite">+ Invite</button>
        ${canOpenLinks && room.dashboardUrl ? `<button class="btn" data-action="open-web">🌐 Web</button>` : ''}
        <button class="btn" data-action="disconnect" title="Switch Room">⇄</button>
      </div>
    </div>
    ${currentState.roomError ? `<div class="err-banner">${escapeHtml(currentState.roomError)}</div>` : ''}
    ${currentState.actionError ? `<div class="err-banner">${escapeHtml(currentState.actionError)}</div>` : ''}
    ${mismatchBannerHtml}
    ${inviteDrawer}
    ${cardsHtml || (hiddenMembers.length === 0 ? renderLocalPreviewCard(currentState.localPreview) : '')}
    ${hiddenSectionHtml}
  `;
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-sel-acct]').forEach((btn) => {
    btn.onclick = () => {
      const memId = btn.getAttribute('data-sel-mem');
      const acctKey = btn.getAttribute('data-sel-acct');
      if (memId && acctKey) {
        selectedAcctByMember[memId] = acctKey;
        render();
      }
    };
  });

  document.querySelectorAll('[data-cycle-plan]').forEach((el) => {
    el.onclick = async (ev) => {
      ev.stopPropagation();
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
          showToast(`Plan badge: ${next || 'Auto'}`);
          render();
        }
      } catch {}
    };
  });

  document.querySelectorAll('[data-start-rename]').forEach((el) => {
    el.onclick = (ev) => {
      ev.stopPropagation();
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

  document.querySelectorAll('[data-toggle-hid-accts]').forEach((btn) => {
    btn.onclick = () => {
      const memId = btn.getAttribute('data-toggle-hid-accts');
      if (memId) {
        showHiddenAcctsByMember[memId] = !showHiddenAcctsByMember[memId];
        render();
      }
    };
  });

  document.querySelectorAll('[data-vis-mem]').forEach((el) => {
    el.onclick = async (ev) => {
      ev.stopPropagation();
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
          if (hidden && accountKey && selectedAcctByMember[memberId] === accountKey) {
            delete selectedAcctByMember[memberId];
          }
          showToast(hidden ? 'Hidden from room view' : 'Restored to room view');
          render();
        }
      } catch {}
    };
  });

  document.querySelectorAll('[data-rm-acct]').forEach((el) => {
    el.onclick = async (ev) => {
      ev.stopPropagation();
      const memberId = el.getAttribute('data-rm-mem');
      const accountKey = el.getAttribute('data-rm-acct');
      if (!memberId || !accountKey) return;
      try {
        const res = await app.callServerTool({
          name: 'app_remove_account',
          arguments: { memberId, accountKey },
        });
        if (res?.structuredContent) {
          currentState = res.structuredContent;
          lastStateMs = Date.now();
          delete selectedAcctByMember[memberId];
          showToast('Removed account tab');
          render();
        }
      } catch {}
    };
  });

  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.onclick = () => {
      const text = el.getAttribute('data-copy') || '';
      navigator.clipboard?.writeText(text).then(() => showToast('Copied!'));
    };
  });

  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.onclick = async () => {
      const act = btn.getAttribute('data-action');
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
              showToast(`Saved: Used by ${val}`);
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
          showToast('Opened CLI login window — sign in & /exit to sync!');
        } catch {
          showToast('Could not launch CLI switch');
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
            showToast('Synced latest usage!');
          }
        } catch (e) {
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
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

// Register all handlers BEFORE connect() per mcp-app-development guidelines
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

  // Fallback load if entrypoint didn't push structuredContent yet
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

  // Poll room state every 30s while open
  setInterval(async () => {
    if (!busy && !renamingMemberId && !editingMyName && currentState?.configured) {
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

  // Live 1s countdown tick
  setInterval(() => {
    if (!busy && !renamingMemberId && !editingMyName && currentState?.configured) {
      render();
    }
  }, 1000);
})();
