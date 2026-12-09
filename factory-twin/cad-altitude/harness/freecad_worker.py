"""CAD acceptance worker — one STEP per process (OCC isolation).

Usage: freecadcmd.exe freecad_worker.py <step_path> <role> <out_json> [tyre_cx tyre_cy tyre_cz]
Writes JSON record; never modifies the input STEP.
Checks performed in-worker: OCC read, per-solid validity, finite geometry,
continuity census, seat-tube clearance (analytic torus), STEP round-trip ΔV.
"""
import json
import math
import os
import sys
import tempfile

import FreeCAD as App
import Part


def finite_shape(shape):
    bb = shape.BoundBox
    vals = [bb.XMin, bb.YMin, bb.ZMin, bb.XMax, bb.YMax, bb.ZMax, shape.Volume]
    return all(math.isfinite(v) for v in vals)


def census(solids):
    kinds, cont = {}, {}
    for s in solids:
        for f in s.Faces:
            k = str(f.Surface.TypeId)
            kinds[k] = kinds.get(k, 0) + 1
            try:
                c = str(f.Surface.Continuity)
                cont[c] = cont.get(c, 0) + 1
            except Exception:
                pass
    return kinds, cont


def min_dist(shape, other):
    d, pts, _i = shape.distToShape(other)
    pair = pts[0]
    a = pair[0] if isinstance(pair, (tuple, list)) else pair
    return round(float(d), 4), [round(a.x, 2), round(a.y, 2), round(a.z, 2)]


def main():
    # freecadcmd argv: [freecadcmd.exe, script.py, *user_args]
    ua = sys.argv[2:]
    step, role, out_json = ua[0], ua[1], ua[2]
    centre = (-411.2164879962, 0.0, 75.0)
    if len(ua) >= 6:
        centre = (float(ua[3]), float(ua[4]), float(ua[5]))

    rec = {"step": step, "role": role, "worker_ok": False}
    try:
        shape = Part.Shape()
        shape.read(step)
        rec["solids"] = len(shape.Solids)
        rec["faces"] = len(shape.Faces)
        rec["volume_mm3"] = round(shape.Volume, 2)
        rec["finite"] = bool(finite_shape(shape))
        rec["invalid_solids"] = sum(1 for s in shape.Solids if not s.isValid())
        rec["shape_valid"] = bool(shape.isValid())
        bb = shape.BoundBox
        rec["bbox_mm"] = [round(bb.XMin, 2), round(bb.YMin, 2), round(bb.ZMin, 2),
                          round(bb.XMax, 2), round(bb.YMax, 2), round(bb.ZMax, 2)]
        kinds, cont = census(shape.Solids)
        rec["surface_kinds"] = kinds
        rec["continuity_kinds"] = cont

        if role == "seat_tube" and shape.Solids:
            seat = max(shape.Solids, key=lambda s: s.Volume)
            tc = App.Vector(*centre)
            tyre_nom = Part.makeTorus(328.5, 17.5, tc, App.Vector(0, 1, 0))
            tyre_env = Part.makeTorus(328.5, 17.5 + 2.25, tc, App.Vector(0, 1, 0))
            rec["seat_clearance_nominal_mm"], rec["seat_clearance_at"] = min_dist(seat, tyre_nom)
            rec["seat_clearance_envelope_mm"], _at = min_dist(seat, tyre_env)

        # STEP round-trip
        with tempfile.TemporaryDirectory() as td:
            tmp = os.path.join(td, "roundtrip.step")
            shape.exportStep(tmp)
            back = Part.Shape()
            back.read(tmp)
            rec["roundtrip_solids"] = len(back.Solids)
            rec["roundtrip_volume_mm3"] = round(back.Volume, 2)
            dv = abs(back.Volume - shape.Volume)
            rec["roundtrip_delta_volume_mm3"] = round(dv, 3)
            rec["roundtrip_delta_pct"] = round(100.0 * dv / shape.Volume, 4) if shape.Volume else None
            rec["roundtrip_valid"] = bool(back.isValid())
        rec["worker_ok"] = True
    except Exception as e:
        rec["worker_error"] = f"{type(e).__name__}: {e}"[:400]
    with open(out_json, "w") as f:
        json.dump(rec, f, indent=2)
    print(json.dumps(rec)[:400])


main()
