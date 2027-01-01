import * as THREE from 'three';
import {
  spawnHandpaintedCharacter,
  updateHandpaintedCharacters,
  setHandpaintedCharTimeOfDay,
  getHandpaintedCharStats,
} from './handpainted_characters.js';
import { initMapOverview, TOWN_LANDMARKS } from './map_overview.js';
import {
  FOREST_LANDMARKS,
  FOREST_MAP_CALIB,
  applyForestAtmosphere,
  FOREST_SPAWN,
  getForestZoneName,
  buildForestTerrain,
  populateAnnihilationForest,
} from './scene_annihilation_forest.js';
import {
  TOWER_LANDMARKS,
  TOWER_MAP_CALIB,
  applyTowerAtmosphere,
  TOWER_SPAWN,
  getTowerZoneName,
  buildTowerTerrain,
  populateYuanqiTower,
} from './scene_yuanqi_tower.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import * as SkeletonUtils from './utils/SkeletonUtils.js';
import {
  applyPolishedBuildingMaterials,
  dressBuilding,
  dressLoftInterior,
  dressSlice,
  buildDenseGrass,
} from './scene_polish.js';
import {
  loadHandpaintedManifest,
  getHandpaintedTexture,
  spawnHandpaintedSprite,
  spawnGroundDecal,
  setHandpaintedTimeOfDay,
  getHandpaintedStats,
} from './handpainted_sprites.js';

const urlParams = new URLSearchParams(window.location.search);
const ART_MODE = urlParams.get('art') === 'classic' ? 'classic' : 'handpainted';
const IS_HANDPAINTED = ART_MODE === 'handpainted';
const _sceneParam = urlParams.get('scene');
const CURRENT_SCENE = _sceneParam === 'annihilation-forest'
  ? 'annihilation-forest'
  : _sceneParam === 'yuanqi-tower'
    ? 'yuanqi-tower'
    : 'tengjia';
const IS_FOREST = CURRENT_SCENE === 'annihilation-forest';
const IS_TOWER = CURRENT_SCENE === 'yuanqi-tower';
const IS_EXT_SCENE = IS_FOREST || IS_TOWER;

function travelToScene(targetScene) {
  const next = new URLSearchParams();
  if (targetScene === 'annihilation-forest') next.set('scene', 'annihilation-forest');
  else if (targetScene === 'yuanqi-tower') next.set('scene', 'yuanqi-tower');
  if (!IS_HANDPAINTED) next.set('art', 'classic');
  const qs = next.toString();
  window.location.href = window.location.pathname + (qs ? '?' + qs : '');
}

(() => {

})();
let loftExteriorSprite = null;
let jadeCauldronMesh = null;

const MODEL_NAMES = [
  'loft_shabby', 'house_common', 'hall_inner_blue', 'pavilion_ningxiang_jade',
  'pagoda_wanbao', 'shop_twostory', 'archway_clan', 'gatehouse_city',
  'wall_city_segment', 'courtyard_wall', 'juexhun_stele', 'jade_cauldron',
  'bridge_stone_arch', 'sparring_stage', 'stall_market_red', 'stall_market_blue',
  'stall_market_ochre', 'lantern_stone', 'brazier_bronze', 'tree_pine',
  'tree_peach', 'bamboo_grove', 'shrub_bush', 'rock_taihu',
  'prop_cart', 'prop_clutter',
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
const worldTreeEl = document.getElementById('world-tree');
const devPanel = document.getElementById('dev-panel');
const devStatsEl = document.getElementById('dev-stats');

// ---------------------------------------------------------------------------
// WebGL2 Renderer, Scene & True 2.5D Orthographic Camera (45° pitch, 45° yaw)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb0a8);
scene.fog = new THREE.FogExp2(0x9fb0a8, 0.0040);

let orthoHeight = 20.5; // Section 05: ~20-22m close exploration view, 12m..35m zoom
const MIN_ORTHO = 12.0;
const MAX_ORTHO = 35.0;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 240);
const CAM_YAW = THREE.MathUtils.degToRad(45);
const CAM_PITCH = THREE.MathUtils.degToRad(42);
const CAM_DIST = 66;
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
// Lighting System (Day / Dusk / Night)
// ---------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xc2d4e2, 0x454f3c, 0.76);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe2ba, 1.62);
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
sunLight.shadow.bias = -0.0002;
sunLight.shadow.normalBias = 0.08;
scene.add(sunLight);

const lanternLights = [];
let loftFillLight = null;
function addLanternLight(pos, colorHex, intensity, distance) {
  const pl = new THREE.PointLight(colorHex, intensity, distance, 1.7);
  pl.position.copy(pos);
  scene.add(pl);
  lanternLights.push({ light: pl, base: intensity });
  return pl;
}

let timeMode = 0;
const TIME_LABELS = ['午时 · 晴岚 [N]', '酉时 · 暮霞 [N]', '子时 · 月照 [N]'];
function setTimeOfDay(mode) {
  timeMode = ((mode % 3) + 3) % 3;
  timeBtnEl.textContent = TIME_LABELS[timeMode];
  if (timeMode === 0) {
    scene.background.setHex(0x9fb0a8);
    scene.fog.color.setHex(0x9fb0a8);
    scene.fog.density = 0.0038;
    sunLight.color.setHex(0xffe2ba);
    sunLight.intensity = 1.62;
    sunLight.position.set(42, 62, 34);
    hemiLight.color.setHex(0xc2d4e2);
    hemiLight.groundColor.setHex(0x46513c);
    hemiLight.intensity = 0.76;
    renderer.toneMappingExposure = 1.0;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 0.65; });
  } else if (timeMode === 1) {
    scene.background.setHex(0x8a5e44);
    scene.fog.color.setHex(0x8a5e44);
    scene.fog.density = 0.0056;
    sunLight.color.setHex(0xff964a);
    sunLight.intensity = 1.35;
    sunLight.position.set(60, 26, 20);
    hemiLight.color.setHex(0xd48e66);
    hemiLight.groundColor.setHex(0x3a2b24);
    hemiLight.intensity = 0.46;
    renderer.toneMappingExposure = 0.90;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 1.65; });
  } else {
    scene.background.setHex(0x0c1320);
    scene.fog.color.setHex(0x0c1320);
    scene.fog.density = 0.0074;
    sunLight.color.setHex(0x6488d8);
    sunLight.intensity = 0.62;
    sunLight.position.set(-34, 58, 38);
    hemiLight.color.setHex(0x3a5278);
    hemiLight.groundColor.setHex(0x1a2230);
    hemiLight.intensity = 0.46;
    renderer.toneMappingExposure = 1.08;
    lanternLights.forEach((l) => { l.light.intensity = l.base * 3.2; });
  }
  if (IS_FOREST) {
    applyForestAtmosphere(scene, timeMode);
    sunLight.intensity *= 0.92;
    hemiLight.intensity *= 0.95;
  } else if (IS_TOWER) {
    applyTowerAtmosphere(scene, timeMode);
    sunLight.intensity *= 0.96;
    hemiLight.intensity *= 0.96;
  }
  if (IS_HANDPAINTED) setHandpaintedTimeOfDay(timeMode);
}

// ---------------------------------------------------------------------------
// Continuous 3D Sculpted Terrain Mesh + Seamless 4-Layer Splatmap PBR Shader
// ---------------------------------------------------------------------------
const texLoader = new THREE.TextureLoader();
const groundPickables = [];
const colliders = [];

