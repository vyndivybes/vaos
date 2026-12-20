export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const value = req.env?.NEON_AUTH_BASE_URL;
  if (!value) return res.status(404).json({ error: 'signup_unavailable' });

  let url;
  try {
    url = new URL(value);
  } catch {
    return res.status(503).json({ error: 'signup_unavailable' });
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    return res.status(503).json({ error: 'signup_unavailable' });
  }
  return res.status(200).json({ authUrl: url.href });
}
