# Local dense embedding experiment

Candidate: [all-MiniLM-L6-v2, pinned Apache-2.0 revision](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/tree/1110a243fdf4706b3f48f1d95db1a4f5529b4d41). Upstream metadata: 22.7M parameters, 384-dimensional vectors, 90,868,376-byte safetensors weights, ungated. The script requires an existing, separately reviewed local model folder and digest manifest (same four keys as the SmolLM2 manifest: modelId, revision, license, files). Only the required model card, tokenizer, config and safe tensors and allowed metadata files are admitted. No automatic download, dependency installation, private source ingestion or production integration. Manifest hashes prove local byte agreement, not upstream authenticity.

Run only in an existing offline PyTorch/Transformers environment:
```sh
python intelligence/academy/pretrained/embedding_retrieval.py --model-dir LOCAL_MINILM --manifest REVIEWED_MINILM_MANIFEST.json --out NEW_RETRIEVAL_DIR
```
The encoder uses masked mean pooling and L2 normalization. The index uses representatives from the full 880-row training split, deduplicated by task template, and excludes outputs and role labels from the embedding text. The benchmark covers all 17 roles and records top-1 role accuracy, abstentions, unit norm error and cosine agreement with a float64 matrix calculation. The similarity threshold remains provisional. The [commissioning receipt](../research/commissioning.json) records the CPU results. Independent queries, a live graph and guarded generation are outside this benchmark.

## Read-only workflow qualification

The founder-only mission read handler supports `GET /api/missions?missionId=…&view=academy-scope&workPackageId=…`. The response projects the role of a unique persisted work-package owner. A missing or inconsistent package returns `HOLD_SCOPE_UNVERIFIED`. The view returns no mission payload, and its response grants no action authority.

In a local shadow check, use scope only from a successful authenticated response with `status: VERIFIED`. Hold the scoped request if the read fails or the record is unverified. Keep the session cookie in the authenticated client. Pass only the role array to the local retriever. It abstains when verified sources disagree. The synthetic unscoped benchmark continues to evaluate queries without workflow metadata.

For qualification, an independent reviewer should freeze a new synthetic fixture across all 17 roles before running the candidate. Include ordinary paraphrases, ambiguous and unrelated requests, and missing and conflicting workflow metadata. Use the existing 80% correct-role and 90% correct-abstention thresholds. Count in-scope abstentions as misses, preserve the case and build hashes, and report the scoped and unscoped results side by side. Confirm the deployed read-only endpoint against an authorized synthetic mission before considering admission.
