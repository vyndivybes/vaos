# Academy model acquisition and concept retrieval

## Pinned public model
[SmolLM2-135M-Instruct at exact revision](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/ee72e5415c002e8fc0566a191a07c0b2b708875a). Hugging Face metadata reports Apache-2.0, public, ungated, 134,515,008 BF16 parameters. Original safetensors file: 269,060,552 bytes. No paid inference or hosted sandbox is required.

Explicit local acquisition (internet required, no credentials or private data):
```
python intelligence/academy/pretrained/acquire.py --out academy-model-v1
python intelligence/academy/pretrained/train.py --model-dir academy-model-v1/model --manifest academy-model-v1/model-manifest.json --preflight
python intelligence/academy/pretrained/train.py --model-dir academy-model-v1/model --manifest academy-model-v1/model-manifest.json --out academy-pretrained-run-v1 --steps 24
```
The acquisition script uses the pinned public repository tree and fixed byte counts and Git blob identifiers; it requires the tree's LFS SHA-256 to verify the large weight file. HTTPS redirect hosts are allowlisted. Model files, not executable repository code, are acquired. A missing digest, unexpected redirect or mismatched file stops admission. The exact live acquisition was not exercised in the offline execution environment; simulated stream and tree tests are not live network proof. The training runner requires already installed PyTorch, Transformers, PEFT and safetensors; it never installs dependencies. Actual pretrained training remains unexecuted.

## Concept retrieval
The optional offline ontology-weighted sparse vector retriever expands industrial synonyms, uses IDF-weighted cosine similarity and returns at most five cited train-only synthetic references. It assembles bounded JSON context without expected labels, model calls or production authority. It is not a learned embedding model or live RAG.

The authored development probes measured top-1 role matching 9/18 lexical and 16/18 concept; concept top-3 17/18. Unknown-token abstention is counted as correct for the negative probe. The two errors are retained in the versioned report. Since the ontology and probes were authored together, these are descriptive development results, not independent evidence of generalization. No production API is wired to the concept retriever.
