import { findPath, getFacingFromDelta, gridToIso, pickTile } from './engine/isoMath.js';
import { IsoRenderer } from './engine/isoRenderer.js';
import { MacroRenderer } from './engine/macroRenderer.js';
import { compileSceneMap, loadJsonData } from './engine/mapLoader.js';
import { openJsonDialog, openLandmarkDialog, setupDialogFallbacks } from './ui/dialogs.js';

const LAYER_ORDER = ['universe', 'tiankai', 'qingshuan', 'muqin', 'tianyu', 'jiewai'];
const SAVE_KEY = 'shenhun_zhizun_map_save_v1';

const state = {
  mode: 'scene', // 'scene' | 'macro'
  macroData: null,
  canonAtlas: null,
  macroLayerId: 'muqin',
  macroSelectedId: 'tengjia',
  macroHoverId: null,
  scenes: new Map(),
  sceneId: 'tengjia-city',
  map: null,
  player: { x: 10, y: 15, facing: 'se', moving: false },
  path: [],
  camera: { x: 0, y: 0, zoom: 1.0, follow: true },
  hoverTile: null,
  selectedLandmarkId: null,
  nearbyLandmarkId: null,
  showDebug: false,
  directoryOpen: window.innerWidth > 820,
  steleAwakened: false,
  bloodLooted: false,
  tianshaActive: false,
  airshipBoost: false,
  arcaneCeremonyActive: false,
  spellTowerActive: false,
  swampHerbLooted: false,
  royalPoolActive: false,
  islandCoreCaptured: false,
  yuanqiTowerActive: false,
  kitchenVisited: false,
  roofCultivated: false,
  fps: 60,
  reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  keys: new Set(),
};

let isoRenderer;
let macroRenderer;
let toastTimer = null;
let fpsAccum = 0;
let fpsFrames = 0;

function showToast(msg, duration = 3000) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function setFade(active) {
  const el = document.getElementById('scene-fade');
  if (el) el.classList.toggle('active', active);
}

function saveProgress() {
  try {
    const payload = {
      sceneId: state.sceneId,
      player: { x: Number(state.player.x.toFixed(2)), y: Number(state.player.y.toFixed(2)), facing: state.player.facing },
      flags: {
        steleAwakened: state.steleAwakened,
        bloodLooted: state.bloodLooted,
        tianshaActive: state.tianshaActive,
        arcaneCeremonyActive: state.arcaneCeremonyActive,
        spellTowerActive: state.spellTowerActive,
        swampHerbLooted: state.swampHerbLooted,
        royalPoolActive: state.royalPoolActive,
        islandCoreCaptured: state.islandCoreCaptured,
        yuanqiTowerActive: state.yuanqiTowerActive,
        kitchenVisited: state.kitchenVisited,
        roofCultivated: state.roofCultivated,
      },
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    showToast(`已存档：${state.map?.name || state.sceneId} (${Math.round(state.player.x)}, ${Math.round(state.player.y)})`, 2200);
  } catch {
    showToast('当前环境不允许 localStorage 存档', 2400);
  }
}

function loadProgress(silent = false) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      if (!silent) showToast('暂无本地存档', 1800);
      return false;
    }
    const saved = JSON.parse(raw);
    if (!saved.sceneId || !state.scenes.has(saved.sceneId)) return false;
    Object.assign(state, saved.flags || {});
    enterScene(saved.sceneId, saved.player || null, silent);
    if (!silent) showToast(`已读取存档：${state.scenes.get(saved.sceneId).name}`, 2400);
    return true;
  } catch {
    if (!silent) showToast('存档读取失败', 2000);
    return false;
  }
}

function resetProgress() {
  try { localStorage.removeItem(SAVE_KEY); } catch {}
  state.steleAwakened = false;
  state.bloodLooted = false;
  state.tianshaActive = false;
  state.arcaneCeremonyActive = false;
  state.spellTowerActive = false;
  state.swampHerbLooted = false;
  state.royalPoolActive = false;
  state.islandCoreCaptured = false;
  state.yuanqiTowerActive = false;
  state.kitchenVisited = false;
  state.roofCultivated = false;
  enterScene('tengjia-city', null, false);
  showToast('已重置探索进度并回到卓家外院', 2400);
}

