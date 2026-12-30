import * as THREE from 'three';

const texLoader = new THREE.TextureLoader();

function loadTex(path, repeat = 1, color = true) {
  const t = texLoader.load(path);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function adoptMap(oldMap, src, color = true) {
  const t = src.clone();
  t.wrapS = oldMap ? oldMap.wrapS : THREE.RepeatWrapping;
  t.wrapT = oldMap ? oldMap.wrapT : THREE.RepeatWrapping;
  if (oldMap) {
    t.repeat.copy(oldMap.repeat);
    t.offset.copy(oldMap.offset);
    t.center.copy(oldMap.center);
    t.rotation = oldMap.rotation;
  }
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const sync = () => {
    if (src.image) {
      t.image = src.image;
      t.needsUpdate = true;
    } else {
      requestAnimationFrame(sync);
    }
  };
  sync();
  return t;
}

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  sph: new THREE.SphereGeometry(1, 8, 6),
  plane: new THREE.PlaneGeometry(1, 1),
};

const MATS = {};
function mats() {
  if (MATS.ready) return MATS;
  MATS.wood = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wood_dark_albedo.png', 2),
    normalMap: loadTex('./assets/textures/wood_dark_normal.png', 2, false),
    color: 0x8a6844,
    roughness: 0.78,
    metalness: 0.02,
  });
  MATS.brick = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wall_bluebrick_albedo.png', 2.4),
    normalMap: loadTex('./assets/textures/wall_bluebrick_normal.png', 2.4, false),
    roughness: 0.9,
  });
  MATS.woodLite = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wood_dark_albedo.png', 2),
    color: 0xc4a06a,
    roughness: 0.72,
    metalness: 0.02,
  });
  MATS.vermilion = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wood_vermilion_albedo.png', 2),
    roughness: 0.62,
    metalness: 0.04,
  });
  MATS.stone = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wall_stone_albedo.png', 2),
    normalMap: loadTex('./assets/textures/wall_stone_normal.png', 2, false),
    roughness: 0.88,
  });
  MATS.plaster = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/wall_plaster_albedo.png', 1.4),
    normalMap: loadTex('./assets/textures/wall_plaster_normal.png', 1.4, false),
    roughness: 0.9,
  });
  MATS.floor = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/ground_wood_interior_albedo.png', 2.2),
    normalMap: loadTex('./assets/textures/ground_wood_interior_normal.png', 2.2, false),
    roughness: 0.74,
  });
  MATS.banner = new THREE.MeshStandardMaterial({
    map: loadTex('./assets/textures/cloth_banner.png', 1),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  MATS.clothRed = new THREE.MeshStandardMaterial({ color: 0x9a2c28, roughness: 0.82, side: THREE.DoubleSide });
  MATS.clothBlue = new THREE.MeshStandardMaterial({ color: 0x2d4f78, roughness: 0.82, side: THREE.DoubleSide });
  MATS.clothOchre = new THREE.MeshStandardMaterial({ color: 0xb07a32, roughness: 0.84, side: THREE.DoubleSide });
  MATS.clothCream = new THREE.MeshStandardMaterial({ color: 0xd8c8a4, roughness: 0.86, side: THREE.DoubleSide });
  MATS.clothGreen = new THREE.MeshStandardMaterial({ color: 0x3d6a48, roughness: 0.84, side: THREE.DoubleSide });
  MATS.quilt = new THREE.MeshStandardMaterial({ color: 0xd45448, roughness: 0.78 });
  MATS.quiltAlt = new THREE.MeshStandardMaterial({ color: 0x4d78b0, roughness: 0.8 });
  MATS.pillow = new THREE.MeshStandardMaterial({ color: 0xf6ead0, roughness: 0.78 });
  MATS.jar = new THREE.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.66 });
  MATS.jarBlue = new THREE.MeshStandardMaterial({ color: 0x4a7080, roughness: 0.58 });
  MATS.bronze = new THREE.MeshStandardMaterial({ color: 0xb4843c, roughness: 0.38, metalness: 0.55 });
  MATS.sand = new THREE.MeshStandardMaterial({ color: 0xc2a46a, roughness: 0.94 });
  MATS.leaf = new THREE.MeshStandardMaterial({ color: 0x3f6a34, roughness: 0.9 });
  MATS.flower = new THREE.MeshStandardMaterial({ color: 0xd46a86, roughness: 0.7 });
  MATS.crop = new THREE.MeshStandardMaterial({ color: 0x4f7a38, roughness: 0.9 });
  MATS.soil = new THREE.MeshStandardMaterial({ color: 0x6a4e32, roughness: 0.95 });
  MATS.lantern = new THREE.MeshStandardMaterial({
    color: 0xffb15a,
    emissive: 0xff8a2a,
    emissiveIntensity: 0.95,
    roughness: 0.45,
  });
  MATS.paper = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.8 });
  MATS.water = new THREE.MeshStandardMaterial({ color: 0x4a7a88, roughness: 0.2, metalness: 0.1 });
  MATS.ink = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.4 });
  MATS.ready = true;
  return MATS;
}

function addBox(parent, w, h, d, mat, x, y, z, ry = 0, shadow = false) {
  const m = new THREE.Mesh(GEO.box, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = shadow;
  m.receiveShadow = true;
  if (parent && parent.name) m.name = parent.name;
  parent.add(m);
  return m;
}

function addCyl(parent, r, h, mat, x, y, z, shadow = false) {
  const m = new THREE.Mesh(GEO.cyl, mat);
  m.scale.set(r, h, r);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  if (parent && parent.name) m.name = parent.name;
  parent.add(m);
  return m;
}

export function applyPolishedBuildingMaterials(root) {
  const plaster = loadTex('./assets/textures/wall_plaster_albedo.png', 1);
  const plasterN = loadTex('./assets/textures/wall_plaster_normal.png', 1, false);
  const roofSlate = loadTex('./assets/textures/roof_slate_albedo.png', 1);
  const roofSlateN = loadTex('./assets/textures/roof_slate_normal.png', 1, false);
  const roofJade = loadTex('./assets/textures/roof_jade_albedo.png', 1);
  const roofJadeN = loadTex('./assets/textures/roof_jade_normal.png', 1, false);
  const roofGold = loadTex('./assets/textures/roof_gold_albedo.png', 1);
  const roofGoldN = loadTex('./assets/textures/roof_gold_normal.png', 1, false);
  const floor = loadTex('./assets/textures/ground_wood_interior_albedo.png', 1);
  const floorN = loadTex('./assets/textures/ground_wood_interior_normal.png', 1, false);
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const name = obj.material.name || '';
    if (name === 'M_WallPlaster') {
      obj.material = obj.material.clone();
      obj.material.map = adoptMap(obj.material.map, plaster, true);
      obj.material.normalMap = adoptMap(obj.material.normalMap || obj.material.map, plasterN, false);
      obj.material.color.setHex(0xd8c4a4);
      obj.material.roughness = 0.94;
      obj.material.roughnessMap = adoptMap(obj.material.roughnessMap || obj.material.map, loadTex('./assets/textures/wall_plaster_rough.png', 1, false), false);
    } else if (name === 'M_RoofSlate') {
      obj.material = obj.material.clone();
      obj.material.map = adoptMap(obj.material.map, roofSlate, true);
      obj.material.normalMap = adoptMap(obj.material.normalMap || obj.material.map, roofSlateN, false);
    } else if (name === 'M_RoofJade') {
      obj.material = obj.material.clone();
      obj.material.map = adoptMap(obj.material.map, roofJade, true);
      obj.material.normalMap = adoptMap(obj.material.normalMap || obj.material.map, roofJadeN, false);
    } else if (name === 'M_RoofGold') {
      obj.material = obj.material.clone();
      obj.material.map = adoptMap(obj.material.map, roofGold, true);
      obj.material.normalMap = adoptMap(obj.material.normalMap || obj.material.map, roofGoldN, false);
    } else if (name === 'M_WoodFloor') {
      obj.material = obj.material.clone();
      obj.material.map = adoptMap(obj.material.map, floor, true);
      obj.material.normalMap = adoptMap(obj.material.normalMap || obj.material.map, floorN, false);
      obj.material.color.setHex(0xe8d0a4);
      obj.material.roughness = 0.7;
    }
  });
}

