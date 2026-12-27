"""Detailed models for the things on the desk: monitor and arm, webcam, MacBook
and stand, mechanical keyboard, cup and plant. Uses the helpers in detail.py.
"""

import json
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import detail as dt
import keyboards as kb
from detail import GEN, box, item, join, lathe, material, mesh_object, planar_uv, prism, rounded_rect, tag, tube

FACING = Matrix.Rotation(math.pi / 2, 4, "X")  # turns +Z towards the chair (-Y)


def shift(obj, x=0.0, y=0.0, z=0.0):
    obj.data.transform(Matrix.Translation((x, y, z)))
    return obj


def sheet(name, columns, mat):
    """A one-sided strip from (bottom, top) point pairs, with UVs from 0 to 1.
    Faces the viewer when the columns run from their left to their right."""
    mesh = bpy.data.meshes.new(name)
    n = len(columns)
    verts = [p for pair in columns for p in pair]
    mesh.from_pydata(verts, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)])
    layer = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        i, top = divmod(loop.vertex_index, 2)
        layer.data[loop.index].uv = (i / (n - 1), top)
    mesh.materials.append(mat)
    mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def beam(name, a, b, width, thick, mat, bevel):
    """A flat bar from a to b, `width` across X."""
    a, b = Vector(a), Vector(b)
    turn = Vector((0, 0, 1)).rotation_difference(b - a).to_matrix()
    return shift(box(name, (width, thick, (b - a).length), (0, 0, 0), mat, bevel, turn, 3), *((a + b) / 2))


def stadium(a, b, r, steps=12):
    """Outline of a bar with round ends, from point a to b."""
    a, b = Vector(a), Vector(b)
    start = math.atan2(b.y - a.y, b.x - a.x)
    pts = []
    for c, off in ((b, -math.pi / 2), (a, math.pi / 2)):
        for i in range(steps + 1):
            t = start + off + math.pi * i / steps
            pts.append((c.x + r * math.cos(t), c.y + r * math.sin(t)))
    return pts


# --- Curved 24 inch monitor, webcam and arm -------------------------------------

MON_W, MON_H, MON_R = 0.5477, 0.3250, 1.8
CHIN, RIM = 0.0190, 0.0100


