import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  collectAndPushUsage,
  collectLocalUsage,
  httpJson,
  readConfig,
  switchCliAccount,
  writeConfig,
} from '../plugin/bin/collector.mjs';

const APP_URI = 'ui://agy-radar/app.html';

function parseCliArgs(argv) {
  let pluginRoot = process.env.PLUGIN_ROOT || '';
  let dataDir = process.env.PLUGIN_DATA || '';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--plugin-root' && argv[i + 1]) {
      pluginRoot = argv[++i];
    } else if (a.startsWith('--plugin-root=')) {
      pluginRoot = a.slice('--plugin-root='.length);
    } else if (a === '--data-dir' && argv[i + 1]) {
      dataDir = argv[++i];
    } else if (a.startsWith('--data-dir=')) {
      dataDir = a.slice('--data-dir='.length);
    }
  }
  if (!pluginRoot) {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    pluginRoot = path.resolve(__dirname, '..');
  }
  return { pluginRoot, dataDir };
}

const { pluginRoot } = parseCliArgs(process.argv.slice(2));
const SELF_SCRIPT_PATH = process.argv[1] ? path.resolve(process.argv[1]) : '';
const BOOT_SCRIPT_MTIME = (() => {
  try {
    return SELF_SCRIPT_PATH && fs.existsSync(SELF_SCRIPT_PATH)
      ? fs.statSync(SELF_SCRIPT_PATH).mtimeMs
      : 0;
  } catch {
    return 0;
  }
})();

function isBundleOutdatedOnDisk() {
  if (!BOOT_SCRIPT_MTIME || !SELF_SCRIPT_PATH) return false;
  try {
    const cur = fs.statSync(SELF_SCRIPT_PATH).mtimeMs;
    return Math.abs(cur - BOOT_SCRIPT_MTIME) > 500;
  } catch {
    return false;
  }
}

