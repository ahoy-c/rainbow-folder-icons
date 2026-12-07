'use strict';

/* Проверка генератора на тестовом дереве: node tools/test-generate.js */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const { generateManifest, findMaterialManifestPath } = require('../lib/generate');

const RULES = [
  { name: 'Features', icon: 'features', color: '#689F38' },
  { name: 'Domain', icon: 'core', color: '#1976D2' },
  { name: 'Authorization', icon: 'secure', color: '#F9A825' },
  { name: 'Infrastructure', icon: 'server', color: '#FBC02D' },
  { name: 'Migrations', icon: 'migrations', color: '#EC407A' }
];

const TREE = [
  'src/Modules/Recipes/Recipes/Features/CreateRecipe',
  'src/Modules/Recipes/Recipes/Features/DeleteRecipe',
  'src/Modules/Recipes/Recipes/Features/GetRecipeById',
  'src/Modules/Recipes/Recipes/Features/GetRecipeList',
  'src/Modules/Recipes/Recipes/Features/UpdateRecipe',
  'src/Modules/Recipes/Recipes/Domain/Entities',
  'src/Modules/Recipes/Recipes/Authorization/Policies',
  'src/Modules/Recipes/Recipes/Infrastructure/Persistence',
  'src/Modules/Recipes/Recipes/Migrations',
  'src/Modules/Auth/Auth/Domain/ValueObjects',
  'src/Modules/Auth/Auth/Features/Login',
  'src/Modules/Auth/Auth/Authorization',
  'node_modules/pkg/lib',
  'bin',
  'obj'
];

async function main() {
  const tmpRoot = path.join(os.tmpdir(), 'rf-test-ws');
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  for (const dir of TREE) {
    fs.mkdirSync(path.join(tmpRoot, dir), { recursive: true });
  }

  const extensionPath = path.join(__dirname, '..');
  const material = findMaterialManifestPath(extensionPath);
  // Тесты пишут во временную папку, чтобы не загрязнять dist/ перед упаковкой.
  const outDir = path.join(tmpRoot, '_generated');

  const result = await generateManifest({
    materialManifestPath: material,
    materialIconRoot: path.resolve(path.dirname(material), '..', 'icons'),
    outDir,
    rules: RULES,
    inherit: true,
    inheritedIcon: 'folder',
    ignore: ['node_modules', '.git', 'bin', 'obj'],
    maxDepth: 10,
    workspaceRoots: [tmpRoot]
  });

  const m = JSON.parse(fs.readFileSync(result.manifestPath, 'utf8'));
  const dir = path.dirname(result.manifestPath);

  const expectations = [
    ['features', 'зелёный features'],
    ['createrecipe', 'наследует зелёный'],
    ['getrecipebyid', 'наследует зелёный'],
    ['domain', 'синий core'],
    ['entities', 'наследует синий'],
    ['valueobjects', 'наследует синий'],
    ['authorization', 'жёлтый secure'],
    ['policies', 'наследует жёлтый'],
    ['infrastructure', 'жёлтый server'],
    ['persistence', 'наследует жёлтый'],
    ['migrations', 'розовый migrations'],
    ['login', 'наследует зелёный']
  ];

  let failed = 0;
  console.log('--- назначения ---');
  for (const [name, label] of expectations) {
    const defId = m.folderNames[name];
    const def = defId && m.iconDefinitions[defId];
    let ok = false;
    let note = '';

    if (!defId) {
      note = 'НЕТ ПРАВИЛА';
    } else if (!defId.startsWith('rainbow-')) {
      note = 'осталось от Material: ' + defId;
    } else {
      const abs = path.resolve(dir, def.iconPath);
      const svg = fs.readFileSync(abs, 'utf8');
      const fill = (svg.match(/fill="(#[0-9A-Fa-f]{6})"/g) || []).pop();
      ok = fs.existsSync(abs);
      note = (fill || '').replace(/[a-z="]/g, '') + (ok ? '' : ' файла нет');
    }

    if (!ok) failed++;
    console.log(`${ok ? 'OK  ' : 'FAIL'}  ${name.padEnd(16)} ${label.padEnd(24)} ${note}`);
  }

  console.log('\n--- игнорируемые папки не должны появляться ---');
  for (const bad of ['pkg', 'lib']) {
    const hit = m.folderNames[bad];
    const isRainbow = hit && hit.startsWith('rainbow-');
    console.log(`${isRainbow ? 'FAIL' : 'OK  '}  ${bad} -> ${hit || '(нет)'}`);
    if (isRainbow) failed++;
  }

  console.log('\n--- целостность ассетов ---');
  let broken = 0;
  for (const [id, def] of Object.entries(m.iconDefinitions)) {
    const rel = def.iconPath || def.iconMaskPath;
    if (!rel) continue;
    if (!fs.existsSync(path.resolve(dir, rel))) {
      broken++;
      if (broken <= 5) console.log('MISSING', id, rel);
    }
  }
  console.log(broken === 0 ? 'OK    все ассеты на месте' : `FAIL  сломано ${broken}`);
  if (broken) failed++;

  console.log(`\nпапок размечено: ${result.stats.folders}, иконок: ${result.stats.icons}`);
  console.log(result.warnings.length ? 'предупреждения: ' + result.warnings.join(' | ') : 'предупреждений нет');
  console.log(failed === 0 ? '\nИТОГ: ВСЁ РАБОТАЕТ' : `\nИТОГ: ошибок ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
