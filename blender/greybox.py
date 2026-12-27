"""Grey-box of the room: simple shapes at estimated sizes, to settle the layout.

    blender -b --factory-startup -P blender/greybox.py -- [--render [VIEW ...]]

Writes public/room/models/greybox.glb and blender/greybox.blend.
With --render it also writes preview images to blender/previews/: all views,
or only the ones named (overview, desk, monitor_arm, shelf, piano, door, plan).

Units are metres. Blender axes, standing inside and facing the desk wall:
+X right (door wall), +Y forward (desk wall), +Z up. The piano wall is behind (-Y).
three.js sees a point (x, y, z) as (x, z, -y).

Each top-level empty (desk, piano, ...) is one clickable thing on the website,
so those names must match src/things.ts.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent

# --- Estimates. Replace with real measurements. ------------------------------
ROOM_W, ROOM_D, ROOM_H = 3.0, 2.5, 2.8
DESK_W, DESK_D, DESK_H = 1.42, 0.50, 0.75  # IKEA MICKE 403.542.78, exact
PIANO_W, PIANO_D, PIANO_H = 1.30, 0.34, 0.78
SHELF_W, SHELF_D, SHELF_H = 0.80, 0.30, 1.90
WINDOW_W, WINDOW_H, WINDOW_SILL = 0.95, 1.30, 0.90
WALL_T = 0.25
PIANO_X = -0.72  # along the wall behind; Starry Night hangs above it
# -----------------------------------------------------------------------------

X0, X1 = -ROOM_W / 2, ROOM_W / 2
Y0, Y1 = -ROOM_D / 2, ROOM_D / 2

COLORS = {
    "wall": (0.72, 0.69, 0.63),
    "floor": (0.55, 0.53, 0.50),
    "white": (0.80, 0.80, 0.78),
    "birch": (0.68, 0.50, 0.33),
    "redwood": (0.27, 0.09, 0.045),
    "black": (0.02, 0.02, 0.022),
    "silver": (0.50, 0.51, 0.53),
    "cream": (0.66, 0.60, 0.50),
    "rug": (0.36, 0.33, 0.30),
    "green": (0.12, 0.20, 0.09),
    "blue": (0.07, 0.12, 0.33),
    "red": (0.45, 0.03, 0.05),
    "yellow": (0.80, 0.55, 0.03),
    "glass": (0.05, 0.08, 0.13),
}
_materials = {}


def material(name):
    if name not in _materials:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (*COLORS[name], 1)
        bsdf.inputs["Roughness"].default_value = 0.65
        _materials[name] = mat
    return _materials[name]


def emissive(name, color, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Emission Color"].default_value = (*color, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def group(name, loc=(0, 0, 0), rot_z=0.0):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler.z = rot_z
    return obj


def finish(name, mat, parent, loc, rot):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material(mat) if isinstance(mat, str) else mat)
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def box(name, size, loc, mat, parent=None, rot=(0, 0, 0)):
    """A box of `size`, centred on `loc`."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    bpy.context.object.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, mat, parent, loc, rot)


def cyl(name, r, h, loc, mat, parent=None, rot=(0, 0, 0), r2=None):
    bpy.ops.mesh.primitive_cone_add(
        vertices=32, radius1=r, radius2=r if r2 is None else r2, depth=h
    )
    return finish(name, mat, parent, loc, rot)


def rod(name, a, b, r, mat, parent):
    """A cylinder running from point a to point b."""
    a, b = Vector(a), Vector(b)
    rot = (b - a).to_track_quat("Z", "Y").to_euler()
    return cyl(name, r, (b - a).length, (a + b) / 2, mat, parent, rot)


