"""Books on the shelf and the desk, shared by the models and their artwork. Metres.

Thickness and page size come from the published editions, where known.
"""

BOOKS = [  # key, title, author, thickness, height, depth, hard cover, spine style
    ("book_1", "Laskar Pelangi", "Andrea Hirata", 0.034, 0.205, 0.130, False, "novel"),
    ("book_2", "Sang Pemimpi", "Andrea Hirata", 0.019, 0.205, 0.130, False, "novel"),
    ("book_3", "Edensor", "Andrea Hirata", 0.019, 0.205, 0.130, False, "novel"),
    ("book_4", "Maryamah Karpov", "Andrea Hirata", 0.032, 0.205, 0.130, False, "novel"),
    ("book_5", "Clean Code", "Martin", 0.025, 0.233, 0.177, False, "martin"),
    ("book_6", "Clean Architecture", "Martin", 0.022, 0.233, 0.177, False, "martin"),
    ("book_7", "Eloquent JavaScript", "Haverbeke", 0.030, 0.234, 0.177, False, "yellow"),
    ("book_8", "The Five Dysfunctions of a Team", "Lencioni", 0.024, 0.218, 0.147, True, "red"),
    ("book_9", "The Psychology of Money", "Housel", 0.018, 0.210, 0.140, False, "money"),
    ("book_10", "The Rust Programming Language", "Klabnik & Nichols", 0.034, 0.235, 0.178, False, "rust"),
    ("book_11", "Test-Driven Development", "Beck", 0.015, 0.235, 0.187, False, "beck"),
    ("book_12", "Domain-Driven Design", "Evans", 0.035, 0.241, 0.178, True, "evans"),
    ("book_13", "Kotlin Android Developer Expert", "Rohman & Toro", 0.022, 0.235, 0.188, False, "kotlin"),
    ("book_14", "Menjadi Android Developer Expert", "Imaduddin & Permana", 0.034, 0.235, 0.166, False, "android"),
    ("book_15", "Truth at Work", "Murphy", 0.023, 0.229, 0.153, True, "truth"),
]

# Being read now: these lie on the desk, the others stand on the shelf.
READING = {"book_1": "Yes, again", "book_9": "Still on this one"}

AUTHORS = {"Martin": "Robert C. Martin", "Haverbeke": "Marijn Haverbeke", "Lencioni": "Patrick Lencioni", "Housel": "Morgan Housel",
           "Klabnik & Nichols": "Steve Klabnik and Carol Nichols", "Beck": "Kent Beck", "Evans": "Eric Evans", "Murphy": "Mark Murphy",
           "Rohman & Toro": "Nur Rohman and Rendra Toro. Dicoding", "Imaduddin & Permana": "Ahmad Imaduddin and Sidiq Permana. Dicoding"}  # in full

SHEET = (4096, 3072)  # Blender lays out light maps after its proportions: when they change, bake d_books and d_reading again
ROWS = 3


def packed(high):
    """Where each book sits in the atlas when it is that many pixels high: key -> (x, y, spine width, cover width).
    None when they do not fit. The widest go first."""
    sizes = {key: (round(t / h * high), round(d / h * high)) for key, _, _, t, h, d, _, _ in BOOKS}
    out, ends = {}, [8] * ROWS
    for key, (spine, cover) in sorted(sizes.items(), key=lambda s: -sum(s[1])):
        row = next((i for i, x in enumerate(ends) if x + spine + cover + 8 <= SHEET[0]), None)
        if row is None:
            return None
        out[key] = (ends[row], 12 + row * (high + 24), spine, cover)
        ends[row] += spine + cover + 24
    return out


CELL_H = next(high for high in range(SHEET[1] // ROWS - 24, 600, -4) if packed(high))  # as large as they fit


def cells():
    return packed(CELL_H)
