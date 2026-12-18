"""Converte modelos do Kenney (CC0), na escala e nas cores do jogo.

As cores e as caixas de colisão vão pra src/pieces/kit.json, que abre junto com o menu.
As malhas, bem maiores, vão pra src/pieces/kitMesh.json e baixam por trás.

Uso: python3 scripts/build_kit.py <pasta 3d/ de https://github.com/shorepine/kenney>
     python3 scripts/build_kit.py --caixas   refaz só a colisão, a partir das malhas já convertidas
"""
import base64
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

# nome no jogo: (arquivo, tamanho em metros por eixo). None mantém a proporção do eixo que foi dado.
MODELS = {
    "sedan": ("car/sedan", (2.0, 1.72, 4.1)),
    "taxi": ("car/taxi", (2.0, 1.9, 4.2)),
    "jipe": ("car/suv", (2.05, 1.86, 4.2)),
    "kombi": ("car/van", (2.05, 1.95, 4.4)),
    "cone": ("car/cone", (None, 0.85, None)),
    "boneco-de-neve": ("holiday/snowman-hat", (None, 2.4, None)),
    "lapide-cruz": ("graveyard/gravestone-cross", (None, 1.6, None)),
    "lapide-redonda": ("graveyard/gravestone-round", (None, 1.2, None)),
    "lapide-quebrada": ("graveyard/gravestone-broken", (None, 0.75, None)),
    "lapide-larga": ("graveyard/gravestone-bevel", (None, 1.15, None)),
    "caixao": ("graveyard/coffin", (None, None, 2.1)),
    "canhao": ("pirate/cannon-mobile", (None, None, 2.4)),
    "pinheiro": ("holiday/tree-snow-a", (None, 5.0, None)),
    "pinheiro-torto": ("graveyard/pine-crooked", (None, 4.6, None)),
    "treno": ("holiday/sled", (None, None, 2.0)),
    "rena": ("holiday/reindeer", (None, 1.9, None)),
    "presente": ("holiday/present-a-cube", (None, 0.8, None)),
    "catapulta": ("castle/siege-catapult", (None, None, 3.4)),
    "balista": ("castle/siege-ballista", (None, None, 3.0)),
    "barco": ("pirate/boat-row-small", (None, None, 2.6)),
    "bau": ("pirate/chest", (1.2, None, None)),
    "boia": ("watercraft/buoy", (None, 2.2, None)),
    "sofa": ("furniture/loungeSofa", (2.2, 0.95, 0.95)),
    "privada": ("furniture/toilet", (None, 0.95, None)),
    "fogueira": ("survival/campfire-pit", (1.2, None, None)),
    "barreira": ("city-roads/construction-barrier", (None, 0.9, None)),
    "obelisco": ("graveyard/pillar-obelisk", (None, 4.2, None)),
    "abobora": ("graveyard/pumpkin-carved", (0.8, None, None)),
    "maca": ("food/apple", (None, 0.32, None)),
    "baguete": ("food/loaf-baguette", (0.6, None, None)),
    "espetinho": ("food/skewer", (0.62, None, None)),
    "queijo": ("food/cheese", (0.44, None, None)),
    "sanduiche": ("food/sandwich", (0.5, 0.26, None)),
    "cafe": ("food/cup-coffee", (None, 0.22, None)),
    "peixe": ("food/fish", (None, None, 0.6)),
    "picole": ("food/popsicle", (None, 0.5, None)),
    "abobora-inteira": ("food/pumpkin", (0.46, None, None)),
}
# Nestes a cor principal vira a cor pedida na peça.
PAINTED = {"sedan", "jipe", "kombi"}
# Cores parecidas viram uma só, senão cada triângulo de uma face lisa sai de um tom.
SAME_COLOR = 0.11
LAYERS = 8
# Nestes uma caixa por altura criaria parede no ar (retrovisor, capô, vão), então o comprimento também é fatiado.
CARVED = {"sedan", "taxi", "jipe", "kombi", "catapulta", "balista", "canhao", "barco", "treno", "rena"}
# Formas redondas ou pontudas: poucas fatias já tiram a quina invisível.
ROUND = {"pinheiro", "pinheiro-torto", "boneco-de-neve", "obelisco", "abobora", "boia", "privada", "sofa", "barreira"}
STRIPS = 14
ROUND_STRIPS = 6
ALIKE = 0.07
TYPES = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def to_srgb(c):
    c = np.clip(np.asarray(c, float), 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def matrix_of(node):
    if "matrix" in node:
        return np.array(node["matrix"], float).reshape(4, 4).T
    x, y, z, w = node.get("rotation", [0, 0, 0, 1])
    turn = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])
    out = np.eye(4)
    out[:3, :3] = turn * np.array(node.get("scale", [1, 1, 1]))
    out[:3, 3] = node.get("translation", [0, 0, 0])
    return out


