import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAiModelGateway,
  createGeminiProvider,
  createWorkersAiProvider,
} from './ai-model-gateway.mjs';

const NOW = () => new Date('2026-11-30T00:00:00.000Z');

function evidence(providerId = 'free-a', overrides = {}) {
  return {
    schemaVersion: 'vaos.provider-qualification.zero-cost.v1',
    providerId,
    capability: 'ai.inference',
    checkId: 'ai-zero-cost-billing',
    outcome: 'pass',
    evidenceClass: 'synthetic',
    billing: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0, paidFallback: false },
    authorityRef: 'qualification:synthetic',
    evidenceRefs: ['qualification:synthetic:' + providerId],
    recordedAt: '2026-11-01T00:00:00.000Z',
    validUntil: '2027-11-01T00:00:00.000Z',
    ...overrides,
  };
}

function freeProvider(overrides = {}) {
  return {
    providerId: 'free-a',
    models: ['free-model'],
    operations: ['generation'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    retrySafe: false,
    async generate() {
      return { output: { response: 'ok' }, model: 'free-model' };
    },
    ...overrides,
  };
}

function telemetrySink() {
  const events = [];
  return { events, record: async event => { events.push(event); } };
}

function request(overrides = {}) {
  return {
    operation: 'generation',
    prompt: 'synthetic prompt that must never be logged',
    maxOutputTokens: 32,
    model: 'free-model',
    ...overrides,
  };
}

function gateway(options = {}) {
  return createAiModelGateway({
    zeroCostEvidence: [evidence()],
    allowSyntheticZeroCostEvidence: true,
    now: NOW,
    ...options,
  });
}

test('authorized, evidence-qualified provider returns output and sanitized telemetry', async () => {
  const sink = telemetrySink();
  const model = gateway({
    providers: [freeProvider()],
    recordTelemetry: sink.record,
  });
  const result = await model.generate(request({ prompt: 'PRIVATE-PROMPT-do-not-log' }));
  assert.equal(result.ok, true);
  assert.equal(result.providerId, 'free-a');
  assert.equal(result.model, 'free-model');
  assert.deepEqual(result.output, { response: 'ok' });
  assert.equal(result.attempts, 1);
  assert.equal(result.outcome, 'SUCCEEDED');
  assert.equal(sink.events.length, 1);
  const telemetry = sink.events[0];
  assert.equal(telemetry.schemaVersion, 'vaos.ai.gateway.telemetry.v1');
  assert.equal(telemetry.attributes['vaos.ai.provider'], 'free-a');
  assert.equal(telemetry.attributes['gen_ai.request.model'], 'free-model');
  assert.equal(telemetry.attributes['vaos.ai.status'], 'succeeded');
  // Synthetic qualification evidence must never be reported as live billing.
  assert.equal(telemetry.attributes['vaos.ai.zero_cost_verified'], false);
  assert.equal(telemetry.attributes['vaos.ai.cost.live_billing_verified'], false);
  assert.equal(telemetry.attributes['vaos.ai.cost.evidence_class'], 'synthetic');
  assert.equal(telemetry.attributes['vaos.ai.cost.declared_free_tier'], true);
  const serialized = JSON.stringify(telemetry);
  assert.equal(serialized.includes('PRIVATE-PROMPT-do-not-log'), false);
  assert.equal(serialized.includes('synthetic prompt'), false);
  assert.equal(serialized.includes('ok"'), false);
});

test('providers are never invoked unless explicitly authorized', async () => {
  let calls = 0;
  const telemetry = telemetrySink();
  const model = gateway({
    providers: [freeProvider({
      authorized: false,
      async generate() { calls += 1; return { output: { response: 'leak' } }; },
    })],
    recordTelemetry: telemetry.record,
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PROVIDER_UNAUTHORIZED');
  assert.equal(calls, 0);
  assert.equal(telemetry.events.length, 1);
});

test('a paid provider can never be used, even as a fallback', async () => {
  let paidCalls = 0;
  let freeCalls = 0;
  const telemetry = telemetrySink();
  const model = gateway({
    providers: [
      freeProvider({
        async generate() {
          freeCalls += 1;
          const error = new Error('primary failed after a bounded request');
          error.code = 'PRIMARY_FAILED';
          error.outcome = 'CONFIRMED_NO_EFFECT';
          error.retryable = false;
          throw error;
        },
      }),
      freeProvider({
        providerId: 'paid-a',
        zeroCost: false,
        cost: { tier: 'paid', inputPerMillionUsd: 0.5, outputPerMillionUsd: 1.5 },
        async generate() { paidCalls += 1; return { output: { response: 'paid' } }; },
      }),
    ],
    recordTelemetry: telemetry.record,
  });
  const result = await model.generate(request({ allowFallback: true }));
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PAID_FALLBACK_BLOCKED');
  assert.equal(freeCalls, 1);
  assert.equal(paidCalls, 0);
  assert.equal(result.telemetry.attributes['vaos.ai.paid_fallback_blocked'], true);
  assert.equal(telemetry.events.at(-1).attributes['vaos.ai.paid_fallback_blocked'], true);
});

test('declared free-tier metadata without independent evidence fails closed', async () => {
  let calls = 0;
  const model = createAiModelGateway({
    providers: [freeProvider({
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    })],
    now: NOW,
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'ZERO_COST_UNVERIFIED');
  assert.equal(calls, 0);
  assert.equal(result.telemetry.attributes['vaos.ai.cost.declared_free_tier'], true);
  assert.equal(result.telemetry.attributes['vaos.ai.cost.verified'], false);
});

test('expired zero-cost evidence fails closed', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    })],
    zeroCostEvidence: [evidence('free-a', { validUntil: '2026-11-29T00:00:00.000Z' })],
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'ZERO_COST_UNVERIFIED');
  assert.equal(calls, 0);
});

