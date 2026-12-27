#!/usr/bin/env python3
"""
generate_pbr_textures.py
Generates tileable procedural PBR texture sets (albedo + normal + roughness)
and oriental xianxia HUD icons/portraits using Pillow (zero external assets).
"""
from __future__ import annotations

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
TEX_DIR = ROOT / "assets_3d" / "textures"
UI_DIR = ROOT / "assets_3d" / "ui"


def height_to_normal(height_img: Image.Image, strength: float = 2.6) -> Image.Image:
    w, h = height_img.size
    hp = height_img.load()
    nimg = Image.new("RGB", (w, h))
    np = nimg.load()
    for y in range(h):
        ym = (y - 1) % h
        yp = (y + 1) % h
        for x in range(w):
            xm = (x - 1) % w
            xp = (x + 1) % w
            dx = (hp[xp, y] - hp[xm, y]) / 255.0 * strength
            dy = (hp[x, yp] - hp[x, ym]) / 255.0 * strength
            dz = 1.0
            inv = 1.0 / math.sqrt(dx * dx + dy * dy + dz * dz)
            nx = int((dx * inv * 0.5 + 0.5) * 255)
            ny = int((dy * inv * 0.5 + 0.5) * 255)
            nz = int((dz * inv * 0.5 + 0.5) * 255)
            np[x, y] = (max(0, min(255, nx)), max(0, min(255, ny)), max(0, min(255, nz)))
    return nimg


def add_grain(img: Image.Image, amp: int, seed: int) -> None:
    rng = random.Random(seed)
    w, h = img.size
    px = img.load()
    for y in range(0, h):
        for x in range(0, w):
            d = rng.randint(-amp, amp)
            r, g, b = px[x, y]
            px[x, y] = (max(0, min(255, r + d)), max(0, min(255, g + d)), max(0, min(255, b + d)))


