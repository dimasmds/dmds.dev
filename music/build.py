#!/usr/bin/env python3
"""Makes the music book on the piano: python3 music/build.py

Every .ly file listed in PIECES becomes one page: a picture, the notes to play, and
where on the page each moment is, for the marker that follows the music. The first
and last pages are plain text. Output goes to public/room/music/.

To add a page: write a one-page .ly file like the others, add it to PIECES, and keep
the number of pages even.

Needs LilyPond (uv pip install --target .lilypond lilypond==2.25.12), rsvg-convert
and ImageMagick.
"""

import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from html import escape
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent / "public/room/music"
LILYPOND = HERE.parent / ".lilypond/lilypond-binaries/bin/lilypond"
WIDE = 1240  # pixels across a page
W, H = 212, 297  # mm

# File, beats per minute, length of a beat, and how long the low notes ring on (both
# in whole notes; the pedal changes that often), and the upbeat before the first bar.
PIECES = [
    ("cerises", 50, 3 / 8, 3 / 8, 0),
    ("alhambra1", 92, 1 / 4, 3 / 4, 0),
    ("alhambra2", 92, 1 / 4, 3 / 4, 0),
    ("home", 80, 1 / 4, 1 / 2, 1 / 4),
    ("lindenbaum", 58, 1 / 4, 0, 1 / 8),
    ("wedding", 132, 1 / 4, 0, 0),
]


def header(name):
    text = (HERE / f"{name}.ly").read_text()
    return dict(re.findall(r'^\s*(title|film|composer|mood)\s*=\s*"(.*)"', text, re.M))


def engrave(name, work):
    subprocess.run([LILYPOND, "-s", "-dbackend=svg", "-o", f"{work}/{name}", f"{name}.ly"], cwd=HERE, check=True)
    svg = (work / f"{name}.svg").read_text()
    # The links say where in the .ly file a note comes from, with the path on this computer.
    (work / f"{name}.svg").write_text(re.sub(r"</?a\b[^>]*>", "", svg))
    return svg


def picture(name, work, number):
    subprocess.run(["rsvg-convert", "-w", str(WIDE), "-b", "white", f"{work}/{name}.svg", "-o", f"{work}/{name}.png"], check=True)
    subprocess.run(["magick", f"{work}/{name}.png", "-colorspace", "Gray", "-strip", "-quality", "82", OUT / f"page-{number}.webp"], check=True)


def read_notes(name, work):
    """Notes as [start, length, midi pitch, place in the .ly file], ties joined."""
    notes, tied = [], set()
    source = (HERE / f"{name}.ly").read_text().splitlines()
    for line in (work / f"{name}-unnamed-staff.notes").read_text().splitlines():
        at, kind, *rest = line.split("\t")
        if kind != "note":
            continue
        column, row = map(int, rest[3].split()[1:])
        notes.append([float(at), float(rest[2]), int(rest[0]), (row, column)])
        # A tie is written right after the note or after its whole chord.
        after = re.match(r"[a-gq][sf]*[',]*[\d.]*(?:[^<>]*>[\d.]*)?~", source[row - 1][column:])
        if after:
            tied.add(len(notes) - 1)
    joined = []
    for i, note in enumerate(notes):
        before = next((n for n in joined if n[4] and n[2] == note[2] and abs(n[0] + n[1] - note[0]) < 1e-6), None)
        if before:
            before[1] += note[1]
            before[4] = i in tied
        else:
            joined.append([*note, i in tied])
    return notes, joined


def places(svg):
    """Where each note head is on the page, 0 to 1 from the top left, and the staves."""
    wide, high = map(float, re.search(r'viewBox="\S+ \S+ (\S+) (\S+)"', svg).groups())
    heads = {}
    for row, column, x, y in re.findall(r'href="textedit:[^"]*:(\d+):(\d+):\d+">\s*<g transform="translate\(([\d.]+), ([\d.]+)\)">', svg):
        heads.setdefault((int(row), int(column)), []).append((float(x) / wide, float(y) / high))
    rules = sorted({round(float(y) / high, 5) for x, y, x2 in re.findall(r'<g transform="translate\(([-\d.]+), ([-\d.]+)\)">\s*<line [^>]*x2="([\d.]+)"', svg) if float(x2) > wide * 0.5})
    return heads, rules


