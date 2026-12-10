"""Order 08E P2: reconstructed paint booth (scenario asset).
Direct Blender Python. Hinged front door animated; extraction duct.
RECONSTRUCTED_VISUAL_NOT_OEM_CAD. Exports GLB + provenance JSON.
"""
import bpy, math, os, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB = os.path.join(ROOT, "assets", "vaos_paint_booth_reconstructed.glb")
OUT_PROV = os.path.join(ROOT, "assets", "vaos_paint_booth_reconstructed.provenance.json")

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic, roughness):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m

panel_mat = mat("VAOS_BoothPanel", (0.78, 0.80, 0.82), 0.4, 0.5)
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

# Booth shell 4.0 (x) x 3.0 (y) x 2.8 (z): floor, roof, back, sides
box("BoothFloor", (0, 0, 0.06), (4.0, 3.0, 0.12), dark)
box("BoothRoof", (0, 0, 2.78), (4.0, 3.0, 0.10), panel_mat)
box("BackWall", (-1.95, 0, 1.40), (0.08, 3.0, 2.7), panel_mat)
for sgn in (-1, 1):
    box("SideWall", (0, sgn * 1.46, 1.40), (4.0, 0.08, 2.7), panel_mat)
# Roof filter boxes + extraction duct
for i, x in enumerate((-1.2, 0.0, 1.2)):
    box(f"FilterBox{i+1}", (x, 0, 2.95), (0.9, 1.4, 0.25), dark)
bpy.ops.mesh.primitive_cylinder_add(radius=0.28, depth=1.1, location=(-1.2, 0, 3.55))
duct = bpy.context.active_object; duct.name = "ExtractionDuct"; duct.data.materials.append(dark)
# Front pillars + lintel (opening at +x face)
for sgn in (-1, 1):
    box("FrontPillar", (1.96, sgn * 1.42, 1.40), (0.10, 0.14, 2.7), amber)
box("Lintel", (1.96, 0, 2.62), (0.10, 2.9, 0.30), amber)
# Hinged door (half width) on hinge empty at (1.96,-0.75,1.35)
hinge = bpy.data.objects.new("DoorHinge", None)
hinge.location = (1.96, -0.75, 1.35)
bpy.context.scene.collection.objects.link(hinge)
door = box("BoothDoor", (1.96, 0, 1.35), (0.05, 1.5, 2.3), panel_mat)
door.parent = hinge; door.matrix_parent_inverse = hinge.matrix_world.inverted()
win = box("DoorWindow", (1.99, 0, 1.75), (0.02, 0.9, 0.9), glass)
win.parent = hinge; win.matrix_parent_inverse = hinge.matrix_world.inverted()
# Spray gun stand inside
bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=1.1, location=(0.6, -0.9, 0.65))
gun = bpy.context.active_object; gun.name = "SprayGunStand"; gun.data.materials.append(amber)
bpy.ops.mesh.primitive_cone_add(radius1=0.05, radius2=0.015, depth=0.22, location=(0.6, -0.9, 1.28))
nozzle = bpy.context.active_object; nozzle.name = "SprayNozzle"; nozzle.data.materials.append(dark)

bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, 72
hinge.rotation_euler.z = 0.0; hinge.keyframe_insert("rotation_euler", frame=1)
hinge.rotation_euler.z = math.radians(55); hinge.keyframe_insert("rotation_euler", frame=36)
hinge.rotation_euler.z = 0.0; hinge.keyframe_insert("rotation_euler", frame=72)
hinge.rotation_euler.z = 0.0

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_animations=True,
                          export_animation_mode="ACTIONS", export_apply=True)
blob = open(OUT_GLB, "rb").read()
prov = {
    "asset": "vaos-paint-booth-reconstructed",
    "classification": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "glb": "factory-twin/assets/vaos_paint_booth_reconstructed.glb",
    "glb_bytes": len(blob),
    "glb_sha256": hashlib.sha256(blob).hexdigest(),
    "mesh_objects": sorted(o.name for o in meshes),
    "animation_clip": "BOOTH_DOOR_SWING (DoorHinge, frames 1-72)",
    "scenario": True,
    "certified": False,
    "note": "Scenario reconstruction (4.0x3.0x2.8 m booth); not OEM geometry, not for FEA/machining/certification or coating-process validation.",
}
with open(OUT_PROV, "w") as f:
    json.dump(prov, f, indent=2)
print("BOOTH_EXPORTED", OUT_GLB, len(blob), prov["glb_sha256"])
