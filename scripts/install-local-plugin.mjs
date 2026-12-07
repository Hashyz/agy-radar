import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcPluginDir = path.resolve(__dirname, '..', 'plugin');
const destPluginDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'agy-radar');

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function retireStaleMcpServers() {
  try {
    if (process.platform === 'win32') {
      const ps = `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne ${process.pid} -and $_.Name -match '^node(\\.exe)?$' -and $_.CommandLine -match 'agy-radar.*mcp-server\\.mjs' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
      execFileSync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-Command', ps],
        { windowsHide: true, stdio: 'ignore', timeout: 8000 }
      );
    } else {
      execFileSync('pkill', ['-f', 'agy-radar/bin/mcp-server.mjs'], { stdio: 'ignore', timeout: 5000 });
    }
  } catch {
    // ignore if none running
  }
}

copyDirRecursive(srcPluginDir, destPluginDir);
if (process.argv.includes('--kill-stale')) {
  retireStaleMcpServers();
}
console.log(`Installed plugin to: ${destPluginDir}`);