test('synthetic evidence is rejected when live evidence is required', () => {
  assert.throws(() => createAiModelGateway({
    providers: [freeProvider()],
    zeroCostEvidence: [evidence()],
    now: NOW,
  }), /ZERO_COST_EVIDENCE_INVALID/);
});

test('a provider that reports paid usage is rejected', async () => {
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        return { output: { response: 'paid response' }, model: 'free-model', usage: { costUsd: 0.02 } };
      },
    })],
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PAID_USAGE_REJECTED');
});

test('retries only occur for explicitly not-dispatched, retry-safe failures', async () => {
  let attempts = 0;
  const model = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        attempts += 1;
        if (attempts < 3) {
          const error = new Error('temporary before dispatch');
          error.code = 'PROVIDER_TEMPORARY';
          error.retryable = true;
          error.outcome = 'NOT_DISPATCHED';
          throw error;
        }
        return { output: { response: 'third time' }, model: 'free-model' };
      },
    })],
    sleep: async () => {},
  });
  const result = await model.generate(request({ maxAttempts: 3 }));
  assert.equal(result.ok, true);
  assert.equal(attempts, 3);
  assert.equal(result.attempts, 3);

  let cappedAttempts = 0;
  const capped = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        cappedAttempts += 1;
        const error = new Error('still temporary before dispatch');
        error.code = 'PROVIDER_TEMPORARY';
        error.retryable = true;
        error.outcome = 'NOT_DISPATCHED';
        throw error;
      },
    })],
    sleep: async () => {},
  });
  const failed = await capped.generate(request({ maxAttempts: 2 }));
  assert.equal(failed.ok, false);
  assert.equal(cappedAttempts, 2);
  assert.equal(failed.attempts, 2);
  assert.equal(failed.code, 'PROVIDER_TEMPORARY');
});

test('an ambiguous retryable failure is never retried', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        calls += 1;
        const error = new Error('connection reset after dispatch');
        error.code = 'PROVIDER_TEMPORARY';
        error.retryable = true;
        // No outcome: the invocation may have executed.
        throw error;
      },
    })],
  });
  const result = await model.generate(request({ maxAttempts: 3 }));
  assert.equal(result.ok, false);
  assert.equal(calls, 1);
  assert.equal(result.attempts, 1);
  assert.equal(result.outcome, 'UNKNOWN');
  assert.equal(result.retryable, false);
});

test('non-retry-safe providers and non-retryable errors are attempted once', async () => {
  let unsafeCalls = 0;
  const unsafe = gateway({
    providers: [freeProvider({
      async generate() {
        unsafeCalls += 1;
        const error = new Error('temporary before dispatch');
        error.retryable = true;
        error.outcome = 'NOT_DISPATCHED';
        throw error;
      },
    })],
  });
  const first = await unsafe.generate(request({ maxAttempts: 3 }));
  assert.equal(first.ok, false);
  assert.equal(unsafeCalls, 1);

  let quotaCalls = 0;
  const quota = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        quotaCalls += 1;
        const error = new Error('quota');
        error.status = 429;
        throw error;
      },
    })],
  });
  const second = await quota.generate(request({ maxAttempts: 3 }));
  assert.equal(second.ok, false);
  assert.equal(second.code, 'QUOTA_EXHAUSTED');
  assert.equal(quotaCalls, 1);
});

test('a stuck provider is bounded once and never retried or failed over', async () => {
  let calls = 0;
  let fallbackCalls = 0;
  const model = gateway({
    providers: [
      freeProvider({
        retrySafe: true,
        async generate() {
          calls += 1;
          return new Promise(() => {});
        },
      }),
      freeProvider({
        providerId: 'free-b',
        async generate() { fallbackCalls += 1; return { output: { response: 'fallback' } }; },
      }),
    ],
    zeroCostEvidence: [evidence('free-a'), evidence('free-b')],
  });
  // Deterministic timeout: the stuck provider never resolves, so the gateway
  // must bound it with its own 60ms timer. No wall-clock assertion needed.
  const result = await model.generate(request({ maxAttempts: 3, timeoutMs: 60, allowFallback: true }));
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GATEWAY_TIMEOUT');
  assert.equal(result.outcome, 'UNKNOWN');
  assert.equal(result.cancellation, 'UNSUPPORTED');
  assert.equal(result.retryable, false);
  assert.equal(calls, 1);
  assert.equal(fallbackCalls, 0);
});

