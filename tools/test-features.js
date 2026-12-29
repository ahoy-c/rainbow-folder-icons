'use strict';

/* Проверка новых возможностей: path-правила, наследование, detailColor, badge, свои иконки. */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const { generateManifest, findMaterialManifestPath } = require('../lib/generate');

const STAR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#000000" d="M8 1l2 4 4 .5-3 3 .8 4.5L8 11l-3.8 2 .8-4.5-3-3L6 5z"/></svg>';
const MULTI = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#FF0000" d="M0 0h5v5H0z"/><path fill="#00FF00" d="M5 5h5v5H5z"/><path fill="#0000FF" d="M10 10h5v5h-5z"/></svg>';
const PNG_1PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const TREE = [
  'src/Features/CreateRecipe/Steps',
  'src/Features/DeleteRecipe',
  'src/Other/Features/Extra',
  'src/Domain/Entities',
  'docs',
  'tests',
  'media',
  'pictures'
];

function fillsIn(svg) {
  return [...svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
}

function defSvg(manifest, dir, defId) {
  const def = manifest.iconDefinitions[defId];
  if (!def || !def.iconPath) return null;
  const abs = path.resolve(dir, def.iconPath);
  if (!fs.existsSync(abs)) return null;
  return fs.readFileSync(abs, 'utf8');
}

async function main() {
  const tmpRoot = path.join(os.tmpdir(), 'rf-test-features');
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  for (const d of TREE) fs.mkdirSync(path.join(tmpRoot, d), { recursive: true });

  const extensionPath = path.join(__dirname, '..');
  const material = findMaterialManifestPath(extensionPath);
  const outDir = path.join(tmpRoot, '_generated');

  const rules = [
    // project rules идут первыми (как их собирает extension.js)
    { name: 'CreateRecipe', path: 'src/Features/CreateRecipe', icon: 'controller', color: '#F44336', detailColor: '#FFFFFF', inheritColor: '#9C27B0' },
    { name: 'Features', icon: 'features', color: '#689F38', inheritColor: '#FF9800' },
    { name: 'Domain', icon: 'core', color: '#1976D2', noInherit: true },
    { name: 'docs', icon: 'custom:star', color: '#2196F3' },
    { name: 'tests', icon: 'custom:star', badge: true, color: '#2196F3', detailColor: '#FF0000' },
    { name: 'media', icon: 'custom:multi', color: '#2196F3' },
    { name: 'pictures', icon: 'custom:png', badge: true, color: '#689F38' }
  ];

  const customIcons = {
    'custom:star': { name: 'star.svg', kind: 'svg', svg: STAR, keepColors: false },
    'custom:multi': { name: 'multi.svg', kind: 'svg', svg: MULTI, keepColors: true },
    'custom:png': { name: 'pic.png', kind: 'img', dataUrl: PNG_1PX }
  };

  const result = await generateManifest({
    materialManifestPath: material,
    materialIconRoot: path.resolve(path.dirname(material), '..', 'icons'),
    outDir,
    rules,
    inherit: true,
    inheritedIcon: 'folder',
    ignore: ['node_modules', '.git', 'bin', 'obj'],
    maxDepth: 10,
    workspaceRoots: [tmpRoot],
    customIcons
  });

  const m = JSON.parse(fs.readFileSync(result.manifestPath, 'utf8'));
  const dir = path.dirname(result.manifestPath);
  let failed = 0;
  const check = (name, cond, note) => {
    console.log(`${cond ? 'OK  ' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`);
    if (!cond) failed++;
  };

  // 1. path-правило: Features/CreateRecipe
  const pathDef = m.folderNames['features/createrecipe'];
  const pathSvg = pathDef && defSvg(m, dir, pathDef);
  check('path rule key features/createrecipe', !!pathDef, pathDef);
  check('path rule: folder red, detail white', pathSvg && fillsIn(pathSvg).includes('#F44336') && fillsIn(pathSvg).includes('#FFFFFF'), pathSvg && fillsIn(pathSvg).join(','));

  // 2. Дочери path-правила наследуют inheritColor #9C27B0
  const stepsSvg = m.folderNames['steps'] && defSvg(m, dir, m.folderNames['steps']);
  check('Steps inherits #9C27B0', stepsSvg && fillsIn(stepsSvg).includes('#9C27B0'), m.folderNames['steps']);

  // 3. Sibling DeleteRecipe наследует цвет Features, но не цвет path-правила
  const delSvg = m.folderNames['deleterecipe'] && defSvg(m, dir, m.folderNames['deleterecipe']);
  check('DeleteRecipe inherits #FF9800 (not #F44336)', delSvg && fillsIn(delSvg).includes('#FF9800') && !fillsIn(delSvg).includes('#F44336'), delSvg && fillsIn(delSvg).join(','));

  // 4. noInherit у Domain: Entities не должен получить синий rainbow
  const entitiesDef = m.folderNames['entities'];
  const entitiesSvg = entitiesDef && defSvg(m, dir, entitiesDef);
  const entitiesIsBlue = entitiesSvg && fillsIn(entitiesSvg).includes('#1976D2');
  check('Domain noInherit: Entities не синий', !entitiesIsBlue, entitiesDef || 'нет');

  // 5. Своя SVG вместо папки
  const docsSvg = m.folderNames['docs'] && defSvg(m, dir, m.folderNames['docs']);
  check('docs: своя звезда перекрашена в #2196F3', docsSvg && fillsIn(docsSvg).includes('#2196F3'), m.folderNames['docs']);

  // 6. Своя SVG как значок на папке с detailColor #FF0000
  const testsSvg = m.folderNames['tests'] && defSvg(m, dir, m.folderNames['tests']);
  check('tests: badge папка синяя + звезда красная', testsSvg && fillsIn(testsSvg).includes('#2196F3') && fillsIn(testsSvg).includes('#FF0000'), testsSvg && fillsIn(testsSvg).join(','));

  // 7. Многоцветный SVG сохраняет оригинальные цвета
  const mediaSvg = m.folderNames['media'] && defSvg(m, dir, m.folderNames['media']);
  check('media: многоцветный SVG сохранил цвета', mediaSvg && ['#FF0000', '#00FF00', '#0000FF'].every((c) => fillsIn(mediaSvg).includes(c)), m.folderNames['media']);

  // 8. PNG как значок на папке
  const picSvg = m.folderNames['pictures'] && defSvg(m, dir, m.folderNames['pictures']);
  check('pictures: PNG-значок вставлен как image', picSvg && picSvg.includes('<image') && picSvg.includes('data:image/png'), m.folderNames['pictures']);

  console.log(`\nпапок: ${result.stats.folders}, иконок: ${result.stats.icons}`);
  console.log(result.warnings.length ? 'предупреждения: ' + result.warnings.join(' | ') : 'предупреждений нет');
  console.log(failed === 0 ? '\nИТОГ: ВСЕ НОВЫЕ ВОЗМОЖНОСТИ РАБОТАЮТ' : `\nИТОГ: ошибок ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
