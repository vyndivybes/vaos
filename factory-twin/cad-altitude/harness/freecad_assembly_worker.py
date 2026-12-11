"""Local FreeCAD development assembly from explicitly pre-aligned STEP parts.
No inferred alignment, boolean fusion, or production clearance certification.
"""
import hashlib
import json
import math
import sys
from pathlib import Path
import Part


def finite(shape):
    b = shape.BoundBox
    return all(math.isfinite(v) for v in (b.XMin,b.YMin,b.ZMin,b.XMax,b.YMax,b.ZMax,shape.Volume))


def bbox(shape):
    b = shape.BoundBox
    return [b.XMin,b.YMin,b.ZMin,b.XMax,b.YMax,b.ZMax]


def bounds_overlap(a, b):
    return all(min(a[i+3],b[i+3]) > max(a[i],b[i]) for i in range(3))


def valid_solid(shape):
    return finite(shape) and shape.isValid() and len(shape.Solids)>0 and shape.Volume>0 and all(s.isValid() for s in shape.Solids)


def main():
    manifest, output, receipt_path = map(Path,sys.argv[2:5])
    receipt = {"worker_ok": False, "productionAuthorized": False}
    try:
        rows = json.loads(manifest.read_text(encoding="utf-8"))
        shapes, evidence = [], []
        for row in rows:
            path = Path(row["path"])
            if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
                raise ValueError("Input SHA-256 mismatch")
            shape = Part.Shape()
            shape.read(str(path))
            if not valid_solid(shape):
                raise ValueError("Invalid component solid: "+row["role"])
            shapes.append(shape)
            evidence.append({"role":row["role"],"sha256":row["sha256"],
                             "solids":len(shape.Solids),"volume_mm3":shape.Volume,
                             "bbox_mm":bbox(shape)})
        compound = Part.makeCompound(shapes)
        if not valid_solid(compound):
            raise ValueError("Invalid candidate assembly")
        pairs = []
        for i, first in enumerate(shapes):
            for j in range(i+1,len(shapes)):
                pair = {"roles":[rows[i]["role"],rows[j]["role"]]}
                if not bounds_overlap(evidence[i]["bbox_mm"],evidence[j]["bbox_mm"]):
                    pair.update(status="BOUNDING_BOX_SEPARATED_OR_TOUCHING",overlap_volume_mm3=0)
                else:
                    try:
                        overlap = first.common(shapes[j])
                        v = overlap.Volume
                        if not math.isfinite(v) or v<0:
                            raise ValueError("Nonfinite overlap")
                        pair.update(status="OVERLAP_REVIEW" if v>0.001 else "NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE",
                                    overlap_volume_mm3=v)
                    except Exception:
                        pair.update(status="UNSOLVED",overlap_volume_mm3=None)
                pairs.append(pair)
        compound.exportStep(str(output))
        back=Part.Shape()
        back.read(str(output))
        receipt.update(worker_ok=True,component_count=len(shapes),components=evidence,
                       shape_valid=compound.isValid(),finite=finite(compound),
                       solids=len(compound.Solids),volume_mm3=compound.Volume,
                       roundtrip_valid=valid_solid(back),roundtrip_solids=len(back.Solids),
                       roundtrip_volume_mm3=back.Volume,
                       interference_screening=pairs,
                       engineering_note="Pre-aligned input shapes only. Overlap screening is not a mounting, fit, clearance or structural acceptance.")
    except Exception as exc:
        receipt["worker_error"]=str(exc)[:300]
    receipt_path.write_text(json.dumps(receipt,allow_nan=False),encoding="utf-8")


main()
