"""Detailed models for the two chairs, measured from their product pages:
IKEA FLINTAN (black, with armrests) at the desk and IKEA MALSKAR / LOBERGET (cream seat,
white frame) at the piano. Uses the helpers in detail.py.

Origin on the floor under the column; the person sitting looks towards +Y.
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from desk_things import shift
from detail import GEN, box, box_uv, join, lathe, material, mesh_object, prism, rounded_rect, tube

ACROSS = Matrix.Rotation(math.pi / 2, 4, "Y")  # turns +Z into +X, for wheels


def oval(a, half_w, up, down, n_up, n_down):
    """A point on a rounded outline that can have a different upper and lower half."""
    c, s = math.cos(a), math.sin(a)
    n, half_h = (n_up, up) if s >= 0 else (n_down, down)
    return half_w * math.copysign(abs(c) ** (2 / n), c), half_h * math.copysign(abs(s) ** (2 / n), s)


def skin(name, rings, mats, closed=True, bevel=0.0):
    """Quads between rings of equal length. A ring of one point closes the end."""
    bm = bmesh.new()
    rows = [[bm.verts.new(p) for p in ring] for ring in rings]
    for a, b in zip(rows, rows[1:]):
        n = max(len(a), len(b))
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            corners = list(dict.fromkeys([a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]))
            bm.faces.new(corners)
    return mesh_object(name, bm, mats, bevel)


def caster(angle, stem_top, r, shell, rim, hub):
    """Two wheels under a hood; the stem is at the origin and the wheels trail behind it."""
    trail, half = 0.016, 0.0225
    parts = []
    for s in (-1, 1):
        wheel = lathe("wheel", [(0.0, 0.0165), (r * 0.70, 0.0160), (r * 0.77, 0.0148), (r * 0.80, 0.0148), (r * 0.95, 0.0138),
                                (r, 0.0110), (r, 0.0030), (r * 0.94, 0.0), (0.0, 0.0)], [rim, hub], 40, lambda k: 1 if k < 2 else 0)
        wheel.data.transform(Matrix.Diagonal((1, 1, s, 1)))
        if s < 0:
            wheel.data.flip_normals()
        wheel.data.transform(Matrix.Translation((s * 0.0050, -trail, r)) @ ACROSS)
        parts.append(wheel)
    arc = [math.radians(a) for a in range(-8, 173, 9)]
    outer, inner = r + 0.0050, r + 0.0018
    band = [(math.cos(a) * outer, math.sin(a) * outer) for a in arc] + [(math.cos(a) * inner, math.sin(a) * inner) for a in arc[::-1]]
    web = [(math.cos(a) * outer, math.sin(a) * outer) for a in arc] + [(-r * 0.5, -r * 0.3), (r * 0.5, -r * 0.3)]
    for name, outline, w in (("hood", band, half), ("web", web, 0.0042)):
        part = prism(name, outline, -w, w, shell, 0.0012)
        # Outline x runs along Y, outline y along Z, the extrusion along X.
        part.data.transform(Matrix.Translation((0, -trail, r)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        parts.append(part)
    low = r + outer * 0.86
    parts.append(lathe("stem", [(0.0095, low - 0.006), (0.0095, low + 0.004), (0.0070, low + 0.005), (0.0070, stem_top)], [shell], 24))
    for part in parts:
        part.data.transform(Matrix.Rotation(angle, 4, "Z"))
    return parts


def star_base(reach, arm_w, arm_h, z_hub, z_tip, r, shell, wheel_shell, rim, hub, turn, wheel_turns):
    """Five arms with a caster under each; z_hub and z_tip are the middle of the arm."""
    parts = []
    for i, wheel_turn in enumerate(wheel_turns):
        a = turn + i * math.tau / 5
        start, end = Vector((0.018, 0, z_hub)), Vector((reach + 0.016, 0, z_tip))
        tilt = Matrix.Rotation(math.atan2(z_hub - z_tip, end.x - start.x), 4, "Y")
        arm = box("arm", ((end - start).length, arm_w, arm_h), (0, 0, 0), shell, 0.0045, None, 3)
        arm.data.transform(Matrix.Translation((start + end) / 2) @ tilt)
        wheels = caster(wheel_turn, z_tip - arm_h / 2 + 0.004, r, wheel_shell, rim, hub)
        for wheel in wheels:
            shift(wheel, reach)
        for part in [arm, *wheels]:
            part.data.transform(Matrix.Rotation(a, 4, "Z"))
            parts.append(part)
    return parts


# --- FLINTAN ---------------------------------------------------------------------------

BACK_LOW, BACK_H = 0.385, 0.66
# The back from the side: height above its lower edge, and how far it is behind the lumbar curve.
_curve = np.polyfit([0, 0.045, 0.12, 0.227, 0.318, 0.44, 0.56, 0.66], [-0.106, -0.055, -0.015, 0, -0.009, -0.040, -0.094, -0.145], 5)


def back_point(x, h, off=0.0):
    """A point on the back's middle surface, `off` metres towards the person sitting."""
    slope = float(np.polyval(np.polyder(_curve), h))
    n = Vector((-0.070 * x / 0.23 ** 2 * 0.5, 1, -slope)).normalized()
    return Vector((x, -0.212 + float(np.polyval(_curve, h)) + 0.035 * (x / 0.23) ** 2, BACK_LOW + h)) + n * off