async function init() {
  setupDialogFallbacks();

  const isoCanvas = document.getElementById('iso-canvas');
  const macroCanvas = document.getElementById('macro-canvas');
  isoRenderer = new IsoRenderer(isoCanvas);
  macroRenderer = new MacroRenderer(macroCanvas);

  const [macroRaw, tengjiaRaw, forestRaw, duanyanRaw, swampRaw, sandrockRaw, capitalRaw, atlasRaw] = await Promise.all([
    loadJsonData('macro-world', './data/macro-world.json'),
    loadJsonData('tengjia-city', './data/tengjia-city.json'),
    loadJsonData('annihilation-forest', './data/annihilation-forest.json'),
    loadJsonData('duanyan-city', './data/duanyan-city.json'),
    loadJsonData('blood-swamp', './data/blood-swamp.json'),
    loadJsonData('sandrock-island', './data/sandrock-island.json'),
    loadJsonData('muqin-capital', './data/muqin-capital.json'),
    loadJsonData('canon-atlas', './data/canon/world-atlas.json'),
  ]);

  state.macroData = macroRaw;
  state.canonAtlas = atlasRaw;
  state.scenes.set('tengjia-city', compileSceneMap(tengjiaRaw));
  state.scenes.set('annihilation-forest', compileSceneMap(forestRaw));
  state.scenes.set('duanyan-city', compileSceneMap(duanyanRaw));
  state.scenes.set('blood-swamp', compileSceneMap(swampRaw));
  state.scenes.set('sandrock-island', compileSceneMap(sandrockRaw));
  state.scenes.set('muqin-capital', compileSceneMap(capitalRaw));

  bindUI(isoCanvas, macroCanvas);
  if (!loadProgress(true)) {
    enterScene('tengjia-city', null, true);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    fpsAccum += dt;
    fpsFrames += 1;
    if (fpsAccum >= 0.5) {
      state.fps = Math.round(fpsFrames / fpsAccum);
      fpsAccum = 0;
      fpsFrames = 0;
    }
    const tSec = now / 1000;

    if (state.mode === 'scene') {
      updateSimulation(dt);
      isoRenderer.render(state, tSec);
      isoRenderer.renderMinimap(document.getElementById('minimap-canvas'), state);
    } else if (state.macroData) {
      const layer = state.macroData.layers[state.macroLayerId];
      macroRenderer.render(layer, state.macroSelectedId, state.macroHoverId, tSec, { directoryOpen: state.directoryOpen });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function bindUI(isoCanvas, macroCanvas) {
  // 顶部视图切换
  document.getElementById('tab-macro').addEventListener('click', () => switchMode('macro'));
  document.getElementById('tab-tengjia').addEventListener('click', () => enterScene('tengjia-city'));
  document.getElementById('tab-forest').addEventListener('click', () => enterScene('annihilation-forest'));
  document.getElementById('tab-duanyan').addEventListener('click', () => enterScene('duanyan-city'));
  document.getElementById('tab-swamp').addEventListener('click', () => enterScene('blood-swamp'));
  document.getElementById('tab-sandrock').addEventListener('click', () => enterScene('sandrock-island'));
  document.getElementById('tab-capital').addEventListener('click', () => enterScene('muqin-capital'));

  // 存档 / 读档 / 重置
  document.getElementById('btn-save').addEventListener('click', saveProgress);
  document.getElementById('btn-load-save').addEventListener('click', () => loadProgress(false));
  document.getElementById('btn-reset-save').addEventListener('click', resetProgress);

  // 工具按钮
  document.getElementById('btn-debug').addEventListener('click', (e) => {
    state.showDebug = !state.showDebug;
    e.currentTarget.setAttribute('aria-pressed', String(state.showDebug));
    document.getElementById('debug-panel').classList.toggle('hidden', !state.showDebug);
    showToast(state.showDebug ? '已开启：调试面板 / Chunk 分块 / 碰撞掩码' : '已关闭调试面板', 1800);
  });

  document.getElementById('btn-directory').addEventListener('click', (e) => {
    state.directoryOpen = !state.directoryOpen;
    syncDirectoryPanel();
    e.currentTarget.setAttribute('aria-pressed', String(state.directoryOpen));
  });
  document.getElementById('btn-close-dir').addEventListener('click', () => {
    state.directoryOpen = false;
    syncDirectoryPanel();
    document.getElementById('btn-directory').setAttribute('aria-pressed', 'false');
  });

  document.getElementById('btn-recenter').addEventListener('click', () => {
    state.camera.follow = true;
    centerCameraOn(state.player.x, state.player.y);
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => adjustZoom(1.2));
  document.getElementById('btn-zoom-out').addEventListener('click', () => adjustZoom(1 / 1.2));

  document.getElementById('btn-json').addEventListener('click', () => {
    if (state.mode === 'macro') {
      openJsonDialog('四层宏观舆图', state.macroData, 'macro-world.json');
    } else {
      openJsonDialog(state.map.name, state.map.raw, `${state.map.id}.json`);
    }
  });

  document.getElementById('btn-help').addEventListener('click', () => {
    document.getElementById('help-dialog').showModal();
  });

  document.getElementById('interact-btn').addEventListener('click', () => triggerNearbyInteract());

  // 弹窗关闭复位 returnValue
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('close', () => { dlg.returnValue = ''; });
  }

  // 键盘输入
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    state.keys.add(k);
    if (k === 'm') {
      switchMode(state.mode === 'macro' ? 'scene' : 'macro');
    } else if (k === 'g') {
      document.getElementById('btn-debug').click();
    } else if (k === 'c' && state.mode === 'scene') {
      state.camera.follow = true;
      centerCameraOn(state.player.x, state.player.y);
    } else if (k === 'e' && state.mode === 'scene') {
      triggerNearbyInteract();
    }
  });

  window.addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => state.keys.clear());

  // 等距画布拖拽、缩放与点击寻路
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let camStartX = 0;
  let camStartY = 0;

  isoCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    camStartX = state.camera.x;
    camStartY = state.camera.y;
    isoCanvas.setPointerCapture(e.pointerId);
    isoCanvas.classList.add('grabbing');
  });

  isoCanvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) {
        moved = true;
        state.camera.follow = false;
      }
      if (moved) {
        state.camera.x = camStartX + dx;
        state.camera.y = camStartY + dy;
      }
    }
    const world = screenToIsoWorld(isoCanvas, e.clientX, e.clientY);
    state.hoverTile = pickTile(world.x, world.y, state.map);
  });

  isoCanvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    isoCanvas.classList.remove('grabbing');
    isoCanvas.releasePointerCapture?.(e.pointerId);
    if (!moved) {
      handleSceneClick(isoCanvas, e.clientX, e.clientY);
    }
  });

  isoCanvas.addEventListener('pointerleave', () => {
    state.hoverTile = null;
  });

  isoCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const rect = isoCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left - rect.width * 0.5;
    const my = e.clientY - rect.top - rect.height * 0.5;
    const oldZ = state.camera.zoom;
    const newZ = Math.max(0.45, Math.min(2.2, oldZ * factor));
    state.camera.x = mx - (mx - state.camera.x) * (newZ / oldZ);
    state.camera.y = my - (my - state.camera.y) * (newZ / oldZ);
    state.camera.zoom = newZ;
  }, { passive: false });

  // 雷达小地图点击快速跳转与寻路
  const miniCanvas = document.getElementById('minimap-canvas');
  miniCanvas.addEventListener('click', (e) => {
    if (!state.map) return;
    const rect = miniCanvas.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * state.map.width);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * state.map.height);
    const path = findPath(state.map, state.player.x, state.player.y, gx, gy);
    state.path = path;
    state.camera.follow = true;
    centerCameraOn(gx, gy);
  });

  // 宏观舆图点击与悬停
  macroCanvas.addEventListener('pointermove', (e) => {
    const hit = macroRenderer.hitTest(e.clientX, e.clientY);
    state.macroHoverId = hit ? hit.id : null;
    macroCanvas.classList.toggle('pointer', Boolean(hit));
  });

  macroCanvas.addEventListener('click', (e) => {
    const hit = macroRenderer.hitTest(e.clientX, e.clientY);
    if (!hit) return;
    state.macroSelectedId = hit.id;
    renderMacroDetail(hit);
  });

  macroCanvas.addEventListener('dblclick', (e) => {
    const hit = macroRenderer.hitTest(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.sceneId) enterScene(hit.sceneId);
    else if (hit.drillLayer) setMacroLayer(hit.drillLayer);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 820 && state.directoryOpen) syncDirectoryPanel();
  });
}

function screenToIsoWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  return {
    x: (sx - rect.width * 0.5 - state.camera.x) / state.camera.zoom,
    y: (sy - rect.height * 0.5 - state.camera.y) / state.camera.zoom,
  };
}

function centerCameraOn(gx, gy) {
  if (!state.map) return;
  const elev = state.map.elevations[Math.round(gy)]?.[Math.round(gx)] || 0;
  const pt = gridToIso(gx, gy, elev, state.map.tileWidth, state.map.tileHeight);
  state.camera.x = -pt.x * state.camera.zoom;
  state.camera.y = -pt.y * state.camera.zoom;
}

function adjustZoom(factor) {
  const oldZ = state.camera.zoom;
  const newZ = Math.max(0.45, Math.min(2.2, oldZ * factor));
  state.camera.x *= newZ / oldZ;
  state.camera.y *= newZ / oldZ;
  state.camera.zoom = newZ;
}

function handleSceneClick(canvas, clientX, clientY) {
  const world = screenToIsoWorld(canvas, clientX, clientY);
  const tile = pickTile(world.x, world.y, state.map);
  if (!tile) return;

  // 优先判断是否点到地标附近（距离 <= 1.75）
  let hitLm = null;
  let bestD = 1.75;
  for (const lm of state.map.landmarks) {
    const d = Math.hypot(tile.x - lm.x, tile.y - lm.y);
    if (d < bestD) {
      bestD = d;
      hitLm = lm;
    }
  }

  // 如果点的是传送门或地标，直接打开信息卡或寻路
  if (hitLm && (Math.hypot(state.player.x - hitLm.x, state.player.y - hitLm.y) <= 3.6 || !state.map.walkable[tile.y][tile.x])) {
    state.selectedLandmarkId = hitLm.id;
    syncDirectoryActive();
    openLandmarkDialog(hitLm, handleLandmarkAction, state.map);
    return;
  }

  const path = findPath(state.map, state.player.x, state.player.y, tile.x, tile.y);
  if (path.length > 0) {
    state.path = path;
    state.camera.follow = true;
  }
  if (hitLm) {
    state.selectedLandmarkId = hitLm.id;
    syncDirectoryActive();
  }
}