def build_monitor(loc, centre, desk_edge):
    """`centre` is the middle of the screen and `desk_edge` the rear edge of the
    desk top, both seen from loc, a point on the desk top."""
    shell = material("mon_shell", (0.013, 0.013, 0.014), 0.42)
    gloss = material("mon_gloss", (0.006, 0.006, 0.007), 0.22)
    screen = material("mon_screen", (0.004, 0.004, 0.004), 0.38, emit_map=GEN / "monitor.png", strength=1.5, specular=0.35)
    label = material("mon_label", rough=0.3, color_map=GEN / "monitor_label.png")
    hw, hh = MON_W / 2, MON_H / 2

    def bend(x):
        return -x * x / (2 * MON_R)

    def sweep(name, section, xs, mat, bevel):
        bm = bmesh.new()
        rings = [[bm.verts.new((x, y + bend(x), z)) for y, z in section(x)] for x in xs]
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1][::-1])
        return mesh_object(name, bm, [mat], bevel)

    def body(x):
        t = min(1, max(0, (abs(x) - 0.09) / 0.18))
        b = 0.030 * (1 - t * t * (3 - 2 * t)) + 0.0004
        return [(0, -hh), (0, hh), (0.008, hh), (0.008 + 0.7 * b, hh * 0.74), (0.008 + b, hh * 0.42),
                (0.008 + b, -hh * 0.42), (0.008 + 0.7 * b, -hh * 0.74), (0.008, -hh)]

    def strip(z0, z1):
        return lambda x: [(-0.0016, z0), (-0.0016, z1), (0.0008, z1), (0.0008, z0)]

    xs = [hw * (i / 24 - 1) for i in range(49)]
    parts = [sweep("shell", body, xs, shell, 0.0012),
             sweep("rim_top", strip(hh - RIM, hh), xs, gloss, 0.0005),
             sweep("chin", strip(-hh, -hh + CHIN), xs, gloss, 0.0005)]
    for s in (-1, 1):
        edge = sorted((s * hw, s * (hw - RIM)))
        parts.append(sweep("rim_side", strip(-hh + CHIN - 0.0002, hh - RIM + 0.0002), edge, gloss, 0.0005))
    sw = hw - RIM
    parts.append(sheet("panel", [((x, bend(x) - 0.0003, -hh + CHIN), (x, bend(x) - 0.0003, hh - RIM))
                                 for x in (sw * (i / 24 - 1) for i in range(49))], screen))
    parts.append(sheet("label", [((x, -0.0018, -hh + 0.0062), (x, -0.0018, -hh + 0.0128)) for x in (-0.0265, 0.0265)], label))
    for p in parts:
        shift(p, *centre)

    # Webcam, resting on the top edge.
    cam = Vector((centre[0], centre[1] + 0.002, centre[2] + hh + 0.0165))
    lens = material("cam_glass", (0.004, 0.004, 0.006), 0.08)
    ring = material("cam_ring", (0.05, 0.05, 0.053), 0.3)

    def facing(obj, x=0.0, front=0.0):
        obj.data.transform(Matrix.Translation(cam + Vector((x, front, 0))) @ FACING)
        parts.append(obj)

    facing(prism("cam_body", rounded_rect(0.094, 0.029, 0.0095), -0.012, 0.011, shell, 0.0035, 4))
    facing(prism("cam_face", rounded_rect(0.050, 0.0245, 0.0075), 0.0, 0.0125, gloss, 0.0010))
    facing(lathe("cam_lens", [(0.0098, 0.010), (0.0098, 0.0136), (0.0090, 0.0142), (0.0078, 0.0142), (0.0070, 0.0132), (0.0, 0.0132)],
                 [ring, lens], 48, lambda k: 1 if k == 4 else 0))
    facing(lathe("cam_pupil", [(0.0032, 0.0132), (0.0030, 0.0136), (0.0, 0.0138)], [ring], 32))
    for s in (-1, 1):  # little ribs over the two microphones
        for i in range(5):
            facing(prism("cam_rib", rounded_rect(0.0009, 0.017 - i * 0.0012, 0.0004, 3), 0.0, 0.0114, ring, 0), s * (0.0300 + i * 0.0030))
    parts.append(box("cam_clip", (0.036, 0.034, 0.005), cam + Vector((0, 0.004, -0.0145)), shell, 0.0015))
    parts.append(box("cam_lip", (0.034, 0.003, 0.011), cam + Vector((0, -0.0100, -0.0185)), shell, 0.001))
    parts.append(box("cam_heel", (0.034, 0.006, 0.040), cam + Vector((0, 0.022, -0.030)), shell, 0.0015))

    # North Bayou F80: clamp, post, flat lower link and gas-spring upper link.
    paint = material("arm_black", (0.018, 0.018, 0.019), 0.40)
    trim = material("arm_trim", (0.045, 0.045, 0.048), 0.55)
    mx, edge = centre[0], desk_edge
    post = Vector((mx, edge - 0.045, 0))
    elbow = post + Vector((0.20, 0, 0))
    parts.append(prism("clamp_top", rounded_rect(0.094, 0.082, 0.012, cx=mx, cy=edge - 0.040), 0, 0.011, paint, 0.002, 3))
    parts.append(box("clamp_back", (0.060, 0.008, 0.112), (mx, edge + 0.0045, -0.045), paint, 0.0015))
    parts.append(box("clamp_low", (0.060, 0.056, 0.008), (mx, edge - 0.022, -0.097), paint, 0.0015))
    parts.append(shift(lathe("clamp_screw", [(0.0, -0.033), (0.020, -0.033), (0.021, -0.036), (0.006, -0.038), (0.006, -0.112), (0.017, -0.113),
                                             (0.017, -0.122), (0.0, -0.122)], [paint], 32), mx, edge - 0.028))
    parts.append(shift(lathe("post", [(0.026, 0.010), (0.026, 0.017), (0.0195, 0.021), (0.0195, 0.086), (0.0, 0.086)], [paint], 48), *post))
    parts.append(prism("lower", stadium(post.xy, elbow.xy, 0.0245), 0.086, 0.120, paint, 0.005, 4))
    parts.append(shift(lathe("cap", [(0.0175, 0.120), (0.0170, 0.1225), (0.0, 0.1228)], [trim], 40), *post))
    parts.append(shift(lathe("elbow", [(0.0245, 0.121), (0.0245, 0.146), (0.0225, 0.149), (0.0, 0.149)], [paint], 48), *elbow))
    a, b = elbow + Vector((0, 0, 0.166)), Vector((mx + 0.012, edge - 0.050, centre[2] - 0.004))
    way = (b - a).normalized()
    turn = Matrix((way.cross(Vector((0, 1, 0))).normalized(), Vector((0, 1, 0)), way)).transposed()
    parts.append(shift(box("upper", (0.046, 0.040, (b - a).length - 0.012), (0, 0, 0), paint, 0.009, turn, 4), *((a + b) / 2)))
    parts.append(shift(box("groove", (0.026, 0.0408, (b - a).length * 0.62), (0, 0, 0), trim, 0.0003, turn), *((a + b) / 2)))
    for p, r, half in ((a, 0.0285, 0.0225), (b, 0.0270, 0.0225)):
        hub = lathe("hub", [(0.0, half), (r - 0.003, half), (r, half - 0.003), (r, 3e-3 - half), (r - 0.003, -half), (0.0, -half)], [paint], 48)
        hub.data.transform(Matrix.Translation(p) @ FACING)
        parts.append(hub)
    plate = centre[1] + 0.0385
    parts.append(tube("neck", [(mx, b.y - 0.020, centre[2]), (mx, plate, centre[2])], 0.017, paint, sides=32))
    parts.append(box("vesa", (0.116, 0.005, 0.116), (mx, plate + 0.0022, centre[2]), paint, 0.001))
    return join("d_monitor", parts, loc)


