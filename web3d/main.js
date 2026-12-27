import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const MODEL_NAMES = [
  'loft_shabby', 'house_common', 'hall_inner_blue', 'pavilion_ningxiang_jade',
  'pagoda_wanbao', 'shop_twostory', 'archway_clan', 'gatehouse_city',
  'wall_city_segment', 'courtyard_wall', 'juexhun_stele', 'jade_cauldron',
  'bridge_stone_arch', 'sparring_stage', 'stall_market_red', 'stall_market_blue',
  'stall_market_ochre', 'lantern_stone', 'brazier_bronze', 'tree_pine',
  'tree_peach', 'bamboo_grove', 'rock_taihu',
  'char_zhuowen', 'char_chuner', 'char_elder', 'char_merchant',
];

const viewport = document.getElementById('viewport');
const labelLayer = document.getElementById('label-layer');
const loadingVeil = document.getElementById('loading-veil');
const loadingStatus = document.getElementById('loading-status');
const loadingFill = document.getElementById('loading-fill');
const zoneNameEl = document.getElementById('zone-name');
const timeBtnEl = document.getElementById('time-btn');
const interactPromptEl = document.getElementById('interact-prompt');
const toastEl = document.getElementById('toast');
const questDescEl = document.getElementById('quest-desc');
const qiFillEl = document.getElementById('qi-fill');
const qiTextEl = document.getElementById('qi-text');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const worldModal = document.getElementById('world-modal');
const worldTreeEl = document.getElementById('world-tree');
const devPanel = document.getElementById('dev-panel');
const devStatsEl = document.getElementById('dev-stats');

// ---------------------------------------------------------------------------
// Renderer, Scene & True 2.5D Orthographic Camera (40° pitch, 45° yaw)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.86;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb0a8);
scene.fog = new THREE.FogExp2(0x9fb0a8, 0.0042);

let orthoHeight = 18.0; // Close exploration view — only nearby street & courtyard visible!
const MIN_ORTHO = 10.5;
const MAX_ORTHO = 29.0;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 240);
const CAM_YAW = THREE.MathUtils.degToRad(45);
const CAM_PITCH = THREE.MathUtils.degToRad(40);
const CAM_DIST = 64;
const camOffset = new THREE.Vector3(
  Math.sin(CAM_YAW) * Math.cos(CAM_PITCH) * CAM_DIST,
  Math.sin(CAM_PITCH) * CAM_DIST,
  Math.cos(CAM_YAW) * Math.cos(CAM_PITCH) * CAM_DIST,
);

function updateCameraProjection() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.left = (-orthoHeight * aspect) * 0.5;
  camera.right = (orthoHeight * aspect) * 0.5;
  camera.top = orthoHeight * 0.5;
  camera.bottom = -orthoHeight * 0.5;
  camera.updateProjectionMatrix();
}
updateCameraProjection();

// ---------------------------------------------------------------------------
// Lighting (Day / Dusk / Moonlit Night)
// ---------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xbcd0df, 0x454f3c, 0.58);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe4bc, 1.55);
sunLight.position.set(42, 62, 34);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 180;
const sBound = 68;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const lanternLights = [];
function addLanternLight(pos, colorHex, intensity, distance) {
  const pl = new THREE.PointLight(colorHex, intensity, distance, 1.7);
  pl.position.copy(pos);
  scene.add(pl);
  lanternLights.push({ light: pl, base: intensity });
  return pl;
}

let timeMode = 0; // 0=Day, 1=Dusk, 2=Night
const TIME_LABELS = ['午时 · 晴岚 [N]', '酉时 · 暮霞 [N]', '子时 · 月照 [N]'];
function setTimeOfDay(mode) {
  timeMode = ((mode % 3) + 3) % 3;
  timeBtnEl.textContent = TIME_LABELS[timeMode];
  if (timeMode === 0) {
    scene.background.setHex(0x9fb0a8);
    scene.fog.color.setHex(0x9fb0a8);
    scene.fog.density = 0.0040;
    sunLight.color.setHex(0xffe2ba);
    sunLight.intensity = 1.55;
    sunLight.position.set(42, 62, 34);
    hemiLight.color.setHex(0xbcd0df);
    hemiLight.groundColor.setHex(0x46513c);
    hemiLight.intensity = 0.58;
    renderer.toneMappingExposure = 0.86;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 0.65; });
  } else if (timeMode === 1) {
    scene.background.setHex(0x8a5e44);
    scene.fog.color.setHex(0x8a5e44);
    scene.fog.density = 0.0058;
    sunLight.color.setHex(0xff964a);
    sunLight.intensity = 1.35;
    sunLight.position.set(60, 26, 20);
    hemiLight.color.setHex(0xd48e66);
    hemiLight.groundColor.setHex(0x3a2b24);
    hemiLight.intensity = 0.45;
    renderer.toneMappingExposure = 0.88;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 1.65; });
  } else {
    scene.background.setHex(0x0d1422);
    scene.fog.color.setHex(0x0d1422);
    scene.fog.density = 0.0076;
    sunLight.color.setHex(0x6488d8);
    sunLight.intensity = 0.52;
    sunLight.position.set(-34, 58, 38);
    hemiLight.color.setHex(0x2d4368);
    hemiLight.groundColor.setHex(0x11151d);
    hemiLight.intensity = 0.34;
    renderer.toneMappingExposure = 0.96;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 2.9; });
  }
}