function handleLandmarkAction(action) {
  if (action === 'awaken_stele') {
    state.steleAwakened = true;
    showToast('觉魂碑共鸣！三生铠魂觉醒：枯草 → 耀金 → 残破玉鼎，石碑轰然龟裂！', 4200);
  } else if (action === 'call_airship') {
    state.airshipBoost = !state.airshipBoost;
    showToast(state.airshipBoost ? '幕秦侯府「乘风号」龙头飞舟正低空掠过神石广场！' : '「乘风号」已重新升入万里高空巡航。', 3200);
  } else if (action === 'enter_forest') {
    enterScene('annihilation-forest', { x: 6, y: 31 });
  } else if (action === 'enter_city') {
    enterScene('tengjia-city', { x: 6, y: 22 });
  } else if (action === 'open_muqin') {
    state.macroLayerId = 'muqin';
    switchMode('macro');
  } else if (action === 'loot_blood_rock') {
    state.bloodLooted = true;
    showToast('在血煞岩山谷击退一级元兽，获得奇宝线索（原著中柳家与佣兵联盟正于此争锋）！', 4000);
  } else if (action === 'activate_tiansha') {
    state.tianshaActive = true;
    showToast('天煞冥眼幽光暴涨！万年前圣人留下的「远古洞府」开启，三件中级灵宝现世！', 4200);
  } else if (action === 'start_arcane_ceremony') {
    state.arcaneCeremonyActive = !state.arcaneCeremonyActive;
    state.airshipBoost = state.arcaneCeremonyActive;
    showToast('奥术大典钟鸣响彻断岩城！安定城苏阳、邺阳城周毅共聚高台。', 3800);
  } else if (action === 'challenge_spell_tower') {
    state.spellTowerActive = true;
    showToast('灵咒塔九层禁制金光大作！破开精神威压，第八层封存四品元阵！', 4200);
  } else if (action === 'enter_duanyan') {
    enterScene('duanyan-city', { x: 40, y: 24 });
  } else if (action === 'enter_swamp') {
    enterScene('blood-swamp', { x: 6, y: 32 });
  } else if (action === 'collect_swamp_herb') {
    state.swampHerbLooted = true;
    showToast('于血色泥潭边缘采得珍稀灵药，谨防沼泽下潜伏元兽偷袭！', 3600);
  } else if (action === 'soak_royal_pool') {
    state.royalPoolActive = true;
    showToast('九极皇元池沸腾！三滴九轮皇极境精血纹理入体，修为直逼半步皇极境！', 4200);
  } else if (action === 'capture_island_core') {
    state.islandCoreCaptured = true;
    showToast('砂岩圣城中枢易主！藤甲城成为有史以来唯一突破四大高级城围堵晋级元气塔第二层的低级城池！', 4500);
  } else if (action === 'enter_capital') {
    enterScene('muqin-capital', { x: 24, y: 29 });
  } else if (action === 'activate_yuanqi_tower') {
    state.yuanqiTowerActive = true;
    showToast('元气塔虚空光幕亮起！百年一度盛事开启，前百天骄将随幕秦侯出征皇都「九郡大战」！', 4400);
  } else if (action === 'enter_sandrock') {
    enterScene('sandrock-island', { x: 8, y: 35 });
  } else if (action === 'open_qingshuan') {
    state.macroLayerId = 'qingshuan';
    switchMode('macro');
  } else if (action === 'visit_kitchen') {
    state.kitchenVisited = true;
    showToast('探访卓家厨房（Ch.1）：春儿端来清粥热汤，自此铭记患难真情。', 3600);
  } else if (action === 'soak_dragon_pool') {
    state.royalPoolActive = true;
    showToast('开启后山土地庙密道！化龙池真龙之血共鸣，龙家血脉觉醒！', 4000);
  } else if (action === 'cultivate_roof') {
    state.roofCultivated = true;
    state.steleAwakened = true;
    showToast('夜登破屋屋顶（Ch.6）：不扰熟睡春儿，盘膝调息引动玉鼎铠魂突破！', 4000);
  }
}

