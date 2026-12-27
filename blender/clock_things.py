"""Detailed model of the wall clock above the desk, IKEA TALLSPARV in black and beige: 28 cm across, 3.5 cm deep.
Local axes match the room: the wall is behind, at Y = 0.
"""

import math

from mathutils import Matrix

from detail import GEN, join, lathe, material, planar_uv, prism, tag

RADIUS, DEPTH = 0.140, 0.035
DIAL = 0.1342  # radius, inside the rim; draw_clock in artwork.py draws it
FACE = 0.0190  # how far the dial stands in front of the wall
CAP = 0.0040
# Length, tail and width, and how high each turns above the dial.
HANDS = [(0.0790, 0.0195, 0.0037, 0.0025), (0.1135, 0.0290, 0.0034, 0.0042), (0.1175, 0.0425, 0.0013, 0.0060)]


def circle(r, steps=96):
    return [(r * math.cos(math.tau * i / steps), r * math.sin(math.tau * i / steps)) for i in range(steps)]


def build_clock(loc):
    """Item 1 is the clock itself, 2 to 4 are its hands, all pointing at twelve. `loc` is its middle, on the wall."""
    black = material("clock_case", (0.012, 0.012, 0.013), 0.40)
    dial = material("clock_dial", rough=0.62, color_map=GEN / "clock.png", specular=0.3)
    hand = material("clock_hand", (0.010, 0.010, 0.011), 0.42)
    glass = material("clock_glass", (0.86, 0.87, 0.88), 0.06)
    glass.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.02

    rim = [(RADIUS - 0.0015, 0), (RADIUS, 0.0015), (RADIUS, DEPTH - 0.0022), (RADIUS - 0.0007, DEPTH - 0.0006), (RADIUS - 0.0020, DEPTH),
           (DIAL + 0.0012, DEPTH), (DIAL + 0.0003, DEPTH - 0.0006), (DIAL, DEPTH - 0.0018), (DIAL, 0), (RADIUS - 0.0015, 0)]
    case = lathe("case", rim, [black], 128)
    case.data.shade_smooth()
    case.data.set_sharp_from_angle(angle=math.radians(35))
    face = prism("dial", circle(DIAL + 0.0004), FACE - 0.001, FACE, dial, bottom=False)
    planar_uv(face, 2 * DIAL, 2 * DIAL)
    pane = prism("pane", circle(DIAL + 0.0002), DEPTH - 0.0050, DEPTH - 0.0042, glass, bottom=False)
    parts = tag([case, face, pane], 1)
    for number, (long, tail, width, high) in enumerate(HANDS, 2):
        w, z = width / 2, FACE + high
        bar = prism("hand", [(-w, -tail), (w, -tail), (w, long - w), (w * 0.5, long), (-w * 0.5, long), (-w, long - w)], z, z + 0.0008, hand, 0.0002, 2)
        top = 0.0022 if number == 4 else 0.0010
        cap = lathe("cap", [(0, z - 0.0005), (CAP, z - 0.0005), (CAP, z + top - 0.0006), (CAP - 0.0008, z + top), (0, z + top)], [hand], 32)
        parts += tag([bar, cap], number)
    for part in parts:
        part.data.transform(Matrix.Rotation(math.radians(90), 4, "X"))
    return join("d_clock", parts, loc)
