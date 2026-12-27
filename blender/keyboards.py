"""Key positions for the mechanical keyboard and the MacBook, shared by the
models and their artwork. Metres; origin in the middle, +Y away from the typist.
"""

# --- White 75% mechanical keyboard ---------------------------------------------
KB_W, KB_D, KB_U = 0.3185, 0.1275, 0.01905

# Key colours follow the real one: white, with a few dark caps and a wooden space.
_KB_ROWS = [
    [("Esc", 1, "red")] + [(f"F{i}", 1, "white") for i in range(1, 13)] + [(k, 1, "white") for k in ("Prt", "Pse", "Del")],
    [(k, 1, "white") for k in "~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +=".split()] + [("Back", 2, "white"), ("Home", 1, "white")],
    [("Tab", 1.5, "white")] + [(k, 1, "white") for k in "Q W E R T Y U I O P {[ }]".split()] + [("|\\", 1.5, "white"), ("PgUp", 1, "white")],
    [("Caps", 1.75, "white")] + [(k, 1, "white") for k in "A S D F G H J K L :; \"'".split()] + [("Enter", 2.25, "white"), ("PgDn", 1, "white")],
    [("Shift", 2.25, "white")] + [(k, 1, "white") for k in "Z X C V B N M <, >. ?/".split()]
    + [("Shift", 1.75, "white"), ("", 1, "navy"), ("End", 1, "white")],
    [("", 1.25, "navy"), ("Win", 1.25, "white"), ("", 1.25, "maroon"), ("", 6.25, "wood"), ("Alt", 1, "white"),
     ("", 1, "maroon"), ("", 1, "maroon"), ("", 1, "navy"), ("", 1, "navy"), ("", 1, "navy")],
]


def mechanical():
    """Yield (label, centre x, centre y, width, depth, colour, row)."""
    for r, row in enumerate(_KB_ROWS):
        x, y = -8 * KB_U, (2.5 - r) * KB_U
        for label, units, colour in row:
            yield label, x + units * KB_U / 2, y, units * KB_U, KB_U, colour, r
            x += units * KB_U


# --- MacBook, 13 inch ------------------------------------------------------------
MB_W, MB_D, MB_U = 0.3041, 0.2124, 0.0190
MB_GAP = 0.0030
MB_KEYS_TOP, MB_FN = 0.0850, 0.0135
MB_KEYS_W = 14.5 * MB_U

_MB_ROWS = [
    [("esc", 1.5)] + [(f"F{i}", 1) for i in range(1, 13)] + [("", 1)],
    [(k, 1) for k in "~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +=".split()] + [("delete", 1.5)],
    [("tab", 1.5)] + [(k, 1) for k in "Q W E R T Y U I O P {[ }] |\\".split()],
    [("caps lock", 1.75)] + [(k, 1) for k in "A S D F G H J K L :; \"'".split()] + [("return", 1.75)],
    [("shift", 2.25)] + [(k, 1) for k in "Z X C V B N M <, >. ?/".split()] + [("shift", 2.25)],
    [("fn", 1), ("ctrl", 1), ("opt", 1), ("cmd", 1.25), ("", 5), ("cmd", 1.25), ("opt", 1)],
]


def macbook():
    """Yield (label, centre x, centre y, width, depth)."""
    y = MB_KEYS_TOP
    for r, row in enumerate(_MB_ROWS):
        pitch = MB_FN if r == 0 else MB_U
        x = -MB_KEYS_W / 2
        for label, units in row:
            yield label, x + units * MB_U / 2, y - pitch / 2, units * MB_U - MB_GAP, pitch - MB_GAP
            x += units * MB_U
        y -= pitch
    x, half = MB_KEYS_W / 2 - 3 * MB_U, MB_U / 2
    for label, col, line in (("LEFT", 0, 0), ("UP", 1, 1), ("DOWN", 1, 0), ("RIGHT", 2, 0)):
        yield label, x + (col + 0.5) * MB_U, y + (line + 0.5) * half, MB_U - MB_GAP, half - 0.0014


MB_KEYS_BOTTOM = MB_KEYS_TOP - MB_FN - 5 * MB_U
