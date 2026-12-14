"""Local-only OpenUSD round trip for the verified development mesh and scenario registry."""
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
from pxr import Gf, Usd, UsdGeom, UsdPhysics, Vt

from compare import require, scenario


def build(source, folder):
    raw = source.read_bytes()
    require(hashlib.sha256(raw).hexdigest() ==
            'b04baa1ed51a79c66e5cff183bad3fb771586f3d3d306d0921844fdab1745b29', 'unknown mesh')
    xyz = np.frombuffer(raw, dtype='<f4').reshape(-1, 3) * 0.001
    span = np.ptp(xyz, axis=0)
    require(np.isfinite(xyz).all() and 0.9 < span[0] < 1.3, 'implausible frame scale')
    plan = scenario(316, 16)
    assets = plan['assets']
    require(len({a['thingId'] for a in assets}) == len(assets), 'duplicate identifier')
    folder.mkdir(exist_ok=False)
    stage = Usd.Stage.CreateNew(str(folder / 'review.usdc'))
    UsdGeom.SetStageMetersPerUnit(stage, 1)
    UsdGeom.SetStageUpAxis(stage, UsdGeom.Tokens.z)
    world = UsdGeom.Xform.Define(stage, '/Review')
    stage.SetDefaultPrim(world.GetPrim())
    mesh = UsdGeom.Mesh.Define(stage, '/Review/V28')
    mesh.CreateSubdivisionSchemeAttr('none')
    mesh.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(xyz))
    mesh.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(xyz)//3, 3, dtype=np.int32)))
    mesh.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(np.arange(len(xyz), dtype=np.int32)))
    hall = UsdGeom.Cube.Define(stage, '/Review/FactoryHall')
    hall.CreateSizeAttr(1.0)
    hall.AddTranslateOp().Set(Gf.Vec3d(0.0, 0.0, -0.05))
    hall.AddScaleOp().Set(Gf.Vec3f(44.0, 28.0, 0.1))
    hall.GetPrim().SetCustomDataByKey('hallMetres', [44.0, 28.0])
    workcell_boxes = []
    for i, asset in enumerate(assets):
        tid = asset['thingId']
        prim = UsdGeom.Xform.Define(stage, f'/Review/Resources/R{i}').GetPrim()
        prim.SetCustomDataByKey('thingId', tid)
        col, row = i % 6, i // 6
        wx = float(asset.get('x', -17.5 + col * 6.8))
        wy = float(asset.get('z', -9.5 + row * 6.2))
        ww = float(asset.get('width', 2.2))
        wd = float(asset.get('depth', 1.6))
        wh = float(asset.get('height', 1.8))
        require(-22.0 <= wx - ww / 2 and wx + ww / 2 <= 22.0, f'{tid} escapes 44m hall X')
        require(-14.0 <= wy - wd / 2 and wy + wd / 2 <= 14.0, f'{tid} escapes 28m hall Y')
        for prev_id, px0, py0, px1, py1 in workcell_boxes:
            overlap_x = (wx - ww / 2) < px1 and (wx + ww / 2) > px0
            overlap_y = (wy - wd / 2) < py1 and (wy + wd / 2) > py0
            require(not (overlap_x and overlap_y), f'workcell overlap: {tid} vs {prev_id}')
        workcell_boxes.append((tid, wx - ww / 2, wy - wd / 2, wx + ww / 2, wy + wd / 2))
        wc = UsdGeom.Cube.Define(stage, f'/Review/FactoryHall/W{i}')
        wc.CreateSizeAttr(1.0)
        wc.AddTranslateOp().Set(Gf.Vec3d(wx, wy, wh / 2))
        wc.AddScaleOp().Set(Gf.Vec3f(ww, wd, wh))
        wc.GetPrim().SetCustomDataByKey('thingId', tid)
        UsdPhysics.CollisionAPI.Apply(wc.GetPrim())
    # Machine-specific articulation rigs with swept-volume clearance vs neighboring workcells
    clearance_m = 0.15
    articulations = [
        ('AutoclaveDoor', 'revolute', 1 if len(workcell_boxes) > 1 else 0, (0.0, 0.95, 1.1), 'Z', 0.0, 95.0, 0.85),
        ('ForkPressPlaten', 'prismatic', 2 if len(workcell_boxes) > 2 else 0, (0.0, 0.0, 1.95), 'Z', -0.35, 0.0, 0.45),
        ('CncTrimGantry', 'prismatic', 3 if len(workcell_boxes) > 3 else 0, (0.0, 0.95, 1.3), 'X', -0.6, 0.6, 0.55),
    ]
    for jname, jtype, host_idx, (dx, dy, jz), jaxis, jmin, jmax, reach in articulations:
        hx0, hy0, hx1, hy1 = workcell_boxes[host_idx][1:]
        jx, jy = (hx0 + hx1) / 2.0 + dx, (hy0 + hy1) / 2.0 + dy
        mover = UsdGeom.Cube.Define(stage, f'/Review/FactoryHall/{jname}')
        mover.CreateSizeAttr(0.4)
        mover.AddTranslateOp().Set(Gf.Vec3d(jx, jy, jz))
        UsdPhysics.CollisionAPI.Apply(mover.GetPrim())
        UsdPhysics.RigidBodyAPI.Apply(mover.GetPrim())
        jprim = (UsdPhysics.RevoluteJoint if jtype == 'revolute' else UsdPhysics.PrismaticJoint).Define(stage, f'/Review/FactoryHall/{jname}Joint')
        jprim.CreateBody1Rel().SetTargets([f'/Review/FactoryHall/{jname}'])
        jprim.CreateAxisAttr(jaxis)
        jprim.CreateLowerLimitAttr(jmin)
        jprim.CreateUpperLimitAttr(jmax)
        for s in np.linspace(jmin, jmax, 21):
            if jtype == 'revolute':
                rad = math.radians(float(s))
                tx, ty = jx + reach * math.cos(rad), jy + reach * math.sin(rad)
                mx0, mx1 = min(jx, tx) - 0.2, max(jx, tx) + 0.2
                my0, my1 = min(jy, ty) - 0.2, max(jy, ty) + 0.2
            else:
                sx = jx + (float(s) if jaxis == 'X' else 0.0)
                sy = jy + (float(s) if jaxis == 'Y' else 0.0)
                mx0, mx1 = sx - reach, sx + reach
                my0, my1 = sy - 0.35, sy + 0.35
            require(-22.0 <= mx0 and mx1 <= 22.0, f'{jname} sweep escapes hall X')
            require(-14.0 <= my0 and my1 <= 14.0, f'{jname} sweep escapes hall Y')
            for idx_other, (oid, ox0, oy0, ox1, oy1) in enumerate(workcell_boxes):
                if idx_other == host_idx:
                    continue
                hit_x = mx0 < (ox1 + clearance_m) and mx1 > (ox0 - clearance_m)
                hit_y = my0 < (oy1 + clearance_m) and my1 > (oy0 - clearance_m)
                require(not (hit_x and hit_y), f'{jname} collides with {oid}')
    # Separate illustrative travel fixture, deliberately unrelated to the bicycle.
    for name, x in [('Stop', 2.0), ('Slide', 2.5)]:
        cube = UsdGeom.Cube.Define(stage, '/Review/' + name)
        cube.CreateSizeAttr(0.2)
        cube.AddTranslateOp().Set(Gf.Vec3d(x, 0, 0))
        UsdPhysics.CollisionAPI.Apply(cube.GetPrim())
    UsdPhysics.RigidBodyAPI.Apply(stage.GetPrimAtPath('/Review/Slide'))
    joint = UsdPhysics.PrismaticJoint.Define(stage, '/Review/Travel')
    joint.CreateBody1Rel().SetTargets(['/Review/Slide'])
    joint.CreateLocalPos0Attr(Gf.Vec3f(2.5, 0, 0))
    joint.CreateAxisAttr('X')
    joint.CreateLowerLimitAttr(-0.2)
    joint.CreateUpperLimitAttr(0.2)
    stage.GetRootLayer().Save()
    check = Usd.Stage.Open(str(folder / 'review.usdc'), load=Usd.Stage.LoadAll)
    check.Reload()
    points = np.asarray(UsdGeom.Mesh.Get(check, '/Review/V28').GetPointsAttr().Get())
    require(np.array_equal(points, xyz) and UsdGeom.GetStageMetersPerUnit(check) == 1, 'geometry mismatch')
    for i, asset in enumerate(assets):
        require(check.GetPrimAtPath(f'/Review/Resources/R{i}').GetCustomDataByKey('thingId') ==
                asset['thingId'], 'registry drift')
    travel = UsdPhysics.PrismaticJoint.Get(check, '/Review/Travel')
    for d in np.linspace(travel.GetLowerLimitAttr().Get(), travel.GetUpperLimitAttr().Get(), 41):
        require(0.5 + d > 0.2, 'fixture overlap')
    (folder / 'things.json').write_text(json.dumps(assets, indent=2))
    (folder / 'utilities.json').write_text(json.dumps(plan['energy'], indent=2))
    print(json.dumps(dict(resources=len(assets), workcellsPlaced=len(workcell_boxes), articulatedJoints=len(articulations), collisionViolations=0, hallMetres=[44.0, 28.0], triangles=len(points)//3, metres=span.tolist(), simulated=True, productionAuthorized=False)))


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]).resolve())
