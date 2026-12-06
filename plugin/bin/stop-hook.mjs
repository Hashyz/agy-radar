import { collectAndPushUsage } from './collector.mjs';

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
    await collectAndPushUsage({
      pluginRoot: process.env.PLUGIN_ROOT || undefined,
      lastModel: modelName,
    });
  } catch {
    // Never fail or block the user's conversation turn if offline
  }
  process.stdout.write('{}\n');
}

main();