function loadRepeatTex(path, rx, ry, isColor = true) {
  const t = texLoader.load(path);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function getTerrainHeight(x, z) {
  if (IS_EXT_SCENE) return 0;
  // Smooth terraced elevation + recessed lotus pond + outer valley hills
  let h = 0.0;
  // Gentle organic meadow undulation outside paved courtyards
  const undul = (Math.sin(x * 0.09) * Math.cos(z * 0.08) + Math.sin((x + z) * 0.05)) * 0.12;
  // Smooth step helper
  const sstep = (e0, e1, v) => {
    const t = THREE.MathUtils.clamp((v - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  // Inner Zhuo Courtyard raised terrace (wider ramp avoids shadow crease bands)
  const innerMask = sstep(-34, -25, x) * (1 - sstep(4, 12, x)) * sstep(-46, -38, z) * (1 - sstep(-16, -9, z));
  // Martial Arena slight terrace
  const arenaMask = sstep(0, 8, x) * (1 - sstep(26, 34, x)) * sstep(-17, -10, z) * (1 - sstep(6, 13, z));
  // Outer hills far away beyond playable quarter
  const hillN = sstep(-38, -56, z) * 6.5;
  const hillW = sstep(-36, -56, x) * 4.5;
  const hillE = sstep(56, 76, x) * 4.2;
  // Pond depression (-4, -18.5)
  const pdx = (x + 4.0) / 8.2;
  const pdz = (z + 18.5) / 5.4;
  const pondDip = (1 - sstep(0.65, 1.05, Math.hypot(pdx, pdz))) * 0.72;

  h = undul * (1 - Math.max(innerMask, arenaMask)) + innerMask * 0.36 + arenaMask * 0.24 + hillN + hillW + hillE - pondDip;
  return h;
}

const LOFT_POSE = { x: -26, z: 22.5, yaw: THREE.MathUtils.degToRad(24), scale: 1.05 };
function loftLocalXZ(x, z) {
  const dx = (x - LOFT_POSE.x) / LOFT_POSE.scale;
  const dz = (z - LOFT_POSE.z) / LOFT_POSE.scale;
  const c = Math.cos(LOFT_POSE.yaw);
  const s = Math.sin(LOFT_POSE.yaw);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
function playerStandHeight(x, z) {
  const ground = getTerrainHeight(x, z);
  const local = loftLocalXZ(x, z);
  if (Math.abs(local.x) < 3.45 && Math.abs(local.z) < 2.82) {
    return ground + 0.63;
  }
  return ground;
}

function buildContinuousTerrain() {
  const width = 140;
  const depth = 120;
  const geo = new THREE.PlaneGeometry(width, depth, 112, 96);
  geo.rotateX(-Math.PI / 2);
  // Shift plane so X spans [-60..80], Z spans [-60..60] matching splatmap bounds
  geo.translate(10, 0, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, getTerrainHeight(vx, vz));
  }
  geo.computeVertexNormals();

  const splatTex = texLoader.load('./assets/textures/terrain_splatmap.png');
  splatTex.wrapS = THREE.ClampToEdgeWrapping;
  splatTex.wrapT = THREE.ClampToEdgeWrapping;

  const grassTex = IS_HANDPAINTED
    ? getHandpaintedTexture('ground_grass', true)
    : loadRepeatTex('./assets/textures/ground_grass_albedo.png', 1, 1, true);
  const dirtTex = IS_HANDPAINTED
    ? getHandpaintedTexture('ground_packed_dirt', true)
    : loadRepeatTex('./assets/textures/ground_dirt_albedo.png', 1, 1, true);
  const flagTex = IS_HANDPAINTED
    ? getHandpaintedTexture('ground_flagstone', true)
    : loadRepeatTex('./assets/textures/ground_flagstone_albedo.png', 1, 1, true);
  const plazaTex = IS_HANDPAINTED
    ? getHandpaintedTexture('ground_flagstone', true)
    : loadRepeatTex('./assets/textures/ground_plaza_carved_albedo.png', 1, 1, true);
  grassTex.wrapS = THREE.RepeatWrapping;
  dirtTex.wrapS = THREE.RepeatWrapping;
  flagTex.wrapS = THREE.RepeatWrapping;
  plazaTex.wrapS = THREE.RepeatWrapping;
  const flagNrm = loadRepeatTex('./assets/textures/ground_flagstone_normal.png', 1, 1, false);

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: IS_HANDPAINTED ? 0.94 : 0.90,
    metalness: 0.0,
    normalMap: flagNrm,
    normalScale: IS_HANDPAINTED ? new THREE.Vector2(0.16, 0.16) : new THREE.Vector2(0.55, 0.55),
    depthWrite: !IS_HANDPAINTED,
  });

  terrainMat.customProgramCacheKey = () => 'v7-polish-splat-v2';
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSplat = { value: splatTex };
    shader.uniforms.uGrass = { value: grassTex };
    shader.uniforms.uDirt = { value: dirtTex };
    shader.uniforms.uFlag = { value: flagTex };
    shader.uniforms.uPlaza = { value: plazaTex };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vSplatUv;\nvarying vec3 vWPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSplatUv = uv;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform sampler2D uSplat;
        uniform sampler2D uGrass;
        uniform sampler2D uDirt;
        uniform sampler2D uFlag;
        uniform sampler2D uPlaza;
        varying vec2 vSplatUv;
        varying vec3 vWPos;
      `)
      .replace('#include <map_fragment>', `
        vec3 sp = texture2D(uSplat, vSplatUv).rgb;
        vec2 warp = vec2(
          sin(vWPos.x * 0.073 + vWPos.z * 0.051) * 0.42 + sin(vWPos.z * 0.19) * 0.18,
          cos(vWPos.z * 0.067 - vWPos.x * 0.044) * 0.38 + cos(vWPos.x * 0.17) * 0.16
        );
        vec2 xz = vWPos.xz + warp;
        vec3 cGrass = texture2D(uGrass, xz * 0.078).rgb * vec3(0.86, 0.92, 0.74);
        vec3 cDirt  = texture2D(uDirt,  xz * 0.084).rgb * vec3(0.96, 0.88, 0.74);
        vec3 cFlag  = texture2D(uFlag,  xz * 0.096).rgb * vec3(0.98, 0.95, 0.88);
        vec3 cPlaza = texture2D(uPlaza, xz * 0.092).rgb * vec3(1.00, 0.96, 0.86);

        vec2 rotUv = mat2(0.80, -0.60, 0.60, 0.80) * xz;
        vec3 cGrass2 = texture2D(uGrass, rotUv * 0.051 + vec2(0.37, 0.19)).rgb * vec3(0.86, 0.92, 0.74);
        vec3 cDirt2  = texture2D(uDirt,  rotUv * 0.057 + vec2(0.21, 0.44)).rgb * vec3(0.96, 0.88, 0.74);
        vec3 cFlag2  = texture2D(uFlag,  rotUv * 0.063 + vec2(0.13, 0.28)).rgb * vec3(0.98, 0.95, 0.88);
        vec3 cPlaza2 = texture2D(uPlaza, rotUv * 0.059 + vec2(0.41, 0.08)).rgb * vec3(1.00, 0.96, 0.86);
        float blend = 0.5 + 0.5 * sin(vWPos.x * 0.041 + vWPos.z * 0.033);
        cGrass = mix(cGrass, cGrass2, 0.38 + blend * 0.16);
        cDirt  = mix(cDirt,  cDirt2,  0.34 + blend * 0.14);
        cFlag  = mix(cFlag,  cFlag2,  0.28 + blend * 0.10);
        cPlaza = mix(cPlaza, cPlaza2, 0.26 + blend * 0.10);
        float stoneWear = 0.5 + 0.5 * sin(vWPos.x * 0.19 + 1.3) * cos(vWPos.z * 0.16);
        cFlag = mix(cFlag, cDirt, 0.08 + stoneWear * 0.10);
        cPlaza = mix(cPlaza, cDirt, 0.10 + stoneWear * 0.10);

        float edgeN = 0.5 + 0.5 * sin(vWPos.x * 0.27 + vWPos.z * 0.19);
        sp.r = clamp(sp.r + (edgeN - 0.5) * 0.10, 0.0, 1.0);
        sp.g = clamp(sp.g + (edgeN - 0.5) * 0.08, 0.0, 1.0);
        sp.b = clamp(sp.b + (0.5 - edgeN) * 0.07, 0.0, 1.0);

        float macro = 0.86 + 0.18 * sin(vWPos.x * 0.037 + 0.6) * cos(vWPos.z * 0.031);
        float wear = 0.90 + 0.12 * sin(vWPos.x * 0.07 + 1.7) * cos(vWPos.z * 0.055);
        vec3 col = mix(cGrass, cDirt, clamp(sp.r * 1.12, 0.0, 1.0));
        col = mix(col, cPlaza, clamp(sp.b * 1.12, 0.0, 1.0));
        col = mix(col, cFlag, clamp(sp.g * 1.16, 0.0, 1.0));
        float slopeTint = smoothstep(1.2, 4.5, vWPos.y);
        col = mix(col, vec3(0.36, 0.37, 0.33), slopeTint * 0.65);
        diffuseColor.rgb *= col * macro * wear;
      `);
  };

  const mesh = new THREE.Mesh(geo, terrainMat);
  mesh.receiveShadow = true;
  if (IS_HANDPAINTED) mesh.renderOrder = -100;
  scene.add(mesh);
  groundPickables.push(mesh);
}

let waterUniforms = null;
function buildWaterPond() {
  waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float dist = length((vUv - 0.5) * vec2(1.85, 1.9));
        float edge = 1.0 - smoothstep(0.72, 0.96, dist);
        if (edge < 0.02) discard;
        float r1 = sin(vUv.x * 36.0 + vUv.y * 14.0 - uTime * 1.5);
        float r2 = sin(vUv.x * 20.0 - vUv.y * 28.0 + uTime * 1.1) * 0.55;
        float r3 = sin((vUv.x * 0.7 + vUv.y * 1.3) * 48.0 - uTime * 2.1) * 0.35;
        float ripple = clamp((r1 + r2 + r3) * 0.28 + 0.5, 0.0, 1.0);
        vec3 deep = vec3(0.05, 0.24, 0.33);
        vec3 shallow = vec3(0.14, 0.48, 0.52);
        vec3 col = mix(deep, shallow, ripple * 0.65 + 0.22 + (1.0 - edge) * 0.25);
        float streak = smoothstep(0.72, 0.94, ripple) * smoothstep(0.35, 0.85, edge);
        col += vec3(0.18, 0.28, 0.28) * streak * 0.65;
        gl_FragColor = vec4(col, edge * 0.92);
      }
    `,
  });
  if (IS_HANDPAINTED) waterMat.depthWrite = false;
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(16.8, 11.2), waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.rotation.z = THREE.MathUtils.degToRad(-8);
  pond.position.set(-4.0, 0.30, -18.5);
  if (IS_HANDPAINTED) pond.renderOrder = -50;
  scene.add(pond);

  const padGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.04, 14);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x265d2e, roughness: 0.72 });
  const lotusGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xeb7896, roughness: 0.65 });
  [
    [-8.0, -17.2, true], [-6.9, -19.6, true], [-0.4, -16.8, false],
    [0.9, -19.5, true], [-6.2, -20.8, false], [-0.9, -20.6, false],
  ].forEach(([lx, lz, hasFlower]) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lx, 0.32, lz);
    scene.add(pad);
    if (hasFlower) {
      const fl = new THREE.Mesh(lotusGeo, lotusMat);
      fl.position.set(lx, 0.43, lz);
      scene.add(fl);
    }
  });
}

function isPavedOrWater(x, z) {
  // Keep grass out of the lotus pond and the densest building footprints.
  if (x > -12 && x < 4 && z > -24 && z < -13) return true;
  if (x > -29 && x < -22 && z > 18 && z < 27) return true;
  return false;
}

