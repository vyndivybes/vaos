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
    for i, asset in enumerate(assets):
        prim = UsdGeom.Xform.Define(stage, f'/Review/Resources/R{i}').GetPrim()
        prim.SetCustomDataByKey('thingId', asset['thingId'])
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
    print(json.dumps(dict(resources=len(assets), triangles=len(points)//3, metres=span.tolist(),
                          simulated=True, productionAuthorized=False)))


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]).resolve())
