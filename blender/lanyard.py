"""The lanyard with a made-up card, hung over the front bar of the wire rack. Uses the helpers in detail.py.
Local axes match the room: the wall is behind, X to the right, Z up. The origin is the middle of the bar.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from detail import GEN, box, crisp_normals, lathe, material, mesh_object, prism, rounded_rect, tube

# The sheet from draw_lanyard in artwork.py, in pixels.
SHEET_W, SHEET_H, STRAP_PX, MM = 2560, 1024, 160, 8
CARD_L, CARD_S = 1360, 795  # of the card, lying on its side

WIDE, THICK, LONG = 0.020, 0.0009, 0.300  # the strap: how far the rivet hangs under the bar
CARD_W, CARD_H = 0.0520, 0.0889
HOLDER_W, HOLDER_H, HOLDER_T = 0.064, 0.102, 0.0046
TURN = math.radians(-11)  # nothing hangs quite straight


def strap_uv(along, across):
    """Metres from the card's end of the strap, and from its left edge."""
    return along * 1000 * MM / SHEET_W, 1 - across / WIDE * STRAP_PX / SHEET_H


def ribbon(name, path, mat, start=0.0):
    """A flat strap along (y, z, x) points, its width along X, turned a little by each point's last number."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rows, length, before = [], start, None
    for i, (y, z, x, turn) in enumerate(path):
        (ya, za), (yb, zb) = path[max(i - 1, 0)][:2], path[min(i + 1, len(path) - 1)][:2]
        t = Vector((0, yb - ya, zb - za)).normalized()
        out = Vector((0, -t.z, t.y))  # to the front where it goes up
        spin = Matrix.Rotation(turn, 3, "Z")
        middle = Vector((x, y, z))
        length += (middle - before).length if before else 0
        before = middle
        rows.append((length, [bm.verts.new(middle + spin @ (Vector((sx * WIDE / 2, 0, 0)) + out * THICK * so)) for sx, so in ((-1, 0.5), (1, 0.5), (1, -0.5), (-1, -0.5))]))
    # The front reads upwards: its left edge is the upper one on the sheet.
    across = (0, WIDE, WIDE, 0)
    for (la, a), (lb, b) in zip(rows, rows[1:]):
        for k in range(4):
            j = (k + 1) % 4
            face = bm.faces.new((a[k], a[j], b[j], b[k]))
            for loop, (l, c) in zip(face.loops, ((la, across[k]), (la, across[j]), (lb, across[j]), (lb, across[k]))):
                # The end lies over the bar in a plain part of the sheet.
                loop[uv].uv = strap_uv(min(l, 0.3195), min(max(c, 0.0004), WIDE - 0.0004))
    for (l, r), flip in ((rows[0], True), (rows[-1], False)):
        face = bm.faces.new(r[::-1] if flip else r)
        for loop in face.loops:
            loop[uv].uv = strap_uv(0.002, 0.002)
    return mesh_object(name, bm, [mat])


def plain_uv(obj):
    """All of it in the plain colour next to the card on the sheet."""
    layer = obj.data.uv_layers.get("UVMap") or obj.data.uv_layers.new(name="UVMap")
    for loop in layer.data:
        loop.uv = (0.8, 0.4)


def cut(body, tool):
    bpy.context.view_layer.objects.active = body
    mod = body.modifiers.new("cut", "BOOLEAN")
    mod.operation, mod.object, mod.solver = "DIFFERENCE", tool, "EXACT"
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(tool)


def build_lanyard(bar):
    """All parts around the middle of the bar (its radius is `bar`), and where the middle of the card is."""
    fabric = material("lanyard_print", rough=0.62, color_map=GEN / "lanyard.png", specular=0.35)
    paper = material("lanyard_card", rough=0.24, color_map=GEN / "lanyard.png")
    black = material("lanyard_black", (0.016, 0.016, 0.018), 0.42)
    plastic = material("lanyard_plastic", (0.050, 0.063, 0.092), 0.28)
    steel = material("lanyard_steel", (0.60, 0.59, 0.57), 0.24, 1.0)
    r = bar + THICK / 2 + 0.0002
    ease = lambda t: t * t * (3 - 2 * t)

    # Up in front of the bar, over it, and down behind. Both ends meet at the rivet.
    n = 26
    front = [(-r * ease(i / n) - 0.0035 * math.sin(math.pi * i / n), -LONG * (1 - i / n), 0.0030 * (i / n), TURN * (1 - ease(i / n))) for i in range(n)]
    over = [(-r * math.cos(a), r * math.sin(a), 0.0030 - 0.0050 * k / 12, 0) for k in range(13) for a in (math.pi * k / 12,)]
    back = [(r * ease(1 - i / n) + 0.0055 * math.sin(math.pi * i / n) + THICK * 1.05 * i / n, -LONG * i / n, -0.0020 * (1 - i / n), TURN * ease(i / n)) for i in range(1, n + 1)]
    parts = [ribbon("strap", front + over + back, fabric, 0.001)]

    # Everything below hangs from the rivet and is turned a little.
    low = []

    def rivet(z, y):
        head = lathe("rivet", [(0, 0.0021), (0.0016, 0.0020), (0.0030, 0.0014), (0.0037, 0.0004), (0.0038, -0.0002)], [steel], 28)
        head.data.transform(Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.radians(90), 4, "X"))
        low.append(head)

    def fold(z0, z1, depth):
        """A short piece of the strap around a bar at each end."""
        steps = [math.pi * k / 8 for k in range(9)]
        path = [(-depth * math.cos(a), z1 - depth + depth * math.sin(a), 0, 0) for a in steps] + [(-depth * math.cos(a), z0 + depth + depth * math.sin(a), 0, 0) for a in (math.pi + s for s in steps)]
        piece = ribbon("fold", path + [path[0]], fabric, 0.0)
        plain_uv(piece)
        low.append(piece)

    # From the rivet down: a piece of strap into the buckle, the buckle, another piece, the ring.
    fold(-0.0215, 0.0065, 0.0021)
    rivet(-0.0045, -0.0026)
    top = -0.0165
    for z in (top, top - 0.0095, top - 0.0465, top - 0.0535):
        low.append(box("bar", (0.0235, 0.0050, 0.0026), (0, 0, z), black, 0.0008))
    for z0, z1 in ((top + 0.0013, top - 0.0108), (top - 0.0452, top - 0.0548)):
        for sx in (-1, 1):
            low.append(box("side", (0.0024, 0.0062, z0 - z1), (sx * 0.0118, 0, (z0 + z1) / 2), black, 0.0008))
    shell = prism("shell", [(-0.0130, 0), (-0.0130, -0.0230), (-0.0112, -0.0360), (0.0112, -0.0360), (0.0130, -0.0230), (0.0130, 0)], -0.0042, 0.0042, black, 0.0012, 3)
    shell.data.transform(Matrix.Translation((0, 0, top - 0.0100)) @ Matrix.Rotation(math.radians(90), 4, "X"))
    low.append(shell)
    for radius, deep in ((0.0094, 0.0050), (0.0078, 0.0045)):  # where the thumb goes
        press = lathe("press", [(0, deep - 0.0012), (radius * 0.6, deep - 0.0009), (radius * 0.92, deep), (radius, deep - 0.0003), (radius, 0.0038)], [black], 40)
        press.data.transform(Matrix.Translation((0, 0, top - 0.0270)) @ Matrix.Rotation(math.radians(90), 4, "X"))
        low.append(press)
    end = top - 0.0530
    fold(end - 0.0265, end + 0.0040, 0.0021)
    rivet(end - 0.0125, -0.0026)

    # The ring through the fold, and the hook with its swivel.
    ring = end - 0.0252
    arc = [(0.0118 * math.cos(a), 0, ring + 0.0005 - 0.0105 * math.sin(a)) for a in (math.pi * k / 20 for k in range(21))]
    low.append(tube("ring", [(0.0118, 0, ring), *arc, (-0.0118, 0, ring), (0.0118, 0, ring)], 0.0010, steel, sides=10))
    hook = ring - 0.0100
    low.append(tube("eye", [(0.0030 * math.sin(a), 0.0030 * math.cos(a), hook + 0.0005) for a in (math.tau * k / 16 for k in range(17))], 0.0009, steel, sides=8))
    swivel = lathe("swivel", [(0, 0.0020), (0.0026, 0.0016), (0.0031, 0.0004), (0.0031, -0.0030), (0.0022, -0.0042), (0.0022, -0.0056), (0.0029, -0.0062), (0.0029, -0.0078), (0, -0.0084)], [steel], 24)
    swivel.data.transform(Matrix.Translation((0, 0, hook - 0.0010)))
    low.append(swivel)
    loop = [(0.0036 * math.sin(a) * (1 if a < math.pi else 1.15), 0, hook - 0.0195 + 0.0115 * math.cos(a)) for a in (math.tau * k / 28 for k in range(29))]
    low.append(tube("loop", [(y * 0.35, x, z) for x, y, z in loop], 0.0010, steel, sides=10))  # seen from its side

    # The holder: a body with a tab, a slot in it for the hook, and a window for the card.
    slot = hook - 0.0285
    hw, hh, tab, shoulder = HOLDER_W / 2, HOLDER_H, 0.0165, 0.0170
    upper = slot + 0.0060
    foot = slot - 0.0090 - hh
    outline = [(-hw + 0.004 - 0.004 * math.sin(a), foot + 0.004 - 0.004 * math.cos(a)) for a in (math.radians(15 * k) for k in range(7))][::-1]
    outline += [(hw - 0.004 + 0.004 * math.sin(a), foot + 0.004 - 0.004 * math.cos(a)) for a in (math.radians(15 * k) for k in range(7))]
    def side(sx):
        points = [(hw, upper - shoulder - 0.003), (hw - 0.0008, upper - shoulder)]
        points += [(hw - 0.0008 - (hw - 0.0008 - tab) * t, upper - shoulder + shoulder * 0.94 * ease(t)) for t in (k / 10 for k in range(1, 11))]
        points += [(tab - 0.004, upper)]
        return [(sx * x, y) for x, y in points]
    outline += side(1) + side(-1)[::-1]
    body = prism("holder", outline, -HOLDER_T / 2, HOLDER_T / 2, plastic, 0.0011, 3)
    cut(body, prism("slot", rounded_rect(0.0165, 0.0054, 0.0026, 6, 0, slot), -0.01, 0.01, plastic))
    middle = foot + 0.0052 + CARD_H / 2
    cut(body, prism("window", rounded_rect(CARD_W, CARD_H, 0.0032, 6, 0, middle), HOLDER_T / 2 - 0.0011, 0.01, plastic))
    crisp_normals(body)
    card = prism("card", rounded_rect(CARD_W - 0.0002, CARD_H - 0.0002, 0.0031, 6, 0, middle), HOLDER_T / 2 - 0.0013, HOLDER_T / 2 - 0.0007, paper)
    layer = card.data.uv_layers.get("UVMap") or card.data.uv_layers.new(name="UVMap")
    for face in card.data.polygons:
        for k in face.loop_indices:
            co = card.data.vertices[card.data.loops[k].vertex_index].co
            # On the sheet it lies on its left side: up is to the left, and left is at the bottom.
            u, v = 0.5 + co.x / CARD_W, 0.5 - (co.y - middle) / CARD_H
            layer.data[k].uv = ((16 + v * CARD_L) / SHEET_W, (16 + u * CARD_S) / SHEET_H)
    stand = Matrix.Rotation(math.radians(90), 4, "X")
    for part in (body, card):
        part.data.transform(stand)
        low.append(part)

    hang = Matrix.Translation((0, THICK * 0.5, -LONG)) @ Matrix.Rotation(TURN, 4, "Z")
    for part in low:
        part.data.transform(hang)
    return parts + low, hang @ Vector((0, -HOLDER_T / 2, middle)), hang.to_3x3() @ Vector((0, -1, 0))
