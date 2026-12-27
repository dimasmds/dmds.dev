"""Draws the flat artwork used by the models into assets/generated/.

Run by blender/build.sh with the project's own Python packages (Pillow, numpy).
"""

import colorsys
import io
import json
import math
import random
import subprocess
import sys
from pathlib import Path

import contourpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import books
import courses
import games
import keyboards as kb
import thinkpad_layout as tp
from pins import PINS

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "assets/textures", ROOT / "assets/generated"
SANS = "/usr/share/fonts/liberation/LiberationSans-Regular.ttf"
SANS_BOLD = "/usr/share/fonts/liberation/LiberationSans-Bold.ttf"
WHITE = (246, 245, 242)  # of a sticker
MONO = "/usr/share/fonts/TTF/JetBrainsMonoNerdFont-Regular.ttf"

PX = 4096 / tp.W  # pixels per metre on the laptop's deck
SIZE = (4096, round(tp.D * PX))


def at(x, y):
    return (x + tp.W / 2) * PX, (tp.D / 2 - y) * PX


def font(path, metres):
    return ImageFont.truetype(path, round(metres * PX))


def draw_legends():
    img = Image.new("L", SIZE, 0)
    d = ImageDraw.Draw(img)
    big, small, tiny = font(SANS, 0.0042), font(SANS, 0.0027), font(SANS, 0.0023)
    arrows = {"UP": (0, -1), "DOWN": (0, 1), "LEFT": (-1, 0), "RIGHT": (1, 0)}
    for label, cx, cy, w, h, is_small in tp.keys():
        left, top = at(cx - w / 2, cy + h / 2)
        if label in arrows:
            px, py = at(cx, cy)
            dx, dy = arrows[label]
            s = 0.0011 * PX
            d.line([(px - dx * s * 0.5 - dy * s, py - dy * s * 0.5 - dx * s), (px + dx * s * 0.6, py + dy * s * 0.6),
                    (px - dx * s * 0.5 + dy * s, py - dy * s * 0.5 + dx * s)], fill=235, width=round(0.00035 * PX), joint="curve")
        elif label == "Super":
            s = 0.0017 * PX
            for i in (0, 1):
                for j in (0, 1):
                    x, y = left + 0.0028 * PX + i * s * 1.12, top + 0.0042 * PX + j * s * 1.12
                    d.rectangle([x, y, x + s, y + s], fill=235)
        elif is_small:
            d.text((left + 0.0014 * PX, top + 0.0012 * PX), label, font=tiny, fill=225)
        elif len(label) == 1:
            d.text((left + 0.0028 * PX, top + 0.0018 * PX), label, font=big, fill=235)
        elif len(label) == 2 and label not in ("Fn",):
            f = font(SANS, 0.0032)
            d.text((left + 0.0030 * PX, top + 0.0014 * PX), label[0], font=f, fill=225)
            d.text((left + 0.0030 * PX, top + 0.0068 * PX), label[1], font=f, fill=225)
        elif label:
            d.text((left + 0.0020 * PX, top + 0.0085 * PX), label, font=small, fill=230)
    img.filter(ImageFilter.GaussianBlur(0.6)).convert("RGB").save(OUT / "thinkpad_legends.png")


def draw_deck():
    """Deck colour, with the logo running up the right corner of the palm rest."""
    base = (42, 42, 43)
    img = Image.new("RGB", SIZE, base)
    f = font(SANS_BOLD, 0.0078)
    tmp = Image.new("RGBA", (1200, 1200), (*base, 0))
    d = ImageDraw.Draw(tmp)
    text = "ThinkPad"
    length = d.textlength(text, font=f)
    x, y = 600 - length / 2, 550
    d.text((x, y), text, font=f, fill=(176, 178, 180, 255))
    # Red dot on the i.
    ix = x + d.textlength("Th", font=f) + d.textlength("i", font=f) / 2
    r, top = 0.00062 * PX, y + d.textbbox((0, 0), "i", font=f)[1]
    d.rectangle([ix - r * 1.3, top - 1, ix + r * 1.3, top + r * 2.0], fill=(*base, 255))
    d.ellipse([ix - r * 1.2, top - r * 0.5, ix + r * 1.2, top + r * 1.9], fill=(205, 20, 28, 255))
    tmp = tmp.rotate(38, resample=Image.BICUBIC)
    cx, cy = at(0.130, -0.083)
    img.paste(tmp, (round(cx - 600), round(cy - 600)), tmp)
    img.save(OUT / "thinkpad_deck.png")


def draw_smudges():
    """Roughness for touched plastic: mostly even, with faint wipe marks."""
    rng = np.random.default_rng(4)
    total = np.zeros((1024, 1024))
    for cells, weight in ((6, 1.0), (17, 0.6), (60, 0.35), (240, 0.25)):
        noise = Image.fromarray((rng.random((cells, cells)) * 255).astype("uint8")).resize((1024, 1024), Image.BICUBIC)
        total += np.asarray(noise, float) / 255 * weight
    total = (total - total.mean()) / total.std()
    for name, mean, spread in (("rough_deck", 0.47, 0.045), ("rough_foil", 0.36, 0.022)):
        g = np.clip(mean + total * spread, 0.05, 1)
        Image.fromarray((g * 255).astype("uint8")).convert("RGB").save(OUT / f"{name}.png")


def draw_screen():
    """A neutral stand-in for the desktop: a night landscape and a terminal."""
    w, h = 1920, 1200
    y = np.linspace(0, 1, h)[:, None]
    top, low = np.array([9, 14, 30]), np.array([58, 74, 112])
    sky = (top + (low - top) * (y ** 1.6)[..., None]) * np.ones((h, w, 1))
    img = Image.fromarray(sky.astype("uint8"))
    d = ImageDraw.Draw(img)
    rnd = random.Random(7)
    for _ in range(700):
        x, yy, b = rnd.random() * w, rnd.random() ** 1.4 * h * 0.75, rnd.randint(90, 230)
        r = rnd.choice([0.6, 0.6, 0.9, 1.4])
        d.ellipse([x - r, yy - r, x + r, yy + r], fill=(b, b, min(255, b + 20)))
    for base, amp, col, seed in ((0.72, 90, (34, 46, 76), 1), (0.80, 70, (22, 31, 54), 2), (0.89, 50, (12, 17, 31), 3)):
        r2 = random.Random(seed)
        waves = [(r2.uniform(0.002, 0.012), r2.uniform(0, 6.3), r2.uniform(0.3, 1)) for _ in range(6)]
        pts = [(x, h * base + amp * sum(np.sin(x * f + p) * a for f, p, a in waves) / 3) for x in range(0, w + 8, 8)]
        d.polygon([(0, h), *pts, (w, h)], fill=col)
    d.rectangle([0, 0, w, 36], fill=(13, 16, 26))
    f = ImageFont.truetype(MONO, 20)
    d.text((24, 6), "1  2  3  4  5", font=f, fill=(140, 150, 175))
    d.text((w / 2 - 70, 6), "Thursday 21:04", font=f, fill=(205, 212, 230))
    x0, y0, x1, y1 = 300, 210, 1320, 850
    d.rectangle([x0, y0, x1, y1], fill=(15, 18, 30), outline=(122, 162, 247), width=3)
    f = ImageFont.truetype(MONO, 28)
    lines = [
        [("~ ", 0), ("whoami", 1)], [("dimas", 2)], [],
        [("~ ", 0), ("cat about.txt", 1)], [("Engineering Manager at Dicoding", 2)],
        [("Books, piano, PS4, and clean code.", 2)], [],
        [("~ ", 0), ("ls", 1)], [("projects/  talks/  certificates/  music/", 3)], [],
        [("~ ", 0), ("█", 1)],
    ]
    colours = [(158, 206, 106), (220, 226, 245), (169, 177, 214), (122, 162, 247)]
    for i, line in enumerate(lines):
        x = x0 + 44
        for text, c in line:
            d.text((x, y0 + 44 + i * 48), text, font=f, fill=colours[c])
            x += d.textlength(text, font=f)
    img.save(OUT / "screen.png")


class Sheet:
    """A drawing seen from straight above, measured in metres from its middle."""

    def __init__(self, w, d, width_px):
        self.w, self.d, self.px = w, d, width_px / w
        self.img = Image.new("RGB", (width_px, round(d * self.px)))
        self.draw = ImageDraw.Draw(self.img)

    def text(self, x, y, text, size, fill, anchor="mm"):
        f = ImageFont.truetype(SANS, round(size * self.px))
        self.draw.text(((x + self.w / 2) * self.px, (self.d / 2 - y) * self.px), text, font=f, fill=fill, anchor=anchor)

    def arrow(self, x, y, label, size, fill):
        dx, dy = {"UP": (0, -1), "DOWN": (0, 1), "LEFT": (-1, 0), "RIGHT": (1, 0)}[label]
        cx, cy, s = (x + self.w / 2) * self.px, (self.d / 2 - y) * self.px, size * self.px
        self.draw.polygon([(cx + dx * s, cy + dy * s), (cx - dx * s * 0.6 - dy * s, cy - dy * s * 0.6 - dx * s),
                           (cx - dx * s * 0.6 + dy * s, cy - dy * s * 0.6 + dx * s)], fill=fill)

    def save(self, name):
        self.img.filter(ImageFilter.GaussianBlur(0.6)).save(OUT / name)


def draw_keyboard():
    """Shine-through legends: lavender on the left, drifting to cyan on the right."""
    sheet = Sheet(kb.KB_W, kb.KB_D, 2048)
    for label, x, y, w, _, colour, _ in kb.mechanical():
        if not label or colour != "white":
            continue
        hue = 0.72 - 0.18 * (x / kb.KB_W + 0.5) ** 1.5 - 0.04 * (y / kb.KB_D)
        fill = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(hue, 0.34, 1.0))
        top = y + 0.0010
        if len(label) == 1:
            sheet.text(x, top + 0.0012, label, 0.0052, fill)
        elif len(label) == 2 and label[0] not in "F":
            sheet.text(x - 0.0018, top + 0.0012, label[1], 0.0044, fill)
            sheet.text(x + 0.0022, top + 0.0018, label[0], 0.0034, fill)
        else:
            sheet.text(x, top + 0.0012, label, 0.0032, fill)
    sheet.save("keyboard_legends.png")
    # The same letters as seen with the backlight off: grey, slightly see-through plastic.
    glow = np.asarray(Image.open(OUT / "keyboard_legends.png").convert("L"), float)[..., None] / 200
    caps = np.array([221, 219, 217]) * (1 - np.clip(glow, 0, 1)) + np.array([62, 56, 92]) * np.clip(glow, 0, 1)
    Image.fromarray(caps.astype("uint8")).save(OUT / "keyboard_caps.png")


