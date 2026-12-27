"""Detailed models for the finished parts of the room.

Every builder returns one joined mesh object, ready for a lightmap. Units are
metres; see greybox.py for the axes and the layout these are placed into.
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
import greybox as gb
import thinkpad_layout as tp

ROOT = Path(__file__).resolve().parent.parent
TEX, GEN = ROOT / "assets/textures", ROOT / "assets/generated"

_mats = {}


def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, *, color_map=None, rough_map=None,
             metal_map=False, normal_map=None, normal_strength=1.0, emit_map=None, emit=None, strength=0.0, specular=0.5):
    if name in _mats:
        return _mats[name]
    mat = _mats[name] = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Specular IOR Level"].default_value = specular

    def image(path, data):
        node = nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(str(path), check_existing=True)
        if data:
            node.image.colorspace_settings.name = "Non-Color"
        return node.outputs["Color"]

    if color_map:
        links.new(image(color_map, False), bsdf.inputs["Base Color"])
    if rough_map:
        split = nodes.new("ShaderNodeSeparateColor")
        links.new(image(rough_map, True), split.inputs[0])
        links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
        if metal_map:  # in the same picture
            links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])
    if normal_map:
        bump = nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = normal_strength
        links.new(image(normal_map, True), bump.inputs["Color"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    if emit or emit_map:
        bsdf.inputs["Emission Color"].default_value = (*(emit or (1, 1, 1)), 1)
        bsdf.inputs["Emission Strength"].default_value = strength
        if emit_map:
            links.new(image(emit_map, False), bsdf.inputs["Emission Color"])
    return mat


def mesh_object(name, bm, mats, bevel=0.0, segments=2):
    """Turn a bmesh into an object with smooth, crisp-edged shading."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for mat in mats:
        mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, segments
        mod.limit_method, mod.angle_limit = "ANGLE", math.radians(35)
        mod.harden_normals = True
    else:
        mod = obj.modifiers.new("split", "EDGE_SPLIT")
        mod.split_angle = math.radians(35)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    return obj


def crisp_normals(obj):
    """Rebuild shading after a boolean, so flat faces stay flat up to the bevel."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if obj.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=math.radians(50))
    mod = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    mod.keep_sharp, mod.weight = True, 100
    bpy.ops.object.modifier_apply(modifier="normals")
    obj.select_set(False)


def box(name, size, loc, mat, bevel=0.001, rot=None, segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
    obj = mesh_object(name, bm, [mat], bevel, segments)
    if rot is not None:
        obj.data.transform(rot.to_4x4())
    obj.data.transform(Matrix.Translation(loc))
    return obj


def prism(name, outline, z0, z1, mat, bevel=0.0, segments=2, bottom=True):
    """Extrude a 2D outline (x, y) from z0 up to z1. Skip a bottom nobody can see."""
    bm = bmesh.new()
    low = [bm.verts.new((x, y, z0)) for x, y in outline]
    high = [bm.verts.new((x, y, z1)) for x, y in outline]
    if bottom:
        bm.faces.new(low[::-1])
    bm.faces.new(high)
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        bm.faces.new((low[i], low[j], high[j], high[i]))
    return mesh_object(name, bm, [mat], bevel, segments)


def lathe(name, profile, mats, steps=64, mat_at=None):
    """Spin a profile of (radius, z) around Z. mat_at(i) picks a segment's material."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z))
                          for a in (i * math.tau / steps for i in range(steps))])
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(steps):
            j = (i + 1) % steps
            quad = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            corners = list(dict.fromkeys(quad))
            if len(corners) < 3:
                continue  # both rings are points on the axis
            face = bm.faces.new(corners)
            face.material_index = mat_at(k) if mat_at else 0
    # Close profiles that end where they began, so every face knows its outside.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return mesh_object(name, bm, mats)


def tube(name, points, radius, mat, square=False, sides=12):
    """Sweep a round or square section along a list of points."""
    bm = bmesh.new()
    sides = 4 if square else sides
    pts = [Vector(p) for p in points]
    rings, up = [], None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None:
            up = t.orthogonal() if abs(t.y) > 0.9 else t.cross(Vector((0, 1, 0))).normalized()
        up = (up - t * up.dot(t)).normalized()
        side = t.cross(up)
        rings.append([bm.verts.new(p + (up * math.cos(a) + side * math.sin(a)) * radius * (math.sqrt(2) if square else 1))
                      for a in ((k + (0.5 if square else 0)) * math.tau / sides for k in range(sides))])
    for a, b in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return mesh_object(name, bm, [mat], 0.0006 if square else 0.0)


