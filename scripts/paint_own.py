"""Desenha as texturas de 16 px que são nossas: papel de parede, carpete, forro, luz, lava e bandeirada.

Rode na raiz e depois rode scripts/paint_textures.py, que faz as de 64 px: python3 scripts/paint_own.py
Precisa de: pip install numpy pillow
"""
import numpy as np
from PIL import Image

SIZE = 16
OUT = 'public/textures/'


def grain(seed, strength):
    return np.random.default_rng(seed).normal(0, strength, (SIZE, SIZE, 1))


def flat(color):
    return np.full((SIZE, SIZE, 3), color, float)


def save(name, pixels):
    alpha = np.full((SIZE, SIZE, 1), 255.0)
    Image.fromarray(np.concatenate([np.clip(pixels, 0, 255), alpha], -1).astype('uint8'), 'RGBA').save(f'{OUT}{name}.png')


y, x = np.mgrid[:SIZE, :SIZE]

paper = flat((221, 204, 134)) + grain(1, 3)
paper[x % 8 == 0] -= 22
paper[(x % 8 == 4) & (y % 8 < 5)] += 13
paper[(abs(x % 8 - 4) + y % 8 == 3)] -= 16
save('wallpaper', paper)

carpet = flat((158, 138, 92)) + grain(2, 10)
carpet[(x * 5 + y * 3) % 11 == 0] -= 14
save('carpet', carpet)

tile = flat((222, 216, 190)) + grain(3, 5)
tile[(x == 0) | (y == 0)] -= 48
tile[np.random.default_rng(4).random((SIZE, SIZE)) < 0.1] -= 20
save('ceiling_tile', tile)

lamp = flat((255, 250, 214))
lamp[(x % 8 == 0)] -= 26
save('lamp_panel', lamp)

rng = np.random.default_rng(6)
wave = np.sin((x + 3 * np.sin(y * np.pi / 8)) * np.pi / 4) + np.sin((y + 2 * np.sin(x * np.pi / 4)) * np.pi / 8 * 2)
heat = (wave - wave.min()) / (wave.max() - wave.min())
lava = flat((206, 52, 12)) + heat[..., None] * np.array((49, 128, 34)) + grain(7, 6)
lava[heat < 0.22] = (112, 28, 14)
save('lava', lava)

save('checker', np.where((((x // 8) + (y // 8)) % 2 == 0)[..., None], flat((238, 235, 226)), flat((32, 30, 34))) + grain(8, 3))
