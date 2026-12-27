"""Detailed model of the wire rack beside the desk and the pins on it. Uses the helpers in detail.py.
Local axes match the room: the wall is behind, at Y = 0.
"""

import json
import math

from mathutils import Matrix, Vector

from detail import GEN, box, item, join, lathe, material, prism, tag, tube
from lanyard import CARD_H, build_lanyard
from pins import LANYARD, PINS

# IKEA GREJIG: 58 x 59 cm, 8.5 cm deep at the ledge.
W, H, D = 0.58, 0.59, 0.085
FRAME, WIRE = 0.0035, 0.0016  # radius
MESH = -0.020  # how far the wires stand in front of the wall
CELLS = 17
CLASP = 0.0052


def bend(corner, before, after, r, steps=8):
    """Points of a rounded corner between two directions."""
    a, b = before.normalized() * r, after.normalized() * r
    centre = corner - a + b
    return [centre - b * math.cos(t) + a * math.sin(t) for t in (math.pi / 2 * i / steps for i in range(steps + 1))]


def build_rack(loc):
    """One closed bar bent forward at the bottom, with a welded mesh of thin wires. `loc` is its middle, on the wall."""
    coat = material("rack_coat", (0.115, 0.118, 0.122), 0.42, 0.85)
    foot = material("rack_foot", (0.03, 0.03, 0.031), 0.55, 0.2)
    x, top, low, front = W / 2 - FRAME, H / 2 - FRAME, -H / 2 + FRAME, -D + FRAME
    side, up, out = Vector((1, 0, 0)), Vector((0, 0, 1)), Vector((0, -1, 0))
    points = [Vector((0, MESH, top))]
    points += bend(Vector((x, MESH, top)), side, -up, 0.020)
    points += bend(Vector((x, MESH, low)), -up, out, 0.030)
    points += bend(Vector((x, front, low)), out, -side, 0.018)
    points += bend(Vector((-x, front, low)), -side, -out, 0.018)
    points += bend(Vector((-x, MESH, low)), -out, up, 0.030)
    points += bend(Vector((-x, MESH, top)), up, side, 0.020)
    points.append(Vector((0, MESH, top)))
    parts = [tube("frame", points, FRAME, coat)]
    step = 2 * x / CELLS
    lift = FRAME + WIRE * 0.8
    for i in range(1, CELLS):
        at = Vector((-x + i * step, 0, 0))
        wire = [at + Vector((0, MESH - lift, top + 0.002)), *bend(at + Vector((0, MESH - lift, low + lift)), -up, out, 0.030, 6), at + Vector((0, front - 0.002, low + lift))]
        parts.append(tube("down", wire, WIRE, coat, sides=8))
    for i in range(1, round((top - low - 0.03) / step) + 1):
        parts.append(tube("across", [(-x, MESH - lift + 2 * WIRE * 0.8, top - i * step), (x, MESH - lift + 2 * WIRE * 0.8, top - i * step)], WIRE, coat, sides=8))
    middle = (MESH + front) / 2 - 0.006
    parts.append(tube("ledge", [(-x, middle, low + lift - 2 * WIRE * 0.8), (x, middle, low + lift - 2 * WIRE * 0.8)], WIRE, coat, sides=8))
    for sx in (-1, 1):
        for z in (top - 0.045, low + 0.085):
            parts.append(box("foot", (0.013, -MESH + 0.004, 0.022), (sx * (x - 0.005), (MESH - 0.004) / 2, z), foot, 0.003))
    return join("d_rack", parts, loc)


def clasps(outline, size):
    """Where the clasps go: two side by side or one above the other, where they do not stick out."""
    def covered(x, y):
        """Whether a point is behind the pin."""
        inside = False
        for (ax, ay), (bx, by) in zip(outline, outline[1:] + outline[:1]):
            if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
                inside = not inside
        return inside

    w, h = size
    for spots in ([(-0.24 * w, 0), (0.24 * w, 0)], [(-0.24 * w, -0.24 * h), (-0.24 * w, 0.24 * h)], [(0, 0)]):
        if all(covered(x + 1.4 * CLASP * math.cos(k), y + 1.4 * CLASP * math.sin(k)) for x, y in spots for k in range(6)):
            return spots
    return [(0, 0)]


def build_pins(loc):
    """Soft patches with a glossy sticker, cut to the shape of each logo, and two clasps behind the wires."""
    brass = material("pin_brass", (0.66, 0.50, 0.24), 0.32, 1.0)
    vinyl = material("pin_sticker", rough=0.30, color_map=GEN / "pins.png")
    shapes = json.loads((GEN / "pins.json").read_text())
    thick = 0.0030
    front = MESH - FRAME - 2.4 * WIRE  # they lie against the wires
    parts, items = [], []
    for i, ((_, title, note, _, (x, z), turn), shape) in enumerate(zip(PINS, shapes)):
        patch = prism("pin", shape["outline"], 0, thick, vinyl, 0.0005, 3)
        layer = patch.data.uv_layers.get("UVMap") or patch.data.uv_layers.new(name="UVMap")
        (u, v), (du, dv) = shape["uv"]
        blank = Vector((u - (shape["size"][0] / 2 + 0.002) * du, v))  # beside the logo, all white
        for face in patch.data.polygons:
            for k in face.loop_indices:
                co = patch.data.vertices[patch.data.loops[k].vertex_index].co
                layer.data[k].uv = (u + co.x * du, v + co.y * dv) if face.normal.z > 0.5 else blank
            face.use_smooth = abs(face.normal.z) < 0.99  # no soft creases across the flat sides
        pin = [patch]
        for x_, y_ in clasps(shape["outline"], shape["size"]):
            clasp = lathe("clasp", [(0, -0.0100), (0.0030, -0.0100), (CLASP, -0.0085), (CLASP, -0.0070), (0.0016, -0.0062), (0.0016, 0)], [brass], 20)
            clasp.data.transform(Matrix.Translation((x_, y_, 0)))
            pin.append(clasp)
        # From lying on its back to standing in front of the wall.
        place = Matrix.Translation((x, front, z)) @ Matrix.Rotation(math.radians(turn), 4, "Y") @ Matrix.Rotation(math.radians(90), 4, "X")
        for part in pin:
            part.data.transform(place)
        parts += tag(pin, i + 1)
        lean = math.radians(turn)
        items.append(item(title, note, Vector(loc) + Vector((x, front - thick / 2, z)), (0, -1, 0), (math.sin(lean), 0, math.cos(lean))))
    # The lanyard hangs over the front bar, between two wires.
    hook = Vector((-W / 2 + FRAME + 14.5 * (W - 2 * FRAME) / CELLS, -D + FRAME, -H / 2 + FRAME))
    lanyard, card, face = build_lanyard(FRAME)
    for part in lanyard:
        part.data.transform(Matrix.Translation(hook))
    parts += tag(lanyard, len(PINS) + 1)
    # In the hand, it is the card that is looked at.
    items.append({**item(*LANYARD, Vector(loc) + hook + card + Vector((0, 0, 0.012)), face), "hold": [0.066, CARD_H + 0.050]})
    return join("d_pins", parts, loc), {"d_pins": items}