function buildInstancedGrass() {
  if (!IS_HANDPAINTED) {
    buildDenseGrass(scene, getTerrainHeight, isPavedOrWater);
    return;
  }
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    const x = -34 + rand() * 84;
    const z = -34 + rand() * 68;
    if (isPavedOrWater(x, z)) continue;
    if (x > 16 && x < 44 && z > 20 && z < 29) continue;
    const y = getTerrainHeight(x, z);
    spawnHandpaintedSprite(scene, camera, {
      id: 'veg_grass_tuft',
      x,
      y,
      z,
      worldWidth: 1.05 + rand() * 0.55,
      flipX: rand() > 0.5,
      noShadow: true,
    });
  }
}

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
// GLB Assets, Rigged AnimationMixers & World Assembly
// ---------------------------------------------------------------------------
const loader = new GLTFLoader();
const modelGltfs = new Map();
const fadeRoofs = [];
const occluderBuildings = [];
const proximityLabels = [];
const interactSpots = [];
const mixers = [];
const BUILDING_KINDS = new Set([
  'loft_shabby', 'house_common', 'hall_inner_blue', 'pavilion_ningxiang_jade',
  'pagoda_wanbao', 'shop_twostory', 'gatehouse_city', 'courtyard_wall',
]);
let loftInstance = null;

function addProximityLabel(text, worldPos, radius = 11.5) {
  const el = document.createElement('div');
  el.className = 'prox-label';
  el.textContent = text;
  el.style.opacity = '0';
  labelLayer.appendChild(el);
  proximityLabels.push({ el, pos: new THREE.Vector3(...worldPos), radius });
}

let clutterToggle = 0;
function resolveHandpaintedSpec(name, pos, yawDeg, scale) {
  const [x, , z] = pos;
  const hash = Math.abs(Math.round(x * 7 + z * 13));
  switch (name) {
    case 'house_common':
      if (Math.hypot(x + 13.5, z - 24.0) < 2.0) {
        return { id: 'building_medium_porch', worldWidth: 10.2 * scale, flipX: false, shadowScale: 0.78 };
      }
      return { id: 'building_small_house', worldWidth: 8.8 * scale, flipX: yawDeg < -45, shadowScale: 0.76 };
    case 'courtyard_wall':
      if (Math.hypot(x + 14.0, z + 3.5) < 2.0) {
        return { id: 'building_moon_gate', worldWidth: 8.2 * scale, flipX: false, shadowScale: 0.65 };
      }
      if (Math.hypot(x + 32.0, z - 26.0) < 2.0) {
        return { id: 'building_wall_corner', worldWidth: 6.8 * scale, flipX: false, shadowScale: 0.70 };
      }
      return { id: 'building_wall_straight', worldWidth: 7.6 * scale, flipX: Math.abs(yawDeg) < 45, shadowScale: 0.65 };
    case 'wall_city_segment':
      return { id: 'building_wall_straight', worldWidth: 9.8 * scale, flipX: false, shadowScale: 0.68 };
    case 'gatehouse_city':
      return { id: 'building_town_gate', worldWidth: 12.6 * scale, flipX: false, shadowScale: 0.80 };
    case 'archway_clan':
      return { id: 'building_clan_archway', worldWidth: 10.8 * scale, flipX: false, shadowScale: 0.70 };
    case 'hall_inner_blue':
      return { id: 'building_wolong_hall', worldWidth: 16.8 * scale, flipX: false, shadowScale: 0.82 };
    case 'pavilion_ningxiang_jade':
      return { id: 'building_ningxiang_loft', worldWidth: 13.8 * scale, flipX: false, shadowScale: 0.80 };
    case 'shop_twostory':
      return { id: 'building_street_shop', worldWidth: 10.8 * scale, flipX: yawDeg > 90, shadowScale: 0.78 };
    case 'pagoda_wanbao':
      return { id: 'building_wanbao_pagoda', worldWidth: 12.8 * scale, flipX: false, shadowScale: 0.80 };
    case 'juexhun_stele':
      return { id: 'landmark_juexhun_stele', worldWidth: 5.2 * scale, flipX: false, shadowScale: 0.74 };
    case 'sparring_stage':
      return { id: 'prop_arena_platform', worldWidth: 9.4 * scale, flipX: false, shadowScale: 0.86, depthBias: -0.6 };
    case 'stall_market_red':
    case 'stall_market_blue':
    case 'stall_market_ochre':
      return { id: 'prop_market_stall', worldWidth: 4.8 * scale, flipX: yawDeg > 90, shadowScale: 0.74 };
    case 'prop_cart':
      return { id: 'prop_firewood_stack', worldWidth: 2.5 * scale, flipX: yawDeg < 0, shadowScale: 0.70 };
    case 'brazier_bronze':
      return { id: 'prop_incense_cauldron', worldWidth: 2.25 * scale, flipX: false, shadowScale: 0.65 };
    case 'lantern_stone':
      return { id: 'prop_stone_lantern', worldWidth: 1.45 * scale, flipX: false, shadowScale: 0.60 };
    case 'prop_clutter': {
      clutterToggle += 1;
      const isJars = clutterToggle % 2 === 1;
      return {
        id: isJars ? 'prop_wine_jars' : 'prop_firewood_stack',
        worldWidth: (isJars ? 1.95 : 2.15) * scale,
        flipX: yawDeg < 0,
        shadowScale: 0.68,
      };
    }
    case 'tree_peach': {
      const useWillow = hash % 3 === 0;
      return { id: useWillow ? 'veg_willow_tree' : 'veg_peach_tree', worldWidth: (useWillow ? 7.6 : 7.4) * scale, flipX: yawDeg < 0, shadowScale: 0.45 };
    }
    case 'tree_pine':
      return { id: 'veg_pine_tree', worldWidth: 7.4 * scale, flipX: yawDeg < 0, shadowScale: 0.46 };
    case 'bamboo_grove':
      return { id: 'veg_bamboo_cluster', worldWidth: 4.2 * scale, flipX: yawDeg < 0, shadowScale: 0.48 };
    case 'shrub_bush':
      return { id: (hash % 2 === 0) ? 'veg_shrub_v2' : 'veg_shrub', worldWidth: 2.35 * scale, flipX: (Math.round(yawDeg) % 2) === 0, shadowScale: 0.62 };
    case 'rock_taihu':
      return { id: (hash % 2 === 0) ? 'veg_rock_v2' : 'veg_moss_rock', worldWidth: 2.85 * scale, flipX: yawDeg < 0, shadowScale: 0.65 };
    case 'gongfa_tower':
      return { id: 'building_gongfa_tower', worldWidth: 11.4 * scale, flipX: false, shadowScale: 0.78 };
    case 'zhongli_tower':
      return { id: 'building_zhongli_tower', worldWidth: 9.8 * scale, flipX: false, shadowScale: 0.76 };
    case 'hualong_pool':
      return { id: 'prop_hualong_pool', worldWidth: 7.2 * scale, flipX: false, shadowScale: 0.70 };
    case 'qianlong_stele_lions':
      return { id: 'prop_qianlong_stele_lions', worldWidth: 4.8 * scale, flipX: false, shadowScale: 0.68 };
    default:
      return null;
  }
}

function spawnGLB(name, pos, yawDeg = 0, scale = 1.0, colRadius = 0, fadeRoof = false, isOccluder = false) {
  if (IS_HANDPAINTED && name !== 'loft_shabby') {
    const spec = resolveHandpaintedSpec(name, pos, yawDeg, scale);
    if (spec) {
      const groundY = pos[1] === null ? getTerrainHeight(pos[0], pos[2]) : pos[1];
      const sp = spawnHandpaintedSprite(scene, camera, {
        id: spec.id,
        x: pos[0],
        y: groundY,
        z: pos[2],
        worldWidth: spec.worldWidth,
        flipX: spec.flipX,
        depthBias: spec.depthBias || 0,
        shadowScale: spec.shadowScale,
        occluderList: isOccluder ? occluderBuildings : null,
        occluderRadius: 5.8 * scale,
      });
      if (colRadius > 0) colliders.push({ x: pos[0], z: pos[2], r: colRadius });
      return sp ? sp.mesh : null;
    }
  }
  const CLASSIC_FALLBACK = {
    gongfa_tower: 'pagoda_wanbao',
    zhongli_tower: 'pagoda_wanbao',
    hualong_pool: 'brazier_bronze',
    qianlong_stele_lions: 'stele_awakening',
  };
  const gltf = modelGltfs.get(name) || modelGltfs.get(CLASSIC_FALLBACK[name]);
  if (!gltf) return null;
  const isRigged = name.startsWith('char_');
  const inst = isRigged ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
  const groundY = pos[1] === null ? getTerrainHeight(pos[0], pos[2]) : pos[1];
  inst.position.set(pos[0], groundY, pos[2]);
  inst.rotation.y = THREE.MathUtils.degToRad(yawDeg);
  inst.scale.setScalar(scale);
  if (BUILDING_KINDS.has(name)) {
    applyPolishedBuildingMaterials(inst);
    dressBuilding(inst, name);
  }
  if (name === 'loft_shabby') {
    loftInstance = inst;
    if (IS_HANDPAINTED) {
      loftExteriorSprite = spawnHandpaintedSprite(scene, camera, {
        id: 'building_dilapidated_loft',
        x: pos[0],
        y: groundY,
        z: pos[2],
        worldWidth: 10.6 * scale,
        flipX: false,
        shadowScale: 0.78,
      });
    }
  }

  const roofMats = [];
  const roofMeshes = [];
  const wallFadeMats = [];
  const wallFadeMeshes = [];
  const occMats = [];
  inst.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    // Enable crisp alpha-cutout rendering for botanical foliage cards
    if (obj.material && obj.material.alphaTest > 0) {
      obj.material.side = THREE.DoubleSide;
      obj.castShadow = true;
    }
    if (fadeRoof && obj.name.includes('FadeRoof')) {
      obj.material = obj.material.clone();
      roofMats.push(obj.material);
      roofMeshes.push(obj);
    } else if (fadeRoof && /Walls|Windows|Timber|GoldTrim|Lanterns|PolishDressing/i.test(obj.name)) {
      obj.material = obj.material.clone();
      wallFadeMats.push(obj.material);
      wallFadeMeshes.push(obj);
    } else if (isOccluder && !/Stone|Plinth|Base/i.test(obj.name)) {
      const em = obj.material && obj.material.emissive;
      const isGlowing = em && (em.r + em.g + em.b) > 0.08;
      if (obj.material && !isGlowing) {
        obj.material = obj.material.clone();
        occMats.push(obj.material);
      }
    }
  });

  scene.add(inst);
  if (colRadius > 0) colliders.push({ x: pos[0], z: pos[2], r: colRadius });
  if (fadeRoof && roofMats.length) {
    const shadowMeshes = [];
    inst.traverse((obj) => { if (obj.isMesh) shadowMeshes.push(obj); });
    fadeRoofs.push({
      cx: pos[0], cz: pos[2], hx: 3.7 * scale, hz: 3.0 * scale,
      mats: roofMats, meshes: roofMeshes, shadowMeshes, alpha: 1,
      wallFadeMats, wallFadeMeshes, wallAlpha: 1,
    });
  }
  if (isOccluder && occMats.length) {
    occluderBuildings.push({ cx: pos[0], cz: pos[2], r: 6.2 * scale, mats: occMats, alpha: 1 });
  }
  return inst;
}

