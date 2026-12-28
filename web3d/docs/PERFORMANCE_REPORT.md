# 《神魂至尊》V7.0 渲染性能测试报告 (`PERFORMANCE_REPORT.md`)

## 1. 测试环境与诚实声明

> [!IMPORTANT]
> **RTX 3050 Ti / 1080P / 60FPS 实机测试状态：未实机验证（受限于云端 Linux 无独立显卡环境）。**
> 本报告所有数据均来自本机真实运行的 **Google Chrome 158.0.8127.36 + WebGL2（软件渲染 `Mesa llvmpipe` / Xvfb 1280×720）**，绝不虚构独立显卡帧率。

| 项目 | 实测环境 |
| :--- | :--- |
| 浏览器 | Google Chrome 158.0.8127.36 (`--enable-webgl --ignore-gpu-blocklist`) |
| 渲染后端 | Three.js WebGL2 + `PCFShadowMap` + `ACESFilmicToneMapping` |
| 分辨率 | 1280×720（验证采样）；代码支持自适应 1920×1080 与画质缩放 |
| 运行时错误 | `CONSOLE_ERRORS = 0`，`FAILED_REQS = 0`（全部 30 个 `.glb` 与纹理零 404） |

---

## 2. 真实运行时渲染统计（`renderer.info` 实测）

| 机位 / 场景 | Draw Calls | 三角面数 (Triangles) | 几何体缓冲 (Geometries) | 纹理对象 (Textures) |
| :--- | :---: | :---: | :---: | :---: |
| 默认探索视角（卓家外院 `[-16, 13.5]`） | **482 ~ 484** | **110,952 ~ 110,956** | **156** | **162** |
| 卓家内院 · 凝香阁遮挡机位（`[-16, -33.5]`） | **397 ~ 407** | **118,198 ~ 118,218** | **157** | **195** |

- **软件渲染实测表现**：在无 GPU 的 CPU 软件光栅化下，稳定推进约 20–23 FPS；在 11 万三角面与 ~400–480 Draw Calls 量级下，中端独立显卡（如 RTX 3050 Ti）通常可轻松余量运行，但**仍需在目标 Windows 独显设备上实机压测确认 1080P 60FPS**。

---

## 3. 已实现的渲染性能优化机制

1. **连续地形单次绘制 + Splatmap PBR 着色器**：整片 `140m × 120m` 地形（112×96 网格）合并为单个 Mesh + `terrain_splatmap.png` 4 通道权重混合，消除旧版数十块矩形地块与接缝。
2. **草叶实例化 (`THREE.InstancedMesh`)**：草地边缘植被合并为单个 `InstancedMesh` Draw Call，并自动避让石板道路、演武场与荷花池。
3. **资产复用与离线本地化**：30 个 `.glb` 模型在启动阶段并行预加载并缓存，`spawnGLB` 克隆复用几何缓冲与纹理；Three.js 及 Loader 全部本地托管于 `web3d/vendor/` 与 `web3d/utils/`，零外部 CDN 阻塞。
4. **阴影范围裁剪与昼夜动态调光**：`DirectionalLight` 阴影视锥锁定为 `±68m`（2048×2048），并设置 `normalBias = 0.08` 消除坡面阴影条纹。
5. **三档画质切换（`[ESC]` 设置面板）**：
   - **高画质**：`pixelRatio <= 2` + 实时阴影开启；
   - **中画质**：`pixelRatio = 1` + 实时阴影开启；
   - **低画质**：`pixelRatio = 0.8` + 关闭动态阴影，兼容核显/集显设备。
6. **后续扩图优化预留**：当从当前 `120m × 120m` 垂直切片扩展至 `800m × 800m` 全藤甲城时，需补充 32m Chunk 分块异步加载、静态建筑合批 / 建筑 `InstancedMesh` 与多级 LOD。