test('a late provider response after timeout is observed but never returned or retried', async () => {
  let calls = 0;
  let late = 0;
  const lateResults = [];
  const model = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        calls += 1;
        if (calls === 1) {
          await new Promise(resolve => setTimeout(resolve, 120));
          late += 1;
          return { output: { response: 'late' }, model: 'free-model' };
        }
        return { output: { response: 'second' }, model: 'free-model' };
      },
    })],
    onLateResponse: event => lateResults.push(event),
  });
  const result = await model.generate(request({ maxAttempts: 3, timeoutMs: 50 }));
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GATEWAY_TIMEOUT');
  assert.equal(result.outcome, 'UNKNOWN');
  assert.equal(calls, 1);
  await new Promise(resolve => setTimeout(resolve, 160));
  assert.equal(late, 1);
  assert.equal(lateResults.length, 1);
  assert.equal(lateResults[0].outcome, 'late-success');
  // H8D: late diagnostics contain metadata only.
  assert.deepEqual(
    Object.keys(lateResults[0]).sort(),
    ['outcome', 'providerId']
  );

});

test('external cancellation is reported as unsupported when the provider ignores abort', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      retrySafe: true,
      async generate() {
        calls += 1;
        return new Promise(() => {});
      },
    })],
  });
  const controller = new AbortController();
  const pending = model.generate(request({ signal: controller.signal, maxAttempts: 3, timeoutMs: 5000 }));
  setTimeout(() => controller.abort(), 20);
  const result = await pending;
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GATEWAY_ABORTED');
  assert.equal(result.outcome, 'UNKNOWN');
  assert.equal(result.cancellation, 'UNSUPPORTED');
  assert.equal(calls, 1);
});

test('a provider-confirmed cancellation is reported as confirmed and not retried', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      retrySafe: true,
      cancellation: 'signal-forwarded',
      async generate() {
        calls += 1;
        const error = new Error('cancelled before first token');
        error.code = 'GATEWAY_CANCELLED_CONFIRMED';
        error.cancellationConfirmed = true;
        throw error;
      },
    })],
  });
  const result = await model.generate(request({ maxAttempts: 3 }));
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GATEWAY_CANCELLED_CONFIRMED');
  assert.equal(result.cancellation, 'CONFIRMED');
  assert.equal(result.outcome, 'CONFIRMED_NO_EFFECT');
  assert.equal(calls, 1);
});

test('provider concurrency is bounded and excess queued calls fail closed', async () => {
  let active = 0;
  let maximum = 0;
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        active += 1;
        maximum = Math.max(maximum, active);
        await new Promise(resolve => setTimeout(resolve, 30));
        active -= 1;
        return { output: { response: 'ok' }, model: 'free-model' };
      },
    })],
    maxConcurrentCalls: 2,
    maxQueuedCalls: 1,
  });
  const results = await Promise.all(Array.from({ length: 5 }, () => model.generate(request())));
  assert.equal(maximum, 2);
  assert.equal(results.filter(result => result.ok).length, 3);
  assert.equal(results.filter(result => result.code === 'GATEWAY_CONCURRENCY_LIMIT').length, 2);
});

test('quota denial happens before any provider call', async () => {
  let calls = 0;
  const claims = [];
  const model = gateway({
    providers: [freeProvider({
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    })],
    quota: {
      async claim(input) {
        claims.push(input);
        return { allowed: false, remaining: 0 };
      },
    },
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'QUOTA_EXHAUSTED');
  assert.equal(calls, 0);
  assert.equal(claims.length, 1);
  assert.equal(claims[0].providerId, 'free-a');
  assert.equal(claims[0].tenantId, 'vaos');
  assert.equal(claims[0].userId, 'system');
});

test('an unavailable quota service fails closed without inference', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    })],
    quota: { async claim() { throw new Error('store offline'); } },
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'QUOTA_UNAVAILABLE');
  assert.equal(calls, 0);
});

test('quota exhaustion never hops to another provider', async () => {
  let secondCalls = 0;
  let paidCalls = 0;
  const model = gateway({
    providers: [
      freeProvider({ providerId: 'free-a' }),
      freeProvider({
        providerId: 'free-b',
        async generate() { secondCalls += 1; return { output: { response: 'secondary' } }; },
      }),
      freeProvider({
        providerId: 'paid-a',
        zeroCost: false,
        cost: { tier: 'paid', inputPerMillionUsd: 1, outputPerMillionUsd: 1 },
        async generate() { paidCalls += 1; return { output: { response: 'paid' } }; },
      }),
    ],
    zeroCostEvidence: [evidence('free-a'), evidence('free-b')],
    quota: { async claim() { return { allowed: false, remaining: 0 }; } },
  });
  const result = await model.generate(request({ allowFallback: true }));
  assert.equal(result.ok, false);
  assert.equal(result.code, 'QUOTA_EXHAUSTED');
  assert.equal(secondCalls, 0);
  assert.equal(paidCalls, 0);
});

