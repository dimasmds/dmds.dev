"""Realism test: the desk corner, finished and lit.

    ./blender/build.sh realism [--render [VIEW ...]] [--export] [--bake [OBJECT ...]]
                               [--probes] [--draft]

--render writes Cycles reference images to blender/previews/, the pictures the
browser version is compared with.
--export writes the model to assets/models/realism.glb, and from there to public/room/models/.
--bake writes each object's light to assets/light/<object>_<layer>.exr, which
scripts/pack-light.mjs then makes small for the web:
    lamp    light straight from the lamp
    bounce  lamp light that bounced around the room
    room    everything that stays when the lamp is off
    sky     what comes in by day, without the sun
    low, high   what comes back from the walls when the sun is low or high
--layers limits both to some of these: --bake --probes --layers sky
--probes writes what shiny surfaces reflect, with the lamp on and off.

New files are kept in a folder of their own in .bake/ and moved to public/room/ together at the very end, so
the website keeps working, with the previous version, while this runs.
"""

import json
import math
import os
import shutil
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
import chairs
import clock_things
import desk_things as things
import detail
import greybox as gb
import piano_things
import pin_things
import room_things
import shelf_things

ROOT = Path(__file__).resolve().parent.parent
STAGE = ROOT / f".bake/{os.getpid()}"  # one per run, so two runs never mix
SUN, SUN_HEIGHTS, SUN_WAY = 11, {"low": 11, "high": 40}, math.radians(20)  # strength, degrees above the horizon, and which way its light goes, from x
WARM, MOON, SKY = (1.0, 0.66, 0.36), (0.42, 0.58, 1.0), (0.80, 0.90, 1.0)