function populateWorld() {
  // === 1. 破旧阁楼（卓文出生点，屋顶平滑淡出） ===
  spawnGLB('loft_shabby', [-26, null, 22.5], 24, 1.05, 0, true, false);
  jadeCauldronMesh = spawnGLB('jade_cauldron', [-24.8, getTerrainHeight(-24.8, 21.8) + 1.04, 21.8], 15, 0.92, 0.7);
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
      questDescEl.textContent = '玉鼎已感召，前往演武场触碰觉魂碑！';
    },
  });

  // === 2. 卓家外院（厨房、普通弟子居所、斑驳矮墙、杂物堆） ===
  spawnGLB('house_common', [-13.5, null, 24.0], -14, 1.05, 2.7, false, true);
  addLanternLight(new THREE.Vector3(-12.5, 2.8, 26.8), 0xffa442, 1.6, 9);
  addProximityLabel('卓家厨房', [-13.5, 5.6, 24.0], 10.5);

  spawnGLB('house_common', [-18.5, null, 6.5], 18, 1.0, 2.6, false, false);
  spawnGLB('house_common', [-6.0, null, 20.5], -108, 0.96, 2.5, false, true);
  addProximityLabel('外院弟子居所', [-18.5, 5.4, 6.5], 9.5);

  [
    [[-33, null, 16], 88], [[-32, null, 26], 102],
    [[-22, null, 31], 16], [[-8, null, 29], -12],
    [[-28, null, 0], 8], [[-14, null, -3.5], -4], [[-6, null, -7.0], -10],
  ].forEach(([p, r]) => spawnGLB('courtyard_wall', p, r, 1.05, 1.6));

  // === 3. 演武场与觉魂碑 ===
  spawnGLB('juexhun_stele', [17.5, null, -3.5], -6, 1.15, 2.6);
  const steleLight = addLanternLight(new THREE.Vector3(17.5, 4.2, -1.8), 0x38f2d8, 4.4, 17);
  // Radial spirit aura behind/over 觉魂碑 for 铠魂 quality glow (白蓝黄绿紫橙红金白金赤金)
  const KAIHUN_TIERS = [
    { name: '白品铠魂', hex: 0xf0f4ff },
    { name: '蓝品铠魂', hex: 0x4ca8ff },
    { name: '黄品铠魂', hex: 0xf7d74c },
    { name: '绿品铠魂', hex: 0x46e07d },
    { name: '紫品铠魂', hex: 0xb968ff },
    { name: '橙品铠魂', hex: 0xff8c38 },
    { name: '红品铠魂', hex: 0xff3b3b },
    { name: '金品铠魂', hex: 0xffd23f },
    { name: '白金品铠魂', hex: 0xeaf6ff },
    { name: '赤金品铠魂', hex: 0xff5a1f },
  ];
  let steleTierIdx = -1;
  const auraCanvas = document.createElement('canvas');
  auraCanvas.width = 128; auraCanvas.height = 128;
  const actx = auraCanvas.getContext('2d');
  const agrad = actx.createRadialGradient(64, 64, 4, 64, 64, 62);
  agrad.addColorStop(0.0, 'rgba(255,255,255,0.90)');
  agrad.addColorStop(0.35, 'rgba(255,255,255,0.42)');
  agrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  actx.fillStyle = agrad; actx.fillRect(0, 0, 128, 128);
  const auraTex = new THREE.CanvasTexture(auraCanvas);
  const steleAuraMat = new THREE.SpriteMaterial({
    map: auraTex,
    color: 0x38f2d8,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const steleAura = new THREE.Sprite(steleAuraMat);
  steleAura.position.set(17.5, getTerrainHeight(17.5, -3.5) + 3.4, -3.2);
  steleAura.scale.set(4.6, 6.2, 1);
  steleAura.renderOrder = 320;
  scene.add(steleAura);
  window.__STELE_AURA__ = { sprite: steleAura, mat: steleAuraMat, light: steleLight, tiers: KAIHUN_TIERS };

  const cycleSteleQuality = () => {
    steleTierIdx = (steleTierIdx + 1) % KAIHUN_TIERS.length;
    const tier = KAIHUN_TIERS[steleTierIdx];
    steleAuraMat.color.setHex(tier.hex);
    steleAuraMat.opacity = 0.72;
    if (steleLight) steleLight.color.setHex(tier.hex);
    for (const pt of particles) {
      if (pt.type === 'qi' && pt.mesh && pt.mesh.material) pt.mesh.material.color.setHex(tier.hex);
    }
    qiFillEl.style.width = '100%';
    qiTextEl.textContent = '元力 100 / 100';
    questDescEl.textContent = `觉魂碑显现【${tier.name}】！探索内院凝香阁与卧龙阁，或经府门前往商业街`;
    showToast(`古碑轰鸣，碑纹光华大作——显现【${tier.name}】！（白→蓝→黄→绿→紫→橙→红→金→白金→赤金）`);
    return tier.name;
  };
  window.__TRIGGER_STELE__ = cycleSteleQuality;

  addProximityLabel('觉魂碑 · 觉魂仪式', [17.5, 8.2, -3.5], 13.5);
  interactSpots.push({
    id: 'stele', pos: new THREE.Vector3(17.5, 0.5, -1.0), radius: 4.4,
    label: '[E] 触碰 觉魂碑 · 测试铠魂',
    message: '古碑微震，青芒流转——觉魂仪式将启（原著第0001章）。',
    onInteract: () => { cycleSteleQuality(); },
  });
  spawnGLB('sparring_stage', [25.0, null, 3.8], -18, 0.88, 0);
  addProximityLabel('演武木台', [25.0, 5.0, 3.8], 10.5);
  [
    [13.2, null, 2.2], [21.5, null, 0.8], [12.2, null, -6.5], [22.5, null, -7.8],
  ].forEach((bp) => {
    spawnGLB('brazier_bronze', bp, 0, 1.05, 0.8);
    addLanternLight(new THREE.Vector3(bp[0], 1.9, bp[2]), 0xff8e28, 2.6, 10);
  });

  // === 4. 卓家内院（垂花牌楼、莲池拱桥、凝香阁、卧龙阁、潜龙阁、功法阁、战魂阁重力塔、化龙池与内院三阁） ===
  spawnGLB('archway_clan', [1.5, null, -10.5], 8, 1.12, 0);
  addLanternLight(new THREE.Vector3(-0.6, 4.4, -9.2), 0xff5628, 2.4, 11);
  addLanternLight(new THREE.Vector3(3.6, 4.4, -9.2), 0xff5628, 2.4, 11);
  addProximityLabel('卓家内院牌楼', [1.5, 7.2, -10.5], 11.0);
  spawnGLB('bridge_stone_arch', [-3.8, 0.34, -18.5], 88, 1.12, 0);

  // 凝香阁 (canon Ch.1, 4-5)
  spawnGLB('pavilion_ningxiang_jade', [-16.0, null, -29.0], 12, 1.10, 4.0, false, true);
  addLanternLight(new THREE.Vector3(-12.0, 4.6, -24.5), 0xff6b2e, 3.0, 13);
  addProximityLabel('凝香阁（内院 · 卓文原居所）', [-16.0, 11.2, -29.0], 14.0);
  interactSpots.push({
    id: 'ningxiang', pos: new THREE.Vector3(-15.0, 0.55, -23.0), radius: 4.5,
    label: '[E] 凝视 凝香阁',
    message: '内院元气比外院充沛数倍，此处曾是卓文原本的内院居所（原著 Ch.1、4–5）。',
  });

  // 卧龙阁 · 二伯卓鼎天居所 (canon Ch.8-10; 家主为卓向鼎 Ch.1)
  spawnGLB('hall_inner_blue', [-1.5, null, -33.5], -4, 1.16, 4.6, false, true);
  addLanternLight(new THREE.Vector3(-1.5, 4.8, -28.0), 0xff7533, 2.8, 13);
  addProximityLabel('卧龙阁 · 二伯卓鼎天居所（黑雨卫）', [-1.5, 11.6, -33.5], 15.0);
  interactSpots.push({
    id: 'wolong', pos: new THREE.Vector3(-1.5, 0.55, -27.5), radius: 4.2,
    label: '[E] 察看 卧龙阁',
    message: '二伯卓鼎天位于内院深处的宅院，由百名私兵黑雨卫镇守（原著 Ch.8–10；卓家家主为卓向鼎 Ch.1）。',
  });

  // 潜龙阁 (canon Ch.13, 16-18: 内院核心阁，阁前广场、高大石碑、朱红大门、双石狮)
  spawnGLB('hall_inner_blue', [14.5, null, -27.5], -8, 1.06, 4.0, false, true);
  spawnGLB('qianlong_stele_lions', [14.5, null, -19.5], 0, 1.0, 1.6, false, false);
  addLanternLight(new THREE.Vector3(14.5, 4.6, -22.5), 0xff8a36, 2.9, 13);
  addProximityLabel('潜龙阁 · 卓文新居（石碑双狮）', [14.5, 11.4, -27.5], 15.0);
  interactSpots.push({
    id: 'qianlong', pos: new THREE.Vector3(14.5, 0.55, -16.8), radius: 4.4,
    label: '[E] 踏入 潜龙阁前广场',
    message: '卓文觉魂后受封之内院核心阁，前有广场、高大石碑、朱红大门与双石狮（原著 Ch.13、16–18）。',
  });

  // 功法阁 (canon Ch.25: 内院深处占地宽广、似塔状之阁楼)
  spawnGLB('gongfa_tower', [-27.5, null, -33.5], 12, 1.04, 3.8, false, true);
  addLanternLight(new THREE.Vector3(-25.0, 5.2, -29.5), 0xffa042, 2.8, 13);
  addProximityLabel('功法阁 · 内院深处', [-27.5, 12.2, -33.5], 15.0);
  interactSpots.push({
    id: 'gongfa', pos: new THREE.Vector3(-24.5, 0.55, -28.0), radius: 4.4,
    label: '[E] 瞻仰 功法阁',
    message: '卓家内院深处占地宽广的塔状阁楼，典藏卓家历代功法武技（原著 Ch.25）。',
  });

  // 战魂阁 · 三层重力塔 (canon Ch.72-73)
  spawnGLB('zhongli_tower', [27.5, null, -25.5], -16, 1.05, 3.4, false, true);
  addLanternLight(new THREE.Vector3(25.5, 4.8, -21.5), 0xffb84d, 3.0, 13);
  addProximityLabel('战魂阁 · 三层重力塔', [27.5, 12.0, -25.5], 15.0);
  interactSpots.push({
    id: 'zhongli', pos: new THREE.Vector3(24.5, 0.55, -20.5), radius: 4.4,
    label: '[E] 感应 重力塔',
    message: '战魂阁内三层重力塔，逐层倍增重力以淬炼肉身与元力（原著 Ch.72–73）。',
  });

  // 化龙池 (canon Ch.40: 卓家秘地金黄龙血小池)
  spawnGLB('hualong_pool', [-11.5, null, -37.2], 0, 1.0, 2.4, false, false);
  addLanternLight(new THREE.Vector3(-11.5, 2.6, -37.2), 0xffcf48, 3.4, 12);
  addProximityLabel('化龙池 · 真龙血秘地', [-11.5, 6.2, -37.2], 13.5);
  interactSpots.push({
    id: 'hualong', pos: new THREE.Vector3(-11.5, 0.55, -33.6), radius: 3.8,
    label: '[E] 探视 化龙池',
    message: '卓家内院秘地，池水呈金黄色泽，蕴含一丝上古真龙血脉（原著 Ch.40）。',
  });

  // 内院三阁：白莲阁（卓香儿）、黑龙阁（卓天）、蓝魅阁（卓魅雪）(canon Ch.14, 18-19, 31)
  spawnGLB('pavilion_ningxiang_jade', [-26.5, null, -19.5], 18, 0.88, 3.2, false, true);
  addProximityLabel('白莲阁 · 卓香儿', [-26.5, 9.6, -19.5], 12.5);
  spawnGLB('hall_inner_blue', [26.0, null, -13.5], -14, 0.86, 3.2, false, true);
  addProximityLabel('黑龙阁 · 卓天', [26.0, 9.6, -13.5], 12.5);
  spawnGLB('pavilion_ningxiang_jade', [13.0, null, -36.8], -12, 0.84, 3.0, false, true);
  addProximityLabel('蓝魅阁 · 卓魅雪', [13.0, 9.4, -36.8], 12.5);

  // === 5. 卓家府门与藤甲城商业街（木车、酒坛、三色摊位、坊市擂台、万宝阁、交易会所） ===
  spawnGLB('gatehouse_city', [12.5, null, 18.5], -32, 0.92, 0);
  addLanternLight(new THREE.Vector3(10.5, 4.8, 21.0), 0xff6a28, 2.6, 13);
  addProximityLabel('卓家府门 · 往湮灭森林', [12.5, 8.8, 18.5], 12.5);
  interactSpots.push({
    id: 'portal_forest',
    pos: new THREE.Vector3(12.5, 0.5, 22.8),
    radius: 4.2,
    label: '[E] 启程前往 湮灭森林（Ch.45 / Ch.112）',
    message: '出卓家府门，沿城郊百里官道奔赴湮灭森林！',
    onInteract: () => travelToScene('annihilation-forest'),
  });
  addProximityLabel('城主驿道 · 赴幕秦郡元气塔', [21.5, 6.2, 26.5], 12.0);
  interactSpots.push({
    id: 'portal_yuanqi_tower',
    pos: new THREE.Vector3(21.5, 0.5, 26.5),
    radius: 4.2,
    label: '[E] 赴幕秦郡都 · 元气塔之争（Ch.103 / Ch.354）',
    message: '持藤甲城名额启程前往东南幕秦郡郡都，参加百年一度元气塔之争！',
    onInteract: () => travelToScene('yuanqi-tower'),
  });

  spawnGLB('shop_twostory', [26.0, null, 17.5], -18, 1.05, 3.4, false, true);
  spawnGLB('shop_twostory', [36.0, null, 14.5], -14, 1.08, 3.4, false, true);
  addProximityLabel('万宝阁（珍宝商阁）', [36.0, 8.8, 14.5], 13.5);
  interactSpots.push({
    id: 'wanbao_shop', pos: new THREE.Vector3(36.0, 0.5, 19.0), radius: 3.8,
    label: '[E] 步入 万宝阁',
    message: '藤甲城独立珍宝商阁（原著 Ch.73），专营灵草丹药，与城主府为仓木大师所建的交易会所分属两处。',
  });
  spawnGLB('shop_twostory', [28.5, null, 33.0], 160, 1.04, 3.4, false, true);
  addLanternLight(new THREE.Vector3(26.0, 3.6, 21.5), 0xff8e38, 2.5, 12);
  addLanternLight(new THREE.Vector3(36.0, 3.6, 18.5), 0xff8e38, 2.5, 12);
  addLanternLight(new THREE.Vector3(28.5, 3.6, 29.0), 0xff8632, 2.3, 12);

  spawnGLB('pagoda_wanbao', [47.5, null, 25.5], -24, 1.08, 3.6, false, true);
  addLanternLight(new THREE.Vector3(44.5, 4.4, 27.5), 0xffa638, 3.4, 15);
  addProximityLabel('交易会所 · 仓木大师', [47.5, 11.5, 25.5], 15.5);
  interactSpots.push({
    id: 'trading_hall', pos: new THREE.Vector3(43.5, 0.5, 27.5), radius: 4.2,
    label: '[E] 踏入 交易会所',
    message: '城主府于城中心为三品奥术师仓木大师所建，内禁斗殴、奇珍汇聚（原著 Ch.59–62）。',
  });

  spawnGLB('sparring_stage', [37.5, null, 35.5], -12, 0.85, 0);
  addProximityLabel('坊市之争擂台', [37.5, 4.8, 35.5], 11.5);

  spawnGLB('wall_city_segment', [44.0, null, 6.5], -8, 1.05, 2.0);
  spawnGLB('wall_city_segment', [52.0, null, 5.5], -8, 1.05, 2.0);

  // Street market stalls + wooden carts + crates/wine jars
  [
    ['stall_market_red', [22.0, null, 22.8], -16],
    ['stall_market_blue', [31.2, null, 20.6], -12],
    ['stall_market_ochre', [39.0, null, 19.6], -15],
    ['stall_market_red', [34.5, null, 29.2], 165],
    ['stall_market_blue', [24.0, null, 30.8], 162],
  ].forEach(([m, p, r]) => {
    spawnGLB(m, p, r, 1.0, 1.4);
    addLanternLight(new THREE.Vector3(p[0], 1.85, p[2]), 0x52e0f5, 0.9, 5.5);
  });

  spawnGLB('prop_cart', [19.0, null, 28.5], 22, 1.0, 1.4);
  spawnGLB('prop_cart', [41.5, null, 22.8], -68, 0.95, 1.4);
  [
    [-10.5, null, 25.5, 15], [-21.5, null, 23.0, -30],
    [26.5, null, 21.8, 12], [36.8, null, 27.5, 45], [43.2, null, 29.8, -18],
  ].forEach(([x, y, z, r]) => spawnGLB('prop_clutter', [x, y, z], r, 1.0, 0.8));

  // === 6. 石灯笼、Botanical Alpha 叶卡桃花/苍松/竹林/灌木、太湖石 ===
  [
    [-21, null, 16.2], [-11, null, 12.8], [0.5, null, 10.6], [0.2, null, -2.5],
    [-9.5, null, -22.5], [-20, null, -22], [19.5, null, 25], [36, null, 24.5],
  ].forEach((lp) => {
    spawnGLB('lantern_stone', lp, 0, 1.02, 0.5);
    addLanternLight(new THREE.Vector3(lp[0], 1.7, lp[2]), 0xffad46, 1.7, 8.5);
  });

  [
    [[-31.5, null, 29], 1.15, 22], [[-4, null, 14], 1.05, -18],
    [[-11.5, null, -15.5], 1.25, 40], [[-22.5, null, -24], 1.15, -35],
    [[6.5, null, -22], 1.2, 12], [[41.5, null, 30], 1.05, 80],
  ].forEach(([p, s, r]) => spawnGLB('tree_peach', p, r, s, 0.7));

  [
    [[-32, null, 18], 1.25, 10], [[-25.5, null, 6], 1.35, 55],
    [[9, null, -12], 1.4, -20], [[28, null, -9], 1.35, 32],
    [[-26, null, -38], 1.5, 70], [[11, null, -36], 1.45, -12],
    [[54, null, 18], 1.3, 45], [[18, null, 36], 1.28, -48],
  ].forEach(([p, s, r]) => spawnGLB('tree_pine', p, r, s, 0.8));

  [
    [[-30, null, 25], 1.05, 0], [[-19, null, 19.5], 0.9, 45],
    [[-23, null, -33.5], 1.2, 18], [[7, null, -28], 1.15, -24], [[1, null, 26], 1.0, 82],
  ].forEach(([p, s, r]) => spawnGLB('bamboo_grove', p, r, s, 0.8));

  [
    [-28, null, 19], [-20, null, 14.5], [-10, null, 21], [-3, null, 12],
    [-12, null, -18], [4, null, -17], [12, null, -8], [24, null, -9],
    [21, null, 18], [42, null, 28], [49, null, 19],
  ].forEach((sp, i) => spawnGLB('shrub_bush', sp, i * 47, 0.9 + (i % 3) * 0.18, 0));

  [
    [[-10, null, -18.5], 1.15, 22], [[2.8, null, -17.5], 1.05, -40],
    [[10, null, -6.5], 0.95, 15], [[-29, null, 14], 1.1, 60],
  ].forEach(([p, s, r]) => spawnGLB('rock_taihu', p, r, s, 1.1));

  // === 7. NPCs (Hand-painted 2.5D sprites in default mode; GLB in ?art=classic) ===
  const npcList = [
    ['char_chuner', [-22.8, null, 26.8], 145, '春儿', '「三少爷，粥还热着，您刚醒快趁热喝些。」（原著 Ch.1）'],
    ['char_elder', [14.5, null, -0.6], 40, '演武执事', '「觉魂仪式将启，家主卓向鼎正于主位观礼，依次上前触碰觉魂碑！」（原著 Ch.1、9）'],
    ['char_elder', [-11.0, null, 14.0], -25, '外院大总管 · 刘涛', '「外院事务归老夫统管，内院乃潜龙、白莲、黑龙、蓝魅四阁核心重地。」（原著 Ch.15–18）'],
    ['char_heiyuwei', [-4.6, null, -26.8], 25, '黑雨卫首领 · 龙岩', '「卧龙阁乃二爷卓鼎天重地，百名黑雨卫镇守，闲人止步！」（原著 Ch.8–10）'],
    ['char_elder', [21.8, null, -5.8], -35, '卧龙阁管家 · 乔老', '「老朽奉二爷卓鼎天之命照看规矩，觉魂大典切莫生事。」（原著 Ch.8）'],
    ['char_merchant', [23.2, null, 24.2], 18, '坊市摊主', '「藤甲城三大家族卓、王、陈瓜分坊市，城外柳川镇的佣兵也常来采买！」（原著 Ch.27、59）'],
    ['char_merchant', [32.0, null, 22.0], -22, '万宝阁伙计', '「这边是万宝阁，东头八角楼才是城主府为仓木大师建的交易会所！」（原著 Ch.59、73）'],
    ['char_merchant', [43.5, null, 28.0], -55, '仓木大师', '「老夫坐镇城主府所建交易会所，内禁斗殴；小友眼光不错，可要品鉴奇珍？」（原著 Ch.59–62）'],
  ];
  window.__V82_NPCS__ = [];
  npcList.forEach(([model, pos, yaw, name, line]) => {
    const gy = getTerrainHeight(pos[0], pos[2]);
    window.__V82_NPCS__.push({ type: model, x: pos[0], z: pos[2], name });
    if (IS_HANDPAINTED) {
      spawnHandpaintedCharacter(scene, camera, {
        type: model, x: pos[0], y: gy, z: pos[2], yawDeg: yaw, name, isPlayer: false,
      });
      colliders.push({ x: pos[0], z: pos[2], r: 0.55 });
    } else {
      const glbName = model === 'char_heiyuwei' ? 'char_elder' : model;
      const n = spawnGLB(glbName, pos, yaw, 1.34, 0.55);
      const gltf = modelGltfs.get(glbName);
      if (n && gltf && gltf.animations && gltf.animations.length > 0) {
        const mx = new THREE.AnimationMixer(n);
        const idleClip = gltf.animations.find((c) => c.name === 'Idle') || gltf.animations[0];
        const act = mx.clipAction(idleClip);
        act.time = Math.random() * 1.5;
        act.play();
        mixers.push(mx);
      }
    }
    addProximityLabel(name, [pos[0], gy + 2.55, pos[2]], 9.5);
    interactSpots.push({
      id: name, pos: new THREE.Vector3(pos[0], gy, pos[2]), radius: 3.1,
      label: `[E] 对话：${name}`, message: `${name}：${line}`,
    });
  });
}

// ---------------------------------------------------------------------------
// Player Controller with THREE.AnimationMixer (Idle / Walk / Run / Interact)
// ---------------------------------------------------------------------------
const playerRoot = new THREE.Group();
let playerModel = null;
let playerMixer = null;
const playerActions = {};
let activeAnimName = '';
let interactAnimTimer = 0;

playerRoot.position.set(-16.0, getTerrainHeight(-16.0, 13.5), 13.5);
scene.add(playerRoot);

function playPlayerAnim(name) {
  if (activeAnimName === name || !playerActions[name]) return;
  const next = playerActions[name];
  if (activeAnimName && playerActions[activeAnimName]) {
    playerActions[activeAnimName].fadeOut(0.18);
  }
  next.reset().fadeIn(0.18).play();
  activeAnimName = name;
}

const clickRing = new THREE.Mesh(
  new THREE.RingGeometry(0.28, 0.46, 20),
  new THREE.MeshBasicMaterial({ color: 0xf4d684, side: THREE.DoubleSide, transparent: true, opacity: 0.0 }),
);
clickRing.rotation.x = -Math.PI / 2;
scene.add(clickRing);

let moveTarget = null;
const keys = new Set();
let toastTimer = 0;
let activeInteract = null;
const camLookTarget = playerRoot.position.clone();

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  toastTimer = 4.2;
}

