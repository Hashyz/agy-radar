import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const workerDir = path.join(rootDir, 'worker');
const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

function runWrangler(args, opts = {}) {
  const res = spawnSync(npxCmd, ['wrangler', ...args], {
    cwd: workerDir,
    encoding: 'utf8',
    shell: isWin,
    stdio: opts.inherit ? 'inherit' : ['inherit', 'pipe', 'pipe'],
  });
  return res;
}

async function main() {
  // Re-exec once with NODE_USE_ENV_PROXY=1 in environment so Node 22.15+/24+ fetch uses system proxy without breaking Node 20
  if (
    process.env.NODE_USE_ENV_PROXY !== '1' &&
    (process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy)
  ) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
      stdio: 'inherit',
    });
    process.exit(r.status ?? 0);
  }
  console.log('\n✦ Antigravity Quota Radar (agy-radar) — 1-Command Cloudflare Deployer\n');

  // 1. Rebuild plugin & sync bundle
  console.log('[1/5] Building plugin & syncing installer bundle...');
  execFileSync(process.execPath, [path.join(__dirname, 'build-plugin.mjs')], { stdio: 'inherit' });

  // 2. Check Cloudflare login
  console.log('[2/5] Checking Cloudflare authentication...');
  const who = runWrangler(['whoami']);
  const whoOut = (who.stdout || '') + (who.stderr || '');
  if (whoOut.includes('not authenticated') || who.status !== 0) {
    console.log('  Opening browser for one-time Cloudflare login (`wrangler login`)...');
    const login = runWrangler(['login'], { inherit: true });
    if (login.status !== 0) {
      console.error('Cloudflare login was cancelled or failed.');
      process.exit(1);
    }
  } else {
    console.log('  Authenticated with Cloudflare!');
  }

  // 3. Ensure D1 database exists (without dirtying tracked worker/wrangler.toml!)
  console.log('[3/5] Provisioning Cloudflare D1 database (agy-radar-db)...');
  let dbId = '';
  const existingDeployToml = path.join(workerDir, 'wrangler.deploy.toml');
  if (fs.existsSync(existingDeployToml)) {
    const m = fs.readFileSync(existingDeployToml, 'utf8').match(/database_id\s*=\s*"([0-9a-f-]{36})"/i);
    if (m) dbId = m[1];
  }
  if (!dbId) {
    const listRes = runWrangler(['d1', 'list', '--json']);
    if (listRes.stdout) {
      try {
        const jsonStart = listRes.stdout.indexOf('[');
        const dbs = JSON.parse(jsonStart >= 0 ? listRes.stdout.slice(jsonStart) : listRes.stdout);
        const found = dbs.find((d) => d.name === 'agy-radar-db');
        if (found) dbId = found.uuid || found.database_id || '';
      } catch {}
    }
  }

  if (!dbId) {
    const createRes = runWrangler(['d1', 'create', 'agy-radar-db']);
    const combined = (createRes.stdout || '') + '\n' + (createRes.stderr || '');
    const match =
      combined.match(/database_id\s*=\s*"([0-9a-f-]{36})"/i) ||
      combined.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    if (!match) {
      console.error('Failed to parse D1 database_id:\n', combined);
      process.exit(1);
    }
    dbId = match[1];
    console.log(`  Created D1 database: ${dbId}`);
  } else {
    console.log(`  Using existing D1 database: ${dbId}`);
  }

  // Write gitignored deploy config inside worker/wrangler.deploy.toml so repo stays free of personal UUIDs
  const baseToml = fs.readFileSync(path.join(workerDir, 'wrangler.toml'), 'utf8');
  const deployToml = `${baseToml.trim()}\ndatabase_id = "${dbId}"\n`;
  const deployTomlRel = 'wrangler.deploy.toml';
  const deployTomlAbs = path.join(workerDir, deployTomlRel);
  fs.writeFileSync(deployTomlAbs, deployToml, 'utf8');

  // 4. Apply schema
  console.log('[4/5] Applying D1 schema migrations...');
  const mig = runWrangler([
    'd1',
    'execute',
    'agy-radar-db',
    '--remote',
    '--file=./schema.sql',
    '-c',
    deployTomlRel,
  ]);
  if (mig.status !== 0) {
    console.warn('  Schema note:', (mig.stderr || mig.stdout || '').trim());
  }

  // 5. Deploy Worker
  console.log('[5/5] Deploying Cloudflare Worker (agy-radar)...');
  const dep = runWrangler(['deploy', '-c', deployTomlRel]);
  const depOut = (dep.stdout || '') + '\n' + (dep.stderr || '');
  if (dep.status !== 0) {
    console.error('Deploy failed:\n', depOut);
    process.exit(1);
  }
  console.log(dep.stdout);

  const urlMatch = depOut.match(/https:\/\/[a-zA-Z0-9._-]+\.workers\.dev/);
  if (!urlMatch) {
    console.log('✅ Deployed! Check the Worker URL printed above.');
    return;
  }

  const workerUrl = urlMatch[0];
  console.log(`\n🚀 Live Worker URL: ${workerUrl}`);

  // Wait up to 20s for brand-new workers.dev TLS certificate propagation on first deploy
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const h = await fetch(`${workerUrl}/api/health`, { signal: AbortSignal.timeout(4000) });
      if (h.ok) break;
    } catch {}
    if (attempt === 1) {
      console.log('  Waiting for Cloudflare edge TLS certificate propagation...');
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  // Auto-configure local plugin + create initial room if not already pointing at this Worker
  const cfgPath = path.join(os.homedir(), '.gemini', 'config', 'agy-radar-config.json');
  let existing = {};
  try {
    if (fs.existsSync(cfgPath)) existing = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch {}

  if (existing.serverUrl !== workerUrl || !existing.memberToken) {
    const displayName = os.userInfo().username || 'Founder';
    const resp = await fetch(`${workerUrl}/api/rooms/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomName: 'Antigravity Squad', displayName }),
    });
    const data = await resp.json();
    if (data.ok) {
      const nextCfg = {
        serverUrl: workerUrl,
        roomId: data.room.id,
        roomName: data.room.name,
        inviteCode: data.room.inviteCode,
        viewToken: data.room.viewToken,
        dashboardUrl: data.room.dashboardUrl,
        memberId: data.member.id,
        displayName: data.member.displayName,
        avatarColor: data.member.avatarColor,
        memberToken: data.member.memberToken,
      };
      fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
      fs.writeFileSync(cfgPath, JSON.stringify(nextCfg, null, 2), { mode: 0o600 });

      execFileSync(process.execPath, [path.join(__dirname, 'install-local-plugin.mjs')], { stdio: 'inherit' });
      const pluginDefaultPath = path.join(
        os.homedir(),
        '.gemini',
        'config',
        'plugins',
        'agy-radar',
        'default-server.json'
      );
      fs.writeFileSync(
        pluginDefaultPath,
        JSON.stringify({ serverUrl: workerUrl, defaultInviteCode: data.room.inviteCode }, null, 2)
      );

      execFileSync(process.execPath, [path.join(rootDir, 'plugin', 'bin', 'collector.mjs'), '--push'], {
        stdio: 'inherit',
      });

      console.log('\n============================================================');
      console.log(`🎉 Room Ready: ${data.room.name} (Invite Code: ${data.room.inviteCode})`);
      console.log(`🌐 Web Dashboard: ${data.room.dashboardUrl}`);
      console.log('\nSend either 1-liner below to your friends to install & join:');
      console.log(`  Windows (PowerShell): curl.exe -fsSL "${workerUrl}/install.ps1?invite=${data.room.inviteCode}" | iex`);
      console.log(`  macOS / Linux:        curl -fsSL "${workerUrl}/install.sh?invite=${data.room.inviteCode}" | sh`);
      console.log('============================================================\n');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
