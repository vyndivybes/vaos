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