function addWindowBay(parent, x, y, z, w, h, facing = 1) {
  const m = mats();
  const zf = z + 0.08 * facing;
  addBox(parent, w + 0.34, h + 0.34, 0.16, m.wood, x, y, zf, 0, true);
  addBox(parent, w + 0.08, h + 0.08, 0.08, m.vermilion, x, y, zf + 0.05 * facing);
  addBox(parent, w, h, 0.05, m.paper, x, y, zf + 0.08 * facing);
  addBox(parent, 0.07, h, 0.08, m.wood, x, y, zf + 0.1 * facing);
  addBox(parent, w, 0.07, 0.08, m.wood, x, y, zf + 0.1 * facing);
  addBox(parent, w * 0.5, 0.05, 0.07, m.wood, x, y + h * 0.22, zf + 0.1 * facing);
  addBox(parent, 0.12, h + 0.2, 0.08, m.wood, x - w * 0.62, y, zf + 0.04 * facing);
  addBox(parent, 0.12, h + 0.2, 0.08, m.wood, x + w * 0.62, y, zf + 0.04 * facing);
}

function addWindowBayX(parent, x, y, z, w, h, facing = 1) {
  const m = mats();
  const xf = x + 0.08 * facing;
  addBox(parent, 0.16, h + 0.34, w + 0.34, m.wood, xf, y, z, 0, true);
  addBox(parent, 0.08, h + 0.08, w + 0.08, m.vermilion, xf + 0.05 * facing, y, z);
  addBox(parent, 0.05, h, w, m.paper, xf + 0.08 * facing, y, z);
  addBox(parent, 0.08, h, 0.07, m.wood, xf + 0.1 * facing, y, z);
  addBox(parent, 0.08, 0.07, w, m.wood, xf + 0.1 * facing, y, z);
  addBox(parent, 0.08, h + 0.2, 0.12, m.wood, xf + 0.04 * facing, y, z - w * 0.62);
  addBox(parent, 0.08, h + 0.2, 0.12, m.wood, xf + 0.04 * facing, y, z + w * 0.62);
}

function addDoorBay(parent, x, y, z, facing = 1) {
  const m = mats();
  const zf = z + 0.09 * facing;
  addBox(parent, 1.72, 2.52, 0.18, m.wood, x, y, zf, 0, true);
  addBox(parent, 1.28, 2.18, 0.1, m.vermilion, x, y, zf + 0.07 * facing);
  addBox(parent, 0.1, 2.18, 0.1, m.wood, x, y, zf + 0.11 * facing);
  addBox(parent, 1.92, 0.18, 0.28, m.wood, x, y + 1.32, zf);
  addBox(parent, 1.95, 0.16, 0.7, m.stone, x, 0.18, z + 0.34 * facing);
  addCyl(parent, 0.07, 0.07, m.bronze, x + 0.4, y, zf + 0.14 * facing);
  addBox(parent, 0.18, 0.42, 0.08, m.bronze, x - 0.42, y, zf + 0.12 * facing);
}

function addEaves(parent, hx, hz, y, depth = 0.42) {
  const m = mats();
  addBox(parent, hx * 2 + 0.85, 0.26, depth + 0.12, m.wood, 0, y, -hz - depth * 0.46, 0, true);
  addBox(parent, hx * 2 + 0.85, 0.26, depth + 0.12, m.wood, 0, y, hz + depth * 0.46, 0, true);
  addBox(parent, depth + 0.12, 0.26, hz * 2 + 0.85, m.wood, -hx - depth * 0.46, y, 0, 0, true);
  addBox(parent, depth + 0.12, 0.26, hz * 2 + 0.85, m.wood, hx + depth * 0.46, y, 0, 0, true);
  const rafters = Math.max(5, Math.round(hx * 1.8));
  for (let i = 0; i < rafters; i++) {
    const x = -hx + (i + 0.5) * ((hx * 2) / rafters);
    addBox(parent, 0.1, 0.1, depth + 0.18, m.wood, x, y - 0.14, -hz - depth * 0.46);
    addBox(parent, 0.1, 0.1, depth + 0.18, m.wood, x, y - 0.14, hz + depth * 0.46);
  }
}

