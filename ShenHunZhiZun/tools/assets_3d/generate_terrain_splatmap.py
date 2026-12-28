#!/usr/bin/env python3
"""
generate_terrain_splatmap.py
Generates a smooth organic 512x512 RGBA splatmap for the 140x140m Tengjia City
continuous 3D terrain mesh so grass, dirt, curving flagstone avenues, and
carved martial/inner stone blend seamlessly with zero rectangular slab seams!

Channels (world X in [-60..80], world Z in [-60..60]):
  R = worn earth / courtyard dirt
  G = curving flagstone streets & alleys
  B = carved stone plaza (martial arena & inner courtyard)
  (Remainder = lush meadow grass)
"""
from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT_WEB = ROOT.parent / "web3d" / "assets" / "textures" / "terrain_splatmap.png"
OUT_GODOT = ROOT / "assets_3d" / "textures" / "terrain_splatmap.png"

SZ = 512
MIN_X, MAX_X = -60.0, 80.0
MIN_Z, MAX_Z = -60.0, 60.0


def w2p(wx: float, wz: float) -> tuple[int, int]:
    u = (wx - MIN_X) / (MAX_X - MIN_X)
    v = (wz - MIN_Z) / (MAX_Z - MIN_Z)
    return int(u * (SZ - 1)), int(v * (SZ - 1))


def main() -> None:
    r_img = Image.new("L", (SZ, SZ), 0)  # dirt
    g_img = Image.new("L", (SZ, SZ), 0)  # flagstone roads
    b_img = Image.new("L", (SZ, SZ), 0)  # carved plaza / inner terrace

    rd = ImageDraw.Draw(r_img)
    gd = ImageDraw.Draw(g_img)
    bd = ImageDraw.Draw(b_img)

    # Outer courtyard organic dirt clearing (ellipse, not hard box!)
    p0, p1 = w2p(-34, 2), w2p(10, 32)
    rd.ellipse([p0[0], p0[1], p1[0], p1[1]], fill=235)
    # Dirt margins along commercial street
    p0, p1 = w2p(12, 12), w2p(56, 38)
    rd.ellipse([p0[0], p0[1], p1[0], p1[1]], fill=180)

    # Organic curving flagstone avenues (smooth polyline strokes)
    def stroke(draw: ImageDraw.ImageDraw, pts: list[tuple[float, float]], width_px: int) -> None:
        pix = [w2p(x, z) for x, z in pts]
        draw.line(pix, fill=255, width=width_px, joint="curve")
        for x, y in pix:
            rr = width_px // 2
            draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=255)

    # Loft -> Outer courtyard -> Martial arena
    stroke(gd, [(-26, 22), (-23, 16), (-16, 12.5), (-7, 9.5), (4, 7.5), (14, 2.5)], 20)
    # Outer courtyard -> Inner archway -> Inner garden
    stroke(gd, [(-4, 9.0), (1.5, -1.0), (1.5, -10.5), (-3.8, -18.5), (-12, -23.5)], 18)
    # Outer courtyard -> Zhuo Gatehouse -> Commercial Street -> Wanbao Pavilion
    stroke(gd, [(4, 8.5), (12.5, 18.5), (22, 24.5), (33, 23.0), (45, 25.0), (54, 22.0)], 28)
    # Branch to 坊市之争擂台
    stroke(gd, [(31, 24.0), (37, 34.5)], 18)

    # Martial Arena carved stone plaza (rounded)
    p0, p1 = w2p(4.5, -13.0), w2p(30.0, 9.5)
    bd.rounded_rectangle([p0[0], p0[1], p1[0], p1[1]], radius=26, fill=255)

    # Zhuo Inner Courtyard terrace
    p0, p1 = w2p(-28.0, -41.0), w2p(7.5, -13.5)
    bd.rounded_rectangle([p0[0], p0[1], p1[0], p1[1]], radius=28, fill=240)

    # Soften edges with Gaussian blur so transitions look like natural weathered earth/stone!
    r_img = r_img.filter(ImageFilter.GaussianBlur(radius=9))
    g_img = g_img.filter(ImageFilter.GaussianBlur(radius=5))
    b_img = b_img.filter(ImageFilter.GaussianBlur(radius=6))

    out = Image.merge("RGB", (r_img, g_img, b_img))
    OUT_WEB.parent.mkdir(parents=True, exist_ok=True)
    OUT_GODOT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT_WEB)
    out.save(OUT_GODOT)
    print(f"Generated seamless terrain splatmap: {OUT_WEB}")


if __name__ == "__main__":
    main()
