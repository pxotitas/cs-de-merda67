"""Pinta as roupas das fantasias em public/characters/trolls.webp.

Usa o mesmo molde dos Blocky Characters do Kenney, pra todo boneco seguir o mesmo padrão.
Uso: python3 scripts/paint_skins.py
"""
import math
import os

from PIL import Image, ImageDraw

SIZE, ZOOM, COLUMNS = 256, 8, 6
ARM = {"top": (192.8, 134.3, 207.4, 148.9), "left": (192.7, 150.7, 207.3, 190.9), "front": (208.8, 150.7, 223.4, 190.9), "right": (224.8, 150.7, 239.4, 190.9), "back": (240.8, 150.7, 255.4, 190.9), "bottom": (208.7, 134.1, 223.3, 148.8)}
LEG = {"top": (192.7, 200.7, 207.3, 215.3), "left": (192.8, 217.7, 207.4, 254.2), "front": (208.7, 217.7, 223.4, 254.2), "right": (224.7, 217.7, 239.3, 254.2), "back": (240.6, 217.7, 255.2, 254.2), "bottom": (208.7, 200.8, 223.3, 215.4)}
OTHER_SIDE = 72
PARTS = {
    "head": {"top": (33.4, 1.6, 62.6, 30.6), "left": (4.6, 33, 33.8, 62.4), "front": (33.5, 33, 62.7, 62.4), "right": (62.7, 33, 91.9, 62.4), "back": (97.3, 33, 126.5, 62.4), "bottom": (33.3, 64.3, 62.5, 93.7)},
    "torso": {"top": (25.3, 173, 54.8, 195), "left": (1, 197.6, 23, 230.4), "front": (25.3, 197.6, 54.5, 230.4), "right": (57, 197.6, 78.8, 230.4), "back": (81.4, 197.6, 110.6, 230.4), "bottom": (25.3, 233.2, 54.5, 255.2)},
}
SIDES = ("left", "front", "right", "back")
ALL = ("top", "bottom", *SIDES)


def shade(color, amount):
    r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v * (1 + amount)))) for v in (r, g, b))


class Skin:
    def __init__(self):
        self.image = Image.new("RGB", (SIZE * ZOOM, SIZE * ZOOM), "#202024")
        self.pen = ImageDraw.Draw(self.image)

    def rects(self, part, face):
        if part in PARTS:
            return [PARTS[part][face]]
        x0, y0, x1, y1 = (ARM if part == "arms" else LEG)[face]
        return [(x0, y0, x1, y1), (x0 - OTHER_SIDE, y0, x1 - OTHER_SIDE, y1)]

    def fill(self, part, color, faces=ALL, top=0.0, bottom=1.0):
        """Faixa de cor entre duas alturas (0 em cima, 1 embaixo). Nas bordas passa um pouco, pra não vazar o fundo."""
        for face in faces:
            for x0, y0, x1, y1 in self.rects(part, face):
                if face in ("top", "bottom"):
                    a, b = y0, y1
                else:
                    a, b = y0 + (y1 - y0) * top, y0 + (y1 - y0) * bottom
                a -= 0.8 if top == 0 else 0
                b += 0.8 if bottom == 1 else 0
                self.pen.rectangle([(x0 - 0.8) * ZOOM, a * ZOOM, (x1 + 0.8) * ZOOM - 1, b * ZOOM - 1], fill=color)

    def points(self, part, face, points):
        for x0, y0, x1, y1 in self.rects(part, face):
            yield [((x0 + (x1 - x0) * x) * ZOOM, (y0 + (y1 - y0) * y) * ZOOM) for x, y in points]

    def box(self, part, face, x0, y0, x1, y1, color, radius=0.0):
        for (a, b), (c, d) in self.points(part, face, [(x0, y0), (x1, y1)]):
            self.pen.rounded_rectangle([a, b, c, d], radius * (c - a), fill=color)

    def oval(self, part, face, x, y, rx, ry, color):
        for (a, b), (c, d) in self.points(part, face, [(x - rx, y - ry), (x + rx, y + ry)]):
            self.pen.ellipse([a, b, c, d], fill=color)

    def shape(self, part, face, points, color):
        for spots in self.points(part, face, points):
            self.pen.polygon(spots, fill=color)

    def line(self, part, face, points, color, width=1.0):
        for spots in self.points(part, face, points):
            self.pen.line(spots, fill=color, width=round(width * ZOOM), joint="curve")

    def clothes(self, shirt, sleeve_end, hand, pants, shoe, sole="#e9e6df", pants_end=0.8):
        """Camisa, mão, calça e sapato, com as sombras de dobra que os bonecos do Kenney têm."""
        self.fill("torso", shirt)
        self.fill("torso", shade(shirt, -0.12), SIDES, 0.9)
        self.fill("arms", shirt, ALL)
        self.fill("arms", hand, ("bottom",))
        self.fill("arms", shade(shirt, -0.12), SIDES, sleeve_end - 0.06, sleeve_end)
        self.fill("arms", hand, SIDES, sleeve_end)
        self.fill("arms", shade(hand, -0.1), SIDES, 0.92)
        self.fill("legs", pants)
        self.fill("legs", shade(pants, -0.14), SIDES, pants_end - 0.07, pants_end)
        self.fill("legs", shoe, SIDES, pants_end)
        self.fill("legs", sole, SIDES, 0.94)
        self.fill("legs", shade(sole, -0.25), ("bottom",))

    def done(self):
        return self.image.resize((SIZE, SIZE), Image.BOX)