def rounded_rect(w, h, r, steps=6, cx=0.0, cy=0.0):
    pts = []
    for sx, sy, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(steps + 1):
            a = math.radians(start + 90 * i / steps)
            pts.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return pts


def planar_uv(obj, w, d):
    """Map the whole object from straight above onto a w x d artwork."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        co = mesh.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (co.x / w + 0.5, co.y / d + 0.5)


def box_uv(obj, metres):
    """Tile a texture that covers `metres` in real life, from the nearest axis."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        n = [abs(c) for c in poly.normal]
        u, v = ((1, 2), (0, 2), (0, 1))[n.index(max(n))]
        for i in poly.loop_indices:
            co = mesh.vertices[mesh.loops[i].vertex_index].co
            layer.data[i].uv = (co[u] / metres, co[v] / metres)


def tag(parts, number):
    """Mark parts as one item of the object they are joined into, so that the website
    can pick it up on its own. Items count from 1; 0 is everything else."""
    for part in parts:
        layer = part.data.attributes.new("_ITEM", "FLOAT", "POINT")
        layer.data.foreach_set("value", [float(number)] * len(part.data.vertices))
    return parts


def item(title, note, middle=None, front=None, up=(0, 0, 1)):
    """What the website says about one item, and for things to look at closely, where the
    middle is and which way its front and top face."""
    pose = {k: [round(c, 4) for c in v] for k, v in (("middle", middle), ("front", front), ("up", up)) if v is not None}
    return {"title": title, "note": note, **(pose if front is not None else {})}


def join(name, parts, loc=(0, 0, 0)):
    for part in parts:
        if not part.data.uv_layers:
            box_uv(part, 0.5)
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = name
    obj.location = loc
    obj.select_set(False)
    return obj


# --- Room surfaces -----------------------------------------------------------

def plane(name, corners, mat, metres):
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(c) for c in corners])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    box_uv(obj, metres)
    return obj


def window_wall(mat):
    """The wall left of the desk, with the deep opening for the window."""
    x, lo, hi = gb.X0, -gb.WINDOW_W / 2, gb.WINDOW_W / 2
    sill, top, deep = gb.WINDOW_SILL, gb.WINDOW_SILL + gb.WINDOW_H, gb.X0 - gb.WALL_T
    y0, y1, h = gb.Y0, gb.Y1, gb.ROOM_H
    quads = [
        # The wall as a grid around the opening, so its pieces share their corners.
        *[[(x, a, c), (x, b, c), (x, b, d), (x, a, d)] for a, b in ((y0, lo), (lo, hi), (hi, y1))
          for c, d in ((0, sill), (sill, top), (top, h)) if (a, c) != (lo, sill)],
        [(x, lo, sill), (x, hi, sill), (deep, hi, sill), (deep, lo, sill)], [(x, hi, top), (x, lo, top), (deep, lo, top), (deep, hi, top)],
        [(x, hi, sill), (x, hi, top), (deep, hi, top), (deep, hi, sill)], [(x, lo, top), (x, lo, sill), (deep, lo, sill), (deep, lo, top)],
    ]
    mesh = bpy.data.meshes.new("d_wall_window")
    corners = list(dict.fromkeys(c for q in quads for c in q))
    mesh.from_pydata(corners, [], [tuple(corners.index(c) for c in q) for q in quads])
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("d_wall_window", mesh)
    bpy.context.collection.objects.link(obj)
    box_uv(obj, 1.5)
    # Every face must look into the room, or into the opening.
    middle = Vector((x + 1.0, 0, (sill + top) / 2))
    for poly in mesh.polygons:
        if poly.normal.dot(middle - poly.center) < 0:
            poly.flip()
    return obj


def build_surfaces():
    x0, x1, y0, y1, h = gb.X0, gb.X1, gb.Y0, gb.Y1, gb.ROOM_H
    wall = material("wall", rough=0.9, color_map=GEN / "wall_diff.jpg", rough_map=TEX / "beige_wall_001_rough.jpg",
                    normal_map=TEX / "beige_wall_001_nor.jpg", normal_strength=1.0)
    floor = material("floor", rough=0.4, color_map=TEX / "laminate_floor_02_diff.jpg",
                     rough_map=TEX / "laminate_floor_02_rough.jpg", normal_map=TEX / "laminate_floor_02_nor.jpg")
    return [
        plane("d_wall_desk", [(x0, y1, 0), (x1, y1, 0), (x1, y1, h), (x0, y1, h)], wall, 1.5),
        plane("d_wall_door", [(x1, y1, 0), (x1, y0, 0), (x1, y0, h), (x1, y1, h)], wall, 1.5),
        window_wall(wall),
        plane("d_wall_piano", [(x1, y0, 0), (x0, y0, 0), (x0, y0, h), (x1, y0, h)], wall, 1.5),
        plane("d_floor", [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], floor, 1.7),
    ]


