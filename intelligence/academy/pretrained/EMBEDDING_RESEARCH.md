# Local dense embedding experiment

Candidate: [all-MiniLM-L6-v2, pinned Apache-2.0 revision](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/tree/1110a243fdf4706b3f48f1d95db1a4f5529b4d41). Upstream metadata: 22.7M parameters, 384-dimensional vectors, 90,868,376-byte safetensors weights, ungated. The script requires an existing, separately reviewed local model folder and digest manifest (same four keys as the SmolLM2 manifest: modelId, revision, license, files). Only the required model card, tokenizer, config and safe tensors and allowed metadata files are admitted. No automatic download, dependency installation, private source ingestion or production integration. Manifest hashes prove local byte agreement, not upstream authenticity.

Run only in an existing offline PyTorch/Transformers environment:
```sh
python intelligence/academy/pretrained/embedding_retrieval.py --model-dir LOCAL_MINILM --manifest REVIEWED_MINILM_MANIFEST.json --out NEW_RETRIEVAL_DIR
```
The encoder uses masked mean pooling and L2 normalization. Indexing uses only representative training examples from the full regenerated 880-row training split (deduplicated by task template, with all 17 identities represented), excluding outputs and role labels from embedding text. The authored query set reports top-1 role accuracy and abstentions; the similarity threshold is provisional, not calibrated. This is not independent evaluation or live semantic RAG. No actual pretrained encoder execution was performed in the current environment; the model cache and Transformers are absent. Python standard-library tests verify ranking and split admission with synthetic vectors. Independent query evaluation, a source-revision-aware live graph and guarded generation remain separate work.