function triggerNearbyInteract() {
  if (!state.nearbyLandmarkId || !state.map) return;
  const lm = state.map.landmarksById.get(state.nearbyLandmarkId);
  if (lm) {
    state.selectedLandmarkId = lm.id;
    syncDirectoryActive();
    openLandmarkDialog(lm, handleLandmarkAction, state.map);
  }
}

function updateSimulation(dt) {
  const map = state.map;
  if (!map) return;

  // 键盘移动矢量（映射至等距屏幕上下左右，操作直觉顺滑）
  let sx = 0;
  let sy = 0;
  if (state.keys.has('w') || state.keys.has('arrowup')) sy -= 1;
  if (state.keys.has('s') || state.keys.has('arrowdown')) sy += 1;
  if (state.keys.has('a') || state.keys.has('arrowleft')) sx -= 1;
  if (state.keys.has('d') || state.keys.has('arrowright')) sx += 1;

  const speed = 5.4;
  let moved = false;

  if (sx !== 0 || sy !== 0) {
    state.path = [];
    // 屏幕方向 -> 等距网格方向
    let dx = sx + sy;
    let dy = sy - sx;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = state.player.x + dx * speed * dt;
    const ny = state.player.y + dy * speed * dt;
    if (isWalkablePos(map, nx, state.player.y)) {
      state.player.x = nx;
      moved = true;
    }
    if (isWalkablePos(map, state.player.x, ny)) {
      state.player.y = ny;
      moved = true;
    }
    state.player.facing = getFacingFromDelta(dx, dy) || state.player.facing;
    state.camera.follow = true;
  } else if (state.path.length > 0) {
    const next = state.path[0];
    const dx = next.x - state.player.x;
    const dy = next.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.14) {
      state.player.x = next.x;
      state.player.y = next.y;
      state.path.shift();
    } else {
      const step = Math.min(dist, speed * dt);
      state.player.x += (dx / dist) * step;
      state.player.y += (dy / dist) * step;
      state.player.facing = getFacingFromDelta(dx, dy) || state.player.facing;
    }
    moved = true;
  }

  state.player.moving = moved;

  // 跟随摄像机平滑插值
  if (state.camera.follow) {
    const elev = map.elevations[Math.round(state.player.y)]?.[Math.round(state.player.x)] || 0;
    const pt = gridToIso(state.player.x, state.player.y, elev, map.tileWidth, map.tileHeight);
    const tx = -pt.x * state.camera.zoom;
    const ty = -pt.y * state.camera.zoom;
    state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 8);
    state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 8);
  }

  // 更新当前分区文字
  const gx = Math.max(0, Math.min(map.width - 1, Math.round(state.player.x)));
  const gy = Math.max(0, Math.min(map.height - 1, Math.round(state.player.y)));
  const zId = map.zoneIds[gy][gx];
  const zoneName = zId ? map.zonesById.get(zId)?.name : map.name;
  document.getElementById('hud-zone').textContent = zoneName || map.name;
  document.getElementById('hud-coords').textContent = `${map.name} · (${gx}, ${gy}) · 高程 ${map.elevations[gy][gx].toFixed(1)}`;

  if (state.showDebug) {
    const cSize = map.game_design?.chunk_size || 32;
    const cx = Math.floor(gx / cSize);
    const cy = Math.floor(gy / cSize);
    const totalCx = Math.ceil(map.width / cSize);
    const totalCy = Math.ceil(map.height / cSize);
    const mem = performance?.memory?.usedJSHeapSize
      ? ` · ${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB`
      : '';
    document.getElementById('dbg-id').textContent = `${map.id} · ${map.canon?.level || 'L3'}`;
    document.getElementById('dbg-chunk').textContent = `(${cx}, ${cy}) · ${totalCx}×${totalCy}`;
    document.getElementById('dbg-perf').textContent = `${state.fps} FPS${mem}`;
    document.getElementById('dbg-chapters').textContent = `Ch.${(map.canon?.source_chapters || []).join(', ')}`;
  }

  // 检测附近可交互地标
  let near = null;
  let nearD = 2.6;
  for (const lm of map.landmarks) {
    const d = Math.hypot(state.player.x - lm.x, state.player.y - lm.y);
    if (d < nearD) {
      nearD = d;
      near = lm;
    }
  }
  state.nearbyLandmarkId = near ? near.id : null;
  const promptEl = document.getElementById('interact-prompt');
  if (near) {
    document.getElementById('interact-label').textContent = near.name;
    document.getElementById('interact-btn').textContent = near.actionLabel || '查看典故 (E)';
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }
}

