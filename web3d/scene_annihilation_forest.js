import * as THREE from 'three';
import { getHandpaintedAsset, getHandpaintedTexture, spawnHandpaintedSprite, spawnGroundDecal } from './handpainted_sprites.js';

export const FOREST_MAP_CALIB = {
  centerX: 4.0,
  centerZ: -2.0,
  orthoHeight: 74.0,
  camOffset: [34, 42, 34],
};

export const FOREST_SPAWN = { x: -24.5, z: 22.0 };

export const FOREST_LANDMARKS = [
  {
    id: 'af_road',
    name: '城郊官道界门 · 返藤甲城',
    x: -30.0,
    z: 26.0,
    layer: 'canon',
    ref: '原著 Ch.45、112',
    desc: '通往藤甲城的百里官道林口（相距一日行程），交互即可折返藤甲城卓家。',
    color: '#e5b869',
    icon: '返',
  },
  {
    id: 'af_camp',
    name: '流炎佣兵团 / 柳家营地',
    x: -14.0,
    z: 18.0,
    layer: 'canon',
    ref: '原著 Ch.117、121–122',
    desc: '林间空地营寨，黑玫瑰（韩雪）率流炎佣兵团曾在此遇险；柳家与佣兵联盟亦曾在此扎营图谋血煞岩。',
    color: '#d99858',
    icon: '营',
  },
  {
    id: 'af_ice_pool',
    name: '万年玄冰池 · 冰寒石洞',
    x: -22.0,
    z: -14.0,
    layer: 'canon',
    ref: '原著 Ch.45–50',
    desc: '冰寒石洞内藏万年玄冰池与冰煞寒珠，洞口盘踞一级元兽鳞虎兽。',
    color: '#6ce6ff',
    icon: '冰',
  },
  {
    id: 'af_blood_rock',
    name: '血煞岩 · 奇宝小山谷',
    x: 4.0,
    z: 4.0,
    layer: 'canon',
    ref: '原著 Ch.121–123',
    desc: '外围与内围交界处小山谷，入口耸立血色巨岩；谷内洞穴设禁制，垂暮强者霸血坐化于此，引发冰炎圣符争夺战。',
    color: '#eb6458',
    icon: '血',
  },
  {
    id: 'af_tiansha_eye',
    name: '天煞冥眼 · 寒气流绝地',
    x: 20.0,
    z: -14.0,
    layer: 'canon',
    ref: '原著 Ch.123–135',
    desc: '湮灭森林深处寒气流旋涡绝地，阳实境亦难抵挡；卓文以冰炎圣符吸纳寒气流脱困。',
    color: '#a884ff',
    icon: '眼',
  },
  {
    id: 'af_zijin_gate',
    name: '远古洞府 · 紫金门',
    x: 34.0,
    z: -28.0,
    layer: 'canon',
    ref: '原著 Ch.158、178–181',
    desc: '天煞冥眼深处黑门后的远古遗迹，山岳般紫金门散发刺目紫金光华。',
    color: '#d49cff',
    icon: '门',
  },
  {
    id: 'af_wanhua_stele',
    name: '万化石碑 · 万衍真经',
    x: 37.0,
    z: -14.0,
    layer: 'canon',
    ref: '原著 Ch.181–183',
    desc: '远古洞府核心圣碑，精神威压如千丈山岳，内藏精神秘技《万衍真经》。',
    color: '#f2c972',
    icon: '碑',
  },
];

export function getForestZoneName(p) {
  if (p.x > 25 && p.z < -8) return '远古洞府 · 紫金门与万化石碑';
  if (p.x > 11 && p.z < -4) return '天煞冥眼 · 寒气流绝地';
  if (p.x < -10 && p.z < -4) return '万年玄冰池 · 冰寒石洞';
  if (p.x > -6 && p.x < 16 && p.z > -6 && p.z < 14) return '血煞岩 · 奇宝小山谷';
  if (p.x < -4 && p.z >= 10) return '湮灭森林外围 · 佣兵营地';
  return '湮灭森林 · 妖兽古林';
}


