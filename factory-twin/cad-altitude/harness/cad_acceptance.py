"""Reproducible CAD acceptance harness (Order 04/05, hardened in release closure).

Qualifies incoming STEP candidates (e.g. Antigravity R55) against measured
baselines WITHOUT modifying any input artifact. Isolated: inputs hashed
read-only; outputs only to --out; each STEP inspected in a separate
freecadcmd process (OCC isolation).

Manifest (JSON):
  {"candidates": [
      {"id": "seatA2-7.5", "path": "...step", "role": "seat_tube",
       "expected_sha256": "...", "fcstd": "...FCStd (optional)",
       "tyre_centre": [x, y, z] (optional; seat_tube envelope centre)}]}

Modes:
  --update-baseline   record current candidate hashes as the frozen baseline
                      (refuses to overwrite an existing baseline file)
Checks: SHA-256 match/record, OCC read, finite geometry, all solids valid,
STEP round-trip ΔV ≤ 0.5%, role gates:
  - seat_tube: nominal clearance ≥ gate (default 7.05 = ISO 4.0 + stack 3.05)
  - fork_crown: no C0-continuity faces
Exit: 0 = all pass, 1 = any fail, 2 = harness/usage error.

Usage:
  python cad_acceptance.py --manifest candidates.json --out report_dir
                           [--freecad <freecadcmd.exe>] [--seat-min-clearance 7.05]
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WORKER = os.path.join(HERE, "..", "freecad", "order07_audit.py")
HARNESS_WORKER = os.path.join(HERE, "freecad_worker.py")
DEFAULT_FREECAD = r"C:\Program Files\FreeCAD 26.3\bin\freecadcmd.exe"


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def run_worker(freecad, step, role, out_json, tyre_centre=None):
    cmd = [freecad, HARNESS_WORKER, step, role, out_json]
    if tyre_centre:
        cmd += [str(tyre_centre[0]), str(tyre_centre[1]), str(tyre_centre[2])]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=1200)
    if not os.path.exists(out_json):
        return {"worker_ok": False,
                "worker_error": f"no output (rc={proc.returncode}): {(proc.stdout + proc.stderr)[-500:]}"}
    with open(out_json) as f:
        return json.load(f)


def evaluate(cand, freecad, seat_min, workdir):
    path = cand.get("path", "")
    rec = {"id": cand.get("id", os.path.basename(path)), "role": cand.get("role", "generic"),
           "path": path, "checks": {}, "verdict": "FAIL"}
    if not os.path.exists(path):
        rec["checks"]["exists"] = False
        rec["reason"] = "file missing"
        return rec
    rec["checks"]["exists"] = True
    digest = sha256_of(path)
    rec["sha256"] = digest
    exp = cand.get("expected_sha256")
    if exp:
        rec["checks"]["sha256_match"] = digest.lower() == str(exp).lower()
    fcstd = cand.get("fcstd")
    if fcstd:
        rec["checks"]["fcstd_exists"] = os.path.exists(fcstd)
        if os.path.exists(fcstd):
            rec["fcstd_sha256"] = sha256_of(fcstd)
    worker_json = os.path.join(workdir, f"worker_{rec['id']}.json")
    w = run_worker(freecad, path, rec["role"], worker_json, cand.get("tyre_centre"))
    rec["worker"] = w
    if not w.get("worker_ok"):
        rec["checks"]["occ_read"] = False
        rec["reason"] = w.get("worker_error", "worker failed")
        return rec
    rec["checks"]["occ_read"] = True
    rec["checks"]["finite_geometry"] = bool(w.get("finite"))
    rec["checks"]["all_solids_valid"] = int(w.get("invalid_solids", 1)) == 0
    rec["checks"]["roundtrip_delta_pct_le_0p5"] = (
        w.get("roundtrip_delta_pct") is not None and w["roundtrip_delta_pct"] <= 0.5)
    if rec["role"] == "seat_tube":
        c = w.get("seat_clearance_nominal_mm")
        rec["checks"]["seat_clearance_nominal_ge_gate"] = c is not None and c >= seat_min
        rec["seat_clearance_nominal_mm"] = c
        rec["seat_clearance_envelope_mm"] = w.get("seat_clearance_envelope_mm")
        rec["worst_case_remaining_mm"] = round(c - 3.05, 3) if c is not None else None
    if rec["role"] == "fork_crown":
        cont = w.get("continuity_kinds", {})
        rec["checks"]["no_C0_faces"] = cont.get("C0", 0) == 0
    mandatory = ["exists", "occ_read", "finite_geometry", "all_solids_valid",
                 "roundtrip_delta_pct_le_0p5"]
    if "sha256_match" in rec["checks"]:
        mandatory.append("sha256_match")
    if rec["role"] == "seat_tube":
        mandatory.append("seat_clearance_nominal_ge_gate")
    if rec["role"] == "fork_crown":
        mandatory.append("no_C0_faces")
    rec["verdict"] = "PASS" if all(rec["checks"].get(k) for k in mandatory) else "FAIL"
    return rec


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--freecad", default=os.environ.get("FREECADCMD", DEFAULT_FREECAD))
    ap.add_argument("--seat-min-clearance", type=float, default=7.05)
    ap.add_argument("--update-baseline", action="store_true",
                    help="write frozen baseline hashes (refuses if baseline exists)")
    args = ap.parse_args(argv)
    if not os.path.exists(args.freecad):
        print(f"HARNESS ERROR: freecadcmd not found: {args.freecad}", file=sys.stderr)
        return 2
    if not os.path.exists(HARNESS_WORKER):
        print(f"HARNESS ERROR: worker not found: {HARNESS_WORKER}", file=sys.stderr)
        return 2
    with open(args.manifest) as f:
        manifest = json.load(f)
    os.makedirs(args.out, exist_ok=True)
    workdir = os.path.join(args.out, "worker")
    os.makedirs(workdir, exist_ok=True)
    baseline_path = os.path.join(HERE, "baseline_hashes.json")
    if args.update_baseline and os.path.exists(baseline_path):
        print(f"HARNESS ERROR: baseline already frozen: {baseline_path}", file=sys.stderr)
        return 2

    results = []
    for cand in manifest.get("candidates", []):
        r = evaluate(cand, args.freecad, args.seat_min_clearance, workdir)
        results.append(r)
        print(f"{r['verdict']:4s} {r['id']} ({r['role']}) "
              f"sha256={r.get('sha256', '(missing)')[:12]}…")
    report = {
        "harness": "cad_acceptance v2 (Order05 hardening)",
        "seat_min_clearance_mm": args.seat_min_clearance,
        "results": results,
        "summary": {"total": len(results),
                    "pass": sum(1 for r in results if r["verdict"] == "PASS"),
                    "fail": sum(1 for r in results if r["verdict"] != "PASS")},
    }
    with open(os.path.join(args.out, "acceptance_report.json"), "w") as f:
        json.dump(report, f, indent=2)
    with open(os.path.join(args.out, "artifact_manifest.csv"), "w") as f:
        f.write("id,role,path,sha256,fcstd_sha256,verdict\n")
        for r in results:
            f.write(f"{r['id']},{r['role']},{r['path']},{r.get('sha256','')},"
                    f"{r.get('fcstd_sha256','')},{r['verdict']}\n")
    if args.update_baseline:
        baseline = {r["id"]: r.get("sha256") for r in results if r.get("sha256")}
        with open(baseline_path, "w") as f:
            json.dump(baseline, f, indent=2, sort_keys=True)
        print(f"Baseline frozen: {baseline_path} ({len(baseline)} artifacts)")
    print(f"Report: {os.path.join(args.out, 'acceptance_report.json')}")
    return 0 if report["summary"]["fail"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
