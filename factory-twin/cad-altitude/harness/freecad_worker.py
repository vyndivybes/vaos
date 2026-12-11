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
import struct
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



def export_glb(shape, out_glb):
    import MeshPart
    mesh = MeshPart.meshFromShape(Shape=shape, LinearDeflection=0.8, AngularDeflection=0.35, Relative=False)
    pts = mesh.Topology[0]
    tris = mesh.Topology[1]
    if not pts or not tris:
        return False
    bb = shape.BoundBox
    cx = (bb.XMin + bb.XMax) * 0.5
    cy = (bb.YMin + bb.YMax) * 0.5
    cz = (bb.ZMin + bb.ZMax) * 0.5
    vbuf = bytearray()
    xmin = ymin = zmin = float('inf')
    xmax = ymax = zmax = float('-inf')
    for p in pts:
        x = (p.x - cx) * 0.001
        y = (p.z - cz) * 0.001
        z = -(p.y - cy) * 0.001
        vbuf.extend(struct.pack('<3f', x, y, z))
        if x < xmin: xmin = x
        if y < ymin: ymin = y
        if z < zmin: zmin = z
        if x > xmax: xmax = x
        if y > ymax: ymax = y
        if z > zmax: zmax = z
    ibuf = bytearray()
    for t in tris:
        ibuf.extend(struct.pack('<3I', int(t[0]), int(t[1]), int(t[2])))
    while len(vbuf) % 4: vbuf.append(0)
    while len(ibuf) % 4: ibuf.append(0)
    bin_blob = bytes(vbuf) + bytes(ibuf)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'vaos-freecad-worker'},
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0}],
        'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1}]}],
        'buffers': [{'byteLength': len(bin_blob)}],
        'bufferViews': [
            {'buffer': 0, 'byteOffset': 0, 'byteLength': len(vbuf), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(vbuf), 'byteLength': len(ibuf), 'target': 34963},
        ],
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': len(pts), 'type': 'VEC3', 'min': [xmin, ymin, zmin], 'max': [xmax, ymax, zmax]},
            {'bufferView': 1, 'componentType': 5125, 'count': len(tris) * 3, 'type': 'SCALAR'},
        ],
    }
    jbytes = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
    while len(jbytes) % 4: jbytes += b' '
    total = 12 + 8 + len(jbytes) + 8 + len(bin_blob)
    with open(out_glb, 'wb') as f:
        f.write(struct.pack('<3I', 0x46546C67, 2, total))
        f.write(struct.pack('<2I', len(jbytes), 0x4E4F534A) + jbytes)
        f.write(struct.pack('<2I', len(bin_blob), 0x004E4942) + bin_blob)
    return True

def main():
    # freecadcmd argv: [freecadcmd.exe, script.py, *user_args]
    raw_ua = sys.argv[2:]
    out_glb = None
    ua = []
    i = 0
    while i < len(raw_ua):
        if raw_ua[i] == "--glb" and i + 1 < len(raw_ua):
            out_glb = raw_ua[i + 1]
            i += 2
        else:
            ua.append(raw_ua[i])
            i += 1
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
        if out_glb:
            rec["glb_exported"] = bool(export_glb(shape, out_glb))
        rec["worker_ok"] = True
    except Exception as e:
        rec["worker_error"] = f"{type(e).__name__}: {e}"[:400]
    with open(out_json, "w") as f:
        json.dump(rec, f, indent=2)
    print(json.dumps(rec)[:400])


main()
