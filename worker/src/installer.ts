import { CORS_HEADERS } from './api';
import { PLUGIN_BUNDLE_VERSION, PLUGIN_FILES } from './generated-plugin-bundle';

export function handleBundleJson(): Response {
  return new Response(
    JSON.stringify({
      version: PLUGIN_BUNDLE_VERSION,
      files: PLUGIN_FILES,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...CORS_HEADERS,
      },
    }
  );
}

export function handlePowerShellInstaller(url: URL): Response {
  const origin = url.origin;
  const invite = (url.searchParams.get('invite') || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
  const presetName = (url.searchParams.get('name') || '').trim().replace(/["`$]/g, '');

  const ps1 = `# Antigravity Quota Radar (agy-radar) — 1-Line Windows Installer
& {
  try {
    $ErrorActionPreference = "Stop"
    $ServerUrl = "${origin}"
    $InviteCode = "${invite}"
    $PresetName = "${presetName}"

    Write-Host ""
    Write-Host "  ✦ Antigravity Quota Radar (agy-radar) Installer" -ForegroundColor Magenta
    Write-Host "  Server: $ServerUrl" -ForegroundColor DarkGray

    $NodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $NodeExe = if ($NodeCmd) { $NodeCmd.Source } elseif (Test-Path "C:\\Program Files\\nodejs\\node.exe") { "C:\\Program Files\\nodejs\\node.exe" } elseif (Test-Path "$env:LOCALAPPDATA\\Programs\\nodejs\\node.exe") { "$env:LOCALAPPDATA\\Programs\\nodejs\\node.exe" } else { $null }

    if (-not $NodeExe) {
      Write-Host "  [!] Node.js is required. Please install Node.js 18+ from https://nodejs.org and re-run." -ForegroundColor Red
      return
    }

    $PluginDir = Join-Path $HOME ".gemini\\config\\plugins\\agy-radar"
    $ConfigDir = Join-Path $HOME ".gemini\\config"
    $ConfigPath = Join-Path $ConfigDir "agy-radar-config.json"

    New-Item -ItemType Directory -Force -Path $PluginDir | Out-Null
    New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null

    $env:NODE_USE_ENV_PROXY = "1"
    $env:AGY_SERVER_URL = $ServerUrl
    $env:AGY_INVITE_CODE = $InviteCode
    $env:AGY_PLUGIN_DIR = $PluginDir
    $env:AGY_CONFIG_PATH = $ConfigPath

    Write-Host "  [1/3] Downloading plugin bundle..." -ForegroundColor Cyan
    $DlScript = @'
const fs = require("fs");
const path = require("path");
(async () => {
  const res = await fetch(process.env.AGY_SERVER_URL + "/plugin-bundle.json");
  if (!res.ok) throw new Error("HTTP " + res.status);
  const bundle = await res.json();
  for (const [rel, content] of Object.entries(bundle.files || {})) {
    const dest = path.join(process.env.AGY_PLUGIN_DIR, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try { fs.writeFileSync(dest, content, "utf8"); } catch {}
  }
  fs.writeFileSync(
    path.join(process.env.AGY_PLUGIN_DIR, "default-server.json"),
    JSON.stringify({ serverUrl: process.env.AGY_SERVER_URL, defaultInviteCode: process.env.AGY_INVITE_CODE || "" }, null, 2)
  );
})().catch(e => { console.error(e.message || e); process.exit(1); });
'@
    $DlScript | & $NodeExe -
    if ($LASTEXITCODE -ne 0) { throw "Failed to download plugin bundle from $ServerUrl" }

    $ExistingConfig = $null
    if (Test-Path $ConfigPath) {
      try { $ExistingConfig = Get-Content $ConfigPath -Raw | ConvertFrom-Json } catch {}
    }

    $AlreadyJoinedSame = $ExistingConfig -and ($ExistingConfig.serverUrl -eq $ServerUrl) -and $ExistingConfig.memberToken -and ((-not $InviteCode) -or ($ExistingConfig.inviteCode -eq $InviteCode))

    if ($AlreadyJoinedSame) {
      Write-Host "  [2/3] Keeping existing member profile ($($ExistingConfig.displayName)) in room $($ExistingConfig.inviteCode)." -ForegroundColor Green
    } elseif ($InviteCode) {
      $DefaultNick = if ($PresetName) { $PresetName } elseif ($env:USERNAME) { $env:USERNAME } else { "Friend" }
      $DisplayName = $DefaultNick
      if ([Environment]::UserInteractive -and (-not $PresetName)) {
        try {
          $InputName = Read-Host "  Enter your display name for the dashboard [$DefaultNick]"
          if ($InputName -and $InputName.Trim()) { $DisplayName = $InputName.Trim() }
        } catch {}
      }
      Write-Host "  [2/3] Joining room $InviteCode as '$DisplayName'..." -ForegroundColor Cyan
      $env:AGY_DISPLAY_NAME = $DisplayName
      $JoinScript = @'
const fs = require("fs");
(async () => {
  const res = await fetch(process.env.AGY_SERVER_URL + "/api/rooms/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inviteCode: process.env.AGY_INVITE_CODE, displayName: process.env.AGY_DISPLAY_NAME })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Join failed");
  const nextCfg = {
    serverUrl: process.env.AGY_SERVER_URL,
    roomId: data.room.id,
    roomName: data.room.name,
    inviteCode: data.room.inviteCode,
    viewToken: data.room.viewToken,
    dashboardUrl: data.room.dashboardUrl,
    memberId: data.member.id,
    displayName: data.member.displayName,
    avatarColor: data.member.avatarColor,
    memberToken: data.member.memberToken
  };
  fs.writeFileSync(process.env.AGY_CONFIG_PATH, JSON.stringify(nextCfg, null, 2));
  console.log("  Joined room: " + data.room.name);
})().catch(e => { console.error(e.message || e); process.exit(1); });
'@
      $JoinScript | & $NodeExe -
      if ($LASTEXITCODE -ne 0) { throw "Failed to join room $InviteCode" }
    } else {
      if (-not $ExistingConfig) {
        $Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        $InitCfg = @{ serverUrl = $ServerUrl } | ConvertTo-Json
        [System.IO.File]::WriteAllText($ConfigPath, $InitCfg, $Utf8NoBom)
      }
      Write-Host "  [2/3] Plugin configured with server $ServerUrl (create or join a room in Antigravity Quota Radar panel)." -ForegroundColor Yellow
    }

    Write-Host "  [3/3] Syncing your live Antigravity quota & credits..." -ForegroundColor Cyan
    try {
      & $NodeExe (Join-Path $PluginDir "bin\\collector.mjs") --push
    } catch {
      Write-Host "  (Initial sync skipped — will sync automatically on your next Antigravity turn.)" -ForegroundColor DarkYellow
    }

    Write-Host ""
    Write-Host "  ✅ Installed! Open Antigravity -> Side Pane (+) -> 'Quota Radar' anytime." -ForegroundColor Green
    if (Test-Path $ConfigPath) {
      try {
        $FinalCfg = Get-Content $ConfigPath -Raw | ConvertFrom-Json
        if ($FinalCfg.dashboardUrl) {
          Write-Host "  🌐 Web Dashboard: $($FinalCfg.dashboardUrl)" -ForegroundColor Cyan
        }
      } catch {}
    }
  } catch {
    Write-Host ""
    Write-Host "  [!] Installer Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Tip: If your network blocks *.workers.dev directly, run this inside Antigravity's terminal (Ctrl+\`) or turn on your VPN/Proxy." -ForegroundColor Yellow
  }
  if ([Environment]::UserInteractive) {
    Write-Host ""
    try { Read-Host "  Press Enter to finish" | Out-Null } catch {}
  }
}
`;

  return new Response(ps1, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

export function handleBashInstaller(url: URL): Response {
  const origin = url.origin;
  const invite = (url.searchParams.get('invite') || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
  const presetName = (url.searchParams.get('name') || '').trim().replace(/["`$\\]/g, '');

  const sh = `#!/usr/bin/env sh
set -e

SERVER_URL="${origin}"
INVITE_CODE="${invite}"
PRESET_NAME="${presetName}"

printf "\\n  ✦ Antigravity Quota Radar (agy-radar) Installer\\n"
printf "  Server: %s\\n" "$SERVER_URL"

if ! command -v node >/dev/null 2>&1; then
  printf "  [!] Node.js 18+ is required. Install Node.js from https://nodejs.org and re-run.\\n" >&2
  exit 1
fi

PLUGIN_DIR="$HOME/.gemini/config/plugins/agy-radar"
CONFIG_DIR="$HOME/.gemini/config"
CONFIG_PATH="$CONFIG_DIR/agy-radar-config.json"

mkdir -p "$PLUGIN_DIR" "$CONFIG_DIR"

printf "  [1/3] Downloading plugin bundle...\\n"
NODE_USE_ENV_PROXY=1 SERVER_URL="$SERVER_URL" INVITE_CODE="$INVITE_CODE" PLUGIN_DIR="$PLUGIN_DIR" node -e '
const fs = require("fs");
const path = require("path");
(async () => {
  const res = await fetch(process.env.SERVER_URL + "/plugin-bundle.json");
  if (!res.ok) throw new Error("HTTP " + res.status);
  const bundle = await res.json();
  for (const [rel, content] of Object.entries(bundle.files || {})) {
    const dest = path.join(process.env.PLUGIN_DIR, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, "utf8");
  }
  fs.writeFileSync(
    path.join(process.env.PLUGIN_DIR, "default-server.json"),
    JSON.stringify({ serverUrl: process.env.SERVER_URL, defaultInviteCode: process.env.INVITE_CODE || "" }, null, 2)
  );
})().catch(e => { console.error(e); process.exit(1); });
'

DISPLAY_NAME="\${PRESET_NAME:-\${USER:-Friend}}"
if [ -n "$INVITE_CODE" ] && [ -z "$PRESET_NAME" ] && [ -r /dev/tty ]; then
  printf "  Enter your display name for the dashboard [%s]: " "$DISPLAY_NAME" > /dev/tty
  read -r INPUT_NAME < /dev/tty || true
  if [ -n "$INPUT_NAME" ]; then
    DISPLAY_NAME="$INPUT_NAME"
  fi
fi

printf "  [2/3] Configuring room membership...\\n"
NODE_USE_ENV_PROXY=1 SERVER_URL="$SERVER_URL" INVITE_CODE="$INVITE_CODE" DISPLAY_NAME="$DISPLAY_NAME" CONFIG_PATH="$CONFIG_PATH" node -e '
const fs = require("fs");
(async () => {
  const cfgPath = process.env.CONFIG_PATH;
  const serverUrl = process.env.SERVER_URL;
  const inviteCode = process.env.INVITE_CODE;
  const displayName = process.env.DISPLAY_NAME;
  let existing = null;
  if (fs.existsSync(cfgPath)) {
    try { existing = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch {}
  }
  if (existing && existing.serverUrl === serverUrl && existing.memberToken && (!inviteCode || existing.inviteCode === inviteCode)) {
    console.log("  Keeping existing profile (" + existing.displayName + ") in room " + existing.inviteCode);
    return;
  }
  if (inviteCode) {
    const res = await fetch(serverUrl + "/api/rooms/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode, displayName })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Join failed");
    const nextCfg = {
      serverUrl,
      roomId: data.room.id,
      roomName: data.room.name,
      inviteCode: data.room.inviteCode,
      viewToken: data.room.viewToken,
      dashboardUrl: data.room.dashboardUrl,
      memberId: data.member.id,
      displayName: data.member.displayName,
      avatarColor: data.member.avatarColor,
      memberToken: data.member.memberToken
    };
    fs.writeFileSync(cfgPath, JSON.stringify(nextCfg, null, 2), { mode: 0o600 });
    console.log("  Joined room: " + data.room.name);
  } else if (!existing) {
    fs.writeFileSync(cfgPath, JSON.stringify({ serverUrl }, null, 2), { mode: 0o600 });
  }
})().catch(e => { console.error(e); process.exit(1); });
'

printf "  [3/3] Syncing your live Antigravity quota & credits...\\n"
NODE_USE_ENV_PROXY=1 node "$PLUGIN_DIR/bin/collector.mjs" --push || printf "  (Initial sync skipped — will sync automatically on your next Antigravity turn.)\\n"

printf "\\n  ✅ Installed! Open Antigravity -> Side Pane (+) -> Quota Radar anytime.\\n\\n"
`;

  return new Response(sh, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}
