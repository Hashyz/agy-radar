export function handleDashboardHtml(): Response {
  const html = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity Quota Radar — Shared Usage & Credits</title>
  <style>
    :root {
      --bg: #0b0d13;
      --bg-elev: #131620;
      --bg-card: #161925;
      --bg-hover: #1d2130;
      --border: #252a3d;
      --border-subtle: #1d2233;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --text-dim: #64748b;
      --accent: #8b5cf6;
      --accent-hover: #7c3aed;
      --green: #22c55e;
      --amber: #f59e0b;
      --red: #ef4444;
      --cyan: #06b6d4;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: radial-gradient(circle at 15% 0%, rgba(139, 92, 246, 0.11), transparent 40%),
                  radial-gradient(circle at 85% 0%, rgba(6, 182, 212, 0.08), transparent 40%),
                  var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      min-height: 100vh;
      line-height: 1.45;
    }
    .container { max-width: 1220px; margin: 0 auto; padding: 24px 20px 64px; }
    button, input, select { font-family: inherit; }

    /* Top Nav */
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
      flex-wrap: wrap; padding-bottom: 20px; border-bottom: 1px solid var(--border-subtle);
      margin-bottom: 22px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-logo {
      width: 38px; height: 38px; border-radius: 10px;
      background: linear-gradient(135deg, #8b5cf6, #06b6d4);
      display: grid; place-items: center; font-weight: 800; font-size: 18px; color: #fff;
      box-shadow: 0 4px 16px rgba(139, 92, 246, 0.3);
    }
    .brand-title { font-size: 18px; font-weight: 700; letter-spacing: -0.01em; }
    .brand-sub { font-size: 12px; color: var(--text-muted); display: flex; align-items: center; gap: 8px; }
    .pulse-dot {
      width: 8px; height: 8px; border-radius: 50%; background: var(--green);
      box-shadow: 0 0 8px var(--green); display: inline-block;
    }
    .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .btn {
      background: var(--bg-card); color: var(--text); border: 1px solid var(--border);
      padding: 8px 13px; border-radius: 8px; font-size: 13px; font-weight: 500;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
      transition: background 0.15s, border-color 0.15s, transform 0.08s;
    }
    .btn:hover { background: var(--bg-hover); border-color: #363d57; }
    .btn:active { transform: translateY(1px); }
    .btn-primary {
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      border-color: #8b5cf6; color: #fff;
    }
    .btn-primary:hover { background: linear-gradient(135deg, #9333ea, #7c3aed); border-color: #a855f7; }
    .btn-sm { padding: 5px 10px; font-size: 12px; border-radius: 6px; }

    /* Auth / Landing View */
    .landing-wrap {
      max-width: 820px; margin: 44px auto; display: grid;
      grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 20px;
    }
    .panel {
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: 14px; padding: 24px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
    }
    .panel h2 { font-size: 17px; margin-bottom: 6px; }
    .panel p { font-size: 13px; color: var(--text-muted); margin-bottom: 18px; }
    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px; }
    .field input, .field select {
      width: 100%; background: #0e1018; border: 1px solid var(--border);
      color: var(--text); padding: 10px 12px; border-radius: 8px; font-size: 14px; outline: none;
    }
    .field input:focus { border-color: var(--accent); }

    /* Summary Strip */
    .summary-strip {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px; margin-bottom: 22px;
    }
    .stat-tile {
      background: var(--bg-card); border: 1px solid var(--border-subtle);
      border-radius: 12px; padding: 14px 16px;
    }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-dim); font-weight: 600; }
    .stat-val { font-size: 19px; font-weight: 700; margin-top: 4px; }
    .stat-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

    /* Member Cards Grid */
    .cards-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 18px; margin-bottom: 28px;
    }
    .member-card {
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: 14px; padding: 18px; position: relative;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .member-card:hover { border-color: #363e5c; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35); }
    .card-head {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
      padding-bottom: 14px; border-bottom: 1px solid var(--border-subtle); margin-bottom: 14px;
    }
    .user-info { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .avatar {
      width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center;
      font-weight: 700; font-size: 14px; color: #fff; flex-shrink: 0;
    }
    .user-name-row { display: flex; align-items: center; gap: 7px; }
    .user-name { font-weight: 700; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #475569; flex-shrink: 0; }
    .status-dot.online { background: var(--green); box-shadow: 0 0 8px rgba(34, 197, 94, 0.7); }
    .sync-meta { font-size: 11.5px; color: var(--text-dim); margin-top: 2px; }
    .badges-col { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; }
    .pill {
      font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px;
      background: #1e2336; border: 1px solid #2d344f; color: #cbd5e1; white-space: nowrap;
    }
    .pill-credits { color: #fde68a; border-color: rgba(245, 158, 11, 0.35); background: rgba(245, 158, 11, 0.1); }
    .pill-model { color: #c4b5fd; border-color: rgba(139, 92, 246, 0.35); background: rgba(139, 92, 246, 0.12); max-width: 165px; overflow: hidden; text-overflow: ellipsis; }
    .pill-email { color: #67e8f9; border-color: rgba(6, 182, 212, 0.35); background: rgba(6, 182, 212, 0.1); font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11px; }
    .pill-email.inactive { color: var(--text-muted); border-color: var(--border); background: rgba(100, 116, 139, 0.12); }
    .pill-nosync { color: #fcd34d; border-color: rgba(245, 158, 11, 0.35); background: rgba(245, 158, 11, 0.12); font-size: 10.5px; }
    .pill-user { color: #86efac; border-color: rgba(34, 197, 94, 0.4); background: rgba(34, 197, 94, 0.12); font-size: 10.5px; }
    .pill-collision { color: #fecaca; border-color: rgba(239, 68, 68, 0.55); background: rgba(239, 68, 68, 0.18); font-size: 10.5px; }
    .icon-btn {
      background: transparent; border: 1px solid transparent; color: var(--text-dim);
      cursor: pointer; font-size: 11px; padding: 2px 6px; border-radius: 5px;
    }
    .icon-btn:hover { color: var(--text); border-color: var(--border); background: #1e2336; }
    .hidden-bar-btn {
      width: 100%; background: rgba(15, 18, 28, 0.55); border: 1px dashed var(--border);
      color: var(--text-muted); padding: 9px 14px; border-radius: 10px; font-size: 12.5px;
      font-weight: 600; cursor: pointer; margin-bottom: 16px; text-align: center;
    }
    .hidden-bar-btn:hover { color: var(--text); border-color: var(--accent); }
    .member-card.dimmed { opacity: 0.78; border-style: dashed; }
    .pill-tier { cursor: pointer; user-select: none; }
    .pill-tier:hover { filter: brightness(1.18); }
    .pill-tier-ultra { color: #f0abfc; border-color: rgba(217, 70, 239, 0.5); background: rgba(217, 70, 239, 0.15); }
    .pill-tier-pro { color: #a7f3d0; border-color: rgba(16, 185, 129, 0.4); background: rgba(16, 185, 129, 0.12); }
    .pill-tier-free { color: #94a3b8; border-color: #334155; background: rgba(51, 65, 85, 0.25); }
    .pool-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      padding: 6px 10px; border-radius: 8px; font-size: 11.5px; font-weight: 600; margin-bottom: 12px;
      background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.28); color: #86efac;
    }
    .pool-banner.shared {
      background: rgba(245, 158, 11, 0.11); border-color: rgba(245, 158, 11, 0.42); color: #fcd34d;
    }
    .pool-banner.idle {
      background: rgba(100, 116, 139, 0.1); border-color: rgba(100, 116, 139, 0.3); color: #94a3b8;
    }
    .pool-burn-note {
      width: 100%; font-size: 11px; font-weight: 500; color: #fde68a; margin-top: 2px;
    }
    .acct-tabs {
      display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;
      padding-bottom: 10px; border-bottom: 1px dashed var(--border-subtle);
    }
    .acct-tab {
      background: #0f121b; border: 1px solid var(--border); color: var(--text-muted);
      border-radius: 8px; padding: 4px 8px; font-size: 11.5px; font-weight: 600;
      cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    }
    .acct-tab:hover { border-color: #3b4466; color: var(--text); }
    .acct-tab.selected { border-color: var(--accent); background: rgba(139, 92, 246, 0.16); color: #fff; }
    .acct-tab.ready:not(.selected) { border-color: rgba(34, 197, 94, 0.45); color: #86efac; }
    .acct-x {
      margin-left: 2px; opacity: 0.6; font-family: sans-serif; font-weight: 700;
      padding: 0 3px; border-radius: 4px;
    }
    .acct-x:hover { opacity: 1; color: var(--red); background: rgba(239, 68, 68, 0.15); }

    /* Antigravity View Usage Popup Style Group */
    .quota-group { margin-bottom: 14px; }
    .quota-group:last-of-type { margin-bottom: 10px; }
    .group-title { font-size: 13px; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; }
    .bucket-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 7px 10px; border-radius: 9px; background: rgba(11, 13, 19, 0.5);
      border: 1px solid rgba(37, 42, 61, 0.65); margin-bottom: 6px;
    }
    .bucket-left { min-width: 0; }
    .bucket-name { font-size: 12.5px; color: #cbd5e1; font-weight: 500; }
    .bucket-reset { font-size: 11.5px; color: var(--text-dim); margin-top: 1px; }
    .bucket-right { display: flex; align-items: center; gap: 9px; flex-shrink: 0; }
    .bucket-pct { font-size: 13px; font-weight: 600; color: #e2e8f0; font-variant-numeric: tabular-nums; }
    .ring-svg { width: 22px; height: 22px; transform: rotate(-90deg); }
    .ring-bg { fill: none; stroke: #293046; stroke-width: 3; }
    .ring-fg { fill: none; stroke-width: 3; stroke-linecap: round; transition: stroke-dashoffset 0.4s ease; }

    .card-foot {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 10px; border-top: 1px solid var(--border-subtle);
      font-size: 11.5px; color: var(--text-muted);
    }
    .remove-btn {
      background: transparent; border: none; color: var(--text-dim);
      cursor: pointer; font-size: 12px; padding: 2px 6px; border-radius: 4px;
    }
    .remove-btn:hover { color: var(--red); background: rgba(239, 68, 68, 0.1); }

    /* History Chart Panel */
    .chart-panel {
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: 14px; padding: 20px;
    }
    .chart-head {
      display: flex; align-items: center; justify-content: space-between;
      gap: 12px; flex-wrap: wrap; margin-bottom: 14px;
    }
    .chart-controls { display: flex; gap: 8px; flex-wrap: wrap; }
    .legend { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 10px; font-size: 12px; color: var(--text-muted); }
    .legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .legend-swatch { width: 10px; height: 10px; border-radius: 50%; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(4, 6, 12, 0.76);
      backdrop-filter: blur(4px); display: none; place-items: center; z-index: 50; padding: 16px;
    }
    .modal-backdrop.open { display: grid; }
    .modal {
      background: var(--bg-elev); border: 1px solid var(--border);
      border-radius: 16px; width: 100%; max-width: 600px; padding: 24px;
      max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .modal-head h3 { font-size: 17px; }
    .code-box {
      background: #090b10; border: 1px solid var(--border); border-radius: 8px;
      padding: 10px 12px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 12px; color: #e2e8f0; overflow-x: auto; display: flex;
      align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px;
    }
    .code-box code { white-space: nowrap; }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: #1e293b;
      border: 1px solid var(--accent); color: #fff; padding: 10px 16px;
      border-radius: 10px; font-size: 13px; display: none; z-index: 90;
      box-shadow: 0 10px 24px rgba(0,0,0,0.4);
    }
    .empty-hint {
      padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px;
      background: rgba(15, 18, 28, 0.6); border-radius: 10px; border: 1px dashed var(--border);
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <div class="brand">
        <div class="brand-logo">✦</div>
        <div>
          <div class="brand-title" id="headerTitle">Antigravity Quota Radar</div>
          <div class="brand-sub">
            <span class="pulse-dot"></span>
            <span id="headerSub">agy-radar · Shared model quota & credit monitor</span>
          </div>
        </div>
      </div>
      <div class="actions" id="roomActions" style="display:none;">
        <button class="btn" id="btnNotify" onclick="toggleBrowserNotifications()">🔔 Browser Alerts: Off</button>
        <button class="btn btn-primary" onclick="openInviteModal()">+ Invite Friend / Plugin</button>
        <button class="btn" onclick="openSettingsModal()">⚙ Alerts & Settings</button>
        <button class="btn" onclick="refreshRoom(true)">↻ Refresh</button>
        <button class="btn" onclick="switchRoom()">⇄ Switch Room</button>
      </div>
    </header>

    <!-- Landing View -->
    <div id="landingView" class="landing-wrap" style="display:none;">
      <div class="panel">
        <h2>Open Friend Room</h2>
        <p>Enter your shared Room Invite Code (e.g. <code>AGY-7K4P</code>) to view everyone's live remaining usage and reset timers.</p>
        <div class="field">
          <label>Room Invite Code</label>
          <input id="joinCodeInput" placeholder="AGY-XXXXXX" autocomplete="off" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center;" onclick="openRoomByCode()">View Team Usage →</button>
      </div>

      <div class="panel">
        <h2>Create New Friend Room</h2>
        <p>Start a private room for you and your friends. You'll get a 1-line Antigravity plugin installer and invite code immediately.</p>
        <div class="field">
          <label>Room Name</label>
          <input id="createRoomName" value="Antigravity Squad" maxlength="60" />
        </div>
        <div class="field">
          <label>Your Display Name</label>
          <input id="createDisplayName" placeholder="e.g. Mt Hyz" maxlength="40" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center;" onclick="createNewRoom()">Create Room & Get Plugin →</button>
      </div>
    </div>

    <!-- Dashboard View -->
    <div id="dashboardView" style="display:none;">
      <div class="summary-strip" id="summaryStrip"></div>
      <div class="cards-grid" id="cardsGrid"></div>
      <div id="hiddenGridWrap"></div>

      <div class="chart-panel">
        <div class="chart-head">
          <div>
            <h3 style="font-size:15px;">Quota History & Burn Rate</h3>
            <div style="font-size:12px; color:var(--text-muted);">Recorded automatically on quota changes (0 tokens used)</div>
          </div>
          <div class="chart-controls">
            <select id="chartMetric" class="btn btn-sm" onchange="renderChart()">
              <option value="g5">Gemini — 5h Limit (%)</option>
              <option value="gw">Gemini — Weekly Limit (%)</option>
              <option value="cw">Claude & GPT — Weekly Limit (%)</option>
              <option value="c5">Claude & GPT — 5h Limit (%)</option>
            </select>
            <select id="chartRange" class="btn btn-sm" onchange="renderChart()">
              <option value="86400000">Last 24 Hours</option>
              <option value="604800000" selected>Last 7 Days</option>
            </select>
          </div>
        </div>
        <div class="legend" id="chartLegend"></div>
        <div id="chartContainer"></div>
      </div>
    </div>
  </div>

  <!-- Invite / Install Modal -->
  <div class="modal-backdrop" id="inviteModal" onclick="if(event.target===this)closeModals()">
    <div class="modal">
      <div class="modal-head">
        <h3>Invite Friends & Install Antigravity Plugin</h3>
        <button class="btn btn-sm" onclick="closeModals()">✕</button>
      </div>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:14px;">
        Share the link or 1-line command below. When a friend runs the command, it installs the <b>Antigravity Quota Radar (agy-radar)</b> side-panel plugin + auto-sync hook and joins this room automatically.
      </p>

      <div class="field">
        <label>Room Invite Code</label>
        <div class="code-box">
          <code id="invCodeText">—</code>
          <button class="btn btn-sm" onclick="copyText('invCodeText')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>Shareable Web Dashboard Link</label>
        <div class="code-box">
          <code id="invLinkText">—</code>
          <button class="btn btn-sm" onclick="copyText('invLinkText')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>Windows (PowerShell 1-Line Install & Auto-Join)</label>
        <div class="code-box">
          <code id="invPs1Text">—</code>
          <button class="btn btn-sm btn-primary" onclick="copyText('invPs1Text')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>macOS / Linux (Terminal 1-Line Install & Auto-Join)</label>
        <div class="code-box">
          <code id="invShText">—</code>
          <button class="btn btn-sm btn-primary" onclick="copyText('invShText')">Copy</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Settings & Alerts Modal -->
  <div class="modal-backdrop" id="settingsModal" onclick="if(event.target===this)closeModals()">
    <div class="modal">
      <div class="modal-head">
        <h3>Room Alerts & Webhook Settings</h3>
        <button class="btn btn-sm" onclick="closeModals()">✕</button>
      </div>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:14px;">
        Get notified automatically when anyone's 5-hour or weekly quota drops low or resets back to 100% (even while their PC is turned off).
      </p>

      <div class="field">
        <label>Room Name</label>
        <input id="setRoomName" />
      </div>

      <div class="field">
        <label>Low Quota Alert Threshold (%)</label>
        <input id="setThreshold" type="number" min="5" max="50" value="15" />
      </div>

      <div class="field">
        <label>Discord Webhook URL (optional)</label>
        <input id="setDiscordUrl" placeholder="https://discord.com/api/webhooks/..." />
      </div>

      <div class="field">
        <label>Telegram Bot Token (optional)</label>
        <input id="setTgToken" type="password" placeholder="123456789:ABCdef..." />
      </div>

      <div class="field">
        <label>Telegram Chat ID (optional)</label>
        <input id="setTgChatId" placeholder="-1001234567890 or your user ID" />
      </div>

      <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:18px;">
        <button class="btn" onclick="saveSettings(true)">Send Test Alert</button>
        <button class="btn btn-primary" onclick="saveSettings(false)">Save Settings</button>
      </div>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    let activeRoomCode = '';
    let roomData = null;
    let pollTimer = null;
    let tickTimer = null;
    let lastFetchClientMs = 0;
    let browserAlertsOn = localStorage.getItem('agy_browser_alerts') === '1';
    const alertedBrowserKeys = new Set();
    const selectedAccountByMember = {};
    const showHiddenAcctsByMember = {};
    let showHiddenCards = false;

    function selectAccountTab(memberId, accountKey) {
      selectedAccountByMember[memberId] = accountKey;
      renderDashboard();
    }

    function toggleHiddenAccts(memberId) {
      showHiddenAcctsByMember[memberId] = !showHiddenAcctsByMember[memberId];
      renderDashboard();
    }

    function toggleHiddenCardsSection() {
      showHiddenCards = !showHiddenCards;
      renderDashboard();
    }

    async function toggleVisibility(ev, memberId, accountKey, hideFlag) {
      if (ev) ev.stopPropagation();
      await fetch('/api/rooms/visibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: activeRoomCode,
          memberId,
          accountKey: accountKey || '',
          hidden: Boolean(hideFlag)
        })
      });
      if (hideFlag && accountKey && selectedAccountByMember[memberId] === accountKey) {
        delete selectedAccountByMember[memberId];
      }
      showToast(hideFlag ? 'Hidden from room view' : 'Restored to room view');
      refreshRoom();
    }

    async function removeAccountTab(ev, memberId, accountKey, label) {
      ev.stopPropagation();
      if (!confirm('Remove switched account tab "' + label + '"?')) return;
      await fetch('/api/rooms/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId, accountKey })
      });
      if (selectedAccountByMember[memberId] === accountKey) {
        delete selectedAccountByMember[memberId];
      }
      showToast('Removed account tab ' + label);
      refreshRoom();
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.display = 'none'; }, 3200);
    }

    function escapeHtml(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function copyText(id) {
      const val = document.getElementById(id).textContent;
      navigator.clipboard.writeText(val).then(() => showToast('Copied to clipboard!'));
    }

    function closeModals() {
      document.getElementById('inviteModal').classList.remove('open');
      document.getElementById('settingsModal').classList.remove('open');
    }

    function updateNotifyBtn() {
      const btn = document.getElementById('btnNotify');
      if (!btn) return;
      if (browserAlertsOn && 'Notification' in window && Notification.permission === 'granted') {
        btn.textContent = '🔔 Browser Alerts: On';
        btn.style.borderColor = '#22c55e';
      } else {
        browserAlertsOn = false;
        btn.textContent = '🔔 Browser Alerts: Off';
        btn.style.borderColor = '';
      }
    }

    async function toggleBrowserNotifications() {
      if (!('Notification' in window)) {
        showToast('Browser notifications are not supported here.');
        return;
      }
      if (browserAlertsOn) {
        browserAlertsOn = false;
        localStorage.setItem('agy_browser_alerts', '0');
        updateNotifyBtn();
        showToast('Browser notifications turned off.');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        browserAlertsOn = true;
        localStorage.setItem('agy_browser_alerts', '1');
        updateNotifyBtn();
        showToast('Browser alerts enabled for low quota & 100% resets!');
      } else {
        showToast('Notification permission denied by browser.');
      }
    }

    function formatCountdown(sec) {
      if (!sec || sec <= 0) return '';
      const d = Math.floor(sec / 86400);
      const h = Math.floor((sec % 86400) / 3600);
      const m = Math.floor((sec % 3600) / 60);
      if (d > 0) return 'Resets in ' + d + 'd ' + h + 'h';
      if (h > 0) return 'Resets in ' + h + 'h ' + m + 'm';
      if (m > 0) return 'Resets in ' + m + 'm';
      return 'Resets in ' + sec + 's';
    }

    function formatAgo(ts) {
      if (!ts) return 'Waiting for first sync...';
      const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
      if (diff < 15) return 'Synced just now';
      if (diff < 60) return 'Synced ' + diff + 's ago';
      if (diff < 3600) return 'Synced ' + Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return 'Synced ' + Math.floor(diff / 3600) + 'h ago';
      return 'Synced ' + Math.floor(diff / 86400) + 'd ago';
    }

    function ringColor(frac) {
      if (frac < 0.15) return 'var(--red)';
      if (frac < 0.40) return 'var(--amber)';
      return 'var(--green)';
    }

    function renderRing(frac) {
      const r = 8.5;
      const c = 2 * Math.PI * r;
      const clamped = Math.max(0, Math.min(1, frac));
      const offset = c * (1 - clamped);
      const stroke = ringColor(clamped);
      return '<svg class="ring-svg" viewBox="0 0 22 22">' +
        '<circle class="ring-bg" cx="11" cy="11" r="' + r + '"></circle>' +
        '<circle class="ring-fg" cx="11" cy="11" r="' + r + '" stroke="' + stroke +
        '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"></circle>' +
      '</svg>';
    }

    function initials(name) {
      const parts = String(name || '?').trim().split(/\\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return String(name || '?').slice(0, 2).toUpperCase();
    }

    async function createNewRoom() {
      const roomName = document.getElementById('createRoomName').value.trim() || 'Antigravity Squad';
      const displayName = document.getElementById('createDisplayName').value.trim() || 'Founder';
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName, displayName })
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.error || 'Failed to create room');
        return;
      }
      activeRoomCode = data.room.viewToken;
      localStorage.setItem('agy_room_code', activeRoomCode);
      history.replaceState(null, '', '/?room=' + encodeURIComponent(activeRoomCode));
      await refreshRoom();
      openInviteModal(displayName);
    }

    async function openRoomByCode() {
      const val = document.getElementById('joinCodeInput').value.trim();
      if (!val) {
        showToast('Enter your Room Invite Code first.');
        return;
      }
      let code = val;
      try {
        if (val.includes('room=')) {
          const u = new URL(val);
          code = u.searchParams.get('room') || val;
        }
      } catch {}
      activeRoomCode = code;
      const ok = await refreshRoom();
      if (ok) {
        localStorage.setItem('agy_room_code', roomData.room.viewToken || code);
        history.replaceState(null, '', '/?room=' + encodeURIComponent(roomData.room.viewToken || code));
      }
    }

    function switchRoom() {
      localStorage.removeItem('agy_room_code');
      activeRoomCode = '';
      roomData = null;
      history.replaceState(null, '', '/');
      document.getElementById('dashboardView').style.display = 'none';
      document.getElementById('roomActions').style.display = 'none';
      document.getElementById('landingView').style.display = 'grid';
      document.getElementById('headerTitle').textContent = 'Antigravity Quota Radar';
      document.getElementById('headerSub').textContent = 'agy-radar · Shared model quota & credit monitor';
    }

    async function removeMember(memberId, name) {
      if (!confirm('Remove "' + name + '" from this room board?')) return;
      await fetch('/api/rooms/member', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId })
      });
      showToast('Removed ' + name);
      refreshRoom();
    }

    async function renameCard(ev, memberId, currentName) {
      if (ev) ev.stopPropagation();
      const next = prompt('Rename card title:', currentName || '');
      if (!next || !next.trim() || next.trim() === currentName) return;
      await fetch('/api/rooms/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId, displayName: next.trim() })
      });
      showToast('Renamed to ' + next.trim());
      refreshRoom();
    }

    async function cyclePlanBadge(ev, memberId, curOverride) {
      if (ev) ev.stopPropagation();
      const order = ['', 'Ultra', 'Pro', 'Free'];
      const idx = order.indexOf(curOverride || '');
      const next = order[(idx + 1) % order.length];
      await fetch('/api/rooms/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId, planOverride: next })
      });
      showToast('Plan badge: ' + (next || 'Auto'));
      refreshRoom();
    }

    function openInviteModal(presetName) {
      if (!roomData) return;
      const origin = window.location.origin;
      const invite = roomData.room.inviteCode;
      const link = origin + '/?room=' + encodeURIComponent(roomData.room.viewToken);
      const nameQuery = presetName ? '&name=' + encodeURIComponent(presetName) : '';
      document.getElementById('invCodeText').textContent = invite;
      document.getElementById('invLinkText').textContent = link;
      document.getElementById('invPs1Text').textContent =
        'curl.exe -fsSL "' + origin + '/install.ps1?invite=' + invite + nameQuery + '" | Out-String | iex';
      document.getElementById('invShText').textContent =
        'curl -fsSL "' + origin + '/install.sh?invite=' + invite + nameQuery + '" | sh';
      document.getElementById('inviteModal').classList.add('open');
    }

    function openSettingsModal() {
      if (!roomData) return;
      document.getElementById('setRoomName').value = roomData.room.name || '';
      document.getElementById('setThreshold').value = Math.round((roomData.room.lowThreshold || 0.15) * 100);
      document.getElementById('setDiscordUrl').value = '';
      document.getElementById('setDiscordUrl').placeholder = roomData.room.hasDiscordWebhook
        ? 'Configured (leave blank to clear, or paste new URL)'
        : 'https://discord.com/api/webhooks/...';
      document.getElementById('setTgToken').value = roomData.room.hasTelegramAlert ? '__KEEP__' : '';
      document.getElementById('setTgChatId').value = roomData.room.telegramChatId || '';
      document.getElementById('settingsModal').classList.add('open');
    }

    async function saveSettings(testAlert) {
      if (!roomData) return;
      const discordVal = document.getElementById('setDiscordUrl').value.trim();
      const payload = {
        code: activeRoomCode,
        roomName: document.getElementById('setRoomName').value.trim(),
        lowThreshold: Number(document.getElementById('setThreshold').value || 15) / 100,
        telegramBotToken: document.getElementById('setTgToken').value.trim(),
        telegramChatId: document.getElementById('setTgChatId').value.trim(),
        testAlert: Boolean(testAlert)
      };
      if (discordVal) payload.discordWebhookUrl = discordVal;

      const res = await fetch('/api/rooms/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.error || 'Failed to save');
        return;
      }
      if (testAlert) {
        const d = data.testDelivery || {};
        const msg = [
          d.discord ? ('Discord: ' + (d.discord.sent ? 'Sent!' : d.discord.error)) : '',
          d.telegram ? ('Telegram: ' + (d.telegram.sent ? 'Sent!' : d.telegram.error)) : ''
        ].filter(Boolean).join(' | ') || 'Configure Discord or Telegram fields first.';
        showToast(msg);
      } else {
        showToast('Room settings saved!');
        closeModals();
      }
      refreshRoom();
    }

    async function refreshRoom(manual) {
      if (!activeRoomCode) return false;
      try {
        const res = await fetch('/api/rooms/view?code=' + encodeURIComponent(activeRoomCode));
        const data = await res.json();
        if (!data.ok) {
          showToast(data.error || 'Room not found');
          if (!roomData) {
            document.getElementById('landingView').style.display = 'grid';
          }
          return false;
        }
        roomData = data;
        lastFetchClientMs = Date.now();
        document.getElementById('landingView').style.display = 'none';
        document.getElementById('dashboardView').style.display = 'block';
        document.getElementById('roomActions').style.display = 'flex';
        document.getElementById('headerTitle').textContent = data.room.name;
        document.getElementById('headerSub').textContent =
          'Invite Code: ' + data.room.inviteCode + ' · Live sync every 30s';
        updateNotifyBtn();
        renderDashboard();
        renderChart();
        if (manual) showToast('Updated just now');
        return true;
      } catch (e) {
        showToast('Network error reaching server');
        return false;
      }
    }

    function defaultGroupsPlaceholder() {
      return [
        {
          name: 'Gemini Models',
          buckets: [
            { id: 'gemini-weekly', name: 'Weekly limit', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 },
            { id: 'gemini-5h', name: '5h limit', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 }
          ]
        },
        {
          name: 'Claude and GPT models',
          buckets: [
            { id: '3p-weekly', name: 'Weekly limit', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 },
            { id: '3p-5h', name: '5h limit', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 }
          ]
        }
      ];
    }

    function shortBucketLabel(name, windowStr) {
      if (windowStr === '5h' || /five hour|5h/i.test(name)) return '5h limit';
      if (windowStr === 'weekly' || /weekly/i.test(name)) return 'Weekly limit';
      return name;
    }

    function renderDashboard() {
      if (!roomData) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - lastFetchClientMs) / 1000));
      const members = roomData.members || [];
      const threshold = roomData.room.lowThreshold || 0.15;

      // Summary metrics
      const syncedMembers = members.filter(m => m.hasSynced);
      const onlineCount = members.filter(m => m.isOnline).length;
      let bestMember = null;
      let nextResetSec = null;
      let nextResetWho = '';

      for (const m of syncedMembers) {
        if (m.effectiveHidden) continue;
        const acctList = (m.accounts && m.accounts.length > 0)
          ? m.accounts.filter(a => !a.isHidden)
          : [{ accountKey: 'default', maskedEmail: m.maskedEmail || '', summary: m.summary, groups: m.groups }];

        for (const acct of acctList) {
          const who = acct.maskedEmail ? (m.displayName + ' (' + acct.maskedEmail + ')') : m.displayName;
          const s = acct.summary || m.summary || {};
          const g5 = s.gemini5h ?? 1;
          const g5RemSec = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
          const effG5 = (s.gemini5hResetSec > 0 && g5RemSec === 0) ? 1 : g5;
          if (!bestMember || effG5 > bestMember.val) {
            bestMember = { name: who, val: effG5 };
          }
          if (g5RemSec > 0 && (nextResetSec === null || g5RemSec < nextResetSec)) {
            nextResetSec = g5RemSec;
            nextResetWho = who;
          }

          // Browser notifications across ALL switched accounts
          if (browserAlertsOn) {
            for (const g of (acct.groups || [])) {
              for (const b of (g.buckets || [])) {
                const origR = b.resets_in_seconds || 0;
                const remR = Math.max(0, origR - elapsedSec);
                const justReset = origR > 0 && remR === 0;
                const frac = justReset ? 1 : (b.effective_remaining_fraction ?? b.remaining_fraction ?? 1);
                const pct = Math.round(frac * 100);
                if (justReset) {
                  const k = m.id + ':' + acct.accountKey + ':' + b.id + ':' + b.reset_time + ':reset';
                  if (!alertedBrowserKeys.has(k)) {
                    alertedBrowserKeys.add(k);
                    new Notification('⚡ Quota Reset to 100%: ' + who, {
                      body: g.name + ' (' + shortBucketLabel(b.name, b.window) + ') is back at 100%!'
                    });
                  }
                } else if (frac <= threshold) {
                  const k = m.id + ':' + acct.accountKey + ':' + b.id + ':' + b.reset_time + ':low';
                  if (!alertedBrowserKeys.has(k)) {
                    alertedBrowserKeys.add(k);
                    new Notification('⚠️ Low Quota: ' + who + ' (' + pct + '%)', {
                      body: g.name + ' — ' + shortBucketLabel(b.name, b.window) + ' has ' + pct + '% remaining.'
                    });
                  }
                }
              }
            }
          }
        }
      }

      const ps = roomData.poolSummary || {};
      const poolTitleVal = ps.distinctPoolCount
        ? (ps.sharedPoolCount > 0
            ? (ps.distinctPoolCount + ' Pools (' + ps.sharedPoolCount + ' Shared)')
            : (ps.distinctPoolCount + ' Independent'))
        : members.length + ' Members';
      const poolSubVal = ps.distinctPoolCount
        ? ('Deduplicated 5h total: ' + (ps.deduplicatedGemini5hTotalPct ?? 0) + '% (' + onlineCount + ' online)')
        : (onlineCount + ' active recently');

      document.getElementById('summaryStrip').innerHTML =
        '<div class="stat-tile">' +
          '<div class="stat-label">Quota Pools (' + members.length + ' Members)</div>' +
          '<div class="stat-val">' + escapeHtml(poolTitleVal) + '</div>' +
          '<div class="stat-sub">' + escapeHtml(poolSubVal) + '</div>' +
        '</div>' +
        '<div class="stat-tile">' +
          '<div class="stat-label">Most Gemini 5h Left</div>' +
          '<div class="stat-val">' + (bestMember ? Math.round(bestMember.val * 100) + '%' : '—') + '</div>' +
          '<div class="stat-sub">' + (bestMember ? escapeHtml(bestMember.name) : 'Waiting for first sync') + '</div>' +
        '</div>' +
        '<div class="stat-tile">' +
          '<div class="stat-label">Next 5h Quota Reset</div>' +
          '<div class="stat-val">' + (nextResetSec ? formatCountdown(nextResetSec).replace('Resets in ', '') : 'All Ready') + '</div>' +
          '<div class="stat-sub">' + (nextResetWho ? escapeHtml(nextResetWho) : 'No active 5h cooldowns') + '</div>' +
        '</div>' +
        '<div class="stat-tile">' +
          '<div class="stat-label">Webhook Alerts</div>' +
          '<div class="stat-val">' + ((roomData.room.hasDiscordWebhook || roomData.room.hasTelegramAlert) ? 'Active' : 'Optional') + '</div>' +
          '<div class="stat-sub">Low threshold: ' + Math.round(threshold * 100) + '%</div>' +
        '</div>';

      if (members.length === 0) {
        document.getElementById('cardsGrid').innerHTML =
          '<div class="empty-hint">No members yet — click <b>+ Invite Friend / Plugin</b> above to connect your Antigravity IDE!</div>';
        document.getElementById('hiddenGridWrap').innerHTML = '';
        return;
      }

      const visibleMembers = members.filter(m => !m.effectiveHidden);
      const hiddenMembers = members.filter(m => m.effectiveHidden);

      function renderCard(m, inHiddenTray) {
        const allAccts = Array.isArray(m.accounts) ? m.accounts : [];
        const visAccts = allAccts.filter(a => !a.isHidden);
        const hidAccts = allAccts.filter(a => a.isHidden);
        const expandHid = inHiddenTray || Boolean(showHiddenAcctsByMember[m.id]);
        const tabPool = expandHid ? allAccts : visAccts;

        const selectedKey =
          selectedAccountByMember[m.id] ||
          (tabPool.find(a => a.isCurrentCli) && tabPool.find(a => a.isCurrentCli).accountKey) ||
          (tabPool[0] && tabPool[0].accountKey) ||
          m.activeAccountKey ||
          (allAccts[0] && allAccts[0].accountKey) ||
          '';
        const selectedAcct =
          tabPool.find(a => a.accountKey === selectedKey) ||
          tabPool[0] ||
          allAccts[0] ||
          null;

        const displayGroups = selectedAcct && selectedAcct.groups && selectedAcct.groups.length > 0
          ? selectedAcct.groups
          : ((m.groups && m.groups.length > 0) ? m.groups : defaultGroupsPlaceholder());
        const displayModel = selectedAcct ? (selectedAcct.lastModel || '') : (m.lastModel || '');
        const displayCredits = selectedAcct ? (selectedAcct.remainingCredits ?? 0) : (m.remainingCredits ?? 0);
        const displayUsedAt = selectedAcct
          ? (selectedAcct.lastUsedAt || selectedAcct.lastSyncedAt || m.lastUsedAt || m.lastSyncedAt)
          : (m.lastUsedAt || m.lastSyncedAt);
        const isAcctActive = selectedAcct ? Boolean(selectedAcct.isActive) : Boolean(m.isOnline);
        const displayEmailLabel = selectedAcct ? (selectedAcct.maskedEmail || '') : (m.maskedEmail || '');
        const displayAcctKey = selectedAcct ? (selectedAcct.accountKey || '') : '';
        const isSelHidden = selectedAcct ? Boolean(selectedAcct.isHidden) : Boolean(m.isHidden);

        const showTabRow = tabPool.length >= 2 || hidAccts.length > 0;
        let acctTabsHtml = '';
        if (showTabRow) {
          acctTabsHtml = '<div class="acct-tabs">' + tabPool.map(a => {
            const s = a.summary || {};
            const g5Rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
            const g5Eff = (s.gemini5hResetSec > 0 && g5Rem === 0) ? 1 : (s.gemini5h ?? 1);
            const g5Pct = Math.round(g5Eff * 100);
            const isSel = selectedAcct && selectedAcct.accountKey === a.accountKey;
            const isReady = !a.isActive && g5Pct >= 99;
            const dotPrefix = a.isHidden ? '🙈 ' : (a.isActive ? '🟢 ' : (isReady ? '⚡ ' : ''));
            const hideSpan = '<span class="acct-x" title="' + (a.isHidden ? 'Unhide account' : 'Hide unused account') + '" onclick="toggleVisibility(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(a.accountKey) + '\\', ' + (a.isHidden ? 'false' : 'true') + ')">' + (a.isHidden ? 'Unhide' : '👁') + '</span>';
            const removeX = !a.isActive
              ? '<span class="acct-x" title="Delete account tab" onclick="removeAccountTab(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(a.accountKey) + '\\', \\'' + escapeHtml(a.maskedEmail.replace(/'/g, '')) + '\\')">×</span>'
              : '';
            return '<button class="acct-tab ' + (isSel ? 'selected ' : '') + (isReady ? 'ready' : '') +
              '" onclick="selectAccountTab(\\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(a.accountKey) + '\\')">' +
              dotPrefix + escapeHtml(a.maskedEmail) + ' · ' + g5Pct + '%' + hideSpan + removeX +
            '</button>';
          }).join('') +
          ((hidAccts.length > 0 && !inHiddenTray)
            ? '<button class="acct-tab" onclick="toggleHiddenAccts(\\'' + escapeHtml(m.id) + '\\')">' + (expandHid ? 'Hide hidden' : ('👁 Hidden (' + hidAccts.length + ')')) + '</button>'
            : '') +
          '</div>';
        }

        const groupsHtml = displayGroups.map(g => {
          const rows = (g.buckets || []).map(b => {
            const origReset = b.resets_in_seconds || 0;
            const remSec = Math.max(0, origReset - elapsedSec);
            const justResetLive = origReset > 0 && remSec === 0;
            const frac = !m.hasSynced ? 1 : (justResetLive ? 1 : (b.effective_remaining_fraction ?? b.remaining_fraction ?? 1));
            const pct = Math.round(frac * 100);

            let subText = '';
            if (!m.hasSynced) {
              subText = 'Run 1-line installer to sync';
            } else if (b.was_auto_reset || justResetLive) {
              subText = '⚡ Reset complete (100%)';
            } else if (remSec > 0) {
              subText = formatCountdown(remSec);
            } else {
              subText = 'Full quota ready';
            }

            return '<div class="bucket-row">' +
              '<div class="bucket-left">' +
                '<div class="bucket-name">' + escapeHtml(shortBucketLabel(b.name, b.window)) + '</div>' +
                '<div class="bucket-reset">' + escapeHtml(subText) + '</div>' +
              '</div>' +
              '<div class="bucket-right">' +
                '<span class="bucket-pct">' + (m.hasSynced ? (pct + '% left') : '—') + '</span>' +
                renderRing(frac) +
              '</div>' +
            '</div>';
          }).join('');

          return '<div class="quota-group">' +
            '<div class="group-title">' + escapeHtml(g.name) + '</div>' +
            rows +
          '</div>';
        }).join('');

        const showEmailPill = displayEmailLabel && displayEmailLabel.toLowerCase() !== String(m.displayName || '').toLowerCase();
        const emailBadge = showEmailPill
          ? '<span class="pill pill-email' + (!isAcctActive ? ' inactive' : '') + '" title="Signed-in account (masked locally)">' + escapeHtml(displayEmailLabel) + '</span>'
          : '';
        const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
        const lastUser = m.lastUser || null;
        const usedByBadge = (m.userCollision && activeUsers.length >= 2)
          ? '<span class="pill pill-collision" title="Multiple friends actively using this same account!">👥 Used by ' + escapeHtml(activeUsers.join(' & ')) + '</span>'
          : (isAcctActive && activeUsers.length === 1)
          ? '<span class="pill pill-user">👤 Used by ' + escapeHtml(activeUsers[0]) + '</span>'
          : '';
        const noSyncBadge = (m.hasSynced && !isAcctActive)
          ? '<span class="pill pill-nosync" title="Not actively syncing in current IDE session">No sync</span>'
          : '';

        const poolInfo = (selectedAcct && selectedAcct.pool) ? selectedAcct.pool : (m.pool || null);
        const tierLabel = m.planOverride || (poolInfo && poolInfo.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '');
        const tierCls = tierLabel === 'Ultra' ? 'pill-tier-ultra' : (tierLabel.includes('Pro') ? 'pill-tier-pro' : 'pill-tier-free');
        const tierBadge = tierLabel
          ? '<span class="pill pill-tier ' + tierCls + '" title="Click to cycle plan badge (Auto → Ultra → Pro → Free)" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')">' + escapeHtml(tierLabel) + ' ▾</span>'
          : '';
        const modelBadge = displayModel
          ? '<span class="pill pill-model" title="Last model used by this account">✦ ' + escapeHtml(displayModel) + '</span>'
          : '';
        const creditsBadge = '<span class="pill pill-credits">⚡ ' + displayCredits + ' Credits</span>';

        let poolBannerHtml = '';
        if (m.hasSynced && poolInfo) {
          const pCls = poolInfo.status === 'shared' ? 'shared' : (poolInfo.status === 'independent' ? '' : 'idle');
          let burnLine = '';
          if (poolInfo.status === 'shared' && Array.isArray(poolInfo.sharedBurnBreakdown) && poolInfo.sharedBurnBreakdown.length > 0) {
            const parts = poolInfo.sharedBurnBreakdown.map(b =>
              escapeHtml(b.name) + ' used ' + b.weeklyUsedPct + '% wk (' + b.fiveHourUsedPct + '% 5h)'
            );
            burnLine = '<div class="pool-burn-note">Shared Pool Burn: ' + parts.join(' · ') + '</div>';
          }
          poolBannerHtml = '<div class="pool-banner ' + pCls + '" title="' + escapeHtml(poolInfo.tooltip || '') + '">' +
            '<span>' + escapeHtml(poolInfo.statusLabel) + '</span>' +
            tierBadge +
            burnLine +
          '</div>';
        }

        const agoClean = formatAgo(displayUsedAt).replace('Synced ', '');
        const metaLine = !m.hasSynced
          ? 'Waiting for first sync'
          : (isAcctActive
              ? ('Used ' + agoClean)
              : (lastUser && lastUser.name
                  ? ('Last: ' + lastUser.name + ' · ' + agoClean + ' · No sync')
                  : ('Used ' + agoClean + ' · No sync')));

        return '<div class="member-card' + (inHiddenTray ? ' dimmed' : '') + '">' +
          '<div class="card-head">' +
            '<div class="user-info">' +
              '<div class="avatar" style="background:' + escapeHtml(m.avatarColor || '#8b5cf6') + ';">' + escapeHtml(initials(m.displayName)) + '</div>' +
              '<div style="min-width:0;">' +
                '<div class="user-name-row" style="flex-wrap:wrap;">' +
                  '<span class="user-name">' + escapeHtml(m.displayName) + '</span>' +
                  '<button class="icon-btn" title="Rename card title" onclick="renameCard(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.displayName.replace(/'/g, '')) + '\\')">✎</button>' +
                  '<span class="status-dot ' + (isAcctActive ? 'online' : '') + '" title="' + (isAcctActive ? 'Actively used recently' : 'No sync / Inactive') + '"></span>' +
                  emailBadge +
                  usedByBadge +
                  noSyncBadge +
                '</div>' +
                '<div class="sync-meta">' + escapeHtml(metaLine) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="badges-col">' + creditsBadge + modelBadge + '</div>' +
          '</div>' +
          acctTabsHtml +
          poolBannerHtml +
          groupsHtml +
          '<div class="card-foot">' +
            '<span>🔥 ' + escapeHtml(m.burnRate ? m.burnRate.paceNote : 'Steady') + '</span>' +
            '<span style="display:inline-flex; gap:6px; align-items:center;">' +
              '<button class="icon-btn" title="' + (inHiddenTray ? 'Unhide card' : 'Hide card from room view') + '" onclick="toggleVisibility(event, \\'' + escapeHtml(m.id) + '\\', \\'\\', ' + (inHiddenTray ? 'false' : 'true') + ')">' + (inHiddenTray ? 'Unhide' : '👁 Hide') + '</button>' +
              '<button class="remove-btn" title="Permanently delete member card" onclick="removeMember(\\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.displayName.replace(/'/g, '')) + '\\')">Remove</button>' +
            '</span>' +
          '</div>' +
        '</div>';
      }

      document.getElementById('cardsGrid').innerHTML = visibleMembers.map(m => renderCard(m, false)).join('');
      if (hiddenMembers.length > 0) {
        document.getElementById('hiddenGridWrap').innerHTML =
          '<button class="hidden-bar-btn" onclick="toggleHiddenCardsSection()">' +
            (showHiddenCards ? ('▾ Hide hidden accounts / cards (' + hiddenMembers.length + ')') : ('👁 Show hidden (' + hiddenMembers.length + ')')) +
          '</button>' +
          (showHiddenCards ? ('<div class="cards-grid">' + hiddenMembers.map(m => renderCard(m, true)).join('') + '</div>') : '');
      } else {
        document.getElementById('hiddenGridWrap').innerHTML = '';
      }
    }

    function renderChart() {
      if (!roomData) return;
      const metric = document.getElementById('chartMetric').value;
      const rangeMs = Number(document.getElementById('chartRange').value || 604800000);
      const now = Date.now();
      const minT = now - rangeMs;
      const members = roomData.members || [];

      const legendHtml = members.map(m =>
        '<span class="legend-item"><span class="legend-swatch" style="background:' + escapeHtml(m.avatarColor) + '"></span>' +
        escapeHtml(m.displayName) + '</span>'
      ).join('');
      document.getElementById('chartLegend').innerHTML = legendHtml;

      const W = 900, H = 210, padL = 42, padR = 16, padT = 14, padB = 28;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      let paths = '';
      let totalPoints = 0;

      for (const m of members) {
        const pts = (m.history || []).filter(p => p.t >= minT && p[metric] !== null && p[metric] !== undefined);
        if (pts.length === 0) continue;
        totalPoints += pts.length;
        const coords = pts.map(p => {
          const x = padL + ((p.t - minT) / rangeMs) * plotW;
          const y = padT + (1 - Math.max(0, Math.min(100, p[metric])) / 100) * plotH;
          return x.toFixed(1) + ',' + y.toFixed(1);
        });
        if (coords.length === 1) {
          const [cx, cy] = coords[0].split(',');
          paths += '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + escapeHtml(m.avatarColor) + '" />';
        } else {
          paths += '<polyline fill="none" stroke="' + escapeHtml(m.avatarColor) + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' + coords.join(' ') + '" />';
          const [lx, ly] = coords[coords.length - 1].split(',');
          paths += '<circle cx="' + lx + '" cy="' + ly + '" r="3.5" fill="' + escapeHtml(m.avatarColor) + '" />';
        }
      }

      if (totalPoints === 0) {
        document.getElementById('chartContainer').innerHTML =
          '<div class="empty-hint">History points will appear here automatically as you and your friends sync usage.</div>';
        return;
      }

      let grid = '';
      for (const pct of [0, 25, 50, 75, 100]) {
        const y = (padT + (1 - pct / 100) * plotH).toFixed(1);
        grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#222738" stroke-dasharray="3 3" />';
        grid += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 4) + '" fill="#64748b" font-size="11" text-anchor="end">' + pct + '%</text>';
      }

      const startLabel = rangeMs <= 86400000 ? '24h ago' : '7d ago';
      grid += '<text x="' + padL + '" y="' + (H - 6) + '" fill="#64748b" font-size="11">' + startLabel + '</text>';
      grid += '<text x="' + (W - padR) + '" y="' + (H - 6) + '" fill="#64748b" font-size="11" text-anchor="end">Now</text>';

      document.getElementById('chartContainer').innerHTML =
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%; height:auto; display:block;">' +
          grid + paths +
        '</svg>';
    }

    (async function init() {
      const params = new URLSearchParams(window.location.search);
      const urlRoom = params.get('room') || params.get('code') || '';
      const savedRoom = localStorage.getItem('agy_room_code') || '';
      activeRoomCode = urlRoom || savedRoom;

      if (activeRoomCode) {
        const ok = await refreshRoom();
        if (ok && urlRoom) {
          localStorage.setItem('agy_room_code', activeRoomCode);
        }
      } else {
        document.getElementById('landingView').style.display = 'grid';
      }

      pollTimer = setInterval(() => {
        if (activeRoomCode) refreshRoom(false);
      }, 30000);

      tickTimer = setInterval(() => {
        if (activeRoomCode && roomData) renderDashboard();
      }, 1000);
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
