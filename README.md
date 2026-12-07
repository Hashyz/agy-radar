<div align="center">

<p>
  <img src="assets/banner.svg" width="100%" alt="agy-radar — Antigravity Quota Radar" />
</p>

<p>
  <a href="https://agy-radar.vercel.app"><img src="https://img.shields.io/badge/Live%20App-agy--radar.vercel.app-18181b?style=flat-square&logo=vercel&logoColor=white&labelColor=09090b&color=10b981" alt="Live App: agy-radar.vercel.app" /></a>
  <a href="https://vercel.com/"><img src="https://img.shields.io/badge/Edge%20Gateway-Vercel-18181b?style=flat-square&logo=vercel&logoColor=white&labelColor=09090b&color=fafafa" alt="Vercel Edge" /></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Backend-Workers%20%2B%20D1-18181b?style=flat-square&logo=cloudflare&logoColor=f38020&labelColor=09090b&color=f38020" alt="Cloudflare Workers + D1" /></a>
  <a href="#how-it-works-0-tokens--strict-privacy"><img src="https://img.shields.io/badge/Token%20Cost-0%20Tokens-18181b?style=flat-square&labelColor=09090b&color=38bdf8" alt="0 Tokens" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181b?style=flat-square&labelColor=09090b&color=a1a1aa" alt="MIT License" /></a>
</p>

<p>
  <a href="https://agy-radar.vercel.app"><img src="assets/btn-open-live.svg" height="32" alt="Open Live App (agy-radar.vercel.app)" /></a>&nbsp;&nbsp;
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/Hashyz/agy-radar/tree/main/worker"><img src="https://deploy.workers.cloudflare.com/button" height="32" alt="Deploy to Cloudflare" /></a>&nbsp;&nbsp;
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHashyz%2Fagy-radar%2Ftree%2Fmain%2Fgateway&env=UPSTREAM_WORKER_URL&envDescription=Your%20Cloudflare%20Worker%20URL%20(e.g.%20https%3A%2F%2Fagy-radar.you.workers.dev)&project-name=agy-radar"><img src="https://vercel.com/button" height="32" alt="Deploy with Vercel" /></a>
</p>

</div>

---

## Why `agy-radar`?

When coding with friends or teammates in **Google Antigravity** (IDE, Desktop 2.0, or `agy` CLI), everyone has rolling **5-hour** and **Weekly** model limits across **Gemini Models** and **Claude & GPT Models**, plus **AI Credits**.

`agy-radar` lets your squad spin up a private, serverless observability radar in under 60 seconds:
- **One-Card-Per-Account + Multi-Operator Presence**: Tracks active operators (`In use by <Name>`), simultaneous account collisions, shared Google AI Ultra family pools vs. independent pools, and freezes switched accounts cleanly at `NO SYNC`.
- **Live 1-Second Reset Timers & Offline Auto-Reset**: Even when a teammate's PC is asleep or powered off, `agy-radar` automatically restores their window to `100%` the instant its `reset_time` timestamp passes.
- **3-Mode Observability Plots (`Headroom %` · `Squad Capacity` · `Burn Velocity %/h`)**: Step/monotone telemetry curves with upcoming `100%` reset forecasts, drag-to-zoom, clickable stats legend, and 24h Table & Side-Panel sparklines.
- **Two Native Surfaces**:
  1. **Web Dashboard** (Cards & Table views, browser alerts + Discord / Telegram webhooks).
  2. **Antigravity Plugin (`agy-radar`)**: Native MCP App inside Antigravity's **Side Pane (`+` → Quota Radar)** and **Left Sidebar**, chat tools, and a 100% silent post-turn `Stop` hook.
- **1-Line Friend Onboarding**: Each deployed server dynamically hosts `/install.ps1` (Windows) and `/install.sh` (macOS/Linux) with your Worker URL and Room Invite Code baked in.

---

## How It Works (0 Tokens & Strict Privacy)

```mermaid
flowchart LR
    subgraph Client["Each Teammate's PC / Mac"]
        Hook["Silent Stop Hook (60s cooldown)"]
        MCP["MCP App Server (Side Pane UI)"]
        CLI["Official CLI: agy usage --json + /credits"]
        Pane["Antigravity Side Pane & Sidebar UI"]
        Hook --> CLI
        MCP --> CLI
        Pane <--> MCP
    end

    subgraph Edge["Free Serverless Edge ($0/mo)"]
        Vercel["Vercel Edge Gateway (*.vercel.app)"]
        Worker["agy-radar Worker (API + Web UI + Installer)"]
        D1[("Cloudflare D1 SQLite")]
        Cron["5m Cron Reset Detector"]
        Vercel <--> Worker
        Worker <--> D1
        Cron --> Worker
    end

    CLI -- "HTTPS Push (SHA-256 Member Token)" --> Vercel
    MCP -- "HTTPS Pull (Room Token)" --> Vercel
```

