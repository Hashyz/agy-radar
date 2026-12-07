import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PLUGIN_ROOT = path.resolve(__dirname, '..');
const CREDITS_CACHE_TTL_MS = 30 * 60 * 1000; // Refresh /credits at most every 30m unless forced
const LOCK_STALE_MS = 45 * 1000;

function quoteBatchArg(val) {
  const s = String(val ?? '').replace(/%/g, '%%').replace(/"/g, '\\"');
  return `"${s}"`;
}

/**
 * Runs a CLI binary with zero visible console/terminal window on Windows,
 * even when the target binary (such as agy.exe) spawns grandchild console
 * processes (language_server_windows_x64.exe) without HideWindow.
 *
 * WScript.Shell.Run(..., 0, True) allocates a real SW_HIDE (0) hidden console
 * session that all child & grandchild processes inherit invisibly.
 */
export async function runSilentCommand(bin, args = [], { timeout = 25000 } = {}) {
  if (process.platform !== 'win32') {
    return execFileAsync(bin, args, { timeout, windowsHide: true });
  }

  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpDir = os.tmpdir();
  const outPath = path.join(tmpDir, `agy-radar-out-${stamp}.tmp`);
  const errPath = path.join(tmpDir, `agy-radar-err-${stamp}.tmp`);
  const cmdPath = path.join(tmpDir, `agy-radar-cmd-${stamp}.cmd`);
  const vbsPath = path.join(tmpDir, `agy-radar-vbs-${stamp}.vbs`);

  try {
    const cmdLine = [quoteBatchArg(bin), ...args.map(quoteBatchArg)].join(' ');
    const batchContent = [
      '@echo off',
      'chcp 65001 >nul 2>&1',
      `${cmdLine} > ${quoteBatchArg(outPath)} 2> ${quoteBatchArg(errPath)}`,
      'exit /b %ERRORLEVEL%',
      '',
    ].join('\r\n');
    fs.writeFileSync(cmdPath, batchContent, 'utf8');

    const safeCmdForVbs = cmdPath.replace(/"/g, '""');
    const vbsContent = [
      'Set sh = CreateObject("WScript.Shell")',
      `rc = sh.Run("cmd.exe /d /c """"${safeCmdForVbs}""""", 0, True)`,
      'WScript.Quit rc',
      '',
    ].join('\r\n');
    fs.writeFileSync(vbsPath, vbsContent, 'utf8');

    try {
      await execFileAsync('wscript.exe', ['//B', '//NoLogo', vbsPath], {
        timeout,
        windowsHide: true,
      });
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        // VBScript-free Windows 11 24H2+ fallback using Win32 SW_HIDE via Start-Process -WindowStyle Hidden
        const safePsCmd = cmdPath.replace(/'/g, "''");
        const psCmd = `$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/d','/c','"${safePsCmd}"' -WindowStyle Hidden -Wait -PassThru; exit $p.ExitCode`;
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-Command', psCmd],
          { timeout, windowsHide: true }
        );
      } else {
        const stdout = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
        const stderr = fs.existsSync(errPath) ? fs.readFileSync(errPath, 'utf8') : '';
        const wrapped = new Error(stderr.trim() || err.message || `Command exited with error`);
        wrapped.stdout = stdout;
        wrapped.stderr = stderr;
        wrapped.code = err.code;
        throw wrapped;
      }
    }

    const stdout = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
    const stderr = fs.existsSync(errPath) ? fs.readFileSync(errPath, 'utf8') : '';
    return { stdout, stderr };
  } finally {
    for (const f of [outPath, errPath, cmdPath, vbsPath]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {}
    }
  }
}

function tryAcquireSyncLock() {
  const lockPath = path.join(os.tmpdir(), 'agy-radar-sync.lock');
  try {
    if (fs.existsSync(lockPath)) {
      const stat = fs.statSync(lockPath);
      if (Date.now() - stat.mtimeMs < LOCK_STALE_MS) {
        return null;
      }
      try {
        fs.unlinkSync(lockPath);
      } catch {}
    }
    fs.writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
    return () => {
      try {
        fs.unlinkSync(lockPath);
      } catch {}
    };
  } catch {
    return null;
  }
}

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

  const fallbackDeviceId =
    'dev_' +
    crypto
      .createHash('sha256')
      .update(`${os.hostname()}:${os.userInfo().username || 'user'}`)
      .digest('hex')
      .slice(0, 12);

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
    userName: saved.userName || saved.displayName || os.userInfo().username || 'Member',
    deviceId: saved.deviceId || fallbackDeviceId,
    avatarColor: saved.avatarColor || '#8b5cf6',
    memberToken: saved.memberToken || '',
    lastModel: saved.lastModel || '',
    maskedEmail: saved.maskedEmail || '',
    accountKey: saved.accountKey || '',
    remainingCredits: typeof saved.remainingCredits === 'number' ? saved.remainingCredits : 0,
    creditsCheckedAt: saved.creditsCheckedAt || 0,
    cliAccountMismatch: Boolean(saved.cliAccountMismatch),
    mismatchEmail: saved.mismatchEmail || '',
    autoSyncEnabled: saved.autoSyncEnabled !== false,
    lastPushedAt: saved.lastPushedAt || 0,
    lastHookPushedAt: saved.lastHookPushedAt || 0,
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
  if (trimmed.includes(' ')) return trimmed;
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

export function maskEmail(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string' || !rawEmail.includes('@')) return '';
  const clean = rawEmail.trim().toLowerCase();
  const local = clean.split('@')[0] || '';
  if (!local) return '';
  if (local.length >= 6) {
    return `${local.slice(0, 5)}***`;
  }
  if (local.length >= 3) {
    return `${local.slice(0, Math.max(2, local.length - 2))}***`;
  }
  return `${local.charAt(0)}***`;
}

export function hashAccountKey(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string' || !rawEmail.includes('@')) return '';
  const clean = rawEmail.trim().toLowerCase();
  return 'acc_' + crypto.createHash('sha256').update(clean).digest('hex').slice(0, 16);
}

function extractAuthFromLog(logPath) {
  let detectedEmail = '';
  let sawLoggedOut = false;
  try {
    if (fs.existsSync(logPath)) {
      const logText = fs.readFileSync(logPath, 'utf8');
      fs.unlinkSync(logPath);
      const m =
        logText.match(/authenticated successfully as ([^\s,]+)/i) ||
        logText.match(/applyAuthResult:\s*email=([^\s,]+)/i);
      if (m && m[1] && m[1].includes('@')) {
        detectedEmail = m[1].trim();
      } else if (/You are not logged into Antigravity/i.test(logText)) {
        sawLoggedOut = true;
      }
    }
  } catch {
    try {
      if (fs.existsSync(logPath)) fs.unlinkSync(logPath);
    } catch {}
  }
  return { detectedEmail, sawLoggedOut };
}

export async function collectLocalUsage({ includeCredits = false, pluginRoot = DEFAULT_PLUGIN_ROOT } = {}) {
  const agyBin = findAgyBinary();
  const cfg = readConfig(pluginRoot);

  // Single fast call gets BOTH model quotas AND authenticated email from --log-file
  let usageRes;
  let detectedEmail = '';
  let sawLoggedOut = false;
  const usageLogPath = path.join(
    os.tmpdir(),
    `agy-radar-usage-${process.pid}-${Date.now()}.log`
  );
  try {
    const val = await runSilentCommand(
      agyBin,
      ['--log-file', usageLogPath, 'usage', '--json'],
      { timeout: 25000 }
    );
    usageRes = { status: 'fulfilled', value: val };
  } catch (reason) {
    usageRes = { status: 'rejected', reason };
  } finally {
    const authInfo = extractAuthFromLog(usageLogPath);
    detectedEmail = authInfo.detectedEmail;
    sawLoggedOut = authInfo.sawLoggedOut;
  }

  // Mask immediately in memory — raw email is NEVER returned or uploaded
  let maskedEmail = maskEmail(detectedEmail);
  let accountKey = hashAccountKey(detectedEmail);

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

  const accountSwitched = Boolean(accountKey && accountKey !== cfg.accountKey);
  const creditsStale =
    !cfg.creditsCheckedAt || Date.now() - cfg.creditsCheckedAt > CREDITS_CACHE_TTL_MS;
  // Also run /credits if usage log didn't flush email yet so we never misattribute quotas to a previous cached accountKey
  const missingIdentity = !sawLoggedOut && !accountKey && groups.length > 0;
  const shouldFetchCredits = !sawLoggedOut && (includeCredits || accountSwitched || creditsStale || missingIdentity);

  let remainingCredits = cfg.remainingCredits || 0;
  let creditsCheckedAt = cfg.creditsCheckedAt || 0;

  if (shouldFetchCredits) {
    const creditsLogPath = path.join(
      os.tmpdir(),
      `agy-radar-cred-${process.pid}-${Date.now()}.log`
    );
    try {
      const val = await runSilentCommand(
        agyBin,
        ['--log-file', creditsLogPath, '-p', '/credits', '--output-format', 'json'],
        { timeout: 20000 }
      );
      const parsed = JSON.parse(val.stdout.trim());
      const cVal = parsed?.command?.data?.remaining_credits;
      if (typeof cVal === 'number' && !Number.isNaN(cVal)) {
        remainingCredits = cVal;
        creditsCheckedAt = Date.now();
      }
    } catch {
      // ignore optional credits parse error and retain cached value
    } finally {
      const fallbackAuth = extractAuthFromLog(creditsLogPath);
      if (!maskedEmail && fallbackAuth.detectedEmail) {
        maskedEmail = maskEmail(fallbackAuth.detectedEmail);
        accountKey = hashAccountKey(fallbackAuth.detectedEmail);
      }
    }
  }

  const loggedOut = groups.length === 0 && (sawLoggedOut || !detectedEmail);

  return {
    ok: groups.length > 0,
    loggedOut,
    error: groups.length > 0 ? '' : loggedOut ? 'Antigravity CLI is currently signed out.' : usageError,
    groups,
    remainingCredits,
    creditsCheckedAt,
    maskedEmail,
    accountKey,
    collectedAt: Date.now(),
  };
}

export async function httpJson(url, { method = 'GET', headers = {}, bodyObj = undefined } = {}) {
  const reqHeaders = { ...headers };
  let bodyStr;
  if (bodyObj !== undefined) {
    bodyStr = JSON.stringify(bodyObj);
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
  }

  // 1. Try native fetch first (fast path, 0 child processes)
  try {
    const resp = await fetch(url, {
      method,
      headers: reqHeaders,
      body: bodyStr,
      signal: AbortSignal.timeout(10000),
    });
    const data = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    // 2. Fallback to OS curl / curl.exe via silent runner
    const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
    const args = ['-fsSL', '--retry', '2', '--connect-timeout', '10', '-X', method];
    for (const [k, v] of Object.entries(reqHeaders)) {
      args.push('-H', `${k}: ${v}`);
    }
    let tmpFile = '';
    try {
      if (bodyStr !== undefined) {
        tmpFile = path.join(os.tmpdir(), `agy-radar-req-${process.pid}-${Date.now()}.json`);
        fs.writeFileSync(tmpFile, bodyStr, 'utf8');
        args.push('--data-binary', `@${tmpFile}`);
      }
      args.push(url);
      const { stdout } = await runSilentCommand(curlBin, args, { timeout: 25000 });
      const data = JSON.parse(stdout);
      return { ok: Boolean(data.ok !== false), status: 200, data };
    } finally {
      if (tmpFile) {
        try {
          fs.unlinkSync(tmpFile);
        } catch {}
      }
    }
  }
}

export async function collectAndPushUsage(options = {}) {
  const pluginRoot = options.pluginRoot || DEFAULT_PLUGIN_ROOT;
  const releaseLock = tryAcquireSyncLock();
  if (!releaseLock && !options.forceLock) {
    return {
      ok: false,
      skippedBusy: true,
      error: 'Another usage sync is already in progress.',
    };
  }

  try {
    const cfg = readConfig(pluginRoot);
    const local = await collectLocalUsage({
      includeCredits: Boolean(options.includeCredits),
      pluginRoot,
    });

    const formattedModel = options.lastModel
      ? formatModelName(options.lastModel)
      : cfg.lastModel || '';

    if (!cfg.serverUrl || !cfg.memberToken) {
      return {
        ok: false,
        notConfigured: true,
        error: 'Room is not configured yet. Open the Quota Radar panel in Antigravity to create or join a room.',
        local,
      };
    }

    if (!local.ok) {
      if (local.loggedOut) {
        await httpJson(`${cfg.serverUrl}/api/usage/push`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${cfg.memberToken}` },
          bodyObj: {
            loggedOut: true,
            trigger: 'logout',
            usedBy: cfg.userName,
            deviceId: cfg.deviceId,
          },
        }).catch(() => {});
        writeConfig({ cliAccountMismatch: false }, pluginRoot);
      }
      return {
        ok: false,
        loggedOut: Boolean(local.loggedOut),
        error: local.error || 'Could not read local Antigravity usage.',
        local,
      };
    }

    // Never fall back to a cached accountKey if CLI identity couldn't be verified — prevents cross-account overwrite
    const effectiveMaskedEmail = local.accountKey ? local.maskedEmail : '';
    const effectiveAccountKey = local.accountKey || '';
    if (!effectiveAccountKey && cfg.accountKey) {
      return {
        ok: false,
        error: 'Could not verify active CLI account identity on this run.',
        local,
      };
    }
    const validTriggers = new Set(['prompt', 'manual', 'login', 'poll']);
    const trigger = validTriggers.has(options.trigger) ? options.trigger : 'poll';

    let pushRes;
    try {
      pushRes = await httpJson(`${cfg.serverUrl}/api/usage/push`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.memberToken}` },
        bodyObj: {
          lastModel: formattedModel,
          remainingCredits: local.remainingCredits,
          maskedEmail: effectiveMaskedEmail,
          accountKey: effectiveAccountKey,
          usedBy: cfg.userName,
          deviceId: cfg.deviceId,
          trigger,
          groups: local.groups,
        },
      });
    } catch (err) {
      return {
        ok: false,
        error: err?.message || 'Network request failed',
        local,
      };
    }

    const data = pushRes.data || {};
    if (!pushRes.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || `Server returned HTTP ${pushRes.status}`,
        local,
      };
    }

    const mismatchFlag = Boolean(data.cliAccountMismatch);
    const accountChanged = Boolean(effectiveAccountKey && effectiveAccountKey !== cfg.accountKey);
    const nowMs = Date.now();
    writeConfig(
      {
        lastModel: mismatchFlag ? cfg.lastModel : formattedModel,
        maskedEmail: effectiveMaskedEmail,
        accountKey: effectiveAccountKey,
        remainingCredits: local.remainingCredits,
        creditsCheckedAt: local.creditsCheckedAt || cfg.creditsCheckedAt || 0,
        cliAccountMismatch: mismatchFlag,
        mismatchEmail: mismatchFlag ? effectiveMaskedEmail : '',
        lastPushedAt: nowMs,
        lastHookPushedAt:
          accountChanged || mismatchFlag
            ? 0
            : trigger === 'prompt'
            ? nowMs
            : cfg.lastHookPushedAt || 0,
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
      cliAccountMismatch: mismatchFlag,
      local,
      room: data.room,
    };
  } finally {
    if (releaseLock) releaseLock();
  }
}