function formatSec(sec) {
  if (!sec || sec <= 0) return 'ready';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

let cachedLocalPreview = null;
let cachedLocalAt = 0;

async function getFastLocalPreview(force = false) {
  if (!force && cachedLocalPreview && Date.now() - cachedLocalAt < 60_000) {
    return cachedLocalPreview;
  }
  const preview = await collectLocalUsage().catch(() => ({
    ok: false,
    groups: [],
    remainingCredits: 0,
  }));
  if (preview.ok) {
    cachedLocalPreview = preview;
    cachedLocalAt = Date.now();
  }
  return preview;
}

async function buildAppState({ forceSync = false, initialOpen = false } = {}) {
  let cfg = readConfig(pluginRoot);
  const configured = Boolean(cfg.serverUrl && cfg.memberToken);

  if (configured && forceSync) {
    await collectAndPushUsage({
      pluginRoot,
      includeCredits: true,
      forceLock: true,
      trigger: 'manual',
    }).catch(() => {});
    cfg = readConfig(pluginRoot);
  } else if (
    configured &&
    initialOpen &&
    cfg.autoSyncEnabled !== false &&
    !isBundleOutdatedOnDisk() &&
    Date.now() - (cfg.lastPushedAt || 0) > 5 * 60 * 1000
  ) {
    // Trigger non-blocking silent refresh only on panel open if stale (> 5 min)
    collectAndPushUsage({ pluginRoot, includeCredits: false }).catch(() => {});
  }

  let roomData = null;
  let roomError = '';

  if (configured) {
    try {
      const codeParam = encodeURIComponent(cfg.viewToken || cfg.inviteCode || '');
      const res = await httpJson(`${cfg.serverUrl}/api/rooms/view?code=${codeParam}`, {
        headers: { Authorization: `Bearer ${cfg.memberToken}` },
      });
      const parsed = res.data || {};
      if (parsed.ok) {
        roomData = parsed;
      } else {
        roomError = parsed.error || `HTTP ${res.status}`;
      }
    } catch (err) {
      roomError = err?.message || 'Unable to reach usage server';
    }
  }

  const localPreview = !configured
    ? await getFastLocalPreview(forceSync)
    : cachedLocalPreview || { ok: true, groups: [], remainingCredits: 0 };

  return {
    configured,
    serverUrl: cfg.serverUrl || '',
    defaultInviteCode: cfg.defaultInviteCode || '',
    myUserName: cfg.userName || cfg.displayName || 'Member',
    autoSyncEnabled: cfg.autoSyncEnabled !== false,
    cliAccountMismatch: Boolean(cfg.cliAccountMismatch),
    mismatchEmail: cfg.mismatchEmail || cfg.maskedEmail || '',
    activeAccountKey: cfg.accountKey || '',
    profile: configured
      ? {
          displayName: cfg.displayName,
          roomName: roomData?.room?.name || cfg.roomName,
          inviteCode: roomData?.room?.inviteCode || cfg.inviteCode,
          dashboardUrl: roomData?.room?.dashboardUrl || cfg.dashboardUrl,
        }
      : null,
    roomData,
    roomError,
    localPreview,
  };
}

function formatMarkdownSummary(state) {
  if (!state.configured || !state.roomData) {
    const lines = [
      '### Antigravity Usage (Local Only — Not Joined to a Shared Room Yet)',
      '',
    ];
    for (const g of state.localPreview?.groups || []) {
      lines.push(`**${g.name}**`);
      for (const b of g.buckets || []) {
        lines.push(`- ${b.name}: **${Math.round((b.remaining_fraction ?? 1) * 100)}% left**`);
      }
    }
    lines.push(`- AI Credits: **${state.localPreview?.remainingCredits ?? 0}**`);
    if (state.roomError) {
      lines.push('', `> Server note: ${state.roomError}`);
    } else {
      lines.push('', '> Open the **Team Usage** side panel to create or join a friend room.');
    }
    return lines.join('\n');
  }

  const room = state.roomData.room;
  const ps = state.roomData.poolSummary;
  const members = state.roomData.members || [];
  const poolLine = ps?.distinctPoolCount
    ? `Pools: **${ps.distinctPoolCount} distinct** (${ps.sharedPoolCount || 0} shared) · Deduplicated Gemini 5h Total: **${ps.deduplicatedGemini5hTotalPct}%**`
    : '';
  const lines = [
    `### Team Usage — ${room.name} (\`${room.inviteCode}\`)`,
    `Web Dashboard: ${room.dashboardUrl}`,
    ...(poolLine ? [poolLine] : []),
    '',
    '| Member | Account | Tier & Pool | Gemini 5h | Gemini Weekly | Claude/GPT 5h | Credits |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
  ];

  for (const m of members) {
    if (m.effectiveHidden) continue;
    if (!m.hasSynced) {
      lines.push(`| **${m.displayName}** | — | — | *(unsynced)* | — | — | 0 |`);
      continue;
    }
    const visibleAccts = (m.accounts || []).filter((a) => !a.isHidden);
    const primaryAcct = visibleAccts.find((a) => a.isCurrentCli) || visibleAccts[0] || null;
    const sum = primaryAcct?.summary || m.summary;
    const g5 =
      sum.gemini5h !== null
        ? `${Math.round(sum.gemini5h * 100)}% (${formatSec(sum.gemini5hResetSec)})`
        : '—';
    const gw =
      sum.geminiWeekly !== null
        ? `${Math.round(sum.geminiWeekly * 100)}% (${formatSec(sum.geminiWeeklyResetSec)})`
        : '—';
    const c5 =
      sum.claude5h !== null
        ? `${Math.round(sum.claude5h * 100)}% (${formatSec(sum.claude5hResetSec)})`
        : '—';
    const rawEmail = primaryAcct?.maskedEmail || m.maskedEmail || '';
    const isInactive = primaryAcct ? !primaryAcct.isActive : m.syncState !== 'active';
    const acctBadge = rawEmail ? `\`${rawEmail}\`${isInactive ? ' *(no sync)*' : ''}` : '—';
    const pObj = primaryAcct?.pool || m.pool;
    const tierPool = pObj
      ? `${pObj.planTier !== 'Unknown' ? `**${pObj.planTier}** · ` : ''}${pObj.statusLabel}`
      : '—';
    lines.push(
      `| **${m.displayName}**${m.isSelf ? ' *(you)*' : ''} | ${acctBadge} | ${tierPool} | ${g5} | ${gw} | ${c5} | ${primaryAcct?.remainingCredits ?? m.remainingCredits ?? 0} |`
    );
    for (const alt of visibleAccts.filter((a) => primaryAcct && a.accountKey !== primaryAcct.accountKey)) {
      const ag5 =
        alt.summary?.gemini5h !== null
          ? `${Math.round(alt.summary.gemini5h * 100)}% (${formatSec(alt.summary.gemini5hResetSec)})`
          : '—';
      const agw =
        alt.summary?.geminiWeekly !== null
          ? `${Math.round(alt.summary.geminiWeekly * 100)}% (${formatSec(alt.summary.geminiWeeklyResetSec)})`
          : '—';
      const altPool = alt.pool ? alt.pool.statusLabel : 'No sync';
      lines.push(
        `| ↳ *no sync* | \`${alt.maskedEmail}\` | ${altPool} | ${ag5} | ${agw} | — | ${alt.remainingCredits ?? 0} |`
      );
    }
  }

  return lines.join('\n');
}

const server = new Server(
  {
    name: 'agy-radar',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: APP_URI,
        name: 'Antigravity Quota Radar',
        description: 'Interactive side-panel and full-page Antigravity Quota Radar & AI Credits watcher',
        mimeType: 'text/html;profile=mcp-app',
        _meta: {
          ui: { prefersBorder: false },
        },
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  if (req.params.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${req.params.uri}`);
  }
  const htmlPath = path.join(pluginRoot, 'ui', 'app.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: 'text/html;profile=mcp-app',
        text: html,
        _meta: {
          ui: { prefersBorder: false },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'open_quota_radar',
        title: 'Quota Radar',
        description:
          'Open the interactive Antigravity Quota Radar & AI Credits dashboard in the side pane to view your own and your friends\' remaining quotas, reset timers, and 7-day burn rate.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        _meta: {
          ui: {
            resourceUri: APP_URI,
            visibility: ['model', 'app'],
          },
          'com.google.antigravity/ui': {
            entrypoints: [
              { type: 'aux_pane', title: 'Quota Radar' },
              { type: 'global', title: 'Quota Radar' },
            ],
          },
        },
      },
      {
        name: 'check_team_usage',
        title: 'Check Friends Quota & Usage',
        description:
          'Read a live markdown summary table of your own and your friends\' remaining Antigravity model quotas (Gemini & Claude/GPT 5h and weekly limits), reset timers, and AI credits.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'sync_my_usage',
        title: 'Sync My Usage Now',
        description:
          'Collect local Antigravity model quotas and AI credits (0 tokens spent) and immediately push them to your shared friend room.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        _meta: {
          ui: { visibility: ['model', 'app'] },
        },
      },
      {
        name: 'app_get_state',
        title: 'Get App State',
        description: 'Internal UI refresh tool.',
        inputSchema: {
          type: 'object',
          properties: {
            forceSync: { type: 'boolean' },
            initialOpen: { type: 'boolean' },
          },
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_create_room',
        title: 'Create Friend Room',
        description: 'Internal UI room creation tool.',
        inputSchema: {
          type: 'object',
          properties: {
            serverUrl: { type: 'string' },
            roomName: { type: 'string' },
            displayName: { type: 'string' },
          },
          required: ['serverUrl', 'roomName', 'displayName'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_join_room',
        title: 'Join Friend Room',
        description: 'Internal UI room join tool.',
        inputSchema: {
          type: 'object',
          properties: {
            serverUrl: { type: 'string' },
            inviteCode: { type: 'string' },
            displayName: { type: 'string' },
          },
          required: ['serverUrl', 'inviteCode', 'displayName'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_disconnect_room',
        title: 'Disconnect Room',
        description: 'Leave or switch the currently configured room on this machine.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_remove_account',
        title: 'Remove Switched Account Tab',
        description: 'Remove an unused switched account tab from a member card.',
        inputSchema: {
          type: 'object',
          properties: {
            memberId: { type: 'string' },
            accountKey: { type: 'string' },
          },
          required: ['memberId', 'accountKey'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_toggle_visibility',
        title: 'Hide or Unhide Account / Card',
        description: 'Toggle room-wide visibility of an account or member card.',
        inputSchema: {
          type: 'object',
          properties: {
            memberId: { type: 'string' },
            accountKey: { type: 'string' },
            hidden: { type: 'boolean' },
          },
          required: ['memberId', 'hidden'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_switch_cli_account',
        title: 'Switch Antigravity CLI Account',
        description: 'Disconnect cached CLI keyring account (keeping its quota frozen on board) and open CLI sign-in for the new account.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_rename_member',
        title: 'Rename Card Title',
        description: 'Rename an account card title in the shared room.',
        inputSchema: {
          type: 'object',
          properties: {
            memberId: { type: 'string' },
            displayName: { type: 'string' },
          },
          required: ['memberId', 'displayName'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_set_plan',
        title: 'Set Card Plan Badge',
        description: 'Set or cycle exact plan badge (Auto, Ultra, Pro, Free) on a card.',
        inputSchema: {
          type: 'object',
          properties: {
            memberId: { type: 'string' },
            planOverride: { type: 'string' },
          },
          required: ['memberId'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_set_my_name',
        title: 'Set My Personal Used-By Name',
        description: 'Update the personal name shown in "Used by <Name>" when this machine uses any account.',
        inputSchema: {
          type: 'object',
          properties: {
            userName: { type: 'string' },
          },
          required: ['userName'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
      {
        name: 'app_set_auto_sync',
        title: 'Toggle Silent Background Auto-Sync',
        description: 'Enable or pause automatic background post-prompt quota syncing on this machine.',
        inputSchema: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
          },
          required: ['enabled'],
        },
        _meta: {
          ui: { visibility: ['app'] },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;

  if (name === 'open_quota_radar' || name === 'open_team_usage') {
    const state = await buildAppState({ forceSync: false, initialOpen: true });
    return {
      content: [{ type: 'text', text: formatMarkdownSummary(state) }],
      structuredContent: state,
    };
  }

  if (name === 'check_team_usage') {
    const state = await buildAppState({ forceSync: true });
    return {
      content: [{ type: 'text', text: formatMarkdownSummary(state) }],
    };
  }

  if (name === 'sync_my_usage') {
    await collectAndPushUsage({
      pluginRoot,
      includeCredits: true,
      forceLock: true,
      trigger: 'manual',
    });
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: formatMarkdownSummary(state) }],
      structuredContent: state,
    };
  }

  if (name === 'app_get_state') {
    const state = await buildAppState({
      forceSync: Boolean(args.forceSync),
      initialOpen: Boolean(args.initialOpen),
    });
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: state,
    };
  }

  if (name === 'app_create_room') {
    const serverUrl = String(args.serverUrl || '').trim().replace(/\/+$/, '');
    const roomName = String(args.roomName || 'Antigravity Squad').trim();
    const displayName = String(args.displayName || 'Captain').trim();
    if (!serverUrl) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Server URL is required.' }],
        structuredContent: { actionError: 'Server URL is required.' },
      };
    }
    try {
      const res = await httpJson(`${serverUrl}/api/rooms/create`, {
        method: 'POST',
        bodyObj: { roomName, displayName },
      });
      const data = res.data || {};
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      writeConfig(
        {
          serverUrl,
          roomId: data.room.id,
          roomName: data.room.name,
          inviteCode: data.room.inviteCode,
          viewToken: data.room.viewToken,
          dashboardUrl: data.room.dashboardUrl,
          memberId: data.member.id,
          displayName: data.member.displayName,
          userName: displayName,
          avatarColor: data.member.avatarColor,
          memberToken: data.member.memberToken,
          lastPushedAt: 0,
        },
        pluginRoot
      );
      await collectAndPushUsage({
        pluginRoot,
        includeCredits: true,
        forceLock: true,
        trigger: 'login',
      });
      const state = await buildAppState({ forceSync: false });
      return {
        content: [{ type: 'text', text: `Created room ${data.room.name} (${data.room.inviteCode}).` }],
        structuredContent: state,
      };
    } catch (err) {
      const state = await buildAppState({ forceSync: false });
      state.actionError = err?.message || 'Failed to create room.';
      return {
        isError: true,
        content: [{ type: 'text', text: state.actionError }],
        structuredContent: state,
      };
    }
  }

  if (name === 'app_join_room') {
    const serverUrl = String(args.serverUrl || '').trim().replace(/\/+$/, '');
    const inviteCode = String(args.inviteCode || '').trim();
    const displayName = String(args.displayName || '').trim();
    if (!serverUrl || !inviteCode || !displayName) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Server URL, Invite Code, and Display Name are required.' }],
        structuredContent: { actionError: 'Server URL, Invite Code, and Display Name are required.' },
      };
    }
    try {
      const res = await httpJson(`${serverUrl}/api/rooms/join`, {
        method: 'POST',
        bodyObj: { inviteCode, displayName },
      });
      const data = res.data || {};
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      writeConfig(
        {
          serverUrl,
          roomId: data.room.id,
          roomName: data.room.name,
          inviteCode: data.room.inviteCode,
          viewToken: data.room.viewToken,
          dashboardUrl: data.room.dashboardUrl,
          memberId: data.member.id,
          displayName: data.member.displayName,
          userName: displayName,
          avatarColor: data.member.avatarColor,
          memberToken: data.member.memberToken,
          lastPushedAt: 0,
        },
        pluginRoot
      );
      await collectAndPushUsage({
        pluginRoot,
        includeCredits: true,
        forceLock: true,
        trigger: 'login',
      });
      const state = await buildAppState({ forceSync: false });
      return {
        content: [{ type: 'text', text: `Joined room ${data.room.name} (${data.room.inviteCode}).` }],
        structuredContent: state,
      };
    } catch (err) {
      const state = await buildAppState({ forceSync: false });
      state.actionError = err?.message || 'Failed to join room.';
      return {
        isError: true,
        content: [{ type: 'text', text: state.actionError }],
        structuredContent: state,
      };
    }
  }

  if (name === 'app_disconnect_room') {
    const cfg = readConfig(pluginRoot);
    writeConfig(
      {
        serverUrl: cfg.serverUrl,
        roomId: '',
        roomName: '',
        inviteCode: '',
        viewToken: '',
        dashboardUrl: '',
        memberId: '',
        displayName: cfg.displayName,
        memberToken: '',
        lastPushedAt: 0,
      },
      pluginRoot
    );
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: 'Disconnected from room.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_remove_account') {
    const cfg = readConfig(pluginRoot);
    if (cfg.serverUrl && args.memberId && args.accountKey) {
      await httpJson(`${cfg.serverUrl}/api/rooms/account`, {
        method: 'DELETE',
        headers: cfg.memberToken ? { Authorization: `Bearer ${cfg.memberToken}` } : {},
        bodyObj: {
          code: cfg.viewToken || cfg.inviteCode || '',
          memberId: String(args.memberId),
          accountKey: String(args.accountKey),
        },
      }).catch(() => {});
    }
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: 'Removed switched account tab.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_toggle_visibility') {
    const cfg = readConfig(pluginRoot);
    if (cfg.serverUrl && args.memberId) {
      await httpJson(`${cfg.serverUrl}/api/rooms/visibility`, {
        method: 'POST',
        headers: cfg.memberToken ? { Authorization: `Bearer ${cfg.memberToken}` } : {},
        bodyObj: {
          code: cfg.viewToken || cfg.inviteCode || '',
          memberId: String(args.memberId),
          accountKey: args.accountKey ? String(args.accountKey) : '',
          hidden: Boolean(args.hidden),
        },
      }).catch(() => {});
    }
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: args.hidden ? 'Hidden.' : 'Unhidden.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_switch_cli_account') {
    await switchCliAccount(pluginRoot);
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: 'Opened Antigravity CLI login window for new account.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_rename_member') {
    const cfg = readConfig(pluginRoot);
    if (cfg.serverUrl && args.memberId && args.displayName) {
      await httpJson(`${cfg.serverUrl}/api/rooms/rename`, {
        method: 'POST',
        headers: cfg.memberToken ? { Authorization: `Bearer ${cfg.memberToken}` } : {},
        bodyObj: {
          code: cfg.viewToken || cfg.inviteCode || '',
          memberId: String(args.memberId),
          displayName: String(args.displayName).trim(),
        },
      }).catch(() => {});
    }
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: 'Renamed card.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_set_plan') {
    const cfg = readConfig(pluginRoot);
    if (cfg.serverUrl && args.memberId) {
      await httpJson(`${cfg.serverUrl}/api/rooms/plan`, {
        method: 'POST',
        headers: cfg.memberToken ? { Authorization: `Bearer ${cfg.memberToken}` } : {},
        bodyObj: {
          code: cfg.viewToken || cfg.inviteCode || '',
          memberId: String(args.memberId),
          planOverride: String(args.planOverride ?? ''),
        },
      }).catch(() => {});
    }
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: 'Updated plan badge.' }],
      structuredContent: state,
    };
  }

  if (name === 'app_set_my_name') {
    const clean = String(args.userName || '').trim().slice(0, 40);
    if (clean) {
      writeConfig({ userName: clean, displayName: clean }, pluginRoot);
      await collectAndPushUsage({
        pluginRoot,
        includeCredits: false,
        forceLock: true,
        trigger: 'manual',
      }).catch(() => {});
    }
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: `Updated personal name to ${clean}.` }],
      structuredContent: state,
    };
  }

  if (name === 'app_set_auto_sync') {
    const enabled = Boolean(args.enabled);
    writeConfig({ autoSyncEnabled: enabled }, pluginRoot);
    const state = await buildAppState({ forceSync: false });
    return {
      content: [{ type: 'text', text: enabled ? 'Silent auto-sync enabled.' : 'Auto-sync paused.' }],
      structuredContent: state,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Self-retire watchdog: if plugin bundle on disk is updated while another Antigravity window is open,
  // exit cleanly so this process never runs stale code in RAM (Antigravity respawns fresh on next tool call).
  const bundleWatchdog = setInterval(() => {
    if (isBundleOutdatedOnDisk()) {
      process.exit(0);
    }
  }, 60_000);
  bundleWatchdog.unref();

  // Quiet one-time startup sync only if autoSyncEnabled and stale (> 10m); no idle 5-minute background timer
  const startupTimer = setTimeout(() => {
    if (isBundleOutdatedOnDisk()) {
      process.exit(0);
    }
    const cfg = readConfig(pluginRoot);
    if (
      cfg.autoSyncEnabled !== false &&
      cfg.serverUrl &&
      cfg.memberToken &&
      Date.now() - (cfg.lastPushedAt || 0) > 10 * 60 * 1000
    ) {
      collectAndPushUsage({ pluginRoot, includeCredits: false }).catch(() => {});
    }
  }, 4000);
  startupTimer.unref();
}

main().catch((err) => {
  console.error('MCP server fatal error:', err);
  process.exit(1);
});
