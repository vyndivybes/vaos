"""Explicit local acquisition of one pinned public model. No authentication or paid compute."""
import argparse
import hashlib
import json
import os
import tempfile
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, build_opener, HTTPRedirectHandler
from preflight import MODEL_ID, REVISION, LICENSE, admit_local_model, require

# Pinned repository tree inspected at the exact public commit, not the moving main branch.
FILES = {
 "README.md": (5576,"2806e10696e052eadfa79df01042cd4d3fd028ab"),
 "config.json": (861,"36293b6099200eb8aeb55ae2c01bca2ba46d80d0"),
 "generation_config.json": (132,"da6c4d71a43aa7e6f785bdbb28ea5025438a73fa"),
 "merges.txt": (466391,"69503b13f727ba3812b6803e97442a6de05ef5eb"),
 "model.safetensors": (269060552,"2ef707371406f95f8aa91fb03a75f22f3c568299"),
 "special_tokens_map.json": (655,"44719d2e365acac0637fd25a3acf46494ca45940"),
 "tokenizer.json": (2104556,"f922b1797f0c88e71addc8393787831f2477a4bd"),
 "tokenizer_config.json": (3764,"76b6b266c3d0a53828e0fdd281dd9bb76d0bed78"),
 "vocab.json": (800662,"0ad5ecc2035b7031b88afb544ee95e2d49baa484")
}
HOSTS={"huggingface.co","cdn-lfs.huggingface.co","cdn-lfs-us-1.hf.co","cdn-lfs-eu-1.hf.co","cas-bridge.xethub.hf.co"}
def safe_url(url):
    p=urlparse(url)
    return p.scheme=="https" and p.hostname in HOSTS and p.port in (None,443) and not p.username and not p.password

class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        require(safe_url(newurl),"MODEL_REDIRECT_HOLD")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def open_public(url):
    require(safe_url(url),"MODEL_URL_HOLD")
    response=build_opener(SafeRedirect()).open(Request(url,headers={"User-Agent":"VAOS-Academy-Local-Acquisition/1","Accept-Encoding":"identity"}),timeout=60)
    if not safe_url(response.geturl()):
        response.close()
        raise ValueError("MODEL_REDIRECT_HOLD")
    return response

def verify_tree(entries):
    require(isinstance(entries,list),"MODEL_TREE_HOLD")
    by_path={r.get("path"):r for r in entries if isinstance(r,dict)}
    for name,(size,oid) in FILES.items():
        item=by_path.get(name,{})
        require(item.get("type")=="file" and item.get("size")==size and item.get("oid")==oid,"MODEL_TREE_MISMATCH")
    lfs=by_path["model.safetensors"].get("lfs",{})
    digest=lfs.get("oid")
    require(isinstance(digest,str) and len(digest)==64 and all(c in "0123456789abcdef" for c in digest) and lfs.get("size")==FILES["model.safetensors"][0],"MODEL_LFS_DIGEST_HOLD")
    return digest

def copy_verified(source,destination,size,git_oid,expected_sha256=None):
    # Git blob SHA-1 authenticates the metadata against the pinned tree;
    # LFS objects use the exact SHA-256 from that tree, not the pointer oid.
    git=hashlib.sha1(b"blob "+str(size).encode("ascii")+b"\0")
    sha=hashlib.sha256()
    total=0
    with destination.open("xb") as out:
        while True:
            chunk=source.read(1024*1024)
            if not chunk:break
            total+=len(chunk)
            require(total<=size,"MODEL_DOWNLOAD_SIZE_HOLD")
            out.write(chunk);git.update(chunk);sha.update(chunk)
    require(total==size,"MODEL_DOWNLOAD_SIZE_HOLD")
    actual=sha.hexdigest()
    require(actual==expected_sha256 if expected_sha256 else git.hexdigest()==git_oid,"MODEL_DOWNLOAD_HASH_HOLD")
    return actual

def acquire(out,opener=open_public):
    out=Path(out).resolve()
    require(not out.exists() and out.parent.is_dir(),"NEW_OUTPUT_DIRECTORY_REQUIRED")
    api=f"https://huggingface.co/api/models/{MODEL_ID}/tree/{REVISION}?expand=true"
    with opener(api) as response:
        raw=response.read(1024*1024+1)
    require(len(raw)<=1024*1024,"MODEL_TREE_SIZE_HOLD")
    digest=verify_tree(json.loads(raw))
    # Temporary files never become an admitted local model unless all checks pass.
    with tempfile.TemporaryDirectory(prefix=".vaos-model-",dir=out.parent) as tmp:
        stage=Path(tmp)/"release";stage.mkdir()
        model=stage/"model";model.mkdir()
        hashes={}
        for name,(size,oid) in FILES.items():
            print("Verifying "+name,flush=True)
            url=f"https://huggingface.co/{MODEL_ID}/resolve/{REVISION}/{name}"
            with opener(url) as response:
                hashes[name]=copy_verified(response,model/name,size,oid,digest if name=="model.safetensors" else None)
        manifest={"modelId":MODEL_ID,"revision":REVISION,"license":LICENSE,"files":hashes}
        admit_local_model(model,manifest)
        (stage/"model-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
        # mkdir is exclusive; a concurrent creator must never be overwritten.
        out.mkdir()
        try:
            os.rename(model,out/"model")
            os.rename(stage/"model-manifest.json",out/"model-manifest.json")
        except BaseException:
            # Never delete user files at the destination on an error.
            raise
    print(json.dumps({"model":MODEL_ID,"revision":REVISION,"manifest":str(out/"model-manifest.json"),"trainingExecuted":False,"productionAuthorized":False}))

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--out",required=True)
    args=p.parse_args()
    acquire(args.out)