function addCornerPosts(parent, hx, hz, y0, y1) {
  const m = mats();
  const h = y1 - y0;
  const cy = (y0 + y1) * 0.5;
  [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(([x, z]) => {
    addBox(parent, 0.5, h, 0.5, m.wood, x, cy, z, 0, true);
  });
  addBox(parent, hx * 2, 0.16, 0.16, m.wood, 0, y0 + h * 0.48, -hz - 0.04);
  addBox(parent, hx * 2, 0.16, 0.16, m.wood, 0, y0 + h * 0.48, hz + 0.04);
  addBox(parent, hx * 2, 0.12, 0.12, m.wood, 0, y0 + h * 0.78, -hz - 0.05);
  addBox(parent, hx * 2, 0.12, 0.12, m.wood, 0, y0 + h * 0.78, hz + 0.05);
  addBox(parent, 0.12, 0.12, hz * 2, m.wood, -hx - 0.05, y0 + h * 0.78, 0);
  addBox(parent, 0.12, 0.12, hz * 2, m.wood, hx + 0.05, y0 + h * 0.78, 0);
}

function addWainscot(parent, hx, hz) {
  const m = mats();
  addBox(parent, hx * 2 + 0.45, 0.72, 0.24, m.brick, 0, 0.42, -hz - 0.1);
  addBox(parent, hx * 2 + 0.45, 0.72, 0.24, m.brick, 0, 0.42, hz + 0.1);
  addBox(parent, 0.24, 0.72, hz * 2 + 0.28, m.brick, -hx - 0.1, 0.42, 0);
  addBox(parent, 0.24, 0.72, hz * 2 + 0.28, m.brick, hx + 0.1, 0.42, 0);
  addBox(parent, hx * 2 + 0.5, 0.1, 0.28, m.wood, 0, 0.82, -hz - 0.12);
  addBox(parent, hx * 2 + 0.5, 0.1, 0.28, m.wood, 0, 0.82, hz + 0.12);
}

function addHangingLantern(parent, x, y, z) {
  const m = mats();
  addCyl(parent, 0.02, 0.34, m.wood, x, y + 0.22, z);
  const body = new THREE.Mesh(GEO.sph, m.lantern);
  body.scale.set(0.2, 0.26, 0.2);
  body.position.set(x, y, z);
  if (parent && parent.name) body.name = parent.name;
  parent.add(body);
  addCyl(parent, 0.08, 0.05, m.vermilion, x, y - 0.22, z);
}

function addAwning(parent, x, y, z, w, color) {
  const m = mats();
  addBox(parent, w, 0.06, 0.08, m.wood, x, y, z);
  const cloth = addBox(parent, w - 0.1, 0.04, 1.15, color, x, y - 0.18, z - 0.52);
  cloth.rotation.x = 0.28;
}

export function dressBuilding(inst, kind) {
  if (!inst) return;
  const m = mats();
  const dress = new THREE.Group();
  dress.name = 'PolishDressing';
  if (kind === 'house_common') {
    addWainscot(dress, 3.05, 2.35);
    addCornerPosts(dress, 3.02, 2.32, 0.5, 3.42);
    addEaves(dress, 3.2, 2.5, 3.52, 0.4);
    addDoorBay(dress, 0, 1.62, -2.32, -1);
    addWindowBay(dress, -1.7, 2.05, -2.32, 0.95, 0.95, -1);
    addWindowBay(dress, 1.7, 2.05, -2.32, 0.95, 0.95, -1);
    addWindowBay(dress, -1.55, 2.05, 2.32, 0.9, 0.9, 1);
    addWindowBay(dress, 1.55, 2.05, 2.32, 0.9, 0.9, 1);
    addWindowBayX(dress, 3.02, 2.05, 0, 0.9, 0.9, 1);
    addWindowBayX(dress, -3.02, 2.05, 0, 0.9, 0.9, -1);
    addHangingLantern(dress, -1.2, 3.12, -2.78);
    addHangingLantern(dress, 1.2, 3.12, -2.78);
  } else if (kind === 'shop_twostory') {
    addWainscot(dress, 3.85, 2.75);
    addCornerPosts(dress, 3.82, 2.72, 0.5, 6.55);
    addEaves(dress, 4.05, 2.95, 6.7, 0.46);
    addDoorBay(dress, 0, 1.62, -2.72, -1);
    addWindowBay(dress, -2.15, 2.15, -2.72, 1.05, 1.1, -1);
    addWindowBay(dress, 2.15, 2.15, -2.72, 1.05, 1.1, -1);
    addWindowBay(dress, -2.15, 4.85, -2.72, 1.05, 1.1, -1);
    addWindowBay(dress, 2.15, 4.85, -2.72, 1.05, 1.1, -1);
    addBox(dress, 1.9, 0.62, 0.1, m.vermilion, 0, 3.55, -3.02);
    addBox(dress, 1.7, 0.48, 0.04, m.banner, 0, 3.55, -3.08);
    addAwning(dress, 0, 3.15, -2.95, 3.4, m.clothOchre);
    addHangingLantern(dress, -1.7, 3.28, -3.22);
    addHangingLantern(dress, 1.7, 3.28, -3.22);
  } else if (kind === 'loft_shabby') {
    addWainscot(dress, 3.8, 3.05);
    addCornerPosts(dress, 3.78, 3.02, 0.55, 3.68);
    addEaves(dress, 4.0, 3.2, 3.82, 0.38);
    addDoorBay(dress, 0.2, 1.7, -3.02, -1);
    addWindowBay(dress, -2.1, 2.15, -3.02, 0.9, 0.9, -1);
    addWindowBay(dress, 2.2, 2.15, -3.02, 0.9, 0.9, -1);
    addWindowBayX(dress, 3.78, 2.15, 0.2, 0.86, 0.86, 1);
    addWindowBayX(dress, -3.78, 2.15, 0.2, 0.86, 0.86, -1);
    addHangingLantern(dress, -1.35, 3.18, -3.4);
    addBox(dress, 7.2, 0.12, 0.16, m.wood, 0, 3.35, 0.2);
  } else if (kind === 'hall_inner_blue' || kind === 'pavilion_ningxiang_jade') {
    addEaves(dress, 5.2, 3.4, 8.15, 0.48);
    addDoorBay(dress, 0, 2.35, -3.15, -1);
    addWindowBay(dress, -2.5, 3.45, -3.15, 1.15, 1.35, -1);
    addWindowBay(dress, 2.5, 3.45, -3.15, 1.15, 1.35, -1);
    addHangingLantern(dress, -2.3, 4.55, -3.75);
    addHangingLantern(dress, 2.3, 4.55, -3.75);
    addBox(dress, 2.1, 0.55, 0.1, m.vermilion, 0, 5.4, -3.55);
  } else if (kind === 'pagoda_wanbao') {
    addHangingLantern(dress, -2.5, 4.2, -3.5);
    addHangingLantern(dress, 2.5, 4.2, -3.5);
    addBox(dress, 2.0, 0.55, 0.1, m.vermilion, 0, 3.25, -3.75);
    addAwning(dress, 0, 2.9, -3.55, 3.2, m.clothRed);
  } else if (kind === 'gatehouse_city') {
    addHangingLantern(dress, -2.5, 5.4, -2.8);
    addHangingLantern(dress, 2.5, 5.4, -2.8);
    addBox(dress, 2.4, 0.6, 0.12, m.vermilion, 0, 6.3, -2.6);
  } else if (kind === 'courtyard_wall') {
    addBox(dress, 4.4, 0.16, 0.5, m.stone, 0, 1.74, 0);
    addBox(dress, 0.28, 1.7, 0.28, m.wood, -2.05, 0.9, 0, 0, true);
    addBox(dress, 0.28, 1.7, 0.28, m.wood, 2.05, 0.9, 0, 0, true);
  }
  inst.add(dress);
}

export function dressLoftInterior(loftInst) {
  if (!loftInst) return;
  const m = mats();
  const g = new THREE.Group();
  g.name = 'LoftFurnishings';
  const fy = 0.62;
  g.scale.setScalar(1.12);

  // Raised plank bed with a red quilt, blue throw, and cream pillow.
  addBox(g, 2.55, 0.46, 2.75, m.woodLite, -2.05, fy + 0.30, 1.28, 0, true);
  addBox(g, 2.42, 0.26, 2.55, m.quilt, -2.05, fy + 0.64, 1.22, 0, true);
  addBox(g, 2.42, 0.12, 0.82, m.quiltAlt, -2.05, fy + 0.80, 0.32);
  addBox(g, 1.05, 0.28, 1.22, m.pillow, -2.05, fy + 0.86, 2.18);
  addBox(g, 2.62, 1.18, 0.18, m.wood, -2.05, fy + 0.86, 2.58, 0, true);
  addBox(g, 0.68, 0.12, 0.96, m.clothCream, -1.12, fy + 0.78, 1.05);

  // Writing desk in the open floor, facing the doorway.
  addBox(g, 2.55, 0.16, 1.38, m.woodLite, 0.05, fy + 0.86, 0.05, 0, true);
  addBox(g, 0.16, 0.78, 0.16, m.wood, -0.88, fy + 0.38, -0.62);
  addBox(g, 0.16, 0.78, 0.16, m.wood, 1.18, fy + 0.38, -0.62);
  addBox(g, 0.16, 0.78, 0.16, m.wood, -0.88, fy + 0.38, 0.32);
  addBox(g, 0.16, 0.78, 0.16, m.wood, 1.18, fy + 0.38, 0.32);
  addBox(g, 0.88, 0.05, 0.58, m.paper, -0.08, fy + 0.94, -0.12);
  addCyl(g, 0.14, 0.1, m.ink, 0.58, fy + 0.96, 0.08);
  addCyl(g, 0.045, 0.32, m.wood, 0.78, fy + 1.08, -0.22);
  addCyl(g, 0.16, 0.22, m.jarBlue, -0.58, fy + 0.98, 0.12);
  addBox(g, 0.42, 0.12, 0.28, m.paper, 0.22, fy + 0.96, -0.38);
  addCyl(g, 0.42, 0.12, m.woodLite, 0.15, fy + 0.46, -1.15);
  addCyl(g, 0.09, 0.42, m.wood, 0.15, fy + 0.22, -1.15);

  // Medicine cabinet, storage chest, washbasin, and oil lamp.
  addBox(g, 0.72, 2.48, 2.15, m.woodLite, 3.05, fy + 1.26, 1.05, 0, true);
  addBox(g, 0.56, 0.07, 1.88, m.wood, 2.82, fy + 0.62, 1.05);
  addBox(g, 0.56, 0.07, 1.88, m.wood, 2.82, fy + 1.26, 1.05);
  addBox(g, 0.56, 0.07, 1.88, m.wood, 2.82, fy + 1.90, 1.05);
  addCyl(g, 0.18, 0.36, m.jar, 2.76, fy + 0.84, 0.48);
  addCyl(g, 0.16, 0.32, m.jarBlue, 2.76, fy + 0.82, 1.05);
  addCyl(g, 0.17, 0.34, m.bronze, 2.76, fy + 0.83, 1.58);
  addBox(g, 0.38, 0.2, 0.44, m.clothCream, 2.76, fy + 1.44, 0.52);
  addBox(g, 0.36, 0.18, 0.4, m.paper, 2.76, fy + 1.44, 1.48);
  addCyl(g, 0.15, 0.3, m.jar, 2.76, fy + 2.08, 1.0);
  addCyl(g, 0.14, 0.26, m.jarBlue, 2.76, fy + 2.06, 0.42);

  addBox(g, 1.58, 0.82, 0.96, m.woodLite, -0.05, fy + 0.42, 2.35, 0, true);
  addBox(g, 1.64, 0.12, 1.02, m.wood, -0.05, fy + 0.86, 2.35);
  addCyl(g, 0.46, 0.28, m.stone, 2.75, fy + 0.16, -1.25);
  addCyl(g, 0.34, 0.07, m.water, 2.75, fy + 0.30, -1.25);

  addCyl(g, 0.16, 0.14, m.bronze, 1.45, fy + 0.94, 1.85);
  addCyl(g, 0.055, 0.78, m.wood, 1.45, fy + 0.40, 1.85);
  const flame = new THREE.Mesh(GEO.sph, m.lantern);
  flame.scale.setScalar(0.18);
  flame.position.set(1.45, fy + 1.16, 1.85);
  g.add(flame);

  addBox(g, 2.35, 0.06, 1.55, m.clothCream, 0.25, fy + 0.04, 1.15);
  addCyl(g, 0.48, 0.09, m.clothOchre, 0.55, fy + 0.07, -1.95);
  addBox(g, 0.12, 1.55, 0.78, m.clothBlue, -3.38, fy + 1.65, 0.05);
  addBox(g, 0.1, 1.28, 0.82, m.paper, -3.42, fy + 1.95, 1.55);
  addCyl(g, 0.045, 1.7, m.wood, -3.22, fy + 0.88, -1.65);
  addBox(g, 0.32, 0.12, 0.38, m.wood, -3.22, fy + 0.12, -1.28);
  addCyl(g, 0.2, 0.34, m.jar, -3.15, fy + 0.18, 2.45);
  addCyl(g, 0.16, 0.28, m.bronze, -2.72, fy + 0.16, 2.55);
  addBox(g, 0.88, 0.1, 0.22, m.wood, -3.15, fy + 0.1, -0.75);
  addCyl(g, 0.055, 1.32, m.wood, -3.1, fy + 0.70, -0.75);
  addBox(g, 1.15, 0.08, 0.42, m.woodLite, 2.15, fy + 0.08, -2.15);
  addCyl(g, 0.16, 0.22, m.jar, 1.85, fy + 0.18, -2.15);
  addCyl(g, 0.14, 0.2, m.bronze, 2.35, fy + 0.16, -2.05);

  loftInst.add(g);
}

function makeWell() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.95, 0.85, m.stone, 0, 0.42, 0, true);
  addCyl(g, 0.72, 0.1, m.water, 0, 0.82, 0);
  addBox(g, 0.12, 1.7, 0.12, m.wood, -0.9, 1.35, 0);
  addBox(g, 0.12, 1.7, 0.12, m.wood, 0.9, 1.35, 0);
  addBox(g, 2.05, 0.12, 0.14, m.wood, 0, 2.2, 0);
  addCyl(g, 0.16, 0.22, m.wood, 0, 1.85, 0);
  addCyl(g, 0.18, 0.28, m.jar, 0.55, 0.2, 0.7);
  addBox(g, 2.35, 0.08, 1.55, m.wood, 0, 2.42, 0, 0, true);
  addBox(g, 2.15, 0.06, 1.35, m.clothOchre, 0, 2.52, 0);
  addCyl(g, 0.12, 0.22, m.woodLite, 0.18, 1.55, 0.08);
  return g;
}

