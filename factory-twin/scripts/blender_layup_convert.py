"""Order 08D P3: layup-table GLB from FreeCAD dimensional source.

FreeCAD (cli-anything-freecad) is the dimensional source of truth:
vaos_layup_table.freecad-cli.json holds exact mm params + materials.
Its headless gltf preset produced no file and its OBJ export merged
all parts into one mesh, so Blender rebuilds identical per-part boxes
from the project params (mm->m, min-corner placement semantics as
verified against the FreeCAD OBJ bbox) and exports GLB. The OBJ and
its hash are retained as intermediate evidence.
RECONSTRUCTED_NOT_OEM scenario asset.
"""
import bpy, os, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJ = os.path.join(ROOT, "assets", "vaos_layup_table.freecad-cli.json")
OBJ = os.path.join(ROOT, "assets", "vaos_layup_table_reconstructed.obj")
GLB = os.path.join(ROOT, "assets", "vaos_layup_table_reconstructed.glb")
PROV = os.path.join(ROOT, "assets", "vaos_layup_table_reconstructed.provenance.json")

project = json.load(open(PROJ, encoding="utf-8"))
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic, roughness):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color[:3], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m

mats_by_id = {}
for entry in project.get("materials", []):
    mats_by_id[entry["id"]] = mat(
        "VAOS_" + entry["name"], entry.get("color", [0.7, 0.7, 0.7]),
        entry.get("metallic", 0.5), entry.get("roughness", 0.4))

meshes = []
for part in project["parts"]:
    p = part["params"]
    pos = part["placement"]["position"]
    size = (p["length"], p["width"], p["height"])
    center = tuple((pos[i] + size[i] / 2) * 0.001 for i in range(3))
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center)
    o = bpy.context.active_object
    o.name = part["name"]
    o.scale = (size[0] * 0.001, size[1] * 0.001, size[2] * 0.001)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mid = part.get("material_index")
    if mid is not None and mid in mats_by_id:
        o.data.materials.append(mats_by_id[mid])
    meshes.append(o)

bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", export_apply=True)
blob = open(GLB, "rb").read()
obj_blob = open(OBJ, "rb").read() if os.path.exists(OBJ) else b""
import mathutils
mins = [1e9, 1e9, 1e9]; maxs = [-1e9, -1e9, -1e9]
for o in meshes:
    for c in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(c)
        for i in range(3):
            mins[i] = min(mins[i], w[i]); maxs[i] = max(maxs[i], w[i])
prov = {
    "asset": "vaos-layup-table-reconstructed",
    "classification": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "source": "FreeCAD 26.3 via cli-anything-freecad (vaos_layup_table.freecad-cli.json, mm params are dimensional source); Blender per-part rebuild + GLB export (harness gltf preset no-file; OBJ merged parts)",
    "obj_sha256": hashlib.sha256(obj_blob).hexdigest() if obj_blob else None,
    "glb": "factory-twin/assets/vaos_layup_table_reconstructed.glb",
    "glb_bytes": len(blob),
    "glb_sha256": hashlib.sha256(blob).hexdigest(),
    "world_bbox_m": {"min": [round(v, 4) for v in mins], "max": [round(v, 4) for v in maxs],
                     "size": [round(maxs[i] - mins[i], 4) for i in range(3)]},
    "mesh_objects": sorted(o.name for o in meshes),
    "scenario": True,
    "certified": False,
    "note": "Dimensionally controlled FreeCAD source (2400x1200x900 mm table); per-part GLB via Blender conversion. Not OEM geometry.",
}
with open(PROV, "w") as f:
    json.dump(prov, f, indent=2)
print("LAYUP_EXPORTED", GLB, len(blob), prov["glb_sha256"], prov["world_bbox_m"]["size"], len(meshes))
