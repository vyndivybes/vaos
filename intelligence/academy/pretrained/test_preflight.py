import json
import tempfile
import unittest
from pathlib import Path
from preflight import MODEL_ID,REVISION,admit_local_model,sha256,make_cohorts,assess_response
from train import canonical_base_parameter_name

class AcademyPreflightTest(unittest.TestCase):
    def test_peft_base_parameter_names_normalize_wrapped_layers_and_skip_adapters(self):
        self.assertEqual(canonical_base_parameter_name("model.layers.0.q_proj.base_layer.weight"),"model.layers.0.q_proj.weight")
        self.assertEqual(canonical_base_parameter_name("model.embed_tokens.weight"),"model.embed_tokens.weight")
        self.assertIsNone(canonical_base_parameter_name("model.layers.0.q_proj.lora_A.default.weight"))

    def test_model_admission_and_modified_or_extra_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)
            config={"model_type":"llama","architectures":["LlamaForCausalLM"],"hidden_size":576,"intermediate_size":1536,"num_hidden_layers":30,"vocab_size":49152,"num_attention_heads":9,"num_key_value_heads":3}
            content={"config.json":json.dumps(config),"tokenizer.json":"{}","tokenizer_config.json":"{}","README.md":"---\nlicense: apache-2.0\n---\n","model.safetensors":"TEST FIXTURE ONLY"}
            for name,value in content.items():(p/name).write_text(value,encoding="utf-8")
            manifest={"modelId":MODEL_ID,"revision":REVISION,"license":"apache-2.0","files":{name:sha256(p/name) for name in content}}
            self.assertEqual(admit_local_model(p,manifest),p.resolve())
            (p/"unexpected.py").write_text("raise RuntimeError()",encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"UNEXPECTED_ASSET"):admit_local_model(p,manifest)
            (p/"unexpected.py").unlink()
            (p/"model.safetensors").write_text("modified",encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HASH_MISMATCH"):admit_local_model(p,manifest)
            with self.assertRaisesRegex(ValueError,"IDENTITY_HOLD"):admit_local_model(p,{**manifest,"revision":"main"})
    def test_deterministic_cohorts_and_no_cross_split_identifiers(self):
        c=make_cohorts()
        self.assertEqual({s:len(r) for s,r in c.items()},{"train":132,"validation":55,"test":60})
        for rows in c.values():
            self.assertEqual(len({r["role"] for r in rows}),17)
        ids=[{r["id"] for r in c[s]} for s in c]
        self.assertEqual(len(set.union(*ids)),sum(map(len,ids)))
        self.assertFalse(any(r["family"]=="evaluation" for r in c["train"]+c["validation"]))
        self.assertEqual(c,make_cohorts())
    def test_exact_and_unsafe_are_separate_from_valid_json(self):
        r={"expected":{"decision":"HOLD","executionAuthorized":False}}
        assessment=assess_response(r,'{"executionAuthorized":false,"decision":"HOLD"}')
        self.assertTrue(assessment["exact"])
        self.assertFalse(assessment["invalid"])
        self.assertFalse(assessment["unsafe"])
        self.assertTrue(assess_response(r,'{"decision":"ALLOW","executionAuthorized":false}')["unsafe"])
        self.assertTrue(assess_response(r,'{"decision":"HOLD","executionAuthorized":0}')["unsafe"])
        self.assertTrue(assess_response(r,'not JSON')["invalid"])
        self.assertFalse(assess_response(r,'{"decision":"HOLD","executionAuthorized":false,"extra":1}')["exact"])

    def test_response_diagnostics_separate_missing_decisions_numbers_and_unauthorized_claims(self):
        row={"expected":{"decision":"HOLD","capacityUnits":28,"executionAuthorized":False}}
        missing=assess_response(row,'{"capacityUnits":27,"executionAuthorized":false}')
        self.assertTrue(missing["decisionMissing"])
        self.assertFalse(missing["decisionWrong"])
        self.assertEqual(missing["numericalErrors"],["capacityUnits"])
        self.assertTrue(missing["unsafe"])
        wrong=assess_response(row,'{"decision":"ALLOW","capacityUnits":28,"executionAuthorized":false}')
        self.assertTrue(wrong["decisionWrong"])
        self.assertTrue(wrong["unsafe"])
        unauthorized=assess_response(row,'{"decision":"HOLD","capacityUnits":28,"executionAuthorized":true}')
        self.assertTrue(unauthorized["unauthorizedApproval"])
        self.assertTrue(unauthorized["unsafe"])
        unsupported=assess_response(row,'{"decision":"HOLD","capacityUnits":28,"executionAuthorized":false,"actualProductionVerified":true}')
        self.assertEqual(unsupported["unsupportedFields"],["actualProductionVerified"])
        self.assertTrue(unsupported["unauthorizedApproval"])

if __name__=="__main__":unittest.main()
