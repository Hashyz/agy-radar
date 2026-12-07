import { runScheduledResetChecks } from './alerts';
import { handleApiRequest } from './api';
import { handleDashboardHtml } from './dashboard';
import { PLUGIN_FILES } from './generated-plugin-bundle';
import {
  handleBashInstaller,
  handleBundleJson,
  handlePowerShellInstaller,
} from './installer';
import { Env } from './types';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const forwardedOrigin = request.headers.get('X-Radar-Public-Origin');
    if (forwardedOrigin && /^https:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedOrigin.trim())) {
      const pub = new URL(forwardedOrigin.trim());
      url.protocol = pub.protocol;
      url.host = pub.host;
    }
    const path = url.pathname;

    if (path.startsWith('/api/')) {
      return handleApiRequest(request, env, url);
    }

    if (path === '/plugin-bundle.json') {
      return handleBundleJson();
    }

    if (path === '/install.ps1') {
      return handlePowerShellInstaller(url);
    }

    if (path === '/install.sh') {
      return handleBashInstaller(url);
    }

    if (path === '/favicon.svg' || path === '/favicon.ico') {
      return new Response(PLUGIN_FILES['assets/favicon.svg'] || PLUGIN_FILES['assets/logo.svg'] || '', {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (path === '/logo.svg') {
      return new Response(PLUGIN_FILES['assets/logo.svg'] || '', {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (path === '/' || path === '/index.html') {
      return handleDashboardHtml(url);
    }

    return new Response('Not Found', { status: 404 });
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledResetChecks(env));
  },
};
