import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectAndPushUsage } from './collector.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

async function main() {
  try {
    const payload = await readStdinJson();
    // Privacy: ONLY read modelName; never read lastUserInput, transcriptPath, or workspacePaths
    const modelName = typeof payload.modelName === 'string' ? payload.modelName : '';
    const hasProxy = Boolean(
      process.env.HTTPS_PROXY ||
        process.env.HTTP_PROXY ||
        process.env.https_proxy ||
        process.env.http_proxy
    );

    if (hasProxy && process.env.NODE_USE_ENV_PROXY !== '1') {
      execFileSync(
        process.execPath,
        [
          path.join(__dirname, 'collector.mjs'),
          '--push',
          '--trigger=prompt',
          ...(modelName ? [`--model=${modelName}`] : []),
        ],
        {
          env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
          timeout: 12000,
          stdio: 'ignore',
          windowsHide: true,
        }
      );
    } else {
      await collectAndPushUsage({
        pluginRoot: process.env.PLUGIN_ROOT || undefined,
        lastModel: modelName,
        trigger: 'prompt',
      });
    }
  } catch {
    // Never fail or block the user's conversation turn if offline
  }
  process.stdout.write('{}\n');
}

main();
