import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function quoteBatchArg(val) {
  const s = String(val ?? '').replace(/%/g, '%%').replace(/"/g, '\\"');
  return `"${s}"`;
}

async function readStdinJson() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function launchSilentDetachedSync(modelName) {
  const collectorPath = path.join(__dirname, 'collector.mjs');
  const cliArgs = [
    collectorPath,
    '--push',
    '--trigger=prompt',
    ...(modelName ? [`--model=${modelName}`] : []),
  ];

  if (process.platform === 'win32') {
    const stamp = `${process.pid}-${Date.now()}`;
    const tmpDir = os.tmpdir();
    const cmdPath = path.join(tmpDir, `agy-radar-hook-${stamp}.cmd`);
    const vbsPath = path.join(tmpDir, `agy-radar-hook-${stamp}.vbs`);

    const nodeCmd = [quoteBatchArg(process.execPath), ...cliArgs.map(quoteBatchArg)].join(' ');
    const pluginRootLine = process.env.PLUGIN_ROOT
      ? `set "PLUGIN_ROOT=${String(process.env.PLUGIN_ROOT).replace(/%/g, '%%').replace(/"/g, '')}"`
      : '';

    const batchLines = [
      '@echo off',
      'set "NODE_USE_ENV_PROXY=1"',
      ...(pluginRootLine ? [pluginRootLine] : []),
      `${nodeCmd} >nul 2>&1`,
      `del /q ${quoteBatchArg(vbsPath)} >nul 2>&1`,
      'del /q "%~f0" >nul 2>&1',
      '',
    ];
    fs.writeFileSync(cmdPath, batchLines.join('\r\n'), 'utf8');

    const safeCmdForVbs = cmdPath.replace(/"/g, '""');
    const vbsLines = [
      'Set sh = CreateObject("WScript.Shell")',
      // WindowStyle 0 = SW_HIDE, WaitOnReturn = False (returns in <30ms, never blocks turn end)
      `sh.Run "cmd.exe /d /c """"${safeCmdForVbs}""""", 0, False`,
      '',
    ];
    fs.writeFileSync(vbsPath, vbsLines.join('\r\n'), 'utf8');

    try {
      execFileSync('wscript.exe', ['//B', '//NoLogo', vbsPath], {
        timeout: 3000,
        stdio: 'ignore',
        windowsHide: true,
      });
      return;
    } catch {
      for (const f of [cmdPath, vbsPath]) {
        try {
          if (fs.existsSync(f)) fs.unlinkSync(f);
        } catch {}
      }
    }
  }

  const child = spawn(process.execPath, cliArgs, {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  child.unref();
}

async function main() {
  try {
    const payload = await readStdinJson();
    // Privacy: ONLY read modelName; never read lastUserInput, transcriptPath, or workspacePaths
    const modelName = typeof payload.modelName === 'string' ? payload.modelName : '';
    launchSilentDetachedSync(modelName);
  } catch {
    // Never fail or block the user's conversation turn if offline
  }
  process.stdout.write('{}\n');
}

main();