function isWalkablePos(map, x, y) {
  const gx = Math.round(x);
  const gy = Math.round(y);
  if (gx < 0 || gy < 0 || gx >= map.width || gy >= map.height) return false;
  return Boolean(map.walkable[gy][gx]);
}

function enterScene(sceneId, customSpawn = null, instant = false) {
  const target = state.scenes.get(sceneId);
  if (!target) return;

  const apply = () => {
    state.mode = 'scene';
    state.sceneId = sceneId;
    state.map = target;
    const sp = customSpawn || target.spawn;
    state.player.x = sp.x;
    state.player.y = sp.y;
    state.player.facing = sp.facing || 'se';
    state.player.moving = false;
    state.path = [];
    state.selectedLandmarkId = null;
    state.camera.zoom = sceneId === 'tengjia-city' ? 0.85 : 0.92;
    state.camera.follow = true;
    centerCameraOn(sp.x, sp.y);
    syncModeUI();
    buildDirectoryList();
    setFade(false);
    showToast(`已进入 ${target.name}（点击地面寻路，按 WASD 漫游）`, 2600);
  };

  if (instant) {
    apply();
  } else {
    setFade(true);
    setTimeout(apply, 220);
  }
}

function switchMode(mode) {
  state.mode = mode;
  syncModeUI();
  if (mode === 'macro') {
    setMacroLayer(state.macroLayerId);
  } else {
    buildDirectoryList();
  }
}

