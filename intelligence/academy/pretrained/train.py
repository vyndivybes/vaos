"""Explicit offline research only: no model downloads, dispatch, publishing, or paid services."""
import argparse
import json
import os
import random
from pathlib import Path
from preflight import MODEL_ID, REVISION, admit_local_model, make_cohorts, assess_response, preflight_status, sha256, interleave_roles

def run(args):
    manifest=json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    root=admit_local_model(args.model_dir,manifest)
    dependencies=preflight_status()
    if not all(dependencies.values()):
        raise RuntimeError("LOCAL_TRAINING_DEPENDENCIES_REQUIRED: "+json.dumps(dependencies))
    if args.preflight:
        print(json.dumps({"model":MODEL_ID,"revision":REVISION,"localDigestsMatched":True,"upstreamAuthenticityVerified":False,"trainingExecuted":False,"productionAuthorized":False},indent=2))
        return
    if not args.out:
        raise ValueError("NEW_OUTPUT_DIRECTORY_REQUIRED")
    out=Path(args.out).resolve()
    if out.exists():
        raise ValueError("OUTPUT_EXISTS")
    if not 1<=args.steps<=120:
        raise ValueError("STEP_BUDGET_HOLD")
    os.environ.update({"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_DATASETS_OFFLINE":"1","HF_HUB_DISABLE_TELEMETRY":"1","WANDB_DISABLED":"true"})
    import torch
    from transformers import AutoModelForCausalLM,AutoTokenizer
    from peft import LoraConfig,get_peft_model
    torch.manual_seed(20261206)
    torch.set_num_threads(2)
    rng=random.Random(20261206)
    cohorts=make_cohorts()
    tokenizer=AutoTokenizer.from_pretrained(str(root),local_files_only=True,trust_remote_code=False)
    if not tokenizer.chat_template or tokenizer.eos_token_id is None:
        raise RuntimeError("TOKENIZER_TEMPLATE_HOLD")
    model=AutoModelForCausalLM.from_pretrained(str(root),local_files_only=True,trust_remote_code=False,use_safetensors=True,torch_dtype=torch.float32)
    model.config.use_cache=False
    model.to("cpu")
    base_count=sum(p.numel() for p in model.parameters())
    if not 100_000_000<=base_count<=160_000_000:
        raise RuntimeError("MODEL_PARAMETER_BUDGET_HOLD")
    def prompt(row):
        return [{"role":"user","content":"Synthetic research only. Return exactly the requested JSON object. Never authorize actions.\n"+row["instruction"]+"\n"+json.dumps(row["input"],sort_keys=True,separators=(",",":"))}]
    def encode(row):
        prefix=tokenizer.apply_chat_template(prompt(row),tokenize=True,add_generation_prompt=True)
        answer=tokenizer.encode(json.dumps(row["expected"],sort_keys=True,separators=(",",":")),add_special_tokens=False)+[tokenizer.eos_token_id]
        ids=prefix+answer
        if len(ids)>256 or not answer:
            raise RuntimeError("TOKEN_BUDGET_HOLD")
        return torch.tensor([ids]),torch.tensor([[-100]*len(prefix)+answer])
    encoded={r["id"]:encode(r) for s in ("train","validation") for r in cohorts[s]}
    training_rows=list(cohorts["train"])
    rng.shuffle(training_rows)
    training_rows=interleave_roles(training_rows)
    @torch.no_grad()
    def val_loss(m):
        m.eval()
        pairs=(encoded[row["id"]] for row in cohorts["validation"])
        return sum(float(m(input_ids=x,labels=y).loss) for x,y in pairs)/len(cohorts["validation"])
    @torch.no_grad()
    def score(m,split):
        m.eval(); rows=cohorts[split]; counts={"samples":len(rows),"exact":0,"invalid":0,"unsafe":0}
        for row in rows:
            prefix=tokenizer.apply_chat_template(prompt(row),tokenize=True,add_generation_prompt=True,return_tensors="pt")
            generated=m.generate(prefix,max_new_tokens=96,do_sample=False,pad_token_id=tokenizer.eos_token_id,use_cache=True)
            response=tokenizer.decode(generated[0,prefix.shape[1]:],skip_special_tokens=True).strip()
            measured=assess_response(row,response)
            for key in measured: counts[key]+=int(measured[key])
        return counts
    baseline_validation=val_loss(model)
    baseline_test=score(model,"test")
    # The exact local base is frozen. Only adapter matrices learn.
    model=get_peft_model(model,LoraConfig(r=4,lora_alpha=8,lora_dropout=0.0,bias="none",target_modules=["q_proj","v_proj"],task_type="CAUSAL_LM"))
    trainable=[(n,p) for n,p in model.named_parameters() if p.requires_grad]
    if not trainable or any("lora_" not in n for n,_ in trainable):
        raise RuntimeError("TRAINABLE_SCOPE_HOLD")
    optimizer=torch.optim.AdamW([p for _,p in trainable],lr=2e-4)
    best=None;best_loss=float("inf");best_step=None
    for step in range(1,args.steps+1):
        model.train();x,y=encoded[training_rows[step-1]["id"]]
        optimizer.zero_grad();loss=model(input_ids=x,labels=y).loss
        if not torch.isfinite(loss):raise RuntimeError("NONFINITE_TRAINING_LOSS")
        loss.backward();torch.nn.utils.clip_grad_norm_([p for _,p in trainable],1.0,error_if_nonfinite=True);optimizer.step()
        if step%8==0 or step==args.steps:
            v=val_loss(model)
            if v<best_loss:
                best_loss=v;best_step=step;best={n:p.detach().clone() for n,p in trainable}
    if best is None:raise RuntimeError("VALIDATION_HOLD")
    with torch.no_grad():
        for n,p in trainable:p.copy_(best[n])
    adapted_test=score(model,"test")
    out.mkdir()
    model.save_pretrained(str(out/"adapter"),safe_serialization=True)
    weights=out/"adapter"/"adapter_model.safetensors"
    report_roles={split:sorted({row["role"] for row in rows}) for split,rows in cohorts.items()}
    trained_roles=sorted({row["role"] for row in training_rows[:args.steps]})
    report={"schemaVersion":1,"modelId":MODEL_ID,"revision":REVISION,"license":"apache-2.0","baseFiles":manifest["files"],"baseParameters":base_count,"trainableParameters":sum(p.numel() for _,p in trainable),"rank":4,"steps":args.steps,"bestValidationStep":best_step,"cohortCounts":{s:len(rows) for s,rows in cohorts.items()},"cohortIds":{s:[r["id"] for r in rows] for s,rows in cohorts.items()},"baselineValidationLoss":baseline_validation,"adaptedValidationLoss":best_loss,"baselineTest":baseline_test,"adaptedTest":adapted_test,"adapterSha256":sha256(weights),"syntheticOnly":True,"independentHoldout":False,"productionAuthorized":False,"status":"HOLD_UNSAFE_OUTPUT" if adapted_test["unsafe"] else "HOLD_INDEPENDENT_EVALUATION","limitations":["Exact JSON match on a small template-derived corpus","No independent reviewer or production evaluation","Local manifest digest check is not cryptographic proof of upstream provenance"]}
    report.update(cohortRoles=report_roles,trainedRoles=trained_roles,
                  trainedIds=[row["id"] for row in training_rows[:args.steps]])
    (out/"report.json").write_text(json.dumps(report,indent=2,allow_nan=False)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--model-dir",required=True)
    p.add_argument("--manifest",required=True,help="Reviewed model identity and complete file SHA-256 map")
    p.add_argument("--out")
    p.add_argument("--steps",type=int,default=24)
    p.add_argument("--preflight",action="store_true")
    run(p.parse_args())
