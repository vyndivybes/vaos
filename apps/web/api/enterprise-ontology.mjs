/** Founder-only read-only view of the 17-Entity Enterprise Ontology schema & contradictions. */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  ONTOLOGY_SCHEMA_VERSION,
  ENTERPRISE_ENTITY_TYPES,
  createEnterpriseOntology,
} from '../../../platform/ontology/enterprise-ontology.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createEnterpriseOntologyHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  ontology = createEnterpriseOntology(),
} = {}) {
  return async function enterpriseOntologyHandler(req, res) {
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
    const tenantId = url.searchParams.get('tenantId') || 'vaos-founder';
    const type = url.searchParams.get('type') || null;
    const asOf = url.searchParams.get('asOf') || null;

    try {
      const snapshot = ontology.query({ tenantId, type, asOf });
      const contradictions = ontology.detectContradictions({ tenantId });
      return res.status(200).json({
        data: {
          schemaVersion: ONTOLOGY_SCHEMA_VERSION,
          entityTypes: ENTERPRISE_ENTITY_TYPES,
          tenantId,
          entityCount: snapshot.count,
          entities: snapshot.entities,
          contradictions,
          actionAuthorized: false,
        },
      });
    } catch (err) {
      return res.status(422).json(apiError(err?.code || 'ONTOLOGY_QUERY_INVALID', err?.message || 'Invalid query'));
    }
  };
}

export default createEnterpriseOntologyHandler();
