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
    bevel = o.modifiers.new("Rolled edges", "BEVEL")
    bevel.width = min(size) * 0.14
    bevel.segments = 3
    o.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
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
# Generic enclosure and console based on public vertical machining centre references.
PANEL = mat("powder_coated_enclosure", (0.68, 0.73, 0.77), roughness=0.31)
for name, size, location, material in [
    ("left_panel", (.07, 1.45, 1.42), (-.97, -.11, 1.03), PANEL),
    ("right_panel", (.07, 1.45, 1.42), (1.19, -.11, 1.03), PANEL),
    ("rear_wall", (2.1, .06, 1.42), (.11, -.82, 1.03), PANEL),
    ("roof_and_header", (2.23, 1.49, .12), (.11, -.11, 1.78), PANEL),
    ("chip_tray", (2.13, .12, .23), (.11, .64, .42), DARK),
    ("left_door_jamb", (.11, .09, 1.35), (-.9, .64, 1.06), PANEL),
    ("right_door_jamb", (.12, .09, 1.35), (1.12, .64, 1.06), PANEL),
    ("corner_safety_stripe", (.055, .02, 1.13), (1.12, .698, 1.08), GUARD),
    ("open_door_panel", (.47, .075, .55), (-.62, .67, .72), PANEL),
    ("open_door_upper_rail", (.47, .075, .09), (-.62, .67, 1.58), PANEL),
    ("open_door_handle", (.045, .07, .32), (-.42, .75, 1.04), STEEL),
    ("console_arm", (.33, .11, .1), (1.31, .61, 1.06), DARK),
    ("control_cabinet", (.36, .21, .57), (1.5, .64, 1.23), ACCENT),
    ("hmi_screen", (.26, .023, .17), (1.5, .75, 1.36), GLOW),
]:
    parts.append(child(add_box(name, size, location, material), root))
for row in range(3):
    for col in range(5):
        location = (1.4 + col * .05, .754, 1.10 + row * .04)
        parts.append(child(add_box(f"key_{row}_{col}", (.025, .016, .022), location, STEEL), root))
stop_button = mat("stop_button_red", (.72, .025, .018), roughness=.32)
parts.append(child(add_cyl("emergency_stop", .039, .04, (1.61, .77, 1.21),
                           stop_button, rot=(math.pi/2, 0, 0), verts=24), root))
# coolant piping (tubes)
bpy.ops.mesh.primitive_cylinder_add(radius=0.015, depth=0.9, location=(1.25, -0.45, 0.95), rotation=(0, 0, 0), vertices=16)
p1 = bpy.context.active_object; p1.name = "coolant_line"; p1.data.materials.append(mat("hose_blue", (0.05, 0.2, 0.6), roughness=0.6)); child(p1, root); parts.append(p1)
# enclosure dust extraction port
parts.append(child(add_cyl("dust_extraction_port", 0.06, 0.12, (0.45, 0.0, 1.35), DARK), root))