export async function switchCliAccount(pluginRoot = DEFAULT_PLUGIN_ROOT) {
  const cfg = readConfig(pluginRoot);
  const agyBin = findAgyBinary();

  // 1. Freeze previous account on board as logged_out / no sync (preserving its quota & timer)
  if (cfg.serverUrl && cfg.memberToken) {
    await httpJson(`${cfg.serverUrl}/api/usage/push`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.memberToken}` },
      bodyObj: {
        loggedOut: true,
        trigger: 'logout',
        usedBy: cfg.userName,
        deviceId: cfg.deviceId,
      },
    }).catch(() => {});
  }

  // 2. Purge cached keyring token silently via `agy -p "/logout"`
  await runSilentCommand(agyBin, ['-p', '/logout'], { timeout: 15000 }).catch(() => {});

  writeConfig(
    {
      cliAccountMismatch: false,
      mismatchEmail: '',
      creditsCheckedAt: 0,
      lastPushedAt: 0,
      lastHookPushedAt: 0,
    },
    pluginRoot
  );

  // 3. Launch an interactive terminal window so the user can complete Google OAuth for the new account,
  //    then auto-push the new account to Quota Radar upon exit!
  const collectorPath = fileURLToPath(import.meta.url);
  if (process.platform === 'win32') {
    const loginCmdPath = path.join(os.tmpdir(), `agy-radar-login-${Date.now()}.cmd`);
    const lines = [
      '@echo off',
      'title Antigravity Quota Radar — Switch CLI Account',
      'echo.',
      'echo  [*] Previous CLI account disconnected (kept frozen as No sync on Quota Radar).',
      'echo  [*] Sign in with your active Google account below.',
      'echo  [*] Once signed in, type /exit (or press Ctrl+C twice) to auto-sync Quota Radar!',
      'echo.',
      `${quoteBatchArg(agyBin)}`,
      'echo.',
      'echo  [+] Syncing new account to Antigravity Quota Radar...',
      `set "NODE_USE_ENV_PROXY=1"`,
      `${quoteBatchArg(process.execPath)} ${quoteBatchArg(collectorPath)} --push --trigger=login --include-credits`,
      'echo.',
      'echo  [OK] Account synced! Closing in 2 seconds...',
      'timeout /t 2 >nul',
      'del /q "%~f0" >nul 2>&1',
      '',
    ];
    fs.writeFileSync(loginCmdPath, lines.join('\r\n'), 'utf8');
    await execFileAsync('cmd.exe', ['/d', '/c', 'start', '"Antigravity CLI Account Switch"', loginCmdPath], {
      windowsHide: true,
    }).catch(() => {});
  } else if (process.platform === 'darwin') {
    const shPath = path.join(os.tmpdir(), `agy-radar-login-${Date.now()}.command`);
    fs.writeFileSync(
      shPath,
      `#!/bin/sh\necho "Sign in with your active Google account below, then type /exit to sync Quota Radar."\n"${agyBin}"\nNODE_USE_ENV_PROXY=1 "${process.execPath}" "${collectorPath}" --push --trigger=login --include-credits\nrm -f "${shPath}"\n`,
      { mode: 0o700 }
    );
    await execFileAsync('open', [shPath]).catch(() => {});
  } else {
    await execFileAsync('x-terminal-emulator', ['-e', agyBin]).catch(() => {});
  }

  return { ok: true };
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
  const triggerArg = rawArgs.find((a) => a.startsWith('--trigger='))?.slice('--trigger='.length) || 'poll';
  const includeCredits = args.has('--include-credits');
  if (args.has('--push')) {
    collectAndPushUsage({
      lastModel: modelArg || undefined,
      trigger: triggerArg,
      includeCredits,
    })
      .then((res) => {
        if (res.ok) {
          console.log(`  Synced usage to room "${res.room?.name || ''}" (${res.room?.inviteCode || ''}).`);
        } else if (res.notConfigured) {
          console.log(`  Local usage ready (${res.local.groups.length} model groups). Join/create a room in Antigravity Quota Radar panel to start sharing.`);
        } else if (!res.skippedBusy) {
          console.error(`  Sync warning: ${res.error}`);
        }
      })
      .catch((err) => {
        console.error(`  Sync error: ${err.message}`);
      });
  } else {
    collectLocalUsage({ includeCredits }).then((res) => {
      console.log(JSON.stringify(res, null, 2));
    });
  }
}
