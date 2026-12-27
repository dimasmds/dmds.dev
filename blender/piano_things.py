"""Detailed models for the piano wall: the digital piano, what stands on it, and the
Starry Night canvas. Uses the helpers in detail.py.

Everything is built with the player at -Y looking towards +Y, low notes on the left,
then turned around, because the piano stands against the wall behind the visitor.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import greybox as gb
from desk_things import FACING, sheet, shift, stadium
from detail import GEN, TEX, box, join, lathe, material, mesh_object, prism, rounded_rect, tag, tube

W, D, TOP = gb.PIANO_W, gb.PIANO_D, gb.PIANO_H
CHEEK, KEY_W = 0.034, 0.02352  # side panels; distance between two white keys
INNER = W - 2 * CHEEK
KEYS_FRONT, KEYS_BACK = -D / 2 + 0.0235, 0.0
KEY_TOP = TOP - 0.009
TURN = Matrix.Rotation(math.pi, 4, "Z")
LEAN = Matrix.Rotation(math.radians(-17), 4, "X")  # music rest and book, leaning back
LAMP = Vector((W / 2 - 0.15, 0.095, TOP))
LAMP_BULB = LAMP + Vector((0, -0.012, 0.176))


def wood_uv(obj, along, offset=0.0):
    """Lay the grain along one axis, over a texture of 1.4 x 0.5 m."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        across = min((a for a in range(3) if a != along), key=lambda a: abs(poly.normal[a]))
        for i in poly.loop_indices:
            co = mesh.vertices[mesh.loops[i].vertex_index].co
            layer.data[i].uv = (0.5 + co[along] / 1.4, 0.5 + offset + (co[across] - (TOP if across == 2 else 0)) / 0.5)
    return obj


def build_body():
    wood = material("piano_wood", rough=0.40, color_map=GEN / "redwood.jpg")
    legs = material("piano_legs", rough=0.42, color_map=GEN / "redwood_light.jpg")
    felt = material("piano_felt", (0.20, 0.012, 0.016), 0.95, specular=0.2)
    dark = material("piano_inside", (0.012, 0.011, 0.011), 0.8)
    low, hd = TOP - 0.112, D / 2

    def plank(size, loc, along=0, offset=0.0, bevel=0.0016):
        return wood_uv(box("plank", size, loc, wood, bevel, segments=3), along, offset)

    parts = [plank((CHEEK, D, 0.115), (s * (W - CHEEK) / 2, 0, low + 0.0575), 1, 0.13 * s, 0.003) for s in (-1, 1)]
    parts += [
        plank((INNER - 0.0006, hd - 0.004, 0.018), (0, (hd + 0.004) / 2, TOP - 0.009)),  # deck behind the keys
        plank((INNER - 0.0006, 0.022, 0.088), (0, -hd + 0.011, TOP - 0.068), 0, 0.2),  # rail below the keys
        plank((INNER - 0.0006, 0.012, 0.092), (0, hd - 0.008, TOP - 0.064), 0, 0.25),
        plank((INNER - 0.0006, D - 0.036, 0.010), (0, 0, low + 0.006), 0, -0.2),
        box("inside", (INNER - 0.002, 0.004, 0.060), (0, 0.010, TOP - 0.048), dark, 0),
        box("keybed", (INNER - 0.002, 0.150, 0.004), (0, -0.074, TOP - 0.052), dark, 0),
        box("felt", (INNER - 0.002, 0.0050, 0.0040), (0, 0.0012, KEY_TOP + 0.0010), felt, 0.0012),
        plank((0.42, 0.010, 0.007), (0, 0.052, TOP + 0.0030), 0, 0.1),  # ledge that holds the music
    ]
    rest = prism("rest", rounded_rect(0.56, 0.175, 0.034, 8, 0, 0.0875), -0.013, 0, wood, 0.0022, 3)
    wood_uv(rest, 0, 0.05)
    rest.data.transform(Matrix.Translation((0, 0.074, TOP - 0.001)) @ LEAN @ FACING)
    parts.append(rest)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a, b = Vector((sx * (W / 2 - 0.125), sy * (hd - 0.075), low + 0.004)), Vector((sx * (W / 2 - 0.035), sy * (hd - 0.022), 0))
            length = (a - b).length
            leg = lathe("leg", [(0.0, 0.0), (0.0105, 0.0), (0.0118, 0.0012), (0.0125, 0.006), (0.0205, length - 0.05), (0.0205, length), (0.0, length)], [legs], 40)
            wood_uv(leg, 2, 0.11 * sx + 0.05 * sy)
            leg.data.transform(Matrix.Translation(b) @ Vector((0, 0, 1)).rotation_difference(a - b).to_matrix().to_4x4())
            parts.append(leg)
    board = prism("pedal_board", rounded_rect(0.30, 0.20, 0.012, 6, 0, 0.02), 0.004, 0.024, legs, 0.0025, 3)
    parts.append(wood_uv(board, 0, 0.3))
    parts.append(wood_uv(box("pedal_block", (0.26, 0.052, 0.034), (0, 0.085, 0.041), legs, 0.004, segments=3), 0, 0.35))
    return parts


