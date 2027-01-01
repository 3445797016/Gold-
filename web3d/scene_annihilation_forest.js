import * as THREE from 'three';
import { getHandpaintedTexture, spawnHandpaintedSprite, spawnGroundDecal } from './handpainted_sprites.js';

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

  // Subtle dirt trail decals connecting Road -> Camp -> Blood Rock -> Ice Pool & Tiansha Eye -> Zijin Gate
  const trailPts = [
    [-29, 25], [-23, 21], [-16, 18], [-8, 13], [0, 8],
    [-16, 10], [-18, 2], [-20, -6],
    [10, -2], [16, -8], [26, -18], [32, -22], [35, -16],
  ];
  const padGeo = new THREE.CircleGeometry(2.6, 14);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshBasicMaterial({
    color: 0x4b4232,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  for (const [tx, tz] of trailPts) {
    const d = new THREE.Mesh(padGeo, padMat);
    d.position.set(tx, 0.03, tz);
    d.renderOrder = -80;
    scene.add(d);
  }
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
  scene.background = new THREE.Color(0x16221e);
  scene.fog = new THREE.FogExp2(0x16221e, 0.0042);

  const placeProp = (id, x, z, worldWidth, colRadius = 0, flipX = false, isOcc = false, classicColor = 0x3b5842) => {
    if (IS_HANDPAINTED) {
      spawnHandpaintedSprite(scene, camera, {
        id,
        x,
        y: 0,
        z,
        worldWidth,
        flipX,
        shadowScale: 0.72,
        occluderList: isOcc ? occluderBuildings : null,
        occluderRadius: worldWidth * 0.45,
      });
    } else {
      const h = worldWidth * 0.75;
      const g = new THREE.ConeGeometry(Math.max(1.0, worldWidth * 0.28), h, 7);
      const m = new THREE.MeshStandardMaterial({ color: classicColor, roughness: 0.85 });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, h * 0.5, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (colRadius > 0) colliders.push({ x, z, r: colRadius });
  };

  // === 1. 城郊官道界门（双程传送回藤甲城） ===
  placeProp('af_landmark_road_arch', -30.0, 26.0, 9.2, 1.8, false, false, 0x7c5a38);
  addLanternLight(new THREE.Vector3(-28.5, 3.8, 25.5), 0xffa642, 2.8, 13);
  addProximityLabel('城郊官道界门 · 返藤甲城', [-30.0, 8.8, 26.0], 14.5);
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
  placeProp('af_landmark_camp_tent', -14.0, 18.0, 9.4, 3.2, false, true, 0x8a724e);
  placeProp('af_landmark_camp_tent', -8.0, 23.5, 7.6, 2.6, true, true, 0x7c6848);
  addLanternLight(new THREE.Vector3(-12.5, 2.6, 16.5), 0xff8a30, 3.2, 14);
  addProximityLabel('流炎佣兵团 / 柳家营地（Ch.117–122）', [-14.0, 8.5, 18.0], 14.5);

  // === 3. 万年玄冰池 · 冰寒石洞 (Ch.45-50) ===
  placeProp('af_landmark_ice_pool', -22.0, -14.0, 13.2, 4.2, false, true, 0x4ca8c4);
  placeProp('af_prop_ice_crystal', -28.5, -10.5, 4.2, 1.3, false, false, 0x7ee8ff);
  placeProp('af_prop_ice_crystal', -15.5, -17.0, 3.8, 1.2, true, false, 0x7ee8ff);
  addLanternLight(new THREE.Vector3(-22.0, 3.6, -12.0), 0x5eeeff, 3.6, 16);
  addProximityLabel('万年玄冰池 · 冰寒石洞（Ch.45–50）', [-22.0, 10.6, -14.0], 16.0);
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
  placeProp('af_landmark_blood_rock', 4.0, 4.0, 10.8, 3.6, false, true, 0x6b2826);
  addLanternLight(new THREE.Vector3(4.0, 4.0, 7.5), 0xff4636, 3.4, 15);
  addProximityLabel('血煞岩 · 奇宝小山谷（Ch.121–123）', [4.0, 12.6, 4.0], 16.0);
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
  placeProp('af_landmark_tiansha_eye', 20.0, -14.0, 13.6, 3.8, false, false, 0x5c3a8a);
  placeProp('af_prop_ice_crystal', 14.5, -18.0, 4.0, 1.2, false, false, 0x7ee8ff);
  addLanternLight(new THREE.Vector3(20.0, 3.8, -14.0), 0x9b66ff, 4.0, 18);
  addProximityLabel('天煞冥眼 · 寒气流绝地（Ch.123–135）', [20.0, 9.6, -14.0], 16.5);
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
  placeProp('af_landmark_zijin_gate', 34.0, -28.0, 11.4, 3.5, false, true, 0x7e48a6);
  addLanternLight(new THREE.Vector3(34.0, 5.0, -24.5), 0xd48cff, 3.8, 17);
  addProximityLabel('远古洞府 · 紫金门（Ch.178–181）', [34.0, 12.2, -28.0], 16.0);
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
  placeProp('af_landmark_wanhua_stele', 37.0, -14.0, 7.6, 2.2, false, true, 0xc8a44e);
  addLanternLight(new THREE.Vector3(37.0, 4.2, -12.5), 0xf6d072, 3.2, 14);
  addProximityLabel('万化石碑 · 万衍真经（Ch.181–183）', [37.0, 10.6, -14.0], 15.0);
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

  // === 8. Rich Layered Forest Flora, Wilderness Props & Ground Decals (game_design, Ch.53 死亡枫叶林) ===
  const trees = [
    // Perimeter & deep woodland ancient pines
    ['af_veg_ancient_pine', -36, 16, 9.2, 1.3], ['af_veg_ancient_pine', -35, 4, 9.4, 1.3],
    ['af_veg_ancient_pine', -36, -8, 9.0, 1.3], ['af_veg_ancient_pine', -34, -24, 9.2, 1.3],
    ['af_veg_ancient_pine', -22, -31, 8.8, 1.3], ['af_veg_ancient_pine', -10, -30, 9.0, 1.3],
    ['af_veg_ancient_pine', 4, -29, 9.2, 1.3], ['af_veg_ancient_pine', 18, -32, 9.0, 1.3],
    ['af_veg_ancient_pine', -24, 33, 8.8, 1.2], ['af_veg_ancient_pine', -8, 32, 9.0, 1.2],
    ['af_veg_ancient_pine', 6, 28, 8.8, 1.2], ['af_veg_ancient_pine', 18, 24, 9.0, 1.3],
    ['af_veg_ancient_pine', 32, 16, 9.2, 1.3], ['af_veg_ancient_pine', 44, 6, 9.0, 1.3],
    ['af_veg_ancient_pine', 46, -8, 9.0, 1.3], ['af_veg_ancient_pine', -34, 32, 8.6, 1.2],
    // Crimson maple groves (死亡枫叶林 Ch.53)
    ['af_veg_crimson_maple', -24, 6, 8.4, 1.2], ['af_veg_crimson_maple', -8, 3, 8.6, 1.2],
    ['af_veg_crimson_maple', 12, 15, 8.2, 1.2], ['af_veg_crimson_maple', -4, -14, 8.8, 1.2],
    ['af_veg_crimson_maple', 24, 5, 8.4, 1.2], ['af_veg_crimson_maple', -14, -4, 7.8, 1.1],
    ['af_veg_crimson_maple', 14, -2, 8.0, 1.1], ['af_veg_crimson_maple', -2, 18, 8.2, 1.1],
    ['af_veg_crimson_maple', 28, 18, 8.4, 1.2], ['af_veg_crimson_maple', -28, -2, 8.0, 1.1],
    // Dead spirit-wood trees around Tiansha Eye & Ancient Ruin
    ['af_veg_dead_tree', 12, -23, 7.8, 1.1], ['af_veg_dead_tree', 28, -4, 8.0, 1.1],
    ['af_veg_dead_tree', 44, -22, 8.2, 1.1], ['af_veg_dead_tree', -13, -24, 7.6, 1.1],
    ['af_veg_dead_tree', 24, -28, 7.8, 1.1], ['af_veg_dead_tree', 42, -32, 8.0, 1.1],
    ['af_veg_dead_tree', 10, -14, 7.4, 1.0],
    // Extra frost crystal clusters around 万年玄冰池 & 天煞冥眼
    ['af_prop_ice_crystal', -29, -18, 4.4, 1.2], ['af_prop_ice_crystal', -15, -21, 3.8, 1.1],
    ['af_prop_ice_crystal', -26, -6, 3.6, 1.0], ['af_prop_ice_crystal', 26, -10, 4.0, 1.1],
    ['af_prop_ice_crystal', 16, -22, 4.2, 1.1], ['af_prop_ice_crystal', 29, -22, 3.8, 1.0],
  ];
  trees.forEach(([id, tx, tz, w, r], i) => {
    placeProp(id, tx, tz, w, r, i % 2 === 1, false, id.includes('maple') ? 0x8a2c24 : 0x26442c);
  });

  // Underbrush shrubs, mossy boulders, bamboo clusters & expedition camp props (zero collider clutter on trails)
  const underbrush = [
    // Shrubs & moss rocks distributed across spawn, road, camp, Blood Rock & ruin perimeter
    ['veg_shrub', -32, 22, 2.8], ['veg_shrub_v2', -27, 29, 2.6], ['veg_shrub', -21, 26, 2.5],
    ['veg_shrub_v2', -18, 22, 2.4], ['veg_shrub', -10, 26, 2.7], ['veg_shrub_v2', -5, 16, 2.5],
    ['veg_shrub', -26, 14, 2.6], ['veg_shrub_v2', -20, 11, 2.4], ['veg_shrub', -12, 8, 2.6],
    ['veg_shrub_v2', -3, 10, 2.5], ['veg_shrub', 8, 12, 2.6], ['veg_shrub_v2', 14, 8, 2.5],
    ['veg_shrub', 1, -2, 2.6], ['veg_shrub_v2', -9, -8, 2.5], ['veg_shrub', -16, -3, 2.4],
    ['veg_shrub_v2', -27, -4, 2.7], ['veg_shrub', -14, -18, 2.5], ['veg_shrub_v2', -5, -22, 2.6],
    ['veg_shrub', 6, -18, 2.5], ['veg_shrub_v2', 18, -5, 2.6], ['veg_shrub', 26, -1, 2.5],
    ['veg_shrub_v2', 32, -8, 2.6], ['veg_shrub', 41, -10, 2.7], ['veg_shrub_v2', 39, -24, 2.5],
    ['veg_shrub', 29, -31, 2.6], ['veg_shrub_v2', 20, 14, 2.6], ['veg_shrub', 4, 22, 2.5],
    ['veg_shrub_v2', -31, 9, 2.6], ['veg_shrub', -23, 18, 2.3], ['veg_shrub_v2', -19, 24, 2.4],
    // Moss rocks & boulders
    ['veg_moss_rock', -33, 24, 3.2], ['veg_rock_v2', -24, 27, 3.0], ['veg_moss_rock', -11, 13, 3.0],
    ['veg_rock_v2', -2, 4, 3.2], ['veg_moss_rock', 10, 2, 3.4], ['veg_rock_v2', 7, -5, 3.1],
    ['veg_moss_rock', -18, -16, 3.2], ['veg_rock_v2', -26, -14, 3.4], ['veg_moss_rock', 14, -16, 3.2],
    ['veg_rock_v2', 25, -18, 3.4], ['veg_moss_rock', 32, -21, 3.0], ['veg_rock_v2', 40, -18, 3.2],
    ['veg_moss_rock', 35, -9, 3.0], ['veg_rock_v2', -6, 22, 3.1], ['veg_moss_rock', 16, 18, 3.2],
    // Bamboo clusters along outer woodland edges
    ['veg_bamboo_cluster', -31, 19, 4.6], ['veg_bamboo_cluster', -20, 29, 4.8],
    ['veg_bamboo_cluster', -4, 26, 4.6], ['veg_bamboo_cluster', -28, 10, 4.5],
    ['veg_bamboo_cluster', 12, 21, 4.8], ['veg_bamboo_cluster', 22, 11, 4.6],
    // Mercenary camp supplies & road lanterns (game_design dressing)
    ['prop_firewood_stack', -17.5, 20.5, 2.6], ['prop_wine_jars', -11.5, 20.5, 2.2],
    ['prop_incense_cauldron', -13.5, 14.5, 2.2], ['prop_stone_lantern', -27.5, 22.8, 1.8],
    ['prop_stone_lantern', -21.5, 19.5, 1.8], ['prop_stone_lantern', 31.0, -24.5, 2.0],
    ['prop_stone_lantern', 36.5, -24.5, 2.0], ['prop_firewood_stack', -6.5, 21.0, 2.4],
  ];
  underbrush.forEach(([id, ux, uz, w], i) => {
    placeProp(id, ux, uz, w, 0, i % 2 === 1, false, 0x3b4e38);
  });

  // Hand-painted ground decals (34 decals: stepping stones, fallen petals, moss, puddles along trails)
  if (IS_HANDPAINTED) {
    const decals = [
      // Forest trail stepping stones & mud puddles from Road -> Camp -> Blood Rock -> Ice Pool -> Ruin
      ['decal_worn_path', -28.5, 24.5, 3.4], ['decal_worn_path', -25.0, 22.0, 3.2],
      ['decal_worn_path', -21.0, 20.0, 3.4], ['decal_worn_path', -16.5, 17.5, 3.4],
      ['decal_worn_path', -11.0, 14.5, 3.2], ['decal_worn_path', -6.0, 11.5, 3.2],
      ['decal_worn_path', -1.0, 8.5, 3.4], ['decal_worn_path', 3.5, 9.0, 3.6],
      ['decal_worn_path', -16.5, 11.0, 3.2], ['decal_worn_path', -18.5, 4.5, 3.2],
      ['decal_worn_path', -19.5, -2.5, 3.2], ['decal_worn_path', -20.5, -8.5, 3.6],
      ['decal_worn_path', 9.0, 3.5, 3.2], ['decal_worn_path', 13.5, -3.0, 3.2],
      ['decal_worn_path', 16.5, -9.5, 3.4], ['decal_worn_path', 24.5, -16.5, 3.4],
      ['decal_worn_path', 30.5, -21.0, 3.6], ['decal_worn_path', 34.5, -17.0, 3.4],
      // Moss & ancient stone patches near shrines & ruins
      ['decal_worn_path', -24.5, -10.5, 4.2], ['decal_worn_path', -18.0, -13.0, 3.8],
      ['decal_worn_path', 4.5, 1.0, 4.0], ['decal_worn_path', 19.0, -11.0, 4.2],
      ['decal_worn_path', 33.5, -24.0, 4.4], ['decal_worn_path', 36.0, -12.5, 4.0],
      // Fallen maple leaves / woodland petals
      ['decal_fallen_petals', -23.0, 8.0, 3.8], ['decal_fallen_petals', -7.5, 4.5, 3.8],
      ['decal_fallen_petals', 11.0, 13.5, 3.6], ['decal_fallen_petals', -3.5, -12.0, 3.8],
      ['decal_fallen_petals', 22.5, 4.5, 3.6], ['decal_fallen_petals', -14.0, -2.5, 3.5],
      // Forest rain puddles near camp & Ice Pool
      ['decal_puddle', -26.0, 18.5, 3.4], ['decal_puddle', -12.5, 22.5, 3.2],
      ['decal_puddle', -22.5, -6.5, 3.6], ['decal_puddle', 8.0, -9.5, 3.4],
    ];
    decals.forEach(([did, dx, dz, sz], i) => {
      spawnGroundDecal(scene, { id: did, x: dx, y: 0.04, z: dz, size: sz, rotationY: (i * 0.9) % (Math.PI * 2), opacity: 0.86 });
    });
  }

  // === 9. Canon NPCs & Tier-1 Spirit Beast (4 verified canon figures) ===
  const afNpcs = [
    {
      id: 'af_char_heimeigui',
      x: -17.5,
      z: 16.0,
      w: 2.35,
      name: '黑玫瑰 · 韩雪',
      line: '「卓文小弟弟，冰寒石洞里那头一级元兽鳞虎兽极不好惹，前头血煞岩更是柳家与千殇设局之地，千万当心！」（原著 Ch.45、48、117）',
      color: 0xb83648,
    },
    {
      id: 'af_beast_linhu',
      x: -18.5,
      z: -9.5,
      w: 3.65,
      name: '一级元兽 · 鳞虎兽',
      line: '「吼——！」身披玄铁厚鳞的虎形一级元兽猩红双瞳紧盯洞口，感应到你体内五爪金龙龙气后竟略显忌惮！（原著 Ch.48–49）',
      color: 0x3b444c,
    },
    {
      id: 'af_char_qianshang',
      x: 9.5,
      z: 7.5,
      w: 2.35,
      name: '佣兵联盟首领 · 千殇',
      line: '「嘿，敢在柳川镇柳家与我佣兵联盟眼皮底下抢血煞岩奇宝？小刀可不长眼！」（原著 Ch.122–123）',
      color: 0x2c3038,
    },
    {
      id: 'af_beast_linhu',
      x: -22.5,
      z: 11.5,
      w: 3.3,
      name: '外围巡林 · 鳞虎兽',
      line: '「低吼——」湮灭森林外围游荡的一级元兽鳞虎兽，利爪刨地，似在搜寻猎物！（原著 Ch.48）',
      color: 0x3b444c,
    },
    {
      id: 'af_char_liujitian',
      x: 15.5,
      z: -8.5,
      w: 2.55,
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
    addProximityLabel(npc.name, [npc.x, 3.2, npc.z], 11.0);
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
}
