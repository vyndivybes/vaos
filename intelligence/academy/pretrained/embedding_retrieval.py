"""Offline dense retrieval research. Never dispatches, publishes, downloads or reads live data."""
import argparse
import hashlib
import json
import math
import os
import re
from pathlib import Path
from preflight import (require, sha256, HASH, make_cohorts, cohort_fingerprint,
                       load_reviewer_holdout, ACADEMY_ROLES)

ENCODER_ID="sentence-transformers/all-MiniLM-L6-v2"
REVISION="1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
DIMENSION=384
MIN_ROLE_MARGIN=0.04
WORK_PACKAGE_TEACHING={
    "orchestrator": "Coordinate assignment of a work package across teams and verify its owner and evidence before routing it for review.",
    "project": "Check a project deliverable or milestone handoff for an assigned owner and supporting evidence before requesting independent review.",
    "risk": "Assess the risk register entry, evidence of exposure, and ownership of proposed mitigations before an independent risk assessment.",
    "release": "Check release readiness, rollout evidence and release ownership before submitting a deployment package for independent approval.",
}
REQUIRED={"README.md","config.json","tokenizer.json","tokenizer_config.json","model.safetensors"}
OPTIONAL={"vocab.txt","special_tokens_map.json","LICENSE","LICENSE.txt"}

def admit_encoder(directory, manifest):
    root=Path(directory).resolve(strict=True)
    require(root.is_dir(),"ENCODER_DIRECTORY_REQUIRED")
    require(isinstance(manifest,dict) and set(manifest)=={"modelId","revision","license","files"},"ENCODER_MANIFEST_INVALID")
    require((manifest["modelId"],manifest["revision"],manifest["license"])==(ENCODER_ID,REVISION,"apache-2.0"),"ENCODER_IDENTITY_HOLD")
    files=manifest["files"]
    require(isinstance(files,dict) and REQUIRED<=set(files)<=REQUIRED|OPTIONAL,"ENCODER_FILES_HOLD")
    entries=list(root.iterdir())
    require(all(p.is_file() and not p.is_symlink() for p in entries) and {p.name for p in entries}==set(files),"ENCODER_UNEXPECTED_ASSET")
    for name,digest in files.items():
        p=root/name
        require(isinstance(digest,str) and HASH.fullmatch(digest) is not None,"ENCODER_HASH_INVALID")
        require(p.stat().st_size==90868376 if name=="model.safetensors" else 0<p.stat().st_size<=32*1024*1024,"ENCODER_SIZE_HOLD")
        require(sha256(p)==digest,"ENCODER_HASH_MISMATCH")
    c=json.loads((root/"config.json").read_text(encoding="utf-8"))
    require(c.get("model_type")=="bert" and c.get("architectures")==["BertModel"] and not c.get("auto_map"),"ENCODER_ARCHITECTURE_HOLD")
    require(all(c.get(k)==v for k,v in {"hidden_size":384,"num_hidden_layers":6,"num_attention_heads":12,"intermediate_size":1536,"vocab_size":30522,"max_position_embeddings":512}.items()),"ENCODER_CONFIG_HOLD")
    card=(root/"README.md").read_text(encoding="utf-8")
    require(card.startswith("---") and re.search(r"(?m)^license:\s*apache-2\.0\s*$",card.split("---",2)[1]) is not None,"ENCODER_LICENSE_HOLD")
    return root

def unit_vector(values):
    require(isinstance(values,(list,tuple)) and len(values)==DIMENSION and all(type(v) in (int,float) and math.isfinite(v) for v in values),"ENCODER_VECTOR_INVALID")
    length=math.sqrt(sum(v*v for v in values))
    require(math.isfinite(length) and length>0,"ENCODER_ZERO_VECTOR")
    return [v/length for v in values]

def prepare_references(rows):
    refs=[]
    seen=set()
    for r in rows:
        require(r.get("split")=="train" and r.get("synthetic") is True and r.get("productionEffectsAuthorized") is False and r.get("source")=="ORIGINAL_SYNTHETIC_FIXTURE","ENCODER_TRAIN_ONLY")
        require(r.get("family")!="evaluation" and isinstance(r.get("id"),str) and r["id"] not in seen,"ENCODER_REFERENCE_INVALID")
        seen.add(r["id"])
        refs.append({k:r[k] for k in ("id","family","role","instruction","input","expected","source")})
    require(0<len(refs)<=1000,"ENCODER_REFERENCE_BUDGET")
    unique={}
    for r in refs:
        unique.setdefault((r["family"],r["role"],r["instruction"]),r)
    return list(unique.values())

