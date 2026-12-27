#!/usr/bin/env python3
"""
validate_project.py
Validates ShenHunZhiZun JSON maps, world hierarchy, canon separation,
portal/spawn/NPC/resource integrity, asset references, and A* reachability.
"""
from __future__ import annotations

import collections
import json
import sys
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data"
MAPS_DIR = DATA_DIR / "maps"
ASSETS_DIR = PROJECT_ROOT / "assets"

REQUIRED_MAP_FIELDS = [
    "id", "name", "type", "parent_id", "canon", "game_design",
    "source_chapters", "factions", "terrain", "buildings", "resources",
    "monsters", "npc_spawns", "player_spawns", "portals", "quest_triggers",
    "unlock_conditions", "chunk_config",
]
ALLOWED_LEVELS = {"L0", "L1", "L2", "L3", "L4"}
ALLOWED_TYPES = {"world", "continent", "region", "city", "courtyard", "interior", "suburb", "wilderness", "dungeon", "secret_realm"}


def is_gate_cell(x: int, y: int, gates: list[dict[str, Any]]) -> bool:
    for g in gates:
        gx, gy, gw, side = g.get("x", -1), g.get("y", -1), g.get("width", 2), g.get("side", "")
        if side in ("north", "south"):
            if y == gy and abs(x - gx) <= gw:
                return True
        else:
            if x == gx and abs(y - gy) <= gw:
                return True
    return False


def build_blocked(map_data: dict[str, Any]) -> set[tuple[int, int]]:
    w, h = map_data["game_design"]["map_size"]
    blocked: set[tuple[int, int]] = set()
    for x in range(w):
        blocked.add((x, 0))
        blocked.add((x, h - 1))
    for y in range(h):
        blocked.add((0, y))
        blocked.add((w - 1, y))
    for wl in map_data.get("terrain", {}).get("wall_loops", []):
        wx, wy, ww, wh = wl["x"], wl["y"], wl["w"], wl["h"]
        gates = wl.get("gates", [])
        for x in range(wx, wx + ww + 1):
            if not is_gate_cell(x, wy, gates):
                blocked.add((x, wy))
            if not is_gate_cell(x, wy + wh, gates):
                blocked.add((x, wy + wh))
        for y in range(wy, wy + wh + 1):
            if not is_gate_cell(wx, y, gates):
                blocked.add((wx, y))
            if not is_gate_cell(wx + ww, y, gates):
                blocked.add((wx + ww, y))
    for b in map_data.get("buildings", []):
        if b.get("blocks_movement", True):
            for dy in range(b["h"]):
                for dx in range(b["w"]):
                    blocked.add((b["x"] + dx, b["y"] + dy))
    return blocked


def bfs_reachable(map_data: dict[str, Any], start: tuple[int, int], blocked: set[tuple[int, int]]) -> set[tuple[int, int]]:
    w, h = map_data["game_design"]["map_size"]
    seen = {start}
    q = collections.deque([start])
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in blocked and (nx, ny) not in seen:
                seen.add((nx, ny))
                q.append((nx, ny))
    return seen


