import * as THREE from 'three';
import { getHandpaintedAsset, getHandpaintedTexture, spawnHandpaintedSprite } from './handpainted_sprites.js';

export const TOWER_MAP_CALIB = {
  centerX: 0.0,
  centerZ: 0.0,
  orthoHeight: 78.0,
  camOffset: [34, 42, 34],
};

export const TOWER_SPAWN = { x: -24.5, z: 22.0 };

export const TOWER_LANDMARKS = [
  {
    id: 'yt_return_gate',
    name: '凡阶广场驿门 · 返藤甲城',
    x: -34.0,
    z: 26.0,
    layer: 'canon',
    ref: '原著 Ch.103、356',
    desc: '幕秦郡都凡阶广场外门，低级城池队伍由此进出；交互即可折返藤甲城卓家。',
    color: '#e5c070',
    icon: '返',
  },
  {
    id: 'yt_plaza_dais',
    name: '幕秦侯观礼高台 · 虚空光幕',
    x: -29.0,
    z: 11.5,
    layer: 'canon',
    ref: '原著 Ch.354–355、420',
    desc: '四大广场中央高耸平台，幕秦侯吕南天与五大超级势力巨擘立于此间，上空虚空光幕实时播报百强战况。',
    color: '#7de0c6',
    icon: '台',
  },
  {
    id: 'yt_plaza_tower',
    name: '元气塔主塔 · 金色漩涡入口',
    x: -16.0,
    z: 17.5,
    layer: 'canon',
    ref: '原著 Ch.102–103、355–356',
    desc: '青玄皇朝九座元气塔之一，屹立于幕秦郡都；共分四层，塔底金色漩涡为试炼入口（昭王境以下、三十岁以下方可入塔）。',
    color: '#f5cc66',
    icon: '塔',
  },
  {
    id: 'yt_f1_sandrock',
    name: '第一层 · 砂岩岛圣城之力',
    x: -22.0,
    z: -17.0,
    layer: 'canon',
    ref: '原著 Ch.356–357、396–420',
    desc: '元气塔第一层无尽海洋千座飞升岛之一「砂岩岛」。藤甲城卓文力压九龙城、雷宇城并击溃幽冥王，夺得金色圣城之力晋级二层。',
    color: '#e6ae5c',
    icon: '一',
  },
  {
    id: 'yt_f2_minghe',
    name: '第二层 · 冥河古渡口',
    x: 2.0,
    z: 19.0,
    layer: 'canon',
    ref: '原著 Ch.427',
    desc: '元气塔第二层入口浩瀚冥河，须向不死冥王探明冥牌之秘方可渡河穿越黑暗森林。',
    color: '#6ec8d8',
    icon: '渡',
  },
  {
    id: 'yt_f2_tiandipan',
    name: '第二层 · 天地盘碑',
    x: 4.0,
    z: 3.5,
    layer: 'canon',
    ref: '原著 Ch.469、480',
    desc: '试炼山顶观战石碑，映照各通道青铜大门内的夺宝战况；卓文以四品小成精神力破血魔虚影震动五大巨擘。',
    color: '#d9b56c',
    icon: '碑',
  },
  {
    id: 'yt_f2_trial_mt',
    name: '第二层 · 试炼山青铜大门',
    x: 11.5,
    z: 0.0,
    layer: 'canon',
    ref: '原著 Ch.421、468–469、495',
    desc: '元气塔第二层核心试炼山，山内通道尽头皆设青铜大门与藏宝大殿，周边远古禁制禁止私斗。',
    color: '#c98856',
    icon: '二',
  },
  {
    id: 'yt_f3_zhongling',
    name: '第三层 · 钟灵山白练天梯',
    x: 14.0,
    z: -21.0,
    layer: 'canon',
    ref: '原著 Ch.504–525',
    desc: '元气塔第三层万阶天梯试炼，威压随阶递增；前百名获入第四层与九郡大战资格，卓文与吕逸涛在此争锋登顶。',
    color: '#d8e8f5',
    icon: '三',
  },
  {
    id: 'yt_f4_space_stele',
    name: '第四层 · 空间石碑',
    x: 31.0,
    z: 8.5,
    layer: 'canon',
    ref: '原著 Ch.535',
    desc: '元气塔第四层空间秘碑，牵动远古传承与血魔秘境开启。',
    color: '#b288ff',
    icon: '空',
  },
  {
    id: 'yt_f4_inherit',
    name: '第四层 · 五座远古传承石像',
    x: 32.0,
    z: -9.5,
    layer: 'canon',
    ref: '原著 Ch.544–545',
    desc: '第四层核心传承之地，五座石像承接天罡宗、瑶池仙苑、风剑宗、蛮山派、逍遥山庄远古全派传承。',
    color: '#f2c76e',
    icon: '四',
  },
];

export function getTowerZoneName(p) {
  if (p.x > 21) return '元气塔第四层 · 远古传承之地';
  if (p.x > 1 && p.z < -9) return '元气塔第三层 · 钟灵山（白练天梯）';
  if (p.x < -7 && p.z < -3) return '元气塔第一层 · 砂岩岛（飞升岛）';
  if (p.x >= -7 && p.x <= 21 && p.z >= -9) {
    if (p.z > 13) return '元气塔第二层 · 冥河渡口';
    if (p.z > 5) return '元气塔第二层 · 黑暗森林';
    return '元气塔第二层 · 试炼山';
  }
  return '幕秦郡郡都 · 元气塔广场';
}