DESK = Vector((gb.X1 - gb.DESK_W / 2 - 0.02, gb.Y1 - gb.DESK_D / 2 - 0.02, 0))
THINKPAD = DESK + Vector((0.10, -0.115, gb.DESK_H))
MONITOR = (0.0, gb.DESK_D / 2 - 0.14, 0.42)  # middle of the screen, from COMPUTER
COMPUTER = DESK + Vector((0.10, 0, gb.DESK_H))
MACBOOK = DESK + Vector((-0.42, 0.04, gb.DESK_H))
KEYBOARD = DESK + Vector((-0.42, -0.170, gb.DESK_H))
CUP = DESK + Vector((0.38, -0.08, gb.DESK_H))
PLANT = DESK + Vector((0.54, gb.DESK_D / 2 - 0.12, gb.DESK_H))
SHELF = Vector((gb.X0 + gb.SHELF_W / 2 + 0.04, gb.Y1 - gb.SHELF_D / 2 - 0.01, 0))
# Between the bookshelf and the desk, its top level with the shelf.
RACK = Vector(((gb.X0 + gb.SHELF_W + 0.04 + gb.X1 - gb.DESK_W - 0.02) / 2, gb.Y1, gb.SHELF_H - 0.295))
PIANO = Vector((gb.PIANO_X, gb.Y0 + gb.PIANO_D / 2 + 0.03, 0.0088))  # stands on the rug
CLOCK = Vector((COMPUTER.x, gb.Y1, 1.625))  # above the monitor
PAINTING = Vector((gb.PIANO_X, gb.Y0, 1.62))
DOOR = Vector((gb.X1, gb.Y0 + 0.49, 0))  # tight in the corner, next to the piano wall
RUG = Vector((gb.PIANO_X, gb.Y0 + room_things.RUG_D / 2 + 0.03, 0))  # reaches under the piano
DESK_CHAIR, DESK_CHAIR_TURN = Vector((0.12, 0.34, 0)), math.radians(-38)  # rolled aside, so it hides nothing
PIANO_CHAIR, PIANO_CHAIR_TURN = Vector((gb.PIANO_X + 0.10, gb.Y0 + 0.86, 0.0088)), math.radians(204)  # on the rug
SPOTS = [RACK + Vector((0, -0.95, 0)), PAINTING + Vector((0, 0.95, 0))]  # ceiling lights, seen from above
LAMP = DESK + Vector((-gb.DESK_W / 2 + 0.06, gb.DESK_D / 2 - 0.036, gb.DESK_H))
EXPOSURE = 0.0  # stops; src/room/RoomScene.tsx uses the same value
WINDOW, WALLS = Vector((gb.X0, 0, 0)), Vector((gb.X1, gb.Y0, 0))
# Views: the thing they belong to, position and target from there, vertical field of view.
VIEWS = {name: (at + Vector(eye), at + Vector(target), fov) for name, (at, eye, target, fov) in {
    "room": (WALLS, (-0.19, 0.16, 1.66), (-1.95, 2.00, 0.88), 74),
    "desk_full": (DESK, (-0.25, -1.31, 1.34), (-0.05, 0.07, 1.10), 54),
    "thinkpad": (DESK, (0.33, -0.57, 1.09), (0.08, -0.11, 0.80), 40),
    "macbook": (DESK, (-0.17, -0.71, 1.22), (-0.41, -0.01, 0.86), 40),
    "side": (DESK, (0.63, -0.71, 1.18), (0.15, 0.07, 1.00), 44),
    "shelf": (SHELF, (0.34, -1.42, 1.42), (0.01, 0.01, 1.12), 52),
    "books": (SHELF, (0.14, -0.82, 1.52), (-0.04, -0.04, 1.42), 44),
    "headphones": (SHELF, (0.06, -0.64, 1.10), (-0.16, -0.02, 0.93), 36),
    "games": (SHELF, (0.20, -0.80, 1.20), (0.10, -0.05, 0.90), 40),
    "chairs": (Vector((0, 0, 0)), (1.25, -0.95, 1.25), (-0.30, 0.02, 0.50), 58),
    "lanyard": (RACK, (0.30, -0.80, -0.44), (0.19, 0, -0.50), 40),
    "card": (RACK, (0.23, -0.36, -0.72), (0.195, -0.08, -0.72), 40),
    "pins": (RACK, (0.05, -1.09, -0.05), (0, 0, -0.045), 44),
    "piano": (PIANO, (0.24, 1.58, 1.52), (0, -0.10, 0.98), 62),
    "clock": (CLOCK, (0.0, -0.86, -0.06), (0, 0, -0.035), 40),
    "keys": (PIANO, (0.22, 0.78, 1.24), (-0.05, -0.04, 0.84), 46),
    "monitor": (DESK, (0.10, -0.56, 1.24), (0.10, 0.11, 1.17), 42),
    "painting": (PAINTING, (0, 1.12, 0.0), (0, 0, 0), 46),
    "window": (WINDOW, (1.65, -0.10, 1.58), (-0.10, 0.02, 1.50), 58),
    "door": (DOOR, (-1.95, 0.55, 1.42), (0, 0, 1.10), 66),
}.items()}
# The ones on the website: how far you can look around before a wall is in the way
# (radians, left and right), and where to look on a tall screen if not the same.
WEB_VIEWS = {
    "Room": ("room", (0.50, 1.05), WALLS + Vector((-1.32, 2.12, 0.90))),
    "Desk": ("desk_full", (-0.9, 0.35), DESK + Vector((-0.005, 0.07, 1.10))),
    "ThinkPad": ("thinkpad", (-0.9, 0.75), (0.88, 0.87, 0.82)),
    "MacBook": ("macbook", (-0.9, 0.8), None),
    "Shelf": ("shelf", (-0.18, 0.75), None),
    "Games": ("games", (-0.45, 0.7), None),
    "Piano": ("piano", (2.2, 3.4), None),
    "Window": ("window", (0.95, 2.15), None),
    "Monitor": ("monitor", (-0.7, 0.6), None),
    "Clock": ("clock", (-0.7, 0.6), None),
    "Pins": ("pins", (-0.6, 0.5), None),
    "Books": ("books", (-0.35, 0.7), SHELF + Vector((0.01, -0.04, 1.40))),
    "Headphones": ("headphones", (-0.5, 0.8), None),
    "Painting": ("painting", (2.6, 3.7), None),
}


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gb.build_shell()
    for name in ("wall_desk", "wall_door", "wall_piano", "wall_window_a", "wall_window_b", "wall_window_sill", "wall_window_top", "floor", "rug", "door", "window", "ceiling"):
        for obj in [o for o in bpy.data.objects if o.name == name or (o.parent and o.parent.name == name)]:
            bpy.data.objects.remove(obj)
    objects = detail.build_surfaces()
    objects.append(detail.build_desk(DESK))
    objects += detail.build_thinkpad(THINKPAD)
    objects += detail.build_lamp(LAMP)
    objects.append(things.build_monitor(COMPUTER, MONITOR, gb.DESK_D / 2))
    objects += things.build_macbook(MACBOOK)
    objects.append(things.build_keyboard(KEYBOARD))
    cup, cup_items = things.build_cup(CUP, math.radians(-112))
    objects.append(cup)
    objects += things.build_plant(PLANT)
    reading, reading_items = shelf_things.build_reading(DESK + Vector((0, 0, gb.DESK_H)))
    objects.append(reading)
    on_shelf, items = shelf_things.build_shelf_corner(SHELF)
    pins, pin_items = pin_things.build_pins(RACK)
    objects += [*on_shelf, pin_things.build_rack(RACK), pins]
    items |= pin_items | cup_items | {"d_reading": reading_items}
    objects += piano_things.build_piano(PIANO)
    objects.append(piano_things.build_painting(PAINTING))
    objects += chairs.build_desk_chair(DESK_CHAIR, DESK_CHAIR_TURN)
    objects.append(chairs.build_piano_chair(PIANO_CHAIR, PIANO_CHAIR_TURN))
    objects.append(clock_things.build_clock(CLOCK))
    objects += room_things.build_window()
    objects += [room_things.build_door(DOOR), room_things.build_rug(RUG), room_things.build_ceiling(SPOTS)]
    return objects, detail.build_bulb(LAMP), items