def curls(s, part, faces, dark, light, rows, columns):
    """Cachos de lã: arquinhos em fileiras desencontradas."""
    for face in faces:
        for row in range(rows + 1):
            for column in range(columns + 1):
                x, y = (column + (row % 2) * 0.5) / columns, (row + 0.35) / rows
                rx, ry = 0.5 / columns, 0.55 / rows
                if not (-0.05 < x < 1.05 and y < 1.02):
                    continue
                s.oval(part, face, x, y, rx, ry, dark)
                s.oval(part, face, x, y + ry * 0.22, rx * 0.86, ry * 0.8, light if (row + column) % 3 else shade(light, 0.16))


def sheep():
    s = Skin()
    wool, dark, hair, pale = "#59397a", "#38224f", "#2d1b40", "#dccebf"
    s.clothes(wool, 0.5, pale, pale, "#8f4fb8", "#f4f1ea", 0.76)
    for part, faces, rows, columns in (("torso", (*SIDES, "top", "bottom"), 6, 5), ("arms", (*SIDES, "top"), 0, 0)):
        if rows:
            curls(s, part, faces, dark, wool, rows, columns)
    for face in SIDES:
        for row in range(4):
            for column in range(4):
                x, y = (column + (row % 2) * 0.5) / 3, 0.02 + row * 0.13
                s.oval("arms", face, x, y, 0.2, 0.085, dark)
                s.oval("arms", face, x, y + 0.02, 0.17, 0.066, wool)
        s.box("arms", face, 0, 0.78, 1, 0.85, hair)
        s.oval("arms", face, 0.5, 0.815, 0.1, 0.022, "#c79be8")
    curls(s, "arms", ("top",), dark, wool, 3, 3)
    # Tênis de lona: bico branco, cadarço e bolinha do lado.
    s.box("legs", "front", 0, 0.85, 1, 0.95, "#f4f1ea", 0.2)
    for y in (0.775, 0.815):
        s.line("legs", "front", [(0.28, y), (0.72, y)], "#f4f1ea", 0.9)
    for face in ("left", "right"):
        s.oval("legs", face, 0.5, 0.86, 0.17, 0.042, "#f4f1ea")
        s.oval("legs", face, 0.5, 0.86, 0.08, 0.02, "#8f4fb8")
    s.fill("legs", "#c9bbab", SIDES, 0.7, 0.76)
    s.fill("head", hair)
    for face in ("left", "right", "back", "top"):
        for x in (0.2, 0.5, 0.8):
            s.line("head", face, [(x, 0.0), (x - 0.05, 0.5), (x, 1.0)], "#43295d", 1.4)
    s.fill("head", pale, ("front", "bottom"))
    s.shape("head", "left", [(0.72, 0.35), (1.05, 0.3), (1.05, 1.1), (0.62, 1.1)], pale)
    s.shape("head", "right", [(0.28, 0.35), (-0.05, 0.3), (-0.05, 1.1), (0.38, 1.1)], pale)
    for x in (0.3, 0.72):
        s.oval("head", "front", x, 0.46, 0.17, 0.19, shade(pale, -0.16))
        s.oval("head", "front", x, 0.48, 0.14, 0.155, "#ffffff")
        s.oval("head", "front", x, 0.5, 0.09, 0.105, "#9a63c4")
        s.oval("head", "front", x, 0.5, 0.05, 0.06, "#1c1a1e")
        s.oval("head", "front", x - 0.04, 0.45, 0.024, 0.026, "#ffffff")
        s.box("head", "front", x - 0.17, 0.28, x + 0.17, 0.37, shade(pale, -0.16), 0.2)
    s.shape("head", "front", [(-0.1, -0.1), (1.1, -0.1), (1.1, 0.24), (0.86, 0.2), (0.6, 0.3), (0.46, 0.62), (0.2, 0.8), (-0.1, 0.86)], hair)
    s.line("head", "front", [(0.95, 0.06), (0.6, 0.14), (0.34, 0.4), (0.08, 0.7)], "#7a4b9e", 1.6)
    for i in range(7):
        a = math.pi * i / 6
        s.oval("torso", "front", 0.5 - math.cos(a) * 0.34, 0.03 + math.sin(a) * 0.2, 0.05, 0.045, "#d9b3f2" if i % 2 else "#ad72d6")
    return s.done()