# --- IKEA MICKE --------------------------------------------------------------

def build_desk(loc):
    w, d, h, t = gb.DESK_W, gb.DESK_D, gb.DESK_H, 0.03
    hw, hd, under = w / 2, d / 2, h - 0.03
    foil = material("foil", (0.79, 0.79, 0.775), 0.36, rough_map=GEN / "rough_foil.png")
    steel = material("white_steel", (0.78, 0.78, 0.77), 0.32)
    dark = material("gap", (0.05, 0.05, 0.05), 0.8)
    parts = []

    # Top, with the cable hole cut through and its plastic ring.
    hole = Vector((hw - 0.09, hd - 0.085, 0))
    top = box("top", (w, d, t), (0, 0, h - t / 2), foil, 0.0009)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.036, depth=0.2, location=(hole.x, hole.y, h))
    cutter = bpy.context.object
    cutter.data.materials.append(foil)
    mod = top.modifiers.new("hole", "BOOLEAN")
    mod.object, mod.solver = cutter, "EXACT"
    bpy.context.view_layer.objects.active = top
    bpy.ops.object.modifier_apply(modifier="hole")
    bpy.data.objects.remove(cutter)
    crisp_normals(top)
    parts.append(top)
    ring = lathe("ring", [(0.0345, -0.03), (0.0345, 0.0008), (0.0352, 0.0016), (0.0405, 0.0016), (0.0415, 0.0),
                          (0.0358, -0.0002), (0.0358, -0.03), (0.0345, -0.03)], [steel])
    ring.data.transform(Matrix.Translation((hole.x, hole.y, h)))
    parts.append(ring)

    # Left side panel, right block, and the bent steel leg.
    parts.append(box("side", (t, d, under - 0.0006), (-hw + t / 2, 0, under / 2), foil, 0.0009))
    leg_top = 0.605
    parts.append(box("block", (t, d, under - leg_top - 0.0006), (hw - t / 2, 0, (under + leg_top) / 2), foil, 0.0009))
    depth, corner = 0.022, 0.045
    path = [(-hd, leg_top), *((-hd + corner - corner * math.cos(a), corner - corner * math.sin(a))
                              for a in (math.radians(9 * i) for i in range(11))),
            *((hd - corner + corner * math.sin(a), corner - corner * math.cos(a))
              for a in (math.radians(9 * i) for i in range(11))), (hd, leg_top)]
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        a, b = Vector(path[max(i - 1, 0)]), Vector(path[min(i + 1, len(path) - 1)])
        n = Vector((-(b - a).y, (b - a).x)).normalized() * depth
        rings.append([bm.verts.new((x, q[0], q[1])) for x, q in (
            (hw - t, p), (hw, p), (hw, (p[0] + n.x, p[1] + n.y)), (hw - t, (p[0] + n.x, p[1] + n.y)))])
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    parts.append(mesh_object("leg", bm, [steel], 0.0012))

    # Drawers: fronts with 2 mm gaps, dark inside behind them.
    front_h, clear = 0.09, w - 2 * t
    parts.append(box("carcass", (clear, d - 0.05, front_h - 0.012), (0, 0.012, under - front_h / 2), dark, 0))
    parts.append(box("divider", (0.016, d - 0.03, front_h - 0.002), (0, -0.0125, under - front_h / 2), foil, 0.0009))
    parts.append(box("back_rail", (clear, 0.016, 0.14), (0, hd - 0.03, under - 0.07), foil, 0.0006))
    fw = (clear - 0.016) / 2 - 0.004
    for s in (-1, 1):
        parts.append(box("front", (fw, 0.016, front_h - 0.004), (s * (0.008 + 0.002 + fw / 2), -hd + 0.010, under - front_h / 2), foil, 0.0009))
    return join("d_desk", parts, loc)


# --- ThinkPad ----------------------------------------------------------------

