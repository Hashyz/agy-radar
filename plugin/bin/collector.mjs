import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PLUGIN_ROOT = path.resolve(__dirname, '..');

export function getConfigPath() {
  return path.join(os.homedir(), '.gemini', 'config', 'agy-radar-config.json');
}

export function readConfig(pluginRoot = DEFAULT_PLUGIN_ROOT) {
  let defaults = {};
  try {
    const defPath = path.join(pluginRoot, 'default-server.json');
    if (fs.existsSync(defPath)) {
      defaults = JSON.parse(fs.readFileSync(defPath, 'utf8'));
    }
  } catch {
    // ignore
  }

  let saved = {};
  try {
    const cfgPath = getConfigPath();
    if (fs.existsSync(cfgPath)) {
      saved = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    }
  } catch {
    // ignore
  }

  return {
    serverUrl: (saved.serverUrl || defaults.serverUrl || '').replace(/\/+$/, ''),
    defaultInviteCode: defaults.defaultInviteCode || '',
    roomId: saved.roomId || '',
    roomName: saved.roomName || '',
    inviteCode: saved.inviteCode || '',
    viewToken: saved.viewToken || '',
    dashboardUrl: saved.dashboardUrl || '',
    memberId: saved.memberId || '',
    displayName: saved.displayName || '',
    avatarColor: saved.avatarColor || '#8b5cf6',
    memberToken: saved.memberToken || '',
    lastModel: saved.lastModel || '',
    lastPushedAt: saved.lastPushedAt || 0,
  };
}

export function writeConfig(patch, pluginRoot = DEFAULT_PLUGIN_ROOT) {
  const current = readConfig(pluginRoot);
  const merged = { ...current, ...patch };
  if (merged.serverUrl) {
    merged.serverUrl = String(merged.serverUrl).trim().replace(/\/+$/, '');
  }
  const cfgPath = getConfigPath();
  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fs.writeFileSync(cfgPath, JSON.stringify(merged, null, 2), { encoding: 'utf8', mode: 0o600 });
  return merged;
}

export function findAgyBinary() {
  const isWin = process.platform === 'win32';
  const candidates = isWin
    ? [
        path.join(os.homedir(), '.gemini', 'bin', 'agy.exe'),
        path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'agy', 'bin', 'agy.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Antigravity CLI', 'agy.exe'),
      ]
    : [
        path.join(os.homedir(), '.gemini', 'bin', 'agy'),
        path.join(os.homedir(), '.local', 'bin', 'agy'),
        '/opt/homebrew/bin/agy',
        '/usr/local/bin/agy',
      ];

  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return isWin ? 'agy.exe' : 'agy';
}