function makeBench() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 1.85, 0.1, 0.46, m.wood, 0, 0.48, 0, 0, true);
  addBox(g, 0.1, 0.46, 0.4, m.wood, -0.78, 0.23, 0);
  addBox(g, 0.1, 0.46, 0.4, m.wood, 0.78, 0.23, 0);
  addBox(g, 1.85, 0.08, 0.08, m.wood, 0, 0.78, -0.18);
  return g;
}

function makeJarCluster() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.28, 0.52, m.jar, 0, 0.26, 0, true);
  addCyl(g, 0.2, 0.4, m.jar, 0.4, 0.2, 0.12);
  addCyl(g, 0.18, 0.34, m.bronze, -0.32, 0.17, 0.16);
  addCyl(g, 0.16, 0.3, m.jarBlue, 0.12, 0.15, -0.28);
  return g;
}

function makeFirewood() {
  const m = mats();
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const log = addCyl(g, 0.09, 1.05, m.wood, (i % 4) * 0.18 - 0.27, 0.12 + Math.floor(i / 4) * 0.16, (i % 2) * 0.1);
    log.rotation.z = Math.PI / 2;
  }
  return g;
}

function makeWeaponRack() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 1.8, 0.1, 0.34, m.wood, 0, 0.85, 0, 0, true);
  addBox(g, 0.1, 1.65, 0.1, m.wood, -0.8, 0.82, 0);
  addBox(g, 0.1, 1.65, 0.1, m.wood, 0.8, 0.82, 0);
  for (let i = 0; i < 5; i++) {
    addCyl(g, 0.03, 1.85, m.wood, -0.56 + i * 0.28, 1.05, 0.06);
    addCyl(g, 0.05, 0.18, m.bronze, -0.56 + i * 0.28, 1.95, 0.06);
  }
  return g;
}

function makeDummy() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.1, 1.55, m.wood, 0, 0.78, 0, true);
  addCyl(g, 0.28, 0.7, m.clothOchre, 0, 1.35, 0);
  addBox(g, 1.15, 0.1, 0.1, m.wood, 0, 1.4, 0);
  addCyl(g, 0.16, 0.22, m.clothCream, 0, 1.82, 0);
  return g;
}

function makePlanter() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 1.25, 0.36, 0.55, m.stone, 0, 0.18, 0, 0, true);
  addBox(g, 1.1, 0.1, 0.42, m.soil, 0, 0.38, 0);
  for (let i = 0; i < 6; i++) {
    const fl = new THREE.Mesh(GEO.sph, i % 2 ? m.flower : m.leaf);
    fl.scale.set(0.12, 0.16, 0.12);
    fl.position.set(-0.4 + i * 0.16, 0.52, (i % 2) * 0.08);
    g.add(fl);
  }
  return g;
}

function makeLaundry() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.06, 2.05, m.wood, -1.35, 1.02, 0);
  addCyl(g, 0.06, 2.05, m.wood, 1.35, 1.02, 0);
  addBox(g, 2.85, 0.04, 0.04, m.wood, 0, 2.0, 0);
  addBox(g, 0.55, 0.9, 0.04, m.clothCream, -0.7, 1.5, 0);
  addBox(g, 0.5, 0.8, 0.04, m.clothBlue, 0.15, 1.55, 0);
  addBox(g, 0.48, 0.72, 0.04, m.clothOchre, 0.85, 1.58, 0);
  return g;
}

function makeShopGoods() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 0.9, 0.42, 0.58, m.wood, 0, 0.21, 0, 0, true);
  addBox(g, 0.7, 0.28, 0.42, m.wood, 0.15, 0.56, 0.05);
  addCyl(g, 0.14, 0.26, m.jar, -0.22, 0.55, 0);
  addCyl(g, 0.12, 0.22, m.bronze, 0.22, 0.53, 0.08);
  addBox(g, 0.28, 0.14, 0.22, m.clothRed, 0.02, 0.5, -0.16);
  addCyl(g, 0.16, 0.3, m.jarBlue, 0.55, 0.15, 0.28);
  addBox(g, 0.34, 0.1, 0.26, m.clothOchre, -0.28, 0.48, 0.16);
  addCyl(g, 0.1, 0.18, m.jar, 0.32, 0.52, -0.18);
  return g;
}

function makePebble(scale = 1) {
  const stone = new THREE.Mesh(GEO.cyl8, mats().stone);
  stone.scale.set(0.22 * scale, 0.06 * scale, 0.18 * scale);
  stone.receiveShadow = true;
  return stone;
}

function makeGardenBed() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 2.4, 0.18, 1.15, m.wood, 0, 0.09, 0);
  addBox(g, 2.2, 0.1, 0.98, m.soil, 0, 0.2, 0);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const crop = new THREE.Mesh(GEO.sph, m.crop);
      crop.scale.set(0.1, 0.16, 0.1);
      crop.position.set(-0.9 + c * 0.36, 0.34, -0.28 + r * 0.28);
      g.add(crop);
    }
  }
  return g;
}

function makeBannerPole() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.06, 2.8, m.wood, 0, 1.4, 0, true);
  addBox(g, 0.7, 1.15, 0.04, m.banner, 0.38, 2.05, 0);
  return g;
}

function makeCrateStack() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 0.7, 0.45, 0.55, m.wood, 0, 0.22, 0, 0, true);
  addBox(g, 0.62, 0.4, 0.5, m.wood, 0.08, 0.64, 0.04, 0.2);
  addCyl(g, 0.16, 0.28, m.jar, 0.42, 0.14, 0.28);
  return g;
}

function makeStoneTable() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.72, 0.12, m.stone, 0, 0.62, 0, true);
  addCyl(g, 0.16, 0.56, m.stone, 0, 0.28, 0);
  addCyl(g, 0.22, 0.28, m.stone, 0.95, 0.14, 0.15);
  addCyl(g, 0.22, 0.28, m.stone, -0.85, 0.14, -0.25);
  addCyl(g, 0.1, 0.16, m.jarBlue, 0.12, 0.76, 0.08);
  return g;
}

function makeSandRing() {
  const m = mats();
  const g = new THREE.Group();
  const ring = new THREE.Mesh(GEO.cyl, m.sand);
  ring.scale.set(1.55, 0.06, 1.55);
  ring.position.y = 0.03;
  ring.receiveShadow = true;
  g.add(ring);
  return g;
}

function makeStoneWeight() {
  const m = mats();
  const g = new THREE.Group();
  addCyl(g, 0.28, 0.22, m.stone, 0, 0.11, 0, true);
  addCyl(g, 0.22, 0.18, m.stone, 0.42, 0.09, 0.1);
  addBox(g, 0.7, 0.08, 0.08, m.wood, 0.18, 0.28, 0);
  return g;
}

function makeTeaStall() {
  const m = mats();
  const g = new THREE.Group();
  addBox(g, 1.55, 0.1, 0.85, m.wood, 0, 0.72, 0, 0, true);
  addBox(g, 0.1, 0.7, 0.1, m.wood, -0.62, 0.35, -0.28);
  addBox(g, 0.1, 0.7, 0.1, m.wood, 0.62, 0.35, -0.28);
  addBox(g, 0.1, 0.7, 0.1, m.wood, -0.62, 0.35, 0.28);
  addBox(g, 0.1, 0.7, 0.1, m.wood, 0.62, 0.35, 0.28);
  addCyl(g, 0.12, 0.16, m.jarBlue, -0.28, 0.86, 0.05);
  addCyl(g, 0.1, 0.14, m.jar, 0.18, 0.85, -0.08);
  addBox(g, 0.28, 0.08, 0.22, m.clothCream, 0.42, 0.82, 0.16);
  return g;
}