function getZoneName(p) {
  if (IS_FOREST) return getForestZoneName(p);
  if (IS_TOWER) return getTowerZoneName(p);
  if (p.x < -19 && p.z > 16) return '破旧阁楼';
  if (p.z < -11) {
    if (p.x > 6) return '卓家内院 · 潜龙阁与战魂阁';
    if (p.x < -20) return '卓家内院 · 功法阁与白莲阁';
    return '卓家内院 · 凝香阁与卧龙阁';
  }
  if (p.x > 6 && p.z < 10) return '卓家演武场';
  if (p.x > 16 && p.z >= 10) return '藤甲城商业街';
  return '卓家外院';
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

// Modal toggles (M / B / C / J / ESC)
const MODAL_IDS = ['modal-world', 'modal-bag', 'modal-char', 'modal-quest', 'modal-settings'];
let mapOverview = null;
function toggleModal(id) {
  const el = document.getElementById(id);
  const wasHidden = el.classList.contains('hidden');
  MODAL_IDS.forEach((m) => document.getElementById(m).classList.add('hidden'));
  if (wasHidden) {
    el.classList.remove('hidden');
    if (id === 'modal-world' && mapOverview) {
      const active = document.querySelector('.map-tab-btn.active');
      mapOverview.switchTab(active && active.dataset.mapTab ? active.dataset.mapTab : 'town');
    }
  }
}

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
});

