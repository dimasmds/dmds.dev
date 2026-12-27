"""Online courses as books on the shelf: one slim series, and thick cloth volumes for the Nanodegrees.
Shared by the models and their artwork. Metres; how far each was read is from Dimas's dashboard, 2026-12-25.

The covers are drawn here. Nothing on them comes from the course makers but their name.
"""

import math

H, D = 0.210, 0.140  # of the series
BIG_H, BIG_D = 0.246, 0.172  # of the Nanodegrees

# key, title, lines on the cover, thickness, part read, background, drawn in light or dark ink
COURSES = [
    ("es6", "ES6", ["ES6"], 0.0105, 1, "#f0b63a", "dark"),
    ("promises", "JavaScript Promises", ["JavaScript", "Promises"], 0.0095, 1, "#eda23c", "dark"),
    ("testing", "JavaScript Testing", ["JavaScript", "Testing"], 0.0100, 1, "#e88c40", "dark"),
    ("objects", "Object-Oriented JavaScript", ["Object-Oriented", "JavaScript"], 0.0130, 1, "#e07546", "dark"),
    ("requests", "Asynchronous JavaScript Requests", ["Asynchronous", "JavaScript Requests"], 0.0095, 1, "#d3604a", "light"),
    ("dom", "JavaScript and the DOM", ["JavaScript", "and the DOM"], 0.0120, 0.58, "#bd4c4f", "light"),
    ("html", "Introduction to HTML and CSS", ["Introduction to", "HTML and CSS"], 0.0125, 0.67, "#a3cdb6", "dark"),
    ("responsive", "Responsive Web Design Fundamentals", ["Responsive", "Web Design", "Fundamentals"], 0.0115, 0.75, "#74b9ab", "dark"),
    ("images", "Responsive Images", ["Responsive", "Images"], 0.0095, 0.96, "#4c9fa2", "dark"),
    ("access", "Web Accessibility", ["Web", "Accessibility"], 0.0125, 0.60, "#34839a", "light"),
    ("offline", "Offline Web Applications", ["Offline Web", "Applications"], 0.0130, 0.68, "#2e6a8f", "light"),
    ("tooling", "Web Tooling & Automation", ["Web Tooling", "&amp; Automation"], 0.0105, 1, "#2f517f", "light"),
    ("go", "Go Language", ["Go Language"], 0.0120, 1, "#4a4a87", "light"),
    ("python", "Introduction to Python Programming", ["Introduction to", "Python Programming"], 0.0130, 0.98, "#694a8b", "light"),
    ("kotlin", "Kotlin for Android Developers", ["Kotlin for Android", "Developers"], 0.0135, 0.57, "#8b4a83", "light"),
]
# key, title, thickness, cloth
NANODEGREES = [("react", "React", 0.034, (16, 50, 54)), ("cloud", "Cloud Developer", 0.036, (30, 27, 66))]

MAKER = "Udacity"
RIBBONS = {"dark": (0.05, 0.05, 0.07), "light": (0.86, 0.78, 0.60)}


def note(read, big=False):
    if big:
        return f"{MAKER} Nanodegree. Graduated."
    if read == 1:
        return f"{MAKER}. Read to the end."
    return f"{MAKER}. {round(read * 100)}% in, {'so close' if read > 0.95 else 'the bookmark is still there'}."


CELL_H, SHEET = 690, (4096, 1424)
BIG_CELL, BIG_SHEET = 1000, (2048, 1024)


def cells():
    """Where each book of the series is on its sheet: key -> (x, y, spine width, cover width)."""
    out, x, y = {}, 6, 10
    for key, _, _, t, *_ in COURSES:
        spine, cover = round(t / H * CELL_H), round(D / H * CELL_H)
        if x + spine + cover + 6 > SHEET[0]:
            x, y = 6, y + CELL_H + 16
        out[key] = (x, y, spine, cover)
        x += spine + cover + 9
        assert y + CELL_H < SHEET[1], "the sheet is full"
    return out


def big_cells():
    out, x = {}, 12
    for key, _, t, _ in NANODEGREES:
        spine, cover = round(t / BIG_H * BIG_CELL), round(BIG_D / BIG_H * BIG_CELL)
        out[key] = (x, 12, spine, cover)
        x += spine + cover + 40
    return out


