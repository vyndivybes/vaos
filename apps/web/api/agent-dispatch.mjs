import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createSentinelModelGateway, inspectGeminiAdmission } from '../lib/ai-model-gateway.mjs';
import { makeCommercialReader } from './voice-commercial.mjs';
import { proposeStage2Draft } from '../../../platform/execution/stage2-maker-checker-canary.mjs';
import { getWorkforceBridgeMatrix } from '../../../agents/workforce/vyndi-bridge-adapter.mjs';
import {
  createLangGraph16AgentRunner,
  OBSIDIAN_SNAPSHOT_KEY,
} from '../../../agents/workforce/langgraph-agent-runner.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

function hasSecretKeyword(text) {
  return /\b(password|secret|token|credential|private key|api key)\b/i.test(String(text || ''));
}

async function readObsidianSnapshotFromR2(env) {
  const bucket = env?.VAOS_ARTIFACTS;
  if (typeof bucket?.get !== 'function') return null;
  const obj = await bucket.get(OBSIDIAN_SNAPSHOT_KEY);
  if (!obj) return null;
  return JSON.parse(await obj.text());
}

/**
 * IT22 Founder-only LangGraph 16-Agent Dispatch Endpoint.
 * Connects all 16 canonical digital employees to:
 *   - VYNDI OS signed read routes (via vyndi-bridge-adapter)
 *   - Governed Gemini reasoning (via P3-4B–F admission, deterministic fallback)
 *   - Obsidian VUIV read-only R2 snapshot (obsidian/vuiv-context-snapshot.json)
 *   - Stage 2 maker-checker draft proposals (never autonomous production writes)
 */
function makeDefaultGeminiReasoner(env, inspectAdmission) {
  return async ({ employeeId, question, obsidianNotes, vyndiActionType, vyndiData }) => {
    const admission = await inspectAdmission({ env, speech: false });
    if (!admission?.providerEvidenceReady) return null;
    const { gateway } = createSentinelModelGateway({ env });
    const context = JSON.stringify({
      employeeId,
      vyndiActionType,
      vyndiData,
      obsidianNotes: (obsidianNotes || []).map((n) => ({ path: n.path, excerpt: n.excerpt })),
    }).slice(0, 3500);
    const out = await gateway.generate({
      prompt: `You are VAOS canonical digital employee "${employeeId}" (READ_ONLY / PREPARE_ONLY, zero fabricated actuals).\nContext: ${context}\nFounder Question: ${question}\nRespond concisely in 2-4 sentences grounded strictly in the provided context.`,
      maxOutputTokens: 280,
    });
    const text = String(out?.text || out?.output || '').trim();
    return text ? { mode: 'GEMINI_GOVERNED', summary: text } : null;
  };
}

export function createAgentDispatchHandler({
  sessionVerifier = verifySessionToken,
  getReader = makeCommercialReader,
  loadObsidian = readObsidianSnapshotFromR2,
  submitDraftFactory = (env, founderEmail) => (draft) =>
    proposeStage2Draft(env, { ...draft.payload, actionType: draft.actionType, rationale: draft.rationale }, { requestedBy: `${draft.employeeId}@vaos.internal`, founderEmail }),
  geminiReasonerFactory = null,
  inspectAdmission = inspectGeminiAdmission,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    if (req.method === 'GET') {
      let snapshot = null;
      try { snapshot = await loadObsidian(req.env); } catch {}
      let admission = null;
      try { admission = await inspectAdmission({ env: req.env, speech: false }); } catch {}
      return res.status(200).json({
        data: {
          engine: '@langchain/langgraph',
          agentCount: 16,
          agents: getWorkforceBridgeMatrix(),
          obsidian: {
            key: OBSIDIAN_SNAPSHOT_KEY,
            synced: Boolean(snapshot && Array.isArray(snapshot.notes)),
            noteCount: Array.isArray(snapshot?.notes) ? snapshot.notes.length : 0,
            syncedAt: snapshot?.syncedAt ?? null,
          },
          gemini: {
            admissionReady: Boolean(admission?.providerEvidenceReady),
            reason: admission?.reason || 'UNAVAILABLE',
          },
          actionAuthorized: false,
          productionWriteAuthorized: false,
        },
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    if (!checkSameOrigin(req)) {
      return res.status(403).json(apiError('CSRF_ORIGIN_MISMATCH', 'Same-origin header required'));
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (hasSecretKeyword(body.question)) {
      return res.status(422).json(apiError('QUERY_REJECTED', 'Secret-bearing queries are rejected'));
    }

    try {
      const reader = getReader(req.env);
      const runner = createLangGraph16AgentRunner({
        vyndiReader: reader,
        submitDraft: submitDraftFactory(req.env, session.email),
        obsidianLoader: () => loadObsidian(req.env),
        geminiReasoner: geminiReasonerFactory
          ? geminiReasonerFactory(req.env)
          : makeDefaultGeminiReasoner(req.env, inspectAdmission),
      });
      const result = await runner.run({
        employeeId: String(body.employeeId || '').trim(),
        question: body.question,
        readActionType: body.readActionType ? String(body.readActionType).trim() : null,
        draftRequest: body.draftRequest && typeof body.draftRequest === 'object' ? body.draftRequest : null,
      });
      return res.status(200).json({ data: result });
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 500;
      return res.status(status).json(apiError(err?.code || 'AGENT_DISPATCH_FAILED', err?.message || 'Agent dispatch failed'));
    }
  };
}

export default createAgentDispatchHandler();