def draw_macbook():
    sheet = Sheet(kb.MB_W, kb.MB_D, 2048)
    white = (225, 228, 235)
    for label, x, y, w, d in kb.macbook():
        if label in ("UP", "DOWN", "LEFT", "RIGHT"):
            sheet.arrow(x, y, label, 0.0010, white)
        elif len(label) == 1:
            sheet.text(x, y, label, 0.0050, white)
        elif len(label) == 2 and not label.isalnum() or label[:1] in "!@#$%^&*(":
            if label:
                sheet.text(x, y + 0.0034, label[0], 0.0034, white)
                sheet.text(x, y - 0.0030, label[1], 0.0040, white)
        elif label.startswith("F") or label == "esc":
            sheet.text(x, y, label, 0.0024, white)
        elif label:
            right = x > 0.08
            sheet.text(x + (w / 2 - 0.0016) * (1 if right else -1), y - d / 2 + 0.0030, label, 0.0024, white, "rm" if right else "lm")
    sheet.save("macbook_legends.png")


def landscape(w, h, top, low, hills, stars=0, power=1.6):
    y = np.linspace(0, 1, h)[:, None]
    top, low = np.array(top), np.array(low)
    img = Image.fromarray(((top + (low - top) * (y ** power)[..., None]) * np.ones((h, w, 1))).astype("uint8"))
    d = ImageDraw.Draw(img)
    rnd = random.Random(7)
    for _ in range(stars):
        x, yy, b = rnd.random() * w, rnd.random() ** 1.4 * h * 0.75, rnd.randint(90, 230)
        r = rnd.choice([0.6, 0.6, 0.9, 1.4])
        d.ellipse([x - r, yy - r, x + r, yy + r], fill=(b, b, min(255, b + 20)))
    for seed, (base, amp, col) in enumerate(hills, 1):
        r2 = random.Random(seed)
        waves = [(r2.uniform(0.002, 0.012), r2.uniform(0, 6.3), r2.uniform(0.3, 1)) for _ in range(6)]
        d.polygon([(0, h), *((x, h * base + amp * sum(np.sin(x * f + p) * a for f, p, a in waves) / 3) for x in range(0, w + 8, 8)), (w, h)], fill=col)
    return img


CODE = """
import { Canvas } from '@react-three/fiber'
import { Desk, Bookshelf, Piano } from './things'

/** Every object in here has a story. */
export function Room({ guest }: RoomProps) {
  const [lampOn, setLampOn] = useState(true)
  const things = useThings(guest)

  return (
    <Canvas camera={{ position: [1.2, 1.4, 0.4] }}>
      <Desk lamp={lampOn} onLamp={setLampOn} />
      <Bookshelf books={things.books} />
      <Piano song="One Summer's Day" />
      {things.map((thing) => (
        <Story key={thing.id} of={thing} />
      ))}
    </Canvas>
  )
}
""".strip("\n").split("\n")

KEYWORDS = {"import", "from", "export", "function", "const", "return", "true", "key", "of"}


def draw_monitor():
    """An invented desktop: file tree, editor and terminal over a night landscape."""
    w, h = 2560, 1440
    img = landscape(w, h, (9, 14, 30), (58, 74, 112), ((0.72, 100, (34, 46, 76)), (0.80, 80, (22, 31, 54)), (0.89, 60, (12, 17, 31))), 900)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, 42], fill=(13, 16, 26))
    f = ImageFont.truetype(MONO, 24)
    d.text((28, 6), "1  2  3  4  5", font=f, fill=(140, 150, 175))
    d.text((w / 2, 6), "Thursday 21:04", font=f, fill=(205, 212, 230), anchor="ma")

    def window(box, active=False):
        d.rectangle(box, fill=(20, 23, 36), outline=(122, 162, 247) if active else (52, 58, 84), width=3)

    dim, plain, blue = (98, 108, 142), (192, 202, 245), (122, 162, 247)
    green, purple, orange, cyan = (158, 206, 106), (187, 154, 247), (255, 158, 100), (125, 207, 255)
    f = ImageFont.truetype(MONO, 27)
    window([24, 66, 520, h - 24])
    for i, (depth, name, colour) in enumerate([
        (0, "room/", blue), (1, "things/", blue), (2, "Bookshelf.tsx", plain), (2, "Desk.tsx", plain), (2, "Lamp.tsx", plain),
        (2, "Piano.tsx", plain), (1, "stories/", blue), (2, "books.md", plain), (2, "games.md", plain), (2, "music.md", plain),
        (1, "Room.tsx", green), (1, "main.tsx", plain), (0, "package.json", plain), (0, "README.md", plain)]):
        if name == "Room.tsx":
            d.rectangle([28, 96 + i * 46 - 6, 516, 96 + i * 46 + 38], fill=(41, 46, 66))
        d.text((56 + depth * 34, 96 + i * 46), name, font=f, fill=colour)

    window([540, 66, w - 24, 1064], True)
    for i, line in enumerate(CODE):
        y = 100 + i * 49
        d.text((610, y), str(i + 1), font=f, fill=(66, 74, 104), anchor="ra")
        x, word, quote = 650, "", None
        if line.strip().startswith("/**"):
            d.text((x, y), line, font=f, fill=dim)
            continue
        tokens = []
        for ch in line + "\n":
            if quote:
                word += ch
                if ch == quote:
                    tokens.append((word, green)); word, quote = "", None
            elif ch in "'\"" and not (ch == "'" and word.isalpha()):
                tokens.append((word, None)); word, quote = ch, ch
            elif ch.isalnum() or ch == "_":
                word += ch
            else:
                tokens += [(word, None), (ch, cyan if ch in "{}()<>=/[]" else plain)]
                word = ""
        for text, colour in tokens:
            text = text.rstrip("\n")
            if colour is None:
                colour = purple if text in KEYWORDS else orange if text[:1].isdigit() else blue if text[:1].isupper() else plain
            d.text((x, y), text, font=f, fill=colour)
            x += d.textlength(text, font=f)

    window([540, 1084, w - 24, h - 24])
    for i, line in enumerate([[("~/room ", green), ("npm run build", plain)], [("✓ ", green), ("built in 412ms", dim)], [],
                              [("~/room ", green), ("git log --oneline -1", plain)], [("c09df0d ", orange), ("Turn the lamp on", plain)]]):
        x = 580
        for text, colour in line:
            d.text((x, 1112 + i * 48), text, font=f, fill=colour)
            x += d.textlength(text, font=f)
    img.save(OUT / "monitor.png")


def draw_macbook_screen():
    """A piano roll over a dusk landscape."""
    w, h = 1680, 1050
    img = landscape(w, h, (46, 52, 98), (236, 150, 118), ((0.70, 80, (128, 82, 112)), (0.80, 70, (84, 58, 96)), (0.90, 50, (46, 38, 72))), 0, 1.2)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, 34], fill=(38, 38, 62))
    x0, y0, x1, y1 = 170, 120, w - 170, h - 190
    d.rounded_rectangle([x0, y0, x1, y1], 18, fill=(30, 30, 38))
    d.rounded_rectangle([x0, y0, x1, y0 + 70], 18, fill=(44, 44, 54))
    d.rectangle([x0, y0 + 40, x1, y0 + 70], fill=(44, 44, 54))
    for i, c in enumerate(((255, 95, 87), (254, 188, 46), (40, 200, 64))):
        d.ellipse([x0 + 24 + i * 32, y0 + 26, x0 + 42 + i * 32, y0 + 44], fill=c)
    rows, left, top = 24, x0 + 90, y0 + 70
    step = (y1 - 20 - top) / rows
    for r in range(rows):
        black = (rows - 1 - r) % 12 in (1, 3, 6, 8, 10)
        y = top + r * step
        d.rectangle([left, y, x1, y + step - 1], fill=(33, 33, 42) if black else (39, 39, 49))
        d.rectangle([x0 + 8, y, left - 8, y + step - 2], fill=(24, 24, 28) if black else (222, 222, 226))
    width = (x1 - left) / 32
    for b in range(33):
        d.line([left + b * width, top, left + b * width, y1 - 20], fill=(74, 74, 90) if b % 4 == 0 else (50, 50, 62))
    scale, rnd, pitch = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23], random.Random(12), 8
    beat = 0.0
    while beat < 31:
        length = rnd.choice([1, 1, 1, 2, 2, 3])
        pitch = min(13, max(6, pitch + rnd.choice([-2, -1, -1, 1, 1, 2])))
        for p, colour in ((scale[pitch], (255, 170, 120)), (scale[pitch - 6 + int(beat) % 3], (122, 162, 247))):
            y = top + (rows - 1 - p) * step
            d.rounded_rectangle([left + beat * width + 2, y + 3, left + min(32, beat + length) * width - 3, y + step - 4], 5, fill=colour)
        beat += length
    d.line([left + 13.4 * width, top, left + 13.4 * width, y1 - 20], fill=(255, 255, 255), width=3)
    d.rounded_rectangle([w / 2 - 330, h - 104, w / 2 + 330, h - 20], 24, fill=(112, 84, 108))
    for i, c in enumerate(((90, 140, 240), (240, 120, 110), (250, 200, 90), (110, 200, 140), (170, 130, 230), (235, 235, 240), (80, 90, 110), (240, 150, 190))):
        d.rounded_rectangle([w / 2 - 312 + i * 79, h - 93, w / 2 - 250 + i * 79, h - 31], 15, fill=c)
    img.save(OUT / "macbook_screen.png")


