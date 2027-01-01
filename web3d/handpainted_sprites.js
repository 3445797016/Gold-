import * as THREE from './vendor/three.module.js';

// Hand-painted 2.5D isometric sprite pack loader & billboard placer.
// All assets in this module are decorative (layer: "game_design"), never canon overrides.

const BASE_PATH = './assets/handpainted/';
const texLoader = new THREE.TextureLoader();

let manifestData = null;
const assetById = new Map();
const textureCache = new Map();
const spriteEntries = [];
const spriteMaterials = [];

// Shared soft radial contact shadow texture
let shadowTex = null;
function getContactShadowTexture() {
  if (shadowTex) return shadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0.0, 'rgba(30, 26, 18, 0.44)');
  g.addColorStop(0.55, 'rgba(30, 26, 18, 0.22)');
  g.addColorStop(1.0, 'rgba(30, 26, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  shadowTex = new THREE.CanvasTexture(c);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  return shadowTex;
}

const shadowGeo = new THREE.PlaneGeometry(1, 1);
shadowGeo.rotateX(-Math.PI / 2);

const TIME_TINTS = [
  new THREE.Color(0xffffff), // Noon
  new THREE.Color(0xffcfa2), // Dusk
  new THREE.Color(0x7c93ba), // Night
];
let currentTint = TIME_TINTS[0].clone();

export async function loadHandpaintedManifest() {
  if (manifestData) return manifestData;
  const res = await fetch(BASE_PATH + 'manifest.json');
  if (!res.ok) throw new Error('Failed to load handpainted manifest.json: ' + res.status);
  manifestData = await res.json();
  assetById.clear();
  for (const a of manifestData.assets) {
    assetById.set(a.id, a);
  }
  return manifestData;
}

export function getHandpaintedAsset(id) {
  return assetById.get(id) || null;
}

export function getHandpaintedTexture(id, repeat = false) {
  const key = id + (repeat ? ':rep' : '');
  if (textureCache.has(key)) return textureCache.get(key);
  const meta = assetById.get(id);
  const path = meta ? (BASE_PATH + meta.file) : (BASE_PATH + id);
  const tex = texLoader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  textureCache.set(key, tex);
  return tex;
}

const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camFwd = new THREE.Vector3();

/**
 * Place a camera-facing 2.5D hand-painted sprite anchored at (x, groundY, z).
 * Uses manifest pixel aspect ratio and normalized anchor [ax, ay] (top-left origin).
 */
export function spawnHandpaintedSprite(scene, camera, opts) {
  const {
    id,
    x,
    y,
    z,
    worldWidth,
    flipX = false,
    depthBias = 0,
    shadowScale = 0.72,
    noShadow = false,
    occluderList = null,
    occluderRadius = 5.5,
  } = opts;

  const meta = assetById.get(id);
  if (!meta) {
    console.warn('[handpainted] missing asset in manifest:', id);
    return null;
  }

  const aspect = meta.pixel_size.height / Math.max(1, meta.pixel_size.width);
  const worldH = worldWidth * aspect;
  const ax = flipX ? (1 - meta.anchor[0]) : meta.anchor[0];
  const ay = meta.anchor[1];

  const tex = getHandpaintedTexture(id, false);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: currentTint.clone(),
    transparent: true,
    alphaTest: 0.02,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  spriteMaterials.push(mat);

  const geo = new THREE.PlaneGeometry(worldWidth, worldH);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = {
    layer: meta.layer || 'game_design',
    assetId: id,
    footX: x,
    footY: y,
    footZ: z,
    footprint: meta.footprint,
  };

  // Orient to orthographic camera plane
  _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  _camFwd.set(0, 0, 1).applyQuaternion(camera.quaternion);

  mesh.quaternion.copy(camera.quaternion);
  if (flipX) mesh.scale.x = -1;

  mesh.position.set(x, y, z)
    .addScaledVector(_camRight, (0.5 - ax) * worldWidth)
    .addScaledVector(_camUp, (ay - 0.5) * worldH)
    .addScaledVector(_camFwd, depthBias);

  // Strict back-to-front sorting along orthographic camera view axis
  const camDepth = x * _camFwd.x + z * _camFwd.z + (opts.keepDepthOrder ? 0 : depthBias);
  mesh.renderOrder = 200 + Math.round(camDepth * 10);
  mesh.frustumCulled = true;
  scene.add(mesh);

  let shadowMesh = null;
  if (!noShadow && shadowScale > 0) {
    const smat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      depthTest: true,
      opacity: 0.85,
    });
    shadowMesh = new THREE.Mesh(shadowGeo, smat);
    const sw = worldWidth * shadowScale;
    const sd = sw * 0.62;
    shadowMesh.scale.set(sw, 1, sd);
    shadowMesh.position.set(x + 0.15, y + 0.035, z + 0.15);
    shadowMesh.renderOrder = -20;
    scene.add(shadowMesh);
  }

  if (occluderList) {
    occluderList.push({
      cx: x,
      cz: z,
      r: occluderRadius,
      mats: [mat],
      alpha: 1,
      isHandpaintedSprite: true,
    });
  }

  const entry = { id, mesh, mat, shadowMesh, x, y, z, meta };
  spriteEntries.push(entry);
  return entry;
}


const decalEntries = [];

export function spawnGroundDecal(scene, opts) {
  const {
    id,
    x,
    y = 0,
    z,
    worldWidth = 3.0,
    worldDepth = null,
    yaw = 0,
    opacity = 0.88,
    yOffset = 0.028,
    renderOrder = -30,
  } = opts;
  const meta = getHandpaintedAsset(id);
  if (!meta) return null;

  const aspect = meta.pixel_size.height / Math.max(1, meta.pixel_size.width);
  const wd = worldDepth !== null ? worldDepth : worldWidth * aspect;
  const tex = getHandpaintedTexture(id, false);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: currentTint.clone(),
    transparent: true,
    opacity,
    alphaTest: 0.02,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  spriteMaterials.push(mat);

  const geo = new THREE.PlaneGeometry(worldWidth, wd);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y + yOffset, z);
  mesh.rotation.y = yaw;
  mesh.renderOrder = renderOrder;
  mesh.userData = {
    isHandpaintedDecal: true,
    layer: meta.layer || 'game_design',
    assetId: id,
  };
  scene.add(mesh);
  const entry = { id, mesh, mat, x, y, z, meta };
  decalEntries.push(entry);
  return entry;
}

export function setHandpaintedTimeOfDay(mode) {
  currentTint.copy(TIME_TINTS[mode % TIME_TINTS.length]);
  for (const mat of spriteMaterials) {
    mat.color.copy(currentTint);
  }
}

export function getHandpaintedStats() {
  return {
    spriteCount: spriteEntries.length,
    decalCount: decalEntries.length,
    uniqueTextures: textureCache.size,
  };
}
