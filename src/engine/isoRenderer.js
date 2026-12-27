import { ELEV_STEP_PX, gridToIso } from './isoMath.js';

const TERRAIN_STYLES = {
  grass: { top: '#8cae7a', topAlt: '#82a470', left: '#5d7350', right: '#4f6343', stroke: 'rgba(65,86,52,0.22)' },
  grass_city: { top: '#9ab389', topAlt: '#92ac81', left: '#6a7d5c', right: '#58694c', stroke: 'rgba(72,90,62,0.18)' },
  forest_floor: { top: '#537352', topAlt: '#4a6949', left: '#364d36', right: '#2c402c', stroke: 'rgba(32,48,32,0.28)' },
  dirt: { top: '#b8a27d', topAlt: '#ae9772', left: '#826f51', right: '#705f44', stroke: 'rgba(92,74,48,0.20)' },
  trail: { top: '#a28a65', topAlt: '#977f5b', left: '#756042', right: '#635137', stroke: 'rgba(78,62,38,0.24)' },
  road: { top: '#c9c2b2', topAlt: '#bfb8a7', left: '#8f8878', right: '#7a7466', stroke: 'rgba(90,85,74,0.25)' },
  flagstone: { top: '#bfc4b8', topAlt: '#b4baad', left: '#848a7e', right: '#70766b', stroke: 'rgba(75,82,72,0.26)' },
  jade_stone: { top: '#cbd8cc', topAlt: '#bfcfc1', left: '#879d8c', right: '#738778', stroke: 'rgba(64,96,76,0.26)' },
  gold_stone: { top: '#dcc99e', topAlt: '#d1bd90', left: '#a18c62', right: '#8c7953', stroke: 'rgba(116,92,48,0.26)' },
  arena: { top: '#d6ae82', topAlt: '#cb9f73', left: '#966b46', right: '#805a39', stroke: 'rgba(102,64,34,0.34)' },
  courtyard: { top: '#c6ccb9', topAlt: '#bdc3b0', left: '#878e7d', right: '#757b6c', stroke: 'rgba(84,92,76,0.20)' },
  courtyard_warm: { top: '#cfc0aa', topAlt: '#c5b59e', left: '#8f7d68', right: '#7a6b58', stroke: 'rgba(104,82,62,0.20)' },
  courtyard_cool: { top: '#bec2c9', topAlt: '#b4b8c0', left: '#80858f', right: '#6e737c', stroke: 'rgba(72,78,92,0.20)' },
  market: { top: '#ccbba0', topAlt: '#c2b094', left: '#8f7e65', right: '#7a6b55', stroke: 'rgba(98,82,60,0.24)' },
  bridge: { top: '#a89a84', topAlt: '#9e907a', left: '#756958', right: '#625849', stroke: 'rgba(70,60,48,0.36)' },
  water: { top: '#4e8a93', topAlt: '#468089', left: '#36656c', right: '#2c545a', stroke: 'rgba(210,242,246,0.16)' },
  cliff: { top: '#595f58', topAlt: '#4f554e', left: '#3b403a', right: '#2f332e', stroke: 'rgba(30,34,30,0.35)' },
  crimson_rock: { top: '#8c534a', topAlt: '#804a42', left: '#5e342e', right: '#4f2b26', stroke: 'rgba(56,24,20,0.32)' },
  dark_stone: { top: '#636870', topAlt: '#585d65', left: '#41454c', right: '#34383e', stroke: 'rgba(36,40,46,0.30)' },
  abyss_ring: { top: '#4b4559', topAlt: '#433d50', left: '#302b3a', right: '#24202d', stroke: 'rgba(130,96,170,0.25)' },
  blood_mud: { top: '#7f352f', topAlt: '#752f29', left: '#521f1c', right: '#421815', stroke: 'rgba(168,84,72,0.22)' },
  royal_pool: { top: '#c98838', topAlt: '#bf7c2c', left: '#8f5920', right: '#784819', stroke: 'rgba(248,224,132,0.34)' },
  sea: { top: '#3c7f91', topAlt: '#347486', left: '#295d6c', right: '#214c59', stroke: 'rgba(206,242,248,0.16)' },
  sand: { top: '#d9bc7e', topAlt: '#cfb072', left: '#9e824c', right: '#886e40', stroke: 'rgba(140,108,52,0.18)' },
  sand_stone: { top: '#cfb98e', topAlt: '#c4ad82', left: '#96825c', right: '#806e4d', stroke: 'rgba(112,92,58,0.25)' },
  marble: { top: '#e2e5de', topAlt: '#d7dcd4', left: '#a6afa4', right: '#8f988d', stroke: 'rgba(92,108,98,0.22)' },
};

function drawDiamond(ctx, cx, cy, hw, hh) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}

function drawIsoBox(ctx, cx, bottomY, hw, hh, height, topColor, leftColor, rightColor, stroke = 'rgba(0,0,0,0.2)') {
  const topY = bottomY - height;
  // 左面
  ctx.beginPath();
  ctx.moveTo(cx - hw, topY);
  ctx.lineTo(cx, topY + hh);
  ctx.lineTo(cx, bottomY + hh);
  ctx.lineTo(cx - hw, bottomY);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // 右面
  ctx.beginPath();
  ctx.moveTo(cx + hw, topY);
  ctx.lineTo(cx, topY + hh);
  ctx.lineTo(cx, bottomY + hh);
  ctx.lineTo(cx + hw, bottomY);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

  // 顶面
  drawDiamond(ctx, cx, topY, hw, hh);
  ctx.fillStyle = topColor;
  ctx.fill();
  ctx.stroke();
}

