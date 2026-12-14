"""Local-only OpenUSD 44x28m factory layout, machine articulation, and collision qualification."""
import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path

from pxr import Gf, Usd, UsdGeom, UsdPhysics, Vt

ARTICULATIONS = {
    'AUTOCLAVE': [
        dict(name='BayonetDoor', kind='revolute', axis='Z', lower=0.0, upper=90.0,
             size=(0.14, 1.35, 1.35), offset=(1.05, 0.0, 0.0), sweepMarginM=0.45),
        dict(name='CureTrolley', kind='prismatic', axis='X', lower=0.0, upper=1.80,
             size=(1.40, 0.90, 0.60), offset=(0.0, 0.0, -0.25), sweepMarginM=0.0),
    ],
    'CNC_TRIM': [
        dict(name='GantrySpindle', kind='prismatic', axis='X', lower=-0.55, upper=0.55,
             size=(0.35, 0.95, 0.55), offset=(0.0, 0.0, 0.15), sweepMarginM=0.0),
    ],
    'FORK_PRESS': [
        dict(name='HydraulicPlaten', kind='prismatic', axis='Z', lower=0.0, upper=0.35,
             size=(0.85, 0.70, 0.18), offset=(0.0, 0.0, 0.10), sweepMarginM=0.0),
    ],
    'FRAME_PRESS': [
        dict(name='HydraulicPlaten', kind='prismatic', axis='Z', lower=0.0, upper=0.35,
             size=(1.10, 0.80, 0.20), offset=(0.0, 0.0, 0.10), sweepMarginM=0.0),
    ],
    'PLY_CUTTER': [
        dict(name='CutterBridge', kind='prismatic', axis='X', lower=-0.75, upper=0.75,
             size=(0.24, 1.45, 0.35), offset=(0.0, 0.0, 0.20), sweepMarginM=0.0),
    ],
    'ROBOT_CELL': [
        dict(name='BaseTurret', kind='revolute', axis='Z', lower=-120.0, upper=120.0,
             size=(0.70, 0.32, 0.45), offset=(0.0, 0.0, 0.25), sweepMarginM=0.25),
    ],
}


def safe_prim(name):
    s = re.sub(r'[^A-Za-z0-9_]', '_', name)
    return ('_' + s) if s and s[0].isdigit() else s


def canonical_factory_inputs():
    """Load canonical 44x28m hall, 17 zones, and 41 machinery placements directly from VAOS modules."""
    script = """
    import {CANONICAL_FACILITY_PLAN, CANONICAL_HALL_M} from '../../apps/web/factory-twin-facility-canonical-44x28.mjs';
    import {INDUSTRIAL_LAYOUT, INDUSTRIAL_HALL} from '../../apps/web/factory-twin-industrial-layout.mjs';
    import {INDUSTRIAL_LIBRARY} from '../../apps/web/factory-twin-industrial-library.mjs';
    function assetBounds(asset) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of (asset?.parts || [])) {
        const [px = 0, py = 0, pz = 0] = p.p || [];
        let hx = 0.2, hy = 0.2, hz = 0.2;
        if (p.shape === 'box' && Array.isArray(p.size)) {
          [hx, hy, hz] = [p.size[0] / 2, p.size[1] / 2, p.size[2] / 2];
        } else if (p.shape === 'cylinder') {
          const r = Number(p.r ?? p.rTop ?? (Array.isArray(p.size) ? p.size[0] / 2 : 0.25));
          const h = Number(p.h ?? (Array.isArray(p.size) ? p.size[1] : 0.5));
          hx = r; hy = h / 2; hz = r;
        } else if (p.shape === 'sphere') {
          const r = Number(p.r ?? 0.2);
          hx = r; hy = r; hz = r;
        } else if (p.shape === 'torus') {
          const r = Number(p.r ?? 0.3) + Number(p.tube ?? 0.05);
          hx = r; hy = r; hz = r;
        }
        minX = Math.min(minX, px - hx); maxX = Math.max(maxX, px + hx);
        minY = Math.min(minY, py - hy); maxY = Math.max(maxY, py + hy);
        minZ = Math.min(minZ, pz - hz); maxZ = Math.max(maxZ, pz + hz);
      }
      if (!Number.isFinite(minX)) return [1.2, 1.5, 1.2];
      return [
        Math.max(0.2, +(maxX - minX).toFixed(4)),
        Math.max(0.2, +(maxY - minY).toFixed(4)),
        Math.max(0.2, +(maxZ - minZ).toFixed(4)),
      ];
    }
    const assets = INDUSTRIAL_LAYOUT.map(it => ({
      id: it.id,
      assetId: it.assetId,
      zoneId: it.zoneId,
      x: it.x,
      z: it.z,
      headingDeg: it.headingDeg ?? 0,
      size: assetBounds(INDUSTRIAL_LIBRARY.assets[it.assetId]),
    }));
    console.log(JSON.stringify({
      hall: CANONICAL_HALL_M,
      industrialHall: INDUSTRIAL_HALL,
      departments: CANONICAL_FACILITY_PLAN.departments.map(d => ({
        id: d.id, name: d.name, wing: d.wing, usableRect: d.usableRect
      })),
      assets,
    }));
    """
    raw = subprocess.check_output(
        ['node', '--input-type=module', '-e', script],
        cwd=Path(__file__).parent,
    )
    return json.loads(raw)