function setMacroLayer(layerId) {
  state.macroLayerId = layerId;
  const layer = state.macroData.layers[layerId];
  if (!layer) return;

  const strip = document.getElementById('layer-strip');
  strip.innerHTML = '';
  for (const id of LAYER_ORDER) {
    const l = state.macroData.layers[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'layer-chip';
    btn.textContent = l.breadcrumb;
    btn.setAttribute('aria-current', id === layerId ? 'true' : 'false');
    btn.addEventListener('click', () => setMacroLayer(id));
    strip.append(btn);
  }

  document.getElementById('hud-zone').textContent = layer.name;
  document.getElementById('hud-coords').textContent = layer.subtitle;

  const firstInteractive = layer.nodes.find((n) => n.sceneId || n.drillLayer) || layer.nodes[0];
  state.macroSelectedId = firstInteractive ? firstInteractive.id : null;
  if (firstInteractive) renderMacroDetail(firstInteractive);
  buildDirectoryList();
}

function renderMacroDetail(node) {
  const card = document.getElementById('macro-detail-card');
  if (!node) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');
  document.getElementById('macro-detail-title').textContent = node.name;
  const meta = document.getElementById('macro-detail-meta');
  meta.innerHTML = '';
  for (const val of [node.chapter, node.realm, node.faction].filter(Boolean)) {
    const span = document.createElement('span');
    span.textContent = val;
    meta.append(span);
  }
  document.getElementById('macro-detail-desc').textContent = node.summary || '';

  const actions = document.getElementById('macro-detail-actions');
  actions.innerHTML = '';
  if (node.sceneId) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'primary-btn';
    b.textContent = `进入 ${node.name}（2.5D 探索）`;
    b.addEventListener('click', () => enterScene(node.sceneId));
    actions.append(b);
  }
  if (node.drillLayer) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'primary-btn accent';
    b.textContent = `下钻查看 ${state.macroData.layers[node.drillLayer].breadcrumb}`;
    b.addEventListener('click', () => setMacroLayer(node.drillLayer));
    actions.append(b);
  }
}

