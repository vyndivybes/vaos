# Local pretrained-model adaptation (research only)

Candidate: [HuggingFaceTB/SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/ee72e5415c002e8fc0566a191a07c0b2b708875a), Apache-2.0 declared on the model card. Pin exact revision `ee72e5415c002e8fc0566a191a07c0b2b708875a`. The runner does not fetch the model, install libraries, send telemetry, publish, or deploy. No hosted training. Before use, review the upstream license and revision, obtain its original safe tensor weights and tokenizer assets in a dedicated local folder, and create a separate digest manifest with exactly `modelId`, `revision`, `license`, and `files` (filename -> SHA-256). Include config.json, tokenizer.json, tokenizer_config.json, README.md, model.safetensors and only the allowed optional tokenizer/metadata files. No symlinks or remote custom code. A local digest manifest proves matching bytes, not upstream provenance.

The runner requires an existing isolated Python environment with PyTorch, Transformers, PEFT and safetensors. Do not install packages or acquire compute without a verified zero-cost and security review. From the repository root (PowerShell or shell):
```
python intelligence/academy/pretrained/train.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --preflight
python intelligence/academy/pretrained/train.py --model-dir LOCAL_MODEL --manifest MODEL_MANIFEST.json --out NEW_RESEARCH_DIR --steps 24
```

The default bounded CPU experiment regenerates the original 1,200-sample dataset and selects 132 training, 33 validation and 36 public synthetic test examples (stratified by family). The test-only evaluation family is not used for training or validation. Prompt labels are masked; rank-4 q/v adapters only; validation loss chooses the checkpoint. Report exact JSON response accuracy, invalid JSON, and explicit unsafe-authority outputs separately, before/after. This is a development benchmark, not an independent test. Invalid outputs are non-admissible even when they do not count as explicit unsafe approvals. Report always remains HOLD and never affects a production policy. An independent reviewer must provide a fresh sealed holdout, model provenance and live evaluation before any candidate admission. Do not tune against the reported test and call it independent. Actual pretrained training has **not been executed** in the present environment because model files and dependencies are unavailable.

Run standard-library qualification (requires Node 22 for the dataset exporter):
```
python -m unittest discover -s intelligence/academy/pretrained -p 'test_*.py'
```
