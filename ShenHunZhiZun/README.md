# 《神魂至尊》2.5D 开放世界地图引擎（Godot 4.3 垂直切片）

本项目是仓库 [3445797016/Gold-](https://github.com/3445797016/Gold-) 中与现有 Web 2.5D 原型并行兼容的 **Godot 4.3 + GDScript 静态类型** 地图工程目录（遵循「不无理由删除或重构已有代码」原则）。

> 说明：现有 Web 2.5D 原型仍保留在仓库根目录，并继续通过 GitHub Pages 对外访问：https://3445797016.github.io/Gold-/。本目录提供完整的 Godot 4.3 工程架构、V5 原著核对数据库、程序化原创占位美术及藤甲城垂直切片。

## 核心特性

- **五级世界地图架构（L0–L4）**：宇宙世界层 → 大陆/天域/界域层 → 皇朝/郡域/区域层 → 城池/荒地自由探索层 → 室内/演武场/秘境独立场景层。
- **原著事实与原创设计严格分离**：`canon` 字段仅记录原著核实内容（未知坐标严格为 `null`）；`game_design` 字段记录网格尺寸、坐标、布局与工程参数。
- **Godot 4.3 `TileMapLayer` 2:1 等距投影**：默认地块 `128×64 px`，大地图 `256×256`、`Chunk 32×32`、`load_radius=2`、滞回 `1` 与延迟卸载 `3.0s`。
- **藤甲城垂直切片（5 张独立差异化地图）**：
  - `tengjia_city`（L3，`256×256` 分块，卓家内外院、王/陈/柳家、城主府、神石广场、万宝阁、交易会所、流炎佣兵团、佣兵联盟、后山土地庙与化龙池）
  - `zhuo_old_loft`（L4，`16×16` 破旧阁楼：春儿、残破玉鼎）
  - `zhuo_ningxiang_pavilion`（L4，`24×24` 凝香阁：内院原居所）
  - `zhuo_martial_hall`（L4，`32×32` 演武场与觉魂碑）
  - `city_suburb_wasteland`（L3，`256×256` 分块，城郊荒地与甲卫截杀触发）
- **100% 原创程序化占位素材**：由 `tools/map_generator/generate_assets.py` 使用 Pillow 生成，不含第三方未授权图片。
- **开发调试与存档**：`WASD`/方向键八方向等速移动、`E` 交互、`M` 世界层级面板、`F5`/`F9` JSON 存档读档、滚轮缩放、`G`/`F3` 调试面板（仅 Debug 构建开放跳图与叠加层）。

## 快速运行

1. 使用 **Godot 4.3+** 打开 `ShenHunZhiZun/project.godot`，按 F5 运行主场景 `scenes/world/Main.tscn`。
2. 或在命令行校验与测试：

```bash
python3 ShenHunZhiZun/tools/validators/validate_project.py
python3 -m unittest ShenHunZhiZun/tests/test_maps_and_canon.py -v
godot4 --headless --path ShenHunZhiZun --script res://tests/run_godot_tests.gd
```

## 文档索引

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [WORLD_MAP_DESIGN.md](docs/WORLD_MAP_DESIGN.md)
- [CANON_SOURCES.md](docs/CANON_SOURCES.md)
- [MAP_SCHEMA.md](docs/MAP_SCHEMA.md)
- [DEVELOPMENT_REPORT.md](docs/DEVELOPMENT_REPORT.md)
- [TEST_REPORT.md](docs/TEST_REPORT.md)
- [CHANGELOG.md](docs/CHANGELOG.md)
- [TODO.md](docs/TODO.md)

## 版权声明

本仓库不包含《神魂至尊》原著 TXT 全文。原著小说版权归作者八异及相关权利方所有；本项目仅作技术架构与二创学习原型验证，公开发布商业/二创作品前需自行确认改编授权。