def load(path):
    """Triângulos (n, 3, 3) e a cor sRGB de cada um (n, 3)."""
    raw = open(path, "rb").read()
    size = struct.unpack("<I", raw[12:16])[0]
    doc = json.loads(raw[20:20 + size])
    data = raw[28 + size:]

    def read(index):
        a = doc["accessors"][index]
        view = doc["bufferViews"][a["bufferView"]]
        kind, width = np.dtype(TYPES[a["componentType"]]), WIDTHS[a["type"]]
        start = view.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = view.get("byteStride") or kind.itemsize * width
        values = np.ndarray((a["count"], width), kind, data, start, (stride, kind.itemsize)).astype(float)
        return values / np.iinfo(kind).max if a.get("normalized") else values

    triangles, colors = [], []

    def visit(index, parent):
        node = doc["nodes"][index]
        world = parent @ matrix_of(node)
        for part in doc["meshes"][node["mesh"]]["primitives"] if "mesh" in node else []:
            points = read(part["attributes"]["POSITION"]) @ world[:3, :3].T + world[:3, 3]
            order = read(part["indices"]).astype(int).ravel() if "indices" in part else np.arange(len(points))
            surface = doc["materials"][part["material"]]["pbrMetallicRoughness"]
            count = len(order) // 3
            if "baseColorTexture" in surface:
                source = doc["textures"][surface["baseColorTexture"]["index"]]["source"]
                image = np.asarray(Image.open(os.path.join(os.path.dirname(path), doc["images"][source]["uri"])).convert("RGBA"))
                uv = read(part["attributes"]["TEXCOORD_0"])[order].reshape(-1, 3, 2).mean(1)
                extra = surface["baseColorTexture"].get("extensions", {}).get("KHR_texture_transform", {})
                uv = uv * np.array(extra.get("scale", [1, 1])) + np.array(extra.get("offset", [0, 0]))
                h, w, _ = image.shape
                picked = image[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1), :3] / 255
            else:
                picked = np.repeat(to_srgb(surface.get("baseColorFactor", [1, 1, 1])[:3])[None], count, 0)
            triangles.append(points[order].reshape(-1, 3, 3))
            colors.append(picked)
        for child in node.get("children", []):
            visit(child, world)

    for root in doc["scenes"][doc.get("scene", 0)]["nodes"]:
        visit(root, np.eye(4))
    return np.concatenate(triangles), np.concatenate(colors)


def fit(triangles, wanted):
    """Frente pro norte (-z), base no chão, centro na origem, no tamanho pedido."""
    out = triangles * np.array([-1, 1, -1])
    low, high = out.reshape(-1, 3).min(0), out.reshape(-1, 3).max(0)
    size = high - low
    known = [w / s for w, s in zip(wanted, size) if w]
    scale = np.array([w / s if w else known[0] for w, s in zip(wanted, size)])
    return (out - [(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2]) * scale


def areas(triangles):
    return np.linalg.norm(np.cross(triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0]), axis=1) / 2