# --- MacBook on its stand -------------------------------------------------------

def aluminium():
    # Bead-blasted and anodised, so it scatters light like a satin paint would.
    return material("alu", (0.40, 0.405, 0.42), 0.34, specular=1.0)


def build_macbook(loc, turn=15, tilt=10, lean=28):
    w, d, z = kb.MB_W, kb.MB_D, 0.0112
    alu = aluminium()
    well = material("mb_well", (0.012, 0.012, 0.013), 0.6)
    key = material("mb_key", (0.012, 0.012, 0.013), 0.46, emit_map=GEN / "macbook_legends.png", strength=0.8, specular=0.35)
    pad = material("mb_pad", (0.385, 0.39, 0.405), 0.27, specular=0.9)
    glass = material("mb_glass", (0.005, 0.005, 0.006), 0.14)
    screen = material("mb_screen", (0.004, 0.004, 0.004), 0.14, emit_map=GEN / "macbook_screen.png", strength=1.3)
    rubber = material("rubber", (0.02, 0.02, 0.02), 0.85)
    base, lid = [], []

    body = prism("mb_body", rounded_rect(w, d, 0.0115), 0.0012, z, alu, 0.0016, 4)
    mid = (kb.MB_KEYS_TOP + kb.MB_KEYS_BOTTOM) / 2
    pad_w, pad_d, pad_y = 0.1220, 0.0725, kb.MB_KEYS_BOTTOM - 0.0065 - 0.0725 / 2
    cuts = [prism("cut", rounded_rect(kb.MB_KEYS_W + 0.0012, kb.MB_KEYS_TOP - kb.MB_KEYS_BOTTOM + 0.0012, 0.0032, cy=mid), z - 0.0014, z + 0.01, well),
            prism("cut", rounded_rect(pad_w, pad_d, 0.0040, cy=pad_y), z - 0.0010, z + 0.01, well),
            prism("cut", stadium((-0.028, -d / 2 - 0.0035), (0.028, -d / 2 - 0.0035), 0.0062), z - 0.0022, z + 0.01, alu)]
    for cutter in cuts:
        mod = body.modifiers.new("cut", "BOOLEAN")
        mod.object, mod.solver, mod.material_mode = cutter, "EXACT", "TRANSFER"
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier="cut")
        bpy.data.objects.remove(cutter)
    dt.crisp_normals(body)
    base.append(body)
    for _, cx, cy, kw, kh in kb.macbook():
        k = prism("mb_key", rounded_rect(kw, kh, min(0.0022, kh * 0.3), 4, cx, cy), z - 0.0013, z - 0.0001, key, 0.0002, bottom=False)
        planar_uv(k, w, d)
        base.append(k)
    base.append(prism("mb_pad", rounded_rect(pad_w - 0.0005, pad_d - 0.0005, 0.0038, cy=pad_y), z - 0.0009, z - 0.00005, pad, 0.0002))
    for sx in (-1, 1):
        for sy in (-1, 1):
            base.append(shift(lathe("mb_foot", [(0.0085, 0.0014), (0.0080, 0.0), (0.0, 0.0)], [rubber], 24), sx * 0.125, sy * 0.082))
    hy, hz = d / 2 - 0.0060, z + 0.0004
    base.append(tube("mb_hinge", [(-0.120, hy, hz - 0.0010), (0.120, hy, hz - 0.0010)], 0.0040, well, sides=20))

    lh, up = 0.2065, 0.0030
    stand_up = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    middle = up + lh / 2
    lid.append(prism("mb_lid", rounded_rect(w, lh, 0.0115, cy=middle), -0.0042, -0.0002, alu, 0.0013, 4))
    lid.append(prism("mb_bezel", rounded_rect(w - 0.0034, lh - 0.0034, 0.0100, cy=middle), -0.0010, 0.0, glass, 0.0003))
    for obj in lid:
        obj.data.transform(stand_up)
    sw, sh = 0.2865, 0.1790
    top = up + lh - 0.0085
    lid.append(sheet("mb_panel", [((x, -0.0003, top - sh), (x, -0.0003, top)) for x in (-sw / 2, sw / 2)], screen))
    swing = Matrix.Translation((0, hy, hz)) @ Matrix.Rotation(math.radians(-lean), 4, "X")
    for obj in lid:
        obj.data.transform(swing)

    # The stand: a foot, two legs and a tilted plate with a lip to rest against.
    raise_z = 0.150
    pose = Matrix.Translation((0, 0, raise_z)) @ Matrix.Rotation(math.radians(tilt), 4, "X")
    plate = [prism("st_plate", rounded_rect(0.236, 0.190, 0.012, cy=-0.004), -0.0040, 0.0, alu, 0.0012, 3)]
    for s in (-1, 1):
        plate.append(box("st_pad", (0.045, 0.150, 0.0012), (s * 0.085, 0.0, 0.0), rubber, 0.0003))
        plate.append(box("st_lip", (0.030, 0.0040, 0.0150), (s * 0.080, -d / 2 - 0.0030, 0.0035), alu, 0.0012))
        plate.append(box("st_tongue", (0.030, 0.0140, 0.0040), (s * 0.080, -d / 2 + 0.0040, -0.0020), alu, 0.0010))
    for obj in base + lid + plate:
        obj.data.transform(pose)
    foot = [prism("st_foot", rounded_rect(0.225, 0.205, 0.016), 0.0008, 0.0062, alu, 0.0016, 3)]
    for s in (-1, 1):
        foot.append(beam("st_leg", (s * 0.082, 0.084, 0.0040), (s * 0.082, 0.020, raise_z - 0.0010), 0.034, 0.0060, alu, 0.0018))
    spin = Matrix.Rotation(math.radians(turn), 4, "Z")
    for obj in base + lid + plate + foot:
        obj.data.transform(spin)
    return [join("d_macbook", base + plate + foot, loc), join("d_macbook_lid", lid, loc)]