- **Zero Token Cost**: Queries Antigravity's official local CLI (`agy usage --json` and `agy -p "/credits" --output-format json`), which reads quota metadata directly with `total_tokens: 0`.
- **Strict Privacy by Design**: Only transmits your chosen `displayName`, masked email handle (`abcde***`), quota percentages, `reset_time` timestamps, remaining AI credits, and active `modelName`. **Prompts (`lastUserInput`), conversation IDs, transcripts, raw emails, and workspace file paths are never read or sent.**

---

## Quickstart

### Option 1 — Instant Hosted App (`agy-radar.vercel.app`, 0 Deploy Needed)

You don't need to deploy anything to use `agy-radar` with your team — each squad room is isolated by an unguessable room view token (`agyv_...`) and per-member SHA-256 bearer tokens:

1. Open **[https://agy-radar.vercel.app](https://agy-radar.vercel.app)** and click **Create Room** to get your private dashboard link and invite code (`AGY-XXXXXX`).
2. Click **`+ Invite`** in the top-right corner and run the generated 1-line installer on your machine and your friends' machines:

**Windows (PowerShell):**
```powershell
curl.exe -fsSL "https://agy-radar.vercel.app/install.ps1?invite=AGY-XXXXXX" | Out-String | iex
```

**macOS / Linux:**
```bash
curl -fsSL "https://agy-radar.vercel.app/install.sh?invite=AGY-XXXXXX" | sh
```

That single command installs the `agy-radar` plugin into `~/.gemini/config/plugins/agy-radar` (auto-bootstrapping portable Node.js & `agy` CLI on Windows if missing), joins your room, and syncs live quota immediately.

---

### Option 2 — Self-Host Your Own (`$0/mo` Cloudflare + Vercel `.vercel.app`)

#### 1-Click Buttons
1. Click **Deploy to Cloudflare** at the top of this README (`worker/`) — Wrangler 4 automatically provisions your free `agy-radar-db` D1 SQLite database.
2. *(Recommended for `.vercel.app` domain & ISP-unblocked Anycast routing)* Click **Deploy with Vercel** at the top of this README (`gateway/`) and paste your `https://agy-radar.<you>.workers.dev` URL into `UPSTREAM_WORKER_URL`. Your dashboard, API, and 1-line `/install.ps1` & `/install.sh` installers will now run natively on `https://<your-project>.vercel.app`!

#### Or 1-Command CLI Deploy
Prerequisites: [Node.js 20+](https://nodejs.org/) and the [Antigravity CLI (`agy`)](https://antigravity.google/docs/install) signed in on your machine.

```bash
git clone https://github.com/Hashyz/agy-radar.git
cd agy-radar
npm install
cd worker && npm install && cd ..
npm run deploy

# Optional: also publish your own *.vercel.app Edge Gateway
npm run deploy:vercel -- https://agy-radar.<your-subdomain>.workers.dev
```

---

## Optional Discord & Telegram Alerts

Click **`⚙ Alerts & Settings`** on your Web Dashboard to configure:
- **Browser Notifications** when any member's 5h quota drops below threshold (default `15%`) or resets to `100%`.
- **Discord Webhook URL** or **Telegram Bot Token + Chat ID** — powered by Cloudflare Cron Triggers (`*/5 * * * *`) so `"⚡ Quota Reset to 100%!"` notifications fire on time even when everyone's computer is turned off.

---

## Repository Structure

```text
agy-radar/
├── assets/                         # Vector brand kit (banner.svg & live CTA button)
├── gateway/                        # Zero-cost Vercel Edge Gateway (*.vercel.app Anycast proxy)
├── worker/                         # Cloudflare Worker + D1 + Web Dashboard
│   ├── wrangler.toml               # Worker config, Cron trigger, auto-provisioned D1 binding
│   ├── schema.sql                  # D1 SQLite schema (rooms, members, usage_snapshots, alert_events)
│   └── src/
│       ├── index.ts                # Worker entrypoint, /favicon.svg & Cron handler
│       ├── api.ts                  # Room/member REST API, pool fingerprinting & rate-limit guard
│       ├── alerts.ts               # Deduplicated Discord/Telegram alerts & 7d empty-room cleanup
│       ├── dashboard.ts            # Geist/Linear dark Web Dashboard & 3-mode Observability Plots
│       └── installer.ts            # Dynamic /install.ps1, /install.sh & /plugin-bundle.json
├── plugin/                         # Antigravity Plugin ("agy-radar")
│   ├── plugin.json                 # Plugin manifest & SVG logo
│   ├── default-server.json         # Pre-filled https://agy-radar.vercel.app public server
│   ├── mcp_config.json             # Launches Node MCP server
│   ├── hooks.json                  # Silent post-turn Stop hook (60s cooldown)
│   ├── skills/quota-radar/SKILL.md # Agent skill for checking squad usage in chat
│   ├── ui/app.html                 # Bundled single-file MCP App UI
│   └── bin/                        # Self-contained collector, silent Stop hook & MCP stdio server
├── src/                            # Unbundled MCP server & @modelcontextprotocol/ext-apps UI source
└── scripts/                        # Build, local installer, Cloudflare & Vercel deployers
```

---

## License

Released under the [MIT License](LICENSE).