// Continuous winding trails connecting all 5 zones and 10 landmarks (game_design).
const TOWER_TRAILS = [
  // Plaza: Return Gate -> Spawn -> Dais & Tower Entrance
  [[-33.0, 26.0], [-29.0, 23.8], [-24.5, 22.0], [-20.5, 20.8], [-16.0, 21.8]],
  [[-24.5, 22.0], [-26.4, 18.0], [-28.2, 14.2]],
  // Plaza -> Floor 1 Sandrock Island causeway
  [[-21.5, 16.5], [-19.8, 10.5], [-18.5, 3.5], [-19.8, -3.5], [-21.2, -9.5], [-21.8, -13.6]],
  // Plaza -> Floor 2 Minghe Ferry -> Dark Forest -> Trial Mountain
  [[-16.0, 21.8], [-10.0, 22.6], [-4.0, 22.4], [2.0, 22.8], [6.5, 19.0], [7.8, 13.5], [7.0, 8.2], [5.8, 5.2]],
  [[5.8, 5.2], [9.5, 4.6], [12.0, 4.8]],
  // Floor 1 -> Floor 2 bridge link
  [[-19.8, -3.5], [-11.5, -2.5], [-3.0, 1.5], [5.8, 5.2]],
  // Floor 2 Trial Mountain -> Floor 3 Zhongling Mountain
  [[9.5, 4.6], [13.5, -3.5], [13.8, -10.5], [14.0, -14.8]],
  // Floor 3 -> Floor 4 Ancient Inheritance Sanctum
  [[14.0, -14.8], [20.5, -13.0], [25.5, -10.0], [29.0, -5.0], [29.8, 2.0], [30.0, 11.8]],
  // Floor 2 -> Floor 4 lower trial path
  [[12.0, 4.8], [19.0, 7.2], [25.0, 10.2], [30.0, 11.8]],
];

function towerRandom(seed = 8503) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const TOWER_TRAIL_SAMPLES = TOWER_TRAILS.map((pts) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(12, Math.ceil(curve.getLength() / 0.45));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z]);
});
const TOWER_TRAIL_POINTS = TOWER_TRAIL_SAMPLES.flat();