document.querySelectorAll('.q-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.q-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const q = btn.dataset.quality;
    if (q === 'high') { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); sunLight.castShadow = true; }
    else if (q === 'med') { renderer.setPixelRatio(1); sunLight.castShadow = true; }
    else { renderer.setPixelRatio(0.8); sunLight.castShadow = false; }
    showToast(`画质档位已切换：${btn.textContent}`);
  });
});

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
    clickRing.position.set(moveTarget.x, getTerrainHeight(moveTarget.x, moveTarget.z) + 0.06, moveTarget.z);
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
  if (k === 'm') toggleModal('modal-world');
  if (k === 'b') toggleModal('modal-bag');
  if (k === 'c') toggleModal('modal-char');
  if (k === 'j') toggleModal('modal-quest');
  if (e.key === 'Escape') toggleModal('modal-settings');
  if (e.key === 'F12') { e.preventDefault(); devPanel.classList.toggle('hidden'); }
  if (k === 'e' && activeInteract) {
    interactAnimTimer = 0.75;
    playPlayerAnim('Interact');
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
document.querySelectorAll('.slot').forEach((btn) => {
  btn.addEventListener('click', () => {
    const slot = btn.dataset.slot;
    if (slot === 'M') toggleModal('modal-world');
    else if (slot === 'B') toggleModal('modal-bag');
    else if (slot === 'C') toggleModal('modal-char');
    else if (slot === 'J') toggleModal('modal-quest');
    else showToast(`已准备 [${btn.querySelector('span').textContent}] — 战斗与功法系统将在后续版本接入`);
  });
});

const JUMPS = {
  loft: [-26.15, 22.35],
  outer: [-16.0, 13.5],
  arena: [17.5, 1.0],
  inner: [-7.0, -21.0],
  market: [33.5, 23.5],
};
function teleportPlayer(x, z, zoom = null) {
  playerRoot.position.set(x, playerStandHeight(x, z), z);
  camLookTarget.copy(playerRoot.position);
  moveTarget = null;
  if (zoom !== null) {
    orthoHeight = THREE.MathUtils.clamp(zoom, MIN_ORTHO, MAX_ORTHO);
    updateCameraProjection();
  }
}
document.querySelectorAll('.dev-jumps button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = JUMPS[btn.dataset.jump];
    if (p) teleportPlayer(p[0], p[1]);
  });
});

