"""
VAOS EXECUTION ORDER 06 - Workstream 1: visual recovery.
Local Blender Python. Reconstructed machinery (NOT OEM CAD, NOT placeholder cube).

Fixes vs prior FAIL:
- compute machinery WORLD-SPACE bounding boxes
- auto-position + aim camera at machinery centre using TRACK QUATERNIONS (not fixed Euler)
- aim area lights correctly; controlled exposure; neutral background; appropriate PBR
- SEPARATE presentation floor / cameras / lights from runtime machinery
- export ONLY the intended machinery hierarchy to GLB (no floor/cam/lights; no 12x12m floor)
- machine-specific joints + pivots + ANIMATION CLIPS (spindle spin, table slide)
- render front/rear/side/isometric + internal
Outputs actual .blend + .glb + PNGs. Nothing paid; no external assets; no proprietary VYNDI.
"""
import bpy, bmesh, math, json, os, sys
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp"
os.makedirs(OUT, exist_ok=True)

def mat(name, color, metallic=0.0, roughness=0.5, emission=None, transmission=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1.0); b.inputs["Metallic"].default_value = metallic; b.inputs["Roughness"].default_value = roughness
    if emission is not None: b.inputs["Emission Color"].default_value = (*emission, 1.0); b.inputs["Emission Strength"].default_value = 2.0
    if transmission: b.inputs["Transmission Weight"].default_value = transmission
    return m

STEEL = mat("steel_cast", (0.55, 0.57, 0.60), metallic=0.9, roughness=0.35)
DARK = mat("painted_cast_dark", (0.10, 0.11, 0.12), metallic=0.2, roughness=0.55)
GUARD = mat("safety_yellow", (0.95, 0.75, 0.05), metallic=0.0, roughness=0.45)
ACCENT = mat("panel_blue", (0.05, 0.18, 0.45), metallic=0.3, roughness=0.4)
GLOW = mat("hmi_green", (0.05, 0.6, 0.2), emission=(0.05, 0.8, 0.25))
CARBIDE = mat("carbide", (0.2, 0.2, 0.22), metallic=1.0, roughness=0.2)
HOSE = mat("hose_blue", (0.05, 0.2, 0.6), roughness=0.6)
STEEL2 = mat("shaft_steel", (0.7, 0.72, 0.75), metallic=1.0, roughness=0.25)

def clear():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()

def box(name, size, loc, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot); o = bpy.context.active_object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material: o.data.materials.append(material); 
    return o

def cyl(name, radius, depth, loc, material, rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot, vertices=verts); o = bpy.context.active_object; o.name = name
    if material: o.data.materials.append(material); 
    return o

clear()

ROOT = bpy.data.objects.new("VAOS_CNC_TRIM_CENTRE_RECONSTRUCTED", None); bpy.context.collection.objects.link(ROOT); ROOT["vaos_provenance"] = json.dumps({
    "asset_id": "VAOS-CNC-TRIM-RECONSTRUCTED-001", "asset_type": "five_axis_cnc_trimming_centre", "provenance": "RECONSTRUCTED_VISUAL_NOT_OEM_CAD",
    "certified_engineering_cad": False, "oem_source": None, "no_fabricated_OEM_dimensions": True, "license": "generated-in-session; no third-party; no external textures",
    "units": "meters", "not_for": ["FEA", "machining", "certification", "production release", "proprietary VYNDI CAD"], "machine_specific_joints": ["spindle_spin", "table_slide"], "animation_clips": ["SPINDLE_SPIN", "TABLE_SLIDE"],
})
MACH = []  # intended machinery hierarchy (NOT floor/cam/lights)
def add(o, parent=ROOT):
    o.parent = parent; MACH.append(o); o["vaos_reconstructed"] = True; o["vaos_machinery"] = True; return o

# base + cabinet + table
add(box("base_frame", (2.2, 1.6, 0.30), (0, 0, 0.15), DARK))
add(box("cabinet", (1.0, 0.5, 1.2), (-1.05, 0.55, 0.60), DARK))
add(box("worktable", (1.6, 1.0, 0.08), (0.1, 0.0, 0.42), STEEL))
add(box("table_t_slot_1", (1.5, 0.04, 0.02), (0.1, 0.35, 0.47), DARK)); add(box("table_t_slot_2", (1.5, 0.04, 0.02), (0.1, -0.35, 0.47), DARK))
add(box("column", (0.35, 0.5, 1.4), (1.0, -0.45, 0.85), DARK)); add(box("head_saddle", (0.45, 0.45, 0.30), (0.45, -0.45, 1.20), STEEL))
add(cyl("spindle_motor", 0.12, 0.35, (0.45, -0.45, 1.05), STEEL))

