# ARCHITECTURE — 《神魂至尊》2.5D 地图引擎架构

## 1. 兼容策略
仓库根目录保留已上线部署的 Web 2.5D 原型（`index.html`、`src/`、`data/`、`dist/`），`ShenHunZhiZun/` 目录为独立完整的 Godot 4.3 工程。

## 2. 核心 Autoload 与脚本分层

| 模块 | 文件 | 职责 |
| :--- | :--- | :--- |
| `WorldState` | `scripts/world/world_state.gd` | 持久化玩家坐标/朝向/境界、NPC 状态、任务进度、采集记录、解锁地图与地图增量（跨场景卸载不丢失） |
| `MapLoader` | `scripts/world/map_loader.gd` | JSON 解析、基础 Schema 校验、数据与贴图缓存、异步 `ResourceLoader.load_threaded_request`、缺失贴图安全回退 |
| `WorldManager` | `scripts/world/world_manager.gd` | L0–L4 世界层级管理、父子节点与祖先链查询、跨地图切换 |
| `PortalManager` | `scripts/world/portal_manager.gd` | 双向传送门校验（支持任务/势力声望/道具凭证/境界门控） |
| `QuestManager` | `scripts/quests/quest_manager.gd` | 主线与垂直切片任务状态机，接入 V5 `main_story_index` |
| `SaveManager` | `scripts/save/save_manager.gd` | `user://save_slot_0.json` 存取档，精确恢复地图与浮点网格坐标 |
| `ChunkManager` | `scripts/world/chunk_manager.gd` | `32×32` 分块流式加载、`load_radius=2`、`unload_hysteresis=1`、`unload_delay_sec=3.0`、防重复实例化 |
| `MapHost` | `scripts/world/map_host.gd` | Godot 4.3 `TileMapLayer`（2:1 等距 `128×64`）、Y-Sort 实体层、屋顶渐隐、`NavigationRegion2D` 与 DebugGizmos |
| `NavigationManager` | `scripts/navigation/navigation_manager.gd` | `AStarGrid2D` 阻挡网格与 `NavigationRegion2D` 边界同步 |
| `IsoMath` | `scripts/world/iso_math.gd` | 2:1 等距网格与世界坐标双向精确转换、分块坐标映射 |
| `PlayerController` | `scripts/exploration/player_controller.gd` | `CharacterBody2D` 八方向归一化等速移动、碰撞拦截、`E` 交互、`CameraRig` 缩放 |
| `Interactable` / `NpcController` | `scripts/interaction/` | 统一交互入口（传送门/NPC/资源/剧情触发），NPC 含 `NavigationAgent2D` 预留 |
| `CultivationInterface` / `CombatInterface` | `scripts/cultivation/`, `scripts/combat/` | 原著境界阶梯（Ch.2–3）及 15 项后续系统可扩展契约 |

## 3. 分块与渲染层次

渲染顺序：`NavigationRegion2D` → `GroundTileMapLayer`（地表/道路/水体/广场）→ `YSortEntities`（按 Y 自动排序的城墙、建筑、植被、NPC、资源、玩家、触发光晕）→ `DebugGizmos`（调试态）→ `UILayer`（HUD / WorldMapUI / DebugPanel）。

大地图 `256×256` 共 `8×8 = 64` 个 Chunk（`32×32`），玩家位于地图内部时 `load_radius=2` 理论上限加载 `5×5 = 25` 块（`39.1%`），边界滞回环 `+1` 与 `3.0s` 延迟卸载避免边界抖动。

## 4. 调试面板隔离
`G` / `F3` 调试面板与快速跳图按钮受 `OS.is_debug_build()` 严格保护，在正式 Release 构建中不可绕过正常剧情锁与传送门限制。
