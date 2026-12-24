// VAOS V9 Iteration 12 — Authoritative Secure Intelligence home route.
// Serves the exact original VAOS_V9_Iteration12_Secure_Intelligence.html (vaos-v9-it12.html)
// to an authenticated Founder only, with live staging origin binding, strict CSP (including
// Blob AudioWorklet & Gemini Live ephemeral WebSocket), and zero modification to the asset on disk.
export const V9_HOME_CONTROL = 'founder-v9-it12-v1';
export const V9_LIVE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' wss://generativelanguage.googleapis.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
export const V9_LOGIN_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const FOUNDER = 'shyamsundhar1982@gmail.com';
const V9_PATHS = new Set(['/v9', '/v9/index.html', '/vaos-v9', '/vaos-v9.html', '/v9-preview', '/vaos-v9-it12', '/vaos-v9-it12.html']);
const WORKSPACE_PATHS = new Set(['/workspace', '/workspace.html']);
const LOGIN_PATHS = new Set(['/login', '/login.html']);
const LIVE_RUNTIME_TAG = '<script type="module" src="/v9-live-runtime.mjs?v=20261224-it12"></script>';
const ORIG_P10_SCOPE = "const P10_SCOPE='https://vaos.vayushastr.workers.dev';";

function normalizedPath(url) {
  let path = url.pathname;
  try { path = decodeURIComponent(path); } catch { return path; }
  path = path.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  return new URL(path, 'https://vaos.invalid').pathname.replace(/\/+$/, '').toLowerCase() || '/';
}

export function readV9Control(env) {
  if (typeof env?.VAOS_V9_HOME_CONTROL === 'string' && env.VAOS_V9_HOME_CONTROL) return env.VAOS_V9_HOME_CONTROL;
  if (typeof env?.VAOS_FEATURE_FLAGS === 'string' && env.VAOS_FEATURE_FLAGS) {
    try {
      const parsed = JSON.parse(env.VAOS_FEATURE_FLAGS);
      if (parsed && typeof parsed.VAOS_V9_HOME_CONTROL === 'string') return parsed.VAOS_V9_HOME_CONTROL;
    } catch {}
  }
  return null;
}

export function classifyV9Route(request, env = {}) {
  const url = new URL(request.url);
  const path = normalizedPath(url);
  if (V9_PATHS.has(path)) return 'v9';
  const control = readV9Control(env);
  if (control === V9_HOME_CONTROL && url.searchParams.get('legacy') !== '1') {
    if (WORKSPACE_PATHS.has(path)) return 'default';
    if (LOGIN_PATHS.has(path)) return 'login';
  }
  return null;
}

function hold(status, message, headers = {}) {
  return new Response(message, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });
}

function redirect(request, path) {
  return new Response(null, {
    status: 307,
    headers: {
      location: new URL(path, request.url).href,
      'cache-control': 'no-store',
    },
  });
}

export async function serveV9Home({ request, kind, readSession, assetFetcher, env = {} }) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return hold(405, 'Method not allowed', { allow: 'GET, HEAD' });
  }

  if (kind === 'login') {
    let loginAsset;
    try {
      loginAsset = await assetFetcher(new Request(new URL('/vaos-v9-login', request.url), { method: request.method }));
    } catch {
      return hold(503, 'Approved V9 login asset unavailable');
    }
    if (loginAsset.status !== 200 || !/^text\/html(?:;|$)/i.test(loginAsset.headers.get('content-type') || '')) {
      return hold(503, 'Approved V9 login asset unavailable');
    }
    const loginHeaders = new Headers(loginAsset.headers);
    loginHeaders.set('cache-control', 'no-store, max-age=0');
    loginHeaders.set('pragma', 'no-cache');
    loginHeaders.set('expires', '0');
    loginHeaders.set('x-content-type-options', 'nosniff');
    loginHeaders.set('referrer-policy', 'no-referrer');
    loginHeaders.set('content-security-policy', V9_LOGIN_CSP);
    loginHeaders.set('x-vaos-login-mode', 'V9_GIMBAL_PORTAL');
    loginHeaders.set('link', '</login.html?legacy=1>; rel="alternate"');
    loginHeaders.delete('set-cookie');
    if (request.method === 'HEAD') return new Response(null, { status: 200, headers: loginHeaders });
    return new Response(loginAsset.body, { status: 200, headers: loginHeaders });
  }

  let session;
  try { session = await readSession(request); } catch { return hold(503, 'Session verification unavailable'); }
  if (!session || session.authenticated !== true) return redirect(request, '/login');
  if (session.email !== FOUNDER) return kind === 'default' ? null : hold(403, 'Founder access required');
  if (kind === 'default') return redirect(request, '/v9');

  let asset;
  try {
    asset = await assetFetcher(new Request(new URL('/vaos-v9-it12', request.url), { method: request.method }));
  } catch {
    return hold(503, 'Approved V9 IT12 asset unavailable');
  }
  if (asset.status !== 200 || !/^text\/html(?:;|$)/i.test(asset.headers.get('content-type') || '')) {
    return hold(503, 'Approved V9 IT12 asset unavailable');
  }

  const headers = new Headers(asset.headers);
  headers.set('cache-control', 'private, no-store, max-age=0');
  headers.set('pragma', 'no-cache');
  headers.set('expires', '0');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('content-security-policy', V9_LIVE_CSP);
  headers.set('x-vaos-workspace-mode', 'V9_IT12_SECURE_INTELLIGENCE');
  headers.set('link', '</v8>; rel="alternate", </workspace.html?legacy=1>; rel="alternate"');
  headers.delete('set-cookie');
  headers.delete('etag');
  headers.delete('last-modified');

  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });

  let html = await asset.text();
  if (!html.includes(ORIG_P10_SCOPE) || !/<\/body>/i.test(html)) {
    return hold(503, 'Approved V9 IT12 asset integrity mismatch');
  }
  const reqOrigin = new URL(request.url).origin;
  const patched = html
    .replace(ORIG_P10_SCOPE, `const P10_SCOPE=${JSON.stringify(reqOrigin)};`)
    .replace(/<\/body>/i, `${LIVE_RUNTIME_TAG}</body>`);

  headers.delete('content-length');
  return new Response(patched, { status: 200, headers });
}
