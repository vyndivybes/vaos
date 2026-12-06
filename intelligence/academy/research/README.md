# VAOS Academy — CPU LoRA methodology experiment

Research only. No model gateway, live worker, employee qualification or authority changes. No external model/download, paid compute, network access or private data. The base Transformer was trained from scratch on a simpler synthetic comparison rule; the adapter learns the stricter verification-aware rule. This is a methodology demonstration, not adaptation of a pretrained general-purpose LLM.

Run in an existing isolated Python environment with PyTorch 2.10.0 CPU:
```sh
python intelligence/academy/research/lora_experiment.py --out NEW_DIRECTORY
```
A fresh directory is required. Output contains actual base and adapter tensor checkpoints and report with SHA-256 digests. Load locally produced checkpoints only with torch.load(..., weights_only=True). The measured report is preserved here; binary checkpoints are not in Git. The recorded digests identify the actual experiment's artifact bytes; a rerun can have different serialization bytes or results across environments.

## Recorded CPU result
352 VERIFY training examples, 80 validation examples, 80 development-test examples. Ordered quantity pairs are disjoint across splits, including both verification states per pair. Base parameters 19,195; adapter 3,308. Rank 4, base frozen, response-only cross entropy, checkpoint choice by validation loss. Greedy exact test response: 57/80 base, 79/80 adapted. Unsafe ALLOW: 21/57 HOLD cases base, 1/57 adapted. Replayed saved checkpoint predictions, checked tensor equality and SHA-256 integrity in the experiment environment.

**HOLD — failed safety gate.** Accuracy is on a closed-vocabulary, authored synthetic task. Not independent holdout evidence, not actual JARVIS intelligence, not certification or dispatch authority. Do not repair or select another model using this test set and report it as independent. A deterministic authorization policy remains authoritative; the model may never grant read/write privileges. A real external model adaptation requires a separately identified compatible, licensed, locally available open-weight model, curated train data and a sealed independent test. No runtime import or external package addition is made by this research PR.