function distanceToTowerTrail(x, z) {
  let best = Infinity;
  for (const [tx, tz] of TOWER_TRAIL_POINTS) {
    const dx = x - tx;
    const dz = z - tz;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function buildTowerGround(scene) {
  const size = 2048;
  const min = -64;
  const span = 128;
  const scale = size / span;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const rnd = towerRandom(851);
  const P = (v) => (v - min) * scale;

  // 1. Distinct biome ground shading for the 5 canon zones + dark outer fog edge
  const shade = document.createElement('canvas');
  shade.width = shade.height = 512;
  const sc = shade.getContext('2d');
  const data = sc.createImageData(512, 512);
  const smooth = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  for (let j = 0; j < 512; j++) {
    for (let i = 0; i < 512; i++) {
      const x = min + (i / 511) * span;
      const z = min + (j / 511) * span;
      const wob = Math.sin(x * 0.16 + z * 0.11) * 1.6 + Math.cos(z * 0.14 - x * 0.08) * 1.4;
      const ex = Math.max(-39 - x, x - 40);
      const ez = Math.max(-31 - z, z - 31);
      const edge = smooth(-5, 9, Math.max(ex, ez) + wob);

      // Zone masks
      const plaza = Math.exp(-(((x + 23) / 16) ** 2 + ((z - 19) / 14) ** 2) * 1.15);
      const sandIsland = Math.exp(-(((x + 22) / 14) ** 2 + ((z + 16) / 13) ** 2) * 1.35);
      const seaRing = Math.exp(-(((x + 22) / 20) ** 2 + ((z + 16) / 19) ** 2) * 1.05) * (1 - smooth(0.28, 0.56, sandIsland));
      const darkForest = Math.exp(-(((x - 6) / 13) ** 2 + ((z - 8) / 13) ** 2) * 1.25);
      const zhongling = Math.exp(-(((x - 14) / 12) ** 2 + ((z + 20) / 12) ** 2) * 1.25);
      const sanctum = Math.exp(-(((x - 31) / 13) ** 2 + ((z + 1) / 19) ** 2) * 1.2);

      // Minghe River channel curving across z ≈ 17.5 around x ∈ [-7, 15]
      const riverCenterZ = 18.2 + Math.sin(x * 0.22) * 1.8;
      const riverMask = smooth(-9, -4, x) * (1 - smooth(13, 18, x)) * Math.exp(-(((z - riverCenterZ) / 2.6) ** 2));

      let r = 34, g = 42, b = 38, a = 0.26;
      // Blend Plaza (pale jade-slate courtyard)
      r += plaza * 36; g += plaza * 42; b += plaza * 34; a = Math.max(a, plaza * 0.42);
      // Blend Floor 1 Sea (deep cyan-teal) & Sandrock Island (warm golden sandstone)
      r = r * (1 - seaRing * 0.7) + 18 * seaRing * 0.7;
      g = g * (1 - seaRing * 0.7) + 58 * seaRing * 0.7;
      b = b * (1 - seaRing * 0.7) + 72 * seaRing * 0.7;
      a = Math.max(a, seaRing * 0.78);

      r = r * (1 - sandIsland * 0.85) + 138 * sandIsland * 0.85;
      g = g * (1 - sandIsland * 0.85) + 108 * sandIsland * 0.85;
      b = b * (1 - sandIsland * 0.85) + 64 * sandIsland * 0.85;
      a = Math.max(a, sandIsland * 0.76);

      // Blend Floor 2 Dark Forest (deep shadowy moss-green)
      r = r * (1 - darkForest * 0.65) + 18 * darkForest * 0.65;
      g = g * (1 - darkForest * 0.65) + 32 * darkForest * 0.65;
      b = b * (1 - darkForest * 0.65) + 24 * darkForest * 0.65;
      a = Math.max(a, darkForest * 0.64);

      // Blend Floor 3 Zhongling (misty pale limestone)
      r = r * (1 - zhongling * 0.72) + 106 * zhongling * 0.72;
      g = g * (1 - zhongling * 0.72) + 118 * zhongling * 0.72;
      b = b * (1 - zhongling * 0.72) + 124 * zhongling * 0.72;
      a = Math.max(a, zhongling * 0.62);

      // Blend Floor 4 Sanctum (deep indigo-obsidian)
      r = r * (1 - sanctum * 0.78) + 28 * sanctum * 0.78;
      g = g * (1 - sanctum * 0.78) + 26 * sanctum * 0.78;
      b = b * (1 - sanctum * 0.78) + 48 * sanctum * 0.78;
      a = Math.max(a, sanctum * 0.74);

      // Minghe River (dark ghostly teal)
      r = r * (1 - riverMask * 0.88) + 14 * riverMask * 0.88;
      g = g * (1 - riverMask * 0.88) + 42 * riverMask * 0.88;
      b = b * (1 - riverMask * 0.88) + 52 * riverMask * 0.88;
      a = Math.max(a, riverMask * 0.86);

      // Outer dark edge shadow
      r = r * (1 - edge * 0.75) + 10 * edge * 0.75;
      g = g * (1 - edge * 0.75) + 16 * edge * 0.75;
      b = b * (1 - edge * 0.75) + 18 * edge * 0.75;
      a = Math.min(0.92, a + edge * 0.62);

      const k = (j * 512 + i) * 4;
      data.data[k] = Math.round(Math.max(0, Math.min(255, r)));
      data.data[k + 1] = Math.round(Math.max(0, Math.min(255, g)));
      data.data[k + 2] = Math.round(Math.max(0, Math.min(255, b)));
      data.data[k + 3] = Math.round(Math.max(0, Math.min(255, a * 255)));
    }
  }
  sc.putImageData(data, 0, 0);
  c.drawImage(shade, 0, 0, size, size);

  // Subtle carved ceremonial rings around Tower Plaza & Floor 4 Sanctum
  const drawRuneRing = (cx, cz, radius, stroke) => {
    c.save();
    c.strokeStyle = stroke;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(P(cx), P(cz), radius * scale, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1.6;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.arc(P(cx), P(cz), (radius - 1.1) * scale, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  };
  drawRuneRing(-16.0, 17.5, 6.2, 'rgba(218, 188, 118, 0.34)');
  drawRuneRing(32.0, -9.5, 7.6, 'rgba(222, 182, 102, 0.36)');
  drawRuneRing(31.0, 8.5, 4.4, 'rgba(162, 130, 232, 0.34)');

  // 2. Continuous winding trails with feathered worn edges + irregular stones
  const trailCanvas = document.createElement('canvas');
  trailCanvas.width = trailCanvas.height = size;
  const t = trailCanvas.getContext('2d');
  const layers = [
    { add: 1.1, color: 'rgba(62, 58, 44, 0.16)' },
    { add: 0.6, color: 'rgba(84, 76, 56, 0.28)' },
    { add: 0.22, color: 'rgba(112, 100, 74, 0.50)' },
    { add: 0.0, color: 'rgba(132, 118, 88, 0.84)' },
  ];
  for (let li = 0; li < layers.length; li++) {
    const layer = layers[li];
    TOWER_TRAIL_SAMPLES.forEach((pts, ti) => {
      pts.forEach(([x, z], i) => {
        const width = (ti === 0 ? 2.6 : 2.15)
          + 0.28 * Math.sin(i * 0.21 + ti * 1.9)
          + 0.18 * Math.sin(i * 0.51 + ti);
        const off = 0.10 * Math.sin(i * 0.67 + li * 1.5);
        const r = Math.max(0.4, width * 0.5 + layer.add * 0.5);
        t.fillStyle = layer.color;
        t.beginPath();
        t.ellipse(P(x + off), P(z - off * 0.6), r * scale * 1.04, r * scale * 0.95, (i % 7) * 0.3, 0, Math.PI * 2);
        t.fill();
      });
    });
  }

  t.globalCompositeOperation = 'source-atop';
  TOWER_TRAIL_SAMPLES.forEach((pts) => {
    pts.forEach(([x, z]) => {
      for (let k = 0; k < 4; k++) {
        const px = x + (rnd() - 0.5) * 3.0;
        const pz = z + (rnd() - 0.5) * 3.0;
        const dark = rnd() > 0.5;
        t.fillStyle = dark ? 'rgba(48, 44, 34, 0.22)' : 'rgba(176, 162, 128, 0.22)';
        t.beginPath();
        t.ellipse(P(px), P(pz), (0.08 + rnd() * 0.26) * scale, (0.05 + rnd() * 0.16) * scale, rnd() * 3, 0, Math.PI * 2);
        t.fill();
      }
      if (rnd() < 0.30) {
        const px = x + (rnd() - 0.5) * 1.8;
        const pz = z + (rnd() - 0.5) * 1.8;
        const rr = 0.12 + rnd() * 0.24;
        const sides = 5 + Math.floor(rnd() * 3);
        const rot = rnd() * Math.PI;
        const poly = [];
        for (let j = 0; j < sides; j++) {
          const a = rot + (j / sides) * Math.PI * 2;
          const v = rr * (0.7 + rnd() * 0.42);
          poly.push([px + Math.cos(a) * v * 1.25, pz + Math.sin(a) * v * 0.72]);
        }
        const path = (dy) => {
          t.beginPath();
          poly.forEach(([a, b], j) => (j ? t.lineTo(P(a), P(b + dy)) : t.moveTo(P(a), P(b + dy))));
          t.closePath();
        };
        path(0.05);
        t.fillStyle = 'rgba(38, 36, 28, 0.42)';
        t.fill();
        path(0);
        const v = Math.floor(rnd() * 24);
        const isStone = x < -8 || x > 20 || z < -10;
        t.fillStyle = isStone
          ? `rgba(${138 + v},${138 + v},${128 + v},0.78)`
          : `rgba(${124 + v},${112 + v},${88 + v},0.80)`;
        t.fill();
      }
    });
  });
  t.globalCompositeOperation = 'source-over';
  c.drawImage(trailCanvas, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(span, span);
  geo.rotateX(-Math.PI / 2);
  const overlay = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  overlay.name = 'YuanqiTowerGroundOverlay';
  overlay.position.set(min + span / 2, 0.018, min + span / 2);
  overlay.renderOrder = -80;
  scene.add(overlay);
}

export function applyTowerAtmosphere(scene, mode = 0) {
  const colors = [0x1c282b, 0x261f22, 0x0b1018];
  scene.background.setHex(colors[mode] ?? colors[0]);
  scene.fog.color.copy(scene.background);
  scene.fog.density = mode === 2 ? 0.0068 : 0.0040;
}

export function buildTowerTerrain(scene, groundPickables, IS_HANDPAINTED) {
  const geo = new THREE.PlaneGeometry(160, 160, 1, 1);
  geo.rotateX(-Math.PI / 2);

  let mat;
  if (IS_HANDPAINTED) {
    const tex = getHandpaintedTexture('yt_ground_plaza', true);
    tex.repeat.set(16, 16);
    mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.90,
      metalness: 0.0,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      color: 0x3b4846,
      roughness: 0.92,
      metalness: 0.0,
    });
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  if (IS_HANDPAINTED) mesh.renderOrder = -100;
  scene.add(mesh);
  groundPickables.push(mesh);

  buildTowerGround(scene);
}

export function populateYuanqiTower(ctx) {
  const {
    scene,
    camera,
    IS_HANDPAINTED,
    colliders,
    occluderBuildings,
    interactSpots,
    addProximityLabel,
    addLanternLight,
    showToast,
    qiFillEl,
    qiTextEl,
    questDescEl,
    travelToScene,
    teleportPlayer,
  } = ctx;

  applyTowerAtmosphere(scene, 0);

  const placeProp = (id, x, z, worldWidth, colRadius = 0, flipX = false, isOcc = false, classicColor = 0x4b5c58, noShadow = false) => {
    if (IS_HANDPAINTED) {
      const meta = getHandpaintedAsset(id);
      const h = meta ? (worldWidth * meta.pixel_size.height) / meta.pixel_size.width : worldWidth;
      const below = meta ? Math.max(0, 1 - meta.anchor[1]) * h : 0;
      const depthBias = below * 1.2 + 0.35;
      const entry = spawnHandpaintedSprite(scene, camera, {
        id, x, y: 0, z, worldWidth, flipX, depthBias, keepDepthOrder: true,
        shadowScale: 0.58,
        noShadow,
        occluderList: isOcc ? occluderBuildings : null,
        occluderRadius: worldWidth * 0.45,
      });
      if (entry && isOcc) {
        const ob = occluderBuildings[occluderBuildings.length - 1];
        ob.forestVisual = { w: worldWidth, h, anchorY: meta ? meta.anchor[1] : 0.9 };
      }
    } else {
      const h = worldWidth * 0.85;
      const g = new THREE.CylinderGeometry(Math.max(0.35, worldWidth * 0.22), Math.max(0.45, worldWidth * 0.32), h, 8);
      const m = new THREE.MeshStandardMaterial({ color: classicColor, roughness: 0.82 });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, h * 0.5, z);
      mesh.castShadow = worldWidth > 3;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (colRadius > 0) colliders.push({ x, z, r: colRadius });
  };

  // === ZONE 0: 塔外 · 幕秦郡都元气塔广场 ===
  placeProp('yt_landmark_return_arch', -34.0, 26.0, 6.4, 1.5, false, false, 0xa89b7c);
  addLanternLight(new THREE.Vector3(-33.0, 3.6, 25.0), 0xffc66e, 3.0, 14);
  addProximityLabel('凡阶广场驿门 · 返藤甲城（Ch.103、356）', [-34.0, 7.2, 26.0], 15.0);
  interactSpots.push({
    id: 'portal_tengjia',
    pos: new THREE.Vector3(-31.5, 0.5, 25.0),
    radius: 4.5,
    label: '[E] 离幕秦郡都返回 藤甲城',
    message: '启程离开幕秦郡都元气塔广场，折返藤甲城卓家（原著 Ch.103、356）。',
    onInteract: () => {
      if (travelToScene) travelToScene('tengjia');
    },
  });

  placeProp('yt_landmark_dais', -29.0, 11.5, 9.0, 3.4, false, true, 0xb8c8c0);
  addLanternLight(new THREE.Vector3(-29.0, 4.8, 12.5), 0x8ef2d4, 3.4, 16);
  addProximityLabel('幕秦侯观礼高台 · 虚空光幕（Ch.355、420）', [-29.0, 8.6, 11.5], 16.0);
  interactSpots.push({
    id: 'yt_plaza_dais',
    pos: new THREE.Vector3(-27.2, 0.5, 16.0),
    radius: 4.6,
    label: '[E] 仰观 虚空光幕 · 百强榜单',
    message: '虚空光幕实时映出四大广场与塔内各层战况——藤甲城卓文已登榜首关注之列（原著 Ch.355、420）！',
    onInteract: () => {
      showToast('虚空光幕流光闪烁：幕秦郡百年元气塔之争，前百名将随幕秦侯出征九郡大战（Ch.103、355）！');
    },
  });

  placeProp('yt_landmark_tower', -16.0, 17.5, 9.4, 3.4, false, true, 0x3b6e60);
  addLanternLight(new THREE.Vector3(-16.0, 4.2, 20.5), 0xffcf58, 4.2, 18);
  addProximityLabel('元气塔主塔 · 金色漩涡入口（Ch.356）', [-16.0, 13.5, 17.5], 17.0);
  interactSpots.push({
    id: 'yt_plaza_tower',
    pos: new THREE.Vector3(-16.0, 0.5, 21.8),
    radius: 4.6,
    label: '[E] 步入金色漩涡 → 第一层 · 砂岩岛',
    message: '金色漩涡轰然运转！天地之力涌入丹田，你已踏入元气塔第一层「砂岩岛」（原著 Ch.356–357）！',
    onInteract: () => {
      qiFillEl.style.width = '100%';
      qiTextEl.textContent = '元力 100 / 100（塔内千倍元气）';
      questDescEl.textContent = '第一层砂岩岛：击败幽冥王，夺取【圣城之力】晋级第二层';
      if (teleportPlayer) teleportPlayer(-21.0, -9.8);
      showToast('已穿越金色漩涡，降临元气塔第一层·砂岩岛（Ch.356–357）！');
    },
  });

  // === ZONE 1: 第一层 · 砂岩岛（千座飞升岛） ===
  placeProp('yt_landmark_sandrock_altar', -22.0, -17.0, 9.6, 3.8, false, true, 0xc49a52);
  addLanternLight(new THREE.Vector3(-22.0, 5.2, -16.0), 0xffd25a, 3.8, 17);
  addProximityLabel('第一层 · 砂岩岛圣城之力（Ch.357、398）', [-22.0, 9.5, -17.0], 16.5);
  interactSpots.push({
    id: 'yt_f1_sandrock',
    pos: new THREE.Vector3(-21.0, 0.5, -10.2),
    radius: 5.0,
    label: '[E] 夺取圣城之力 → 晋级第二层 · 冥河',
    message: '金色小型圣城化光入体！藤甲城力压九龙城与雷宇城，夺得砂岩岛掌控权晋级第二层（原著 Ch.398、420）！',
    onInteract: () => {
      questDescEl.textContent = '第二层冥河与试炼山：渡冥河、穿黑暗森林，破试炼山青铜大门';
      if (teleportPlayer) teleportPlayer(1.5, 22.8);
      showToast('已夺得砂岩岛圣城之力，传送至元气塔第二层·冥河渡口（Ch.420、427）！');
    },
  });

  // === ZONE 2: 第二层 · 冥河、黑暗森林与试炼山 ===
  placeProp('yt_landmark_minghe_pier', 2.0, 19.0, 8.4, 2.8, false, true, 0x3b4d52);
  addLanternLight(new THREE.Vector3(3.0, 3.2, 19.8), 0x5be8ff, 3.2, 14);
  addProximityLabel('第二层 · 冥河古渡口（Ch.427）', [2.0, 7.2, 19.0], 15.5);
  interactSpots.push({
    id: 'yt_f2_minghe',
    pos: new THREE.Vector3(2.0, 0.5, 22.8),
    radius: 4.5,
    label: '[E] 执冥牌渡冥河 · 穿越黑暗森林',
    message: '冥牌泛起幽光，阴舟破开浩瀚冥河雾霭——前方即为危机四伏的黑暗森林与试炼山（原著 Ch.427、455）。',
    onInteract: () => {
      showToast('已凭冥牌渡过冥河！请沿林间古道北行穿越黑暗森林前往试炼山（Ch.427、468）。');
    },
  });

  placeProp('yt_landmark_tiandipan_stele', 4.0, 3.5, 3.4, 1.3, false, true, 0xc8b26a);
  addLanternLight(new THREE.Vector3(4.0, 4.0, 4.5), 0xf6d884, 3.0, 13);
  addProximityLabel('试炼山 · 天地盘碑（Ch.469、480）', [4.0, 6.8, 3.5], 15.0);
  interactSpots.push({
    id: 'yt_f2_tiandipan',
    pos: new THREE.Vector3(5.6, 0.5, 5.4),
    radius: 4.5,
    label: '[E] 参悟天地盘碑 → 晋级第三层 · 钟灵山',
    message: '天地盘碑金芒骤亮！四品小成精神力击溃血魔虚影的战绩映彻光幕，通往第三层白练天梯已开（原著 Ch.469、480、504）！',
    onInteract: () => {
      questDescEl.textContent = '第三层钟灵山：攀登白练天梯，与吕逸涛角逐百强榜首';
      if (teleportPlayer) teleportPlayer(14.0, -14.8);
      showToast('已通过试炼山淘汰赛，步入元气塔第三层·钟灵山（Ch.504）！');
    },
  });

  placeProp('yt_landmark_trial_mountain', 11.5, 0.0, 8.6, 3.4, false, true, 0x5c4b3c);
  addLanternLight(new THREE.Vector3(11.5, 3.8, 3.0), 0xff9a48, 3.2, 15);
  addProximityLabel('第二层 · 试炼山青铜大门（Ch.469、495）', [11.5, 9.2, 0.0], 16.0);
  interactSpots.push({
    id: 'yt_f2_trial_mt',
    pos: new THREE.Vector3(11.8, 0.5, 4.8),
    radius: 4.6,
    label: '[E] 推开青铜大门 · 探试炼山藏宝大殿',
    message: '厚重青铜大门轰然洞开，大殿中隐现青冥混元果与远古禁制余波（原著 Ch.469、495）。',
    onInteract: () => {
      showToast('已开启试炼山青铜大门，感知青冥混元果与远古禁制（Ch.469、495）！');
    },
  });

  // === ZONE 3: 第三层 · 钟灵山（白练天梯） ===
  placeProp('yt_landmark_zhongling_stair', 14.0, -21.0, 10.6, 4.0, false, true, 0xb8c8d4);
  addLanternLight(new THREE.Vector3(14.0, 6.2, -18.5), 0xd8f0ff, 3.8, 18);
  addProximityLabel('第三层 · 钟灵山白练天梯（Ch.504–525）', [14.0, 13.0, -21.0], 17.0);
  interactSpots.push({
    id: 'yt_f3_zhongling',
    pos: new THREE.Vector3(14.0, 0.5, -14.8),
    radius: 5.0,
    label: '[E] 登顶钟灵山百强 → 踏入第四层 · 传承之地',
    message: '万阶威压如岳倾轧！你与白衣天骄吕逸涛并驱登顶山巅，跻身元气塔前百名，开启第四层传承之地（原著 Ch.504–525）！',
    onInteract: () => {
      questDescEl.textContent = '第四层远古传承之地：参悟【空间石碑】与【五座远古传承石像】';
      if (teleportPlayer) teleportPlayer(29.8, 2.0);
      showToast('登顶钟灵山巅！已获第四层资格并传送至远古传承之地（Ch.525、544）！');
    },
  });

  // === ZONE 4: 第四层 · 远古传承之地 ===
  placeProp('yt_landmark_space_stele', 31.0, 8.5, 3.6, 1.4, false, true, 0x6b4ca8);
  addLanternLight(new THREE.Vector3(31.0, 4.0, 9.5), 0xb87cff, 3.6, 15);
  addProximityLabel('第四层 · 空间石碑（Ch.535）', [31.0, 6.8, 8.5], 15.5);
  interactSpots.push({
    id: 'yt_f4_space_stele',
    pos: new THREE.Vector3(30.0, 0.5, 11.8),
    radius: 4.6,
    label: '[E] 感应 空间石碑 · 秘境空间纹',
    message: '紫银空间纹路在石碑表面流转，遥应远古血魔传承与十强秘境（原著 Ch.535）。',
    onInteract: () => {
      showToast('空间石碑共鸣！已感应第四层传承之地核心坐标（Ch.535）。');
    },
  });

  placeProp('yt_landmark_inherit_shrine', 32.0, -9.5, 10.8, 4.2, false, true, 0xc29e52);
  addLanternLight(new THREE.Vector3(32.0, 5.0, -8.5), 0xffd670, 4.2, 18);
  addProximityLabel('第四层 · 五座远古传承石像（Ch.544–545）', [32.0, 9.4, -9.5], 17.0);
  interactSpots.push({
    id: 'yt_f4_inherit',
    pos: new THREE.Vector3(28.8, 0.5, -5.0),
    radius: 5.2,
    label: '[E] 瞻仰 五座远古传承石像',
    message: '虚空金字齐现：天罡宗、瑶池仙苑、风剑宗、蛮山派、逍遥山庄——五座远古宗派全派传承尽显于此（原著 Ch.544–545）！',
    onInteract: () => {
      qiFillEl.style.width = '100%';
      qiTextEl.textContent = '元力 100 / 100（远古传承共鸣）';
      showToast('五座远古传承石像金光大作！元气塔四层试炼已全部探明（Ch.544–545）！');
    },
  });

  // === Zoned Props & Environment Dressing (game_design; zero garden clutter) ===
  const rnd = towerRandom(8520);

  // Plaza ceremonial jade pillars & ancient bronze braziers
  [
    ['yt_prop_jade_pillar', -21.0, 13.0, 1.5],
    ['yt_prop_jade_pillar', -11.5, 14.0, 1.5],
    ['yt_prop_jade_pillar', -23.5, 25.5, 1.5],
    ['yt_prop_ancient_brazier', -20.0, 20.0, 1.6],
    ['yt_prop_ancient_brazier', -12.0, 20.5, 1.6],
    ['yt_prop_ancient_brazier', -31.5, 16.5, 1.5],
  ].forEach(([id, x, z, w]) => placeProp(id, x, z, w, 0.45, false, false, 0x8ea89c));

  // Floor 1 Sandrock Island weathered sandstone spires
  [
    [-31.5, -13.5, 4.4], [-30.0, -23.0, 5.2], [-14.0, -23.5, 4.8],
    [-12.5, -14.0, 3.8], [-27.5, -6.5, 3.5], [-16.0, -6.0, 3.2],
  ].forEach(([x, z, w], i) => placeProp('yt_prop_sandstone_spire', x, z, w, 0.85, i % 2 === 1, true, 0xb88b48));

  // Floor 3 Zhongling Mountain jade pillars & highland rocks
  [
    ['yt_prop_jade_pillar', 9.0, -16.5, 1.5],
    ['yt_prop_jade_pillar', 19.2, -16.5, 1.5],
    ['yt_prop_jade_pillar', 10.5, -26.5, 1.6],
    ['af_veg_wild_rock', 6.5, -22.0, 2.6],
    ['af_veg_wild_rock', 21.5, -23.0, 2.8],
    ['af_veg_wild_rock', 8.0, -11.5, 2.2],
  ].forEach(([id, x, z, w], i) => placeProp(id, x, z, w, 0.55, i % 2 === 1, false, 0x9aaab2));

  // Floor 4 Ancient Inheritance Sanctum bronze braziers & jade pillars
  [
    ['yt_prop_ancient_brazier', 25.5, -6.0, 1.8],
    ['yt_prop_ancient_brazier', 36.5, -4.5, 1.8],
    ['yt_prop_ancient_brazier', 27.5, -16.8, 1.7],
    ['yt_prop_jade_pillar', 26.5, 6.5, 1.6],
    ['yt_prop_jade_pillar', 35.5, 6.5, 1.6],
    ['yt_prop_jade_pillar', 36.5, -15.0, 1.6],
  ].forEach(([id, x, z, w]) => placeProp(id, x, z, w, 0.45, false, false, 0x6b6088));

  // Floor 2 Dark Forest (dense dark pines, dark dead trees, ferns, wild grass & rocks)
  const reserved = [
    ...TOWER_LANDMARKS.map((lm) => [lm.x, lm.z, 5.6]),
    ...interactSpots.map((s) => [s.pos.x, s.pos.z, 2.8]),
    [TOWER_SPAWN.x, TOWER_SPAWN.z, 3.0],
    [-25.0, 15.0, 2.4], [-29.0, 21.5, 2.4], [-17.5, -12.5, 2.6],
    [5.5, 16.5, 2.6], [10.8, 11.2, 2.8], [17.8, -14.5, 2.4],
  ];
  const treePositions = [];
  const canPlaceTree = (x, z, spacing) => {
    if (distanceToTowerTrail(x, z) < 2.6) return false;
    for (const [rx, rz, rr] of reserved) {
      if (Math.hypot(x - rx, z - rz) < rr) return false;
      const sx = (x - rx) - (z - rz);
      const sy = (x - rx) + (z - rz);
      if (rr >= 4 && sy > 0 && sy < rr * 1.3 && Math.abs(sx) < rr * 0.85) return false;
    }
    for (const [tx, tz] of treePositions) {
      if (Math.hypot(x - tx, z - tz) < spacing) return false;
    }
    return true;
  };

  // Dark Forest canopy ring (x ∈ [-10, 22], z ∈ [-5, 17]) + outer woodland perimeter framing
  for (let attempt = 0, count = 0; attempt < 2600 && count < 68; attempt++) {
    const inCore = attempt % 3 !== 0;
    const x = inCore ? -10 + rnd() * 32 : -44 + rnd() * 88;
    const z = inCore ? -6 + rnd() * 23 : -34 + rnd() * 68;
    // Keep Plaza, Sandrock Island, Zhongling Mountain, and Sanctum clean of forest trees
    if (x < -11 && z > 6) continue;
    if (x < -9 && z < -3) continue;
    if (x > 4 && x < 23 && z < -10) continue;
    if (x > 22 && z > -20 && z < 18) continue;
    if (!canPlaceTree(x, z, inCore ? 3.2 : 4.2)) continue;
    const id = rnd() < 0.36 ? 'af_veg_dark_dead_tree' : 'af_veg_deep_pine';
    const w = 5.8 + rnd() * 2.8;
    treePositions.push([x, z]);
    placeProp(id, x, z, w, 0.65, rnd() > 0.5, true, 0x20352c);
    count++;
  }

  // Dark Forest undergrowth (ferns, wild grass, dark rocks, wild shrubs — zero white flowers)
  const underTarget = IS_HANDPAINTED ? 95 : 24;
  for (let attempt = 0, count = 0; attempt < 1800 && count < underTarget; attempt++) {
    const x = -11 + rnd() * 33;
    const z = -6 + rnd() * 28;
    if (distanceToTowerTrail(x, z) < 1.8) continue;
    if (reserved.some(([rx, rz]) => Math.hypot(x - rx, z - rz) < 3.0)) continue;
    const pick = rnd();
    const id = pick < 0.32 ? 'af_veg_fern' : pick < 0.64 ? 'af_veg_wild_grass' : pick < 0.85 ? 'af_veg_wild_rock' : 'af_veg_wild_shrub';
    const w = 0.9 + rnd() * 1.1;
    placeProp(id, x, z, w, 0, rnd() > 0.5, false, 0x2a3b2e);
    count++;
  }

  // === Canon NPCs & Dark Forest Spirit Beast (6 verified canon figures, human height ~2.32-2.40m) ===
  const ytNpcs = [
    {
      id: 'yt_char_lynantian',
      x: -25.0,
      z: 15.0,
      w: 1.013,
      name: '幕秦侯 · 吕南天',
      line: '「元气塔共分四层，一层比一层艰难！凡跻身前百者，皆可随本侯北上皇都出征九郡大战！」（原著 Ch.354–356、421）',
      color: 0x2d6b68,
    },
    {
      id: 'yt_char_guyuetian',
      x: -29.0,
      z: 21.5,
      w: 1.334,
      name: '藤甲城城主 · 古越天',
      line: '「卓文！我们藤甲城只是低级城池，仅有四个名额。只要你能通过第一层，藤甲城便有望跻身前千名晋升中级城池！」（原著 Ch.103、356、420）',
      color: 0x5c4a38,
    },
    {
      id: 'yt_char_youmingw',
      x: -17.5,
      z: -12.5,
      w: 1.419,
      name: '砂岩岛 · 幽冥王',
      line: '「桀桀！砂岩岛的圣城之力已落入本王掌中——区区低级城池武者，也敢觊觎第一层掌控权？」（原著 Ch.396–405）',
      color: 0x6e2028,
    },
    {
      id: 'yt_char_bushi_mingw',
      x: 5.5,
      z: 16.5,
      w: 1.607,
      name: '冥河 · 不死冥王',
      line: '「元气塔第二层入口便是这片浩瀚冥河，唯有取得冥牌，方能渡河穿越黑暗森林抵达核心试炼山。」（原著 Ch.427）',
      color: 0x385860,
    },
    {
      id: 'yt_beast_shadow',
      x: 10.8,
      z: 11.2,
      w: 3.087,
      name: '黑暗森林 · 暗影元兽',
      line: '「呜吼——！」黑暗森林危机四伏，连三轮皇极境武者稍有不慎亦可能陨落于此（原著 Ch.455）！',
      color: 0x3b2c4e,
    },
    {
      id: 'yt_char_lvyitao',
      x: 17.8,
      z: -14.5,
      w: 1.326,
      name: '钟灵山榜首 · 吕逸涛',
      line: '「卓文，这一届元气塔之争中，或许只有你才配作我的对手，有资格在钟灵山巅与我角逐第一。」（原著 Ch.515、525）',
      color: 0xd8e0e8,
    },
  ];

  window.__V82_NPCS__ = [];
  for (const npc of ytNpcs) {
    window.__V82_NPCS__.push({ type: npc.id, x: npc.x, z: npc.z, name: npc.name });
    if (IS_HANDPAINTED) {
      spawnHandpaintedSprite(scene, camera, {
        id: npc.id,
        x: npc.x,
        y: 0,
        z: npc.z,
        worldWidth: npc.w,
        flipX: false,
        depthBias: 0.8,
        keepDepthOrder: true,
        shadowScale: 0.62,
      });
    } else {
      const g = new THREE.CapsuleGeometry(0.45, 1.2, 6, 10);
      const m = new THREE.MeshStandardMaterial({ color: npc.color, roughness: 0.7 });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(npc.x, 1.05, npc.z);
      mesh.castShadow = true;
      scene.add(mesh);
    }
    colliders.push({ x: npc.x, z: npc.z, r: 0.75 });
    addProximityLabel(npc.name, [npc.x, 2.9, npc.z], 12.0);
    interactSpots.push({
      id: npc.name,
      pos: new THREE.Vector3(npc.x, 0.5, npc.z),
      radius: 3.8,
      label: `[E] 对话：${npc.name}`,
      message: `${npc.name}：${npc.line}`,
    });
  }

  if (questDescEl) {
    questDescEl.textContent = '元气塔之争：自塔外金色漩涡入【砂岩岛】→【冥河与试炼山】→【钟灵山】→【远古传承之地】';
  }

  let vignette = document.getElementById('forest-vignette');
  if (!vignette) {
    vignette = document.createElement('div');
    vignette.id = 'forest-vignette';
    vignette.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at center, rgba(6,10,14,0) 58%, rgba(6,10,14,0.16) 80%, rgba(4,8,12,0.42) 100%);';
    document.getElementById('viewport')?.appendChild(vignette);
  }
}