def obb_corners_2d(cx, cy, hx, hy, deg):
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    return [
        (cx + c * dx - s * dy, cy + s * dx + c * dy)
        for dx, dy in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy))
    ]


def obb_overlap_depth_2d(corners_a, corners_b):
    """Exact 2D Separating Axis Theorem overlap depth (>0 means penetration, <=0 means separated)."""
    min_overlap = float('inf')
    for poly in (corners_a, corners_b):
        for i in range(4):
            x1, y1 = poly[i]
            x2, y2 = poly[(i + 1) % 4]
            ex, ey = x2 - x1, y2 - y1
            length = math.hypot(ex, ey)
            if length < 1e-9:
                continue
            nx, ny = -ey / length, ex / length
            proj_a = [px * nx + py * ny for px, py in corners_a]
            proj_b = [px * nx + py * ny for px, py in corners_b]
            overlap = min(max(proj_a), max(proj_b)) - max(min(proj_a), min(proj_b))
            if overlap <= 1e-6:
                return overlap
            min_overlap = min(min_overlap, overlap)
    return min_overlap


def build_factory_usd(output_dir: Path):
    data = canonical_factory_inputs()
    hall = data['hall']
    assets = data['assets']
    departments = data['departments']

    if len(assets) != 41:
        raise ValueError(f'Expected 41 canonical assets, got {len(assets)}')
    if len({a['id'] for a in assets}) != len(assets):
        raise ValueError('Duplicate asset ID in canonical layout')

    output_dir.mkdir(parents=True, exist_ok=True)
    usdc_path = output_dir / 'factory_44x28.usdc'
    if usdc_path.exists():
        usdc_path.unlink()

    stage = Usd.Stage.CreateNew(str(usdc_path))
    UsdGeom.SetStageMetersPerUnit(stage, 1.0)
    UsdGeom.SetStageUpAxis(stage, UsdGeom.Tokens.z)

    root = UsdGeom.Xform.Define(stage, '/Factory')
    stage.SetDefaultPrim(root.GetPrim())
    root.GetPrim().SetCustomDataByKey('simulated', True)
    root.GetPrim().SetCustomDataByKey('productionAuthorized', False)
    root.GetPrim().SetCustomDataByKey('physicalFactoryVerified', False)
    root.GetPrim().SetCustomDataByKey('surveyCertified', False)

    # 1. Canonical 44x28x4.2m Hall floor
    hall_x = float(hall['lengthM'])
    hall_y = float(hall['widthM'])
    hall_z = float(hall['clearHeightM'])
    floor = UsdGeom.Cube.Define(stage, '/Factory/HallFloor')
    floor.CreateSizeAttr(1.0)
    floor.AddTranslateOp().Set(Gf.Vec3d(0.0, 0.0, -0.05))
    floor.AddScaleOp().Set(Gf.Vec3f(hall_x, hall_y, 0.10))
    UsdPhysics.CollisionAPI.Apply(floor.GetPrim())

    # 2. 17 Canonical Department Zones
    UsdGeom.Scope.Define(stage, '/Factory/Zones')
    for dept in departments:
        r = dept['usableRect']
        zprim = UsdGeom.Xform.Define(stage, f"/Factory/Zones/{safe_prim(dept['id'])}").GetPrim()
        zprim.SetCustomDataByKey('zoneId', dept['id'])
        zprim.SetCustomDataByKey('name', dept['name'])
        zprim.SetCustomDataByKey('wing', dept['wing'])
        zprim.SetCustomDataByKey('rectMetres', Vt.DoubleArray([r['xMinM'], r['xMaxM'], r['zMinM'], r['zMaxM']]))

    # 3. 41 Canonical Machines + Machine-Specific Articulations
    UsdGeom.Scope.Define(stage, '/Factory/Equipment')
    joints_meta = []
    things = []

    for a in assets:
        w, h, d = a['size']
        cx = float(a['x'])
        cy = float(-a['z'])  # Babylon +Z -> OpenUSD Z-up -Y right-handed mapping
        cz = h / 2.0
        yaw_deg = float(a['headingDeg'])

        prim_path = f"/Factory/Equipment/{safe_prim(a['id'])}"
        xf = UsdGeom.Xform.Define(stage, prim_path)
        xf.AddTranslateOp().Set(Gf.Vec3d(cx, cy, cz))
        xf.AddRotateZOp().Set(yaw_deg)

        body = UsdGeom.Cube.Define(stage, f'{prim_path}/Chassis')
        body.CreateSizeAttr(1.0)
        body.AddScaleOp().Set(Gf.Vec3f(w, d, h))
        UsdPhysics.CollisionAPI.Apply(body.GetPrim())

        thing_id = f"vaos.scenario:{a['id']}"
        prim = xf.GetPrim()
        prim.SetCustomDataByKey('thingId', thing_id)
        prim.SetCustomDataByKey('assetId', a['assetId'])
        prim.SetCustomDataByKey('zoneId', a['zoneId'])
        prim.SetCustomDataByKey('footprintMetres', Vt.DoubleArray([w, d, h]))
        prim.SetCustomDataByKey('headingDeg', yaw_deg)

        asset_joints = []
        for jspec in ARTICULATIONS.get(a['assetId'], []):
            part_path = f"{prim_path}/{jspec['name']}"
            part = UsdGeom.Cube.Define(stage, part_path)
            part.CreateSizeAttr(1.0)
            ox, oy, oz = jspec['offset']
            sx, sy, sz = jspec['size']
            part.AddTranslateOp().Set(Gf.Vec3d(ox, oy, oz))
            part.AddScaleOp().Set(Gf.Vec3f(sx, sy, sz))
            UsdPhysics.CollisionAPI.Apply(part.GetPrim())
            UsdPhysics.RigidBodyAPI.Apply(part.GetPrim())

            joint_path = f"{prim_path}/{jspec['name']}Joint"
            if jspec['kind'] == 'prismatic':
                joint = UsdPhysics.PrismaticJoint.Define(stage, joint_path)
            else:
                joint = UsdPhysics.RevoluteJoint.Define(stage, joint_path)
            joint.CreateBody0Rel().SetTargets([f'{prim_path}/Chassis'])
            joint.CreateBody1Rel().SetTargets([part_path])
            joint.CreateAxisAttr(jspec['axis'])
            joint.CreateLowerLimitAttr(float(jspec['lower']))
            joint.CreateUpperLimitAttr(float(jspec['upper']))
            joint.CreateLocalPos0Attr(Gf.Vec3f(ox, oy, oz))

            jinfo = dict(
                machineId=a['id'],
                assetId=a['assetId'],
                jointPath=joint_path,
                partName=jspec['name'],
                kind=jspec['kind'],
                axis=jspec['axis'],
                lower=jspec['lower'],
                upper=jspec['upper'],
                offset=list(jspec['offset']),
                size=list(jspec['size']),
                sweepMarginM=jspec['sweepMarginM'],
            )
            joints_meta.append(jinfo)
            asset_joints.append(jinfo['partName'])

        things.append(dict(
            thingId=thing_id,
            attributes=dict(
                source='canonical_44x28_layout',
                assetId=a['assetId'],
                zoneId=a['zoneId'],
                productionAuthorized=False,
                physicalFactoryVerified=False,
            ),
            features=dict(
                spatial=dict(properties=dict(
                    xMetres=cx, yMetres=cy, zMetres=cz,
                    headingDeg=yaw_deg, sizeMetres=[w, d, h],
                    articulatedJoints=asset_joints,
                ))
            ),
        ))

    stage.GetRootLayer().Save()

    # 4. Independent reload verification + static OBB & swept articulation collision checks
    reloaded = Usd.Stage.Open(str(usdc_path), load=Usd.Stage.LoadAll)
    reloaded.Reload()
    if UsdGeom.GetStageMetersPerUnit(reloaded) != 1.0:
        raise AssertionError('Reloaded stage metresPerUnit mismatch')
    if UsdGeom.GetStageUpAxis(reloaded) != UsdGeom.Tokens.z:
        raise AssertionError('Reloaded stage upAxis mismatch')

    obbs = []
    boundary_findings = []
    for a in assets:
        prim_path = f"/Factory/Equipment/{safe_prim(a['id'])}"
        p = reloaded.GetPrimAtPath(prim_path)
        if not p.IsValid() or p.GetCustomDataByKey('thingId') != f"vaos.scenario:{a['id']}":
            raise AssertionError(f'Reloaded prim/thingId mismatch for {a["id"]}')
        w, h, d = a['size']
        cx, cy = float(a['x']), float(-a['z'])
        corners = obb_corners_2d(cx, cy, w / 2.0, d / 2.0, float(a['headingDeg']))
        obbs.append((a['id'], corners, 0.0, h))
        xs = [pt[0] for pt in corners]
        ys = [pt[1] for pt in corners]
        if min(xs) < -hall_x / 2.0 or max(xs) > hall_x / 2.0 or min(ys) < -hall_y / 2.0 or max(ys) > hall_y / 2.0 or h > hall_z:
            boundary_findings.append(dict(id=a['id'], minX=round(min(xs), 3), maxX=round(max(xs), 3),
                                          minY=round(min(ys), 3), maxY=round(max(ys), 3), heightM=round(h, 3)))

    static_overlaps = []
    for i in range(len(obbs)):
        id_a, ca, zmin_a, zmax_a = obbs[i]
        for j in range(i + 1, len(obbs)):
            id_b, cb, zmin_b, zmax_b = obbs[j]
            if zmax_a <= zmin_b or zmax_b <= zmin_a:
                continue
            depth = obb_overlap_depth_2d(ca, cb)
            if depth > 0.005:  # >5 mm penetration
                static_overlaps.append(dict(pair=[id_a, id_b], penetrationMm=round(depth * 1000.0, 2)))

    # Verify every articulated joint survived reload + check swept kinematic bounds vs hall envelope
    swept_findings = []
    for j in joints_meta:
        jp = reloaded.GetPrimAtPath(j['jointPath'])
        if not jp.IsValid():
            raise AssertionError(f"Reloaded joint missing: {j['jointPath']}")
        joint_obj = UsdPhysics.PrismaticJoint(jp) if j['kind'] == 'prismatic' else UsdPhysics.RevoluteJoint(jp)
        lo = float(joint_obj.GetLowerLimitAttr().Get())
        hi = float(joint_obj.GetUpperLimitAttr().Get())
        if abs(lo - j['lower']) > 1e-4 or abs(hi - j['upper']) > 1e-4:
            raise AssertionError(f"Joint limit drift on {j['jointPath']}")

        parent = next(a for a in assets if a['id'] == j['machineId'])
        px, py = float(parent['x']), float(-parent['z'])
        ph = float(parent['size'][1])
        yaw = math.radians(float(parent['headingDeg']))
        c_y, s_y = math.cos(yaw), math.sin(yaw)

        out_of_hall = False
        for k in range(21):
            val = lo + (hi - lo) * (k / 20.0)
            lx, ly, lz = j['offset']
            sx, sy, sz = j['size']
            if j['kind'] == 'prismatic':
                if j['axis'] == 'X': lx += val
                elif j['axis'] == 'Y': ly += val
                elif j['axis'] == 'Z': lz += val
            wx = px + c_y * lx - s_y * ly
            wy = py + s_y * lx + c_y * ly
            wz_top = (ph / 2.0) + lz + (sz / 2.0)
            margin = max(sx, sy) / 2.0 + j['sweepMarginM']
            if abs(wx) + margin > hall_x / 2.0 or abs(wy) + margin > hall_y / 2.0 or wz_top > hall_z:
                out_of_hall = True
                break
        if out_of_hall:
            swept_findings.append(dict(jointPath=j['jointPath'], machineId=j['machineId'], reason='EXCEEDS_HALL_ENVELOPE'))

    usdc_bytes = usdc_path.read_bytes()
    receipt = dict(
        stageFile=usdc_path.name,
        stageBytes=len(usdc_bytes),
        stageSha256=hashlib.sha256(usdc_bytes).hexdigest(),
        hallMetres=dict(lengthM=hall_x, widthM=hall_y, clearHeightM=hall_z),
        zonesCount=len(departments),
        equipmentCount=len(assets),
        articulatedJointsCount=len(joints_meta),
        staticPairsChecked=len(obbs) * (len(obbs) - 1) // 2,
        staticOverlapCount=len(static_overlaps),
        staticOverlaps=static_overlaps,
        hallBoundaryFindingCount=len(boundary_findings),
        hallBoundaryFindings=boundary_findings,
        sweptArticulationFindingCount=len(swept_findings),
        sweptArticulationFindings=swept_findings,
        reloadVerified=True,
        simulated=True,
        productionAuthorized=False,
        physicalFactoryVerified=False,
        surveyCertified=False,
    )

    (output_dir / 'factory_things.json').write_text(json.dumps(things, indent=2), encoding='utf-8')
    (output_dir / 'factory_usd_receipt.json').write_text(json.dumps(receipt, indent=2), encoding='utf-8')
    print(json.dumps(receipt, indent=2))
    return receipt


if __name__ == '__main__':
    out = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path('factory-usd-out').resolve()
    build_factory_usd(out)
