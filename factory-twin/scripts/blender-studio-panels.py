#!/usr/bin/env python3
"""VAOS studio panels: cyan linear lights + freestanding industrial control panel.

Blender 5, background:
    blender -b -P studio_panels.py -- <output-directory>

All geometry and materials are authored here. The exported GLB is self-contained.
Units are metres and the control panel is approximately 2.06 m tall.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ASSET_NAME = "vaos_studio_panels.glb"
ROOT_NAME = "VAOS_Studio_Panels"


def output_directory():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = [a for a in args if not a.startswith("-")]
    if not args:
        raise SystemExit("usage: blender -b -P studio_panels.py -- <output-directory>")
    path = Path(args[0]).expanduser().resolve()
    path.mkdir(parents=True, exist_ok=True)
    return path


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def make_material(name, color, metallic, roughness, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1.0)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


class Builder:
    def __init__(self):
        self.collection = bpy.data.collections.new(ROOT_NAME)
        bpy.context.scene.collection.children.link(self.collection)
        self.root = self.empty(ROOT_NAME)
        self.root["asset"] = "VAOS studio panels"
        self.root["units"] = "metres"
        self.root["description"] = "Cyan suspension luminaires and a freestanding industrial control panel"
        self.lights = self.empty("Overhead_Cyan_Linear_Lights", self.root)
        self.panel = self.empty("Freestanding_Control_Panel", self.root)

        self.m = {
            "body": make_material("SM_Dark_Graphite", (0.018, 0.023, 0.028), 0.62, 0.32),
            "face": make_material("SM_Control_Charcoal", (0.035, 0.044, 0.051), 0.42, 0.43),
            "edge": make_material("SM_Machined_Edge", (0.105, 0.128, 0.143), 0.86, 0.26),
            "steel": make_material("SM_Brushed_Steel", (0.36, 0.42, 0.46), 1.0, 0.24),
            "black": make_material("SM_Recess_Black", (0.004, 0.006, 0.007), 0.08, 0.66),
            "rubber": make_material("SM_Rubber", (0.012, 0.014, 0.016), 0.0, 0.83),
            "screen": make_material(
                "SM_Display_Glass", (0.002, 0.009, 0.012), 0.30, 0.13,
                (0.006, 0.055, 0.070), 0.22,
            ),
            "cyan": make_material(
                "EM_Cyan_Linear_Strip", (0.004, 0.12, 0.17), 0.0, 0.30,
                (0.0, 0.72, 1.0), 7.0,
            ),
            "cyan_ui": make_material(
                "EM_Cyan_HMI_Data", (0.002, 0.09, 0.12), 0.0, 0.25,
                (0.0, 0.62, 0.95), 2.6,
            ),
            "white_ui": make_material(
                "EM_Soft_White_Data", (0.18, 0.23, 0.25), 0.0, 0.28,
                (0.70, 0.92, 1.0), 1.35,
            ),
            "green": make_material(
                "EM_Run_Green", (0.008, 0.16, 0.045), 0.0, 0.25,
                (0.02, 1.0, 0.26), 2.4,
            ),
            "amber": make_material(
                "EM_Warn_Amber", (0.20, 0.06, 0.0), 0.0, 0.28,
                (1.0, 0.28, 0.005), 2.4,
            ),
            "red": make_material("SM_EStop_Red", (0.36, 0.012, 0.008), 0.05, 0.33),
        }

    def empty(self, name, parent=None):
        obj = bpy.data.objects.new(name, None)
        self.collection.objects.link(obj)
        obj.empty_display_type = "PLAIN_AXES"
        obj.empty_display_size = 0.25
        if parent:
            obj.parent = parent
        return obj

    def adopt(self, obj, parent):
        for coll in list(obj.users_collection):
            coll.objects.unlink(obj)
        self.collection.objects.link(obj)
        obj.parent = parent
        return obj

    def box(self, name, size, loc, material, bevel=0.002, rot=(0.0, 0.0, 0.0), parent=None):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
        obj = bpy.context.object
        obj.name = name
        obj.scale = size
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if bevel > 0.0:
            mod = obj.modifiers.new("Edge radius", "BEVEL")
            mod.width = bevel
            mod.segments = 3
            mod.limit_method = "ANGLE"
            mod.angle_limit = math.radians(30.0)
            mod.miter_outer = "MITER_ARC"
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.data.materials.append(material)
        return self.adopt(obj, parent or self.panel)

    def cylinder(self, name, radius, depth, loc, material, axis="Z", segments=24, parent=None):
        rot = (0.0, math.pi * 0.5, 0.0) if axis == "Y" else (math.pi * 0.5, 0.0, 0.0) if axis == "X" else (0.0, 0.0, 0.0)
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=segments, radius=radius, depth=depth, end_fill_type="NGON",
            location=loc, rotation=rot,
        )
        obj = bpy.context.object
        obj.name = name
        for poly in obj.data.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        obj.data.materials.append(material)
        return self.adopt(obj, parent or self.panel)

    def torus(self, name, major, minor, loc, material, parent=None):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=major, minor_radius=minor, major_segments=32, minor_segments=8,
            location=loc, rotation=(math.pi * 0.5, 0.0, 0.0),
        )
        obj = bpy.context.object
        obj.name = name
        for poly in obj.data.polygons:
            poly.use_smooth = True
        obj.data.materials.append(material)
        return self.adopt(obj, parent or self.panel)

    def beam(self, name, a, b, width, height, material, bevel=0.003, parent=None):
        a, b = Vector(a), Vector(b)
        delta = b - a
        obj = self.box(name, (width, height, delta.length), (a + b) * 0.5, material, bevel, parent=parent)
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = delta.to_track_quat("Z", "Y")
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        return obj

    def screw(self, name, loc, radius=0.009, depth=0.007, parent=None):
        x, y, z = loc
        self.cylinder(name, radius, depth, loc, self.m["steel"], "Y", 16, parent)
        self.box(name + "_slot", (radius * 1.15, 0.0015, 0.0022),
                 (x, y - depth * 0.5 - 0.0008, z), self.m["black"], 0.0005, parent=parent)

    def cable(self, name, points, radius, material, parent=None):
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions = "3D"
        curve.resolution_u = 12
        curve.bevel_depth = radius
        curve.bevel_resolution = 3
        spline = curve.splines.new("BEZIER")
        spline.bezier_points.add(len(points) - 1)
        for point, co in zip(spline.bezier_points, points):
            point.co = co
            point.handle_left_type = "AUTO"
            point.handle_right_type = "AUTO"
        obj = bpy.data.objects.new(name, curve)
        self.collection.objects.link(obj)
        obj.parent = parent or self.panel
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.convert(target="MESH")
        obj = bpy.context.object
        obj.data.materials.append(material)
        return obj


def build_overhead_lights(b):
    m = b.m
    for index, x in enumerate((-2.25, 0.0, 2.25), 1):
        y = 0.10
        z = 3.52
        stem = b.lights

        # Slim aluminium housing, driver spine, cooling ribs and end plates.
        b.box(f"Luminaire_{index}_Housing", (0.150, 3.90, 0.088), (x, y, z),
              m["body"], 0.009, parent=stem)
        b.box(f"Luminaire_{index}_Driver_Spine", (0.090, 3.56, 0.038), (x, y, z + 0.060),
              m["edge"], 0.006, parent=stem)
        for rib in range(-2, 3):
            b.box(f"Luminaire_{index}_Cooling_Rib_{rib + 3}", (0.010, 3.50, 0.026),
                  (x + rib * 0.021, y, z + 0.090), m["body"], 0.002, parent=stem)
        for end in (-1.0, 1.0):
            b.box(f"Luminaire_{index}_Endcap_{'A' if end < 0 else 'B'}",
                  (0.166, 0.034, 0.112), (x, y + end * 1.958, z),
                  m["edge"], 0.007, parent=stem)

        # Recessed satin reflector and a continuous cyan diffuser.
        b.box(f"Luminaire_{index}_Cyan_Diffuser", (0.090, 3.72, 0.009),
              (x, y, z - 0.049), m["cyan"], 0.002, parent=stem)
        for side in (-1.0, 1.0):
            b.box(f"Luminaire_{index}_Reflector_{'L' if side < 0 else 'R'}",
                  (0.031, 3.74, 0.022), (x + side * 0.061, y, z - 0.045),
                  m["edge"], 0.003, parent=stem)

        # Two pendant rods, hanger clevises, ceiling canopies and bolt heads.
        for end in (-1.0, 1.0):
            ry = y + end * 1.60
            b.box(f"Luminaire_{index}_Clevis_{'A' if end < 0 else 'B'}",
                  (0.078, 0.044, 0.044), (x, ry, z + 0.062),
                  m["edge"], 0.005, parent=stem)
            b.cylinder(f"Luminaire_{index}_Pendant_{'A' if end < 0 else 'B'}",
                       0.0075, 0.64, (x, ry, z + 0.380), m["steel"], "Z", 12, stem)
            b.cylinder(f"Luminaire_{index}_Canopy_{'A' if end < 0 else 'B'}",
                       0.054, 0.025, (x, ry, z + 0.703), m["body"], "Z", 24, stem)
            b.box(f"Luminaire_{index}_Ceiling_Plate_{'A' if end < 0 else 'B'}",
                  (0.172, 0.172, 0.014), (x, ry, z + 0.722),
                  m["edge"], 0.004, parent=stem)
            b.screw(f"Luminaire_{index}_Canopy_Bolt_{'A' if end < 0 else 'B'}",
                    (x, ry, z + 0.731), 0.012, 0.008, stem)


def build_control_panel(b):
    m = b.m
    p = b.panel

    # Two cast steel skid feet, rubber levelling pads, risers and diagonal braces.
    for side in (-1.0, 1.0):
        tag = "L" if side < 0 else "R"
        fx = side * 0.385
        b.box(f"Foot_{tag}_Plate", (0.260, 0.820, 0.058), (fx, 0.020, 0.051),
              m["edge"], 0.014, parent=p)
        b.box(f"Foot_{tag}_Riser", (0.165, 0.255, 0.245), (fx, 0.020, 0.197),
              m["body"], 0.016, parent=p)
        for fore in (-1.0, 1.0):
            b.beam(f"Foot_{tag}_Brace_{'F' if fore < 0 else 'R'}",
                   (fx, 0.020 + fore * 0.325, 0.088),
                   (fx, 0.020 + fore * 0.088, 0.286),
                   0.034, 0.028, m["edge"], 0.004, p)
            for lateral in (-1.0, 1.0):
                b.cylinder(f"Foot_{tag}_Pad_{'F' if fore < 0 else 'R'}{'O' if lateral > 0 else 'I'}",
                           0.036, 0.025, (fx + lateral * 0.078, 0.020 + fore * 0.292, 0.013),
                           m["rubber"], "Z", 20, p)
                b.screw(f"Foot_{tag}_Bolt_{'F' if fore < 0 else 'R'}{'O' if lateral > 0 else 'I'}",
                        (fx + lateral * 0.078, 0.020 + fore * 0.292, 0.085),
                        0.018, 0.010, p)

    # Cabinet shell, inset skin, side cheeks, top cap and underside.
    b.box("Cabinet_Core", (1.050, 0.330, 1.625), (0.0, 0.020, 1.118),
          m["body"], 0.018, parent=p)
    b.box("Cabinet_Front_Skin", (0.995, 0.030, 1.555), (0.0, -0.155, 1.112),
          m["face"], 0.007, parent=p)
    for side in (-1.0, 1.0):
        tag = "L" if side < 0 else "R"
        b.box(f"Cabinet_Side_Cheek_{tag}", (0.034, 0.322, 1.572),
              (side * 0.537, 0.020, 1.116), m["edge"], 0.007, parent=p)
        # Side grab rails: two stand-offs and a vertical bar.
        for y in (-0.085, 0.135):
            b.box(f"Side_Handle_{tag}_Standoff_{'F' if y < 0 else 'R'}",
                  (0.070, 0.026, 0.026), (side * 0.580, y, 0.965),
                  m["steel"], 0.004, parent=p)
        b.box(f"Side_Handle_{tag}_Bar", (0.022, 0.245, 0.032),
              (side * 0.612, 0.025, 0.965), m["steel"], 0.007, parent=p)
    b.box("Top_Cap", (1.130, 0.410, 0.048), (0.0, 0.015, 1.955),
          m["body"], 0.012, parent=p)
    b.box("Top_Cap_Inlay", (0.820, 0.300, 0.010), (0.0, 0.035, 1.982),
          m["face"], 0.003, parent=p)
    b.box("Top_Cyan_Accent", (0.860, 0.006, 0.007), (0.0, -0.190, 1.918),
          m["cyan_ui"], 0.001, parent=p)
    b.box("Underbody", (1.000, 0.350, 0.095), (0.0, 0.020, 0.281),
          m["body"], 0.010, parent=p)
    b.box("Underbody_Inset", (0.760, 0.250, 0.018), (0.0, 0.020, 0.229),
          m["black"], 0.004, parent=p)

    # Inset HMI display: a deep four-part bezel, dark glass and geometric UI.
    hmi_z = 1.505
    b.box("HMI_Bezel_Top", (0.800, 0.044, 0.050), (0.0, -0.186, hmi_z + 0.225),
          m["edge"], 0.006, parent=p)
    b.box("HMI_Bezel_Bottom", (0.800, 0.044, 0.050), (0.0, -0.186, hmi_z - 0.225),
          m["edge"], 0.006, parent=p)
    for side in (-1.0, 1.0):
        b.box(f"HMI_Bezel_Side_{'L' if side < 0 else 'R'}",
              (0.050, 0.044, 0.400), (side * 0.375, -0.186, hmi_z),
              m["edge"], 0.005, parent=p)
    b.box("HMI_Screen", (0.700, 0.008, 0.400), (0.0, -0.177, hmi_z),
          m["screen"], 0.0015, parent=p)
    b.box("HMI_Inner_Lip_Top", (0.704, 0.005, 0.004), (0.0, -0.182, hmi_z + 0.198),
          m["steel"], 0.0005, parent=p)
    b.box("HMI_Inner_Lip_Bottom", (0.704, 0.005, 0.004), (0.0, -0.182, hmi_z - 0.198),
          m["steel"], 0.0005, parent=p)
    for side in (-1.0, 1.0):
        b.screw(f"HMI_Bezel_Screw_{'L' if side < 0 else 'R'}",
                (side * 0.360, -0.209, hmi_z - 0.205), 0.008, 0.006, p)

    ui_y = -0.1825
    b.box("HMI_Status_Bar", (0.610, 0.002, 0.010), (-0.010, ui_y, hmi_z + 0.166),
          m["cyan_ui"], 0.0004, parent=p)
    b.box("HMI_Status_Bar_Secondary", (0.190, 0.002, 0.003), (0.195, ui_y, hmi_z + 0.166),
          m["white_ui"], 0.0002, parent=p)
    b.cylinder("HMI_Status_Dot", 0.011, 0.003, (-0.302, ui_y, hmi_z + 0.166),
               m["green"], "Y", 20, p)
    for i, h in enumerate((0.054, 0.085, 0.043, 0.120, 0.071, 0.103)):
        b.box(f"HMI_Trend_Column_{i + 1}", (0.031, 0.002, h),
              (-0.258 + i * 0.055, ui_y, hmi_z - 0.140 + h * 0.5),
              m["cyan_ui"], 0.0005, parent=p)
    b.box("HMI_Trend_Baseline", (0.330, 0.002, 0.003), (-0.120, ui_y, hmi_z - 0.143),
          m["steel"], 0.0002, parent=p)
    for i, (w, z) in enumerate(((0.160, 0.085), (0.130, 0.040), (0.185, -0.005), (0.105, -0.050))):
        b.box(f"HMI_Readout_{i + 1}", (w, 0.002, 0.008),
              (0.165, ui_y, hmi_z + z), m["white_ui"] if i == 0 else m["cyan_ui"],
              0.0003, parent=p)
    for i in range(3):
        b.box(f"HMI_Readout_Accent_{i + 1}", (0.005, 0.002, 0.015),
              (0.070, ui_y, hmi_z + 0.085 - i * 0.045), m["cyan_ui"],
              0.0002, parent=p)

    # Operator button rail: guarded e-stop, key switch and illuminated controls.
    b.box("Control_Rail", (0.900, 0.024, 0.142), (0.0, -0.176, 1.055),
          m["face"], 0.008, parent=p)
    b.box("Control_Rail_Inset", (0.840, 0.009, 0.098), (0.0, -0.191, 1.055),
          m["black"], 0.005, parent=p)
    for x, color, label in ((-0.318, "green", "Run"), (-0.208, "cyan", "Auto"),
                            (-0.098, "amber", "Hold"), (0.012, "white_ui", "Data")):
        b.cylinder(f"Control_{label}_Ring", 0.034, 0.014, (x, -0.199, 1.055),
                   m["steel"], "Y", 28, p)
        b.cylinder(f"Control_{label}_Lens", 0.025, 0.009, (x, -0.208, 1.055),
                   m[color], "Y", 28, p)
    b.cylinder("Key_Switch_Collar", 0.032, 0.012, (0.145, -0.199, 1.055),
               m["edge"], "Y", 24, p)
    b.cylinder("Key_Switch_Knob", 0.022, 0.016, (0.145, -0.211, 1.055),
               m["black"], "Y", 6, p)
    b.box("Key_Switch_Index", (0.004, 0.002, 0.019), (0.145, -0.220, 1.059),
          m["white_ui"], 0.0004, parent=p)
    b.torus("EStop_Guard", 0.056, 0.007, (0.340, -0.201, 1.048),
            m["steel"], p)
    b.cylinder("EStop_Stem", 0.036, 0.020, (0.340, -0.197, 1.048),
               m["black"], "Y", 30, p)
    b.cylinder("EStop_Mushroom", 0.054, 0.030, (0.340, -0.218, 1.048),
               m["red"], "Y", 32, p)
    b.torus("EStop_Mushroom_Rim", 0.050, 0.006, (0.340, -0.233, 1.048),
            m["red"], p)
    b.box("Control_Nameplate", (0.164, 0.005, 0.026), (0.0, -0.201, 1.124),
          m["steel"], 0.001, parent=p)
    b.box("Control_Nameplate_Inset", (0.138, 0.002, 0.010), (0.0, -0.205, 1.124),
          m["black"], 0.0005, parent=p)

    # Lower service door with hinge barrels, lever handle, vent slots and screws.
    b.box("Service_Door", (0.900, 0.020, 0.505), (0.0, -0.166, 0.665),
          m["face"], 0.009, parent=p)
    b.box("Service_Door_Recess", (0.805, 0.005, 0.425), (0.0, -0.178, 0.665),
          m["body"], 0.004, parent=p)
    b.box("Service_Door_Vent_Back", (0.270, 0.004, 0.215), (-0.245, -0.183, 0.660),
          m["black"], 0.004, parent=p)
    for i in range(6):
        b.box(f"Service_Door_Vent_Slat_{i + 1}", (0.250, 0.006, 0.010),
              (-0.245, -0.187, 0.585 + i * 0.031), m["edge"], 0.002, parent=p)
    for z in (0.475, 0.846):
        b.cylinder(f"Service_Door_Hinge_{'Lower' if z < 0.6 else 'Upper'}",
                   0.017, 0.090, (-0.458, -0.181, z), m["steel"], "Z", 20, p)
    for y in (-0.085, 0.090):
        b.box(f"Service_Door_Handle_Standoff_{'A' if y < 0 else 'B'}",
              (0.026, 0.027, 0.050), (0.365, y, 0.705), m["edge"], 0.004, parent=p)
    b.box("Service_Door_Handle", (0.030, 0.210, 0.032), (0.365, 0.002, 0.705),
          m["steel"], 0.007, parent=p)
    b.cylinder("Service_Door_Lock", 0.018, 0.009, (0.365, -0.181, 0.600),
               m["steel"], "Y", 20, p)
    for x in (-0.395, 0.395):
        for z in (0.445, 0.885):
            b.screw(f"Service_Door_Screw_{'L' if x < 0 else 'R'}_{'L' if z < 0.6 else 'U'}",
                    (x, -0.180, z), 0.007, 0.005, p)
    b.box("Service_Door_Status", (0.018, 0.004, 0.018), (0.455, -0.183, 0.885),
          m["green"], 0.002, parent=p)

    # Rear stiffeners, service box and a short flexible power drop.
    for x in (-0.390, 0.390):
        b.box(f"Rear_Stiffener_{'L' if x < 0 else 'R'}", (0.055, 0.030, 1.430),
              (x, 0.205, 1.135), m["edge"], 0.005, parent=p)
    b.box("Rear_Service_Box", (0.300, 0.100, 0.230), (0.225, 0.225, 0.535),
          m["body"], 0.010, parent=p)
    b.box("Rear_Service_Box_Lid", (0.255, 0.012, 0.185), (0.225, 0.281, 0.535),
          m["face"], 0.004, parent=p)
    b.cylinder("Rear_Cable_Gland", 0.030, 0.045, (0.225, 0.282, 0.430),
               m["black"], "Y", 20, p)
    b.cable("Rear_Power_Cable",
            ((0.225, 0.300, 0.420), (0.270, 0.340, 0.300), (0.310, 0.350, 0.085), (0.340, 0.310, 0.014)),
            0.0105, m["rubber"], p)

    # A low cyan status beacon and four cabinet-face fasteners.
    b.cylinder("Status_Beacon_Mount", 0.038, 0.020, (0.395, 0.085, 1.987),
               m["edge"], "Z", 24, p)
    b.cylinder("Status_Beacon_Base", 0.030, 0.056, (0.395, 0.085, 2.024),
               m["body"], "Z", 24, p)
    b.cylinder("Status_Beacon_Lens", 0.026, 0.030, (0.395, 0.085, 2.056),
               m["cyan_ui"], "Z", 24, p)
    for x in (-0.465, 0.465):
        for z in (1.775, 1.255):
            b.screw(f"Cabinet_Face_Screw_{'L' if x < 0 else 'R'}_{'U' if z > 1.5 else 'L'}",
                    (x, -0.177, z), 0.008, 0.006, p)


def export_glb(directory):
    out = directory / ASSET_NAME
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_image_format="NONE",
        export_texcoords=False,
        export_normals=True,
        export_tangents=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=True,
        export_copyright="VAOS original procedural asset",
    )
    if not out.is_file() or out.stat().st_size == 0:
        raise RuntimeError("GLB export failed")
    print(f"VAOS_STUDIO_PANELS_OK {out} {out.stat().st_size} bytes")


def main():
    directory = output_directory()
    reset_scene()
    builder = Builder()
    build_overhead_lights(builder)
    build_control_panel(builder)
    export_glb(directory)


if __name__ == "__main__":
    main()