def human_face(s, skin, eye, brow, tilt=0.0, spread=0.25):
    """Rosto de gente como o do Kenney: olho quadrado de uma cor só, sobrancelha reta e nariz só de sombra."""
    for side in (-1, 1):
        x = 0.52 + side * spread
        s.box("head", "front", x - 0.085, 0.47, x + 0.085, 0.63, eye, 0.12)
        inner, outer = 0.37 + tilt, 0.37 - tilt
        a, b = (outer, inner) if side < 0 else (inner, outer)
        s.shape("head", "front", [(x - 0.125, a), (x + 0.125, b), (x + 0.125, b + 0.085), (x - 0.125, a + 0.085)], brow)
    s.oval("head", "front", 0.52, 0.64, 0.085, 0.065, shade(skin, -0.11))


def big_baby():
    s = Skin()
    skin, diaper = "#f2c3a0", "#f6f3ee"
    s.clothes("#8fd0ee", 0.42, skin, skin, skin, skin, 0.99)
    s.fill("legs", diaper, SIDES, 0, 0.3)
    s.fill("legs", diaper, ("top",))
    s.fill("legs", shade(diaper, -0.12), SIDES, 0.27, 0.31)
    for x in (0.2, 0.4, 0.6, 0.8):
        s.oval("legs", "front", x, 0.95, 0.07, 0.025, shade(skin, -0.1))
    # Babador com patinho.
    s.oval("torso", "front", 0.5, 0.18, 0.38, 0.42, "#ffffff")
    s.oval("torso", "front", 0.48, 0.34, 0.14, 0.09, "#ffd23c")
    s.oval("torso", "front", 0.6, 0.24, 0.085, 0.075, "#ffd23c")
    s.box("torso", "front", 0.66, 0.23, 0.76, 0.27, "#f2701c")
    s.fill("torso", diaper, SIDES, 0.88)
    s.fill("head", skin)
    for face in ("left", "right"):
        x = 0.62 if face == "left" else 0.38
        s.oval("head", face, x, 0.55, 0.12, 0.15, shade(skin, -0.12))
        s.oval("head", face, x, 0.55, 0.07, 0.09, shade(skin, -0.22))
    human_face(s, skin, "#35558f", "#a8683f")
    for x in (0.12, 0.92):
        s.oval("head", "front", x, 0.75, 0.08, 0.055, "#eda596")
    s.line("head", "top", [(0.5, 0.9), (0.4, 0.6), (0.55, 0.45), (0.62, 0.6), (0.52, 0.66)], "#a8683f", 1.6)
    s.line("head", "front", [(0.5, -0.05), (0.44, 0.08), (0.54, 0.14)], "#a8683f", 1.5)
    return s.done()


