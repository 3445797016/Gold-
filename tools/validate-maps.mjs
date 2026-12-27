import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileSceneMap } from '../src/engine/mapLoader.js';
import { findPath } from '../src/engine/isoMath.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, rel), 'utf8'));
}

// 1. 校验原著地理志数据库
const atlas = readJson('data/canon/world-atlas.json');
const questIds = new Set();
for (const q of atlas.quest_nodes || []) {
  if (questIds.has(q.id)) fail(`Duplicate quest id in world-atlas.json: ${q.id}`);
  questIds.add(q.id);
}
const atlasNodeIds = new Set();
for (const n of atlas.nodes || []) {
  if (atlasNodeIds.has(n.id)) fail(`Duplicate atlas node id: ${n.id}`);
  atlasNodeIds.add(n.id);
  if (n.coordinates !== null) fail(`Atlas node ${n.id} must keep unverified coordinates as null`);
  if (!Array.isArray(n.source_chapters) || n.source_chapters.length === 0) {
    warnings.push(`Atlas node ${n.id} has empty source_chapters`);
  }
}

// 2. 校验宏观舆图
const macro = readJson('data/macro-world.json');
const layerIds = new Set(Object.keys(macro.layers || {}));
const sceneFiles = [
  'data/tengjia-city.json',
  'data/annihilation-forest.json',
  'data/duanyan-city.json',
  'data/blood-swamp.json',
  'data/sandrock-island.json',
  'data/muqin-capital.json',
];
const sceneMapById = new Map();

for (const file of sceneFiles) {
  const raw = readJson(file);
  if (sceneMapById.has(raw.id)) fail(`Duplicate scene id: ${raw.id} (${file})`);
  sceneMapById.set(raw.id, { file, raw });
}

for (const [lid, layer] of Object.entries(macro.layers || {})) {
  const localNodes = new Set();
  for (const n of layer.nodes || []) {
    if (localNodes.has(n.id)) fail(`Duplicate macro node id in ${lid}: ${n.id}`);
    localNodes.add(n.id);
    if (n.drillLayer && !layerIds.has(n.drillLayer)) {
      fail(`Dangling drillLayer "${n.drillLayer}" in macro node ${lid}.${n.id}`);
    }
    if (n.sceneId && !sceneMapById.has(n.sceneId)) {
      fail(`Dangling sceneId "${n.sceneId}" in macro node ${lid}.${n.id}`);
    }
  }
  for (const e of layer.edges || []) {
    if (!localNodes.has(e.from)) fail(`Dangling edge.from "${e.from}" in macro layer ${lid}`);
    if (!localNodes.has(e.to)) fail(`Dangling edge.to "${e.to}" in macro layer ${lid}`);
  }
}

// 3. 逐张校验 2.5D 场景：Schema、canon/game_design 分离、唯一ID、传送门引用、A* 可达性
let totalLandmarks = 0;
let reachableLandmarks = 0;

for (const { file, raw } of sceneMapById.values()) {
  for (const req of ['id', 'name', 'parent_id', 'canon', 'game_design', 'width', 'height', 'spawn', 'landmarks', 'portals']) {
    if (!(req in raw)) fail(`${file}: missing required field "${req}"`);
  }
  if (raw.canon) {
    if (raw.canon.coordinates !== null) fail(`${file}: canon.coordinates must be null (do not mix game coords into canon)`);
    if (!Array.isArray(raw.canon.source_chapters) || raw.canon.source_chapters.length === 0) {
      fail(`${file}: canon.source_chapters must be a non-empty array`);
    }
    if (!['L0', 'L1', 'L2', 'L3', 'L4'].includes(raw.canon.level)) {
      fail(`${file}: invalid canon.level "${raw.canon.level}"`);
    }
  }
  if (raw.game_design) {
    if (!raw.game_design.chunk_size || raw.game_design.chunk_size <= 0) {
      fail(`${file}: game_design.chunk_size must be positive`);
    }
  }
  if (raw.parent_id && !layerIds.has(raw.parent_id)) {
    fail(`${file}: parent_id "${raw.parent_id}" does not match any macro layer`);
  }

  for (const qid of raw.quest_triggers || []) {
    if (!questIds.has(qid)) fail(`${file}: dangling quest_trigger "${qid}"`);
  }

  const checkUnique = (arr, kind) => {
    const s = new Set();
    for (const item of arr || []) {
      if (s.has(item.id)) fail(`${file}: duplicate ${kind} id "${item.id}"`);
      s.add(item.id);
    }
  };
  checkUnique(raw.buildings, 'building');
  checkUnique(raw.npcs, 'npc');
  checkUnique(raw.portals, 'portal');
  checkUnique(raw.landmarks, 'landmark');
  checkUnique(raw.resources, 'resource');

  for (const p of raw.portals || []) {
    if (p.targetScene && !sceneMapById.has(p.targetScene)) {
      fail(`${file}: portal "${p.id}" references missing targetScene "${p.targetScene}"`);
    }
    if (p.openMacroLayer && !layerIds.has(p.openMacroLayer)) {
      fail(`${file}: portal "${p.id}" references missing openMacroLayer "${p.openMacroLayer}"`);
    }
  }

  const compiled = compileSceneMap(raw);
  for (const lm of compiled.landmarks) {
    totalLandmarks++;
    const p = findPath(compiled, raw.spawn.x, raw.spawn.y, lm.x, lm.y);
    if (p.length > 0 || (lm.x === raw.spawn.x && lm.y === raw.spawn.y)) {
      reachableLandmarks++;
    } else {
      fail(`${file}: landmark "${lm.name}" (${lm.x},${lm.y}) is UNREACHABLE from spawn (${raw.spawn.x},${raw.spawn.y})`);
    }
  }
  console.log(`CHECKED ${raw.name} (${file}) -> ${raw.canon.level}, ${compiled.landmarks.length} landmarks, ${(raw.portals || []).length} portals`);
}

console.log(`\nCanon atlas: ${atlasNodeIds.size} nodes, ${(atlas.relations || []).length} relations, ${(atlas.resources || []).length} resources, ${questIds.size} quests`);
console.log(`Macro layers: ${layerIds.size} (${[...layerIds].join(', ')})`);
console.log(`Reachability: ${reachableLandmarks}/${totalLandmarks} landmarks reachable`);
console.log(`Warnings: ${warnings.length}, Errors: ${errors.length}`);
for (const w of warnings) console.warn('  WARN:', w);
for (const e of errors) console.error('  ERROR:', e);
if (errors.length > 0) process.exit(1);
console.log('VALIDATION PASSED');