// ---------------------------------------------------------------------------
// Texture & Material Helpers
// ---------------------------------------------------------------------------
const texLoader = new THREE.TextureLoader();
const groundMatCache = new Map();

function loadTileTex(path, repeatX, repeatY, isColor = true) {
  const tex = texLoader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getGroundMat(prefix, rx, ry, tintHex = 0xb8b2a6, roughness = 0.9) {
  const key = `${prefix}_${rx}_${ry}_${tintHex}`;
  if (groundMatCache.has(key)) return groundMatCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    map: loadTileTex(`./assets/textures/${prefix}_albedo.png`, rx, ry, true),
    normalMap: loadTileTex(`./assets/textures/${prefix}_normal.png`, rx, ry, false),
    roughnessMap: loadTileTex(`./assets/textures/${prefix}_rough.png`, rx, ry, false),
    color: tintHex,
    roughness,
    metalness: 0.0,
  });
  groundMatCache.set(key, mat);
  return mat;
}

const groundPickables = [];
const colliders = []; // { x, z, hw, hd } or circle { x, z, r }

function addSlab(pos, size, mat, rotDeg = 0, pickable = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.y = THREE.MathUtils.degToRad(rotDeg);
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (pickable) groundPickables.push(mesh);
  return mesh;
}

function buildTerrainAndPaths() {
  // Base valley meadow
  addSlab([6, -0.5, 2], [175, 1.0, 145], getGroundMat('ground_grass', 24, 20, 0xb8beaa, 0.95), 0, true);

  // Distant mountain horizon ridges
  const rockMat = getGroundMat('wall_stone', 6, 4, 0x8e8a80, 0.94);
  [
    [[-64, 8, -48], [44, 18, 28], 18],
    [[-24, 10, -68], [54, 22, 26], -8],
    [[36, 9, -62], [50, 20, 28], 14],
    [[78, 7, -18], [26, 15, 62], -12],
  ].forEach(([p, s, r]) => addSlab(p, s, rockMat, r, false));

  // Outer courtyard worn earth
  addSlab([-12, 0.02, 16], [40, 0.08, 30], getGroundMat('ground_dirt', 5, 5, 0xc2b8a4, 0.96), -4, true);

  // Curving flagstone avenues
  const flagMat = getGroundMat('ground_flagstone', 3.5, 3.5, 0xc6c0b2, 0.86);
  [
    [[-26, 0.08, 17], [5.2, 0.08, 7.2], 18],
    [[-20, 0.08, 13.5], [5.0, 0.08, 8.5], 42],
    [[-12, 0.08, 10.0], [5.4, 0.08, 9.0], 68],
    [[-3.5, 0.08, 8.0], [5.4, 0.08, 10.0], 82],
    [[5.0, 0.08, 6.5], [5.8, 0.08, 10.5], 62],
    [[2.5, 0.12, -3.5], [4.8, 0.14, 14.0], 8],
    [[10.0, 0.08, 17.5], [5.6, 0.08, 16.0], -28],
    [[22.0, 0.08, 25.0], [11.5, 0.08, 22.0], -58],
    [[36.0, 0.08, 22.0], [11.5, 0.08, 24.0], -72],
    [[50.0, 0.08, 19.0], [10.5, 0.08, 20.0], -80],
  ].forEach(([p, s, r]) => addSlab(p, s, flagMat, r, true));

  // Martial Arena carved plaza (演武场)
  const plazaMat = getGroundMat('ground_plaza_carved', 5, 5, 0xcac2b2, 0.80);
  addSlab([17, 0.14, -2], [28, 0.34, 24], plazaMat, -6, true);
  addSlab([17, 0.34, -2], [20, 0.18, 16], getGroundMat('ground_plaza_carved', 4, 4, 0xd4ccb8, 0.76), -6, true);

  // Zhuo Inner Courtyard raised garden terrace (内院)
  addSlab([-12, 0.24, -28], [38, 0.56, 30], getGroundMat('ground_flagstone', 7, 6, 0xcac4b6, 0.82), 5, true);
  addSlab([-22.5, 0.53, -34], [12, 0.08, 12], getGroundMat('ground_grass', 3, 3, 0xb8beaa, 0.94), 5, true);
}

