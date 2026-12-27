#!/usr/bin/env python3
"""
generate_maps.py
Generates the 5 distinct, canon-separated JSON maps for ShenHunZhiZun V6.1:
  - tengjia_city (L3, 256x256, 32x32 chunks, load_radius=2)
  - zhuo_old_loft (L4 interior, 16x16)
  - zhuo_ningxiang_pavilion (L4 interior, 24x24)
  - zhuo_martial_hall (L4 courtyard, 32x32)
  - city_suburb_wasteland (L3, 256x256, 32x32 chunks, load_radius=2)

Every original game coordinate/layout lives inside game_design or map geometry;
canon.coordinates is strictly null.
"""
from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

MAPS_DIR = Path(__file__).resolve().parents[2] / "data" / "maps"


def make_chunk_config(enabled: bool, chunk_size: int = 32, load_radius: int = 2) -> dict[str, Any]:
    return {
        "enabled": enabled,
        "chunk_size": chunk_size,
        "load_radius": load_radius,
        "unload_hysteresis": 1,
        "unload_delay_sec": 3.0,
    }


def build_tengjia_city() -> dict[str, Any]:
    rng = random.Random(103)
    # City core occupies [96..160, 96..160] inside a generous 256x256 region map
    # surrounded by terraced back-mountain north and dirt roads/wilderness south.
    trees = []
    # Back mountain pine forest (north)
    for _ in range(95):
        tx = rng.randint(84, 172)
        ty = rng.randint(44, 88)
        trees.append({"x": tx, "y": ty, "sprite": "pine_tree" if rng.random() > 0.25 else "bamboo"})
    # Outer ring pines around walls
    for _ in range(70):
        tx = rng.randint(52, 204)
        ty = rng.randint(92, 196)
        if 94 <= tx <= 162 and 94 <= ty <= 162:
            continue
        if 122 <= tx <= 134 and ty >= 158:
            continue
        trees.append({"x": tx, "y": ty, "sprite": "pine_tree" if rng.random() > 0.35 else "withered_tree"})
    # Inner courtyard bamboos
    for bx, by in [(104, 110), (112, 108), (118, 110), (103, 120), (121, 120)]:
        trees.append({"x": bx, "y": by, "sprite": "bamboo"})

    rocks = [
        {"x": rng.randint(76, 180), "y": rng.randint(48, 86), "sprite": "rock"}
        for _ in range(28)
    ]

    return {
        "id": "tengjia_city",
        "name": "藤甲城",
        "type": "city",
        "parent_id": "muqin_county",
        "canon": {
            "level": "L3",
            "world": "天铠大陆",
            "region": "东土",
            "empire": "青玄皇朝",
            "county": "幕秦郡",
            "initial_rank": "低级城池",
            "description": "卓文出生地所在的低级城池；城内有卓家（外院、内院、凝香阁、演武场、觉魂碑、厨房、破旧阁楼）、王家、陈家、柳家、城主府、神石广场、万宝阁、交易会所、流炎佣兵团及后山土地庙/化龙池。",
            "source_chapters": [1, 2, 6, 13, 16, 18, 29, 31, 38, 39, 40, 51, 58, 59, 62, 65, 75, 103],
            "coordinates": None,
            "canon_verified": True,
            "notes": "原著仅记载城主府近城门及各建筑存在，城墙形状、方位与网格坐标均属游戏原创布局。",
        },
        "game_design": {
            "scene": "res://scenes/cities/TengjiaCity.tscn",
            "projection": "isometric_2_1",
            "map_size": [256, 256],
            "tile_size": [128, 64],
            "free_exploration": True,
            "default_spawn_id": "zhuo_outer_courtyard_spawn",
            "is_original_layout": True,
            "layout_disclaimer": "256×256 地块布局、城墙矩形 [96..160]、建筑坐标与道路走向均为工程设计提案，非原著官方坐标。",
            "theme": "rustic_frontier_city",
            "ambient_tint": "#f4efe4",
        },
        "source_chapters": [1, 2, 6, 13, 16, 18, 29, 31, 38, 39, 40, 51, 58, 59, 62, 65, 75, 103],
        "factions": ["zhuo_clan", "wang_clan", "chen_clan", "liu_clan", "city_lord_office", "wanbao_pavilion", "liuyan_mercenary", "mercenary_alliance"],
        "terrain": {
            "base_tile": "grass",
            "seed": 103,
            "rects": [
                # Back mountain northern ridge
                {"x": 74, "y": 40, "w": 108, "h": 46, "tile": "mountain_rock"},
                # Dragon pool basin (后山)
                {"x": 124, "y": 64, "w": 10, "h": 8, "tile": "pool_water"},
                # City interior ground
                {"x": 96, "y": 96, "w": 64, "h": 64, "tile": "outer_earth"},
                # Zhuo inner courtyard jade stone (north-west high status area)
                {"x": 98, "y": 98, "w": 28, "h": 24, "tile": "jade_court"},
                # Zhuo outer courtyard compacted earth
                {"x": 98, "y": 122, "w": 28, "h": 18, "tile": "outer_earth"},
                # Martial hall plaza
                {"x": 102, "y": 118, "w": 12, "h": 8, "tile": "ritual_tile"},
                # Shenshi Plaza (central public trade hub)
                {"x": 128, "y": 124, "w": 16, "h": 14, "tile": "plaza_stone"},
                # Mercenary outer dirt clearing (south-east inside gate)
                {"x": 142, "y": 144, "w": 14, "h": 12, "tile": "dirt"},
                # South road apron outside city gate
                {"x": 124, "y": 160, "w": 8, "h": 86, "tile": "dirt"},
            ],
            "paths": [
                # Main N-S avenue connecting South Gate -> Shenshi Plaza -> Back Mountain trail
                {"x": 126, "y": 72, "w": 4, "h": 170, "tile": "flagstone"},
                # Main E-W avenue through city center
                {"x": 96, "y": 129, "w": 64, "h": 4, "tile": "flagstone"},
                # Zhuo clan inner path
                {"x": 110, "y": 104, "w": 2, "h": 34, "tile": "flagstone"},
            ],
            "elevation_zones": [
                {"x": 74, "y": 40, "w": 108, "h": 46, "elevation": 1},
                {"x": 98, "y": 98, "w": 28, "h": 24, "elevation": 0},
            ],
            "wall_loops": [
                {
                    "id": "tengjia_city_wall",
                    "x": 96, "y": 96, "w": 64, "h": 64,
                    "sprite": "city_wall",
                    "gates": [
                        {"side": "south", "x": 127, "y": 160, "width": 4},
                        {"side": "north", "x": 127, "y": 96, "width": 4},
                        {"side": "west", "x": 96, "y": 129, "width": 4},
                        {"side": "east", "x": 160, "y": 129, "width": 4},
                    ],
                }
            ],
            "courtyard_walls": [
                {"id": "zhuo_outer_wall", "x": 98, "y": 98, "w": 28, "h": 42, "gate_side": "east", "gate_pos": 130}
            ],
            "trees": trees,
            "rocks": rocks,
        },
        "buildings": [
            # --- Zhuo Clan Outer & Inner ---
            {"id": "b_old_loft", "name": "破旧阁楼", "sprite": "old_loft", "x": 102, "y": 133, "w": 3, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [1, 6], "district": "卓家外院", "note": "描述性名称：卓文开局住所，屋顶可打坐突破（Ch.6）。"},
            {"id": "b_kitchen", "name": "卓家厨房", "sprite": "kitchen", "x": 115, "y": 134, "w": 3, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [1], "district": "卓家外院", "note": "春儿取食之处。"},
            {"id": "b_martial_gate", "name": "卓家演武场", "sprite": "clan_hall", "x": 106, "y": 121, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": False, "canon_verified": True, "source_chapters": [1], "district": "卓家", "note": "觉魂仪式所在，可进入演武场详图。"},
            {"id": "b_stele_outdoor", "name": "觉魂碑（外庭标）", "sprite": "juexhun_stele", "x": 112, "y": 120, "w": 1, "h": 1, "blocks_movement": True, "has_fade_roof": False, "canon_verified": True, "source_chapters": [1], "district": "卓家"},
            {"id": "b_ningxiang", "name": "凝香阁", "sprite": "ningxiang_pavilion", "x": 101, "y": 103, "w": 3, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [1], "district": "卓家内院", "note": "卓文原有居所。"},
            {"id": "b_qianlong", "name": "潜龙阁", "sprite": "inner_hall", "x": 110, "y": 102, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [13], "district": "卓家内院"},
            {"id": "b_wolong", "name": "卧龙阁", "sprite": "inner_hall", "x": 118, "y": 103, "w": 3, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [8], "district": "卓家内院"},
            {"id": "b_gongfa", "name": "功法阁", "sprite": "clan_hall", "x": 118, "y": 112, "w": 3, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [18], "district": "卓家内院"},
            {"id": "b_siguo", "name": "思过阁", "sprite": "common_house", "x": 100, "y": 113, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [38], "district": "卓家"},
            {"id": "b_black_jail", "name": "地下黑牢入口", "sprite": "jail_entrance", "x": 122, "y": 114, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": False, "canon_verified": True, "source_chapters": [16], "district": "卓家"},
            # --- Other Clans & Public City Core ---
            {"id": "b_wang_clan", "name": "王家府邸", "sprite": "clan_hall", "x": 140, "y": 104, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [31], "district": "东城"},
            {"id": "b_chen_clan", "name": "陈家别院", "sprite": "clan_hall", "x": 148, "y": 112, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [31], "district": "东城"},
            {"id": "b_liu_clan", "name": "柳家大院", "sprite": "clan_hall", "x": 148, "y": 122, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [51], "district": "东城"},
            {"id": "b_wanbao", "name": "万宝阁", "sprite": "wanbao_pavilion", "x": 136, "y": 121, "w": 3, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [62, 65], "district": "神石广场", "note": "仓木大师相关标志建筑（纠偏：非草木大师）。"},
            {"id": "b_trade_hall", "name": "交易会所", "sprite": "common_house", "x": 131, "y": 135, "w": 3, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [59], "district": "神石广场"},
            {"id": "b_city_lord", "name": "城主府", "sprite": "city_lord_office", "x": 118, "y": 149, "w": 4, "h": 3, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [31], "district": "南门", "note": "原著记载城主府位于城门附近。"},
            {"id": "b_liuyan_camp", "name": "流炎佣兵团驻地", "sprite": "mercenary_camp", "x": 144, "y": 146, "w": 3, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [29], "district": "东南城区"},
            {"id": "b_mercenary_alliance", "name": "佣兵联盟", "sprite": "clan_hall", "x": 134, "y": 149, "w": 3, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [58], "district": "南城区"},
            # --- Common Houses (Game-design atmosphere fillers) ---
            {"id": "b_house_01", "name": "西巷民居", "sprite": "common_house", "x": 102, "y": 146, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": False, "source_chapters": [], "district": "西城区", "note": "低级城池民居氛围填充（游戏原创）。"},
            {"id": "b_house_02", "name": "西市铺子", "sprite": "common_house", "x": 108, "y": 146, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": False, "source_chapters": [], "district": "西城区", "note": "游戏原创民居填充。"},
            # --- Back Mountain (Ch.39-40) ---
            {"id": "b_earth_temple", "name": "后山土地庙", "sprite": "temple_small", "x": 120, "y": 72, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": True, "canon_verified": True, "source_chapters": [39], "district": "后山"},
            {"id": "b_dragon_pool", "name": "化龙池", "sprite": "dragon_pool", "x": 129, "y": 68, "w": 4, "h": 3, "blocks_movement": False, "has_fade_roof": False, "canon_verified": True, "source_chapters": [40], "district": "后山"},
        ],
        "resources": [
            {"id": "res_tj_rooftop", "name": "破屋屋顶（打坐突破点）", "resource_ref": "res_gd_herb_spirit", "x": 106, "y": 134, "kind": "cultivation_spot", "canon_verified": True, "source_chapters": [6]},
            {"id": "res_tj_dragon_water", "name": "化龙池灵泉", "resource_ref": "res_gd_dragon_water", "x": 129, "y": 70, "kind": "pool", "canon_verified": True, "source_chapters": [40]},
            {"id": "res_tj_herb_01", "name": "后山灵草（占位）", "resource_ref": "res_gd_herb_spirit", "x": 116, "y": 66, "kind": "herb", "canon_verified": False, "source_chapters": []},
        ],
        "monsters": [],
        "npc_spawns": [
            {"id": "sp_npc_chuner", "npc_id": "npc_chuner", "x": 106, "y": 135},
            {"id": "sp_npc_cook", "npc_id": "npc_kitchen_cook", "x": 116, "y": 137},
            {"id": "sp_npc_elder", "npc_id": "npc_zhuo_elder", "x": 112, "y": 128},
            {"id": "sp_npc_cangmu", "npc_id": "npc_cangmu", "x": 137, "y": 125},
            {"id": "sp_npc_rose", "npc_id": "npc_black_rose", "x": 144, "y": 149},
            {"id": "sp_npc_guard", "npc_id": "npc_city_guard", "x": 127, "y": 157},
            {"id": "sp_npc_temple", "npc_id": "npc_temple_keeper", "x": 122, "y": 75},
        ],
        "player_spawns": [
            {"id": "zhuo_outer_courtyard_spawn", "x": 108, "y": 136, "facing": "north"},
            {"id": "from_old_loft", "x": 103, "y": 137, "facing": "south"},
            {"id": "from_ningxiang", "x": 102, "y": 107, "facing": "south"},
            {"id": "from_martial_hall", "x": 108, "y": 125, "facing": "south"},
            {"id": "from_south_suburb", "x": 128, "y": 164, "facing": "north"},
        ],
        "portals": [
            {"id": "p_enter_old_loft", "label": "进入 破旧阁楼", "x": 103, "y": 136, "target_map_id": "zhuo_old_loft", "target_spawn_id": "from_courtyard", "kind": "door", "bidirectional": True, "requirements": {}},
            {"id": "p_enter_ningxiang", "label": "进入 凝香阁", "x": 102, "y": 106, "target_map_id": "zhuo_ningxiang_pavilion", "target_spawn_id": "from_inner_court", "kind": "door", "bidirectional": True, "requirements": {}},
            {"id": "p_enter_martial", "label": "进入 演武场与觉魂碑", "x": 108, "y": 124, "target_map_id": "zhuo_martial_hall", "target_spawn_id": "from_courtyard", "kind": "door", "bidirectional": True, "requirements": {}},
            {"id": "p_exit_suburb", "label": "出南门 前往城郊荒地", "x": 128, "y": 166, "target_map_id": "city_suburb_wasteland", "target_spawn_id": "from_tengjia_north", "kind": "gate", "bidirectional": True, "requirements": {}},
        ],
        "quest_triggers": [
            {"id": "qt_rooftop_meditate", "quest_id": "vs_q04_rooftop_breakthrough", "x": 106, "y": 134, "radius": 2, "label": "攀登破屋屋顶打坐突破（Ch.6）"},
        ],
        "unlock_conditions": {"default_unlocked": True},
        "chunk_config": make_chunk_config(enabled=True, chunk_size=32, load_radius=2),
    }


def build_zhuo_old_loft() -> dict[str, Any]:
    return {
        "id": "zhuo_old_loft",
        "name": "破旧阁楼",
        "type": "interior",
        "parent_id": "tengjia_city",
        "canon": {
            "level": "L4",
            "world": "天铠大陆",
            "region": "东土",
            "empire": "青玄皇朝",
            "county": "幕秦郡",
            "initial_rank": "卓家外院住所",
            "description": "描述性名称：第0001章「藤甲城，卓家。一座破旧的阁楼里，卓文缓缓的醒来。」摆放残破玉鼎，侍女春儿照顾左右。",
            "source_chapters": [1, 6],
            "coordinates": None,
            "canon_verified": True,
            "notes": "16×16 室内木板布局为游戏原创。",
        },
        "game_design": {
            "scene": "res://scenes/interiors/InteriorMap.tscn",
            "projection": "isometric_2_1",
            "map_size": [16, 16],
            "tile_size": [128, 64],
            "free_exploration": True,
            "default_spawn_id": "start_awakening",
            "is_original_layout": True,
            "layout_disclaimer": "室内尺寸、家具摆位属工程设计。",
            "theme": "shabby_wood_loft",
            "ambient_tint": "#eadcc8",
        },
        "source_chapters": [1, 6],
        "factions": ["zhuo_clan"],
        "terrain": {
            "base_tile": "wood_floor",
            "seed": 1,
            "rects": [
                {"x": 2, "y": 2, "w": 12, "h": 12, "tile": "wood_floor"},
                {"x": 0, "y": 0, "w": 16, "h": 2, "tile": "dungeon_stone"},
                {"x": 0, "y": 14, "w": 16, "h": 2, "tile": "dungeon_stone"},
            ],
            "paths": [],
            "elevation_zones": [],
            "wall_loops": [{"id": "loft_wall", "x": 2, "y": 2, "w": 12, "h": 12, "sprite": "city_wall", "gates": [{"side": "south", "x": 8, "y": 14, "width": 2}]}],
            "courtyard_walls": [],
            "trees": [],
            "rocks": [],
        },
        "buildings": [
            {"id": "prop_jade_ding", "name": "残破玉鼎", "sprite": "jade_cauldron", "x": 7, "y": 5, "w": 1, "h": 1, "blocks_movement": True, "has_fade_roof": False, "canon_verified": True, "source_chapters": [1], "district": "室内", "note": "第1章核心觉醒器物。"},
        ],
        "resources": [],
        "monsters": [],
        "npc_spawns": [
            {"id": "sp_loft_chuner", "npc_id": "npc_chuner", "x": 9, "y": 7},
        ],
        "player_spawns": [
            {"id": "start_awakening", "x": 8, "y": 9, "facing": "north"},
            {"id": "from_courtyard", "x": 8, "y": 12, "facing": "north"},
        ],
        "portals": [
            {"id": "p_exit_loft", "label": "推门前往 卓家外院", "x": 8, "y": 13, "target_map_id": "tengjia_city", "target_spawn_id": "from_old_loft", "kind": "door", "bidirectional": True, "requirements": {}},
        ],
        "quest_triggers": [
            {"id": "qt_inspect_ding", "quest_id": "vs_q01_awakening", "x": 7, "y": 6, "radius": 2, "label": "察看残破玉鼎（Ch.1）"},
        ],
        "unlock_conditions": {"default_unlocked": True},
        "chunk_config": make_chunk_config(enabled=False, chunk_size=16, load_radius=1),
    }


def build_zhuo_ningxiang_pavilion() -> dict[str, Any]:
    return {
        "id": "zhuo_ningxiang_pavilion",
        "name": "凝香阁",
        "type": "interior",
        "parent_id": "tengjia_city",
        "canon": {
            "level": "L4",
            "world": "天铠大陆",
            "region": "东土",
            "empire": "青玄皇朝",
            "county": "幕秦郡",
            "initial_rank": "卓家内院阁楼",
            "description": "卓文被贬前原本居住的内院阁楼，元气相对充沛（Ch.1）。",
            "source_chapters": [1],
            "coordinates": None,
            "canon_verified": True,
            "notes": "24×24 室内玉砖庭阁布局属游戏原创。",
        },
        "game_design": {
            "scene": "res://scenes/interiors/InteriorMap.tscn",
            "projection": "isometric_2_1",
            "map_size": [24, 24],
            "tile_size": [128, 64],
            "free_exploration": True,
            "default_spawn_id": "from_inner_court",
            "is_original_layout": True,
            "layout_disclaimer": "室内尺寸与摆设属工程设计。",
            "theme": "ornate_jade_pavilion",
            "ambient_tint": "#eef7f2",
        },
        "source_chapters": [1],
        "factions": ["zhuo_clan"],
        "terrain": {
            "base_tile": "jade_court",
            "seed": 11,
            "rects": [
                {"x": 4, "y": 4, "w": 16, "h": 16, "tile": "jade_court"},
                {"x": 8, "y": 8, "w": 8, "h": 8, "tile": "wood_floor"},
                {"x": 10, "y": 4, "w": 4, "h": 3, "tile": "pool_water"},
            ],
            "paths": [{"x": 11, "y": 16, "w": 2, "h": 6, "tile": "flagstone"}],
            "elevation_zones": [],
            "wall_loops": [{"id": "nx_wall", "x": 3, "y": 3, "w": 18, "h": 18, "sprite": "city_wall", "gates": [{"side": "south", "x": 12, "y": 21, "width": 2}]}],
            "courtyard_walls": [],
            "trees": [{"x": 6, "y": 6, "sprite": "bamboo"}, {"x": 18, "y": 6, "sprite": "bamboo"}],
            "rocks": [{"x": 6, "y": 17, "sprite": "rock"}],
        },
        "buildings": [
            {"id": "prop_nx_altar", "name": "凝香聚元席（占位）", "sprite": "jade_cauldron", "x": 11, "y": 10, "w": 1, "h": 1, "blocks_movement": True, "has_fade_roof": False, "canon_verified": False, "source_chapters": [], "district": "凝香阁"},
        ],
        "resources": [
            {"id": "res_nx_qi", "name": "内院元气灵草（占位）", "resource_ref": "res_gd_herb_spirit", "x": 16, "y": 10, "kind": "herb", "canon_verified": False, "source_chapters": []},
        ],
        "monsters": [],
        "npc_spawns": [],
        "player_spawns": [
            {"id": "from_inner_court", "x": 12, "y": 19, "facing": "north"},
        ],
        "portals": [
            {"id": "p_exit_ningxiang", "label": "返回 卓家内院", "x": 12, "y": 20, "target_map_id": "tengjia_city", "target_spawn_id": "from_ningxiang", "kind": "door", "bidirectional": True, "requirements": {}},
        ],
        "quest_triggers": [
            {"id": "qt_reclaim_nx", "quest_id": "vs_q05_reclaim_ningxiang", "x": 12, "y": 11, "radius": 3, "label": "触发夺回凝香阁剧情节点（Ch.1）"},
        ],
        "unlock_conditions": {"default_unlocked": True},
        "chunk_config": make_chunk_config(enabled=False, chunk_size=16, load_radius=1),
    }


def build_zhuo_martial_hall() -> dict[str, Any]:
    return {
        "id": "zhuo_martial_hall",
        "name": "演武场与觉魂碑",
        "type": "courtyard",
        "parent_id": "tengjia_city",
        "canon": {
            "level": "L4",
            "world": "天铠大陆",
            "region": "东土",
            "empire": "青玄皇朝",
            "county": "幕秦郡",
            "initial_rank": "卓家仪式场地",
            "description": "卓家举行觉魂仪式的演武场，中央耸立检测铠魂品质的觉魂碑（Ch.1）。",
            "source_chapters": [1],
            "coordinates": None,
            "canon_verified": True,
            "notes": "32×32 独立演武广场与周边石阶为游戏原创。",
        },
        "game_design": {
            "scene": "res://scenes/interiors/InteriorMap.tscn",
            "projection": "isometric_2_1",
            "map_size": [32, 32],
            "tile_size": [128, 64],
            "free_exploration": True,
            "default_spawn_id": "from_courtyard",
            "is_original_layout": True,
            "layout_disclaimer": "演武场网格尺寸与碑位坐标属工程设计。",
            "theme": "stone_martial_arena",
            "ambient_tint": "#f5ecd8",
        },
        "source_chapters": [1],
        "factions": ["zhuo_clan"],
        "terrain": {
            "base_tile": "ritual_tile",
            "seed": 7,
            "rects": [
                {"x": 6, "y": 6, "w": 20, "h": 20, "tile": "plaza_stone"},
                {"x": 12, "y": 11, "w": 8, "h": 8, "tile": "jade_court"},
            ],
            "paths": [{"x": 15, "y": 19, "w": 2, "h": 11, "tile": "flagstone"}],
            "elevation_zones": [{"x": 12, "y": 11, "w": 8, "h": 8, "elevation": 1}],
            "wall_loops": [{"id": "martial_wall", "x": 3, "y": 3, "w": 26, "h": 26, "sprite": "city_wall", "gates": [{"side": "south", "x": 16, "y": 29, "width": 2}]}],
            "courtyard_walls": [],
            "trees": [{"x": 5, "y": 5, "sprite": "pine_tree"}, {"x": 26, "y": 5, "sprite": "pine_tree"}, {"x": 5, "y": 26, "sprite": "bamboo"}, {"x": 26, "y": 26, "sprite": "bamboo"}],
            "rocks": [],
        },
        "buildings": [
            {"id": "b_main_stele", "name": "觉魂碑", "sprite": "juexhun_stele", "x": 15, "y": 13, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": False, "canon_verified": True, "source_chapters": [1], "district": "演武台", "note": "检测铠魂及品质的石碑。"},
        ],
        "resources": [],
        "monsters": [],
        "npc_spawns": [
            {"id": "sp_martial_deacon", "npc_id": "npc_martial_deacon", "x": 13, "y": 16},
        ],
        "player_spawns": [
            {"id": "from_courtyard", "x": 16, "y": 26, "facing": "north"},
        ],
        "portals": [
            {"id": "p_exit_martial", "label": "返回 卓家外院", "x": 16, "y": 28, "target_map_id": "tengjia_city", "target_spawn_id": "from_martial_hall", "kind": "door", "bidirectional": True, "requirements": {}},
        ],
        "quest_triggers": [
            {"id": "qt_touch_stele", "quest_id": "vs_q02_martial_stele", "x": 16, "y": 15, "radius": 3, "label": "触碰觉魂碑检测铠魂（Ch.1）"},
        ],
        "unlock_conditions": {"default_unlocked": True},
        "chunk_config": make_chunk_config(enabled=False, chunk_size=16, load_radius=1),
    }


def build_city_suburb_wasteland() -> dict[str, Any]:
    rng = random.Random(202)
    trees = []
    for _ in range(110):
        tx = rng.randint(40, 216)
        ty = rng.randint(40, 216)
        if 122 <= tx <= 134:
            continue
        trees.append({"x": tx, "y": ty, "sprite": "withered_tree"})
    rocks = [
        {"x": rng.randint(40, 216), "y": rng.randint(40, 216), "sprite": "rock"}
        for _ in range(65)
    ]
    return {
        "id": "city_suburb_wasteland",
        "name": "城郊荒地",
        "type": "suburb",
        "parent_id": "tengjia_city",
        "canon": {
            "level": "L3",
            "world": "天铠大陆",
            "region": "东土",
            "empire": "青玄皇朝",
            "county": "幕秦郡",
            "initial_rank": "城郊无人荒地",
            "description": "描述性名称：第0002章记载「藤甲城城郊的一块荒地，根本就没有人居住，而且距离卓家也足有百里之远」，甲卫截杀卓文、玉鼎铠魂初现之地。",
            "source_chapters": [2],
            "coordinates": None,
            "canon_verified": True,
            "notes": "游戏示意性压缩「百里距离」以衔接藤甲城南门，256×256 地形分布属原创设计。",
        },
        "game_design": {
            "scene": "res://scenes/cities/TengjiaCity.tscn",
            "projection": "isometric_2_1",
            "map_size": [256, 256],
            "tile_size": [128, 64],
            "free_exploration": True,
            "default_spawn_id": "from_tengjia_north",
            "is_original_layout": True,
            "layout_disclaimer": "百里距离经游戏性压缩；岩石与荒道分布属原创。",
            "theme": "desolate_suburb",
            "ambient_tint": "#eadfc8",
        },
        "source_chapters": [2],
        "factions": ["zhuo_clan"],
        "terrain": {
            "base_tile": "wasteland",
            "seed": 202,
            "rects": [
                {"x": 96, "y": 112, "w": 64, "h": 44, "tile": "dirt"},
                {"x": 64, "y": 100, "w": 24, "h": 32, "tile": "mountain_rock"},
                {"x": 168, "y": 116, "w": 26, "h": 28, "tile": "mountain_rock"},
            ],
            "paths": [
                {"x": 126, "y": 24, "w": 4, "h": 190, "tile": "dirt"},
            ],
            "elevation_zones": [
                {"x": 64, "y": 100, "w": 24, "h": 32, "elevation": 1},
                {"x": 168, "y": 116, "w": 26, "h": 28, "elevation": 1},
            ],
            "wall_loops": [],
            "courtyard_walls": [],
            "trees": trees,
            "rocks": rocks,
        },
        "buildings": [
            {"id": "b_ruin_shrine", "name": "荒地残石堆（原创）", "sprite": "temple_small", "x": 118, "y": 128, "w": 2, "h": 2, "blocks_movement": True, "has_fade_roof": False, "canon_verified": False, "source_chapters": [], "district": "荒地"},
        ],
        "resources": [
            {"id": "res_sw_stone", "name": "低阶元晶碎石（占位）", "resource_ref": "res_gd_yuan_stone", "x": 135, "y": 136, "kind": "ore", "canon_verified": False, "source_chapters": []},
        ],
        "monsters": [
            {"id": "mob_sw_01", "monster_ref": "mob_gd_wild_beast_low", "x": 144, "y": 148, "patrol_radius": 6},
        ],
        "npc_spawns": [
            {"id": "sp_armor_guard", "npc_id": "npc_armor_guard", "x": 128, "y": 132},
        ],
        "player_spawns": [
            {"id": "from_tengjia_north", "x": 128, "y": 118, "facing": "south"},
        ],
        "portals": [
            {"id": "p_back_tengjia", "label": "北返 藤甲城南门", "x": 128, "y": 112, "target_map_id": "tengjia_city", "target_spawn_id": "from_south_suburb", "kind": "road_exit", "bidirectional": True, "requirements": {}},
        ],
        "quest_triggers": [
            {"id": "qt_suburb_ambush", "quest_id": "vs_q03_suburb_crisis", "x": 128, "y": 134, "radius": 4, "label": "甲卫截杀危机与玉鼎觉醒（Ch.2）"},
        ],
        "unlock_conditions": {"default_unlocked": True},
        "chunk_config": make_chunk_config(enabled=True, chunk_size=32, load_radius=2),
    }


def main() -> None:
    MAPS_DIR.mkdir(parents=True, exist_ok=True)
    maps = [
        build_tengjia_city(),
        build_zhuo_old_loft(),
        build_zhuo_ningxiang_pavilion(),
        build_zhuo_martial_hall(),
        build_city_suburb_wasteland(),
    ]
    for m in maps:
        out = MAPS_DIR / f"{m['id']}.json"
        out.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Wrote {out.name} ({m['game_design']['map_size'][0]}x{m['game_design']['map_size'][1]}, buildings={len(m['buildings'])}, portals={len(m['portals'])})")


if __name__ == "__main__":
    main()