// V8.2 Illustrated Town Overview, Ink-Wash Macro World Map & Painted Minimap
mapOverview = initMapOverview({
  minimapCanvas,
  getPlayerState: () => ({
    x: playerRoot.position.x,
    z: playerRoot.position.z,
    dirX: playerRoot.userData.dirX ?? 0.6,
    dirZ: playerRoot.userData.dirZ ?? 0.8,
  }),
  getNpcs: () => window.__V82_NPCS__ || [],
  teleportPlayer: (x, z) => teleportPlayer(x, z),
  closeModals: () => MODAL_IDS.forEach((m) => document.getElementById(m).classList.add('hidden')),
  travelToScene: (s) => travelToScene(s),

  openWorldModal: (tab = 'town') => {
    MODAL_IDS.forEach((m) => document.getElementById(m).classList.add('hidden'));
    document.getElementById('modal-world').classList.remove('hidden');
    mapOverview.switchTab(tab);
  },
  showToast,
  sceneId: CURRENT_SCENE,
  landmarks: IS_TOWER ? TOWER_LANDMARKS : IS_FOREST ? FOREST_LANDMARKS : TOWN_LANDMARKS,
  mapImageSrc: IS_TOWER
    ? './assets/handpainted/ui/map_tower_painted.webp'
    : IS_FOREST
      ? './assets/handpainted/ui/map_forest_painted.webp'
      : './assets/handpainted/ui/map_tengjia_painted.webp',
  mapCalib: IS_TOWER ? TOWER_MAP_CALIB : IS_FOREST ? FOREST_MAP_CALIB : undefined,
  onTravelScene: travelToScene,
});

function drawMinimap() {
  mapOverview.drawMinimap();
}

// ---------------------------------------------------------------------------
// Main Loop & Automated QA API
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();
let fpsAcc = 0;
let fpsFrames = 0;
let fpsVal = 60;
let booted = false;

function stepFrame(dt) {
  const elapsed = clock.elapsedTime;
  if (waterUniforms) waterUniforms.uTime.value = elapsed;
  for (const mx of mixers) mx.update(dt);
  if (playerMixer) playerMixer.update(dt);
  if (IS_HANDPAINTED) {
    const pxNow = playerRoot.position.x;
    const pzNow = playerRoot.position.z;
    const ddx = pxNow - (playerRoot.userData.prevX ?? pxNow);
    const ddz = pzNow - (playerRoot.userData.prevZ ?? pzNow);
    playerRoot.userData.prevX = pxNow;
    playerRoot.userData.prevZ = pzNow;
    const distMoved = Math.hypot(ddx, ddz);
    const isMov = distMoved > 0.002 && distMoved < 3.0;
    if (isMov) {
      playerRoot.userData.dirX = ddx / distMoved;
      playerRoot.userData.dirZ = ddz / distMoved;
    }
    updateHandpaintedCharacters(
      camera,
      dt,
      {
        x: pxNow,
        y: playerRoot.position.y,
        z: pzNow,
        dirX: playerRoot.userData.dirX ?? 0.6,
        dirZ: playerRoot.userData.dirZ ?? 0.8,
        isMoving: isMov,
        isInteracting: interactAnimTimer > 0,
      },
      activeInteract ? activeInteract.id : null,
    );
  }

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

  if (interactAnimTimer > 0) {
    interactAnimTimer -= dt;
  } else if (vx !== 0 || vz !== 0) {
    playPlayerAnim(sprinting ? 'Run' : 'Walk');
  } else {
    playPlayerAnim('Idle');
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
    const targetY = playerStandHeight(playerRoot.position.x, playerRoot.position.z);
    playerRoot.position.y = THREE.MathUtils.lerp(playerRoot.position.y, targetY, 0.3);
    if (playerModel) {
      const targetRot = Math.atan2(vx, vz);
      let diff = targetRot - playerModel.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerModel.rotation.y += diff * Math.min(1, dt * 12);
    }
  }

  if (clickRing.material.opacity > 0.01) clickRing.material.opacity *= 0.94;

  camLookTarget.lerp(playerRoot.position, Math.min(1, dt * 8.0));
  camera.position.copy(camLookTarget).add(camOffset);
  camera.lookAt(camLookTarget.x, camLookTarget.y + 1.1, camLookTarget.z);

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

  const px = playerRoot.position.x;
  const pz = playerRoot.position.z;
  for (const fr of fadeRoofs) {
    const inside = Math.abs(px - fr.cx) < fr.hx && Math.abs(pz - fr.cz) < fr.hz;
    const target = inside ? 0.0 : 1.0;
    fr.alpha = THREE.MathUtils.lerp(fr.alpha, target, Math.min(1, dt * 9));
    const trans = fr.alpha < 0.98;
    const hideShadow = fr.alpha < 0.72;
    const hideRoof = fr.alpha < 0.28;
    for (const m of fr.mats) {
      if (m.transparent !== trans) m.needsUpdate = true;
      m.transparent = trans;
      m.depthWrite = !trans;
      m.opacity = fr.alpha;
    }
    if (fr.meshes) {
      for (const mesh of fr.meshes) {
        mesh.castShadow = !hideShadow;
        mesh.visible = !hideRoof;
      }
    }
    if (fr.shadowMeshes) {
      for (const mesh of fr.shadowMeshes) {
        if (mesh.name && mesh.name.includes('FadeRoof')) continue;
        mesh.castShadow = !hideShadow;
      }
    }
    if (fr.wallFadeMeshes) {
      const camDirX = Math.sin(CAM_YAW);
      const camDirZ = Math.cos(CAM_YAW);
      fr.wallAlpha = THREE.MathUtils.lerp(fr.wallAlpha ?? 1, inside ? 0.10 : 1.0, Math.min(1, dt * 9));
      for (const mesh of fr.wallFadeMeshes) {
        mesh.getWorldPosition(projVec);
        const side = (projVec.x - fr.cx) * camDirX + (projVec.z - fr.cz) * camDirZ;
        const nearCam = side > -0.35;
        const target = inside && nearCam ? fr.wallAlpha : 1.0;
        const mat = mesh.material;
        if (mat) {
          const trans = target < 0.98;
          if (mat.transparent !== trans) mat.needsUpdate = true;
          mat.transparent = trans;
          mat.depthWrite = !trans;
          mat.opacity = target;
        }
        mesh.castShadow = target > 0.72;
        mesh.visible = target > 0.14;
      }
    }
    if (IS_HANDPAINTED && loftExteriorSprite) {
      loftExteriorSprite.mat.opacity = fr.alpha;
      loftExteriorSprite.mesh.visible = fr.alpha > 0.04;
      if (loftExteriorSprite.shadowMesh) loftExteriorSprite.shadowMesh.visible = fr.alpha > 0.04;
      if (loftInstance) loftInstance.visible = fr.alpha < 0.85;
      if (jadeCauldronMesh) jadeCauldronMesh.visible = fr.alpha < 0.85;
    }
    if (loftFillLight) loftFillLight.intensity = hideShadow ? 7.4 : 1.6;
  }
  for (const ob of occluderBuildings) {
    let behind = px < ob.cx + 2.4 && pz < ob.cz + 2.4 && Math.hypot(px - ob.cx, pz - ob.cz) < ob.r + 3.8;
    if (ob.forestVisual) {
      const dx = px - ob.cx, dz = pz - ob.cz;
      const right = (dx - dz) * Math.SQRT1_2;
      const toward = (dx + dz) * Math.SQRT1_2;
      const v = ob.forestVisual;
      const body = -toward * Math.sin(CAM_PITCH) + 1.14 * Math.cos(CAM_PITCH);
      behind = toward < 0.15 && Math.abs(right) < v.w * 0.47
        && body > -(1 - v.anchorY) * v.h - 0.8
        && body < v.anchorY * v.h + 0.8;
    }
    const target = behind ? (ob.isHandpaintedSprite ? 0.38 : 0.28) : 1.0;
    ob.alpha = THREE.MathUtils.lerp(ob.alpha, target, Math.min(1, dt * 9));
    if (ob.isHandpaintedSprite) {
      for (const m of ob.mats) {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = ob.alpha;
      }
    } else {
      const trans = ob.alpha < 0.98;
      for (const m of ob.mats) {
        if (m.transparent !== trans) m.needsUpdate = true;
        m.transparent = trans;
        m.depthWrite = !trans;
        m.opacity = ob.alpha;
      }
    }
  }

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
        `Anim: ${activeAnimName || 'Idle'}\n` +
        `Pos: (${px.toFixed(1)}, ${playerRoot.position.y.toFixed(1)}, ${pz.toFixed(1)})\n` +
        `OrthoSize: ${orthoHeight.toFixed(1)}m | Zone: ${getZoneName(playerRoot.position)}`;
    }
  }

  try {
    renderer.render(scene, camera);
  } catch (err) {
    console.error('render failed', err);
  }
}

let paused = false;
let captureLock = false;
function animate() {
  if (!paused) {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    stepFrame(dt);
  }
}

