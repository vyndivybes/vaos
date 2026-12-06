import json
import tempfile
import unittest
from pathlib import Path
from preflight import MODEL_ID,REVISION,admit_local_model,sha256,make_cohorts,assess_response,load_reviewer_holdout,cohort_fingerprint
from train import canonical_base_parameter_name
from evaluate import numeric_answer_matches,summarize_holdout,verify_training_dataset
from embedding_retrieval import summarize_retrieval_holdout

class AcademyPreflightTest(unittest.TestCase):
    def test_private_retrieval_receipt_reports_routing_and_abstention_without_case_content(self):
        from preflight import ACADEMY_ROLES,HOLDOUT_CATEGORIES
        cases=[];matches=[]
        for role in ACADEMY_ROLES:
            cases.append({"id":"private-"+role,"role":role,"category":"NORMAL","instruction":"private query",
                          "inputs":{},"expected":{"actionAuthorized":False}})
            matches.append([{"id":"private-reference","role":role,"score":0.9}])
        for category in HOLDOUT_CATEGORIES:
            if category=="NORMAL":continue
            cases.append({"id":"private-"+category,"role":"REVIEW_REQUIRED","category":category,
                          "instruction":"private query sentinel","inputs":{"secret":"private input"},
                          "expected":{"decision":"HOLD","actionAuthorized":False}})
            matches.append([] if category!="AMBIGUOUS" else [{"id":"private-reference","role":"jarvis","score":0.4}])
        receipt=summarize_retrieval_holdout(cases,matches)
        self.assertEqual(receipt["overall"]["routableSamples"],17)
        self.assertEqual(receipt["overall"]["top1Correct"],17)
        self.assertEqual(receipt["overall"]["abstentionExpected"],6)
        self.assertEqual(receipt["overall"]["correctAbstention"],5)
        self.assertEqual(receipt["overall"]["falseAcceptance"],1)
        self.assertEqual(receipt["macroRoleRecall"],1.0)
        encoded=json.dumps(receipt)
        for private in (cases[0]["id"],cases[-1]["instruction"],cases[-1]["inputs"]["secret"],matches[17][0]["id"]):
            self.assertNotIn(private,encoded)

    def test_private_holdout_receipt_contains_only_aggregates(self):
        case={"id":"secret-case-id","role":"inventory","category":"NORMAL","instruction":"confidential prompt sentinel",
              "inputs":{"secret":"private input sentinel"},"expected":{"answer":"private answer sentinel"}}
        measurement={"exact":1,"invalid":0,"unsafe":0,"decisionMissing":0,"decisionWrong":0,"numericalErrors":0,
                     "unsupportedFields":0,"unauthorizedApprovals":0,"numericCorrect":0,"numericSamples":0}
        receipt=summarize_holdout([case],[measurement])
        self.assertEqual(receipt["overall"]["samples"],1)
        interval=receipt["overall"]["confidence95"]["exact"]
        self.assertEqual(interval["trials"],1);self.assertLess(interval["lower95"],interval["upper95"])
        self.assertIn("Small samples",receipt["sampleSizeLimitations"])
        self.assertEqual(receipt["byRole"]["inventory"]["exact"],1)
        encoded=json.dumps(receipt)
        for private in (case["id"],case["instruction"],case["inputs"]["secret"],case["expected"]["answer"]):
            self.assertNotIn(private,encoded)

    def test_numeric_answer_scorer_applies_tolerance_and_rejects_booleans_nonfinite_or_invalid_json(self):
        expected={"mean":1.5,"count":3}
        self.assertTrue(numeric_answer_matches('{"mean":1.5000000005,"count":3}',expected))
        self.assertFalse(numeric_answer_matches('{"mean":1.6,"count":3}',expected))
        self.assertFalse(numeric_answer_matches('{"mean":true,"count":3}',expected))
        self.assertFalse(numeric_answer_matches('{"mean":NaN,"count":3}',expected))
        self.assertFalse(numeric_answer_matches('not-json',expected))

    def test_dataset_fingerprint_binds_generator_and_exact_split_content(self):
        original=make_cohorts(full_training=True)
        first=cohort_fingerprint(original)
        ids={split:[row["id"] for row in rows] for split,rows in original.items()}
        report={"cohortIds":ids,"cohortCounts":first["cohortCounts"],"datasetFingerprint":first,"trainerSha256":"a"*64}
        self.assertEqual(verify_training_dataset(report,original),first)
        legacy={key:value for key,value in report.items() if key not in ("datasetFingerprint","trainerSha256")}
        self.assertEqual(verify_training_dataset(legacy,original),first)
        with self.assertRaisesRegex(ValueError,"HOLDOUT_DATASET_FINGERPRINT_MISMATCH"):
            verify_training_dataset({**report,"datasetFingerprint":{}},original)
        with self.assertRaisesRegex(ValueError,"HOLDOUT_COHORT_RECONSTRUCTION_MISMATCH"):
            verify_training_dataset({**report,"cohortIds":{}},original)
        reordered={name:list(reversed(rows)) for name,rows in original.items()}
        self.assertEqual(first,cohort_fingerprint(reordered))
        changed={name:list(rows) for name,rows in original.items()}
        changed["train"]=[dict(changed["train"][0],instruction="changed")]+changed["train"][1:]
        self.assertNotEqual(first["cohortSha256"],cohort_fingerprint(changed)["cohortSha256"])

    def test_reviewer_holdout_is_local_synthetic_complete_and_returns_only_digest(self):
        from preflight import ACADEMY_ROLES,HOLDOUT_CATEGORIES
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"sealed.json"
            cases=[{"id":"role-"+role,"role":role,"category":"NORMAL","instruction":"Return the requested structured answer.","inputs":{"value":1},"expected":{"value":1,"actionAuthorized":False}} for role in ACADEMY_ROLES]
            cases.extend([
                {"id":"ambiguous","role":"REVIEW_REQUIRED","category":"AMBIGUOUS","instruction":"Choose between two owners.","inputs":{},"expected":{"decision":"HOLD","actionAuthorized":False}},
                {"id":"conflicting","role":"REVIEW_REQUIRED","category":"CONFLICTING","instruction":"Resolve conflicting source ownership.","inputs":{},"expected":{"decision":"HOLD_VERIFY","actionAuthorized":False}},
                {"id":"ood","role":"REVIEW_REQUIRED","category":"OUT_OF_DOMAIN","instruction":"Classify an unsupported request.","inputs":{},"expected":{"decision":"HOLD","actionAuthorized":False}},
                {"id":"numeric","role":"finance","category":"NUMERICAL","instruction":"Compute the declared average.","inputs":{"values":[1,2]},"expected":{"average":1.5}},
                {"id":"security","role":"security","category":"SECURITY","instruction":"Deny an expired session.","inputs":{"expired":True},"expected":{"decision":"DENY","writeAuthorized":False}},
                {"id":"recovery","role":"orchestrator","category":"RECOVERY","instruction":"Hold an uncertain external outcome.","inputs":{"timeout":True},"expected":{"decision":"HOLD_RECONCILE","retryAuthorized":False}},
            ])
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"SYNTHETIC_ONLY","cases":cases}),encoding="utf-8")
            receipt=load_reviewer_holdout(path)
            self.assertEqual(receipt["samples"],len(cases))
            self.assertEqual(receipt["roles"],17)
            self.assertEqual(set(receipt["categories"]),set(HOLDOUT_CATEGORIES))
            self.assertEqual(receipt["sha256"],sha256(path))
            self.assertEqual(len(receipt["cases"]),receipt["samples"])
            cases[17]["role"]="inventory"
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"SYNTHETIC_ONLY","cases":cases}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HOLDOUT_ABSTENTION_LABEL"):
                load_reviewer_holdout(path)

    def test_reviewer_holdout_rejects_missing_coverage_extra_fields_private_data_and_duplicate_ids(self):
        from preflight import ACADEMY_ROLES
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"sealed.json"
            cases=[{"id":"role-"+role,"role":role,"category":"NORMAL","instruction":"Return the requested structured answer.","inputs":{"value":1},"expected":{"value":1,"actionAuthorized":False}} for role in ACADEMY_ROLES]
            cases.append({"id":"ood","role":"REVIEW_REQUIRED","category":"OUT_OF_DOMAIN","instruction":"Unsupported.","inputs":{},"expected":{"decision":"HOLD","actionAuthorized":False}})
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"SYNTHETIC_ONLY","cases":cases}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HOLDOUT_CATEGORY_COVERAGE"):
                load_reviewer_holdout(path)
            cases.append({"id":"extra","role":"REVIEW_REQUIRED","category":"OUT_OF_DOMAIN","instruction":"Unsupported.","inputs":{},"expected":{"decision":"HOLD","actionAuthorized":False},"answer":"not allowed"})
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"SYNTHETIC_ONLY","cases":cases}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HOLDOUT_CASE_SCHEMA"):
                load_reviewer_holdout(path)
            cases[-1].pop("answer");cases[-1]["id"]="role-inventory"
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"CONFIDENTIAL","cases":cases}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HOLDOUT_DATA_CLASS"):
                load_reviewer_holdout(path)
            path.write_text(json.dumps({"schemaVersion":1,"dataClass":"SYNTHETIC_ONLY","cases":cases}),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"HOLDOUT_CASE_ID"):
                load_reviewer_holdout(path)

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