export function formatModelName(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // If already formatted with spaces/capitals, keep as-is
  if (trimmed.includes(' ')) return trimmed;
  // Convert slug like "gemini-4-carbon-high" -> "Gemini 4 Carbon (High)"
  const parts = trimmed.split('-').filter(Boolean);
  const efforts = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
  let effort = '';
  if (parts.length > 2 && efforts.has(parts[parts.length - 1].toLowerCase())) {
    effort = parts.pop();
  }
  const title = parts
    .map((p) => (p.toLowerCase() === 'gpt' ? 'GPT' : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ');
  if (effort) {
    const effCap = effort.charAt(0).toUpperCase() + effort.slice(1);
    return `${title} (${effCap})`;
  }
  return title;
}

export async function collectLocalUsage() {
  const agyBin = findAgyBinary();

  // Run sequentially to avoid concurrent agy.exe lock contention on ~/.gemini/antigravity-cli state
  let usageRes;
  try {
    const val = await execFileAsync(agyBin, ['usage', '--json'], {
      timeout: 25000,
      windowsHide: true,
    });
    usageRes = { status: 'fulfilled', value: val };
  } catch (reason) {
    usageRes = { status: 'rejected', reason };
  }

  let creditsRes;
  try {
    const val = await execFileAsync(agyBin, ['-p', '/credits', '--output-format', 'json'], {
      timeout: 20000,
      windowsHide: true,
    });
    creditsRes = { status: 'fulfilled', value: val };
  } catch (reason) {
    creditsRes = { status: 'rejected', reason };
  }

  let groups = [];
  let usageError = '';
  if (usageRes.status === 'fulfilled') {
    try {
      const parsed = JSON.parse(usageRes.value.stdout.trim());
      const rawGroups = parsed?.command?.data?.groups;
      if (Array.isArray(rawGroups)) {
        groups = rawGroups.map((g) => ({
          name: g.name,
          description: g.description,
          buckets: (g.buckets || []).map((b) => ({
            id: b.id,
            name: b.name,
            window: b.window,
            remaining_fraction: b.remaining_fraction,
            reset_time: b.reset_time,
          })),
        }));
      }
    } catch (e) {
      usageError = `Failed to parse agy usage JSON: ${e.message}`;
    }
  } else {
    usageError = usageRes.reason?.message || 'agy usage command failed';
  }

  let remainingCredits = 0;
  if (creditsRes.status === 'fulfilled') {
    try {
      const parsed = JSON.parse(creditsRes.value.stdout.trim());
      const val = parsed?.command?.data?.remaining_credits;
      if (typeof val === 'number' && !Number.isNaN(val)) {
        remainingCredits = val;
      }
    } catch {
      // ignore optional credits parse error
    }
  }

  return {
    ok: groups.length > 0,
    error: groups.length > 0 ? '' : usageError,
    groups,
    remainingCredits,
    collectedAt: Date.now(),
  };
}

export async function collectAndPushUsage(options = {}) {
  const pluginRoot = options.pluginRoot || DEFAULT_PLUGIN_ROOT;
  const cfg = readConfig(pluginRoot);
  const local = await collectLocalUsage();

  const formattedModel = options.lastModel
    ? formatModelName(options.lastModel)
    : cfg.lastModel || '';

  if (!cfg.serverUrl || !cfg.memberToken) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Room is not configured yet. Open the Team Usage panel in Antigravity to create or join a room.',
      local,
    };
  }

  if (!local.ok) {
    return {
      ok: false,
      error: local.error || 'Could not read local Antigravity usage.',
      local,
    };
  }

  const resp = await fetch(`${cfg.serverUrl}/api/usage/push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.memberToken}`,
    },
    body: JSON.stringify({
      lastModel: formattedModel,
      remainingCredits: local.remainingCredits,
      groups: local.groups,
    }),
  });

  const data = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
  if (!resp.ok || !data.ok) {
    return {
      ok: false,
      error: data.error || `Server returned HTTP ${resp.status}`,
      local,
    };
  }

  writeConfig(
    {
      lastModel: formattedModel,
      lastPushedAt: Date.now(),
      roomName: data.room?.name || cfg.roomName,
      inviteCode: data.room?.inviteCode || cfg.inviteCode,
      viewToken: data.room?.viewToken || cfg.viewToken,
      dashboardUrl: data.room?.dashboardUrl || cfg.dashboardUrl,
    },
    pluginRoot
  );

  return {
    ok: true,
    syncedAt: data.syncedAt,
    local,
    room: data.room,
  };
}

// Direct CLI invocation support (`node collector.mjs --push` or `node collector.mjs --json`)
const isMain =
  process.argv[1] &&
  path.basename(process.argv[1]) === 'collector.mjs' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const rawArgs = process.argv.slice(2);
  const args = new Set(rawArgs);
  const modelArg = rawArgs.find((a) => a.startsWith('--model='))?.slice('--model='.length) || '';
  if (args.has('--push')) {
    collectAndPushUsage({ lastModel: modelArg || undefined })
      .then((res) => {
        if (res.ok) {
          console.log(`  Synced usage to room "${res.room?.name || ''}" (${res.room?.inviteCode || ''}).`);
        } else if (res.notConfigured) {
          console.log(`  Local usage ready (${res.local.groups.length} model groups). Join/create a room in Antigravity Team Usage panel to start sharing.`);
        } else {
          console.error(`  Sync warning: ${res.error}`);
        }
      })
      .catch((err) => {
        console.error(`  Sync error: ${err.message}`);
      });
  } else {
    collectLocalUsage().then((res) => {
      console.log(JSON.stringify(res, null, 2));
    });
  }
}
