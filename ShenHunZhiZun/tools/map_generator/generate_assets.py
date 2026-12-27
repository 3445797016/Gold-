#!/usr/bin/env python3
"""
generate_assets.py
Generates 100% original procedural 2.5D isometric tileset, buildings, vegetation,
characters, and effect PNG assets for ShenHunZhiZun (Godot 4.3).
Zero third-party or unlicensed imagery.
"""
from __future__ import annotations

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"


def ensure_dirs() -> None:
    for sub in ["tilesets", "terrain", "buildings", "characters", "vegetation", "effects"]:
        (ASSETS / sub).mkdir(parents=True, exist_ok=True)


def draw_iso_diamond(
    draw: ImageDraw.ImageDraw,
    ox: int,
    oy: int,
    tw: int,
    th: int,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int],
    depth: int = 12,
    side_l: tuple[int, int, int, int] | None = None,
    side_r: tuple[int, int, int, int] | None = None,
) -> None:
    cx = ox + tw // 2
    cy = oy + th // 2
    top = (cx, oy)
    right = (ox + tw - 1, cy)
    bottom = (cx, oy + th - 1)
    left = (ox, cy)

    if depth > 0:
        sl = side_l or (max(0, fill[0] - 42), max(0, fill[1] - 40), max(0, fill[2] - 35), 255)
        sr = side_r or (max(0, fill[0] - 64), max(0, fill[1] - 60), max(0, fill[2] - 54), 255)
        draw.polygon([left, bottom, (bottom[0], bottom[1] + depth), (left[0], left[1] + depth)], fill=sl)
        draw.polygon([bottom, right, (right[0], right[1] + depth), (bottom[0], bottom[1] + depth)], fill=sr)

    draw.polygon([top, right, bottom, left], fill=fill, outline=outline)


def speckle_diamond(
    img: Image.Image,
    ox: int,
    oy: int,
    tw: int,
    th: int,
    base: tuple[int, int, int],
    amp: int,
    rng: random.Random,
    dots: int = 75,
) -> None:
    px = img.load()
    cx, cy = tw / 2.0, th / 2.0
    for _ in range(dots):
        x = rng.randint(1, tw - 2)
        y = rng.randint(1, th - 2)
        if abs(x - cx) / cx + abs(y - cy) / cy < 0.92:
            d = rng.randint(-amp, amp)
            r = max(0, min(255, base[0] + d))
            g = max(0, min(255, base[1] + d))
            b = max(0, min(255, base[2] + d))
            px[ox + x, oy + y] = (r, g, b, 255)


