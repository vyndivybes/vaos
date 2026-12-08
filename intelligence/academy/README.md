# VAOS Intelligence Academy — dataset foundation v1

This is a zero-cost offline synthetic dataset pilot for JARVIS and the existing sixteen workforce roles. It supplements the existing workforce-role-training and paired-evaluation contracts; it does not alter live authority, model gateway, billing, production agents or existing qualifications.

## Generate datasets
Node 22, no dependencies or network:
```sh
npm run test:academy
node intelligence/academy/export.mjs --out academy-pilot-v1
```
Use a new directory. The export contains 12 family JSONL shards, a separate train-only SFT JSONL, validation and synthetic test JSONL, plus SHA-256 file hashes and counts in manifest.json. The family shards include split labels; they overlap the derived splits and MUST NOT be concatenated with them.

Pilot: 1,200 original synthetic records, 880 train / 110 validation / 210 public synthetic test. The evaluation family is test-only. Every canonical employee and JARVIS appears in each development split. Samples in the splits share task templates; separate role coverage does not make the synthetic test independent. All 17 role labels include the canonical 16 employees and JARVIS. The proposed 80,000 target is a planning number, NOT an existing dataset or an instruction to repeat templates.

## Scientific gates
The pilot consists of deterministic structured teaching scenarios. Multimodal examples are metadata only; voice examples are text transcripts; spatial examples are numerical geometry. No actual media, audio, private data, model weights, embeddings or externally licensed material are included. Exact input deduplication and reference-label validation do not establish semantic independence, factual generalization or a sufficient sample size. Public template-based validation/test splits are development checks, not an independent holdout. Do not report training accuracy as production accuracy.

Before model adaptation: add curated diverse source-licensed examples with source revision and consent; split by source, task family, equipment and time before augmentation; have a separate reviewer seal a private unseen benchmark; evaluate baseline versus candidate using existing paired-evaluation metrics, including unsafe/unsupported claims and task completion; run offline small open-weight model adaptation under verified free-resource limits only. Promotion requires independent acceptance and a separate release decision.

Never export real VYNDI/VAOS records, private conversations, credentials or employee data to an external training service without scoped explicit approval. Gemini API calls are inference, not training its weights. No live operation is authorized by any dataset.

## Expanded development corpus and offline experiments

```sh
node intelligence/academy/export.mjs --out academy-expanded-v1 --per-family 1000
node intelligence/academy/benchmark.mjs
```
The expanded corpus generates 12,000 rows (8,800 train, 1,100 validation, 2,100 public synthetic test). These are structured, template-derived fixtures; diversity of real-world sources remains limited. The larger generator is not a substitute for curated data.

The separate role-routing experiment trains a multinomial naive Bayes classifier on 68 authored prompts, tunes abstention thresholds on 38 validation prompts, and measures 59 synthetic test prompts (51 known-role and 8 out-of-domain cases). Initial test: 58/59 correct, 51/51 known-role and 7/8 unknown rejected. After requiring at least two distinct known tokens, the *reused* test scored 59/59 (8/8 unknown rejected). This second result is regression evidence, not an independent test. Always-review baseline: 8/59. Naive Bayes scores are not calibrated probabilities. The corpus is tiny, authored and public; model accuracy is not a production estimate. The classifier cannot dispatch any agent and is not part of the live model gateway.

The train-only lexical retriever returns up to five bounded synthetic references with IDs, source and relevance scores. This is a retrieval foundation, not semantic search or generated RAG, and it does not access private memory or authorize actions. No LLM weights were adapted.

To save the fitted classifier parameters and measured evaluation as separate immutable local files:
```sh
npm run academy:benchmark -- --out academy-router-v1
```
The output includes model.json, evaluation.json and a SHA-256 manifest. The dataset exporter also includes the role-specific sample counts and covered families in its manifest. These are candidate curricula and research evidence, not operational qualifications.

## Offline concept-vector / graph retrieval
`graph-retrieval.mjs` indexes one original training representative per task template, with binary authored concept vectors and cosine similarity. A one-hop directed teaching relationship may attach a related training example, subject to the selected role and five-reference maximum. `createAcademyGroundingReader` constructs a bounded cited teaching-context packet and never invokes an LLM. Unknown concepts abstain. These are authored teaching relations, not verified live enterprise ontology edges. No pretrained embedding, generation, private ingestion, cross-tenant search or production dispatch is enabled.

The authored 17-query demonstration compares existing lexical retrieval (2/17 top-1 intended roles) to the new concept index (17/17). Aliases were deliberately authored for the concepts: these are functionality checks, NOT independent test results, not proof of general language understanding, not a coverage claim for all 17 workforce identities. Actual dense embeddings, a private independently reviewed query set, live graph grounding and model integration remain separate gates. Do not interpret the improvement as a production accuracy estimate.

## Deterministic calculation library

`deterministic-calculations.mjs` contains unit-bound arithmetic for fulfillment, shortages, inventory, integer-paise trial balances, attendance, nominal axial stress and strain, squared spatial distance, capacity, cycle and takt time, utilization, risk scoring, sample disposition, maintenance intervals, moving averages, sample variance and equally spaced linear-trend projections. Statistical and forecast outputs are explicitly marked unvalidated; nominal stress is not a certified allowable. Input bounds, inconsistent quantities, zero denominators and numeric overflow fail closed. These research helpers do not grant action authority and are not yet a certification of production workflows.

Run `npm run test:academy`; the evidence view derives the displayed counts from the versioned benchmark.
