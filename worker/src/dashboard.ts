export function handleDashboardHtml(url?: URL): Response {
  const origin = url ? url.origin : 'https://agy-radar.vercel.app';
  const html = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quota Radar — Antigravity Telemetry</title>
  <meta name="description" content="Zero-cost, zero-token shared Antigravity model quota, 5h & Weekly reset forecasts, and multi-operator squad telemetry." />
  <meta name="theme-color" content="#09090b" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Antigravity Quota Radar" />
  <meta property="og:title" content="Antigravity Quota Radar (agy-radar)" />
  <meta property="og:description" content="Real-time 5h & Weekly model headroom, reset forecasts, and zero-token squad telemetry for Google Antigravity." />
  <meta property="og:url" content="${origin}/" />
  <meta property="og:image" content="${origin}/logo.svg" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="Antigravity Quota Radar (agy-radar)" />
  <meta name="twitter:description" content="Real-time 5h & Weekly model headroom, reset forecasts, and zero-token squad telemetry for Google Antigravity." />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #09090b;
      --surface-1: rgba(17, 17, 20, 0.86);
      --surface-solid: #111113;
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
      --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--bg);
      color: var(--fg);
      font-family: var(--font-sans);
      font-size: 13px;
      line-height: 1.45;
      min-height: 100vh;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    #ambientCanvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 0;
    }

    button, input, select { font-family: inherit; color: inherit; }
    .mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
    .tabular { font-variant-numeric: tabular-nums; }

    .shell {
      position: relative;
      z-index: 1;
      max-width: 1200px;
      margin: 0 auto;
      padding: 22px 24px 72px;
    }

    /* Keyframes */
    @keyframes revealUp {
      from {
        opacity: 0;
        transform: translateY(10px) scale(0.992);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes barSheen {
      0% { transform: translateX(-120%); }
      100% { transform: translateX(260%); }
    }

    @keyframes livePulse {
      0%, 100% { box-shadow: 0 0 0 2.5px rgba(16, 185, 129, 0.16); }
      50% { box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.28); }
    }

    .entrance {
      animation: revealUp 0.48s var(--ease-out) both;
    }

    /* Proximity Spotlight Surface & 1px Border Mask */
    .spotlight-box {
      position: relative;
      background: var(--surface-1);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid var(--border);
    }
    .spotlight-box::before {
      content: "";
      position: absolute;
      inset: -1px;
      border-radius: inherit;
      padding: 1px;
      background: radial-gradient(
        280px circle at var(--mx, -999px) var(--my, -999px),
        rgba(255, 255, 255, 0.42),
        rgba(16, 185, 129, 0.14) 38%,
        transparent 70%
      );
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
      z-index: 2;
    }
    .spotlight-box::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: radial-gradient(
        380px circle at var(--mx, -999px) var(--my, -999px),
        rgba(255, 255, 255, 0.042),
        transparent 65%
      );
      pointer-events: none;
      z-index: 0;
    }
    .spotlight-box > * {
      position: relative;
      z-index: 1;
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
      width: 30px;
      height: 30px;
      border-radius: 7px;
      background: linear-gradient(145deg, #15151a 0%, #09090b 100%);
      border: 1px solid #2b2b34;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 2px 8px rgba(0, 0, 0, 0.35);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      transition: border-color 0.25s, box-shadow 0.25s;
    }
    .brand-mark svg {
      width: 22px;
      height: 22px;
      display: block;
    }
    .brand-mark .radar-sweep-group {
      transform-origin: 16px 16px;
      transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .brand-row:hover .brand-mark {
      border-color: rgba(16, 185, 129, 0.52);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 0 14px rgba(16, 185, 129, 0.18);
    }
    .brand-row:hover .brand-mark .radar-sweep-group {
      transform: rotate(360deg);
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
      background: var(--surface-solid);
      border: 1px solid var(--border);
      padding: 2px 7px;
      border-radius: 4px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: border-color 0.15s, color 0.15s, transform 0.15s var(--ease-out);
    }
    .code-chip:hover {
      border-color: var(--border-strong);
      color: var(--fg);
      transform: translateY(-1px);
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .btn {
      background: var(--surface-solid);
      color: var(--fg-secondary);
      border: 1px solid var(--border);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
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
      will-change: transform;
      transition: background 0.15s, border-color 0.15s, color 0.15s, transform 0.18s var(--ease-out);
    }
    .btn:hover {
      background: var(--surface-2);
      border-color: var(--border-strong);
      color: var(--fg);
    }
    .btn:active { transform: scale(0.97) !important; }
    .btn-primary {
      background: var(--fg);
      color: var(--bg);
      border-color: var(--fg);
      box-shadow: 0 1px 10px rgba(255, 255, 255, 0.12);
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
      box-shadow: none;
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
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .field input:focus, .field select:focus {
      border-color: var(--fg-muted);
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.05);
    }

    /* Single-Row Hairline Telemetry Ribbon */
    .telemetry-ribbon {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-radius: 8px;
      margin-bottom: 16px;
    }
    @media (max-width: 820px) {
      .telemetry-ribbon { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .telemetry-ribbon { grid-template-columns: 1fr; }
    }
    .metric-cell {
      padding: 13px 16px;
      border-right: 1px solid var(--border-subtle);
      min-width: 0;
      transition: background 0.2s;
    }
    .metric-cell:hover {
      background: rgba(255, 255, 255, 0.018);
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
      font-size: 17px;
      font-weight: 600;
      color: var(--fg);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      letter-spacing: -0.02em;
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
      background: var(--surface-solid);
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
      transition: background 0.15s, color 0.15s;
    }
    .seg-btn:hover { color: var(--fg); }
    .seg-btn.active {
      background: var(--surface-3);
      color: var(--fg);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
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

    /* Precision 3D Tilt + Spotlight Account Cards Grid */
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .acct-card {
      border-radius: 8px;
      padding: 16px;
      will-change: transform;
      transform-style: preserve-3d;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      transition: box-shadow 0.25s var(--ease-out);
    }
    .acct-card:hover {
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.5);
    }
    .acct-card.menu-open {
      z-index: 40;
      transform: none !important;
    }
    .acct-card.dimmed { opacity: 0.72; border-style: dashed; }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      z-index: 5;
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
      box-shadow: 0 0 0 2.5px rgba(16, 185, 129, 0.16);
    }
    .status-dot.online.live {
      animation: livePulse 2.4s ease-in-out infinite;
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
      transition: border-color 0.15s, color 0.15s, transform 0.15s;
    }
    .tier-tag:hover {
      border-color: var(--border-strong);
      color: var(--fg);
      transform: translateY(-1px);
    }
    .tier-tag.ultra {
      color: #e9d5ff;
      border-color: rgba(192, 132, 252, 0.38);
      background: rgba(192, 132, 252, 0.09);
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
      transition: background 0.12s, color 0.12s;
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
      width: 178px;
      background: rgba(24, 24, 27, 0.96);
      backdrop-filter: blur(12px);
      border: 1px solid var(--border-strong);
      border-radius: 6px;
      padding: 4px;
      z-index: 50;
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.72);
      animation: revealUp 0.16s var(--ease-out) both;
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
      transition: background 0.1s, color 0.1s;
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
      background: rgba(9, 9, 11, 0.65);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      margin-bottom: 14px;
      font-size: 11.5px;
      color: var(--fg-muted);
    }
    .meta-strip.collision {
      border-color: rgba(239, 68, 68, 0.45);
      background: rgba(239, 68, 68, 0.07);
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

    .shared-note {
      font-size: 11px;
      padding: 6px 9px;
      border-radius: 5px;
      background: rgba(245, 158, 11, 0.07);
      border: 1px solid rgba(245, 158, 11, 0.3);
      color: #fcd34d;
      margin-bottom: 12px;
    }
    .mismatch-note {
      font-size: 11px;
      line-height: 1.4;
      padding: 6px 9px;
      border-radius: 5px;
      background: rgba(245, 158, 11, 0.06);
      border: 1px dashed rgba(245, 158, 11, 0.34);
      color: #fde68a;
      margin-top: -6px;
      margin-bottom: 12px;
    }
    .mismatch-note code {
      font-family: var(--font-mono);
      font-size: 10px;
      background: rgba(9, 9, 11, 0.65);
      padding: 1px 4px;
      border-radius: 3px;
      color: #fef3c7;
    }
    .rotate-note {
      font-size: 11px;
      line-height: 1.35;
      padding: 6px 8px 6px 9px;
      border-radius: 5px;
      background: rgba(16, 185, 129, 0.06);
      border: 1px solid rgba(16, 185, 129, 0.28);
      color: var(--fg-secondary);
      margin-top: -4px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .rotate-note b { color: var(--fg); font-weight: 600; }
    .rot-dismiss {
      background: transparent;
      border: none;
      color: var(--fg-subtle);
      font-size: 14px;
      line-height: 1;
      padding: 0 2px;
      cursor: pointer;
      flex-shrink: 0;
      transition: color 0.12s;
    }
    .rot-dismiss:hover { color: var(--fg); }

    /* Per-Card Weekly Cook Trail & Weekly-Bottleneck Badges */
    .cook-trail {
      margin-top: -8px;
      margin-bottom: 12px;
      padding: 6px 9px 7px;
      border-radius: 6px;
      background: rgba(12, 12, 16, 0.68);
      border: 1px solid var(--border-subtle);
    }
    .cook-trail-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 9.5px;
      color: var(--fg-subtle);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .cook-tag-link {
      background: transparent;
      border: none;
      padding: 0;
      font-family: var(--font-mono);
      font-size: 9.5px;
      color: var(--fg-muted);
      cursor: pointer;
      text-decoration: underline dotted rgba(161, 161, 170, 0.5);
      text-underline-offset: 2px;
      transition: color 0.12s;
    }
    .cook-tag-link:hover { color: var(--fg); }
    .cook-trail-track {
      width: 100%;
      height: 3.5px;
      border-radius: 2px;
      background: #18181e;
      overflow: hidden;
      display: flex;
      gap: 1px;
      margin: 5px 0 6px;
    }
    .cook-trail-seg {
      height: 100%;
      transition: width 0.35s var(--ease-out);
    }
    .cook-trail-seg.untracked,
    .op-stack-seg.untracked {
      background: repeating-linear-gradient(
        -45deg,
        #52525b,
        #52525b 3px,
        #27272a 3px,
        #27272a 6px
      );
    }
    .cook-trail-pills {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .cook-pill {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-secondary);
      background: rgba(24, 24, 29, 0.85);
      border: 1px solid var(--border-subtle);
      border-radius: 4px;
      padding: 1px 5.5px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      line-height: 1.35;
    }
    .cook-pill b {
      color: var(--fg);
      font-weight: 500;
    }
    .cook-pill.untracked-btn {
      cursor: pointer;
      color: var(--fg-muted);
      border-style: dashed;
      border-color: #3f3f46;
      transition: border-color 0.12s, color 0.12s, background 0.12s;
    }
    .cook-pill.untracked-btn:hover {
      color: var(--fg);
      border-color: var(--fg-muted);
      background: var(--surface-3);
    }
    .cook-dot {
      width: 5.5px;
      height: 5.5px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .cook-hatch-swatch {
      width: 6px;
      height: 6px;
      border-radius: 1.5px;
      flex-shrink: 0;
      background: repeating-linear-gradient(
        -45deg,
        #71717a,
        #71717a 2px,
        #27272a 2px,
        #27272a 4px
      );
    }
    .cook-tag-mark {
      font-size: 8.5px;
      text-transform: uppercase;
      color: #7dd3fc;
      background: rgba(56, 189, 248, 0.12);
      padding: 0 3.5px;
      border-radius: 2.5px;
    }
    .wkcap-badge {
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #fcd34d;
      background: rgba(245, 158, 11, 0.11);
      border: 1px solid rgba(245, 158, 11, 0.32);
      padding: 1px 5px;
      border-radius: 3px;
      white-space: nowrap;
    }
    .wkcap-badge.crit {
      color: #fca5a5;
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(239, 68, 68, 0.36);
    }
    .checked-verb {
      color: var(--fg-subtle);
    }

    /* Recent Cook & Handoff Log */
    .cook-feed {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 340px;
      overflow-y: auto;
      padding-right: 2px;
    }
    .cook-row {
      display: grid;
      grid-template-columns: 155px minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 8px 11px;
      border-radius: 6px;
      background: rgba(9, 9, 11, 0.58);
      border: 1px solid var(--border-subtle);
      font-size: 12px;
    }
    @media (max-width: 720px) {
      .cook-row {
        grid-template-columns: 1fr;
        gap: 5px;
      }
    }
    .cook-time {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--fg-subtle);
      display: flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .cook-main {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
      flex-wrap: wrap;
      color: var(--fg-muted);
    }
    .cook-main b {
      color: var(--fg);
      font-weight: 600;
    }
    .cook-acct-tag {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--fg-secondary);
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 1px 6px;
      border-radius: 4px;
    }
    .cook-deltas {
      font-family: var(--font-mono);
      font-size: 11px;
      display: flex;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
      color: var(--fg-muted);
    }
    .cook-delta-5h {
      color: var(--fg);
      font-weight: 600;
    }
    .presync-chip-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .presync-op-chip {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--fg-secondary);
      border-radius: 5px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: border-color 0.12s, background 0.12s, color 0.12s;
    }
    .presync-op-chip:hover,
    .presync-op-chip.selected {
      background: var(--surface-3);
      border-color: var(--fg-muted);
      color: var(--fg);
    }

    /* Native Antigravity "Simple" Usage Popover Cards */
    .simple-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(288px, 1fr));
      gap: 14px;
    }
    .ag-simple-card {
      background: #1b1b1f;
      border: 1px solid #2b2b31;
      border-radius: 11px;
      padding: 12px 16px 15px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
      position: relative;
      transition: border-color 0.16s ease;
    }
    .ag-simple-card:hover {
      border-color: #3a3a42;
    }
    .ag-simple-card.dimmed {
      opacity: 0.56;
    }
    .ag-s-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-bottom: 9px;
      margin-bottom: 11px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .ag-s-ident {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
      overflow: hidden;
    }
    .ag-s-dot {
      width: 6.5px;
      height: 6.5px;
      border-radius: 50%;
      background: #4b4b53;
      flex-shrink: 0;
    }
    .ag-s-dot.online {
      background: #63b86b;
    }
    .ag-s-dot.online.live {
      animation: livePulse 2.4s ease-in-out infinite;
    }
    .ag-s-acct {
      font-size: 12.5px;
      font-weight: 500;
      color: #b4b4bc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ag-s-acct.self {
      color: #e4e4e7;
    }
    .ag-s-who {
      font-size: 12px;
      color: #787882;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ag-s-group + .ag-s-group {
      margin-top: 14px;
    }
    .ag-s-gtitle {
      font-size: 13px;
      font-weight: 600;
      color: #f4f4f6;
      letter-spacing: -0.005em;
      margin-bottom: 8px;
    }
    .ag-s-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .ag-s-row + .ag-s-row {
      margin-top: 9px;
    }
    .ag-s-left {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }
    .ag-s-bname {
      font-size: 12.5px;
      color: #9b9ba4;
      font-weight: 400;
      line-height: 1.35;
    }
    .ag-s-reset {
      font-size: 11.5px;
      color: #76767f;
      line-height: 1.35;
      font-variant-numeric: tabular-nums;
    }
    .ag-s-right {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      padding-top: 1px;
    }
    .ag-s-pct {
      font-size: 12.5px;
      color: #9b9ba4;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .ag-s-ring {
      width: 16px;
      height: 16px;
      display: block;
      flex-shrink: 0;
    }

    /* Quota Progress Sections with Liquid Shimmer */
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
      background: #1a1a1f;
      border-radius: 3px;
      overflow: hidden;
      position: relative;
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
    }
    .q-fill {
      height: 100%;
      border-radius: 3px;
      position: relative;
      overflow: hidden;
      transition: width 0.55s var(--ease-out);
    }
    .q-fill.live-sheen::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 45%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
      animation: barSheen 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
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
      transition: background 0.12s;
    }
    .data-table tr:last-child td { border-bottom: none; }
    .data-table tr:hover td { background: rgba(255, 255, 255, 0.024); }
    .tbl-bar-cell { min-width: 155px; }
    .tbl-bar-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .tbl-track {
      width: 68px;
      height: 5px;
      background: #1a1a1f;
      border-radius: 3px;
      overflow: hidden;
      flex-shrink: 0;
    }

    /* Hidden Section Drawer */
    .hidden-drawer-btn {
      width: 100%;
      background: rgba(17, 17, 20, 0.5);
      border: 1px dashed var(--border);
      color: var(--fg-subtle);
      height: 32px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      margin-bottom: 16px;
      transition: border-color 0.15s, color 0.15s, background 0.15s;
    }
    .hidden-drawer-btn:hover {
      border-color: var(--border-strong);
      color: var(--fg-muted);
      background: rgba(24, 24, 27, 0.7);
    }

    /* Interactive Observability Telemetry Chart Suite */
    .chart-panel {
      border-radius: 8px;
      padding: 16px 18px 14px;
    }
    .chart-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .chart-head-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .chart-controls {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .chart-sub-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 12px;
      font-size: 11.5px;
      color: var(--fg-subtle);
    }
    .chart-kpi-strip {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--fg-muted);
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .pill-toggle {
      height: 26px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface-solid);
      color: var(--fg-muted);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: border-color 0.15s, color 0.15s, background 0.15s;
    }
    .pill-toggle:hover {
      border-color: var(--border-strong);
      color: var(--fg);
    }
    .pill-toggle.active {
      border-color: rgba(16, 185, 129, 0.42);
      background: rgba(16, 185, 129, 0.08);
      color: #d1fae5;
    }
    .pill-toggle.zoom-reset {
      border-color: rgba(56, 189, 248, 0.45);
      background: rgba(56, 189, 248, 0.1);
      color: #bae6fd;
    }

    .obs-legend {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .obs-leg-card {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 10px;
      border-radius: 6px;
      background: rgba(9, 9, 11, 0.65);
      border: 1px solid var(--border-subtle);
      font-size: 11.5px;
      color: var(--fg-secondary);
      cursor: pointer;
      user-select: none;
      transition: border-color 0.14s, background 0.14s, opacity 0.14s;
    }
    .obs-leg-card:hover {
      border-color: var(--border-strong);
      background: rgba(24, 24, 27, 0.85);
    }
    .obs-leg-card.muted {
      opacity: 0.38;
    }
    .obs-leg-card.muted .obs-leg-name {
      text-decoration: line-through;
    }
    .obs-leg-swatch {
      width: 10px;
      height: 3px;
      border-radius: 1.5px;
      flex-shrink: 0;
    }
    .obs-leg-name {
      font-weight: 600;
      color: var(--fg);
    }
    .obs-leg-stats {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--fg-muted);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .obs-leg-stats b {
      color: var(--fg-secondary);
      font-weight: 600;
    }

    .chart-stage {
      position: relative;
      user-select: none;
      touch-action: none;
    }
    .chart-tooltip {
      position: absolute;
      top: 10px;
      left: 0;
      background: rgba(14, 14, 17, 0.95);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--border-strong);
      border-radius: 6px;
      padding: 8px 11px;
      font-size: 11px;
      pointer-events: none;
      display: none;
      z-index: 20;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.72);
      min-width: 186px;
    }
    .tt-time {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-muted);
      margin-bottom: 5px;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 4px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tt-badge {
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 1px 4px;
      border-radius: 3px;
      background: rgba(56, 189, 248, 0.14);
      color: #7dd3fc;
    }
    .tt-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 3px;
    }
    .tt-delta {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-subtle);
    }
    .tt-session-box {
      margin-top: 4px;
      margin-bottom: 3px;
      padding: 4px 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.035);
      border-left: 2px solid var(--green);
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-muted);
      line-height: 1.4;
    }
    .tt-session-box b {
      color: var(--fg);
      font-weight: 600;
    }

    /* Floating Range Measure Card (Live Drag HUD + Pinned Interval Inspector) */
    .range-measure-card {
      position: absolute;
      top: 10px;
      left: 12px;
      background: rgba(14, 14, 18, 0.96);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(16, 185, 129, 0.45);
      border-radius: 7px;
      padding: 9px 12px;
      font-size: 11px;
      display: none;
      z-index: 24;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.78);
      min-width: 238px;
      max-width: 340px;
      pointer-events: none;
    }
    .range-measure-card.pinned {
      pointer-events: auto;
      border-color: rgba(16, 185, 129, 0.65);
    }
    .rm-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 6px;
      margin-bottom: 6px;
      border-bottom: 1px solid var(--border-subtle);
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-muted);
    }
    .rm-dur {
      color: #6ee7b7;
      font-weight: 600;
    }
    .rm-actions {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .rm-btn {
      background: var(--surface-2);
      border: 1px solid var(--border-strong);
      color: var(--fg-secondary);
      border-radius: 4px;
      height: 20px;
      padding: 0 7px;
      font-family: var(--font-sans);
      font-size: 10.5px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.12s, color 0.12s, border-color 0.12s;
    }
    .rm-btn:hover {
      background: var(--surface-3);
      color: var(--fg);
      border-color: var(--fg-muted);
    }
    .rm-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      margin-top: 4px;
    }
    .rm-sub {
      font-family: var(--font-mono);
      font-size: 9.5px;
      color: var(--fg-subtle);
    }
    .rm-foot {
      margin-top: 6px;
      padding-top: 5px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--fg-muted);
    }
    .spark-cell {
      width: 96px;
      padding-top: 6px !important;
      padding-bottom: 6px !important;
    }

    /* Operator & Squad Analysis Suite */
    .analysis-stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 16px;
    }
    .advisor-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 12px;
    }
    .adv-card {
      border-radius: 8px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .adv-kicker {
      font-size: 10.5px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--fg-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .adv-badge {
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      padding: 1.5px 6px;
      border-radius: 4px;
      letter-spacing: 0.04em;
      border: 1px solid rgba(16, 185, 129, 0.36);
      background: rgba(16, 185, 129, 0.09);
      color: #6ee7b7;
    }
    .adv-badge.sky {
      border-color: rgba(56, 189, 248, 0.36);
      background: rgba(56, 189, 248, 0.09);
      color: #7dd3fc;
    }
    .adv-badge.amber {
      border-color: rgba(245, 158, 11, 0.36);
      background: rgba(245, 158, 11, 0.09);
      color: #fcd34d;
    }
    .adv-headline {
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--fg);
      display: flex;
      align-items: baseline;
      gap: 8px;
      flex-wrap: wrap;
    }
    .adv-headline .mono-accent {
      font-family: var(--font-mono);
      font-size: 13px;
      color: #6ee7b7;
      font-weight: 600;
    }
    .adv-sub {
      font-size: 11.5px;
      color: var(--fg-muted);
      line-height: 1.45;
    }

    .ana-panel {
      border-radius: 8px;
      padding: 16px 18px;
    }
    .ana-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .ana-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--fg);
    }
    .ana-sub {
      font-size: 11.5px;
      color: var(--fg-subtle);
      margin-top: 2px;
    }

    .op-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .op-item {
      padding: 12px 14px;
      border-radius: 6px;
      background: rgba(9, 9, 11, 0.6);
      border: 1px solid var(--border-subtle);
    }
    .op-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 9px;
    }
    .op-ident {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex-wrap: wrap;
    }
    .op-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--fg);
    }
    .op-where {
      font-size: 11.5px;
      color: var(--fg-muted);
    }
    .op-kpis {
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--fg-muted);
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .op-kpis b {
      color: var(--fg);
      font-weight: 600;
    }
    .op-stack-track {
      width: 100%;
      height: 7px;
      border-radius: 4px;
      background: #17171c;
      overflow: hidden;
      display: flex;
      gap: 1.5px;
      margin-bottom: 8px;
    }
    .op-stack-seg {
      height: 100%;
      transition: width 0.4s var(--ease-out);
    }
    .op-breakdown-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 11px;
    }
    .op-chips {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .op-chip {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--fg-secondary);
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1.5px 6px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .op-chip-muted {
      color: var(--fg-muted);
      background: transparent;
      border-color: var(--border-subtle);
    }

    /* 24h Coding Rhythm Heatmap */
    .hm-scroll {
      overflow-x: auto;
      padding-bottom: 2px;
    }
    .hm-table {
      min-width: 620px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .hm-row {
      display: grid;
      grid-template-columns: 110px repeat(24, minmax(18px, 1fr));
      gap: 3px;
      align-items: center;
    }
    .hm-label {
      font-size: 11.5px;
      color: var(--fg-secondary);
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      padding-right: 8px;
    }
    .hm-label.total {
      color: var(--fg);
      font-weight: 600;
    }
    .hm-cell {
      height: 20px;
      border-radius: 3px;
      border: 1px solid rgba(255, 255, 255, 0.04);
      transition: transform 0.12s, border-color 0.12s;
    }
    .hm-cell:hover {
      transform: scale(1.12);
      border-color: rgba(255, 255, 255, 0.45);
      z-index: 3;
    }
    .hm-hour-lbl {
      font-family: var(--font-mono);
      font-size: 9.5px;
      color: var(--fg-subtle);
      text-align: center;
      padding-top: 2px;
    }

    /* Modals */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(4px);
      display: none;
      place-items: center;
      z-index: 60;
      padding: 16px;
    }
    .modal-backdrop.open { display: grid; }
    .modal {
      background: var(--surface-solid);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      width: 100%;
      max-width: 560px;
      padding: 22px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.78);
      animation: revealUp 0.2s var(--ease-out) both;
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
      background: rgba(24, 24, 27, 0.95);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border-strong);
      color: var(--fg);
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      display: none;
      z-index: 90;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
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
  <canvas id="ambientCanvas"></canvas>

  <div class="shell">
    <header class="topbar">
      <div class="brand-row">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <defs>
              <linearGradient id="navArcP" x1="16" y1="4" x2="5" y2="19" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FAFAFA"/>
                <stop offset="55%" stop-color="#6EE7B7"/>
                <stop offset="100%" stop-color="#10B981"/>
              </linearGradient>
              <linearGradient id="navSweepG" x1="13.5" y1="5" x2="25.5" y2="10.2" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#10B981" stop-opacity="0"/>
                <stop offset="100%" stop-color="#10B981" stop-opacity="0.42"/>
              </linearGradient>
            </defs>
            <circle cx="16" cy="16" r="11.5" stroke="#1E1E26" stroke-width="2.1"/>
            <path d="M 12.2 22.8 A 7.8 7.8 0 0 1 18.2 8.5" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="1.4" stroke-linecap="round"/>
            <g class="radar-sweep-group">
              <path d="M 16 16 L 13.6 5.1 A 11.2 11.2 0 0 1 25.5 10.1 Z" fill="url(#navSweepG)"/>
              <line x1="16" y1="16" x2="25.5" y2="10.1" stroke="#A7F3D0" stroke-width="1.35" stroke-linecap="round"/>
            </g>
            <path d="M 16 4.5 A 11.5 11.5 0 1 1 5 19.2" stroke="url(#navArcP)" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="21.2" cy="10.1" r="1.55" fill="#10B981"/>
            <circle cx="21.3" cy="19.6" r="1.25" fill="#38BDF8"/>
            <circle cx="9.4" cy="11.8" r="1.15" fill="#FAFAFA"/>
            <circle cx="16" cy="16" r="2.3" fill="#09090B" stroke="#3F3F48" stroke-width="1"/>
            <circle cx="16" cy="16" r="1.15" fill="#10B981"/>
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
        <button class="btn magnetic-btn" id="btnNotify" onclick="toggleBrowserNotifications()">
          <span class="status-dot" id="notifyDot" style="width:6px;height:6px;"></span>
          <span id="notifyLabel">Alerts</span>
        </button>
        <button class="btn magnetic-btn" onclick="openSettingsModal()">
          <svg class="svg-icon" viewBox="0 0 24 24"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>
          <span>Settings</span>
        </button>
        <button class="btn magnetic-btn" onclick="triggerPulseWave(); refreshRoom(true)" title="Refresh telemetry">
          <svg class="svg-icon" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
          <span>Refresh</span>
        </button>
        <button class="btn magnetic-btn" onclick="switchRoom()" title="Switch room">
          <svg class="svg-icon" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>
        </button>
        <button class="btn btn-primary magnetic-btn" onclick="openInviteModal()">
          <svg class="svg-icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>Invite</span>
        </button>
      </div>
    </header>

    <!-- Onboarding / Room Entry -->
    <div id="landingView" class="landing-grid" style="display:none;">
      <div class="panel spotlight-box entrance">
        <h2>Open Room</h2>
        <p>Enter an invite code or room token to inspect live model quota windows and active operators.</p>
        <div class="field">
          <label>Invite Code</label>
          <input id="joinCodeInput" class="mono" placeholder="AGY-XXXXXX" autocomplete="off" />
        </div>
        <button class="btn btn-primary magnetic-btn" style="width:100%; justify-content:center; height:34px;" onclick="openRoomByCode()">Open Room</button>
      </div>

      <div class="panel spotlight-box entrance" style="animation-delay:0.06s;">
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
        <button class="btn btn-primary magnetic-btn" style="width:100%; justify-content:center; height:34px;" onclick="createNewRoom()">Create Room</button>
      </div>
    </div>

    <!-- Active Dashboard -->
    <div id="dashboardView" style="display:none;">
      <div class="telemetry-ribbon spotlight-box entrance" id="telemetryRibbon"></div>

      <div class="toolbar">
        <div class="seg-group" role="tablist" aria-label="View mode">
          <button class="seg-btn" id="viewBtnSimple" onclick="setViewMode('simple')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"></path></svg>
            <span>Simple</span>
          </button>
          <button class="seg-btn" id="viewBtnCards" onclick="setViewMode('cards')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>
            <span>Cards</span>
          </button>
          <button class="seg-btn" id="viewBtnTable" onclick="setViewMode('table')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            <span>Table</span>
          </button>
          <button class="seg-btn" id="viewBtnAnalysis" onclick="setViewMode('analysis')">
            <svg class="svg-icon" style="width:13px;height:13px;" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            <span>Analysis</span>
          </button>
        </div>

        <div class="toolbar-right" id="toolbarSortWrap">
          <span class="toolbar-label">Sort</span>
          <div class="seg-group">
            <button class="seg-btn" id="sortBtnBest" onclick="setSortMode('best5h')">Best 5h</button>
            <button class="seg-btn" id="sortBtnRecent" onclick="setSortMode('recent')">Recent</button>
            <button class="seg-btn" id="sortBtnName" onclick="setSortMode('name')">Name</button>
          </div>
        </div>

        <div class="toolbar-right" id="toolbarAnalysisWrap" style="display:none;">
          <span class="toolbar-label">Window</span>
          <div class="seg-group" id="anaRangeGroup">
            <button class="seg-btn" data-ana-range="6h" onclick="setChartRange('6h')">6h</button>
            <button class="seg-btn" data-ana-range="24h" onclick="setChartRange('24h')">24h</button>
            <button class="seg-btn" data-ana-range="7d" onclick="setChartRange('7d')">7d</button>
            <button class="seg-btn" data-ana-range="all" onclick="setChartRange('all')">All</button>
          </div>
        </div>
      </div>

      <div id="accountsViewport"></div>
      <div id="hiddenGridWrap"></div>

      <div class="chart-panel spotlight-box" id="mainChartPanel">
        <div class="chart-head">
          <div class="chart-head-left">
            <div class="seg-group" role="tablist" aria-label="Telemetry Plot Mode">
              <button class="seg-btn active" id="cmBtnHeadroom" onclick="setChartMode('headroom')">Headroom (%)</button>
              <button class="seg-btn" id="cmBtnCapacity" onclick="setChartMode('capacity')">Squad Capacity</button>
              <button class="seg-btn" id="cmBtnVelocity" onclick="setChartMode('velocity')">Burn Velocity</button>
              <button class="seg-btn" id="cmBtnUsers" onclick="setChartMode('users')">User Burn</button>
            </div>
          </div>
          <div class="chart-controls">
            <button class="pill-toggle zoom-reset" id="btnResetZoom" style="display:none;" onclick="resetChartZoom()">Reset Zoom</button>
            <button class="pill-toggle active" id="btnForecastToggle" onclick="toggleChartForecast()" title="Project upcoming quota window resets">
              <span class="status-dot online" id="forecastDot" style="width:5px;height:5px;box-shadow:none;"></span>
              <span>Forecast</span>
            </button>
            <div class="seg-group" id="chartMetricGroup">
              <button class="seg-btn active" data-metric="g5" onclick="setChartMetric('g5')">Gemini 5h</button>
              <button class="seg-btn" data-metric="gw" onclick="setChartMetric('gw')">Weekly</button>
              <button class="seg-btn" data-metric="c5" onclick="setChartMetric('c5')">Claude 5h</button>
              <button class="seg-btn" data-metric="cw" onclick="setChartMetric('cw')">Claude Wk</button>
              <button class="seg-btn" data-metric="cr" id="cmMetricCr" onclick="setChartMetric('cr')">Credits</button>
            </div>
            <div class="seg-group" id="chartRangeGroup">
              <button class="seg-btn" data-range="6h" onclick="setChartRange('6h')">6h</button>
              <button class="seg-btn active" data-range="24h" onclick="setChartRange('24h')">24h</button>
              <button class="seg-btn" data-range="7d" onclick="setChartRange('7d')">7d</button>
              <button class="seg-btn" data-range="all" onclick="setChartRange('all')">All</button>
            </div>
          </div>
        </div>
        <div class="chart-sub-row">
          <span id="chartSubText">Telemetry-accurate step/monotone curves · Drag across plot to zoom</span>
          <span class="chart-kpi-strip" id="chartSummaryKpi"></span>
        </div>
        <div class="obs-legend" id="chartLegend"></div>
        <div class="chart-stage" id="chartStage">
          <div id="chartContainer"></div>
          <div class="chart-tooltip" id="chartTooltip"></div>
          <div class="range-measure-card" id="rangeMeasureCard"></div>
        </div>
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

  <!-- Tag Pre-Sync Cook Modal -->
  <div class="modal-backdrop" id="preSyncModal" onclick="if(event.target===this)closeModals()">
    <div class="modal" style="max-width:440px;">
      <div class="modal-head">
        <h3>Tag Pre-Sync Cook</h3>
        <button class="btn btn-sm btn-ghost" onclick="closeModals()">Close</button>
      </div>
      <p id="preSyncModalDesc" style="font-size:12.5px; color:var(--fg-muted); margin-bottom:14px; line-height:1.45;"></p>

      <div class="field">
        <label>Known Squad Operators</label>
        <div class="presync-chip-list" id="preSyncOperatorChips"></div>
      </div>

      <div class="field">
        <label>Operator Name</label>
        <input id="preSyncCookInput" placeholder="e.g. Thurein or Mt Hyz" maxlength="40" autocomplete="off" />
      </div>

      <div style="display:flex; gap:8px; justify-content:space-between; align-items:center; margin-top:18px;">
        <button class="btn btn-ghost" onclick="submitPreSyncCook(true)">Reset to Untracked</button>
        <div style="display:flex; gap:8px;">
          <button class="btn" onclick="closeModals()">Cancel</button>
          <button class="btn btn-primary" onclick="submitPreSyncCook(false)">Save Tag</button>
        </div>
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
    let taggingPreSyncMemberId = '';
    let playEntranceNext = true;

    let pointerX = -9999;
    let pointerY = -9999;
    const pulseWaves = [];
    let activeChartSeries = [];
    let activeChartGeom = null;
    let chartMode = localStorage.getItem('agy_chart_mode') || 'headroom';
    let chartMetric = localStorage.getItem('agy_chart_metric') || 'g5';
    let chartRangeKey = localStorage.getItem('agy_chart_range') || '24h';
    let chartForecastOn = localStorage.getItem('agy_chart_forecast') !== '0';
    let chartZoom = null;
    let pinnedRange = null;
    const hiddenChartIds = new Set();
    let hoveredSeriesId = '';
    const dismissedRotationKeys = new Set(
      JSON.parse(localStorage.getItem('agy_dismissed_rot_v1') || '[]').slice(-30)
    );

    function dismissRotationHint(ev, rotKey) {
      if (ev) ev.stopPropagation();
      if (rotKey) {
        dismissedRotationKeys.add(rotKey);
        try {
          localStorage.setItem('agy_dismissed_rot_v1', JSON.stringify(Array.from(dismissedRotationKeys).slice(-30)));
        } catch {}
      }
      renderDashboard();
    }

    function shortModelBadge(mod) {
      const s = String(mod || '').trim();
      if (!s) return '';
      if (/carbon/i.test(s)) return 'Carbon';
      if (/neon/i.test(s)) return 'Neon';
      if (/opus/i.test(s)) return 'Opus';
      if (/sonnet/i.test(s)) return 'Sonnet';
      if (/gpt/i.test(s)) return 'GPT';
      if (/flash/i.test(s)) return 'Flash';
      if (/pro/i.test(s)) return 'Pro';
      return s.split(/\s+/)[0].slice(0, 12);
    }

    const alertedBrowserKeys = new Set();
    const CHART_PALETTE = ['#38bdf8', '#10b981', '#f59e0b', '#a78bfa', '#fb7185', '#e4e4e7'];

    /* 1. Interactive Dot-Matrix Radar Canvas + Spotlight + 3D Tilt Physics */
    (function initInteractiveEngine() {
      const canvas = document.getElementById('ambientCanvas');
      const ctx = canvas.getContext('2d');
      let cw = 0, ch = 0, dpr = 1;
      const tiltState = new WeakMap();

      function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = window.innerWidth;
        ch = window.innerHeight;
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      window.addEventListener('resize', resize);
      resize();

      window.addEventListener('pointermove', (ev) => {
        pointerX = ev.clientX;
        pointerY = ev.clientY;
        updateSpotlightCoordinates();
      }, { passive: true });

      window.addEventListener('pointerleave', () => {
        pointerX = -9999;
        pointerY = -9999;
        updateSpotlightCoordinates();
      });

      window.updateSpotlightCoordinates = function() {
        const boxes = document.querySelectorAll('.spotlight-box');
        for (let i = 0; i < boxes.length; i++) {
          const el = boxes[i];
          const r = el.getBoundingClientRect();
          el.style.setProperty('--mx', (pointerX - r.left).toFixed(1) + 'px');
          el.style.setProperty('--my', (pointerY - r.top).toFixed(1) + 'px');
        }
      };

      window.triggerPulseWave = function(originX, originY) {
        const x = typeof originX === 'number' ? originX : (pointerX > 0 ? pointerX : cw / 2);
        const y = typeof originY === 'number' ? originY : (pointerY > 0 ? pointerY : 120);
        pulseWaves.push({ x, y, r: 10, alpha: 0.42 });
      };

      function bindMagneticButtons() {
        document.querySelectorAll('.magnetic-btn').forEach((btn) => {
          if (btn._magBound) return;
          btn._magBound = true;
          btn.addEventListener('pointermove', (ev) => {
            const r = btn.getBoundingClientRect();
            const dx = ((ev.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 3.2;
            const dy = ((ev.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 2.2;
            btn.style.transform = 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px)';
          });
          btn.addEventListener('pointerleave', () => {
            btn.style.transform = '';
          });
        });
      }
      window.bindMagneticButtons = bindMagneticButtons;

      function frame() {
        if (!document.hidden) {
          ctx.clearRect(0, 0, cw, ch);
          const spacing = 28;
          const influenceR = 195;
          const influenceR2 = influenceR * influenceR;

          for (let y = 18; y < ch; y += spacing) {
            for (let x = 18; x < cw; x += spacing) {
              const dx = x - pointerX;
              const dy = y - pointerY;
              const d2 = dx * dx + dy * dy;
              let drawX = x;
              let drawY = y;
              let alpha = 0.14;
              let radius = 1;
              let tint = false;

              if (d2 < influenceR2) {
                const dist = Math.sqrt(d2) || 1;
                const t = 1 - dist / influenceR;
                const push = t * t * 3.2;
                drawX += (dx / dist) * push;
                drawY += (dy / dist) * push;
                alpha = 0.14 + t * 0.46;
                radius = 1 + t * 0.85;
                if (t > 0.55) tint = true;
              }

              for (let w = 0; w < pulseWaves.length; w++) {
                const pw = pulseWaves[w];
                const pd = Math.abs(Math.hypot(x - pw.x, y - pw.y) - pw.r);
                if (pd < 28) {
                  const boost = (1 - pd / 28) * pw.alpha;
                  alpha = Math.min(0.85, alpha + boost);
                  tint = true;
                }
              }

              ctx.fillStyle = tint
                ? ('rgba(16, 185, 129, ' + alpha.toFixed(3) + ')')
                : ('rgba(161, 161, 170, ' + alpha.toFixed(3) + ')');
              ctx.beginPath();
              ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          for (let w = pulseWaves.length - 1; w >= 0; w--) {
            pulseWaves[w].r += 7.5;
            pulseWaves[w].alpha *= 0.965;
            if (pulseWaves[w].alpha < 0.015) pulseWaves.splice(w, 1);
          }

          // Smooth damped 3D card tilt physics
          const cards = document.querySelectorAll('.acct-card');
          for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            if (card.classList.contains('menu-open') || renamingMemberId) {
              card.style.transform = '';
              continue;
            }
            let st = tiltState.get(card);
            if (!st) {
              st = { rx: 0, ry: 0, lift: 0 };
              tiltState.set(card, st);
            }
            const r = card.getBoundingClientRect();
            const inside =
              pointerX >= r.left &&
              pointerX <= r.right &&
              pointerY >= r.top &&
              pointerY <= r.bottom;

            let targetRx = 0, targetRy = 0, targetLift = 0;
            if (inside && r.width > 0 && r.height > 0) {
              const nx = (pointerX - r.left) / r.width - 0.5;
              const ny = (pointerY - r.top) / r.height - 0.5;
              targetRx = ny * -4.2;
              targetRy = nx * 4.2;
              targetLift = -2.5;
            }

            st.rx += (targetRx - st.rx) * 0.14;
            st.ry += (targetRy - st.ry) * 0.14;
            st.lift += (targetLift - st.lift) * 0.14;

            if (Math.abs(st.rx) > 0.02 || Math.abs(st.ry) > 0.02 || Math.abs(st.lift) > 0.05) {
              card.style.transform =
                'perspective(950px) translateY(' + st.lift.toFixed(2) + 'px) rotateX(' +
                st.rx.toFixed(2) + 'deg) rotateY(' + st.ry.toFixed(2) + 'deg)';
            } else if (card.style.transform) {
              card.style.transform = '';
            }
          }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    })();

    document.addEventListener('click', (ev) => {
      if (openMenuMemberId && !ev.target.closest('.menu-wrap')) {
        openMenuMemberId = '';
        pendingDeleteMemberId = '';
        renderDashboard();
      }
    });

    function setViewMode(mode) {
      const prev = viewMode;
      viewMode = (mode === 'simple' || mode === 'table' || mode === 'analysis') ? mode : 'cards';
      localStorage.setItem('agy_view_mode', viewMode);
      playEntranceNext = true;
      if (viewMode === 'analysis' && chartMode !== 'users') {
        chartMode = 'users';
        localStorage.setItem('agy_chart_mode', 'users');
      } else if (prev === 'analysis' && viewMode !== 'analysis' && chartMode === 'users') {
        chartMode = 'headroom';
        localStorage.setItem('agy_chart_mode', 'headroom');
      }
      renderDashboard();
      if (viewMode !== 'simple') renderChart();
    }

    function setSortMode(mode) {
      sortMode = mode;
      localStorage.setItem('agy_sort_mode', sortMode);
      playEntranceNext = true;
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
      const psModal = document.getElementById('preSyncModal');
      if (psModal) psModal.classList.remove('open');
    }

    function getOperatorColor(opName) {
      const ops = (roomData && roomData.operatorTelemetry && roomData.operatorTelemetry.operators) || [];
      const idx = ops.indexOf(opName);
      if (idx >= 0) return CHART_PALETTE[idx % CHART_PALETTE.length];
      let hash = 0;
      const s = String(opName || '');
      for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
      return CHART_PALETTE[Math.abs(hash) % CHART_PALETTE.length];
    }

    function openPreSyncModal(ev, memberId) {
      if (ev) ev.stopPropagation();
      openMenuMemberId = '';
      if (!roomData || !Array.isArray(roomData.members)) return;
      const m = roomData.members.find(x => x.id === memberId);
      if (!m) return;
      taggingPreSyncMemberId = memberId;

      const cl = m.cookLedger || {};
      const prePct = typeof cl.rawPreSyncGwPct === 'number' ? cl.rawPreSyncGwPct : 0;
      const curTag = m.preSyncCook || cl.preSyncCook || '';
      const descEl = document.getElementById('preSyncModalDesc');
      if (descEl) {
        descEl.innerHTML = prePct > 0
          ? ('<b>' + escapeHtml(m.displayName) + '</b> had <b class="mono">' + prePct.toFixed(1) + '%</b> of its Gemini Weekly quota already burned before <code>agy-radar</code> synced this cycle. Select who cooked it previously (or reset to <code>Pre-sync / Untracked</code>).')
          : ('Set or clear an optional pre-sync cook attribution tag for <b>' + escapeHtml(m.displayName) + '</b>.');
      }

      const inp = document.getElementById('preSyncCookInput');
      if (inp) {
        inp.value = curTag;
        inp.onkeydown = (ke) => {
          if (ke.key === 'Enter') submitPreSyncCook(false);
          if (ke.key === 'Escape') closeModals();
        };
      }

      const knownSet = new Set();
      const otOps = (roomData.operatorTelemetry && roomData.operatorTelemetry.operators) || [];
      otOps.forEach(n => { if (n) knownSet.add(n); });
      (roomData.members || []).forEach(rm => {
        (rm.activeUsers || []).forEach(n => { if (n) knownSet.add(n); });
        if (rm.lastUser && rm.lastUser.name) knownSet.add(rm.lastUser.name);
      });
      const knownList = Array.from(knownSet);
      const chipsWrap = document.getElementById('preSyncOperatorChips');
      if (chipsWrap) {
        chipsWrap.innerHTML = knownList.length > 0
          ? knownList.map(opName => {
              const col = getOperatorColor(opName);
              const sel = curTag && curTag.toLowerCase() === opName.toLowerCase() ? ' selected' : '';
              return '<button type="button" class="presync-op-chip' + sel + '" data-op-name="' + escapeHtml(opName) + '" onclick="selectPreSyncChip(this.getAttribute(\\'data-op-name\\'))">' +
                '<span class="cook-dot" style="background:' + col + ';"></span>' +
                '<span>' + escapeHtml(opName) + '</span>' +
              '</button>';
            }).join('')
          : '<span style="font-size:11.5px;color:var(--fg-subtle);">Type any teammate name below</span>';
      }

      document.getElementById('preSyncModal').classList.add('open');
      setTimeout(() => { if (inp) inp.focus(); }, 30);
    }

    function selectPreSyncChip(name) {
      const inp = document.getElementById('preSyncCookInput');
      if (inp) inp.value = name;
      document.querySelectorAll('#preSyncOperatorChips .presync-op-chip').forEach(btn => {
        btn.classList.toggle('selected', btn.textContent.trim() === name);
      });
    }

    async function submitPreSyncCook(clearFlag) {
      if (!taggingPreSyncMemberId) return;
      const inp = document.getElementById('preSyncCookInput');
      const cookName = clearFlag ? '' : (inp ? inp.value.trim() : '');
      const targetId = taggingPreSyncMemberId;
      closeModals();
      await fetch('/api/rooms/pre-sync-cook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: activeRoomCode,
          memberId: targetId,
          cookName
        })
      });
      showToast(cookName ? ('Tagged pre-sync cook: ' + cookName) : 'Reset to Pre-sync / Untracked');
      refreshRoom();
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
      playEntranceNext = true;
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
      playEntranceNext = true;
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
      window.updateSpotlightCoordinates();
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
        window.bindMagneticButtons();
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

    const SIMPLE_RING_CIRC = 41.469; // 2 * Math.PI * 6.6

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

    const WEEKLY_TO_5H_RATIO = 3.2;

    function getEffective5h(m, elapsedSec) {
      if (!m.hasSynced) return -1;
      const sel = (m.accounts && m.accounts[0]) || null;
      const s = (sel && sel.summary) || m.summary || {};
      const rem = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
      if (s.gemini5hResetSec > 0 && rem === 0) return 1;
      return s.gemini5h ?? 1;
    }

    function getEffectiveGw(m, elapsedSec) {
      if (!m.hasSynced) return null;
      const sel = (m.accounts && m.accounts[0]) || null;
      const s = (sel && sel.summary) || m.summary || {};
      if (s.geminiWeekly === null || s.geminiWeekly === undefined) return null;
      const rem = Math.max(0, (s.geminiWeeklyResetSec || 0) - elapsedSec);
      if (s.geminiWeeklyResetSec > 0 && rem === 0) return 1;
      return s.geminiWeekly;
    }

    function getUsable5hInfo(m, elapsedSec) {
      if (!m.hasSynced) return { raw5h: -1, usable5h: -1, effGw: null, isWeeklyCapped: false };
      const raw5h = getEffective5h(m, elapsedSec);
      const effGw = getEffectiveGw(m, elapsedSec);
      if (effGw === null) {
        return { raw5h, usable5h: raw5h, effGw: null, isWeeklyCapped: false };
      }
      const lowThresh = (roomData && roomData.room && roomData.room.lowThreshold) || 0.15;
      const usable5h = Math.min(raw5h, Math.min(1, effGw * WEEKLY_TO_5H_RATIO));
      const isWeeklyCapped = effGw <= lowThresh || (raw5h - usable5h >= 0.15 && effGw < 0.25);
      return { raw5h, usable5h, effGw, isWeeklyCapped };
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
        const aU = getUsable5hInfo(a, elapsedSec);
        const bU = getUsable5hInfo(b, elapsedSec);
        if (Math.abs(bU.usable5h - aU.usable5h) > 0.005) return bU.usable5h - aU.usable5h;
        const aGw = aU.effGw ?? 1;
        const bGw = bU.effGw ?? 1;
        if (Math.abs(bGw - aGw) > 0.01) return bGw - aGw;
        if (Math.abs(bU.raw5h - aU.raw5h) > 0.005) return bU.raw5h - aU.raw5h;
        if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
        return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
      });
    }

    function updateRibbonAndNotifications(elapsedSec) {
      if (!roomData) return;
      const members = roomData.members || [];
      const threshold = roomData.room.lowThreshold || 0.15;
      const syncedVisible = members.filter(m => m.hasSynced && !m.effectiveHidden);

      let bestMember = null;
      let nextResetSec = null;
      let nextResetWho = '';
      let liveWkCappedCount = 0;
      const activePeopleMap = new Map();

      for (const m of syncedVisible) {
        for (const u of (m.activeUsers || [])) {
          if (!activePeopleMap.has(u)) activePeopleMap.set(u, []);
          activePeopleMap.get(u).push(m.displayName);
        }
        const s = m.summary || {};
        const g5RemSec = Math.max(0, (s.gemini5hResetSec || 0) - elapsedSec);
        const uInfo = getUsable5hInfo(m, elapsedSec);
        if (uInfo.isWeeklyCapped) liveWkCappedCount++;
        if (
          !bestMember ||
          uInfo.usable5h > bestMember.val + 0.005 ||
          (Math.abs(uInfo.usable5h - bestMember.val) <= 0.005 && (uInfo.effGw ?? 1) > (bestMember.gw ?? 1))
        ) {
          bestMember = {
            name: m.displayName,
            val: uInfo.usable5h,
            rawVal: uInfo.raw5h,
            gw: uInfo.effGw ?? 1,
            capped: uInfo.isWeeklyCapped
          };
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
                  window.triggerPulseWave();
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
      const wkCapCount = ps.weeklyCappedPoolCount !== undefined ? ps.weeklyCappedPoolCount : liveWkCappedCount;
      const capParts = [];
      if (ps.sharedPoolCount > 0) capParts.push(ps.sharedPoolCount + ' shared');
      if (wkCapCount > 0) capParts.push(wkCapCount + ' wk-capped');
      const poolLabel = poolCount + (poolCount === 1 ? ' pool' : ' pools') + (capParts.length ? (' (' + capParts.join(', ') + ')') : '');
      const usableCapPct = ps.deduplicatedUsableGemini5hTotalPct ?? ps.deduplicatedGemini5hTotalPct ?? 0;
      const rawCapPct = ps.deduplicatedGemini5hTotalPct ?? usableCapPct;
      const capTip = rawCapPct > usableCapPct
        ? (usableCapPct + '% usable Gemini 5h capacity (' + rawCapPct + '% raw 5h before Weekly bottleneck)')
        : (usableCapPct + '% deduplicated Gemini 5h capacity across ' + poolCount + ' independent pools');
      const activeNames = Array.from(activePeopleMap.keys());
      const opsHoverMap = activeNames
        .map((u) => u + ' \u2192 ' + (activePeopleMap.get(u) || []).join(', '))
        .join('  ·  ');

      const rbBestVal = document.getElementById('rbBestVal');
      if (rbBestVal) {
        rbBestVal.textContent = bestMember ? Math.round(bestMember.val * 100) + '%' : '—';
        document.getElementById('rbBestSub').textContent = bestMember ? (bestMember.name + (bestMember.capped ? ' (wk-cap)' : '')) : 'Awaiting sync';
        document.getElementById('rbCapVal').textContent = ps.distinctPoolCount ? usableCapPct + '%' : '—';
        const rbCapSubEl = document.getElementById('rbCapSub');
        rbCapSubEl.textContent = poolLabel;
        rbCapSubEl.title = capTip;
        document.getElementById('rbResetVal').textContent = nextResetSec ? formatShortDur(nextResetSec) : 'Ready';
        document.getElementById('rbResetSub').textContent = nextResetWho || 'All windows full';
        document.getElementById('rbOpsVal').textContent = String(activeNames.length);
        const rbOpsSubEl = document.getElementById('rbOpsSub');
        const rbOpsCellEl = document.getElementById('rbOpsCell');
        rbOpsSubEl.textContent = activeNames.length > 0 ? activeNames.join(', ') : 'Idle';
        rbOpsSubEl.title = opsHoverMap;
        rbOpsSubEl.style.cursor = opsHoverMap ? 'help' : '';
        rbOpsSubEl.style.textDecoration = opsHoverMap ? 'underline dotted rgba(161, 161, 170, 0.45)' : '';
        rbOpsSubEl.style.textUnderlineOffset = opsHoverMap ? '3px' : '';
        if (rbOpsCellEl) rbOpsCellEl.title = opsHoverMap;
      } else {
        document.getElementById('telemetryRibbon').innerHTML =
          '<div class="metric-cell">' +
            '<div class="metric-kicker">Best Usable 5h</div>' +
            '<div class="metric-main">' +
              '<span class="metric-val" id="rbBestVal">' + (bestMember ? Math.round(bestMember.val * 100) + '%' : '—') + '</span>' +
              '<span class="metric-sub" id="rbBestSub">' + (bestMember ? escapeHtml(bestMember.name + (bestMember.capped ? ' (wk-cap)' : '')) : 'Awaiting sync') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="metric-cell" title="' + escapeHtml(capTip) + '">' +
            '<div class="metric-kicker">Usable Capacity</div>' +
            '<div class="metric-main">' +
              '<span class="metric-val" id="rbCapVal">' + (ps.distinctPoolCount ? usableCapPct + '%' : '—') + '</span>' +
              '<span class="metric-sub" id="rbCapSub" title="' + escapeHtml(capTip) + '">' + escapeHtml(poolLabel) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="metric-cell">' +
            '<div class="metric-kicker">Next 5h Reset</div>' +
            '<div class="metric-main">' +
              '<span class="metric-val" id="rbResetVal">' + (nextResetSec ? formatShortDur(nextResetSec) : 'Ready') + '</span>' +
              '<span class="metric-sub" id="rbResetSub">' + (nextResetWho ? escapeHtml(nextResetWho) : 'All windows full') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="metric-cell" id="rbOpsCell"' + (opsHoverMap ? (' title="' + escapeHtml(opsHoverMap) + '"') : '') + '>' +
            '<div class="metric-kicker">Active Operators</div>' +
            '<div class="metric-main">' +
              '<span class="metric-val" id="rbOpsVal">' + activeNames.length + '</span>' +
              '<span class="metric-sub" id="rbOpsSub"' +
                (opsHoverMap
                  ? (' title="' + escapeHtml(opsHoverMap) + '" style="cursor:help;text-decoration:underline dotted rgba(161,161,170,0.45);text-underline-offset:3px;"')
                  : '') +
              '>' + (activeNames.length > 0 ? escapeHtml(activeNames.join(', ')) : 'Idle') + '</span>' +
            '</div>' +
          '</div>';
      }
    }

    /* Surgical 1-second live tick without replacing DOM nodes (preserves 60fps 3D tilt & spotlight) */
    function tickLiveDomOnly() {
      if (!roomData) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - lastFetchClientMs) / 1000));
      updateRibbonAndNotifications(elapsedSec);

      document.querySelectorAll('[data-live-ago]').forEach((el) => {
        const ts = Number(el.getAttribute('data-live-ago') || 0);
        if (ts > 0) el.textContent = formatAgoShort(ts);
      });

      document.querySelectorAll('[data-bucket-synced="1"]').forEach((wrap) => {
        const origSec = Number(wrap.getAttribute('data-orig-sec') || 0);
        const origFrac = Number(wrap.getAttribute('data-orig-frac') || 1);
        const autoR = wrap.getAttribute('data-auto-reset') === '1';
        const remSec = Math.max(0, origSec - elapsedSec);
        const justReset = origSec > 0 && remSec === 0;
        const frac = (autoR || justReset) ? 1 : origFrac;
        const pct = Math.round(frac * 100);

        const resetEl = wrap.querySelector('[data-role="reset"]');
        const pctEl = wrap.querySelector('[data-role="pct"]');
        const fillEl = wrap.querySelector('[data-role="fill"]');

        if (resetEl) {
          resetEl.textContent = (autoR || justReset) ? 'Reset 100%' : (remSec > 0 ? formatShortDur(remSec) : 'Ready');
        }
        if (pctEl) pctEl.textContent = pct + '%';
        if (fillEl) {
          fillEl.style.width = Math.max(0, Math.min(100, frac * 100)).toFixed(1) + '%';
          fillEl.style.background = statusColor(frac);
        }
      });

      document.querySelectorAll('[data-simple-synced="1"]').forEach((wrap) => {
        const origSec = Number(wrap.getAttribute('data-orig-sec') || 0);
        const origFrac = Number(wrap.getAttribute('data-orig-frac') || 1);
        const autoR = wrap.getAttribute('data-auto-reset') === '1';
        const remSec = Math.max(0, origSec - elapsedSec);
        const justReset = origSec > 0 && remSec === 0;
        const frac = Math.max(0, Math.min(1, (autoR || justReset) ? 1 : origFrac));
        const pct = Math.round(frac * 100);

        const resetEl = wrap.querySelector('[data-role="s-reset"]');
        const pctEl = wrap.querySelector('[data-role="s-pct"]');
        const arcEl = wrap.querySelector('[data-role="s-arc"]');

        if (resetEl) {
          if (remSec > 0 && pct < 100 && !autoR && !justReset) {
            resetEl.textContent = 'Resets in ' + formatShortDur(remSec);
            resetEl.style.display = '';
          } else {
            resetEl.textContent = '';
            resetEl.style.display = 'none';
          }
        }
        if (pctEl) pctEl.textContent = pct + '% left';
        if (arcEl) {
          arcEl.setAttribute('stroke-dashoffset', (SIMPLE_RING_CIRC * (1 - frac)).toFixed(2));
          arcEl.setAttribute('stroke', simpleRingColor(frac));
        }
      });
    }

    function renderDashboard() {
      if (!roomData) return;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - lastFetchClientMs) / 1000));
      const members = roomData.members || [];
      const doEntrance = playEntranceNext;
      playEntranceNext = false;

      const vSimpBtn = document.getElementById('viewBtnSimple');
      if (vSimpBtn) vSimpBtn.classList.toggle('active', viewMode === 'simple');
      document.getElementById('viewBtnCards').classList.toggle('active', viewMode === 'cards');
      document.getElementById('viewBtnTable').classList.toggle('active', viewMode === 'table');
      const vAnaBtn = document.getElementById('viewBtnAnalysis');
      if (vAnaBtn) vAnaBtn.classList.toggle('active', viewMode === 'analysis');
      const isSimpleZen = viewMode === 'simple';
      const ribbonEl = document.getElementById('telemetryRibbon');
      const chartPanelEl = document.getElementById('mainChartPanel');
      if (ribbonEl) ribbonEl.style.display = isSimpleZen ? 'none' : '';
      if (chartPanelEl) chartPanelEl.style.display = isSimpleZen ? 'none' : '';
      const sortWrapEl = document.getElementById('toolbarSortWrap');
      const anaWrapEl = document.getElementById('toolbarAnalysisWrap');
      if (sortWrapEl) sortWrapEl.style.display = viewMode === 'analysis' ? 'none' : 'flex';
      if (anaWrapEl) {
        anaWrapEl.style.display = viewMode === 'analysis' ? 'flex' : 'none';
        anaWrapEl.querySelectorAll('[data-ana-range]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-ana-range') === chartRangeKey);
        });
      }
      document.getElementById('sortBtnBest').classList.toggle('active', sortMode === 'best5h');
      document.getElementById('sortBtnRecent').classList.toggle('active', sortMode === 'recent');
      document.getElementById('sortBtnName').classList.toggle('active', sortMode === 'name');

      updateRibbonAndNotifications(elapsedSec);

      if (members.length === 0) {
        document.getElementById('accountsViewport').innerHTML =
          '<div class="empty-state">No accounts connected yet. Click <b>Invite</b> above to run the one-line plugin installer.</div>';
        document.getElementById('hiddenGridWrap').innerHTML = '';
        return;
      }

      const visibleMembers = sortMembersList(members.filter(m => !m.effectiveHidden), elapsedSec);
      const hiddenMembers = sortMembersList(members.filter(m => m.effectiveHidden), elapsedSec);

      // Find best collision-free >= 75% usable 5h pool for rotation nudges on <= 30% actively draining cards
      const freeHighPools = visibleMembers
        .filter(cand => {
          if (!cand.hasSynced || cand.userCollision) return false;
          const actU = Array.isArray(cand.activeUsers) ? cand.activeUsers : [];
          const occByOther = Boolean(cand.isOnline && actU.length > 0 && !cand.isSelf);
          if (occByOther) return false;
          const u = getUsable5hInfo(cand, elapsedSec);
          return !u.isWeeklyCapped && u.usable5h >= 0.75;
        })
        .map(cand => {
          const u = getUsable5hInfo(cand, elapsedSec);
          return {
            id: cand.id,
            name: cand.displayName,
            usablePct: Math.round(u.usable5h * 100),
            gwPct: u.effGw !== null ? Math.round(u.effGw * 100) : 100,
            isSelf: Boolean(cand.isSelf)
          };
        })
        .sort((a, b) => (b.usablePct - a.usablePct) || (b.gwPct - a.gwPct));

      function buildOverflowMenu(m, inHiddenTray) {
        const isOpen = openMenuMemberId === m.id;
        const isConfirmingDel = pendingDeleteMemberId === m.id;
        const safeName = escapeHtml(m.displayName.replace(/'/g, ''));
        const curPreTag = m.preSyncCook || (m.cookLedger && m.cookLedger.preSyncCook) || '';
        return '<div class="menu-wrap">' +
          '<button class="menu-btn' + (isOpen ? ' open' : '') + '" onclick="toggleCardMenu(event, \\'' + escapeHtml(m.id) + '\\')" title="Account options">' +
            '<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle><circle cx="5" cy="12" r="1.5"></circle></svg>' +
          '</button>' +
          (isOpen
            ? '<div class="menu-pop" style="width:196px;" onclick="event.stopPropagation()">' +
                '<button class="menu-item" onclick="startInlineRename(event, \\'' + escapeHtml(m.id) + '\\')"><span>Rename card</span></button>' +
                '<button class="menu-item" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')"><span>Cycle plan</span><span class="mono" style="font-size:10.5px;color:var(--fg-subtle);">' + escapeHtml(m.planOverride || 'Auto') + '</span></button>' +
                '<button class="menu-item" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')"><span>Tag pre-sync cook</span><span class="mono" style="font-size:10px;color:var(--fg-subtle);max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(curPreTag || 'Auto') + '</span></button>' +
                '<button class="menu-item" onclick="toggleVisibility(event, \\'' + escapeHtml(m.id) + '\\', \\'\\', ' + (inHiddenTray ? 'false' : 'true') + ')"><span>' + (inHiddenTray ? 'Unhide card' : 'Hide from room') + '</span></button>' +
                '<div class="menu-sep"></div>' +
                '<button class="menu-item danger" onclick="handleDeleteMember(event, \\'' + escapeHtml(m.id) + '\\', \\'' + safeName + '\\')"><span>' + (isConfirmingDel ? 'Click to confirm delete' : 'Remove card') + '</span></button>' +
              '</div>'
            : '') +
        '</div>';
      }

      function buildCardCookTrailHtml(m) {
        if (!m.hasSynced || !m.cookLedger) return '';
        const cl = m.cookLedger;
        const cooks = Array.isArray(cl.cooks) ? cl.cooks : [];
        const untracked = typeof cl.untrackedGwPct === 'number' ? cl.untrackedGwPct : 0;
        const usedTotal = typeof cl.cycleUsedGwPct === 'number' ? cl.cycleUsedGwPct : 0;
        if (usedTotal < 1 && cooks.length === 0 && untracked < 1) return '';

        const barSegs = [];
        for (let i = 0; i < cooks.length; i++) {
          const c = cooks[i];
          if (c.gwPct <= 0) continue;
          const col = getOperatorColor(c.name);
          const wPct = Math.min(100, Math.max(1.5, c.gwPct));
          const tip = c.name + ': ' + c.gwPct.toFixed(1) + '% Gemini Weekly cooked' +
            (c.g5Pct > 0 ? (' (' + c.g5Pct.toFixed(1) + '% cumulative 5h)') : '') +
            (c.taggedGwPct > 0 ? ' · includes tagged pre-sync burn' : '');
          barSegs.push(
            '<div class="cook-trail-seg" style="width:' + wPct.toFixed(1) + '%;background:' + col + ';" title="' + escapeHtml(tip) + '"></div>'
          );
        }
        if (untracked >= 0.5) {
          const wPct = Math.min(100, Math.max(1.5, untracked));
          barSegs.push(
            '<div class="cook-trail-seg untracked" style="width:' + wPct.toFixed(1) + '%;" title="' + escapeHtml(untracked.toFixed(1) + '% Gemini Weekly burned before agy-radar synced this cycle (click Pre-sync pill to tag)') + '"></div>'
          );
        }

        const pills = cooks.filter(c => c.gwPct >= 0.4 || c.g5Pct >= 1).slice(0, 3).map(c => {
          const col = getOperatorColor(c.name);
          const pctStr = c.gwPct >= 0.5 ? (Math.round(c.gwPct) + '%') : (c.g5Pct.toFixed(0) + '% 5h');
          const tip = c.name + ' cooked ' + c.gwPct.toFixed(1) + '% Weekly' + (c.g5Pct > 0 ? (' / ' + c.g5Pct.toFixed(1) + '% 5h') : '');
          if (c.taggedGwPct > 0) {
            return '<button type="button" class="cook-pill untracked-btn" style="border-style:solid;" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')" title="' + escapeHtml(tip + ' (click to edit pre-sync tag)') + '">' +
              '<span class="cook-dot" style="background:' + col + ';"></span>' +
              '<b>' + escapeHtml(c.name) + '</b> ' + pctStr +
              '<span class="cook-tag-mark">tag</span>' +
            '</button>';
          }
          return '<span class="cook-pill" title="' + escapeHtml(tip) + '">' +
            '<span class="cook-dot" style="background:' + col + ';"></span>' +
            '<b>' + escapeHtml(c.name) + '</b> ' + pctStr +
          '</span>';
        });

        if (untracked >= 1) {
          pills.push(
            '<button type="button" class="cook-pill untracked-btn" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')" title="Burned before agy-radar synced this cycle (or off-radar). Click to tag who cooked it.">' +
              '<span class="cook-hatch-swatch"></span>' +
              '<span>Pre-sync ' + Math.round(untracked) + '%</span>' +
            '</button>'
          );
        }

        if (pills.length === 0) return '';

        const rightAction = (cl.rawPreSyncGwPct >= 1 && !cl.preSyncCook)
          ? '<button type="button" class="cook-tag-link" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')">Tag cook</button>'
          : ('<span>' + Math.round(usedTotal) + '% wk used</span>');

        return '<div class="cook-trail">' +
          '<div class="cook-trail-head">' +
            '<span>Previous Cooks (7d Cycle)</span>' +
            rightAction +
          '</div>' +
          (barSegs.length > 0 ? ('<div class="cook-trail-track">' + barSegs.join('') + '</div>') : '') +
          '<div class="cook-trail-pills">' + pills.join('') + '</div>' +
        '</div>';
      }

      function renderCard(m, idx, inHiddenTray) {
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
        const isAcctLiveNow = selectedAcct ? Boolean(selectedAcct.isLiveNow) : Boolean(m.isLiveNow);
        const isAcctNoSync = selectedAcct
          ? (selectedAcct.isNoSync !== undefined ? Boolean(selectedAcct.isNoSync) : selectedAcct.syncState !== 'active')
          : Boolean(m.isNoSync);
        const displayEmailLabel = selectedAcct ? (selectedAcct.maskedEmail || '') : (m.maskedEmail || '');
        const showEmailTag = displayEmailLabel && displayEmailLabel.toLowerCase() !== String(m.displayName || '').toLowerCase();

        const poolInfo = (selectedAcct && selectedAcct.pool) ? selectedAcct.pool : (m.pool || null);
        const tierLabel = m.planOverride || (poolInfo && poolInfo.planTier && poolInfo.planTier !== 'Unknown' ? poolInfo.planTier : '');
        const tierCls = tierLabel === 'Ultra' ? 'ultra' : (tierLabel.includes('Pro') ? 'pro' : '');

        const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
        const lastUser = m.lastUser || null;
        const checkOnly = Boolean(m.lastTouchWasCheckOnly);
        const uInfo = getUsable5hInfo(m, elapsedSec);
        const usable5hPct = uInfo.usable5h >= 0 ? Math.round(uInfo.usable5h * 100) : 100;
        const agoHtml = '<span data-live-ago="' + (displayUsedAt || 0) + '">' + escapeHtml(formatAgoShort(displayUsedAt)) + '</span>';

        let metaHtml = '';
        if (!m.hasSynced) {
          metaHtml = '<div class="meta-strip"><span>Awaiting initial sync</span></div>';
        } else if (m.userCollision && activeUsers.length >= 2) {
          metaHtml = '<div class="meta-strip collision">' +
            '<div class="meta-left"><span class="operator-name" style="color:#fecaca;">Collision: ' + escapeHtml(activeUsers.join(' & ')) + '</span><span>· ' + agoHtml + '</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        } else if (isAcctActive) {
          const who = activeUsers[0] ? ('In use by <span class="operator-name">' + escapeHtml(activeUsers[0]) + '</span> · ') : 'Active · ';
          metaHtml = '<div class="meta-strip">' +
            '<div class="meta-left"><span>' + who + agoHtml + '</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        } else if (!isAcctNoSync) {
          const verb = checkOnly ? '<span class="checked-verb" title="Synced with 0% quota burned during visit">Checked:</span> ' : 'Idle: ';
          const idleWho = lastUser && lastUser.name ? (verb + '<span class="operator-name">' + escapeHtml(lastUser.name) + '</span> · ') : 'Idle · ';
          metaHtml = '<div class="meta-strip">' +
            '<div class="meta-left"><span>' + idleWho + agoHtml + '</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        } else {
          const verb = checkOnly
            ? '<span class="checked-verb" title="Checked / logged in with 0% quota burned during visit">Checked:</span> '
            : (m.lastCook ? 'Last cooked: ' : 'Last: ');
          const lastWho = lastUser && lastUser.name ? (verb + '<span class="operator-name">' + escapeHtml(lastUser.name) + '</span> · ') : 'Used ';
          metaHtml = '<div class="meta-strip">' +
            '<div class="meta-left"><span>' + lastWho + agoHtml + '</span><span class="nosync-badge">No sync</span></div>' +
            (displayModel ? '<span class="model-tag">' + escapeHtml(displayModel) + '</span>' : '') +
          '</div>';
        }

        const cookTrailHtml = buildCardCookTrailHtml(m);

        let mismatchNoteHtml = '';
        const isMismatch = Boolean(m.isCliMismatch || (selectedAcct && selectedAcct.syncState === 'mismatch'));
        if (m.hasSynced && isMismatch && !isAcctActive) {
          const mWho = m.cliMismatchBy || (lastUser && lastUser.name) || 'Operator';
          mismatchNoteHtml = '<div class="mismatch-note">' +
            '<b>' + escapeHtml(mWho) + '</b> switched IDE account · click <code>Switch CLI Account</code> in IDE side panel' +
          '</div>';
        }

        let rotateNoteHtml = '';
        const shouldConsiderRotate =
          m.hasSynced &&
          isAcctActive &&
          (m.isSelf || isAcctLiveNow) &&
          uInfo.usable5h >= 0 &&
          uInfo.usable5h <= 0.30;
        if (shouldConsiderRotate) {
          const bestAlt = freeHighPools.find(p => p.id !== m.id) || null;
          if (bestAlt) {
            const g5LiveMeta = getMemberLiveMetric(m, 'g5', elapsedSec);
            const rotKey = m.id + ':' + (g5LiveMeta.resetAtMs || 'cur');
            if (!dismissedRotationKeys.has(rotKey)) {
              rotateNoteHtml = '<div class="rotate-note">' +
                '<span>Low 5h (<b class="mono">' + usable5hPct + '%</b>) · Free pool ready: <b>' + escapeHtml(bestAlt.name) + '</b> (<b class="mono" style="color:#6ee7b7;">' + bestAlt.usablePct + '%</b> 5h · ' + bestAlt.gwPct + '% wk)</span>' +
                '<button type="button" class="rot-dismiss" data-rot-key="' + escapeHtml(rotKey) + '" onclick="dismissRotationHint(event, this.getAttribute(\\'data-rot-key\\'))" title="Dismiss for this 5h window">&times;</button>' +
              '</div>';
            }
          }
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
            const baseFrac = b.effective_remaining_fraction ?? b.remaining_fraction ?? 1;
            const frac = !m.hasSynced ? 1 : (justResetLive ? 1 : baseFrac);
            const pct = Math.round(frac * 100);
            const widthPct = Math.max(0, Math.min(100, frac * 100)).toFixed(1);

            let resetLabel = '';
            if (!m.hasSynced) resetLabel = '—';
            else if (b.was_auto_reset || justResetLive) resetLabel = 'Reset 100%';
            else if (remSec > 0) resetLabel = formatShortDur(remSec);
            else resetLabel = 'Ready';

            const isGem5hBucket = b.id === 'gemini-5h' || (/gemini/i.test(g.name) && b.window === '5h');
            const wkCapBadgeHtml = (m.hasSynced && isGem5hBucket && uInfo.isWeeklyCapped)
              ? ('<span class="wkcap-badge' + (usable5hPct <= 10 ? ' crit' : '') + '" title="Gemini 5h is ' + pct + '%, but Gemini Weekly only has ' + Math.round((uInfo.effGw || 0) * 100) + '% left (~' + usable5hPct + '% usable 5h headroom before Weekly lock)">' +
                  (usable5hPct <= 0 ? 'WK EXHAUSTED' : ('WK CAP · ~' + usable5hPct + '% USABLE')) +
                '</span>')
              : '';

            return '<div class="q-item" data-bucket-synced="' + (m.hasSynced ? '1' : '0') + '" data-orig-sec="' + origReset + '" data-orig-frac="' + baseFrac + '" data-auto-reset="' + (b.was_auto_reset ? '1' : '0') + '">' +
              '<div class="q-row-head">' +
                '<div class="q-label-wrap">' +
                  '<span class="q-name">' + escapeHtml(shortBucketLabel(b.name, b.window)) + '</span>' +
                  '<span class="q-reset" data-role="reset">' + escapeHtml(resetLabel) + '</span>' +
                  wkCapBadgeHtml +
                '</div>' +
                '<span class="q-pct" data-role="pct">' + (m.hasSynced ? (pct + '%') : '—') + '</span>' +
              '</div>' +
              '<div class="q-track">' +
                '<div class="q-fill' + (isAcctLiveNow ? ' live-sheen' : '') + '" data-role="fill" style="width:' + (m.hasSynced ? widthPct : '0') + '%; background:' + statusColor(frac) + ';"></div>' +
              '</div>' +
            '</div>';
          }).join('');

          return '<div class="q-section">' +
            '<div class="q-sec-head"><span class="q-sec-title">' + escapeHtml(g.name) + '</span></div>' +
            items +
          '</div>';
        }).join('');

        const dotClass = isAcctActive ? (isAcctLiveNow ? ' online live' : ' online') : '';
        const titleHtml = renamingMemberId === m.id
          ? '<input id="inlineRenameInput" class="inline-edit-input" value="' + escapeHtml(m.displayName) + '" maxlength="40" onclick="event.stopPropagation()" />' +
            '<button class="btn btn-sm btn-primary" onclick="submitInlineRename(\\'' + escapeHtml(m.id) + '\\')">Save</button>' +
            '<button class="btn btn-sm btn-ghost" onclick="cancelInlineRename(event)">Cancel</button>'
          : '<span class="status-dot' + dotClass + '"></span>' +
            '<span class="card-title">' + escapeHtml(m.displayName) + '</span>' +
            (m.isSelf ? '<span class="you-tag">(you)</span>' : '') +
            (showEmailTag ? '<span class="mono-tag">' + escapeHtml(displayEmailLabel) + '</span>' : '');

        const paceStr = m.burnRate && m.burnRate.paceNote ? m.burnRate.paceNote : 'Steady / idle';
        const creditsClass = displayCredits > 0 ? 'cr-active' : '';
        const isMenuOpen = openMenuMemberId === m.id;
        const animStyle = doEntrance ? (' style="animation-delay:' + (idx * 0.055).toFixed(2) + 's;"') : '';

        return '<div class="acct-card spotlight-box' + (doEntrance ? ' entrance' : '') + (isMenuOpen ? ' menu-open' : '') + (inHiddenTray ? ' dimmed' : '') + '"' + animStyle + '>' +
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
          cookTrailHtml +
          rotateNoteHtml +
          mismatchNoteHtml +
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
          const isAcctLiveNow = selectedAcct ? Boolean(selectedAcct.isLiveNow) : Boolean(m.isLiveNow);
          const isAcctNoSync = selectedAcct
            ? (selectedAcct.isNoSync !== undefined ? Boolean(selectedAcct.isNoSync) : selectedAcct.syncState !== 'active')
            : Boolean(m.isNoSync);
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
            return '<td class="tbl-bar-cell" data-bucket-synced="1" data-orig-sec="' + (origSec || 0) + '" data-orig-frac="' + fracRaw + '" data-auto-reset="0">' +
              '<div class="tbl-bar-row">' +
                '<div class="tbl-track"><div class="q-fill" data-role="fill" style="width:' + (eff * 100).toFixed(1) + '%;background:' + statusColor(eff) + ';"></div></div>' +
                '<span class="mono" data-role="pct" style="font-weight:600;width:36px;">' + pct + '%</span>' +
                '<span class="mono" data-role="reset" style="font-size:11px;color:var(--fg-subtle);">' + escapeHtml(dur) + '</span>' +
              '</div>' +
            '</td>';
          }

          let opText = '';
          const tblCheckOnly = Boolean(m.lastTouchWasCheckOnly);
          const tblUInfo = getUsable5hInfo(m, elapsedSec);
          const tblUsablePct = tblUInfo.usable5h >= 0 ? Math.round(tblUInfo.usable5h * 100) : 100;
          if (!m.hasSynced) {
            opText = '<span style="color:var(--fg-subtle);">Awaiting sync</span>';
          } else if (m.userCollision && activeUsers.length >= 2) {
            opText = '<span style="color:#fca5a5;">Collision: ' + escapeHtml(activeUsers.join(' & ')) + '</span>';
          } else if (isAcctActive) {
            opText = '<span style="color:var(--fg);">' + escapeHtml(activeUsers[0] || 'Active') + '</span> <span style="color:var(--fg-subtle);">· <span data-live-ago="' + (displayUsedAt || 0) + '">' + escapeHtml(formatAgoShort(displayUsedAt)) + '</span></span>';
          } else if (!isAcctNoSync) {
            const vLbl = tblCheckOnly ? 'Checked: ' : 'Idle: ';
            opText = '<span style="color:var(--fg-muted);">' + escapeHtml(lastUser && lastUser.name ? (vLbl + lastUser.name) : 'Idle') + '</span> <span style="color:var(--fg-subtle);">· <span data-live-ago="' + (displayUsedAt || 0) + '">' + escapeHtml(formatAgoShort(displayUsedAt)) + '</span></span>';
          } else {
            const vLbl = tblCheckOnly ? 'Checked: ' : (m.lastCook ? 'Cooked: ' : 'Last: ');
            opText = '<span style="color:var(--fg-muted);">' + escapeHtml(lastUser && lastUser.name ? (vLbl + lastUser.name) : 'Used') + '</span> <span class="nosync-badge" style="margin-left:4px;">No sync</span>';
          }

          const dotClass = isAcctActive ? (isAcctLiveNow ? ' online live' : ' online') : '';
          const tblCapTag = tblUInfo.isWeeklyCapped
            ? ('<span class="wkcap-badge' + (tblUsablePct <= 10 ? ' crit' : '') + '" title="Usable 5h headroom capped to ~' + tblUsablePct + '% by low Gemini Weekly">~' + tblUsablePct + '% cap</span>')
            : '';
          return '<tr>' +
            '<td>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span class="status-dot' + dotClass + '"></span>' +
                '<span style="font-weight:600;color:var(--fg);">' + escapeHtml(m.displayName) + '</span>' +
                (showEmailTag ? '<span class="mono-tag">' + escapeHtml(displayEmailLabel) + '</span>' : '') +
                tblCapTag +
              '</div>' +
            '</td>' +
            '<td>' + opText + '</td>' +
            '<td><span class="tier-tag ' + tierCls + '" onclick="cyclePlanBadge(event, \\'' + escapeHtml(m.id) + '\\', \\'' + escapeHtml(m.planOverride || '') + '\\')">' + escapeHtml(tierLabel) + '</span></td>' +
            miniBarCell(s.gemini5h, s.gemini5hResetSec) +
            miniBarCell(s.geminiWeekly, s.geminiWeeklyResetSec) +
            miniBarCell(s.claude5h, s.claude5hResetSec) +
            '<td class="spark-cell">' + renderTableSparkline(m, elapsedSec) + '</td>' +
            '<td class="mono" style="font-size:11.5px;color:var(--fg-muted);">' + escapeHtml(m.burnRate ? m.burnRate.paceNote : 'Idle') + '</td>' +
            '<td style="text-align:right;">' + buildOverflowMenu(m, inHiddenTray) + '</td>' +
          '</tr>';
        }).join('');

        return '<div class="table-wrap spotlight-box' + (doEntrance ? ' entrance' : '') + '">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>Account</th>' +
              '<th>Operator</th>' +
              '<th>Plan</th>' +
              '<th>Gemini 5h</th>' +
              '<th>Gemini Weekly</th>' +
              '<th>Claude / GPT 5h</th>' +
              '<th>24h Trend</th>' +
              '<th>Runway</th>' +
              '<th></th>' +
            '</tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>';
      }

      function renderSimpleCard(m, idx, inHiddenTray) {
        const allAccts = Array.isArray(m.accounts) ? m.accounts : [];
        const selectedAcct = allAccts[0] || null;
        const displayGroups = selectedAcct && selectedAcct.groups && selectedAcct.groups.length > 0
          ? selectedAcct.groups
          : ((m.groups && m.groups.length > 0) ? m.groups : defaultGroupsPlaceholder());
        const displayCredits = selectedAcct ? (selectedAcct.remainingCredits ?? 0) : (m.remainingCredits ?? 0);
        const isAcctActive = selectedAcct ? Boolean(selectedAcct.isActive) : Boolean(m.isOnline);
        const isAcctLiveNow = selectedAcct ? Boolean(selectedAcct.isLiveNow) : Boolean(m.isLiveNow);
        const isAcctNoSync = selectedAcct
          ? (selectedAcct.isNoSync !== undefined ? Boolean(selectedAcct.isNoSync) : selectedAcct.syncState !== 'active')
          : Boolean(m.isNoSync);
        const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
        const lastUser = m.lastUser || null;

        let whoSub = '';
        if (!m.hasSynced) {
          whoSub = '· Awaiting sync';
        } else if (m.userCollision && activeUsers.length >= 2) {
          whoSub = '· <span style="color:#f87171;">' + escapeHtml(activeUsers.join(' & ')) + '</span>';
        } else if (isAcctActive && activeUsers[0]) {
          whoSub = '· ' + escapeHtml(activeUsers[0]);
        } else if (isAcctNoSync) {
          whoSub = lastUser && lastUser.name ? ('· ' + escapeHtml(lastUser.name) + ' (no sync)') : '· No sync';
        } else if (lastUser && lastUser.name) {
          whoSub = '· ' + escapeHtml(lastUser.name);
        }

        const dotClass = isAcctActive ? (isAcctLiveNow ? ' online live' : ' online') : '';
        const headLeftHtml = renamingMemberId === m.id
          ? '<input id="inlineRenameInput" class="inline-edit-input" value="' + escapeHtml(m.displayName) + '" maxlength="40" onclick="event.stopPropagation()" />' +
            '<button class="btn btn-sm btn-primary" onclick="submitInlineRename(\\'' + escapeHtml(m.id) + '\\')">Save</button>' +
            '<button class="btn btn-sm btn-ghost" onclick="cancelInlineRename(event)">Cancel</button>'
          : '<span class="ag-s-dot' + dotClass + '"></span>' +
            '<span class="ag-s-acct' + (m.isSelf ? ' self' : '') + '">' + escapeHtml(m.displayName) + '</span>' +
            (whoSub ? ('<span class="ag-s-who">' + whoSub + '</span>') : '');

        const groupsHtml = !m.hasSynced
          ? '<div style="font-size:12px;color:#76767f;padding:4px 0;">Awaiting initial sync</div>'
          : displayGroups.map(g => {
              const ordered = orderBucketsWeeklyFirst(g.buckets || []);
              const rowsHtml = ordered.map(b => {
                const origReset = b.resets_in_seconds || 0;
                const remSec = Math.max(0, origReset - elapsedSec);
                const justResetLive = origReset > 0 && remSec === 0;
                const baseFrac = b.effective_remaining_fraction ?? b.remaining_fraction ?? 1;
                const frac = Math.max(0, Math.min(1, (b.was_auto_reset || justResetLive) ? 1 : baseFrac));
                const pct = Math.round(frac * 100);
                const showReset = remSec > 0 && pct < 100 && !b.was_auto_reset && !justResetLive;
                const dashOffset = (SIMPLE_RING_CIRC * (1 - frac)).toFixed(2);
                const ringCol = simpleRingColor(frac);

                return '<div class="ag-s-row" data-simple-synced="1" data-orig-sec="' + origReset + '" data-orig-frac="' + baseFrac + '" data-auto-reset="' + (b.was_auto_reset ? '1' : '0') + '">' +
                  '<div class="ag-s-left">' +
                    '<span class="ag-s-bname">' + escapeHtml(nativeBucketLabel(b.name, b.window)) + '</span>' +
                    '<span class="ag-s-reset" data-role="s-reset" style="' + (showReset ? '' : 'display:none;') + '">' +
                      (showReset ? escapeHtml('Resets in ' + formatShortDur(remSec)) : '') +
                    '</span>' +
                  '</div>' +
                  '<div class="ag-s-right">' +
                    '<span class="ag-s-pct" data-role="s-pct">' + pct + '% left</span>' +
                    '<svg class="ag-s-ring" viewBox="0 0 18 18" aria-hidden="true">' +
                      '<circle cx="9" cy="9" r="6.6" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="2.1" />' +
                      '<circle data-role="s-arc" cx="9" cy="9" r="6.6" fill="none" stroke="' + ringCol + '" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="41.47" stroke-dashoffset="' + dashOffset + '" transform="rotate(-90 9 9)" />' +
                    '</svg>' +
                  '</div>' +
                '</div>';
              }).join('');

              return '<div class="ag-s-group">' +
                '<div class="ag-s-gtitle">' + escapeHtml(nativeGroupTitle(g.name)) + '</div>' +
                rowsHtml +
              '</div>';
            }).join('');

        const creditsRowHtml = (m.hasSynced && displayCredits > 0)
          ? ('<div class="ag-s-group"><div class="ag-s-row"><div class="ag-s-left"><span class="ag-s-bname">AI Credits</span></div><div class="ag-s-right"><span class="ag-s-pct">' + displayCredits + ' left</span></div></div></div>')
          : '';

        const animStyle = doEntrance ? (' style="animation-delay:' + (idx * 0.045).toFixed(2) + 's;"') : '';
        return '<div class="ag-simple-card' + (doEntrance ? ' entrance' : '') + (inHiddenTray ? ' dimmed' : '') + '"' + animStyle + '>' +
          '<div class="ag-s-head">' +
            '<div class="ag-s-ident">' + headLeftHtml + '</div>' +
            buildOverflowMenu(m, inHiddenTray) +
          '</div>' +
          groupsHtml +
          creditsRowHtml +
        '</div>';
      }

      if (viewMode === 'analysis') {
        document.getElementById('accountsViewport').innerHTML = renderOperatorAnalysis(visibleMembers, elapsedSec, doEntrance);
        document.getElementById('hiddenGridWrap').innerHTML = '';
        window.updateSpotlightCoordinates();
        return;
      }

      if (viewMode === 'simple') {
        document.getElementById('accountsViewport').innerHTML =
          '<div class="simple-cards-grid">' + visibleMembers.map((m, idx) => renderSimpleCard(m, idx, false)).join('') + '</div>';
      } else if (viewMode === 'table') {
        document.getElementById('accountsViewport').innerHTML = renderTable(visibleMembers, false);
      } else {
        document.getElementById('accountsViewport').innerHTML =
          '<div class="cards-grid">' + visibleMembers.map((m, idx) => renderCard(m, idx, false)).join('') + '</div>';
      }

      if (hiddenMembers.length > 0) {
        document.getElementById('hiddenGridWrap').innerHTML =
          '<button class="hidden-drawer-btn" onclick="toggleHiddenCardsSection()">' +
            (showHiddenCards ? ('Hide ' + hiddenMembers.length + ' archived account' + (hiddenMembers.length === 1 ? '' : 's')) : ('Show ' + hiddenMembers.length + ' hidden account' + (hiddenMembers.length === 1 ? '' : 's'))) +
          '</button>' +
          (showHiddenCards
            ? (viewMode === 'simple'
                ? ('<div class="simple-cards-grid">' + hiddenMembers.map((m, idx) => renderSimpleCard(m, idx, true)).join('') + '</div>')
                : viewMode === 'table'
                ? renderTable(hiddenMembers, true)
                : ('<div class="cards-grid">' + hiddenMembers.map((m, idx) => renderCard(m, idx, true)).join('') + '</div>'))
            : '');
      } else {
        document.getElementById('hiddenGridWrap').innerHTML = '';
      }

      window.updateSpotlightCoordinates();
    }

    /* 2. Enterprise Observability Telemetry Plot Suite (Headroom · Squad Capacity · Burn Velocity + Sparklines) */
    const RANGE_MS_MAP = {
      '6h': 6 * 3600 * 1000,
      '24h': 24 * 3600 * 1000,
      '7d': 7 * 86400 * 1000,
      'all': 14 * 86400 * 1000
    };

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && pinnedRange) {
        clearPinnedRange();
      }
    });

    function clearPinnedRange() {
      if (!pinnedRange) return;
      pinnedRange = null;
      const rmEl = document.getElementById('rangeMeasureCard');
      if (rmEl) {
        rmEl.style.display = 'none';
        rmEl.classList.remove('pinned');
      }
      const pOv = document.getElementById('pinnedRangeOverlay');
      if (pOv) {
        pOv.innerHTML = '';
        pOv.style.display = 'none';
      }
    }

    function zoomToPinnedRange(ev) {
      if (ev) ev.stopPropagation();
      if (!pinnedRange) return;
      const t1 = pinnedRange.minT;
      const t2 = pinnedRange.maxT;
      pinnedRange = null;
      if (t2 - t1 >= 60000) {
        chartZoom = { minT: t1, maxT: t2 };
        if (viewMode === 'analysis') renderDashboard();
        renderChart();
      }
    }

    function setChartMode(mode) {
      chartMode = mode;
      pinnedRange = null;
      localStorage.setItem('agy_chart_mode', mode);
      if (mode !== 'headroom' && mode !== 'users' && chartMetric === 'cr') {
        chartMetric = 'g5';
        localStorage.setItem('agy_chart_metric', 'g5');
      }
      renderChart();
    }

    function setChartMetric(metric) {
      chartMetric = metric;
      pinnedRange = null;
      localStorage.setItem('agy_chart_metric', metric);
      if (viewMode === 'analysis') renderDashboard();
      renderChart();
    }

    function setChartRange(rk) {
      chartRangeKey = rk;
      chartZoom = null;
      pinnedRange = null;
      localStorage.setItem('agy_chart_range', rk);
      if (viewMode === 'analysis') renderDashboard();
      renderChart();
    }

    const METRIC_TUPLE_IDX = { g5: 4, gw: 5, c5: 6, cw: 7, cr: 8 };

    function computeOperatorSlice(windowFloorT, maxCutoffT, metricKey) {
      const ot = (roomData && roomData.operatorTelemetry) || { operators: [], accounts: [], models: [], roster: [], events: [] };
      const tIdx = METRIC_TUPLE_IDX[metricKey] || 4;
      const opNames = ot.operators || [];
      const acctNames = ot.accounts || [];
      const modNames = ot.models || [];
      const roster = ot.roster || [];
      const allEv = ot.events || [];

      const byOp = opNames.map((name, idx) => {
        const rInfo = roster[idx] || { name, isOnline: false, isLiveNow: false, currentAccounts: [], lastAccount: '', lastActiveAt: 0 };
        return {
          idx,
          id: 'op_' + idx,
          name,
          stroke: CHART_PALETTE[idx % CHART_PALETTE.length],
          isOnline: Boolean(rInfo.isOnline),
          isLiveNow: Boolean(rInfo.isLiveNow),
          currentAccounts: rInfo.currentAccounts || [],
          lastAccount: rInfo.lastAccount || '',
          lastActiveAt: rInfo.lastActiveAt || 0,
          totalPrimary: 0,
          totalG5: 0,
          totalGw: 0,
          totalCr: 0,
          burstCount: 0,
          byAcct: {},
          byModel: {},
          hourly24: new Array(24).fill(0),
          hourlyAccts: Array.from({ length: 24 }, () => new Set()),
          timelineEvents: []
        };
      });

      const squadHourly24 = new Array(24).fill(0);
      let squadTotalPrimary = 0;
      let earliestEventT = Infinity;

      for (let i = 0; i < allEv.length; i++) {
        const ev = allEv[i];
        const t = ev[0];
        if (t < windowFloorT || t > maxCutoffT) continue;
        const oIdx = ev[1];
        const aIdx = ev[2];
        const mIdx = ev[3];
        const val = Number(ev[tIdx] || 0);
        const g5 = Number(ev[4] || 0);
        const gw = Number(ev[5] || 0);
        const cr = Number(ev[8] || 0);

        const opObj = byOp[oIdx];
        if (!opObj) continue;
        if (t < earliestEventT) earliestEventT = t;

        const aName = acctNames[aIdx] || 'Account';
        const mName = modNames[mIdx] || 'Gemini';

        opObj.totalG5 += g5;
        opObj.totalGw += gw;
        opObj.totalCr += cr;

        if (val > 0) {
          opObj.totalPrimary += val;
          squadTotalPrimary += val;
          opObj.burstCount += 1;
          opObj.byAcct[aName] = (opObj.byAcct[aName] || 0) + val;
          opObj.byModel[mName] = (opObj.byModel[mName] || 0) + val;
          opObj.timelineEvents.push({ t, val, acct: aName, mod: mName });

          const hr = new Date(t).getHours();
          opObj.hourly24[hr] += val;
          opObj.hourlyAccts[hr].add(aName);
          squadHourly24[hr] += val;
        }
      }

      const sortedOps = [...byOp]
        .filter(o => o.totalPrimary > 0 || o.totalG5 > 0 || o.isOnline || o.lastActiveAt > 0)
        .sort((a, b) => (b.totalPrimary - a.totalPrimary) || (b.totalG5 - a.totalG5) || ((b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0)));

      return {
        ops: sortedOps,
        acctNames,
        squadHourly24,
        squadTotalPrimary,
        earliestEventT
      };
    }

    function computeSmartRotationAdvisor(visibleMembers, elapsedSec, slice, windowSpanMs) {
      const synced = visibleMembers.filter(m => m.hasSynced);
      if (synced.length === 0) return null;

      const lowThreshPct = Math.round(((roomData.room && roomData.room.lowThreshold) || 0.15) * 100);
      const candidates = synced.map((m, idx) => {
        const live = getMemberLiveMetric(m, 'g5', elapsedSec);
        const rawG5Pct = live.val !== null ? live.val : 0;
        const resetSec = live.resetSec || 0;
        const uInfo = getUsable5hInfo(m, elapsedSec);
        const g5Pct = uInfo.usable5h >= 0 ? Math.round(uInfo.usable5h * 1000) / 10 : rawG5Pct;
        const gwPct = uInfo.effGw !== null ? Math.round(uInfo.effGw * 1000) / 10 : 100;
        const isWeeklyCapped = Boolean(uInfo.isWeeklyCapped);
        const activeUsers = Array.isArray(m.activeUsers) ? m.activeUsers : [];
        const occupiedByOther = Boolean(m.isOnline && activeUsers.length > 0 && !m.isSelf);
        const tier = m.planOverride || (m.pool && m.pool.planTier !== 'Unknown' ? m.pool.planTier : '');
        const isExpiringBonus = !isWeeklyCapped && !occupiedByOther && g5Pct >= Math.max(18, lowThreshPct + 3) && resetSec > 0 && resetSec <= 4500;
        const isImminentReset = !isWeeklyCapped && rawG5Pct < 25 && resetSec > 0 && resetSec <= 2400;

        // Dispatch score: prioritize usable (Weekly-capped) headroom, free expiring 5h windows (<75m), and zero collision
        let score = g5Pct;
        if (isWeeklyCapped) score -= 45;
        if (isExpiringBonus) score += 55;
        if (occupiedByOther) score -= 32;
        if (m.userCollision) score -= 50;
        if (tier === 'Ultra') score += 4;
        score += Math.min(8, gwPct * 0.08); // subtle tie-breaker favoring healthier Weekly runway

        return {
          m,
          name: m.displayName,
          tier,
          g5Pct,
          rawG5Pct,
          gwPct,
          isWeeklyCapped,
          resetSec,
          activeUsers,
          occupiedByOther,
          isExpiringBonus,
          isImminentReset,
          score,
          color: CHART_PALETTE[idx % CHART_PALETTE.length]
        };
      });

      candidates.sort((a, b) => b.score - a.score);
      const best = candidates[0];
      const imminent = candidates.filter(c => c.m.id !== best.m.id && c.isImminentReset).sort((a, b) => a.resetSec - b.resetSec)[0] || null;
      const cappedList = candidates.filter(c => c.isWeeklyCapped);

      let reasonBadge = 'OPTIMAL POOL';
      let badgeCls = '';
      let subAdvice = '';
      if (best.isWeeklyCapped) {
        reasonBadge = 'WEEKLY CAPPED';
        badgeCls = 'amber';
        subAdvice = 'All pools are Weekly-constrained (' + Math.round(best.gwPct) + '% Weekly left -> ~' + Math.round(best.g5Pct) + '% usable 5h).';
      } else if (best.isExpiringBonus) {
        reasonBadge = 'EXPIRING BONUS';
        badgeCls = 'amber';
        subAdvice = Math.round(best.g5Pct) + '% free headroom resets to 100% in ' + formatShortDur(best.resetSec) + ' — burn before reset.';
      } else if (!best.occupiedByOther) {
        reasonBadge = 'COLLISION-FREE';
        badgeCls = '';
        const capSkipNote = cappedList.length > 0
          ? (' · Skipped wk-capped ' + cappedList.map(c => c.name + ' (' + Math.round(c.gwPct) + '% wk)').join(', '))
          : ' · Zero operator contention.';
        subAdvice = (best.resetSec > 0 ? ('Resets in ' + formatShortDur(best.resetSec)) : ('Full 5h ready (' + Math.round(best.gwPct) + '% wk)')) +
          (imminent ? (' · ' + imminent.name + ' resets in ' + formatShortDur(imminent.resetSec)) : capSkipNote);
      } else {
        reasonBadge = 'SHARED ACTIVE';
        badgeCls = 'sky';
        subAdvice = 'In use by ' + best.activeUsers.join(', ') +
          (imminent ? (' · ' + imminent.name + ' resets to 100% in ' + formatShortDur(imminent.resetSec)) : ' · Highest usable 5h pool.');
      }

      // Squad burn velocity & continuous runway diagnostics (using Weekly-capped usable capacity)
      const ps = roomData.poolSummary || {};
      const combinedCapPct = ps.deduplicatedUsableGemini5hTotalPct ?? ps.deduplicatedGemini5hTotalPct ?? Math.round(candidates.reduce((s, c) => s + c.g5Pct, 0));
      const activeHoursSpan = Math.max(0.5, Math.min(windowSpanMs, Date.now() - (Number.isFinite(slice.earliestEventT) ? slice.earliestEventT : (Date.now() - 3600000))) / 3600000);
      const squadVelHr = slice.squadTotalPrimary / activeHoursSpan;

      // Replenishment rate: each independent pool replenishes 100% every 5h = 20%/h per pool!
      const poolCount = Math.max(1, ps.distinctPoolCount || candidates.length);
      const sustainableVelHr = poolCount * 20;
      let runwayHeadline = 'Sustainable';
      let runwayBadge = 'SUSTAINABLE';
      let runwayCls = '';
      if (squadVelHr <= 0.2) {
        runwayHeadline = 'Idle / 100% Ready';
      } else if (squadVelHr <= sustainableVelHr * 0.92) {
        runwayHeadline = 'Continuous';
      } else {
        const netDrainHr = squadVelHr - sustainableVelHr * 0.5;
        const hrsLeft = combinedCapPct / Math.max(1, netDrainHr);
        runwayHeadline = '~' + hrsLeft.toFixed(1) + 'h Runway';
        runwayBadge = hrsLeft < 2.5 ? 'HIGH BURN' : 'ACTIVE PACE';
        runwayCls = hrsLeft < 2.5 ? 'amber' : 'sky';
      }
      const runwaySub = 'Squad burning ' + squadVelHr.toFixed(1) + '%/h vs ' + sustainableVelHr + '%/h 5h-pool recharge capacity.';

      // Top operator & dominant model
      const topOp = slice.ops[0] || null;
      const topShare = (topOp && slice.squadTotalPrimary > 0)
        ? Math.round((topOp.totalPrimary / slice.squadTotalPrimary) * 100)
        : 0;
      const modelTotals = {};
      slice.ops.forEach(o => {
        Object.entries(o.byModel).forEach(([mName, v]) => {
          modelTotals[mName] = (modelTotals[mName] || 0) + v;
        });
      });
      const topModelEntry = Object.entries(modelTotals).sort((a, b) => b[1] - a[1])[0];

      return {
        best,
        reasonBadge,
        badgeCls,
        subAdvice,
        runwayHeadline,
        runwayBadge,
        runwayCls,
        runwaySub,
        combinedCapPct,
        squadVelHr,
        topOp,
        topShare,
        topModel: topModelEntry ? topModelEntry[0] : 'Gemini 4 Carbon'
      };
    }

    function renderOperatorAnalysis(visibleMembers, elapsedSec, doEntrance) {
      const nowT = Date.now();
      const winMs = RANGE_MS_MAP[chartRangeKey] || RANGE_MS_MAP['24h'];
      const floorT = chartZoom ? chartZoom.minT : (nowT - winMs);
      const ceilT = chartZoom ? chartZoom.maxT : nowT;
      const metricKey = chartMetric || 'g5';
      const isCr = metricKey === 'cr';
      const unit = isCr ? ' cr' : '%';
      const metricNames = {
        g5: 'Gemini 5h',
        gw: 'Gemini Weekly',
        c5: 'Claude / GPT 5h',
        cw: 'Claude / GPT Weekly',
        cr: 'AI Credits'
      };

      const slice = computeOperatorSlice(floorT, ceilT, metricKey);
      const advisor = computeSmartRotationAdvisor(visibleMembers, elapsedSec, computeOperatorSlice(floorT, ceilT, 'g5'), ceilT - floorT);

      // Account color lookup matching cards
      const acctColorMap = {};
      visibleMembers.forEach((m, idx) => {
        acctColorMap[m.displayName] = CHART_PALETTE[idx % CHART_PALETTE.length];
      });

      let advisorHtml = '';
      if (advisor) {
        const leadHeadline = advisor.topOp && slice.squadTotalPrimary > 0
          ? (escapeHtml(advisor.topOp.name) + ' <span class="mono-accent" style="color:#7dd3fc;">' + advisor.topShare + '% share</span>')
          : (slice.ops.length + (slice.ops.length === 1 ? ' Operator' : ' Operators'));
        const leadSub = 'Total ' + (isCr ? Math.round(slice.squadTotalPrimary) + ' cr' : slice.squadTotalPrimary.toFixed(1) + '%') +
          ' ' + (metricNames[metricKey] || '5h') + ' consumed · Primary: ' + escapeHtml(advisor.topModel);

        advisorHtml = '<div class="advisor-grid">' +
          '<div class="adv-card spotlight-box' + (doEntrance ? ' entrance' : '') + '">' +
            '<div class="adv-kicker"><span>Recommended Next Account</span><span class="adv-badge ' + advisor.badgeCls + '">' + escapeHtml(advisor.reasonBadge) + '</span></div>' +
            '<div class="adv-headline"><span>' + escapeHtml(advisor.best.name) + '</span><span class="mono-accent">' + Math.round(advisor.best.g5Pct) + '% 5h</span></div>' +
            '<div class="adv-sub">' + escapeHtml(advisor.subAdvice) + '</div>' +
          '</div>' +
          '<div class="adv-card spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.04s;">' +
            '<div class="adv-kicker"><span>Squad Velocity & Runway</span><span class="adv-badge ' + advisor.runwayCls + '">' + escapeHtml(advisor.runwayBadge) + '</span></div>' +
            '<div class="adv-headline"><span>' + escapeHtml(advisor.runwayHeadline) + '</span><span class="mono-accent">' + advisor.combinedCapPct + '% pool</span></div>' +
            '<div class="adv-sub">' + escapeHtml(advisor.runwaySub) + '</div>' +
          '</div>' +
          '<div class="adv-card spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.08s;">' +
            '<div class="adv-kicker"><span>Operator Attribution (' + escapeHtml(chartRangeKey.toUpperCase()) + ')</span><span class="adv-badge sky">' + slice.ops.length + ' TRACKED</span></div>' +
            '<div class="adv-headline">' + leadHeadline + '</div>' +
            '<div class="adv-sub">' + leadSub + '</div>' +
          '</div>' +
        '</div>';
      }

      // Panel 2: Operator x Account & Model Attribution Matrix
      let matrixRowsHtml = '';
      if (slice.ops.length === 0) {
        matrixRowsHtml = '<div class="empty-state" style="padding:18px;">No operator burn recorded in this window yet.</div>';
      } else {
        const maxOpBurn = Math.max(0.1, ...slice.ops.map(o => o.totalPrimary));
        matrixRowsHtml = '<div class="op-list">' + slice.ops.map((op) => {
          const dotCls = op.isOnline ? (op.isLiveNow ? ' online live' : ' online') : '';
          const whereStr = op.isOnline && op.currentAccounts.length > 0
            ? ('Active on <b style="color:var(--fg-secondary);font-weight:500;">' + escapeHtml(op.currentAccounts.join(', ')) + '</b>')
            : (op.lastAccount ? ('Last on ' + escapeHtml(op.lastAccount) + (op.lastActiveAt ? (' · ' + escapeHtml(formatAgoShort(op.lastActiveAt))) : '')) : 'Idle');
          const sharePct = slice.squadTotalPrimary > 0 ? Math.round((op.totalPrimary / slice.squadTotalPrimary) * 100) : 0;
          const primaryStr = isCr ? (Math.round(op.totalPrimary) + ' cr') : (op.totalPrimary.toFixed(1) + '%');

          const acctEntries = Object.entries(op.byAcct).sort((a, b) => b[1] - a[1]);
          const scaleRatio = op.totalPrimary / maxOpBurn;
          const barSegs = acctEntries.length > 0
            ? acctEntries.map(([aName, aVal], aIdx) => {
                const segPct = (aVal / Math.max(0.01, op.totalPrimary)) * (scaleRatio * 100);
                const segCol = acctColorMap[aName] || CHART_PALETTE[(op.idx + aIdx) % CHART_PALETTE.length];
                return '<div class="op-stack-seg" style="width:' + Math.max(1.5, segPct).toFixed(1) + '%;background:' + segCol + ';" title="' + escapeHtml(aName + ': ' + (isCr ? Math.round(aVal) + ' cr' : aVal.toFixed(1) + '%')) + '"></div>';
              }).join('')
            : '<div class="op-stack-seg" style="width:2%;background:#27272a;"></div>';

          const acctChips = acctEntries.map(([aName, aVal], aIdx) => {
            const segCol = acctColorMap[aName] || CHART_PALETTE[(op.idx + aIdx) % CHART_PALETTE.length];
            const valFmt = isCr ? (Math.round(aVal) + ' cr') : (aVal.toFixed(1) + '%');
            return '<span class="op-chip"><span style="width:6px;height:6px;border-radius:50%;background:' + segCol + ';"></span>' + escapeHtml(aName) + ' <b>' + valFmt + '</b></span>';
          }).join('');

          const modelChips = Object.entries(op.byModel)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([mName, mVal]) => {
              const mShare = op.totalPrimary > 0 ? Math.round((mVal / op.totalPrimary) * 100) : 0;
              return '<span class="op-chip op-chip-muted">' + escapeHtml(mName) + ' · ' + mShare + '%</span>';
            }).join('');

          return '<div class="op-item">' +
            '<div class="op-top">' +
              '<div class="op-ident">' +
                '<span class="status-dot' + dotCls + '"></span>' +
                '<span class="op-title">' + escapeHtml(op.name) + '</span>' +
                '<span class="op-where">' + whereStr + '</span>' +
              '</div>' +
              '<div class="op-kpis">' +
                '<span>Burned <b>' + primaryStr + '</b></span>' +
                '<span>Share <b>' + sharePct + '%</b></span>' +
                (!isCr ? ('<span>Weekly <b>' + op.totalGw.toFixed(1) + '%</b></span>') : '') +
                '<span>Bursts <b>' + op.burstCount + '</b></span>' +
              '</div>' +
            '</div>' +
            '<div class="op-stack-track">' + barSegs + '</div>' +
            '<div class="op-breakdown-row">' +
              '<div class="op-chips">' + (acctChips || '<span style="color:var(--fg-subtle);">0% burned in window</span>') + '</div>' +
              '<div class="op-chips">' + modelChips + '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      }

      // Panel 3: Account Cook Ledger (Who Cooked Each Account across Current 7d Weekly Cycle?)
      const syncedAccts = visibleMembers
        .filter(m => m.hasSynced)
        .sort((a, b) => ((b.cookLedger && b.cookLedger.cycleUsedGwPct) || 0) - ((a.cookLedger && a.cookLedger.cycleUsedGwPct) || 0));

      let acctLedgerHtml = '';
      if (syncedAccts.length === 0) {
        acctLedgerHtml = '<div class="empty-state" style="padding:18px;">No synced accounts yet.</div>';
      } else {
        acctLedgerHtml = '<div class="op-list">' + syncedAccts.map((m) => {
          const cl = m.cookLedger || { cycleUsedGwPct: 0, untrackedGwPct: 0, rawPreSyncGwPct: 0, cooks: [] };
          const uInfo = getUsable5hInfo(m, elapsedSec);
          const usablePct = uInfo.usable5h >= 0 ? Math.round(uInfo.usable5h * 100) : 100;
          const remGwPct = uInfo.effGw !== null ? Math.round(uInfo.effGw * 100) : 100;
          const usedGw = cl.cycleUsedGwPct || 0;
          const cooks = Array.isArray(cl.cooks) ? cl.cooks : [];
          const untracked = cl.untrackedGwPct || 0;
          const dotCls = m.isOnline ? (m.isLiveNow ? ' online live' : ' online') : '';

          let statusNote = '';
          if (m.isOnline && m.activeUsers && m.activeUsers.length > 0) {
            statusNote = 'In use by <b style="color:var(--fg-secondary);font-weight:500;">' + escapeHtml(m.activeUsers.join(', ')) + '</b>';
          } else if (m.lastTouchWasCheckOnly && m.lastUser) {
            statusNote = 'Checked by ' + escapeHtml(m.lastUser.name) + ' (0% burned) · ' + escapeHtml(formatAgoShort(m.lastUser.at));
          } else if (m.lastCook) {
            statusNote = 'Last cooked by ' + escapeHtml(m.lastCook.name) + ' · ' + escapeHtml(formatAgoShort(m.lastCook.at));
          } else {
            statusNote = 'Idle';
          }

          const segs = [];
          cooks.forEach(c => {
            if (c.gwPct <= 0) return;
            const col = getOperatorColor(c.name);
            segs.push(
              '<div class="op-stack-seg" style="width:' + Math.min(100, Math.max(1.2, c.gwPct)).toFixed(1) + '%;background:' + col + ';" title="' + escapeHtml(c.name + ': ' + c.gwPct.toFixed(1) + '% Weekly' + (c.g5Pct > 0 ? (' / ' + c.g5Pct.toFixed(1) + '% 5h') : '')) + '"></div>'
            );
          });
          if (untracked >= 0.4) {
            segs.push(
              '<div class="op-stack-seg untracked" style="width:' + Math.min(100, Math.max(1.2, untracked)).toFixed(1) + '%;" title="' + escapeHtml('Pre-sync / Untracked: ' + untracked.toFixed(1) + '% Weekly burned before sync') + '"></div>'
            );
          }

          const chips = cooks.filter(c => c.gwPct >= 0.3 || c.g5Pct >= 0.5).map(c => {
            const col = getOperatorColor(c.name);
            const sub5h = c.g5Pct > 0 ? (' <span style="color:var(--fg-subtle);">(' + c.g5Pct.toFixed(1) + '% 5h)</span>') : '';
            const tagMark = c.taggedGwPct > 0 ? ' <span class="cook-tag-mark">tagged</span>' : '';
            return '<span class="op-chip"><span style="width:6px;height:6px;border-radius:50%;background:' + col + ';"></span>' +
              escapeHtml(c.name) + ' <b>' + c.gwPct.toFixed(1) + '% wk</b>' + sub5h + tagMark +
            '</span>';
          });
          if (untracked >= 0.4) {
            chips.push(
              '<button type="button" class="op-chip" style="cursor:pointer;border-style:dashed;border-color:#52525b;" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')" title="Click to tag who cooked this pre-sync Weekly quota">' +
                '<span class="cook-hatch-swatch"></span>Pre-sync / Untracked <b>' + untracked.toFixed(1) + '% wk</b> <span style="color:#7dd3fc;">· Tag</span>' +
              '</button>'
            );
          }
          if (chips.length === 0) {
            chips.push('<span style="color:var(--fg-subtle);">Untouched (100% Weekly intact)</span>');
          }

          const rightBtn = cl.rawPreSyncGwPct >= 0.5
            ? ('<button type="button" class="cook-tag-link" onclick="openPreSyncModal(event, \\'' + escapeHtml(m.id) + '\\')">' +
                (cl.preSyncCook ? ('Edit tag (' + escapeHtml(cl.preSyncCook) + ')') : 'Tag pre-sync cook') +
              '</button>')
            : '';

          return '<div class="op-item">' +
            '<div class="op-top">' +
              '<div class="op-ident">' +
                '<span class="status-dot' + dotCls + '"></span>' +
                '<span class="op-title">' + escapeHtml(m.displayName) + '</span>' +
                (uInfo.isWeeklyCapped ? ('<span class="wkcap-badge' + (usablePct <= 10 ? ' crit' : '') + '">WK CAP · ~' + usablePct + '% 5h</span>') : '') +
                '<span class="op-where">' + statusNote + '</span>' +
              '</div>' +
              '<div class="op-kpis">' +
                '<span>Cooked <b>' + usedGw.toFixed(1) + '% wk</b></span>' +
                '<span>Remaining <b style="color:' + statusColor(uInfo.effGw ?? 1) + ';">' + remGwPct + '% wk</b></span>' +
                '<span>Usable 5h <b>' + usablePct + '%</b></span>' +
              '</div>' +
            '</div>' +
            '<div class="op-stack-track">' + (segs.length > 0 ? segs.join('') : '') + '</div>' +
            '<div class="op-breakdown-row">' +
              '<div class="op-chips">' + chips.join('') + '</div>' +
              '<div>' + rightBtn + '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      }

      // Panel 4: Recent Cook & Handoff Log (Coalesced Coding Sessions + 0%-Burn Check-ins)
      const ot = (roomData && roomData.operatorTelemetry) || { operators: [], accounts: [], models: [], events: [], checkIns: [] };
      const allEv = ot.events || [];
      const SESSION_GAP_MS = 45 * 60 * 1000;
      const openByAcct = new Map();
      const closedSessions = [];

      for (let i = 0; i < allEv.length; i++) {
        const ev = allEv[i];
        const t = ev[0];
        if (t < floorT || t > ceilT) continue;
        const opName = ot.operators[ev[1]] || 'Operator';
        const acctName = ot.accounts[ev[2]] || 'Account';
        const modName = ot.models[ev[3]] || 'Gemini';
        if (modName === 'Pre-sync (Tagged)') continue;
        const g5 = Number(ev[4] || 0);
        const gw = Number(ev[5] || 0);
        const c5 = Number(ev[6] || 0);
        const cw = Number(ev[7] || 0);
        const cr = Number(ev[8] || 0);
        if (g5 <= 0 && gw <= 0 && c5 <= 0 && cw <= 0 && cr <= 0) continue;

        const curOpen = openByAcct.get(acctName);
        if (curOpen && curOpen.operator === opName && (t - curOpen.endAt) <= SESSION_GAP_MS) {
          curOpen.endAt = t;
          curOpen.g5 += g5;
          curOpen.gw += gw;
          curOpen.c5 += c5;
          curOpen.cw += cw;
          curOpen.cr += cr;
          curOpen.bursts += 1;
          curOpen.model = modName || curOpen.model;
        } else {
          if (curOpen) closedSessions.push(curOpen);
          const nextSess = {
            kind: 'cook',
            operator: opName,
            account: acctName,
            model: modName,
            startAt: t,
            endAt: t,
            g5,
            gw,
            c5,
            cw,
            cr,
            bursts: 1
          };
          openByAcct.set(acctName, nextSess);
        }
      }
      openByAcct.forEach(s => closedSessions.push(s));

      (ot.checkIns || []).forEach(ci => {
        if (!ci || !ci.t || ci.t < floorT || ci.t > ceilT) return;
        closedSessions.push({
          kind: 'checkin',
          operator: ci.operator,
          account: ci.account,
          startAt: ci.t,
          endAt: ci.t,
          preSyncGwPct: ci.preSyncGwPct || 0,
          preSyncCook: ci.preSyncCook || ''
        });
      });

      closedSessions.sort((a, b) => b.endAt - a.endAt);

      const padClock = (n) => (n < 10 ? '0' + n : '' + n);
      function formatSessionTime(sAt, eAt) {
        const dEnd = new Date(eAt);
        const hhmmEnd = padClock(dEnd.getHours()) + ':' + padClock(dEnd.getMinutes());
        const ageSec = Math.max(0, Math.floor((nowT - eAt) / 1000));
        const isToday = new Date(nowT).toDateString() === dEnd.toDateString();
        const dayPrefix = isToday ? '' : ((dEnd.getMonth() + 1) + '/' + dEnd.getDate() + ' ');
        if (eAt - sAt < 90 * 1000) {
          return dayPrefix + hhmmEnd + ' · ' + formatAgoShort(eAt);
        }
        const dStart = new Date(sAt);
        const hhmmStart = padClock(dStart.getHours()) + ':' + padClock(dStart.getMinutes());
        const durMin = Math.max(1, Math.round((eAt - sAt) / 60000));
        const durStr = durMin >= 60 ? (Math.floor(durMin / 60) + 'h ' + (durMin % 60) + 'm') : (durMin + 'm');
        return dayPrefix + hhmmStart + '–' + hhmmEnd + ' (' + durStr + ')' + (ageSec < 900 ? ' · LIVE' : '');
      }

      let cookFeedHtml = '';
      if (closedSessions.length === 0) {
        cookFeedHtml = '<div class="empty-state" style="padding:18px;">No cook sessions or check-ins in this window. Switch Window above to <code>7d</code> or <code>All</code> to inspect older sessions.</div>';
      } else {
        cookFeedHtml = '<div class="cook-feed">' + closedSessions.slice(0, 28).map(sess => {
          const col = getOperatorColor(sess.operator);
          const isLiveSess = sess.kind === 'cook' && (nowT - sess.endAt) < 15 * 60 * 1000;
          const timeLabel = formatSessionTime(sess.startAt, sess.endAt);

          if (sess.kind === 'checkin') {
            const preInfo = sess.preSyncGwPct >= 1
              ? ('arrived with ' + sess.preSyncGwPct.toFixed(1) + '% wk pre-cooked' + (sess.preSyncCook ? (' · tagged ' + sess.preSyncCook) : ''))
              : '0% quota moved';
            return '<div class="cook-row">' +
              '<div class="cook-time">' +
                '<span class="status-dot"></span>' +
                '<span>' + escapeHtml(timeLabel) + '</span>' +
              '</div>' +
              '<div class="cook-main">' +
                '<span class="cook-dot" style="background:' + col + ';"></span>' +
                '<b>' + escapeHtml(sess.operator) + '</b>' +
                '<span>checked</span>' +
                '<span class="cook-acct-tag">' + escapeHtml(sess.account) + '</span>' +
                '<span style="font-size:11px;color:var(--fg-subtle);">(' + escapeHtml(preInfo) + ')</span>' +
              '</div>' +
              '<div class="cook-deltas">' +
                '<span style="color:var(--fg-subtle);">0.0% burned</span>' +
              '</div>' +
            '</div>';
          }

          const dParts = [];
          if (sess.g5 > 0) dParts.push('<span class="cook-delta-5h">-' + sess.g5.toFixed(1) + '% 5h</span>');
          if (sess.gw > 0) dParts.push('<span>-' + sess.gw.toFixed(1) + '% wk</span>');
          if (sess.c5 > 0 || sess.cw > 0) dParts.push('<span>-' + Math.max(sess.c5, sess.cw).toFixed(1) + '% 3P</span>');
          if (sess.cr > 0) dParts.push('<span>-' + sess.cr + ' cr</span>');
          dParts.push('<span style="color:var(--fg-subtle);">' + sess.bursts + (sess.bursts === 1 ? ' burst' : ' bursts') + '</span>');

          return '<div class="cook-row">' +
            '<div class="cook-time">' +
              '<span class="status-dot' + (isLiveSess ? ' online live' : '') + '"></span>' +
              '<span>' + escapeHtml(timeLabel) + '</span>' +
            '</div>' +
            '<div class="cook-main">' +
              '<span class="cook-dot" style="background:' + col + ';"></span>' +
              '<b>' + escapeHtml(sess.operator) + '</b>' +
              '<span>cooked</span>' +
              '<span class="cook-acct-tag">' + escapeHtml(sess.account) + '</span>' +
              (sess.model ? ('<span class="model-tag">' + escapeHtml(sess.model) + '</span>') : '') +
            '</div>' +
            '<div class="cook-deltas">' + dParts.join(' · ') + '</div>' +
          '</div>';
        }).join('') + '</div>';
      }

      // Panel 5: 24-Hour Local Clock Squad Coding Activity Heatmap
      const maxHrVal = Math.max(0.5, ...slice.squadHourly24);
      let peakHr = -1, peakVal = 0;
      slice.squadHourly24.forEach((v, h) => {
        if (v > peakVal) { peakVal = v; peakHr = h; }
      });
      const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
      const peakStr = peakHr >= 0
        ? ('Peak Hour: ' + pad2(peakHr) + ':00–' + pad2((peakHr + 1) % 24) + ':00 (' + (isCr ? Math.round(peakVal) + ' cr' : peakVal.toFixed(1) + '%') + ')')
        : 'Awaiting burn events';

      function buildHeatmapCells(arr, maxRef, whoLabel, acctSets) {
        return arr.map((v, hr) => {
          const norm = v <= 0 ? 0 : Math.min(1, v / Math.max(0.5, maxRef));
          const bg = v <= 0
            ? '#131317'
            : ('rgba(16, 185, 129, ' + (0.16 + norm * 0.78).toFixed(2) + ')');
          const acctsNote = acctSets && acctSets[hr] && acctSets[hr].size > 0
            ? (' via ' + Array.from(acctSets[hr]).join(', '))
            : '';
          const tip = pad2(hr) + ':00–' + pad2((hr + 1) % 24) + ':00 · ' + whoLabel + ': ' +
            (isCr ? Math.round(v) + ' cr' : v.toFixed(1) + '%') + acctsNote;
          return '<div class="hm-cell" style="background:' + bg + ';" title="' + escapeHtml(tip) + '"></div>';
        }).join('');
      }

      const hourHeaderCells = Array.from({ length: 24 }, (_, hr) =>
        '<div class="hm-hour-lbl">' + (hr % 2 === 0 ? pad2(hr) : '') + '</div>'
      ).join('');

      const heatmapHtml = '<div class="hm-scroll">' +
        '<div class="hm-table">' +
          '<div class="hm-row">' +
            '<div class="hm-label total">Squad Total</div>' +
            buildHeatmapCells(slice.squadHourly24, maxHrVal, 'Squad Total', null) +
          '</div>' +
          slice.ops.map(op => {
            const opMax = Math.max(maxHrVal * 0.65, ...op.hourly24, 0.5);
            return '<div class="hm-row">' +
              '<div class="hm-label">' + escapeHtml(op.name) + '</div>' +
              buildHeatmapCells(op.hourly24, opMax, op.name, op.hourlyAccts) +
            '</div>';
          }).join('') +
          '<div class="hm-row">' +
            '<div></div>' +
            hourHeaderCells +
          '</div>' +
        '</div>' +
      '</div>';

      return '<div class="analysis-stack">' +
        advisorHtml +
        '<div class="ana-panel spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.1s;">' +
          '<div class="ana-head">' +
            '<div>' +
              '<div class="ana-title">Account Cook Ledger (Who Cooked Each Account?)</div>' +
              '<div class="ana-sub">Current 7-day Weekly cycle consumption broken down by tracked operators + pre-sync / untracked burn</div>' +
            '</div>' +
            '<span class="mono" style="font-size:11px;color:var(--fg-muted);">' + syncedAccts.length + ' synced pools</span>' +
          '</div>' +
          acctLedgerHtml +
        '</div>' +
        '<div class="ana-panel spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.12s;">' +
          '<div class="ana-head">' +
            '<div>' +
              '<div class="ana-title">Operator × Account & Model Attribution</div>' +
              '<div class="ana-sub">Cross-account ' + escapeHtml(metricNames[metricKey] || 'Gemini 5h') + ' consumption attributed per person across account switches</div>' +
            '</div>' +
            '<span class="mono" style="font-size:11px;color:var(--fg-muted);">Total: <b style="color:var(--fg);">' + (isCr ? Math.round(slice.squadTotalPrimary) + ' cr' : slice.squadTotalPrimary.toFixed(1) + '%') + '</b></span>' +
          '</div>' +
          matrixRowsHtml +
        '</div>' +
        '<div class="ana-panel spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.14s;">' +
          '<div class="ana-head">' +
            '<div>' +
              '<div class="ana-title">Recent Cook & Handoff Log</div>' +
              '<div class="ana-sub">Chronological coding sessions and 0%-burn account check-ins within the selected ' + escapeHtml(chartRangeKey.toUpperCase()) + ' window</div>' +
            '</div>' +
            '<span class="mono" style="font-size:11px;color:var(--fg-muted);">' + closedSessions.length + (closedSessions.length === 1 ? ' session' : ' sessions') + '</span>' +
          '</div>' +
          cookFeedHtml +
        '</div>' +
        '<div class="ana-panel spotlight-box' + (doEntrance ? ' entrance' : '') + '" style="animation-delay:0.16s;">' +
          '<div class="ana-head">' +
            '<div>' +
              '<div class="ana-title">24-Hour Coding Activity Rhythm (Local Time)</div>' +
              '<div class="ana-sub">Hourly burn intensity distribution across local clock hours (00:00 – 23:00)</div>' +
            '</div>' +
            '<span class="mono" style="font-size:11px;color:#6ee7b7;">' + escapeHtml(peakStr) + '</span>' +
          '</div>' +
          heatmapHtml +
        '</div>' +
      '</div>';
    }

    function toggleChartForecast() {
      chartForecastOn = !chartForecastOn;
      localStorage.setItem('agy_chart_forecast', chartForecastOn ? '1' : '0');
      renderChart();
    }

    function resetChartZoom() {
      chartZoom = null;
      pinnedRange = null;
      if (viewMode === 'analysis') renderDashboard();
      renderChart();
    }

    function toggleLegendSeries(ev, id, allIds) {
      if (ev && (ev.altKey || ev.metaKey)) {
        soloLegendSeries(id, allIds);
        return;
      }
      if (hiddenChartIds.has(id)) {
        hiddenChartIds.delete(id);
      } else {
        const visibleCount = allIds.filter(x => !hiddenChartIds.has(x)).length;
        if (visibleCount <= 1) {
          hiddenChartIds.clear();
        } else {
          hiddenChartIds.add(id);
        }
      }
      renderChart();
    }

    function soloLegendSeries(id, allIds) {
      const onlyThisVisible = !hiddenChartIds.has(id) && allIds.filter(x => !hiddenChartIds.has(x)).length === 1;
      hiddenChartIds.clear();
      if (!onlyThisVisible) {
        allIds.forEach(x => { if (x !== id) hiddenChartIds.add(x); });
      }
      renderChart();
    }

    function setChartHoverSeries(id) {
      hoveredSeriesId = id || '';
      const groups = document.querySelectorAll('#telemetrySvg [data-series-id]');
      groups.forEach((g) => {
        const gid = g.getAttribute('data-series-id');
        const areaEl = g.querySelector('[data-series-area="1"]');
        if (!hoveredSeriesId) {
          g.style.opacity = '1';
          if (areaEl && areaEl.getAttribute('data-default-hide') === '1') {
            areaEl.style.opacity = '0';
          }
        } else {
          const isMatch = gid === hoveredSeriesId;
          g.style.opacity = isMatch ? '1' : '0.16';
          if (areaEl && areaEl.getAttribute('data-default-hide') === '1') {
            areaEl.style.opacity = isMatch ? '1' : '0';
          }
        }
      });
    }

    function getMemberLiveMetric(m, metric, elapsedSec) {
      if (!m || !m.hasSynced) return { val: null, resetSec: 0, resetAtMs: 0, windowMs: 5 * 3600 * 1000 };
      const sel = (m.accounts && m.accounts[0]) || null;
      const s = sel ? (sel.summary || m.summary || {}) : (m.summary || {});
      const groups = (sel && sel.groups && sel.groups.length ? sel.groups : m.groups) || [];
      if (metric === 'cr') {
        const cr = sel ? (sel.remainingCredits ?? m.remainingCredits ?? 0) : (m.remainingCredits ?? 0);
        return { val: cr, resetSec: 0, resetAtMs: 0, windowMs: 0 };
      }
      const map = {
        g5: { f: s.gemini5h, r: s.gemini5hResetSec, bid: 'gemini-5h', win: '5h', winMs: 5 * 3600 * 1000 },
        gw: { f: s.geminiWeekly, r: s.geminiWeeklyResetSec, bid: 'gemini-weekly', win: 'weekly', winMs: 7 * 86400 * 1000 },
        c5: { f: s.claude5h, r: s.claude5hResetSec, bid: '3p-5h', win: '5h', winMs: 5 * 3600 * 1000 },
        cw: { f: s.claudeWeekly, r: s.claudeWeeklyResetSec, bid: '3p-weekly', win: 'weekly', winMs: 7 * 86400 * 1000 }
      };
      const entry = map[metric];
      if (!entry || entry.f === null || entry.f === undefined) {
        return { val: null, resetSec: 0, resetAtMs: 0, windowMs: 5 * 3600 * 1000 };
      }

      let resetAtMs = 0;
      for (let gi = 0; gi < groups.length; gi++) {
        const g = groups[gi];
        const gName = String(g.name || '').toLowerCase();
        const buckets = g.buckets || [];
        for (let bi = 0; bi < buckets.length; bi++) {
          const b = buckets[bi];
          const matchBucket =
            b.id === entry.bid ||
            (entry.bid.startsWith('gemini') && gName.includes('gemini') && b.window === entry.win) ||
            (entry.bid.startsWith('3p') && (gName.includes('claude') || gName.includes('gpt')) && b.window === entry.win);
          if (matchBucket) {
            const parsedMs = Date.parse(b.reset_time || '');
            if (!isNaN(parsedMs) && parsedMs > 86400000) resetAtMs = parsedMs;
            break;
          }
        }
        if (resetAtMs > 0) break;
      }

      const origR = entry.r || 0;
      const remR = Math.max(0, origR - elapsedSec);
      const justReset = origR > 0 && remR === 0;
      return {
        val: justReset ? 100 : Math.max(0, Math.min(100, entry.f * 100)),
        resetSec: remR,
        resetAtMs,
        windowMs: entry.winMs
      };
    }

    /* Synthesize physics-accurate telemetry nodes: exact reset_time jumps, <=windowMs idle recovery to 100%, smooth active burn */
    function synthesizeTelemetryNodes(rawPts, minT, maxT, nowT, liveVal, isCredits, opts) {
      const windowMs = (opts && opts.windowMs) || (5 * 3600 * 1000);
      const resetAtMs = (opts && opts.resetAtMs) || 0;
      if (!rawPts || rawPts.length === 0) {
        if (liveVal !== null && liveVal !== undefined && nowT >= minT) {
          return { nodes: [{ t: Math.max(minT, nowT - 60000), val: liveVal }, { t: Math.min(maxT, nowT), val: liveVal }], resets: [] };
        }
        return { nodes: [], resets: [] };
      }
      const sorted = [...rawPts].sort((a, b) => a.t - b.t);
      const fullNodes = [];
      const resets = [];

      fullNodes.push({ t: sorted[0].t, val: sorted[0].val });

      for (let i = 0; i < sorted.length - 1; i++) {
        const A = sorted[i];
        const B = sorted[i + 1];
        const dt = B.t - A.t;
        if (dt <= 0) continue;
        const dv = B.val - A.val;

        if (!isCredits && dt > windowMs && A.val < 99.5) {
          // Account was idle longer than a full quota window (e.g. >5h overnight):
          // Previous window finished resetting to 100% within <= windowMs of A.t, then held 100% until new session started
          const estResetT = A.t + windowMs;
          fullNodes.push({ t: Math.max(A.t + 1, estResetT - 500), val: A.val, stepHold: true });
          fullNodes.push({ t: estResetT, val: 100, isReset: true });
          resets.push({ t: estResetT, val: 100, fromVal: A.val });

          if (B.val < 99.6) {
            const exactNewStart =
              (resetAtMs > B.t && (resetAtMs - windowMs) > estResetT && (resetAtMs - windowMs) < B.t)
                ? (resetAtMs - windowMs)
                : Math.max(estResetT + 1000, B.t - Math.min(20 * 60 * 1000, (B.t - estResetT) * 0.25));
            fullNodes.push({ t: exactNewStart, val: 100 });
          }
          fullNodes.push({ t: B.t, val: B.val });
        } else if (!isCredits && dv >= 2.5) {
          // In-session quota window reset jump: hold flat at A.val until reset moment, then step vertically
          const preT = Math.max(A.t + 1, B.t - 500);
          fullNodes.push({ t: preT, val: A.val, stepHold: true });
          fullNodes.push({ t: B.t, val: B.val, isReset: true });
          resets.push({ t: B.t, val: B.val, fromVal: A.val });
        } else if (dt > 40 * 60 * 1000 && Math.abs(dv) > 0.35) {
          // Idle period > 40m before active prompting resumed: hold flat until 14m before B.t
          const holdEnd = Math.max(A.t + 1000, B.t - 14 * 60 * 1000);
          fullNodes.push({ t: holdEnd, val: A.val });
          fullNodes.push({ t: B.t, val: B.val });
        } else {
          fullNodes.push({ t: B.t, val: B.val });
        }
      }

      const last = fullNodes[fullNodes.length - 1];
      const liveEndT = Math.min(nowT, maxT);
      if (liveVal !== null && liveVal !== undefined && liveEndT > last.t + 3000) {
        const dvLive = liveVal - last.val;
        if (!isCredits && dvLive >= 2.5) {
          // Place auto-reset at real bucket reset_time (or <= windowMs after last burn), NEVER dragged forward to NOW
          const actualResetT =
            (resetAtMs > last.t && resetAtMs <= liveEndT)
              ? resetAtMs
              : Math.min(liveEndT, last.t + windowMs);
          const preT = Math.max(last.t + 1, actualResetT - 500);
          fullNodes.push({ t: preT, val: last.val, stepHold: true });
          fullNodes.push({ t: actualResetT, val: liveVal, isReset: true });
          resets.push({ t: actualResetT, val: liveVal, fromVal: last.val });
          if (liveEndT > actualResetT + 1000) {
            fullNodes.push({ t: liveEndT, val: liveVal });
          }
        } else if (!isCredits && (liveEndT - last.t) > windowMs && last.val < 99.5 && liveVal >= 99.5) {
          const actualResetT =
            (resetAtMs > last.t && resetAtMs <= liveEndT)
              ? resetAtMs
              : Math.min(liveEndT, last.t + windowMs);
          fullNodes.push({ t: Math.max(last.t + 1, actualResetT - 500), val: last.val, stepHold: true });
          fullNodes.push({ t: actualResetT, val: 100, isReset: true });
          if (liveEndT > actualResetT + 1000) {
            fullNodes.push({ t: liveEndT, val: liveVal });
          }
        } else if (liveEndT - last.t > 25 * 60 * 1000 && Math.abs(dvLive) > 0.35) {
          fullNodes.push({ t: Math.max(last.t + 1000, liveEndT - 8 * 60 * 1000), val: last.val });
          fullNodes.push({ t: liveEndT, val: liveVal });
        } else {
          fullNodes.push({ t: liveEndT, val: liveVal });
        }
      }

      // Clip cleanly to [minT, Math.min(nowT, maxT)] so curve starts smoothly at left boundary if prior history exists
      const clipped = [];
      for (let i = 0; i < fullNodes.length; i++) {
        const cur = fullNodes[i];
        const nxt = fullNodes[i + 1];
        if (cur.t < minT && nxt && nxt.t >= minT) {
          const ratio = (minT - cur.t) / Math.max(1, nxt.t - cur.t);
          const interpV = nxt.isReset ? cur.val : (cur.val + (nxt.val - cur.val) * ratio);
          clipped.push({ t: minT, val: interpV });
        } else if (cur.t >= minT && cur.t <= maxT) {
          clipped.push(cur);
        } else if (cur.t <= maxT && nxt && nxt.t > maxT) {
          const ratio = (maxT - cur.t) / Math.max(1, nxt.t - cur.t);
          const interpV = nxt.isReset ? cur.val : (cur.val + (nxt.val - cur.val) * ratio);
          clipped.push(cur);
          clipped.push({ t: maxT, val: interpV });
          break;
        }
      }

      return {
        nodes: clipped,
        resets: resets.filter(r => r.t >= minT && r.t <= maxT)
      };
    }

    /* Fritsch-Carlson Monotone Cubic Hermite Spline -> SVG Path + Exact Sub-Pixel Evaluator */
    function buildMonotoneSpline(nodes, toX, toY, minVal, maxVal) {
      if (!nodes || nodes.length === 0) return null;
      const pts = nodes.map(n => ({
        t: n.t,
        val: Math.max(minVal, Math.min(maxVal, n.val)),
        x: toX(n.t),
        y: toY(Math.max(minVal, Math.min(maxVal, n.val))),
        isReset: Boolean(n.isReset)
      }));

      if (pts.length === 1) {
        return {
          pts,
          lineD: 'M ' + pts[0].x.toFixed(2) + ' ' + pts[0].y.toFixed(2),
          areaD: '',
          evalAt: () => pts[0].val
        };
      }

      const n = pts.length;
      const dx = new Array(n - 1);
      const dy = new Array(n - 1);
      const sec = new Array(n - 1);
      const isStep = new Array(n - 1);

      for (let i = 0; i < n - 1; i++) {
        dx[i] = pts[i + 1].t - pts[i].t;
        dy[i] = pts[i + 1].val - pts[i].val;
        isStep[i] = pts[i + 1].isReset || dx[i] <= 1200 || Math.abs(pts[i + 1].x - pts[i].x) < 0.45;
        sec[i] = isStep[i] ? 0 : (dy[i] / Math.max(1, dx[i]));
      }

      const tangents = new Array(n).fill(0);
      tangents[0] = isStep[0] ? 0 : sec[0];
      tangents[n - 1] = isStep[n - 2] ? 0 : sec[n - 2];

      for (let i = 1; i < n - 1; i++) {
        if (isStep[i - 1] || isStep[i] || sec[i - 1] * sec[i] <= 0) {
          tangents[i] = 0;
        } else {
          tangents[i] = (sec[i - 1] + sec[i]) * 0.5;
        }
      }

      for (let i = 0; i < n - 1; i++) {
        if (isStep[i] || sec[i] === 0) {
          tangents[i] = 0;
          tangents[i + 1] = 0;
        } else {
          const a = tangents[i] / sec[i];
          const b = tangents[i + 1] / sec[i];
          const h = Math.hypot(a, b);
          if (h > 3) {
            const tau = 3 / h;
            tangents[i] = tau * a * sec[i];
            tangents[i + 1] = tau * b * sec[i];
          }
        }
      }

      // Convert t-domain Hermite tangents (dVal/dt) into SVG screen-space Bezier control points
      const scaleX = (pts[n - 1].x - pts[0].x) / Math.max(1, pts[n - 1].t - pts[0].t);
      const scaleY = (toY(maxVal) - toY(minVal)) / Math.max(1e-6, maxVal - minVal);

      let d = 'M ' + pts[0].x.toFixed(2) + ' ' + pts[0].y.toFixed(2);
      for (let i = 0; i < n - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        if (isStep[i]) {
          d += ' L ' + p1.x.toFixed(2) + ' ' + p0.y.toFixed(2) + ' L ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2);
        } else {
          const dtSeg = dx[i];
          const m0Screen = (scaleX !== 0) ? (tangents[i] * scaleY / scaleX) : 0;
          const m1Screen = (scaleX !== 0) ? (tangents[i + 1] * scaleY / scaleX) : 0;
          const dxScreen = p1.x - p0.x;
          const cp1x = p0.x + dxScreen / 3;
          const cp1y = p0.y + (m0Screen * dxScreen) / 3;
          const cp2x = p1.x - dxScreen / 3;
          const cp2y = p1.y - (m1Screen * dxScreen) / 3;
          if (dtSeg > 0 && Number.isFinite(cp1y) && Number.isFinite(cp2y)) {
            d += ' C ' + cp1x.toFixed(2) + ' ' + cp1y.toFixed(2) + ', ' + cp2x.toFixed(2) + ' ' + cp2y.toFixed(2) + ', ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2);
          } else {
            d += ' L ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2);
          }
        }
      }

      const baseY = toY(minVal).toFixed(2);
      const areaD = d + ' L ' + pts[n - 1].x.toFixed(2) + ' ' + baseY + ' L ' + pts[0].x.toFixed(2) + ' ' + baseY + ' Z';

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
        if (isStep[idx]) return t < pts[idx + 1].t ? pts[idx].val : pts[idx + 1].val;
        const h = Math.max(1, dx[idx]);
        const s = Math.max(0, Math.min(1, (t - pts[idx].t) / h));
        const s2 = s * s, s3 = s2 * s;
        const h00 = 2 * s3 - 3 * s2 + 1;
        const h10 = s3 - 2 * s2 + s;
        const h01 = -2 * s3 + 3 * s2;
        const h11 = s3 - s2;
        const v = h00 * pts[idx].val + h10 * h * tangents[idx] + h01 * pts[idx + 1].val + h11 * h * tangents[idx + 1];
        return Math.max(minVal, Math.min(maxVal, v));
      }

      return { pts, lineD: d, areaD, evalAt };
    }

    function computeNiceTimeTicks(minT, maxT, targetCount) {
      const span = Math.max(60000, maxT - minT);
      const steps = [
        5 * 60000, 10 * 60000, 15 * 60000, 30 * 60000,
        3600000, 2 * 3600000, 3 * 3600000, 4 * 3600000, 6 * 3600000, 12 * 3600000,
        86400000, 2 * 86400000
      ];
      let step = steps[steps.length - 1];
      for (let i = 0; i < steps.length; i++) {
        if (span / steps[i] <= targetCount) {
          step = steps[i];
          break;
        }
      }
      const d0 = new Date(minT);
      let first;
      if (step >= 86400000) {
        d0.setHours(0, 0, 0, 0);
        first = d0.getTime();
      } else if (step >= 3600000) {
        d0.setMinutes(0, 0, 0);
        const hStep = step / 3600000;
        d0.setHours(Math.floor(d0.getHours() / hStep) * hStep);
        first = d0.getTime();
      } else {
        first = Math.floor(minT / step) * step;
      }

      const ticks = [];
      for (let t = first; t <= maxT; t += step) {
        if (t < minT + span * 0.03 || t > maxT - span * 0.03) continue;
        const dt = new Date(t);
        const isMidnight = dt.getHours() === 0 && dt.getMinutes() === 0;
        let label = '';
        if (span > 42 * 3600000) {
          label = step >= 86400000 || isMidnight
            ? dt.toLocaleDateString([], { month: 'short', day: 'numeric' })
            : dt.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        } else {
          label = isMidnight
            ? dt.toLocaleDateString([], { month: 'short', day: 'numeric' })
            : dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        }
        ticks.push({ t, label, highlight: isMidnight });
      }
      return ticks;
    }

    /* Extract contiguous downward burn sessions [startT -> endT, peakVal -> floorVal] for hover gap brackets */
    function extractContiguousBurnSessions(seqNodes, acctEvList, isCredits, firstSyncedT, preSyncTag) {
      if (!seqNodes || seqNodes.length < 2) return [];
      const minDrop = isCredits ? 5 : 1.2;
      const sessions = [];
      let cur = null;

      function finalizeCur() {
        if (!cur) return;
        const dropVal = cur.peakVal - cur.floorVal;
        if (dropVal >= minDrop) {
          const endEffT = (cur.endT - cur.floorT > 8 * 60000) ? cur.floorT : cur.endT;
          let turns = 0;
          let gwBurn = 0;
          const opCounts = {};
          const modCounts = {};
          for (let k = 0; k < acctEvList.length; k++) {
            const ev = acctEvList[k];
            if (ev.t >= cur.startT - 90000 && ev.t <= endEffT + 90000) {
              turns += 1;
              gwBurn += ev.gw || 0;
              if (ev.op) opCounts[ev.op] = (opCounts[ev.op] || 0) + (ev.primary || 1);
              if (ev.mod) modCounts[ev.mod] = (modCounts[ev.mod] || 0) + (ev.primary || 1);
            }
          }
          const topOpEntry = Object.entries(opCounts).sort((a, b) => b[1] - a[1])[0];
          const topModEntry = Object.entries(modCounts).sort((a, b) => b[1] - a[1])[0];
          const isPurePreSync = firstSyncedT && endEffT <= firstSyncedT + 2000;
          sessions.push({
            startT: cur.startT,
            endT: Math.max(cur.startT + 30000, endEffT),
            floorT: cur.floorT,
            peakVal: cur.peakVal,
            floorVal: cur.floorVal,
            dropVal,
            durMs: Math.max(60000, endEffT - cur.startT),
            turns,
            gwBurn,
            op: topOpEntry ? topOpEntry[0] : (isPurePreSync ? (preSyncTag || 'Pre-sync') : ''),
            mod: topModEntry ? shortModelBadge(topModEntry[0]) : ''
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
        const isResetJump = Boolean(B.isReset) || (!isCredits && dv >= 2.0);
        const isLongFlatIdle = dt > 40 * 60000 && Math.abs(dv) < 0.25;

        if (isResetJump || isLongFlatIdle) {
          finalizeCur();
          continue;
        }

        if (dv < -0.05) {
          if (!cur) {
            cur = {
              startT: A.t,
              endT: B.t,
              floorT: B.t,
              peakVal: A.val,
              floorVal: B.val
            };
          } else {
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
      finalizeCur();
      return sessions;
    }

    function computeRecentHourlyBurn(rawPts, nowT) {
      if (!rawPts || rawPts.length < 2) return 0;
      const cutoff = nowT - 6 * 3600 * 1000;
      const recent = rawPts.filter(p => p.t >= cutoff);
      const arr = recent.length >= 2 ? recent : rawPts.slice(-6);
      let burned = 0;
      for (let i = 1; i < arr.length; i++) {
        const diff = arr[i - 1].val - arr[i].val;
        if (diff > 0) burned += diff;
      }
      const hours = Math.max(0.25, (arr[arr.length - 1].t - arr[0].t) / 3600000);
      return burned / hours;
    }

    function renderTableSparkline(m, elapsedSec) {
      if (!m || !m.hasSynced) {
        return '<span class="mono" style="color:var(--fg-subtle);font-size:11px;">—</span>';
      }
      const nowT = Date.now();
      const raw = (m.history || [])
        .filter(p => p.t >= nowT - 86400000 && p.g5 !== null && p.g5 !== undefined)
        .map(p => ({ t: p.t, val: p.g5 }));
      const liveObj = getMemberLiveMetric(m, 'g5', elapsedSec);
      const live = liveObj.val;
      if (raw.length === 0 && live === null) {
        return '<span class="mono" style="color:var(--fg-subtle);font-size:11px;">—</span>';
      }
      const minT = raw.length > 0 ? Math.min(raw[0].t, nowT - 15 * 60000) : (nowT - 3600000);
      const { nodes } = synthesizeTelemetryNodes(raw, minT, nowT, nowT, live, false, {
        resetAtMs: liveObj.resetAtMs,
        windowMs: liveObj.windowMs
      });
      if (nodes.length === 0) return '<span class="mono" style="color:var(--fg-subtle);font-size:11px;">—</span>';

      const W = 86, H = 24, pad = 2.5;
      const toX = (t) => pad + ((t - minT) / Math.max(1, nowT - minT)) * (W - pad * 2);
      const toY = (v) => pad + (1 - v / 100) * (H - pad * 2);
      const sp = buildMonotoneSpline(nodes, toX, toY, 0, 100);
      if (!sp) return '—';
      const lastPt = sp.pts[sp.pts.length - 1];
      const endFrac = (lastPt.val || 0) / 100;
      const col = endFrac < 0.15 ? '#ef4444' : (endFrac < 0.4 ? '#f59e0b' : '#10b981');
      const gid = 'tblSpk_' + String(m.id || '').replace(/[^a-zA-Z0-9]/g, '');

      return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" style="display:block;overflow:visible;">' +
        '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + col + '" stop-opacity="0.28"/>' +
          '<stop offset="100%" stop-color="' + col + '" stop-opacity="0.0"/>' +
        '</linearGradient></defs>' +
        (sp.areaD ? '<path d="' + sp.areaD + '" fill="url(#' + gid + ')" />' : '') +
        '<path d="' + sp.lineD + '" fill="none" stroke="' + col + '" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" />' +
        '<circle cx="' + lastPt.x.toFixed(1) + '" cy="' + lastPt.y.toFixed(1) + '" r="2.1" fill="' + col + '" />' +
      '</svg>';
    }

    function formatSpanHuman(ms) {
      const h = ms / 3600000;
      if (h < 1) return Math.max(1, Math.round(ms / 60000)) + 'm';
      if (h < 48) return h.toFixed(h < 10 ? 1 : 0) + 'h';
      return (h / 24).toFixed(1) + 'd';
    }

    function renderChart() {
      if (!roomData) return;
      const nowT = Date.now();
      const elapsedSec = Math.max(0, Math.floor((nowT - lastFetchClientMs) / 1000));
      const members = (roomData.members || []).filter(m => !m.effectiveHidden && m.hasSynced);
      const isCredits = chartMetric === 'cr';

      // Sync UI active pill states
      const cmH = document.getElementById('cmBtnHeadroom');
      const cmC = document.getElementById('cmBtnCapacity');
      const cmV = document.getElementById('cmBtnVelocity');
      const cmU = document.getElementById('cmBtnUsers');
      if (cmH) cmH.classList.toggle('active', chartMode === 'headroom');
      if (cmC) cmC.classList.toggle('active', chartMode === 'capacity');
      if (cmV) cmV.classList.toggle('active', chartMode === 'velocity');
      if (cmU) cmU.classList.toggle('active', chartMode === 'users');

      const crBtn = document.getElementById('cmMetricCr');
      if (crBtn) crBtn.style.display = (chartMode === 'headroom' || chartMode === 'users') ? '' : 'none';

      document.querySelectorAll('#chartMetricGroup .seg-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-metric') === chartMetric);
      });
      document.querySelectorAll('#chartRangeGroup .seg-btn').forEach(b => {
        b.classList.toggle('active', !chartZoom && b.getAttribute('data-range') === chartRangeKey);
      });

      const fcBtn = document.getElementById('btnForecastToggle');
      const fcDot = document.getElementById('forecastDot');
      if (fcBtn) {
        fcBtn.style.display = (chartMode === 'headroom' && !isCredits) ? '' : 'none';
        fcBtn.classList.toggle('active', chartForecastOn);
        if (fcDot) fcDot.className = 'status-dot' + (chartForecastOn ? ' online' : '');
      }
      const rzBtn = document.getElementById('btnResetZoom');
      if (rzBtn) rzBtn.style.display = chartZoom ? '' : 'none';

      const tt = document.getElementById('chartTooltip');
      if (tt) tt.style.display = 'none';

      if (members.length === 0) {
        document.getElementById('chartLegend').innerHTML = '';
        document.getElementById('chartSummaryKpi').textContent = '';
        document.getElementById('chartContainer').innerHTML =
          '<div class="empty-state" style="padding:22px;">Snapshots appear automatically once squad accounts sync.</div>';
        return;
      }

      const allIds = members.map(m => m.id);
      const selectedWindowMs = RANGE_MS_MAP[chartRangeKey] || RANGE_MS_MAP['24h'];
      const windowFloorT = nowT - selectedWindowMs;

      // Gather per-member raw history & live status
      let earliestInWindow = Infinity;
      let totalSnapCount = 0;
      const memberSeriesMeta = members.map((m, idx) => {
        const stroke = CHART_PALETTE[idx % CHART_PALETTE.length];
        const allValid = (m.history || [])
          .filter(p => p[chartMetric] !== null && p[chartMetric] !== undefined)
          .map(p => ({ t: p.t, val: Number(p[chartMetric]) }))
          .sort((a, b) => a.t - b.t);
        const inWin = allValid.filter(p => p.t >= windowFloorT);
        if (inWin.length > 0 && inWin[0].t < earliestInWindow) earliestInWindow = inWin[0].t;
        totalSnapCount += inWin.length;
        const liveInfo = getMemberLiveMetric(m, chartMetric, elapsedSec);
        const burnRateHr = isCredits ? 0 : computeRecentHourlyBurn(inWin.length >= 2 ? inWin : allValid, nowT);
        return {
          m,
          id: m.id,
          name: m.displayName,
          stroke,
          allValid,
          inWin,
          liveVal: liveInfo.val,
          resetSec: liveInfo.resetSec,
          resetAtMs: liveInfo.resetAtMs,
          windowMs: liveInfo.windowMs,
          burnRateHr,
          muted: hiddenChartIds.has(m.id)
        };
      });

      const activeMetas = memberSeriesMeta.filter(s => !s.muted);

      // Determine smart [minT, maxT] time domain (eliminating 90% empty dead space)
      let minT = windowFloorT;
      let maxT = nowT;
      let autoFitted = false;

      if (chartZoom) {
        minT = chartZoom.minT;
        maxT = chartZoom.maxT;
      } else {
        if (Number.isFinite(earliestInWindow)) {
          const dataSpan = Math.max(15 * 60 * 1000, nowT - earliestInWindow);
          if (chartRangeKey === 'all' || dataSpan < selectedWindowMs * 0.82) {
            minT = Math.max(windowFloorT, earliestInWindow - dataSpan * 0.04);
            autoFitted = chartRangeKey !== 'all';
          }
        } else {
          minT = nowT - Math.min(selectedWindowMs, 3600 * 1000);
        }

        // Forecast horizon extension in Headroom mode
        if (chartMode === 'headroom' && chartForecastOn && !isCredits) {
          const is5h = chartMetric === 'g5' || chartMetric === 'c5';
          const horizonCapMs = is5h ? (5.2 * 3600 * 1000) : (36 * 3600 * 1000);
          let maxResetMs = 0;
          activeMetas.forEach(s => {
            if (s.liveVal !== null && s.liveVal < 99.5 && s.resetSec > 0 && s.resetSec * 1000 <= horizonCapMs) {
              maxResetMs = Math.max(maxResetMs, s.resetSec * 1000);
            }
          });
          if (maxResetMs > 0) {
            const histSpan = Math.max(1800000, nowT - minT);
            // Guarantee comfortable right padding past the furthest scheduled 5h reset (up to 48% of historical span)
            const targetHorizon = is5h
              ? Math.min(Math.max(maxResetMs * 1.12, histSpan * 0.14), Math.max(maxResetMs * 1.12, histSpan * 0.45))
              : Math.min(maxResetMs * 1.08, histSpan * 0.34);
            maxT = nowT + targetHorizon;
          }
        }
      }

      const domainSpan = Math.max(60000, maxT - minT);
      const W = 940, H = 236, padL = 46, padR = 16, padT = 16, padB = 28;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const toX = (t) => padL + ((t - minT) / domainSpan) * plotW;

      // Build interactive legend cards (Account-based modes vs Operator-based 'users' mode)
      const histSpanMs = Math.max(60000, Math.min(nowT, maxT) - minT);
      let userSliceForChart = null;
      if (chartMode === 'users') {
        userSliceForChart = computeOperatorSlice(minT, Math.min(nowT, maxT), chartMetric);
        const opAllIds = userSliceForChart.ops.map(o => o.id);
        const opLegHtml = userSliceForChart.ops.map((op) => {
          const isMuted = hiddenChartIds.has(op.id);
          const acctsUsedCnt = Object.keys(op.byAcct).length;
          const totFmt = isCredits ? (Math.round(op.totalPrimary) + ' cr') : (op.totalPrimary.toFixed(1) + '%');
          const sharePct = userSliceForChart.squadTotalPrimary > 0
            ? Math.round((op.totalPrimary / userSliceForChart.squadTotalPrimary) * 100)
            : 0;
          const stats = '<span>Burned <b>' + totFmt + '</b></span><span>·</span><span>Share <b>' + sharePct + '%</b></span>' +
            (acctsUsedCnt > 0 ? ('<span>·</span><span>' + acctsUsedCnt + (acctsUsedCnt === 1 ? ' acct' : ' accts') + '</span>') : '');
          return '<div class="obs-leg-card' + (isMuted ? ' muted' : '') + '" ' +
            'data-leg-id="' + escapeHtml(op.id) + '" ' +
            'title="Click to toggle · Double-click or Alt+Click to solo">' +
            '<span class="obs-leg-swatch" style="background:' + op.stroke + ';"></span>' +
            '<span class="obs-leg-name">' + escapeHtml(op.name) + '</span>' +
            '<span class="obs-leg-stats">' + stats + '</span>' +
          '</div>';
        }).join('');
        const legRoot = document.getElementById('chartLegend');
        legRoot.innerHTML = opLegHtml;
        legRoot.querySelectorAll('.obs-leg-card').forEach((cardEl) => {
          const lid = cardEl.getAttribute('data-leg-id') || '';
          cardEl.onmouseenter = () => setChartHoverSeries(lid);
          cardEl.onmouseleave = () => setChartHoverSeries('');
          cardEl.onclick = (ev) => toggleLegendSeries(ev, lid, opAllIds);
          cardEl.ondblclick = (ev) => {
            ev.preventDefault();
            soloLegendSeries(lid, opAllIds);
          };
        });
      } else {
        const legendHtml = memberSeriesMeta.map((s) => {
          const vals = s.inWin.map(p => p.val);
          if (s.liveVal !== null) vals.push(s.liveVal);
          const minV = vals.length > 0 ? Math.min(...vals) : null;
          let statsHtml = '';
          if (chartMode === 'velocity') {
            let totalBurned = 0;
            for (let i = 1; i < s.inWin.length; i++) {
              const d = s.inWin[i - 1].val - s.inWin[i].val;
              if (d > 0) totalBurned += d;
            }
            statsHtml = '<span>Avg <b>' + s.burnRateHr.toFixed(1) + '%/h</b></span><span>·</span><span>Burned <b>' + totalBurned.toFixed(0) + '%</b></span>';
          } else if (chartMode === 'capacity') {
            const poolStatus = s.m.pool && s.m.pool.status === 'shared' ? 'Shared' : 'Indep';
            statsHtml = '<span>Now <b>' + (s.liveVal !== null ? Math.round(s.liveVal) + '%' : '—') + '</b></span><span>·</span><span>' + poolStatus + '</span>';
          } else {
            const nowStr = s.liveVal !== null ? (isCredits ? Math.round(s.liveVal) + ' cr' : s.liveVal.toFixed(0) + '%') : '—';
            const minStr = minV !== null ? (isCredits ? Math.round(minV) : minV.toFixed(0) + '%') : '—';
            const tailStr = (!isCredits && s.resetSec > 0 && s.resetSec <= 7200 && s.liveVal < 99.5)
              ? ('Reset <b>' + formatShortDur(s.resetSec) + '</b>')
              : ('Burn <b>' + s.burnRateHr.toFixed(1) + '%/h</b>');
            statsHtml = '<span>Now <b>' + nowStr + '</b></span><span>·</span><span>Min <b>' + minStr + '</b></span>' + (isCredits ? '' : ('<span>·</span><span>' + tailStr + '</span>'));
          }

          const safeId = escapeHtml(s.id);
          return '<div class="obs-leg-card' + (s.muted ? ' muted' : '') + '" ' +
            'data-leg-id="' + safeId + '" ' +
            'title="Click to toggle · Double-click or Alt+Click to solo">' +
            '<span class="obs-leg-swatch" style="background:' + s.stroke + ';"></span>' +
            '<span class="obs-leg-name">' + escapeHtml(s.name) + '</span>' +
            '<span class="obs-leg-stats">' + statsHtml + '</span>' +
          '</div>';
        }).join('');
        const legRoot = document.getElementById('chartLegend');
        legRoot.innerHTML = legendHtml;
        legRoot.querySelectorAll('.obs-leg-card').forEach((cardEl) => {
          const lid = cardEl.getAttribute('data-leg-id') || '';
          cardEl.onmouseenter = () => setChartHoverSeries(lid);
          cardEl.onmouseleave = () => setChartHoverSeries('');
          cardEl.onclick = (ev) => toggleLegendSeries(ev, lid, allIds);
          cardEl.ondblclick = (ev) => {
            ev.preventDefault();
            soloLegendSeries(lid, allIds);
          };
        });
      }

      // Update contextual subheader
      const subEl = document.getElementById('chartSubText');
      const kpiEl = document.getElementById('chartSummaryKpi');

      let defsSvg = '';
      let gridSvg = '';
      let contentSvg = '';
      activeChartSeries = [];

      // X-axis vertical gridlines & real clock/date ticks
      const xTicks = computeNiceTimeTicks(minT, maxT, 7);
      const xNow = toX(nowT);
      const showNowDivider = maxT > nowT + 30000 && xNow > padL + 20 && xNow < W - padR - 18;

      xTicks.forEach(tk => {
        const x = toX(tk.t);
        if (showNowDivider && Math.abs(x - xNow) < 34) return;
        gridSvg += '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#151519" stroke-width="1" />';
        gridSvg += '<text x="' + x.toFixed(1) + '" y="' + (H - 7) + '" fill="' + (tk.highlight ? '#a1a1aa' : '#71717a') + '" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">' + escapeHtml(tk.label) + '</text>';
      });

      if (showNowDivider) {
        defsSvg += '<pattern id="forecastHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">' +
          '<line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.025)" stroke-width="2" />' +
        '</pattern>';
        gridSvg += '<rect x="' + xNow.toFixed(1) + '" y="' + padT + '" width="' + Math.max(0, W - padR - xNow).toFixed(1) + '" height="' + plotH + '" fill="url(#forecastHatch)" />';
        gridSvg += '<line x1="' + xNow.toFixed(1) + '" y1="' + padT + '" x2="' + xNow.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#3f3f46" stroke-width="1" stroke-dasharray="3 3" />';
        gridSvg += '<text x="' + xNow.toFixed(1) + '" y="' + (H - 7) + '" fill="#d4d4d8" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" text-anchor="middle">NOW</text>';
      } else if (!chartZoom) {
        gridSvg += '<text x="' + (W - padR) + '" y="' + (H - 7) + '" fill="#a1a1aa" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">Now</text>';
      }

      // === MODE 1: HEADROOM (%) / CREDITS ===
      if (chartMode === 'headroom') {
        let maxY = 100;
        if (isCredits) {
          let maxCr = 100;
          activeMetas.forEach(s => {
            s.allValid.forEach(p => { if (p.val > maxCr) maxCr = p.val; });
            if (s.liveVal !== null && s.liveVal > maxCr) maxCr = s.liveVal;
          });
          maxY = Math.ceil((maxCr * 1.15) / 50) * 50;
        }
        const toY = (v) => padT + (1 - Math.max(0, Math.min(maxY, v)) / maxY) * plotH;

        const ySteps = isCredits ? [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(f * maxY)) : [0, 25, 50, 75, 100];
        ySteps.forEach(yv => {
          const y = toY(yv).toFixed(1);
          gridSvg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#1c1c21" stroke-width="1" />';
          gridSvg += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 3.5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">' + (isCredits ? yv : (yv + '%')) + '</text>';
        });

        // Low quota threshold reference line
        const threshPct = Math.round(((roomData.room && roomData.room.lowThreshold) || 0.15) * 100);
        if (!isCredits && threshPct > 0 && threshPct < 90) {
          const ty = toY(threshPct).toFixed(1);
          gridSvg += '<line x1="' + padL + '" y1="' + ty + '" x2="' + (W - padR) + '" y2="' + ty + '" stroke="rgba(239, 68, 68, 0.36)" stroke-width="1" stroke-dasharray="4 3" />';
          gridSvg += '<text x="' + (padL + 6) + '" y="' + (Number(ty) - 4) + '" fill="rgba(248, 113, 113, 0.72)" font-family="JetBrains Mono, monospace" font-size="9.5">ALERT ' + threshPct + '%</text>';
        }

        const hideMultiFillsByDefault = activeMetas.length >= 3;
        const otForHover = (roomData && roomData.operatorTelemetry) || { operators: [], accounts: [], models: [], events: [] };
        const tMetricIdx = METRIC_TUPLE_IDX[chartMetric] || 4;
        const evByAcctName = {};
        (otForHover.events || []).forEach(ev => {
          const aName = (otForHover.accounts || [])[ev[2]];
          const modName = (otForHover.models || [])[ev[3]] || '';
          if (!aName || modName === 'Pre-sync (Tagged)') return;
          const opName = (otForHover.operators || [])[ev[1]] || '';
          if (!evByAcctName[aName]) evByAcctName[aName] = [];
          evByAcctName[aName].push({
            t: ev[0],
            op: opName,
            mod: modName,
            primary: Number(ev[tMetricIdx] || 0),
            g5: Number(ev[4] || 0),
            gw: Number(ev[5] || 0)
          });
        });

        activeMetas.forEach((s, sIdx) => {
          const gradId = 'obsGrad_' + sIdx;
          defsSvg += '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + s.stroke + '" stop-opacity="0.14" />' +
            '<stop offset="88%" stop-color="' + s.stroke + '" stop-opacity="0.01" />' +
            '<stop offset="100%" stop-color="' + s.stroke + '" stop-opacity="0.0" />' +
          '</linearGradient>';

          const synth = synthesizeTelemetryNodes(s.allValid, minT, maxT, nowT, s.liveVal, isCredits, {
            resetAtMs: s.resetAtMs,
            windowMs: s.windowMs
          });
          if (synth.nodes.length === 0) return;

          const sp = buildMonotoneSpline(synth.nodes, toX, toY, 0, maxY);
          if (!sp) return;

          let groupInner = '';
          if (sp.pts.length > 1 && sp.areaD) {
            const isHovered = hoveredSeriesId && hoveredSeriesId === s.id;
            const areaOpacity = hideMultiFillsByDefault ? (isHovered ? '1' : '0') : '1';
            groupInner += '<path data-series-area="1" data-default-hide="' + (hideMultiFillsByDefault ? '1' : '0') + '" d="' + sp.areaD + '" fill="url(#' + gradId + ')" style="opacity:' + areaOpacity + ';transition:opacity 0.16s;" />';
          }

          // Pre-sync 100% window-start anchor (when first recorded snapshot arrived mid-window below 98.5%)
          let preSyncAnchorEval = null;
          let preSyncMinT = sp.pts[0].t;
          const firstRawPt = s.allValid[0] || null;
          const startPt = sp.pts[0];
          const winStartT = (!isCredits && s.resetAtMs > nowT && s.windowMs > 0) ? (s.resetAtMs - s.windowMs) : 0;
          if (
            firstRawPt &&
            startPt &&
            winStartT > 0 &&
            firstRawPt.t > winStartT + 60000 &&
            (firstRawPt.t - winStartT) < s.windowMs &&
            firstRawPt.val < 98.5 &&
            startPt.t > minT + 15000
          ) {
            const anchorT0 = Math.max(minT, winStartT);
            const anchorV0 = winStartT >= minT
              ? 100
              : (100 + (firstRawPt.val - 100) * ((minT - winStartT) / Math.max(1, firstRawPt.t - winStartT)));
            const xA0 = toX(anchorT0).toFixed(1);
            const yA0 = toY(anchorV0).toFixed(1);
            groupInner += '<line x1="' + xA0 + '" y1="' + yA0 + '" x2="' + startPt.x.toFixed(1) + '" y2="' + startPt.y.toFixed(1) + '" stroke="' + s.stroke + '" stroke-width="1.4" stroke-dasharray="3 3" stroke-opacity="0.52" />';
            if (winStartT >= minT) {
              groupInner += '<circle cx="' + xA0 + '" cy="' + yA0 + '" r="1.9" fill="' + s.stroke + '" fill-opacity="0.7" />';
            }
            preSyncMinT = anchorT0;
            preSyncAnchorEval = (t) => {
              const r = (t - winStartT) / Math.max(1, firstRawPt.t - winStartT);
              return Math.max(0, Math.min(100, 100 + (firstRawPt.val - 100) * Math.max(0, Math.min(1, r))));
            };
          }

          groupInner += '<path d="' + sp.lineD + '" fill="none" stroke="' + s.stroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />';

          // Origin node dot only when an account newly joined telemetry mid-window
          if (startPt && startPt.t > minT + domainSpan * 0.04) {
            groupInner += '<circle cx="' + startPt.x.toFixed(1) + '" cy="' + startPt.y.toFixed(1) + '" r="2.3" fill="#09090b" stroke="' + s.stroke + '" stroke-width="1.5" />';
          }

          // Live endpoint dot at NOW (with dark 1.2px halo so co-located 100% lines remain crisp)
          const endPt = sp.pts[sp.pts.length - 1];
          groupInner += '<circle cx="' + endPt.x.toFixed(1) + '" cy="' + endPt.y.toFixed(1) + '" r="2.7" fill="' + s.stroke + '" stroke="#09090b" stroke-width="1.2" />';

          // Deterministic Forecast trajectory (Hold current % flat from NOW -> Step cleanly to 100% at exact reset_time)
          let forecastEval = null;
          if (showNowDivider && s.liveVal !== null && s.liveVal < 99.5 && s.resetSec > 0) {
            const resetT = nowT + s.resetSec * 1000;
            if (resetT <= maxT) {
              const xR = toX(resetT).toFixed(1);
              const yHold = endPt.y.toFixed(1);
              const y100 = toY(100).toFixed(1);
              const xEnd = toX(maxT).toFixed(1);
              groupInner += '<path d="M ' + endPt.x.toFixed(1) + ' ' + yHold +
                ' L ' + xR + ' ' + yHold +
                ' L ' + xR + ' ' + y100 +
                ' L ' + xEnd + ' ' + y100 + '" fill="none" stroke="' + s.stroke + '" stroke-width="1.45" stroke-dasharray="3 3" stroke-opacity="0.72" stroke-linejoin="round" />';
              forecastEval = (t) => (t < resetT ? s.liveVal : 100);
            } else {
              const yHold = endPt.y.toFixed(1);
              groupInner += '<line x1="' + endPt.x.toFixed(1) + '" y1="' + yHold + '" x2="' + toX(maxT).toFixed(1) + '" y2="' + yHold + '" stroke="' + s.stroke + '" stroke-width="1.45" stroke-dasharray="3 3" stroke-opacity="0.65" />';
              forecastEval = () => s.liveVal;
            }
          }

          contentSvg += '<g data-series-id="' + escapeHtml(s.id) + '" style="transition:opacity 0.15s;">' + groupInner + '</g>';

          const acctEvList = evByAcctName[s.name] || [];
          const sessionNodeSeq = [];
          if (preSyncAnchorEval && preSyncMinT < sp.pts[0].t - 1000) {
            sessionNodeSeq.push({ t: preSyncMinT, val: preSyncAnchorEval(preSyncMinT), isReset: false });
          }
          sp.pts.forEach(pt => {
            if (pt.t <= nowT + 1500) sessionNodeSeq.push(pt);
          });
          const burnSessions = extractContiguousBurnSessions(
            sessionNodeSeq,
            acctEvList,
            isCredits,
            firstRawPt ? firstRawPt.t : sp.pts[0].t,
            (s.m && s.m.preSyncCook) || ''
          );

          activeChartSeries.push({
            id: s.id,
            name: s.name,
            stroke: s.stroke,
            unit: isCredits ? ' cr' : '%',
            burnRateHr: s.burnRateHr,
            resetSec: s.resetSec,
            firstSyncedT: firstRawPt ? firstRawPt.t : sp.pts[0].t,
            minBoundT: preSyncMinT,
            maxBoundT: forecastEval ? maxT : sp.pts[sp.pts.length - 1].t,
            sessionNodeSeq,
            burnSessions,
            acctEvList,
            evalAt: (t) => {
              if (t > nowT && forecastEval) return forecastEval(t);
              if (preSyncAnchorEval && t < sp.pts[0].t) return preSyncAnchorEval(t);
              return sp.evalAt(t);
            },
            whoAt: (t) => {
              if (preSyncAnchorEval && t < sp.pts[0].t - 15000) {
                return { op: (s.m && s.m.preSyncCook) || 'Pre-sync', mod: '' };
              }
              let best = null;
              let bestDist = 32 * 60 * 1000;
              for (let k = 0; k < acctEvList.length; k++) {
                const d = Math.abs(acctEvList[k].t - t);
                if (d <= bestDist) {
                  bestDist = d;
                  best = acctEvList[k];
                }
              }
              if (best) return { op: best.op, mod: shortModelBadge(best.mod) };
              return null;
            },
            toY
          });
        });

        const avgNow = activeMetas.filter(s => s.liveVal !== null);
        const avgStr = avgNow.length
          ? ('Avg ' + (avgNow.reduce((acc, x) => acc + x.liveVal, 0) / avgNow.length).toFixed(1) + (isCredits ? ' cr' : '%'))
          : '';
        if (subEl) {
          subEl.textContent = chartZoom
            ? ('Custom zoom (' + formatSpanHuman(maxT - minT) + ') · Drag to measure burn · Double-click or Reset Zoom to restore')
            : ((autoFitted ? ('Auto-fitted to ' + formatSpanHuman(histSpanMs) + ' span') : ('Showing ' + formatSpanHuman(histSpanMs) + ' window')) +
               ' · Hover drop for gap · Drag to measure interval (Shift+Drag to zoom)');
        }
        if (kpiEl) kpiEl.textContent = avgStr;
      }

      // === MODE 2: SQUAD CAPACITY (Deduplicated Combined Pool %) ===
      else if (chartMode === 'capacity') {
        const evalCurves = [];
        activeMetas.forEach(s => {
          const synth = synthesizeTelemetryNodes(s.allValid, minT, nowT, nowT, s.liveVal, false, {
            resetAtMs: s.resetAtMs,
            windowMs: s.windowMs
          });
          if (synth.nodes.length === 0) return;
          const dummySpline = buildMonotoneSpline(synth.nodes, toX, (v) => v, 0, 100);
          if (!dummySpline) return;
          const poolKey = (s.m.pool && s.m.pool.status === 'shared' && s.m.pool.poolId)
            ? s.m.pool.poolId
            : ('indep_' + s.id);
          evalCurves.push({
            meta: s,
            poolKey,
            startT: synth.nodes[0].t,
            evalAt: dummySpline.evalAt
          });
        });

        // Deduplicate shared pools into distinct pool series
        const poolGroups = new Map();
        evalCurves.forEach(ec => {
          if (!poolGroups.has(ec.poolKey)) poolGroups.set(ec.poolKey, []);
          poolGroups.get(ec.poolKey).push(ec);
        });

        const distinctPools = Array.from(poolGroups.entries()).map(([pk, arr]) => ({
          poolKey: pk,
          label: arr.length > 1 ? (arr.map(x => x.meta.name).join(' + ') + ' (Shared)') : arr[0].meta.name,
          id: arr[0].meta.id,
          stroke: arr[0].meta.stroke,
          startT: Math.min(...arr.map(x => x.startT)),
          evalAt: (t) => {
            const activeAtT = arr.filter(x => t >= x.startT - 60000);
            if (activeAtT.length === 0) return 0;
            return Math.min(...activeAtT.map(x => x.evalAt(t)));
          }
        }));

        const maxCap = Math.max(100, distinctPools.length * 100);
        const toY = (v) => padT + (1 - Math.max(0, Math.min(maxCap, v)) / maxCap) * plotH;

        const yTicks = distinctPools.length >= 2
          ? [0, Math.round(maxCap * 0.25), Math.round(maxCap * 0.5), Math.round(maxCap * 0.75), maxCap]
          : [0, 25, 50, 75, 100];
        yTicks.forEach(yv => {
          const y = toY(yv).toFixed(1);
          const is100 = yv === 100 && maxCap > 100;
          gridSvg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="' + (is100 ? '#2d2d35' : '#1c1c21') + '" stroke-width="1"' + (is100 ? ' stroke-dasharray="4 3"' : '') + ' />';
          gridSvg += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 3.5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">' + yv + '%</text>';
        });

        const sampleCount = 110;
        const histEndT = Math.min(nowT, maxT);
        const sampleTs = [];
        for (let k = 0; k <= sampleCount; k++) {
          sampleTs.push(minT + ((histEndT - minT) * k) / sampleCount);
        }

        // Stacked cumulative polygon bands for each distinct pool + crisp total capacity headline curve
        const cumPrev = new Array(sampleTs.length).fill(0);
        distinctPools.forEach((p, pIdx) => {
          const gradId = 'capGrad_' + pIdx;
          defsSvg += '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + p.stroke + '" stop-opacity="0.28" />' +
            '<stop offset="100%" stop-color="' + p.stroke + '" stop-opacity="0.06" />' +
          '</linearGradient>';

          const cumNext = sampleTs.map((t, idx) => cumPrev[idx] + p.evalAt(t));
          const topCoords = sampleTs.map((t, idx) => toX(t).toFixed(1) + ',' + toY(cumNext[idx]).toFixed(1));
          const botCoords = [];
          for (let idx = sampleTs.length - 1; idx >= 0; idx--) {
            botCoords.push(toX(sampleTs[idx]).toFixed(1) + ',' + toY(cumPrev[idx]).toFixed(1));
          }
          contentSvg += '<g data-series-id="' + escapeHtml(p.id) + '" style="transition:opacity 0.15s;">' +
            '<polygon points="' + topCoords.join(' ') + ' ' + botCoords.join(' ') + '" fill="url(#' + gradId + ')" />' +
            '<polyline fill="none" stroke="' + p.stroke + '" stroke-width="1.4" stroke-opacity="0.8" points="' + topCoords.join(' ') + '" />' +
          '</g>';

          for (let idx = 0; idx < sampleTs.length; idx++) cumPrev[idx] = cumNext[idx];

          activeChartSeries.push({
            id: p.id,
            name: p.label,
            stroke: p.stroke,
            unit: '%',
            minBoundT: minT,
            maxBoundT: histEndT,
            evalAt: p.evalAt,
            toY: (v) => toY(v)
          });
        });

        if (distinctPools.length > 0) {
          const totalTop = sampleTs.map((t, idx) => toX(t).toFixed(1) + ',' + toY(cumPrev[idx]).toFixed(1));
          contentSvg += '<polyline fill="none" stroke="#fafafa" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" points="' + totalTop.join(' ') + '" />';
          const lastTot = cumPrev[cumPrev.length - 1] || 0;
          contentSvg += '<circle cx="' + toX(histEndT).toFixed(1) + '" cy="' + toY(lastTot).toFixed(1) + '" r="3.4" fill="#fafafa" />';

          activeChartSeries.unshift({
            id: '__total__',
            name: 'Combined Squad Pool',
            stroke: '#fafafa',
            unit: '%',
            isTotal: true,
            minBoundT: minT,
            maxBoundT: histEndT,
            evalAt: (t) => distinctPools.reduce((sum, p) => sum + p.evalAt(t), 0),
            toY
          });

          if (kpiEl) kpiEl.textContent = 'Combined Now ' + Math.round(lastTot) + '% / ' + maxCap + '%';
        }
        if (subEl) {
          subEl.textContent = 'Stacked deduplicated squad capacity across ' + distinctPools.length + (distinctPools.length === 1 ? ' pool' : ' independent pools') + ' · Drag to zoom';
        }
      }

      // === MODE 3: BURN VELOCITY (%/h Histogram Bars) ===
      else if (chartMode === 'velocity') {
        const histEndT = Math.min(nowT, maxT);
        const span = Math.max(300000, histEndT - minT);
        const targetBuckets = 28;
        const rawBucketMs = span / targetBuckets;
        const niceBuckets = [5 * 60000, 10 * 60000, 15 * 60000, 30 * 60000, 3600000, 2 * 3600000, 4 * 3600000, 6 * 3600000, 12 * 3600000];
        let bucketMs = niceBuckets[niceBuckets.length - 1];
        for (let i = 0; i < niceBuckets.length; i++) {
          if (niceBuckets[i] >= rawBucketMs) { bucketMs = niceBuckets[i]; break; }
        }

        const firstBucketT = Math.floor(minT / bucketMs) * bucketMs;
        const buckets = [];
        for (let bt = firstBucketT; bt < histEndT; bt += bucketMs) {
          const bStart = Math.max(minT, bt);
          const bEnd = Math.min(histEndT, bt + bucketMs);
          if (bEnd - bStart < bucketMs * 0.15) continue;
          buckets.push({ startT: bStart, endT: bEnd, midT: (bStart + bEnd) * 0.5, perSeries: {} });
        }

        let peakTotalVel = 5;
        activeMetas.forEach(s => {
          const pts = [...s.allValid].sort((a, b) => a.t - b.t);
          if (s.liveVal !== null && pts.length > 0 && nowT > pts[pts.length - 1].t) {
            pts.push({ t: nowT, val: s.liveVal });
          }
          for (let i = 1; i < pts.length; i++) {
            const p0 = pts[i - 1], p1 = pts[i];
            const burned = p0.val - p1.val;
            if (burned <= 0.05) continue;
            // Attribute burn strictly to the active coding interval (cap idle gap attribution to last 20m before p1.t)
            const effStart = Math.max(p0.t, p1.t - 20 * 60000);
            const dur = Math.max(60000, p1.t - effStart);
            buckets.forEach(b => {
              const overlap = Math.min(b.endT, p1.t) - Math.max(b.startT, effStart);
              if (overlap > 0) {
                const portion = burned * (overlap / dur);
                b.perSeries[s.id] = (b.perSeries[s.id] || 0) + portion;
              }
            });
          }
        });

        const bucketHours = bucketMs / 3600000;
        buckets.forEach(b => {
          let totRate = 0;
          activeMetas.forEach(s => {
            const burned = b.perSeries[s.id] || 0;
            const rate = burned / Math.max(0.08, (b.endT - b.startT) / 3600000);
            b.perSeries[s.id + '_rate'] = rate;
            totRate += rate;
          });
          b.totalRate = totRate;
          if (totRate > peakTotalVel) peakTotalVel = totRate;
        });

        const niceMaxVel = Math.ceil((peakTotalVel * 1.18) / 5) * 5;
        const toY = (v) => padT + (1 - Math.max(0, Math.min(niceMaxVel, v)) / niceMaxVel) * plotH;

        [0, 0.25, 0.5, 0.75, 1].forEach(f => {
          const yv = Math.round(f * niceMaxVel * 10) / 10;
          const y = toY(yv).toFixed(1);
          gridSvg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#1c1c21" stroke-width="1" />';
          gridSvg += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 3.5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">' + yv + '%/h</text>';
        });

        buckets.forEach(b => {
          const x0 = toX(b.startT) + 1.2;
          const x1 = toX(b.endT) - 1.2;
          const bw = Math.max(2.5, x1 - x0);
          let stackVal = 0;
          activeMetas.forEach(s => {
            const r = b.perSeries[s.id + '_rate'] || 0;
            if (r <= 0.02) return;
            const yTop = toY(stackVal + r);
            const yBot = toY(stackVal);
            const bh = Math.max(1.2, yBot - yTop);
            contentSvg += '<g data-series-id="' + escapeHtml(s.id) + '" style="transition:opacity 0.15s;">' +
              '<rect x="' + x0.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1.5" fill="' + s.stroke + '" fill-opacity="0.82" />' +
            '</g>';
            stackVal += r;
          });
        });

        activeMetas.forEach(s => {
          activeChartSeries.push({
            id: s.id,
            name: s.name,
            stroke: s.stroke,
            unit: '%/h',
            minBoundT: minT,
            maxBoundT: histEndT,
            evalAt: (t) => {
              const bk = buckets.find(b => t >= b.startT && t <= b.endT);
              return bk ? (bk.perSeries[s.id + '_rate'] || 0) : 0;
            },
            toY
          });
        });

        if (subEl) {
          subEl.textContent = 'Stacked quota burn velocity normalized to %/h (' + formatSpanHuman(bucketMs) + ' intervals, excluding reset jumps)';
        }
        if (kpiEl) {
          kpiEl.textContent = 'Peak Burst ' + peakTotalVel.toFixed(1) + '%/h · Interval ' + formatSpanHuman(bucketHours * 3600000);
        }
      }

      // === MODE 4: USER BURN (Cumulative Cross-Account Consumption Per Operator) ===
      else if (chartMode === 'users') {
        const histEndT = Math.min(nowT, maxT);
        const uSlice = userSliceForChart || computeOperatorSlice(minT, histEndT, chartMetric);
        const activeOps = uSlice.ops.filter(o => !hiddenChartIds.has(o.id));
        let peakCum = isCredits ? 50 : 25;
        activeOps.forEach(o => { if (o.totalPrimary > peakCum) peakCum = o.totalPrimary; });
        const stepRound = peakCum > 100 ? 25 : 10;
        const niceMaxCum = Math.ceil((peakCum * 1.16) / stepRound) * stepRound;
        const toY = (v) => padT + (1 - Math.max(0, Math.min(niceMaxCum, v)) / niceMaxCum) * plotH;

        [0, 0.25, 0.5, 0.75, 1].forEach(f => {
          const yv = Math.round(f * niceMaxCum);
          const y = toY(yv).toFixed(1);
          gridSvg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#1c1c21" stroke-width="1" />';
          gridSvg += '<text x="' + (padL - 8) + '" y="' + (Number(y) + 3.5) + '" fill="#71717a" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="end">' + (isCredits ? yv : (yv + '%')) + '</text>';
        });

        activeOps.forEach((op, oIdx) => {
          const gradId = 'usrGrad_' + oIdx;
          defsSvg += '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + op.stroke + '" stop-opacity="0.22" />' +
            '<stop offset="100%" stop-color="' + op.stroke + '" stop-opacity="0.0" />' +
          '</linearGradient>';

          // Build cumulative step/ramp trajectory from minT -> histEndT
          const cumNodes = [{ t: minT, val: 0 }];
          let running = 0;
          const evs = op.timelineEvents || [];
          for (let k = 0; k < evs.length; k++) {
            const ev = evs[k];
            const prevT = cumNodes[cumNodes.length - 1].t;
            // Hold flat across idle gaps >25m before active burn burst
            if (ev.t - prevT > 25 * 60000) {
              cumNodes.push({ t: Math.max(prevT + 1000, ev.t - 10 * 60000), val: running });
            }
            running += ev.val;
            cumNodes.push({ t: ev.t, val: running });
          }
          if (histEndT > cumNodes[cumNodes.length - 1].t + 1000) {
            cumNodes.push({ t: histEndT, val: running });
          }

          const sp = buildMonotoneSpline(cumNodes, toX, toY, 0, niceMaxCum);
          if (!sp) return;

          let gHtml = '';
          if (sp.pts.length > 1 && sp.areaD) {
            gHtml += '<path d="' + sp.areaD + '" fill="url(#' + gradId + ')" />';
          }
          gHtml += '<path d="' + sp.lineD + '" fill="none" stroke="' + op.stroke + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />';
          const endPt = sp.pts[sp.pts.length - 1];
          gHtml += '<circle cx="' + endPt.x.toFixed(1) + '" cy="' + endPt.y.toFixed(1) + '" r="3.2" fill="' + op.stroke + '" />';

          contentSvg += '<g data-series-id="' + escapeHtml(op.id) + '" style="transition:opacity 0.15s;">' + gHtml + '</g>';

          activeChartSeries.push({
            id: op.id,
            name: op.name,
            stroke: op.stroke,
            unit: isCredits ? ' cr' : '%',
            minBoundT: minT,
            maxBoundT: histEndT,
            evalAt: sp.evalAt,
            acctAt: (t) => {
              if (!evs.length) return op.currentAccounts[0] || op.lastAccount || '';
              let bestEv = evs[0];
              for (let k = 0; k < evs.length; k++) {
                if (evs[k].t <= t + 600000) bestEv = evs[k];
              }
              return bestEv ? bestEv.acct : '';
            },
            toY
          });
        });

        if (subEl) {
          subEl.textContent = 'Cumulative per-operator consumption across all shared accounts (' + formatSpanHuman(histSpanMs) + ' window) · Drag to zoom';
        }
        if (kpiEl) {
          const totFmt = isCredits ? (Math.round(uSlice.squadTotalPrimary) + ' cr') : (uSlice.squadTotalPrimary.toFixed(1) + '%');
          kpiEl.textContent = 'Squad Burned ' + totFmt + ' across ' + activeOps.length + (activeOps.length === 1 ? ' operator' : ' operators');
        }
      }

      activeChartGeom = { W, H, padL, padR, padT, padB, plotW, plotH, minT, maxT, nowT, domainSpan };

      document.getElementById('chartContainer').innerHTML =
        '<svg id="telemetrySvg" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%; height:auto; display:block; cursor:crosshair;">' +
          '<defs>' + defsSvg + '</defs>' +
          gridSvg +
          contentSvg +
          '<rect id="brushRect" x="0" y="' + padT + '" width="0" height="' + plotH + '" fill="rgba(56, 189, 248, 0.12)" stroke="rgba(56, 189, 248, 0.55)" stroke-width="1" style="display:none;" />' +
          '<g id="pinnedRangeOverlay" style="display:none; pointer-events:none;"></g>' +
          '<g id="scrubOverlay" style="display:none; pointer-events:none;"></g>' +
        '</svg>';

      if (hoveredSeriesId) setChartHoverSeries(hoveredSeriesId);

      const svgEl = document.getElementById('telemetrySvg');
      const overlay = document.getElementById('scrubOverlay');
      const pinnedOverlay = document.getElementById('pinnedRangeOverlay');
      const rmCard = document.getElementById('rangeMeasureCard');
      const brushEl = document.getElementById('brushRect');
      const stage = document.getElementById('chartStage');

      let dragStartSvgX = null;
      let dragShiftZoom = false;
      let isDraggingBrush = false;

      function clientToSvgX(clientX) {
        const rect = svgEl.getBoundingClientRect();
        const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * activeChartGeom.W;
        return Math.max(activeChartGeom.padL, Math.min(activeChartGeom.W - activeChartGeom.padR, raw));
      }

      function clientToSvgY(clientY) {
        const rect = svgEl.getBoundingClientRect();
        const raw = ((clientY - rect.top) / Math.max(1, rect.height)) * activeChartGeom.H;
        return Math.max(activeChartGeom.padT, Math.min(activeChartGeom.H - activeChartGeom.padB, raw));
      }

      function svgXToTime(sx) {
        return activeChartGeom.minT + ((sx - activeChartGeom.padL) / activeChartGeom.plotW) * activeChartGeom.domainSpan;
      }

      /* Compute & render interval [t1 -> t2] burn delta overlay + floating Range Measure Card */
      function renderIntervalMeasurement(t1Raw, t2Raw, isPinned) {
        const t1 = Math.max(activeChartGeom.minT, Math.min(t1Raw, t2Raw));
        const t2 = Math.min(activeChartGeom.maxT, Math.max(t1Raw, t2Raw));
        if (t2 - t1 < 15000) return;

        const x1 = activeChartGeom.padL + ((t1 - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW;
        const x2 = activeChartGeom.padL + ((t2 - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW;
        const spanW = Math.max(2, x2 - x1);
        const durSec = Math.max(1, Math.round((t2 - t1) / 1000));
        const durHrs = Math.max(0.01, (t2 - t1) / 3600000);
        const durLabel = formatShortDur(durSec);

        let ov =
          '<rect x="' + x1.toFixed(1) + '" y="' + activeChartGeom.padT + '" width="' + spanW.toFixed(1) + '" height="' + activeChartGeom.plotH + '" fill="rgba(16, 185, 129, 0.065)" />' +
          '<line x1="' + x1.toFixed(1) + '" y1="' + activeChartGeom.padT + '" x2="' + x1.toFixed(1) + '" y2="' + (activeChartGeom.padT + activeChartGeom.plotH) + '" stroke="#10b981" stroke-opacity="0.72" stroke-width="1.2" stroke-dasharray="3 2" />' +
          '<line x1="' + x2.toFixed(1) + '" y1="' + activeChartGeom.padT + '" x2="' + x2.toFixed(1) + '" y2="' + (activeChartGeom.padT + activeChartGeom.plotH) + '" stroke="#10b981" stroke-opacity="0.72" stroke-width="1.2" stroke-dasharray="3 2" />';

        const itemRows = [];
        let squadTotalBurned = 0;
        let squadTotalGw = 0;
        let squadTotalTurns = 0;

        activeChartSeries.forEach((ser) => {
          if (ser.isTotal) return;
          if (t2 < ser.minBoundT || t1 > ser.maxBoundT) return;
          const cT1 = Math.max(t1, ser.minBoundT);
          const cT2 = Math.min(t2, ser.maxBoundT);
          if (cT2 <= cT1) return;

          const v1 = ser.evalAt(cT1);
          const v2 = ser.evalAt(cT2);
          if (!Number.isFinite(v1) || !Number.isFinite(v2)) return;

          let burned = 0;
          let gwBurn = 0;
          let turns = 0;
          const opsSet = new Set();

          if (chartMode === 'headroom') {
            // Sum downward curve segments inside [cT1, cT2] so resets inside the drag span never cancel out real burn!
            const seq = ser.sessionNodeSeq || [];
            if (seq.length >= 2 && cT1 < activeChartGeom.nowT) {
              const histT2 = Math.min(cT2, activeChartGeom.nowT);
              const subPts = [{ t: cT1, val: ser.evalAt(cT1), isReset: false }];
              for (let k = 0; k < seq.length; k++) {
                if (seq[k].t > cT1 + 500 && seq[k].t < histT2 - 500) subPts.push(seq[k]);
              }
              subPts.push({ t: histT2, val: ser.evalAt(histT2), isReset: false });
              for (let k = 1; k < subPts.length; k++) {
                const diff = subPts[k - 1].val - subPts[k].val;
                if (!subPts[k].isReset && diff > 0.02) burned += diff;
              }
            }
            const evs = ser.acctEvList || [];
            for (let k = 0; k < evs.length; k++) {
              if (evs[k].t >= cT1 - 30000 && evs[k].t <= cT2 + 30000) {
                turns += 1;
                gwBurn += evs[k].gw || 0;
                if (evs[k].op) opsSet.add(evs[k].op);
              }
            }
            if (opsSet.size === 0 && ser.firstSyncedT && cT1 < ser.firstSyncedT - 5000 && burned > 0.2) {
              opsSet.add('Pre-sync');
            }
          } else if (chartMode === 'users') {
            burned = Math.max(0, v2 - v1);
          } else if (chartMode === 'velocity') {
            // Integrate hourly rate across [cT1, cT2]
            const steps = 16;
            let acc = 0;
            for (let k = 0; k < steps; k++) {
              acc += ser.evalAt(cT1 + ((cT2 - cT1) * (k + 0.5)) / steps);
            }
            burned = (acc / steps) * ((cT2 - cT1) / 3600000);
          } else {
            burned = Math.max(0, v1 - v2);
          }

          const netDelta = v2 - v1;
          if (burned >= 0.15 || Math.abs(netDelta) >= 0.35) {
            squadTotalBurned += burned;
            squadTotalGw += gwBurn;
            squadTotalTurns += turns;

            if (chartMode !== 'velocity') {
              const y1 = ser.toY(v1);
              const y2 = ser.toY(v2);
              const sx1 = activeChartGeom.padL + ((cT1 - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW;
              const sx2 = activeChartGeom.padL + ((cT2 - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW;
              ov +=
                '<line x1="' + sx1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + sx2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + ser.stroke + '" stroke-width="1.2" stroke-opacity="0.55" stroke-dasharray="2 2" />' +
                '<circle cx="' + sx1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="3" fill="#09090b" stroke="' + ser.stroke + '" stroke-width="1.7" />' +
                '<circle cx="' + sx2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="3" fill="' + ser.stroke + '" stroke="#09090b" stroke-width="1.2" />';
            }

            itemRows.push({
              ser,
              v1,
              v2,
              burned,
              netDelta,
              rateHr: burned / durHrs,
              gwBurn,
              turns,
              ops: Array.from(opsSet)
            });
          }
        });

        itemRows.sort((a, b) => b.burned - a.burned || Math.abs(b.netDelta) - Math.abs(a.netDelta));

        // Top dimension span banner inside SVG
        const unit = isCredits ? ' cr' : '%';
        const totBadgeTxt = squadTotalBurned >= 0.15
          ? ('-' + (isCredits ? Math.round(squadTotalBurned) + ' cr' : squadTotalBurned.toFixed(1) + '%') + ' · ' + durLabel)
          : durLabel;
        const midX = (x1 + x2) / 2;
        const topY = activeChartGeom.padT + 11;
        if (spanW >= 26) {
          const pillW = Math.min(Math.max(66, totBadgeTxt.length * 6.4 + 14), activeChartGeom.plotW - 8);
          const pillX = Math.max(activeChartGeom.padL + 2, Math.min(activeChartGeom.W - activeChartGeom.padR - pillW - 2, midX - pillW / 2));
          ov +=
            '<line x1="' + (x1 + 2).toFixed(1) + '" y1="' + topY + '" x2="' + (x2 - 2).toFixed(1) + '" y2="' + topY + '" stroke="#10b981" stroke-opacity="0.6" stroke-width="1" />' +
            '<rect x="' + pillX.toFixed(1) + '" y="' + (topY - 8) + '" width="' + pillW.toFixed(1) + '" height="16" rx="4" fill="#09090b" stroke="#10b981" stroke-opacity="0.7" stroke-width="1" />' +
            '<text x="' + (pillX + pillW / 2).toFixed(1) + '" y="' + (topY + 3.3) + '" fill="#6ee7b7" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" text-anchor="middle">' + escapeHtml(totBadgeTxt) + '</text>';
        }

        pinnedOverlay.innerHTML = ov;
        pinnedOverlay.style.display = 'block';

        const fmtClock = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const spanClockStr = fmtClock(t1) + ' – ' + fmtClock(t2);
        const headRightHtml = isPinned
          ? ('<span class="rm-actions">' +
              '<button type="button" class="rm-btn" onclick="zoomToPinnedRange(event)">Zoom Here</button>' +
              '<button type="button" class="rm-btn" style="padding:0 5px;" onclick="clearPinnedRange()" title="Clear (Esc)">&times;</button>' +
            '</span>')
          : '<span style="color:var(--fg-subtle);">Release to pin</span>';

        let bodyRowsHtml = '';
        if (itemRows.length === 0) {
          bodyRowsHtml = '<div style="color:var(--fg-subtle);padding:3px 0;">0.0% quota burned in this interval</div>';
        } else {
          bodyRowsHtml = itemRows.map((it) => {
            const bStr = isCredits
              ? ('-' + Math.round(it.burned) + ' cr')
              : (it.burned >= 0.1 ? ('-' + it.burned.toFixed(1) + '%') : ((it.netDelta > 0 ? '+' : '') + it.netDelta.toFixed(1) + '%'));
            const spanVals = chartMode === 'velocity'
              ? (it.rateHr.toFixed(1) + '%/h avg')
              : (isCredits
                  ? (Math.round(it.v1) + ' \u2192 ' + Math.round(it.v2) + ' cr')
                  : (it.v1.toFixed(1) + '% \u2192 ' + it.v2.toFixed(1) + '%'));
            const metaParts = [spanVals];
            if (!isCredits && it.burned >= 0.3 && chartMode !== 'velocity') {
              metaParts.push(it.rateHr.toFixed(0) + '%/h');
            }
            if (it.turns > 0) metaParts.push(it.turns + (it.turns === 1 ? ' turn' : ' turns'));
            if (it.ops.length > 0) metaParts.push(it.ops.join(', '));

            return '<div style="margin-top:5px;">' +
              '<div class="rm-row">' +
                '<span style="display:inline-flex;align-items:center;gap:6px;color:var(--fg-secondary);font-weight:500;">' +
                  '<span style="width:6px;height:6px;border-radius:50%;background:' + it.ser.stroke + ';"></span>' +
                  escapeHtml(it.ser.name) +
                '</span>' +
                '<span class="mono" style="font-weight:600;color:' + (it.burned >= 0.1 ? '#fca5a5' : 'var(--fg)') + ';">' + escapeHtml(bStr) + '</span>' +
              '</div>' +
              '<div class="rm-sub">' + escapeHtml(metaParts.join(' · ')) + '</div>' +
            '</div>';
          }).join('');
        }

        const footParts = [];
        if (!isCredits && squadTotalGw >= 0.1) footParts.push('-' + squadTotalGw.toFixed(1) + '% wk');
        if (squadTotalTurns > 0) footParts.push(squadTotalTurns + (squadTotalTurns === 1 ? ' turn' : ' turns'));
        const footHtml = (itemRows.length >= 2 || footParts.length > 0)
          ? ('<div class="rm-foot">' +
              '<span>Interval Burn: <b style="color:var(--fg);">' + (isCredits ? ('-' + Math.round(squadTotalBurned) + ' cr') : ('-' + squadTotalBurned.toFixed(1) + '%')) + '</b></span>' +
              '<span>' + escapeHtml(footParts.join(' · ')) + '</span>' +
            '</div>')
          : '';

        if (rmCard) {
          rmCard.innerHTML =
            '<div class="rm-head">' +
              '<span>' + escapeHtml(spanClockStr) + ' · <span class="rm-dur">' + escapeHtml(durLabel) + '</span></span>' +
              headRightHtml +
            '</div>' +
            bodyRowsHtml +
            footHtml;
          rmCard.classList.toggle('pinned', Boolean(isPinned));
          rmCard.style.display = 'block';

          const stageRect = stage.getBoundingClientRect();
          const svgRect = svgEl.getBoundingClientRect();
          const scalePx = Math.max(1, svgRect.width) / activeChartGeom.W;
          const x2Px = x2 * scalePx;
          const x1Px = x1 * scalePx;
          const cardW = rmCard.offsetWidth || 256;
          let leftPx = x2Px + 12;
          if (leftPx + cardW + 10 > stageRect.width) {
            leftPx = Math.max(8, x1Px - cardW - 12);
          }
          rmCard.style.left = leftPx.toFixed(0) + 'px';
        }
      }

      if (pinnedRange) {
        renderIntervalMeasurement(pinnedRange.minT, pinnedRange.maxT, true);
      } else if (rmCard) {
        rmCard.style.display = 'none';
        rmCard.classList.remove('pinned');
      }

      svgEl.ondblclick = () => {
        if (pinnedRange) clearPinnedRange();
        if (chartZoom) resetChartZoom();
      };

      svgEl.onpointerdown = (ev) => {
        if (ev.button !== 0) return;
        dragStartSvgX = clientToSvgX(ev.clientX);
        dragShiftZoom = Boolean(ev.shiftKey);
        isDraggingBrush = false;
        svgEl.setPointerCapture(ev.pointerId);
      };

      svgEl.onpointermove = (ev) => {
        if (!activeChartGeom || activeChartSeries.length === 0) return;
        const clampedX = clientToSvgX(ev.clientX);
        const clampedY = clientToSvgY(ev.clientY);

        if (dragStartSvgX !== null) {
          const dist = Math.abs(clampedX - dragStartSvgX);
          if (dist > 6 || isDraggingBrush) {
            isDraggingBrush = true;
            overlay.style.display = 'none';
            tt.style.display = 'none';
            if (dragShiftZoom) {
              pinnedOverlay.style.display = 'none';
              if (rmCard) rmCard.style.display = 'none';
              const bx = Math.min(dragStartSvgX, clampedX);
              const bw = Math.abs(clampedX - dragStartSvgX);
              brushEl.setAttribute('x', bx.toFixed(1));
              brushEl.setAttribute('width', bw.toFixed(1));
              brushEl.style.display = 'block';
            } else {
              brushEl.style.display = 'none';
              const tStart = svgXToTime(dragStartSvgX);
              const tCur = svgXToTime(clampedX);
              renderIntervalMeasurement(tStart, tCur, false);
            }
            return;
          }
        }

        if (pinnedRange) {
          overlay.style.display = 'none';
          tt.style.display = 'none';
          return;
        }

        const hoverT = svgXToTime(clampedX);
        const isFuture = hoverT > activeChartGeom.nowT + 15000;

        let overlaySvg = '<line x1="' + clampedX.toFixed(1) + '" y1="' + activeChartGeom.padT + '" x2="' + clampedX.toFixed(1) + '" y2="' + (activeChartGeom.padT + activeChartGeom.plotH) + '" stroke="#71717a" stroke-width="1" stroke-dasharray="3 3" />';

        const evaluated = [];
        activeChartSeries.forEach((ser) => {
          if (hoverT < ser.minBoundT - 60000 || hoverT > ser.maxBoundT + 60000) return;
          const v = ser.evalAt(hoverT);
          if (v === null || v === undefined || !Number.isFinite(v)) return;
          const cy = ser.toY(v);
          evaluated.push({ ser, val: v, cy });
        });

        if (evaluated.length === 0) {
          overlay.style.display = 'none';
          tt.style.display = 'none';
          return;
        }

        // Detect active Contiguous Burn Session under cursor for automatic "↕ -XX.X%" Gap Bracket
        let activeGapMatch = null;
        if (chartMode === 'headroom' && !isFuture) {
          const gapPadMs = Math.max(120000, activeChartGeom.domainSpan * 0.012);
          const candidates = [];
          evaluated.forEach(({ ser, val, cy }) => {
            if (hoveredSeriesId && ser.id !== hoveredSeriesId) return;
            const bList = ser.burnSessions || [];
            for (let k = 0; k < bList.length; k++) {
              const sess = bList[k];
              if (hoverT >= sess.startT - gapPadMs && hoverT <= sess.endT + gapPadMs) {
                const yDist = Math.abs(cy - clampedY);
                candidates.push({ ser, sess, val, cy, yDist });
              }
            }
          });
          if (candidates.length > 0) {
            candidates.sort((a, b) => a.yDist - b.yDist || b.sess.dropVal - a.sess.dropVal);
            activeGapMatch = candidates[0];
          }
        }

        if (activeGapMatch) {
          const gSer = activeGapMatch.ser;
          const gSess = activeGapMatch.sess;
          const xS = Math.max(activeChartGeom.padL, activeChartGeom.padL + ((gSess.startT - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW);
          const xE = Math.min(activeChartGeom.W - activeChartGeom.padR, activeChartGeom.padL + ((gSess.endT - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW);
          const xF = Math.min(activeChartGeom.W - activeChartGeom.padR, activeChartGeom.padL + ((gSess.floorT - activeChartGeom.minT) / activeChartGeom.domainSpan) * activeChartGeom.plotW);
          const yP = gSer.toY(gSess.peakVal);
          const yF = gSer.toY(gSess.floorVal);
          const boxH = Math.max(2, yF - yP);
          const boxW = Math.max(2, xE - xS);
          const placeLeft = xE > activeChartGeom.W - activeChartGeom.padR - 118;
          const xBrk = placeLeft ? Math.max(activeChartGeom.padL + 6, xS - 7) : Math.min(activeChartGeom.W - activeChartGeom.padR - 6, xE + 7);
          const durTxt = formatShortDur(Math.round(gSess.durMs / 1000));
          const dropTxt = (gSer.unit === ' cr' ? ('-' + Math.round(gSess.dropVal) + ' cr') : ('-' + gSess.dropVal.toFixed(1) + '%')) + ' · ' + durTxt;
          const pillW = dropTxt.length * 5.9 + 14;
          const yMid = (yP + yF) / 2;
          const pillX = placeLeft
            ? Math.max(activeChartGeom.padL + 2, xBrk - pillW - 5)
            : Math.min(activeChartGeom.W - activeChartGeom.padR - pillW - 2, xBrk + 5);

          overlaySvg =
            '<rect x="' + xS.toFixed(1) + '" y="' + yP.toFixed(1) + '" width="' + boxW.toFixed(1) + '" height="' + boxH.toFixed(1) + '" rx="2" fill="' + gSer.stroke + '" fill-opacity="0.065" />' +
            '<line x1="' + Math.min(xS, xBrk).toFixed(1) + '" y1="' + yP.toFixed(1) + '" x2="' + Math.max(xE, xBrk).toFixed(1) + '" y2="' + yP.toFixed(1) + '" stroke="' + gSer.stroke + '" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2.5 2.5" />' +
            '<line x1="' + Math.min(xS, xBrk).toFixed(1) + '" y1="' + yF.toFixed(1) + '" x2="' + Math.max(xE, xBrk).toFixed(1) + '" y2="' + yF.toFixed(1) + '" stroke="' + gSer.stroke + '" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2.5 2.5" />' +
            '<line x1="' + xBrk.toFixed(1) + '" y1="' + yP.toFixed(1) + '" x2="' + xBrk.toFixed(1) + '" y2="' + yF.toFixed(1) + '" stroke="' + gSer.stroke + '" stroke-width="1.35" />' +
            '<line x1="' + (xBrk - 3.5).toFixed(1) + '" y1="' + yP.toFixed(1) + '" x2="' + (xBrk + 3.5).toFixed(1) + '" y2="' + yP.toFixed(1) + '" stroke="' + gSer.stroke + '" stroke-width="1.35" />' +
            '<line x1="' + (xBrk - 3.5).toFixed(1) + '" y1="' + yF.toFixed(1) + '" x2="' + (xBrk + 3.5).toFixed(1) + '" y2="' + yF.toFixed(1) + '" stroke="' + gSer.stroke + '" stroke-width="1.35" />' +
            '<circle cx="' + xS.toFixed(1) + '" cy="' + yP.toFixed(1) + '" r="2.4" fill="#09090b" stroke="' + gSer.stroke + '" stroke-width="1.4" />' +
            '<circle cx="' + xF.toFixed(1) + '" cy="' + yF.toFixed(1) + '" r="2.4" fill="#09090b" stroke="' + gSer.stroke + '" stroke-width="1.4" />' +
            '<rect x="' + pillX.toFixed(1) + '" y="' + (yMid - 8.5).toFixed(1) + '" width="' + pillW.toFixed(1) + '" height="17" rx="4" fill="rgba(9, 9, 11, 0.94)" stroke="' + gSer.stroke + '" stroke-opacity="0.72" stroke-width="1" />' +
            '<text x="' + (pillX + pillW / 2).toFixed(1) + '" y="' + (yMid + 3.3).toFixed(1) + '" fill="#f4f4f5" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" text-anchor="middle">\u2195 ' + escapeHtml(dropTxt) + '</text>' +
            overlaySvg;
        }

        evaluated.sort((a, b) => (b.ser.isTotal ? 1 : 0) - (a.ser.isTotal ? 1 : 0) || (b.val - a.val));

        let rowsHtml = '';
        evaluated.forEach(({ ser, val, cy }) => {
          if (chartMode !== 'velocity' && (!ser.isTotal || activeChartSeries.length > 2)) {
            overlaySvg += '<circle cx="' + clampedX.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4.2" fill="#09090b" stroke="' + ser.stroke + '" stroke-width="2" />';
          }
          const valStr = ser.unit === ' cr' ? (Math.round(val) + ' cr') : (val.toFixed(1) + ser.unit);
          let deltaTag = '';
          if (chartMode === 'users' && typeof ser.acctAt === 'function') {
            const viaAcct = ser.acctAt(hoverT);
            if (viaAcct) deltaTag = '<span class="tt-delta">via ' + escapeHtml(viaAcct) + '</span>';
          } else if (chartMode === 'headroom' && ser.unit === '%' && !isFuture) {
            const lookbackMs = 15 * 60 * 1000;
            const prevT = Math.max(ser.minBoundT, hoverT - lookbackMs);
            const dtHr = (hoverT - prevT) / 3600000;
            const vPrev = ser.evalAt(prevT);
            const diffHr = dtHr >= 0.025 ? ((val - vPrev) / dtHr) : 0;
            const whoInfo = typeof ser.whoAt === 'function' ? ser.whoAt(hoverT) : null;
            const tagParts = [];
            if (whoInfo && whoInfo.op && (diffHr <= -0.8 || whoInfo.op === 'Pre-sync')) {
              tagParts.push(escapeHtml(whoInfo.op + (whoInfo.mod ? (' · ' + whoInfo.mod) : '')));
            }
            if (diffHr <= -0.8) {
              tagParts.push(Math.max(-240, diffHr).toFixed(0) + '%/h');
            }
            if (tagParts.length > 0) {
              deltaTag = '<span class="tt-delta">' + tagParts.join(' · ') + '</span>';
            }
          }
          rowsHtml += '<div class="tt-row">' +
            '<span style="display:inline-flex;align-items:center;gap:6px;color:' + (ser.isTotal ? 'var(--fg)' : 'var(--fg-secondary)') + ';font-weight:' + (ser.isTotal ? '600' : '400') + ';">' +
              '<span style="width:6px;height:6px;border-radius:50%;background:' + ser.stroke + ';"></span>' +
              escapeHtml(ser.name) +
            '</span>' +
            '<span style="display:inline-flex;align-items:center;gap:6px;">' +
              deltaTag +
              '<span class="mono" style="font-weight:600;color:var(--fg);">' + valStr + '</span>' +
            '</span>' +
          '</div>';

          if (activeGapMatch && activeGapMatch.ser.id === ser.id) {
            const gs = activeGapMatch.sess;
            const soFar = Math.max(0, gs.peakVal - val);
            const durS = formatShortDur(Math.round(gs.durMs / 1000));
            const isCrU = ser.unit === ' cr';
            const soFarFmt = isCrU ? ('-' + Math.round(soFar) + ' cr') : ('-' + soFar.toFixed(1) + '%');
            const totDropFmt = isCrU ? ('-' + Math.round(gs.dropVal) + ' cr') : ('-' + gs.dropVal.toFixed(1) + '%');
            const rangeValsFmt = isCrU
              ? (Math.round(gs.peakVal) + '\u2192' + Math.round(gs.floorVal))
              : (gs.peakVal.toFixed(0) + '%\u2192' + gs.floorVal.toFixed(0) + '%');
            const extraBits = [];
            if (!isCrU && gs.gwBurn >= 0.1) extraBits.push('-' + gs.gwBurn.toFixed(1) + '% wk');
            if (gs.turns > 0) extraBits.push(gs.turns + (gs.turns === 1 ? ' turn' : ' turns'));
            if (gs.op) extraBits.push(gs.op);

            rowsHtml += '<div class="tt-session-box" style="border-left-color:' + ser.stroke + ';">' +
              '<div>Gap (' + escapeHtml(durS) + '): <b>' + escapeHtml(soFarFmt) + '</b> here · <b>' + escapeHtml(totDropFmt) + '</b> session (' + escapeHtml(rangeValsFmt) + ')</div>' +
              (extraBits.length > 0 ? ('<div style="color:var(--fg-subtle);font-size:9.5px;">' + escapeHtml(extraBits.join(' · ')) + '</div>') : '') +
            '</div>';
          }
        });

        overlay.innerHTML = overlaySvg;
        overlay.style.display = 'block';

        const dtStr = new Date(hoverT).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
        const futureBadge = isFuture
          ? ('<span class="tt-badge">+' + escapeHtml(formatShortDur(Math.round((hoverT - activeChartGeom.nowT) / 1000))) + '</span>')
          : '';
        tt.innerHTML = '<div class="tt-time"><span>' + escapeHtml(dtStr) + '</span>' + futureBadge + '</div>' + rowsHtml;
        tt.style.display = 'block';

        const stageRect = stage.getBoundingClientRect();
        const pxLeft = ev.clientX - stageRect.left;
        const ttWidth = tt.offsetWidth || 216;
        const leftPos = (pxLeft + ttWidth + 20 > stageRect.width) ? Math.max(6, pxLeft - ttWidth - 14) : (pxLeft + 14);
        tt.style.left = leftPos.toFixed(0) + 'px';
      };

      function finishBrush(ev) {
        if (dragStartSvgX === null) return;
        const endX = clientToSvgX(ev.clientX);
        const wasBrush = isDraggingBrush;
        const wasShift = dragShiftZoom;
        const startX = dragStartSvgX;
        dragStartSvgX = null;
        dragShiftZoom = false;
        isDraggingBrush = false;
        brushEl.style.display = 'none';

        if (wasBrush && Math.abs(endX - startX) > 8) {
          const t1 = svgXToTime(Math.min(startX, endX));
          const t2 = svgXToTime(Math.max(startX, endX));
          if (wasShift) {
            if (t2 - t1 >= 120000) {
              pinnedRange = null;
              chartZoom = { minT: t1, maxT: t2 };
              if (viewMode === 'analysis') renderDashboard();
              renderChart();
            }
          } else if (t2 - t1 >= 30000) {
            pinnedRange = { minT: t1, maxT: t2 };
            renderIntervalMeasurement(t1, t2, true);
          }
        } else if (!wasBrush && pinnedRange) {
          clearPinnedRange();
        }
      }

      svgEl.onpointerup = finishBrush;
      svgEl.onpointercancel = () => {
        dragStartSvgX = null;
        dragShiftZoom = false;
        isDraggingBrush = false;
        brushEl.style.display = 'none';
        if (pinnedRange) {
          renderIntervalMeasurement(pinnedRange.minT, pinnedRange.maxT, true);
        } else {
          pinnedOverlay.style.display = 'none';
          if (rmCard) rmCard.style.display = 'none';
        }
      };

      svgEl.onpointerleave = () => {
        if (!isDraggingBrush) {
          overlay.style.display = 'none';
          tt.style.display = 'none';
        }
      };
    }

    (async function init() {
      window.bindMagneticButtons();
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
        window.updateSpotlightCoordinates();
      }

      function refreshOnFocusIfStale() {
        if (
          !document.hidden &&
          activeRoomCode &&
          !openMenuMemberId &&
          !renamingMemberId &&
          Date.now() - lastFetchClientMs > 2500
        ) {
          refreshRoom(false);
        }
      }
      document.addEventListener('visibilitychange', refreshOnFocusIfStale);
      window.addEventListener('focus', refreshOnFocusIfStale);

      pollTimer = setInterval(() => {
        if (activeRoomCode && !openMenuMemberId && !renamingMemberId) refreshRoom(false);
      }, 30000);

      tickTimer = setInterval(() => {
        if (activeRoomCode && roomData && !openMenuMemberId && !renamingMemberId) tickLiveDomOnly();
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
