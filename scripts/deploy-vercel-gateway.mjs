import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gatewayDir = path.resolve(__dirname, '..', 'gateway');
const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';
const upstreamUrl = (process.argv[2] || process.env.UPSTREAM_WORKER_URL || '').trim();
if (!upstreamUrl) {
  console.error('Usage: node scripts/deploy-vercel-gateway.mjs <https://agy-radar.you.workers.dev>');
  process.exit(1);
}

function runVercel(args, inputStr) {
  return spawnSync(npxCmd, ['--yes', 'vercel@latest', ...args], {
    cwd: gatewayDir,
    encoding: 'utf8',
    shell: isWin,
    input: inputStr,
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
}

console.log('[1/3] Linking Vercel project (agy-radar)...');
const link = runVercel(['link', '--yes', '--project', 'agy-radar']);
console.log((link.stdout || '') + (link.stderr || ''));

console.log('[2/3] Configuring UPSTREAM_WORKER_URL environment variable...');
for (const envTarget of ['production', 'preview']) {
  runVercel(['env', 'rm', 'UPSTREAM_WORKER_URL', envTarget, '--yes']);
  const add = runVercel(['env', 'add', 'UPSTREAM_WORKER_URL', envTarget], upstreamUrl);
  if (add.status !== 0) {
    console.warn(`  env add (${envTarget}):`, (add.stderr || add.stdout || '').trim());
  }
}

console.log('[3/3] Deploying Vercel Edge Gateway to Production...');
const dep = runVercel(['deploy', '--prod', '--yes']);
const out = (dep.stdout || '') + '\n' + (dep.stderr || '');
console.log(out);
if (dep.status !== 0) {
  process.exit(1);
}

// Inspect aliases from output
const urls = [...out.matchAll(/https:\/\/[a-zA-Z0-9._-]+\.vercel\.app/g)].map((m) => m[0]);
const uniqueUrls = [...new Set(urls)];
console.log('VERCEL_URLS=' + JSON.stringify(uniqueUrls));
