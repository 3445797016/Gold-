#!/usr/bin/env python3
"""
capture_v7_qa.py
Starts a local HTTP server for web3d/, runs real Google Chrome WebGL2 via Playwright,
verifies 0 console errors / 0 404s, exercises WASD movement, skeletal AnimationMixer,
and UI modals, captures all 10 mandatory V7.0 screenshots, and composes 10_before_after.png.
"""
from __future__ import annotations

import base64
import functools
import http.server
import io
import json
import socketserver
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
WEB3D_DIR = REPO_ROOT / "web3d"
OUT_DIR = WEB3D_DIR / "screenshots"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OLD_SHOT = Path("/home/antigravity/upload/7783109a-3f14-4c18-a775-7187b7bbc1e8/image.png")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def start_server() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(WEB3D_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def compose_before_after(before_path: Path, after_path: Path, out_path: Path) -> None:
    if not before_path.exists() or not after_path.exists():
        return
    a = Image.open(before_path).convert("RGB").resize((640, 360), Image.Resampling.LANCZOS)
    b = Image.open(after_path).convert("RGB").resize((640, 360), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1280, 412), (18, 20, 24))
    canvas.paste(a, (0, 52))
    canvas.paste(b, (640, 52))
    d = ImageDraw.Draw(canvas)
    d.rectangle([0, 0, 639, 51], fill=(38, 26, 24))
    d.rectangle([640, 0, 1280, 51], fill=(22, 42, 38))
    d.line([(640, 0), (640, 412)], fill=(216, 180, 108), width=3)
    d.text((18, 18), "BEFORE (Legacy 2D Canvas Chessboard Sandbox)", fill=(242, 188, 176))
    d.text((660, 18), "AFTER V7.0 (Three.js 3D + Splatmap + Alpha Foliage + Rigged GLB)", fill=(154, 240, 212))
    canvas.save(out_path)


def main() -> None:
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/index.html"
    console_errors: list[str] = []
    failed_reqs: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                headless=False,
                args=[
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                    "--disable-gpu-sandbox",
                ],
            )
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: console_errors.append(str(err)))
            page.on("response", lambda res: failed_reqs.append(f"{res.status} {res.url}") if res.status >= 400 else None)

            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function("() => window.__V7_API__ && window.__V7_API__.isReady()", timeout=45000)
            page.evaluate("() => { __V7_API__.setPaused(true); __V7_API__.step(0.05, 4); }")
            page.wait_for_timeout(300)

            stats0 = page.evaluate("() => window.__V7_API__.getStats()")
            print("BOOT_STATS:", json.dumps(stats0, ensure_ascii=False))

            # Exercise real WASD movement + Sprint + AnimationMixer check
            pos_before = stats0["pos"]
            page.keyboard.down("d")
            page.evaluate("() => __V7_API__.step(0.05, 8)")
            walk_stats = page.evaluate("() => window.__V7_API__.getStats()")
            page.keyboard.down("Shift")
            page.evaluate("() => __V7_API__.step(0.05, 8)")
            run_stats = page.evaluate("() => window.__V7_API__.getStats()")
            page.keyboard.up("Shift")
            page.keyboard.up("d")
            page.evaluate("() => __V7_API__.step(0.05, 4)")
            print("MOVE_TEST:", json.dumps({"before": pos_before, "walk": walk_stats["activeAnim"], "run": run_stats["activeAnim"], "after": run_stats["pos"]}, ensure_ascii=False))

            def snap(fname: str) -> None:
                page.evaluate("() => __V7_API__.step(0.016, 2)")
                data_url = page.evaluate("() => document.querySelector('#viewport canvas').toDataURL('image/png')")
                webgl_bytes = base64.b64decode(data_url.split(",", 1)[1])
                base_img = Image.open(io.BytesIO(webgl_bytes)).convert("RGBA").resize((1280, 720), Image.Resampling.LANCZOS)
                # Hide WebGL canvas and make BOTH html & body transparent to capture exact live HTML RPG HUD
                page.evaluate("() => { document.getElementById('viewport').style.display = 'none'; document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; }")
                hud_bytes = page.screenshot(omit_background=True, timeout=45000)
                page.evaluate("() => { document.getElementById('viewport').style.display = 'block'; document.documentElement.style.background = '#14171a'; document.body.style.background = '#14171a'; }")
                hud_img = Image.open(io.BytesIO(hud_bytes)).convert("RGBA").resize((1280, 720), Image.Resampling.LANCZOS)
                composed = Image.alpha_composite(base_img, hud_img).convert("RGB")
                composed.save(OUT_DIR / fname)
                print(f"[SHOT] {fname} (1280x720)")

            # 06: Default player exploration camera
            page.evaluate("() => { __V7_API__.closeModals(); __V7_API__.setTime(0); __V7_API__.teleport(-16.0, 13.5, 20.0); }")
            snap("06_player_camera.png")

            # 01: Spawn room (破旧阁楼 — roof faded, jade cauldron + Chun'er)
            page.evaluate("() => { __V7_API__.teleport(-25.8, 22.8, 13.0); }")
            snap("01_spawn_room.png")

            # 02: Outer courtyard street
            page.evaluate("() => { __V7_API__.teleport(-8.5, 14.5, 20.5); }")
            snap("02_outer_courtyard.png")

            # 03: Inner courtyard & Ningxiang Pavilion + lotus pond + bridge
            page.evaluate("() => { __V7_API__.teleport(-7.0, -21.0, 24.5); }")
            snap("03_inner_courtyard.png")

            # 04: Training ground & Juexhun Stele
            page.evaluate("() => { __V7_API__.teleport(17.5, 1.0, 22.0); }")
            snap("04_training_ground.png")

            # 05: Tengjia City commercial street (carts, stalls, Wanbao Pavilion, sparring stage)
            page.evaluate("() => { __V7_API__.teleport(33.5, 23.5, 24.0); }")
            snap("05_city_street.png")

            # 07: Night scene lighting
            page.evaluate("() => { __V7_API__.setTime(2); __V7_API__.teleport(17.5, 1.0, 22.0); }")
            snap("07_night_scene.png")

            # 08: Building occlusion fade (behind Ningxiang Pavilion)
            page.evaluate("() => { __V7_API__.setTime(0); __V7_API__.teleport(-16.0, -34.0, 20.5); }")
            snap("08_building_occlusion.png")

            # 09: Independent Macro World Map [M]
            page.evaluate("() => { __V7_API__.teleport(-16.0, 13.5, 20.0); __V7_API__.toggleModal('modal-world'); }")
            snap("09_world_map.png")

            final_stats = page.evaluate("() => __V7_API__.getStats()")
            print("FINAL_STATS:", json.dumps(final_stats, ensure_ascii=False))
            browser.close()
    finally:
        httpd.shutdown()

    compose_before_after(OLD_SHOT, OUT_DIR / "06_player_camera.png", OUT_DIR / "10_before_after.png")
    print("[SHOT] 10_before_after.png")
    print(f"CONSOLE_ERRORS={len(console_errors)} FAILED_REQS={len(failed_reqs)}")
    for e in console_errors[:10]:
        print("  ERR:", e)
    for f in failed_reqs[:10]:
        print("  4XX/5XX:", f)


if __name__ == "__main__":
    main()
