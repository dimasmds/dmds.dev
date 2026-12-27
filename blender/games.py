"""The PS4 games on the shelf, shared by the models and their artwork."""

CASE_T, CASE_H, CASE_D = 0.0146, 0.1710, 0.1350  # metres
PX = 12000  # pixels per metre on the spines
SPINE = (round(CASE_T * PX), round(CASE_H * PX))
GAMES = [  # title as lettered, small line, background top and bottom, ink, accent
    ("RED DEAD REDEMPTION II", "ROCKSTAR GAMES", (208, 30, 24), (170, 18, 16), (12, 8, 8), (250, 232, 214)),
    ("EA SPORTS FC 27", "EA SPORTS", (16, 22, 30), (6, 48, 46), (240, 250, 246), (60, 240, 150)),
    ("KENA  Bridge of Spirits", "EMBER LAB", (28, 74, 92), (14, 38, 56), (238, 244, 236), (120, 214, 220)),
    ("IT TAKES TWO", "HAZELIGHT", (226, 122, 44), (178, 58, 40), (255, 246, 226), (255, 214, 96)),
    ("CRASH TEAM RACING  Nitro-Fueled", "ACTIVISION", (244, 150, 28), (222, 84, 20), (255, 255, 255), (30, 70, 160)),
    ("MARVEL'S SPIDER-MAN", "INSOMNIAC", (188, 22, 30), (132, 12, 24), (255, 255, 255), (40, 66, 150)),
    ("SPIDER-MAN  Miles Morales", "INSOMNIAC", (22, 20, 26), (58, 10, 20), (232, 40, 48), (232, 40, 48)),
]
NAMES = [  # as shown on the website: title, studio
    ("Red Dead Redemption 2", "Rockstar Games"),
    ("EA Sports FC 27", "EA Sports"),
    ("Kena: Bridge of Spirits", "Ember Lab"),
    ("It Takes Two", "Hazelight Studios"),
    ("Crash Team Racing Nitro-Fueled", "Beenox"),
    ("Marvel's Spider-Man", "Insomniac Games"),
    ("Marvel's Spider-Man: Miles Morales", "Insomniac Games"),
]
COVER = (540, 684)  # pixels; four covers in a row
STEP = SPINE[0] + 24
MARKS = 256  # square cells to the right of the spines: button symbols, lettering
SHEET = (STEP * len(GAMES) + 3 * MARKS, SPINE[1])


def cell(column, row):
    """Left and top pixel of one of the square cells."""
    return STEP * len(GAMES) + column * MARKS, row * MARKS