# --- Mechanical keyboard --------------------------------------------------------

def keycap(cx, cy, w, d, z0, height, slope, mat, dish=True):
    """A sculpted cap: straight-ish sides, smaller tilted top with a shallow dish."""
    bm = bmesh.new()

    def ring(rw, rd, r, z, back=0.0, tilt=0.0):
        return [bm.verts.new((cx + x, cy + back + y, z + y * tilt)) for x, y in rounded_rect(rw, rd, r, 4)]

    tw, td, lean = w - 0.0060, d - 0.0046, math.tan(math.radians(slope))
    top = z0 + height
    rings = [ring(w - 0.0009, d - 0.0009, 0.0010, z0), ring(tw + 0.0012, td + 0.0012, 0.0024, top - 0.0008, 0.0009, lean),
             ring(tw + 0.0004, td + 0.0004, 0.0023, top - 0.0001, 0.0009, lean), ring(tw - 0.0012, td - 0.0012, 0.0018, top, 0.0009, lean)]
    if dish:
        rings.append(ring(tw * 0.62, td * 0.62, 0.0014, top - 0.00045, 0.0009, lean))
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[-1])
    return mesh_object("cap", bm, [mat])


KB_TILT, KB_LIFT = 5, 0.0052


def build_keyboard(loc):
    """Its caps are numbered in the order of keyboards.mechanical(), so that the website can press and light each of them."""
    case = material("kb_case", (0.74, 0.74, 0.74), 0.42)
    plate = material("kb_plate", (0.55, 0.55, 0.60), 0.5, emit=(0.50, 0.42, 1.0), strength=0.9)
    caps = {
        "white": material("kb_white", rough=0.52, color_map=GEN / "keyboard_caps.png", emit_map=GEN / "keyboard_legends.png", strength=0.9),
        "navy": material("kb_navy", (0.020, 0.028, 0.055), 0.58, specular=0.3),
        "maroon": material("kb_maroon", (0.075, 0.018, 0.028), 0.58, specular=0.3),
        "red": material("kb_red", (0.26, 0.022, 0.026), 0.58, specular=0.3),
        "wood": material("kb_wood", rough=0.5, color_map=GEN / "wood_red.png"),
    }
    body = prism("kb_body", rounded_rect(kb.KB_W, kb.KB_D, 0.0065), 0.0040, 0.0215, case, 0.0016, 4)
    inside = prism("cut", rounded_rect(16 * kb.KB_U + 0.0016, 6 * kb.KB_U + 0.0016, 0.0020), 0.0145, 0.05, plate)
    mod = body.modifiers.new("cut", "BOOLEAN")
    mod.object, mod.solver, mod.material_mode = inside, "EXACT", "TRANSFER"
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(inside)
    dt.crisp_normals(body)
    parts = [body]
    heights = (0.0105, 0.0105, 0.0095, 0.0088, 0.0088, 0.0090)
    slopes = (8, 7, 3, 0, -4, -4)
    for number, (label, cx, cy, w, d, colour, row) in enumerate(kb.mechanical(), 1):
        cap = keycap(cx, cy, w, d, 0.0178, heights[row], slopes[row], caps[colour], colour != "wood")
        if colour == "wood":
            layer = cap.data.uv_layers.new(name="UVMap")
            for loop in cap.data.loops:
                co = cap.data.vertices[loop.vertex_index].co
                layer.data[loop.index].uv = ((co.x - cx) / w + 0.5, (co.y - cy + co.z) / (d * 1.8) + 0.3)
        else:
            planar_uv(cap, kb.KB_W, kb.KB_D)
        parts += dt.tag([cap], number)
    for s in (-1, 1):
        parts.append(box("kb_foot", (0.030, 0.010, 0.0046), (s * 0.12, -0.050, 0.0022), material("rubber"), 0.0006))
        parts.append(box("kb_leg", (0.018, 0.006, 0.0140), (s * 0.12, 0.050, -0.0030), case, 0.0006))
    lift = Matrix.Translation((0, 0, KB_LIFT)) @ Matrix.Rotation(math.radians(KB_TILT), 4, "X")
    for p in parts:
        p.data.transform(lift)
    return join("d_keyboard", parts, loc)