test('fallback can use another qualified free provider but never an ambiguous one', async () => {
  const model = gateway({
    providers: [
      freeProvider({
        async generate() {
          const error = new Error('rejected before dispatch');
          error.code = 'PRIMARY_UNAVAILABLE';
          error.outcome = 'NOT_DISPATCHED';
          error.retryable = true;
          throw error;
        },
      }),
      freeProvider({
        providerId: 'free-b',
        models: ['free-model'],
        async generate() { return { output: { response: 'secondary' }, model: 'free-model' }; },
      }),
    ],
    zeroCostEvidence: [evidence('free-a'), evidence('free-b')],
  });
  const result = await model.generate(request({ allowFallback: true }));
  assert.equal(result.ok, true);
  assert.equal(result.providerId, 'free-b');
  assert.equal(result.output.response, 'secondary');
});

test('allowed, denied and preferred provider ids constrain routing', async () => {
  const providers = [
    freeProvider({ providerId: 'free-a' }),
    freeProvider({ providerId: 'free-b', async generate() { return { output: { response: 'b' } }; } }),
  ];
  const qual = [evidence('free-a'), evidence('free-b')];
  const allowed = gateway({ providers, zeroCostEvidence: qual });
  const allowedResult = await allowed.generate(request({ allowedProviderIds: ['free-b'] }));
  assert.equal(allowedResult.providerId, 'free-b');

  const denied = gateway({ providers, zeroCostEvidence: qual });
  const deniedResult = await denied.generate(request({
    preferredProviderIds: ['free-a'],
    deniedProviderIds: ['free-a'],
  }));
  assert.equal(deniedResult.providerId, 'free-b');

  const noMatch = gateway({ providers, zeroCostEvidence: qual });
  const blocked = await noMatch.generate(request({ allowedProviderIds: ['paid-z'] }));
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'NO_AUTHORIZED_PROVIDER');
});

test('a provider-authorization hook can revoke a provider dynamically', async () => {
  let calls = 0;
  const model = gateway({
    providers: [freeProvider({
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    })],
    authorizeProvider: async () => false,
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PROVIDER_UNAUTHORIZED');
  assert.equal(calls, 0);
});

test('provider error messages and secrets never enter telemetry', async () => {
  const telemetry = telemetrySink();
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        const error = new Error('SECRET_PROVIDER_MESSAGE sk-live-do-not-log');
        error.code = 'PROVIDER_FAILURE';
        throw error;
      },
    })],
    recordTelemetry: telemetry.record,
  });
  const result = await model.generate(request());
  assert.equal(result.ok, false);
  assert.equal(result.code, 'PROVIDER_FAILURE');
  const serialized = JSON.stringify(telemetry.events);
  assert.equal(serialized.includes('SECRET_PROVIDER_MESSAGE'), false);
  assert.equal(serialized.includes('sk-live-do-not-log'), false);
  assert.equal(serialized.includes('PRIVATE-PROMPT'), false);
});

test('message-only provider codes such as Gemini are classified safely', async () => {
  const run = async message => {
    const model = gateway({
      providers: [freeProvider({
        retrySafe: true,
        async generate() { throw new Error(message); },
      })],
    });
    return model.generate(request({ maxAttempts: 3 }));
  };
  const quota = await run('GEMINI_HTTP_429');
  assert.equal(quota.code, 'QUOTA_EXHAUSTED');
  assert.equal(quota.attempts, 1);
  const unavailable = await run('GEMINI_HTTP_503');
  assert.equal(unavailable.code, 'GEMINI_HTTP_503');
  assert.equal(unavailable.retryable, false);
  assert.equal(unavailable.attempts, 1);
  assert.equal(unavailable.outcome, 'UNKNOWN');
  const rejected = await run('GEMINI_HTTP_400');
  assert.equal(rejected.code, 'GEMINI_HTTP_400');
  assert.equal(rejected.attempts, 1);
  assert.equal(rejected.outcome, 'NOT_DISPATCHED');
});

test('invalid requests fail closed before selecting a provider', async () => {
  const model = gateway({ providers: [freeProvider()] });
  await assert.rejects(() => model.generate({ operation: 'generation' }), /AI_GATEWAY_INPUT_INVALID:prompt/);
  await assert.rejects(() => model.generate(request({ operation: 'invalid' })), /AI_GATEWAY_INPUT_INVALID:operation/);
  await assert.rejects(() => model.generate(request({ maxOutputTokens: 0 })), /AI_GATEWAY_INPUT_INVALID:maxOutputTokens/);
  await assert.rejects(() => model.generate(request({ allowPaid: true })), /ZERO_COST_REQUIRED/);
});