# --- What is on the covers ---------------------------------------------------------

DARK, CREAM = "#211d26", "#faf2e2"


def shade(colour, by):
    """The same colour, darker (below 0) or lighter."""
    rgb = [int(colour[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(c + (255 - c) * by if by > 0 else c * (1 + by)):02x}" for c in rgb)


def ring(x, y, r, colour, width, more=""):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{colour}" stroke-width="{width}" {more}/>'


def disc(x, y, r, colour):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{colour}"/>'


def bar(x, y, w, h, colour, r=0, more=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{colour}" {more}/>'


def line(path, colour, width, more=""):
    return f'<path d="{path}" fill="none" stroke="{colour}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" {more}/>'


def shape(points, colour):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in points)}" fill="{colour}"/>'


def picture(key, bg, ink):
    """The picture of one cover, 460 wide and 690 high, below the title."""
    low, lift = shade(bg, -0.22), shade(bg, 0.42)
    other = CREAM if ink == DARK else shade(bg, -0.45)
    if key == "es6":  # an arrow function, as large as it gets
        return bar(46, 372, 170, 44, ink, 22) + bar(46, 456, 170, 44, ink, 22) + line("M262 316 L384 436 L262 556", CREAM, 46)
    if key == "promises":  # two rings that hold on to each other
        a, b = (172, 440), (288, 440)
        return ring(*a, 104, CREAM, 38) + ring(*b, 104, ink, 38) + line("M172 336 A104 104 0 0 1 274.4 422", CREAM, 38, 'style="stroke-linecap:butt"')
    if key == "testing":  # all green but one
        out = ""
        for j in range(5):
            for i in range(5):
                x, y = 70 + i * 80, 268 + j * 78
                if (i, j) == (3, 2):
                    out += disc(x, y, 34, CREAM) + line(f"M{x - 12} {y - 12} L{x + 12} {y + 12} M{x + 12} {y - 12} L{x - 12} {y + 12}", "#b23a2e", 9)
                else:
                    out += disc(x, y, 30, low) + line(f"M{x - 12} {y + 1} L{x - 3} {y + 10} L{x + 13} {y - 9}", ink, 7)
        return out
    if key == "objects":  # boxes made after the same drawing
        def cube(x, y, s, top, left, right):
            c = s * math.cos(math.radians(30))
            return shape([(x, y - s), (x + c, y - s / 2), (x, y), (x - c, y - s / 2)], top) + shape([(x - c, y - s / 2), (x, y), (x, y + s), (x - c, y + s / 2)], left) + shape([(x + c, y - s / 2), (x, y), (x, y + s), (x + c, y + s / 2)], right)
        c = 78 * math.cos(math.radians(30))
        spots = [(230 + i * c, 310 + j * 117) for i, j in ((0, 0), (-1, 1), (1, 1), (-2, 2), (0, 2), (2, 2))]
        return "".join(cube(x, y, 77, CREAM if i == 0 else lift, low, ink) for i, (x, y) in enumerate(spots))
    if key == "requests":  # sent one after the other, back in another order
        out = line("M70 262 V612", ink, 6) + line("M390 262 V612", ink, 6)
        for i, (go, back) in enumerate(((280, 520), (330, 395), (380, 600))):
            colour = [CREAM, "#f3b84a", other][i]
            out += line(f"M70 {go} L390 {(go + back) / 2} L70 {back}", colour, 13) + disc(70, go, 15, colour) + shape([(62, back), (96, back - 24), (98, back + 10)], colour) + disc(390, (go + back) / 2, 11, colour)
        return out
    if key == "dom":  # a tree, upside down as usual
        out, rows = "", [[230], [120, 340], [66, 174, 286, 394]]
        for j in (0, 1):
            for i, x in enumerate(rows[j]):
                for k in (2 * i, 2 * i + 1):
                    out += line(f"M{x} {290 + 130 * j} V{355 + 130 * j} H{rows[j + 1][k]} V{420 + 130 * j}", shade(bg, 0.3), 8)
        for j, row in enumerate(rows):
            for i, x in enumerate(row):
                r = (44, 38, 33)[j]
                y = 290 + 130 * j
                out += disc(x, y, r, CREAM if (i + j) % 3 == 0 else other) if j != 1 else bar(x - r, y - r, 2 * r, 2 * r, "#f3b84a" if i else CREAM, 10)
        return out
    if key == "html":  # margin, border, padding, content
        return "".join(bar(40 + g, 270 + g, 380 - 2 * g, 350 - 2 * g, colour, max(4, 26 - g / 6)) for g, colour in ((0, low), (42, CREAM), (62, bg), (104, ink))) + line("M206 420 L180 445 L206 470 M254 420 L280 445 L254 470", CREAM, 11)
    if key == "responsive":  # one page, three screens
        out = ""
        for x, y, w, h, colour in ((40, 310, 330, 226, ink), (232, 366, 150, 210, CREAM), (330, 446, 88, 160, low)):
            page = CREAM if colour == ink else ink
            out += bar(x, y, w, h, colour, 14) + bar(x + w * 0.1, y + h * 0.12, w * 0.45, 13, page, 6)
            cols = 3 if w > 300 else 2 if w > 100 else 1
            for i in range(cols):
                cw = w * 0.8 / cols
                out += bar(x + w * 0.1 + i * cw, y + h * 0.3, cw - 10, h * 0.5, page, 5, 'opacity="0.55"')
        return out
    if key == "images":  # the same picture, as large as there is room
        out = ""
        for x, y, w in ((40, 268, 380), (40, 268, 236), (40, 268, 126)):
            h = w * 0.9
            sky, hill, sun = {380: (ink, shade(bg, -0.45), low), 236: (lift, low, CREAM), 126: (CREAM, ink, "#e58a3c")}[w]
            out += f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 100 90" preserveAspectRatio="none">' + bar(0, 0, 100, 90, sky) + disc(72, 26, 11, sun) + shape([(0, 90), (0, 66), (34, 34), (60, 62), (76, 48), (100, 72), (100, 90)], hill) + "</svg>" + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{bg}" stroke-width="8"/>'
        return out
    if key == "access":  # from hard to see to easy to see, with the focus on the last
        out = ""
        for i in range(9):
            x, y, part = 90 + (i % 3) * 140, 310 + (i // 3) * 135, (i + 0.4) / 8.4
            rgb = [round(int(bg[k:k + 2], 16) * (1 - part) + int(CREAM[k:k + 2], 16) * part) for k in (1, 3, 5)]
            out += disc(x, y, 44, "#" + "".join(f"{c:02x}" for c in rgb))
        return out + ring(370, 580, 57, "#f3b84a", 8)
    if key == "offline":  # no signal, and still a light on
        out = "".join(line(f"M{230 - r * 0.707:.1f} {430 - r * 0.707:.1f} A{r} {r} 0 0 1 {230 + r * 0.707:.1f} {430 - r * 0.707:.1f}", shade(bg, 0.25), 24, 'stroke-dasharray="2 38"') for r in (92, 150, 208))
        return out + shape([(130, 470), (230, 390), (330, 470)], CREAM) + bar(150, 470, 160, 130, CREAM) + bar(182, 500, 38, 38, "#f3b84a", 3) + bar(240, 500, 38, 100, other, 3) + bar(40, 600, 380, 10, CREAM, 5)
    if key == "tooling":  # wheels that turn each other
        def wheel(x, y, r, teeth, colour, turn=0.0):
            points = []
            for i in range(teeth):
                for part, reach in ((-0.30, 0), (-0.17, 1), (0.17, 1), (0.30, 0)):
                    a = math.tau * (i + part) / teeth + turn
                    points.append((x + (r + 20 * reach) * math.cos(a), y + (r + 20 * reach) * math.sin(a)))
            return shape(points, colour) + disc(x, y, r * 0.42, bg)
        return wheel(168, 392, 98, 14, CREAM) + wheel(330, 520, 72, 11, "#f3b84a", 0.12) + wheel(118, 574, 46, 8, shade(bg, 0.35), 0.2)
    if key == "go":  # lanes that run side by side, through one channel
        out = ""
        for i in range(7):
            y, colour = 290 + i * 52, [CREAM, "#7fd3e6", CREAM, "#f3b84a", CREAM, "#7fd3e6", CREAM][i]
            gap = [0, 60, 20, 100, 40, 10, 80][i]
            out += line(f"M{44 + gap} {y} H{190 + gap * 0.9}", colour, 20) + line(f"M{278 + gap * 0.7} {y} H{416 - gap * 0.2}", colour, 20)
        return out + bar(222, 262, 20, 370, other, 10)
    if key == "python":  # it is a snake after all
        way = "M66 310 H330 A52 52 0 0 1 330 414 H130 A52 52 0 0 0 130 518 H330 A46 46 0 0 1 330 610 H226"
        return line(way, other, 62) + line(way, "#f3b84a", 44) + line(way, CREAM, 44, 'style="stroke-dasharray:1 74;stroke-width:14"') + disc(84, 302, 6, DARK) + line("M44 312 H22 M22 312 L10 303 M22 312 L10 321", "#e0603f", 5)
    if key == "kotlin":  # a phone, folded from paper
        return bar(132, 262, 196, 360, ink, 30) + bar(146, 290, 168, 300, other, 6) + shape([(146, 290), (314, 290), (146, 458)], "#f3b84a") + shape([(146, 458), (314, 290), (314, 374), (230, 458)], CREAM) + shape([(146, 458), (230, 458), (314, 542), (314, 590), (278, 590)], shade(bg, 0.35)) + shape([(146, 458), (278, 590), (146, 590)], "#e0603f") + bar(206, 602, 48, 7, bg, 3)
    raise KeyError(key)


FONT = "font-family='Adwaita Sans' "


def cover(key):
    _, _, lines, _, _, bg, tone = next(c for c in COURSES if c[0] == key)
    ink = DARK if tone == "dark" else CREAM
    size = 78 if key == "es6" else 40
    words = "".join(f'<text x="38" y="{(102 if key == "es6" else 78) + i * 46}" {FONT} font-size="{size}" font-weight="560" letter-spacing="-0.8" fill="{ink}">{text}</text>' for i, text in enumerate(lines))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 690">{bar(0, 0, 460, 690, bg)}{picture(key, bg, ink)}{words}<text x="38" y="660" {FONT} font-size="19" font-weight="500" fill="{ink}">{MAKER}</text></svg>'


def spine(key):
    """Lying down, read from left to right: 690 long."""
    _, title, _, t, _, bg, tone = next(c for c in COURSES if c[0] == key)
    ink = DARK if tone == "dark" else CREAM
    wide = t / H * 690
    size = min(20, 560 / (len(title) * 0.53))
    text = title.replace("&", "&amp;")
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 690 {wide:.2f}">{bar(0, 0, 690, wide, bg)}{bar(0, 0, 14, wide, ink)}<text x="34" y="{wide / 2 + size * 0.35:.2f}" {FONT} font-size="{size:.1f}" font-weight="560" fill="{ink}">{text}</text>{disc(662, wide / 2, 5.5, ink)}</svg>'


# The Nanodegrees: only what is gold, white on black. The cloth is made in artwork.py.

SERIF = "font-family='Noto Serif Display' "


def gold_line(path, width=2.2):
    return line(path, "#fff", width)


def gold_frame(w, h):
    out = "".join(f'<rect x="{g}" y="{g}" width="{w - 2 * g}" height="{h - 2 * g}" fill="none" stroke="#fff" stroke-width="{s}"/>' for g, s in ((34, 5), (46, 1.6)))
    for x, y, sx, sy in ((46, 46, 1, 1), (w - 46, 46, -1, 1), (46, h - 46, 1, -1), (w - 46, h - 46, -1, -1)):
        for r in (26, 38, 50):
            out += gold_line(f"M{x + sx * r} {y} A{r} {r} 0 0 {1 if sx * sy > 0 else 0} {x} {y + sy * r}", 2)
    return out


def gold_picture(key, x, y, r):
    if key == "react":  # paths around a middle, as a rosette
        out = "".join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * 0.36:.1f}" fill="none" stroke="#fff" stroke-width="{3.4 if i % 2 == 0 else 1.5}" transform="rotate({i * 30} {x} {y})"/>' for i in range(6))
        return out + disc(x, y, r * 0.085, "#fff") + "".join(disc(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)), r * 0.032, "#fff") for a in range(0, 360, 30)) + ring(x, y, r * 1.12, "#fff", 1.8)
    # A cloud of arcs, layer upon layer, and what comes out of it.
    out, s = "", r / 100
    outline = f"M{x - 78 * s} {y + 36 * s} A{36 * s} {36 * s} 0 0 1 {x - 66 * s} {y - 34 * s} A{46 * s} {46 * s} 0 0 1 {x + 18 * s} {y - 62 * s} A{40 * s} {40 * s} 0 0 1 {x + 72 * s} {y - 24 * s} A{31 * s} {31 * s} 0 0 1 {x + 78 * s} {y + 36 * s} Z"
    out += f'<clipPath id="c"><path d="{outline}"/></clipPath><g clip-path="url(#c)">'
    for j in range(8):
        for i in range(-6, 7):
            cx, cy = x + (i + (j % 2) / 2) * 34 * s, y + (46 - j * 17) * s
            out += "".join(ring(f"{cx:.1f}", f"{cy:.1f}", f"{q * s:.1f}", "#fff", 1.5 if q < 17 else 2.4, 'style="fill:#000"') for q in (17, 11.5, 6))
    out = out + "</g>" + line(outline, "#fff", 4)
    for i in range(-3, 4):
        long = (78, 56, 92, 66, 86, 50, 74)[i + 3]
        out += gold_line(f"M{x + i * 21 * s} {y + 48 * s} V{y + long * s}", 2.4) + disc(x + i * 21 * s, y + (long + 5) * s, 4.6 * s / 1.6, "#fff")
    return out


