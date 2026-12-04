"""
Bounded functional test: local Blender Python scripting.
Builds a RECONSTRUCTED parametric CNC-trim-centre subassembly (NOT OEM CAD,
NOT certified engineering geometry, NOT a placeholder cube). Produces a real
.blend master, a real .glb runtime asset, and a real rendered PNG.
No external network assets. Honest provenance embedded as object custom props.
"""
import bpy, math, json, os, sys

OUT_DIR = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp"
os.makedirs(OUT_DIR, exist_ok=True)
BLEND_PATH = os.path.join(OUT_DIR, "vaos_cnc_trim_reconstructed.blend")
GLB_PATH = os.path.join(OUT_DIR, "vaos_cnc_trim_reconstructed.glb")
PNG_PATH = os.path.join(OUT_DIR, "vaos_cnc_trim_reconstructed.png")
META_PATH = os.path.join(OUT_DIR, "vaos_cnc_trim_reconstructed.provenance.json")

# --- clean scene ---
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

def mat(name, color, metallic=0.0, roughness=0.5, emission=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 2.0
    return m

STEEL = mat("steel_cast", (0.55, 0.57, 0.60), metallic=0.9, roughness=0.35)
DARK = mat("painted_cast_dark", (0.10, 0.11, 0.12), metallic=0.2, roughness=0.55)
GUARD = mat("safety_yellow", (0.95, 0.75, 0.05), metallic=0.0, roughness=0.45)
ACCENT = mat("panel_blue", (0.05, 0.18, 0.45), metallic=0.3, roughness=0.4)
GLOW = mat("hmi_green", (0.05, 0.6, 0.2), emission=(0.05, 0.8, 0.25))

def add_box(name, size, loc, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    return o

def add_cyl(name, radius, depth, loc, material, rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material)
    return o

root = bpy.data.objects.new("VAOS_CNC_TRIM_CENTRE_RECONSTRUCTED", None)
bpy.context.collection.objects.link(root)

def child(o, parent):
    o.parent = parent
    return o

parts = []
# machine base + cabinet
parts.append(child(add_box("base_frame", (2.2, 1.6, 0.30), (0, 0, 0.15), DARK), root))
parts.append(child(add_box("cabinet", (1.0, 0.5, 1.2), (-1.05, 0.55, 0.60), DARK), root))
parts.append(child(add_box("worktable", (1.6, 1.0, 0.08), (0.1, 0.0, 0.42), STEEL), root))
parts.append(child(add_box("table_t_slot_1", (1.5, 0.04, 0.02), (0.1, 0.35, 0.47), DARK), root))
parts.append(child(add_box("table_t_slot_2", (1.5, 0.04, 0.02), (0.1, -0.35, 0.47), DARK), root))
# column + spindle head
parts.append(child(add_box("column", (0.35, 0.5, 1.4), (1.0, -0.45, 0.85), DARK), root))
parts.append(child(add_box("head_saddle", (0.45, 0.45, 0.30), (0.45, -0.45, 1.20), STEEL), root))
parts.append(child(add_cyl("spindle_motor", 0.12, 0.35, (0.45, -0.45, 1.05), STEEL), root))
parts.append(child(add_cyl("spindle", 0.05, 0.45, (0.45, -0.45, 0.78), STEEL, verts=32), root))
parts.append(child(add_cyl("tool_holder", 0.035, 0.18, (0.45, -0.45, 0.52), STEEL, verts=24), root))
parts.append(child(add_cyl("cutter", 0.02, 0.10, (0.45, -0.45, 0.42), mat("carbide", (0.2, 0.2, 0.22), metallic=1.0, roughness=0.2), verts=16), root))
# guarding (yellow enclosure panels) - not a single cube placeholder; discrete panels
parts.append(child(add_box("guard_left", (0.02, 1.2, 0.9), (-0.75, 0.0, 0.95), GUARD), root))
parts.append(child(add_box("guard_right", (0.02, 1.2, 0.9), (1.45, 0.0, 0.95), GUARD), root))
parts.append(child(add_box("guard_front", (2.2, 0.02, 0.9), (0.35, 0.62, 0.95), GUARD), root))
# control panel + HMI
parts.append(child(add_box("control_cabinet", (0.35, 0.30, 0.7), (1.55, 0.55, 0.85), ACCENT), root))
parts.append(child(add_box("hmi_screen", (0.18, 0.02, 0.12), (1.55, 0.39, 1.05), GLOW), root))
# coolant piping (tubes)
bpy.ops.mesh.primitive_cylinder_add(radius=0.015, depth=0.9, location=(1.25, -0.45, 0.95), rotation=(0, 0, 0), vertices=16)
p1 = bpy.context.active_object; p1.name = "coolant_line"; p1.data.materials.append(mat("hose_blue", (0.05, 0.2, 0.6), roughness=0.6)); child(p1, root); parts.append(p1)
# enclosure dust extraction port
parts.append(child(add_cyl("dust_extraction_port", 0.06, 0.12, (0.45, 0.0, 1.35), DARK), root))

# honest provenance
meta = {
    "asset_id": "VAOS-CNC-TRIM-RECONSTRUCTED-001",
    "asset_type": "five_axis_cnc_trimming_centre_subassembly",
    "provenance": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "certified_engineering_cad": False,
    "oem_source": None,
    "dimensions_basis": "parametric modelling proportions only; NO fabricated OEM dimensions claimed",
    "license": "generated-in-session; no third-party assets; no external textures",
    "units": "meters",
    "not_for": ["FEA", "machining", "certification", "production release", "proprietary VYNDI CAD"],
    "blender_version": bpy.app.version_string,
    "part_count": len(parts),
}
root["vaos_provenance"] = json.dumps(meta)
for p in parts:
    p["vaos_reconstructed"] = True

# camera + light
bpy.ops.object.light_add(type="AREA", location=(3.0, -3.0, 4.0))
bpy.context.active_object.data.energy = 2500
bpy.context.active_object.data.size = 4.0
bpy.ops.object.light_add(type="AREA", location=(-3.0, 3.0, 3.0))
bpy.context.active_object.data.energy = 1200
bpy.ops.object.camera_add(location=(3.2, -3.2, 2.4), rotation=(math.radians(62), 0, math.radians(45)))
bpy.context.scene.camera = bpy.context.active_object
bpy.context.scene.render.resolution_x = 1280
bpy.context.scene.render.resolution_y = 960
try:
    bpy.context.scene.render.engine = "BLENDER_EEVEE"
except Exception:
    bpy.context.scene.render.engine = "BLENDER_WORKBENCH"
bpy.context.scene.render.filepath = PNG_PATH

# floor
add_box("floor", (12, 12, 0.02), (0, 0, -0.01), mat("concrete", (0.45, 0.45, 0.45), roughness=0.9))

# save master
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

# export GLB (real binary glTF)
bpy.ops.export_scene.gltf(filepath=GLB_PATH, export_format="GLB", export_yup=True, use_selection=False)

# render real PNG
bpy.ops.render.render(write_still=True)

# write provenance + verification stats
stats = {
    "blend": BLEND_PATH, "glb": GLB_PATH, "png": PNG_PATH,
    "part_count": len(parts),
    "glb_bytes": os.path.getsize(GLB_PATH) if os.path.exists(GLB_PATH) else 0,
    "png_bytes": os.path.getsize(PNG_PATH) if os.path.exists(PNG_PATH) else 0,
    "blend_bytes": os.path.getsize(BLEND_PATH) if os.path.exists(BLEND_PATH) else 0,
    "objects": len(bpy.data.objects),
    "meta": meta,
}
with open(META_PATH, "w") as f:
    json.dump(stats, f, indent=2)
print("VAOS_BLENDER_TEST_DONE " + json.dumps(stats))