function syncModeUI() {
  const isMacro = state.mode === 'macro';
  document.getElementById('iso-canvas').classList.toggle('hidden', isMacro);
  document.getElementById('macro-canvas').classList.toggle('hidden', !isMacro);
  document.getElementById('layer-strip').classList.toggle('hidden', !isMacro);
  document.getElementById('macro-detail-card').classList.toggle('hidden', !isMacro);
  document.getElementById('minimap-card').classList.toggle('hidden', isMacro);
  document.getElementById('scene-controls').classList.toggle('hidden', isMacro);
  document.getElementById('btn-debug').classList.toggle('hidden', isMacro);
  document.getElementById('debug-panel').classList.toggle('hidden', isMacro || !state.showDebug);
  if (isMacro) document.getElementById('interact-prompt').classList.add('hidden');

  document.getElementById('tab-macro').setAttribute('aria-pressed', String(isMacro));
  document.getElementById('tab-tengjia').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'tengjia-city'));
  document.getElementById('tab-forest').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'annihilation-forest'));
  document.getElementById('tab-duanyan').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'duanyan-city'));
  document.getElementById('tab-swamp').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'blood-swamp'));
  document.getElementById('tab-sandrock').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'sandrock-island'));
  document.getElementById('tab-capital').setAttribute('aria-pressed', String(!isMacro && state.sceneId === 'muqin-capital'));

  document.getElementById('hud-mode-badge').textContent = isMacro ? '宏观舆图' : '2.5D 场景';
  syncDirectoryPanel();
}

function syncDirectoryPanel() {
  document.getElementById('directory-panel').classList.toggle('collapsed', !state.directoryOpen);
}

function buildDirectoryList() {
  const list = document.getElementById('directory-list');
  const title = document.getElementById('directory-title');
  list.innerHTML = '';

  if (state.mode === 'macro') {
    const layer = state.macroData.layers[state.macroLayerId];
    title.textContent = `${layer.breadcrumb} · 节点`;
    for (const n of layer.nodes) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `landmark-item${state.macroSelectedId === n.id ? ' active' : ''}`;
      btn.innerHTML = `
        <div class="landmark-top">
          <span class="landmark-name">${n.name}</span>
          <span class="landmark-tag ${n.sceneId || n.drillLayer ? 'portal' : ''}">${n.sceneId ? '2.5D' : n.drillLayer ? '下钻' : '舆图'}</span>
        </div>
        <div class="landmark-sub">${n.faction || n.chapter || ''}</div>`;
      btn.addEventListener('click', () => {
        state.macroSelectedId = n.id;
        renderMacroDetail(n);
        buildDirectoryList();
      });
      li.append(btn);
      list.append(li);
    }
    return;
  }

  title.textContent = `${state.map.name} · 地标`;
  for (const lm of state.map.landmarks) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `landmark-item${state.selectedLandmarkId === lm.id ? ' active' : ''}`;
    btn.innerHTML = `
      <div class="landmark-top">
        <span class="landmark-name">${lm.name.split(' · ')[0]}</span>
        <span class="landmark-tag ${lm.category === '传送' || lm.category === '宏观航线' ? 'portal' : ''}">${lm.category}</span>
      </div>
      <div class="landmark-sub">${lm.chapter || ''} · ${lm.faction || ''}</div>`;
    btn.addEventListener('click', () => {
      state.selectedLandmarkId = lm.id;
      syncDirectoryActive();
      const path = findPath(state.map, state.player.x, state.player.y, lm.x, lm.y);
      if (path.length) state.path = path;
      state.camera.follow = false;
      centerCameraOn(lm.x, lm.y);
      if (window.innerWidth <= 820) {
        state.directoryOpen = false;
        syncDirectoryPanel();
      }
    });
    btn.addEventListener('dblclick', () => openLandmarkDialog(lm, handleLandmarkAction, state.map));
    li.append(btn);
    list.append(li);
  }
}

function syncDirectoryActive() {
  const buttons = document.querySelectorAll('#directory-list .landmark-item');
  if (state.mode === 'scene') {
    state.map.landmarks.forEach((lm, idx) => {
      buttons[idx]?.classList.toggle('active', lm.id === state.selectedLandmarkId);
    });
  }
}

init().catch((err) => {
  console.error(err);
  showToast(`地图加载失败：${err.message}`, 6000);
});