# ---- machine-specific JOINT + PIVOT for spindle spin ----
SPINDLE_PIVOT = bpy.data.objects.new("spindle_joint", None); bpy.context.collection.objects.link(SPINDLE_PIVOT); SPINDLE_PIVOT.parent = ROOT; SPINDLE_PIVOT.location = (0.45, -0.45, 0.85); SPINDLE_PIVOT["vaos_joint"] = "spindle_spin"; MACH.append(SPINDLE_PIVOT)
sp = cyl("spindle", 0.05, 0.45, (0.45, -0.45, 0.78), STEEL2, verts=32); sp.parent = SPINDLE_PIVOT; sp.location = (0, 0, -0.07); MACH.append(sp)
th = cyl("tool_holder", 0.035, 0.18, (0, 0, -0.30), STEEL2, verts=24); th.parent = SPINDLE_PIVOT; MACH.append(th)
cut = cyl("cutter", 0.02, 0.10, (0, 0, -0.42), CARBIDE, verts=16); cut.parent = SPINDLE_PIVOT; MACH.append(cut)

# ---- machine-specific JOINT + PIVOT for table slide ----
TABLE_PIVOT = bpy.data.objects.new("table_joint", None); bpy.context.collection.objects.link(TABLE_PIVOT); TABLE_PIVOT.parent = ROOT; TABLE_PIVOT.location = (0, 0, 0); TABLE_PIVOT["vaos_joint"] = "table_slide"; MACH.append(TABLE_PIVOT)
for i, o in enumerate(["worktable", "table_t_slot_1", "table_t_slot_2"]):
    obj = bpy.data.objects.get(o)
    if obj: obj.parent = TABLE_PIVOT; MACH.append(obj)

# guarding panels (discrete, not a single cube)
add(box("guard_left", (0.02, 1.2, 0.9), (-0.75, 0.0, 0.95), GUARD)); add(box("guard_right", (0.02, 1.2, 0.9), (1.45, 0.0, 0.95), GUARD)); add(box("guard_front", (2.2, 0.02, 0.9), (0.35, 0.62, 0.95), GUARD))
add(box("control_cabinet", (0.35, 0.30, 0.7), (1.55, 0.55, 0.85), ACCENT)); add(box("hmi_screen", (0.18, 0.02, 0.12), (1.55, 0.39, 1.05), GLOW))
add(cyl("coolant_line", 0.015, 0.9, (1.25, -0.45, 0.95), HOSE, verts=16)); add(cyl("dust_extraction_port", 0.06, 0.12, (0.45, 0.0, 1.35), DARK))

# ---- presentation-only floor (NOT exported to machinery GLB) ----
FLOOR = box("presentation_floor", (12, 12, 0.02), (0, 0, -0.01), mat("concrete", (0.45, 0.45, 0.45), roughness=0.9)); FLOOR["vaos_presentation_only"] = True; FLOOR["vaos_machinery"] = False

# ---- compute MACHINERY world-space bounding box (exclude floor/cam/lights) ----
def world_bbox(objs):
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != "MESH": continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn = Vector((min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z))); mx = Vector((max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)))
    return mn, mx

bpy.context.view_layer.update()
MESH_OBJS = [o for o in MACH if o.type == "MESH"]
mn, mx = world_bbox(MESH_OBJS)
CENTER = (mn + mx) * 0.5; SIZE = mx - mn; RADIUS = max(SIZE.x, SIZE.y, SIZE.z) * 0.5 + 0.5

# ---- neutral background + controlled exposure ----
scn = bpy.context.scene
if scn.world is None: scn.world = bpy.data.worlds.new("W")
scn.world.use_nodes = True; bg = scn.world.node_tree.nodes.get("Background")
if bg: bg.inputs[0].default_value = (0.04, 0.045, 0.05, 1.0); bg.inputs[1].default_value = 1.0
try: scn.view_settings.view_transform = "Standard"
except Exception: pass
try: scn.view_settings.exposure = -0.3
except Exception: pass
try: scn.render.engine = "BLENDER_EEVEE"
except Exception: scn.render.engine = "BLENDER_WORKBENCH"
scn.render.resolution_x = 1280; scn.render.resolution_y = 960; scn.render.film_transparent = False