def make_tileset_atlas() -> None:
    """
    Creates 128x80 cell atlas (64px diamond + 16px slab thickness) with 4 columns x 3 rows = 12 terrain types:
      0: grass (草地)          1: dirt (黄土)           2: flagstone (青石路)    3: jade_court (内院玉石)
      4: outer_earth (外院夯土) 5: wood_floor (室内木板) 6: dungeon_stone (黑牢石) 7: mountain_rock (山地岩层)
      8: wasteland (荒地沙土)   9: pool_water (化龙池水) 10: plaza_stone (神石广场) 11: ritual_tile (演武青砖)
    """
    tw, th_full, diamond_h = 128, 80, 64
    cols, rows = 4, 3
    img = Image.new("RGBA", (tw * cols, th_full * rows), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(2026)

    defs = [
        ("grass",         (106, 134, 86, 255),  (82, 108, 66, 255), 14),
        ("dirt",          (168, 144, 104, 255), (138, 114, 78, 255), 14),
        ("flagstone",     (154, 152, 142, 255), (112, 108, 98, 255), 10),
        ("jade_court",    (194, 200, 186, 255), (138, 152, 136, 255), 10),
        ("outer_earth",   (152, 134, 108, 255), (120, 102, 78, 255), 14),
        ("wood_floor",    (138, 98, 64, 255),   (92, 62, 38, 255), 12),
        ("dungeon_stone", (78, 76, 82, 255),    (46, 44, 52, 255), 12),
        ("mountain_rock", (118, 112, 102, 255), (84, 78, 70, 255), 18),
        ("wasteland",     (166, 138, 96, 255),  (128, 102, 68, 255), 16),
        ("pool_water",    (72, 142, 156, 255),  (48, 106, 122, 255), 10),
        ("plaza_stone",   (182, 174, 154, 255), (136, 124, 104, 255), 10),
        ("ritual_tile",   (132, 126, 118, 255), (92, 86, 78, 255), 10),
    ]

    for idx, (name, fill, outline, amp) in enumerate(defs):
        col = idx % cols
        row = idx // cols
        ox, oy = col * tw, row * th_full
        draw_iso_diamond(draw, ox, oy, tw, diamond_h, fill, outline, depth=14)
        speckle_diamond(img, ox, oy, tw, diamond_h, fill[:3], amp, rng, dots=90)
        # Subtle stone seams for architectural tiles
        if name in ("flagstone", "jade_court", "plaza_stone", "ritual_tile", "dungeon_stone"):
            cx, cy = ox + tw // 2, oy + diamond_h // 2
            seam = (outline[0], outline[1], outline[2], 140)
            draw.line([(cx - 32, cy - 16), (cx + 32, cy + 16)], fill=seam, width=1)
            draw.line([(cx - 32, cy + 16), (cx + 32, cy - 16)], fill=seam, width=1)
        elif name == "wood_floor":
            cx, cy = ox + tw // 2, oy + diamond_h // 2
            seam = (80, 52, 30, 150)
            for off in (-18, 0, 18):
                draw.line([(cx - 30 + off // 2, cy + 15 - off // 4), (cx + 30 + off // 2, cy - 15 - off // 4)], fill=seam, width=1)
        elif name == "pool_water":
            cx, cy = ox + tw // 2, oy + diamond_h // 2
            draw.arc([cx - 28, cy - 10, cx + 28, cy + 10], 10, 170, fill=(166, 224, 232, 180), width=2)
            draw.arc([cx - 14, cy - 16, cx + 14, cy - 2], 190, 350, fill=(210, 245, 250, 170), width=1)

    img.save(ASSETS / "tilesets" / "shenhun_iso_tileset.png")


def draw_iso_building(
    filename: str,
    w: int,
    h: int,
    wall_color: tuple[int, int, int],
    roof_color: tuple[int, int, int],
    trim_color: tuple[int, int, int],
    stories: int = 1,
    ornate: bool = False,
    ruined: bool = False,
) -> None:
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx = w // 2
    base_y = h - 22
    rx = int(w * 0.36)
    ry = int(rx * 0.5)
    wall_h = 34 + (stories - 1) * 28

    # Soft ground shadow
    d.polygon([
        (cx - rx - 8, base_y + 4),
        (cx + 8, base_y + ry + 10),
        (cx + rx + 18, base_y + 6),
        (cx + 8, base_y - ry + 4),
    ], fill=(28, 22, 16, 70))

    # Stone foundation plinth
    plinth_h = 10
    d.polygon([(cx - rx, base_y - plinth_h), (cx, base_y + ry - plinth_h), (cx, base_y + ry), (cx - rx, base_y)], fill=(116, 108, 98, 255))
    d.polygon([(cx, base_y + ry - plinth_h), (cx + rx, base_y - plinth_h), (cx + rx, base_y), (cx, base_y + ry)], fill=(90, 84, 76, 255))

    y0 = base_y - plinth_h
    # Left & right walls
    left_wall = tuple(max(0, c - 10) for c in wall_color) + (255,)
    right_wall = tuple(max(0, c - 36) for c in wall_color) + (255,)
    d.polygon([(cx - rx + 4, y0 - wall_h), (cx, y0 + ry - wall_h), (cx, y0 + ry), (cx - rx + 4, y0)], fill=left_wall, outline=(62, 48, 36, 255))
    d.polygon([(cx, y0 + ry - wall_h), (cx + rx - 4, y0 - wall_h), (cx + rx - 4, y0), (cx, y0 + ry)], fill=right_wall, outline=(62, 48, 36, 255))

    # Timber columns & door on left face
    col_c = trim_color + (255,)
    for frac in (0.15, 0.5, 0.85):
        px = int(cx - rx + 4 + (rx - 4) * frac)
        py = int(y0 + ry * frac)
        d.line([(px, py), (px, py - wall_h)], fill=col_c, width=3)
        rxp = int(cx + (rx - 4) * frac)
        ryp = int(y0 + ry * (1.0 - frac))
        d.line([(rxp, ryp), (rxp, ryp - wall_h)], fill=col_c, width=3)

    # Doorway
    dx, dy = cx - rx // 2 + 2, y0 + ry // 2
    d.polygon([(dx - 10, dy - 22), (dx + 8, dy - 13), (dx + 8, dy + 4), (dx - 10, dy - 5)], fill=(66, 38, 22, 255), outline=(40, 24, 14, 255))

    # Windows (warm lantern glow if ornate)
    win_fill = (232, 188, 102, 255) if ornate else (94, 78, 60, 255)
    wx, wy = cx + rx // 2 - 2, y0 + ry // 2 - wall_h // 2
    d.polygon([(wx - 9, wy - 7), (wx + 9, wy - 16), (wx + 9, wy + 1), (wx - 9, wy + 10)], fill=win_fill, outline=col_c)

    # Curved Chinese pitched eaves roof(s)
    for tier in range(stories):
        ty = y0 - wall_h + tier * 26 - (stories - 1) * 26
        scale = 1.08 - tier * 0.14
        erx = int(rx * scale)
        ery = int(ry * scale)
        ridge_h = 30 if not ornate else 38
        # Under-eave shadow
        r_dark = tuple(max(0, c - 26) for c in roof_color) + (255,)
        r_light = roof_color + (255,)
        ridge_c = (204, 172, 96, 255) if ornate else (96, 98, 100, 255)

        left_eave = (cx - erx - 8, ty + 4 - (6 if ornate else 2))
        front_eave = (cx, ty + ery + 6)
        right_eave = (cx + erx + 8, ty + 4 - (6 if ornate else 2))
        back_eave = (cx, ty - ery + 2)
        ridge_l = (cx - erx // 3, ty - ridge_h)
        ridge_r = (cx + erx // 3, ty - ridge_h - 4)

        d.polygon([left_eave, front_eave, ridge_l], fill=r_light, outline=(42, 42, 46, 255))
        d.polygon([front_eave, right_eave, ridge_r, ridge_l], fill=r_dark, outline=(42, 42, 46, 255))
        d.polygon([left_eave, ridge_l, back_eave], fill=r_dark, outline=(42, 42, 46, 255))
        d.line([ridge_l, ridge_r], fill=ridge_c, width=4 if ornate else 3)

        # Tile ribs
        for k in range(1, 5):
            t = k / 5.0
            sx = int(front_eave[0] + (right_eave[0] - front_eave[0]) * t)
            sy = int(front_eave[1] + (right_eave[1] - front_eave[1]) * t)
            ex = int(ridge_l[0] + (ridge_r[0] - ridge_l[0]) * t)
            ey = int(ridge_l[1] + (ridge_r[1] - ridge_l[1]) * t)
            d.line([(sx, sy), (ex, ey)], fill=(34, 34, 38, 110), width=1)

        if ruined and tier == 0:
            # Missing tile patch
            d.polygon([(cx - 18, ty - 6), (cx - 4, ty - 12), (cx + 2, ty + 2), (cx - 10, ty + 8)], fill=(64, 48, 34, 255))

    img.save(ASSETS / "buildings" / filename)


def make_buildings() -> None:
    # Rustic outer / commoner houses (low-tier Tengjia City aesthetic)
    draw_iso_building("old_loft.png", 176, 168, (152, 128, 98), (94, 86, 78), (88, 60, 38), stories=2, ornate=False, ruined=True)
    draw_iso_building("common_house.png", 160, 140, (176, 158, 132), (98, 98, 102), (104, 72, 46), stories=1, ornate=False)
    draw_iso_building("kitchen.png", 156, 136, (166, 146, 120), (112, 92, 74), (96, 66, 40), stories=1, ornate=False)
    # Ornate Zhuo inner courtyard & Ningxiang Pavilion
    draw_iso_building("inner_hall.png", 216, 198, (214, 196, 168), (56, 98, 112), (148, 52, 42), stories=2, ornate=True)
    draw_iso_building("ningxiang_pavilion.png", 196, 184, (224, 208, 182), (62, 108, 96), (164, 58, 46), stories=2, ornate=True)
    draw_iso_building("wanbao_pavilion.png", 212, 208, (218, 192, 148), (118, 52, 42), (192, 148, 64), stories=2, ornate=True)
    draw_iso_building("clan_hall.png", 196, 178, (198, 186, 164), (72, 78, 92), (128, 58, 44), stories=1, ornate=True)
    draw_iso_building("city_lord_office.png", 224, 196, (206, 192, 166), (52, 68, 86), (156, 48, 38), stories=2, ornate=True)
    draw_iso_building("temple_small.png", 148, 140, (168, 152, 130), (138, 96, 44), (136, 48, 38), stories=1, ornate=False)
    draw_iso_building("jail_entrance.png", 160, 144, (96, 92, 92), (56, 56, 62), (66, 58, 54), stories=1, ornate=False)
    draw_iso_building("mercenary_camp.png", 164, 140, (164, 128, 88), (134, 82, 48), (82, 54, 34), stories=1, ornate=False)

    # City wall block & gatehouse
    wimg = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wimg)
    cx, by = 64, 96
    draw_iso_diamond(wd, 0, 32, 128, 64, (132, 126, 114, 255), (84, 78, 70, 255), depth=0)
    # Extruded wall cube
    wd.polygon([(cx - 56, by - 46), (cx, by - 18), (cx, by + 26), (cx - 56, by - 2)], fill=(122, 114, 102, 255), outline=(66, 60, 52, 255))
    wd.polygon([(cx, by - 18), (cx + 56, by - 46), (cx + 56, by - 2), (cx, by + 26)], fill=(96, 90, 80, 255), outline=(66, 60, 52, 255))
    wd.polygon([(cx, by - 74), (cx + 56, by - 46), (cx, by - 18), (cx - 56, by - 46)], fill=(148, 140, 126, 255), outline=(74, 68, 58, 255))
    # Battlements
    for ox, oy in [(-42, -52), (-20, -40), (14, -36), (34, -46)]:
        wd.rectangle([cx + ox - 5, by + oy - 8, cx + ox + 5, by + oy], fill=(158, 150, 134, 255), outline=(72, 66, 56, 255))
    wimg.save(ASSETS / "buildings" / "city_wall.png")

    # Soul Awakening Stele (觉魂碑)
    simg = Image.new("RGBA", (112, 168), (0, 0, 0, 0))
    sd = ImageDraw.Draw(simg)
    sd.ellipse([26, 126, 86, 152], fill=(28, 24, 20, 80))
    sd.polygon([(26, 132), (56, 146), (86, 132), (56, 118)], fill=(126, 122, 112, 255), outline=(70, 66, 60, 255))
    sd.polygon([(38, 34), (56, 20), (74, 34), (72, 128), (56, 136), (40, 128)], fill=(98, 108, 112, 255), outline=(42, 48, 52, 255))
    sd.polygon([(56, 20), (74, 34), (72, 128), (56, 136)], fill=(76, 86, 92, 255))
    # Glowing jade runes
    for yy in (48, 66, 84, 102):
        sd.line([(48, yy), (64, yy)], fill=(120, 224, 206, 210), width=3)
    simg.save(ASSETS / "buildings" / "juexhun_stele.png")

    # Cracked Jade Cauldron (残破玉鼎)
    yimg = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    yd = ImageDraw.Draw(yimg)
    yd.ellipse([20, 64, 76, 84], fill=(26, 20, 14, 80))
    yd.rectangle([30, 56, 38, 72], fill=(92, 132, 110, 255), outline=(42, 68, 54, 255))
    yd.rectangle([58, 56, 66, 72], fill=(74, 112, 92, 255), outline=(42, 68, 54, 255))
    yd.ellipse([24, 34, 72, 66], fill=(110, 166, 138, 255), outline=(42, 74, 58, 255))
    yd.ellipse([28, 28, 68, 46], fill=(82, 126, 104, 255), outline=(42, 74, 58, 255))
    # Crack + soft gold aura
    yd.line([(44, 34), (48, 48), (42, 60)], fill=(238, 210, 130, 230), width=2)
    yimg.save(ASSETS / "buildings" / "jade_cauldron.png")

    # Dragon Pool Basin (化龙池)
    pimg = Image.new("RGBA", (176, 112), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pimg)
    pd.ellipse([10, 20, 166, 98], fill=(128, 122, 110, 255), outline=(72, 68, 60, 255), width=3)
    pd.ellipse([22, 30, 154, 88], fill=(64, 164, 178, 255), outline=(146, 224, 230, 255), width=2)
    pd.arc([42, 42, 134, 76], 15, 165, fill=(214, 248, 242, 220), width=3)
    pd.arc([62, 48, 114, 70], 195, 345, fill=(232, 212, 140, 190), width=2)
    pimg.save(ASSETS / "buildings" / "dragon_pool.png")


def make_vegetation() -> None:
    # Pine tree
    img = Image.new("RGBA", (96, 132), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([24, 104, 72, 122], fill=(24, 26, 18, 70))
    d.rectangle([43, 74, 53, 112], fill=(92, 66, 42, 255), outline=(54, 38, 24, 255))
    for i, (w, y) in enumerate([(34, 62), (28, 42), (20, 24)]):
        col = (54 + i * 10, 96 + i * 12, 60 + i * 6, 255)
        d.polygon([(48, y - 20), (48 + w, y + 20), (48 - w, y + 20)], fill=col, outline=(32, 58, 36, 255))
    img.save(ASSETS / "vegetation" / "pine_tree.png")

    # Bamboo cluster
    bimg = Image.new("RGBA", (88, 128), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bimg)
    bd.ellipse([22, 102, 66, 118], fill=(20, 26, 16, 65))
    for sx, top_y in [(34, 26), (44, 16), (54, 30)]:
        bd.line([(sx, 110), (sx + 2, top_y)], fill=(86, 134, 72, 255), width=4)
        for ly in range(top_y + 10, 88, 18):
            bd.ellipse([sx - 12, ly - 4, sx + 14, ly + 8], fill=(104, 152, 82, 230))
    bimg.save(ASSETS / "vegetation" / "bamboo.png")

    # Withered suburb tree
    wimg = Image.new("RGBA", (92, 124), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wimg)
    wd.ellipse([24, 98, 68, 114], fill=(28, 22, 14, 60))
    wd.line([(46, 106), (44, 58), (24, 30)], fill=(96, 74, 52, 255), width=6)
    wd.line([(44, 62), (66, 36)], fill=(96, 74, 52, 255), width=4)
    wd.line([(36, 46), (26, 52)], fill=(96, 74, 52, 255), width=3)
    wimg.save(ASSETS / "vegetation" / "withered_tree.png")

    # Rock cluster
    rimg = Image.new("RGBA", (84, 64), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rimg)
    rd.ellipse([10, 38, 74, 58], fill=(26, 22, 18, 70))
    rd.polygon([(14, 48), (28, 18), (52, 16), (70, 44), (44, 52)], fill=(124, 116, 104, 255), outline=(66, 62, 54, 255))
    rd.polygon([(40, 20), (52, 16), (70, 44), (46, 46)], fill=(98, 92, 82, 255))
    rimg.save(ASSETS / "vegetation" / "rock.png")


def make_character(filename: str, robe: tuple[int, int, int], trim: tuple[int, int, int], hair: tuple[int, int, int]) -> None:
    img = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Shadow
    d.ellipse([16, 74, 48, 88], fill=(20, 16, 12, 95))
    # Robe body
    d.polygon([(32, 34), (46, 44), (50, 78), (14, 78), (18, 44)], fill=robe + (255,), outline=(36, 30, 24, 255))
    # Sash / trim
    d.line([(20, 56), (44, 56)], fill=trim + (255,), width=4)
    d.line([(32, 36), (32, 76)], fill=trim + (255,), width=2)
    # Head
    d.ellipse([21, 14, 43, 36], fill=(238, 206, 178, 255), outline=(72, 52, 40, 255))
    # Hair & topknot
    d.arc([19, 10, 45, 34], 180, 360, fill=hair + (255,), width=8)
    d.ellipse([27, 4, 37, 15], fill=hair + (255,))
    # Eyes
    d.ellipse([26, 23, 29, 26], fill=(32, 24, 22, 255))
    d.ellipse([35, 23, 38, 26], fill=(32, 24, 22, 255))
    img.save(ASSETS / "characters" / filename)


def make_characters() -> None:
    make_character("player_zhuowen.png", (62, 108, 138), (222, 192, 114), (28, 24, 26))
    make_character("npc_chuner.png", (184, 118, 136), (236, 212, 182), (34, 26, 24))
    make_character("npc_elder.png", (104, 102, 112), (192, 168, 108), (192, 192, 198))
    make_character("npc_guard.png", (96, 62, 54), (168, 138, 92), (30, 26, 26))
    make_character("npc_merchant.png", (152, 112, 62), (228, 202, 132), (36, 30, 28))


def make_effects() -> None:
    img = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    px = img.load()
    cx, cy = 48.0, 48.0
    for y in range(96):
        for x in range(96):
            dist = math.hypot(x - cx, y - cy) / 48.0
            if dist < 1.0:
                a = int((1.0 - dist) ** 2.2 * 150)
                px[x, y] = (242, 212, 132, a)
    img.save(ASSETS / "effects" / "qi_glow.png")


def main() -> None:
    ensure_dirs()
    make_tileset_atlas()
    make_buildings()
    make_vegetation()
    make_characters()
    make_effects()
    print(f"Generated procedural assets under {ASSETS}")


if __name__ == "__main__":
    main()