// Continuous, winding trails (game_design). Every landmark is reached at its interaction point.
const FOREST_TRAILS = [
  [[-29.0, 28.0], [-27.2, 24.2], [-24.5, 22.0], [-21.8, 20.7], [-19.8, 18.0]],
  [[-19.8, 18.0], [-20.4, 15.3], [-19.2, 13.6], [-15.5, 12.7], [-12.0, 13.8], [-8.5, 11.2], [-4.5, 12.0], [-1.0, 10.0], [4.0, 9.2]],
  [[-19.2, 13.6], [-17.0, 9.3], [-14.8, 5.2], [-15.8, 1.0], [-18.2, -2.8], [-21.5, -6.0], [-21.0, -8.8]],
  [[-15.0, 3.0], [-11.6, 0.4], [-8.6, -3.2], [-6.0, -7.0]],
  [[4.0, 9.2], [7.0, 10.4], [11.2, 9.5], [13.4, 5.8], [12.2, 1.2], [13.5, -3.2], [12.8, -7.0], [16.0, -10.8]],
  [[16.0, -10.8], [17.8, -7.4], [22.5, -7.0], [26.8, -9.5], [29.8, -14.0], [29.5, -18.5], [32.0, -22.5]],
  [[29.8, -14.0], [33.5, -13.0]],
];

function forestRandom(seed = 8402) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FOREST_TRAIL_SAMPLES = FOREST_TRAILS.map((pts) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(12, Math.ceil(curve.getLength() / 0.45));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z]);
});
const FOREST_TRAIL_POINTS = FOREST_TRAIL_SAMPLES.flat();

