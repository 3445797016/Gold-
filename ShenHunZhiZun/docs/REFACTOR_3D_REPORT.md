# REFACTOR_3D_REPORT — 2.5D 真 3D 重构报告（分支 `refactor/godot-3d-25d`）

## 1. 技术路线决策
- **弃用**：根目录原 HTML/CSS/SVG/Canvas 2D 伪等距方案（仅保留于 `main` 与线上预览作宏观/原型参考，不删改已有代码）。
- **选用**：**Godot 4.3 真 3D 场景 + 正交摄像机（40° 俯角 / 45° 水平偏航，默认视野 `18m`）+ GL Compatibility PBR 渲染**。
  - 选择理由：项目已有完善的 Godot 4.3 Autoload 数据与存档体系（`WorldState`、`WorldManager`、`QuestManager`、`SaveManager` 及 V5 核对原著库）；Godot 3D 天然提供真实飞檐阴影、雾效、Bloom、动画水面、粒子、`CharacterBody3D` 碰撞与视锥/距离裁剪，且兼顾 Linux 无头/Xvfb 验证与 Windows RTX 3050 Ti 部署。

## 2. 本轮新增 3D 资产与系统
- **Blender 4.0 模块化资产管线**：`tools/assets_3d/build_modular_kit.py` + `tools/assets_3d/generate_pbr_textures.py` → 输出 15 组 512×512 PBR 贴图（`albedo`/`normal`/`rough`）与 **27 个 `.glb` 模型**（`assets_3d/models/`，共 ~12 MB）：
  - 建筑：`loft_shabby`（带独立 `FadeRoof` 屋顶）、`house_common`、`hall_inner_blue`、`pavilion_ningxiang_jade`、`pagoda_wanbao`（三层八角金顶）、`shop_twostory`、`archway_clan`、`gatehouse_city`、`wall_city_segment`、`courtyard_wall`。
  - 道具与景观：`juexhun_stele`、`jade_cauldron`、`bridge_stone_arch`、`sparring_stage`、`stall_market_{red,blue,ochre}`、`lantern_stone`、`brazier_bronze`、`tree_pine`、`tree_peach`、`bamboo_grove`、`rock_taihu`。
  - 角色：`char_zhuowen`（带背剑/发冠/玉带长袍）、`char_chuner`、`char_elder`、`char_merchant`。
- **连续可探索垂直切片**：`scenes/vertical_slice/ZhuoTengjiaSlice3D.tscn` 串联 **破旧阁楼 → 卓家外院巷道 → 演武场与觉魂碑 → 垂花牌楼/莲池拱桥/凝香阁 → 卓家府门与藤甲城商业街（万宝阁）**。
- **核心表现脚本**（`scripts/world3d/`）：`slice_3d_builder.gd`、`player_3d.gd`、`rpg_hud_3d.gd`、`vertical_slice_main.gd`、`capture_screenshots_3d.gd`。
- **沉浸式 RPG UI**：头像/姓名/境界/气血元力/任务栏、圆形小地图、6 格快捷栏、靠近渐显 `Label3D`、昼/暮/夜切换（`[N]`）、`[M]` 宏观舆图、`[F12]` 隔离开发者面板。

## 3. 真实测试与性能记录
- **8 张 1280×720 实机渲染截图**：`ShenHunZhiZun/screenshots/01..08_*.png`（经 `xvfb-run` + Mesa OpenGL 4.5 `llvmpipe` 实际渲染并逐张 `view_file` 审查）。
- **两轮视觉审查修复**：
  1. 修复日间 ACES 曝光与 Bloom 过曝泛白。
  2. 移除穿插屋顶的错位凸条，改为顺斜垂脊与高密度瓦片法线。
  3. 抬高莲池水面至内院台基上方（`y=0.64`），补充石沿与荷叶荷花。
  4. 修正太湖石误用砖纹贴图，改用自然土岩贴图。
  5. 清理阁楼门前遮挡桃树并收紧屋顶淡出判定。
  6. 修复 `01_birthplace_loft.png` 春儿穿墙偏移并重新出图复核。
  7. 对齐 HUD 血条/元力条文字居中并增加小地图正北红点。
- **回归测试（全通过）**：
  - `godot4 --headless --path ShenHunZhiZun res://tests/TestRunner.tscn` → **`33 passed, 0 failed`**（退出码 `0`）。
  - `python3 ShenHunZhiZun/tools/validators/validate_project.py` → **`VALIDATION PASSED` (`0` 错误 / `0` 警告)**。
- **内存与性能实测**：
  - `static_mem_mb = 23.1 MB`、`video_mem_mb = 12.4 MB`（`PerfCheck3D`）。
  - 因当前虚拟机无硬件 GPU（仅 CPU `llvmpipe`，实测 `fps=1`），**GL Compatibility `draw_calls`/`primitives` 统计返回 0，Windows RTX 3050 Ti 1080P 60FPS 尚未实机验证**。

## 4. 诚实声明与下一步美术升级建议
当前版本已跨越 2D 沙盘阶段，但仍属**高质量技术验证垂直切片**，距离商业级手绘/次时代国风仍存在差距（植被为球簇、角色无完整骨骼蒙皮动画、青石道路拼接为多边形板叠加）。建议后续按用户提出的工业链路继续迭代：
1. 引入 **Splatmap 混合地形着色器** 消除道路板接缝，补充马车/木桶/旗幡/酒幌等商业街杂物。
2. 用 **Meshy / Tripo / 手绘贴图** 替换核心建筑（凝香阁、万宝阁、觉魂碑）与主角 `卓文` 的高模/骨骼绑定动画。
3. 在 **Windows 实体显卡（RTX 3050 Ti 级别）** 验证 Forward+ 实时阴影与 1080P 60FPS，并补齐卓家其余 L4 室内与城郊荒地 3D 区域。