def play(name, svg, work, bpm, beat, pedal, upbeat):
    written, notes = read_notes(name, work)
    heads, rules = places(svg)
    assert len(rules) % 10 == 0, (name, len(rules))
    systems = [(rules[i], rules[i + 9]) for i in range(0, len(rules), 10)]
    system_of = lambda y: min(range(len(systems)), key=lambda i: max(systems[i][0] - y, y - systems[i][1], 0))
    end = max(n[0] + n[1] for n in notes)

    def seconds(t):
        """Slows down over the last beats, as a player would."""
        slow = 2.5 * beat
        late = max(0.0, t - (end - slow))
        return (t + 0.28 * late * late / slow) / beat * 60 / bpm

    split = next(i for i, line in enumerate((HERE / f"{name}.ly").read_text().splitlines(), 1) if '"down"' in line)
    tops = {}
    for at, _, pitch, (row, _), _ in notes:
        if row < split:
            tops[at] = max(tops.get(at, 0), pitch)
    steps = []
    for at, length, pitch, (row, _), _ in notes:
        low = row > split
        until = at + length * (0.97 if length > beat / 2 else 0.92)
        in_bar = (at - upbeat) % beat < 1e-6
        if low:
            strength = 0.36 + 0.06 * in_bar
            if pedal:
                until = max(until, (int((at - upbeat) / pedal + 1e-6) + 1) * pedal + upbeat - 0.01)
        else:
            strength = (0.60 if tops[at] == pitch else 0.42) + 0.05 * in_bar
        if name == "wedding":
            strength += 0.16
        steps.append([at, until, pitch - 20, strength])
    # A string can't be struck again before its key is up.
    steps.sort()
    for i, step in enumerate(steps):
        again = next((s[0] for s in steps[i + 1:] if s[2] == step[2] and s[0] > step[0]), None)
        if again is not None:
            step[1] = min(step[1], again - 0.012)

    moments = {}
    for at, _, _, place in written:
        moments.setdefault(at, []).extend(heads[place])
    # The furthest left of the notes that sound together, leaving out accidentals.
    marks = []
    for at, spots in sorted(moments.items()):
        rows = [system_of(y) for _, y in spots]
        row = max(set(rows), key=rows.count)
        x = sorted(x for x, _ in spots)
        marks.append([round(seconds(at), 3), round(x[len(x) // 2], 4), row])
    # The same place in the file (q) can stand for one chord only.
    for a, b in zip(marks, marks[1:]):
        assert b[2] > a[2] or (b[2] == a[2] and b[1] > a[1]), (name, a, b)
    return {
        "steps": [[round(seconds(a), 3), round(seconds(u), 3), key, round(s, 2)] for a, u, key, s in steps],
        "marks": marks,
        "systems": [[round(a, 4), round(b, 4)] for a, b in systems],
    }


def text(x, y, size, words, extra=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" {extra}>{escape(words)}</text>'


def sheet(parts):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="Liberation Serif" fill="#000">{"".join(parts)}</svg>'


MIDDLE, ITALIC, END = 'text-anchor="middle"', 'font-style="italic"', 'text-anchor="end"'


def contents(heads):
    parts = [
        text(W / 2, 46, 12.5, "Old Music in Ghibli Films", MIDDLE),
        text(W / 2, 58, 6, "Six pages for the piano", f"{MIDDLE} {ITALIC}"),
        f'<path d="M{W / 2 - 14} 68h28" stroke="#000" stroke-width=".35"/>',
    ]
    rows = []
    for i, head in enumerate(heads):
        y = 94 + i * 27
        title = head["title"] + ({"alhambra1": ", first part", "alhambra2": ", second part"}.get(PIECES[i][0], ""))
        parts += [text(24, y, 7.4, title), text(188, y, 7.4, str(i + 2), END), text(24, y + 8, 5.4, head["film"], ITALIC)]
        rows.append([round((y - 11) / H, 4), round((y + 14) / H, 4), i + 2])
    return sheet(parts), rows


ABOUT = """These pieces are older than the films that use them, and
their composers' rights have ended, so anyone may play,
print and share them.

The scores Joe Hisaishi wrote for the films are not here.
Those are still protected, and are best bought as a book.

All pages are short, simple piano arrangements made for
this room. They follow these editions:

*Le Temps des cerises
Melody as printed on French Wikipedia

*Recuerdos de la Alhambra
Mutopia Project, CC BY 3.0

*Home, Sweet Home
Mutopia Project, Stan Sanderson, public domain

*Der Lindenbaum
OpenScore Lieder Corpus, CC0

*Wedding March
Mutopia Project, Alexander Brock, CC BY-SA 4.0
Page 7 is shared under the same licence

Piano sound: Salamander Grand Piano, Alexander Holm,
CC BY 3.0""".splitlines()


def about():
    parts, y = [text(W / 2, 46, 11, "About this book", MIDDLE)], 66
    for line in ABOUT:
        if line.startswith("*"):
            parts.append(text(24, y, 6.2, line[1:], ITALIC))
        elif line:
            parts.append(text(24, y, 6.2, line))
        y += 9 if line else 4.6
    assert y < H - 12, y
    return sheet(parts)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        work = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(folder)
        with ThreadPoolExecutor(6) as pool:
            svgs = list(pool.map(lambda p: engrave(p[0], work), PIECES))
        heads = [header(p[0]) for p in PIECES]
        front, rows = contents(heads)
        (work / "contents.svg").write_text(front)
        (work / "about.svg").write_text(about())
        names = ["contents", *(p[0] for p in PIECES), "about"]
        with ThreadPoolExecutor(6) as pool:
            list(pool.map(lambda job: picture(job[1], work, job[0]), enumerate(names, 1)))
        pages = [{"title": "Contents", "rows": rows}]
        for (name, *how), svg, head in zip(PIECES, svgs, heads):
            pages.append({**head, **play(name, svg, work, *how)})
        pages.append({"title": "About this book"})
    (OUT / "book.json").write_text(json.dumps(pages, separators=(",", ":"), ensure_ascii=False))
    for number, page in enumerate(pages, 1):
        print(number, page["title"], f'{page["steps"][-1][1]:.0f} s, {len(page["steps"])} notes' if "steps" in page else "")


main()