def suit():
    s = Skin()
    cloth, stripe, skin = "#2f3a56", "#465478", "#e8b48c"
    s.clothes(cloth, 0.82, skin, cloth, "#1c1a1e", "#0f0e10", 0.86)
    for part, end in (("torso", 1), ("arms", 0.78), ("legs", 0.8)):
        for face in SIDES:
            for x in (0.14, 0.38, 0.62, 0.86):
                s.line(part, face, [(x, 0), (x, end)], stripe, 0.5)
    s.fill("arms", "#f4f1ea", SIDES, 0.78, 0.83)
    s.shape("torso", "front", [(0.22, -0.05), (0.78, -0.05), (0.5, 0.72)], "#f4f1ea")
    s.shape("torso", "front", [(0.43, 0), (0.57, 0), (0.54, 0.12), (0.6, 0.5), (0.5, 0.66), (0.4, 0.5), (0.46, 0.12)], "#e0a92c")
    s.shape("torso", "front", [(0.06, -0.05), (0.24, -0.05), (0.5, 0.74), (0.36, 0.62), (0.12, 0.24)], shade(cloth, -0.25))
    s.shape("torso", "front", [(0.94, -0.05), (0.76, -0.05), (0.5, 0.74), (0.64, 0.62), (0.88, 0.24)], shade(cloth, -0.25))
    s.box("torso", "front", 0.7, 0.4, 0.88, 0.46, "#c62f2b")
    s.oval("torso", "front", 0.5, 0.86, 0.035, 0.03, "#e0a92c")
    s.fill("head", skin)
    s.fill("head", "#8d8f98", ("left", "right", "back"), 0.0, 0.5)
    s.fill("head", "#8d8f98", ("top",))
    s.fill("head", "#8d8f98", ("front",), 0, 0.1)
    s.shape("head", "front", [(-0.05, 0.08), (0.3, 0.08), (-0.05, 0.26)], "#8d8f98")
    s.shape("head", "front", [(1.05, 0.08), (0.74, 0.08), (1.05, 0.26)], "#8d8f98")
    human_face(s, skin, "#5b4636", "#6b6d76", -0.015)
    for side in (-1, 1):
        s.oval("head", "front", 0.52 + side * 0.11, 0.78, 0.15, 0.065, "#6b6d76")
        s.oval("head", "front", 0.52 + side * 0.23, 0.84, 0.07, 0.065, "#6b6d76")
    return s.done()


def muscles():
    s = Skin()
    skin, dark, red = "#c98a5c", "#a66a40", "#d8362e"
    s.clothes(skin, 0.7, skin, "#24365f", "#f4f1ea", "#d8362e", 0.82)
    # Regata cavada, peito e tanquinho.
    s.fill("torso", red, ("back", "left", "right"), 0.3)
    s.shape("torso", "front", [(0.2, -0.05), (0.32, -0.05), (0.34, 0.2), (0.5, 0.36), (0.66, 0.2), (0.68, -0.05), (0.8, -0.05), (0.8, 0.3), (1.05, 0.46), (1.05, 1.1), (-0.05, 1.1), (-0.05, 0.46), (0.2, 0.3)], red)
    for x in (0.26, 0.74):
        s.line("torso", "front", [(x - 0.22, 0.34), (x, 0.42), (x + 0.2, 0.36)], shade(red, -0.25), 1.2)
    s.line("torso", "front", [(0.5, 0.36), (0.5, 0.92)], shade(red, -0.25), 1)
    for y in (0.56, 0.7, 0.84):
        s.line("torso", "front", [(0.28, y), (0.72, y)], shade(red, -0.25), 1)
    for face in SIDES:
        s.oval("arms", face, 0.5, 0.36, 0.42, 0.16, shade(skin, 0.1))
        s.line("arms", face, [(0.1, 0.46), (0.5, 0.53), (0.9, 0.46)], dark, 1)
        s.line("arms", face, [(0.15, 0.17), (0.5, 0.22), (0.85, 0.17)], dark, 0.8)
        s.box("arms", face, 0, 0.8, 1, 0.88, "#f4f1ea")
    s.box("arms", "right", 0.28, 0.28, 0.72, 0.42, "#3a5a9c", 0.4)
    for face in ("left", "right"):
        s.box("legs", face, 0.4, 0, 0.6, 0.76, "#f4f1ea")
    s.fill("head", skin)
    s.fill("head", "#3a2416", ("top",))
    s.fill("head", "#3a2416", SIDES, 0, 0.16)
    s.fill("head", "#3a2416", ("left", "right", "back"), 0, 0.5)
    s.fill("head", "#ffd21f", SIDES, 0.2, 0.34)
    human_face(s, skin, "#3a2416", "#3a2416", 0.03)
    s.box("head", "front", 0.24, 0.73, 0.8, 0.82, "#3a2416", 0.06)
    s.box("head", "front", 0.24, 0.78, 0.35, 0.94, "#3a2416", 0.2)
    s.box("head", "front", 0.69, 0.78, 0.8, 0.94, "#3a2416", 0.2)
    s.box("head", "front", 0.4, 0.86, 0.64, 0.93, "#ffffff", 0.1)
    return s.done()