test('Workers AI adapter preserves the existing ai.run contract', async () => {
  const calls = [];
  const ai = {
    async run(model, options) {
      calls.push({ model, options });
      return { response: '{"total":4}' };
    },
  };
  const model = gateway({
    providers: [createWorkersAiProvider({ ai })],
    zeroCostEvidence: [evidence('cloudflare-workers-ai')],
  });
  const result = await model.generate(request({
    model: '@cf/google/gemma-4-26b-a4b-it',
    prompt: 'Return {"total":4}',
    temperature: 0,
  }));
  assert.equal(result.ok, true);
  assert.equal(result.providerId, 'cloudflare-workers-ai');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(calls[0].options.prompt, 'Return {"total":4}');
  assert.equal(calls[0].options.max_tokens, 32);
  assert.equal(calls[0].options.temperature, 0);
  assert.equal(calls[0].options.stream, false);
  assert.deepEqual(result.output, { response: '{"total":4}' });
});

test('Gemini adapter preserves the existing generateGeminiReasoning contract', async () => {
  const calls = [];
  const model = gateway({
    providers: [createGeminiProvider({
      apiKey: 'synthetic-gemini-key',
      runGemini: async input => {
        calls.push(input);
        return { response: '{"acceptedJobs":11}', model: 'gemini-3.6-flash-001' };
      },
    })],
    zeroCostEvidence: [evidence('google-gemini')],
  });
  const result = await model.generate(request({
    model: undefined,
    prompt: 'synthetic factory question',
    maxOutputTokens: 128,
  }));
  assert.equal(result.ok, true);
  assert.equal(result.providerId, 'google-gemini');
  assert.equal(result.model, 'gemini-3.6-flash-001');
  assert.deepEqual(result.output, {
    response: '{"acceptedJobs":11}',
    model: 'gemini-3.6-flash-001',
    provider: 'google-gemini',
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].apiKey, 'synthetic-gemini-key');
  assert.equal(calls[0].prompt, 'synthetic factory question');
  assert.equal(calls[0].maxOutputTokens, 128);
});


test('NCR-007 unresolved invocation retains slot', async () => {
  let calls = 0;
  let finish;
  const model = gateway({
    maxConcurrentCalls: 1,
    maxQueuedCalls: 0,
    providers: [freeProvider({
      async generate() {
        calls++;
        if (calls === 1) {
          return new Promise(resolve => { finish = resolve; });
        }
        return { output: { response: 'ok' } };
      }
    })]
  });

  const first = await model.generate(request({ timeoutMs: 60 }));
  assert.equal(first.ok, false);

  const second = await model.generate(request());
  assert.equal(second.ok, false);
  assert.equal(calls, 1);

  finish({ output: { response: 'late' } });
  await new Promise(resolve => setImmediate(resolve));

  const third = await model.generate(request());
  assert.equal(third.ok, true);
  assert.equal(calls, 2);
});


test('H4B2 independent gateways share execution fence', async () => {
  let calls = 0;
  let activeToken = null;

  const fence = {
    async acquire({ token }) {
      if (activeToken) return { admitted: false };
      activeToken = token;
      return { admitted: true };
    },
    async release({ token }) {
      if (token !== activeToken) {
        return { released: false };
      }
      activeToken = null;
      return { released: true };
    }
  };

  const provider = freeProvider({
    async generate() {
      calls++;
      if (calls === 1) {
        return new Promise(() => {});
      }
      return { output: { response: 'ok' } };
    }
  });

  const first = gateway({
    providers: [provider],
    executionFence: fence
  });

  const second = gateway({
    providers: [provider],
    executionFence: fence
  });

  const result = await first.generate(
    request({ timeoutMs: 60 })
  );

  assert.equal(result.ok, false);
  assert.ok(activeToken);

  const blocked = await second.generate(request());

  assert.equal(blocked.ok, false);
  assert.equal(calls, 1);
  assert.ok(activeToken);
});

test('H4B2 confirmed completion releases execution fence', async () => {
  let activeToken = null;
  let releases = 0;

  const fence = {
    async acquire({ token }) {
      if (activeToken) return { admitted: false };
      activeToken = token;
      return { admitted: true };
    },
    async release({ token }) {
      if (token !== activeToken) {
        return { released: false };
      }
      activeToken = null;
      releases++;
      return { released: true };
    }
  };

  const model = gateway({
    providers: [freeProvider()],
    executionFence: fence
  });

  assert.equal(
    (await model.generate(request())).ok, true
  );

  assert.equal(activeToken, null);
  assert.equal(releases, 1);

  assert.equal(
    (await model.generate(request())).ok, true
  );

  assert.equal(releases, 2);
});

