import { randomUUID } from 'node:crypto';
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { makeCommercialReader } from './voice-commercial.mjs';
import { getVyndiBridgeRoute } from '../../../packages/contracts/vyndi-write-bridge.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';
const ACTION = 'COPILOT.QUERY_VIBPE';

function isValidQuestion(q) {
  return (
    typeof q === 'string' &&
    q.length >= 3 &&
    q.length <= 1800 &&
    !/[\x00-\x1f\x7f]/.test(q) &&
    !/\b(password|secret|token|credential|private key|api key)\b/i.test(q)
  );
}

/**
 * Founder-only read-only endpoint bridging VAOS / JARVIS to VYNDI OS ViBPE Co-Pilot 2.0
 * over the existing HMAC-signed /api/vaos/bridge (COPILOT.QUERY_VIBPE).
 * Fails closed to HOLD if bridge credentials or handler are unavailable.
 */
export function createVibpeCopilotHandler({ getReader = makeCommercialReader } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET' && req.method !== 'POST') {
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }
    const session = verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder-only ViBPE Co-Pilot query'));

    let question = '';
    if (req.method === 'GET') {
      try { question = (new URL(req.url).searchParams.get('q') || '').trim(); } catch {}
    } else {
      question = String(req.body?.question || '').trim();
    }
    if (!isValidQuestion(question)) {
      return res.status(422).json(apiError('QUERY_REJECTED', 'Bounded non-secret question (3-1800 chars) required'));
    }

    const route = getVyndiBridgeRoute(ACTION);
    if (!route || route.effectClass !== 'read' || route.executionEnabled !== true) {
      return res.status(200).json({
        data: {
          status: 'HOLD',
          diagnosticCode: 'VIBPE_BRIDGE_UNQUALIFIED',
          readOnly: true,
          advisoryOnly: true,
          actionAuthorized: false,
          handled: false,
          answer: 'ViBPE Co-Pilot bridge route is not qualified. No answer inferred.',
        },
      });
    }

    try {
      const result = await getReader(req.env).execute({
        actionType: ACTION,
        id: 'vibpe-copilot:' + randomUUID(),
        intentId: 'vibpe-copilot:' + randomUUID(),
        payload: { question, limit: 50, missionId: 'founder-vibpe-copilot-query' },
      });
      if (result?.actionType !== ACTION || result?.sourceAuthority !== route.authority) {
        throw new Error('VIBPE_AUTHORITY_MISMATCH');
      }
      return res.status(200).json({
        data: {
          status: result.data?.handled ? 'ANSWERED' : 'NO_SPECIALIST_MATCH',
          readOnly: true,
          advisoryOnly: true,
          actionAuthorized: false,
          sourceSystem: 'VYNDI_OS_VIBPE_COPILOT_2',
          sourceAuthority: route.authority,
          handler: result.data?.handler ?? null,
          handled: Boolean(result.data?.handled),
          answer: result.data?.answer ?? null,
          note: result.data?.note ?? null,
        },
      });
    } catch {
      return res.status(200).json({
        data: {
          status: 'HOLD',
          diagnosticCode: 'VIBPE_BRIDGE_UNAVAILABLE',
          readOnly: true,
          advisoryOnly: true,
          actionAuthorized: false,
          handled: false,
          answer: 'VYNDI OS ViBPE Co-Pilot 2.0 could not be reached over the signed bridge. No answer inferred.',
        },
      });
    }
  };
}

export default createVibpeCopilotHandler();