def validate_all() -> tuple[list[str], list[str], dict[str, Any]]:
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Load registries
    hierarchy = json.loads((DATA_DIR / "world" / "world_hierarchy.json").read_text(encoding="utf-8"))
    factions = {f["id"] for f in json.loads((DATA_DIR / "factions" / "factions.json").read_text(encoding="utf-8"))["factions"]}
    npcs = {n["id"] for n in json.loads((DATA_DIR / "npcs" / "npcs.json").read_text(encoding="utf-8"))["npcs"]}
    res_json = json.loads((DATA_DIR / "resources" / "resources.json").read_text(encoding="utf-8"))
    resources = {r["id"] for r in res_json["canon_resources_v4"]} | {r["id"] for r in res_json["game_design_placeholder_resources"]}
    atlas = json.loads((DATA_DIR / "canon" / "world_atlas_v5_reconciled.json").read_text(encoding="utf-8"))

    # 2. Check canon atlas coordinates strictly null
    for loc in atlas["locations"]:
        if loc.get("coordinates") is not None:
            errors.append(f"Canon atlas location {loc['id']} ({loc['name']}) has non-null coordinates!")
    canon_ids = [loc["id"] for loc in atlas["locations"]]
    if len(canon_ids) != len(set(canon_ids)):
        errors.append("Duplicate IDs found in canon atlas locations!")

    # 3. Hierarchy uniqueness & parent references
    h_nodes = hierarchy.get("nodes", [])
    h_by_id: dict[str, dict[str, Any]] = {}
    for node in h_nodes:
        nid = node["id"]
        if nid in h_by_id:
            errors.append(f"Duplicate world hierarchy node id: {nid}")
        h_by_id[nid] = node
        if node.get("level") not in ALLOWED_LEVELS:
            errors.append(f"Invalid hierarchy level on {nid}: {node.get('level')}")
        if node.get("coordinates") is not None:
            errors.append(f"Hierarchy node {nid} must keep coordinates=null")
    for nid, node in h_by_id.items():
        pid = node.get("parent_id")
        if pid is not None and pid not in h_by_id:
            errors.append(f"Hierarchy node {nid} references missing parent_id: {pid}")

    # 4. Load all maps (excluding schema file)
    maps: dict[str, dict[str, Any]] = {}
    for p in sorted(MAPS_DIR.glob("*.json")):
        if p.name.endswith(".schema.json"):
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        mid = data.get("id")
        if not mid:
            errors.append(f"{p.name}: missing id")
            continue
        if mid in maps:
            errors.append(f"Duplicate map id: {mid} ({p.name})")
        maps[mid] = data

        for field in REQUIRED_MAP_FIELDS:
            if field not in data:
                errors.append(f"Map {mid}: missing required field '{field}'")

        if data.get("type") not in ALLOWED_TYPES:
            errors.append(f"Map {mid}: invalid type '{data.get('type')}'")
        if data.get("parent_id") is not None and data["parent_id"] not in h_by_id:
            errors.append(f"Map {mid}: parent_id '{data['parent_id']}' not found in world_hierarchy.json")

        # Strict canon/game_design separation
        canon = data.get("canon", {})
        if canon.get("level") not in ALLOWED_LEVELS:
            errors.append(f"Map {mid}: invalid canon.level")
        if canon.get("coordinates") is not None:
            errors.append(f"Map {mid}: canon.coordinates MUST be null")
        gd = data.get("game_design", {})
        if gd.get("projection") != "isometric_2_1":
            errors.append(f"Map {mid}: expected projection 'isometric_2_1'")
        if not gd.get("is_original_layout"):
            warnings.append(f"Map {mid}: game_design.is_original_layout is not True")

        # Chunk config sanity
        cc = data.get("chunk_config", {})
        if cc.get("chunk_size", 0) < 8:
            errors.append(f"Map {mid}: chunk_size too small")

        # Faction, NPC, resource, building sprite checks
        for fid in data.get("factions", []):
            if fid not in factions:
                errors.append(f"Map {mid}: unknown faction '{fid}'")
        for sp in data.get("npc_spawns", []):
            if sp.get("npc_id") not in npcs:
                errors.append(f"Map {mid}: unknown npc_id '{sp.get('npc_id')}'")
        for res in data.get("resources", []):
            if res.get("resource_ref") not in resources:
                errors.append(f"Map {mid}: unknown resource_ref '{res.get('resource_ref')}'")
        for b in data.get("buildings", []):
            spr_path = ASSETS_DIR / "buildings" / f"{b['sprite']}.png"
            if not spr_path.exists():
                errors.append(f"Map {mid}: missing building sprite {spr_path.name}")

    # 5. Portal target integrity & reachability BFS
    total_portals = 0
    total_reachable = 0
    for mid, data in maps.items():
        spawns = {sp["id"]: (sp["x"], sp["y"]) for sp in data.get("player_spawns", [])}
        def_spawn = data["game_design"]["default_spawn_id"]
        if def_spawn not in spawns:
            errors.append(f"Map {mid}: default_spawn_id '{def_spawn}' not in player_spawns")
            continue

        blocked = build_blocked(data)
        start = spawns[def_spawn]
        if start in blocked:
            errors.append(f"Map {mid}: default spawn {start} is inside a blocked tile!")
            continue
        reachable = bfs_reachable(data, start, blocked)

        # Check all spawns reachable
        for sid, spos in spawns.items():
            if spos in blocked:
                errors.append(f"Map {mid}: spawn '{sid}' {spos} is blocked!")
            elif spos not in reachable:
                errors.append(f"Map {mid}: spawn '{sid}' {spos} unreachable from default spawn!")

        # Check portals & NPCs
        for p in data.get("portals", []):
            total_portals += 1
            tmap = p["target_map_id"]
            tspawn = p["target_spawn_id"]
            if tmap not in maps:
                errors.append(f"Map {mid} portal '{p['id']}': dangling target_map_id '{tmap}'")
            else:
                tspawns = {sp["id"] for sp in maps[tmap].get("player_spawns", [])}
                if tspawn not in tspawns:
                    errors.append(f"Map {mid} portal '{p['id']}': dangling target_spawn_id '{tspawn}' in {tmap}")
            ppos = (p["x"], p["y"])
            if ppos in reachable:
                total_reachable += 1
            else:
                errors.append(f"Map {mid} portal '{p['id']}' at {ppos} unreachable from default spawn!")

        for sp in data.get("npc_spawns", []):
            npos = (sp["x"], sp["y"])
            if npos not in reachable:
                warnings.append(f"Map {mid} npc '{sp['npc_id']}' at {npos} unreachable from default spawn")

    # 6. Check GDScript for deprecated Godot 3 TileMap node references
    for gd in (PROJECT_ROOT / "scripts").rglob("*.gd"):
        txt = gd.read_text(encoding="utf-8")
        if "extends TileMap\n" in txt or "TileMap.new()" in txt:
            errors.append(f"Deprecated Godot 3 TileMap used in {gd.name}")

    stats = {
        "maps_checked": len(maps),
        "hierarchy_nodes": len(h_by_id),
        "canon_locations": len(atlas["locations"]),
        "canon_relations": len(atlas["relations"]),
        "canon_resources": len(atlas["resource_records"]),
        "canon_main_story": len(atlas["main_story_index"]),
        "portals_total": total_portals,
        "portals_reachable": total_reachable,
        "errors": len(errors),
        "warnings": len(warnings),
    }
    return errors, warnings, stats


def main() -> int:
    errors, warnings, stats = validate_all()
    print("=== ShenHunZhiZun Project Validation ===")
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    for w in warnings:
        print(f"[WARN] {w}")
    for e in errors:
        print(f"[ERR]  {e}")
    if errors:
        print("VALIDATION FAILED")
        return 1
    print("VALIDATION PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