def merge_colors(colors, weight):
    """Junta tons próximos, começando pelos que cobrem mais área."""
    unique, inverse = np.unique(np.round(colors, 3), axis=0, return_inverse=True)
    cover = np.bincount(inverse.ravel(), weight)
    centers, owner = [], np.zeros(len(unique), int)
    for i in np.argsort(-cover):
        gaps = [np.linalg.norm(unique[i] - c) for c in centers]
        if gaps and min(gaps) < SAME_COLOR:
            owner[i] = int(np.argmin(gaps))
        else:
            owner[i] = len(centers)
            centers.append(unique[i])
    return np.array(centers), owner[inverse.ravel()]


def boxes(triangles):
    """Caixas de colisão: uma por faixa de altura, juntando faixas de tamanho parecido."""
    top = triangles[:, :, 1].max()
    low, high = triangles[:, :, 1].min(1), triangles[:, :, 1].max(1)
    out = []
    for i in range(LAYERS):
        y0, y1 = top * i / LAYERS, top * (i + 1) / LAYERS
        inside = triangles[(high >= y0) & (low <= y1)]
        points = []
        for t in inside:
            clipped = [np.clip(p[1], y0, y1) for p in t]
            for a, b in ((0, 1), (1, 2), (2, 0)):
                for y in (clipped[a], clipped[b]):
                    span = t[b][1] - t[a][1]
                    k = 0 if abs(span) < 1e-9 else np.clip((y - t[a][1]) / span, 0, 1)
                    points.append((t[a] + (t[b] - t[a]) * k)[[0, 2]])
        points = np.array(points)
        x0, z0, x1, z1 = *points.min(0), *points.max(0)
        edges = [x0, x1, z0, z1]
        if out and max(abs(a - b) for a, b in zip(out[-1][:4], edges)) < 0.07:
            last = out[-1]
            out[-1] = [min(last[0], x0), max(last[1], x1), min(last[2], z0), max(last[3], z1), last[4], y1]
        else:
            out.append([*edges, y0, y1])
    return [[round(float(v), 3) for v in b] for b in out]


def slab_points(triangles, axis, low, high):
    """Onde a superfície aparece entre dois planos: as pontas dos triângulos cortados por eles."""
    inside = triangles[(triangles[:, :, axis].max(1) >= low) & (triangles[:, :, axis].min(1) <= high)]
    out = []
    for t in inside:
        shape = list(t)
        for side, limit in ((1, low), (-1, high)):
            cut = []
            for a, b in zip(shape, shape[1:] + shape[:1]):
                da, db = side * (a[axis] - limit), side * (b[axis] - limit)
                if da >= 0:
                    cut.append(a)
                if (da > 0 > db) or (da < 0 < db):
                    cut.append(a + (b - a) * (da / (da - db)))
            shape = cut
        out += [np.array([shape[0], shape[i], shape[i + 1]]) for i in range(1, len(shape) - 1)]
    return np.array(out)


def carved_boxes(triangles, strips=STRIPS):
    """Caixas por altura e por fatia do comprimento, juntando as vizinhas parecidas."""
    top = triangles[:, :, 1].max()
    back, front = triangles[:, :, 2].min(), triangles[:, :, 2].max()
    layers = []
    for i in range(LAYERS):
        y0, y1 = top * i / LAYERS, top * (i + 1) / LAYERS
        layer = slab_points(triangles, 1, y0, y1)
        row = []
        for k in range(strips if len(layer) else 0):
            z0, z1 = (back + (front - back) * j / strips for j in (k, k + 1))
            strip = slab_points(layer, 2, z0, z1)
            if not len(strip):
                continue
            x0, x1 = strip[:, :, 0].min(), strip[:, :, 0].max()
            z0, z1 = strip[:, :, 2].min(), strip[:, :, 2].max()
            last = row[-1] if row else None
            if last and abs(last[0] - x0) < ALIKE and abs(last[1] - x1) < ALIKE and z0 - last[3] < 0.01:
                row[-1] = [min(last[0], x0), max(last[1], x1), last[2], z1, y0, y1]
            else:
                row.append([x0, x1, z0, z1, y0, y1])
        layers.append(row)
    out = []
    for row in layers:
        for box in row:
            under = next((b for b in out if abs(b[5] - box[4]) < 1e-6 and max(abs(p - q) for p, q in zip(b[:4], box[:4])) < ALIKE), None)
            if under:
                under[:4] = [min(under[0], box[0]), max(under[1], box[1]), min(under[2], box[2]), max(under[3], box[3])]
                under[5] = box[5]
            else:
                out.append(list(box))
    return [[round(float(v), 3) for v in b] for b in out]


