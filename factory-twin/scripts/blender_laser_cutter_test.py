"""Order 08E P2: reconstructed prepreg laser cutter (scenario asset).
Direct Blender Python. Gantry carriage animated along X (frames 1-96 loop).
RECONSTRUCTED_VISUAL_NOT_OEM_CAD. Exports GLB + provenance JSON.
"""
import bpy, math, os, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB = os.path.join(ROOT, "assets", "vaos_laser_cutter_reconstructed.glb")
OUT_PROV = os.path.join(ROOT, "assets", "vaos_laser_cutter_reconstructed.provenance.json")

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic, roughness):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m

steel = mat("VAOS_Steel", (0.62, 0.66, 0.70), 0.9, 0.35)
dark = mat("VAOS_Dark_Steel", (0.16, 0.18, 0.20), 0.8, 0.45)
amber = mat("VAOS_Safety_Amber", (0.85, 0.55, 0.08), 0.2, 0.5)
glass = mat("VAOS_Viewport", (0.10, 0.16, 0.20), 0.1, 0.15)

def box(name, loc, dims, material):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    return o

# Bed frame: top plate + side rails + legs (overall 3.0 x 1.6 m, bed height 0.85)
box("CutBed", (0, 0, 0.80), (3.0, 1.6, 0.08), dark)
for sx in (-1, 1):
    box("BedRail", (sx * 1.42, 0, 0.45), (0.08, 1.5, 0.85), steel)
    for sy in (-1, 1):
        box("Leg", (sx * 1.42, sy * 0.68, 0.40), (0.08, 0.08, 0.80), steel)
# Slat bed lines
for i in range(7):
    box("Slat", (-1.2 + i * 0.4, 0, 0.855), (0.03, 1.5, 0.02), steel)
# Gantry: beam across Y at x animated; carriage + head parented to an empty mover
mover = bpy.data.objects.new("GantryMover", None)
mover.location = (-1.3, 0, 1.25)
bpy.context.scene.collection.objects.link(mover)
gantry = box("GantryBeam", (-1.3, 0, 1.25), (0.12, 1.72, 0.18), amber)
gantry.parent = mover; gantry.matrix_parent_inverse = mover.matrix_world.inverted()
carriage = box("Carriage", (-1.3, -0.3, 1.08), (0.22, 0.26, 0.30), dark)
carriage.parent = mover; carriage.matrix_parent_inverse = mover.matrix_world.inverted()
bpy.ops.mesh.primitive_cone_add(radius1=0.035, radius2=0.012, depth=0.22, location=(-1.3, -0.3, 0.82))
head = bpy.context.active_object; head.name = "LaserHead"; head.data.materials.append(steel)
head.parent = mover; head.matrix_parent_inverse = mover.matrix_world.inverted()
# Side enclosure panels (translucent-look dark glass) + top rail
for sgn in (-1, 1):
    panel = box("SidePanel", (0, sgn * 0.82, 1.25), (3.0, 0.03, 0.85), glass)
box("TopRail", (0, 0, 1.72), (3.0, 1.66, 0.05), dark)
# Control cabinet
box("ControlCabinet", (1.65, 0.5, 0.75), (0.4, 0.5, 1.5), amber)

# Animation: gantry mover sweeps X -1.3 -> +1.3 -> back over 96 frames
bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, 96
mover.location.x = -1.3; mover.keyframe_insert("location", frame=1)
mover.location.x = 1.3; mover.keyframe_insert("location", frame=48)
mover.location.x = -1.3; mover.keyframe_insert("location", frame=96)
mover.location.x = -1.3

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_animations=True,
                          export_animation_mode="ACTIONS", export_apply=True)
blob = open(OUT_GLB, "rb").read()
prov = {
    "asset": "vaos-laser-cutter-reconstructed",
    "classification": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "glb": "factory-twin/assets/vaos_laser_cutter_reconstructed.glb",
    "glb_bytes": len(blob),
    "glb_sha256": hashlib.sha256(blob).hexdigest(),
    "mesh_objects": sorted(o.name for o in meshes),
    "animation_clip": "GANTRY_SWEEP (GantryMover location X, frames 1-96 loop)",
    "scenario": True,
    "certified": False,
    "note": "Scenario reconstruction (3.0x1.6 m bed); not OEM geometry, not for FEA/machining/certification.",
}
with open(OUT_PROV, "w") as f:
    json.dump(prov, f, indent=2)
print("LASER_EXPORTED", OUT_GLB, len(blob), prov["glb_sha256"])
