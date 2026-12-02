/** Founder-only read-only view of the governed Production Skill Registry & Router. */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createSkillRegistry } from '../../../packages/skill-registry/registry.mjs';
import { routeSkill } from '../../../packages/skill-registry/router.mjs';
import { DEFAULT_PRODUCTION_SKILLS } from '../../../packages/skill-registry/default-skills.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createSkillRegistryHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  skills = DEFAULT_PRODUCTION_SKILLS,
} = {}) {
  const registry = createSkillRegistry({ skills });

  return async function skillRegistryHandler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
    }
    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url);
    const role = url.searchParams.get('role') || '';
    const intent = url.searchParams.get('intent') || '';
    const tenantId = url.searchParams.get('tenantId') || 'vaos-founder';

    const list = role ? registry.forRole(role) : registry.list();
    const previewRoute = role && intent
      ? routeSkill({
          registry,
          role,
          intent,
          tenantId,
          permissions: list.flatMap((s) => s.required_permissions),
        })
      : null;

    return res.status(200).json({
      data: {
        schemaVersion: registry.schemaVersion,
        totalSkills: registry.size(),
        skills: list,
        previewRoute,
        actionAuthorized: false,
      },
    });
  };
}

export default createSkillRegistryHandler();
