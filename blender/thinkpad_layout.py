"""ThinkPad measurements and key positions, shared by the model and its artwork.

Metres. Origin is the middle of the base, +Y towards the hinge.
"""

W, D = 0.3159, 0.2237
DECK_Z = 0.0112
UNIT = 0.01905
ROW = 0.0185
GAP = 0.0030
KEYS_TOP = 0.084          # back edge of the function row
FN_ROW = 0.0125
KEYS_W = 15 * UNIT
PAD_X = -0.75 * UNIT      # trackpad and TrackPoint line up with the G/H gap
PAD_W = 0.115
PAD_TOP = -0.0275
BUTTONS_H, PAD_H = 0.0125, 0.0565

_ROWS = [
    [(k, 15 / 17) for k in "Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Home End Insert Delete".split()],
    [(k, 1) for k in "~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +=".split()] + [("Backspace", 2)],
    [("Tab", 1.5)] + [(k, 1) for k in "Q W E R T Y U I O P {[ }]".split()] + [("|\\", 1.5)],
    [("CapsLk", 1.75)] + [(k, 1) for k in "A S D F G H J K L :; \"'".split()] + [("Enter", 2.25)],
    [("Shift", 2.25)] + [(k, 1) for k in "Z X C V B N M <, >. ?/".split()] + [("Shift", 2.75)],
    [("Fn", 1), ("Ctrl", 1.25), ("Super", 1), ("Alt", 1), ("", 5), ("Alt", 1), ("PrtSc", 1), ("Ctrl", 1)],
]


def keys():
    """Yield (label, centre x, centre y, width, height, is_small)."""
    y = KEYS_TOP
    for r, row in enumerate(_ROWS):
        pitch = FN_ROW if r == 0 else ROW
        x = -KEYS_W / 2
        for label, units in row:
            w = units * UNIT
            yield label, x + w / 2, y - pitch / 2, w - GAP, pitch - GAP, r == 0
            x += w
        y -= pitch
    # Arrow cluster: two half-height rows at the right of the bottom row.
    w = 2.75 * UNIT / 3
    x0, y0 = 12.25 * UNIT - KEYS_W / 2, y + ROW
    for i, label in enumerate(["PgUp", "UP", "PgDn", "LEFT", "DOWN", "RIGHT"]):
        cx, half = x0 + (i % 3 + 0.5) * w, ROW / 2
        yield label, cx, y0 - (i // 3 + 0.5) * half, w - GAP, half - 0.0016, True