def stickman():
    s = Skin()
    ink, paper = "#17161a", "#f7f5f0"
    for part in ("torso", "arms", "legs"):
        s.fill(part, ink)
    s.fill("head", ink)
    for face in ALL:
        s.box("head", face, 0.09, 0.09, 0.91, 0.91, paper, 0.1)
    for x in (0.34, 0.66):
        s.oval("head", "front", x, 0.42, 0.055, 0.09, ink)
    s.line("head", "front", [(0.28, 0.62), (0.36, 0.71), (0.5, 0.75), (0.64, 0.71), (0.72, 0.62)], ink, 1.7)
    return s.done()


def carton():
    s = Skin()
    card, tape, mark = "#c39a67", "#e6d3a3", "#3b2b1c"
    s.clothes("#6b7a8c", 0.8, "#e8b48c", "#39485e", "#8a4b2c", "#e9e6df")
    for part in ("head", "torso"):
        s.fill(part, card)
        for face in SIDES:
            s.box(part, face, 0, 0, 0.04, 1, shade(card, -0.15))
            s.box(part, face, 0.96, 0, 1, 1, shade(card, -0.15))
            s.box(part, face, 0, 0.94, 1, 1, shade(card, -0.15))
    for face in ("top", "back"):
        s.box("head", face, 0.42, 0, 0.58, 1, tape)
    s.box("head", "front", 0.42, 0, 0.58, 0.18, tape)
    s.box("torso", "back", 0.42, 0, 0.58, 1, tape)
    for x in (0.29, 0.71):
        s.box("head", "front", x - 0.15, 0.32, x + 0.15, 0.58, mark, 0.12)
        s.oval("head", "front", x, 0.46, 0.065, 0.085, "#ffd21f")
    s.line("head", "front", [(0.24, 0.78), (0.34, 0.72), (0.42, 0.8), (0.5, 0.72), (0.58, 0.8), (0.66, 0.72), (0.76, 0.78)], mark, 1.5)
    for x in (0.3, 0.6):
        s.shape("head", "right", [(x, 0.34), (x + 0.09, 0.2), (x + 0.18, 0.34), (x + 0.12, 0.34), (x + 0.12, 0.52), (x + 0.06, 0.52), (x + 0.06, 0.34)], mark)
    s.box("torso", "front", 0.1, 0.72, 0.46, 0.92, "#f4f1ea")
    for i, x in enumerate((0.14, 0.2, 0.24, 0.31, 0.36, 0.41)):
        s.box("torso", "front", x, 0.75, x + (0.035 if i % 2 else 0.018), 0.88, mark)
    return s.done()


def baker():
    s = Skin()
    s.clothes("#f4efe4", 0.5, "#f3dda4", "#5c7fae", "#8a5a33")
    s.box("torso", "front", 0.16, 0.26, 0.84, 1.1, "#e2483d")
    s.box("torso", "front", 0.24, -0.05, 0.32, 0.3, "#e2483d")
    s.box("torso", "front", 0.68, -0.05, 0.76, 0.3, "#e2483d")
    s.box("torso", "front", 0.32, 0.6, 0.68, 0.84, shade("#e2483d", -0.16), 0.1)
    s.box("torso", "back", 0, 0.66, 1, 0.75, "#e2483d")
    s.fill("head", "#b06a2c")
    return s.done()


def worker():
    s = Skin()
    vest, band = "#f2701c", "#f3f0d8"
    s.clothes("#34435f", 0.82, "#c98a5c", "#34435f", "#5e3a22", "#2a1a10")
    s.fill("torso", vest)
    for face in SIDES:
        s.box("torso", face, 0, 0.62, 1, 0.74, "#ffe14a")
        s.box("torso", face, 0, 0.655, 1, 0.705, band)
        s.box("arms", face, 0, 0.5, 1, 0.58, "#ffe14a")
        s.box("legs", face, 0, 0.52, 1, 0.6, "#ffe14a")
    for face in ("front", "back"):
        for x in (0.2, 0.7):
            s.box("torso", face, x, 0, x + 0.1, 0.62, band)
    s.box("torso", "front", 0.48, 0, 0.52, 1, shade(vest, -0.25))
    s.fill("head", vest)
    return s.done()


