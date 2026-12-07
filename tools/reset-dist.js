'use strict';

/**
 * Приводит dist/ к состоянию поставки: чистый манифест на базе Material,
 * без правил и без перекрашенных иконок конкретного workspace.
 *
 * Запускается автоматически перед упаковкой (vscode:prepublish в package.json)
 * и вручную: node tools/reset-dist.js
 */

const fs = require('node:fs');
const path = require('node:path');

const { generateManifest, findMaterialManifestPath } = require('../lib/generate');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function main() {
  const material = findMaterialManifestPath(ROOT);
  if (!material) {
    console.error('Не найден vendor/material-icons.json — запустите npm run bundle');
    process.exit(1);
  }

  // Убираем всё, что нагенерировали предыдущие запуски.
  for (const sub of ['icons', 'assets']) {
    fs.rmSync(path.join(DIST, sub), { recursive: true, force: true });
  }

  const result = await generateManifest({
    materialManifestPath: material,
    outDir: DIST,
    rules: [],
    inherit: false,
    inheritedIcon: 'folder',
    ignore: [],
    maxDepth: 1,
    workspaceRoots: []
  });

  const manifest = JSON.parse(fs.readFileSync(result.manifestPath, 'utf8'));
  const leftovers = Object.keys(manifest.folderNames).filter((k) =>
    String(manifest.folderNames[k]).startsWith('rainbow-')
  );

  if (leftovers.length) {
    console.error(`Остались сгенерированные правила: ${leftovers.join(', ')}`);
    process.exit(1);
  }

  console.log(
    `dist очищен: ${Object.keys(manifest.iconDefinitions).length} иконок, ` +
      `${Object.keys(manifest.folderNames).length} имён папок, 0 правил`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
