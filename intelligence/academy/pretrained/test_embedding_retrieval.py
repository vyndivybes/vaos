import math
import unittest
from embedding_retrieval import DIMENSION, CASES, prepare_references, rank_references, rank_with_workflow_scope, reference_text, unit_vector
from preflight import make_cohorts

def vector(a,b):
    return [a,b]+[0]*(DIMENSION-2)

class DenseRetrievalTest(unittest.TestCase):
    def test_verified_workflow_scope_and_conflicts(self):
        refs=[{"id":"p","role":"project"},{"id":"r","role":"release"}]
        docs=[vector(1,0),vector(1,0.1)]
        for scope in ((),("project","release")):
            self.assertEqual(rank_with_workflow_scope(vector(1,0),refs,docs,verified_roles=scope),[])
        self.assertEqual(rank_with_workflow_scope(vector(1,0),refs,docs,verified_roles=("release",))[0]["id"],"r")
        self.assertEqual(rank_with_workflow_scope(vector(-1,0),refs,docs,verified_roles=("release",)),[])
        for scope in ("release",("unknown",)):
            with self.assertRaisesRegex(ValueError,"ENCODER_WORKFLOW_SCOPE_INVALID"):
                rank_with_workflow_scope(vector(1,0),refs,docs,verified_roles=scope)

    def test_competing_roles_abstain_even_with_one_requested_result(self):
        refs=[{"id":"p","role":"project"},{"id":"p2","role":"project"},{"id":"r","role":"release"}]
        docs=[vector(1,0),vector(1,0),vector(1,0.1)]
        self.assertEqual(rank_references(vector(1,0),refs,docs,limit=1),[])
        self.assertEqual(rank_references(vector(1,0),refs,docs,role="project",limit=1)[0]["id"],"p")

    def test_cosine_ranking_scope_and_abstention(self):
        refs=[{"id":"b","role":"finance"},{"id":"a","role":"procurement"},{"id":"c","role":"inventory"}]
        docs=[vector(0,1),vector(2,0),vector(-1,0)]
        self.assertEqual(rank_references(vector(1,0),refs,docs),[{"id":"a","role":"procurement","score":1.0}])
        self.assertEqual(rank_references(vector(1,0),refs,docs,role="finance"),[])
        self.assertEqual(rank_references(vector(1,0),refs,docs,role="inventory"),[])
        with self.assertRaisesRegex(ValueError,"ENCODER_ROLE_INVALID"):
            rank_references(vector(1,0),refs,docs,role="other")
        with self.assertRaisesRegex(ValueError,"ENCODER_QUERY_INVALID"):
            rank_references(vector(1,0),refs,docs,limit=6)
    def test_vectors_fail_closed(self):
        for v in ([1],vector(0,0),vector(float("nan"),0),vector(float("inf"),1)):
            with self.assertRaises(ValueError):unit_vector(v)
    def test_reference_index_is_training_only(self):
        c=make_cohorts(full_training=True)
        self.assertEqual(len(c["train"]),880)
        refs=prepare_references(c["train"])
        self.assertTrue({role for _,role in CASES}<={r["role"] for r in refs})
        self.assertEqual(len({r["role"] for r in refs}),17)
        ids={r["id"] for r in c["train"]}
        self.assertTrue(all(r["id"] in ids for r in refs))
        self.assertTrue(all(r["family"]!="evaluation" for r in refs))
        self.assertEqual(len(refs),len({(r["family"],r["role"],r["instruction"]) for r in refs}))
        work_packages=[reference_text(r).split(' {',1)[0] for r in refs if r["family"]=="agentic"]
        self.assertEqual(len(work_packages),4)
        self.assertEqual(len(set(work_packages)),4)
        with self.assertRaisesRegex(ValueError,"ENCODER_TRAIN_ONLY"):
            prepare_references(c["train"]+c["test"][:1])

if __name__=="__main__":unittest.main()
