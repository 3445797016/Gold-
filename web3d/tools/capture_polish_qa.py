#!/usr/bin/env python3
"""Capture polished V7 slice views and exercise core controls."""
from __future__ import annotations

import base64
import functools
import http.server
import io
import json
import socketserver
import sys
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

WEB3D_DIR = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/v7-polish-qa")
OUT.mkdir(parents=True, exist_ok=True)
BEFORE_DIR = Path("/tmp/v7-before")

VIEWS = [
    ("loft_interior", -26.15, 22.35, 12.4, 0),
    ("outer_courtyard", -8.5, 14.5, 20.5, 0),
    ("inner_courtyard", -7.0, -21.0, 24.5, 0),
    ("training_ground", 17.5, 1.0, 22.0, 0),
    ("commercial_street", 33.5, 23.5, 24.0, 0),
    ("night_training", 17.5, 1.0, 22.0, 2),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def start_server() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(WEB3D_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, httpd.server_address[1]


def launch(p):
    return p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        headless=False,
        args=["--enable-webgl", "--ignore-gpu-blocklist", "--no-sandbox", "--disable-gpu-sandbox"],
    )


def open_page(browser, url, console_errors, failed):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: console_errors.append(str(err)))
    page.on("response", lambda res: failed.append(f"{res.status} {res.url}") if res.status >= 400 else None)
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_function("() => window.__V7_API__ && window.__V7_API__.isReady()", timeout=60000)
    page.wait_for_timeout(500)
    return page


def snap(page, path: Path) -> Image.Image:
    data_url = page.evaluate("() => document.querySelector('#viewport canvas').toDataURL('image/png')")
    webgl = Image.open(io.BytesIO(base64.b64decode(data_url.split(",", 1)[1]))).convert("RGBA")
    extrema = webgl.convert("RGB").getextrema()
    if all(lo == 0 and hi == 0 for lo, hi in extrema):
        raise RuntimeError(f"black canvas for {path.name}")
    page.evaluate(
        "() => { document.getElementById('viewport').style.display = 'none';"
        " document.documentElement.style.background = 'transparent';"
        " document.body.style.background = 'transparent'; }"
    )
    hud = Image.open(io.BytesIO(page.screenshot(omit_background=True, timeout=45000))).convert("RGBA")
    page.evaluate(
        "() => { document.getElementById('viewport').style.display = 'block';"
        " document.documentElement.style.background = '#14171a';"
        " document.body.style.background = '#14171a'; }"
    )
    composed = Image.alpha_composite(webgl.resize(hud.size), hud).convert("RGB")
    composed.save(path)
    return composed


def compose_pair(before: Path, after: Path, out: Path, label: str) -> None:
    if not before.exists() or not after.exists():
        return
    a = Image.open(before).convert("RGB").resize((640, 360), Image.Resampling.LANCZOS)
    b = Image.open(after).convert("RGB").resize((640, 360), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1280, 400), (18, 20, 24))
    canvas.paste(a, (0, 40))
    canvas.paste(b, (640, 40))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle([0, 0, 639, 39], fill=(38, 26, 24))
    draw.rectangle([640, 0, 1280, 39], fill=(22, 42, 38))
    draw.text((16, 12), f"BEFORE  {label}", fill=(242, 188, 176))
    draw.text((656, 12), f"AFTER  {label}", fill=(154, 240, 212))
    canvas.save(out)


def main() -> None:
    console_errors: list[str] = []
    failed: list[str] = []
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/index.html"
    try:
        with sync_playwright() as p:
            browser = launch(p)
            page = open_page(browser, url, console_errors, failed)
            stats0 = page.evaluate("() => window.__V7_API__.getStats()")
            print("BOOT", json.dumps(stats0, ensure_ascii=False))

            page.keyboard.down("d")
            page.wait_for_timeout(450)
            walk = page.evaluate("() => window.__V7_API__.getStats()")
            page.keyboard.up("d")
            page.keyboard.press("n")
            page.wait_for_timeout(120)
            page.keyboard.press("n")
            page.keyboard.press("n")
            page.keyboard.press("m")
            page.wait_for_timeout(120)
            page.keyboard.press("m")
            page.evaluate("() => { __V7_API__.teleport(-25.4, 22.1, 13.0); }")
            page.keyboard.press("e")
            page.wait_for_timeout(200)
            interact = page.evaluate("() => window.__V7_API__.getStats()")
            lost = page.evaluate("() => window.__V7_API__.debugCam().lost")
            print("MOVE", json.dumps({
                "walkAnim": walk["activeAnim"],
                "walkPos": walk["pos"],
                "afterE": interact["pos"],
                "zone": interact["zone"],
                "lost": lost,
            }, ensure_ascii=False))
            page.close()

            for name, x, z, zoom, t in VIEWS:
                page = open_page(browser, url, console_errors, failed)
                page.evaluate(
                    f"() => {{ __V7_API__.closeModals(); __V7_API__.setTime({t}); __V7_API__.teleport({x}, {z}, {zoom}); }}"
                )
                page.wait_for_timeout(1100)
                info = page.evaluate("() => window.__V7_API__.debugCam()")
                if info["lost"]:
                    raise RuntimeError(f"WebGL context lost for {name}")
                snap(page, OUT / f"after_{name}.png")
                stats = page.evaluate("() => window.__V7_API__.getStats()")
                print("[SHOT]", name, json.dumps(stats, ensure_ascii=False))
                page.close()

            browser.close()
    finally:
        httpd.shutdown()

    before_map = {
        "loft_interior": BEFORE_DIR / "before_loft_interior.png",
        "outer_courtyard": BEFORE_DIR / "before_outer_courtyard.png",
        "inner_courtyard": BEFORE_DIR / "before_inner_courtyard.png",
        "training_ground": BEFORE_DIR / "before_training_ground.png",
        "commercial_street": BEFORE_DIR / "before_commercial_street.png",
    }
    for name, before in before_map.items():
        compose_pair(before, OUT / f"after_{name}.png", OUT / f"compare_{name}.png", name)

    print(f"CONSOLE_ERRORS={len(console_errors)} FAILED_REQS={len(failed)}")
    for e in console_errors[:12]:
        print("  ERR:", e)
    for f in failed[:12]:
        print("  FAIL:", f)
    if console_errors or failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