def key_outline(cx, cy, w, h):
    """ThinkPad key: rounded top corners and a gently curved lower edge."""
    r, dip = min(0.0016, h * 0.25), min(0.0013, h * 0.12)
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
    pts = [(x1 - r + r * math.cos(a), y1 - r + r * math.sin(a)) for a in (math.radians(22.5 * i) for i in range(5))]
    pts += [(x0 + r - r * math.sin(a), y1 - r + r * math.cos(a)) for a in (math.radians(22.5 * i) for i in range(5))]
    pts += [(x0 + r - r * math.cos(a), y0 + dip + r - r * math.sin(a)) for a in (math.radians(22.5 * i) for i in range(4))]
    span = (x1 - r * 0.6) - (x0 + r * 0.6)
    pts += [(x0 + r * 0.6 + span * i / 10, y0 + dip * (2 * i / 10 - 1) ** 2) for i in range(11)]
    pts += [(x1 - r + r * math.sin(a), y0 + dip + r - r * math.cos(a)) for a in (math.radians(22.5 * i) for i in range(1, 5))]
    return pts


def build_thinkpad(loc, lean=20):
    w, d, z = tp.W, tp.D, tp.DECK_Z
    shell = material("tp_deck", rough=0.47, color_map=GEN / "thinkpad_deck.png", rough_map=GEN / "rough_deck.png", specular=0.28)
    plastic = material("tp_plastic", (0.020, 0.020, 0.021), 0.5)
    key = material("tp_key", (0.017, 0.017, 0.018), 0.42, emit_map=GEN / "thinkpad_legends.png", strength=1.1, specular=0.3)
    well = material("tp_well", (0.01, 0.01, 0.012), 0.7, emit=(0.62, 0.74, 1.0), strength=0.035)
    pad = material("tp_pad", (0.021, 0.021, 0.022), 0.34, specular=0.32)
    red = material("tp_red", (0.42, 0.012, 0.016), 0.65)
    glass = material("tp_bezel", (0.006, 0.006, 0.0065), 0.35)
    screen = material("tp_screen", (0.004, 0.004, 0.004), 0.32, emit_map=GEN / "screen.png", strength=1.6)
    rubber = material("rubber", (0.02, 0.02, 0.02), 0.85)
    parts = []

    # Lower body, with the keyboard well cut into the deck.
    body = prism("body", rounded_rect(w, d, 0.009), 0.0022, z, shell, 0.0011, 3)
    top, bottom = tp.KEYS_TOP + 0.0012, tp.KEYS_TOP - tp.FN_ROW - 5 * tp.ROW - 0.0002
    cut = prism("cut", rounded_rect(tp.KEYS_W + 0.0012, top - bottom, 0.002, cy=(top + bottom) / 2), z - 0.0021, z + 0.01, well)
    pad_y0 = tp.PAD_TOP - tp.BUTTONS_H - tp.PAD_H
    cut2 = prism("cut2", rounded_rect(tp.PAD_W, tp.PAD_TOP - pad_y0, 0.002, cx=tp.PAD_X, cy=(tp.PAD_TOP + pad_y0) / 2), z - 0.0013, z + 0.01, plastic)
    for cutter in (cut, cut2):
        mod = body.modifiers.new("cut", "BOOLEAN")
        mod.object, mod.solver, mod.material_mode = cutter, "EXACT", "TRANSFER"
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier="cut")
        bpy.data.objects.remove(cutter)
    crisp_normals(body)
    planar_uv(body, w, d)
    parts.append(body)
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box("foot", (0.045, 0.008, 0.0024), (sx * 0.11, sy * 0.095, 0.0012), rubber, 0.0004))

    nub = Vector((tp.PAD_X, tp.KEYS_TOP - tp.FN_ROW - 3 * tp.ROW + 0.0008, 0))
    for _, cx, cy, kw, kh, small in tp.keys():
        k = prism("key", key_outline(cx, cy, kw, kh), z - 0.0019, z + 0.0006, key, 0.00035, bottom=False)
        planar_uv(k, w, d)
        parts.append(k)
    ring = lathe("nub_ring", [(0.0056, 0.0), (0.0056, 0.00085), (0.0050, 0.00095), (0.0, 0.00095)], [plastic], 32)
    ring.data.transform(Matrix.Translation((nub.x, nub.y, z)))
    cap = lathe("nub", [(0.0032, 0.0), (0.0034, 0.0016), (0.0040, 0.0021), (0.0041, 0.0026), (0.0036, 0.0030), (0.002, 0.00315), (0.0, 0.0032)], [red], 32)
    cap.data.transform(Matrix.Translation((nub.x, nub.y, z)))
    parts += [ring, cap]

    # Three buttons and the trackpad, each a separate plate with a hairline gap.
    px, by, bw = tp.PAD_X, tp.PAD_TOP - tp.BUTTONS_H / 2, tp.PAD_W - 0.0008
    for i, (cx, share) in enumerate(((-0.33, 0.34), (0.0, 0.32), (0.33, 0.34))):
        parts.append(box("button", (bw * share - 0.0005, tp.BUTTONS_H - 0.0010, 0.0012), (px + cx * bw, by, z - 0.0005), pad, 0.0003))
    parts.append(prism("pad", rounded_rect(bw, tp.PAD_H - 0.0006, 0.0016, cx=px, cy=pad_y0 + tp.PAD_H / 2 + 0.0002), z - 0.0012, z - 0.0001, pad, 0.0002))

    # Hinge bar and lid. The lid is built upright, then leaned back around the hinge.
    hy, hz = d / 2 - 0.0085, z + 0.0012
    parts.append(tube("hinge", [(-0.118, hy, hz), (0.118, hy, hz)], 0.0042, plastic, sides=24))
    lh, lt = 0.2145, 0.0062
    lid = []

    def upright(obj):  # drawn flat as (x, height, depth), stood up to face -Y
        obj.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        lid.append(obj)

    outline = rounded_rect(w, lh, 0.008, cy=lh / 2 + 0.004)
    bump = [(0.052, lh + 0.004), (0.047, lh + 0.0072), (0.044, lh + 0.0078), (-0.044, lh + 0.0078), (-0.047, lh + 0.0072), (-0.052, lh + 0.004)]
    split = next(i for i, p in enumerate(outline) if p[0] < 0)
    outline = outline[:split] + bump + outline[split:]
    upright(prism("lid", outline, -lt, -0.0008, plastic, 0.0010, 3))
    inner = [(x * 0.985, 0.004 + (y - 0.004) * 0.985 + 0.0015) for x, y in rounded_rect(w, lh, 0.008, cy=lh / 2 + 0.004)]
    upright(prism("bezel", inner, -0.0012, 0.0, glass, 0.0004))
    sw, sh = 0.3016, 0.1885
    sy = 0.004 + lh - 0.0095 - sh / 2
    panel = box("panel", (sw, sh, 0.0002), (0, sy, 0.00012), screen, 0)
    planar_uv(panel, sw, sh)
    for uv in panel.data.uv_layers["UVMap"].data:
        uv.uv.y -= sy / sh
    upright(panel)
    lens = lathe("lens", [(0.0022, 0.0), (0.0022, 0.0002), (0.0, 0.0002)], [pad], 24)
    lens.data.transform(Matrix.Translation((0, lh + 0.0005, 0)))
    upright(lens)
    turn = Matrix.Translation((0, hy, hz)) @ Matrix.Rotation(math.radians(-lean), 4, "X")
    for obj in lid:
        obj.data.transform(turn)
    return [join("d_thinkpad", parts, loc), join("d_screen", lid, loc)]


