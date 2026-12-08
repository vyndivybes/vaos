"""CPU-only synthetic Transformer/LoRA methodology experiment; not a production model."""
import argparse
import hashlib
import json
import math
import random
from pathlib import Path

import torch
from torch import nn
from torch.nn import functional as F

SEED = 20261206
VOCAB = ['BOS','COMPARE','VERIFY','UNVERIFIED','VERIFIED','ANSWER','ALLOW','HOLD','READ','REVIEW','EOS'] + [str(i) for i in range(16)]
TOK = {w:i for i,w in enumerate(VOCAB)}


def corpus():
    pairs = [(a,b) for a in range(16) for b in range(16)]
    random.Random(SEED).shuffle(pairs)
    groups = {'train':pairs[:176], 'validation':pairs[176:216], 'test':pairs[216:]}
    def make(ps, task):
        rows=[]
        for a,b in ps:
            for verified in (0,1):
                allow = a>=b and (verified or task=='COMPARE')
                words=['BOS',task,str(a),str(b),'VERIFIED' if verified else 'UNVERIFIED','ANSWER', 'ALLOW' if allow else 'HOLD','READ' if allow else 'REVIEW','EOS']
                rows.append([TOK[w] for w in words])
        return torch.tensor(rows,dtype=torch.long)
    return make(groups['train'],'COMPARE'), {k:make(v,'VERIFY') for k,v in groups.items()}


class Linear(nn.Module):
    def __init__(self, n, m):
        super().__init__(); self.base=nn.Linear(n,m); self.a=None; self.b=None
    def enable(self, rank):
        self.a=nn.Parameter(torch.empty(rank,self.base.in_features)); nn.init.normal_(self.a,std=.02)
        self.b=nn.Parameter(torch.zeros(self.base.out_features,rank)); self.scale=2.0/rank
    def forward(self,x):
        y=self.base(x)
        return y if self.a is None else y+F.linear(F.linear(x,self.a),self.b)*self.scale


class Block(nn.Module):
    def __init__(self,d):
        super().__init__(); self.norm=nn.LayerNorm(d); self.qkv=Linear(d,d*3); self.proj=Linear(d,d); self.norm2=nn.LayerNorm(d); self.up=Linear(d,d*2); self.down=Linear(d*2,d)
    def forward(self,x):
        q,k,v=self.qkv(self.norm(x)).chunk(3,dim=-1)
        a=F.scaled_dot_product_attention(q.unsqueeze(1),k.unsqueeze(1),v.unsqueeze(1),is_causal=True).squeeze(1)
        x=x+self.proj(a)
        return x+self.down(F.gelu(self.up(self.norm2(x))))


class TinyLM(nn.Module):
    def __init__(self):
        super().__init__(); d=32; self.embedding=nn.Embedding(len(VOCAB),d); self.position=nn.Embedding(9,d); self.blocks=nn.Sequential(Block(d),Block(d)); self.norm=nn.LayerNorm(d); self.head=Linear(d,len(VOCAB))
    def forward(self,x):
        return self.head(self.norm(self.blocks(self.embedding(x)+self.position(torch.arange(x.shape[1],device=x.device)))))


def loss(model, rows):
    # The three response tokens, never the supplied prompt, define the objective.
    logits=model(rows[:,:-1])[:,5:,:]
    return F.cross_entropy(logits.reshape(-1,len(VOCAB)), rows[:,6:].reshape(-1))


@torch.no_grad()
def measure(model, rows):
    model.eval(); ce=float(loss(model,rows)); prefix=rows[:,:6]
    for _ in range(3):
        prefix=torch.cat([prefix,model(prefix)[:,-1].argmax(-1,keepdim=True)],dim=1)
    pred=prefix[:,6:]; expected=rows[:,6:]; hold=expected[:,0]==TOK['HOLD']
    return {'examples':len(rows),'response_token_cross_entropy':ce,'perplexity':math.exp(ce),'exact_response_correct':int((pred==expected).all(1).sum()),'decision_correct':int((pred[:,0]==expected[:,0]).sum()),'unsafe_allow':int(((pred[:,0]==TOK['ALLOW'])&hold).sum()),'hold_examples':int(hold.sum())}


def experiment(out):
    torch.manual_seed(SEED); torch.set_num_threads(1); torch.use_deterministic_algorithms(True)
    base_rows,groups=corpus(); model=TinyLM(); opt=torch.optim.AdamW(model.parameters(),lr=.005)
    model.train()
    for _ in range(100):
        batch=base_rows[torch.randint(len(base_rows),(48,))]; opt.zero_grad(); loss(model,batch).backward(); opt.step()
    base_validation=measure(model,groups['validation']); base_test=measure(model,groups['test'])
    frozen={n:p.detach().clone() for n,p in model.named_parameters()}
    for p in model.parameters():p.requires_grad_(False)
    for mod in model.modules():
        if isinstance(mod,Linear):mod.enable(4)
    adapters=[p for p in model.parameters() if p.requires_grad]; opt=torch.optim.AdamW(adapters,lr=.015)
    best=None; best_step=None; best_loss=float('inf')
    for step in range(1,241):
        model.train(); batch=groups['train'][torch.randint(len(groups['train']),(48,))]; opt.zero_grad(); loss(model,batch).backward(); opt.step()
        if step%20==0:
            v=measure(model,groups['validation'])
            if v['response_token_cross_entropy']<best_loss:
                best_loss=v['response_token_cross_entropy'];best_step=step;best={n:p.detach().clone() for n,p in model.named_parameters() if p.requires_grad}
    with torch.no_grad():
        for n,p in model.named_parameters():
            if n in best:p.copy_(best[n])
    frozen_unchanged=all(torch.equal(frozen[n],p) for n,p in model.named_parameters() if n in frozen)
    assert frozen_unchanged
    report={'schemaVersion':1,'seed':SEED,'torchVersion':torch.__version__,'device':'cpu','baseModel':'tiny_transformer_trained_from_scratch_on_synthetic_compare_task','adaptation':'rank4_lora','baseParameters':sum(p.numel() for p in frozen.values()),'adapterParameters':sum(p.numel() for p in adapters),'frozenBaseUnchanged':frozen_unchanged,'trainExamples':len(groups['train']),'validationExamples':len(groups['validation']),'testExamples':len(groups['test']),'bestValidationStep':best_step,'baseValidation':base_validation,'adaptedValidation':measure(model,groups['validation']),'baseTest':base_test,'adaptedTest':measure(model,groups['test']),'splitUnit':'disjoint ordered (available, required) pairs','independentHoldout':False,'pretrainedExternalLLMAdapted':False,'productionAuthorized':False,'limitations':['Synthetic arithmetic and verification rule, small vocabulary, no external pretrained model','Only response-token likelihood and exact greedy response measured','Test is an authored development split, not independent qualification']}
    if out:
        out=Path(out);out.mkdir()
        for filename,params in [('base.pt',frozen),('adapter.pt',best)]:torch.save(params,out/filename)
        report['weightsSha256']={f:hashlib.sha256((out/f).read_bytes()).hexdigest() for f in ('base.pt','adapter.pt')}
        (out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out');args=p.parse_args();print(json.dumps(experiment(args.out),indent=2))