test('H4B2 unavailable execution fence denies inference', async () => {
  let calls = 0;

  const model = gateway({
    providers: [freeProvider({
      async generate() {
        calls++;
        return { output: { response: 'unexpected' } };
      }
    })],
    executionFence: {
      async acquire() {
        throw new Error('STORE_UNAVAILABLE');
      },
      async release() {
        return { released: false };
      }
    }
  });

  assert.equal(
    (await model.generate(request())).ok, false
  );

  assert.equal(calls, 0);
});

function speechFenceFixture() {
  let active = null;
  let releases = 0;

  return {
    get active() { return active; },
    get releases() { return releases; },

    async acquire({ token }) {
      if (active) return { admitted: false };
      active = token;
      return { admitted: true };
    },

    async release({ token }) {
      if (active !== token) {
        return { released: false };
      }

      active = null;
      releases++;
      return { released: true };
    }
  };
}

function speechRequest(overrides = {}) {
  return request({
    operation: 'speech',
    payload: {
      input: { text: 'Synthetic JARVIS voice test' },
      options: {}
    },
    ...overrides
  });
}

test('H4B3 completed speech releases fence', async () => {
  const fence = speechFenceFixture();

  const model = gateway({
    executionFence: fence,
    providers: [freeProvider({
      operations: ['speech'],

      async generate() {
        assert.ok(fence.active);

        return {
          output: new Response(
            new Uint8Array([73, 68, 51, 4, 0, 0]),
            {
              headers: {
                'content-type': 'audio/mpeg'
              }
            }
          )
        };
      }
    })]
  });

  const result = await model.generate(speechRequest());

  assert.equal(result.ok, true);
  assert.equal(fence.active, null);
  assert.equal(fence.releases, 1);

  assert.deepEqual(
    new Uint8Array(await result.output.arrayBuffer()),
    new Uint8Array([73, 68, 51, 4, 0, 0])
  );
});

test('H4B3 unfinished speech retains fence', async () => {
  const fence = speechFenceFixture();
  let calls = 0;

  const provider = freeProvider({
    operations: ['speech'],

    async generate() {
      calls++;

      return {
        output: new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new Uint8Array([73, 68, 51])
              );
            },
            pull() {
              return new Promise(() => {});
            }
          })
        )
      };
    }
  });

  const first = gateway({
    providers: [provider],
    executionFence: fence
  });

  const second = gateway({
    providers: [provider],
    executionFence: fence
  });

  const result = await first.generate(
    speechRequest({ timeoutMs: 60 })
  );

  assert.equal(result.ok, false);
  assert.ok(fence.active);
  assert.equal(fence.releases, 0);

  assert.equal(
    (await second.generate(speechRequest())).ok,
    false
  );

  assert.equal(calls, 1);
});

test('H4B3 oversized speech retains fence', async () => {
  const fence = speechFenceFixture();

  const model = gateway({
    executionFence: fence,

    providers: [freeProvider({
      operations: ['speech'],
      async generate() {
        return {
          output: new Response(
            new Uint8Array(1048577)
          )
        };
      }
    })]
  });

  const result = await model.generate(speechRequest());

  assert.equal(result.ok, false);
  assert.ok(fence.active);
  assert.equal(fence.releases, 0);
});

test('H4C2 provider usage is measured', async () => {
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        return {
          output: { response: 'ok' },
          usage: {
            prompt_tokens: 120,
            completion_tokens: 80,
            total_tokens: 200
          }
        };
      }
    })]
  });

  const result = await model.generate(request());
  const a = result.telemetry.attributes;

  assert.equal(result.ok, true);
  assert.equal(a['gen_ai.usage.input_tokens'], 120);
  assert.equal(a['gen_ai.usage.output_tokens'], 80);
  assert.equal(a['vaos.ai.usage.total_tokens'], 200);
  assert.equal(
    a['vaos.ai.usage.status'],
    'PROVIDER_REPORTED'
  );
});

test('H4C2 missing usage never becomes zero', async () => {
  const model = gateway({
    providers: [freeProvider()]
  });

  const result = await model.generate(request());
  const a = result.telemetry.attributes;

  assert.equal(
    a['vaos.ai.usage.status'],
    'UNVERIFIED'
  );

  assert.equal(
    Object.hasOwn(a, 'gen_ai.usage.input_tokens'),
    false
  );
});

test('H4C2 malformed usage is never trusted', async () => {
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        return {
          output: { response: 'ok' },
          usage: {
            prompt_tokens: -1,
            completion_tokens: '100',
            total_tokens: null
          }
        };
      }
    })]
  });

  const result = await model.generate(request());
  const a = result.telemetry.attributes;

  assert.equal(
    a['vaos.ai.usage.status'],
    'UNVERIFIED'
  );

  assert.equal(
    Object.hasOwn(a, 'vaos.ai.usage.total_tokens'),
    false
  );
});

