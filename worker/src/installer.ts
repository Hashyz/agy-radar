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

  const ps1 = `# Antigravity Quota Radar (agy-radar) - Zero-Dependency Windows Installer
& {
  try {
    $ErrorActionPreference = "Continue"
    try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072 } catch {}
    $ServerUrl = "${origin}"
    $InviteCode = "${invite}"
    $PresetName = "${presetName}"
    $Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

    Write-Host ""
    Write-Host "  [*] Antigravity Quota Radar (agy-radar) Installer" -ForegroundColor Magenta
    Write-Host "  Server: $ServerUrl" -ForegroundColor DarkGray

    $PluginDir = Join-Path $HOME ".gemini\\config\\plugins\\agy-radar"
    $ConfigDir = Join-Path $HOME ".gemini\\config"
    $RuntimeDir = Join-Path $HOME ".gemini\\runtime"
    $ConfigPath = Join-Path $ConfigDir "agy-radar-config.json"

    New-Item -ItemType Directory -Force -Path $PluginDir | Out-Null
    New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null
    New-Item -ItemType Directory -Force -Path $RuntimeDir | Out-Null

    # 0A. Locate Node.js or auto-bootstrap official portable node.exe (v22.15.0, SHA-256 verified, no admin required)
    $UsingPortableNode = $false
    $NodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $CachedNode = Join-Path $RuntimeDir "node.exe"
    $NodeExe = if ($NodeCmd) {
      $NodeCmd.Source
    } elseif (Test-Path "C:\\Program Files\\nodejs\\node.exe") {
      "C:\\Program Files\\nodejs\\node.exe"
    } elseif (Test-Path "$env:LOCALAPPDATA\\Programs\\nodejs\\node.exe") {
      "$env:LOCALAPPDATA\\Programs\\nodejs\\node.exe"
    } elseif (Test-Path $CachedNode) {
      $UsingPortableNode = $true
      $CachedNode
    } else {
      $null
    }

    if (-not $NodeExe) {
      Write-Host "  [0/3] Node.js not found - downloading portable Node.js v22.15.0 (~30 MB, one-time)..." -ForegroundColor Yellow
      $ExpectedSha256 = "77bdff912b1c569b3e693fe126f619337c3e9d73dafbc4d0bf1d4f1f6a145761"
      $TempNode = Join-Path $RuntimeDir "node.exe.tmp"
      if (Test-Path $TempNode) { Remove-Item -Force $TempNode -ErrorAction SilentlyContinue }

      # Try fast CDN mirror first (works even when Cloudflare IPs are ISP-blocked), fallback to nodejs.org
      & curl.exe -# -fL --connect-timeout 10 --retry 2 "https://cdn.npmmirror.com/binaries/node/v22.15.0/win-x64/node.exe" -o $TempNode
      if ((-not (Test-Path $TempNode)) -or ((Get-Item $TempNode).Length -lt 10000000)) {
        & curl.exe -# -fL --connect-timeout 10 --retry 2 "https://nodejs.org/dist/v22.15.0/win-x64/node.exe" -o $TempNode
      }

      if ((-not (Test-Path $TempNode)) -or ((Get-Item $TempNode).Length -lt 10000000)) {
        throw "Failed to download portable Node.js runtime."
      }

      $ActualSha = (Get-FileHash -Path $TempNode -Algorithm SHA256).Hash.ToLower()
      if ($ActualSha -ne $ExpectedSha256) {
        Remove-Item -Force $TempNode -ErrorAction SilentlyContinue
        throw "Portable Node.js SHA-256 checksum mismatch."
      }

      Move-Item -Force $TempNode $CachedNode
      $UsingPortableNode = $true
      $NodeExe = $CachedNode
      Write-Host "  Portable Node.js v22.15.0 verified & ready!" -ForegroundColor Green
    }

    # 0B. Ensure official Antigravity CLI (agy.exe) is present so local quota reading works
    $AgyCandidates = @(
      (Join-Path $HOME ".gemini\\bin\\agy.exe"),
      (Join-Path $env:LOCALAPPDATA "agy\\bin\\agy.exe"),
      (Join-Path $env:LOCALAPPDATA "Programs\\Antigravity CLI\\agy.exe")
    )
    $HasAgy = [bool](Get-Command agy -ErrorAction SilentlyContinue)
    foreach ($c in $AgyCandidates) { if (Test-Path $c) { $HasAgy = $true } }

    if (-not $HasAgy) {
      Write-Host "  [0/3] Installing official Antigravity CLI (agy.exe) for local quota reading..." -ForegroundColor Yellow
      try {
        $Arch = if ($env:PROCESSOR_ARCHITEW6432 -eq "ARM64" -or $env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "windows_arm64" } else { "windows_amd64" }
        $ManifestJson = (& curl.exe -fsSL --connect-timeout 10 --retry 2 "https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/$Arch.json") | Out-String
        if ($ManifestJson -and $ManifestJson.Trim()) {
          $Manifest = $ManifestJson | ConvertFrom-Json
          $AgyDir = Join-Path $env:LOCALAPPDATA "agy\\bin"
          New-Item -ItemType Directory -Force -Path $AgyDir | Out-Null
          $AgyTmp = Join-Path $RuntimeDir "agy.exe.tmp"
          & curl.exe -# -fL --connect-timeout 10 --retry 2 $Manifest.url -o $AgyTmp
          if (Test-Path $AgyTmp) {
            $AgySha = (Get-FileHash -Path $AgyTmp -Algorithm SHA512).Hash.ToLower()
            if ($AgySha -eq $Manifest.sha512.ToLower()) {
              $AgyDest = Join-Path $AgyDir "agy.exe"
              Move-Item -Force $AgyTmp $AgyDest
              Write-Host "  Official Antigravity CLI installed!" -ForegroundColor Green
            } else {
              Remove-Item -Force $AgyTmp -ErrorAction SilentlyContinue
            }
          }
        }
      } catch {
        Write-Host "  (Note: Could not auto-install agy.exe - you can install Antigravity CLI later if needed.)" -ForegroundColor DarkYellow
      }
    }

    $env:NODE_USE_ENV_PROXY = "1"
    $env:AGY_SERVER_URL = $ServerUrl
    $env:AGY_INVITE_CODE = $InviteCode
    $env:AGY_PLUGIN_DIR = $PluginDir
    $env:AGY_CONFIG_PATH = $ConfigPath

    Write-Host "  [1/3] Downloading plugin bundle..." -ForegroundColor Cyan
    $BundleTmp = Join-Path $RuntimeDir "plugin-bundle.json"
    & curl.exe -fsSL --connect-timeout 10 --retry 3 "$ServerUrl/plugin-bundle.json" -o $BundleTmp
    if (-not (Test-Path $BundleTmp)) { throw "Failed to download plugin bundle from $ServerUrl" }
    $env:AGY_BUNDLE_PATH = $BundleTmp

    $DlScript = @'
const fs = require("fs");
const path = require("path");
const bundle = JSON.parse(fs.readFileSync(process.env.AGY_BUNDLE_PATH, "utf8"));
for (const [rel, content] of Object.entries(bundle.files || {})) {
  const dest = path.join(process.env.AGY_PLUGIN_DIR, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try { fs.writeFileSync(dest, content, "utf8"); } catch {}
}
fs.writeFileSync(
  path.join(process.env.AGY_PLUGIN_DIR, "default-server.json"),
  JSON.stringify({ serverUrl: process.env.AGY_SERVER_URL, defaultInviteCode: process.env.AGY_INVITE_CODE || "" }, null, 2)
);
'@
    $DlScript | & $NodeExe -
    Remove-Item -Force $BundleTmp -ErrorAction SilentlyContinue
    if ($LASTEXITCODE -ne 0) { throw "Failed to unpack plugin bundle" }

    # Retire any stale in-memory mcp-server.mjs processes across open Antigravity windows so they reload the new bundle
    try {
      Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
        $_.Name -match '^node(\.exe)?$' -and $_.CommandLine -match 'agy-radar.*mcp-server\.mjs'
      } | ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
      }
    } catch {}

    # If system Node isn't on PATH, place portable node.exe into plugin bin/ and bind mcp_config.json + hooks.json to it
    if ($UsingPortableNode -or (-not $NodeCmd)) {
      $PluginNode = Join-Path $PluginDir "bin\\node.exe"
      try { Copy-Item -Force $NodeExe $PluginNode -ErrorAction SilentlyContinue } catch {}
      if (Test-Path $PluginNode) {
        $McpCfg = @{
          mcpServers = @{
            agy_radar = @{
              command = "\${PLUGIN_ROOT}/bin/node.exe"
              args = @("\${PLUGIN_ROOT}/bin/mcp-server.mjs", "--plugin-root", "\${PLUGIN_ROOT}", "--data-dir", "\${PLUGIN_DATA}")
              env = @{ NODE_USE_ENV_PROXY = "1" }
            }
          }
        } | ConvertTo-Json -Depth 6
        [System.IO.File]::WriteAllText((Join-Path $PluginDir "mcp_config.json"), $McpCfg, $Utf8NoBom)

        $HooksCfg = @{
          "agy-radar-sync" = @{
            Stop = @(
              @{
                type = "command"
                command = ".\\bin\\node.exe ./bin/stop-hook.mjs"
                timeout = 20
              }
            )
          }
        } | ConvertTo-Json -Depth 6
        [System.IO.File]::WriteAllText((Join-Path $PluginDir "hooks.json"), $HooksCfg, $Utf8NoBom)
      }
    }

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
      $JoinReqTmp = Join-Path $RuntimeDir "join-req.json"
      $JoinResTmp = Join-Path $RuntimeDir "join-res.json"
      $JoinReqJson = @{ inviteCode = $InviteCode; displayName = $DisplayName } | ConvertTo-Json -Compress
      [System.IO.File]::WriteAllText($JoinReqTmp, $JoinReqJson, $Utf8NoBom)
      & curl.exe -fsSL --connect-timeout 10 --retry 3 -X POST "$ServerUrl/api/rooms/join" -H "Content-Type: application/json" --data-binary "@$JoinReqTmp" -o $JoinResTmp
      Remove-Item -Force $JoinReqTmp -ErrorAction SilentlyContinue
      if (-not (Test-Path $JoinResTmp)) { throw "Failed to reach $ServerUrl/api/rooms/join" }
      $JoinResp = Get-Content $JoinResTmp -Raw | ConvertFrom-Json
      Remove-Item -Force $JoinResTmp -ErrorAction SilentlyContinue
      if (-not $JoinResp.ok) { throw "Failed to join room: $($JoinResp.error)" }
      $NewCfg = @{
        serverUrl = $ServerUrl
        roomId = $JoinResp.room.id
        roomName = $JoinResp.room.name
        inviteCode = $JoinResp.room.inviteCode
        viewToken = $JoinResp.room.viewToken
        dashboardUrl = $JoinResp.room.dashboardUrl
        memberId = $JoinResp.member.id
        displayName = $JoinResp.member.displayName
        avatarColor = $JoinResp.member.avatarColor
        memberToken = $JoinResp.member.memberToken
      } | ConvertTo-Json -Depth 5
      [System.IO.File]::WriteAllText($ConfigPath, $NewCfg, $Utf8NoBom)
      Write-Host "  Joined room: $($JoinResp.room.name)" -ForegroundColor Green
    } else {
      if (-not $ExistingConfig) {
        $InitCfg = @{ serverUrl = $ServerUrl } | ConvertTo-Json
        [System.IO.File]::WriteAllText($ConfigPath, $InitCfg, $Utf8NoBom)
      }
      Write-Host "  [2/3] Plugin configured with server $ServerUrl (create or join a room in Antigravity Quota Radar panel)." -ForegroundColor Yellow
    }

    Write-Host "  [3/3] Syncing your live Antigravity quota & credits..." -ForegroundColor Cyan
    try {
      & $NodeExe (Join-Path $PluginDir "bin\\collector.mjs") --push --trigger=login
    } catch {
      Write-Host "  (Initial sync skipped - will sync automatically on your next Antigravity turn.)" -ForegroundColor DarkYellow
    }

    Write-Host ""
    Write-Host "  [OK] Installed! Open Antigravity -> Side Pane (+) -> 'Quota Radar' anytime." -ForegroundColor Green
    if (Test-Path $ConfigPath) {
      try {
        $FinalCfg = Get-Content $ConfigPath -Raw | ConvertFrom-Json
        if ($FinalCfg.dashboardUrl) {
          Write-Host "  Web Dashboard: $($FinalCfg.dashboardUrl)" -ForegroundColor Cyan
        }
      } catch {}
    }
  } catch {
    Write-Host ""
    Write-Host "  [!] Installer Error: $($_.Exception.Message)" -ForegroundColor Red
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

printf "\\n  [*] Antigravity Quota Radar (agy-radar) Installer\\n"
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
pkill -f "agy-radar/bin/mcp-server.mjs" >/dev/null 2>&1 || true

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
NODE_USE_ENV_PROXY=1 node "$PLUGIN_DIR/bin/collector.mjs" --push --trigger=login || printf "  (Initial sync skipped - will sync automatically on your next Antigravity turn.)\\n"

printf "\\n  [OK] Installed! Open Antigravity -> Side Pane (+) -> Quota Radar anytime.\\n\\n"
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
