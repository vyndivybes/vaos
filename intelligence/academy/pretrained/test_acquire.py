import hashlib
import io
import tempfile
import unittest
from pathlib import Path
from acquire import FILES,safe_url,verify_tree,copy_verified

class AcquisitionTests(unittest.TestCase):
    def test_only_https_and_exact_hosts(self):
        self.assertTrue(safe_url("https://huggingface.co/model"))
        self.assertTrue(safe_url("https://cas-bridge.xethub.hf.co/file"))
        for url in ("http://huggingface.co/x","https://huggingface.co.evil.example/x","https://user@huggingface.co/x","https://huggingface.co:444/x","file:///etc/passwd"):
            self.assertFalse(safe_url(url))
    def test_tree_requires_pinned_paths_sizes_oids_and_lfs_digest(self):
        rows=[{"path":n,"size":s,"oid":o,"type":"file"} for n,(s,o) in FILES.items()]
        weights=next(x for x in rows if x["path"]=="model.safetensors")
        weights["lfs"]={"oid":"a"*64,"size":weights["size"]}
        self.assertEqual(verify_tree(rows),"a"*64)
        weights["lfs"]["oid"]="0"*40
        with self.assertRaisesRegex(ValueError,"LFS_DIGEST_HOLD"):verify_tree(rows)
        rows[0]["size"]+=1
        with self.assertRaisesRegex(ValueError,"TREE_MISMATCH"):verify_tree(rows)
    def test_stream_hash_size_and_no_overwrite(self):
        data=b"synthetic fixture"
        git=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
        sha=hashlib.sha256(data).hexdigest()
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)
            self.assertEqual(copy_verified(io.BytesIO(data),p/"git",len(data),git),sha)
            self.assertEqual(copy_verified(io.BytesIO(data),p/"lfs",len(data),"unused",sha),sha)
            with self.assertRaises(FileExistsError):copy_verified(io.BytesIO(data),p/"git",len(data),git)
            with self.assertRaisesRegex(ValueError,"HASH_HOLD"):copy_verified(io.BytesIO(b"x"*len(data)),p/"bad",len(data),git)
            with self.assertRaisesRegex(ValueError,"SIZE_HOLD"):copy_verified(io.BytesIO(data+b"x"),p/"big",len(data),git)
            with self.assertRaisesRegex(ValueError,"SIZE_HOLD"):copy_verified(io.BytesIO(data[:-1]),p/"short",len(data),git)

if __name__=="__main__":unittest.main()