function place(scene, obj, x, y, z, yaw = 0, scale = 1.28) {
  obj.position.set(x, y, z);
  obj.rotation.y = THREE.MathUtils.degToRad(yaw);
  obj.scale.setScalar(scale);
  scene.add(obj);
  return obj;
}

function instanceMoss(scene, getTerrainHeight) {
  const tex = texLoader.load('./assets/textures/moss_patch.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const count = 110;
  const im = new THREE.InstancedMesh(GEO.plane, mat, count);
  const dummy = new THREE.Object3D();
  let seed = 91;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
    let placed = 0;
    for (let tries = 0; tries < 800 && placed < count; tries++) {
      const x = -30 + rand() * 72;
      const z = -34 + rand() * 64;
      if (splatSkip(pixels, img.width, img.height, x, z)) continue;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.04, z);
      dummy.rotation.set(-Math.PI / 2, 0, rand() * Math.PI);
      dummy.scale.setScalar(0.7 + rand() * 1.1);
      dummy.updateMatrix();
      im.setMatrixAt(placed++, dummy.matrix);
    }
    im.count = placed;
    im.instanceMatrix.needsUpdate = true;
  };
  img.src = './assets/textures/terrain_splatmap.png';
  im.receiveShadow = true;
  scene.add(im);
}

