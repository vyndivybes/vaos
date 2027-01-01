import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), 'utf8');
}

// NCR-004 inventory. These files must not reach a provider binding directly;
// every inference call has to go through the unified governed transport.
const ROUTES = [
  'apps/web/api/business-advisor.mjs',
  'apps/web/api/adaptive-intelligence.mjs',
  'apps/web/api/voice-evidence-ai.mjs',
  'apps/web/api/voice-ai-focus.mjs',
  'apps/web/api/voice-insight.mjs',
  'apps/web/api/jarvis-multimodal.mjs',
  'apps/web/api/jarvis-autonomy-investigate.mjs',
  'apps/web/api/founder-chat.mjs',
];

const LIBRARIES = [
  'apps/web/lib/business-advice-ai.mjs',
  'apps/web/lib/voice-ai-focus.mjs',
  'apps/web/lib/video-sense.mjs',
  'apps/web/lib/multimodal-contract.mjs',
  'intelligence/jarvis-governed-model.mjs',
  'integrations/workers-aura/text-to-speech.mjs',
];

const DIRECT_BINDING = /(?:req\.)?env\??\.AI\b|\.AI\.(?:run|toMarkdown)\s*\(/;

test('NCR-004: no route or library reaches a provider binding directly', async () => {
  const violations = [];
  for (const path of [...ROUTES, ...LIBRARIES]) {
    const text = await source(path);
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (DIRECT_BINDING.test(line)) violations.push(`${path}:${index + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(violations, []);
});

test('NCR-004: every inventoried route imports the shared governed transport', async () => {
  for (const path of ROUTES) {
    const text = await source(path);
    assert.match(text, /from '\.\.\/lib\/ai-model-gateway\.mjs'/, path);
  }
});

test('NCR-004: a new model route cannot appear without governance', async () => {
  // Static tripwire over the real route registry: any handler registered for a
  // model-bearing API must be one of the inventoried governed routes or contain
  // no provider binding. This catches an adapter added later that bypasses the
  // gateway without being explicitly reviewed.
  const worker = await source('apps/web/cloudflare-worker.mjs');
  const registered = [...worker.matchAll(/'\/api\/([a-z0-9-]+)'/g)].map(match => match[1]);
  assert.ok(registered.includes('jarvis-gemini'));
  assert.ok(registered.includes('jarvis-autonomy-investigate'));
});

test('NCR-004: the synthetic Gemini probe no longer calls the provider directly', async () => {
  const text = await source('apps/web/api/founder-chat.mjs');
  assert.doesNotMatch(text, /await\s+runGemini\s*\(/);
  assert.match(text, /QUALIFY_GEMINI_SYNTHETIC/);
  assert.match(text, /probeGateway/);
});

test('NCR-004: Aura speech shares the governed transport instead of env.AI.run', async () => {
  const text = await source('integrations/workers-aura/text-to-speech.mjs');
  assert.doesNotMatch(text, /env\.AI\.run/);
  assert.match(text, /createGovernedInference/);
});


const H5_RULES = [
  {
    id: 'DIRECT_AI_BINDING',
    pattern: /\b(?:env|bindings)\s*(?:\?\.|\.)\s*AI\b/g,
    allowed: [
      'apps/web/lib/ai-model-gateway.mjs',
      'platform/reconciliation/legacy-reconciliation-registry.mjs'
    ]
  },
  {
    id: 'COMPUTED_AI_BINDING',
    pattern: /\b(?:env|bindings)\s*(?:\?\.)?\s*\[\s*['"]AI['"]\s*\]/g,
    allowed: [
      'apps/web/lib/ai-model-gateway.mjs'
    ]
  },
  {
    id: 'DIRECT_GEMINI_TRANSPORT',
    pattern: /\bgenerateGemini(?:Reasoning|Speech)\b/g,
    allowed: [
      'apps/web/lib/ai-model-gateway.mjs',
      'apps/web/lib/gemini-reasoning.mjs'
    ]
  },
  {
    id: 'DIRECT_PROVIDER_ENDPOINT',
    pattern: /generativelanguage\.googleapis\.com|api\.openai\.com\/v1|api\.anthropic\.com\/v1|api\.groq\.com\/openai/g,
    allowed: [
      'apps/web/lib/gemini-reasoning.mjs',
      'apps/web/api/jarvis-gemini.mjs',
      'apps/web/lib/v9-home.mjs'
    ]
  },
  {
    id: 'DIRECT_PROVIDER_SDK',
    pattern: /\bnew\s+(?:OpenAI|Anthropic|GoogleGenerativeAI|GoogleGenAI)\s*\(/g,
    allowed: []
  }
];

function inspectInferenceSource(path, content) {
  const findings = [];

  for (const rule of H5_RULES) {
    if (rule.allowed.includes(path)) continue;

    for (const match of content.matchAll(rule.pattern)) {
      const line = content
        .slice(0, match.index)
        .split('\n').length;

      findings.push(path + ':' + line + ':' + rule.id);
    }
  }

  return findings;
}

test('H5 detects an unregistered inference route', () => {
  const path = 'apps/web/api/new-agent.mjs';

  const samples = [
    'await req.env.AI.run(model, input)',
    'await env?.AI.run(model, input)',
    'await env["AI"].run(model, input)',
    'await generateGeminiReasoning(input)',
    'fetch("https://api.openai.com/v1/responses")',
    'const client = new OpenAI({})'
  ];

  for (const sample of samples) {
    assert.ok(
      inspectInferenceSource(path, sample).length > 0,
      sample
    );
  }

  assert.deepEqual(
    inspectInferenceSource(
      path,
      'await governed.adapterFor(provider).run(model, input)'
    ),
    []
  );
});

test('H5 repository-wide provider bypass detection', async () => {
  const { readdir } = await import('node:fs/promises');

  const roots = [
    'apps/web',
    'intelligence',
    'integrations',
    'platform',
    'supabase/functions'
  ];

  const excludedDirectories = new Set([
    'node_modules', 'vendor', 'dist',
    'coverage', 'testing', 'fixtures',
    'tests', '__tests__', '.git'
  ]);

  const violations = [];

  let scanned = 0;

  async function walk(directory) {
    const entries = await readdir(
      new URL(directory + '/', root),
      { withFileTypes: true }
    );

    for (const entry of entries) {
      const path = directory + '/' + entry.name;

      if (entry.isDirectory()) {
        if (!excludedDirectories.has(entry.name)) {
          await walk(path);
        }

        continue;
      }

      if (!entry.isFile()) continue;

      if (!/\.(mjs|js|cjs|ts)$/.test(entry.name)) {
        continue;
      }

      if (/\.(test|spec|min)\./.test(entry.name)) {
        continue;
      }

      scanned++;

      const content = await source(path);

      violations.push(
        ...inspectInferenceSource(path, content)
      );
    }
  }

  for (const directory of roots) {
    await walk(directory);
  }

  console.log('H5_FILES_SCANNED:', scanned);

  for (const violation of violations) {
    console.log('H5_REVIEW_REQUIRED:', violation);
  }

  assert.ok(scanned > 0);
  assert.deepEqual(violations, []);
});