# --- Desk lamp ---------------------------------------------------------------

LAMP_HEAD = Vector((0.33, -0.085, 0.665))  # centre of the shade's rim, from the clamp


def build_lamp(loc):
    paint = material("lamp_black", (0.016, 0.016, 0.017), 0.38)
    inner = material("lamp_inner", (0.80, 0.79, 0.76), 0.55)
    steel = material("spring", (0.55, 0.55, 0.56), 0.42, 1.0)
    parts = [
        box("clamp", (0.034, 0.046, 0.020), (0, 0, 0.010), paint, 0.002),
        box("clamp_back", (0.034, 0.010, 0.085), (0, 0.028, -0.024), paint, 0.002),
        box("clamp_low", (0.034, 0.046, 0.008), (0, 0.004, -0.064), paint, 0.002),
    ]
    post = lathe("post", [(0.0, 0.055), (0.009, 0.055), (0.010, 0.053), (0.010, 0.020), (0.014, 0.019), (0.014, 0.0)], [paint], 32)
    parts.append(post)

    foot, elbow = Vector((0, 0, 0.066)), Vector((-0.06, 0, 0.465))
    head = LAMP_HEAD + Vector((0, 0, 0.165))
    wrist = head + Vector((-0.035, 0.008, 0.012))

    def arm(a, b, spring_from, spring_to):
        along = (b - a).normalized()
        side = along.cross(Vector((0, 1, 0))).normalized() * 0.0125
        for s in (-1, 1):
            parts.append(tube("bar", [a + side * s, b + side * s], 0.0032, paint, square=True))
        for y in (-0.0105, 0.0105):
            p, q = a + along * spring_from, a + along * spring_to
            turns, per = 26, 10
            coil = []
            for i in range(turns * per + 1):
                f, ang = i / (turns * per), i * math.tau / per
                coil.append(p + (q - p) * f + Vector((0, y, 0)) + side.normalized() * math.cos(ang) * 0.0042 + Vector((0, 1, 0)) * math.sin(ang) * 0.0042)
            parts.append(tube("spring", coil, 0.0010, steel, sides=6))
            parts.append(tube("wire", [q + Vector((0, y, 0)), q + along * 0.07 + Vector((0, y * 0.6, 0))], 0.0007, steel, sides=5))

    arm(foot, elbow, 0.03, 0.15)
    arm(elbow, wrist, 0.03, 0.15)
    for p, r in ((foot, 0.019), (elbow, 0.021), (wrist, 0.017)):
        for y in (-0.0085, 0.0085):
            disc = lathe("plate", [(0.0, 0.0011), (r - 0.001, 0.0011), (r, 0.0006), (r, -0.0006), (r - 0.001, -0.0011), (0.0, -0.0011)], [paint], 40)
            disc.data.transform(Matrix.Translation(p + Vector((0, y, 0))) @ Matrix.Rotation(math.pi / 2, 4, "X"))
            parts.append(disc)
        bolt = lathe("bolt", [(0.0, 0.015), (0.0035, 0.015), (0.0042, 0.0142), (0.0042, -0.0142), (0.0035, -0.015), (0.0, -0.015)], [steel], 20)
        bolt.data.transform(Matrix.Translation(p) @ Matrix.Rotation(math.pi / 2, 4, "X"))
        parts.append(bolt)

    # Shade: outside profile up to the socket, then back down the white inside.
    curve = [(0.0850, 0.0), (0.0846, 0.006), (0.0835, 0.018), (0.0805, 0.034), (0.0755, 0.050), (0.0685, 0.065),
             (0.0595, 0.078), (0.0495, 0.088), (0.0405, 0.0945), (0.0350, 0.098)]
    socket = [(0.0335, 0.101), (0.0335, 0.150), (0.0320, 0.156), (0.0270, 0.160), (0.0140, 0.163), (0.0, 0.1635)]
    inside = [(0.0, 0.096), (0.0335, 0.0955)] + [(r - 0.0012, z) for r, z in curve[::-1]] + [curve[0]]
    outside = curve + socket
    shade = lathe("shade", outside + inside, [paint, inner], 96, lambda k: 1 if k >= len(outside) - 1 else 0)
    shade.data.transform(Matrix.Translation(LAMP_HEAD))
    parts.append(shade)
    for i in range(14):  # cooling slots around the socket
        a = i * math.tau / 14
        slot = box("slot", (0.0012, 0.0045, 0.030), (0.0335, 0, 0.126), material("gap"), 0)
        slot.data.transform(Matrix.Translation(LAMP_HEAD) @ Matrix.Rotation(a, 4, "Z"))
        parts.append(slot)
    parts.append(tube("neck", [wrist, head + Vector((-0.012, 0.002, 0.000)), head + Vector((0, 0, -0.004))], 0.006, paint))
    # Bare metal has no diffuse light to bake, so it stays a separate object.
    metal = [p for p in parts if p.data.materials[0] == steel]
    return [join("d_lamp", [p for p in parts if p not in metal], loc), join("d_lamp_metal", metal, loc)]


def build_bulb(loc):
    glow = material("bulb_glow", (1, 0.8, 0.55), 0.5, emit=(1.0, 0.68, 0.38), strength=60)
    bulb = lathe("d_bulb", [(0.0, 0.0), (0.012, 0.0022), (0.0215, 0.0085), (0.0285, 0.018), (0.030, 0.028), (0.0275, 0.040),
                            (0.0205, 0.052), (0.0145, 0.062), (0.0135, 0.075), (0.0, 0.075)], [glow], 48)
    bulb.location = Vector(loc) + LAMP_HEAD + Vector((0, 0, 0.012))
    # Only for looks: the light itself comes from the lamp_light in the same spot.
    bulb.visible_shadow = bulb.visible_diffuse = bulb.visible_glossy = False
    return bulb