export function dressSlice(ctx) {
  const { scene, getTerrainHeight, colliders, addLanternLight, spawnGLB, artMode = 'classic', spawnSprite , spawnDecal = null } = ctx;
  mats();
  const gy = (x, z) => getTerrainHeight(x, z);

  [
    ['prop_clutter', [-15.2, null, 26.4], 40],
    ['prop_clutter', [-8.4, null, 22.8], -20],
    ['prop_clutter', [29.4, null, 26.8], -35],
    ['prop_clutter', [38.2, null, 21.4], 25],
    ['prop_clutter', [-19.6, null, 18.2], 12],
    ['prop_cart', [-11.8, null, 18.6], 50],
    ['prop_cart', [35.6, null, 27.4], -40],
    ['stall_market_ochre', [27.4, null, 27.6], 168],
    ['stall_market_red', [41.2, null, 21.2], -18],
    ['stall_market_blue', [20.6, null, 25.4], 150],
    ['lantern_stone', [-16.4, null, 18.4], 0],
    ['lantern_stone', [24.6, null, 28.4], 0],
    ['lantern_stone', [42.8, null, 22.6], 0],
    ['lantern_stone', [-7.2, null, -19.4], 0],
    ['lantern_stone', [8.4, null, 4.6], 0],
    ['shrub_bush', [-24.5, null, 12.4], 20],
    ['shrub_bush', [15.4, null, -12.6], 10],
    ['shrub_bush', [-2.4, null, 16.8], 40],
    ['shrub_bush', [30.2, null, -6.4], -15],
    ['bamboo_grove', [-27.4, null, 10.2], 30],
    ['bamboo_grove', [5.6, null, 18.4], -20],
    ['tree_peach', [-8.8, null, 8.4], 25],
    ['tree_peach', [3.2, null, -14.6], -30],
    ['tree_pine', [-2.6, null, 8.8], 18],
    ['rock_taihu', [-6.4, null, -24.2], 30],
    ['rock_taihu', [-18.8, null, -16.4], 12],
    ['rock_taihu', [4.6, null, -25.2], -20],
    ['shrub_bush', [-16.2, null, 10.6], 28],
    ['shrub_bush', [6.8, null, -27.4], -12],
    ['shrub_bush', [26.4, null, 8.6], 16],
    ['shrub_bush', [38.8, null, 16.4], -22],
    ['bamboo_grove', [-8.2, null, -29.6], 14],
    ['brazier_bronze', [16.2, null, 6.4], 0],
    ['brazier_bronze', [28.4, null, -2.2], 0],
  ].forEach(([name, pos, yaw]) => {
    spawnGLB(name, pos, yaw, 0.98, name.includes('tree') || name.includes('bamboo') ? 0.7 : 0);
  });

  if (artMode === 'handpainted' && spawnSprite) {
    // Hand-painted 2.5D courtyard, training ground, inner yard, street props & ground decals (layer: game_design)
    const sp = (id, x, z, worldWidth, flipX = false, depthBias = 0, shadowScale = 0.65) =>
      spawnSprite({ id, x, y: gy(x, z), z, worldWidth, flipX, depthBias, shadowScale });
    const dec = (id, x, z, worldWidth, yaw = 0, opacity = 0.88) =>
      spawnDecal ? spawnDecal({ id, x, y: gy(x, z), z, worldWidth, yaw, opacity }) : null;

    // --- Ground decals to break up flat empty terrain & transitions ---
    // Worn flagstone path patches
    [
      [-16.0, 14.0, 3.6, 0.2], [-12.5, 11.2, 3.8, 0.8], [-8.4, 8.2, 3.8, -0.3],
      [-4.2, 5.2, 4.0, 0.5], [1.2, 3.0, 4.0, -0.6], [7.0, 1.2, 4.2, 0.1],
      [13.5, 0.8, 4.4, 0.4], [19.8, -1.8, 4.2, -0.2], [17.0, -6.4, 4.0, 0.7],
      [4.5, 15.2, 4.0, 0.3], [16.5, 22.0, 4.2, -0.4], [25.5, 24.5, 4.4, 0.2],
      [33.5, 25.2, 4.2, 0.9], [40.5, 26.8, 4.0, -0.5],
      [-13.5, -21.0, 3.8, 0.3], [-6.5, -24.5, 4.0, -0.4], [1.5, -23.5, 3.8, 0.6],
    ].forEach(([x, z, w, yaw]) => dec('decal_worn_path', x, z, w, yaw, 0.82));

    // Rainwater puddles
    [
      [-11.8, 17.8, 2.5, 0.4], [-5.2, 14.8, 2.3, 1.1],
      [10.2, 5.2, 2.6, -0.5], [27.8, 26.2, 2.7, 0.2],
      [-10.2, -19.8, 2.4, 0.8],
    ].forEach(([x, z, w, yaw]) => dec('decal_puddle', x, z, w, yaw, 0.86));

    // Fallen peach petals under trees & courtyards
    [
      [-14.5, 15.6, 3.2, 0.1], [-4.8, 14.4, 3.6, 0.7], [-29.5, 27.6, 3.4, -0.4],
      [-11.2, -16.2, 3.8, 0.3], [-21.5, -23.5, 3.6, 1.0], [5.8, -22.2, 3.6, -0.6],
      [-1.5, -27.2, 3.4, 0.5], [40.2, 29.5, 3.2, 0.2],
    ].forEach(([x, z, w, yaw]) => dec('decal_fallen_petals', x, z, w, yaw, 0.88));

    // --- Outer courtyard (卓家外院) ---
    sp('prop_well', -9.6, 15.4, 2.8, false, 0, 0.68);
    colliders.push({ x: -9.6, z: 15.4, r: 1.15 });
    sp('prop_incense_cauldron', -14.2, 17.6, 2.1, false, 0, 0.62);
    sp('prop_lotus_pond', -15.8, 12.6, 5.2, false, -0.7, 0.72);
    sp('prop_vegetable_bed', -21.2, 10.6, 4.0, false, -0.5, 0.68);
    sp('prop_vegetable_bed', -3.6, 23.2, 3.8, true, -0.5, 0.68);
    sp('prop_laundry_rack', -20.6, 15.4, 2.6, false, 0, 0.58);
    sp('prop_laundry_rack', -5.4, 26.8, 2.5, true, 0, 0.58);
    sp('prop_firewood_stack', -16.8, 26.2, 2.2, false, 0, 0.66);
    sp('prop_firewood_stack', -24.8, 16.8, 2.1, true, 0, 0.66);
    sp('prop_wine_jars', -12.2, 26.4, 1.9, false, 0, 0.64);
    sp('prop_wine_jars', -22.2, 20.6, 1.85, true, 0, 0.64);
    sp('prop_wooden_bench', -12.2, 14.2, 2.5, false, 0, 0.62);
    sp('prop_wooden_bench', -6.8, 12.6, 2.5, true, 0, 0.62);
    sp('prop_lantern_post_pair', -18.2, 16.8, 1.95, false, 0, 0.50);
    sp('prop_lantern_post_pair', -8.2, 12.2, 1.95, false, 0, 0.50);
    sp('prop_lantern_post_pair', 8.8, 19.6, 2.05, false, 0, 0.50);
    sp('prop_stone_steps', -9.8, 2.2, 3.0, false, -0.5, 0.65);

    // --- Inner courtyard (卓家内院 · 凝香阁 & 卧龙阁) ---
    sp('prop_well', -26.8, -15.2, 2.8, false, 0, 0.68);
    colliders.push({ x: -26.8, z: -15.2, r: 1.15 });
    sp('prop_wooden_bench', -8.8, -16.4, 2.6, false, 0, 0.62);
    sp('prop_wooden_bench', 1.6, -16.8, 2.6, true, 0, 0.62);
    sp('prop_incense_cauldron', -1.5, -26.8, 2.4, false, 0, 0.64);
    sp('prop_lantern_post_pair', -12.8, -24.2, 2.05, false, 0, 0.50);
    sp('prop_lantern_post_pair', 2.2, -25.4, 2.05, false, 0, 0.50);
    sp('prop_vegetable_bed', 6.2, -26.8, 3.8, false, -0.5, 0.68);
    sp('prop_wine_jars', -18.6, -27.2, 1.9, false, 0, 0.64);

    // --- Training ground (演武场 · 觉魂碑 & 黑雨卫演练区 game_design) ---
    sp('prop_war_drum', 11.8, 3.2, 2.5, false, 0, 0.66);
    sp('prop_war_drum', 25.8, -3.2, 2.5, true, 0, 0.66);
    sp('prop_clan_banner', 9.6, 1.8, 2.3, false, 0, 0.45);
    sp('prop_clan_banner', 27.6, -0.6, 2.3, true, 0, 0.45);
    sp('prop_clan_banner', 12.6, -9.8, 2.3, false, 0, 0.45);
    sp('prop_clan_banner', 24.4, -9.6, 2.3, true, 0, 0.45);
    sp('prop_practice_dummy', 13.6, 5.0, 2.1, false, 0, 0.56);
    sp('prop_practice_dummy', 16.4, 6.2, 2.1, true, 0, 0.56);
    sp('prop_practice_dummy', 22.8, -7.2, 2.1, false, 0, 0.56);
    sp('prop_practice_dummy', 19.6, -8.8, 2.1, true, 0, 0.56);
    sp('prop_weapon_rack', 11.4, -1.2, 2.4, false, 0, 0.58);
    colliders.push({ x: 11.4, z: -1.2, r: 1.0 });
    sp('prop_weapon_rack', 24.6, -5.4, 2.4, true, 0, 0.58);
    colliders.push({ x: 24.6, z: -5.4, r: 1.0 });
    sp('prop_weapon_rack', 14.8, 8.2, 2.4, false, 0, 0.58);
    colliders.push({ x: 14.8, z: 8.2, r: 1.0 });
    sp('prop_weapon_rack', 21.2, -9.2, 2.3, true, 0, 0.58);
    colliders.push({ x: 21.2, z: -9.2, r: 1.0 });
    sp('prop_wooden_bench', 10.6, 7.4, 2.6, false, 0, 0.62);
    sp('prop_wooden_bench', 27.2, 1.8, 2.6, true, 0, 0.62);
    sp('prop_lantern_post_pair', 14.2, 3.6, 2.0, false, 0, 0.50);
    sp('prop_lantern_post_pair', 22.2, 1.8, 2.0, false, 0, 0.50);

    // --- Commercial street (藤甲城商业街) ---
    sp('prop_clan_banner', 16.4, 17.6, 2.2, false, 0, 0.45);
    sp('prop_clan_banner', 44.2, 23.8, 2.2, true, 0, 0.45);
    sp('prop_lantern_post_pair', 21.0, 24.8, 2.0, false, 0, 0.50);
    sp('prop_lantern_post_pair', 33.4, 25.4, 2.0, false, 0, 0.50);
    sp('prop_lantern_post_pair', 43.2, 26.2, 2.0, false, 0, 0.50);
    sp('prop_wooden_bench', 30.2, 25.8, 2.5, false, 0, 0.62);
    sp('prop_wine_jars', 28.4, 21.8, 1.9, false, 0, 0.64);
    sp('prop_wine_jars', 36.8, 21.6, 1.9, true, 0, 0.64);
    sp('prop_firewood_stack', 20.2, 31.4, 2.1, false, 0, 0.66);
  } else {
  place(scene, makeWell(), -9.6, gy(-9.6, 15.4), 15.4, 12);
  colliders.push({ x: -9.6, z: 15.4, r: 1.15 });
  place(scene, makeBench(), -14.8, gy(-14.8, 16.2), 16.2, 70);
  place(scene, makeJarCluster(), -12.2, gy(-12.2, 26.2), 26.2, 20);
  place(scene, makeFirewood(), -16.4, gy(-16.4, 25.6), 25.6, -10);
  place(scene, makeLaundry(), -20.6, gy(-20.6, 11.4), 11.4, 18);
  place(scene, makePlanter(), -17.6, gy(-17.6, 17.8), 17.8, 8);
  place(scene, makePlanter(), -4.8, gy(-4.8, 18.6), 18.6, -12);
  place(scene, makeJarCluster(), -22.4, gy(-22.4, 20.4), 20.4, 40);
  place(scene, makeBench(), -6.2, gy(-6.2, 12.8), 12.8, 20);
  place(scene, makeGardenBed(), -21.2, gy(-21.2, 8.6), 8.6, 12);
  place(scene, makeGardenBed(), -3.4, gy(-3.4, 22.4), 22.4, -8);
  place(scene, makeCrateStack(), -11.4, gy(-11.4, 23.6), 23.6, 16);
  place(scene, makeFirewood(), -24.8, gy(-24.8, 16.8), 16.8, 30);
  place(scene, makeBench(), -12.6, gy(-12.6, 9.8), 9.8, -16);
  place(scene, makeJarCluster(), -7.8, gy(-7.8, 24.6), 24.6, -18);
  place(scene, makeCrateStack(), -19.4, gy(-19.4, 27.2), 27.2, 22);
  place(scene, makePlanter(), -25.6, gy(-25.6, 14.2), 14.2, 16);
  place(scene, makeLaundry(), -5.2, gy(-5.2, 26.8), 26.8, -8);
  place(scene, makeFirewood(), -9.2, gy(-9.2, 27.4), 27.4, 12);
  place(scene, makeBench(), -2.2, gy(-2.2, 15.6), 15.6, 40);
  place(scene, makeGardenBed(), -27.4, gy(-27.4, 18.8), 18.8, 8);
  place(scene, makeCrateStack(), -13.6, gy(-13.6, 12.4), 12.4, 18);
  place(scene, makeJarCluster(), -10.4, gy(-10.4, 11.6), 11.6, -8);
  place(scene, makeBench(), -18.2, gy(-18.2, 13.6), 13.6, 28);
  place(scene, makePlanter(), -8.6, gy(-8.6, 20.4), 20.4, -14);
  place(scene, makeFirewood(), -4.6, gy(-4.6, 14.2), 14.2, 22);
  place(scene, makeStoneTable(), -7.4, gy(-7.4, 17.2), 17.2, 18);
  place(scene, makeTeaStall(), -15.6, gy(-15.6, 20.8), 20.8, -12);
  place(scene, makeGardenBed(), -16.8, gy(-16.8, 8.4), 8.4, 6);
  place(scene, makeJarCluster(), -18.8, gy(-18.8, 22.6), 22.6, 14);
  place(scene, makeCrateStack(), -5.8, gy(-5.8, 23.8), 23.8, -20);
  place(scene, makeBench(), -1.4, gy(-1.4, 19.8), 19.8, 24);
  place(scene, makePlanter(), -23.6, gy(-23.6, 12.6), 12.6, 10);
  place(scene, makeLaundry(), -26.2, gy(-26.2, 8.8), 8.8, 40);

  place(scene, makeBench(), -8.8, gy(-8.8, -16.4), -16.4, 20);
  place(scene, makeBench(), 1.6, gy(1.6, -16.8), -16.8, -16);
  place(scene, makePlanter(), -12.4, gy(-12.4, -22.8), -22.8, 10);
  place(scene, makePlanter(), -3.2, gy(-3.2, -26.4), -26.4, -8);
  place(scene, makePlanter(), 4.8, gy(4.8, -20.2), -20.2, 30);
  place(scene, makePlanter(), -18.6, gy(-18.6, -20.4), -20.4, 18);
  place(scene, makeJarCluster(), -18.6, gy(-18.6, -27.2), -27.2, 15);
  place(scene, makeBench(), -14.2, gy(-14.2, -24.6), -24.6, 100);
  place(scene, makeBench(), -5.4, gy(-5.4, -28.6), -28.6, 8);
  place(scene, makeCrateStack(), -20.8, gy(-20.8, -26.2), -26.2, -12);
  place(scene, makeGardenBed(), 6.2, gy(6.2, -26.8), -26.8, 20);
  place(scene, makePlanter(), -9.6, gy(-9.6, -28.8), -28.8, 14);
  place(scene, makeJarCluster(), 2.4, gy(2.4, -27.6), -27.6, -10);
  place(scene, makeBench(), -1.8, gy(-1.8, -22.4), -22.4, 70);
  place(scene, makeCrateStack(), -16.8, gy(-16.8, -18.6), -18.6, 24);
  place(scene, makePlanter(), -6.8, gy(-6.8, -18.8), -18.8, 12);
  place(scene, makeBench(), -10.2, gy(-10.2, -19.6), -19.6, 16);
  place(scene, makeJarCluster(), -2.6, gy(-2.6, -18.2), -18.2, -8);
  place(scene, makeCrateStack(), 0.8, gy(0.8, -24.6), -24.6, 20);
  place(scene, makeStoneTable(), -8.2, gy(-8.2, -24.8), -24.8, 12);
  place(scene, makeStoneTable(), 2.8, gy(2.8, -21.4), -21.4, -16);
  place(scene, makeGardenBed(), -21.4, gy(-21.4, -22.6), -22.6, 8);
  place(scene, makeGardenBed(), -13.6, gy(-13.6, -30.2), -30.2, -6);
  place(scene, makePlanter(), 5.6, gy(5.6, -16.4), -16.4, 22);
  place(scene, makePlanter(), -15.8, gy(-15.8, -16.8), -16.8, -10);
  place(scene, makeBench(), -19.6, gy(-19.6, -18.2), -18.2, 80);
  place(scene, makeJarCluster(), -11.8, gy(-11.8, -26.4), -26.4, 16);
  place(scene, makeCrateStack(), 4.2, gy(4.2, -28.4), -28.4, -14);
  place(scene, makeTeaStall(), -4.6, gy(-4.6, -25.8), -25.8, 8);
  place(scene, makeStoneTable(), -16.4, gy(-16.4, -21.6), -21.6, 18);
  place(scene, makeStoneTable(), -12.8, gy(-12.8, -27.4), -27.4, -8);
  place(scene, makeGardenBed(), -19.2, gy(-19.2, -19.4), -19.4, 12);
  place(scene, makeGardenBed(), -14.8, gy(-14.8, -18.4), -18.4, -6);
  place(scene, makeBench(), -17.6, gy(-17.6, -24.8), -24.8, 70);
  place(scene, makeBench(), -11.4, gy(-11.4, -21.2), -21.2, 16);
  place(scene, makePlanter(), -20.4, gy(-20.4, -23.8), -23.8, 8);
  place(scene, makePlanter(), -8.8, gy(-8.8, -27.6), -27.6, -14);
  place(scene, makeJarCluster(), -15.2, gy(-15.2, -25.6), -25.6, 20);
  place(scene, makeCrateStack(), -18.4, gy(-18.4, -28.2), -28.2, 10);
  place(scene, makeLaundry(), -21.6, gy(-21.6, -17.6), -17.6, 86);
  place(scene, makeGardenBed(), -24.8, gy(-24.8, -18.6), -18.6, 18);
  place(scene, makeGardenBed(), -26.4, gy(-26.4, -21.4), -21.4, -8);
  place(scene, makeStoneTable(), -23.2, gy(-23.2, -24.6), -24.6, 22);
  place(scene, makeBench(), -25.6, gy(-25.6, -26.2), -26.2, 70);
  place(scene, makePlanter(), -22.2, gy(-22.2, -15.8), -15.8, 12);
  place(scene, makeJarCluster(), -27.2, gy(-27.2, -19.4), -19.4, 16);
  place(scene, makeCrateStack(), -24.2, gy(-24.2, -27.8), -27.8, -14);
  place(scene, makeWell(), -26.8, gy(-26.8, -15.2), -15.2, 8);
  colliders.push({ x: -26.8, z: -15.2, r: 1.15 });

  place(scene, makeWeaponRack(), 11.4, gy(11.4, -1.2), -1.2, 80);
  place(scene, makeWeaponRack(), 24.6, gy(24.6, -5.4), -5.4, -20);
  place(scene, makeWeaponRack(), 14.8, gy(14.8, 8.2), 8.2, 10);
  place(scene, makeDummy(), 13.6, gy(13.6, 4.8), 4.8, 30);
  place(scene, makeDummy(), 22.8, gy(22.8, 6.2), 6.2, -25);
  place(scene, makeDummy(), 19.4, gy(19.4, -8.6), -8.6, 15);
  place(scene, makeBench(), 10.6, gy(10.6, 7.4), 7.4, 10);
  place(scene, makeBench(), 26.8, gy(26.8, 1.2), 1.2, 90);
  place(scene, makeBench(), 12.2, gy(12.2, -9.4), -9.4, 0);
  place(scene, makeJarCluster(), 12.8, gy(12.8, -8.4), -8.4, 0);
  place(scene, makePlanter(), 20.4, gy(20.4, 8.2), 8.2, 12);
  place(scene, makeBannerPole(), 9.6, gy(9.6, 2.4), 2.4, 0);
  place(scene, makeBannerPole(), 29.2, gy(29.2, -1.6), -1.6, 20);
  place(scene, makeCrateStack(), 27.4, gy(27.4, 5.6), 5.6, -18);
  place(scene, makeFirewood(), 10.2, gy(10.2, -4.8), -4.8, 40);
  place(scene, makeDummy(), 16.8, gy(16.8, 7.6), 7.6, -12);
  place(scene, makeWeaponRack(), 21.2, gy(21.2, -9.2), -9.2, 8);
  place(scene, makeBench(), 18.6, gy(18.6, -11.4), -11.4, 4);
  place(scene, makeJarCluster(), 25.8, gy(25.8, -8.6), -8.6, 16);
  place(scene, makeCrateStack(), 8.8, gy(8.8, 1.6), 1.6, -20);
  place(scene, makeDummy(), 15.2, gy(15.2, -3.4), -3.4, 18);
  place(scene, makeWeaponRack(), 18.4, gy(18.4, 3.6), 3.6, -8);
  place(scene, makeJarCluster(), 20.6, gy(20.6, -2.2), -2.2, 12);
  place(scene, makeBench(), 23.4, gy(23.4, 2.8), 2.8, 70);
  place(scene, makeSandRing(), 14.2, gy(14.2, 1.4), 1.4, 0);
  place(scene, makeSandRing(), 21.6, gy(21.6, -2.8), -2.8, 20);
  place(scene, makeSandRing(), 16.4, gy(16.4, -6.2), -6.2, -12);
  place(scene, makeStoneWeight(), 12.6, gy(12.6, 5.2), 5.2, 16);
  place(scene, makeStoneWeight(), 23.8, gy(23.8, -7.4), -7.4, -8);
  place(scene, makeStoneWeight(), 19.8, gy(19.8, 5.8), 5.8, 24);
  place(scene, makeDummy(), 11.8, gy(11.8, -6.8), -6.8, 12);
  place(scene, makeWeaponRack(), 26.2, gy(26.2, 4.2), 4.2, 70);
  place(scene, makeBannerPole(), 12.4, gy(12.4, -10.6), -10.6, 0);
  place(scene, makeBannerPole(), 27.6, gy(27.6, 6.8), 6.8, 16);
  place(scene, makeBench(), 15.6, gy(15.6, 9.6), 9.6, 6);
  place(scene, makeWeaponRack(), 9.8, gy(9.8, 6.4), 6.4, 18);
  place(scene, makeDummy(), 27.8, gy(27.8, -4.6), -4.6, -20);
  place(scene, makeBench(), 28.4, gy(28.4, 3.6), 3.6, 80);
  place(scene, makeStoneWeight(), 10.4, gy(10.4, -8.2), -8.2, 8);
  place(scene, makeJarCluster(), 8.6, gy(8.6, -2.4), -2.4, 12);
  place(scene, makeBannerPole(), 8.2, gy(8.2, 8.8), 8.8, 0);
  place(scene, makeCrateStack(), 28.8, gy(28.8, -8.4), -8.4, -16);
  colliders.push({ x: 11.4, z: -1.2, r: 1.0 });
  colliders.push({ x: 21.2, z: -9.2, r: 1.0 });
  colliders.push({ x: 24.6, z: -5.4, r: 1.0 });
  colliders.push({ x: 14.8, z: 8.2, r: 1.0 });

  place(scene, makeShopGoods(), 24.6, gy(24.6, 19.4), 19.4, -16);
  place(scene, makeShopGoods(), 34.8, gy(34.8, 16.8), 16.8, -12);
  place(scene, makeShopGoods(), 27.2, gy(27.2, 31.2), 31.2, 160);
  place(scene, makeShopGoods(), 38.4, gy(38.4, 18.2), 18.2, -8);
  place(scene, makeShopGoods(), 32.2, gy(32.2, 22.4), 22.4, -10);
  place(scene, makeShopGoods(), 35.8, gy(35.8, 24.6), 24.6, 14);
  place(scene, makeCrateStack(), 31.2, gy(31.2, 20.8), 20.8, 8);
  place(scene, makeJarCluster(), 36.8, gy(36.8, 21.6), 21.6, -16);
  place(scene, makeBannerPole(), 29.6, gy(29.6, 23.8), 23.8, -12);
  place(scene, makeBench(), 33.4, gy(33.4, 26.4), 26.4, 6);
  place(scene, makeJarCluster(), 21.4, gy(21.4, 25.6), 25.6, 18);
  place(scene, makeJarCluster(), 40.6, gy(40.6, 26.4), 26.4, -22);
  place(scene, makeJarCluster(), 32.6, gy(32.6, 28.8), 28.8, 12);
  place(scene, makeBench(), 30.4, gy(30.4, 25.2), 25.2, 8);
  place(scene, makeBench(), 36.2, gy(36.2, 23.4), 23.4, -14);
  place(scene, makePlanter(), 45.2, gy(45.2, 22.4), 22.4, 12);
  place(scene, makeFirewood(), 20.2, gy(20.2, 31.4), 31.4, 40);
  place(scene, makeLaundry(), 36.8, gy(36.8, 31.6), 31.6, 160);
  place(scene, makeCrateStack(), 22.8, gy(22.8, 20.6), 20.6, 10);
  place(scene, makeCrateStack(), 43.6, gy(43.6, 27.8), 27.8, -24);

  place(scene, makeBannerPole(), 25.2, gy(25.2, 24.2), 24.2, -16);
  place(scene, makeBannerPole(), 39.8, gy(39.8, 24.8), 24.8, 12);
  place(scene, makeShopGoods(), 31.6, gy(31.6, 18.4), 18.4, -14);
  place(scene, makeShopGoods(), 42.2, gy(42.2, 20.6), 20.6, -8);
  place(scene, makeJarCluster(), 28.8, gy(28.8, 22.6), 22.6, 10);
  place(scene, makeCrateStack(), 37.4, gy(37.4, 31.8), 31.8, 18);
  place(scene, makeBench(), 23.6, gy(23.6, 27.8), 27.8, 12);
  place(scene, makePlanter(), 18.8, gy(18.8, 22.4), 22.4, -16);
  place(scene, makeFirewood(), 44.8, gy(44.8, 18.6), 18.6, 28);
  place(scene, makeLaundry(), 21.6, gy(21.6, 33.2), 33.2, 170);
  place(scene, makeTeaStall(), 29.8, gy(29.8, 21.6), 21.6, -14);
  place(scene, makeTeaStall(), 37.6, gy(37.6, 25.8), 25.8, 10);
  place(scene, makeShopGoods(), 25.8, gy(25.8, 26.6), 26.6, 160);
  place(scene, makeShopGoods(), 40.4, gy(40.4, 23.2), 23.2, -12);
  place(scene, makeCrateStack(), 33.8, gy(33.8, 19.2), 19.2, 8);
  place(scene, makeJarCluster(), 27.6, gy(27.6, 29.4), 29.4, 18);
  place(scene, makeBannerPole(), 34.6, gy(34.6, 27.2), 27.2, -8);
  place(scene, makeBench(), 41.2, gy(41.2, 24.4), 24.4, 16);
  place(scene, makePlanter(), 22.4, gy(22.4, 18.6), 18.6, -10);
  place(scene, makeCrateStack(), 29.2, gy(29.2, 24.8), 24.8, 18);
  place(scene, makeJarCluster(), 34.2, gy(34.2, 24.2), 24.2, -12);
  place(scene, makeShopGoods(), 36.6, gy(36.6, 22.2), 22.2, -16);
  place(scene, makeBannerPole(), 32.8, gy(32.8, 26.8), 26.8, 8);
  place(scene, makeBench(), 27.4, gy(27.4, 22.8), 22.8, -10);
  }

  if (artMode !== 'handpainted') [
    [-16.2, 13.8], [-14.6, 14.6], [-13.0, 15.2], [-11.2, 15.8],
    [-18.4, 18.8], [-17.2, 20.2], [-16.0, 21.6], [-7.4, 11.2],
    [-5.6, 10.4], [-3.8, 9.6],
    [-19.4, -20.6], [-17.8, -21.8], [-16.2, -23.0], [-14.6, -24.2],
    [-13.0, -25.4], [-11.2, -26.2], [-9.4, -24.8], [-7.6, -23.4],
  ].forEach(([x, z], i) => {
    const stone = new THREE.Mesh(GEO.cyl8, mats().stone);
    stone.scale.set(0.38, 0.08, 0.32);
    stone.position.set(x, gy(x, z) + 0.04, z);
    stone.rotation.y = i * 0.45;
    stone.receiveShadow = true;
    scene.add(stone);
  });

  [
    [-9.6, 2.3, 15.4], [24.6, 1.9, 28.4], [16.2, 1.9, 6.4],
    [30.4, 1.8, 25.2], [-20.6, 2.1, 11.4],
  ].forEach(([x, y, z]) => addLanternLight(new THREE.Vector3(x, y, z), 0xffad46, 1.6, 9));

  [
    [-12.8, 14.2], [-10.6, 13.4], [-8.2, 12.6], [-4.4, 11.8],
    [2.2, 9.4], [6.4, 6.2], [10.8, 2.8],
    [-18.6, -15.4], [-14.2, -16.8], [-9.4, -17.6],
    [22.8, 18.6], [28.4, 19.8], [34.6, 20.4], [39.2, 21.2],
    [18.6, 4.2], [24.2, -1.6], [14.4, -7.8],
  ].forEach(([x, z], i) => {
    const pebble = makePebble(0.8 + (i % 4) * 0.18);
    pebble.position.set(x, gy(x, z) + 0.03, z);
    pebble.rotation.y = i * 0.7;
    scene.add(pebble);
  });

  instanceMoss(scene, getTerrainHeight);
}