def gold_cover(key):
    _, title, _, _ = next(n for n in NANODEGREES if n[0] == key)
    w, h = round(BIG_D / BIG_H * BIG_CELL), BIG_CELL
    x = w / 2
    size = 92 if len(title) < 8 else 62
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{bar(0, 0, w, h, "#000")}{gold_frame(w, h)}{gold_picture(key, x, 372, 190)}'
            f'<text x="{x}" y="700" text-anchor="middle" {SERIF} font-size="{size}" font-weight="600" fill="#fff">{title}</text>'
            f'{gold_line(f"M{x - 90} 742 H{x - 14} M{x + 14} 742 H{x + 90}")}<rect x="{x - 5}" y="737" width="10" height="10" fill="#fff" transform="rotate(45 {x} 742)"/>'
            f'<text x="{x}" y="794" text-anchor="middle" {SERIF} font-size="29" font-weight="600" letter-spacing="7" fill="#fff">NANODEGREE</text>'
            f'<text x="{x}" y="908" text-anchor="middle" {SERIF} font-size="27" font-weight="600" letter-spacing="1" fill="#fff">{MAKER}</text></svg>')


BANDS = (0.115, 0.300, 0.700, 0.885)  # raised on the spine, from its top


def gold_spine(key):
    """Upright, as it stands."""
    _, title, t, _ = next(n for n in NANODEGREES if n[0] == key)
    w, h = t / BIG_H * BIG_CELL, BIG_CELL
    x = w / 2
    rules = "".join(gold_line(f"M6 {b * h + s} H{w - 6}", 2.6) for b in BANDS for s in (-17, 17)) + "".join(gold_line(f"M6 {y} H{w - 6}", 4) for y in (18, h - 18))
    size = 62 if len(title) < 8 else 38
    text = f'<text transform="translate({x} {h * 0.5}) rotate(90)" text-anchor="middle" dominant-baseline="central" {SERIF} font-size="{size}" font-weight="700" fill="#fff">{title}</text>'
    mark = f'<svg x="{x - 44}" y="{h * 0.2075 - 44}" width="88" height="88" viewBox="0 0 88 88">{gold_picture(key, 44, 46 if key == "react" else 42, 33 if key == "react" else 34).replace("stroke-width", "data-w").replace("<ellipse", "<ellipse stroke-width=\"1.8\"").replace("<circle", "<circle stroke-width=\"1.3\"").replace("<path", "<path stroke-width=\"2\"").replace("id=\"c\"", "id=\"s\"").replace("#c)", "#s)")}</svg>'
    foot = f'<text x="{x}" y="{h * 0.7925 + 7}" text-anchor="middle" {SERIF} font-size="24" font-weight="700" fill="#fff">{MAKER}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h}">{bar(0, 0, w, h, "#000")}{rules}{mark}{text}{foot}</svg>'