def build_desk_chair(loc, turn):
    cloth = material("chair_cloth", rough=0.92, color_map=GEN / "chair_cloth.jpg", specular=0.25)
    steel = material("chair_steel", (0.021, 0.021, 0.022), 0.42)
    plastic = material("chair_plastic", (0.020, 0.020, 0.021), 0.55)
    rubber = material("chair_rubber", (0.30, 0.30, 0.31), 0.55)
    net = material("chair_net", rough=0.85, color_map=GEN / "chair_net.png", specular=0.2)
    tex = next(n for n in net.node_tree.nodes if n.type == "TEX_IMAGE")
    net.node_tree.links.new(tex.outputs["Alpha"], net.node_tree.nodes["Principled BSDF"].inputs["Alpha"])
    n = 120
    angles = [i * math.tau / n for i in range(n)]
    parts = star_base(0.312, 0.026, 0.044, 0.112, 0.092, 0.0275, steel, plastic, rubber, plastic, 0.31, (0.6, 2.2, -0.9, 3.3, 1.4))
    parts.append(lathe("column", [(0.0, 0.070), (0.028, 0.070), (0.030, 0.074), (0.030, 0.138), (0.0265, 0.142), (0.0265, 0.292), (0.0250, 0.296),
                                  (0.0150, 0.296), (0.0150, 0.352), (0.0, 0.352)], [steel], 48))
    # Tilt mechanism, its lever, and the bars that carry the back.
    parts.append(box("tilt", (0.150, 0.230, 0.040), (0, -0.015, 0.357), plastic, 0.010, None, 3))
    parts.append(box("plate", (0.300, 0.260, 0.010), (0, 0.0, 0.378), plastic, 0.002))
    for path, radius in (([(0.070, 0.045, 0.356), (0.170, 0.055, 0.352), (0.205, 0.062, 0.344), (0.222, 0.070, 0.330)], 0.0045),
                         ([(0.216, 0.067, 0.336), (0.224, 0.071, 0.326), (0.243, 0.080, 0.302)], 0.0080)):
        parts.append(tube("lever", path, radius, plastic, sides=14))
    for s in (-1, 1):
        path = [(s * 0.045, -0.105, 0.360), (s * 0.045, -0.165, 0.362), (s * 0.045, -0.200, 0.374), (s * 0.045, -0.228, 0.402), (s * 0.045, -0.236, 0.440)]
        parts.append(tube("back_bar", path, 0.0085, steel, sides=16))

    # Seat: a cushion with a soft front edge, and the seam around it.
    def seat(inset, z, over=0.0):
        ring = []
        for a in angles:
            x, y = oval(a, 0.232 - inset, 0.255 - inset, 0.225 - inset, 2.9, 3.4)
            y += 0.010
            z1 = z + 0.007 * (x / 0.23) ** 2 - 0.034 * max(0, (y - 0.10) / 0.165) ** 2 + 0.010 * max(0, (-y - 0.06) / 0.16) ** 2
            ring.append(Vector((x * (1 + over), y * (1 + over), z1)))
        return ring

    rows = [(0.200, 0.377), (0.060, 0.377), (0.022, 0.380), (0.006, 0.389), (0.0008, 0.402), (0.0, 0.412), (0.0018, 0.424), (0.0080, 0.437),
            (0.0200, 0.447), (0.0400, 0.4530), (0.0750, 0.4560), (0.1200, 0.4565), (0.1700, 0.4560), (0.2100, 0.4555)]
    rings = [seat(*r) for r in rows]
    parts.append(skin("seat", [*rings, [Vector((0, 0.010, 0.4555))]], [cloth]))
    seam = seat(0.0, 0.411, 0.0025)
    parts.append(tube("seam", [*seam, seam[0]], 0.0016, cloth, sides=8))

    # Back: a padded frame around an oval opening, solid below it.
    def edge(a, k):
        """From the opening (k = 0) to the outer edge (k = 1)."""
        ix, iy = oval(a, 0.186, 0.262, 0.228, 2.9, 2.2)
        ox, oy = oval(a, 0.231, 0.335, 0.325, 2.7, 2.5)
        return ix + (ox - ix) * k, (0.362 + iy) + ((0.325 + oy) - (0.362 + iy)) * k

    steps = [0, 0.02, 0.07, 0.16, 0.30, 0.45, 0.60, 0.74, 0.86, 0.94, 0.985, 1]
    thick = [0.0010, 0.0045, 0.0070, 0.0085, 0.0095, 0.0100, 0.0105, 0.0110, 0.0105, 0.0085, 0.0050, 0.0010]
    loop = [(k, t) for k, t in zip(steps, thick)] + [(k, -t) for k, t in zip(steps[::-1], thick[::-1])]
    sections = [[back_point(*edge(a, k), t) for k, t in loop] for a in angles]
    parts.append(skin("back", [*sections, sections[0]], [cloth]))
    bpy.context.view_layer.objects.active = parts[-1]
    welt = [back_point(*edge(a, 1.004)) for a in angles]
    parts.append(tube("welt", [*welt, welt[0]], 0.0020, cloth, sides=8))
    # Three firmer bands across the opening, at the lower back.
    for h in (0.252, 0.281, 0.310):
        columns = []
        for i in range(25):
            s = math.asin((h - 0.362) / 0.228) if h < 0.362 else 0
            half = 0.186 * abs(math.cos(s)) ** (2 / 2.2) + 0.006
            x = half * (i / 12 - 1)
            columns.append([back_point(x, h + dh, off) for dh, off in ((-0.0080, 0.0018), (0.0080, 0.0018), (0.0080, -0.0018), (-0.0080, -0.0018))])
        parts.append(skin("band", columns, [cloth]))

    # Armrests: a pad on a bent steel tube that runs under the seat.
    for s in (-1, 1):
        bend, r = [], 0.055
        for i in range(9):
            a = math.radians(11.25 * i)
            bend.append((s * (0.283 - r + r * math.cos(a)), -0.012, 0.372 + r - r * math.sin(a)))
        parts.append(tube("arm_tube", [(s * 0.283, -0.012, 0.668), (s * 0.283, -0.012, 0.55), *bend, (s * 0.120, -0.012, 0.372)], 0.0115, steel, sides=20))
        pad = prism("arm_pad", rounded_rect(0.074, 0.235, 0.034, 10, s * 0.281, 0.0), 0.664, 0.691, plastic, 0.0080, 4)
        parts.append(pad)
    for part in parts:
        if part.data.materials[0] is cloth:
            box_uv(part, 0.10)

    # The net itself is see-through, so it is an object of its own, without a light map.
    fill = [[back_point(*(Vector((0, 0.362)) + (Vector(edge(a, 0.02)) - Vector((0, 0.362))) * k)) for a in angles] for k in (1, 0.8, 0.6, 0.4, 0.2)]
    mesh = skin("net", [*fill, [back_point(0, 0.362)]], [net])
    layer = mesh.data.uv_layers.new(name="UVMap")
    for loop_ in mesh.data.loops:
        co = mesh.data.vertices[loop_.vertex_index].co
        layer.data[loop_.index].uv = (co.x / 0.0384, co.z / 0.0384)
    out = [join("d_chair_desk", parts, loc), join("d_chair_net", [mesh], loc)]
    for obj in out:
        obj.data.transform(Matrix.Rotation(turn, 4, "Z"))
    return out


