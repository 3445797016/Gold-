#!/usr/bin/env python3
"""Unit tests for ShenHunZhiZun canon database, assets, and map data integrity."""
from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

VALIDATOR_DIR = Path(__file__).resolve().parents[1] / "tools" / "validators"
PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(VALIDATOR_DIR))

import validate_project  # noqa: E402


class TestShenHunProject(unittest.TestCase):
    def test_full_validation_passes(self) -> None:
        errors, _warnings, stats = validate_project.validate_all()
        self.assertEqual(errors, [], f"Validation errors: {errors}")
        self.assertGreaterEqual(stats["maps_checked"], 5)
        self.assertEqual(stats["portals_reachable"], stats["portals_total"])

    def test_canon_coordinates_strictly_null(self) -> None:
        atlas = json.loads((PROJECT_ROOT / "data/canon/world_atlas_v5_reconciled.json").read_text(encoding="utf-8"))
        for loc in atlas["locations"]:
            self.assertIsNone(loc["coordinates"], f"{loc['name']} must not fabricate canon coordinates")

    def test_fentian_sect_chapter_reconciled(self) -> None:
        atlas = json.loads((PROJECT_ROOT / "data/canon/world_atlas_v5_reconciled.json").read_text(encoding="utf-8"))
        fentian = next(x for x in atlas["locations"] if x["name"] == "焚天宗")
        self.assertEqual(fentian["chapter"], 645)
        self.assertTrue(fentian["canon_verified"])

    def test_no_copyrighted_novel_txt_in_project(self) -> None:
        txts = list(PROJECT_ROOT.rglob("*.txt"))
        self.assertEqual(txts, [], f"Novel TXT must not be committed inside project: {txts}")

    def test_all_maps_have_distinct_dimensions_or_layouts(self) -> None:
        sizes = {}
        for p in (PROJECT_ROOT / "data/maps").glob("*.json"):
            if p.name.endswith(".schema.json"):
                continue
            d = json.loads(p.read_text(encoding="utf-8"))
            sizes[d["id"]] = (tuple(d["game_design"]["map_size"]), d["terrain"]["base_tile"], len(d["buildings"]))
        self.assertEqual(len(sizes), len(set(sizes.values())), f"Duplicate template-like maps found: {sizes}")

    def test_required_assets_exist(self) -> None:
        self.assertTrue((PROJECT_ROOT / "assets/tilesets/shenhun_iso_tileset.png").exists())
        self.assertTrue((PROJECT_ROOT / "assets/characters/player_zhuowen.png").exists())
        self.assertTrue((PROJECT_ROOT / "assets/buildings/old_loft.png").exists())
        self.assertTrue((PROJECT_ROOT / "assets/buildings/juexhun_stele.png").exists())
        self.assertTrue((PROJECT_ROOT / "assets/buildings/jade_cauldron.png").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