function drawChineseRoof(ctx, cx, baseY, hw, hh, roofH, color = '#2c6864', ridgeColor = '#d4aa48', overhang = 1.24) {
  const rhw = hw * overhang;
  const rhh = hh * overhang;
  const darkRoof = shadeHex(color, -26);
  const lightRoof = shadeHex(color, 18);

  // 阴影檐底
  ctx.beginPath();
  ctx.moveTo(cx, baseY - rhh);
  ctx.lineTo(cx + rhw, baseY);
  ctx.lineTo(cx, baseY + rhh);
  ctx.lineTo(cx - rhw, baseY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(20,24,22,0.34)';
  ctx.fill();

  const ridgeHalf = Math.max(8, hw * 0.42);
  const peakY = baseY - roofH;

  // 后右坡
  ctx.beginPath();
  ctx.moveTo(cx, baseY - rhh);
  ctx.lineTo(cx + rhw, baseY);
  ctx.lineTo(cx + ridgeHalf * 0.72, peakY + ridgeHalf * 0.14);
  ctx.lineTo(cx - ridgeHalf * 0.72, peakY - ridgeHalf * 0.14);
  ctx.closePath();
  ctx.fillStyle = lightRoof;
  ctx.fill();

  // 左前坡
  ctx.beginPath();
  ctx.moveTo(cx - rhw, baseY);
  ctx.lineTo(cx, baseY + rhh);
  ctx.lineTo(cx + ridgeHalf * 0.72, peakY + ridgeHalf * 0.14);
  ctx.lineTo(cx - ridgeHalf * 0.72, peakY - ridgeHalf * 0.14);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // 右前坡
  ctx.beginPath();
  ctx.moveTo(cx + rhw, baseY);
  ctx.lineTo(cx, baseY + rhh);
  ctx.lineTo(cx + ridgeHalf * 0.72, peakY + ridgeHalf * 0.14);
  ctx.closePath();
  ctx.fillStyle = darkRoof;
  ctx.fill();

  // 瓦垄线条
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(cx - rhw * t, baseY + rhh * (1 - t));
    ctx.lineTo(cx - ridgeHalf * 0.72 * t, peakY);
    ctx.stroke();
  }

  // 飞檐描边
  ctx.strokeStyle = 'rgba(25,22,18,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - rhw - 3, baseY - 2);
  ctx.quadraticCurveTo(cx - rhw * 0.5, baseY + rhh * 0.6, cx, baseY + rhh + 2);
  ctx.quadraticCurveTo(cx + rhw * 0.5, baseY + rhh * 0.6, cx + rhw + 3, baseY - 2);
  ctx.stroke();

  // 正脊金线与宝顶
  ctx.strokeStyle = ridgeColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - ridgeHalf * 0.72, peakY - ridgeHalf * 0.14);
  ctx.lineTo(cx + ridgeHalf * 0.72, peakY + ridgeHalf * 0.14);
  ctx.stroke();

  // 屋脊两端翘角吻兽
  ctx.fillStyle = ridgeColor;
  ctx.beginPath();
  ctx.arc(cx - ridgeHalf * 0.72, peakY - ridgeHalf * 0.14 - 2, 2.3, 0, Math.PI * 2);
  ctx.arc(cx + ridgeHalf * 0.72, peakY + ridgeHalf * 0.14 - 2, 2.3, 0, Math.PI * 2);
  ctx.fill();
}