test('H4C2 partial usage is labelled accurately', async () => {
  const model = gateway({
    providers: [freeProvider({
      async generate() {
        return {
          output: {
            response: 'ok',
            usage: { prompt_tokens: 25 }
          }
        };
      }
    })]
  });

  const result = await model.generate(request());
  const a = result.telemetry.attributes;

  assert.equal(
    a['vaos.ai.usage.status'],
    'PARTIAL'
  );

  assert.equal(a['gen_ai.usage.input_tokens'], 25);

  assert.equal(
    Object.hasOwn(a, 'gen_ai.usage.output_tokens'),
    false
  );
});

test('H6B audit failure retains fence', async () => {
  const fence = speechFenceFixture();
  let calls = 0;

  const model = gateway({
    requireDurableAudit: true,
    executionFence: fence,
    recordTelemetry: async () => {
      throw new Error('AUDIT_STORE_OFFLINE');
    },
    providers: [freeProvider({
      async generate() {
        calls++;
        return { output: { response: 'ok' } };
      }
    })]
  });

  const result = await model.generate(request());

  assert.equal(result.ok, false);
  assert.equal(result.code, 'AI_TELEMETRY_UNVERIFIED');
  assert.equal(result.auditStatus, 'FAILED');
  assert.equal(calls, 1);
  assert.ok(fence.active);
  assert.equal(fence.releases, 0);
  assert.equal(Object.hasOwn(result, 'output'), false);
});

test('H6B durable receipt precedes fence release', async () => {
  const fence = speechFenceFixture();

  const model = gateway({
    requireDurableAudit: true,
    executionFence: fence,
    providers: [freeProvider()],

    recordTelemetry: async event => {
      assert.ok(fence.active);
      assert.equal(event.eventId, fence.active);

      return {
        recorded: true,
        eventId: event.eventId
      };
    }
  });

  const result = await model.generate(request());

  assert.equal(result.ok, true);
  assert.equal(result.auditStatus, 'RECORDED');
  assert.equal(fence.releases, 1);
  assert.equal(fence.active, null);
});

test('H6B missing audit recorder denies required inference', async () => {
  let calls = 0;

  const model = gateway({
    requireDurableAudit: true,
    executionFence: speechFenceFixture(),
    providers: [freeProvider({
      async generate() {
        calls++;
        return { output: { response: 'unexpected' } };
      }
    })]
  });

  const result = await model.generate(request());

  assert.equal(result.ok, false);
  assert.equal(calls, 0);
});

test('H6B mismatched receipt cannot authorize release', async () => {
  const fence = speechFenceFixture();

  const model = gateway({
    requireDurableAudit: true,
    executionFence: fence,
    providers: [freeProvider()],
    recordTelemetry: async () => ({
      recorded: true,
      eventId: crypto.randomUUID()
    })
  });

  const result = await model.generate(request());

  assert.equal(result.ok, false);
  assert.ok(fence.active);
  assert.equal(fence.releases, 0);
});

test('H8D2 Gemini preserves usage metadata', async () => {
  const { generateGeminiReasoning } = await import(
    '../../apps/web/lib/gemini-reasoning.mjs'
  );

  for (const scenario of [
    {
      usage: {
        promptTokenCount: 120,
        candidatesTokenCount: 80,
        totalTokenCount: 200
      },
      status: 'PROVIDER_REPORTED'
    },
    {
      usage: undefined,
      status: 'UNVERIFIED'
    },
    {
      usage: {
        promptTokenCount: -1,
        candidatesTokenCount: '80'
      },
      status: 'UNVERIFIED'
    }
  ]) {
    const provider = createGeminiProvider({
      apiKey: 'synthetic-test-key',
      runGemini: input => generateGeminiReasoning({
        ...input,
        fetchImpl: async () => Response.json({
          modelVersion: 'gemini-3.6-flash',
          candidates: [{
            finishReason: 'STOP',
            content: {
              parts: [{ text: '{"acceptedJobs":11}' }]
            }
          }],
          usageMetadata: scenario.usage
        })
      })
    });

    const model = gateway({
      providers: [provider],
      zeroCostEvidence: [
        evidence('google-gemini')
      ]
    });

    const result = await model.generate(
      request({model: 'gemini-3.6-flash'})
    );

    assert.equal(result.ok, true);

    const a = result.telemetry.attributes;

    assert.equal(
      a['vaos.ai.usage.status'],
      scenario.status
    );

    if (scenario.status === 'PROVIDER_REPORTED') {
      assert.equal(a['gen_ai.usage.input_tokens'], 120);
      assert.equal(a['gen_ai.usage.output_tokens'], 80);
      assert.equal(a['vaos.ai.usage.total_tokens'], 200);
    } else {
      assert.equal(
        Object.hasOwn(a, 'vaos.ai.usage.total_tokens'),
        false
      );
    }
  }
});