function splatSkip(data, w, h, x, z) {
  const u = THREE.MathUtils.clamp((x + 60) / 140, 0, 1);
  const v = THREE.MathUtils.clamp((60 - z) / 120, 0, 1);
  const ix = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
  // TextureLoader flipY: image top is v=1, so invert when reading canvas pixels.
  const iy = Math.min(h - 1, Math.max(0, Math.floor((1 - v) * h)));
  const i = (iy * w + ix) * 4;
  return data[i] > 55 || data[i + 1] > 55 || data[i + 2] > 55;
}

export function buildDenseGrass(scene, getTerrainHeight, isPavedOrWater) {
  const tex = texLoader.load('./assets/textures/leaf_grass.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xd5e0a8,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.92,
  });
  const geo = new THREE.PlaneGeometry(0.78, 0.86);
  geo.translate(0, 0.43, 0);
  const maxCount = 1600;
  const im = new THREE.InstancedMesh(geo, mat, maxCount);
  im.count = 0;
  scene.add(im);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
    const dummy = new THREE.Object3D();
    let seed = 404;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let placed = 0;
    for (let tries = 0; tries < 12000 && placed < maxCount; tries++) {
      const gx = -44 + rand() * 102;
      const gz = -44 + rand() * 88;
      if (isPavedOrWater(gx, gz)) continue;
      if (splatSkip(pixels, img.width, img.height, gx, gz)) continue;
      dummy.position.set(gx, getTerrainHeight(gx, gz), gz);
      dummy.rotation.y = rand() * Math.PI;
      dummy.scale.setScalar(0.78 + rand() * 0.55);
      dummy.updateMatrix();
      im.setMatrixAt(placed++, dummy.matrix);
      dummy.rotation.y += Math.PI * 0.38;
      dummy.updateMatrix();
      if (placed < maxCount) im.setMatrixAt(placed++, dummy.matrix);
    }
    im.count = placed;
    im.instanceMatrix.needsUpdate = true;
  };
  img.src = './assets/textures/terrain_splatmap.png';
  im.receiveShadow = true;
}
