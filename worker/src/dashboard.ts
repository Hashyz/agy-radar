export function handleDashboardHtml(): Response {
  const html = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quota Radar — Antigravity Telemetry</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #09090b;
      --surface-1: #111113;
      --surface-2: #18181b;
      --surface-3: #222226;
      --border: #222226;
      --border-subtle: #19191d;
      --border-strong: #323238;
      --fg: #fafafa;
      --fg-secondary: #d4d4d8;
      --fg-muted: #a1a1aa;
      --fg-subtle: #71717a;
      --green: #10b981;
      --amber: #f59e0b;
      --red: #ef4444;
      --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, 'Cascadia Mono', Consolas, monospace;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--bg);
      color: var(--fg);
      font-family: var(--font-sans);
      font-size: 13px;
      line-height: 1.45;
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }

    button, input, select { font-family: inherit; color: inherit; }
    .mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
    .tabular { font-variant-numeric: tabular-nums; }

    .shell {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px 24px 64px;
    }

    /* Top Header */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex-wrap: wrap;
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: var(--surface-2);
      border: 1px solid var(--border-strong);
      display: grid;
      place-items: center;
      color: var(--fg);
      flex-shrink: 0;
    }
    .brand-name {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.015em;
      color: var(--fg);
    }
    .crumb-sep {
      color: var(--fg-subtle);
      font-size: 14px;
      user-select: none;
    }
    .room-crumb {
      font-size: 14px;
      font-weight: 500;
      color: var(--fg-secondary);
    }
    .code-chip {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 500;
      color: var(--fg-muted);
      background: var(--surface-1);
      border: 1px solid var(--border);
      padding: 2px 7px;
      border-radius: 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: border-color 0.12s, color 0.12s;
    }
    .code-chip:hover {
      border-color: var(--border-strong);
      color: var(--fg);
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .btn {
      background: var(--surface-1);
      color: var(--fg-secondary);
      border: 1px solid var(--border);
      height: 30px;
      padding: 0 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      transition: background 0.12s, border-color 0.12s, color 0.12s;
    }
    .btn:hover {
      background: var(--surface-2);
      border-color: var(--border-strong);
      color: var(--fg);
    }
    .btn-primary {
      background: var(--fg);
      color: var(--bg);
      border-color: var(--fg);
      font-weight: 500;
    }
    .btn-primary:hover {
      background: #e4e4e7;
      border-color: #e4e4e7;
      color: var(--bg);
    }
    .btn-ghost {
      background: transparent;
      border-color: transparent;
      color: var(--fg-muted);
    }
    .btn-ghost:hover {
      background: var(--surface-2);
      border-color: var(--border);
      color: var(--fg);
    }
    .btn-sm {
      height: 26px;
      padding: 0 8px;
      font-size: 11.5px;
    }

    .svg-icon {
      width: 14px;
      height: 14px;
      stroke: currentColor;
      stroke-width: 1.6;
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
      flex-shrink: 0;
    }

    /* Landing / Onboarding */
    .landing-grid {
      max-width: 760px;
      margin: 48px auto;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 16px;
    }
    .panel {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 22px;
    }
    .panel h2 {
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin-bottom: 6px;
    }
    .panel p {
      font-size: 12.5px;
      color: var(--fg-muted);
      margin-bottom: 18px;
      line-height: 1.5;
    }
    .field { margin-bottom: 14px; }
    .field label {
      display: block;
      font-size: 11.5px;
      font-weight: 500;
      color: var(--fg-muted);
      margin-bottom: 6px;
    }
    .field input, .field select {
      width: 100%;
      height: 34px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--fg);
      padding: 0 10px;
      border-radius: 6px;
      font-size: 13px;
      outline: none;
      transition: border-color 0.12s;
    }
    .field input:focus, .field select:focus {
      border-color: var(--fg-muted);
    }

    /* Single-Row Hairline Telemetry Ribbon */
    .telemetry-ribbon {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 8px;
      margin-bottom: 16px;
      overflow: hidden;
    }
    @media (max-width: 820px) {
      .telemetry-ribbon { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .telemetry-ribbon { grid-template-columns: 1fr; }
    }
    .metric-cell {
      padding: 12px 16px;
      border-right: 1px solid var(--border-subtle);
      min-width: 0;
    }
    .metric-cell:last-child { border-right: none; }
    .metric-kicker {
      font-size: 10.5px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--fg-subtle);
      margin-bottom: 4px;
    }
    .metric-main {
      display: flex;
      align-items: baseline;
      gap: 8px;
      min-width: 0;
    }
    .metric-val {
      font-family: var(--font-mono);
      font-size: 16px;
      font-weight: 600;
      color: var(--fg);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .metric-sub {
      font-size: 12px;
      color: var(--fg-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Toolbar: View Switcher + Sort */
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .seg-group {
      display: inline-flex;
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 2px;
      gap: 2px;
    }
    .seg-btn {
      background: transparent;
      border: none;
      color: var(--fg-muted);
      height: 24px;
      padding: 0 9px;
      border-radius: 4px;
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background 0.1s, color 0.1s;
    }
    .seg-btn:hover { color: var(--fg); }
    .seg-btn.active {
      background: var(--surface-3);
      color: var(--fg);
    }
    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toolbar-label {
      font-size: 11.5px;
      color: var(--fg-subtle);
    }

    /* Precision Account Cards Grid */
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .acct-card {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      position: relative;
      transition: border-color 0.12s;
    }
    .acct-card:hover { border-color: var(--border-strong); }
    .acct-card.dimmed { opacity: 0.72; border-style: dashed; }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .id-group {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #3f3f46;
      flex-shrink: 0;
    }
    .status-dot.online {
      background: var(--green);
      box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
    }
    .card-title {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--fg);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .you-tag {
      font-size: 10.5px;
      font-weight: 500;
      color: var(--fg-subtle);
    }
    .mono-tag {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--fg-muted);
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 1px 6px;
      border-radius: 4px;
      white-space: nowrap;
    }

    .card-top-right {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .tier-tag {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--fg-muted);
      cursor: pointer;
      user-select: none;
      transition: border-color 0.12s, color 0.12s;
    }
    .tier-tag:hover { border-color: var(--border-strong); color: var(--fg); }
    .tier-tag.ultra {
      color: #e9d5ff;
      border-color: rgba(192, 132, 252, 0.35);
      background: rgba(192, 132, 252, 0.08);
    }
    .tier-tag.pro {
      color: #d4d4d8;
      border-color: #3f3f46;
      background: var(--surface-2);
    }

    /* Overflow Menu (⋯) */
    .menu-wrap { position: relative; }
    .menu-btn {
      width: 24px;
      height: 24px;
      border-radius: 5px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--fg-subtle);
      cursor: pointer;
      display: grid;
      place-items: center;
    }
    .menu-btn:hover, .menu-btn.open {
      background: var(--surface-2);
      border-color: var(--border);
      color: var(--fg);
    }
    .menu-pop {
      position: absolute;
      right: 0;
      top: 28px;
      width: 176px;
      background: var(--surface-2);
      border: 1px solid var(--border-strong);
      border-radius: 6px;
      padding: 4px;
      z-index: 30;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
    }
    .menu-item {
      width: 100%;
      background: transparent;
      border: none;
      color: var(--fg-secondary);
      font-size: 12px;
      padding: 6px 8px;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-align: left;
    }
    .menu-item:hover { background: var(--surface-3); color: var(--fg); }
    .menu-item.danger { color: #f87171; }
    .menu-item.danger:hover { background: rgba(239, 68, 68, 0.12); color: #fca5a5; }
    .menu-sep { height: 1px; background: var(--border); margin: 4px 0; }

    /* Operator & Status Meta Strip */
    .meta-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 7px 10px;
      background: var(--bg);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      margin-bottom: 14px;
      font-size: 11.5px;
      color: var(--fg-muted);
    }
    .meta-strip.collision {
      border-color: rgba(239, 68, 68, 0.45);
      background: rgba(239, 68, 68, 0.06);
      color: #fca5a5;
    }
    .meta-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex-wrap: wrap;
    }
    .operator-name { color: var(--fg); font-weight: 500; }
    .nosync-badge {
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--amber);
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.28);
      padding: 1px 5px;
      border-radius: 3px;
    }
    .model-tag {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--fg-subtle);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 160px;
    }

    /* Shared Pool Alert Line (Only loud when actually shared; quiet inline otherwise) */
    .shared-note {
      font-size: 11px;
      padding: 6px 9px;
      border-radius: 5px;
      background: rgba(245, 158, 11, 0.07);
      border: 1px solid rgba(245, 158, 11, 0.3);
      color: #fcd34d;
      margin-bottom: 12px;
    }

    /* Quota Progress Sections */
    .q-section { margin-bottom: 12px; }
    .q-section:last-of-type { margin-bottom: 10px; }
    .q-sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 7px;
    }
    .q-sec-title {
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--fg-subtle);
    }

    .q-item { margin-bottom: 9px; }
    .q-item:last-child { margin-bottom: 0; }
    .q-row-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 5px;
    }
    .q-label-wrap {
      display: flex;
      align-items: baseline;
      gap: 8px;
      min-width: 0;
    }
    .q-name {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--fg-secondary);
    }
    .q-reset {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--fg-subtle);
      font-variant-numeric: tabular-nums;
    }
    .q-pct {
      font-family: var(--font-mono);
      font-size: 12.5px;
      font-weight: 600;
      color: var(--fg);
      font-variant-numeric: tabular-nums;
    }
    .q-track {
      width: 100%;
      height: 6px;
      background: #1c1c20;
      border-radius: 3px;
      overflow: hidden;
    }
    .q-fill {
      height: 100%;
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    /* Card Footer */
    .card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid var(--border-subtle);
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--fg-subtle);
    }
    .foot-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cr-active { color: var(--fg-secondary); }

    /* Dense Comparison Table View */
    .table-wrap {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow-x: auto;
      margin-bottom: 20px;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    .data-table th {
      text-align: left;
      font-size: 10.5px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--fg-subtle);
      padding: 10px 14px;
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }
    .data-table td {
      padding: 10px 14px;
      border-bottom: 1px solid var(--border-subtle);
      vertical-align: middle;
      white-space: nowrap;
    }
    .data-table tr:last-child td { border-bottom: none; }
    .data-table tr:hover td { background: rgba(255, 255, 255, 0.015); }
    .tbl-bar-cell { min-width: 155px; }
    .tbl-bar-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .tbl-track {
      width: 68px;
      height: 5px;
      background: #1c1c20;
      border-radius: 3px;
      overflow: hidden;
      flex-shrink: 0;
    }

    /* Hidden Section Drawer */
    .hidden-drawer-btn {
      width: 100%;
      background: transparent;
      border: 1px dashed var(--border);
      color: var(--fg-subtle);
      height: 32px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      margin-bottom: 16px;
      transition: border-color 0.12s, color 0.12s;
    }
    .hidden-drawer-btn:hover {
      border-color: var(--border-strong);
      color: var(--fg-muted);
    }

    /* Telemetry Chart Panel */
    .chart-panel {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px 18px;
    }
    .chart-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .chart-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--fg);
    }
    .chart-sub {
      font-size: 11.5px;
      color: var(--fg-subtle);
    }
    .chart-controls { display: flex; gap: 6px; flex-wrap: wrap; }
    .chart-select {
      height: 26px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--fg-secondary);
      border-radius: 5px;
      padding: 0 8px;
      font-size: 11.5px;
      outline: none;
    }
    .legend {
      display: flex;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      font-size: 11.5px;
      color: var(--fg-muted);
    }
    .legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .legend-line { width: 10px; height: 2px; border-radius: 1px; }

    /* Modals */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(2px);
      display: none;
      place-items: center;
      z-index: 60;
      padding: 16px;
    }
    .modal-backdrop.open { display: grid; }
    .modal {
      background: var(--surface-1);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      width: 100%;
      max-width: 560px;
      padding: 22px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.75);
    }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }
    .modal-head h3 { font-size: 15px; font-weight: 600; }
    .code-box {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--fg-secondary);
      overflow-x: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }
    .code-box code { white-space: nowrap; }

    .inline-edit-input {
      height: 24px;
      width: 130px;
      background: var(--bg);
      border: 1px solid var(--fg-muted);
      color: var(--fg);
      padding: 0 7px;
      border-radius: 4px;
      font-size: 12.5px;
      outline: none;
    }

    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: var(--surface-2);
      border: 1px solid var(--border-strong);
      color: var(--fg);
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      display: none;
      z-index: 90;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.6);
    }
    .empty-state {
      padding: 28px;
      text-align: center;
      color: var(--fg-subtle);
      font-size: 12.5px;
      background: var(--surface-1);
      border-radius: 8px;
      border: 1px dashed var(--border);
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand-row">
        <div class="brand-mark" aria-hidden="true">
          <svg class="svg-icon" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9"></circle>
            <circle cx="12" cy="12" r="4"></circle>
            <line x1="12" y1="3" x2="12" y2="5"></line>
            <line x1="21" y1="12" x2="19" y2="12"></line>
          </svg>
        </div>
        <span class="brand-name">Quota Radar</span>
        <span class="crumb-sep" id="roomCrumbSep" style="display:none;">/</span>
        <span class="room-crumb" id="roomCrumbName" style="display:none;"></span>
        <button class="code-chip" id="roomCodeChip" style="display:none;" onclick="copyActiveCode()" title="Click to copy Room Invite Code">
          <span id="roomCodeText"></span>
          <svg class="svg-icon" style="width:12px;height:12px;" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        </button>
      </div>

      <div class="nav-actions" id="roomActions" style="display:none;">
        <button class="btn" id="btnNotify" onclick="toggleBrowserNotifications()">
          <span class="status-dot" id="notifyDot" style="width:6px;height:6px;"></span>
          <span id="notifyLabel">Alerts</span>
        </button>
        <button class="btn" onclick="openSettingsModal()">
          <svg class="svg-icon" viewBox="0 0 24 24"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>
          <span>Settings</span>
        </button>
        <button class="btn" onclick="refreshRoom(true)" title="Refresh telemetry">
          <svg class="svg-icon" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
          <span>Refresh</span>
        </button>
        <button class="btn" onclick="switchRoom()" title="Switch room">
          <svg class="svg-icon" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>
        </button>
        <button class="btn btn-primary" onclick="openInviteModal()">
          <svg class="svg-icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>Invite</span>
        </button>
      </div>
    </header>

    <!-- Onboarding / Room Entry -->
    <div id="landingView" class="landing-grid" style="display:none;">
      <div class="panel">
        <h2>Open Room</h2>
        <p>Enter an invite code or room token to inspect live model quota windows and active operators.</p>
        <div class="field">
          <label>Invite Code</label>
          <input id="joinCodeInput" class="mono" placeholder="AGY-XXXXXX" autocomplete="off" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center; height:34px;" onclick="openRoomByCode()">Open Room</button>
      </div>

      <div class="panel">
        <h2>Create Room</h2>
        <p>Provision a shared telemetry board and generate a single-command Antigravity plugin installer.</p>
        <div class="field">
          <label>Room Name</label>
          <input id="createRoomName" value="Antigravity Squad" maxlength="60" />
        </div>
        <div class="field">
          <label>Your Name</label>
          <input id="createDisplayName" placeholder="e.g. Mt Hyz" maxlength="40" />
        </div>
        <button class="btn btn-primary" style="width:100%; justify-content:center; height:34px;" onclick="createNewRoom()">Create Room</button>
      </div>
    </div>

    <!-- Active Dashboard -->
    <div id="dashboardView" style="display:none;">
      <div class="telemetry-ribbon" id="telemetryRibbon"></div>

      <div class="toolbar">
        <div class="seg-group" role="tablist" aria-label="View mode">
          <button class="seg-btn" id="viewBtnCards" onclick="setViewMode('cards')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>
            <span>Cards</span>
          </button>
          <button class="seg-btn" id="viewBtnTable" onclick="setViewMode('table')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            <span>Table</span>
          </button>
        </div>

        <div class="toolbar-right">
          <span class="toolbar-label">Sort</span>
          <div class="seg-group">
            <button class="seg-btn" id="sortBtnBest" onclick="setSortMode('best5h')">Best 5h</button>
            <button class="seg-btn" id="sortBtnRecent" onclick="setSortMode('recent')">Recent</button>
            <button class="seg-btn" id="sortBtnName" onclick="setSortMode('name')">Name</button>
          </div>
        </div>
      </div>

      <div id="accountsViewport"></div>
      <div id="hiddenGridWrap"></div>

      <div class="chart-panel">
        <div class="chart-head">
          <div>
            <div class="chart-title">Quota History</div>
            <div class="chart-sub">Zero-token local CLI telemetry snapshots</div>
          </div>
          <div class="chart-controls">
            <select id="chartMetric" class="chart-select" onchange="renderChart()">
              <option value="g5">Gemini 5h (%)</option>
              <option value="gw">Gemini Weekly (%)</option>
              <option value="c5">Claude / GPT 5h (%)</option>
              <option value="cw">Claude / GPT Weekly (%)</option>
            </select>
            <select id="chartRange" class="chart-select" onchange="renderChart()">
              <option value="86400000">24h</option>
              <option value="604800000" selected>7d</option>
            </select>
          </div>
        </div>
        <div class="legend" id="chartLegend"></div>
        <div id="chartContainer"></div>
      </div>
    </div>
  </div>

  <!-- Invite Modal -->
  <div class="modal-backdrop" id="inviteModal" onclick="if(event.target===this)closeModals()">
    <div class="modal">
      <div class="modal-head">
        <h3>Connect Antigravity Plugin</h3>
        <button class="btn btn-sm btn-ghost" onclick="closeModals()">Close</button>
      </div>
      <p style="font-size:12.5px; color:var(--fg-muted); margin-bottom:14px;">
        Run the one-line installer on Windows, macOS, or Linux to install the side-panel plugin and join this room automatically.
      </p>

      <div class="field">
        <label>Invite Code</label>
        <div class="code-box">
          <code id="invCodeText">—</code>
          <button class="btn btn-sm" onclick="copyText('invCodeText')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>Dashboard Link</label>
        <div class="code-box">
          <code id="invLinkText">—</code>
          <button class="btn btn-sm" onclick="copyText('invLinkText')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>Windows PowerShell</label>
        <div class="code-box">
          <code id="invPs1Text">—</code>
          <button class="btn btn-sm btn-primary" onclick="copyText('invPs1Text')">Copy</button>
        </div>
      </div>

      <div class="field">
        <label>macOS / Linux</label>
        <div class="code-box">
          <code id="invShText">—</code>
          <button class="btn btn-sm btn-primary" onclick="copyText('invShText')">Copy</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Settings Modal -->
  <div class="modal-backdrop" id="settingsModal" onclick="if(event.target===this)closeModals()">
    <div class="modal">
      <div class="modal-head">
        <h3>Room Settings & Webhooks</h3>
        <button class="btn btn-sm btn-ghost" onclick="closeModals()">Close</button>
      </div>
      <p style="font-size:12.5px; color:var(--fg-muted); margin-bottom:14px;">
        Dispatch automated alerts when any account drops below threshold or resets to 100%.
      </p>

      <div class="field">
        <label>Room Name</label>
        <input id="setRoomName" />
      </div>

      <div class="field">
        <label>Low Quota Threshold (%)</label>
        <input id="setThreshold" class="mono" type="number" min="5" max="50" value="15" />
      </div>

      <div class="field">
        <label>Discord Webhook URL</label>
        <input id="setDiscordUrl" class="mono" placeholder="https://discord.com/api/webhooks/..." />
      </div>

      <div class="field">
        <label>Telegram Bot Token</label>
        <input id="setTgToken" class="mono" type="password" placeholder="123456789:ABCdef..." />
      </div>

      <div class="field">
        <label>Telegram Chat ID</label>
        <input id="setTgChatId" class="mono" placeholder="-1001234567890" />
      </div>

      <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:18px;">
        <button class="btn" onclick="saveSettings(true)">Send Test</button>
        <button class="btn btn-primary" onclick="saveSettings(false)">Save Changes</button>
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
    let viewMode = localStorage.getItem('agy_view_mode') || 'cards';
    let sortMode = localStorage.getItem('agy_sort_mode') || 'best5h';
    let showHiddenCards = false;
    let openMenuMemberId = '';
    let renamingMemberId = '';
    let pendingDeleteMemberId = '';

    const alertedBrowserKeys = new Set();
    const selectedAccountByMember = {};
    const showHiddenAcctsByMember = {};

    const CHART_PALETTE = ['#fafafa', '#10b981', '#38bdf8', '#f59e0b', '#a78bfa', '#f472b6'];

    document.addEventListener('click', (ev) => {
      if (openMenuMemberId && !ev.target.closest('.menu-wrap')) {
        openMenuMemberId = '';
        pendingDeleteMemberId = '';
        renderDashboard();
      }
    });

    function setViewMode(mode) {
      viewMode = mode === 'table' ? 'table' : 'cards';
      localStorage.setItem('agy_view_mode', viewMode);
      renderDashboard();
    }

    function setSortMode(mode) {
      sortMode = mode;
      localStorage.setItem('agy_sort_mode', sortMode);
      renderDashboard();
    }

    function toggleCardMenu(ev, memberId) {
      ev.stopPropagation();
      pendingDeleteMemberId = '';
      openMenuMemberId = openMenuMemberId === memberId ? '' : memberId;
      renderDashboard();
    }

    function startInlineRename(ev, memberId) {
      if (ev) ev.stopPropagation();
      openMenuMemberId = '';
      renamingMemberId = memberId;
      renderDashboard();
      const inp = document.getElementById('inlineRenameInput');
      if (inp) {
        inp.focus();
        inp.select();
        inp.onkeydown = (ke) => {
          if (ke.key === 'Enter') submitInlineRename(memberId);
          if (ke.key === 'Escape') {
            renamingMemberId = '';
            renderDashboard();
          }
        };
      }
    }

    function cancelInlineRename(ev) {
      if (ev) ev.stopPropagation();
      renamingMemberId = '';
      renderDashboard();
    }

    async function submitInlineRename(memberId) {
      const inp = document.getElementById('inlineRenameInput');
      const next = inp ? inp.value.trim() : '';
      renamingMemberId = '';
      if (!next) {
        renderDashboard();
        return;
      }
      await fetch('/api/rooms/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId, displayName: next })
      });
      showToast('Renamed to ' + next);
      refreshRoom();
    }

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
      openMenuMemberId = '';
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
      showToast(hideFlag ? 'Hidden from room' : 'Restored to room');
      refreshRoom();
    }

    async function handleDeleteMember(ev, memberId, name) {
      if (ev) ev.stopPropagation();
      if (pendingDeleteMemberId !== memberId) {
        pendingDeleteMemberId = memberId;
        renderDashboard();
        return;
      }
      openMenuMemberId = '';
      pendingDeleteMemberId = '';
      await fetch('/api/rooms/member', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId })
      });
      showToast('Removed ' + name);
      refreshRoom();
    }

    async function cyclePlanBadge(ev, memberId, curOverride) {
      if (ev) ev.stopPropagation();
      openMenuMemberId = '';
      const order = ['', 'Ultra', 'Pro', 'Free'];
      const idx = order.indexOf(curOverride || '');
      const next = order[(idx + 1) % order.length];
      await fetch('/api/rooms/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeRoomCode, memberId, planOverride: next })
      });
      showToast('Plan: ' + (next || 'Auto'));
      refreshRoom();
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.display = 'none'; }, 2800);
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
      navigator.clipboard.writeText(val).then(() => showToast('Copied'));
    }

    function copyActiveCode() {
      if (!roomData || !roomData.room) return;
      navigator.clipboard.writeText(roomData.room.inviteCode).then(() => showToast('Invite code copied'));
    }

    function closeModals() {
      document.getElementById('inviteModal').classList.remove('open');
      document.getElementById('settingsModal').classList.remove('open');
    }

    function updateNotifyBtn() {
      const dot = document.getElementById('notifyDot');
      const lbl = document.getElementById('notifyLabel');
      if (!dot || !lbl) return;
      if (browserAlertsOn && 'Notification' in window && Notification.permission === 'granted') {
        dot.className = 'status-dot online';
        lbl.textContent = 'Alerts On';
      } else {
        browserAlertsOn = false;
        dot.className = 'status-dot';
        lbl.textContent = 'Alerts';
      }
    }

    async function toggleBrowserNotifications() {
      if (!('Notification' in window)) {
        showToast('Notifications unsupported in this browser');
        return;
      }
      if (browserAlertsOn) {
        browserAlertsOn = false;
        localStorage.setItem('agy_browser_alerts', '0');
        updateNotifyBtn();
        showToast('Browser alerts disabled');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        browserAlertsOn = true;
        localStorage.setItem('agy_browser_alerts', '1');
        updateNotifyBtn();
        showToast('Browser alerts enabled');
      } else {
        showToast('Notification permission denied');
      }
    }

    function formatShortDur(sec) {
      if (!sec || sec <= 0) return 'Ready';
      const d = Math.floor(sec / 86400);
      const h = Math.floor((sec % 86400) / 3600);
      const m = Math.floor((sec % 3600) / 60);
      if (d > 0) return d + 'd ' + h + 'h';
      if (h > 0) return h + 'h ' + m + 'm';
      if (m > 0) return m + 'm';
      return sec + 's';
    }

    function formatAgoShort(ts) {
      if (!ts) return 'never';
      const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
      if (diff < 15) return 'just now';
      if (diff < 60) return diff + 's ago';
      if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
      return Math.floor(diff / 86400) + 'd ago';
    }

    function statusColor(frac) {
      if (frac < 0.15) return 'var(--red)';
      if (frac < 0.4) return 'var(--amber)';
      return 'var(--green)';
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
        showToast('Enter an invite code');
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
      document.getElementById('roomCrumbSep').style.display = 'none';
      document.getElementById('roomCrumbName').style.display = 'none';
      document.getElementById('roomCodeChip').style.display = 'none';
      document.getElementById('landingView').style.display = 'grid';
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
        ? 'Configured (leave blank to keep)'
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
        showToast('Test webhook dispatched');
      } else {
        showToast('Settings saved');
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
        document.getElementById('roomCrumbSep').style.display = 'inline';
        document.getElementById('roomCrumbName').style.display = 'inline';
        document.getElementById('roomCrumbName').textContent = data.room.name;
        document.getElementById('roomCodeChip').style.display = 'inline-flex';
        document.getElementById('roomCodeText').textContent = data.room.inviteCode;
        updateNotifyBtn();
        renderDashboard();
        renderChart();
        if (manual) showToast('Refreshed');
        return true;
      } catch {
        if (manual) showToast('Connection error');
        return false;
      }
    }

    function defaultGroupsPlaceholder() {
      return [
        {
          name: 'Gemini Models',
          buckets: [
            { id: 'gemini-5h', name: '5h window', window: '5h', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 },
            { id: 'gemini-weekly', name: 'Weekly', window: 'weekly', remaining_fraction: 1, effective_remaining_fraction: 1, resets_in_seconds: 0 }
          ]
        }
      ];
    }

    function shortBucketLabel(name, windowStr) {
      if (windowStr === '5h' || /five hour|5h/i.test(name)) return '5h window';
      if (windowStr === 'weekly' || /weekly/i.test(name)) return 'Weekly';
      return name;
    }

    function orderBuckets5hFirst(buckets) {
      return [...(buckets || [])].sort((a, b) => {
        const a5 = a.window === '5h' || String(a.id || '').endsWith('-5h') ? 0 : 1;
        const b5 = b.window === '5h' || String(b.id || '').endsWith('-5h') ? 0 : 1;
        return a5 - b5;
      });
    }

    function getEffective5h(m, elapsedSec) {
      if (!m.hasSynced) return -1;
      const s = m.summary || {};
      const rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
      if (s.gemini5hResetSec > 0 && rem === 0) return 1;
      return s.gemini5h ?? 1;
    }

    function sortMembersList(list, elapsedSec) {
      return [...list].sort((a, b) => {
        if (sortMode === 'name') {
          return String(a.displayName || '').localeCompare(String(b.displayName || ''));
        }
        if (sortMode === 'recent') {
          if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
          return (b.lastUsedAt || b.lastSyncedAt || 0) - (a.lastUsedAt || a.lastSyncedAt || 0);
        }
        // Default: best5h
        const a5 = getEffective5h(a, elapsedSec);
        const b5 = getEffective5h(b, elapsedSec);
        if (Math.abs(b5 - a5) > 0.005) return b5 - a5;
        if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
        return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
      });
    }

    function renderDashboard() {
      if (!roomData) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - lastFetchClientMs) / 1000));
      const members = roomData.members || [];
      const threshold = roomData.room.lowThreshold || 0.15;

      document.getElementById('viewBtnCards').classList.toggle('active', viewMode === 'cards');
      document.getElementById('viewBtnTable').classList.toggle('active', viewMode === 'table');
      document.getElementById('sortBtnBest').classList.toggle('active', sortMode === 'best5h');
      document.getElementById('sortBtnRecent').classList.toggle('active', sortMode === 'recent');
      document.getElementById('sortBtnName').classList.toggle('active', sortMode === 'name');

      const syncedVisible = members.filter(m => m.hasSynced && !m.effectiveHidden);
      let bestMember = null;
      let nextResetSec = null;
      let nextResetWho = '';
      const activePeopleSet = new Set();

      for (const m of syncedVisible) {
        for (const u of (m.activeUsers || [])) activePeopleSet.add(u);
        const s = m.summary || {};
        const g5RemSec = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
        const effG5 = (s.gemini5hResetSec > 0 && g5RemSec === 0) ? 1 : (s.gemini5h ?? 1);
        if (!bestMember || effG5 > bestMember.val) {
          bestMember = { name: m.displayName, val: effG5 };
        }
        if (g5RemSec > 0 && (nextResetSec === null || g5RemSec < nextResetSec)) {
          nextResetSec = g5RemSec;
          nextResetWho = m.displayName;
        }

        if (browserAlertsOn) {
          for (const g of (m.groups || [])) {
            for (const b of (g.buckets || [])) {
              const origR = b.resets_in_seconds || 0;
              const remR = Math.max(0, origR - elapsedSec);
              const justReset = origR > 0 && remR === 0;
              const frac = justReset ? 1 : (b.effective_remaining_fraction ?? b.remaining_fraction ?? 1);
              const pct = Math.round(frac * 100);
              if (justReset) {
                const k = m.id + ':' + b.id + ':' + b.reset_time + ':reset';
                if (!alertedBrowserKeys.has(k)) {
                  alertedBrowserKeys.add(k);
                  new Notification('Quota Reset (100%): ' + m.displayName, {
                    body: g.name + ' (' + shortBucketLabel(b.name, b.window) + ') restored to 100%.'
                  });
                }
              } else if (frac <= threshold) {
                const k = m.id + ':' + b.id + ':' + b.reset_time + ':low';
                if (!alertedBrowserKeys.has(k)) {
                  alertedBrowserKeys.add(k);
                  new Notification('Low Quota: ' + m.displayName + ' (' + pct + '%)', {
                    body: g.name + ' ' + shortBucketLabel(b.name, b.window) + ' at ' + pct + '%.'
                  });
                }
              }
            }
          }
        }
      }

      const ps = roomData.poolSummary || {};
      const poolCount = ps.distinctPoolCount || syncedVisible.length;
      const poolLabel = ps.sharedPoolCount > 0
        ? (poolCount + ' pools (' + ps.sharedPoolCount + ' shared)')
        : (poolCount + (poolCount === 1 ? ' pool' : ' pools'));
      const activeNames = Array.from(activePeopleSet);

      document.getElementById('telemetryRibbon').innerHTML =
        '<div class="metric-cell">' +
          '<div class="metric-kicker">Best 5h Headroom</div>' +
          '<div class="metric-main">' +
            '<span class="metric-val">' + (bestMember ? Math.round(bestMember.val * 100) + '%' : '—') + '</span>' +
            '<span class="metric-sub">' + (bestMember ? escapeHtml(bestMember.name) : 'Awaiting sync') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="metric-cell">' +
          '<div class="metric-kicker">Combined Capacity</div>' +
          '<div class="metric-main">' +
            '<span class="metric-val">' + (ps.distinctPoolCount ? (ps.deduplicatedGemini5hTotalPct ?? 0) + '%' : '—') + '</span>' +
            '<span class="metric-sub">' + escapeHtml(poolLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="metric-cell">' +
          '<div class="metric-kicker">Next 5h Reset</div>' +
          '<div class="metric-main">' +
            '<span class="metric-val">' + (nextResetSec ? formatShortDur(nextResetSec) : 'Ready') + '</span>' +
            '<span class="metric-sub">' + (nextResetWho ? escapeHtml(nextResetWho) : 'All windows full') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="metric-cell">' +
          '<div class="metric-kicker">Active Operators</div>' +
          '<div class="metric-main">' +
            '<span class="metric-val">' + activeNames.length + '</span>' +
            '<span class="metric-sub">' + (activeNames.length > 0 ? escapeHtml(activeNames.join(', ')) : 'Idle') + '</span>' +
          '</div>' +
        '</div>';

      if (members.length === 0) {
        document.getElementById('accountsViewport').innerHTML =
          '<div class="empty-state">No accounts connected yet. Click <b>Invite</b> above to run the one-line plugin installer.</div>';
        document.getElementById('hiddenGridWrap').innerHTML = '';
        return;
      }

      const visibleMembers = sortMembersList(members.filter(m => !m.effectiveHidden), elapsedSec);
      const hiddenMembers = sortMembersList(members.filter(m => m.effectiveHidden), elapsedSec);

      function buildOverflowMenu(m, inHiddenTray) {
        const isOpen = openMenuMemberId === m.id;
        const isConfirmingDel = pendingDeleteMemberId === m.id;
        const safeName = escapeHtml(m.displayName.replace(/'/g, ''));
        return '<div class="menu-wrap">' +
          '<button class="menu-btn' + (isOpen ? ' open' : '') + '" onclick="toggleCardMenu(event, \\'' + escapeHtml(m.id) + '\\')" title="Account options">' +
            '<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle><circle cx="5" cy="12" r="1.5"></circle></svg>' +
          '</button>' +
          (isOpen
            ? '<div class="menu-pop" onclick="event.stopPropagation()">' +
                '<button class="menu-item" onclick="startInlineRename(event, \\'' + escapeHtml(m.id) + '\\')"><span>Rename card</span></button>' +
                '<button class="menu-item" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')"><span>Cycle plan</span><span class="mono" style="font-size:10.5px;color:var(--fg-subtle);">' + escapeHtml(m.planOverride || 'Auto') + '</span></button>' +
                '<button class="menu-item" onclick="toggleVisibility(event, \\'' + escapeHtml(m.id) + '\\', \\'\\', ' + (inHiddenTray ? 'false' : 'true') + ')"><span>' + (inHiddenTray ? 'Unhide card' : 'Hide from room') + '</span></button>' +
                '<div class="menu-sep"></div>' +
                '<button class="menu-item danger" onclick="handleDeleteMember(event, \\'' + escapeHtml(m.id) + '\\', \\'' + safeName + '\\')"><span>' + (isConfirmingDel ? 'Click to confirm delete' : 'Remove card') + '</span></button>' +
              '</div>'
            : '') +
        '</div>';
      }

      function renderCard(m, inHiddenTray) {
        const allAccts = Array.isArray(m.accounts) ? m.accounts : [];
        const selectedAcct = allAccts[0] || null;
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
        const showEmailTag = displayEmailLabel && displayEmailLabel.toLowerCase() !== String(m.displayName || '').toLowerCase();

        const poolInfo = (selectedAcct && selectedAcct.pool) ? selectedAcct.pool : (m.pool || null);
        const tierLabel = m.planOverride || (poolInfo && poolInfo.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '');
        const tierCls = tierLabel === 'Ultra' ? 'ultra' : (tierLabel.includes('Pro') ? 'pro' : '');

        const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
        const lastUser = m.lastUser || null;
        const agoStr = formatAgoShort(displayUsedAt);

        let metaHtml = '';
        if (!m.hasSynced) {
          metaHtml = '<div class="meta-strip"><span>Awaiting initial sync</span></div>';
        } else if (m.userCollision && activeUsers.length >= 2) {
          metaHtml = '<div class="meta-strip collision">' +
            '<div class="meta-left"><span class="operator-name" style="color:#fecaca;">Collision: ' + escapeHtml(activeUsers.join(' & ')) + '</span><span>· ' + escapeHtml(agoStr) + '</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        } else if (isAcctActive) {
          const who = activeUsers[0] ? ('In use by <span class="operator-name">' + escapeHtml(activeUsers[0]) + '</span> · ') : 'Active · ';
          metaHtml = '<div class="meta-strip">' +
            '<div class="meta-left"><span>' + who + escapeHtml(agoStr) + '</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        } else {
          const lastWho = lastUser && lastUser.name ? ('Last: <span class="operator-name">' + escapeHtml(lastUser.name) + '</span> · ') : 'Used ';
          metaHtml = '<div class="meta-strip">' +
            '<div class="meta-left"><span>' + lastWho + escapeHtml(agoStr) + '</span><span class="nosync-badge">No sync</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        }

        let sharedNoteHtml = '';
        if (m.hasSynced && poolInfo && poolInfo.status === 'shared') {
          const burnParts = (poolInfo.sharedBurnBreakdown || []).map(b =>
            escapeHtml(b.name) + ' ' + b.weeklyUsedPct + '% wk'
          );
          sharedNoteHtml = '<div class="shared-note" title="' + escapeHtml(poolInfo.tooltip || '') + '">' +
            'Shared family pool' + (burnParts.length ? (' · ' + burnParts.join(' / ')) : '') +
          '</div>';
        }

        const sectionsHtml = displayGroups.map(g => {
          const ordered = orderBuckets5hFirst(g.buckets || []);
          const items = ordered.map(b => {
            const origReset = b.resets_in_seconds || 0;
            const remSec = Math.max(0, origReset - elapsedSec);
            const justResetLive = origReset > 0 && remSec === 0;
            const frac = !m.hasSynced ? 1 : (justResetLive ? 1 : (b.effective_remaining_fraction ?? b.remaining_fraction ?? 1));
            const pct = Math.round(frac * 100);
            const widthPct = Math.max(0, Math.min(100, frac * 100)).toFixed(1);

            let resetLabel = '';
            if (!m.hasSynced) resetLabel = '—';
            else if (b.was_auto_reset || justResetLive) resetLabel = 'Reset 100%';
            else if (remSec > 0) resetLabel = formatShortDur(remSec);
            else resetLabel = 'Ready';

            return '<div class="q-item">' +
              '<div class="q-row-head">' +
                '<div class="q-label-wrap">' +
                  '<span class="q-name">' + escapeHtml(shortBucketLabel(b.name, b.window)) + '</span>' +
                  '<span class="q-reset">' + escapeHtml(resetLabel) + '</span>' +
                '</div>' +
                '<span class="q-pct">' + (m.hasSynced ? (pct + '%') : '—') + '</span>' +
              '</div>' +
              '<div class="q-track">' +
                '<div class="q-fill" style="width:' + (m.hasSynced ? widthPct : '0') + '%; background:' + statusColor(frac) + ';"></div>' +
              '</div>' +
            '</div>';
          }).join('');

          return '<div class="q-section">' +
            '<div class="q-sec-head"><span class="q-sec-title">' + escapeHtml(g.name) + '</span></div>' +
            items +
          '</div>';
        }).join('');

        const titleHtml = renamingMemberId === m.id
          ? '<input id="inlineRenameInput" class="inline-edit-input" value="' + escapeHtml(m.displayName) + '" maxlength="40" onclick="event.stopPropagation()" />' +
            '<button class="btn btn-sm btn-primary" onclick="submitInlineRename(\\'' + escapeHtml(m.id) + '\\')">Save</button>' +
            '<button class="btn btn-sm btn-ghost" onclick="cancelInlineRename(event)">Cancel</button>'
          : '<span class="status-dot' + (isAcctActive ? ' online' : '') + '"></span>' +
            '<span class="card-title">' + escapeHtml(m.displayName) + '</span>' +
            (m.isSelf ? '<span class="you-tag">(you)</span>' : '') +
            (showEmailTag ? '<span class="mono-tag">' + escapeHtml(displayEmailLabel) + '</span>' : '');

        const paceStr = m.burnRate && m.burnRate.paceNote ? m.burnRate.paceNote : 'Steady / idle';
        const creditsClass = displayCredits > 0 ? 'cr-active' : '';

        return '<div class="acct-card' + (inHiddenTray ? ' dimmed' : '') + '">' +
          '<div class="card-top">' +
            '<div class="id-group">' + titleHtml + '</div>' +
            '<div class="card-top-right">' +
              (tierLabel
                ? '<span class="tier-tag ' + tierCls + '" title="Click to cycle plan (Auto / Ultra / Pro / Free)" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')">' + escapeHtml(tierLabel) + '</span>'
                : '') +
              buildOverflowMenu(m, inHiddenTray) +
            '</div>' +
          '</div>' +
          metaHtml +
          sharedNoteHtml +
          sectionsHtml +
          '<div class="card-foot">' +
            '<span>' + escapeHtml(paceStr) + '</span>' +
            '<div class="foot-right">' +
              '<span class="' + creditsClass + '">' + displayCredits + ' cr</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      }

      function renderTable(list, inHiddenTray) {
        const rows = list.map(m => {
          const selectedAcct = (m.accounts && m.accounts[0]) || null;
          const s = selectedAcct ? (selectedAcct.summary || m.summary || {}) : (m.summary || {});
          const isAcctActive = selectedAcct ? Boolean(selectedAcct.isActive) : Boolean(m.isOnline);
          const displayEmailLabel = selectedAcct ? (selectedAcct.maskedEmail || '') : (m.maskedEmail || '');
          const showEmailTag = displayEmailLabel && displayEmailLabel.toLowerCase() !== String(m.displayName || '').toLowerCase();
          const displayUsedAt = selectedAcct
            ? (selectedAcct.lastUsedAt || selectedAcct.lastSyncedAt || m.lastUsedAt || m.lastSyncedAt)
            : (m.lastUsedAt || m.lastSyncedAt);
          const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
          const lastUser = m.lastUser || null;
          const poolInfo = (selectedAcct && selectedAcct.pool) ? selectedAcct.pool : (m.pool || null);
          const tierLabel = m.planOverride || (poolInfo && poolInfo.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '—');
          const tierCls = tierLabel === 'Ultra' ? 'ultra' : (tierLabel.includes('Pro') ? 'pro' : '');

          function miniBarCell(fracRaw, origSec) {
            if (fracRaw === null || fracRaw === undefined || !m.hasSynced) {
              return '<td class="mono" style="color:var(--fg-subtle);">—</td>';
            }
            const rem = Math.max(0, (origSec || 0) - elapsedSec);
            const eff = (origSec > 0 && rem === 0) ? 1 : fracRaw;
            const pct = Math.round(eff * 100);
            const dur = rem > 0 ? formatShortDur(rem) : 'Ready';
            return '<td class="tbl-bar-cell">' +
              '<div class="tbl-bar-row">' +
                '<div class="tbl-track"><div class="q-fill" style="width:' + (eff * 100).toFixed(1) + '%;background:' + statusColor(eff) + ';"></div></div>' +
                '<span class="mono" style="font-weight:600;width:36px;">' + pct + '%</span>' +
                '<span class="mono" style="font-size:11px;color:var(--fg-subtle);">' + escapeHtml(dur) + '</span>' +
              '</div>' +
            '</td>';
          }

          let opText = '';
          if (m.userCollision && activeUsers.length >= 2) {
            opText = '<span style="color:#fca5a5;">Collision: ' + escapeHtml(activeUsers.join(' & ')) + '</span>';
          } else if (isAcctActive) {
            opText = '<span style="color:var(--fg);">' + escapeHtml(activeUsers[0] || 'Active') + '</span> <span style="color:var(--fg-subtle);">· ' + escapeHtml(formatAgoShort(displayUsedAt)) + '</span>';
          } else {
            opText = '<span style="color:var(--fg-muted);">' + escapeHtml(lastUser && lastUser.name ? ('Last: ' + lastUser.name) : 'Idle') + '</span> <span class="nosync-badge" style="margin-left:4px;">No sync</span>';
          }

          return '<tr>' +
            '<td>' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                '<span class="status-dot' + (isAcctActive ? ' online' : '') + '"></span>' +
                '<span style="font-weight:600;color:var(--fg);">' + escapeHtml(m.displayName) + '</span>' +
                (showEmailTag ? '<span class="mono-tag">' + escapeHtml(displayEmailLabel) + '</span>' : '') +
              '</div>' +
            '</td>' +
            '<td>' + opText + '</td>' +
            '<td><span class="tier-tag ' + tierCls + '" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')">' + escapeHtml(tierLabel) + '</span></td>' +
            miniBarCell(s.gemini5h, s.gemini5hResetSec) +
            miniBarCell(s.geminiWeekly, s.geminiWeeklyResetSec) +
            miniBarCell(s.claude5h, s.claude5hResetSec) +
            '<td class="mono" style="font-size:11.5px;color:var(--fg-muted);">' + escapeHtml(m.burnRate ? m.burnRate.paceNote : 'Idle') + '</td>' +
            '<td style="text-align:right;">' + buildOverflowMenu(m, inHiddenTray) + '</td>' +
          '</tr>';
        }).join('');

        return '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>Account</th>' +
              '<th>Operator</th>' +
              '<th>Plan</th>' +
              '<th>Gemini 5h</th>' +
              '<th>Gemini Weekly</th>' +
              '<th>Claude / GPT 5h</th>' +
              '<th>Runway</th>' +
              '<th></th>' +
            '</tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>';
      }

      if (viewMode === 'table') {
        document.getElementById('accountsViewport').innerHTML = renderTable(visibleMembers, false);
      } else {
        document.getElementById('accountsViewport').innerHTML =
          '<div class="cards-grid">' + visibleMembers.map(m => renderCard(m, false)).join('') + '</div>';
      }

      if (hiddenMembers.length > 0) {
        document.getElementById('hiddenGridWrap').innerHTML =
          '<button class="hidden-drawer-btn" onclick="toggleHiddenCardsSection()">' +
            (showHiddenCards ? ('Hide ' + hiddenMembers.length + ' archived account' + (hiddenMembers.length === 1 ? '' : 's')) : ('Show ' + hiddenMembers.length + ' hidden account' + (hiddenMembers.length === 1 ? '' : 's'))) +
          '</button>' +
          (showHiddenCards
            ? (viewMode === 'table'
                ? renderTable(hiddenMembers, true)
                : ('<div class="cards-grid">' + hiddenMembers.map(m => renderCard(m, true)).join('') + '</div>'))
            : '');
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
      const members = (roomData.members || []).filter(m => !m.effectiveHidden);

      const legendHtml = members.map((m, i) => {
        const stroke = CHART_PALETTE[i % CHART_PALETTE.length];
        return '<span class="legend-item"><span class="legend-line" style="background:' + stroke + '"></span>' +
          escapeHtml(m.displayName) + '</span>';
      }).join('');
      document.getElementById('chartLegend').innerHTML = legendHtml;

      const W = 920, H = 185, padL = 38, padR = 12, padT = 10, padB = 24;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      let paths = '';
      let totalPoints = 0;

      members.forEach((m, i) => {
        const stroke = CHART_PALETTE[i % CHART_PALETTE.length];
        const pts = (m.history || []).filter(p => p.t >= minT && p[metric] !== null && p[metric] !== undefined);
        if (pts.length === 0) return;
        totalPoints += pts.length;
        const coords = pts.map(p => {
          const x = padL + ((p.t - minT) / rangeMs) * plotW;
          const y = padT + (1 - Math.max(0, Math.min(100, p[metric])) / 100) * plotH;
          return x.toFixed(1) + ',' + y.toFixed(1);
        });
        if (coords.length === 1) {
          const [cx, cy] = coords[0].split(',');
          paths += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="' + stroke + '" />';
        } else {
          paths += '<polyline fill="none" stroke="' + stroke + '" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" points="' + coords.join(' ') + '" />';
          const [lx, ly] = coords[coords.length - 1].split(',');
          paths += '<circle cx="' + lx + '" cy="' + ly + '" r="2.75" fill="' + stroke + '" />';
        }
      });

      if (totalPoints === 0) {
        document.getElementById('chartContainer').innerHTML =
          '<div class="empty-state" style="padding:18px;">Snapshots appear automatically as quota windows change.</div>';
        return;
      }

      let grid = '';
      for (const pct of [0, 25, 50, 75, 100]) {
        const y = (padT + (1 - pct / 100) * plotH).toFixed(1);
        grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#1f1f23" stroke-width="1" />';
        grid += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 3.5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">' + pct + '%</text>';
      }

      const startLabel = rangeMs <= 86400000 ? '-24h' : '-7d';
      grid += '<text x="' + padL + '" y="' + (H - 5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10">' + startLabel + '</text>';
      grid += '<text x="' + (W - padR) + '" y="' + (H - 5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">now</text>';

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
        if (activeRoomCode && !openMenuMemberId && !renamingMemberId) refreshRoom(false);
      }, 30000);

      tickTimer = setInterval(() => {
        if (activeRoomCode && roomData && !openMenuMemberId && !renamingMemberId) renderDashboard();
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