def build_keys():
    """88 keys, each an item of its own, numbered from the lowest."""
    ivory = material("key_white", (0.80, 0.785, 0.735), 0.22)
    ebony = material("key_black", (0.011, 0.011, 0.012), 0.30)
    parts, depth = [], KEYS_BACK - KEYS_FRONT
    left = -52 * KEY_W / 2
    for i in range(52):
        x = left + (i + 0.5) * KEY_W
        parts += tag([box("white", (KEY_W - 0.0009, depth, 0.020), (x, KEYS_FRONT + depth / 2, KEY_TOP - 0.010), ivory, 0.0011, segments=3)], len(parts) + 1)
        note = "ABCDEFG"[i % 7]
        if i == 51 or note in "BE":
            continue
        # Black keys sit slightly off the gap, as on a real piano.
        cx = left + (i + 1) * KEY_W + {"C": -0.0018, "F": -0.0022, "D": 0.0018, "A": 0.0018}.get(note, 0)
        front, back, z0, z1 = KEYS_FRONT + 0.0500, KEYS_BACK + 0.002, KEY_TOP - 0.002, KEY_TOP + 0.0118
        bm = bmesh.new()
        rings = [[(-0.0056, front), (0.0056, front), (0.0056, back), (-0.0056, back)],
                 [(-0.0046, front + 0.0075), (0.0046, front + 0.0075), (0.0046, back), (-0.0046, back)]]
        lo, hi = ([bm.verts.new((cx + px, py, z)) for px, py in ring] for ring, z in zip(rings, (z0, z1)))
        bm.faces.new(hi)
        for k in range(4):
            j = (k + 1) % 4
            bm.faces.new((lo[k], lo[j], hi[j], hi[k]))
        parts += tag([mesh_object("black", bm, [ebony], 0.0013, 3)], len(parts) + 1)
    return parts


def build_lamp_and_speaker():
    """The white and brass table lamp, the speaker, and the book on the music rest."""
    white = material("piano_white", (0.80, 0.785, 0.75), 0.42)
    cloth = material("speaker_cloth", (0.36, 0.36, 0.345), 0.95, specular=0.2)
    glow = material("piano_bulb_glow", (1, 0.85, 0.65), 0.5, emit=(1.0, 0.70, 0.42), strength=14)
    base = lathe("lamp_base", [(0.0, 0.0), (0.0535, 0.0), (0.0550, 0.0015), (0.0550, 0.022), (0.0538, 0.0265), (0.0500, 0.0290), (0.0440, 0.0300), (0.0, 0.0300)], [white], 72)
    button = lathe("lamp_button", [(0.0055, 0.0295), (0.0055, 0.0318), (0.0048, 0.0325), (0.0, 0.0325)], [white], 24)
    shift(button, 0.0, -0.034, 0)
    outside = [(0.0610, 0.0), (0.0612, 0.004), (0.0600, 0.022), (0.0565, 0.048), (0.0505, 0.074), (0.0415, 0.098), (0.0300, 0.117), (0.0170, 0.129), (0.0060, 0.134), (0.0, 0.1345)]
    inside = [(max(r - 0.0014, 0.0), z - (0.0014 if i else 0)) for i, (r, z) in enumerate(outside[:-1])]
    shade = lathe("lamp_shade", inside[:0] + [(0.0, 0.1325)] + inside[::-1] + outside, [white], 88)
    bulb = lathe("lamp_bulb", [(0.0, 0.018), (0.010, 0.020), (0.0175, 0.028), (0.0195, 0.038), (0.0170, 0.050), (0.0110, 0.062), (0.0105, 0.090), (0.0, 0.090)], [glow], 40)
    for part in (shade, bulb):
        part.data.transform(Matrix.Translation(LAMP + Vector((0, -0.006, 0.150))) @ Matrix.Rotation(math.radians(-9), 4, "X"))
    parts = tag([shift(base, *LAMP), shift(button, *LAMP), shade, bulb], 1)

    spot = Vector((-W / 2 + 0.105, 0.088, TOP))
    body = lathe("speaker", [(0.0, 0.0), (0.0400, 0.0), (0.0430, 0.002), (0.0465, 0.012), (0.0482, 0.030), (0.0482, 0.052), (0.0476, 0.0545),
                             (0.0478, 0.0560), (0.0474, 0.070), (0.0455, 0.092), (0.0420, 0.114), (0.0385, 0.130), (0.0372, 0.1335), (0.0345, 0.1350), (0.0, 0.1350)],
                 [cloth, white], 80, lambda k: 0 if k < 6 else 1)
    for v in body.data.vertices:  # the sloping touch surface
        v.co.z += v.co.y * 0.42 * max(0.0, min(1.0, (v.co.z - 0.075) / 0.055))
    body.data.update()
    parts += tag([shift(body, *spot)], 2)

    paper = material("music_paper", (0.78, 0.76, 0.70), 0.8)
    cover = material("music_cover", rough=0.35, color_map=GEN / "piano_book.jpg")
    bw, bh, thick, x = 0.212, 0.297, 0.013, -0.02
    pages = prism("music_pages", [(x - bw / 2 + 0.001, 0.001), (x + bw / 2 - 0.002, 0.001), (x + bw / 2 - 0.002, bh - 0.001), (x - bw / 2 + 0.001, bh - 0.001)], 0.0006, thick - 0.0006, paper, 0.0006)
    back = prism("music_back", [(x - bw / 2, 0), (x + bw / 2, 0), (x + bw / 2, bh), (x - bw / 2, bh)], 0.0, 0.0006, paper)
    front = sheet("music_front", [((x + s * bw / 2, -thick, 0.0), (x + s * bw / 2, -thick, bh)) for s in (-1, 1)], cover)
    place = Matrix.Translation((0, 0.0725, TOP + 0.0002)) @ LEAN
    for part in (pages, back):
        part.data.transform(place @ FACING)
    front.data.transform(place)
    return parts + tag([pages, back, front], 3)


