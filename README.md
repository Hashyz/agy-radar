<div align="center">

<img src="plugin/assets/logo.svg" width="92" height="92" alt="agy-radar logo" />

# agy-radar — Antigravity Quota Radar

**Zero-cost (`$0/mo`), zero-token shared usage, quota & AI credit radar for Google Antigravity teams and friend groups.**

[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Zero Tokens](https://img.shields.io/badge/Token%20Cost-0%20Tokens-22c55e)](#how-it-works-0-tokens--strict-privacy)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Hashyz/agy-radar/tree/main/worker)

</div>

---

## Why `agy-radar`?

When coding with friends or teammates in **Google Antigravity** (IDE, Desktop 2.0, or `agy` CLI), everyone has rolling **5-hour** and **Weekly** model limits across **Gemini Models** and **Claude & GPT Models**, plus **AI Credits**.

`agy-radar` lets your group spin up a private, serverless radar in under 60 seconds so you and your friends can check:
- **Live Quota Rings**: Exact `% left` for Gemini (5h + Weekly) and Claude/GPT (5h + Weekly), styled right after Antigravity's native *View Usage* popover.
- **Live 1-Second Reset Timers & Offline Auto-Reset**: Even when a friend's PC is asleep or powered off, `agy-radar` automatically marks their bucket back at `100%` the instant its `reset_time` timestamp passes.
- **7-Day Burn Rate & History Charts**: Visual quota burn trajectories and pace estimates (e.g., `~18h left at 4.2%/d` vs `On track`).
- **Two Native Surfaces**:
  1. **Web Dashboard** (desktop & mobile browser, optional browser notifications + Discord / Telegram webhooks).
  2. **Antigravity Plugin (`agy-radar`)**: Native MCP App inside Antigravity's **Side Pane (`+` → Quota Radar)** and **Left Sidebar**, plus chat tools (*"Who has the most Gemini 5h quota left right now?"*) and an automatic post-turn `Stop` hook.
- **1-Line Friend Onboarding**: Each deployed server dynamically hosts `/install.ps1` (Windows) and `/install.sh` (macOS/Linux) with your Worker URL and Room Invite Code baked in.

---

## How It Works (0 Tokens & Strict Privacy)

```mermaid
flowchart LR
    subgraph Client["Each Friend's PC / Mac"]
        Hook["Antigravity Stop Hook (after every prompt)"]
        MCP["MCP Server + 5m Sync"]
        CLI["Official CLI: agy usage --json + /credits"]
        Pane["Antigravity Side Pane & Sidebar UI"]
        Hook --> CLI
        MCP --> CLI
        Pane <--> MCP
    end

    subgraph CF["Your Cloudflare Free Tier ($0/mo)"]
        Worker["agy-radar Worker (API + Web UI + Installer)"]
        D1[("Cloudflare D1 SQLite")]
        Cron["5m Cron Reset Detector"]
        Worker <--> D1
        Cron --> Worker
    end

    CLI -- "HTTPS Push (SHA-256 Member Token)" --> Worker
    MCP -- "HTTPS Pull (Invite Code)" --> Worker
```

- **Zero Token Cost**: Queries Antigravity's official local CLI (`agy usage --json` and `agy -p "/credits" --output-format json`), which reads quota metadata directly with `total_tokens: 0`.
- **Strict Privacy by Design**: Only transmits your chosen `displayName`, quota percentages, `reset_time` timestamps, remaining AI credits, and active `modelName`. **Prompts (`lastUserInput`), conversation IDs, transcripts, and workspace file paths are never read or sent.**

---

## Quickstart: Deploy Your Own Server (`$0/mo`)

### Option A — 1-Click Deploy Button

Click the **Deploy to Cloudflare** button at the top of this README (pointing at `worker/`). Wrangler 4 automatically provisions your `agy-radar-db` D1 database, and `agy-radar` auto-initializes all SQLite tables on first request!

### Option B — 1-Command CLI Deploy (Auto-Configures Your Local Plugin Too)

Prerequisites: [Node.js 20+](https://nodejs.org/) and the [Antigravity CLI (`agy`)](https://antigravity.google/docs/install) signed in on your machine.

```bash
git clone https://github.com/Hashyz/agy-radar.git
cd agy-radar
npm install
cd worker && npm install && cd ..
npm run deploy
```

`npm run deploy` will:
1. Bundle the self-contained Antigravity plugin & MCP App UI,
2. Authenticate Wrangler via browser OAuth (if needed) and provision your Cloudflare D1 database (`agy-radar-db`),
3. Deploy your `https://agy-radar.<your-subdomain>.workers.dev` server,
4. Create your first room (`Antigravity Squad`), install `~/.gemini/config/plugins/agy-radar` locally, sync your live quota, and print your **1-line friend invite commands**!

---

## Inviting Friends (1-Line Install)

Open your live Web Dashboard, click **`+ Invite Friend / Plugin`**, and send your friend the command for their OS:

**Windows (PowerShell):**
```powershell
curl.exe -fsSL "https://agy-radar.<your-domain>/install.ps1?invite=AGY-XXXXXX" | Out-String | iex
```

**macOS / Linux:**
```bash
curl -fsSL "https://agy-radar.<your-subdomain>.workers.dev/install.sh?invite=AGY-XXXXXX" | sh
```

That single line installs the `agy-radar` plugin into `~/.gemini/config/plugins/agy-radar` (zero `npm install` needed on friends' machines), joins your room with a unique per-member token, and syncs their initial usage immediately.

---

## Optional: Unblocked Vercel Edge Gateway (`gateway/`)

If your ISP blocks Cloudflare's free `*.workers.dev` IP range (`104.21.x.x` / `172.67.x.x`), deploy the included zero-cost **Vercel Edge Gateway** (`gateway/`) in front of your Worker. It serves your dashboard, API, and 1-line installers from Vercel's AWS Anycast IP while keeping your Cloudflare D1 database and Cron triggers intact:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHashyz%2Fagy-radar%2Ftree%2Fmain%2Fgateway&env=UPSTREAM_WORKER_URL&envDescription=Your%20Cloudflare%20Worker%20URL%20(e.g.%20https%3A%2F%2Fagy-radar.you.workers.dev)&project-name=agy-radar)

---

## Optional Discord & Telegram Alerts

Click **`⚙ Alerts & Settings`** on your Web Dashboard to configure:
- **Browser Notifications** when any member's 5h quota drops below threshold (default `15%`) or resets to `100%`.
- **Discord Webhook URL** or **Telegram Bot Token + Chat ID** — powered by Cloudflare Cron Triggers (`*/5 * * * *`) so `"⚡ Quota Reset to 100%!"` notifications fire on time even when everyone's computer is turned off.

---

## Repository Structure

```text
agy-radar/
├── worker/                         # Cloudflare Worker + D1 + Web Dashboard
│   ├── wrangler.toml               # Worker config, Cron trigger, auto-provisioned D1 binding
│   ├── schema.sql                  # D1 SQLite schema (rooms, members, usage_snapshots, alert_events)
│   └── src/
│       ├── index.ts                # Worker entrypoint & Cron handler
│       ├── api.ts                  # Room/member REST API, offline reset math & burn-rate engine
│       ├── alerts.ts               # Deduplicated Discord & Telegram webhook dispatcher
│       ├── dashboard.ts            # Responsive dark-mode Web Dashboard
│       └── installer.ts            # Dynamic /install.ps1, /install.sh & /plugin-bundle.json
├── plugin/                         # Antigravity Plugin ("agy-radar")
│   ├── plugin.json                 # Plugin manifest
│   ├── mcp_config.json             # Launches Node MCP server
│   ├── hooks.json                  # Post-turn Stop hook for instant 0-token sync
│   ├── skills/quota-radar/SKILL.md # Agent skill for checking friends' usage in chat
│   ├── ui/app.html                 # Bundled single-file MCP App UI
│   └── bin/                        # Self-contained collector, Stop hook & MCP stdio server
├── src/                            # Unbundled MCP server & @modelcontextprotocol/ext-apps UI source
└── scripts/                        # Build, local plugin installer, and 1-command Cloudflare deployer
```

---

## License

Released under the [MIT License](LICENSE).