# honest provenance
meta = {
    "asset_id": "VAOS-CNC-TRIM-RECONSTRUCTED-001",
    "asset_type": "conceptual_enclosed_cnc_trimming_centre",
    "visual_references": ["https://www.haascnc.com/machines/vertical-mills/vf-series/models/small/vf-2.html"],
    "reference_use": "Generic enclosure and controls only. Original meshes; no OEM geometry or images included.",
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

# Machine-only bounds, targeted camera and lighting. No OEM scale claim.
from mathutils import Vector
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
bpy.context.view_layer.update()
corners = [p.matrix_world @ Vector(c) for p in parts for c in p.bound_box]
lo = Vector(tuple(min(v[i] for v in corners) for i in range(3)))
hi = Vector(tuple(max(v[i] for v in corners) for i in range(3)))
centre = (lo + hi) * 0.5
extent = hi - lo
radius = max(extent.length, 0.1)
def aim(obj, target):
    obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()

scene.render.resolution_x = 960
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = True
scene.render.engine = "BLENDER_EEVEE"
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = -2.5
scene.view_settings.gamma = 1.0
if scene.world is None:
    scene.world = bpy.data.worlds.new("Neutral studio")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
if background:
    background.inputs["Color"].default_value = (0.18, 0.18, 0.18, 1)
    background.inputs["Strength"].default_value = 0.35

for name, direction, energy, size in [
    ("Key", (3, 4, 5), 180, 3),
    ("Fill", (-4, 2, 3), 110, 4),
    ("Rim", (2, -4, 4), 140, 3),
]:
    bpy.ops.object.light_add(type="AREA", location=centre + Vector(direction).normalized() * radius * 1.6)
    light = bpy.context.active_object
    light.name = name
    light.data.energy = energy * (radius / 3.0) ** 2
    light.data.size = size * radius / 3.0
    aim(light, centre)

bpy.ops.object.camera_add()
camera = bpy.context.active_object
camera.data.type = "ORTHO"
camera.data.clip_start = 0.01
camera.data.clip_end = max(100, radius * 10)
scene.camera = camera

def frame_view(direction):
    camera.location = centre + Vector(direction).normalized() * radius * 2.5
    aim(camera, centre)
    bpy.context.view_layer.update()
    inv = camera.matrix_world.inverted()
    projected = [inv @ v for v in corners]
    x = max(abs(v.x) for v in projected)
    y = max(abs(v.y) for v in projected)
    aspect = scene.render.resolution_x / scene.render.resolution_y
    camera.data.ortho_scale = max(2*x, 2*y*aspect, 0.1) * 1.20

views = {
    "isometric": (2.2, 5, 2.2),
    "front": (0, 1, 0.05),
    "rear": (0, -1, 0.05),
    "side": (1, 0, 0.05),
}
frame_view(views["isometric"])

# Export only the machine hierarchy; no floor, lights, cameras or unrelated scene geometry.
bpy.ops.object.select_all(action="DESELECT")
root.select_set(True)
for part in parts:
    part.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
bpy.ops.export_scene.gltf(filepath=GLB_PATH, export_format="GLB", export_yup=True, use_selection=True, export_extras=True)

# Render each diagnostic view. Alpha occupancy and tonal checks reject empty,
# off-frame and grossly overexposed output, but never replace human visual acceptance.
def inspect_png(path):
    im = bpy.data.images.load(path, check_existing=False)
    try:
        width, height = im.size
        pixels = list(im.pixels)
        total = width * height
        step = max(1, total // 30000)
        sampled = 0
        visible = 0
        dark = 0
        white = 0
        for i in range(0, total, step):
            sampled += 1
            red, green, blue, alpha = pixels[i*4:i*4+4]
            if alpha < 0.5:
                continue
            visible += 1
            lum = (red + green + blue) / 3
            dark += int(lum < 0.02)
            white += int(lum > 0.92)
        coverage = visible / max(1, sampled)
        valid = 0.08 <= coverage <= 0.95 and white/max(1, visible) < 0.20 and dark/max(1, visible) < 0.65
        return {"coverage": coverage, "overexposedFraction": white/max(1, visible),
                "underexposedFraction": dark/max(1, visible), "automaticImageGate": valid,
                "visualAcceptance": False}
    finally:
        bpy.data.images.remove(im)

render_checks = {}
for view, direction in views.items():
    frame_view(direction)
    path = PNG_PATH if view == "isometric" else os.path.join(OUT_DIR, "vaos_cnc_trim_" + view + ".png")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    render_checks[view] = inspect_png(path)
    if not render_checks[view]["automaticImageGate"]:
        raise RuntimeError("Automatic diagnostic render gate failed: " + view)
frame_view(views["isometric"])
meta["machine_bounds_m"] = {"min": list(lo), "max": list(hi), "extent": list(extent)}
meta["export_scope"] = "MACHINE_HIERARCHY_ONLY"
meta["render_checks"] = render_checks
meta["visual_acceptance"] = False
root["vaos_provenance"] = json.dumps(meta)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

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
