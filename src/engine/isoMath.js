export const DEFAULT_TILE_W = 64;
export const DEFAULT_TILE_H = 32;
export const ELEV_STEP_PX = 16;

/**
 * 网格坐标 (gx, gy, elev) -> 等距世界像素坐标 (wx, wy)
 * 代表瓦片菱形顶部中心点
 */
export function gridToIso(gx, gy, elev = 0, tileW = DEFAULT_TILE_W, tileH = DEFAULT_TILE_H) {
  const halfW = tileW * 0.5;
  const halfH = tileH * 0.5;
  return {
    x: (gx - gy) * halfW,
    y: (gx + gy) * halfH - elev * ELEV_STEP_PX,
  };
}

/**
 * 等距世界像素坐标 (wx, wy) -> 连续网格坐标 (gx, gy)（平面假设 elev = 0）
 */
export function isoToGrid(wx, wy, tileW = DEFAULT_TILE_W, tileH = DEFAULT_TILE_H) {
  const halfW = tileW * 0.5;
  const halfH = tileH * 0.5;
  return {
    gx: (wx / halfW + wy / halfH) * 0.5,
    gy: (wy / halfH - wx / halfW) * 0.5,
  };
}

/**
 * 带高程误差补偿的精准瓦片拾取（从近到远反向检测菱形顶点）
 */
export function pickTile(wx, wy, map) {
  const { width, height, tileWidth: tw, tileHeight: th, elevations } = map;
  const hw = tw * 0.5;
  const hh = th * 0.5;
  const approx = isoToGrid(wx, wy, tw, th);
  const cx = Math.floor(approx.gx);
  const cy = Math.floor(approx.gy);

  let best = null;
  let bestDepth = -Infinity;

  // 在近似点附近搜索以容纳高程偏移
  for (let dy = -3; dy <= 5; dy++) {
    for (let dx = -3; dx <= 5; dx++) {
      const gx = cx + dx;
      const gy = cy + dy;
      if (gx < 0 || gy < 0 || gx >= width || gy >= height) continue;
      const elev = elevations[gy][gx];
      const top = gridToIso(gx, gy, elev, tw, th);
      const centerX = top.x;
      const centerY = top.y + hh;
      const ndx = Math.abs(wx - centerX) / hw;
      const ndy = Math.abs(wy - centerY) / hh;
      if (ndx + ndy <= 1.02) {
        const depth = gx + gy + elev * 0.2;
        if (depth > bestDepth) {
          bestDepth = depth;
          best = { x: gx, y: gy };
        }
      }
    }
  }
  return best;
}

/**
 * 八方向 / 四方向 A* 自动寻路（阻止对角穿墙）
 */
export function findPath(map, sx, sy, ex, ey) {
  const { width, height, walkable } = map;
  sx = Math.round(sx);
  sy = Math.round(sy);
  ex = Math.round(ex);
  ey = Math.round(ey);

  if (ex < 0 || ey < 0 || ex >= width || ey >= height) return [];
  if (sx === ex && sy === ey) return [];

  // 如果目标不可走，自动寻找最近邻可走格
  if (!walkable[ey][ex]) {
    const fallback = findNearestWalkable(map, ex, ey, 3);
    if (!fallback) return [];
    ex = fallback.x;
    ey = fallback.y;
  }

  const key = (x, y) => y * width + x;
  const open = [];
  const gScore = new Float32Array(width * height).fill(Infinity);
  const fScore = new Float32Array(width * height).fill(Infinity);
  const cameFrom = new Int32Array(width * height).fill(-1);
  const inOpen = new Uint8Array(width * height);
  const closed = new Uint8Array(width * height);

  const startK = key(sx, sy);
  const goalK = key(ex, ey);
  gScore[startK] = 0;
  fScore[startK] = Math.hypot(ex - sx, ey - sy);
  open.push(startK);
  inOpen[startK] = 1;

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
  ];

  let iter = 0;
  const maxIter = width * height * 2;
  while (open.length > 0 && iter++ < maxIter) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestIdx]]) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    inOpen[curr] = 0;

    if (curr === goalK) {
      const path = [];
      let p = curr;
      while (p !== -1 && p !== startK) {
        path.push({ x: p % width, y: Math.floor(p / width) });
        p = cameFrom[p];
      }
      path.reverse();
      return path;
    }

    closed[curr] = 1;
    const cx = curr % width;
    const cy = Math.floor(curr / width);

    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (!walkable[ny][nx]) continue;
      // 对角防穿墙
      if (dx !== 0 && dy !== 0 && (!walkable[cy][nx] || !walkable[ny][cx])) continue;
      const nk = key(nx, ny);
      if (closed[nk]) continue;

      const tentative = gScore[curr] + cost;
      if (tentative < gScore[nk]) {
        cameFrom[nk] = curr;
        gScore[nk] = tentative;
        fScore[nk] = tentative + Math.hypot(ex - nx, ey - ny);
        if (!inOpen[nk]) {
          open.push(nk);
          inOpen[nk] = 1;
        }
      }
    }
  }
  return [];
}

export function findNearestWalkable(map, tx, ty, radius = 3) {
  const { width, height, walkable } = map;
  let best = null;
  let bestD = Infinity;
  for (let r = 1; r <= radius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = tx + dx;
        const y = ty + dy;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if (!walkable[y][x]) continue;
        const d = Math.hypot(dx, dy);
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

export function getFacingFromDelta(dx, dy) {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  // 等距屏幕右方为 (+x, -y)，下方为 (+x, +y)
  const sx = dx - dy;
  const sy = dx + dy;
  if (Math.abs(sx) > Math.abs(sy)) return sx >= 0 ? 'e' : 'w';
  return sy >= 0 ? 's' : 'n';
}