function shadeHex(hex, delta) {
  if (!hex || !hex.startsWith('#')) return hex;
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

export class IsoRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.seedParticles(70);
  }

  seedParticles(count) {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.008 + Math.random() * 0.015,
        vy: 0.006 + Math.random() * 0.012,
        r: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { w: rect.width, h: rect.height, dpr };
  }

  render(state, timeSec) {
    const { w, h, dpr } = this.resize();
    const ctx = this.ctx;
    const map = state.map;
    if (!map) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 柔和宣纸天幕渐变背景
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (map.theme === 'forest-mystic') {
      bgGrad.addColorStop(0, '#c8d6cc');
      bgGrad.addColorStop(0.45, '#d5dfd4');
      bgGrad.addColorStop(1, '#bcc7be');
    } else if (map.theme === 'city-autumn') {
      bgGrad.addColorStop(0, '#e6dcc8');
      bgGrad.addColorStop(0.5, '#f0e9da');
      bgGrad.addColorStop(1, '#d9d3c0');
    } else if (map.theme === 'blood-swamp') {
      bgGrad.addColorStop(0, '#cfc0bd');
      bgGrad.addColorStop(0.5, '#ddd1ce');
      bgGrad.addColorStop(1, '#c2b0ac');
    } else if (map.theme === 'desert-island') {
      bgGrad.addColorStop(0, '#d2e2e8');
      bgGrad.addColorStop(0.5, '#ebe5d4');
      bgGrad.addColorStop(1, '#cfdce0');
    } else if (map.theme === 'imperial-jade') {
      bgGrad.addColorStop(0, '#d6e3df');
      bgGrad.addColorStop(0.5, '#ebe7db');
      bgGrad.addColorStop(1, '#d0dbd6');
    } else {
      bgGrad.addColorStop(0, '#dbe6de');
      bgGrad.addColorStop(0.5, '#eae7dc');
      bgGrad.addColorStop(1, '#d7dfd4');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 背景远山剪影（淡墨山水氛围）
    this.drawBackdropMountains(ctx, w, h, map.theme, timeSec);

    // 相机变换
    ctx.save();
    ctx.translate(w * 0.5 + state.camera.x, h * 0.5 + state.camera.y);
    ctx.scale(state.camera.zoom, state.camera.zoom);

    const tw = map.tileWidth;
    const th = map.tileHeight;
    const hw = tw * 0.5;
    const hh = th * 0.5;

    // 1. 地形菱形层（按对角线由远及近绘制）
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const terrain = map.tiles[y][x];
        const elev = map.elevations[y][x];
        const style = TERRAIN_STYLES[terrain] || TERRAIN_STYLES.grass;
        const pos = gridToIso(x, y, elev, tw, th);
        const cx = pos.x;
        const cy = pos.y + hh;

        const alt = (x + y) % 2 === 0;
        let topFill = alt ? style.top : style.topAlt;

        // 水面 / 海浪 / 血沼 / 皇元池动态波光
        if (terrain === 'water') {
          const wave = Math.sin(timeSec * 2.1 + x * 0.8 + y * 0.6) * 0.5 + 0.5;
          topFill = wave > 0.65 ? '#5c9ba4' : alt ? '#4c8891' : '#457e87';
        } else if (terrain === 'sea') {
          const wave = Math.sin(timeSec * 1.7 + x * 0.55 + y * 0.45) * 0.5 + 0.5;
          topFill = wave > 0.7 ? '#4d93a6' : alt ? '#3c7f91' : '#357485';
        } else if (terrain === 'blood_mud') {
          const bubble = Math.sin(timeSec * 1.9 + x * 1.1 + y * 0.9) * 0.5 + 0.5;
          topFill = bubble > 0.72 ? '#913c35' : alt ? '#7c342e' : '#702d28';
        } else if (terrain === 'royal_pool') {
          const shimmer = Math.sin(timeSec * 3.0 + x * 0.9 - y * 0.7) * 0.5 + 0.5;
          topFill = shimmer > 0.6 ? '#e0a243' : '#c67d2d';
        }

        // 高程侧面裙边
        const skirt = elev > 0 ? elev * ELEV_STEP_PX + 10 : terrain === 'water' || terrain === 'sea' || terrain === 'blood_mud' ? 6 : 8;
        ctx.beginPath();
        ctx.moveTo(cx - hw, cy);
        ctx.lineTo(cx, cy + hh);
        ctx.lineTo(cx, cy + hh + skirt);
        ctx.lineTo(cx - hw, cy + skirt);
        ctx.closePath();
        ctx.fillStyle = style.left;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx + hw, cy);
        ctx.lineTo(cx, cy + hh);
        ctx.lineTo(cx, cy + hh + skirt);
        ctx.lineTo(cx + hw, cy + skirt);
        ctx.closePath();
        ctx.fillStyle = style.right;
        ctx.fill();

        // 瓦片顶面
        drawDiamond(ctx, cx, cy, hw + 0.4, hh + 0.4);
        ctx.fillStyle = topFill;
        ctx.fill();

        if (state.showDebug || terrain === 'road' || terrain === 'jade_stone' || terrain === 'flagstone' || terrain === 'arena' || terrain === 'gold_stone') {
          ctx.strokeStyle = state.showDebug ? 'rgba(30,52,48,0.28)' : style.stroke;
          ctx.lineWidth = state.showDebug ? 0.9 : 0.7;
          ctx.stroke();
        }

        // 调试：不可通行红斜阴影
        if (state.showDebug && !map.walkable[y][x]) {
          drawDiamond(ctx, cx, cy, hw * 0.86, hh * 0.86);
          ctx.fillStyle = 'rgba(182, 54, 48, 0.28)';
          ctx.fill();
        }

        // 调试：Chunk 分块边界（按 game_design.chunk_size）
        const cSize = map.game_design?.chunk_size || 32;
        if (state.showDebug && (x % cSize === 0 || y % cSize === 0)) {
          ctx.strokeStyle = 'rgba(202, 138, 28, 0.72)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          if (x % cSize === 0) {
            ctx.moveTo(cx - hw, cy);
            ctx.lineTo(cx, cy - hh);
          }
          if (y % cSize === 0) {
            ctx.moveTo(cx, cy - hh);
            ctx.lineTo(cx + hw, cy);
          }
          ctx.stroke();
        }

        // 调试：分区着色
        if (state.showDebug && map.zoneIds[y][x]) {
          const z = map.zonesById.get(map.zoneIds[y][x]);
          if (z) {
            drawDiamond(ctx, cx, cy, hw * 0.94, hh * 0.94);
            ctx.fillStyle = z.color;
            ctx.fill();
          }
        }

        // 水面荷叶点缀
        if (terrain === 'water' && (x * 7 + y * 13) % 19 === 0) {
          ctx.fillStyle = 'rgba(92, 148, 96, 0.72)';
          ctx.beginPath();
          ctx.ellipse(cx + ((x % 3) - 1) * 7, cy + ((y % 2) * 3 - 1), 5, 2.6, 0, 0, Math.PI * 1.85);
          ctx.fill();
        }

        // 悬停格高亮
        if (state.hoverTile && state.hoverTile.x === x && state.hoverTile.y === y) {
          drawDiamond(ctx, cx, cy, hw * 0.92, hh * 0.92);
          ctx.strokeStyle = map.walkable[y][x] ? '#f2d06b' : '#e0675c';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = map.walkable[y][x] ? 'rgba(242, 208, 107, 0.22)' : 'rgba(224, 103, 92, 0.18)';
          ctx.fill();
        }
      }
    }

    // 2. 地面传送阵纹 + A* 寻路轨迹
    for (const p of map.portals) {
      const elev = map.elevations[Math.round(p.y)]?.[Math.round(p.x)] || 0;
      const pt = gridToIso(p.x, p.y, elev, tw, th);
      const pulse = 0.7 + Math.sin(timeSec * 3.2) * 0.3;
      ctx.save();
      ctx.translate(pt.x, pt.y + hh);
      ctx.scale(1, 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 26 + pulse * 6, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.42 + pulse * 0.35;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.restore();
    }

    if (state.path && state.path.length > 0) {
      ctx.save();
      for (let i = 0; i < state.path.length; i++) {
        const node = state.path[i];
        const elev = map.elevations[node.y][node.x] || 0;
        const pt = gridToIso(node.x, node.y, elev, tw, th);
        const isLast = i === state.path.length - 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y + hh, isLast ? 5.2 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isLast ? '#e7b84b' : 'rgba(47, 122, 109, 0.78)';
        ctx.fill();
        if (isLast) {
          ctx.strokeStyle = '#fff9e6';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. 构建可排序渲染队列（墙体 + 建筑 + 树木 + NPC + 主角）
    const drawList = [];

    for (const [key, wallStyle] of map.wallTiles.entries()) {
      const [wx, wy] = key.split(',').map(Number);
      const elev = map.elevations[wy][wx] || 0;
      drawList.push({
        depth: wx + wy,
        draw: () => this.drawWallTile(ctx, wx, wy, elev, wallStyle, tw, th),
      });
    }

    for (const b of map.buildings) {
      const bw = b.w || 1;
      const bh = b.h || 1;
      const anchorX = b.x + bw - 0.5;
      const anchorY = b.y + bh - 0.5;
      const elev = map.elevations[Math.min(map.height - 1, b.y + bh - 1)]?.[Math.min(map.width - 1, b.x + bw - 1)] || 0;
      drawList.push({
        depth: ['vortex', 'royal_pool', 'island_core', 'airship_dock'].includes(b.type)
          ? anchorX + anchorY - 1.5
          : anchorX + anchorY + 0.08,
        draw: () => this.drawBuilding(ctx, b, elev, tw, th, timeSec, state),
      });
    }

    for (const t of map.trees) {
      const elev = map.elevations[t.y]?.[t.x] || 0;
      drawList.push({
        depth: t.x + t.y + 0.12,
        draw: () => this.drawTree(ctx, t, elev, tw, th, timeSec),
      });
    }

    for (const npc of map.npcs) {
      const elev = map.elevations[Math.round(npc.y)]?.[Math.round(npc.x)] || 0;
      drawList.push({
        depth: npc.x + npc.y + 0.25,
        draw: () => this.drawNpc(ctx, npc, elev, tw, th, timeSec),
      });
    }

    // 主角 卓文
    const px = state.player.x;
    const py = state.player.y;
    const pElev = this.sampleElevation(map, px, py);
    drawList.push({
      depth: px + py + 0.28,
      draw: () => this.drawPlayer(ctx, state.player, pElev, tw, th, timeSec, state),
    });

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) item.draw();

    // 4. 建筑/地标浮动铭牌（保持适度清晰，避免杂乱）
    this.drawLabels(ctx, map, tw, th, state);

    // 5. 乘风号龙头飞舟（藤甲城上空）
    if (map.ambient?.airship?.enabled) {
      this.drawAirship(ctx, map, tw, th, timeSec, state.airshipBoost);
    }

    ctx.restore(); // 结束相机变换

    // 6. 前景粒子（花瓣 / 荧光孢子）与轻微暖雾氛围
    if (!state.reducedMotion) {
      this.drawParticles(ctx, w, h, map.ambient?.particle || 'petal', timeSec);
    }

    ctx.restore(); // 结束 DPR
  }

  sampleElevation(map, gx, gy) {
    const ix = Math.max(0, Math.min(map.width - 1, Math.round(gx)));
    const iy = Math.max(0, Math.min(map.height - 1, Math.round(gy)));
    return map.elevations[iy][ix] || 0;
  }

  drawBackdropMountains(ctx, w, h, theme, t) {
    const drift = Math.sin(t * 0.08) * 18;
    const base = theme === 'forest-mystic' ? 'rgba(66, 92, 78, 0.14)' : 'rgba(72, 108, 98, 0.12)';
    const far = theme === 'forest-mystic' ? 'rgba(92, 118, 106, 0.10)' : 'rgba(104, 134, 126, 0.09)';

    ctx.save();
    ctx.fillStyle = far;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.42);
    for (let x = 0; x <= w + 120; x += 120) {
      const y = h * 0.24 + Math.sin(x * 0.006 + 1.2) * 44 + Math.cos(x * 0.013) * 20;
      ctx.lineTo(x + drift * 0.4, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    for (let x = 0; x <= w + 90; x += 90) {
      const y = h * 0.36 + Math.sin(x * 0.008) * 32 + Math.cos(x * 0.019 + 0.8) * 18;
      ctx.lineTo(x - drift * 0.6, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawWallTile(ctx, gx, gy, elev, style, tw, th) {
    const pt = gridToIso(gx, gy, elev, tw, th);
    const hw = tw * 0.5;
    const hh = th * 0.5;
    const bottomY = pt.y + hh;
    if (style === 'courtyard_wall') {
      drawIsoBox(ctx, pt.x, bottomY, hw * 0.88, hh * 0.88, 22, '#5a6e66', '#ebe6d8', '#d7d1c1', 'rgba(62,72,66,0.28)');
      // 黛瓦压顶
      drawIsoBox(ctx, pt.x, bottomY - 22, hw * 0.96, hh * 0.96, 4, '#41524c', '#32403c', '#293531', 'rgba(20,28,24,0.35)');
    } else {
      // 藤甲城青灰厚城墙 + 垛口
      drawIsoBox(ctx, pt.x, bottomY, hw, hh, 40, '#969a8d', '#7b8075', '#64685f', 'rgba(40,44,38,0.36)');
      drawIsoBox(ctx, pt.x - 10, bottomY - 40, 8, 4, 8, '#a4a89b', '#7b8075', '#62665d');
      drawIsoBox(ctx, pt.x + 10, bottomY - 40, 8, 4, 8, '#a4a89b', '#7b8075', '#62665d');
    }
  }

  drawBuilding(ctx, b, elev, tw, th, t, state) {
    const bw = b.w || 1;
    const bh = b.h || 1;
    const centerGX = b.x + (bw - 1) * 0.5;
    const centerGY = b.y + (bh - 1) * 0.5;
    const pt = gridToIso(centerGX, centerGY, elev, tw, th);
    const cx = pt.x;
    const cy = pt.y + th * 0.5;
    const hw = (tw * 0.5) * ((bw + bh) * 0.44);
    const hh = (th * 0.5) * ((bw + bh) * 0.44);

    if (b.type === 'gate') {
      const span = Math.max(bw, bh);
      const isVertical = bh > bw;
      const ghw = isVertical ? 26 : span * 30;
      const ghh = isVertical ? span * 15 : 14;
      drawIsoBox(ctx, cx, cy, ghw * 0.85, ghh * 0.85, 42, '#5a4e46', '#7b3e33', '#632e25');
      // 洞口阴影
      ctx.fillStyle = '#241a18';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 14, 16, 0, Math.PI, 0, false);
      ctx.lineTo(cx + 14, cy + 12);
      ctx.lineTo(cx - 14, cy + 12);
      ctx.closePath();
      ctx.fill();
      drawChineseRoof(ctx, cx, cy - 42, ghw * 0.95, ghh * 0.95, 24, b.color || '#8f3d32', '#d7af4c', 1.25);
      return;
    }

    if (b.type === 'watchtower') {
      drawIsoBox(ctx, cx, cy, 26, 13, 52, '#8b8f82', '#6f746a', '#595d55');
      drawIsoBox(ctx, cx, cy - 52, 22, 11, 20, '#dcd2bd', '#a14f3d', '#823f30');
      drawChineseRoof(ctx, cx, cy - 72, 26, 13, 22, '#3a4e4c', '#d4aa48', 1.3);
      return;
    }

    if (b.type === 'pagoda') {
      drawIsoBox(ctx, cx, cy, hw * 0.9, hh * 0.9, 10, '#d2cebe', '#9b9687', '#827e70');
      let curY = cy - 10;
      const levels = b.levels || 3;
      for (let i = 0; i < levels; i++) {
        const s = 1 - i * 0.19;
        drawIsoBox(ctx, cx, curY, hw * 0.62 * s, hh * 0.62 * s, 26, '#e8e2d2', '#8f3d32', '#702f27');
        // 窗格
        ctx.fillStyle = '#33241d';
        ctx.fillRect(cx - 5 * s, curY - 14, 10 * s, 10);
        drawChineseRoof(ctx, cx, curY - 26, hw * 0.72 * s, hh * 0.72 * s, 18 * s, b.roof || '#2d6f6a', '#d7af4c', 1.28);
        curY -= 26 + 14 * s;
      }
      // 塔刹
      ctx.strokeStyle = '#d9b150';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, curY + 2);
      ctx.lineTo(cx, curY - 18);
      ctx.stroke();
      ctx.fillStyle = '#f2cf6c';
      ctx.beginPath();
      ctx.arc(cx, curY - 18, 3.2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (b.type === 'palace' || b.type === 'guild_hall' || b.type.startsWith('hall_')) {
      const roofMap = {
        palace: '#255a66',
        guild_hall: '#a67624',
        hall_jade: '#2c6f63',
        hall_cinnabar: '#8f3d32',
        hall_slate: '#4f5770',
      };
      const wallL = b.type === 'guild_hall' ? '#ebd9b3' : '#eae4d6';
      const wallR = b.type === 'guild_hall' ? '#d4bd91' : '#d2cbb9';
      drawIsoBox(ctx, cx, cy, hw * 0.96, hh * 0.96, 10, '#cfd4c8', '#9ea597', '#848b7e');
      drawIsoBox(ctx, cx, cy - 10, hw * 0.80, hh * 0.80, 34, wallL, wallL, wallR);
      // 朱柱与匾额
      ctx.fillStyle = b.type === 'hall_slate' ? '#484861' : '#8f372d';
      ctx.fillRect(cx - 16, cy - 38, 4, 28);
      ctx.fillRect(cx + 12, cy - 38, 4, 28);
      ctx.fillStyle = '#33221a';
      ctx.fillRect(cx - 9, cy - 30, 18, 20);
      ctx.fillStyle = '#c89b3c';
      ctx.fillRect(cx - 11, cy - 37, 22, 6);
      // 悬灯
      const sway = Math.sin(t * 2.2 + b.x) * 1.5;
      ctx.fillStyle = '#d94832';
      ctx.beginPath();
      ctx.arc(cx - 18 + sway, cy - 28, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 18 + sway, cy - 28, 3.2, 0, Math.PI * 2);
      ctx.fill();

      drawChineseRoof(ctx, cx, cy - 44, hw * 0.88, hh * 0.88, 24, b.roof || roofMap[b.type], '#dfb554', 1.24);
      if (b.levels >= 2) {
        drawIsoBox(ctx, cx, cy - 58, hw * 0.56, hh * 0.56, 20, wallL, wallL, wallR);
        drawChineseRoof(ctx, cx, cy - 78, hw * 0.65, hh * 0.65, 22, b.roof || roofMap[b.type], '#e5c15f', 1.28);
      }
      return;
    }

    if (b.type === 'pavilion' || b.type === 'pavilion_old') {
      const old = b.type === 'pavilion_old';
      drawIsoBox(ctx, cx, cy, hw * 0.78, hh * 0.78, 24, old ? '#a59a86' : '#e6dfd0', old ? '#948671' : '#dfd7c5', old ? '#786b59' : '#c6beaa');
      ctx.fillStyle = old ? '#4a3d31' : '#7a352b';
      ctx.fillRect(cx - 5, cy - 16, 10, 14);
      drawChineseRoof(ctx, cx, cy - 24, hw * 0.88, hh * 0.88, 17, old ? '#63685c' : b.roof || '#38766d', old ? '#968f78' : '#d2a84b', 1.26);
      return;
    }

    if (b.type === 'stall') {
      drawIsoBox(ctx, cx, cy, 18, 9, 10, '#c7a473', '#99774d', '#7d5f3c');
      ctx.strokeStyle = '#6c4d2e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 8);
      ctx.lineTo(cx - 14, cy - 22);
      ctx.moveTo(cx + 14, cy - 8);
      ctx.lineTo(cx + 14, cy - 22);
      ctx.stroke();
      drawDiamond(ctx, cx, cy - 22, 20, 11);
      ctx.fillStyle = b.roof || '#2f7a6d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,22,16,0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      return;
    }

    if (b.type === 'stele_soul') {
      const awaken = state.steleAwakened;
      const pulse = Math.sin(t * 4) * 0.5 + 0.5;
      // 石座
      drawIsoBox(ctx, cx, cy, 20, 10, 8, '#b5bdb4', '#868f85', '#6e766e');
      if (awaken) {
        const g = ctx.createRadialGradient(cx, cy - 34, 4, cx, cy - 34, 46 + pulse * 14);
        g.addColorStop(0, 'rgba(255, 224, 118, 0.85)');
        g.addColorStop(0.5, 'rgba(58, 178, 138, 0.35)');
        g.addColorStop(1, 'rgba(58, 178, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 34, 58, 0, Math.PI * 2);
        ctx.fill();
      }
      // 碑体
      drawIsoBox(ctx, cx, cy - 8, 12, 6, 46, awaken ? '#f3dc8d' : '#73827a', awaken ? '#489b82' : '#58665f', awaken ? '#357864' : '#46524b');
      // 符文裂隙
      ctx.strokeStyle = awaken ? '#fff2b2' : '#8ed1b8';
      ctx.lineWidth = awaken ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - 48);
      ctx.lineTo(cx + 3, cy - 34);
      ctx.lineTo(cx - 3, cy - 20);
      ctx.stroke();
      return;
    }

    if (b.type === 'monolith') {
      drawIsoBox(ctx, cx, cy, 22, 11, 10, '#cfd8cd', '#8f9c8f', '#768276');
      drawIsoBox(ctx, cx, cy - 10, 14, 7, 54, '#e6d39c', '#9db3a5', '#7e9487');
      const glow = 0.55 + Math.sin(t * 2.6) * 0.3;
      ctx.fillStyle = `rgba(235, 194, 88, ${glow})`;
      ctx.beginPath();
      ctx.arc(cx, cy - 66, 6.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (b.type === 'cauldron') {
      ctx.fillStyle = '#475248';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 10, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 10, 5, 12, '#6f7e6c', '#546152', '#424d40');
      // 淡淡青烟
      const rise = (t * 16) % 24;
      ctx.fillStyle = `rgba(230, 240, 232, ${0.42 - rise * 0.015})`;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(t * 2 + b.x) * 3, cy - 16 - rise, 4 + rise * 0.16, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (b.type === 'blood_rock') {
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.85, cy + 4);
      ctx.lineTo(cx - hw * 0.45, cy - 42);
      ctx.lineTo(cx + 2, cy - 54);
      ctx.lineTo(cx + hw * 0.65, cy - 26);
      ctx.lineTo(cx + hw * 0.8, cy + 6);
      ctx.closePath();
      ctx.fillStyle = '#8b322c';
      ctx.fill();
      ctx.strokeStyle = '#4f1b17';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 2, cy - 54);
      ctx.lineTo(cx + hw * 0.65, cy - 26);
      ctx.lineTo(cx + hw * 0.8, cy + 6);
      ctx.lineTo(cx, cy + 12);
      ctx.closePath();
      ctx.fillStyle = '#68211c';
      ctx.fill();

      // 血纹高亮
      ctx.strokeStyle = 'rgba(238, 126, 108, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 32);
      ctx.lineTo(cx - 2, cy - 14);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.stroke();
      return;
    }

    if (b.type === 'campfire') {
      ctx.fillStyle = '#5c4028';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const f = Math.sin(t * 10) * 3;
      const g = ctx.createRadialGradient(cx, cy - 8, 2, cx, cy - 8, 28 + f);
      g.addColorStop(0, 'rgba(255, 198, 92, 0.65)');
      g.addColorStop(1, 'rgba(255, 120, 48, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8682c';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy);
      ctx.quadraticCurveTo(cx, cy - 22 - f, cx + 7, cy);
      ctx.fill();
      ctx.fillStyle = '#ffd56b';
      ctx.beginPath();
      ctx.moveTo(cx - 3.5, cy);
      ctx.quadraticCurveTo(cx, cy - 13 - f * 0.6, cx + 3.5, cy);
      ctx.fill();
      return;
    }

    if (b.type === 'chest') {
      drawIsoBox(ctx, cx, cy, 12, 6, 10, '#c89b3c', '#82562d', '#684320', '#422912');
      if (!state.bloodLooted) {
        const g = Math.sin(t * 4.5) * 0.35 + 0.65;
        ctx.fillStyle = `rgba(248, 220, 124, ${g})`;
        ctx.beginPath();
        ctx.arc(cx, cy - 16, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (b.type === 'ruin_pillar') {
      drawIsoBox(ctx, cx, cy, 13, 7, 36, '#878b84', '#696e68', '#545853');
      drawIsoBox(ctx, cx, cy - 36, 10, 5, 6, '#969c92', '#70756e', '#595e58');
      return;
    }

    if (b.type === 'vortex') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.52);
      const rad = state.tianshaActive ? 66 : 52;
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, rad);
      g.addColorStop(0, '#12081c');
      g.addColorStop(0.45, state.tianshaActive ? '#7f3da8' : '#4a2b63');
      g.addColorStop(0.75, state.tianshaActive ? 'rgba(232,188,82,0.5)' : 'rgba(130,86,162,0.35)');
      g.addColorStop(1, 'rgba(70,40,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();

      // 旋涡符环
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate(t * (0.9 + i * 0.4) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = i === 1 && state.tianshaActive ? '#f2cc6c' : 'rgba(196,154,235,0.68)';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, 20 + i * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (b.type === 'beacon') {
      drawIsoBox(ctx, cx, cy, 10, 5, 28, '#959d93', '#71786f', '#5a6058');
      ctx.strokeStyle = '#c4963c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28);
      ctx.lineTo(cx, cy - 42);
      ctx.stroke();
      ctx.fillStyle = '#d4a644';
      ctx.beginPath();
      ctx.arc(cx, cy - 43, 4.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (b.type === 'spell_tower') {
      drawIsoBox(ctx, cx, cy, hw * 0.96, hh * 0.96, 12, '#cbd5d2', '#829496', '#69787a');
      let curY = cy - 12;
      const levels = b.levels || 4;
      for (let i = 0; i < levels; i++) {
        const s = 1 - i * 0.16;
        drawIsoBox(ctx, cx, curY, hw * 0.56 * s, hh * 0.56 * s, 26, '#e2e9e6', '#3e6e78', '#2d535c');
        ctx.fillStyle = state.spellTowerActive ? '#f7df8d' : '#9ee5ec';
        ctx.fillRect(cx - 4 * s, curY - 15, 8 * s, 10);
        drawChineseRoof(ctx, cx, curY - 26, hw * 0.68 * s, hh * 0.68 * s, 17 * s, b.roof || '#2d6f7a', '#e6c25e', 1.3);
        curY -= 26 + 12 * s;
      }
      // 精神力禁制光罩
      const glow = 0.22 + (state.spellTowerActive ? 0.22 : 0) + Math.sin(t * 2.4) * 0.08;
      ctx.save();
      ctx.strokeStyle = state.spellTowerActive ? `rgba(242, 206, 104, ${glow + 0.35})` : `rgba(116, 208, 222, ${glow + 0.28})`;
      ctx.fillStyle = state.spellTowerActive ? `rgba(242, 206, 104, ${glow * 0.35})` : `rgba(116, 208, 222, ${glow * 0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 68, hw * 0.92, 92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (b.type === 'royal_pool') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.52);
      const rMax = state.royalPoolActive ? 68 : 54;
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, rMax);
      g.addColorStop(0, '#fff2b0');
      g.addColorStop(0.38, '#e39632');
      g.addColorStop(0.72, 'rgba(176, 56, 44, 0.72)');
      g.addColorStop(1, 'rgba(176, 56, 44, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rMax, 0, Math.PI * 2);
      ctx.fill();

      // 三滴九轮皇极境精血光珠
      for (let i = 0; i < 3; i++) {
        const ang = t * (state.royalPoolActive ? 2.1 : 1.0) + (i * Math.PI * 2) / 3;
        const rr = state.royalPoolActive ? 28 : 20;
        ctx.fillStyle = i === 0 ? '#ffe78a' : '#d94832';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rr, Math.sin(ang) * rr, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff9df';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (b.type === 'island_core') {
      const cap = state.islandCoreCaptured;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.52);
      const r = cap ? 64 : 48;
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
      g.addColorStop(0, cap ? '#fff6c4' : '#ffe29c');
      g.addColorStop(0.55, cap ? 'rgba(60, 178, 152, 0.55)' : 'rgba(196, 146, 48, 0.45)');
      g.addColorStop(1, 'rgba(196, 146, 48, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cap ? '#78f0cc' : '#e8be5a';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 7]);
      ctx.rotate(t * (cap ? 1.8 : 0.7));
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawIsoBox(ctx, cx, cy, 14, 7, cap ? 44 : 30, cap ? '#f9e69a' : '#d8b768', '#997a38', '#785e28');
      return;
    }

    if (b.type === 'yuanqi_tower') {
      drawIsoBox(ctx, cx, cy, hw * 0.98, hh * 0.98, 14, '#dfe6de', '#9aa69e', '#7e8a82');
      let curY = cy - 14;
      const levels = b.levels || 5;
      for (let i = 0; i < levels; i++) {
        const s = 1 - i * 0.14;
        drawIsoBox(ctx, cx, curY, hw * 0.56 * s, hh * 0.56 * s, 26, '#e9ece6', '#2c6f63', '#1f544b');
        ctx.fillStyle = state.yuanqiTowerActive ? '#ffe48c' : '#a8e2ce';
        ctx.fillRect(cx - 4.5 * s, curY - 14, 9 * s, 10);
        drawChineseRoof(ctx, cx, curY - 26, hw * 0.7 * s, hh * 0.7 * s, 16 * s, b.roof || '#236b61', '#e5c15f', 1.28);
        curY -= 26 + 11 * s;
      }
      // 虚空光幕与元气光环
      if (state.yuanqiTowerActive) {
        const pulse = Math.sin(t * 3.2) * 8;
        ctx.save();
        ctx.strokeStyle = 'rgba(242, 206, 98, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 82, 56 + pulse, 18 + pulse * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#e5be5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, curY + 2);
      ctx.lineTo(cx, curY - 20);
      ctx.stroke();
      ctx.fillStyle = '#ffdf78';
      ctx.beginPath();
      ctx.arc(cx, curY - 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (b.type === 'airship_dock') {
      drawIsoBox(ctx, cx, cy, hw * 0.9, hh * 0.9, 6, '#b8986c', '#82643f', '#6b5030');
      ctx.strokeStyle = '#e0b756';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 6, 30, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawTree(ctx, tree, elev, tw, th, t) {
    const pt = gridToIso(tree.x, tree.y, elev, tw, th);
    const cx = pt.x;
    const cy = pt.y + th * 0.5;
    const sway = Math.sin(t * 1.4 + tree.x * 0.7 + tree.y * 0.4) * 2.2;

    // 树影
    ctx.fillStyle = 'rgba(26, 36, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 树干
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + sway * 0.4, cy - 16, cx + sway, cy - 28);
    ctx.stroke();

    if (tree.kind === 'pine' || tree.kind === 'dark_pine') {
      const c1 = tree.kind === 'dark_pine' ? '#234237' : '#2e5d4a';
      const c2 = tree.kind === 'dark_pine' ? '#2f5446' : '#3d745c';
      for (let i = 0; i < 3; i++) {
        const yOff = -20 - i * 11;
        const r = 20 - i * 4.5;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.moveTo(cx + sway, cy + yOff - 16);
        ctx.lineTo(cx + sway + r, cy + yOff + 4);
        ctx.lineTo(cx + sway - r, cy + yOff + 4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (tree.kind === 'peach') {
      ctx.fillStyle = '#d98c96';
      ctx.beginPath();
      ctx.arc(cx + sway - 7, cy - 28, 12, 0, Math.PI * 2);
      ctx.arc(cx + sway + 8, cy - 26, 11, 0, Math.PI * 2);
      ctx.arc(cx + sway, cy - 35, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2bcc3';
      ctx.beginPath();
      ctx.arc(cx + sway - 3, cy - 36, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (tree.kind === 'maple') {
      ctx.fillStyle = '#b4533c';
      ctx.beginPath();
      ctx.arc(cx + sway - 8, cy - 27, 11, 0, Math.PI * 2);
      ctx.arc(cx + sway + 8, cy - 27, 11, 0, Math.PI * 2);
      ctx.arc(cx + sway, cy - 35, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97a4a';
      ctx.beginPath();
      ctx.arc(cx + sway + 2, cy - 37, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 灵柳
      ctx.fillStyle = '#5c946e';
      ctx.beginPath();
      ctx.arc(cx + sway, cy - 30, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 148, 110, 0.78)';
      ctx.lineWidth = 1.8;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + sway + i * 5, cy - 26);
        ctx.quadraticCurveTo(cx + sway * 1.6 + i * 6, cy - 14, cx + sway * 2 + i * 5, cy - 5);
        ctx.stroke();
      }
    }
  }

  drawNpc(ctx, npc, elev, tw, th, t) {
    const pt = gridToIso(npc.x, npc.y, elev, tw, th);
    const cx = pt.x;
    const cy = pt.y + th * 0.5;
    const bob = Math.sin(t * 2.5 + npc.x) * 1.2;

    ctx.fillStyle = 'rgba(20, 26, 22, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 衣袍
    ctx.fillStyle = npc.color || '#4f6268';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + bob);
    ctx.lineTo(cx - 4, cy - 18 + bob);
    ctx.lineTo(cx + 4, cy - 18 + bob);
    ctx.lineTo(cx + 7, cy + bob);
    ctx.closePath();
    ctx.fill();

    // 头部与发髻
    ctx.fillStyle = '#f2d9bf';
    ctx.beginPath();
    ctx.arc(cx, cy - 23 + bob, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#262321';
    ctx.beginPath();
    ctx.arc(cx, cy - 25.5 + bob, 4.6, Math.PI, 0);
    ctx.fill();
  }

  drawPlayer(ctx, player, elev, tw, th, t, state) {
    const pt = gridToIso(player.x, player.y, elev, tw, th);
    const cx = pt.x;
    const cy = pt.y + th * 0.5;
    const walking = state.player.moving;
    const bob = walking ? Math.abs(Math.sin(t * 11)) * -4 : Math.sin(t * 2.8) * 1.2;

    // 玉鼎铠魂光环
    ctx.save();
    ctx.translate(cx, cy + 2);
    ctx.scale(1, 0.5);
    const auraR = state.steleAwakened ? 24 + Math.sin(t * 5) * 4 : 15;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.strokeStyle = state.steleAwakened ? '#f2cc5c' : 'rgba(47, 162, 134, 0.85)';
    ctx.lineWidth = state.steleAwakened ? 3 : 2;
    ctx.stroke();
    ctx.restore();

    // 脚底阴影
    ctx.fillStyle = 'rgba(18, 28, 24, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 卓文青白长袍 + 金边披帛
    ctx.fillStyle = '#f4f2ea';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + bob);
    ctx.lineTo(cx - 5, cy - 22 + bob);
    ctx.lineTo(cx + 5, cy - 22 + bob);
    ctx.lineTo(cx + 8, cy + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#266b60';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 青衫外襟与金带
    ctx.fillStyle = '#2f7a6d';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 21 + bob);
    ctx.lineTo(cx, cy - 11 + bob);
    ctx.lineTo(cx + 5, cy - 21 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9ae4e';
    ctx.fillRect(cx - 6, cy - 11 + bob, 12, 2.5);

    // 头部与发冠
    ctx.fillStyle = '#f7e0c6';
    ctx.beginPath();
    ctx.arc(cx, cy - 27 + bob, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#232224';
    ctx.beginPath();
    ctx.arc(cx, cy - 29.5 + bob, 5.6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d9ae4e';
    ctx.fillRect(cx - 2.5, cy - 36 + bob, 5, 3);
  }

  drawLabels(ctx, map, tw, th, state) {
    ctx.save();
    ctx.textAlign = 'center';
    const items = [];

    // 1. 主角 卓文（最高优先级）
    const pElev = this.sampleElevation(map, state.player.x, state.player.y);
    const ppt = gridToIso(state.player.x, state.player.y, pElev, tw, th);
    items.push({
      priority: 3,
      kind: 'player',
      text: '卓文',
      x: ppt.x,
      y: ppt.y - 38,
      h: 18,
      font: '700 11px "PingFang SC", "Noto Sans SC", sans-serif',
      fill: 'rgba(20, 48, 42, 0.92)',
      stroke: '#e5be5e',
      color: '#f7e7ba',
      lineW: 1.3,
    });

    // 2. 地标铭牌
    for (const lm of map.landmarks) {
      const elev = map.elevations[Math.round(lm.y)]?.[Math.round(lm.x)] || 0;
      const pt = gridToIso(lm.x, lm.y, elev, tw, th);
      const isActive = state.selectedLandmarkId === lm.id;
      const isNear = state.nearbyLandmarkId === lm.id;
      const ly = pt.y - (lm.category === '核心地标' || lm.category === '核心交互' ? 66 : 52);
      items.push({
        priority: isActive || isNear ? 2.5 : 2,
        kind: 'landmark',
        text: lm.name.split(' · ')[0].split('（')[0],
        x: pt.x,
        y: ly,
        h: 20,
        font: '600 11px "PingFang SC", "Noto Sans SC", sans-serif',
        fill: isActive
          ? 'rgba(184, 135, 44, 0.96)'
          : isNear
            ? 'rgba(43, 122, 105, 0.94)'
            : 'rgba(246, 242, 230, 0.90)',
        stroke: isActive ? '#fff2c2' : isNear ? '#d9f2e7' : 'rgba(54, 72, 64, 0.45)',
        color: isActive || isNear ? '#fffdf6' : '#24352f',
        lineW: isActive || isNear ? 1.6 : 1,
      });
    }

    // 3. NPC 铭牌（始终绘制在屋顶之上，并自动避让）
    for (const npc of map.npcs) {
      const elev = map.elevations[Math.round(npc.y)]?.[Math.round(npc.x)] || 0;
      const pt = gridToIso(npc.x, npc.y, elev, tw, th);
      items.push({
        priority: 1,
        kind: 'npc',
        text: npc.name,
        x: pt.x,
        y: pt.y - 26,
        h: 15,
        font: '600 10px "PingFang SC", "Noto Sans SC", sans-serif',
        fill: 'rgba(26, 36, 32, 0.78)',
        stroke: 'rgba(232, 218, 186, 0.45)',
        color: '#f5eedc',
        lineW: 0.8,
      });
    }

    // 计算矩形尺寸并按优先级做垂直防重叠微调
    items.sort((a, b) => b.priority - a.priority || a.y - b.y);
    const placed = [];
    for (const it of items) {
      ctx.font = it.font;
      it.w = ctx.measureText(it.text).width + (it.kind === 'npc' ? 10 : 14);
      let y = it.y;
      for (let attempt = 0; attempt < 5; attempt++) {
        const hit = placed.find((r) => (
          Math.abs(it.x - r.x) < (it.w + r.w) * 0.5 + 3 &&
          Math.abs(y - r.y) < (it.h + r.h) * 0.5 + 3
        ));
        if (!hit) break;
        y = hit.y - (hit.h + it.h) * 0.5 - 4;
      }
      it.drawY = y;
      placed.push({ x: it.x, y, w: it.w, h: it.h });
    }

    // 按低->高优先级绘制，确保主角/选中地标始终最清晰
    placed.length = 0;
    items.sort((a, b) => a.priority - b.priority);
    for (const it of items) {
      ctx.font = it.font;
      ctx.fillStyle = it.fill;
      ctx.strokeStyle = it.stroke;
      ctx.lineWidth = it.lineW;
      ctx.beginPath();
      ctx.roundRect(it.x - it.w * 0.5, it.drawY - it.h * 0.5, it.w, it.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = it.color;
      ctx.fillText(it.text, it.x, it.drawY + (it.kind === 'npc' ? 3.5 : 4));
    }
    ctx.restore();
  }

  drawAirship(ctx, map, tw, th, t, boost) {
    const target = map.ambient.airship;
    const base = gridToIso(target.targetX, target.targetY, 1, tw, th);
    const orbit = boost ? Math.sin(t * 0.65) * 40 : Math.sin(t * 0.22) * 280;
    const ax = base.x + orbit;
    const ay = base.y - (boost ? 76 : 128) + Math.cos(t * 1.6) * 8;

    // 地面投影
    ctx.save();
    ctx.fillStyle = boost ? 'rgba(20, 30, 26, 0.26)' : 'rgba(20, 30, 26, 0.14)';
    ctx.beginPath();
    ctx.ellipse(ax, base.y + 8, boost ? 58 : 44, boost ? 22 : 16, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 龙头飞舟剪影
    ctx.translate(ax, ay);
    ctx.fillStyle = '#5c4128';
    ctx.strokeStyle = '#d9ae4e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.quadraticCurveTo(-20, 18, 38, 6);
    ctx.lineTo(54, -8);
    ctx.quadraticCurveTo(28, -4, -36, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 舟帆与飞檐舱
    ctx.fillStyle = '#285e58';
    ctx.fillRect(-16, -18, 28, 13);
    ctx.fillStyle = 'rgba(244, 232, 200, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.quadraticCurveTo(-2, -46, 16, -30);
    ctx.lineTo(6, -18);
    ctx.closePath();
    ctx.fill();

    ctx.font = '600 10px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(42, 32, 20, 0.78)';
    ctx.fillText(target.name || '乘风号', 0, -48);
    ctx.restore();
  }

  drawParticles(ctx, w, h, kind, t) {
    ctx.save();
    for (const p of this.particles) {
      const px = ((p.x + t * p.vx) % 1) * w;
      const py = ((p.y + t * p.vy + Math.sin(t + p.phase) * 0.015) % 1) * h;
      if (kind === 'spore') {
        ctx.fillStyle = 'rgba(168, 224, 164, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'leaf') {
        ctx.fillStyle = 'rgba(208, 128, 56, 0.52)';
        ctx.beginPath();
        ctx.ellipse(px, py, p.r * 1.6, p.r * 0.8, t * 0.9 + p.phase, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'ember') {
        ctx.fillStyle = p.phase > 3.1 ? 'rgba(232, 168, 72, 0.52)' : 'rgba(210, 76, 60, 0.48)';
        ctx.beginPath();
        ctx.arc(px, (1 - ((p.y + t * p.vy * 1.4) % 1)) * h, p.r * 1.05, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sand') {
        ctx.fillStyle = 'rgba(218, 186, 118, 0.48)';
        ctx.beginPath();
        ctx.ellipse(((p.x + t * p.vx * 2.4) % 1) * w, py, p.r * 2.0, p.r * 0.55, 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'qi') {
        ctx.fillStyle = p.phase > 3 ? 'rgba(242, 206, 98, 0.50)' : 'rgba(98, 206, 178, 0.46)';
        ctx.beginPath();
        ctx.arc(px, (1 - ((p.y + t * p.vy * 1.2) % 1)) * h, p.r * 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(232, 164, 174, 0.52)';
        ctx.beginPath();
        ctx.ellipse(px, py, p.r * 1.4, p.r * 0.75, t + p.phase, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  renderMinimap(miniCanvas, state) {
    const map = state.map;
    if (!map || !miniCanvas) return;
    const ctx = miniCanvas.getContext('2d');
    const mw = miniCanvas.width;
    const mh = miniCanvas.height;
    ctx.clearRect(0, 0, mw, mh);

    ctx.fillStyle = '#e8e4d7';
    ctx.fillRect(0, 0, mw, mh);

    const cw = mw / map.width;
    const ch = mh / map.height;

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const s = TERRAIN_STYLES[map.tiles[y][x]] || TERRAIN_STYLES.grass;
        ctx.fillStyle = s.top;
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }

    // 墙体
    ctx.fillStyle = '#4e544d';
    for (const key of map.wallTiles.keys()) {
      const [wx, wy] = key.split(',').map(Number);
      ctx.fillRect(wx * cw, wy * ch, cw, ch);
    }

    // 地标点
    for (const lm of map.landmarks) {
      ctx.fillStyle = lm.category === '传送' ? '#3d9970' : '#c98a2e';
      ctx.beginPath();
      ctx.arc(lm.x * cw + cw * 0.5, lm.y * ch + ch * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 主角
    ctx.fillStyle = '#1f6f5e';
    ctx.strokeStyle = '#fff5d1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(state.player.x * cw + cw * 0.5, state.player.y * ch + ch * 0.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