def make_roof_tiles(name: str, base_rgb: tuple[int, int, int], hi_rgb: tuple[int, int, int], seed: int, moss: bool = True) -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), base_rgb)
    height = Image.new("L", (sz, sz), 110)
    rough = Image.new("L", (sz, sz), 150)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rd = ImageDraw.Draw(rough)
    rng = random.Random(seed)

    cols = 16
    rows = 12
    cw = sz / cols
    rh = sz / rows
    for r in range(rows):
        for c in range(cols):
            x0 = int(c * cw)
            x1 = int((c + 1) * cw)
            y0 = int(r * rh)
            y1 = int((r + 1) * rh)
            jitter = rng.randint(-12, 12)
            col = tuple(max(0, min(255, base_rgb[i] + jitter)) for i in range(3))
            # Cylinder rib shading
            for x in range(x0, x1):
                u = (x - x0) / max(1, (x1 - x0 - 1))
                wave = math.sin(u * math.pi)
                shade = 0.68 + 0.48 * wave
                px_col = tuple(max(0, min(255, int(col[i] * shade + (hi_rgb[i] - base_rgb[i]) * wave * 0.35))) for i in range(3))
                ad.line([(x, y0), (x, y1)], fill=px_col)
                hval = int(70 + wave * 150)
                hd.line([(x, y0), (x, y1)], fill=hval)
            # Horizontal overlap shadow lip
            ad.rectangle([x0, y1 - 5, x1, y1], fill=tuple(max(0, v - 38) for v in col))
            hd.rectangle([x0, y1 - 4, x1, y1], fill=35)
            rd.rectangle([x0, y1 - 4, x1, y1], fill=215)
            if moss and rng.random() < 0.16:
                mx = rng.randint(x0 + 2, max(x0 + 3, x1 - 4))
                my = y1 - rng.randint(3, 12)
                ad.ellipse([mx - 5, my - 3, mx + 5, my + 3], fill=(84, 108, 66))
                rd.ellipse([mx - 5, my - 3, mx + 5, my + 3], fill=235)

    add_grain(albedo, 6, seed + 1)
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(height, 3.2).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_thatch() -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), (146, 118, 72))
    height = Image.new("L", (sz, sz), 115)
    rough = Image.new("L", (sz, sz), 225)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rng = random.Random(301)
    for _ in range(3200):
        x = rng.randint(0, sz - 1)
        y = rng.randint(0, sz - 1)
        length = rng.randint(14, 44)
        dx = rng.randint(-4, 4)
        d = rng.randint(-28, 28)
        col = (max(0, min(255, 146 + d)), max(0, min(255, 118 + d)), max(0, min(255, 72 + d // 2)))
        ad.line([(x, y), (x + dx, y + length)], fill=col, width=rng.randint(1, 2))
        hd.line([(x, y), (x + dx, y + length)], fill=max(30, min(240, 128 + d * 2)), width=1)
    for row in range(0, sz, 64):
        ad.rectangle([0, row, sz, row + 8], fill=(92, 72, 42))
        hd.rectangle([0, row, sz, row + 8], fill=55)
    albedo.save(TEX_DIR / "roof_thatch_albedo.png")
    height_to_normal(height, 2.8).save(TEX_DIR / "roof_thatch_normal.png")
    rough.save(TEX_DIR / "roof_thatch_rough.png")


def make_brick_wall(name: str, brick_rgb: tuple[int, int, int], mortar_rgb: tuple[int, int, int], seed: int) -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), mortar_rgb)
    height = Image.new("L", (sz, sz), 45)
    rough = Image.new("L", (sz, sz), 230)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rd = ImageDraw.Draw(rough)
    rng = random.Random(seed)
    rows = 16
    cols = 8
    rh = sz // rows
    cw = sz // cols
    for r in range(rows):
        off = (cw // 2) if r % 2 else 0
        for c in range(-1, cols + 1):
            x0 = c * cw + off + 3
            y0 = r * rh + 3
            x1 = (c + 1) * cw + off - 3
            y1 = (r + 1) * rh - 3
            j = rng.randint(-16, 16)
            col = tuple(max(0, min(255, brick_rgb[i] + j)) for i in range(3))
            ad.rectangle([x0, y0, x1, y1], fill=col)
            hd.rectangle([x0, y0, x1, y1], fill=max(120, min(230, 175 + j)))
            rd.rectangle([x0, y0, x1, y1], fill=max(165, min(235, 198 - j)))
            # Weathering speckles
            if rng.random() < 0.22 and x1 > 0 and x0 < sz - 1:
                sx = rng.randint(max(0, x0), min(sz - 1, x1))
                sy = rng.randint(max(0, y0), min(sz - 1, y1))
                ad.ellipse([sx - 8, sy - 4, sx + 8, sy + 4], fill=tuple(max(0, v - 18) for v in col))
    add_grain(albedo, 8, seed + 2)
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(height, 3.0).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_plaster() -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), (218, 206, 184))
    height = Image.new("L", (sz, sz), 140)
    rough = Image.new("L", (sz, sz), 215)
    ad = ImageDraw.Draw(albedo)
    rng = random.Random(401)
    for _ in range(180):
        x, y = rng.randint(0, sz), rng.randint(0, sz)
        rx, ry = rng.randint(20, 90), rng.randint(14, 70)
        d = rng.randint(-14, 10)
        ad.ellipse([x - rx, y - ry, x + rx, y + ry], fill=(216 + d, 204 + d, 180 + d))
    # Subtle lower damp gradient (repeats lightly)
    albedo = albedo.filter(ImageFilter.GaussianBlur(radius=4))
    add_grain(albedo, 6, 402)
    albedo.save(TEX_DIR / "wall_plaster_albedo.png")
    height_to_normal(height, 1.4).save(TEX_DIR / "wall_plaster_normal.png")
    rough.save(TEX_DIR / "wall_plaster_rough.png")