def draw_wood():
    """Dark reddish wood with the grain along its length, for the spacebar."""
    rng = np.random.default_rng(11)
    w, h = 1024, 160
    total = np.zeros((h, w))
    for cells, weight in (((4, 5), 1.0), ((3, 22), 0.9), ((6, 60), 0.6), ((40, 150), 0.35)):
        noise = Image.fromarray((rng.random((cells[1], cells[0])) * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
        total += np.asarray(noise, float) / 255 * weight
    total = np.clip((total - total.mean()) / total.std() * 0.22 + 0.5, 0, 1)[..., None]
    out = np.array([56, 28, 18]) * (1 - total) + np.array([96, 53, 35]) * total
    Image.fromarray(out.astype("uint8")).save(OUT / "wood_red.png")


def draw_clock():
    """The dial of the wall clock: cream, with marks around it and geometric numerals that turn with it."""
    px, scale = 1536, 3
    size, mid = px * scale, px * scale / 2
    ink, img = (17, 17, 18), Image.new("RGB", (px * scale,) * 2, (216, 211, 188))
    d = ImageDraw.Draw(img)

    def line(points, width):
        d.line(points, fill=ink, width=round(width), joint="curve")

    def spot(angle, r):
        return mid + r * mid * math.sin(angle), mid - r * mid * math.cos(angle)

    for i in range(60):
        start, end, width = (0.893, 0.990, 0.0135) if i % 5 == 0 else (0.957, 0.988, 0.0062)
        line([spot(math.tau * i / 60, start), spot(math.tau * i / 60, end)], width * mid)

    def arc(cx, cy, rx, ry, a, b, steps=60):
        """From angle a to b in degrees, against the clock, 0 to the right."""
        return [(cx + rx * math.cos(math.radians(a + (b - a) * i / steps)), cy + ry * math.sin(math.radians(a + (b - a) * i / steps))) for i in range(steps + 1)]

    # Middle lines of the strokes, for digits one unit high: width, then the strokes.
    six = [arc(0.31, 0.30, 0.245, 0.245, 0, 360), [(0.40, 1.0), (0.098, 0.425)]]
    digits = {
        "0": (0.70, [arc(0.35, 0.5, 0.285, 0.445, 0, 360)]),
        "1": (0.33, [[(0.23, 0.0), (0.23, 1.0)], [(0.03, 0.945), (0.29, 0.945)]]),
        "2": (0.60, [arc(0.30, 0.715, 0.225, 0.230, 178, -38) + [(0.105, 0.075)], [(0.03, 0.055), (0.58, 0.055)]]),
        "3": (0.56, [arc(0.255, 0.735, 0.195, 0.210, 165, -90), arc(0.255, 0.290, 0.235, 0.235, 90, -168)]),
        "4": (0.66, [[(0.47, 0.0), (0.47, 0.93)], [(0.485, 0.955), (0.085, 0.285)], [(0.04, 0.265), (0.64, 0.265)]]),
        "5": (0.56, [[(0.50, 0.945), (0.19, 0.945), (0.125, 0.555)], arc(0.265, 0.310, 0.240, 0.255, 124, -158)]),
        "6": (0.62, six),
        "7": (0.58, [[(0.02, 0.945), (0.50, 0.945), (0.135, 0.0)]]),
        "8": (0.58, [arc(0.29, 0.745, 0.178, 0.200, 0, 360), arc(0.29, 0.290, 0.232, 0.235, 0, 360)]),
        "9": (0.62, [[(0.62 - x, 1 - y) for x, y in stroke] for stroke in six]),
    }
    high, stroke = 0.222, 0.031  # of the radius
    for hour in range(1, 13):
        angle = math.tau * hour / 12
        # The ones in the lower half stand the other way up.
        turn = angle + (math.pi if 3 < hour < 9 else 0)
        text, gap = str(hour), 0.05
        wide = sum(digits[c][0] for c in text) + gap * (len(text) - 1)
        cx, cy = spot(angle, 0.735)
        x0 = -wide / 2
        for c in text:
            for points in digits[c][1]:
                put = []
                for x, y in points:
                    u, v = (x0 + x) * high * mid, (y - 0.5) * high * mid
                    put.append((cx + u * math.cos(turn) + v * math.sin(turn), cy + u * math.sin(turn) - v * math.cos(turn)))
                line(put, stroke * mid)
                # Fills the thin gaps that are left on the outside of a bend.
                r, closed = stroke * mid * 0.49, math.dist(put[0], put[-1]) < 1
                for p in put if len(put) > 10 else []:
                    if closed or min(math.dist(p, put[0]), math.dist(p, put[-1])) > r:
                        d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=ink)
            x0 += digits[c][0] + gap
    img.resize((px, px), Image.LANCZOS).save(OUT / "clock.png")


def draw_cup():
    """The sticker on the coffee cup, and the shape to cut it to."""
    px, width = 20000, 0.0541  # pixels per metre; along the curve of the cup
    svg = ROOT / "assets/logos/kopiketuk.svg"
    art = Image.open(io.BytesIO(subprocess.run(["rsvg-convert", "-w", str(round(width * px)), "--keep-aspect-ratio", str(svg)], check=True, capture_output=True).stdout)).convert("RGBA")
    sheet = Image.new("RGB", art.size, (246, 181, 44))  # its own yellow, so that no other colour shows at the edge
    sheet.paste(art, (0, 0), art)
    sheet.save(OUT / "cup.png")
    soft = art.getchannel("A").filter(ImageFilter.GaussianBlur(2))
    (OUT / "cup.json").write_text(json.dumps({"outline": outline(soft, 127, px), "size": [n / px for n in art.size]}))


def draw_label():
    img = Image.new("RGB", (512, 64), (5, 5, 5))
    f = ImageFont.truetype(SANS_BOLD, 44)
    d, x = ImageDraw.Draw(img), 70
    for ch in "SAMSUNG":
        d.text((x, 6), ch, font=f, fill=(150, 152, 156))
        x += d.textlength(ch, font=f) + 12
    img.save(OUT / "monitor_label.png")


def android_cover():
    """The cover of Menjadi Android Developer Expert, drawn again after a small picture of it."""
    w, h = 1037, 1471
    text = "font-family='Noto Sans' fill='#fff'"
    img = drawn(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">
      <defs><linearGradient id="n" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#141f33"/><stop offset="0.5" stop-color="#1b2742"/><stop offset="1" stop-color="#18253c"/></linearGradient></defs>
      <rect width="{w}" height="{h}" fill="url(#n)"/>
      <g stroke-linecap="round" fill="none"><circle cx="120" cy="1110" r="460" fill="#fff"/><path d="M284 760 L350 600 M500 1041 L677 1012" stroke="#fff" stroke-width="98"/>
      <circle cx="120" cy="1110" r="424" fill="#b4d600"/><path d="M284 760 L350 600 M500 1041 L677 1012" stroke="#b4d600" stroke-width="28"/></g>
      <polygon points="-10,928 460,1485 -10,1485" fill="#b4d600"/><path d="M-20 916 L470 1497" stroke="#fff" stroke-width="44"/>
      <circle cx="169" cy="827" r="36" fill="#fff"/><circle cx="406" cy="1137" r="37" fill="#fff"/>
      <text x="65" y="90" {text} font-size="23" font-style="italic" font-weight="500" textLength="180">Android Associate</text>
      <text x="65" y="182" {text} font-size="50" font-weight="800" textLength="190" lengthAdjust="spacingAndGlyphs">Menjadi</text>
      <text x="67" y="268" {text} font-size="76" font-weight="800" textLength="712" lengthAdjust="spacingAndGlyphs">Android Developer</text>
      <text x="67" y="351" {text} font-size="76" font-weight="800" textLength="243" lengthAdjust="spacingAndGlyphs">Expert</text>
      <text x="69" y="475" {text} font-size="34" font-weight="500" textLength="567" lengthAdjust="spacingAndGlyphs">Ahmad Imaduddin <tspan font-size="25">dan</tspan> Sidiq Permana</text>
    </svg>""", (w, h))
    logo = svg(ROOT / "assets/logos/dicoding.svg", 279).getchannel("A")
    img.paste((255, 255, 255), (667, 1262), logo)
    return img


def draw_books():
    """All covers in one sheet, each with a spine drawn to match on its left."""
    sheet = Image.new("RGB", books.SHEET, (128, 128, 128))
    noto = "/usr/share/fonts/noto/"
    novel_ink = {"book_1": (250, 214, 110), "book_2": (255, 226, 140), "book_3": (240, 238, 244), "book_4": (176, 38, 40)}
    for key, title, author, _, _, _, _, style in books.BOOKS:
        x, y, sw, cw = books.cells()[key]
        h = books.CELL_H
        cover = android_cover() if style == "android" else Image.open(ROOT / f"reference/{key}.jpg").convert("RGB")
        if key == "book_8":  # the picture has a thin black frame of its own
            cover = cover.crop((4, 4, cover.width - 4, cover.height - 4))
        cover = cover.resize((cw, h), Image.LANCZOS)
        # The printed picture runs around the edge, so start from the cover's rim.
        rim = cover.crop((0, 0, max(4, cw // 40), h)).resize((1, h), Image.BOX).filter(ImageFilter.GaussianBlur(3))
        spine = rim.resize((sw, h))
        if style == "martin":
            spine = Image.blend(spine, Image.new("RGB", (sw, h), (8, 12, 22)), 0.5)
        elif style in ("yellow", "red"):
            spine = Image.new("RGB", (sw, h), cover.getpixel((cw // 30, h // 2)))
        elif style in ("rust", "beck", "evans"):
            spine = Image.new("RGB", (sw, h), {"rust": (255, 249, 208), "beck": (6, 5, 8), "evans": cover.getpixel((cw // 30, h // 2))}[style])
        elif style == "truth":
            spine = Image.new("RGB", (sw, h), (250, 250, 248))
        elif style == "android":
            spine = Image.new("RGB", (sw, h), (24, 36, 60))
        elif style == "kotlin":  # as its frame: from orange to pink
            spine = Image.fromarray(np.linspace((248, 138, 11), (205, 88, 160), h).round().astype("uint8")[:, None].repeat(sw, 1))
        # Lettering runs from top to bottom: draw it lying down, then turn it.
        lying = Image.new("RGBA", (h, sw), (0, 0, 0, 0))
        d = ImageDraw.Draw(lying)
        faces = {"novel": ("NotoSerifDisplay-BoldItalic.ttf", "NotoSans-Regular.ttf"), "martin": ("NotoSans-Bold.ttf", "NotoSans-Regular.ttf"),
                 "yellow": ("NotoSerif-Bold.ttf", "NotoSans-Medium.ttf"), "red": ("NotoSerifDisplay-Medium.ttf", "NotoSans-Bold.ttf"),
                 "money": ("NotoSerifDisplay-Bold.ttf", "NotoSans-Bold.ttf"), "rust": ("NotoSans-Black.ttf", "NotoSans-Bold.ttf"),
                 "beck": ("NotoSerif-Medium.ttf", "NotoSerif-Regular.ttf"), "evans": ("NotoSans-Medium.ttf", "NotoSans-Medium.ttf"),
                 "truth": ("NotoSans-Black.ttf", "NotoSans-Bold.ttf"), "android": ("NotoSans-Black.ttf", "NotoSans-Medium.ttf"), "kotlin": ("NotoSans-Black.ttf", "NotoSans-MediumItalic.ttf")}[style]
        ink = novel_ink.get(key) or ((20, 20, 20) if style in ("yellow", "money", "rust", "evans", "truth") else (248, 246, 242))
        ink2 = {"novel": (245, 245, 245), "truth": (194, 24, 28)}.get(style, ink)
        size = min(sw * 0.60, 78)
        text = title.upper() if style in ("yellow", "red", "rust", "truth") else title
        while ImageFont.truetype(noto + faces[0], round(size)).getlength(text) > h * 0.62:
            size -= 1
        small = min(sw * 0.30, 34)
        start = h * {"money": 0.19, "rust": 0.09, "beck": 0.09, "truth": 0.27}.get(style, 0.055)
        end = h * (0.95 if style in ("novel", "rust", "beck", "evans", "android", "kotlin", "truth") else 0.90)
        room = end - start - ImageFont.truetype(noto + faces[0], round(size)).getlength(text) - h * 0.05
        while ImageFont.truetype(noto + faces[1], round(small)).getlength(author) > room:
            small -= 1
        d.text((start, sw / 2), text, font=ImageFont.truetype(noto + faces[0], round(size)), fill=ink, anchor="lm")
        d.text((end, sw / 2), author, font=ImageFont.truetype(noto + faces[1], round(small)), fill=ink2, anchor="rm")
        if style == "martin":
            d.rectangle([h * 0.93, 0, h * 0.934, sw], fill=(235, 238, 242))
            d.ellipse([h * 0.955 - sw * 0.0, sw * 0.33, h * 0.955 + sw * 0.34, sw * 0.67], fill=(40, 150, 170))
        if style in ("rust", "beck"):
            d.rectangle([0, 0, h * 0.051, sw], fill=(232, 78, 38) if style == "rust" else (136, 127, 188))
        if style == "truth":
            d.rectangle([0, 0, h * 0.237, sw], fill=(200, 20, 24))
        if style == "red":
            d.rectangle([h * 0.93, 0, h, sw], fill=(176, 178, 184))
        turned = lying.rotate(-90, expand=True, resample=Image.BICUBIC)
        spine.paste(turned, (0, 0), turned)
        # Repeat the outermost pixels outwards, so edges never pick up a neighbour.
        whole = Image.new("RGB", (sw + cw, h))
        whole.paste(spine, (0, 0))
        whole.paste(cover, (sw, 0))
        sheet.paste(whole.resize((sw + cw + 16, h + 16)), (x - 8, y - 8))
        sheet.paste(whole, (x, y))
    sheet.save(OUT / "books.jpg", quality=92)


def drawn(text, size):
    """A drawing in words (SVG) as a picture."""
    done = subprocess.run(["rsvg-convert", "-w", str(size[0]), "-h", str(size[1])], input=text.encode(), check=True, capture_output=True)
    return Image.open(io.BytesIO(done.stdout)).convert("RGB")


def cloth(w, h, colour, seed):
    """Fine linen: crossing threads, some thicker than others."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w]
    threads = 0.5 * np.sin(xx * math.pi / 1.5) * rng.uniform(0.4, 1, (1, w)) + 0.5 * np.sin(yy * math.pi / 1.5 + (xx // 3 % 2) * math.pi) * rng.uniform(0.4, 1, (h, 1))
    slubs = np.asarray(Image.fromarray((rng.random((h // 3, w // 40 + 2)) * 255).astype("uint8")).resize((w, h), Image.BICUBIC), float) / 255 - 0.5
    return np.clip(np.array(colour) * (1 + 0.20 * threads + 0.22 * slubs)[..., None], 0, 255)


def draw_courses():
    """The sheet of the slim series, and the one of the Nanodegrees with where it is gold."""
    def put(sheet, whole, x, y, edge):
        sheet.paste(whole.resize((whole.width + 2 * edge, whole.height + 2 * edge)), (x - edge, y - edge))
        sheet.paste(whole, (x, y))

    sheet = Image.new("RGB", courses.SHEET, (128, 128, 128))
    for key, (x, y, sw, cw) in courses.cells().items():
        whole = Image.new("RGB", (sw + cw, courses.CELL_H))
        whole.paste(drawn(courses.spine(key), (courses.CELL_H, sw)).rotate(-90, expand=True), (0, 0))
        whole.paste(drawn(courses.cover(key), (cw, courses.CELL_H)), (sw, 0))
        put(sheet, whole, x, y, 4)
    sheet.save(OUT / "courses.png")

    big = Image.new("RGB", courses.BIG_SHEET, (24, 32, 48))
    shine = Image.new("RGB", courses.BIG_SHEET, (255, 220, 0))  # nothing, how rough, how much metal
    for n, (key, _, _, colour) in enumerate(courses.NANODEGREES):
        x, y, sw, cw = courses.big_cells()[key]
        h = courses.BIG_CELL
        foil = Image.new("L", (sw + cw, h))
        foil.paste(drawn(courses.gold_spine(key), (sw, h)).convert("L"), (0, 0))
        foil.paste(drawn(courses.gold_cover(key), (cw, h)).convert("L"), (sw, 0))
        part = np.asarray(foil, float)[..., None] / 255
        joint = 1 - 0.45 * np.exp(-((np.arange(sw + cw) - sw - 15) / 4.5) ** 2)  # where the board folds
        linen = cloth(sw + cw, h, colour, 40 + n) * joint[None, :, None]
        gold = np.array([232, 186, 104]) * (1 + 0.05 * np.random.default_rng(n).normal(0, 1, (h, sw + cw, 1)))
        put(big, Image.fromarray(np.clip(linen * (1 - part) + gold * part, 0, 255).astype("uint8")), x, y, 10)
        part = part[..., 0]
        put(shine, Image.fromarray(np.stack([np.full_like(part, 255), 225 - 150 * part, 255 * part], -1).astype("uint8")), x, y, 10)
    big.save(OUT / "nanodegrees.png")
    shine.save(OUT / "nanodegrees_orm.png")


def grain(w, h, layers, seed):
    rng = np.random.default_rng(seed)
    total = np.zeros((h, w))
    for (across, along), weight in layers:
        noise = Image.fromarray((rng.random((along, across)) * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
        total += np.asarray(noise, float) / 255 * weight
    return np.clip((total - total.mean()) / total.std() * 0.2 + 0.5, 0, 1)[..., None]


def draw_shelf_surfaces():
    wood = grain(2048, 1024, (((3, 7), 1.0), ((4, 40), 0.8), ((9, 170), 0.6), ((60, 500), 0.4)), 31)
    birch = np.array([196, 160, 118]) * (1 - wood) + np.array([226, 196, 156]) * wood
    Image.fromarray(birch.astype("uint8")).save(OUT / "birch.jpg", quality=92)
    walnut = np.array([64, 40, 27]) * (1 - wood) + np.array([118, 78, 52]) * wood
    Image.fromarray(walnut.astype("uint8")).save(OUT / "walnut.jpg", quality=92)
    # Woven felt: crossing threads with uneven yarn.
    n = 1024
    yy, xx = np.mgrid[0:n, 0:n]
    weave = np.where((xx // 8 + yy // 8) % 2, np.sin(np.pi * (xx % 8 + 0.5) / 8), np.sin(np.pi * (yy % 8 + 0.5) / 8))
    yarn = np.random.default_rng(8).normal(0, 1, (n // 8, n // 8)).repeat(8, 0).repeat(8, 1)
    cloth = np.clip(118 + weave * 26 + yarn * 9, 0, 255)[..., None] * np.array([1.0, 0.985, 0.96])
    Image.fromarray(np.clip(cloth, 0, 255).astype("uint8")).save(OUT / "felt.jpg", quality=90)


def outline(mask, level, px):
    """The longest contour of a soft mask, in metres from its middle, without needless points."""
    lines = contourpy.contour_generator(z=np.asarray(mask, float)).lines(level)
    line = max(lines, key=len)[:-1]
    keep = np.zeros(len(line), bool)
    # Ramer-Douglas-Peucker, from two points far apart.
    far = int(np.argmax(((line - line[0]) ** 2).sum(1)))
    keep[[0, far]] = True
    closed = np.vstack([line, line[:1]])
    todo = [(0, far), (far, len(line))]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        way = closed[b] - closed[a]
        off = np.abs(way[0] * (closed[a + 1:b, 1] - closed[a][1]) - way[1] * (closed[a + 1:b, 0] - closed[a][0])) / (np.hypot(*way) or 1)
        k = int(np.argmax(off))
        if off[k] > 0.00006 * px:
            keep[a + 1 + k] = True
            todo += [(a, a + 1 + k), (a + 1 + k, b)]
    points = (line[keep] - (np.array(mask.size) - 1) / 2) / px * (1, -1)
    x, y = points.T
    if (x * np.roll(y, -1) - y * np.roll(x, -1)).sum() < 0:
        points = points[::-1]  # counter-clockwise
    return points.round(6).tolist()


def grown(mask, r):
    """A mask made larger by `r` pixels all around, or smaller when negative."""
    if r < 0:
        return ~grown(~mask, -r)
    k = math.ceil(r)
    y, x = np.mgrid[-k:k + 1, -k:k + 1]
    size = [n + 2 * k for n in mask.shape]
    sums = np.fft.irfft2(np.fft.rfft2(mask, size) * np.fft.rfft2(x * x + y * y <= r * r, size), size)
    return sums[k:-k, k:-k] > 0.5


def draw_pins():
    """All logos on one sheet, on white, and the shapes of the stickers cut around them."""
    px, white, room = 6000, 0.0017, 0.010  # pixels per metre; width of the white edge; space around
    faces, shapes = [], []
    for file, _, _, width, _, _ in PINS:
        path = ROOT / "assets/logos" / file
        if path.suffix == ".svg":
            logo = Image.open(io.BytesIO(subprocess.run(["rsvg-convert", "-w", str(round(width * px * 1.2)), "--keep-aspect-ratio", str(path)], check=True, capture_output=True).stdout)).convert("RGBA")
        else:
            logo = Image.open(path).convert("RGBA")
        logo = logo.crop(logo.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())
        logo = logo.resize((round(width * px), round(width * px * logo.height / logo.width)), Image.LANCZOS)
        size = [round(n + 2 * room * px) for n in logo.size]
        corner = (round(room * px), round(room * px))
        face = Image.new("RGB", size, WHITE)
        face.paste(logo, corner, logo)
        faces.append(face)
        # Close the gaps between letters and other loose parts, then leave a thin edge all around.
        mask = Image.new("L", size, 0)
        mask.paste(logo.getchannel("A"), corner)
        for gap in np.arange(0.0042, room - 0.0005, 0.0006) * px:  # until it is all one piece
            solid = grown(grown(np.asarray(mask) > 100, gap), white * px - gap)
            outside = Image.fromarray(np.uint8(solid) * 255).copy()
            ImageDraw.floodfill(outside, (0, 0), 128)
            solid = np.asarray(outside) != 128  # holes are part of it
            if len(contourpy.contour_generator(z=solid.astype(float)).lines(0.5)) == 1:
                break
        else:
            raise ValueError(f"{file} falls apart")
        soft = Image.fromarray(np.uint8(solid) * 255).filter(ImageFilter.GaussianBlur(3))
        shapes.append({"outline": outline(soft, 127, px), "size": [n / px - 2 * (room - white) for n in size]})
    # Row by row, the tall ones first.
    across, x, y, tall, spots = 2560, 0, 0, 0, {}
    for i in sorted(range(len(faces)), key=lambda i: -faces[i].height):
        w, h = faces[i].size
        if x + w > across:
            x, y, tall = 0, y + tall, 0
        spots[i] = (x, y)
        x, tall = x + w, max(tall, h)
    sheet = Image.new("RGB", (across, y + tall), WHITE)
    for i, spot in spots.items():
        sheet.paste(faces[i], spot)
        w, h = faces[i].size
        shapes[i]["uv"] = [[(spot[0] + w / 2) / across, 1 - (spot[1] + h / 2) / sheet.height], [px / across, px / sheet.height]]
    sheet.save(OUT / "pins.png")
    (OUT / "pins.json").write_text(json.dumps(shapes))


def draw_chair_fabrics():
    """Black canvas for the desk chair, and the see-through net of its back."""
    n = 512
    yy, xx = np.mgrid[0:n, 0:n]
    rng = np.random.default_rng(12)
    weave = np.where((xx // 4 + yy // 4) % 2, np.sin(np.pi * (xx % 4 + 0.5) / 4), np.sin(np.pi * (yy % 4 + 0.5) / 4))
    yarn = rng.normal(0, 1, (n // 4, n // 4)).repeat(4, 0).repeat(4, 1)
    cloth = np.clip(28 + weave * 9 + yarn * 2.2, 0, 255)[..., None] * np.array([1.0, 1.0, 1.02])
    Image.fromarray(cloth.astype("uint8")).save(OUT / "chair_cloth.jpg", quality=90)
    # 32 threads each way over 38 mm; thicker across than along.
    n, step = 512, 16
    yy, xx = np.mgrid[0:n, 0:n]
    thread = np.maximum(np.clip(3.6 - np.abs(yy % step - 7.5), 0, 1), np.clip(2.2 - np.abs(xx % step - 7.5), 0, 1))
    rgba = np.dstack([np.full((n, n, 3), 24.0), thread * 255])
    Image.fromarray(rgba.astype("uint8"), "RGBA").save(OUT / "chair_net.png")


def draw_games():
    """Spines of the PS4 cases, then the lettering of the console and its controller."""
    noto = "/usr/share/fonts/noto/"
    sheet = Image.new("RGB", games.SHEET, (10, 10, 11))
    w, h = games.SPINE
    faces = ("NotoSerif-Black.ttf", "NotoSans-Bold.ttf", "NotoSerif-Bold.ttf", "NotoSans-Black.ttf",
             "NotoSans-BlackItalic.ttf", "NotoSans-Black.ttf", "NotoSans-BlackItalic.ttf")
    band = round(h * 0.135)
    for i, (title, maker, top, bottom, ink, accent) in enumerate(games.GAMES):
        k = np.linspace(0, 1, h)[:, None, None]
        spine = Image.fromarray((np.array(top) * (1 - k) + np.array(bottom) * k).repeat(w, 1).astype("uint8"))
        lying = Image.new("RGBA", (h, w), (0, 0, 0, 0))
        d = ImageDraw.Draw(lying)
        d.rectangle([0, 0, band, w], fill=(0, 74, 158))
        d.text((band * 0.52, w / 2), "PS4", font=ImageFont.truetype(noto + "NotoSans-Medium.ttf", round(w * 0.56)), fill=(250, 250, 250), anchor="mm")
        d.rectangle([band, 0, band + 7, w], fill=accent)
        big, _, small = title.partition("  ")
        size, room = w * 0.62, h * (0.40 if small else 0.60)
        while ImageFont.truetype(noto + faces[i], round(size)).getlength(big) > room:
            size -= 1
        f = ImageFont.truetype(noto + faces[i], round(size))
        x = band + h * 0.045
        d.text((x, w / 2), big, font=f, fill=ink, anchor="lm")
        if small:
            d.text((x + f.getlength(big) + 34, w / 2), small, font=ImageFont.truetype(noto + "NotoSans-Medium.ttf", round(w * 0.32)), fill=accent if i != 6 else (240, 240, 240), anchor="lm")
        d.text((h * 0.975, w / 2), maker, font=ImageFont.truetype(noto + "NotoSans-Bold.ttf", round(w * 0.20)), fill=ink, anchor="rm")
        turned = lying.rotate(-90, expand=True, resample=Image.BICUBIC)
        spine.paste(turned, (0, 0), turned)
        x0 = i * games.STEP
        sheet.paste(spine.resize((w + 20, h)), (x0, 0))
        sheet.paste(spine, (x0 + 10, 0))
    d, m = ImageDraw.Draw(sheet), games.MARKS
    for row in range(4):  # triangle, circle, cross, square
        x, y = games.cell(0, row)
        cx, cy, r = x + m / 2, y + m / 2, 62
        colour = ((88, 190, 160), (214, 104, 96), (130, 158, 214), (204, 134, 178))[row]
        if row == 0:
            pts = [(cx + r * 1.08 * math.sin(a), cy + 8 - r * 1.08 * math.cos(a)) for a in (0, math.tau / 3, 2 * math.tau / 3)]
            d.line([*pts, pts[0], pts[1]], fill=colour, width=13, joint="curve")
        elif row == 1:
            d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=colour, width=13)
        elif row == 2:
            for s in (-1, 1):
                d.line([(cx - r * 0.85, cy - s * r * 0.85), (cx + r * 0.85, cy + s * r * 0.85)], fill=colour, width=13)
        else:
            d.rectangle([cx - r * 0.86, cy - r * 0.86, cx + r * 0.86, cy + r * 0.86], outline=colour, width=13)
    for row, (text, face, size) in enumerate((("SONY", "NotoSerif-Medium.ttf", 74), ("PS4", "NotoSans-Light.ttf", 104))):
        x, y = games.cell(1, row)
        d.rectangle([x, y, x + 2 * m, y + m], fill=(38, 38, 39))
        d.text((x + m, y + m / 2), text, font=ImageFont.truetype(noto + face, size), fill=(84, 84, 86), anchor="mm")
    sheet.save(OUT / "games.jpg", quality=93)


def draw_game_covers():
    """Fronts of the cases: a plain drawing and the title, not the publishers' artwork."""
    noto = "/usr/share/fonts/noto/"
    k = 2  # drawn at twice the size
    w, h = games.COVER[0] * k, games.COVER[1] * k
    sheet = Image.new("RGB", (games.COVER[0] * 4, games.COVER[1] * 2), (12, 55, 120))
    faces = ("NotoSerif-Black.ttf", "NotoSans-Bold.ttf", "NotoSerif-Bold.ttf", "NotoSans-Black.ttf",
             "NotoSans-BlackItalic.ttf", "NotoSans-Black.ttf", "NotoSans-BlackItalic.ttf")
    band = round(h * 0.085)
    for i, (title, maker, top, bottom, ink, accent) in enumerate(games.GAMES):
        t = np.linspace(0, 1, h)[:, None, None]
        img = Image.fromarray((np.array(top) * (1 - t) + np.array(bottom) * t).repeat(w, 1).astype("uint8"))
        layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        cx, cy = w / 2, h * 0.40
        if i == 0:  # a low sun behind the hills
            d.ellipse([cx - 300, cy - 260, cx + 300, cy + 340], fill=(*accent, 235))
            for y0, a, f, c in ((0.55, 46, 2.1, (96, 14, 12)), (0.60, 30, 3.4, (30, 8, 8))):
                d.polygon([(0, h)] + [(x, h * y0 + a * math.sin(x / w * math.tau * f + y0 * 40) + 0.5 * a * math.sin(x / w * 23 + 2)) for x in range(0, w + 8, 8)] + [(w, h)], fill=(*c, 255))
        elif i == 1:  # the lines of a pitch
            for r in (330, 326, 322):
                d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(*accent, 255), width=9)
            d.line([(0, cy), (w, cy)], fill=(*accent, 255), width=9)
            d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=(*accent, 255))
        elif i == 2:  # a mask-like ring of leaves
            for n in range(14):
                a = n / 14 * math.tau
                leaf = [(cx + math.cos(a + o) * r, cy + math.sin(a + o) * r) for o, r in ((0, 150), (0.17, 255), (0, 370), (-0.17, 255))]
                d.polygon(leaf, fill=(*accent, 120 + 9 * n))
            d.ellipse([cx - 95, cy - 95, cx + 95, cy + 95], fill=(*ink, 235))
        elif i == 3:  # two that overlap
            for sx, c in ((-1, accent), (1, (70, 170, 190))):
                disc = Image.new("RGBA", (w, h), (0, 0, 0, 0))
                ImageDraw.Draw(disc).ellipse([cx + sx * 135 - 250, cy - 250, cx + sx * 135 + 250, cy + 250], fill=(*c, 205))
                layer = Image.alpha_composite(layer, disc)
            d = ImageDraw.Draw(layer)
        elif i == 4:  # a finish flag
            s = 90
            for a in range(12):
                for b in range(6):
                    if (a + b) % 2 == 0:
                        x, y = a * s, cy - 3 * s + b * s
                        wave = [18 * math.sin((x + o) / w * math.tau * 1.5) for o in (0, s)]
                        d.polygon([(x, y + wave[0]), (x + s, y + wave[1]), (x + s, y + s + wave[1]), (x, y + s + wave[0])], fill=(*(ink if b < 9 else accent), 240))
        else:  # a web
            hub = (w * (0.5 if i == 5 else 0.78), h * (0.36 if i == 5 else 0.24))
            spokes = [n / 16 * math.tau + 0.1 for n in range(16)]
            for a in spokes:
                d.line([hub, (hub[0] + 1700 * math.cos(a), hub[1] + 1700 * math.sin(a))], fill=(*accent, 255), width=7)
            for ring in range(1, 13):
                r = 34 * ring ** 1.38
                for a, b in zip(spokes, spokes[1:] + [spokes[0] + math.tau]):
                    m = (a + b) / 2
                    pts = [(hub[0] + q * math.cos(x), hub[1] + q * math.sin(x)) for x, q in ((a, r), ((a + m) / 2, r * 0.93), (m, r * 0.905), ((m + b) / 2, r * 0.93), (b, r))]
                    d.line(pts, fill=(*accent, 255), width=6)
        shade = np.zeros((h, w, 4), "uint8")  # darker foot, so the title stays readable
        shade[..., :3] = bottom if i != 0 else (30, 8, 8)
        shade[..., 3] = (np.clip((np.linspace(0, 1, h) - 0.52) / 0.16, 0, 1) * 255).astype("uint8")[:, None]
        img = Image.alpha_composite(Image.alpha_composite(img.convert("RGBA"), layer), Image.fromarray(shade))
        d = ImageDraw.Draw(img)
        light = ink if i != 0 else (250, 232, 214)
        big, _, small = title.partition("  ")
        size, room = 150, w * 0.86
        words, lines = big.split(), []
        while True:  # at most three lines, as large as fits
            f, lines = ImageFont.truetype(noto + faces[i], size), [""]
            for word in words:
                longer = f"{lines[-1]} {word}".strip()
                if f.getlength(longer) <= room or not lines[-1]:
                    lines[-1] = longer
                else:
                    lines.append(word)
            if len(lines) <= 3 and max(map(f.getlength, lines)) <= room and len(lines) * size * 1.08 < h * (0.15 if small else 0.23):
                break
            size -= 2
        y = h * 0.69
        for line in lines:
            d.text((w * 0.07, y), line, font=f, fill=light, anchor="lt")
            y += size * 1.08
        if small:
            d.text((w * 0.07, y + 14), small, font=ImageFont.truetype(noto + "NotoSans-Medium.ttf", 58), fill=(240, 240, 240), anchor="lt")
        d.text((w * 0.07, h * 0.945), maker, font=ImageFont.truetype(noto + "NotoSans-Bold.ttf", 30), fill=light, anchor="lm")
        d.rectangle([0, 0, w, band], fill=(0, 74, 158))
        d.text((w * 0.07, band / 2), "PS4", font=ImageFont.truetype(noto + "NotoSans-Medium.ttf", 74), fill=(250, 250, 250), anchor="lm")
        sheet.paste(img.convert("RGB").resize(games.COVER, Image.LANCZOS), (i % 4 * games.COVER[0], i // 4 * games.COVER[1]))
    sheet.save(OUT / "game_covers.jpg", quality=92)


def draw_piano_surfaces():
    """Reddish wood for the piano, a lighter one for its legs, and the cover of the music book."""
    wood = grain(2048, 1024, (((3, 9), 1.0), ((5, 60), 0.9), ((12, 240), 0.7), ((80, 700), 0.45)), 47)
    for name, dark, light in (("redwood", (74, 38, 26), (134, 79, 56)), ("redwood_light", (112, 58, 32), (164, 96, 58))):
        Image.fromarray((np.array(dark) * (1 - wood) + np.array(light) * wood).astype("uint8")).save(OUT / f"{name}.jpg", quality=92)
    w, h = 1000, 1400
    img = Image.new("RGB", (w, h), (243, 239, 228))
    d = ImageDraw.Draw(img)
    gold, ink = (184, 152, 92), (58, 52, 46)
    for inset, width in ((46, 5), (62, 2), (104, 2)):
        d.rectangle((inset, inset, w - inset, h - inset), outline=gold, width=width)
    for sx, sy in ((0, 0), (1, 0), (0, 1), (1, 1)):  # leafy corners
        for k in range(7):
            r = 22 + k * 17
            cx, cy = 83 + (w - 166) * sx, 83 + (h - 166) * sy
            d.arc((cx - r, cy - r, cx + r, cy + r), 90 * [0, 1, 3, 2][sx + 2 * sy], 90 * [0, 1, 3, 2][sx + 2 * sy] + 90, fill=gold, width=3)
    for t in range(150, w - 150, 25):
        for y in (83, h - 83):
            d.ellipse((t - 4, y - 4, t + 4, y + 4), fill=gold)
    for t in range(150, h - 150, 25):
        for x in (83, w - 83):
            d.ellipse((x - 4, t - 4, x + 4, t + 4), fill=gold)
    serif = "/usr/share/fonts/liberation/LiberationSerif-Regular.ttf"
    for text, y, size, colour in (("EASY PIANO VERSION", 300, 40, ink), ("STUDIO", 560, 122, ink), ("GHIBLI", 700, 150, gold), ("OST BEST", 840, 66, ink)):
        d.text((w // 2, y), text, font=ImageFont.truetype(serif, size), fill=colour, anchor="mm")
    d.line((w // 2 - 120, 390, w // 2 + 120, 390), fill=gold, width=3)
    img.save(OUT / "piano_book.jpg", quality=92)


def draw_curtain():
    """Natural cotton with groups of navy stripes; 1024 px is 0.95 m of cloth."""
    w, h = 1024, 1024
    rng = np.random.default_rng(17)
    cloth = np.ones((h, w, 3)) * np.array([232, 225, 210])
    navy, faded = np.array([44, 50, 66]), np.array([140, 152, 162])
    for start in (60, 318, 575, 832):
        for off, wide, colour, much in ((0, 13, navy, 0.93), (22, 5, navy, 0.88), (34, 13, navy, 0.93), (118, 26, faded, 0.38), (150, 4, faded, 0.7)):
            cloth[:, start + off:start + off + wide] = cloth[:, start + off:start + off + wide] * (1 - much) + colour * much
    threads = rng.normal(0, 1, (1, w)) * 3.2 + rng.normal(0, 1, (h, 1)) * 3.2 + rng.normal(0, 1, (h, w)) * 4
    slubs = np.asarray(Image.fromarray((rng.random((256, 24)) * 255).astype("uint8")).resize((w, h), Image.BICUBIC), float) / 255
    cloth += (threads + (slubs - 0.5) * 9)[..., None]
    Image.fromarray(np.clip(cloth, 0, 255).astype("uint8")).save(OUT / "curtain.jpg", quality=90)


VIEW = (768, 1056)


def noise(w, h, cell, seed):
    """Soft random patches from -1 to 1, `cell` pixels large."""
    rnd = np.random.default_rng(seed)
    small = rnd.integers(0, 256, (h // cell + 3, w // cell + 3), dtype="uint8")
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), float) / 127.5 - 1


def ridge(points, w, wild, seed):
    """The upper edge of a hill, from a few points as parts of the picture."""
    x = np.arange(w) / w
    rnd = np.random.default_rng(seed)
    y = np.interp(x, *zip(*points))
    for waves, size in ((9, 0.45), (23, 0.3), (61, 0.18), (140, 0.1)):
        y += wild * size * np.interp(x, np.linspace(0, 1, waves), rnd.uniform(-1, 1, waves))
    return y


def view_shapes():
    """The hills outside: a mountain with a bare rock on top, and a wooded slope in front of it on the right."""
    w, h = VIEW
    rows = np.arange(h)[:, None] / h
    mountain = ridge([(0, 0.690), (0.10, 0.664), (0.20, 0.638), (0.285, 0.612), (0.325, 0.590), (0.35, 0.584), (0.395, 0.583), (0.425, 0.590), (0.445, 0.606), (0.52, 0.612), (0.60, 0.624),
                      (0.70, 0.640), (0.78, 0.652), (0.86, 0.676), (1, 0.70)], w, 0.006, 5)
    slope = ridge([(0, 0.775), (0.40, 0.772), (0.55, 0.750), (0.68, 0.712), (0.78, 0.684), (0.90, 0.660), (1, 0.648)], w, 0.018, 8)
    soft = 1.2 / h
    return [np.clip((rows - edge[None, :]) / soft, 0, 1) for edge in (mountain, slope)]


def blades(img, tones, seed):
    """Tall grass, the far end first."""
    w, h = img.size
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    count = 5200
    for i in range(count):
        near = (i / count) ** 1.15
        x, y = rnd.uniform(-30, w + 30), h * (0.795 + 0.27 * near) + rnd.gauss(0, 6)
        long, lean = (26 + 105 * near) * rnd.uniform(0.6, 1.25), rnd.gauss(0.10, 0.34)
        tip = (x + lean * long * 1.5, y - long)
        mid = (x + lean * long * 0.45, y - long * 0.62)
        tone = np.array(rnd.choice(tones), float) * rnd.uniform(0.82, 1.12) * (1.06 - 0.22 * near)
        fill = tuple(int(min(255, c)) for c in tone)
        d.line([(x, y), mid, tip], fill=fill, width=max(1, round(1 + 2.4 * near * rnd.random())), joint="curve")


def cables(img, tone):
    """The lines along the road."""
    w, h = img.size
    big = img.resize((w * 3, h * 3), Image.BICUBIC)
    d = ImageDraw.Draw(big)
    for y0, y1, sag, thick in ((0.265, 0.297, 0.003, 2), (0.340, 0.402, 0.006, 4), (0.462, 0.476, 0.004, 3), (0.648, 0.588, 0.006, 2), (0.664, 0.602, 0.007, 4), (0.688, 0.618, 0.008, 3), (0.742, 0.662, 0.012, 5)):
        line = [(3 * w * t, 3 * h * (y0 + (y1 - y0) * t + 4 * sag * t * (1 - t))) for t in np.linspace(0, 1, 60)]
        d.line(line, fill=tone, width=thick, joint="curve")
    return big.resize((w, h), Image.LANCZOS)


def draw_night():
    """The view after dark: the mountain against a blue sky, and a few lights far away."""
    w, h = VIEW
    rnd = random.Random(12)
    t = np.linspace(0, 1, h)[:, None, None]
    sky = np.array([11, 17, 40]) * (1 - t) + np.array([52, 70, 112]) * t
    view = np.broadcast_to(sky, (h, w, 3)).copy()
    stars = np.random.default_rng(3)
    for x, y, light in zip(stars.integers(0, w, 46), (stars.random(46) ** 1.4 * h * 0.5).astype(int), stars.uniform(10, 70, 46)):
        view[y, x] += light
    mountain, slope = view_shapes()
    for mask, tone in ((mountain, (17, 25, 46)), (slope, (10, 17, 27))):
        view = view * (1 - mask[..., None]) + np.array(tone) * mask[..., None]
    img = Image.fromarray(np.clip(view, 0, 255).astype("uint8"))
    ImageDraw.Draw(img).rectangle((0, h * 0.79, w, h), fill=(9, 15, 18))
    img = img.filter(ImageFilter.GaussianBlur(1.6))
    lights = Image.new("RGB", (w, h))
    for i in range(34):
        # Houses at the foot of the mountain, and a few up its side.
        r, cx = rnd.uniform(3, 8), rnd.uniform(0, w)
        cy = h * (rnd.uniform(0.735, 0.775) if i > 5 else rnd.uniform(0.67, 0.72))
        tint, power = rnd.choice([(255, 178, 96), (255, 200, 130), (255, 150, 80), (200, 215, 255)]), rnd.uniform(0.2, 0.75) * (1 if i > 5 else 0.5)
        dot = Image.new("RGB", (w, h))
        ImageDraw.Draw(dot).ellipse((cx - r, cy - r, cx + r, cy + r), fill=tuple(int(c * power) for c in tint))
        lights = Image.fromarray(np.maximum(np.asarray(lights), np.asarray(dot)))
    img = Image.fromarray(np.clip(np.asarray(img, float) + np.asarray(lights.filter(ImageFilter.GaussianBlur(1.6)), float), 0, 255).astype("uint8"))
    blades(img, [(9, 17, 17), (11, 21, 20), (8, 14, 16), (14, 25, 24)], 4)
    cables(img, (9, 12, 24)).save(OUT / "night.jpg", quality=92)


def draw_day():
    """The view by day, after a photo of the real one. Only the browser uses it. How see-through it is tells the sky,
    full, from the mountain and from what is near, half: at dawn the first gets its colour long before the others."""
    w, h = VIEW
    rows = np.linspace(0, 1, h)[:, None]
    t = np.clip(rows / 0.70, 0, 1)[..., None]
    view = np.broadcast_to(np.array([150, 190, 226]) * (1 - t) ** 1.1 + np.array([236, 240, 240]) * (1 - (1 - t) ** 1.1), (h, w, 3)).copy()
    # Thin high clouds, wider than they are high.
    cloud = sum(noise(w, h * 4, cell, seed)[::4][:h] * size for cell, size, seed in ((230, 0.6, 21), (110, 0.35, 22), (46, 0.16, 23)))
    cloud = np.clip(cloud * 1.3 + 0.10, 0, 1)[..., None] * 0.62
    view = view * (1 - cloud) + np.array([250, 250, 248]) * cloud
    rough = sum(noise(w, h, cell, seed) * size for cell, size, seed in ((60, 0.5, 31), (24, 0.35, 32), (9, 0.25, 33), (4, 0.16, 34)))
    mountain, slope = view_shapes()
    down = np.clip((rows - 0.585) / 0.19, 0, 1)
    far = np.array([112, 146, 176]) * (1 - down[..., None]) + np.array([128, 160, 148]) * down[..., None]
    far = np.broadcast_to(far, (h, w, 3)) * (1 + 0.13 * rough[..., None])
    x = np.arange(w)[None, :] / w
    rock = np.clip(1.4 - np.hypot((x - 0.385) / 0.055, (rows - 0.592) / 0.020), 0, 1)[..., None] * 0.55
    far = far * (1 - rock) + np.array([164, 170, 176]) * rock
    view = view * (1 - mountain[..., None]) + far * mountain[..., None]
    wood = np.array([104, 136, 84]) * (1 + 0.36 * rough[..., None])
    view = view * (1 - slope[..., None]) + wood * slope[..., None]
    img = Image.fromarray(np.clip(view, 0, 255).astype("uint8"))
    d, rnd = ImageDraw.Draw(img), random.Random(7)
    for _ in range(420):  # bushes and the crowns of trees, from far to near
        x0 = rnd.uniform(-10, w + 10)
        foot = 0.775 - 0.105 * max(0, x0 / w - 0.42) / 0.58
        y0, r = h * rnd.uniform(foot, 0.80), rnd.uniform(5, 15)
        tone = np.array(rnd.choice([(92, 128, 70), (110, 146, 82), (80, 114, 66), (128, 158, 92)])) * rnd.uniform(0.85, 1.1)
        d.ellipse((x0 - r, y0 - r * 0.8, x0 + r, y0 + r * 0.8), fill=tuple(int(c) for c in tone))
    img = img.filter(ImageFilter.GaussianBlur(1.8))
    ImageDraw.Draw(img).rectangle((0, h * 0.80, w, h), fill=(126, 160, 78))
    blades(img, [(152, 186, 92), (176, 204, 112), (128, 166, 76), (196, 214, 134), (108, 146, 68), (164, 194, 104)], 4)
    img = cables(img.filter(ImageFilter.GaussianBlur(0.7)), (66, 72, 80))
    sky = 255 - 95 * mountain - 32 * np.maximum(slope, rows > 0.785)
    img.putalpha(Image.fromarray(np.clip(sky, 128, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1)))
    img.save(ROOT / "public/room/day.webp", quality=84, exact=True)


def draw_rug():
    """A worn grey and beige rug with a mirrored flower pattern; 1024 px is about 1.1 m."""
    w, h = 1024, 792  # one quarter, mirrored twice
    rnd = random.Random(33)
    ground, dark, light = (128, 121, 113), (74, 71, 72), (182, 171, 152)
    img = Image.new("RGB", (w, h), ground)
    d = ImageDraw.Draw(img)

    def flower(x, y, r, petals, fill, heart):
        for k in range(petals):
            a = math.tau * k / petals
            px, py = x + math.cos(a) * r * 0.62, y + math.sin(a) * r * 0.62
            d.ellipse((px - r * 0.36, py - r * 0.36, px + r * 0.36, py + r * 0.36), fill=fill)
        d.ellipse((x - r * 0.34, y - r * 0.34, x + r * 0.34, y + r * 0.34), fill=heart)

    def vine(x, y, ang, steps):
        for _ in range(steps):
            nx, ny = x + math.cos(ang) * 15, y + math.sin(ang) * 15
            d.line((x, y, nx, ny), fill=light, width=4)
            if rnd.random() < 0.5:
                b = ang + rnd.choice((-1, 1)) * 1.0
                lx, ly = nx + math.cos(b) * 19, ny + math.sin(b) * 19
                d.ellipse((lx - 9, ly - 6, lx + 9, ly + 6), fill=rnd.choice((light, dark)))
            x, y, ang = nx, ny, ang + rnd.uniform(-0.35, 0.45)

    for _ in range(44):
        vine(rnd.uniform(150, w), rnd.uniform(150, h), rnd.uniform(0, 6.3), rnd.randint(8, 20))
    for _ in range(38):
        flower(rnd.uniform(170, w), rnd.uniform(170, h), rnd.uniform(18, 40), rnd.choice((6, 8)), rnd.choice((light, dark)), rnd.choice((ground, light, dark)))
    for rx, ry, fill in ((330, 235, dark), (312, 219, ground), (296, 205, light), (284, 195, ground)):  # medallion
        d.ellipse((w - rx, h - ry, w + rx, h + ry), fill=fill)
    for k in range(9):
        a = math.pi + math.pi / 2 * (k + 0.5) / 9
        flower(w + math.cos(a) * 225, h + math.sin(a) * 148, 25, 8, light if k % 2 else dark, ground)
    flower(w, h, 110, 10, dark, light)
    for inset, wide, fill in ((0, 26, dark), (26, 8, light), (34, 84, ground), (118, 8, light), (126, 14, dark)):  # border
        d.rectangle((0, inset, w, inset + wide), fill=fill)
        d.rectangle((inset, inset, inset + wide, h), fill=fill)
    for k in range(17):
        flower(76 + k * 60, 76, 23, 8, dark if k % 2 else light, ground)
        flower(76, 76 + k * 60, 23, 8, dark if k % 2 else light, ground)
    quarter = np.asarray(img.filter(ImageFilter.GaussianBlur(1.2)), float)
    top = np.concatenate([quarter, quarter[:, ::-1]], 1)
    full = np.concatenate([top, top[::-1]], 0)
    H, W = full.shape[:2]
    rng = np.random.default_rng(5)

    def noise(a, b):
        return np.asarray(Image.fromarray((rng.random((a, b)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC), float) / 255

    worn = np.clip((noise(9, 12) * 0.45 + noise(60, 80) * 0.35 + noise(H // 3, W // 8) * 0.35 - 0.36) * 2.1, 0, 0.88)[..., None]
    full = full * (1 - worn) + np.array([150, 142, 131]) * worn
    full += rng.normal(0, 1, (H, W, 1)) * 7 + (rng.normal(0, 1, (H, 1, 1))) * 3
    Image.fromarray(np.clip(full, 0, 255).astype("uint8")).save(OUT / "rug.jpg", quality=88)

def smooth(points, steps=12):
    """A closed curve through all points."""
    p = np.array(points, float)
    out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.arange(steps) / steps:
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


def svg(path, width):
    return Image.open(io.BytesIO(subprocess.run(["rsvg-convert", "-w", str(width), "--keep-aspect-ratio", str(path)], check=True, capture_output=True).stdout)).convert("RGBA")


def draw_lanyard():
    """The strap and the card on it. All drawn again, except for the portrait, which comes from a photo
    of the card. The number on it is private: what is blurred here is another one."""
    inter = "/usr/share/fonts/Adwaita/AdwaitaSans-Regular.ttf"

    def letters(size, weight):
        f = ImageFont.truetype(inter, round(size))
        f.set_variation_by_axes([min(32, max(14, size)), weight])
        return f

    logo = svg(ROOT / "assets/logos/dicoding.svg", 2000).getchannel("A")

    def stamp(img, mask, size, corner, ink, turn=0):
        mask = mask.resize(size, Image.LANCZOS)
        if turn:
            mask = mask.rotate(turn, Image.BICUBIC, expand=True)
        img.paste(Image.new("RGB", mask.size, ink), corner, mask)

    # The card, 1000 x 1710.
    w, h = CARD
    navy, black, pale, white = (38, 38, 92), (24, 26, 36), (226, 226, 240), (244, 244, 250)
    big = Image.new("RGB", (2 * w, 2 * h), navy)
    d = ImageDraw.Draw(big)
    shape = lambda points, ink: d.polygon([(2 * x, 2 * y) for x, y in points], fill=ink)
    curve = lambda points: smooth(points)[12:-24]  # not back to its start
    shape([(1000, 0), (330, 0), *curve([(300, -60), (345, 30), (420, 130), (500, 205), (600, 288), (700, 338), (800, 375), (900, 397), (1000, 406), (1100, 408), (1200, 400)]), (1100, 0)], black)
    shape([(0, h), (0, 1146), *curve([(-100, 1140), (0, 1146), (200, 1150), (350, 1130), (500, 1094), (650, 1038), (800, 960), (900, 892), (1000, 812), (1080, 740), (1160, 660)]), (1100, h)], pale)
    card = big.resize(CARD, Image.LANCZOS)

    photo = Image.open(ROOT / "reference/lanyard.jpg").convert("RGB").transform(CARD, Image.PERSPECTIVE, (0.2308976, -0.01125235, 383.0, 0.05210999, 0.20937785, 2025.5, 2.573e-05, -4.37e-06), Image.BICUBIC)
    # Without the grain of the small photo: colours softer than light and dark.
    light, *colours = photo.convert("YCbCr").split()
    photo = Image.merge("YCbCr", [light.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(3.2)), *(c.filter(ImageFilter.GaussianBlur(11)) for c in colours)]).convert("RGB")
    lit = np.clip((np.asarray(photo, float) - 9) * np.array([1.95, 1.86, 1.62]), 0, 255) / 255  # as in daylight
    portrait = Image.fromarray(np.uint8(255 * lit ** 0.92)).filter(ImageFilter.UnsharpMask(9, 55, 0))
    shirt = [(540, 1092), (420, 1150), (325, 1198), (262, 1248), (218, 1370), (190, 1480), (139, 1654), (188, 1697), (260, 1722), (600, 1760), (1060, 1760), (1090, 1500), (1060, 1222), (900, 1148), (772, 1096), (755, 1140), (690, 1182), (620, 1190), (570, 1168)]
    # The lamp over the photo shone on the shirt, so it is evened out.
    cloth = np.asarray(photo.convert("L").filter(ImageFilter.GaussianBlur(9)), float)
    folds = np.clip(19 + (cloth - 22) * 0.16, 15, 24)[..., None] * np.array([1.0, 1.02, 1.16])
    for points, picture, soft in ((shirt, Image.fromarray(np.uint8(folds)), 1.6), (PORTRAIT, portrait, 3.0)):
        mask = Image.new("L", CARD, 0)
        ImageDraw.Draw(mask).polygon(smooth(points, 10), fill=255)
        card.paste(picture, (0, 0), mask.filter(ImageFilter.GaussianBlur(soft)))
    stamp(card, logo, (505, 126), (394, 1300), white, 5.5)
    front = Image.new("L", (2 * w, 2 * h), 0)
    ImageDraw.Draw(front).polygon([(2 * x, 2 * y) for x, y in [(540, h), *curve([(400, 1740), (540, 1700), (700, 1648), (860, 1585), (1000, 1516), (1100, 1460), (1200, 1400)]), (1100, h)]], fill=255)
    card.paste(Image.new("RGB", CARD, navy), (0, 0), front.resize(CARD, Image.LANCZOS))

    stamp(card, logo, (300, 75), (52, 78), white)
    d = ImageDraw.Draw(card)
    d.text((48, 408), "Dimas", font=letters(124, 700), fill=white, anchor="ls")
    d.text((48, 568), "Saputra", font=letters(124, 400), fill=white, anchor="ls")
    number = Image.new("L", CARD, 0)
    ImageDraw.Draw(number).text((52, 694), "808080808", font=letters(54, 500), fill=235, anchor="ls")
    card.paste(Image.new("RGB", CARD, white), (0, 0), number.filter(ImageFilter.GaussianBlur(13)))

    # The strap, lying on its side with the card's end on the left. 8 pixels for a millimetre.
    wide, high = STRAP
    strap = Image.new("RGB", (2 * wide, 2 * high), (17, 25, 52))
    d = ImageDraw.Draw(strap)
    k = 2 * 8  # of a millimetre
    leaf = lambda x0, x1, ink: [d.pieslice([k * x0, k * y, k * x1, k * (y + 26)], 0, 360, fill=ink) for y in (-15, 9)]
    leaf(30, 66, (24, 36, 100))
    leaf(50, 84, (17, 25, 52))
    d.rectangle([k * 66, 0, k * 200, 2 * high], fill=(17, 25, 52))
    leaf(200, 262, (22, 38, 112))
    leaf(236, 292, (27, 48, 134))
    d.rectangle([k * 285, 0, 2 * wide, 2 * high], fill=(20, 38, 88))
    for x, y, r in ((296, 6, 1.6), (302, 13, 2.6), (309, 7, 1.2)):
        d.ellipse([k * (x - r), k * (y - r), k * (x + r), k * (y + r)], fill=(104, 134, 176))
    d.ellipse([k * 16, k * 3.4, k * 29.2, k * 16.6], fill=white)
    # The g of the logo, seen through its box.
    box = np.asarray(logo)
    left = next(x for x in range(box.shape[1] - 40, 0, -1) if box[: round(box.shape[0] * 0.75), x].max() < 30) + 1
    letter = Image.fromarray(255 - box[:, left:])
    inside = Image.new("L", letter.size, 0)
    lw, lh = letter.size
    ImageDraw.Draw(inside).rectangle([lw * 0.06, lh * 0.06, lw * 0.94, lh * 0.94], fill=255)
    letter = Image.composite(letter, inside, inside).rotate(-90, expand=True).resize((round(k * 9.4), round(k * 9.4 * lw / lh)), Image.LANCZOS)
    strap.paste(Image.new("RGB", letter.size, (17, 25, 52)), (round(k * 22.6 - letter.width / 2), round(k * 10 - letter.height / 2)), letter)
    x = k * 88
    for word, weight in (("DICODING", 800), ("INDONESIA", 300)):
        f = letters(k * 9.4, weight)
        d.text((x, k * 13.4), word, font=f, fill=white, anchor="ls")
        x += f.getlength(word) + k * 1.8
    strap = strap.resize(STRAP, Image.LANCZOS)
    weave = np.random.default_rng(4).normal(0, 1.6, (high, wide, 1)) + 2.2 * np.sin(np.arange(wide) * 1.9)[None, :, None]
    strap = Image.fromarray(np.uint8(np.clip(np.asarray(strap, float) + weave, 0, 255)))

    sheet = Image.new("RGB", (wide, 1024), (24, 40, 84))
    sheet.paste(strap, (0, 0))
    lying = card.resize((round(CARD_PX * w / h), CARD_PX), Image.LANCZOS).rotate(90, expand=True)
    sheet.paste(lying, (16, 1024 - 16 - lying.height))
    sheet.save(OUT / "lanyard.png")


CARD, CARD_PX = (1000, 1710), 1360  # as drawn; its height on the sheet
STRAP = (2560, 160)
PORTRAIT = [(487, 840), (483, 790), (485, 740), (502, 690), (532, 645), (580, 606), (640, 586), (710, 586), (775, 606), (825, 650), (850, 700), (858, 760), (852, 820), (838, 870), (826, 930), (806, 985),
            (778, 1015), (773, 1060), (777, 1098), (750, 1150), (690, 1184), (615, 1190), (565, 1166), (533, 1112), (536, 1040), (540, 1000), (526, 938), (506, 928), (492, 893)]


def tune_wall():
    """Shift the scanned wall to the room's own warm white, keeping its marks."""
    a = np.asarray(Image.open(SRC / "beige_wall_001_diff.jpg").convert("RGB"), float) / 255
    lin = a ** 2.2
    target = np.array([0.70, 0.665, 0.60])
    out = np.clip(target * (1 + 0.6 * (lin / lin.mean((0, 1)) - 1)), 0, 1) ** (1 / 2.2)
    Image.fromarray((out * 255).astype("uint8")).save(OUT / "wall_diff.jpg", quality=92)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for step in (draw_legends, draw_deck, draw_smudges, draw_screen, draw_keyboard, draw_macbook, draw_monitor,
                 draw_macbook_screen, draw_wood, draw_clock, draw_cup, draw_label, draw_books, draw_courses,
                 draw_shelf_surfaces, draw_pins, draw_lanyard, draw_game_covers, draw_piano_surfaces,
                 draw_curtain, draw_night, draw_day, draw_rug, draw_chair_fabrics, draw_games, tune_wall):
        step()
