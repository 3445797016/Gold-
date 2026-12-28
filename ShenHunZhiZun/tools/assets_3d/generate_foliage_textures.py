#!/usr/bin/env python3
"""
generate_foliage_textures.py
Generates detailed hand-crafted botanical RGBA foliage card textures
(pine needle fans, 5-petal peach blossoms, bamboo leaf sprays, wild shrubs)
so 3D trees have crisp organic silhouettes instead of spheres or cones.
"""
from __future__ import annotations

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
TEX_DIR = ROOT / "assets_3d" / "textures"
TEX_DIR.mkdir(parents=True, exist_ok=True)


def make_pine_fan() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(701)

    # Central woody twig branching into 5 sub-twigs
    d.line([(256, 480), (256, 220)], fill=(78, 54, 34, 255), width=9)
    branches = [(256, 360, 115, 250), (256, 350, 395, 245), (256, 270, 130, 140), (256, 265, 385, 135), (256, 230, 256, 75)]
    for x0, y0, x1, y1 in branches:
        d.line([(x0, y0), (x1, y1)], fill=(86, 60, 38, 255), width=6)
        # Radiating pine needle clusters along each twig
        for t in (0.35, 0.65, 0.92, 1.0):
            cx = x0 + (x1 - x0) * t
            cy = y0 + (y1 - y0) * t
            for _ in range(34):
                ang = rng.uniform(-math.pi, math.pi)
                length = rng.uniform(34, 74)
                nx = cx + math.cos(ang) * length
                ny = cy + math.sin(ang) * length * 0.78
                shade = rng.randint(-16, 22)
                col = (
                    max(0, min(255, 34 + shade)),
                    max(0, min(255, 76 + shade)),
                    max(0, min(255, 42 + shade // 2)),
                    255,
                )
                d.line([(cx, cy), (nx, ny)], fill=col, width=rng.randint(2, 4))
    img.save(TEX_DIR / "leaf_pine.png")


def make_peach_blossom_cluster() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(702)

    # Slender dark branches
    d.line([(256, 490), (240, 240), (140, 120)], fill=(74, 48, 34, 255), width=7)
    d.line([(245, 310), (380, 180)], fill=(74, 48, 34, 255), width=6)
    d.line([(245, 260), (285, 95)], fill=(74, 48, 34, 255), width=5)

    # Small green leaves tucked behind blossoms
    for _ in range(28):
        cx = rng.randint(95, 420)
        cy = rng.randint(80, 390)
        if math.hypot(cx - 256, cy - 230) > 195:
            continue
        ang = rng.uniform(0, math.tau)
        lx, ly = cx + math.cos(ang) * 28, cy + math.sin(ang) * 28
        d.line([(cx, cy), (lx, ly)], fill=(68, 114, 58, 255), width=11)

    # Multi-layered 5-petal peach flowers
    for _ in range(44):
        cx = rng.randint(85, 425)
        cy = rng.randint(70, 395)
        if math.hypot(cx - 256, cy - 235) > 200:
            continue
        rad = rng.uniform(15, 28)
        base_r = rng.randint(226, 252)
        base_g = rng.randint(132, 186)
        base_b = rng.randint(158, 202)
        rot = rng.uniform(0, math.tau)
        for p in range(5):
            pa = rot + p * (math.tau / 5.0)
            px = cx + math.cos(pa) * rad * 0.62
            py = cy + math.sin(pa) * rad * 0.62
            pr = rad * 0.56
            d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(base_r, base_g, base_b, 255))
        # Deep pink stamen center
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(198, 72, 98, 255))
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(246, 214, 112, 255))
    img.save(TEX_DIR / "leaf_peach.png")


def make_bamboo_spray() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(703)
    d.line([(256, 480), (256, 110)], fill=(68, 108, 48, 255), width=5)
    for _ in range(46):
        by = rng.randint(95, 420)
        bx = 256 + rng.randint(-120, 120)
        ang = rng.uniform(-2.6, -0.5) if bx < 256 else rng.uniform(-2.6, -0.5)
        length = rng.uniform(68, 124)
        ex = bx + math.cos(ang) * length * (1 if rng.random() > 0.5 else -1)
        ey = by + math.sin(ang) * length * 0.5 + rng.uniform(12, 34)
        mx, my = (bx + ex) * 0.5, (by + ey) * 0.5 - 6
        px, py = -(ey - by) * 0.11, (ex - bx) * 0.11
        shade = rng.randint(-18, 20)
        col = (max(0, min(255, 62 + shade)), max(0, min(255, 118 + shade)), max(0, min(255, 48 + shade // 2)), 255)
        d.polygon([(bx, by), (mx + px, my + py), (ex, ey), (mx - px, my - py)], fill=col)
    img.save(TEX_DIR / "leaf_bamboo.png")


def make_shrub_cluster() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(704)
    for _ in range(120):
        cx = rng.randint(80, 430)
        cy = rng.randint(140, 460)
        if math.hypot((cx - 256) * 0.85, (cy - 320) * 1.1) > 175:
            continue
        rx, ry = rng.randint(14, 30), rng.randint(9, 20)
        sh = rng.randint(-20, 22)
        col = (max(0, min(255, 52 + sh)), max(0, min(255, 94 + sh)), max(0, min(255, 44 + sh // 2)), 255)
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)
    # Occasional tiny wildflower buds
    for _ in range(14):
        cx, cy = rng.randint(130, 380), rng.randint(190, 410)
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(242, 224, 152, 255))
    img.save(TEX_DIR / "leaf_shrub.png")


def main() -> None:
    make_pine_fan()
    make_peach_blossom_cluster()
    make_bamboo_spray()
    make_shrub_cluster()
    print(f"Generated alpha-masked botanical foliage cards in {TEX_DIR}")


if __name__ == "__main__":
    main()