def aimed_area_light(name, loc, energy, size):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.active_object; L.name = name
    L.data.energy = energy; L.data.size = size
    # aim light at machinery centre
    L.rotation_euler = (CENTER - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    L["vaos_presentation_only"] = True; return L

KEY = aimed_area_light("key", (CENTER.x + RADIUS * 1.5, CENTER.y - RADIUS * 1.5, CENTER.z + RADIUS * 1.8), 400, RADIUS * 1.2)
FILL = aimed_area_light("fill", (CENTER.x - RADIUS * 1.6, CENTER.y - RADIUS * 0.8, CENTER.z + RADIUS * 1.0), 180, RADIUS * 1.4)
RIM = aimed_area_light("rim", (CENTER.x, CENTER.y + RADIUS * 1.6, CENTER.z + RADIUS * 1.2), 150, RADIUS * 1.0)

def add_cam(name, loc, target=CENTER, lens=50):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.active_object; c.name = name
    c.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()  # TRACK QUATERNION aiming
    c.data.lens = lens; c["vaos_presentation_only"] = True; return c

D = RADIUS * 3.0
CAMS = {
    "front": add_cam("cam_front", (CENTER.x, CENTER.y - D, CENTER.z + 0.3 * SIZE.z)),
    "rear": add_cam("cam_rear", (CENTER.x, CENTER.y + D, CENTER.z + 0.3 * SIZE.z)),
    "side": add_cam("cam_side", (CENTER.x + D, CENTER.y, CENTER.z + 0.3 * SIZE.z)),
    "iso": add_cam("cam_iso", (CENTER.x + D * 0.7, CENTER.y - D * 0.7, CENTER.z + D * 0.6)),
    "internal": add_cam("cam_internal", (CENTER.x, CENTER.y, CENTER.z + 0.2 * SIZE.z), target=(CENTER.x, CENTER.y - 0.2, CENTER.z + 0.5 * SIZE.z), lens=35),
}

# ---- ANIMATION CLIPS: machine-specific joints ----
scn.frame_start = 1; scn.frame_end = 60; scn.render.fps = 24
# SPINDLE_SPIN on spindle_joint (Z rotation full turns)
SPINDLE_PIVOT.rotation_mode = "XYZ"
SPINDLE_PIVOT.keyframe_insert(data_path="rotation_euler", index=2, frame=1)
SPINDLE_PIVOT.rotation_euler[2] = math.radians(360); SPINDLE_PIVOT.keyframe_insert(data_path="rotation_euler", index=2, frame=60)
act = SPINDLE_PIVOT.animation_data.action; act.name = "SPINDLE_SPIN"
# TABLE_SLIDE on table_joint (X translation)
TABLE_PIVOT.location = (0, 0, 0); TABLE_PIVOT.keyframe_insert(data_path="location", index=0, frame=1)
TABLE_PIVOT.location = (0.3, 0, 0); TABLE_PIVOT.keyframe_insert(data_path="location", index=0, frame=30)
TABLE_PIVOT.location = (0, 0, 0); TABLE_PIVOT.keyframe_insert(data_path="location", index=0, frame=60)
tac = TABLE_PIVOT.animation_data.action; tac.name = "TABLE_SLIDE"
scn.frame_set(1)

# ---- renders: front/rear/side/isometric + internal ----
scn.camera = CAMS["iso"]
rendered = []
for tag, cam in CAMS.items():
    scn.camera = cam; p = os.path.join(OUT, f"vaos_cnc_{tag}.png"); scn.render.filepath = p; bpy.ops.render.render(write_still=True); rendered.append(p)

# ---- save editable master ----
BLEND = os.path.join(OUT, "vaos_cnc_trim_reconstructed.blend"); bpy.ops.wm.save_as_mainfile(filepath=BLEND)

# ---- export ONLY intended machinery hierarchy to GLB (exclude floor/cam/lights) ----
bpy.ops.object.select_all(action="DESELECT")
for o in MACH:
    o.select_set(True)
ROOT.select_set(True); scn.frame_set(1)
GLB = os.path.join(OUT, "vaos_cnc_trim_reconstructed.glb")
bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", use_selection=True, export_yup=True, export_apply=False, export_animations=True, export_animation_mode="ACTIONS", export_cameras=False, export_lights=False, export_extras=True)

stats = {"blend": BLEND, "glb": GLB, "renders": rendered, "machinery_bbox_min": list(mn), "machinery_bbox_max": list(mx), "machinery_center": list(CENTER), "machinery_size": list(SIZE), "machinery_radius": RADIUS,
         "floor_excluded_from_glb": True, "cameras_lights_excluded_from_glb": True, "machinery_mesh_count": len(MESH_OBJS), "joints": ["spindle_joint", "table_joint"], "animation_clips": ["SPINDLE_SPIN", "TABLE_SLIDE"],
         "glb_bytes": os.path.getsize(GLB) if os.path.exists(GLB) else 0, "provenance": json.loads(ROOT["vaos_provenance"])}
with open(os.path.join(OUT, "vaos_cnc_recovered.meta.json"), "w") as f: json.dump(stats, f, indent=2)
print("VAOS_ORDER06_BLENDER_DONE " + json.dumps({k: stats[k] for k in ["machinery_size", "machinery_center", "machinery_mesh_count", "glb_bytes", "joints", "animation_clips"]}))
