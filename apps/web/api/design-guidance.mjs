import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { featureControl } from '../lib/feature-flags.mjs';
import { selectDesignSkills } from '../../../packages/design-intelligence/index.mjs';
import { registry } from '../../../packages/design-intelligence/registry.mjs';

export function createDesignGuidanceHandler({ verifySession = verifySessionToken } = {}) {
  return async function designGuidance(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'POST required'));
    }
    const token = parseCookies(req.headers?.cookie || '')[SESSION_COOKIE];
    const session = verifySession(token);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== 'shyamsundhar1982@gmail.com') {
      return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));
    }
    if (featureControl(req.env, 'VAOS_DESIGN_INTELLIGENCE') !== 'advice-v1') {
      return res.status(409).json(apiError('DESIGN_GUIDANCE_DISABLED', 'Design guidance has not been commissioned'));
    }
    const url = URL.canParse(req.url) ? new URL(req.url) : null;
    if (!url || req.headers?.origin !== url.origin) {
      return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) {
      return res.status(415).json(apiError('CONTENT_TYPE_DENIED', 'JSON required'));
    }
    const body = req.body;
    if (!body || Object.keys(body).length !== 1 || typeof body.task !== 'string'
      || !body.task.trim() || body.task.length > 4000) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'Provide a task of 1 to 4000 characters'));
    }
    return res.status(200).json({data: {
      skills: selectDesignSkills(body.task), revision: registry.revision, actionAuthorized: false
    }});
  };
}

export default createDesignGuidanceHandler();
