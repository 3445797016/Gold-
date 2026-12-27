# MAP_SCHEMA — 地图 JSON 数据规范

正式 JSON Schema 文件位于 [map.schema.json](../data/maps/map.schema.json)（Draft 2020-12）。

## 必填顶层字段（18 项）
`id`、`name`、`type`、`parent_id`、`canon`、`game_design`、`source_chapters`、`factions`、`terrain`、`buildings`、`resources`、`monsters`、`npc_spawns`、`player_spawns`、`portals`、`quest_triggers`、`unlock_conditions`、`chunk_config`。

## `canon` 与 `game_design` 分离铁律
- `canon`：仅存原著已核实信息，`canon.coordinates` **强制为 `null`**，未核实内容不得冒充原著。
- `game_design`：存放 `projection: "isometric_2_1"`、`map_size`、`tile_size`、`is_original_layout: true`、`layout_disclaimer` 与工程场景路径。

## 校验器规则（`tools/validators/validate_project.py`）
1. 全局 ID 唯一性（世界层级节点、地图 ID、原著节点 ID）。
2. `canon.coordinates === null` 强约束。
3. 必填字段与 `type` / `level` / `chunk_size` 合法性检查。
4. `parent_id`、`factions`、`npc_id`、`resource_ref`、建筑贴图路径引用完整性。
5. 传送门 `target_map_id` / `target_spawn_id` 无悬空引用。
6. BFS 连通性校验：所有出生点与传送点均从默认出生点可达且不在碰撞块内。
7. GDScript 静态卫生检查：禁止遗留 Godot 3 `TileMap` 节点引用。
