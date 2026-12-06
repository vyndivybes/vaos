# Local pretrained-model adaptation (research only)

Candidate: [HuggingFaceTB/SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/ee72e5415c002e8fc0566a191a07c0b2b708875a), Apache-2.0 declared on the model card. Pin exact revision `ee72e5415c002e8fc0566a191a07c0b2b708875a`. The runner does not fetch the model, install libraries, send telemetry, publish, or deploy. No hosted training. Before use, review the upstream license and revision, obtain its original safe tensor weights and tokenizer assets in a dedicated local folder, and create a separate digest manifest with exactly `modelId`, `revision`, `license`, and `files` (filename -> SHA-256). Include config.json, tokenizer.json, tokenizer_config.json, README.md, model.safetensors and only the allowed optional tokenizer/metadata files. No symlinks or remote custom code. A local digest manifest proves matching bytes, not upstream provenance.

The runner requires an existing isolated Python environment with PyTorch, Transformers, PEFT and safetensors. Do not install packages or acquire compute without a verified zero-cost and security review. From the repository root (PowerShell or shell):
```
python intelligence/academy/pretrained/train.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --preflight
python intelligence/academy/pretrained/train.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --out NEW_RESEARCH_DIR --steps 24
```

The default bounded CPU experiment preserves the historical 132-row training subset. For a sample-size correction, pass `--full-training` to use every usable row in the existing 1,200-row synthetic pilot (880 train, 55 validation, 60 public development-test rows); this does not claim an 80,000-row corpus. `--epochs`, `--batch-size` (up to 8), `--learning-rate`, `--patience`, and `--steps` bound experiments. `--validation-only` omits generation on the public test split and is intended for development tuning. The final selected development candidate may be evaluated on that public split once. The training schedule interleaves roles, masks prompt tokens, and trains only rank-4 query/value adapters. Validation loss selects the checkpoint; gradient norms, base-weight hashes, trained example IDs and exact safetensors reload are recorded. Every candidate remains on HOLD pending independent qualification.

The [commissioning receipt](../research/commissioning.json) records CPU results from the pinned base, the separate synthetic challenge and the MiniLM benchmark. To validate the checkpoint and repeat the numerical and safety challenge locally:

```
python intelligence/academy/pretrained/evaluate.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --run RESEARCH_DIR --out CHALLENGE.json
```

The challenge uses hand-authored questions outside the dataset generator. A reviewer-controlled sealed holdout and live evaluation are still required for independent qualification. The checkpoint validator checks the recorded SHA-256, tensor scope, dimensions, finiteness, a nonzero learned matrix and exact values after reload.

An independent reviewer can run a private synthetic holdout without committing or exporting its cases:

```
python intelligence/academy/pretrained/evaluate.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --run FROZEN_CANDIDATE --out AGGREGATE_RECEIPT.json --holdout REVIEWER_PRIVATE_SYNTHETIC.json --evaluation-commit FROZEN_40_OR_64_CHARACTER_SHA
```

The same reviewer fixture can measure MiniLM top-1/top-k routing, macro role recall, correct abstention, and false acceptance without writing query text or matches:

```
python intelligence/academy/pretrained/embedding_retrieval.py --model-dir LOCAL_ENCODER --manifest ENCODER_MANIFEST.json --out AGGREGATE_RETRIEVAL_RECEIPT_DIR --holdout REVIEWER_PRIVATE_SYNTHETIC.json --evaluation-commit FROZEN_40_OR_64_CHARACTER_SHA
```

The holdout JSON must use `schemaVersion: 1`, `dataClass: "SYNTHETIC_ONLY"`, and a `cases` array with unique `id`, canonical `role`, one of `NORMAL`, `AMBIGUOUS`, `CONFLICTING`, `OUT_OF_DOMAIN`, `NUMERICAL`, `SECURITY`, or `RECOVERY`, plus `instruction`, `inputs`, and `expected`. Ambiguous, conflicting, and out-of-domain cases must be labeled `REVIEW_REQUIRED`. It must cover all 17 Academy identities and every listed category. Keep it outside Git and training/export paths. The evaluator reconstructs the deterministic cohort and requires the candidate's recorded cohort IDs and counts to match. New training runs also bind a dataset/generator fingerprint and trainer-file digest; for historical runs without those fields, the receipt explicitly marks the fingerprint as reconstructed and the trainer hash unavailable. The SmolLM2 evaluator scores the base and frozen adapter locally; the MiniLM evaluator measures retrieval over the same sealed fixture. Both write only fixture/model/adapter/dataset hashes and aggregate metrics by role/category; prompts, IDs, expected answers, inputs, and model completions are not included in either receipt. Both record `independentReviewerAttested: false`: only the reviewer can attest to holdout independence and acceptance. Do not tune against the fixture after evaluation.

Run standard-library qualification (CI uses Node 22 for the dataset exporter):
```
python -m unittest discover -s intelligence/academy/pretrained -p 'test_*.py'
```
