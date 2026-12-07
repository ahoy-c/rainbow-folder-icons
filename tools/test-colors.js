'use strict';

/* Проверка: реальный цвет иконок и корректность наследования. */

const fs = require('node:fs');
const path = require('node:path');

const os = require('node:os');

// Манифест, который генерирует tools/test-generate.js во временной папке.
const manifestPath = path.join(os.tmpdir(), 'rf-test-ws', '_generated', 'rainbow-icons.json');
const dir = path.dirname(manifestPath);

if (!fs.existsSync(manifestPath)) {
  console.error('Сначала запусти tools/test-generate.js — он создаёт тестовый манифест.');
  process.exit(1);
}

const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function mainColor(defId) {
  const def = m.iconDefinitions[defId];
  if (!def || !def.iconPath) return { color: 'NO-DEF' };
  const p = path.resolve(dir, def.iconPath);
  if (!fs.existsSync(p)) return { color: 'NO-FILE' };
  const svg = fs.readFileSync(p, 'utf8');
  const fills = [...svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((x) => x[1]);
  if (!fills.length) return { color: 'NO-FILL' };
  return { color: fills.sort((a, b) => lum(a) - lum(b))[0], file: path.basename(p) };
}

const expectations = [
  ['features', '#689F38'],
  ['createrecipe', '#689F38'],
  ['getrecipebyid', '#689F38'],
  ['login', '#689F38'],
  ['domain', '#1976D2'],
  ['entities', '#1976D2'],
  ['valueobjects', '#1976D2'],
  ['authorization', '#F9A825'],
  ['policies', '#F9A825'],
  ['infrastructure', '#FBC02D'],
  ['persistence', '#FBC02D'],
  ['migrations', '#EC407A']
];

let bad = 0;
console.log('папка            ожидался   фактически  иконка');
console.log('-'.repeat(70));
for (const [name, want] of expectations) {
  const defId = m.folderNames[name];
  if (!defId) {
    console.log(`${name.padEnd(16)} ${want}   НЕТ ПРАВИЛА`);
    bad++;
    continue;
  }
  const { color, file } = mainColor(defId);
  const ok = color === want;
  if (!ok) bad++;
  console.log(
    `${name.padEnd(16)} ${want}   ${String(color).padEnd(10)} ${file || ''} ${ok ? '' : '  <-- НЕ СОВПАЛО'}`
  );
}

console.log('\n' + (bad === 0 ? 'Все цвета верные.' : `Ошибок: ${bad}`));
process.exit(bad === 0 ? 0 : 1);
