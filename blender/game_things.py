"""Detailed models for the games corner of the shelf: the first PS4 (CUH-1000), its
controller and the game cases. Uses the helpers in detail.py. Fronts look towards -Y.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import games
from desk_things import sheet, shift
from detail import GEN, box, item, join, lathe, material, mesh_object, prism, rounded_rect, tag

W, H, D, LEAN = 0.275, 0.053, 0.305, 0.022  # LEAN: how far the foot is ahead of the top
ARTWORK = GEN / "games.jpg"


def print_material():
    return material("game_print", rough=0.30, color_map=ARTWORK)


def place_cells(obj, left, top, w, h):
    """Move UVs that run from 0 to 1 onto a part of the artwork sheet, in pixels."""
    sw, sh = games.SHEET
    for uv in obj.data.uv_layers["UVMap"].data:
        uv.uv = ((left + uv.uv.x * w) / sw, 1 - (top + (1 - uv.uv.y) * h) / sh)
    return obj


# --- Console ---------------------------------------------------------------------------

def build_console():
    """Origin under the middle; two leaning slabs with a dark gap between them."""
    matte = material("ps4_matte", (0.023, 0.023, 0.024), 0.50)
    gloss = material("ps4_gloss", (0.008, 0.008, 0.009), 0.07)
    inside = material("ps4_inside", (0.006, 0.006, 0.006), 0.6)
    glow = material("ps4_light", (0.6, 0.6, 0.6), 0.4, emit=(0.70, 0.84, 1.0), strength=1.6)
    seam = -W / 2 + W * 0.372  # glossy cover on the left, matte on the right
    foot, slab, gap = 0.0025, 0.0225, 0.0055

    def ahead(z):
        """The front moves towards the viewer lower down."""
        return -LEAN * (1 - z / H)

    def block(x0, x1, z0, z1, mat, inset=0.0, bevel=0.0007):
        bm = bmesh.new()
        front, back = -D / 2 + LEAN + inset, D / 2 - inset
        v = [bm.verts.new((x, y + ahead(z), z)) for z in (z0, z1) for x, y in ((x0, front), (x1, front), (x1, back), (x0, back))]
        for quad in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            bm.faces.new([v[i] for i in quad])
        obj = mesh_object("block", bm, [mat, matte], bevel)
        if mat is gloss:  # only its top shines
            for poly in obj.data.polygons:
                poly.material_index = 0 if poly.normal.z > 0.9 else 1
        return obj

    low, high = foot + slab, foot + slab + gap
    parts = [
        block(-W / 2, W / 2, foot, low, matte),
        block(-W / 2 + 0.008, W / 2 - 0.008, low - 0.001, high + 0.001, inside, 0.0075, 0),
        block(-W / 2 + 0.010, W / 2 - 0.010, 0, foot + 0.001, inside, 0.020, 0),
        block(-W / 2, seam - 0.0008, high, H, gloss),
        block(seam + 0.0008, W / 2, high, H, matte),
        block(seam - 0.0007, seam + 0.0007, high + 0.001, H - 0.0010, inside, 0.0010, 0),
    ]
    # The light strip lies in the seam on top, over the front half.
    y0 = -D / 2 + LEAN + 0.0015
    parts.append(box("light", (0.0013, 0.150, 0.0004), (seam, y0 + 0.075, H - 0.0008), glow, 0))
    # In the gap: disc slot on the left, two USB sockets on the right, cooling ribs on the sides.
    steel = material("strip_alu", (0.55, 0.55, 0.56), 0.4)
    y = -D / 2 + LEAN + ahead(low) + 0.0070
    parts.append(box("slot", (0.128, 0.0012, 0.0014), (-0.058, y, low + 0.0030), matte, 0))
    for x in (0.062, 0.088):
        parts.append(box("usb", (0.0128, 0.0012, 0.0036), (x, y, low + gap / 2), steel, 0.0003))
        parts.append(box("usb_in", (0.0112, 0.0010, 0.0022), (x, y - 0.0004, low + gap / 2), inside, 0))
    for s in (-1, 1):
        for i in range(44):
            parts.append(box("rib", (0.0040, 0.0016, gap), (s * (W / 2 - 0.0062), -0.105 + i * 0.0052, low + gap / 2), matte, 0))
    # Lettering on the leaning front of the upper slab.
    for row, x in ((0, -W / 2 + 0.030), (1, W / 2 - 0.030)):
        half, z0, z1 = 0.0105, high + 0.0085, high + 0.0145
        front = [[(x + s * half, -D / 2 + LEAN + ahead(z) - 0.00025, z) for z in (z0, z1)] for s in (-1, 1)]
        left, top = games.cell(1, row)
        m = games.MARKS
        letters = sheet("letters", front, material("ps4_print", rough=0.50, color_map=ARTWORK))
        parts.append(place_cells(letters, left + m * 0.35, top + m * 0.314, m * 1.3, m * 0.372))
    return parts


# --- Controller ------------------------------------------------------------------------

def build_controller():
    """A DualShock 4 lying flat: origin in the middle, sticks up, handles towards -Y."""
    body = material("ds4_body", (0.018, 0.018, 0.019), 0.46)
    key = material("ds4_key", (0.022, 0.022, 0.023), 0.34)
    rubber = material("ds4_rubber", (0.024, 0.024, 0.025), 0.75, specular=0.3)
    pad = material("ds4_pad", (0.014, 0.014, 0.015), 0.38)
    lamp = material("ds4_bar", (0.42, 0.43, 0.46), 0.35)

    # Body: overlapping balls and rolls, melted together and smoothed.
    bm = bmesh.new()

    def ball(at, size, turn=0.0):
        m = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Diagonal((*size, 1))
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1, matrix=m)

    for s in (-1, 1):
        for i in range(17):
            k = i / 16
            x, y = 0.0500 + 0.0120 * k ** 1.3, 0.024 - 0.060 * k
            r = 0.0215 - 0.0040 * k
            ball((s * x, y, 0.0050 - 0.0100 * k ** 1.8), (r, r, 0.0180 - 0.0015 * k))
        ball((s * 0.0505, 0.0262, 0.0060), (0.0220, 0.0215, 0.0165))
        ball((s * 0.0277, 0.0050, 0.0060), (0.0180, 0.0180, 0.0140))
    matrix = Matrix.Translation((0, 0.0160, 0.0060)) @ Matrix.Diagonal((0.094, 0.056, 0.027, 1))
    bmesh.ops.create_cube(bm, size=1, matrix=matrix)
    shell = mesh_object("body", bm, [body])
    bpy.context.view_layer.objects.active = shell
    shell.select_set(True)
    for kind, settings in (("REMESH", {"mode": "VOXEL", "voxel_size": 0.0013, "use_smooth_shade": True}),
                           ("SMOOTH", {"factor": 0.5, "iterations": 9}), ("DECIMATE", {"ratio": 0.30})):
        mod = shell.modifiers.new(kind, kind)
        for name, value in settings.items():
            setattr(mod, name, value)
        bpy.ops.object.modifier_apply(modifier=kind)
    shell.data.shade_smooth()
    if not shell.data.materials:
        shell.data.materials.append(body)
    shell.select_set(False)
    top = 0.0200
    parts = [shell]

    for s in (-1, 1):
        # Round field for the buttons, collar and stick, side buttons, shoulder keys.
        parts.append(shift(lathe("field", [(0.0, 0.0), (0.0178, 0.0), (0.0186, -0.0006), (0.0190, -0.0060)][::-1], [body], 56), s * 0.0508, 0.0262, top + 0.0022))
        collar = lathe("collar", [(0.0155, -0.0090), (0.0148, 0.0010), (0.0132, 0.0036), (0.0118, 0.0040), (0.0108, 0.0030), (0.0095, -0.0010), (0.0, -0.0030)], [body, pad], 48, lambda k: 1 if k > 3 else 0)
        stick = lathe("stick", [(0.0046, -0.002), (0.0042, 0.0080), (0.0080, 0.0098), (0.0096, 0.0108), (0.0098, 0.0124), (0.0088, 0.0136), (0.0074, 0.0134), (0.0055, 0.0124), (0.0, 0.0120)], [rubber], 48)
        for part in (collar, stick):
            parts.append(shift(part, s * 0.0277, 0.0060, top - 0.0012))
        parts.append(prism("pill", rounded_rect(0.0044, 0.0085, 0.0021, 6, s * 0.0318, 0.0372), top - 0.001, top + 0.0018, key, 0.0006))
        for y, z, h, w in ((0.0465, 0.0140, 0.0100, 0.0300), (0.0480, 0.0010, 0.0130, 0.0270)):
            key_ = box("shoulder", (w, 0.0130, h), (0, 0, 0), key, 0.0042, None, 4)
            key_.data.transform(Matrix.Translation((s * 0.0505, y, z)) @ Matrix.Rotation(math.radians(-s * 7), 4, "Z"))
            parts.append(key_)
    # Touch pad, light bar at the back, speaker holes, home button.
    parts.append(prism("touch", rounded_rect(0.0525, 0.0290, 0.0030, 5, 0, 0.0310), top - 0.002, top + 0.0012, pad, 0.0008))
    parts.append(box("bar", (0.0420, 0.0030, 0.0060), (0, 0.0452, 0.0060), lamp, 0.0010))
    for row, count in enumerate((4, 3, 4)):
        for i in range(count):
            hole = lathe("hole", [(0.0009, 0.0), (0.0, 0.0)], [material("ps4_inside")], 10)
            parts.append(shift(hole, (i - (count - 1) / 2) * 0.0038, 0.0132 - row * 0.0023, top + 0.0016))
    parts.append(shift(lathe("home", [(0.0052, -0.0010), (0.0050, 0.0010), (0.0042, 0.0015), (0.0, 0.0015)], [key], 32), 0, 0.0010, top + 0.0002))
    # Direction keys on the left; triangle, circle, cross and square on the right.
    z = top + 0.0022
    for a in range(4):
        arrow = [(-0.0036, 0.0118), (-0.0036, 0.0062), (0.0, 0.0024), (0.0036, 0.0062), (0.0036, 0.0118)]
        key_ = prism("arrow", arrow[::-1], -0.001, 0.0024, key, 0.0008)
        key_.data.transform(Matrix.Translation((-0.0508, 0.0262, z)) @ Matrix.Rotation(a * math.pi / 2, 4, "Z"))
        parts.append(key_)
    for row, a in enumerate((90, 0, -90, 180)):
        x, y = 0.0508 + 0.0113 * math.cos(math.radians(a)), 0.0262 + 0.0113 * math.sin(math.radians(a))
        parts.append(shift(lathe("button", [(0.0050, -0.001), (0.0050, 0.0018), (0.0046, 0.0024), (0.0, 0.0024)], [key], 36), x, y, z))
        r = 0.0044
        sign = sheet("sign", [((x + s * r, y - r, z + 0.0026), (x + s * r, y + r, z + 0.0026)) for s in (-1, 1)], material("ds4_print", rough=0.34, color_map=ARTWORK))
        left, top_ = games.cell(0, row)
        inset = 44
        parts.append(place_cells(sign, left + inset, top_ + inset, games.MARKS - 2 * inset, games.MARKS - 2 * inset))
    return parts


# --- Cases ------------------------------------------------------------------------------

def build_cases(x, front, z):
    """Cases side by side from x, spines at y = front. Returns their parts and the middle of each."""
    plastic = material("case_blue", (0.012, 0.055, 0.27), 0.62, specular=0.3)
    t, h, d = games.CASE_T, games.CASE_H, games.CASE_D
    cover_print = material("game_cover", rough=0.34, color_map=GEN / "game_covers.jpg")
    parts, middles = [], []
    for i in range(len(games.GAMES)):
        begin = len(parts)
        y = front + (0.0, 0.0012, 0.0004, 0.0020, 0.0002, 0.0010, 0.0006)[i]
        mid = x + t / 2
        parts.append(box("case", (t - 0.0003, d, h), (mid, y + d / 2, z + h / 2), plastic, 0.0016, None, 3))
        w, up = t - 0.0030, 0.0022
        spine = sheet("spine", [((mid + s * w / 2, y - 0.0001, z + up), (mid + s * w / 2, y - 0.0001, z + h - up)) for s in (-1, 1)], print_material())
        parts.append(place_cells(spine, i * games.STEP + 10, 0, games.SPINE[0], games.SPINE[1]))
        for s in (-1, 1):  # covers, in the colours of the spine
            xs = mid + s * (t / 2 - 0.0001)
            ys = (y + 0.004, y + d - 0.003)
            cover = sheet("cover", [((xs, yy, z + up), (xs, yy, z + h - up)) for yy in (ys if s > 0 else ys[::-1])],
                          cover_print if s > 0 else print_material())
            if s > 0:  # the front: four in a row, two rows
                for uv in cover.data.uv_layers["UVMap"].data:
                    uv.uv = ((i % 4 + uv.uv.x) / 4, (1 - i // 4 + uv.uv.y) / 2)
            else:
                place_cells(cover, i * games.STEP + 12, games.SPINE[1] * 0.16, 6, games.SPINE[1] * 0.84)
            parts.append(cover)
        tag(parts[begin:], i + 1)
        middles.append(Vector((mid, y + d / 2, z + h / 2)))
        x += t + 0.0004
    return parts, middles


def build_games(loc, room, depth):
    """`loc`: left end on the shelf board, middle of its depth. `room`: the width to fill."""
    front = -depth / 2 + 0.050
    cases, middles = build_cases(0.0, front, 0.0003)
    count = len(games.GAMES)
    console = tag(build_console(), count + 1)
    x = room - W / 2 - 0.018
    y = depth / 2 - 0.010 - D / 2
    for part in console:
        shift(part, x, y, 0.0002)
    controller = tag(build_controller(), count + 2)
    # Lies on its back on the console, turned a little, handles towards the room.
    low = min(v.co.z for v in controller[0].data.vertices)
    place = Matrix.Translation((x + 0.030, y - 0.040, H + 0.0004 - low)) @ Matrix.Rotation(math.radians(14), 4, "Z")
    for part in controller:
        part.data.transform(place)
    items = [item(*name, Vector(loc) + middle, (1, 0, 0)) for name, middle in zip(games.NAMES, middles)]
    items += [item("PlayStation 4", "The original chunky one."), item("DualShock 4", "Player one is taken.")]
    return join("d_games", cases + console + controller, loc), items