def make_wood(name: str, base_rgb: tuple[int, int, int], seed: int, rough_base: int = 165) -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), base_rgb)
    height = Image.new("L", (sz, sz), 128)
    rough = Image.new("L", (sz, sz), rough_base)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rng = random.Random(seed)
    for y in range(sz):
        wave = math.sin(y * 0.08 + math.sin(y * 0.021) * 2.0)
        d = int(wave * 10) + rng.randint(-5, 5)
        col = tuple(max(0, min(255, base_rgb[i] + d)) for i in range(3))
        ad.line([(0, y), (sz, y)], fill=col)
        hd.line([(0, y), (sz, y)], fill=max(40, min(220, 128 + d * 2)))
    for seam in range(0, sz, 64):
        ad.rectangle([0, seam, sz, seam + 2], fill=tuple(max(0, v - 40) for v in base_rgb))
        hd.rectangle([0, seam, sz, seam + 2], fill=40)
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(height, 2.0).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_flagstone(name: str, stone_rgb: tuple[int, int, int], gap_rgb: tuple[int, int, int], seed: int, ornate: bool = False) -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), gap_rgb)
    height = Image.new("L", (sz, sz), 30)
    rough = Image.new("L", (sz, sz), 210)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rd = ImageDraw.Draw(rough)
    rng = random.Random(seed)
    rows, cols = (4, 4) if ornate else (8, 8)
    rh, cw = sz // rows, sz // cols
    for r in range(rows):
        off = 0 if ornate else ((cw // 2) if r % 2 else 0)
        for c in range(-1, cols + 1):
            x0, y0 = c * cw + off + 4, r * rh + 4
            x1, y1 = (c + 1) * cw + off - 4, (r + 1) * rh - 4
            j = rng.randint(-12, 12)
            col = tuple(max(0, min(255, stone_rgb[i] + j)) for i in range(3))
            ad.rounded_rectangle([x0, y0, x1, y1], radius=8 if ornate else 10, fill=col)
            hd.rounded_rectangle([x0, y0, x1, y1], radius=8 if ornate else 10, fill=max(130, min(235, 190 + j)))
            rd.rounded_rectangle([x0, y0, x1, y1], radius=8 if ornate else 10, fill=175 if ornate else 195)
            if ornate:
                pad = 16
                c2 = tuple(max(0, v - 22) for v in col)
                ad.rectangle([x0 + pad, y0 + pad, x1 - pad, y1 - pad], outline=c2, width=3)
                ad.ellipse([x0 + 36, y0 + 36, x1 - 36, y1 - 36], outline=c2, width=2)
    add_grain(albedo, 9, seed + 5)
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(height, 3.0).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_organic_ground(name: str, base_rgb: tuple[int, int, int], flecks: list[tuple[int, int, int]], seed: int) -> None:
    sz = 512
    albedo = Image.new("RGB", (sz, sz), base_rgb)
    height = Image.new("L", (sz, sz), 120)
    rough = Image.new("L", (sz, sz), 228)
    ad = ImageDraw.Draw(albedo)
    hd = ImageDraw.Draw(height)
    rng = random.Random(seed)
    for _ in range(420):
        x, y = rng.randint(0, sz), rng.randint(0, sz)
        rad = rng.randint(8, 36)
        c = rng.choice(flecks)
        ad.ellipse([x - rad, y - rad, x + rad, y + rad], fill=c)
        hd.ellipse([x - rad, y - rad, x + rad, y + rad], fill=rng.randint(85, 165))
    albedo = albedo.filter(ImageFilter.GaussianBlur(radius=3))
    ad = ImageDraw.Draw(albedo)
    # Fine blades/pebbles
    for _ in range(1800):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        c = rng.choice(flecks)
        ad.ellipse([x - 2, y - 2, x + 2, y + 2], fill=tuple(max(0, min(255, v + rng.randint(-12, 16))) for v in c))
    add_grain(albedo, 7, seed + 9)
    albedo.save(TEX_DIR / f"{name}_albedo.png")
    height_to_normal(height, 1.8).save(TEX_DIR / f"{name}_normal.png")
    rough.save(TEX_DIR / f"{name}_rough.png")


def make_ui_portrait() -> None:
    UI_DIR.mkdir(parents=True, exist_ok=True)
    # Stylized ink-wash portrait emblem for 卓文 (original procedural art)
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([4, 4, 124, 124], fill=(28, 34, 42, 255), outline=(212, 178, 108, 255), width=4)
    # Background misty mountain
    d.polygon([(14, 96), (48, 52), (76, 78), (98, 46), (118, 96)], fill=(46, 62, 74, 255))
    # Shoulders & robes
    d.polygon([(20, 118), (44, 78), (84, 78), (108, 118)], fill=(62, 112, 146, 255), outline=(22, 30, 38, 255))
    d.polygon([(52, 78), (64, 98), (76, 78)], fill=(232, 224, 206, 255))
    # Face
    d.ellipse([44, 34, 84, 78], fill=(238, 208, 180, 255), outline=(92, 68, 52, 255))
    # Hair & gold jade crown
    d.arc([38, 24, 90, 74], 180, 360, fill=(24, 24, 28, 255), width=14)
    d.rectangle([50, 16, 78, 30], fill=(24, 24, 28, 255))
    d.rectangle([48, 22, 80, 27], fill=(216, 182, 98, 255))
    # Flowing side strands
    d.line([(44, 46), (38, 86)], fill=(24, 24, 28, 255), width=5)
    d.line([(84, 46), (90, 86)], fill=(24, 24, 28, 255), width=5)
    # Eyes & brow
    d.line([(50, 50), (60, 48)], fill=(30, 24, 22, 255), width=2)
    d.line([(68, 48), (78, 50)], fill=(30, 24, 22, 255), width=2)
    d.ellipse([52, 53, 58, 58], fill=(24, 22, 24, 255))
    d.ellipse([70, 53, 76, 58], fill=(24, 22, 24, 255))
    d.line([(59, 68), (69, 68)], fill=(158, 98, 84, 255), width=2)
    img.save(UI_DIR / "portrait_zhuowen.png")


def main() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    make_roof_tiles("roof_slate", (58, 66, 74), (104, 118, 130), 101, moss=True)
    make_roof_tiles("roof_jade", (42, 108, 98), (94, 168, 152), 102, moss=False)
    make_roof_tiles("roof_gold", (174, 122, 42), (232, 186, 86), 103, moss=False)
    make_thatch()
    make_brick_wall("wall_bluebrick", (134, 134, 128), (82, 80, 74), 201)
    make_brick_wall("wall_stone", (156, 148, 134), (96, 88, 78), 202)
    make_plaster()
    make_wood("wood_dark", (86, 56, 36), 301, rough_base=185)
    make_wood("wood_vermilion", (148, 42, 34), 302, rough_base=115)
    make_wood("ground_wood_interior", (118, 82, 52), 303, rough_base=175)
    make_flagstone("ground_flagstone", (156, 150, 138), (92, 104, 72), 401, ornate=False)
    make_flagstone("ground_plaza_carved", (196, 184, 158), (132, 122, 102), 402, ornate=True)
    make_organic_ground("ground_grass", (96, 122, 74), [(78, 104, 58), (114, 138, 82), (88, 114, 68), (168, 148, 108)], 501)
    make_organic_ground("ground_dirt", (154, 126, 88), [(136, 108, 74), (168, 142, 98), (122, 98, 68), (146, 122, 88)], 502)
    make_wood("bark_tree", (84, 62, 44), 601, rough_base=225)
    make_ui_portrait()
    print(f"Generated PBR textures in {TEX_DIR} and UI portraits in {UI_DIR}")


if __name__ == "__main__":
    main()