def build_shell():
    g = group("room")
    t = WALL_T
    box("floor", (ROOM_W, ROOM_D, 0.1), (0, 0, -0.05), "floor", g)
    box("ceiling", (ROOM_W, ROOM_D, 0.1), (0, 0, ROOM_H + 0.05), "wall", g)
    box("wall_desk", (ROOM_W + 2 * t, t, ROOM_H), (0, Y1 + t / 2, ROOM_H / 2), "wall", g)
    box("wall_piano", (ROOM_W + 2 * t, t, ROOM_H), (0, Y0 - t / 2, ROOM_H / 2), "wall", g)
    box("wall_door", (t, ROOM_D, ROOM_H), (X1 + t / 2, 0, ROOM_H / 2), "wall", g)

    # Window wall: four pieces around the opening.
    wx, wy = X0 - t / 2, 0.0
    lo, hi = wy - WINDOW_W / 2, wy + WINDOW_W / 2
    top = WINDOW_SILL + WINDOW_H
    box("wall_window_a", (t, lo - Y0, ROOM_H), (wx, (Y0 + lo) / 2, ROOM_H / 2), "wall", g)
    box("wall_window_b", (t, Y1 - hi, ROOM_H), (wx, (Y1 + hi) / 2, ROOM_H / 2), "wall", g)
    box("wall_window_sill", (t, WINDOW_W, WINDOW_SILL), (wx, wy, WINDOW_SILL / 2), "wall", g)
    box("wall_window_top", (t, WINDOW_W, ROOM_H - top), (wx, wy, (top + ROOM_H) / 2), "wall", g)

    w = group("window", (X0 - t + 0.03, wy, WINDOW_SILL))
    box("window_glass", (0.01, WINDOW_W, WINDOW_H), (0, 0, WINDOW_H / 2), "glass", w)
    for s in (-1, 1):
        box("window_frame_v", (0.05, 0.05, WINDOW_H), (0.01, s * (WINDOW_W / 2 - 0.025), WINDOW_H / 2), "white", w)
        box("curtain", (0.05, 0.17, WINDOW_H - 0.04), (0.10, s * (WINDOW_W / 2 - 0.10), WINDOW_H / 2), "cream", w)
    for z in (0.025, 0.18, WINDOW_H - 0.025):
        box("window_frame_h", (0.05, WINDOW_W, 0.05), (0.01, 0, z), "white", w)

    d = group("door", (X1, -0.45, 0), math.radians(90))
    box("door_frame", (0.90, 0.04, 2.10), (0, 0.02, 1.05), "white", d)
    box("door_glass", (0.58, 0.02, 1.80), (0, 0.045, 1.08), "silver", d)
    box("door_handle", (0.12, 0.03, 0.02), (-0.33, 0.07, 1.0), "white", d)

    box("rug", (2.2, 1.7, 0.012), (-0.2, -0.25, 0.006), "rug", g)


def laptop(name, size, mat, screen, parent, lean):
    """An open laptop: origin under the middle of its base, hinge at +Y, facing -Y."""
    w, d = size
    a = math.radians(lean)
    lid_h, hinge_y, hinge_z = d - 0.005, d / 2, 0.012
    y, z = hinge_y + math.sin(a) * lid_h / 2, hinge_z + math.cos(a) * lid_h / 2
    box(f"{name}_base", (w, d, 0.016), (0, 0, 0.008), mat, parent)
    box(f"{name}_keys", (w - 0.04, d * 0.45, 0.002), (0, d * 0.16, 0.017), "black", parent)
    box(f"{name}_lid", (w, 0.008, lid_h), (0, y, z), mat, parent, (-a, 0, 0))
    out = 0.005  # how far the screen sits in front of the middle of the lid
    box(f"{name}_screen", (w - 0.02, 0.002, lid_h - 0.03),
        (0, y - math.cos(a) * out, z + math.sin(a) * out), screen, parent, (-a, 0, 0))


