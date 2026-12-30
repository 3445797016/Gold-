import * as THREE from 'three';
import { getHandpaintedAsset, getHandpaintedTexture } from './handpainted_sprites.js';

const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camFwd = new THREE.Vector3();

const charEntries = [];
const charMaterials = [];

const TIME_TINTS = [
  new THREE.Color(0xffffff), // Noon
  new THREE.Color(0xffcfa2), // Dusk
  new THREE.Color(0x88a0c8), // Night (slightly brighter than buildings so characters remain readable)
];
let currentTint = TIME_TINTS[0].clone();

let contactShadowTex = null;
function getCharShadowTexture() {
  if (contactShadowTex) return contactShadowTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(12, 16, 12, 0.56)');
  g.addColorStop(0.58, 'rgba(12, 16, 12, 0.24)');
  g.addColorStop(1.0, 'rgba(12, 16, 12, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  contactShadowTex = new THREE.CanvasTexture(c);
  return contactShadowTex;
}

let ringTex = null;
function getSelectionRingTexture() {
  if (ringTex) return ringTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(246, 214, 126, 0.95)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(84, 232, 204, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 38, 0, Math.PI * 2);
  ctx.stroke();
  ringTex = new THREE.CanvasTexture(c);
  return ringTex;
}

const shadowGeo = new THREE.PlaneGeometry(1, 1);
shadowGeo.rotateX(-Math.PI / 2);

const CHAR_HEIGHTS = {
  char_zhuowen: 2.28,
  char_chuner: 2.14,
  char_heiyuwei: 2.46,
  char_elder: 2.30,
  char_merchant: 2.24,
};

/**
 * Spawn a hand-painted 2.5D character billboard with 4-direction support (SE/SW/NE/NW),
 * procedural idle breathing + walk bob/sway/squash-stretch, soft contact shadow,
 * optional interactable selection ring, and live depth-sorting against building sprites.
 */
export function spawnHandpaintedCharacter(scene, camera, opts) {
  const {
    type,
    x = 0,
    y = 0,
    z = 0,
    yawDeg = 0,
    name = '',
    isPlayer = false,
  } = opts;

  const seId = `${type}_se`;
  const neId = `${type}_ne`;
  const metaSe = getHandpaintedAsset(seId);
  const metaNe = getHandpaintedAsset(neId);
  if (!metaSe) {
    console.warn('[handpainted_characters] missing asset:', seId);
    return null;
  }

  const texSe = getHandpaintedTexture(seId, false);
  const texNe = metaNe ? getHandpaintedTexture(neId, false) : texSe;

  const worldH = CHAR_HEIGHTS[type] || 2.26;
  const aspectSe = metaSe.pixel_size.width / Math.max(1, metaSe.pixel_size.height);
  const worldW = worldH * aspectSe;

  const mat = new THREE.MeshBasicMaterial({
    map: texSe,
    color: currentTint.clone(),
    transparent: true,
    alphaTest: 0.04,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  charMaterials.push(mat);

  const geo = new THREE.PlaneGeometry(worldW, worldH);
  // Shift pivot to feet (anchor y ≈ 0.94 from top)
  const ay = metaSe.anchor ? metaSe.anchor[1] : 0.94;
  geo.translate(0, (ay - 0.5) * worldH, 0);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.quaternion.copy(camera.quaternion);
  mesh.frustumCulled = false;
  mesh.userData = { isHandpaintedChar: true, charType: type, name, isPlayer };
  scene.add(mesh);

  const smat = new THREE.MeshBasicMaterial({
    map: getCharShadowTexture(),
    transparent: true,
    depthWrite: false,
    depthTest: true,
    opacity: 0.85,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, smat);
  const sw = Math.max(1.05, worldW * 0.95);
  shadowMesh.scale.set(sw, 1, sw * 0.65);
  shadowMesh.renderOrder = -15;
  scene.add(shadowMesh);

  let ringMesh = null;
  let ringMat = null;
  if (!isPlayer) {
    ringMat = new THREE.MeshBasicMaterial({
      map: getSelectionRingTexture(),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      depthTest: true,
    });
    ringMesh = new THREE.Mesh(shadowGeo, ringMat);
    ringMesh.scale.set(1.55, 1, 1.55);
    ringMesh.renderOrder = -12;
    scene.add(ringMesh);
  }

  const rad = THREE.MathUtils.degToRad(yawDeg);
  const entry = {
    type,
    name,
    isPlayer,
    mesh,
    mat,
    texSe,
    texNe,
    shadowMesh,
    ringMesh,
    ringMat,
    worldW,
    worldH,
    x,
    y,
    z,
    dirX: Math.sin(rad),
    dirZ: Math.cos(rad),
    walkPhase: Math.random() * Math.PI * 2,
    idlePhase: Math.random() * Math.PI * 2,
    isMoving: false,
    highlighted: false,
    facingLabel: 'SE',
  };

  charEntries.push(entry);
  updateSingleCharacter(entry, camera, 0, false, false);
  return entry;
}

function updateSingleCharacter(entry, camera, dt, isMoving, isInteracting) {
  _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  _camFwd.set(0, 0, 1).applyQuaternion(camera.quaternion);

  // Determine 4-direction isometric facing from world facing vector (dirX, dirZ)
  const rightDot = entry.dirX * _camRight.x + entry.dirZ * _camRight.z;
  const fwdDot = entry.dirX * _camFwd.x + entry.dirZ * _camFwd.z;
  const useBack = fwdDot < -0.05;
  const flipX = rightDot < -0.02;

  const targetTex = useBack ? entry.texNe : entry.texSe;
  if (entry.mat.map !== targetTex) {
    entry.mat.map = targetTex;
    entry.mat.needsUpdate = true;
  }
  entry.facingLabel = (useBack ? 'N' : 'S') + (flipX ? 'W' : 'E');

  // Procedural animation (idle breathe, walk bob/squash/sway, interact bow)
  entry.idlePhase += dt * 2.3;
  let bobY = 0;
  let sx = 1;
  let sy = 1;
  let sway = 0;

  if (isMoving) {
    entry.walkPhase += dt * 11.5;
    const s = Math.sin(entry.walkPhase);
    bobY = Math.abs(s) * 0.14;
    sy = 1 + Math.abs(s) * 0.038 - 0.018;
    sx = 1 - Math.abs(s) * 0.024 + 0.012;
    sway = s * 0.048;
  } else if (isInteracting) {
    const b = Math.sin(entry.idlePhase * 3.0) * 0.5 + 0.5;
    sy = 1 - b * 0.04;
    sx = 1 + b * 0.02;
    sway = (flipX ? -1 : 1) * b * 0.05;
  } else {
    const br = Math.sin(entry.idlePhase);
    sy = 1 + br * 0.014;
    sx = 1 - br * 0.007;
  }

  entry.mesh.quaternion.copy(camera.quaternion);
  if (sway !== 0) {
    entry.mesh.rotateZ(sway);
  }
  entry.mesh.scale.set(flipX ? -sx : sx, sy, 1);

  entry.mesh.position.set(entry.x, entry.y, entry.z)
    .addScaledVector(_camUp, bobY);

  // Depth-sort identically to handpainted_sprites.js (200 + round(camDepth * 10))
  const camDepth = entry.x * _camFwd.x + entry.z * _camFwd.z;
  entry.mesh.renderOrder = 200 + Math.round(camDepth * 10);

  entry.shadowMesh.position.set(entry.x + 0.08, entry.y + 0.032, entry.z + 0.08);
  const shScale = isMoving ? 0.92 : 1.0;
  const sw = Math.max(1.05, entry.worldW * 0.95) * shScale;
  entry.shadowMesh.scale.set(sw, 1, sw * 0.65);

  if (entry.ringMesh && entry.ringMat) {
    entry.ringMesh.position.set(entry.x, entry.y + 0.042, entry.z);
    const targetOp = entry.highlighted ? 0.85 : 0.0;
    entry.ringMat.opacity += (targetOp - entry.ringMat.opacity) * Math.min(1, dt * 10 + 0.2);
    entry.ringMesh.visible = entry.ringMat.opacity > 0.02;
    if (entry.ringMesh.visible) {
      const rp = 1.5 + Math.sin(entry.idlePhase * 2.2) * 0.1;
      entry.ringMesh.scale.set(rp, 1, rp);
      entry.ringMesh.rotation.y += dt * 0.9;
    }
  }
}

export function updateHandpaintedCharacters(camera, dt, playerState, activeInteractId) {
  for (const entry of charEntries) {
    if (entry.isPlayer && playerState) {
      entry.x = playerState.x;
      entry.y = playerState.y;
      entry.z = playerState.z;
      if (playerState.dirX !== undefined && playerState.dirZ !== undefined) {
        entry.dirX = playerState.dirX;
        entry.dirZ = playerState.dirZ;
      }
      entry.isMoving = !!playerState.isMoving;
      updateSingleCharacter(entry, camera, dt, entry.isMoving, !!playerState.isInteracting);
    } else {
      entry.highlighted = Boolean(activeInteractId && entry.name === activeInteractId);
      updateSingleCharacter(entry, camera, dt, false, false);
    }
  }
}

export function setHandpaintedCharTimeOfDay(mode) {
  currentTint.copy(TIME_TINTS[mode % TIME_TINTS.length]);
  for (const mat of charMaterials) {
    mat.color.copy(currentTint);
  }
}

export function getHandpaintedCharStats() {
  return {
    characterCount: charEntries.length,
    playerFacing: charEntries.find((e) => e.isPlayer)?.facingLabel || null,
  };
}