// Expose deterministic QA hook for Playwright visual loop
window.__V7_API__ = {
  isReady: () => booted,
  setPaused: (v) => {
    paused = !!v;
    if (!paused) { clock.getDelta(); animate(); }
  },
  step: (dt = 0.05, n = 1) => {
    for (let i = 0; i < n; i++) stepFrame(dt);
  },
  teleport: (x, z, zoom) => {
    teleportPlayer(x, z, zoom);
    for (let i = 0; i < 14; i++) stepFrame(0.05);
  },
  setTime: (m) => { setTimeOfDay(m); stepFrame(0.016); },
  triggerStele: () => { const r = window.__TRIGGER_STELE__ ? window.__TRIGGER_STELE__() : null; stepFrame(0.016); return r; },
  toggleModal: (id) => toggleModal(id),
  setMapTab: (tab) => { if (mapOverview) mapOverview.switchTab(tab); },
  setCaptureOrtho: (x, z, oh) => {
    captureLock = true;
    camLookTarget.set(x, 0, z);
    orthoHeight = oh;
    updateCameraProjection();
    camera.position.copy(camLookTarget).add(camOffset);
    camera.lookAt(camLookTarget);
    camera.updateMatrixWorld(true);
    stepFrame(0.016);
  },
  closeModals: () => MODAL_IDS.forEach((m) => document.getElementById(m).classList.add('hidden')),
  checkReachability: () => {
    const startX = Math.round(playerRoot.position.x);
    const startZ = Math.round(playerRoot.position.z);
    const visited = new Set();
    const q = [[startX, startZ]];
    visited.add(startX + ',' + startZ);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    while (q.length) {
      const [cx, cz] = q.shift();
      for (const [dx, dz] of dirs) {
        const nx = cx + dx, nz = cz + dz;
        const k = nx + ',' + nz;
        if (visited.has(k) || isBlocked(nx, nz)) continue;
        visited.add(k);
        q.push([nx, nz]);
      }
    }
    const lms = IS_TOWER ? TOWER_LANDMARKS : IS_FOREST ? FOREST_LANDMARKS : TOWN_LANDMARKS;
    const results = lms.map((lm) => {
      let ok = false;
      for (let rx = -5; rx <= 5 && !ok; rx++) {
        for (let rz = -5; rz <= 5 && !ok; rz++) {
          if (visited.has(Math.round(lm.x + rx) + ',' + Math.round(lm.z + rz))) ok = true;
        }
      }
      return { id: lm.id, name: lm.name, reachable: ok };
    });
    return { scene: CURRENT_SCENE, walkableCells: visited.size, reachable: results.filter(r => r.reachable).length, total: results.length, details: results };
  },
  debugCam: () => {
    const gl = renderer.getContext();
    const clear = renderer.getClearColor(new THREE.Color());
    return {
      cam: [camera.position.x, camera.position.y, camera.position.z],
      look: [camLookTarget.x, camLookTarget.y, camLookTarget.z],
      player: [playerRoot.position.x, playerRoot.position.y, playerRoot.position.z],
      ortho: orthoHeight,
      lost: gl.isContextLost(),
      bg: scene.background ? scene.background.getHex() : null,
      clear: clear.getHex(),
      calls: renderer.info.render.calls,
    };
  },
  getStats: () => ({
    fps: fpsVal,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    animClips: Object.keys(playerActions),
    activeAnim: activeAnimName,
    pos: [Number(playerRoot.position.x.toFixed(2)), Number(playerRoot.position.y.toFixed(2)), Number(playerRoot.position.z.toFixed(2))],
    zone: getZoneName(playerRoot.position),
    scene: CURRENT_SCENE,
    artMode: ART_MODE,
    handpainted: IS_HANDPAINTED ? { ...getHandpaintedStats(), ...getHandpaintedCharStats() } : null,
  }),
};

async function boot() {
  camera.position.copy(camLookTarget).add(camOffset);
  camera.lookAt(camLookTarget);
  camera.updateMatrixWorld();
  if (IS_HANDPAINTED) {
    await loadHandpaintedManifest();
  }
  if (IS_FOREST) {
    buildForestTerrain(scene, groundPickables, IS_HANDPAINTED);
    buildParticles();
    playerRoot.position.set(FOREST_SPAWN.x, 0, FOREST_SPAWN.z);
    camLookTarget.copy(playerRoot.position);
  } else if (IS_TOWER) {
    buildTowerTerrain(scene, groundPickables, IS_HANDPAINTED);
    buildParticles();
    playerRoot.position.set(TOWER_SPAWN.x, 0, TOWER_SPAWN.z);
    camLookTarget.copy(playerRoot.position);
  } else {
    buildContinuousTerrain();
    buildWaterPond();
    buildInstancedGrass();
    buildParticles();
  }

  const modelsToLoad = IS_EXT_SCENE ? ['char_zhuowen'] : MODEL_NAMES;
  let loaded = 0;
  await Promise.all(modelsToLoad.map((name) => new Promise((resolve) => {
    loader.load(
      `./assets/models/${name}.glb`,
      (gltf) => {
        modelGltfs.set(name, gltf);
        loaded += 1;
        loadingStatus.textContent = `正在加载 3D 古建、骨骼角色与 PBR 地形 (${loaded} / ${modelsToLoad.length})...`;
        loadingFill.style.width = `${Math.round((loaded / modelsToLoad.length) * 100)}%`;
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

  if (IS_FOREST) {
    populateAnnihilationForest({
      scene, camera, IS_HANDPAINTED, colliders, occluderBuildings,
      interactSpots, addProximityLabel, addLanternLight, showToast,
      qiFillEl, qiTextEl, questDescEl, travelToScene,
    });
  } else if (IS_TOWER) {
    populateYuanqiTower({
      scene, camera, IS_HANDPAINTED, colliders, occluderBuildings,
      interactSpots, addProximityLabel, addLanternLight, showToast,
      qiFillEl, qiTextEl, questDescEl, travelToScene, teleportPlayer,
    });
  } else {
    populateWorld();
    dressLoftInterior(loftInstance);
  }
  const sceneBtn = document.getElementById('scene-switch-btn');
  if (sceneBtn) {
    sceneBtn.textContent = IS_EXT_SCENE ? '⇄ 返回藤甲城' : '⇄ 前往湮灭森林';
    sceneBtn.addEventListener('click', () => travelToScene(IS_EXT_SCENE ? 'tengjia' : 'annihilation-forest'));
  }
  const towerBtn = document.getElementById('tower-switch-btn');
  if (towerBtn) {
    if (IS_TOWER) {
      towerBtn.style.display = 'none';
    } else {
      towerBtn.textContent = '⇄ 前往幕秦郡·元气塔';
      towerBtn.addEventListener('click', () => travelToScene('yuanqi-tower'));
    }
  }
  const tabTownBtn = document.querySelector('[data-map-tab="town"]');
  if (tabTownBtn && IS_FOREST) tabTownBtn.textContent = '湮灭森林手绘舆图';
  if (tabTownBtn && IS_TOWER) tabTownBtn.textContent = '幕秦郡·元气塔手绘舆图';
  if (loftInstance && fadeRoofs[0]) {
    fadeRoofs[0].shadowMeshes = [];
    fadeRoofs[0].wallFadeMats = fadeRoofs[0].wallFadeMats || [];
    fadeRoofs[0].wallFadeMeshes = fadeRoofs[0].wallFadeMeshes || [];
    loftInstance.traverse((obj) => {
      if (!obj.isMesh) return;
      fadeRoofs[0].shadowMeshes.push(obj);
      if (/PolishDressing|Walls|Windows|Timber|GoldTrim|Lanterns/i.test(obj.name) || (obj.parent && obj.parent.name === 'PolishDressing')) {
        if (!fadeRoofs[0].wallFadeMeshes.includes(obj)) {
          obj.material = obj.material.clone();
          fadeRoofs[0].wallFadeMats.push(obj.material);
          fadeRoofs[0].wallFadeMeshes.push(obj);
        }
      }
    });
  }
  loftFillLight = addLanternLight(new THREE.Vector3(-26.0, 3.05, 22.5), 0xffe8c8, 1.6, 14);
  addLanternLight(new THREE.Vector3(-25.6, 2.8, 23.2), 0xffe2b8, 5.4, 12);
  addLanternLight(new THREE.Vector3(-24.2, 2.4, 21.4), 0xffd0a0, 4.2, 10);
  addLanternLight(new THREE.Vector3(-27.4, 2.5, 24.0), 0xffc890, 4.0, 10);
  addLanternLight(new THREE.Vector3(-25.2, 1.8, 21.6), 0xfff0d0, 3.6, 9);
  if (!IS_EXT_SCENE) dressSlice({ scene, camera, getTerrainHeight, colliders, addLanternLight, spawnGLB, artMode: ART_MODE, spawnSprite: (opts) => spawnHandpaintedSprite(scene, camera, opts), spawnDecal: (opts) => spawnGroundDecal(scene, opts) });
  if (IS_HANDPAINTED) {
    spawnHandpaintedCharacter(scene, camera, {
      type: 'char_zhuowen',
      x: playerRoot.position.x,
      y: playerRoot.position.y,
      z: playerRoot.position.z,
      yawDeg: 35,
      name: '卓文',
      isPlayer: true,
    });
  } else {
    const pGltf = modelGltfs.get('char_zhuowen');
    if (pGltf) {
      playerModel = SkeletonUtils.clone(pGltf.scene);
      playerModel.scale.setScalar(1.36);
      playerModel.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      playerRoot.add(playerModel);
      if (pGltf.animations && pGltf.animations.length > 0) {
        playerMixer = new THREE.AnimationMixer(playerModel);
        for (const clip of pGltf.animations) {
          playerActions[clip.name] = playerMixer.clipAction(clip);
        }
        playPlayerAnim('Idle');
      }
    }
  }

  setTimeOfDay(0);
  booted = true;
  loadingVeil.classList.add('fade-out');
  setTimeout(() => loadingVeil.remove(), 450);
  animate();
}

boot();