def build_desk():
    """IKEA MICKE: solid panel on the left, open loop leg on the right, two drawers."""
    g = group("desk", (X1 - DESK_W / 2 - 0.02, Y1 - DESK_D / 2 - 0.02, 0))
    hw, hd = DESK_W / 2, DESK_D / 2
    t = 0.03
    under = DESK_H - t
    box("desk_top", (DESK_W, DESK_D, t), (0, 0, DESK_H - t / 2), "white", g)
    box("desk_side", (t, DESK_D, under), (-hw + t / 2, 0, under / 2), "white", g)
    box("desk_leg_block", (t, DESK_D, 0.12), (hw - t / 2, 0, under - 0.06), "white", g)
    for y in (-hd + t / 2, hd - t / 2):
        box("desk_leg", (t, t, under - 0.12), (hw - t / 2, y, (under - 0.12) / 2), "white", g)
    box("desk_leg_foot", (t, DESK_D, t), (hw - t / 2, 0, t / 2), "white", g)
    box("desk_carcass", (1.36, DESK_D - 0.04, 0.085), (0, 0.01, under - 0.045), "silver", g)
    for x, name in ((-0.3425, "desk_drawer_left"), (0.3425, "desk_drawer_right")):
        box(name, (0.67, 0.02, 0.085), (x, -hd + 0.012, under - 0.0475), "white", g)
    cyl("desk_cable_hole", 0.04, 0.004, (hw - 0.09, hd - 0.08, DESK_H + 0.001), "silver", g)

    box("keyboard", (0.32, 0.13, 0.03), (-0.42, -0.175, DESK_H + 0.015), "white", g)
    cyl("mug", 0.04, 0.13, (0.38, -0.08, DESK_H + 0.065), "cream", g)
    cyl("plant_pot", 0.055, 0.10, (0.48, hd - 0.10, DESK_H + 0.05), "silver", g)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.09)
    finish("plant", "green", g, (0.48, hd - 0.10, DESK_H + 0.167), (0, 0, 0))

    screen = emissive("screen", (0.10, 0.17, 0.27), 1.5)
    c = group("computer", (g.location.x, g.location.y, DESK_H))
    mx, my, mz = 0.10, hd - 0.14, 0.42
    box("monitor", (0.55, 0.03, 0.33), (mx, my, mz), "black", c)
    box("monitor_screen", (0.53, 0.004, 0.305), (mx, my - 0.017, mz + 0.005), screen, c)
    box("webcam", (0.09, 0.03, 0.03), (mx, my, mz + 0.18), "black", c)

    # North Bayou NB F80 gas-spring arm, folded behind the monitor. Link lengths
    # are estimates within its 53 cm reach; the head ends in a VESA 100 plate.
    ay, elbow = hd - 0.045, mx + 0.20
    box("arm_clamp_top", (0.09, 0.08, 0.012), (mx, hd - 0.04, 0.006), "black", c)
    box("arm_clamp_back", (0.06, 0.008, 0.10), (mx, hd + 0.004, -0.038), "black", c)
    rod("arm_post", (mx, ay, 0.01), (mx, ay, 0.125), 0.02, "black", c)
    rod("arm_lower", (mx, ay, 0.10), (elbow, ay, 0.10), 0.018, "black", c)
    rod("arm_elbow", (elbow, ay, 0.075), (elbow, ay, 0.185), 0.024, "black", c)
    rod("arm_gas_spring", (elbow, ay, 0.17), (mx + 0.01, ay - 0.01, mz - 0.01), 0.021, "black", c)
    rod("arm_head", (mx, ay, mz), (mx, my + 0.02, mz), 0.02, "black", c)
    box("arm_vesa_plate", (0.115, 0.008, 0.115), (mx, my + 0.019, mz), "silver", c)

    # Main laptop, centred under the monitor.
    thinkpad = group("thinkpad", (mx, -0.11, 0))
    thinkpad.parent = c
    laptop("thinkpad", (0.315, 0.22), "black", screen, thinkpad, 18)

    # Second laptop, on a stand to the left and turned towards the chair.
    stand = group("macbook_stand", (-0.42, 0.04, 0), math.radians(15))
    stand.parent = c
    box("stand_foot", (0.22, 0.20, 0.006), (0, 0, 0.003), "silver", stand)
    for sx in (-1, 1):
        rod("stand_arm", (sx * 0.08, 0.08, 0.006), (sx * 0.08, 0.02, 0.146), 0.007, "silver", stand)
    macbook = group("macbook", (0, 0, 0.15))
    macbook.parent = stand
    macbook.rotation_euler.x = math.radians(10)
    box("stand_plate", (0.24, 0.19, 0.005), (0, 0, -0.0025), "silver", macbook)
    laptop("macbook", (0.304, 0.212), "silver", screen, macbook, 28)

    lamp = group("lamp", (g.location.x - hw + 0.05, g.location.y + hd - 0.05, DESK_H))
    rod("lamp_arm_low", (0, 0, 0), (-0.04, 0, 0.46), 0.008, "black", lamp)
    rod("lamp_arm_high", (-0.04, 0, 0.46), (0.32, -0.08, 0.82), 0.008, "black", lamp)
    cyl("lamp_shade", 0.085, 0.15, (0.34, -0.09, 0.76), "black", lamp, r2=0.035)
    bulb = emissive("bulb", (1.0, 0.72, 0.42), 12)
    cyl("lamp_bulb", 0.07, 0.004, (0.34, -0.09, 0.683), bulb, lamp)
    return lamp.location + Vector((0.34, -0.09, 0.66))