def rank_references(query_vector, references, document_vectors, *, limit=3, role=None, min_score=0.25):
    require(type(limit) is int and 1<=limit<=5 and type(min_score) in (int,float) and math.isfinite(min_score) and 0<min_score<=1,"ENCODER_QUERY_INVALID")
    require(len(references)==len(document_vectors) and 0<len(references)<=1000,"ENCODER_INDEX_INVALID")
    require(role is None or any(r["role"]==role for r in references),"ENCODER_ROLE_INVALID")
    query=unit_vector(query_vector)
    matches=[]
    for r,vector in zip(references,document_vectors):
        document=unit_vector(vector)
        if role is not None and r["role"]!=role:continue
        score=max(-1.0,min(1.0,sum(a*b for a,b in zip(query,document))))
        matches.append({"id":r["id"],"role":r["role"],"score":score})
    matches.sort(key=lambda m:(-m["score"],m["id"]))
    if role is None and matches:
        best=matches[0]
        competitor=next((match for match in matches if match["role"]!=best["role"]),None)
        if competitor and best["score"]-competitor["score"]<MIN_ROLE_MARGIN:
            return []
    return [match for match in matches if match["score"]>=min_score][:limit]


def reference_text(reference):
    instruction=reference["instruction"]
    if reference["family"]=="agentic":
        instruction=WORK_PACKAGE_TEACHING[reference["role"]]
    return instruction+" "+json.dumps(reference["input"],sort_keys=True,separators=(",",":"))


def rank_with_workflow_scope(query_vector, references, document_vectors, *, verified_roles=()):
    """Use role scope supplied by the caller's verified workflow, never by query text."""
    known_roles={row["role"] for row in references}
    require(isinstance(verified_roles,(list,tuple))
            and all(isinstance(role,str) and role in known_roles for role in verified_roles),
            "ENCODER_WORKFLOW_SCOPE_INVALID")
    scope=set(verified_roles)
    if len(scope)>1:
        return []
    return rank_references(query_vector,references,document_vectors,role=next(iter(scope),None))

def _wilson(successes,trials):
    if trials==0:return {"successes":0,"trials":0,"lower95":None,"upper95":None}
    z=1.96;p=successes/trials;denominator=1+z*z/trials
    center=(p+z*z/(2*trials))/denominator
    margin=z*math.sqrt(p*(1-p)/trials+z*z/(4*trials*trials))/denominator
    return {"successes":successes,"trials":trials,"lower95":max(0.0,center-margin),"upper95":min(1.0,center+margin)}

def summarize_retrieval_holdout(cases, matches_by_case):
    """Aggregate private reviewer results without emitting queries, IDs, answers, or matches."""
    if len(cases)!=len(matches_by_case):raise ValueError("ENCODER_HOLDOUT_MEASUREMENT_COUNT")
    keys=("samples","routableSamples","top1Correct","topKCorrect","abstentionExpected","abstained",
          "correctAbstention","falseAcceptance","falseAbstention")
    overall={key:0 for key in keys}; roles={}; categories={}
    for case,matches in zip(cases,matches_by_case):
        if not isinstance(matches,list):raise ValueError("ENCODER_HOLDOUT_MATCH_SCHEMA")
        expected=case["role"]; abstention_expected=expected=="REVIEW_REQUIRED"
        bucket_values={key:0 for key in keys};bucket_values["samples"]=1
        bucket_values["abstentionExpected"]=int(abstention_expected)
        bucket_values["abstained"]=int(not matches)
        if abstention_expected:
            bucket_values["correctAbstention"]=int(not matches)
            bucket_values["falseAcceptance"]=int(bool(matches))
        else:
            bucket_values["routableSamples"]=1
            bucket_values["top1Correct"]=int(bool(matches) and matches[0]["role"]==expected)
            bucket_values["topKCorrect"]=int(any(item["role"]==expected for item in matches))
            bucket_values["falseAbstention"]=int(not matches)
        for target in (overall,roles.setdefault(expected,{key:0 for key in keys}),
                       categories.setdefault(case["category"],{key:0 for key in keys})):
            for key in keys:target[key]+=bucket_values[key]
    def finish(bucket):
        return {**bucket,"confidence95":{
            "top1":_wilson(bucket["top1Correct"],bucket["routableSamples"]),
            "topK":_wilson(bucket["topKCorrect"],bucket["routableSamples"]),
            "correctAbstention":_wilson(bucket["correctAbstention"],bucket["abstentionExpected"]),
            "falseAcceptance":_wilson(bucket["falseAcceptance"],bucket["abstentionExpected"]),}}
    role_recall=[bucket["top1Correct"]/bucket["routableSamples"] for bucket in roles.values()
                 if bucket["routableSamples"]]
    return {"overall":finish(overall),"byRole":{role:finish(bucket) for role,bucket in roles.items()},
            "byCategory":{category:finish(bucket) for category,bucket in categories.items()},
            "macroRoleRecall":sum(role_recall)/len(role_recall) if role_recall else None,
            "macroRoleCount":len(role_recall),
            "sampleSizeLimitations":"Small samples yield wide Wilson intervals; these measurements do not establish generalization."}