def music_place(loc):
    """Where the music stands: the middle of its lower edge, against the rest, and which way it faces."""
    turn = TURN @ LEAN
    return {
        "middle": [round(c, 4) for c in Vector(loc) + TURN @ Vector((0, 0.0725, TOP + 0.0002))],
        "front": [round(c, 4) for c in turn @ Vector((0, -1, 0))],
        "up": [round(c, 4) for c in turn @ Vector((0, 0, 1))],
    }


def build_metal():
    """Bare metal has no diffuse light to bake, so it is an object of its own."""
    brass = material("brass", (0.78, 0.56, 0.27), 0.26, 1.0)
    silver = material("pedal_metal", (0.66, 0.66, 0.67), 0.28, 1.0)
    parts = [tube("lamp_post", [LAMP + Vector((0, 0.022, 0.029)), LAMP + Vector((0, 0.022, 0.158)), LAMP + Vector((0, 0.018, 0.200))], 0.0042, brass, sides=20)]
    foot = lathe("lamp_collar", [(0.0095, 0.0295), (0.0095, 0.0325), (0.0080, 0.0345), (0.0042, 0.0350)], [brass], 32)
    parts.append(shift(foot, LAMP.x, LAMP.y + 0.022, LAMP.z))
    for x in (-0.078, 0, 0.078):
        pedal = prism("pedal", stadium((x, -0.055), (x, 0.045), 0.0165, 14), 0.036, 0.0425, silver, 0.0024, 4)
        parts.append(pedal)
        parts.append(shift(box("pedal_arm", (0.012, 0.050, 0.006), (0, 0, 0), silver, 0.001), x, 0.052, 0.040))
    return parts


def build_piano(loc):
    result = []
    for name, parts in (("d_piano", build_body()), ("d_piano_keys", build_keys()),
                        ("d_piano_things", build_lamp_and_speaker()), ("d_piano_metal", build_metal())):
        obj = join(name, parts)
        obj.data.transform(TURN)
        obj.location = loc
        result.append(obj)
    return result


def build_painting(loc):
    """A stretched canvas; the picture continues around the edges."""
    w, h, deep = 0.90, 0.62, 0.028
    mat = material("starry_canvas", rough=0.72, color_map=TEX / "starry_night.jpg", specular=0.3)
    x, z, e = w / 2, h / 2, deep * 0.9
    # Seen from the room: left is +X. Each corner is a place on the wall and one in the picture.
    quads = [[((x, deep, -z), (0, 0)), ((-x, deep, -z), (1, 0)), ((-x, deep, z), (1, 1)), ((x, deep, z), (0, 1))]]
    for (ax, az, au, av), (bx, bz, bu, bv) in (((x, -z, 0, 0), (x, z, 0, 1)), ((x, z, 0, 1), (-x, z, 1, 1)), ((-x, z, 1, 1), (-x, -z, 1, 0)), ((-x, -z, 1, 0), (x, -z, 0, 0))):
        du, dv = (e / w * (1 if au == 0 else -1), 0) if au == bu else (0, e / h * (1 if av == 0 else -1))
        quads.append([((ax, deep, az), (au, av)), ((bx, deep, bz), (bu, bv)), ((bx, 0.001, bz), (bu + du, bv + dv)), ((ax, 0.001, az), (au + du, av + dv))])
    mesh = bpy.data.meshes.new("d_painting")
    mesh.from_pydata([c[0] for q in quads for c in q], [], [tuple(range(i * 4, i * 4 + 4)) for i in range(5)])
    layer = mesh.uv_layers.new(name="UVMap")
    for i, corner in enumerate(c for q in quads for c in q):
        layer.data[i].uv = corner[1]
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        if poly.normal.dot(poly.center - Vector((0, 0.01, 0))) < 0:
            poly.flip()
    obj = bpy.data.objects.new("d_painting", mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    return obj