function distanceToForestTrail(x, z) {
  let best = Infinity;
  for (const [tx, tz] of FOREST_TRAIL_POINTS) {
    const dx = x - tx, dz = z - tz;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function buildForestPaths(scene) {
  // One blended ground canvas avoids seams where trails branch.
  const size = 2048;
  const min = -60, span = 136;
  const scale = size / span;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const rnd = forestRandom(183);
  const P = (v) => (v - min) * scale;

  // Broad, soft zone shading and darker forest perimeter.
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
      const wobble = Math.sin(x * 0.17 + z * 0.09) * 1.8 + Math.cos(z * 0.15 - x * 0.06) * 1.5;
      const ex = Math.max(-34 - x, x - 44);
      const ez = Math.max(-34 - z, z - 33);
      const edge = smooth(-5, 9, Math.max(ex, ez) + wobble);
      const deep = Math.exp(-(((x - 23) / 22) ** 2 + ((z + 23) / 20) ** 2) * 1.25);
      const ice = Math.exp(-(((x + 24) / 12) ** 2 + ((z + 20) / 11) ** 2) * 1.4);
      const maple = Math.exp(-(((x + 4) / 10) ** 2 + ((z + 11) / 10) ** 2) * 1.5);
      const mottle = 0.5 + 0.25 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) + 0.25 * Math.cos(z * 0.27 - x * 0.13);
      const alpha = Math.min(0.74, 0.02 + edge * 0.58 + deep * 0.36 + ice * 0.10 + mottle * 0.08);
      const k = (j * 512 + i) * 4;
      data.data[k] = 13 + maple * 40 + deep * 12;
      data.data[k + 1] = 25 + (1 - deep) * 8;
      data.data[k + 2] = 22 + deep * 19 + ice * 17;
      data.data[k + 3] = Math.round(alpha * 255);
    }
  }
  sc.putImageData(data, 0, 0);
  c.drawImage(shade, 0, 0, size, size);

  // Feathered outer soil, then a narrower worn center.
  const trailCanvas = document.createElement('canvas');
  trailCanvas.width = trailCanvas.height = size;
  const t = trailCanvas.getContext('2d');
  const layers = [
    { add: 1.15, color: 'rgba(65,55,34,0.16)' },
    { add: 0.65, color: 'rgba(79,65,39,0.25)' },
    { add: 0.25, color: 'rgba(94,76,46,0.48)' },
    { add: 0.0, color: 'rgba(111,91,57,0.88)' },
  ];
  for (let li = 0; li < layers.length; li++) {
    const layer = layers[li];
    FOREST_TRAIL_SAMPLES.forEach((pts, ti) => {
      const side = ti === 3 || ti === 6;
      pts.forEach(([x, z], i) => {
        const width = (side ? 1.45 : 2.25)
          + 0.34 * Math.sin(i * 0.19 + ti * 2.1)
          + 0.20 * Math.sin(i * 0.47 + ti);
        const off = 0.12 * Math.sin(i * 0.71 + li * 1.7);
        const r = Math.max(0.35, width * 0.5 + layer.add * 0.5);
        t.fillStyle = layer.color;
        t.beginPath();
        t.ellipse(P(x + off), P(z - off * 0.6), r * scale * 1.05, r * scale * 0.96, (i % 7) * 0.3, 0, Math.PI * 2);
        t.fill();
      });
    });
  }

  // Keep texture details clipped to the painted trail.
  t.globalCompositeOperation = 'source-atop';
  FOREST_TRAIL_SAMPLES.forEach((pts, ti) => {
    pts.forEach(([x, z]) => {
      for (let k = 0; k < 5; k++) {
        const px = x + (rnd() - 0.5) * 3.2;
        const pz = z + (rnd() - 0.5) * 3.2;
        const dark = rnd() > 0.48;
        t.fillStyle = dark ? 'rgba(54,43,27,0.20)' : 'rgba(151,127,85,0.22)';
        t.beginPath();
        t.ellipse(P(px), P(pz), (0.06 + rnd() * 0.27) * scale, (0.04 + rnd() * 0.16) * scale, rnd() * 3, 0, Math.PI * 2);
        t.fill();
      }
      const ruin = x > 26 && z < -17;
      if (rnd() < (ruin ? 0.62 : 0.23)) {
        const px = x + (rnd() - 0.5) * 1.8;
        const pz = z + (rnd() - 0.5) * 1.8;
        const rr = ruin ? 0.24 + rnd() * 0.30 : 0.10 + rnd() * 0.23;
        const sides = 5 + Math.floor(rnd() * 3);
        const rot = rnd() * Math.PI;
        const poly = [];
        for (let j = 0; j < sides; j++) {
          const a = rot + j / sides * Math.PI * 2;
          const v = rr * (0.68 + rnd() * 0.45);
          poly.push([px + Math.cos(a) * v * 1.25, pz + Math.sin(a) * v * 0.72]);
        }
        const path = (dy) => {
          t.beginPath();
          poly.forEach(([a, b], j) => j ? t.lineTo(P(a), P(b + dy)) : t.moveTo(P(a), P(b + dy)));
          t.closePath();
        };
        path(0.06); t.fillStyle = 'rgba(43,37,25,0.48)'; t.fill();
        path(0);
        const v = Math.floor(rnd() * 24);
        t.fillStyle = x > 11 && z < -3 ? `rgba(${91+v},${91+v},${91+v},0.82)` : `rgba(${126+v},${116+v},${91+v},0.84)`;
        t.fill();
      }
      if (rnd() < 0.035 && !ruin) {
        t.fillStyle = 'rgba(59,49,31,0.38)';
        t.beginPath();
        t.ellipse(P(x + 0.25), P(z), (0.25 + rnd() * 0.40) * scale, (0.12 + rnd() * 0.20) * scale, rnd() * 3, 0, Math.PI * 2);
        t.fill();
      }
    });
  });
  t.globalCompositeOperation = 'source-over';
  c.drawImage(trailCanvas, 0, 0);

  // Loose edge pebbles and dry twigs break up the trail boundary.
  for (let i = 0; i < FOREST_TRAIL_POINTS.length; i += 2) {
    const [x, z] = FOREST_TRAIL_POINTS[i];
    const a = rnd() * Math.PI * 2, dist = 1.35 + rnd() * 1.0;
    const px = x + Math.cos(a) * dist, pz = z + Math.sin(a) * dist;
    c.fillStyle = rnd() > 0.5 ? 'rgba(94,86,61,0.65)' : 'rgba(48,43,28,0.62)';
    c.beginPath();
    c.ellipse(P(px), P(pz), (0.07 + rnd() * 0.13) * scale, (0.05 + rnd() * 0.08) * scale, a, 0, Math.PI * 2);
    c.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(span, span);
  geo.rotateX(-Math.PI / 2);
  const overlay = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
  overlay.name = 'AnnihilationForestWindingTrails';
  overlay.position.set(min + span / 2, 0.018, min + span / 2);
  overlay.renderOrder = -80;
  scene.add(overlay);
  forestAtmosphereMeshes.push(overlay);
}

const forestAtmosphereMeshes = [];

export function applyForestAtmosphere(scene, mode = 0) {
  const colors = [0x182720, 0x211c1c, 0x080f12];
  scene.background.setHex(colors[mode] ?? colors[0]);
  scene.fog.color.copy(scene.background);
  scene.fog.density = mode === 2 ? 0.007 : 0.0045;
}

