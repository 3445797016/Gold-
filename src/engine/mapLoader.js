/**
 * 加载结构化 JSON 地图，支持单文件打包内联 (window.__MAP_DATA__) 与本地 dev server fetch 双模式
 */
export async function loadJsonData(name, fallbackUrl) {
  if (typeof window !== 'undefined' && window.__MAP_DATA__ && window.__MAP_DATA__[name]) {
    return structuredClone(window.__MAP_DATA__[name]);
  }
  const res = await fetch(fallbackUrl);
  if (!res.ok) throw new Error(`Failed to load ${fallbackUrl}: ${res.status}`);
  return res.json();
}

function inGaps(x, y, gaps = []) {
  for (const [gx, gy, gw, gh] of gaps) {
    if (x >= gx && x < gx + gw && y >= gy && y < gy + gh) return true;
  }
  return false;
}

/**
 * 将声明式地图 JSON 编译成渲染器/寻路器可直接使用的二维矩阵与实体索引
 */
export function compileSceneMap(raw) {
  const { width, height } = raw;
  const tiles = Array.from({ length: height }, () => Array(width).fill(raw.defaultTerrain || 'grass'));
  const elevations = Array.from({ length: height }, () => Array(width).fill(0));
  const walkable = Array.from({ length: height }, () => Array(width).fill(true));
  const zoneIds = Array.from({ length: height }, () => Array(width).fill(null));
  const wallTiles = new Map(); // "x,y" -> style

  for (const r of raw.terrainRects || []) {
    const xEnd = Math.min(width, r.x + r.w);
    const yEnd = Math.min(height, r.y + r.h);
    for (let y = Math.max(0, r.y); y < yEnd; y++) {
      for (let x = Math.max(0, r.x); x < xEnd; x++) {
        if (r.terrain) tiles[y][x] = r.terrain;
        if (typeof r.elev === 'number') elevations[y][x] = r.elev;
        if (typeof r.walkable === 'boolean') walkable[y][x] = r.walkable;
      }
    }
  }

  for (const z of raw.zones || []) {
    for (let y = Math.max(0, z.y); y < Math.min(height, z.y + z.h); y++) {
      for (let x = Math.max(0, z.x); x < Math.min(width, z.x + z.w); x++) {
        zoneIds[y][x] = z.id;
      }
    }
  }

  // 外城墙环
  for (const loop of raw.wallLoops || []) {
    for (let x = loop.x1; x <= loop.x2; x++) {
      for (const y of [loop.y1, loop.y2]) {
        if (!inGaps(x, y, loop.gaps)) {
          wallTiles.set(`${x},${y}`, loop.style || 'city_wall');
          walkable[y][x] = false;
        }
      }
    }
    for (let y = loop.y1; y <= loop.y2; y++) {
      for (const x of [loop.x1, loop.x2]) {
        if (!inGaps(x, y, loop.gaps)) {
          wallTiles.set(`${x},${y}`, loop.style || 'city_wall');
          walkable[y][x] = false;
        }
      }
    }
  }

  // 宅院矮墙环
  for (const cw of raw.courtyardWalls || []) {
    for (let x = cw.x1; x <= cw.x2; x++) {
      for (const y of [cw.y1, cw.y2]) {
        if (!inGaps(x, y, cw.gaps) && !wallTiles.has(`${x},${y}`)) {
          wallTiles.set(`${x},${y}`, 'courtyard_wall');
          walkable[y][x] = false;
        }
      }
    }
    for (let y = cw.y1; y <= cw.y2; y++) {
      for (const x of [cw.x1, cw.x2]) {
        if (!inGaps(x, y, cw.gaps) && !wallTiles.has(`${x},${y}`)) {
          wallTiles.set(`${x},${y}`, 'courtyard_wall');
          walkable[y][x] = false;
        }
      }
    }
  }

  // 建筑占位写入碰撞
  const buildings = (raw.buildings || []).map((b) => ({ ...b }));
  for (const b of buildings) {
    if (b.walkable) continue;
    for (let dy = 0; dy < (b.h || 1); dy++) {
      for (let dx = 0; dx < (b.w || 1); dx++) {
        const bx = b.x + dx;
        const by = b.y + dy;
        if (bx >= 0 && by >= 0 && bx < width && by < height) {
          walkable[by][bx] = false;
        }
      }
    }
  }

  // 树木轻微占位（避免树干完全穿模）
  const trees = (raw.trees || []).map((t) => ({ ...t }));
  for (const t of trees) {
    if (t.x >= 0 && t.y >= 0 && t.x < width && t.y < height) {
      walkable[t.y][t.x] = false;
    }
  }

  const landmarksById = new Map((raw.landmarks || []).map((lm) => [lm.id, lm]));
  const zonesById = new Map((raw.zones || []).map((z) => [z.id, z]));

  // 确保出生点绝对可走
  if (raw.spawn) {
    walkable[raw.spawn.y][raw.spawn.x] = true;
  }

  return {
    ...raw,
    raw,
    tiles,
    elevations,
    walkable,
    zoneIds,
    wallTiles,
    buildings,
    trees,
    npcs: (raw.npcs || []).map((n) => ({ ...n })),
    portals: (raw.portals || []).map((p) => ({ ...p })),
    landmarks: (raw.landmarks || []).map((l) => ({ ...l })),
    landmarksById,
    zonesById,
  };
}
