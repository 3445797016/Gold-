# TEST_REPORT — 验证与测试报告

> 严格原则：仅记录实际执行的命令与真实输出；未在当前无头 Linux 环境执行的图形界面测试明确标记为 **未验证**。

## 1. 已验证项

### A. Python 地图规范与连通性校验
- 命令：`python3 ShenHunZhiZun/tools/validators/validate_project.py`
- 真实结果：**`VALIDATION PASSED`**
  - `maps_checked`: `5`
  - `hierarchy_nodes`: `22`
  - `canon_locations`: `80`
  - `canon_relations`: `22`
  - `canon_resources`: `9`
  - `canon_main_story`: `39`
  - `portals_total`: `8`, `portals_reachable`: `8`
  - `errors`: `0`, `warnings`: `0`

### B. Python 单元测试
- 命令：`python3 -m unittest ShenHunZhiZun/tests/test_maps_and_canon.py -v`
- 真实结果：**`Ran 6 tests in 0.296s — OK`**
  - `test_full_validation_passes`: `ok`
  - `test_canon_coordinates_strictly_null`: `ok`
  - `test_fentian_sect_chapter_reconciled`: `ok`（`Ch.645`, `canon_verified=True`）
  - `test_no_copyrighted_novel_txt_in_project`: `ok`
  - `test_all_maps_have_distinct_dimensions_or_layouts`: `ok`
  - `test_required_assets_exist`: `ok`

### C. Godot 4.3 Headless 集成测试（`Godot v4.3.stable.official.77dcf97d8`）
- 命令：`godot4 --headless --path ShenHunZhiZun res://tests/TestRunner.tscn`
- 真实结果：**`33 passed, 0 failed`，退出码 `0`**，关键验证点：
  - 6 个 Autoload 单例正常初始化；`IsoMath` 2:1 等距坐标往返误差 `< 0.001`。
  - `Main.tscn` 启动直接进入 `tengjia_city`，`TileMapLayer` 绘制 `25,600` 个等距地块（`25` × `32×32`）。
  - 八方向归一化速度：斜向移动与正交速度一致。
  - 建筑（`破旧阁楼`）与城墙阻挡碰撞生效；南门通道可通行。
  - `ChunkManager` 初始加载 `25` 块（`<= 25`）、同块不重复实例化、移出范围后进入延迟卸载队列（1s 内未误卸载，3s 后成功卸载 `13` 块）。
  - 5 张地图双向传送门往返成功（藤甲城 ↔ 破旧阁楼 / 演武场 / 凝香阁 / 城郊荒地），`WorldState` 标志位跨场景切换保持。
  - `SaveManager` 存取档往返成功，已采集状态与精确浮点坐标 `(130.25, 131.75)` 完整恢复。
  - 缺失贴图路径安全回退（输出 warning，不崩溃）。

### D. Godot 4.3 主场景无头启动检查
- 命令：`godot4 --headless --path ShenHunZhiZun --quit-after 10`
- 真实结果：退出码 **`0`**，无脚本解析错误、无运行时报错、无弃用警告。

### E. 本轮测试发现并已修复的问题
1. 初版 `--script` 模式在 Autoload 注册前编译，导致静态引用报错 → 改用 `tests/TestRunner.tscn` 以标准 Godot 场景顺序初始化。
2. `Player` 被 `MapHost` 重挂到 `YSortEntities` 后，原测试路径 `main_inst.get_node("Player")` 返回 `null` → 测试改读 `host.player`。
3. `NavigationPolygon.make_polygons_from_outlines()` 在 Godot 4.3 已弃用 → 改为直接写入 `vertices` 与 `add_polygon([0,1,2,3])`，消除弃用警告。
4. `SaveManager.load_game()` 原先在 `switch_map()` 后更新 `player_grid` 未通知 `MapHost` 重置玩家位置 → 补充发射 `active_map_changed`（`save_restore`）确保读档恢复精确坐标。
5. `_fade_buildings` 在反复卸载/重载 Chunk 后可能累积失效节点引用 → 已在 `_update_roof_fade()` 中自动剔除无效精灵引用。
6. `PlayerController` 撞墙原为归零停步 → 已补充 X/Y 单轴滑动回退。
7. `generate_maps.py` 中 `city_suburb_wasteland` 枯树避让道路条件误写常量 `128` → 已修正为判断 `tx`。

## 2. 未验证项（如实声明）
- **Godot 图形窗口（GUI）渲染与人工试玩截图**：当前运行环境为无桌面 Linux 虚拟机，未进行 Godot 实际窗口渲染、帧率实测、Y-Sort 肉眼遮挡审查、屋顶渐隐视觉过渡与键盘/滚轮手动操作验证。
- **Windows 平台运行与导出**：仅在 Linux `x86_64` 无头环境验证，未在 Windows 实机验证。
- **`courtyard_walls` 渲染与碰撞**：数据层已保留 `zhuo_outer_wall` 定义，但当前 `MapHost` / `NavigationManager` 仅绘制与阻挡外围 `wall_loops`，内院院墙可视化与碰撞待 V6.3 补齐。
- **独立 `StaticBody2D` 建筑多边形碰撞与 `NavigationAgent2D` 巡逻**：当前碰撞以 `AStarGrid2D` 网格阻挡为准，NPC 尚未启动自动寻路巡逻。