export function buildForestTerrain(scene, groundPickables, IS_HANDPAINTED) {
  const geo = new THREE.PlaneGeometry(160, 160, 1, 1);
  geo.rotateX(-Math.PI / 2);

  let mat;
  if (IS_HANDPAINTED) {
    const tex = getHandpaintedTexture('af_ground_forest', true);
    tex.repeat.set(16, 16);
    mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      metalness: 0.0,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      color: 0x2c402c,
      roughness: 0.95,
      metalness: 0.0,
    });
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  if (IS_HANDPAINTED) mesh.renderOrder = -100;
  scene.add(mesh);
  groundPickables.push(mesh);

  buildForestPaths(scene);
}

export function populateAnnihilationForest(ctx) {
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
  } = ctx;

  // Forest twilight atmosphere
  applyForestAtmosphere(scene, 0);

  const placeProp = (id, x, z, worldWidth, colRadius = 0, flipX = false, isOcc = false, classicColor = 0x3b5842, noShadow = false) => {
    if (IS_HANDPAINTED) {
      const meta = getHandpaintedAsset(id);
      const h = meta ? worldWidth * meta.pixel_size.height / meta.pixel_size.width : worldWidth;
      // Move the billboard toward the orthographic camera without changing its screen position,
      // so the foreground base of the painted sprite is not sliced off by the ground plane.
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
      const h = worldWidth * 0.75;
      const g = new THREE.ConeGeometry(Math.max(0.35, worldWidth * 0.28), h, 7);
      const m = new THREE.MeshStandardMaterial({ color: classicColor, roughness: 0.85 });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, h * 0.5, z);
      mesh.castShadow = worldWidth > 4;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (colRadius > 0) colliders.push({ x, z, r: colRadius });
  };

  // === 1. 城郊官道界门（双程传送回藤甲城） ===
  placeProp('af_landmark_road_arch', -30.0, 26.0, 7.3, 1.6, false, false, 0x7c5a38);
  addLanternLight(new THREE.Vector3(-28.5, 3.8, 25.5), 0xffa642, 2.8, 13);
  addProximityLabel('城郊官道界门 · 返藤甲城', [-30.0, 7.0, 26], 14.5);
  interactSpots.push({
    id: 'portal_tengjia',
    pos: new THREE.Vector3(-27.0, 0.5, 24.0),
    radius: 4.5,
    label: '[E] 沿官道返回 藤甲城',
    message: '踏上百里官道，折返藤甲城卓家（原著 Ch.45、112）。',
    onInteract: () => {
      if (travelToScene) travelToScene('tengjia');
    },
  });

  // === 2. 流炎佣兵团 / 柳家营地 ===
  placeProp('af_landmark_camp_tent', -14.0, 18.0, 8.8, 2.8, false, true, 0x8a724e);
  placeProp('af_landmark_camp_tent', -8.0, 23.5, 8.0, 2.5, true, true, 0x7c6848);
  addLanternLight(new THREE.Vector3(-12.5, 2.6, 16.5), 0xff8a30, 3.2, 14);
  addProximityLabel('流炎佣兵团 / 柳家营地（Ch.117–122）', [-14.0, 7.4, 18], 14.5);

  // === 3. 万年玄冰池 · 冰寒石洞 (Ch.45-50) ===
  placeProp('af_landmark_ice_pool', -22.0, -14.0, 10.5, 4.0, false, true, 0x4ca8c4);
  placeProp('af_prop_ice_crystal', -28.5, -10.5, 2.8, 0.9, false, false, 0x7ee8ff);
  placeProp('af_prop_ice_crystal', -15.5, -17.0, 2.5, 0.8, true, false, 0x7ee8ff);
  addLanternLight(new THREE.Vector3(-22.0, 3.6, -12.0), 0x5eeeff, 3.6, 16);
  addProximityLabel('万年玄冰池 · 冰寒石洞（Ch.45–50）', [-22.0, 8.0, -14], 16.0);
  interactSpots.push({
    id: 'af_ice_pool',
    pos: new THREE.Vector3(-20.0, 0.5, -8.8),
    radius: 4.8,
    label: '[E] 探查 万年玄冰池 · 冰煞寒珠',
    message: '刺骨寒气扑面而来！池底凝结万年玄冰寒气与冰煞寒珠，曾助卓文修成万年玄冰铠（原著 Ch.45–50、111）。',
    onInteract: () => {
      qiFillEl.style.width = '100%';
      qiTextEl.textContent = '元力 100 / 100（玄冰护体）';
      questDescEl.textContent = '已探查万年玄冰池！沿林间古道东行前往【血煞岩】小山谷';
      showToast('万年玄冰池寒气入体，冰煞寒珠微光流转（原著 Ch.45–50）！');
    },
  });

  // === 4. 血煞岩 · 奇宝小山谷 (Ch.121-123) ===
  placeProp('af_landmark_blood_rock', 4.0, 4.0, 6.6, 3.2, false, true, 0x6b2826);
  addLanternLight(new THREE.Vector3(4.0, 4.0, 7.5), 0xff4636, 3.4, 15);
  addProximityLabel('血煞岩 · 奇宝小山谷（Ch.121–123）', [4.0, 10.2, 4], 16.0);
  interactSpots.push({
    id: 'af_blood_rock',
    pos: new THREE.Vector3(4.0, 0.5, 9.2),
    radius: 4.6,
    label: '[E] 勘探 血煞岩洞穴 · 冰炎圣符',
    message: '血色巨岩下石洞禁制残存，垂暮强者霸血坐化其中；卓文借小黑匿身术智夺冰炎圣符（原著 Ch.121–123）。',
    onInteract: () => {
      questDescEl.textContent = '已勘探血煞岩洞穴！继续深入东北【天煞冥眼】与【远古洞府】';
      showToast('血煞岩禁制余波微震——冰炎圣符气息已感应（原著 Ch.121–123）！');
    },
  });

  // === 5. 天煞冥眼 · 寒气流绝地 (Ch.123-135) ===
  placeProp('af_landmark_tiansha_eye', 20.0, -14.0, 10.8, 3.8, false, false, 0x5c3a8a);
  placeProp('af_prop_ice_crystal', 14.5, -18.0, 2.6, 0.8, false, false, 0x7ee8ff);
  addLanternLight(new THREE.Vector3(20.0, 3.8, -14.0), 0x9b66ff, 4.0, 18);
  addProximityLabel('天煞冥眼 · 寒气流绝地（Ch.123–135）', [20.0, 7.8, -14], 16.5);
  interactSpots.push({
    id: 'af_tiansha',
    pos: new THREE.Vector3(16.0, 0.5, -10.5),
    radius: 4.8,
    label: '[E] 运转 冰炎圣符 · 吸纳寒气流',
    message: '右手冰蓝符纹光华大作，上空恐怖寒气流如万河入海般灌入掌心（原著 Ch.135）！',
    onInteract: () => {
      qiFillEl.style.width = '100%';
      qiTextEl.textContent = '元力 100 / 100（冰炎圣符）';
      questDescEl.textContent = '已平息天煞冥眼寒气流！步入东北深处【紫金门】与【万化石碑】';
      showToast('冰炎圣符运转！天煞冥眼寒气流暂歇（原著 Ch.133–135）。');
    },
  });

  // === 6. 远古洞府 · 紫金门 (Ch.158, 178-181) ===
  placeProp('af_landmark_zijin_gate', 34.0, -28.0, 7.6, 3.2, false, true, 0x7e48a6);
  addLanternLight(new THREE.Vector3(34.0, 5.0, -24.5), 0xd48cff, 3.8, 17);
  addProximityLabel('远古洞府 · 紫金门（Ch.178–181）', [34.0, 8.5, -28], 16.0);
  interactSpots.push({
    id: 'af_zijin',
    pos: new THREE.Vector3(32.0, 0.5, -22.5),
    radius: 4.6,
    label: '[E] 瞻仰 远古洞府 · 紫金门',
    message: '黑门之后矗立山岳般紫金门，紫金光华照彻远古空间（原著 Ch.158、178–181）。',
    onInteract: () => {
      showToast('紫金门古符齐鸣，通往万化石碑的远古空间已洞开（原著 Ch.178–181）！');
    },
  });

  // === 7. 万化石碑 (Ch.181-183) ===
  placeProp('af_landmark_wanhua_stele', 37.0, -14.0, 3.6, 1.6, false, true, 0xc8a44e);
  addLanternLight(new THREE.Vector3(37.0, 4.2, -12.5), 0xf6d072, 3.2, 14);
  addProximityLabel('万化石碑 · 万衍真经（Ch.181–183）', [37.0, 5.5, -14], 15.0);
  interactSpots.push({
    id: 'af_wanhua',
    pos: new THREE.Vector3(33.5, 0.5, -13.0),
    radius: 4.6,
    label: '[E] 参悟 万化石碑 · 万衍真经',
    message: '精神威压如千丈山岳倾轧而来，古碑纹路隐现《万衍真经》残篇（原著 Ch.181–183）！',
    onInteract: () => {
      showToast('神魂一震，已初步参悟万化石碑精神秘技《万衍真经》（原著 Ch.181–183）！');
    },
  });

  // === 8. Distinct forest zones (game_design layout; 死亡枫叶见 Ch.53) ===
  const rnd = forestRandom(5308);
  const reserved = [
    [-30, 26, 4.0], [-24.5, 22, 2.5], [-14, 18, 5.0], [-8, 23.5, 4.2],
    [-22, -14, 6.5], [4, 4, 5.5], [20, -14, 6.4], [34, -28, 5.8], [37, -14, 4.3],
    ...interactSpots.map((s) => [s.pos.x, s.pos.z, 2.6]),
    [-17.5, 16, 2.2], [-18.5, -9.5, 2.6], [9.5, 7.5, 2.2], [-20.8, 19.0, 2.8], [-16.3, 22.3, 2.0], [15.5, -8.5, 2.2],
  ];
  const inMaple = (x, z) => ((x + 4) / 10.5) ** 2 + ((z + 11) / 10.5) ** 2 < 1;
  const inDeep = (x, z) => (x > 9 && z < -2) || (x > 3 && z < -23);
  const inIce = (x, z) => x < -12 && z < -8;
  const treePositions = [];

  const clearForTree = (x, z, spacing) => {
    if (distanceToForestTrail(x, z) < 2.7) return false;
    // Avoid placing outer-forest trees directly in front of trails.
    if (!inDeep(x, z) && distanceToForestTrail(x - 2.6, z - 2.6) < 1.35) return false;
    for (const [rx, rz, rr] of reserved) {
      if (Math.hypot(x - rx, z - rz) < rr) return false;
      // Keep the camera-facing foreground of each landmark reasonably open.
      const sx = (x - rx) - (z - rz);
      const sy = (x - rx) + (z - rz);
      if (rr >= 4 && sy > 0 && sy < rr * 1.35 && Math.abs(sx) < rr * 0.85) return false;
    }
    for (const [tx, tz] of treePositions) {
      if (Math.hypot(x - tx, z - tz) < spacing) return false;
    }
    return true;
  };

  const addTree = (id, x, z, w) => {
    treePositions.push([x, z]);
    // Keep a clear view of the characters without changing the procedural layout elsewhere.
    const figures = [[-18.5, -9.5], [-16.3, 22.3], [-20.8, 19.0], [9.5, 7.5], [15.5, -8.5], [-17.8, 23.8]];
    const covered = figures.some(([fx, fz]) => {
      const right = ((x - fx) - (z - fz)) * Math.SQRT1_2;
      const toward = ((x - fx) + (z - fz)) * Math.SQRT1_2;
      const radius = fx === -18.5 && fz === -9.5 ? 2.3 : 1.5;
      return Math.abs(right) < w * 0.40 + radius && toward > -0.35 && toward < w * 0.95;
    });
    if (covered) return;
    const inside = x > -39 && x < 57 && z > -41 && z < 41;
    placeProp(id, x, z, w, inside ? 0.65 : 0, rnd() > 0.5, true,
      id === 'af_veg_crimson_maple' ? 0x792b24 : id === 'af_veg_dark_dead_tree' ? 0x45443c : 0x203c2d);
  };

  // Dedicated crimson grove: all red maples are confined to this single cluster.
  for (let attempt = 0, count = 0; attempt < 1600 && count < 30; attempt++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    const x = -4 + Math.cos(a) * r * 10.0;
    const z = -11 + Math.sin(a) * r * 10.0;
    if (!clearForTree(x, z, 2.65)) continue;
    addTree('af_veg_crimson_maple', x, z, 5.8 + rnd() * 2.5);
    count++;
  }

  // Dense woodland elsewhere, thickening toward 天煞冥眼.
  let normalCount = 0, deepCount = 0;
  for (let attempt = 0; attempt < 6500 && (normalCount < 88 || deepCount < 88); attempt++) {
    const deepTry = attempt % 2 === 0;
    const x = deepTry ? 4 + rnd() * 48 : -47 + rnd() * 99;
    const z = deepTry ? -43 + rnd() * 40 : -43 + rnd() * 88;
    if (inMaple(x, z)) continue;
    const deep = inDeep(x, z);
    if (deep ? deepCount >= 88 : normalCount >= 88) continue;
    if (!clearForTree(x, z, deep ? 3.05 : 4.15)) continue;
    let id;
    const pick = rnd();
    if (deep) {
      const nearEye = Math.hypot(x - 23, z + 18) < 17;
      id = pick < (nearEye ? 0.55 : 0.38) ? 'af_veg_dark_dead_tree' : pick < 0.91 ? 'af_veg_deep_pine' : 'af_veg_ancient_pine';
      deepCount++;
    } else if (inIce(x, z)) {
      id = pick < 0.28 ? 'af_veg_dark_dead_tree' : 'af_veg_deep_pine';
      normalCount++;
    } else {
      id = pick < 0.08 ? 'af_veg_dark_dead_tree' : pick < 0.40 ? 'af_veg_deep_pine' : 'af_veg_ancient_pine';
      normalCount++;
    }
    addTree(id, x, z, 6.2 + rnd() * 3.2);
    if (normalCount >= 88 && deepCount >= 88) break;
  }

  // Ice crystals remain local to the cold regions.
  [[-28, -18, 2.8], [-15.5, -18.5, 2.5], [-27.5, -10, 2.3], [25.5, -19, 2.4], [14.8, -21, 2.7], [23, -24, 2.2]]
    .forEach(([x, z, w], i) => placeProp('af_prop_ice_crystal', x, z, w, 0.7, i % 2 === 1, false, 0x6ba8b5));

  // Ground cover: grasses, ferns, wild shrubs and irregular rocks.
  const underTarget = IS_HANDPAINTED ? 235 : 45;
  let underCount = 0;
  for (let attempt = 0; attempt < 4000 && underCount < underTarget; attempt++) {
    const x = -40 + rnd() * 88;
    const z = -37 + rnd() * 74;
    const dt = distanceToForestTrail(x, z);
    if (dt < 1.65) continue;
    if (FOREST_LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < (lm.id === 'af_road' ? 2.2 : 3.7))) continue;
    if (interactSpots.some((s) => Math.hypot(x - s.pos.x, z - s.pos.z) < 1.5)) continue;
    const figures = [[-24.5, 22], [-16.3, 22.3], [-18.9, 23.6], [-20.8, 19], [-20.5, -7.5], [-18.5, -9.5], [9.5, 7.5], [15.5, -8.5]];
    if (figures.some(([fx, fz]) => {
      const right = ((x - fx) - (z - fz)) * Math.SQRT1_2;
      const toward = ((x - fx) + (z - fz)) * Math.SQRT1_2;
      return Math.abs(right) < 2.2 && toward > -1.0 && toward < 3.6;
    })) continue;
    const deep = inDeep(x, z);
    const pick = rnd();
    let id, w;
    if (deep) {
      if (pick < 0.40) { id = 'af_veg_wild_rock'; w = 0.8 + rnd() * 1.8; }
      else if (pick < 0.70) { id = 'af_veg_wild_grass'; w = 0.8 + rnd() * 0.9; }
      else if (pick < 0.91) { id = 'af_veg_fern'; w = 1.0 + rnd() * 1.1; }
      else { id = 'af_veg_wild_shrub'; w = 1.1 + rnd() * 1.0; }
    } else {
      if (pick < 0.34) { id = 'af_veg_wild_grass'; w = 0.9 + rnd() * 1.2; }
      else if (pick < 0.67) { id = 'af_veg_fern'; w = 1.1 + rnd() * 1.4; }
      else if (pick < 0.87) { id = 'af_veg_wild_rock'; w = 0.8 + rnd() * 1.9; }
      else { id = 'af_veg_wild_shrub'; w = 1.2 + rnd() * 1.2; }
    }
    placeProp(id, x, z, w, id === 'af_veg_wild_rock' && w > 1.9 && dt > 3 ? 0.55 : 0, rnd() > 0.5, false, 0x30412d);
    underCount++;
  }
  // Only a few remnants of garden vegetation at the outer entrance.
  placeProp('veg_bamboo_cluster', -35.5, 30.5, 2.6, 0, false, false, 0x355236);
  placeProp('veg_bamboo_cluster', -37.0, 28.0, 2.2, 0, true, false, 0x355236);
  placeProp('veg_shrub_v2', -33.0, 32.0, 1.1, 0, false, false, 0x355236);
  placeProp('veg_shrub_v2', -36.0, 22.0, 1.0, 0, true, false, 0x355236);

  // Camp supplies and a pair of weathered ruin lanterns.
  [
    ['prop_firewood_stack', -10.8, 16.0, 1.35],
    ['prop_wine_jars', -11.5, 20.5, 1.1],
    ['prop_stone_lantern', -29.5, 21.8, 1.0],
    ['prop_stone_lantern', 28.0, -26.5, 1.1],
    ['prop_stone_lantern', 39.0, -25.5, 1.1],
    ['prop_firewood_stack', -5.5, 24.5, 1.3],
  ].forEach(([id, x, z, w], i) => placeProp(id, x, z, w, 0, i % 2 === 1, false, 0x3b4e38));

  if (IS_HANDPAINTED) {
    // Crimson leaf litter is restricted to the crimson maple grove.
    for (let i = 0; i < 28; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.96;
      const x = -4 + Math.cos(a) * r * 11;
      const z = -11 + Math.sin(a) * r * 11;
      const w = 2.5 + rnd() * 3.5;
      spawnGroundDecal(scene, {
        id: 'af_decal_maple_leaves', x, y: 0.025, z,
        worldWidth: w, worldDepth: w * (0.65 + rnd() * 0.4),
        yaw: rnd() * Math.PI * 2, opacity: 0.55 + rnd() * 0.35,
      });
    }
  }

  // === 9. Canon NPCs & Tier-1 Spirit Beast (4 verified canon figures) ===
  const afNpcs = [
    {
      id: 'af_char_heimeigui',
      x: -16.3,
      z: 22.3,
      w: 1.295,
      name: '黑玫瑰 · 韩雪',
      line: '「卓文小弟弟，冰寒石洞里那头一级元兽鳞虎兽极不好惹，前头血煞岩更是柳家与千殇设局之地，千万当心！」（原著 Ch.45、48、117）',
      color: 0xb83648,
    },
    {
      id: 'af_beast_linhu',
      x: -18.5,
      z: -9.5,
      w: 3.814,
      name: '一级元兽 · 鳞虎兽',
      line: '「吼——！」身披玄铁厚鳞的虎形一级元兽猩红双瞳紧盯洞口，感应到你体内五爪金龙龙气后竟略显忌惮！（原著 Ch.48–49）',
      color: 0x3b444c,
    },
    {
      id: 'af_char_qianshang',
      x: 9.5,
      z: 7.5,
      w: 1.317,
      name: '佣兵联盟首领 · 千殇',
      line: '「嘿，敢在柳川镇柳家与我佣兵联盟眼皮底下抢血煞岩奇宝？小刀可不长眼！」（原著 Ch.122–123）',
      color: 0x2c3038,
    },
    {
      id: 'af_beast_linhu',
      x: -20.8,
      z: 19.0,
      w: 3.814,
      name: '外围巡林 · 鳞虎兽',
      line: '「低吼——」湮灭森林外围游荡的一级元兽鳞虎兽，利爪刨地，似在搜寻猎物！（原著 Ch.48）',
      color: 0x3b444c,
    },
    {
      id: 'af_char_liujitian',
      x: 15.5,
      z: -8.5,
      w: 2.290,
      name: '柳家强者 · 柳继天',
      line: '「前方乃天煞冥眼绝地，寒气流连阳实境都难生还——夺我柳家奇宝者，插翅难逃！」（原著 Ch.122–123）',
      color: 0x5c3c7a,
    },
  ];

  window.__V82_NPCS__ = [];
  for (const npc of afNpcs) {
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
    addProximityLabel(npc.name, [npc.x, 2.85, npc.z], 11.0);
    interactSpots.push({
      id: npc.name,
      pos: new THREE.Vector3(npc.x, 0.5, npc.z),
      radius: 3.6,
      label: `[E] 对话：${npc.name}`,
      message: `${npc.name}：${npc.line}`,
    });
  }

  if (questDescEl) {
    questDescEl.textContent = '探索湮灭森林：探查【万年玄冰池】、【血煞岩】、【天煞冥眼】与【紫金门】';
  }
  applyForestAtmosphere(scene, 0);
  let vignette = document.getElementById('forest-vignette');
  if (!vignette) {
    vignette = document.createElement('div');
    vignette.id = 'forest-vignette';
    vignette.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at center, rgba(5,12,10,0) 55%, rgba(5,12,10,0.18) 78%, rgba(4,10,9,0.48) 100%);';
    document.getElementById('viewport')?.appendChild(vignette);
  }
}