def collision(name, triangles):
    if name in ROUND:
        return carved_boxes(triangles, ROUND_STRIPS)
    return carved_boxes(triangles) if name in CARVED else boxes(triangles)


def refresh_boxes():
    folder = os.path.join(os.path.dirname(__file__), "..", "src", "pieces")
    kit = json.load(open(os.path.join(folder, "kit.json")))
    meshes = json.load(open(os.path.join(folder, "kitMesh.json")))
    for name in sorted(CARVED | ROUND):
        mesh = meshes[name]
        points = np.frombuffer(base64.b64decode(mesh["points"]), "<i2").reshape(-1, 3) * mesh["scale"]
        corners = np.frombuffer(base64.b64decode(mesh["corners"]), "<u2")
        kit["models"][name]["boxes"] = collision(name, points[corners].reshape(-1, 3, 3))
        print(f"{name:12} {len(kit['models'][name]['boxes'])} caixas")
    with open(os.path.join(folder, "kit.json"), "w") as f:
        json.dump(kit, f, separators=(",", ":"))


def pack(values, kind):
    return base64.b64encode(np.asarray(values, kind).tobytes()).decode()


def main(root):
    palette, models, meshes = [], {}, {}
    for name, (file, wanted) in MODELS.items():
        triangles, colors = load(os.path.join(root, file + ".glb"))
        triangles = fit(triangles, wanted)
        weight = areas(triangles)
        keep = weight > 1e-7
        if name in PAINTED:
            # O fundo do carro encosta no chão e ninguém vê.
            normal = np.cross(triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0])
            keep &= ~((normal[:, 1] < -0.9 * np.linalg.norm(normal, axis=1)) & (triangles[:, :, 1].max(1) < 0.5))
        triangles, colors, weight = triangles[keep], colors[keep], weight[keep]
        centers, owner = merge_colors(colors, weight)
        slots = []
        main_color = None
        if name in PAINTED:
            vivid = np.ptp(centers, axis=1) * np.bincount(owner, weight)
            main_color = int(np.argmax(vivid))
        for i, c in enumerate(centers):
            text = "#%02x%02x%02x" % tuple(int(round(v * 255)) for v in c)
            if i == main_color:
                slots.append(-1)
                continue
            if text not in palette:
                palette.append(text)
            slots.append(palette.index(text))
        scale = float(np.abs(triangles).max()) / 32767
        points, order = np.unique(np.round(triangles.reshape(-1, 3) / scale).astype(int), axis=0, return_inverse=True)
        models[name] = {
            "colors": slots,
            "boxes": collision(name, triangles),
        }
        meshes[name] = {
            "scale": round(scale, 9),
            "points": pack(points, "<i2"),
            "corners": pack(order.ravel(), "<u2"),
            "faces": pack(owner, "u1"),
        }
        print(f"{name:18} {len(triangles):5} triângulos, {len(slots):2} cores, {len(models[name]['boxes'])} caixas, {np.ptp(triangles.reshape(-1, 3), axis=0).round(2)}")
    for file, content in (("kit.json", {"palette": palette, "models": models}), ("kitMesh.json", meshes)):
        out = os.path.join(os.path.dirname(__file__), "..", "src", "pieces", file)
        with open(out, "w") as f:
            json.dump(content, f, separators=(",", ":"))
        print(file, os.path.getsize(out) // 1024, "KB")
    print(len(palette), "cores")


refresh_boxes() if sys.argv[1] == "--caixas" else main(sys.argv[1])
