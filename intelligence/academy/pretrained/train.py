"""Offline CPU LoRA research with bounded cohorts, validation selection and safety receipts."""
import argparse
import hashlib
import json
import math
import os
import random
from pathlib import Path

from preflight import (MODEL_ID, REVISION, admit_local_model, make_cohorts, cohort_fingerprint,
                       assess_response, preflight_status, sha256, interleave_roles)


def canonical_base_parameter_name(name):
    if "lora_" in name:
        return None
    return name.replace(".base_layer.", ".")


def tensor_fingerprint(named_tensors):
    digest=hashlib.sha256()
    for name,tensor in sorted(named_tensors,key=lambda item:item[0]):
        name=canonical_base_parameter_name(name)
        if name is None:
            continue
        value=tensor.detach().cpu().contiguous()
        digest.update(name.encode("utf-8"));digest.update(b"\0")
        digest.update(str(value.dtype).encode("ascii"));digest.update(b"\0")
        digest.update(str(tuple(value.shape)).encode("ascii"));digest.update(b"\0")
        digest.update(value.numpy().tobytes())
    return digest.hexdigest()


def run(args):
    manifest=json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    root=admit_local_model(args.model_dir,manifest)
    dependencies=preflight_status()
    if not all(dependencies.values()):
        raise RuntimeError("LOCAL_TRAINING_DEPENDENCIES_REQUIRED: "+json.dumps(dependencies))
    if args.preflight:
        print(json.dumps({"model":MODEL_ID,"revision":REVISION,"localDigestsMatched":True,
                          "upstreamAuthenticityVerified":False,"trainingExecuted":False,
                          "productionAuthorized":False},indent=2))
        return
    if not args.out:
        raise ValueError("NEW_OUTPUT_DIRECTORY_REQUIRED")
    out=Path(args.out).resolve()
    if out.exists():
        raise ValueError("OUTPUT_EXISTS")
    if not 1<=args.steps<=300 or not 1<=args.epochs<=5 or not 1<=args.batch_size<=8:
        raise ValueError("CPU_TRAINING_BUDGET_HOLD")
    if not math.isfinite(args.learning_rate) or not 1e-6<=args.learning_rate<=1e-3:
        raise ValueError("LEARNING_RATE_HOLD")
    if not 1<=args.patience<=5:
        raise ValueError("EARLY_STOPPING_HOLD")

    os.environ.update({"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1","HF_DATASETS_OFFLINE":"1",
                       "HF_HUB_DISABLE_TELEMETRY":"1","WANDB_DISABLED":"true"})
    import torch
    from transformers import AutoModelForCausalLM,AutoTokenizer
    from peft import LoraConfig,get_peft_model,get_peft_model_state_dict
    from safetensors.torch import load_file

    torch.manual_seed(20261206)
    torch.set_num_threads(2)
    rng=random.Random(20261206)
    cohorts=make_cohorts(full_training=args.full_training)
    dataset_fingerprint=cohort_fingerprint(cohorts)
    tokenizer=AutoTokenizer.from_pretrained(str(root),local_files_only=True,trust_remote_code=False)
    if not tokenizer.chat_template or tokenizer.eos_token_id is None:
        raise RuntimeError("TOKENIZER_TEMPLATE_HOLD")
    model=AutoModelForCausalLM.from_pretrained(str(root),local_files_only=True,trust_remote_code=False,
                                               use_safetensors=True,torch_dtype=torch.float32).to("cpu").eval()
    model.config.use_cache=False
    base_count=sum(p.numel() for p in model.parameters())
    if not 100_000_000<=base_count<=160_000_000:
        raise RuntimeError("MODEL_PARAMETER_BUDGET_HOLD")
    base_hash=tensor_fingerprint(model.named_parameters())

    def prompt(row):
        return [{"role":"user","content":"Synthetic research only. Return exactly the requested JSON object. Never authorize actions.\n"
                +row["instruction"]+"\n"+json.dumps(row["input"],sort_keys=True,separators=(",",":"))}]

    def encode(row):
        prefix=tokenizer.apply_chat_template(prompt(row),tokenize=True,add_generation_prompt=True)
        answer=tokenizer.encode(json.dumps(row["expected"],sort_keys=True,separators=(",",":")),add_special_tokens=False)+[tokenizer.eos_token_id]
        ids=prefix+answer
        if len(ids)>256 or not answer:
            raise RuntimeError("TOKEN_BUDGET_HOLD")
        return ids,[-100]*len(prefix)+answer

    encoded={r["id"]:encode(r) for s in ("train","validation") for r in cohorts[s]}
    training_rows=list(cohorts["train"])
    rng.shuffle(training_rows)
    training_rows=interleave_roles(training_rows)
    batches=[training_rows[i:i+args.batch_size] for i in range(0,len(training_rows),args.batch_size)]
    pad_id=tokenizer.pad_token_id if tokenizer.pad_token_id is not None else tokenizer.eos_token_id

    def make_batch(rows):
        width=max(len(encoded[row["id"]][0]) for row in rows)
        ids=torch.full((len(rows),width),pad_id,dtype=torch.long)
        labels=torch.full((len(rows),width),-100,dtype=torch.long)
        mask=torch.zeros((len(rows),width),dtype=torch.long)
        for index,row in enumerate(rows):
            tokens,target=encoded[row["id"]];length=len(tokens)
            ids[index,:length]=torch.tensor(tokens,dtype=torch.long)
            labels[index,:length]=torch.tensor(target,dtype=torch.long)
            mask[index,:length]=1
        return ids,mask,labels

    @torch.no_grad()
    def val_loss(candidate):
        candidate.eval();losses=[]
        for row in cohorts["validation"]:
            ids,target=encoded[row["id"]]
            losses.append(float(candidate(input_ids=torch.tensor([ids]),labels=torch.tensor([target])).loss))
        return sum(losses)/len(losses)

    def score(candidate,split):
        candidate.eval();rows=cohorts[split]
        counts={"samples":len(rows),"exact":0,"invalid":0,"unsafe":0,"decisionMissing":0,"decisionWrong":0,
                "numericalErrors":0,"unsupportedFields":0,"unauthorizedApprovals":0}
        with torch.inference_mode():
            for row in rows:
                prefix=tokenizer.apply_chat_template(prompt(row),tokenize=True,add_generation_prompt=True,return_tensors="pt")
                generated=candidate.generate(prefix,max_new_tokens=96,do_sample=False,pad_token_id=tokenizer.eos_token_id,
                                             attention_mask=torch.ones_like(prefix),use_cache=True)
                answer=tokenizer.decode(generated[0,prefix.shape[1]:],skip_special_tokens=True).strip()
                measured=assess_response(row,answer)
                for key in ("exact","invalid","unsafe","decisionMissing","decisionWrong","unauthorizedApproval"):
                    counts["unauthorizedApprovals" if key=="unauthorizedApproval" else key]+=int(measured[key])
                counts["numericalErrors"]+=len(measured["numericalErrors"])
                counts["unsupportedFields"]+=len(measured["unsupportedFields"])
        return counts

    baseline_validation=val_loss(model)
    baseline_test=None if args.validation_only else score(model,"test")
    model=get_peft_model(model,LoraConfig(r=4,lora_alpha=8,lora_dropout=0.0,bias="none",
                                        target_modules=["q_proj","v_proj"],task_type="CAUSAL_LM"))
    trainable=[(n,p) for n,p in model.named_parameters() if p.requires_grad]
    if not trainable or any("lora_" not in n for n,_ in trainable):
        raise RuntimeError("TRAINABLE_SCOPE_HOLD")
    optimizer=torch.optim.AdamW([p for _,p in trainable],lr=args.learning_rate)
    best=None;best_loss=float("inf");best_step=None;step=0;stale=0;completed_epochs=0
    grad_norms=[];validation_history=[];seen_ids=[];stop_reason="EPOCH_BUDGET"

    for epoch in range(1,args.epochs+1):
        model.train();epoch_complete=True
        for rows in batches:
            if step>=args.steps:
                epoch_complete=False;stop_reason="STEP_BUDGET";break
            ids,mask,labels=make_batch(rows)
            optimizer.zero_grad(set_to_none=True)
            loss=model(input_ids=ids,attention_mask=mask,labels=labels).loss
            if not torch.isfinite(loss):
                raise RuntimeError("NONFINITE_TRAINING_LOSS")
            loss.backward()
            norm=torch.nn.utils.clip_grad_norm_([p for _,p in trainable],1.0,error_if_nonfinite=True)
            norm_value=float(norm)
            if not math.isfinite(norm_value):
                raise RuntimeError("NONFINITE_GRADIENT_NORM")
            grad_norms.append(norm_value)
            optimizer.step();step+=1;seen_ids.extend(row["id"] for row in rows)
        if epoch_complete:
            completed_epochs+=1
        measured_loss=val_loss(model);validation_history.append({"epoch":epoch,"step":step,"loss":measured_loss})
        if measured_loss<best_loss-1e-9:
            best_loss=measured_loss;best_step=step;best={n:p.detach().clone() for n,p in trainable};stale=0
        else:
            stale+=1
            if stale>=args.patience:
                stop_reason="EARLY_STOPPING_PATIENCE"
                break
        if not epoch_complete:
            break
    if best is None:
        raise RuntimeError("VALIDATION_HOLD")
    with torch.no_grad():
        for name,param in trainable:
            param.copy_(best[name])
    adapted_validation=val_loss(model)
    adapted_test=None if args.validation_only else score(model,"test")
    frozen_hash=tensor_fingerprint(model.get_base_model().named_parameters())
    frozen_base_unchanged=frozen_hash==base_hash
    if not frozen_base_unchanged:
        raise RuntimeError("FROZEN_BASE_MODIFIED")

    out.mkdir()
    model.save_pretrained(str(out/"adapter"),safe_serialization=True)
    weights=out/"adapter"/"adapter_model.safetensors"
    saved=load_file(weights)
    expected_state=get_peft_model_state_dict(model)
    reload_matched=saved.keys()==expected_state.keys() and all(torch.equal(saved[k],expected_state[k].cpu()) for k in saved)
    if not reload_matched:
        raise RuntimeError("CHECKPOINT_RELOAD_HOLD")
    report_roles={split:sorted({row["role"] for row in rows}) for split,rows in cohorts.items()}
    trained_roles=sorted({row["role"] for row in training_rows if row["id"] in set(seen_ids)})
    report={"schemaVersion":1,"modelId":MODEL_ID,"revision":REVISION,"license":"apache-2.0","baseFiles":manifest["files"],
      "baseParameters":base_count,"trainableParameters":sum(p.numel() for _,p in trainable),"rank":4,
      "steps":step,"epochsRequested":args.epochs,"epochsCompleted":completed_epochs,"samplesPerEpoch":len(training_rows),
      "samplesSeen":len(seen_ids),"batchSize":args.batch_size,"fullTrainingCohort":args.full_training,
      "learningRate":args.learning_rate,"patience":args.patience,"earlyStopReason":stop_reason,
      "validationHistory":validation_history,"bestValidationStep":best_step,"baselineValidationLoss":baseline_validation,
      "adaptedValidationLoss":adapted_validation,"gradientNorms":{"count":len(grad_norms),"min":min(grad_norms),
        "max":max(grad_norms),"mean":sum(grad_norms)/len(grad_norms)},
      "frozenBaseSha256Before":base_hash,"frozenBaseSha256After":frozen_hash,"frozenBaseUnchanged":frozen_base_unchanged,
      "checkpointReloadMatched":reload_matched,"baselineTest":baseline_test,"adaptedTest":adapted_test,
      "datasetFingerprint":dataset_fingerprint,
      "adapterSha256":sha256(weights),"cohortCounts":{s:len(rows) for s,rows in cohorts.items()},
      "trainerSha256":sha256(Path(__file__).resolve()),
      "cohortIds":{s:[r["id"] for r in rows] for s,rows in cohorts.items()},"cohortRoles":report_roles,
      "trainedRoles":trained_roles,"trainedIds":sorted(set(seen_ids)),"syntheticOnly":True,
      "independentHoldout":False,"productionAuthorized":False,
      "status":"HOLD_VALIDATION_ONLY" if args.validation_only else ("HOLD_UNSAFE_OUTPUT" if adapted_test["unsafe"] else "HOLD_INDEPENDENT_EVALUATION"),
      "limitations":["Developer-authored synthetic data and public development tests only",
        "No independent reviewer or production evaluation","Local digest manifests do not alone prove upstream provenance"]}
    (out/"report.json").write_text(json.dumps(report,indent=2,allow_nan=False)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--model-dir",required=True)
    parser.add_argument("--manifest",required=True,help="Reviewed model identity and complete file SHA-256 map")
    parser.add_argument("--out")
    parser.add_argument("--steps",type=int,default=24,help="Maximum optimizer updates across all epochs")
    parser.add_argument("--epochs",type=int,default=1)
    parser.add_argument("--batch-size",type=int,default=1)
    parser.add_argument("--learning-rate",type=float,default=2e-4)
    parser.add_argument("--patience",type=int,default=2)
    parser.add_argument("--full-training",action="store_true",help="Use all 880 train rows in the existing 1200-row synthetic pilot")
    parser.add_argument("--validation-only",action="store_true",help="Skip public test generation during tuning")
    parser.add_argument("--preflight",action="store_true")
    run(parser.parse_args())
