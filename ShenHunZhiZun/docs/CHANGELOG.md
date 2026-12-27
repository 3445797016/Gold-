# CHANGELOG

## [V6.1.0-godot-slice] - 2026-12-27
### Added
- 在仓库 `ShenHunZhiZun/` 下新增独立兼容的 **Godot 4.3** 2.5D 等距开放世界地图工程（根目录 Web 2.5D 原型保留不变）。
- 接入并核对用户上传的 `神魂至尊地图数据库_v1..v5.json` 与原著 TXT，生成 `data/canon/world_atlas_v5_reconciled.json`（80 节点、9 郡、22 关系、9 资源、39 主线索引）及 `canon_audit_log.json`。
- 实现 `WorldState`、`MapLoader`、`WorldManager`、`PortalManager`、`QuestManager`、`SaveManager`、`ChunkManager`（`32×32`、滞回 `1`、`3.0s` 延迟卸载）、`MapHost`（Godot 4.3 `TileMapLayer` + Y-Sort + 屋顶渐隐 + DebugGizmos）、`NavigationManager`、`IsoMath`、`PlayerController`、`CameraRig`、`Interactable`、`NpcController` 及修炼/战斗接口契约。
- 生成 100% 原创程序化 2.5D PNG 资源与 5 张差异化藤甲城垂直切片地图。
- 新增 `validate_project.py`、`test_maps_and_canon.py` 及真实 Godot 4.3 无头集成测试 `TestRunner.tscn` / `run_godot_tests.gd`。
- 交付 8 份工程文档。

### Fixed
- 修复 `焚天宗` 在 V5 中缺失章节号的问题（核实补齐为 Ch.644–645）。
- 修复 `NavigationPolygon.make_polygons_from_outlines()` 在 Godot 4.3 的弃用警告。
- 修复 `SaveManager.load_game()` 读档后未向 `MapHost` 同步精确浮点坐标的问题。
- 修复 `_fade_buildings` 在区块卸载/重载循环中可能保留失效节点引用的隐患。
- 修复 `PlayerController` 撞墙无 X/Y 滑动回退的问题。
- 修复 `generate_maps.py` 城郊枯树道路排除条件 typo。
- 修复 Godot `--script` 测试模式早于 Autoload 注册的编译问题（改用 `TestRunner.tscn`）。