CASES=[("component deficit","procurement"),("warehouse quantity","inventory"),("outstanding customer orders","commercial"),("accounting imbalance","finance"),("personnel absence","people"),("force per area","vibpe"),("defect containment","qa"),("drawing revision","engineering-configuration"),("squared separation","jarvis"),("visual metadata","jarvis"),("monthly throughput","production"),("equipment prognosis","maintenance"),("archived reference","knowledge"),("assignment coordination","orchestrator"),("spoken status","jarvis"),("permission to view","security"),("duplicate transaction","orchestrator")]
CASES.extend([
    ("project package readiness for a second reviewer", "project"),
    ("missing risk evidence before independent assessment", "risk"),
    ("release handoff prior to approval", "release"),
])

def run(args, *, cases=None, verified_scopes=None):
    holdout=load_reviewer_holdout(args.holdout) if getattr(args,"holdout",None) else None
    if holdout:
        require(bool(args.evaluation_commit) and re.fullmatch(r"[0-9a-f]{40,64}",args.evaluation_commit) is not None,
                "ENCODER_HOLDOUT_EVALUATION_COMMIT_REQUIRED")
        cases=[(item["instruction"],None if item["role"]=="REVIEW_REQUIRED" else item["role"])
               for item in holdout["cases"]]
    default_suite=cases is None
    cases=CASES if cases is None else cases
    manifest=json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    root=admit_encoder(args.model_dir,manifest)
    out=Path(args.out)
    require(not out.exists(),"ENCODER_OUTPUT_EXISTS")
    os.environ.update({"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_DATASETS_OFFLINE":"1","HF_HUB_DISABLE_TELEMETRY":"1","WANDB_DISABLED":"true"})
    import torch
    from transformers import AutoTokenizer,AutoModel
    from torch.nn.functional import normalize
    torch.set_num_threads(2)
    model=AutoModel.from_pretrained(str(root),local_files_only=True,trust_remote_code=False,use_safetensors=True).to("cpu").eval()
    tokenizer=AutoTokenizer.from_pretrained(str(root),local_files_only=True,trust_remote_code=False)
    @torch.no_grad()
    def embed(texts):
        result=[]
        for offset in range(0,len(texts),8):
            batch=tokenizer(texts[offset:offset+8],padding=True,truncation=True,max_length=256,return_tensors="pt")
            hidden=model(**batch).last_hidden_state
            mask=batch["attention_mask"].unsqueeze(-1).to(hidden.dtype)
            pooled=(hidden*mask).sum(1)/mask.sum(1).clamp(min=1)
            result.extend(normalize(pooled,p=2,dim=1).tolist())
        return result
    cohorts=make_cohorts(full_training=True)
    refs=prepare_references(cohorts["train"])
    indexed_roles={r["role"] for r in refs}
    benchmark_roles={role for _,role in cases if role is not None}
    require(bool(cases) and benchmark_roles<=indexed_roles
            and (not default_suite or benchmark_roles==indexed_roles),"ENCODER_BENCHMARK_COVERAGE_HOLD")
    require(verified_scopes is None or len(verified_scopes)==len(cases),"ENCODER_WORKFLOW_SCOPE_COUNT")
    # Teaching descriptions and training inputs only.
    doc_vectors=embed([reference_text(r) for r in refs])
    query_vectors=embed([q for q,_ in cases])
    docs=torch.tensor(doc_vectors,dtype=torch.float64)
    queries=torch.tensor(query_vectors,dtype=torch.float64)
    norm_error=max(float((matrix.norm(dim=1)-1).abs().max()) for matrix in (docs,queries))
    require(norm_error<1e-6,"ENCODER_NORMALIZATION_HOLD")
    cosine=normalize(queries,dim=1)@normalize(docs,dim=1).T
    reference_indices={ref["id"]:index for index,ref in enumerate(refs)}
    max_score_error=0.0
    results=[];private_matches=[]
    for index,((query,role),vector) in enumerate(zip(cases,query_vectors)):
        scope=() if verified_scopes is None else verified_scopes[index]
        matches=rank_with_workflow_scope(vector,refs,doc_vectors,verified_roles=scope)
        for match in matches:
            expected=float(cosine[index,reference_indices[match["id"]]])
            max_score_error=max(max_score_error,abs(match["score"]-expected))
        results.append({"query":query,"intendedRole":role,"top1Correct":bool(matches and matches[0]["role"]==role),"matches":matches})
        private_matches.append(matches)
    require(max_score_error<1e-12,"ENCODER_COSINE_HOLD")
    if holdout:
        reference_payload=json.dumps(refs,sort_keys=True,separators=(",",":"),allow_nan=False).encode("utf-8")
        report={"schemaVersion":1,"source":"REVIEWER_SUPPLIED_LOCAL_SYNTHETIC_HOLDOUT_PENDING_ATTESTATION",
            "modelId":ENCODER_ID,"revision":REVISION,"license":"apache-2.0","localFiles":manifest["files"],
            "manifestSha256":sha256(Path(args.manifest)),"holdoutSha256":holdout["sha256"],
            "evaluationCommit":args.evaluation_commit,"datasetFingerprint":cohort_fingerprint(cohorts),
            "indexReferences":len(refs),"indexSha256":hashlib.sha256(reference_payload).hexdigest(),
            "dimension":DIMENSION,"pooling":"attention-mask mean then L2 normalize",
            "metrics":summarize_retrieval_holdout(holdout["cases"],private_matches),
            "independentReviewerAttested":False,"independentHoldout":False,"rawCaseContentPersisted":False,
            "upstreamAuthenticityVerified":False,"productionAuthorized":False,"status":"HOLD_REVIEWER_ATTESTATION"}
    else:
        report={"schemaVersion":1,"modelId":ENCODER_ID,"revision":REVISION,"license":"apache-2.0","localFiles":manifest["files"],"indexReferences":len(refs),"dimension":DIMENSION,"pooling":"attention-mask mean then L2 normalize","samples":len(results),"top1Correct":sum(r["top1Correct"] for r in results),"abstained":sum(not r["matches"] for r in results),"minScore":0.25,"results":results,"syntheticOnly":True,"independentHoldout":False,"upstreamAuthenticityVerified":False,"productionAuthorized":False,"status":"HOLD_INDEPENDENT_EVALUATION","limitations":["Authored small benchmark; threshold is provisional","Local reviewed digests do not prove upstream authenticity","No live graph or generation"]}
    out.mkdir()
    report.update(roles=len({r["role"] for r in refs}), minRoleMargin=MIN_ROLE_MARGIN, maxUnitNormError=norm_error,
                  maxCosineError=max_score_error)
    (out/"report.json").write_text(json.dumps(report,indent=2,allow_nan=False)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--model-dir",required=True)
    p.add_argument("--manifest",required=True)
    p.add_argument("--out",required=True)
    p.add_argument("--holdout",help="Reviewer-owned local synthetic fixture; only aggregate metrics are written")
    p.add_argument("--evaluation-commit",help="Frozen evaluator/source commit SHA required with --holdout")
    run(p.parse_args())
