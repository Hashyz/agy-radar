export const config = {
  runtime: 'edge',
};

export default async function handler(req) {
  const upstream = (process.env.UPSTREAM_WORKER_URL || '').trim().replace(/\/+$/, '');
  if (!upstream) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Missing UPSTREAM_WORKER_URL environment variable on Vercel gateway.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  const incomingUrl = new URL(req.url);
  const publicOrigin = `${incomingUrl.protocol}//${incomingUrl.host}`;

  const rewrittenPath = incomingUrl.searchParams.get('__p');
  let pathname = rewrittenPath !== null ? rewrittenPath : incomingUrl.pathname;
  if (!pathname.startsWith('/')) pathname = '/' + pathname;
  incomingUrl.searchParams.delete('__p');

  const search = incomingUrl.searchParams.toString();
  const targetUrl = `${upstream}${pathname}${search ? '?' + search : ''}`;

  const headers = new Headers();
  for (const h of ['content-type', 'authorization', 'accept', 'user-agent']) {
    const val = req.headers.get(h);
    if (val) headers.set(h, val);
  }
  const fwdIp = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '')
    .split(',')[0]
    .trim();
  if (fwdIp) {
    headers.set('X-Radar-Client-Ip', fwdIp);
  }
  headers.set('X-Radar-Public-Origin', publicOrigin);

  const init = {
    method: req.method,
    headers,
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.arrayBuffer();
  }

  const upstreamResp = await fetch(targetUrl, init);
  const outHeaders = new Headers(upstreamResp.headers);
  // Edge fetch auto-decompresses body; strip encoding/length headers to prevent browser decode mismatch
  outHeaders.delete('content-encoding');
  outHeaders.delete('content-length');

  return new Response(upstreamResp.body, {
    status: upstreamResp.status,
    headers: outHeaders,
  });
}