def add_lights():
    """The bulb lights the desk; the window gives a faint blue fill."""
    def link(name, data, loc):
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.location = loc
        return obj

    data = bpy.data.lights.new("lamp_light", "POINT")
    data.energy, data.color, data.shadow_soft_size = 40, WARM, 0.030
    lamp = link("lamp_light", data, LAMP + detail.LAMP_HEAD + Vector((0, 0, 0.040)))
    data = bpy.data.lights.new("window_light", "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", gb.WINDOW_W - 0.36, gb.WINDOW_H - 0.1
    data.energy, data.color = 12, MOON
    window = link("window_light", data, (gb.X0 + 0.03, 0, gb.WINDOW_SILL + gb.WINDOW_H / 2))
    window.rotation_euler = (math.radians(90), 0, math.radians(-90))
    # A second one at the glass, behind the curtains, for the edges of the opening.
    data = bpy.data.lights.new("night_light", "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", gb.WINDOW_W - 0.1, gb.WINDOW_H - 0.1
    data.energy, data.color = 9, MOON
    night = link("night_light", data, (gb.X0 - 0.150, 0, gb.WINDOW_SILL + gb.WINDOW_H / 2))
    night.rotation_euler = window.rotation_euler
    data = bpy.data.lights.new("room_fill", "AREA")
    data.size, data.energy, data.color = 1.8, 2.4, (1.0, 0.86, 0.70)
    link("room_fill", data, (0, 0, gb.ROOM_H - 0.05))
    # Small ceiling spots for the pins and for the painting.
    for name, target, place in zip(("pin_spot", "painting_spot"), (RACK, PAINTING), SPOTS):
        data = bpy.data.lights.new(name, "SPOT")
        data.energy, data.color, data.shadow_soft_size = 30, (1.0, 0.80, 0.58), 0.025
        data.spot_size, data.spot_blend = math.radians(58), 0.9
        spot = link(name, data, (place.x, place.y, gb.ROOM_H - 0.03))
        gb.aim(spot, target + Vector((0, 0, -0.02)))
    data = bpy.data.lights.new("piano_light", "POINT")
    data.energy, data.color, data.shadow_soft_size = 3.5, (1.0, 0.70, 0.42), 0.018
    link("piano_light", data, PIANO + piano_things.TURN @ (piano_things.LAMP_BULB - Vector((0, 0, 0.018))))
    # By day: a bright sky at the window, twice as at night. The browser gives it the colour of the hour.
    for name, source, energy in (("sky_window", window, 34), ("sky_glass", night, 50)):
        data = source.data.copy()
        data.energy, data.color = energy, SKY
        link(name, data, source.location).rotation_euler = source.rotation_euler
    # The sun itself moves, so the browser does that. From here it only takes what comes back from the walls, for a low
    # and a high sun.
    for name, height in SUN_HEIGHTS.items():
        data = bpy.data.lights.new(f"sun_{name}", "SUN")
        data.energy, data.color, data.angle = SUN, (1, 1, 1), math.radians(1.2)
        sun = link(f"sun_{name}", data, (gb.X0 - 2, -0.9, 3.4))
        h = math.radians(height)
        gb.aim(sun, sun.location + Vector((math.cos(h) * math.cos(SUN_WAY), math.cos(h) * math.sin(SUN_WAY), -math.sin(h))))
    data = bpy.data.lights.new("sky_fill", "AREA")
    data.size, data.energy, data.color = 1.8, 3, (0.95, 0.96, 1.0)
    link("sky_fill", data, (0, 0, gb.ROOM_H - 0.05))
    # The picture outside must not stop the sun.
    pane = bpy.data.materials["window_night"]
    nodes, links = pane.node_tree.nodes, pane.node_tree.links
    out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
    path, clear, mix = (nodes.new(t) for t in ("ShaderNodeLightPath", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader"))
    links.new(path.outputs["Is Shadow Ray"], mix.inputs[0])
    links.new(nodes["Principled BSDF"].outputs[0], mix.inputs[1])
    links.new(clear.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs["Surface"])
    return lamp


def use_gpu(samples):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "ONEAPI"
    prefs.get_devices()
    gpus = [d for d in prefs.devices if d.type == "ONEAPI"]
    for d in prefs.devices:
        d.use = d in gpus
    scene.cycles.device = "GPU" if gpus else "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = EXPOSURE


def render(draft, only):
    scene = bpy.context.scene
    use_gpu(48 if draft else 128)
    scene.render.resolution_x, scene.render.resolution_y = (960, 600) if draft else (1440, 900)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.sensor_fit = "VERTICAL"
    if "--day" in sys.argv:
        light_state("sky")
    for name in only or VIEWS:
        loc, target, fov = VIEWS[name]
        cam.location = loc
        gb.aim(cam, target)
        cam.data.angle = math.radians(fov)
        scene.render.filepath = str(ROOT / f"blender/previews/{name}.png")
        bpy.ops.render.render(write_still=True)


# --- Baking ------------------------------------------------------------------

LIGHTMAP_SIZE = {"d_desk": 2048, "d_thinkpad": 2048, "d_screen": 1024, "d_lamp": 1024,
                 "d_monitor": 1024, "d_macbook": 2048, "d_macbook_lid": 512, "d_keyboard": 1024, "d_cup": 512, "d_plant": 512,
                 "d_leaves": 1024, "d_shelf": 2048, "d_books": 2048, "d_reading": 512, "d_headphones": 1024, "d_games": 1024, "d_chair_desk": 1024, "d_chair_piano": 1024, "d_pins": 1024,
                 "d_piano": 2048, "d_piano_keys": 1024, "d_piano_things": 1024, "d_painting": 512, "d_wall_piano": 1024,
                 "d_window": 1024, "d_curtain": 1024, "d_door": 1024, "d_rug": 1024, "d_ceiling": 512, "d_wall_desk": 1024, "d_wall_door": 512, "d_clock": 512, "d_wall_window": 1024, "d_floor": 1024}
LAYERS = {"lamp": {"DIRECT"}, "bounce": {"INDIRECT"}, "room": {"DIRECT", "INDIRECT"},
          "sky": {"DIRECT", "INDIRECT"}, "low": {"INDIRECT"}, "high": {"INDIRECT"}}
SOFT = ("low", "high")  # half as wide and high


def unwrap(objects):
    """Give every object a second UV map where no two faces overlap."""
    for obj in objects:
        if obj.name not in LIGHTMAP_SIZE:
            continue
        if obj.name == "d_leaves":
            things.leaf_lightmap(obj, LIGHTMAP_SIZE[obj.name])
            continue
        if "Lightmap" in obj.data.uv_layers:  # made together with the model
            continue
        layer = obj.data.uv_layers.new(name="Lightmap")
        obj.data.uv_layers.active = layer
        if len(obj.data.polygons) == 1:
            for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
                layer.data[i].uv = uv
            continue
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0025, area_weight=0.0)
        bpy.ops.object.mode_set(mode="OBJECT")


def light_state(layer):
    """Switch lights on or off for one layer."""
    lamp_layer = layer in ("lamp", "bounce")
    dark = lamp_layer or layer in SOFT
    for obj in bpy.data.objects:
        if obj.type == "LIGHT":
            kind = "lamp" if obj.name == "lamp_light" else "sky" if obj.name.startswith("sky_") else obj.name[4:] if obj.name.startswith("sun_") else "room"
            obj.hide_render = kind != ("lamp" if lamp_layer else layer)
    for mat in bpy.data.materials:
        socket = mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
        if "glow" not in mat:
            mat["glow"] = socket.default_value
        # The keyboard's own lights change all the time, so the website makes them.
        socket.default_value = 0 if dark or mat.name.startswith("kb_") or (layer == "sky" and mat.name == "window_night") else mat["glow"]


def save_denoised(image, path):
    """Clean up render noise and save as a compact half-float EXR."""
    scene = bpy.data.scenes.new("denoise")
    cam = bpy.data.objects.new("denoise_cam", bpy.data.cameras.new("denoise_cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x, scene.render.resolution_y = image.size
    tree = bpy.data.node_groups.new("denoise", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    source, clean, out = (tree.nodes.new(t) for t in ("CompositorNodeImage", "CompositorNodeDenoise", "NodeGroupOutput"))
    source.image = image
    tree.links.new(source.outputs["Image"], clean.inputs["Image"])
    tree.links.new(clean.outputs["Image"], out.inputs[0])
    scene.compositing_node_group = tree
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth, settings.exr_codec = "OPEN_EXR", "RGB", "16", "DWAA"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True, scene=scene.name)
    bpy.data.scenes.remove(scene)
    bpy.data.node_groups.remove(tree)


def bake(objects, patches, draft, only):
    out = STAGE / "light"
    use_gpu(24 if draft else 64)
    # Fine surface relief is added back by the browser at full texture detail. So is metal, which takes no soft light
    # of its own and would leave dark edges around it.
    for mat in bpy.data.materials:
        for link in list(mat.node_tree.links):
            if link.to_socket.name in ("Normal", "Metallic") and link.to_node.type == "BSDF_PRINCIPLED":
                mat.node_tree.links.remove(link)
    jobs = [(obj, obj.name, [LIGHTMAP_SIZE[obj.name] // (2 if draft else 1)] * 2, None) for obj in objects if obj.name in LIGHTMAP_SIZE]
    # Where something can be picked up, the desk also without it.
    jobs += [(patch_sheet(p), f"d_desk_patch{i}", p["size"], bpy.data.objects[p["object"]]) for i, p in enumerate(patches, 1)]
    for obj, name, size, away in jobs:
        if only and name not in only and name.split("_patch")[0] not in only:
            continue
        if away:
            away.hide_render, obj.hide_render = True, False
        if name == "d_clock":  # its hands turn, so they must not leave a shadow on the dial
            hands = [i for i, mat in enumerate(obj.data.materials) if mat.name.startswith("clock_hand")]
            for i in {i for p in obj.data.polygons if p.material_index in hands for i in p.vertices}:
                obj.data.vertices[i].co.y -= 0.35
            obj.data.update()
        obj.data.uv_layers.active = obj.data.uv_layers["Lightmap"]
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        for layer, passes in LAYERS.items():
            if option("--layers") and layer not in option("--layers"):
                continue
            image = bpy.data.images.new(f"{name}_{layer}", *(n // 2 if layer in SOFT else n for n in size), float_buffer=True, alpha=False)
            nodes = []
            for mat in obj.data.materials:
                node = mat.node_tree.nodes.new("ShaderNodeTexImage")
                node.image = image
                mat.node_tree.nodes.active = node
                nodes.append((mat, node))
            light_state(layer)
            start = time.time()
            bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, margin=12, margin_type="EXTEND")
            save_denoised(image, out / f"{name}_{layer}.exr")
            print(f"BAKED {name} {layer} {size[0]}px {time.time() - start:.1f}s", flush=True)
            for mat, node in nodes:
                mat.node_tree.nodes.remove(node)
        if away:
            away.hide_render, obj.hide_render = False, True


def desk_map():
    """How the light map lies on the desk top: from world x and y to its u and v."""
    desk = bpy.data.objects["d_desk"]
    mesh, uvs = desk.data, desk.data.uv_layers["Lightmap"].data
    top = max((p for p in mesh.polygons if p.normal.z > 0.99 and abs((desk.matrix_world @ p.center).z - gb.DESK_H) < 0.001), key=lambda p: p.area)
    spots = [(desk.matrix_world @ mesh.vertices[v].co, uvs[i].uv) for v, i in zip(top.vertices, top.loop_indices)]
    # Three corners far apart settle it.
    a = spots[0]
    b = max(spots, key=lambda s: (s[0] - a[0]).length)
    c = max(spots, key=lambda s: abs((b[0] - a[0]).cross(s[0] - a[0]).z))
    place = Matrix([(p.x, p.y, 1) for p, _ in (a, b, c)]).inverted()
    return Matrix([place @ Vector([uv[k] for _, uv in (a, b, c)]) for k in (0, 1)] + [(0, 0, 1)])


def desk_patches(items):
    """The desk top around each thing that can be picked up, as it looks without it. The light map of the desk has
    room left, so that light goes there: patches of the same scale. `map` leads there from world x and y."""
    size, cell = LIGHTMAP_SIZE["d_desk"], 8
    to_map = Matrix.Diagonal((size, size, 1)) @ desk_map()
    desk = bpy.data.objects["d_desk"].data
    desk.calc_loop_triangles()
    uvs, n = desk.uv_layers["Lightmap"].data, size // cell
    used, gap = np.zeros((n, n), bool), 3
    for triangle in desk.loop_triangles:
        a, b, c = (np.array(uvs[i].uv) * n for i in triangle.loops)
        low, high = np.maximum(np.minimum(np.minimum(a, b), c) - gap, 0).astype(int), np.minimum(np.maximum(np.maximum(a, b), c) + gap + 1, n).astype(int)
        y, x = np.mgrid[low[1]:high[1], low[0]:high[0]] + 0.5
        inside = np.ones(x.shape, bool)
        side = np.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
        for p, q in ((a, b), (b, c), (c, a)):
            way = q - p
            inside &= side * (way[0] * (y - p[1]) - way[1] * (x - p[0])) >= -gap * (np.hypot(*way) or 1)
        used[low[1]:high[1], low[0]:high[0]] |= inside
    boxes = []
    for i, it in enumerate(items["d_reading"], 1):
        x, y, _ = it["middle"]
        (w, d), (ux, uy, _) = it["size"], it["up"]
        half = [(w * abs(uy) + d * abs(ux)) / 2 + 0.05, (w * abs(ux) + d * abs(uy)) / 2 + 0.05]
        boxes.append(("d_reading", i, [x - half[0], y - half[1], x + half[0], y + half[1]]))
    boxes.append(("d_cup", 1, [CUP.x - 0.10, CUP.y - 0.13, CUP.x + 0.29, CUP.y + 0.12]))  # with its long shadow
    patches = []
    for name, number, (x0, y0, x1, y1) in boxes:
        corners = [to_map @ Vector((x, y, 1)) for x in (x0, x1) for y in (y0, y1)]
        start = [math.floor(min(c[k] for c in corners) / 2) * 2 - 2 for k in (0, 1)]
        across = [math.ceil((max(c[k] for c in corners) + 2 - start[k]) / 16) * 16 for k in (0, 1)]
        w, h = (a // cell for a in across)
        x, y = next((x, y) for y in range(0, n - h, 4) for x in range(0, n - w, 4) if not used[y:y + h, x:x + w].any())
        used[max(0, y - 2):y + h + 2, max(0, x - 2):x + w + 2] = True
        at = [x * cell, y * cell]
        patches.append({"object": name, "item": number, "box": [round(c, 4) for c in (x0, y0, x1, y1)], "at": at, "size": across,
                        "map": [[round(row[0], 6), round(row[1], 6), round(row[2] + (at[k] - start[k]) / size, 6)] for k, row in enumerate(desk_map()[:2])], "start": start})
    return patches


def patch_sheet(patch):
    """A sheet right on top of the desk, to bake the light for one patch."""
    back = (Matrix.Diagonal((LIGHTMAP_SIZE["d_desk"],) * 2 + (1,)) @ desk_map()).inverted()
    (x, y), (w, h) = patch["start"], patch["size"]
    corners = [(0, 0), (1, 0), (1, 1), (0, 1)]
    mesh = bpy.data.meshes.new("patch")
    mesh.from_pydata([(*(back @ Vector((x + u * w, y + v * h, 1))).xy, gb.DESK_H + 0.0002) for u, v in corners], [], [(0, 1, 2, 3)])
    if mesh.polygons[0].normal.z < 0:
        mesh.flip_normals()
    layer = mesh.uv_layers.new(name="Lightmap")
    for loop in mesh.loops:
        layer.data[loop.index].uv = corners[loop.vertex_index]
    mesh.materials.append(bpy.data.materials["foil"])
    obj = bpy.data.objects.new("patch", mesh)
    bpy.context.collection.objects.link(obj)
    obj.hide_render = True
    return obj


# Where each capture is taken, and what must not be seen from there. Unseen
# objects still cast their shadows.
PROBES = {
    "desk": (DESK + Vector((0, -0.02, 1.02)), ["d_thinkpad", "d_screen", "d_monitor", "d_macbook", "d_macbook_lid", "d_keyboard",
                                               "d_cup", "d_plant", "d_leaves", "d_reading"]),
    "thinkpad": (THINKPAD + Vector((0, -0.02, 0.05)), ["d_thinkpad"]),
    "lamp": (LAMP + detail.LAMP_HEAD + Vector((0, 0, 0.05)), ["d_lamp", "d_lamp_metal"]),
    "monitor": (COMPUTER + Vector(MONITOR) + Vector((0, -0.10, 0)), ["d_monitor"]),
    "macbook": (MACBOOK + Vector((0, -0.02, 0.20)), ["d_macbook"]),
    "shelf": (SHELF + Vector((0.05, -0.32, 1.20)), []),
    "piano": (PIANO + Vector((0, 0.10, 1.02)), []),
    "pins": (RACK + Vector((0, -0.40, 0)), []),
    "room": (Vector((0, 0, 1.35)), []),
    "keyboard": (KEYBOARD + Vector((0, 0, 0.05)), ["d_keyboard"]),
}


def probes(draft):
    scene = bpy.context.scene
    use_gpu(24 if draft else 96)
    scene.render.resolution_x, scene.render.resolution_y = (512, 256) if draft else (768, 384)
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth, settings.exr_codec = "OPEN_EXR", "RGB", "16", "DWAA"
    cam = bpy.data.objects.new("probe", bpy.data.cameras.new("probe"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type, cam.data.panorama_type = "PANO", "EQUIRECTANGULAR"
    cam.data.clip_start = 0.005
    cam.rotation_euler = (math.radians(90), 0, math.radians(-90))  # what three.js expects
    bpy.data.objects["d_bulb"].hide_render = True
    for name, (loc, hidden) in PROBES.items():
        cam.location = loc
        for state, layer in (("lamp", "bounce"), ("room", "room"), ("sky", "sky")):
            if option("--layers") and state not in option("--layers"):
                continue
            light_state(layer)
            for other in hidden:
                bpy.data.objects[other].visible_camera = False
            scene.render.filepath = str(STAGE / f"light/probe_{name}_{state}.exr")
            bpy.ops.render.render(write_still=True)
            for other in hidden:
                bpy.data.objects[other].visible_camera = True


def export(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(STAGE / "models/realism.glb"), export_format="GLB", use_selection=True,
                              export_image_format="WEBP", export_image_quality=96, export_attributes=True)


# Which capture each object reflects.
REFLECTS = {
    "desk": ["d_desk", "d_wall_desk", "d_reading", "d_clock"],
    "room": ["d_wall_door", "d_wall_window", "d_floor", "d_window", "d_curtain", "d_door", "d_rug", "d_ceiling", "d_chair_desk", "d_chair_net", "d_chair_piano"],
    "piano": ["d_piano", "d_piano_keys", "d_piano_things", "d_piano_metal", "d_painting", "d_wall_piano"],
    "thinkpad": ["d_thinkpad", "d_screen"],
    "lamp": ["d_lamp", "d_lamp_metal"],
    "monitor": ["d_monitor", "d_cup", "d_plant", "d_leaves"],
    "macbook": ["d_macbook", "d_macbook_lid"],
    "keyboard": ["d_keyboard"],
    "pins": ["d_rack", "d_pins"],
    "shelf": ["d_shelf", "d_books", "d_headphones", "d_games"],
}


def write_scene_list(objects, items):
    """Tell the website which objects, light maps and captures belong together, and what the items are."""
    spot_of = {name: spot for spot, names in REFLECTS.items() for name in names}
    scene = {
        "objects": {o.name: {"reflects": spot_of[o.name], "baked": o.name in LIGHTMAP_SIZE} for o in objects},
        "room": [gb.ROOM_W, gb.ROOM_D, gb.ROOM_H],
        "lamp": [round(c, 4) for c in LAMP + detail.LAMP_HEAD + Vector((0, 0, 0.040))],
        "views": {label: {
            "from": [round(c, 3) for c in VIEWS[name][0]], "to": [round(c, 3) for c in VIEWS[name][1]], "fov": VIEWS[name][2],
            "turn": turn, **({"tall": [round(c, 3) for c in tall]} if tall else {}),
        } for label, (name, turn, tall) in WEB_VIEWS.items()},
        "clock": [round(c, 4) for c in CLOCK],
        "window": [round(c, 4) for c in (gb.X0, gb.WINDOW_W, gb.WINDOW_SILL, gb.WINDOW_SILL + gb.WINDOW_H)],
        "sash": {name: [round(c, 4) for c in Vector((gb.X0, 0, gb.WINDOW_SILL)) + Matrix.Rotation(math.pi / 2, 3, "Z") @ at]
                 for name, at in (("hinge", room_things.HINGE), ("lever", room_things.LEVER))},
        "sun": {"strength": SUN, "way": round(SUN_WAY, 4), "low": SUN_HEIGHTS["low"], "high": SUN_HEIGHTS["high"]},
        "captures": {name: [round(c, 4) for c in spot] for name, (spot, _) in PROBES.items()},
        "items": items,
        "desk": {"high": gb.DESK_H, "front": round(DESK.y - gb.DESK_D / 2, 4), "patches": desk_patches(items)},
        "keyboard": {"place": [round(c, 4) for c in KEYBOARD + Vector((0, 0, things.KB_LIFT))], "tilt": things.KB_TILT},
        "music": piano_things.music_place(PIANO),
    }
    (STAGE / "light/scene.json").write_text(json.dumps(scene, indent=1))


def publish():
    """Move everything that was made to where it belongs, one rename per file."""
    for path in sorted(p for p in STAGE.rglob("*") if p.is_file()):
        target = ROOT / ("assets" if path.suffix == ".exr" else "public/room") / path.relative_to(STAGE)
        target.parent.mkdir(parents=True, exist_ok=True)
        os.replace(path, target)
    shutil.rmtree(STAGE)


def option(name):
    """The words after --name, or None when it was not given."""
    if name not in sys.argv:
        return None
    rest = sys.argv[sys.argv.index(name) + 1:]
    return rest[:next((i for i, a in enumerate(rest) if a.startswith("--")), len(rest))]


if __name__ == "__main__":
    objects, bulb, items = build()
    add_lights()
    unwrap(objects)
    draft = "--draft" in sys.argv
    for folder in ("light", "models"):
        (STAGE / folder).mkdir(parents=True)
    if option("--render") is not None:
        render(draft, option("--render"))
    if "--export" in sys.argv:
        export(objects + [bulb])
        write_scene_list(objects, items)
    if option("--bake") is not None:
        bake(objects, desk_patches(items), draft, option("--bake"))
    if "--probes" in sys.argv:
        probes(draft)
    publish()