# --- Cup and plant --------------------------------------------------------------

# Of the coffee cup, outside: radius and height.
CUP = [(0.0, 0.0008), (0.0200, 0.0004), (0.0245, 0.0004), (0.0285, 0.0016), (0.0320, 0.0040), (0.0348, 0.0076), (0.0368, 0.0120), (0.0381, 0.0175),
       (0.0389, 0.0240), (0.0394, 0.0320), (0.0404, 0.0715), (0.0414, 0.1000)]
COFFEE = 0.0715  # how high it stands


def cup_radius(z):
    return next(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(CUP[2:], CUP[3:]) if z <= b[1])


def build_cup(loc, turn):
    """Iced coffee to go: a clear cup with a round bottom, a low dome on it, and the sticker of the shop facing `turn`."""
    clear = material("cup_clear", (0.86, 0.87, 0.88), 0.10)
    clear.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.05
    drink = material("coffee", (0.445, 0.262, 0.138), 0.45)
    top = material("coffee_top", (0.520, 0.325, 0.180), 0.22)
    print_ = material("cup_sticker", rough=0.38, color_map=GEN / "cup.png")

    lid = [(0.0424, 0.1000), (0.0474, 0.0988), (0.0482, 0.0996), (0.0482, 0.1012), (0.0470, 0.1020), (0.0470, 0.1046), (0.0478, 0.1056), (0.0474, 0.1070), (0.0452, 0.1076),
           (0.0408, 0.1070), (0.0392, 0.1078), (0.0340, 0.1112), (0.0270, 0.1147), (0.0190, 0.1172), (0.0165, 0.1174), (0.0155, 0.1164), (0.0, 0.1164)]
    parts = [lathe("cup", CUP + lid, [clear], 96)]
    # The coffee fills it up to the wall. Its surface is apart, as it sinks when someone drinks.
    wall = 0.0007
    body = [(max(0.0, r - wall), z + wall) for r, z in CUP if z < COFFEE - 0.012]
    level = cup_radius(COFFEE) - wall
    steps = 8
    body += [(cup_radius(z) - wall, z) for z in (body[-1][1] + (COFFEE - body[-1][1]) * k / steps for k in range(1, steps + 1))]
    parts.append(lathe("drink", body, [drink], 96))
    parts.append(lathe("top", [(level + 0.0001, COFFEE - 0.0022), (level + 0.0001, COFFEE + 0.0006), (level - 0.0008, COFFEE), (0.0, COFFEE - 0.0001)], [top], 96))

    # Cut the sticker flat, slice it, and bend it around the cup.
    shape = json.loads((GEN / "cup.json").read_text())
    (w, h), middle = shape["size"], 0.0545
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((x, y, 0)) for x, y in shape["outline"]])
    for axis, size in ((0, w), (1, h)):
        for k in range(1, 24 if axis == 0 else 8):
            at = -size / 2 + size * k / (24 if axis == 0 else 8)
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(at, 0, 0) if axis == 0 else (0, at, 0), plane_no=(1, 0, 0) if axis == 0 else (0, 1, 0))
    uv = bm.loops.layers.uv.new("UVMap")
    for face in bm.faces:
        for loop in face.loops:
            loop[uv].uv = (loop.vert.co.x / w + 0.5, loop.vert.co.y / h + 0.5)
    for v in bm.verts:
        x, z = v.co.x, middle + v.co.y
        r = cup_radius(z) + 0.00025
        a = turn + x / 0.0403
        v.co = (r * math.cos(a), r * math.sin(a), z)
    mesh = bpy.data.meshes.new("sticker")
    bm.to_mesh(mesh)
    bm.free()
    sticker = bpy.data.objects.new("sticker", mesh)
    bpy.context.collection.objects.link(sticker)
    mesh.materials.append(print_)
    for poly in mesh.polygons:
        poly.use_smooth = True
    parts.append(sticker)

    # It is cold: small drops on the outside, not on the sticker.
    rnd, bm = random.Random(8), bmesh.new()
    for _ in range(90):
        a, z, r = rnd.uniform(0.75, math.tau - 0.75), rnd.uniform(0.012, 0.078), rnd.uniform(0.00035, 0.0011) * rnd.uniform(0.6, 1)
        out = Vector((math.cos(turn + a), math.sin(turn + a), 0))
        spot = Matrix.Translation(out * (cup_radius(z) - 0.00005) + Vector((0, 0, z))) @ out.to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1, matrix=spot @ Matrix.Diagonal((r, r * rnd.uniform(1, 1.5), r * 0.5, 1)))
    parts.append(mesh_object("drops", bm, [clear]))

    top_of = max(z for _, z in lid)
    middle = Vector(loc) + Vector((0, 0, top_of / 2))
    about = {**item("Kopi Ketuk", "Our own coffee. My wife and I run this little business together.", middle, (math.cos(turn), math.sin(turn), 0)),
             "size": [0.0964, top_of]}
    # For drinking and shaking it: how high it stands after each sip, and the inside of the cup, both from the middle.
    levels = [COFFEE, 0.060, 0.048, 0.036, 0.024, 0.013]
    about["levels"] = [round(z - top_of / 2, 4) for z in levels]
    about["wall"] = [[round(z + wall - top_of / 2, 5), round(max(0.0, r - wall), 5)] for r, z in CUP[2:]]
    return join("d_cup", tag(parts, 1), loc), {"d_cup": [about]}


