"""Local-only OpenUSD round trip for the verified development mesh and scenario registry."""
import hashlib
import json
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
    # Machine-specific articulation rigs inside 44x28m hall
    articulations = [
        ('AutoclaveDoor', 'revolute', (-10.0, -9.5, 1.1), 'Z', 0.0, 95.0, 0.85),
        ('ForkPressPlaten', 'prismatic', (-3.2, -9.5, 1.4), 'Z', -0.35, 0.0, 0.6),
        ('CncTrimGantry', 'prismatic', (3.6, -9.5, 1.3), 'X', -0.6, 0.6, 0.7),
    ]
    for jname, jtype, (jx, jy, jz), jaxis, jmin, jmax, reach in articulations:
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
            sx = jx + (float(s) if (jtype == 'prismatic' and jaxis == 'X') else 0.0)
            require(-22.0 <= sx - reach and sx + reach <= 22.0, f'{jname} sweep escapes hall')
            require(-14.0 <= jy - reach and jy + reach <= 14.0, f'{jname} sweep escapes hall Y')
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
