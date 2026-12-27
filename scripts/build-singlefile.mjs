import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist');
fs.mkdirSync(outDir, { recursive: true });

function read(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

// 去除 ESM import/export 以便安全拼装成零依赖单文件 classic script（在 file:// 与沙盒 iframe 内均可直接运行）
function stripModuleSyntax(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:async\s+)?function|class|const|let|var)/gm, '');
}

const html = read('index.html');
const css = read('src/styles.css');

const dataBundle = {
  'macro-world': JSON.parse(read('data/macro-world.json')),
  'tengjia-city': JSON.parse(read('data/tengjia-city.json')),
  'annihilation-forest': JSON.parse(read('data/annihilation-forest.json')),
  'duanyan-city': JSON.parse(read('data/duanyan-city.json')),
  'blood-swamp': JSON.parse(read('data/blood-swamp.json')),
  'sandrock-island': JSON.parse(read('data/sandrock-island.json')),
  'muqin-capital': JSON.parse(read('data/muqin-capital.json')),
  'canon-atlas': JSON.parse(read('data/canon/world-atlas.json')),
};

const jsParts = [
  `window.__MAP_DATA__ = ${JSON.stringify(dataBundle)};`,
  stripModuleSyntax(read('src/engine/isoMath.js')),
  stripModuleSyntax(read('src/engine/mapLoader.js')),
  stripModuleSyntax(read('src/engine/isoRenderer.js')),
  stripModuleSyntax(read('src/engine/macroRenderer.js')),
  stripModuleSyntax(read('src/ui/dialogs.js')),
  stripModuleSyntax(read('src/main.js')),
];

const bundledJs = `(() => {\n'use strict';\n${jsParts.join('\n\n')}\n})();`;

const output = html
  .replace('<link rel="stylesheet" href="./src/styles.css" />', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="./src/main.js"></script>', `<script>\n${bundledJs}\n</script>`);

const outPath = path.join(outDir, 'shenhun-map-25d.html');
fs.writeFileSync(outPath, output, 'utf8');
console.log(`Built single-file bundle: ${outPath} (${(Buffer.byteLength(output) / 1024).toFixed(1)} KB)`);