let waterUniforms = null;
function buildWaterPond() {
  addSlab([-4, 0.54, -18.5], [17.2, 0.16, 11.6], getGroundMat('wall_stone', 4, 1, 0xa8a294, 0.9), 8, false);
  waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float r1 = sin(vUv.x * 28.0 + uTime * 1.4) * cos(vUv.y * 24.0 - uTime * 1.1);
        float r2 = sin((vUv.x + vUv.y) * 38.0 - uTime * 1.8) * 0.5;
        float ripple = (r1 + r2) * 0.5 + 0.5;
        vec3 deep = vec3(0.05, 0.24, 0.32);
        vec3 shallow = vec3(0.14, 0.52, 0.56);
        vec3 col = mix(deep, shallow, ripple * 0.72 + 0.22);
        col += vec3(0.12, 0.22, 0.22) * smoothstep(0.78, 0.98, ripple);
        gl_FragColor = vec4(col, 0.93);
      }
    `,
  });
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 10.0), waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.rotation.z = THREE.MathUtils.degToRad(-8);
  pond.position.set(-4, 0.65, -18.5);
  scene.add(pond);

  // Floating emerald lily pads & pink lotus blossoms
  const padGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.04, 14);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x265d2e, roughness: 0.72 });
  const lotusGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xeb7896, roughness: 0.65 });
  [
    [-8.2, -17.2, true], [-7.1, -19.6, true], [-0.2, -16.8, false],
    [1.1, -19.5, true], [-6.4, -21.0, false], [-0.9, -20.8, false],
  ].forEach(([lx, lz, hasFlower]) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lx, 0.67, lz);
    scene.add(pad);
    if (hasFlower) {
      const fl = new THREE.Mesh(lotusGeo, lotusMat);
      fl.position.set(lx, 0.78, lz);
      scene.add(fl);
    }
  });
}

function buildInstancedGrass() {
  const count = 420;
  const geo = new THREE.BoxGeometry(0.14, 0.42, 0.08);
  const mat = new THREE.MeshStandardMaterial({ color: 0x456b34, roughness: 0.92 });
  const im = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  let seed = 2026;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    dummy.position.set(-42 + rand() * 98, 0.16, -42 + rand() * 84);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.scale.set(1, 0.65 + rand() * 0.7, 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  scene.add(im);
}

// Rising cyan spirit-qi motes & drifting peach petals
const particles = [];
function buildParticles() {
  const qiGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const qiMat = new THREE.MeshBasicMaterial({ color: 0x44fae0 });
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(qiGeo, qiMat);
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.6 + Math.random() * 1.7;
    m.position.set(17.5 + Math.cos(ang) * rad, 1.0 + Math.random() * 5.2, -3.5 + Math.sin(ang) * rad);
    scene.add(m);
    particles.push({ mesh: m, type: 'qi', speed: 0.6 + Math.random() * 0.9, phase: Math.random() * 6 });
  }
  const ptGeo = new THREE.PlaneGeometry(0.22, 0.15);
  const ptMat = new THREE.MeshBasicMaterial({ color: 0xf9aec2, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(ptGeo, ptMat);
    m.position.set(-34 + Math.random() * 76, 1.0 + Math.random() * 6.5, -36 + Math.random() * 68);
    scene.add(m);
    particles.push({ mesh: m, type: 'petal', speed: 0.4 + Math.random() * 0.6, phase: Math.random() * 6 });
  }
}

// ---------------------------------------------------------------------------
// GLB Model Loader & Scene Assembly
// ---------------------------------------------------------------------------
const loader = new GLTFLoader();
const modelTemplates = new Map();
const fadeRoofs = [];
const occluderBuildings = [];
const proximityLabels = [];
const interactSpots = [];
const npcList = [];

function addProximityLabel(text, worldPos, radius = 11.5) {
  const el = document.createElement('div');
  el.className = 'prox-label';
  el.textContent = text;
  el.style.opacity = '0';
  labelLayer.appendChild(el);
  proximityLabels.push({ el, pos: new THREE.Vector3(...worldPos), radius });
}

function spawnGLB(name, pos, yawDeg = 0, scale = 1.0, colRadius = 0, fadeRoof = false, isOccluder = false) {
  const tmpl = modelTemplates.get(name);
  if (!tmpl) return null;
  const inst = tmpl.clone(true);
  inst.position.set(pos[0], pos[1], pos[2]);
  inst.rotation.y = THREE.MathUtils.degToRad(yawDeg);
  inst.scale.setScalar(scale);

  const roofMats = [];
  const occMats = [];
  inst.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    if (fadeRoof && obj.name.includes('FadeRoof')) {
      obj.material = obj.material.clone();
      roofMats.push(obj.material);
    } else if (isOccluder && !/Stone|Plinth|Base/i.test(obj.name)) {
      if (obj.material && !obj.material.emissiveIntensity) {
        obj.material = obj.material.clone();
        occMats.push(obj.material);
      }
    }
  });

  scene.add(inst);
  if (colRadius > 0) colliders.push({ x: pos[0], z: pos[2], r: colRadius });
  if (fadeRoof && roofMats.length) {
    fadeRoofs.push({ cx: pos[0], cz: pos[2], hx: 3.7 * scale, hz: 3.0 * scale, mats: roofMats, alpha: 1 });
  }
  if (isOccluder && occMats.length) {
    occluderBuildings.push({ cx: pos[0], cz: pos[2], r: 6.2 * scale, mats: occMats, alpha: 1 });
  }
  return inst;
}

function populateWorld() {
  // === 1. 破旧阁楼（卓文出生点，屋顶平滑淡出） ===
  spawnGLB('loft_shabby', [-26, 0.06, 22.5], 24, 1.05, 0, true, false);
  spawnGLB('jade_cauldron', [-24.8, 1.12, 21.8], 15, 0.92, 0.7);
  addLanternLight(new THREE.Vector3(-24.8, 2.2, 22.0), 0x42f5d8, 2.2, 8.5);
  addLanternLight(new THREE.Vector3(-27.2, 3.0, 25.2), 0xff9e3d, 2.0, 10);
  addProximityLabel('破旧阁楼 · 卓文居所', [-26, 6.2, 22.5], 12.5);
  interactSpots.push({
    id: 'jade_ding', pos: new THREE.Vector3(-24.8, 0.8, 21.8), radius: 3.5,
    label: '[E] 察看 残破玉鼎',
    message: '掌心玉鼎微微发烫，一丝古老玄奥的纹路一闪而逝（原著第0001章）。',
    onInteract: () => {
      qiFillEl.style.width = '88%';
      qiTextEl.textContent = '元力 88 / 100';
      questDescEl.textContent = '玉鼎已感召，前往东北演武场触碰觉魂碑！';
    },
  });

  // === 2. 卓家外院（厨房、普通弟子居所、斑驳矮墙） ===
  spawnGLB('house_common', [-13.5, 0.06, 24.0], -14, 1.05, 2.7, false, true);
  addLanternLight(new THREE.Vector3(-12.5, 2.8, 26.8), 0xffa442, 1.6, 9);
  addProximityLabel('卓家厨房', [-13.5, 5.6, 24.0], 10.5);

  spawnGLB('house_common', [-18.5, 0.06, 6.5], 18, 1.0, 2.6, false, false);
  spawnGLB('house_common', [-6.0, 0.06, 20.5], -108, 0.96, 2.5, false, true);
  addProximityLabel('外院弟子居所', [-18.5, 5.4, 6.5], 9.5);

  [
    [[-33, 0, 16], 88], [[-32, 0, 26], 102],
    [[-22, 0, 31], 16], [[-8, 0, 29], -12],
    [[-28, 0, 0], 8], [[-14, 0, -3.5], -4], [[-6, 0, -7.0], -10],
  ].forEach(([p, r]) => spawnGLB('courtyard_wall', p, r, 1.05, 1.6));

  // === 3. 演武场与觉魂碑 ===
  spawnGLB('juexhun_stele', [17.5, 0.42, -3.5], -6, 1.15, 2.6);
  addLanternLight(new THREE.Vector3(17.5, 4.2, -1.8), 0x38f2d8, 4.2, 16);
  addProximityLabel('觉魂碑 · 觉魂仪式', [17.5, 8.2, -3.5], 13.5);
  interactSpots.push({
    id: 'stele', pos: new THREE.Vector3(17.5, 0.5, -1.0), radius: 4.4,
    label: '[E] 触碰 觉魂碑',
    message: '古碑微震，青芒流转——觉魂仪式将启，玉鼎铠魂蓄势待发（原著第0001章）。',
    onInteract: () => {
      qiFillEl.style.width = '100%';
      qiTextEl.textContent = '元力 100 / 100';
      questDescEl.textContent = '探索卓家内院凝香阁，或经卓家府门前往藤甲城商业街与万宝阁';
    },
  });
  spawnGLB('sparring_stage', [25.0, 0.42, 3.8], -18, 0.88, 0);
  addProximityLabel('演武木台', [25.0, 5.0, 3.8], 10.5);
  [
    [13.2, 0.42, 2.2], [21.5, 0.42, 0.8], [12.2, 0.42, -6.5], [22.5, 0.42, -7.8],
  ].forEach((bp) => {
    spawnGLB('brazier_bronze', bp, 0, 1.05, 0.8);
    addLanternLight(new THREE.Vector3(bp[0], bp[1] + 1.6, bp[2]), 0xff8e28, 2.6, 10);
  });

  // === 4. 卓家内院（垂花牌楼、莲池拱桥、凝香阁、潜龙阁） ===
  spawnGLB('archway_clan', [1.5, 0.18, -10.5], 8, 1.12, 0);
  addLanternLight(new THREE.Vector3(-0.6, 4.4, -9.2), 0xff5628, 2.4, 11);
  addLanternLight(new THREE.Vector3(3.6, 4.4, -9.2), 0xff5628, 2.4, 11);
  addProximityLabel('卓家内院牌楼', [1.5, 7.2, -10.5], 11.0);
  spawnGLB('bridge_stone_arch', [-3.8, 0.60, -18.5], 88, 1.12, 0);

  spawnGLB('pavilion_ningxiang_jade', [-16.0, 0.52, -29.0], 12, 1.12, 4.2, false, true);
  addLanternLight(new THREE.Vector3(-12.0, 4.6, -24.5), 0xff6b2e, 3.0, 13);
  addProximityLabel('凝香阁（卓文原居所）', [-16.0, 11.2, -29.0], 14.0);
  interactSpots.push({
    id: 'ningxiang', pos: new THREE.Vector3(-15.0, 0.55, -23.0), radius: 4.5,
    label: '[E] 凝视 凝香阁',
    message: '内院元气比外院充沛数倍，此处曾是卓文原本的居所（原著第0001章）。',
  });

  spawnGLB('hall_inner_blue', [-1.5, 0.52, -33.5], -4, 1.18, 4.8, false, true);
  addLanternLight(new THREE.Vector3(-1.5, 4.8, -28.0), 0xff7533, 2.8, 13);
  addProximityLabel('潜龙阁 · 卓家内院', [-1.5, 11.6, -33.5], 13.5);

  // === 5. 卓家府门与藤甲城商业街（含坊市之争擂台、三色摊位与万宝阁） ===
  spawnGLB('gatehouse_city', [12.5, 0.06, 18.5], -32, 0.92, 0);
  addLanternLight(new THREE.Vector3(10.5, 4.8, 21.0), 0xff6a28, 2.6, 13);
  addProximityLabel('卓家府门', [12.5, 8.8, 18.5], 12.5);

  spawnGLB('shop_twostory', [26.0, 0.06, 17.5], -18, 1.05, 3.4, false, true);
  spawnGLB('shop_twostory', [36.0, 0.06, 14.5], -14, 1.08, 3.4, false, true);
  spawnGLB('shop_twostory', [28.5, 0.06, 33.0], 160, 1.04, 3.4, false, true);
  addLanternLight(new THREE.Vector3(26.0, 3.6, 21.5), 0xff8e38, 2.5, 12);
  addLanternLight(new THREE.Vector3(36.0, 3.6, 18.5), 0xff8e38, 2.5, 12);
  addLanternLight(new THREE.Vector3(28.5, 3.6, 29.0), 0xff8632, 2.3, 12);

  // Wanbao Pavilion (万宝阁) + 坊市之争擂台
  spawnGLB('pagoda_wanbao', [47.5, 0.06, 25.5], -24, 1.08, 3.6, false, true);
  addLanternLight(new THREE.Vector3(44.5, 4.4, 27.5), 0xffa638, 3.4, 15);
  addProximityLabel('万宝阁 · 仓木大师', [47.5, 11.5, 25.5], 15.5);

  spawnGLB('sparring_stage', [37.5, 0.06, 35.5], -12, 0.85, 0);
  addProximityLabel('坊市之争擂台', [37.5, 4.8, 35.5], 11.5);

  spawnGLB('wall_city_segment', [44.0, 0, 6.5], -8, 1.05, 2.0);
  spawnGLB('wall_city_segment', [52.0, 0, 5.5], -8, 1.05, 2.0);

  [
    ['stall_market_red', [22.0, 0.08, 22.8], -16],
    ['stall_market_blue', [31.2, 0.08, 20.6], -12],
    ['stall_market_ochre', [39.0, 0.08, 19.6], -15],
    ['stall_market_red', [34.5, 0.08, 29.2], 165],
    ['stall_market_blue', [24.0, 0.08, 30.8], 162],
  ].forEach(([m, p, r]) => {
    spawnGLB(m, p, r, 1.0, 1.4);
    addLanternLight(new THREE.Vector3(p[0], p[1] + 1.8, p[2]), 0x52e0f5, 0.9, 5.5);
  });

  // === 6. 石灯笼、桃花树、苍松、竹林、太湖石 ===
  [
    [-21, 0.08, 16.2], [-11, 0.08, 12.8], [0.5, 0.08, 10.6], [0.2, 0.12, -2.5],
    [-9.5, 0.56, -22.5], [-20, 0.56, -22], [19.5, 0.08, 25], [36, 0.08, 24.5],
  ].forEach((lp) => {
    spawnGLB('lantern_stone', lp, 0, 1.02, 0.5);
    addLanternLight(new THREE.Vector3(lp[0], lp[1] + 1.5, lp[2]), 0xffad46, 1.7, 8.5);
  });

  [
    [[-31.5, 0.08, 29], 1.15, 22], [[-4, 0.08, 14], 1.05, -18],
    [[-11.5, 0.56, -15.5], 1.25, 40], [[-22.5, 0.56, -24], 1.15, -35],
    [[6.5, 0.56, -22], 1.2, 12], [[41.5, 0.08, 30], 1.05, 80],
  ].forEach(([p, s, r]) => spawnGLB('tree_peach', p, r, s, 0.8));

  [
    [[-32, 0.08, 18], 1.25, 10], [[-25.5, 0.08, 6], 1.35, 55],
    [[9, 0.16, -12], 1.4, -20], [[28, 0.16, -9], 1.35, 32],
    [[-26, 0.56, -38], 1.5, 70], [[11, 0.56, -36], 1.45, -12],
    [[54, 0.08, 18], 1.3, 45], [[18, 0.08, 36], 1.28, -48],
  ].forEach(([p, s, r]) => spawnGLB('tree_pine', p, r, s, 0.9));

  [
    [[-30, 0.08, 25], 1.05, 0], [[-19, 0.08, 19.5], 0.9, 45],
    [[-23, 0.56, -33.5], 1.2, 18], [[7, 0.56, -28], 1.15, -24], [[1, 0.08, 26], 1.0, 82],
  ].forEach(([p, s, r]) => spawnGLB('bamboo_grove', p, r, s, 0.9));

  [
    [[-10, 0.52, -18.5], 1.15, 22], [[2.8, 0.52, -17.5], 1.05, -40],
    [[10, 0.16, -6.5], 0.95, 15], [[-29, 0.08, 14], 1.1, 60],
  ].forEach(([p, s, r]) => spawnGLB('rock_taihu', p, r, s, 1.1));

  // === 7. NPCs ===
  [
    ['char_chuner', [-22.8, 0.08, 26.8], 145, '春儿', '「三少爷，粥还热着，您刚醒快趁热喝些。」'],
    ['char_elder', [14.5, 0.45, -0.6], 40, '演武执事', '「觉魂仪式将启，依次上前触碰觉魂碑！」'],
    ['char_elder', [-11.0, 0.10, 14.0], -25, '卓家管事', '「内院重地，非核心弟子不可擅闯。」'],
    ['char_merchant', [23.2, 0.10, 24.2], 18, '摊主', '「上好元晶碎石与伤药，刚从城郊带回！」'],
    ['char_merchant', [32.0, 0.10, 22.0], -22, '商贩', '「万宝阁今日收灵草，价格公道。」'],
    ['char_merchant', [43.5, 0.10, 28.0], -55, '仓木大师', '「年轻人，眼光不错，可要看看老夫在万宝阁的藏品？」'],
  ].forEach(([model, pos, yaw, name, line]) => {
    const n = spawnGLB(model, pos, yaw, 1.0, 0.6);
    if (n) npcList.push({ node: n, baseY: pos[1], phase: Math.random() * 6 });
    addProximityLabel(name, [pos[0], pos[1] + 2.35, pos[2]], 8.5);
    interactSpots.push({
      id: name, pos: new THREE.Vector3(...pos), radius: 3.1,
      label: `[E] 对话：${name}`, message: `${name}：${line}`,
    });
  });
}

// ---------------------------------------------------------------------------
// Player Controller (WASD + Shift Sprint + Click-to-Move + Smooth Follow)
// ---------------------------------------------------------------------------
const playerRoot = new THREE.Group();
let playerModel = null;
playerRoot.position.set(-16.0, 0.12, 13.5);
scene.add(playerRoot);

const clickRing = new THREE.Mesh(
  new THREE.RingGeometry(0.28, 0.46, 20),
  new THREE.MeshBasicMaterial({ color: 0xf4d684, side: THREE.DoubleSide, transparent: true, opacity: 0.0 }),
);
clickRing.rotation.x = -Math.PI / 2;
clickRing.position.y = 0.18;
scene.add(clickRing);

let moveTarget = null;
const keys = new Set();
let animPhase = 0;
let toastTimer = 0;
let activeInteract = null;
const camLookTarget = playerRoot.position.clone();

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  toastTimer = 4.2;
}

function getZoneName(p) {
  if (p.x < -19 && p.z > 16) return '破旧阁楼';
  if (p.z < -11) return '卓家内院 · 凝香阁';
  if (p.x > 6 && p.z < 10) return '卓家演武场';
  if (p.x > 16 && p.z >= 10) return '藤甲城商业街';
  return '卓家外院';
}

function getGroundY(x, z) {
  if (z < -12.5 && x < 8) return 0.56;
  if (x > 5 && x < 31 && z > -14 && z < 10) return 0.44;
  return 0.12;
}

function isBlocked(x, z) {
  if (x < -40 || x > 58 || z < -42 || z > 42) return true;
  for (const c of colliders) {
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < (c.r + 0.42) * (c.r + 0.42)) return true;
  }
  return false;
}

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(groundPickables, false);
  if (hits.length > 0) {
    moveTarget = hits[0].point.clone();
    clickRing.position.set(moveTarget.x, getGroundY(moveTarget.x, moveTarget.z) + 0.08, moveTarget.z);
    clickRing.material.opacity = 0.85;
  }
});

window.addEventListener('wheel', (e) => {
  orthoHeight = THREE.MathUtils.clamp(orthoHeight + Math.sign(e.deltaY) * 1.4, MIN_ORTHO, MAX_ORTHO);
  updateCameraProjection();
}, { passive: true });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'w' || k === 'a' || k === 's' || k === 'd' || k.startsWith('arrow')) moveTarget = null;
  if (k === 'n') setTimeOfDay(timeMode + 1);
  if (k === 'm') worldModal.classList.toggle('hidden');
  if (e.key === 'F12') { e.preventDefault(); devPanel.classList.toggle('hidden'); }
  if (k === 'e' && activeInteract) {
    showToast(activeInteract.message);
    if (activeInteract.onInteract) activeInteract.onInteract();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraProjection();
});

timeBtnEl.addEventListener('click', () => setTimeOfDay(timeMode + 1));
document.getElementById('world-close').addEventListener('click', () => worldModal.classList.add('hidden'));
document.querySelectorAll('.slot').forEach((btn) => {
  btn.addEventListener('click', () => {
    const slot = btn.dataset.slot;
    if (slot === 'M') worldModal.classList.toggle('hidden');
    else showToast(`已准备 [${btn.querySelector('span').textContent}] — 战斗与功法系统将在 V6.6 接入`);
  });
});

const JUMPS = {
  loft: [-25.8, 0.14, 22.8],
  outer: [-16.0, 0.12, 13.5],
  arena: [17.5, 0.44, 1.0],
  inner: [-7.0, 0.56, -21.0],
  market: [33.5, 0.12, 23.5],
};
document.querySelectorAll('.dev-jumps button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = JUMPS[btn.dataset.jump];
    if (p) {
      playerRoot.position.set(p[0], p[1], p[2]);
      moveTarget = null;
    }
  });
});

// Load Macro World Hierarchy JSON into [M] modal
fetch('./assets/world_hierarchy.json')
  .then((r) => r.json())
  .then((data) => {
    worldTreeEl.innerHTML = (data.nodes || []).map((n) => {
      const playable = n.status === 'playable';
      return `<div class="w-node ${playable ? 'playable' : ''}">
        <div class="w-top"><span>${n.level}</span><span class="w-badge">${playable ? '已解锁探索' : '未解锁'}</span></div>
        <div class="w-name">${n.name}</div>
        <div class="w-note">${n.note || ''}</div>
      </div>`;
    }).join('');
  })
  .catch(() => {});

// ---------------------------------------------------------------------------
// Minimap Drawing
// ---------------------------------------------------------------------------
const MINIMAP_MARKS = [
  [-26, 22.5, '#d4af6a', 4.5],   // 破旧阁楼
  [17.5, -3.5, '#3ef2dc', 5.0],  // 觉魂碑
  [-16, -29, '#52c4a0', 5.5],    // 凝香阁
  [-4, -18.5, '#38a6c4', 7.0],   // 莲池
  [47.5, 25.5, '#ebb23e', 5.5],  // 万宝阁
  [12.5, 18.5, '#d16247', 4.0],  // 卓家府门
];

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const rad = w * 0.48;
  minimapCtx.clearRect(0, 0, w, h);
  minimapCtx.fillStyle = '#121a18';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, rad, 0, Math.PI * 2);
  minimapCtx.fill();

  const px = playerRoot.position.x;
  const pz = playerRoot.position.z;
  const scale = 1.65;
  for (const [mx, mz, col, r] of MINIMAP_MARKS) {
    const dx = (mx - px) * scale;
    const dz = (mz - pz) * scale;
    if (Math.hypot(dx, dz) < rad - 7) {
      minimapCtx.fillStyle = col;
      minimapCtx.beginPath();
      minimapCtx.arc(cx + dx, cy + dz, r, 0, Math.PI * 2);
      minimapCtx.fill();
    }
  }
  // North indicator
  minimapCtx.fillStyle = '#f26a52';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy - rad + 5, 3, 0, Math.PI * 2);
  minimapCtx.fill();
  // Player center
  minimapCtx.fillStyle = '#fff5d6';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  minimapCtx.fill();
  minimapCtx.fillStyle = '#2d8ee8';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  minimapCtx.fill();
}

// ---------------------------------------------------------------------------
// Main Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();
let fpsAcc = 0;
let fpsFrames = 0;
let fpsVal = 60;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (waterUniforms) waterUniforms.uTime.value = elapsed;

  // Player movement aligned to 45° isometric camera basis
  let ix = 0;
  let iz = 0;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;
  if (keys.has('w') || keys.has('arrowup')) iz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iz += 1;

  let vx = 0;
  let vz = 0;
  const sprinting = keys.has('shift');
  const speed = sprinting ? 9.2 : 5.8;

  if (ix !== 0 || iz !== 0) {
    const right = new THREE.Vector3(Math.cos(CAM_YAW), 0, -Math.sin(CAM_YAW));
    const fwd = new THREE.Vector3(-Math.sin(CAM_YAW), 0, -Math.cos(CAM_YAW));
    const dir = right.multiplyScalar(ix).addScaledVector(fwd, -iz).normalize();
    vx = dir.x * speed;
    vz = dir.z * speed;
  } else if (moveTarget) {
    const dx = moveTarget.x - playerRoot.position.x;
    const dz = moveTarget.z - playerRoot.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.35) {
      vx = (dx / dist) * speed;
      vz = (dz / dist) * speed;
    } else {
      moveTarget = null;
    }
  }

  if (vx !== 0 || vz !== 0) {
    const nx = playerRoot.position.x + vx * dt;
    const nz = playerRoot.position.z + vz * dt;
    if (!isBlocked(nx, nz)) {
      playerRoot.position.x = nx;
      playerRoot.position.z = nz;
    } else if (!isBlocked(nx, playerRoot.position.z)) {
      playerRoot.position.x = nx;
    } else if (!isBlocked(playerRoot.position.x, nz)) {
      playerRoot.position.z = nz;
    } else {
      moveTarget = null;
    }
    const targetY = getGroundY(playerRoot.position.x, playerRoot.position.z);
    playerRoot.position.y = THREE.MathUtils.lerp(playerRoot.position.y, targetY, 0.25);
    if (playerModel) {
      const targetRot = Math.atan2(vx, vz);
      let diff = targetRot - playerModel.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerModel.rotation.y += diff * Math.min(1, dt * 12);
      animPhase += dt * (sprinting ? 12.5 : 8.8);
      playerModel.position.y = Math.abs(Math.sin(animPhase)) * (sprinting ? 0.11 : 0.065);
      playerModel.rotation.z = Math.sin(animPhase) * 0.045;
    }
  } else if (playerModel) {
    animPhase += dt * 2.4;
    playerModel.position.y = Math.sin(animPhase) * 0.018;
    playerModel.rotation.z *= 0.85;
  }

  if (clickRing.material.opacity > 0.01) clickRing.material.opacity *= 0.94;

  // Smooth camera follow
  camLookTarget.lerp(playerRoot.position, Math.min(1, dt * 7.5));
  camera.position.copy(camLookTarget).add(camOffset);
  camera.lookAt(camLookTarget.x, camLookTarget.y + 1.1, camLookTarget.z);

  // NPC idle breathing
  for (const n of npcList) {
    n.node.position.y = n.baseY + Math.sin(elapsed * 2.2 + n.phase) * 0.025;
  }

  // Particles
  for (const pt of particles) {
    if (pt.type === 'qi') {
      pt.mesh.position.y += pt.speed * dt;
      pt.mesh.position.x += Math.sin(elapsed * 1.6 + pt.phase) * 0.006;
      if (pt.mesh.position.y > 6.8) pt.mesh.position.y = 0.9;
    } else {
      pt.mesh.position.x += pt.speed * 0.45 * dt;
      pt.mesh.position.y -= pt.speed * 0.35 * dt;
      pt.mesh.rotation.z += dt * 1.4;
      if (pt.mesh.position.y < 0.25) {
        pt.mesh.position.y = 6.5;
        pt.mesh.position.x = -32 + Math.random() * 72;
      }
    }
  }

  // Roof fade & building occlusion fade
  const px = playerRoot.position.x;
  const pz = playerRoot.position.z;
  for (const fr of fadeRoofs) {
    const inside = Math.abs(px - fr.cx) < fr.hx && Math.abs(pz - fr.cz) < fr.hz;
    const target = inside ? 0.12 : 1.0;
    fr.alpha = THREE.MathUtils.lerp(fr.alpha, target, Math.min(1, dt * 7));
    for (const m of fr.mats) {
      m.transparent = fr.alpha < 0.98;
      m.opacity = fr.alpha;
    }
  }
  for (const ob of occluderBuildings) {
    const behind = px < ob.cx + 2.4 && pz < ob.cz + 2.4 && Math.hypot(px - ob.cx, pz - ob.cz) < ob.r + 3.8;
    const target = behind ? 0.34 : 1.0;
    ob.alpha = THREE.MathUtils.lerp(ob.alpha, target, Math.min(1, dt * 7));
    for (const m of ob.mats) {
      m.transparent = ob.alpha < 0.98;
      m.opacity = ob.alpha;
    }
  }

  // Proximity-only labels projected to screen space
  const hw = window.innerWidth * 0.5;
  const hh = window.innerHeight * 0.5;
  for (const pl of proximityLabels) {
    const d = playerRoot.position.distanceTo(pl.pos);
    const a = THREE.MathUtils.clamp(1.0 - (d - pl.radius * 0.45) / (pl.radius * 0.55), 0, 1);
    pl.el.style.opacity = a.toFixed(2);
    if (a > 0.02) {
      projVec.copy(pl.pos).project(camera);
      pl.el.style.left = `${(projVec.x * hw + hw).toFixed(1)}px`;
      pl.el.style.top = `${(-projVec.y * hh + hh).toFixed(1)}px`;
    }
  }

  // Contextual [E] interact prompt
  let best = null;
  let bestD = 999;
  for (const sp of interactSpots) {
    const d = playerRoot.position.distanceTo(sp.pos);
    if (d < sp.radius && d < bestD) { bestD = d; best = sp; }
  }
  activeInteract = best;
  if (best) {
    interactPromptEl.textContent = best.label;
    interactPromptEl.classList.remove('hidden');
  } else {
    interactPromptEl.classList.add('hidden');
  }

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.classList.add('hidden');
  }

  zoneNameEl.textContent = getZoneName(playerRoot.position);
  drawMinimap();

  // FPS & Dev telemetry
  fpsAcc += dt;
  fpsFrames += 1;
  if (fpsAcc >= 0.5) {
    fpsVal = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0;
    fpsFrames = 0;
    if (!devPanel.classList.contains('hidden')) {
      devStatsEl.textContent =
        `FPS: ${fpsVal} | Calls: ${renderer.info.render.calls}\n` +
        `Tris: ${renderer.info.render.triangles}\n` +
        `Pos: (${px.toFixed(1)}, ${playerRoot.position.y.toFixed(1)}, ${pz.toFixed(1)})\n` +
        `OrthoSize: ${orthoHeight.toFixed(1)}m | Zone: ${getZoneName(playerRoot.position)}`;
    }
  }

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Boot: Load all 27 GLBs then reveal the world
// ---------------------------------------------------------------------------
async function boot() {
  buildTerrainAndPaths();
  buildWaterPond();
  buildInstancedGrass();
  buildParticles();

  let loaded = 0;
  await Promise.all(MODEL_NAMES.map((name) => new Promise((resolve) => {
    loader.load(
      `./assets/models/${name}.glb`,
      (gltf) => {
        modelTemplates.set(name, gltf.scene);
        loaded += 1;
        loadingStatus.textContent = `正在加载模块化古建与 PBR 材质 (${loaded} / ${MODEL_NAMES.length})...`;
        loadingFill.style.width = `${Math.round((loaded / MODEL_NAMES.length) * 100)}%`;
        resolve();
      },
      undefined,
      (err) => {
        console.warn(`GLB load failed: ${name}`, err);
        loaded += 1;
        resolve();
      },
    );
  })));

  populateWorld();
  const pTmpl = modelTemplates.get('char_zhuowen');
  if (pTmpl) {
    playerModel = pTmpl.clone(true);
    playerModel.scale.setScalar(1.02);
    playerModel.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    playerRoot.add(playerModel);
  }

  setTimeOfDay(0);
  loadingVeil.classList.add('fade-out');
  setTimeout(() => loadingVeil.remove(), 500);
  animate();
}

boot();