test('five native adapters derive the actual version-bound identity and reject missing metadata',async()=>{
 const {createWorkersAiVisionProvider,createWorkersAuraProvider,createWorkersDocumentProvider,createWorkersTranslationProvider}=await import('./ai-model-gateway.mjs');
 const {fingerprintNativeWorkersAiBinding}=await import('../qualification/cloudflare-native-binding.mjs');
 const ai={run(){throw Error('no inference');},toMarkdown(){throw Error('no conversion');}};
 const nativeBinding={accountRef:'a'.repeat(32),workerName:'vaos',version:{id:'12345678-1234-4234-8234-123456789abc',tag:'b'.repeat(40)}};
 const expected=await fingerprintNativeWorkersAiBinding({...nativeBinding,ai});
 for(const factory of [createWorkersAiProvider,createWorkersAiVisionProvider,createWorkersAuraProvider,createWorkersDocumentProvider,createWorkersTranslationProvider]){
  const provider=factory({ai,nativeBinding});
  assert.equal(await provider.credentialFingerprint(),expected);
  await assert.rejects(factory({ai}).credentialFingerprint(),/NATIVE_AI_BINDING_UNVERIFIED/);
 }
});

test('FR03 failed dispatch and later denied admission retain distinct reservation evidence', async () => {
  let active = null, calls = 0;
  const events = [];
  const fence = {
    async acquire({token}) {
      if (active) return {admitted:false};
      active=token; return {admitted:true};
    },
    async release() { throw Error('Unknown outcomes must never release'); }
  };
  const model=gateway({
    providers:[freeProvider({async generate(){calls++;const e=Error('SECRET_PROVIDER_MESSAGE');e.code='PROVIDER_FAILURE';throw e;}})],
    executionFence:fence,
    recordTelemetry:async event=>{events.push(event);return {recorded:true,eventId:event.eventId};}
  });
  const first=await model.generate(request());
  const second=await model.generate(request());
  assert.equal(first.code,'AI_FENCE_OUTCOME_UNRESOLVED');
  assert.equal(first.outcome,'UNKNOWN');
  assert.equal(events[0].eventId,active);
  assert.equal(events[0].attributes['vaos.ai.fence.state'],'ACQUIRED');
  assert.equal(events[0].attributes['vaos.ai.fence.cause'],'PROVIDER_FAILURE');
  assert.equal(second.code,'AI_FENCE_BUSY');
  assert.notEqual(events[1].eventId,active);
  assert.equal(events[1].attributes['vaos.ai.fence.state'],'DENIED');
  assert.equal(calls,1);
  assert.doesNotMatch(JSON.stringify(events),/SECRET_PROVIDER_MESSAGE/);
});

test('FR03 uncertain fence acquisition is not misclassified as denied or safe to release',async()=>{
  let calls=0;const events=[];
  const model=gateway({
    providers:[freeProvider({async generate(){calls++;return {output:{response:'unexpected'}};}})],
    executionFence:{async acquire(){throw Error('connection lost');},async release(){throw Error('no release');}},
    recordTelemetry:async event=>{events.push(event);return {recorded:true,eventId:event.eventId};}
  });
  const result=await model.generate(request());
  assert.equal(result.code,'AI_FENCE_UNAVAILABLE');
  assert.equal(events[0].attributes['vaos.ai.fence.state'],'ACQUIRE_UNKNOWN');
  assert.equal(calls,0);
});

test('FR03 admission reports the explicitly selected provider, not unrelated missing evidence',async()=>{
  let calls=0;
  const result=await gateway({
    providers:[freeProvider({providerId:'other-free'}),freeProvider({authorized:false,async generate(){calls++;return {output:{response:'unexpected'}};}})],
  }).generate(request({allowedProviderIds:['free-a']}));
  assert.equal(result.code,'PROVIDER_UNAUTHORIZED');
  assert.equal(result.attempts,0);
  assert.equal(result.telemetry.attributes['vaos.ai.provider'],'free-a');
  assert.equal(calls,0);
});


test('generation preflight is exact-provider and read-only; generation rechecks eligibility',async()=>{
 let calls=0,claims=0,authorized=true;
 const model=gateway({providers:[freeProvider({authorize:()=>authorized,generate:async()=>{calls++;return {output:{response:'ok'},model:'free-model'}}})],quota:{claim:async()=>{claims++;return {allowed:false}}}});
 const result=await model.inspectGenerationAdmission({providerId:'free-a',model:'free-model'});
 assert.equal(result.eligible,true);assert.equal(result.liveVerified,false);assert.equal(result.inferenceDispatched,false);
 assert.equal((await model.inspectGenerationAdmission({providerId:'free-a',model:'wrong-model'})).eligible,false);
 assert.equal((await model.inspectGenerationAdmission({providerId:'missing'})).eligible,false);
 assert.equal(calls,0);assert.equal(claims,0);
 authorized=false;assert.equal((await model.generate(request())).ok,false);assert.equal(calls,0);assert.equal(claims,0);
});
