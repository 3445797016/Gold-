# 地图数据规范（MAP_SCHEMA）

所有可探索 2.5D 场景 JSON 均遵循 `canon`（原著事实）与 `game_design`（工程/关卡设计）严格分离原则，并通过 `npm run validate` 自动校验。

## 场景顶层字段

| 字段 | 必填 | 说明 |
| :--- | :--- | :--- |
| `id` | 是 | 全局唯一场景标识（如 `tengjia-city`） |
| `name` | 是 | 场景显示名称 |
| `parent_id` | 是 | 所属上级区域 ID（对接 `macro-world.json` / 五级架构） |
| `canon` | 是 | 仅存原著已核实信息：`level` (`L0`–`L4`)、`world`、`region`、`empire`、`county`、`initial_rank`、`source_chapters`、`coordinates`（未知必须为 `null`）、`canon_verified` |
| `game_design` | 是 | 工程原创参数：`map_size`、`tile_size`、`chunk_size`（默认 `32`）、`load_radius`、`projection`、`layout_note` |
| `width` / `height` | 是 | 等距网格尺寸 |
| `spawn` | 是 | 主角初始网格坐标与朝向 |
| `terrainRects` / `wallLoops` / `courtyardWalls` | 是 | 地形与高程矩形、城墙与院墙 |
| `buildings` / `trees` / `npcs` | 是 | 建筑实体、植被装饰、NPC 出生点 |
| `portals` | 是 | 双向传送门或宏地图跳转引用（校验器检测悬空引用） |
| `landmarks` | 是 | 可交互地标、原著典故与触发动作 |
| `resources` | 否 | 可采集/参悟资源节点 |
| `quest_triggers` | 否 | 关联 `data/canon/world-atlas.json` 的主线节点 ID |

## 校验命令

```bash
npm run validate
```

自动校验项：必填字段、全局 ID 唯一性、`canon.coordinates === null` 约束、传送目标与 `sceneId` / `drillLayer` 悬空引用检查、`canon`/`game_design` 分离性检查，以及全部 6 张场景地标的 A\* 可达性测试。
