"""Detailed models for the room itself: window with curtains, door, rug and ceiling.
Uses the helpers in detail.py.

The window and the door are built with the viewer at -Y and X to their right, then
turned onto their wall.
"""

import math
import random

import bpy
from mathutils import Matrix, Vector

import greybox as gb
from desk_things import FACING, sheet, shift, stadium
from detail import GEN, box, join, lathe, material, plane, planar_uv, prism, rounded_rect, tag, tube

RUG_W, RUG_D = 1.45, 1.10  # a little wider than the piano


def bar_frame(name, w, h, bar, y0, y1, mat, bevel, z=0.0):
    """Four bars around a w x h opening; the corners meet square, as on plastic frames."""
    depth, y = y1 - y0, (y0 + y1) / 2
    parts = [box(name, (bar, depth, h), (s * (w - bar) / 2, y, z + h / 2), mat, bevel, segments=3) for s in (-1, 1)]
    parts += [box(name, (w - 2 * bar + 0.001, depth, bar), (0, y, z + e), mat, bevel, segments=3) for e in (bar / 2, h - bar / 2)]
    return parts


# --- Window ------------------------------------------------------------------------

def one_curtain(side, seed):
    """A gathered cotton curtain, tied to the side about two thirds of the way down."""
    rnd = random.Random(seed)
    across, down, height = 220, 80, gb.WINDOW_H - 0.030
    half, tie, folds = gb.WINDOW_W / 2 - 0.005, 0.64, 9.5
    wobble = [(rnd.uniform(0.25, 0.7), rnd.uniform(1.5, 6), rnd.uniform(0, 6.3)) for _ in range(4)]

    def ease(t):
        t = max(0.0, min(1.0, t))
        return t * t * (3 - 2 * t)

    verts, uvs = [], []
    for j in range(down + 1):
        v = j / down
        if v < tie:
            width = 0.062 + (half - 0.064) * (1 - v / tie) ** 0.88
        else:
            width = 0.062 + 0.225 * math.sin(math.pi / 2 * (v - tie) / (1 - tie)) ** 1.2
        header = 1 - ease(v / 0.035)
        near_tie = math.exp(-((v - tie) / 0.06) ** 2)
        size = (0.0060 + 0.0085 * ease(v / 0.30)) * (1 - 0.35 * near_tie) + 0.006 * ease((v - 0.8) / 0.2)
        for i in range(across + 1):
            u = i / across  # 0 at the wall, 1 at the free edge
            phase = math.tau * folds * u + sum(a * math.sin(b * u + 2.2 * v + c) for a, b, c in wobble) * 1.6
            wave = math.sin(phase) + 0.32 * math.sin(2.13 * phase + 1.1) + 0.45 * math.sin(0.47 * phase + 2.0 + 1.3 * v)
            ruffle = 0.0060 * header * math.sin(phase * 2.7 + 0.8)
            y = 0.098 + size * wave + ruffle - 0.030 * ease((v - 0.88) / 0.12) - 0.012 * near_tie * math.sin(math.pi * u)
            x = half - width * u + 0.10 * width / folds * math.cos(phase)
            z = height * (1 - v) + 0.006 + 0.0035 * header * math.sin(phase * 1.7) + 0.004 * v * math.sin(phase * 0.5 + 1)
            verts.append((side * min(x, half), y, max(z, 0.003)))
            uvs.append((u * 0.95, 1 - v * 1.3))
    row = across + 1
    faces = []
    for j in range(down):
        for i in range(across):
            a, b, c, d = j * row + i, j * row + i + 1, (j + 1) * row + i + 1, (j + 1) * row + i
            faces.append((a, d, c, b) if side < 0 else (a, b, c, d))
    mesh = bpy.data.meshes.new("curtain")
    mesh.from_pydata(verts, [], faces)
    look, light = mesh.uv_layers.new(name="UVMap"), mesh.uv_layers.new(name="Lightmap")
    for loop in mesh.loops:
        j, i = divmod(loop.vertex_index, row)
        look.data[loop.index].uv = uvs[loop.vertex_index]
        # Unrolled flat: each curtain fills half of the light map.
        light.data[loop.index].uv = ((0.004 + 0.492 * i / across) + (0.5 if side > 0 else 0), 0.004 + 0.992 * (1 - j / down))
    mesh.materials.append(material("curtain", rough=0.92, color_map=GEN / "curtain.jpg", specular=0.2,
                                    emit_map=GEN / "curtain.jpg", strength=0.05))  # a little light shining through
    mesh.shade_smooth()
    obj = bpy.data.objects.new("curtain", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


# The sash swings out from its upper edge, the lever turns on the sash. Seen from the window's own middle, at its foot.
HINGE, LEVER = Vector((0, 0.186, gb.WINDOW_H - 0.056)), Vector((0.015, 0.158, 0.224))


def build_window():
    white = material("window_white", (0.80, 0.80, 0.79), 0.34)
    dark = material("window_gasket", (0.02, 0.02, 0.021), 0.7)
    night = material("window_night", (0.004, 0.005, 0.008), 0.05, emit_map=GEN / "night.jpg", strength=0.55)
    cloth = material("curtain_tie", (0.50, 0.475, 0.43), 0.92, specular=0.2)
    w, h = gb.WINDOW_W, gb.WINDOW_H
    parts = bar_frame("frame", w - 0.001, h - 0.001, 0.048, 0.172, 0.238, white, 0.0025)
    parts.append(box("rail", (w - 0.09, 0.060, 0.044), (0, 0.205, 0.176), white, 0.0025, segments=3))
    sash = bar_frame("sash", w - 0.100, h - 0.252, 0.046, 0.158, 0.215, white, 0.0040, 0.200)
    seal = bar_frame("seal", w - 0.186, h - 0.338, 0.004, 0.186, 0.200, dark, 0, 0.243)
    clear = material("window_pane", (0.86, 0.88, 0.89), 0.03)
    clear.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.01
    pane = sheet("pane", [((s * (w / 2 - 0.090), 0.192, 0.240), (s * (w / 2 - 0.090), 0.192, h - 0.092)) for s in (-1, 1)], clear)
    parts.append(sheet("night", [((s * (w / 2 - 0.02), 0.205, 0.02), (s * (w / 2 - 0.02), 0.205, h - 0.02)) for s in (-1, 1)], night))
    # Lever at the bottom of the opening pane.
    rose = prism("rose", rounded_rect(0.060, 0.026, 0.006, 5), 0, 0.009, white, 0.0020, 3)
    rose.data.transform(Matrix.Translation((0.015, 0.158, 0.224)) @ FACING)
    lever = prism("lever", stadium((0, 0), (-0.018, 0.092), 0.0085, 10), 0.012, 0.021, white, 0.0028, 4)
    lever.data.transform(Matrix.Translation((0.015, 0.158, 0.224)) @ FACING)
    axle = shift(lathe("pin", [(0.007, 0), (0.007, 0.014)], [white], 20), 0, 0, 0)
    axle.data.transform(Matrix.Translation((0.015, 0.158, 0.224)) @ FACING)
    swings = tag([*sash, *seal, pane, rose], 2) + tag([lever, axle], 3)
    parts.append(tube("rod", [(-w / 2 + 0.001, 0.102, h - 0.050), (w / 2 - 0.001, 0.102, h - 0.050)], 0.0050, white, sides=16))
    for s in (-1, 1):
        band = lathe("tie", [(0.0385, -0.011), (0.0400, -0.008), (0.0405, 0.0), (0.0400, 0.008), (0.0385, 0.011), (0.0360, 0.011), (0.0360, -0.011), (0.0385, -0.011)], [cloth], 48)
        band.data.transform(Matrix.Translation((s * (w / 2 - 0.040), 0.096, (h - 0.030) * 0.36 + 0.006)) @ Matrix.Rotation(math.radians(s * -7), 4, "Y"))
        parts.append(band)
    window = join("d_window", tag(parts, 1) + swings)
    curtain = join("d_curtain", [one_curtain(-1, 4), one_curtain(1, 9)])
    for obj in (window, curtain):
        obj.data.transform(Matrix.Rotation(math.pi / 2, 4, "Z"))
        obj.location = (gb.X0, 0, gb.WINDOW_SILL)
    return [window, curtain]


# --- Door --------------------------------------------------------------------------

def door_parts():
    """Its pieces, the viewer at -Y: casing, jamb, leaf, gap, bead, glass, handle, lock."""
    white = material("door_white", (0.80, 0.80, 0.79), 0.36)
    dark = material("window_gasket", (0.02, 0.02, 0.021), 0.7)
    glass = material("door_frosted", (0.27, 0.29, 0.275), 0.38, specular=0.6)
    brass = material("door_key", (0.40, 0.34, 0.22), 0.5)
    w, h = 0.92, 2.12

    def frame(name, width, top, bar, y0, y1, bevel):
        """Posts to the floor and one bar on top."""
        d, y = y1 - y0, (y0 + y1) / 2
        parts = [box(name, (bar, d, top), (s * (width - bar) / 2, y, top / 2), white, bevel, segments=3) for s in (-1, 1)]
        return parts + [box(name, (width - 2 * bar + 0.001, d, bar), (0, y, top - bar / 2), white, bevel, segments=3)]

    parts = frame("casing", w, h, 0.040, -0.030, 0.001, 0.0030)
    parts += frame("jamb", w - 0.076, h - 0.038, 0.026, -0.018, 0.001, 0.0020)
    lw, lh, stile = w - 0.136, h - 0.076, 0.088
    parts += bar_frame("leaf", lw, lh, stile, -0.026, 0.001, white, 0.0035, 0.008)
    parts.append(box("gap", (w - 0.12, 0.002, h - 0.06), (0, 0.0, h / 2 - 0.03), dark, 0))
    parts += bar_frame("bead", lw - 2 * stile + 0.004, lh - 2 * stile + 0.004, 0.012, -0.020, 0.001, white, 0.0030, 0.008 + stile - 0.002)
    gw, gh = lw - 2 * stile - 0.018, lh - 2 * stile - 0.018
    z0 = 0.008 + stile + 0.009
    parts.append(sheet("glass", [((s * gw / 2, -0.008, z0), (s * gw / 2, -0.008, z0 + gh)) for s in (-1, 1)], glass))

    x, z = lw / 2 - stile / 2, 1.02
    for dz, high in ((0.0, 0.074), (-0.105, 0.074)):  # handle plate, key plate
        plate = prism("plate", stadium((0, -high / 2 + 0.016), (0, high / 2 - 0.016), 0.0160, 14), 0, 0.0090, white, 0.0025, 4)
        plate.data.transform(Matrix.Translation((x, -0.026, z + dz)) @ FACING)
        parts.append(plate)
    bend = [Vector((x, -0.030, z)), Vector((x, -0.058, z))]
    bend += [Vector((x - 0.016 + 0.016 * math.cos(a), -0.058 - 0.016 * math.sin(a), z)) for a in (math.pi / 16 * k for k in range(1, 9))]
    bend += [Vector((x - 0.112, -0.074, z)), Vector((x - 0.120, -0.073, z)), Vector((x - 0.126, -0.069, z)), Vector((x - 0.129, -0.062, z))]
    parts.append(tube("lever", bend, 0.0095, white, sides=28))
    key = lathe("key", [(0.0085, 0.0088), (0.0085, 0.0112), (0.0078, 0.0120), (0.0, 0.0120)], [brass], 32)
    key.data.transform(Matrix.Translation((x, -0.026, z - 0.098)) @ FACING)
    slot = box("slot", (0.0016, 0.0006, 0.009), (x, -0.0383, z - 0.098), dark, 0)
    return parts + [key, slot]


def build_door(loc):
    door = join("d_door", door_parts())
    door.data.transform(Matrix.Rotation(-math.pi / 2, 4, "Z"))
    door.location = loc
    return door


# --- Rug and ceiling ----------------------------------------------------------------

def build_rug(loc):
    pile = material("rug", rough=1.0, color_map=GEN / "rug.jpg", specular=0.1)
    rug = prism("d_rug", rounded_rect(RUG_W, RUG_D, 0.012, 4), 0.0005, 0.0090, pile, 0.0035, 3, bottom=False)
    planar_uv(rug, RUG_W, RUG_D)
    rug.location = loc
    return rug


def build_ceiling(spots):
    """Plain ceiling with a small recessed light at each given place."""
    paint = material("ceiling_paint", (0.76, 0.75, 0.725), 0.95)
    ring = material("spot_ring", (0.80, 0.80, 0.79), 0.4)
    glow = material("spot_glow", (1, 0.9, 0.75), 0.5, emit=(1.0, 0.80, 0.58), strength=9)
    x0, x1, y0, y1, h = gb.X0, gb.X1, gb.Y0, gb.Y1, gb.ROOM_H
    parts = [plane("ceiling", [(x0, y1, h), (x1, y1, h), (x1, y0, h), (x0, y0, h)], paint, 2)]
    for spot in spots:
        trim = lathe("trim", [(0.0300, -0.001), (0.0300, -0.0045), (0.0330, -0.0060), (0.0400, -0.0055), (0.0440, -0.0030), (0.0450, 0.0)], [ring], 48)
        lens = lathe("lens", [(0.0305, -0.0015), (0.0, -0.0016)], [glow], 48)
        parts += [shift(p, spot.x, spot.y, h) for p in (trim, lens)]
    return join("d_ceiling", parts)