def build_plant(loc, seed=5):
    grey = material("pot", (0.30, 0.31, 0.34), 0.62)
    soil = material("soil", (0.045, 0.032, 0.022), 0.95)
    stem = material("stem", (0.10, 0.12, 0.045), 0.7)
    leaf, tip = material("leaf", (0.072, 0.125, 0.052), 0.55), material("leaf_tip", (0.26, 0.33, 0.19), 0.55)
    pot = lathe("pot", [(0.0, 0.0), (0.0405, 0.0), (0.0425, 0.0015), (0.0475, 0.0560), (0.0480, 0.0570), (0.0535, 0.0580), (0.0545, 0.0592),
                        (0.0570, 0.1035), (0.0566, 0.1050), (0.0550, 0.1050), (0.0540, 0.1035), (0.0530, 0.0920), (0.0, 0.0930)],
                [grey, soil], 72, lambda k: 1 if k == 11 else 0)
    parts, rnd = [pot], random.Random(seed)
    verts, faces, mats = [], [], []

    def add_leaf(base, along, out, length, mat):
        """Two triangles folded along the middle, tip pointing `along`."""
        side = along.cross(out).normalized() * length * 0.23
        lift = out * length * 0.09
        n = len(verts)
        verts.extend([base, base + along * length * 0.55 + side + lift, base + along * length, base + along * length * 0.55 - side + lift])
        faces.extend([(n, n + 1, n + 2), (n, n + 2, n + 3)])
        mats.extend([mat, mat])

    for i in range(78):
        # Spread the stems evenly over a dome, a little flattened.
        up = 1 - 0.98 * (i + 0.5) / 78
        a = i * 2.39996 + rnd.uniform(-0.2, 0.2)
        flat = math.sqrt(1 - up * up)
        aim = Vector((flat * math.cos(a), flat * math.sin(a), 0.22 + 0.86 * up)).normalized()
        start = Vector((aim.x * 0.030 * rnd.random(), aim.y * 0.030 * rnd.random(), 0.092))
        reach = rnd.uniform(0.088, 0.114)
        end = Vector((0, 0, 0.108)) + aim * reach
        bend = (start + end) / 2 + Vector((0, 0, 0.012 * rnd.random()))
        path = [start * (1 - t) ** 2 + bend * 2 * t * (1 - t) + end * t * t for t in (k / 7 for k in range(8))]
        parts.append(tube("stem", path, 0.0008, stem, sides=4))
        for k in range(13):
            t = 0.36 + 0.64 * k / 12
            p = start * (1 - t) ** 2 + bend * 2 * t * (1 - t) + end * t * t
            along = ((bend - start) * (1 - t) + (end - bend) * t).normalized()
            across = along.orthogonal().normalized()
            last = k == 12
            for j in range(5 if last else 3):
                spin = Matrix.Rotation(j * math.tau / (5 if last else 3) + k * 1.05 + rnd.uniform(-0.3, 0.3), 3, along)
                out = (spin @ across).normalized()
                spread = rnd.uniform(0.6, 0.9) if last else rnd.uniform(1.0, 1.7)
                way = (along + out * spread).normalized()
                face = (along - way * along.dot(way)).normalized()
                add_leaf(p, way, face, rnd.uniform(0.0105, 0.0150) * (0.85 if last else 1), 1 if k >= 11 else 0)

    mesh = bpy.data.meshes.new("d_leaves")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(leaf)
    mesh.materials.append(tip)
    mesh.polygons.foreach_set("material_index", mats)
    leaves = bpy.data.objects.new("d_leaves", mesh)
    bpy.context.collection.objects.link(leaves)
    leaves.location = loc
    return [join("d_plant", parts, loc), leaves]


def leaf_lightmap(obj, size):
    """Give each leaf (two triangles) its own square, inset so none bleeds."""
    layer = obj.data.uv_layers.new(name="Lightmap")
    obj.data.uv_layers.active = layer
    count = len(obj.data.polygons) // 2
    side = math.ceil(math.sqrt(count))
    pad = 2.0 / size * side
    corners = [(0, 0), (1, 0), (1, 1), (0, 0), (1, 1), (0, 1)]
    for i in range(count):
        row, col = divmod(i, side)
        for j, (u, v) in enumerate(corners):
            layer.data[i * 6 + j].uv = ((col + pad + u * (1 - 2 * pad)) / side, (row + pad + v * (1 - 2 * pad)) / side)