def fridge():
    s = Skin()
    white, line, steel = "#eef1f2", "#b4bcc2", "#8d979f"
    s.clothes(white, 0.8, "#b9c2c8", "#4a4e57", "#2c2e34", "#1c1a1e", 0.86)
    for part in ("head", "torso"):
        s.fill(part, white)
        for face in ("left", "right", "back"):
            s.box(part, face, 0, 0.94, 1, 1, line)
        s.box(part, "front", 0.03, 0.03, 0.97, 0.97, line, 0.06)
        s.box(part, "front", 0.06, 0.06, 0.94, 0.94, white, 0.05)
    for y in (0.15, 0.27, 0.39, 0.51):
        s.box("torso", "back", 0.15, y, 0.85, y + 0.05, steel)
    for x in (0.36, 0.7):
        s.oval("head", "front", x, 0.44, 0.06, 0.09, "#26282e")
        s.oval("head", "front", x - 0.015, 0.41, 0.018, 0.025, "#ffffff")
    s.line("head", "front", [(0.4, 0.64), (0.53, 0.71), (0.66, 0.64)], "#26282e", 1.4)
    s.box("head", "front", 0.12, 0.2, 0.18, 0.8, steel, 0.4)
    s.box("torso", "front", 0.1, 0.12, 0.16, 0.6, steel, 0.4)
    s.box("torso", "front", 0.62, 0.1, 0.84, 0.34, "#fff3a8")
    for y in (0.16, 0.21, 0.26):
        s.line("torso", "front", [(0.66, y), (0.8, y)], "#8a7a3a", 0.6)
    s.oval("torso", "front", 0.4, 0.2, 0.06, 0.055, "#e2483d")
    s.box("torso", "front", 0.32, 0.36, 0.42, 0.45, "#3f9d4a")
    return s.done()


def television():
    s = Skin()
    wood, dark, screen = "#a8713f", "#2a2c33", "#62d3ea"
    s.clothes("#2a2c33", 0.82, "#e8b48c", "#2a2c33", "#f4f1ea")
    for i, color in enumerate(("#f4f1ea", "#ffd21f", "#4fd0e0", "#3f9d4a", "#d65ac4", "#d8362e", "#3a78d8")):
        s.box("torso", "front", 0.14 + i * 0.103, 0.14, 0.14 + (i + 1) * 0.103, 0.82, color)
    s.fill("head", wood)
    for face in ("left", "right", "top"):
        for y in (0.25, 0.5, 0.75):
            s.line("head", face, [(0, y), (0.4, y + 0.03), (1, y - 0.01)], shade(wood, -0.18), 0.7)
    s.fill("head", dark, ("back",))
    for y in (0.2, 0.35, 0.5, 0.65, 0.8):
        s.box("head", "back", 0.15, y, 0.85, y + 0.05, "#454852")
    s.box("head", "front", 0.04, 0.05, 0.96, 0.95, "#d9d3c4", 0.06)
    s.box("head", "front", 0.09, 0.12, 0.76, 0.88, dark, 0.14)
    s.box("head", "front", 0.13, 0.17, 0.72, 0.83, screen, 0.14)
    s.shape("head", "front", [(0.18, 0.22), (0.34, 0.22), (0.22, 0.5), (0.17, 0.5)], "#b5edf7")
    for x in (0.32, 0.54):
        s.oval("head", "front", x, 0.42, 0.042, 0.095, dark)
    s.line("head", "front", [(0.27, 0.6), (0.34, 0.69), (0.43, 0.72), (0.52, 0.69), (0.59, 0.6)], dark, 1.5)
    for y in (0.26, 0.44):
        s.oval("head", "front", 0.86, y, 0.05, 0.05, dark)
    for y in (0.6, 0.67, 0.74):
        s.line("head", "front", [(0.81, y), (0.91, y)], dark, 0.7)
    return s.done()


TROLLS = [sheep, big_baby, suit, muscles, stickman, carton, baker, worker, fridge, television]


def main():
    sheet = Image.new("RGB", (SIZE * COLUMNS, SIZE * math.ceil(len(TROLLS) / COLUMNS)), "#202024")
    for i, paint in enumerate(TROLLS):
        sheet.paste(paint(), ((i % COLUMNS) * SIZE, i // COLUMNS * SIZE))
    sheet.save(os.path.join(os.path.dirname(__file__), "..", "public", "characters", "trolls.webp"), quality=92, method=6)


main()
