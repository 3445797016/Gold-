# 《神魂至尊》V7.0 3D 资产与第三方素材授权清单 (`ASSET_LICENSES.md`)

本清单记录《神魂至尊》V7.0（Three.js WebGL2 3D + 2.5D 正交视角垂直切片）中使用的全部代码库、3D 模型、PBR 纹理与世界观参考来源，确保 **无任何未经授权的第三方商业游戏素材**。

---

## 1. 第三方开源引擎与库

| 名称 | 版本 / 文件路径 | 许可证 | 用途 |
| :--- | :--- | :--- | :--- |
| **Three.js** | `web3d/vendor/three.module.js`, `three.core.js` | MIT License | WebGL2 实时 3D 渲染、正交摄像机、PCFSoft 阴影、骨骼动画 (`AnimationMixer`) |
| **Three.js GLTFLoader / SkeletonUtils / BufferGeometryUtils** | `web3d/vendor/GLTFLoader.js`, `web3d/utils/*.js` | MIT License | `.glb` 3D 模型加载与带骨骼蒙皮角色实例化 |

---

## 2. 本项目原创程序化 3D 模型（30 个 `.glb`）

全部 3D 模型均由本项目仓库内的 Blender 4.0 Python 脚本从零生成，无任何外部抓包或未授权模型导入，版权归本项目开发者所有：

- **生成脚本**：
  - `ShenHunZhiZun/tools/assets_3d/build_modular_assets.py`（中式古建与建筑构件：石质地基、台阶、木柱、青砖墙、格栅门窗、翘角飞檐、屋脊、斗拱、灯笼、牌匾、城门、城墙、石拱桥、觉魂碑、残破玉鼎等）
  - `ShenHunZhiZun/tools/assets_3d/build_v7_assets.py`（V7.0 升级资产：Botanical Alpha 透明叶卡松树/桃树/竹林/灌木、木推车、货箱酒坛杂物堆、4 套带真实 `Armature` 骨骼与 `Idle`/`Walk`/`Run`/`Interact` 烘焙动画的角色模型）
- **导出路径**：`web3d/assets/models/*.glb`（共 30 个文件）
- **授权状态**：100% 原创程序化生成，可自由用于本项目开发、修改与发布。

---

## 3. 本项目原创 PBR 纹理与植被叶卡（`web3d/assets/textures/`）

全部 PBR 纹理（BaseColor / Normal / Roughness）、地形 4 层混合权重图（`terrain_splatmap.png`）及植被透明叶卡（`leaf_pine.png`, `leaf_peach.png`, `leaf_bamboo.png`, `leaf_shrub.png`）均由本项目 Python 脚本（Pillow + NumPy）程序化生成：

- **生成脚本**：
  - `ShenHunZhiZun/tools/assets_3d/generate_pbr_textures.py`（青砖、灰瓦、碧玉瓦、红漆木、风化木、青石板、演武场雕花石地、草地、泥土及对应法线/粗糙度贴图）
  - `ShenHunZhiZun/tools/assets_3d/generate_foliage_textures.py`（带 Alpha 通道的松针簇、桃花枝、竹叶簇、灌木叶卡）
  - `ShenHunZhiZun/tools/assets_3d/generate_terrain_splatmap.py`（512×512 高斯平滑 4 通道地形混合权重图）
  - `web3d/tools/generate_polish_textures.py`（不规则青石板、雕花广场、细颗粒泥土/草地、风化灰泥、屋瓦、室内木地板、草叶卡、苔斑与布幡；场景道具由 `web3d/scene_polish.js` 程序化生成）
- **授权状态**：100% 原创程序化生成，无任何外部图片版权风险。
- **场景布置说明**：庭院水井、晾衣、兵器架、街摊货箱、阁楼室内家具等装饰摆放属于 `game_design`，不是原著新增地点或新的章节事实。

---

## 4. 原著世界观数据与版权声明

- **原著依据**：八异《神魂至尊》原著正文仅在本地离线考证使用，**严禁且未打包进任何 Git 仓库或公开发布目录**。
- **结构化数据**：`web3d/assets/world_hierarchy.json` 仅包含经核实的公开地名层级与 `canon` / `game_design` 分离标记，不含原著正文段落。
- **视觉参考说明**：参考了《暗黑破坏神4》《博德之门3》《天命奇御2》《歧路旅人2》《鬼谷八荒》的视角、光影与空间密度设计理念，**未提取、复制或使用上述作品的任何图像、模型或贴图资产**。
