import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { isFactoryThreadRead, parseFactoryThreadQuery } from '../../../packages/contracts/factory-digital-thread.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
  }
  const session = verifySessionToken(parseCookies(req.headers.cookie || '')[SESSION_COOKIE]);
  if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
  if (session.email !== 'shyamsundhar1982@gmail.com') {
    return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));
  }

  const selector = parseFactoryThreadQuery(new URL(req.url).searchParams);
  if (!selector) return res.status(422).json(apiError('INVALID_SELECTOR', 'Supply one frame serial, lot, or cure batch'));
  const { SUPABASE_URL, VAOS_DB_RPC_SECRET } = req.env ?? {};
  try {
    const url = new URL('/functions/v1/vaos-control', SUPABASE_URL);
    if (url.protocol !== 'https:' || !VAOS_DB_RPC_SECRET) throw new Error('Missing database configuration');
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(8000)]),
      headers: { 'Content-Type': 'application/json', 'x-vaos-server-key': VAOS_DB_RPC_SECRET },
      body: JSON.stringify({ operation: 'factoryDigitalThreadRead', payload: selector }),
    });
    if (!response.ok) throw new Error('Storage unavailable');
    const data = await response.json();
    if (!isFactoryThreadRead(data, selector)) throw new Error('Invalid read projection');
    if (!data.frames.length) {
      return res.status(404).json(apiError('NO_MATCHING_RECORDS', 'No matching records in the selected source'));
    }
    return res.status(200).json({ data });
  } catch {
    return res.status(503).json(apiError('FACTORY_THREAD_UNAVAILABLE', 'Digital Thread unavailable'));
  }
}
