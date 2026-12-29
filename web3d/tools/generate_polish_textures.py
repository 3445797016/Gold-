#!/usr/bin/env python3
"""
generate_polish_textures.py
Original procedural ground, plaster, roof, and prop textures for the V7 slice.
No third-party art. Writes into web3d/assets/textures/.
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
TEX_DIR = ROOT / "assets" / "textures"


def height_to_normal(height: np.ndarray, strength: float = 2.8) -> Image.Image:
    h = height.astype(np.float32) / 255.0
    dx = np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)
    dy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack(
        [
            np.clip(nx * inv * 0.5 + 0.5, 0, 1),
            np.clip(ny * inv * 0.5 + 0.5, 0, 1),
            np.clip(nz * inv * 0.5 + 0.5, 0, 1),
        ],
        axis=-1,
    )
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def fbm(h: int, w: int, seed: int, octaves: int = 5, scale: float = 8.0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    total = 0.0
    for o in range(octaves):
        gh = max(2, int(scale * (2 ** o)))
        gw = max(2, int(scale * (2 ** o)))
        grid = rng.random((gh + 1, gw + 1), dtype=np.float32)
        grid[-1, :] = grid[0, :]
        grid[:, -1] = grid[:, 0]
        ys = np.linspace(0, gh, h, endpoint=False)
        xs = np.linspace(0, gw, w, endpoint=False)
        y0 = np.floor(ys).astype(np.int32)
        x0 = np.floor(xs).astype(np.int32)
        fy = (ys - y0)[:, None]
        fx = (xs - x0)[None, :]
        fy = fy * fy * (3 - 2 * fy)
        fx = fx * fx * (3 - 2 * fx)
        n00 = grid[y0[:, None], x0[None, :]]
        n10 = grid[y0[:, None], x0[None, :] + 1]
        n01 = grid[y0[:, None] + 1, x0[None, :]]
        n11 = grid[y0[:, None] + 1, x0[None, :] + 1]
        n0 = n00 * (1 - fx) + n10 * fx
        n1 = n01 * (1 - fx) + n11 * fx
        acc += (n0 * (1 - fy) + n1 * fy) * amp
        total += amp
        amp *= 0.52
    return acc / total


def wrapped_dist2(xs, ys, sx, sy, sz):
    dx = np.minimum(np.abs(xs - sx), sz - np.abs(xs - sx))
    dy = np.minimum(np.abs(ys - sy), sz - np.abs(ys - sy))
    return dx * dx + dy * dy


def random_sites(sz: int, count: int, seed: int, min_dist: float):
    py_rng = random.Random(seed)
    sites = []
    tries = 0
    while len(sites) < count and tries < count * 80:
        tries += 1
        x = py_rng.random() * sz
        y = py_rng.random() * sz
        ok = True
        for sx, sy, _shade, _extra in sites:
            dx = min(abs(x - sx), sz - abs(x - sx))
            dy = min(abs(y - sy), sz - abs(y - sy))
            if dx * dx + dy * dy < min_dist * min_dist:
                ok = False
                break
        if ok:
            sites.append((x, y, py_rng.randint(-34, 26), py_rng.random()))
    return sites


def voronoi_from_sites(sz: int, sites):
    ys, xs = np.mgrid[0:sz, 0:sz]
    best = np.full((sz, sz), 1e9, dtype=np.float32)
    second = np.full((sz, sz), 1e9, dtype=np.float32)
    owner = np.zeros((sz, sz), dtype=np.int32)
    for i, (sx, sy, _shade, _extra) in enumerate(sites):
        dist = wrapped_dist2(xs, ys, sx, sy, sz)
        nearer = dist < best
        second = np.where(nearer, best, np.minimum(second, dist))
        owner = np.where(nearer, i, owner)
        best = np.where(nearer, dist, best)
    return sites, owner, best, second


def voronoi_stones(sz: int, cells: int, seed: int, jitter: float = 0.72):
    # Kept for compatibility; polish paving now uses irregular random sites.
    sites = random_sites(sz, cells * cells, seed, sz / (cells * 1.55))
    return voronoi_from_sites(sz, sites)


def make_irregular_flagstone() -> None:
    sz = 1024
    gap = np.array([96, 86, 68], dtype=np.float32)
    albedo = np.zeros((sz, sz, 3), dtype=np.float32)
    albedo[:] = gap
    height = np.full((sz, sz), 62.0, dtype=np.float32)
    rough = np.full((sz, sz), 214.0, dtype=np.float32)
    large = random_sites(sz, 38, 7401, 92)
    small = random_sites(sz, 34, 7411, 48)
    sites = large + small
    sites, owner, best, second = voronoi_from_sites(sz, sites)
    edge_w = 2.2 + fbm(sz, sz, 17, octaves=3, scale=22) * 2.8
    edge = (np.sqrt(second) - np.sqrt(best)) < edge_w
    noise = fbm(sz, sz, 11, octaves=5, scale=10)
    grit = fbm(sz, sz, 18, octaves=4, scale=48)
    wear = fbm(sz, sz, 27, octaves=4, scale=7)
    palette = [
        (132, 124, 108),
        (154, 142, 118),
        (118, 116, 106),
        (146, 132, 110),
        (126, 122, 108),
        (162, 148, 124),
        (110, 112, 104),
        (140, 130, 112),
        (150, 136, 114),
        (122, 118, 102),
    ]
    for i, (_sx, _sy, shade, extra) in enumerate(sites):
        mask = owner == i
        base = np.array(palette[i % len(palette)], dtype=np.float32) + shade * 0.38
        albedo[mask] = base
        height[mask] = 148 + shade * 0.5 + extra * 18
        rough[mask] = 162 + extra * 26
    albedo[edge] = gap * (0.92 + noise[edge][..., None] * 0.12)
    height[edge] = 70
    moss = (noise > 0.68) & edge
    albedo[moss] = np.array([78, 96, 58], dtype=np.float32)
    dirt = (noise < 0.40) & (edge | (wear < 0.42))
    albedo[dirt] = albedo[dirt] * 0.48 + np.array([108, 90, 64], dtype=np.float32) * 0.52
    worn = wear > 0.64
    albedo[worn] = albedo[worn] * 0.88 + np.array([124, 112, 90], dtype=np.float32) * 0.12
    albedo *= (0.90 + wear * 0.16)[..., None]
    albedo += ((noise - 0.5) * 14 + (grit - 0.5) * 12)[..., None]
    Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8), "RGB").save(TEX_DIR / "ground_flagstone_albedo.png")
    height_to_normal(np.clip(height, 0, 255), 3.1).save(TEX_DIR / "ground_flagstone_normal.png")
    Image.fromarray(np.clip(rough, 0, 255).astype(np.uint8), "L").save(TEX_DIR / "ground_flagstone_rough.png")


def make_plaza_slabs() -> None:
    """Worn ice-crack courtyard paving with dirt-filled joints."""
    sz = 1024
    gap = np.array([112, 98, 74], dtype=np.float32)
    albedo = np.zeros((sz, sz, 3), dtype=np.float32)
    albedo[:] = gap
    height = np.full((sz, sz), 60.0, dtype=np.float32)
    rough = np.full((sz, sz), 196.0, dtype=np.float32)
    sites = random_sites(sz, 34, 7402, 96) + random_sites(sz, 28, 7412, 52)
    sites, owner, best, second = voronoi_from_sites(sz, sites)
    edge = (np.sqrt(second) - np.sqrt(best)) < (2.4 + fbm(sz, sz, 23, octaves=3, scale=18) * 2.6)
    noise = fbm(sz, sz, 19, octaves=5, scale=8)
    wear = fbm(sz, sz, 29, octaves=4, scale=12)
    chip = fbm(sz, sz, 39, octaves=3, scale=28)
    grit = fbm(sz, sz, 49, octaves=4, scale=44)
    palette = [
        (168, 152, 124),
        (154, 140, 114),
        (176, 160, 130),
        (146, 134, 110),
        (160, 146, 118),
        (140, 130, 108),
        (172, 156, 126),
        (150, 138, 112),
    ]
    for i, (_sx, _sy, shade, extra) in enumerate(sites):
        mask = owner == i
        col = np.array(palette[i % len(palette)], dtype=np.float32) + shade * 0.32
        albedo[mask] = col
        height[mask] = 158 + shade * 0.4 + extra * 12
        rough[mask] = 154 + extra * 22
    worn = wear > 0.58
    albedo[worn] = albedo[worn] * 0.88 + np.array([136, 122, 96], dtype=np.float32) * 0.12
    cracked = (chip > 0.80) & ~edge
    albedo[cracked] *= 0.86
    height[cracked] -= 10
    albedo[edge] = gap * (0.94 + noise[edge][..., None] * 0.10)
    height[edge] = 72
    path_dirt = wear < 0.38
    albedo[path_dirt] = albedo[path_dirt] * 0.52 + np.array([120, 102, 74], dtype=np.float32) * 0.48
    moss = (noise > 0.70) & edge
    albedo[moss] = np.array([84, 102, 64], dtype=np.float32)
    albedo *= (0.90 + wear * 0.14)[..., None]
    albedo += ((noise - 0.5) * 12 + (grit - 0.5) * 10)[..., None]
    Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8), "RGB").save(TEX_DIR / "ground_plaza_carved_albedo.png")
    height_to_normal(np.clip(height, 0, 255), 2.6).save(TEX_DIR / "ground_plaza_carved_normal.png")
    Image.fromarray(np.clip(rough, 0, 255).astype(np.uint8), "L").save(TEX_DIR / "ground_plaza_carved_rough.png")


def make_packed_dirt() -> None:
    sz = 1024
    n1 = fbm(sz, sz, 502, octaves=5, scale=7)
    n2 = fbm(sz, sz, 777, octaves=5, scale=16)
    n3 = fbm(sz, sz, 909, octaves=4, scale=36)
    n4 = fbm(sz, sz, 414, octaves=3, scale=72)
    fine = fbm(sz, sz, 515, octaves=3, scale=96)
    base = np.zeros((sz, sz, 3), dtype=np.float32)
    base[..., 0] = 128 + n1 * 12 + n2 * 8
    base[..., 1] = 104 + n1 * 9 + n2 * 6
    base[..., 2] = 70 + n1 * 7 + n2 * 5
    grit = (n3 - 0.5) * 14 + (n4 - 0.5) * 10 + (fine - 0.5) * 8
    base += grit[..., None]
    dry = n1 > 0.68
    base[dry] = base[dry] * 0.90 + np.array([154, 130, 90], dtype=np.float32) * 0.10
    damp = n2 < 0.22
    base[damp] *= 0.93
    pebbles = n4 > 0.80
    base[pebbles] += np.array([18, 14, 10], dtype=np.float32)
    tracks = (np.abs(n2 - 0.48) < 0.028) & (n3 > 0.42)
    base[tracks] *= 0.90
    moss = (n2 > 0.84) & (n1 < 0.38)
    base[moss] = base[moss] * 0.82 + np.array([78, 96, 56], dtype=np.float32) * 0.18
    albedo = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
    height = np.clip(96 + n1 * 16 + n3 * 18 + pebbles * 14 + fine * 8, 0, 255)
    rough = np.clip(198 + (1 - n1) * 24, 0, 255).astype(np.uint8)
    albedo.save(TEX_DIR / "ground_dirt_albedo.png")
    height_to_normal(height, 1.8).save(TEX_DIR / "ground_dirt_normal.png")
    Image.fromarray(rough, "L").save(TEX_DIR / "ground_dirt_rough.png")


def make_meadow_grass() -> None:
    sz = 1024
    n1 = fbm(sz, sz, 501, octaves=6, scale=8)
    n2 = fbm(sz, sz, 612, octaves=5, scale=22)
    n3 = fbm(sz, sz, 713, octaves=4, scale=48)
    blades = fbm(sz, sz, 814, octaves=3, scale=80)
    clumps = fbm(sz, sz, 824, octaves=4, scale=14)
    base = np.zeros((sz, sz, 3), dtype=np.float32)
    base[..., 0] = 62 + n1 * 22 + n2 * 10 + clumps * 8
    base[..., 1] = 98 + n1 * 28 + n2 * 12 + clumps * 10
    base[..., 2] = 42 + n1 * 12 + n2 * 7
    dry = n3 > 0.64
    base[dry] = base[dry] * 0.58 + np.array([128, 116, 68], dtype=np.float32) * 0.42
    dirt = n2 < 0.28
    base[dirt] = base[dirt] * 0.62 + np.array([114, 96, 64], dtype=np.float32) * 0.38
    lush = n1 > 0.68
    base[lush] = base[lush] * 0.74 + np.array([48, 122, 46], dtype=np.float32) * 0.26
    base[..., 1] += (blades - 0.5) * 26
    base[..., 0] += (blades - 0.5) * 10
    base[..., 2] += (blades - 0.5) * 6
    albedo = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
    height = np.clip(100 + n1 * 28 + n3 * 18 + blades * 22, 0, 255)
    rough = np.clip(208 + (1 - n1) * 22, 0, 255).astype(np.uint8)
    albedo.save(TEX_DIR / "ground_grass_albedo.png")
    height_to_normal(height, 1.9).save(TEX_DIR / "ground_grass_normal.png")
    Image.fromarray(rough, "L").save(TEX_DIR / "ground_grass_rough.png")


def make_weathered_plaster() -> None:
    sz = 1024
    n1 = fbm(sz, sz, 401, octaves=5, scale=5)
    n2 = fbm(sz, sz, 411, octaves=5, scale=14)
    n3 = fbm(sz, sz, 421, octaves=4, scale=32)
    crack = fbm(sz, sz, 431, octaves=4, scale=20)
    streak = fbm(sz, sz, 441, octaves=3, scale=9)
    base = np.zeros((sz, sz, 3), dtype=np.float32)
    base[..., 0] = 198 + n1 * 16 - n2 * 12
    base[..., 1] = 180 + n1 * 13 - n2 * 10
    base[..., 2] = 150 + n1 * 10 - n2 * 8
    stain = n2 > 0.62
    base[stain] = base[stain] * 0.82 + np.array([158, 138, 108], dtype=np.float32) * 0.18
    flake = n3 > 0.72
    base[flake] = base[flake] * 0.78 + np.array([148, 128, 102], dtype=np.float32) * 0.22
    hair = crack > 0.78
    base[hair] *= 0.80
    damp = np.linspace(0.0, 1.0, sz)[:, None]
    base *= (1.0 - damp * 0.16)
    rain = (streak > 0.70) & (damp > 0.35)
    base[rain] *= 0.90
    soot = n1 < 0.20
    base[soot] *= 0.88
    wash = n2 < 0.24
    base[wash] = base[wash] * 0.92 + np.array([176, 162, 136], dtype=np.float32) * 0.08
    albedo = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
    height = np.clip(128 + n1 * 22 + n3 * 14 - hair * 22 - flake * 8, 0, 255)
    rough = np.clip(190 + n2 * 40, 0, 255).astype(np.uint8)
    albedo.save(TEX_DIR / "wall_plaster_albedo.png")
    height_to_normal(height, 2.4).save(TEX_DIR / "wall_plaster_normal.png")
    Image.fromarray(rough, "L").save(TEX_DIR / "wall_plaster_rough.png")


def make_varied_roof(name: str, base_rgb, hi_rgb, seed: int, moss: bool) -> None:
    sz = 1024
    rng = random.Random(seed)
    albedo = Image.new("RGB", (sz, sz), tuple(max(0, v - 28) for v in base_rgb))
    height = Image.new("L", (sz, sz), 70)
    rough = Image.new("L", (sz, sz), 168)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rd = ImageDraw.Draw(rough)
    cols = 14
    rows = 16
    cw = sz / cols
    rh = sz / rows
    for r in range(rows + 1):
        y_off = rng.randint(-3, 3)
        row_shift = (r % 2) * int(cw * 0.5) + rng.randint(-6, 6)
        row_h = rh + rng.randint(-4, 5)
        for c in range(cols + 2):
            tile_w = cw + rng.randint(-8, 6)
            x0 = int(c * cw) - row_shift
            x1 = int(x0 + tile_w)
            y0 = int(r * rh) + y_off
            y1 = int(y0 + row_h + 8)
            jitter = rng.randint(-28, 22)
            col = tuple(max(0, min(255, base_rgb[i] + jitter)) for i in range(3))
            broken = rng.random() < 0.05
            for x in range(max(0, x0), min(sz, x1)):
                u = (x - x0) / max(1, (x1 - x0 - 1))
                wave = math.sin(max(0.0, min(1.0, u)) * math.pi)
                shade = 0.62 + 0.48 * wave
                if broken:
                    shade *= 0.74
                px_col = tuple(
                    max(0, min(255, int(col[i] * shade + (hi_rgb[i] - base_rgb[i]) * wave * 0.32)))
                    for i in range(3)
                )
                yy0 = max(0, y0)
                yy1 = min(sz - 1, y1)
                if yy1 >= yy0:
                    ad.line([(x, yy0), (x, yy1)], fill=px_col)
                    hd.line([(x, yy0), (x, yy1)], fill=int(58 + wave * 150))
            xa, xb = sorted((max(0, x0), min(sz - 1, x1)))
            ya, yb = sorted((max(0, min(sz - 1, y1 - 6)), min(sz - 1, y1)))
            if xb > xa and yb > ya:
                ad.rectangle([xa, ya, xb, yb], fill=tuple(max(0, v - 38) for v in col))
                hd.rectangle([xa, ya, xb, yb], fill=26)
                rd.rectangle([xa, ya, xb, yb], fill=210)
            if moss and rng.random() < 0.22:
                xa, xb = sorted((max(0, x0), min(sz - 1, x1)))
                if xb - xa > 10 and 4 < y1 < sz - 4:
                    left = max(4, xa + 3)
                    right = min(sz - 5, xb - 3)
                    if right > left:
                        mx = rng.randint(left, right)
                        my = min(sz - 5, max(4, y1 - rng.randint(3, 10)))
                        ad.ellipse([mx - 6, my - 3, mx + 6, my + 3], fill=(70, 94, 56))
    noise = fbm(sz, sz, seed + 3, octaves=3, scale=20)
    arr = np.array(albedo).astype(np.int16)
    arr += ((noise - 0.5) * 14).astype(np.int16)[..., None]
    albedo = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(np.array(height), 3.2).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_interior_wood() -> None:
    sz = 1024
    rng = random.Random(303)
    albedo = Image.new("RGB", (sz, sz), (112, 78, 48))
    height = Image.new("L", (sz, sz), 128)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    plank_h = 72
    for i, y in enumerate(range(0, sz, plank_h)):
        shade = rng.randint(-14, 16)
        col = (156 + shade, 118 + shade, 78 + shade // 2)
        ad.rectangle([0, y, sz, y + plank_h - 1], fill=col)
        hd.rectangle([0, y, sz, y + plank_h - 1], fill=132 + shade)
        ad.rectangle([0, y, sz, y + 3], fill=(96, 68, 42))
        hd.rectangle([0, y, sz, y + 3], fill=42)
        seam = rng.randint(180, 820)
        ad.rectangle([seam, y, seam + 3, y + plank_h], fill=(102, 72, 44))
        for _ in range(22):
            yy = y + rng.randint(8, plank_h - 8)
            ad.line([(0, yy), (sz, yy + rng.randint(-1, 1))], fill=tuple(max(0, v - rng.randint(4, 16)) for v in col))
    noise = fbm(sz, sz, 313, octaves=4, scale=12)
    arr = np.array(albedo).astype(np.int16)
    arr += ((noise - 0.5) * 16).astype(np.int16)[..., None]
    albedo = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    albedo.save(TEX_DIR / "ground_wood_interior_albedo.png")
    height_to_normal(np.array(height), 2.3).save(TEX_DIR / "ground_wood_interior_normal.png")
    Image.new("L", (sz, sz), 176).save(TEX_DIR / "ground_wood_interior_rough.png")


def make_grass_card() -> None:
    sz = 256
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(88)
    for _ in range(160):
        x = rng.randint(12, sz - 12)
        h = rng.randint(70, 210)
        lean = rng.randint(-34, 34)
        g = rng.randint(100, 156)
        col = (rng.randint(70, 118), g, rng.randint(42, 74), 255)
        d.line([(x, sz - 4), (x + lean, sz - h)], fill=col, width=rng.randint(2, 5))
        d.polygon(
            [
                (x + lean - 4, sz - h + 8),
                (x + lean, sz - h - 6),
                (x + lean + 5, sz - h + 9),
            ],
            fill=col,
        )
    img = img.filter(ImageFilter.SMOOTH)
    img.save(TEX_DIR / "leaf_grass.png")


def make_banner_cloth() -> None:
    sz = 256
    img = Image.new("RGB", (sz, sz), (148, 36, 32))
    d = ImageDraw.Draw(img)
    for y in range(sz):
        shade = int(12 * math.sin(y * 0.08))
        d.line([(0, y), (sz, y)], fill=(148 + shade, 36 + shade // 2, 32))
    d.rectangle([18, 18, sz - 18, sz - 18], outline=(214, 176, 92), width=6)
    d.rectangle([36, 70, sz - 36, 96], fill=(214, 176, 92))
    img.save(TEX_DIR / "cloth_banner.png")


def make_moss_patch() -> None:
    sz = 256
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    px = img.load()
    n = fbm(sz, sz, 77, octaves=4, scale=6)
    for y in range(sz):
        for x in range(sz):
            dx = (x - sz * 0.5) / (sz * 0.46)
            dy = (y - sz * 0.5) / (sz * 0.42)
            fall = 1.0 - (dx * dx + dy * dy)
            a = max(0.0, min(1.0, fall * 1.4)) * (0.35 + n[y, x] * 0.65)
            if a < 0.18:
                continue
            g = int(62 + n[y, x] * 40)
            px[x, y] = (48, g, 40, int(a * 210))
    img.save(TEX_DIR / "moss_patch.png")


def main() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    make_irregular_flagstone()
    make_plaza_slabs()
    make_packed_dirt()
    make_meadow_grass()
    make_weathered_plaster()
    make_varied_roof("roof_slate", (52, 60, 68), (112, 124, 136), 101, moss=True)
    make_varied_roof("roof_jade", (38, 104, 94), (102, 176, 158), 102, moss=False)
    make_varied_roof("roof_gold", (168, 116, 38), (236, 190, 88), 103, moss=False)
    make_interior_wood()
    make_grass_card()
    make_banner_cloth()
    make_moss_patch()
    print(f"Wrote polished textures to {TEX_DIR}")


if __name__ == "__main__":
    main()
