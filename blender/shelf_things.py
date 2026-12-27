"""Detailed models for the bookshelf, and what stands on it. Uses the helpers in
detail.py. Local axes match the room: the shelf opens towards -Y.
"""

import math
from functools import partial

import bmesh
import bpy
from mathutils import Matrix, Vector

import books
import courses
import detail as dt
import game_things
import greybox as gb
from desk_things import sheet, shift
from detail import GEN, box, box_uv, item, join, lathe, material, mesh_object, prism, rounded_rect, tag, tube

BOARD, SIDE = 0.022, 0.025
LEVELS = [0.05, 0.42, 0.79, 1.16, 1.53]  # middle of each board
INNER = gb.SHELF_W - 2 * SIDE


def on(level):
    """Height of the top surface of a board."""
    return LEVELS[level] + BOARD / 2


def build_shelf(loc):
    """White sides, birch boards, a thin light strip under each board, and felt boxes below."""
    w, d, h = gb.SHELF_W, gb.SHELF_D, gb.SHELF_H
    foil = material("shelf_foil", (0.79, 0.79, 0.775), 0.68)  # satin, seen from close by
    birch = material("birch", rough=0.45, color_map=GEN / "birch.jpg")
    strip = material("strip_glow", (1.0, 0.8, 0.6), 0.5, emit=(1.0, 0.70, 0.42), strength=42)
    alu = material("strip_alu", (0.55, 0.55, 0.56), 0.4)
    felt = material("felt", rough=0.95, color_map=GEN / "felt.jpg", specular=0.2)
    leather = material("leather", (0.24, 0.115, 0.055), 0.55)
    # The sides stop at the back panel: a hidden strip behind it would bake black and show in the corners.
    parts = [box("side", (SIDE, d - 0.007, h), (s * (w - SIDE) / 2, -0.0035, h / 2), foil, 0.0012) for s in (-1, 1)]
    parts.append(box("back", (w, 0.008, h), (0, d / 2 - 0.004, h / 2), foil, 0))
    parts.append(box("plinth", (INNER, 0.016, LEVELS[0] - BOARD / 2), (0, -d / 2 + 0.030, (LEVELS[0] - BOARD / 2) / 2), foil, 0.0006))
    top = h - BOARD / 2
    for i, z in enumerate([*LEVELS, top]):
        flip, slide = (-1) ** i, 0.3 * ((i * 0.382) % 1)  # each board cut from another part
        board = box("board", (INNER - 0.0004, d - 0.012, BOARD), (0, -0.003, z), birch, 0.0012)
        layer = board.data.uv_layers.new(name="UVMap")
        for poly in board.data.polygons:
            flat = abs(poly.normal.z) > 0.7
            for k in poly.loop_indices:
                co = board.data.vertices[board.data.loops[k].vertex_index].co
                layer.data[k].uv = (0.5 + flip * co.x / 0.9, 0.35 + slide + (co.y if flat else co.z - z) / 0.45)
        parts.append(board)
    for z in [*LEVELS[2:], top]:  # lights for the four upper compartments
        y, under = -d / 2 + 0.028, z - BOARD / 2
        parts.append(box("strip_body", (INNER - 0.03, 0.012, 0.0060), (0, y, under - 0.0028), alu, 0.0006))
        parts.append(box("strip", (INNER - 0.04, 0.0085, 0.0032), (0, y, under - 0.0072), strip, 0))
    for level in (0, 1):
        for s in (-1, 1):
            bw, bd, bh, x, z = 0.350, 0.262, 0.265, s * 0.183, on(level)
            shell = prism("felt_box", rounded_rect(bw, bd, 0.016, 5, x, -0.006), z + 0.0005, z + bh, felt, 0.004, 3)
            box_uv(shell, 0.16)
            rim = prism("felt_rim", rounded_rect(bw + 0.004, bd + 0.004, 0.018, 5, x, -0.006), z + bh - 0.030, z + bh + 0.003, felt, 0.003, 3)
            box_uv(rim, 0.16)
            front = -0.006 - bd / 2 - 0.002
            pull = prism("pull", rounded_rect(0.024, 0.062, 0.006, 5), 0, 0.0026, leather, 0.0007)
            pull.data.transform(Matrix.Translation((x, front, z + bh - 0.040)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
            stud = lathe("stud", [(0.0040, 0.0026), (0.0038, 0.0038), (0.0, 0.0044)], [alu], 20)
            stud.data.transform(Matrix.Translation((x, front, z + bh - 0.018)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
            parts += [shell, rim, pull, stud]
    return join("d_shelf", parts, loc)


# --- Books -------------------------------------------------------------------------

def one_book(entry):
    """A standing book: spine towards -Y, front cover towards +X, corner at the origin."""
    key, _, _, t, h, d, hard, _ = entry
    print_ = material("book_print", rough=0.38, color_map=GEN / "books.jpg")
    return bound(t, h, d, hard, books.cells()[key], books.CELL_H, books.SHEET, print_)


def bound(t, h, d, hard, cell, cell_h, sheet, print_, paper=None, bow=None, plain=None):
    """The same for any print: `cell` is where it is on its sheet, `plain` the column there for the back and the edges."""
    x0, y0, spine_px, cover_px = cell
    sheet_w, sheet_h = sheet
    paper = paper or material("book_paper", (0.70, 0.65, 0.55), 0.9)
    shell, over = (0.0026, 0.0030) if hard else (0.0005, 0.0)
    pages = box("pages", (t - 2 * shell - 0.0002, d - shell - over - 0.0008, h - 2 * over - (0 if hard else 0.0006)),
                (t / 2, (d + shell - over) / 2, h / 2), paper, 0.0002)
    bow = bow or (0.0022 if hard else 0.0008)  # spines are never quite flat
    bm = bmesh.new()
    steps = 8
    outer = [(t * i / steps, -bow * math.sin(math.pi * i / steps)) for i in range(steps + 1)]
    outline = [(0, d)] + outer + [(t, d), (t - shell, d), (t - shell, shell), (shell, shell), (shell, d)]
    low = [bm.verts.new((x, y, 0)) for x, y in outline]
    high = [bm.verts.new((x, y, h)) for x, y in outline]
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((low[i], low[j], high[j], high[i]))
    # Ends of the two boards and of the spine, open in between, where the pages are.
    last = steps + 1  # the spine runs from 1 to here
    for ends in ((0, 1, n - 2, n - 1), (*range(1, last + 1), n - 3, n - 2), (last, last + 1, last + 2, n - 3)):
        bm.faces.new([high[i] for i in ends])
        bm.faces.new([low[i] for i in ends[::-1]])
    cover = mesh_object("cover", bm, [print_])
    layer = cover.data.uv_layers.new(name="UVMap")
    for poly in cover.data.polygons:
        n = poly.normal
        for i in poly.loop_indices:
            co = cover.data.vertices[cover.data.loops[i].vertex_index].co
            up = min(1, max(0, co.z / h))
            if n.x > 0.7 and poly.center.x > t - shell * 0.5:  # front cover
                px = spine_px + co.y / d * cover_px
            elif n.y < -0.5 and poly.center.y < shell * 0.5:  # spine
                px = co.x / t * spine_px
            else:
                px = plain or spine_px * 0.04
            layer.data[i].uv = ((x0 + px) / sheet_w, 1 - (y0 + (1 - up) * cell_h) / sheet_h)
    return [cover, pages]


def one_course(entry):
    """A slim paperback; one that is not finished has a bookmark that far in."""
    key, _, _, t, read, _, tone = entry
    h, d = courses.H, courses.D
    print_ = material("course_print", rough=0.46, color_map=GEN / "courses.png")
    parts = bound(t, h, d, False, courses.cells()[key], courses.CELL_H, courses.SHEET, print_, material("course_paper", (0.78, 0.75, 0.68), 0.9))
    if read < 1:
        parts.append(box("bookmark", (0.0005, 0.017, 0.070), (t * (1 - read), 0.024, h - 0.012), material(f"course_mark_{tone}", courses.RIBBONS[tone], 0.7), 0))
    return parts


def one_nanodegree(entry):
    """A thick volume in linen: gold letters, gilt edges, a round spine with raised bands."""
    key, _, t, _ = entry
    h, d, bow = courses.BIG_H, courses.BIG_D, 0.0058
    cell = courses.big_cells()[key]
    x0, y0, spine_px, _ = cell
    sheet_w, sheet_h = courses.BIG_SHEET
    linen = material("nano_linen", color_map=GEN / "nanodegrees.png", rough_map=GEN / "nanodegrees_orm.png", metal_map=True)
    gilt = material("nano_gilt", (0.62, 0.43, 0.17), 0.34, specular=0.8)
    parts = bound(t, h, d, True, cell, courses.BIG_CELL, courses.BIG_SHEET, linen, gilt, bow, spine_px + 5)
    across, around = 16, 8
    for band in courses.BANDS:
        z = (1 - band) * h
        bm = bmesh.new()
        layer = bm.loops.layers.uv.new("UVMap")
        grid = []
        for i in range(across + 1):
            s = i / across
            out = 0.0019 * min(1, math.sin(math.pi * s) * 4)  # runs out into the boards
            grid.append([bm.verts.new((t * s, 0.0002 - bow * math.sin(math.pi * s) - out * math.sin(math.pi * k / around), z - 0.0031 * math.cos(math.pi * k / around)))
                         for k in range(around + 1)])
        for i in range(across):
            for k in range(around):
                face = bm.faces.new((grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]))
                for loop in face.loops:
                    co = loop.vert.co
                    loop[layer].uv = ((x0 + min(0.93, max(0.07, co.x / t)) * spine_px) / sheet_w, 1 - (y0 + (1 - co.z / h) * courses.BIG_CELL) / sheet_h)
        parts.append(mesh_object("band", bm, [linen]))
        assert sum(p.normal.y * p.area for p in parts[-1].data.polygons) < 0, "the band is inside out"
    return parts


def build_books(loc):
    # key -> title, note, thickness, height, depth, how it is made
    by_key = {key: (title, books.AUTHORS.get(author, author), t, h, d, partial(one_book, entry))
              for entry in books.BOOKS for key, title, author, t, h, d, *_ in [entry] if key not in books.READING}
    by_key |= {key: (title, courses.note(1, big=True), t, courses.BIG_H, courses.BIG_D, partial(one_nanodegree, entry))
               for entry in courses.NANODEGREES for key, title, t, _ in [entry]}
    by_key |= {key: (title, courses.note(read), t, courses.H, courses.D, partial(one_course, entry))
               for entry in courses.COURSES for key, title, _, t, read, *_ in [entry]}
    order = list(by_key)
    left, right = -INNER / 2, INNER / 2
    front = -gb.SHELF_D / 2 + 0.050
    parts, items = [], [None] * len(order)
    alu = material("strip_alu")
    gap = 0.0007

    def place(key, matrix):
        number = 1 + order.index(key)
        title, about, t, h, d, make = by_key[key]
        for part in tag(make(), number):
            part.data.transform(matrix)
            parts.append(part)
        turn = matrix.to_3x3()
        items[number - 1] = item(title, about, Vector(loc) + matrix @ Vector((t / 2, d / 2, h / 2)),
                                 turn @ Vector((1, 0, 0)), turn @ Vector((0, 0, 1)))

    def width(keys):
        return sum(by_key[key][2] + gap for key in keys)

    def row(keys, x, level, nudge):
        for key, dy in zip(keys, nudge):
            place(key, Matrix.Translation((x, front + dy, on(level) + 0.0003)))
            x += by_key[key][2] + gap
        return x

    def lean_on(key, x, level, neighbour, degrees):
        a = math.radians(degrees)
        away = min(by_key[neighbour][3], by_key[key][3] * math.cos(a)) * math.tan(a)
        place(key, Matrix.Translation((x + away, front + 0.002, on(level) + 0.0003)) @ Matrix.Rotation(-a, 4, "Y"))

    def face_out(key, x, level, degrees=11):
        """Turn the cover to the front and rest the book on a small wire stand."""
        t, h, d = by_key[key][2:5]
        lean = Matrix.Translation((x, front + 0.050, on(level) + 0.0100)) @ Matrix.Rotation(math.radians(-degrees), 4, "X")
        place(key, lean @ Matrix.Translation((-d / 2, t, 0)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
        wire = material("lamp_black", (0.016, 0.016, 0.017), 0.38)
        for s in (-1, 1):
            sx = s * d * 0.24
            line = [(sx, -0.010, 0.012), (sx, -0.010, -0.0016), (sx, t + 0.002, -0.0016), (sx, t + 0.002, h * 0.52)]
            leg = [(sx, t + 0.002, h * 0.52), (sx, t + 0.075, -0.0030 + (t + 0.075) * math.tan(math.radians(degrees)))]
            for path in (line, leg):
                w = tube("wire", path, 0.0015, wire, sides=10)
                w.data.transform(lean)
                parts.append(w)

    def bookend(x, level, way, under=False):
        """To the right (1) or to the left (-1) of what it holds, with its foot beside that or under it."""
        parts.append(box("bookend", (0.0014, 0.090, 0.130), (x + way * 0.001, front + 0.065, on(level) + 0.065), alu, 0.0004))
        if not under:
            parts.append(box("bookend_foot", (0.070, 0.090, 0.0012), (x + way * 0.036, front + 0.065, on(level) + 0.0006), alu, 0.0004))

    # Novels on top, work books at eye level; one cover of each faces the room.
    bookend(row(["book_3", "book_4"], left + 0.004, 4, (0.0, 0.003)), 4, 1)
    face_out("book_2", left + 0.300, 4)
    x = row(["book_6", "book_11", "book_14", "book_12", "book_13", "book_10", "book_7", "book_15"], left + 0.004, 3, (0.001, 0.0, 0.0025, 0.002, 0.0, 0.0005, 0.0, 0.0015))
    lean_on("book_8", x, 3, "book_15", 7)
    face_out("book_5", left + 0.402, 3)
    # Courses against the right side: the Nanodegrees on top, the series below, from yellow to purple.
    face_out("react", left + 0.545, 4)
    row(["cloud"], right - 0.004 - width(["cloud"]), 4, (0.0,))
    series = [c[0] for c in courses.COURSES]
    x = right - 0.003 - width(series)
    bookend(x - 0.0003, 3, -1, under=True)
    row(series, x, 3, [0.0014 * ((i * 0.618) % 1) for i in range(len(series))])
    return join("d_books", parts, loc), items


# Where each book lies on the desk, from the middle of its top, and how it is turned (degrees).
ON_DESK = {"book_1": ((-0.160, -0.118), 5), "book_9": ((0.565, -0.122), -9)}
MARKS = {"book_1": (0.62, (0.36, 0.05, 0.04)), "book_9": (0.38, (0.04, 0.16, 0.17))}  # how far read, and the bookmark


def build_reading(desk):
    """The books being read now, lying on the desk with a bookmark in each."""
    parts, items = [], []
    flat = Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))  # cover up, top away from the chair
    for number, entry in enumerate((b for b in books.BOOKS if b[0] in books.READING), 1):
        key, title, author, t, h, d, _, _ = entry
        read, colour = MARKS[key]
        mark = box("bookmark", (0.0005, 0.020, 0.060), (t * (1 - read), d * 0.62, h - 0.012), material(f"mark_{key}", colour, 0.7), 0)
        (x, y), turn = ON_DESK[key]
        place = Matrix.Translation((x, y, 0.0003)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Translation((-d / 2, -h / 2, 0)) @ flat
        for part in tag([*one_book(entry), mark], number):
            part.data.transform(place)
            parts.append(part)
        turned = place.to_3x3()
        items.append({"size": [d, h], **item(title, f"{books.AUTHORS.get(author, author)}. {books.READING[key]}.", Vector(desk) + place @ Vector((t / 2, d / 2, h / 2)),
                          turned @ Vector((1, 0, 0)), turned @ Vector((0, 0, 1)))})
    return join("d_reading", parts, desk), items


# --- Headphones ----------------------------------------------------------------------

def loft(name, rings, mat, bevel=0.0):
    """Skin over a list of rings, each a list of points of equal length."""
    bm = bmesh.new()
    skins = [[bm.verts.new(p) for p in ring] for ring in rings]
    for a, b in zip(skins, skins[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(skins[0][::-1])
    bm.faces.new(skins[-1])
    return mesh_object(name, bm, [mat], bevel)


def build_headphones(loc, turn=24):
    """Black over-ear headphones (after the Sony WH-1000XM3) on a walnut stand."""
    shell = material("hp_shell", (0.022, 0.022, 0.023), 0.52, specular=0.35)
    disc = material("hp_disc", (0.027, 0.027, 0.028), 0.44, specular=0.35)
    soft = material("hp_soft", (0.020, 0.020, 0.021), 0.78, specular=0.25)
    copper = material("hp_copper", (0.52, 0.27, 0.17), 0.35)
    walnut = material("walnut", rough=0.42, color_map=GEN / "walnut.jpg")
    parts, peak, radius = [], 0.246, 0.0790
    middle = peak - 0.0125 - radius

    def section(centre, across, half_t, half_w, n=28):
        """A flat rounded section; `across` is the thin direction, Y the wide one."""
        pts = []
        for i in range(n):
            a = i * math.tau / n
            c, s = math.cos(a), math.sin(a)
            r = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3)
            pts.append(Vector(centre) + Vector(across) * c * r * half_t + Vector((0, 1, 0)) * s * r * half_w)
        return pts

    def arc(deg, r=radius):
        a = math.radians(deg)
        return Vector((r * math.cos(a), 0, middle + r * math.sin(a) * 1.02)), Vector((math.cos(a), 0, math.sin(a)))

    parts.append(loft("band", [section(*arc(a), 0.0042, 0.0125 + 0.0035 * math.sin(math.radians(a))) for a in range(16, 165, 4)], shell))
    parts.append(loft("band_pad", [section(*arc(a, radius - 0.0062), 0.0055 * min(1, (62 - abs(a - 90)) / 14 + 0.25), 0.0145) for a in range(30, 151, 4)], soft))
    for s in (-1, 1):
        # Slider, then the yoke that widens around the cup.
        path = [(16, 0.0046, 0.0132, 0), (8, 0.0046, 0.0132, 0), (0, 0.0046, 0.0135, 0), (-8, 0.0045, 0.0150, 0.0008), (-15, 0.0042, 0.0205, 0.0022),
                (-22, 0.0036, 0.0290, 0.0040), (-28, 0.0026, 0.0350, 0.0058)]
        rings = []
        for deg, ht, hw, out in path:
            p, n = arc(deg)
            p.x += out
            rings.append([Vector((v.x * s, v.y, v.z)) for v in section(p, n, ht, hw)])
        parts.append(loft("yoke", rings, shell))
        ring_p, ring_n = arc(15)
        parts.append(loft("slider_ring", [[Vector((v.x * s, v.y, v.z)) for v in section(ring_p - ring_n.orthogonal().normalized() * k * 0, ring_n, 0.0050, 0.0137)]
                                          if k == 0 else [Vector((v.x * s, v.y, v.z)) for v in section(arc(13.8)[0], arc(13.8)[1], 0.0050, 0.0137)] for k in (0, 1)], copper))

        # Cup: an oval turned shape, wider at the back, with a cushioned ring inside.
        cup = lathe("cup", [(0.0, 0.0285), (0.0300, 0.0282), (0.0322, 0.0268), (0.0328, 0.0240), (0.0345, 0.0225), (0.0390, 0.0190), (0.0420, 0.0130),
                            (0.0428, 0.0060), (0.0422, 0.0)], [shell, disc], 72, lambda k: 1 if k < 3 else 0)
        pad = lathe("pad", [(0.0412, 0.0004), (0.0434, -0.0040), (0.0440, -0.0100), (0.0422, -0.0160), (0.0380, -0.0196), (0.0325, -0.0204),
                            (0.0270, -0.0180), (0.0242, -0.0120), (0.0236, -0.0040), (0.0, -0.0036)], [soft], 72)
        mic = lathe("mic", [(0.0018, 0.0), (0.0016, 0.0006), (0.0, 0.0006)], [copper], 16)
        mic.data.transform(Matrix.Translation((0.0365, 0, 0.0205)) @ Matrix.Rotation(math.radians(42), 4, "Y"))
        toe = math.radians(5)
        for obj in (cup, pad, mic):
            obj.data.transform(Matrix.Diagonal((1, 0.86, 1, 1)))
            obj.data.transform(Matrix.Translation((s * 0.0590, 0, middle - 0.0560)) @ Matrix.Rotation(s * (math.pi / 2 + toe), 4, "Y"))
            parts.append(obj)

    # Stand: round foot, slim post, and a curved rest for the band.
    base = lathe("st_base", [(0.0, 0.0), (0.0560, 0.0), (0.0575, 0.0015), (0.0575, 0.0125), (0.0555, 0.0145), (0.0, 0.0145)], [walnut], 72)
    post = box("st_post", (0.014, 0.022, peak - 0.044), (0, 0, 0.0145 + (peak - 0.044) / 2 - 0.0005), walnut, 0.0030, None, 3)
    rest = loft("st_rest", [section(*arc(a, radius - 0.0190), 0.0062, 0.0150) for a in range(58, 123, 4)], walnut)
    for obj in (base, post, rest):
        layer = obj.data.uv_layers.new(name="UVMap")
        tall = obj is post
        for loop in obj.data.loops:
            co = obj.data.vertices[loop.vertex_index].co
            layer.data[loop.index].uv = ((co.z if tall else co.x) / 0.5 + 0.3, (co.x + co.y if tall else co.y + co.z) / 0.25 + 0.4)
        parts.append(obj)
    spin = Matrix.Rotation(math.radians(turn), 4, "Z")
    for obj in parts:
        obj.data.transform(spin)
    return join("d_headphones", parts, loc)


def build_shelf_corner(shelf):
    """Everything in the bookshelf corner, and its items; `shelf` is its foot, in the middle."""
    books_, book_items = build_books(shelf)
    games_, game_items = game_things.build_games(shelf + Vector((-INNER / 2 + 0.268, 0, on(2))), INNER - 0.268, gb.SHELF_D)
    objects = [build_shelf(shelf), books_, build_headphones(shelf + Vector((-INNER / 2 + 0.132, -0.020, on(2) + 0.0002))), games_]
    return objects, {"d_books": book_items, "d_games": game_items}
