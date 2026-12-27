"""Records the Omarchy screensaver for the ThinkPad in the room.

    python3 tools/record_screensaver.py public/room/screens/screensaver.bin beams rain ...

Needs ttfx (https://github.com/omacom/ttfx, MIT, a port of TerminalTextEffects by ChrisBuilds), which
comes with Omarchy. Takes the text from ~/.config/omarchy/branding/screensaver.txt.

The file is gzip of: one line of JSON, then for each frame the glyphs of all cells followed by their
colours, one byte each, as the difference (xor) with the frame before. See src/screensaver.ts.
"""
import collections, gzip, json, os, pathlib, re, subprocess, sys

COLS, ROWS = 106, 33  # cells twice as high as wide fill a 16:10 screen
STEP = 3  # ttfx makes 60 frames a second, 20 are enough here
TEXT = pathlib.Path.home() / ".config/omarchy/branding/screensaver.txt"
PART = re.compile(r"\x1b\[([0-9;?]*)([A-Za-z])|\x1b([78])|([^\x1b])", re.S)


def frames(effect):
    """Each frame as a list of (glyph, colour), row by row."""
    out = subprocess.run(["ttfx", "--canvas-width", str(COLS), "--canvas-height", str(ROWS), "--anchor-text", "c", "--frame-rate", "0", "--seed", "4", effect],
                         env=os.environ | {"COLUMNS": str(COLS), "LINES": str(ROWS)}, stdin=TEXT.open(), capture_output=True, check=True).stdout.decode()
    for i, text in enumerate(re.split(r"\x1b8", out)):
        if i % STEP and i:
            continue
        grid = [(" ", 0)] * (COLS * ROWS)
        x = y = colour = 0
        for args, kind, _, char in PART.findall(text):
            if kind == "m":
                n = args.split(";")
                colour = int(n[2]) << 16 | int(n[3]) << 8 | int(n[4]) if n[0] == "38" else 0xFFFFFF
            elif char == "\n":
                x, y = 0, y + 1
            elif char and char != "\r":
                if x < COLS and y < ROWS:
                    grid[y * COLS + x] = (char, colour) if char != " " else (" ", 0)
                x += 1
        yield grid


def pack(effects):
    takes = {name: list(frames(name)) for name in effects}
    seen = collections.Counter(cell for take in takes.values() for grid in take for cell in grid)
    glyphs, colours = collections.Counter(), collections.Counter()
    for (glyph, colour), n in seen.items():
        glyphs[glyph] += n
        colours[colour] += n
    glyph_list = [" "] + [g for g, _ in glyphs.most_common() if g != " "][:255]
    palette = [0] + [c for c, _ in colours.most_common() if c][:255]
    rgb = lambda c: (c >> 16, c >> 8 & 255, c & 255)
    near = {c: min(range(len(palette)), key=lambda i: sum((a - b) ** 2 for a, b in zip(rgb(c), rgb(palette[i])))) for c in colours}
    number = {g: i for i, g in enumerate(glyph_list)}
    body = bytearray()
    for take in takes.values():
        before = bytes(2 * COLS * ROWS)
        for grid in take:
            now = bytes([number.get(g, 0) for g, _ in grid] + [near[c] for _, c in grid])
            body += bytes(a ^ b for a, b in zip(now, before))
            before = now
    head = {"cols": COLS, "rows": ROWS, "fps": 60 / STEP, "glyphs": "".join(glyph_list), "colours": ["#%06x" % c for c in palette], "takes": [len(t) for t in takes.values()]}
    return gzip.compress(json.dumps(head, ensure_ascii=False).encode() + b"\n" + bytes(body), 9, mtime=0)


if __name__ == "__main__":
    data = pack(sys.argv[2:])
    pathlib.Path(sys.argv[1]).write_bytes(data)
    print(f"{len(data) / 1000:.0f} kB")