def build_chair(name, loc, mat, rot_z):
    g = group(name, loc, rot_z)
    cyl("chair_seat", 0.23, 0.07, (0, 0, 0.46), mat, g)
    box("chair_back", (0.42, 0.05, 0.42), (0, -0.22, 0.75), mat, g, (math.radians(8), 0, 0))
    cyl("chair_post", 0.025, 0.36, (0, 0, 0.25), "silver", g)
    for i in range(5):
        a = i * math.tau / 5
        rod("chair_foot", (0, 0, 0.09), (0.26 * math.cos(a), 0.26 * math.sin(a), 0.05), 0.018, mat, g)


def build_piano():
    # Local frame: player sits at -Y facing +Y, then turned to face the wall behind.
    g = group("piano", (PIANO_X, Y0 + PIANO_D / 2 + 0.04, 0), math.radians(180))
    hw, hd = PIANO_W / 2, PIANO_D / 2
    box("piano_body", (PIANO_W, PIANO_D, 0.11), (0, 0, PIANO_H - 0.055), "redwood", g)
    box("piano_white_keys", (1.22, 0.14, 0.012), (0, -hd + 0.08, PIANO_H + 0.004), "white", g)
    white = 1.22 / 52
    # 88 keys from A0: a black key follows every white key except B and E.
    for i in range(51):
        if "ABCDEFG"[i % 7] not in "BE":
            box("piano_black_key", (0.011, 0.09, 0.012), (-0.61 + (i + 1) * white, -hd + 0.105, PIANO_H + 0.014), "black", g)
    box("piano_stand", (0.55, 0.015, 0.18), (0, hd - 0.06, PIANO_H + 0.09), "redwood", g, (math.radians(-15), 0, 0))
    box("ghibli_book", (0.21, 0.012, 0.29), (-0.03, hd - 0.085, PIANO_H + 0.15), "white", g, (math.radians(-15), 0, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod("piano_leg", (sx * (hw - 0.04), sy * (hd - 0.03), 0), (sx * (hw - 0.12), sy * (hd - 0.07), PIANO_H - 0.11), 0.018, "redwood", g)
    box("piano_pedals", (0.28, 0.16, 0.03), (0, 0.02, 0.03), "redwood", g)
    cyl("piano_lamp_base", 0.055, 0.03, (hw - 0.16, hd - 0.08, PIANO_H + 0.015), "white", g)
    rod("piano_lamp_post", (hw - 0.16, hd - 0.08, PIANO_H + 0.03), (hw - 0.16, hd - 0.08, PIANO_H + 0.17), 0.006, "yellow", g)
    cyl("piano_lamp_shade", 0.065, 0.13, (hw - 0.16, hd - 0.08, PIANO_H + 0.22), "white", g, r2=0.02)
    cyl("speaker", 0.048, 0.14, (-hw + 0.10, hd - 0.08, PIANO_H + 0.07), "white", g, r2=0.036)


def build_shelf():
    x = X0 + SHELF_W / 2 + 0.04
    g = group("shelf", (x, Y1 - SHELF_D / 2 - 0.01, 0))
    hw = SHELF_W / 2
    for s in (-1, 1):
        box("shelf_side", (0.025, SHELF_D, SHELF_H), (s * (hw - 0.0125), 0, SHELF_H / 2), "white", g)
    box("shelf_back", (SHELF_W, 0.01, SHELF_H), (0, SHELF_D / 2 - 0.005, SHELF_H / 2), "white", g)
    levels = [0.05, 0.42, 0.79, 1.16, 1.53, SHELF_H - 0.0125]
    for z in levels:
        box("shelf_board", (SHELF_W - 0.05, SHELF_D - 0.01, 0.025), (0, -0.005, z), "birch", g)

    books = group("books", (x, g.location.y, levels[3] + 0.0125))
    cx = -hw + 0.05
    # Laskar Pelangi x4, then the technical and leadership books.
    for i, (mat, w, h) in enumerate([
        ("red", 0.034, 0.205), ("blue", 0.022, 0.205), ("silver", 0.022, 0.205), ("black", 0.034, 0.205),
        ("black", 0.030, 0.235), ("blue", 0.028, 0.235), ("yellow", 0.032, 0.235), ("red", 0.024, 0.215),
    ]):
        box(f"book_{i + 1}", (w, 0.15, h), (cx + w / 2, -0.04, h / 2), mat, books)
        cx += w + 0.003

    games = group("games", (x, g.location.y, levels[2] + 0.0125))
    box("ps4", (0.275, 0.265, 0.039), (0.20, 0, 0.0195), "black", games)
    box("ps4_controller", (0.16, 0.10, 0.045), (0.20, -0.06, 0.062), "black", games)
    for i in range(12):
        box(f"game_{i + 1}", (0.0145, 0.135, 0.17), (-hw + 0.055 + i * 0.016, -0.05, 0.085), "blue", games)


def build_wall_things():
    p = group("starry_night", (PIANO_X, Y0, 1.60))
    box("canvas", (0.90, 0.03, 0.57), (0, 0.015, 0), "blue", p)


def light(kind, name, loc, energy, color, **props):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, color
    for key, value in props.items():
        setattr(data, key, value)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def render_previews(lamp_pos, only):
    """Rough night mood: warm desk lamp, blue light from the window."""
    warm, blue = (1.0, 0.70, 0.42), (0.45, 0.62, 1.0)
    light("SPOT", "key", lamp_pos, 55, warm, spot_size=math.radians(140), spot_blend=0.6, shadow_soft_size=0.06)
    aim(light("AREA", "window_light", (X0 + 0.02, 0, 1.55), 24, blue, size=0.6), (0.5, 0.2, 0.7))
    light("POINT", "piano_light", (PIANO_X - 0.49, Y0 + 0.14, 0.92), 5, warm, shadow_soft_size=0.05)
    light("AREA", "fill", (0, 0, ROOM_H - 0.05), 16, (1.0, 0.88, 0.75), size=2.5)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 800, 450

    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    ceiling = bpy.data.objects["ceiling"]
    shots = {
        "overview": ((1.30, -1.45, 1.65), (0.09, 0.74, 1.0), 88, False),
        "desk": ((0.95, 0.45, 1.45), (1.22, 1.85, 0.92), 66, False),
        "monitor_arm": ((1.92, 1.42, 1.02), (1.42, 1.93, 0.98), 62, False),
        "shelf": ((-1.25, 0.60, 1.45), (-1.56, 1.85, 1.05), 60, False),
        "piano": ((-0.75, 0.10, 1.50), (-1.0, -1.90, 1.15), 62, False),
        "door": ((-1.50, 1.40, 1.60), (1.00, -1.10, 1.10), 80, False),
        "plan": ((0, 0, 11.0), (0, 0, 0), 42, True),
    }
    for name in only or shots:
        loc, target, fov, open_top = shots[name]
        cam.location = loc
        aim(cam, target)
        if open_top:
            cam.rotation_euler = (0, 0, 0)
        cam.data.angle = math.radians(fov)
        ceiling.hide_render = open_top
        scene.render.filepath = str(ROOT / "blender" / "previews" / f"{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_shell()
    lamp_pos = build_desk()
    build_chair("desk_chair", (X1 - 0.62, Y1 - 0.84, 0), "black", 0)
    build_piano()
    build_chair("piano_chair", (PIANO_X, Y0 + 0.72, 0), "cream", math.radians(180))
    build_shelf()
    build_wall_things()

    out = ROOT / "public" / "room" / "models"
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(out / "greybox.glb"), export_format="GLB", export_apply=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "blender" / "greybox.blend"))

    if "--render" in sys.argv:
        render_previews(lamp_pos, sys.argv[sys.argv.index("--render") + 1:])


if __name__ == "__main__":
    main()