# --- MALSKAR / LOBERGET ----------------------------------------------------------------

def build_piano_chair(loc, turn):
    cream = material("shell_cream", (0.64, 0.535, 0.375), 0.42)
    white = material("chair_white", (0.74, 0.735, 0.70), 0.38)
    dark = material("chair_steel", (0.021, 0.021, 0.022), 0.42)
    seat = 0.428
    parts = star_base(0.298, 0.031, 0.036, 0.098, 0.084, 0.0250, white, white, white, white, 0.12, (2.8, -0.5, 1.1, 0.2, 2.0))
    parts.append(lathe("column", [(0.0, 0.066), (0.034, 0.066), (0.036, 0.070), (0.0360, 0.100), (0.0330, 0.120), (0.0260, 0.130), (0.0215, 0.134),
                                  (0.0215, 0.335), (0.0205, 0.338), (0.0145, 0.338)], [white], 48))
    parts.append(lathe("lift", [(0.0140, 0.330), (0.0140, 0.378), (0.0, 0.378)], [dark], 32))
    parts.append(lathe("cup", [(0.0, 0.374), (0.0220, 0.374), (0.0240, 0.377), (0.0240, 0.390), (0.0700, 0.400), (0.1060, 0.4110), (0.1080, 0.4150), (0.0, 0.4150)], [white], 48))
    for path, radius in (([(-0.015, 0.0, 0.392), (-0.110, 0.012, 0.394), (-0.150, 0.020, 0.386)], 0.0040), ([(-0.142, 0.018, 0.388), (-0.215, 0.034, 0.372)], 0.0075)):
        parts.append(tube("lever", path, radius, white, sides=14))

    STEPS = 40
    # The shell: a flat seat whose edge sweeps up into the back, as rings around the seat.
    n, front, back, half = 168, 0.215, -0.315, 0.262

    def rim(a):
        x, y = oval(a, half, front + 0.045, -back - 0.045, 2.7, 2.15)
        y -= 0.045
        s = (front - y) / (front - back)
        return Vector((x, y, seat - 0.012 + 0.392 * max(0, s) ** 1.22))

    def floor(a, k):
        x, y = oval(a, 0.158 * k, 0.166 * k, 0.150 * k, 2.7, 2.4)
        return Vector((x, y - 0.004, seat - 0.004 * (1 - k * k)))

    def wall(a, t):
        f, r = floor(a, 1), rim(a)
        flat = Vector((r.x - f.x, r.y - f.y, 0))
        rise = max(0, r.z - seat)
        away = flat.normalized()
        p1 = f + away * min(0.075, flat.length * 0.62)
        p2 = Vector((r.x, r.y, 0)) - away * (0.012 + 0.27 * rise) + Vector((0, 0, seat + (r.z - seat) * (0.62 if rise else 0.3)))
        return f * (1 - t) ** 3 + p1 * 3 * t * (1 - t) ** 2 + p2 * 3 * t * t * (1 - t) + r * t ** 3

    angles = [i * math.tau / n for i in range(n)]
    lift = Vector((0, 0, 0.0022))  # the seat pad stands up a little
    rings = [[floor(a, k) + lift for a in angles] for k in (0.25, 0.5, 0.72, 0.88, 0.955, 0.972)] + [[floor(a, 0.985) for a in angles]]
    rings += [[wall(a, t / STEPS) for a in angles] for t in range(1, STEPS + 1)]
    # The outer edge folds over, which makes the shell look thick.
    for out, down in ((0.0060, 0.0010), (0.0110, 0.0050), (0.0130, 0.0110), (0.0120, 0.0200)):
        ring = []
        for a in angles:
            r, before = rim(a), wall(a, 0.93)
            along = (r - before).normalized()
            under = along.cross(Vector((-math.sin(a), math.cos(a), 0))).normalized()
            if under.z > 0:
                under = -under
            away = Vector((r.x - 0, r.y + 0.045, 0)).normalized()
            ring.append(r + (along * 0.5 + away * 0.5).normalized() * out + (under * 0.7 + Vector((0, 0, -0.3))).normalized() * down)
        rings.append(ring)
    bm = bmesh.new()
    rows = [[bm.verts.new(Vector((0, -0.004, seat - 0.004)) + lift)]] + [[bm.verts.new(p) for p in ring] for ring in rings]
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new(list(dict.fromkeys([a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]])))

    # The opening at the lower back: remove what is inside, then slide the ragged edge along
    # the surface until it lies on the outline.
    def ratio(p):
        """Below 1 inside the opening."""
        return (abs(p.x / 0.158) ** 2.7 + abs((p.z - seat - 0.074) / 0.0600) ** 2.7) ** (1 / 2.7)

    walls = rows[-4 - STEPS:-4]
    spot = {v: (angles[i], (t + 1) / STEPS) for t, row in enumerate(walls) for i, v in enumerate(row) if v.co.y < -0.06}
    gone = {v for v in spot if ratio(v.co) < 1}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(v in gone for v in f.verts)], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    border = {v for v in bm.verts if v.is_boundary and v in spot and ratio(v.co) < 2}
    start = {v: v.co.copy() for v in border}
    for v in border:
        a, t = spot[v]
        for _ in range(12):
            r, da, dt = ratio(wall(a, t)), 1e-3, 1e-3
            ga, gt = (ratio(wall(a + da, t)) - r) / da, (ratio(wall(a, t + dt)) - r) / dt
            sa, st = 0.27, 0.35  # metres per radian and per unit of t, so both count alike
            size = (ga / sa) ** 2 + (gt / st) ** 2
            a, t = a + (1 - r) * ga / sa ** 2 / size, t + (1 - r) * gt / st ** 2 / size
        v.co = wall(a, t)
    # Spread the shift over the neighbours, fading out.
    done, share = set(border), 1.0
    shift_of = {v: v.co - start[v] for v in border}
    for _ in range(4):
        share *= 0.72
        near = {e.other_vert(v) for v in done for e in v.link_edges} - done
        moves = {}
        for v in near:
            known = [shift_of[o] for o in (e.other_vert(v) for e in v.link_edges) if o in done]
            moves[v] = sum(known, Vector()) / len(known) * share
        for v, move in moves.items():
            v.co += move
            shift_of[v] = move
        done |= near
    shell = mesh_object("shell", bm, [cream])
    if shell.data.polygons[0].normal.z < 0:
        shell.data.flip_normals()
    bpy.context.view_layer.objects.active = shell
    shell.select_set(True)
    for kind, name in (("SOLIDIFY", "thick"), ("BEVEL", "round")):
        mod = shell.modifiers.new(name, kind)
        if kind == "SOLIDIFY":
            mod.thickness, mod.offset = 0.0062, -1
        else:
            mod.width, mod.segments, mod.limit_method, mod.angle_limit = 0.0018, 3, "ANGLE", math.radians(50)
        bpy.ops.object.modifier_apply(modifier=name)
    shell.data.shade_smooth()
    shell.select_set(False)
    parts.append(shell)
    chair = join("d_chair_piano", parts, loc)
    chair.data.transform(Matrix.Rotation(turn, 4, "Z"))
    return chair
