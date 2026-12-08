"""Order 08B machinery slice: reconstructed autoclave (scenario asset).

Direct Blender Python (CLI-Anything Blender harness has no GLB export).
RECONSTRUCTED_VISUAL_NOT_OEM_CAD scenario geometry: horizontal vessel,
hinged door with a real animation clip, rails, saddles, cabinet.
Exports GLB + provenance JSON. Not certified machinery.
"""
import bpy, math, os, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB = os.path.join(ROOT, "assets", "vaos_autoclave_reconstructed.glb")
OUT_PROV = os.path.join(ROOT, "assets", "vaos_autoclave_reconstructed.provenance.json")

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
glass = mat("VAOS_Viewport", (0.05, 0.10, 0.14), 0.1, 0.12)

def add_mesh(obj, material, name):
    obj.name = name
    if material:
        obj.data.materials.append(material)
    return obj

# Vessel body: horizontal cylinder along X (rotate Z->X)
bpy.ops.mesh.primitive_cylinder_add(radius=1.1, depth=5.0, location=(0, 0, 1.6), rotation=(0, math.radians(90), 0), vertices=36)
vessel = add_mesh(bpy.context.active_object, steel, "VesselBody")
# Rear cap: squashed sphere
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.1, location=(-2.5, 0, 1.6), segments=24, ring_count=16)
cap = add_mesh(bpy.context.active_object, steel, "RearCap"); cap.scale = (0.45, 1.0, 1.0)
# Front ring flange
bpy.ops.mesh.primitive_cylinder_add(radius=1.18, depth=0.18, location=(2.5, 0, 1.6), rotation=(0, math.radians(90), 0), vertices=36)
flange = add_mesh(bpy.context.active_object, dark, "FrontFlange")
# Hinge assembly: empty at door edge (x=2.6, y=-1.05), door parented to it
hinge = bpy.data.objects.new("DoorHinge", None)
hinge.location = (2.6, -1.05, 1.6)
bpy.context.scene.collection.objects.link(hinge)
bpy.ops.mesh.primitive_cylinder_add(radius=1.08, depth=0.16, location=(2.62, 0, 1.6), rotation=(0, math.radians(90), 0), vertices=36)
door = add_mesh(bpy.context.active_object, steel, "Door")
door.parent = hinge
door.matrix_parent_inverse = hinge.matrix_world.inverted()
# Door details parented to door
bpy.ops.mesh.primitive_torus_add(major_radius=0.42, minor_radius=0.05, location=(2.72, 0, 1.6), rotation=(0, math.radians(90), 0))
wheel = add_mesh(bpy.context.active_object, amber, "DoorWheel"); wheel.parent = door; wheel.matrix_parent_inverse = door.matrix_world.inverted()
bpy.ops.mesh.primitive_cylinder_add(radius=0.16, depth=0.08, location=(2.72, 0, 1.6), rotation=(0, math.radians(90), 0))
port = add_mesh(bpy.context.active_object, glass, "Viewport"); port.parent = door; port.matrix_parent_inverse = door.matrix_world.inverted()

# Saddles + rails + cabinet + pipe
for i, x in enumerate((-1.6, 1.6)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0, 0.45))
    s = add_mesh(bpy.context.active_object, dark, f"Saddle{i+1}"); s.scale = (0.5, 1.5, 0.9)
for sgn in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.55 * sgn, 0.98))
    r = add_mesh(bpy.context.active_object, dark, "Rail"); r.scale = (3.4, 0.08, 0.06)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(2.2, 1.45, 0.8))
cab = add_mesh(bpy.context.active_object, amber, "ControlCabinet"); cab.scale = (0.5, 0.35, 1.6)
bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=2.2, location=(-1.2, 1.0, 2.9))
pipe = add_mesh(bpy.context.active_object, steel, "VentPipe")

# Animation: door swing about hinge Z (vertical hinge axis) 0 -> -65 deg, frames 1..48
bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, 48
hinge.rotation_euler.z = 0.0; hinge.keyframe_insert("rotation_euler", frame=1)
hinge.rotation_euler.z = math.radians(-65); hinge.keyframe_insert("rotation_euler", frame=48)
hinge.rotation_euler.z = 0.0

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_animations=True,
                          export_animation_mode="ACTIONS", export_apply=True)
blob = open(OUT_GLB, "rb").read()
prov = {
    "asset": "vaos-autoclave-reconstructed",
    "classification": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "glb": "factory-twin/assets/vaos_autoclave_reconstructed.glb",
    "glb_bytes": len(blob),
    "glb_sha256": hashlib.sha256(blob).hexdigest(),
    "mesh_objects": sorted(o.name for o in meshes),
    "animation_clip": "DOOR_SWING (via DoorHinge empty, frames 1-48)",
    "scenario": True,
    "certified": False,
    "note": "Scenario reconstruction for twin visualisation; not OEM geometry, not for FEA/machining/certification.",
}
with open(OUT_PROV, "w") as f:
    json.dump(prov, f, indent=2)
print("AUTOCLAVE_EXPORTED", OUT_GLB, len(blob), prov["glb_sha256"])
