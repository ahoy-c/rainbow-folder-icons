'use strict';

/* Проверка шаблонов webview (русский и английский): подстановки, nonce, синтаксис скриптов. */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const { PALETTE } = require('../lib/generate');

let failed = 0;
const check = (name, cond, note) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`);
  if (!cond) failed++;
};

const dir = path.join(ROOT, 'vendor', 'icons');
const icons = {};
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.svg')) continue;
  const stem = f.slice(0, -4);
  if (stem === 'folder') { icons.folder = fs.readFileSync(path.join(dir, f), 'utf8'); continue; }
  if (!stem.startsWith('folder-')) continue;
  const name = stem.slice('folder-'.length);
  if (!/^[a-z0-9-]+$/.test(name) || name.endsWith('-open')) continue;
  icons[name] = fs.readFileSync(path.join(dir, f), 'utf8');
}
check('встроенных иконок больше 250', Object.keys(icons).length > 250, String(Object.keys(icons).length));

for (const file of ['picker.html', 'picker.en.html']) {
  console.log(`\n--- ${file} ---`);
  const template = fs.readFileSync(path.join(ROOT, 'media', file), 'utf8');
  check('placeholder PALETTE', template.includes('/*__PALETTE__*/{}'));
  check('placeholder ICONS', template.includes('/*__ICONS__*/{}'));
  check('placeholders NONCE', template.includes('nonce="__NONCE__"'));

  const nonce = 'TESTNONCE123';
  let html = template
    .replace('/*__PALETTE__*/{}', JSON.stringify(PALETTE))
    .replace('/*__ICONS__*/{}', JSON.stringify(icons).replace(/<\/script/gi, '<\\/script'))
    .split('__NONCE__').join(nonce);
  check('нет незаполненных placeholder', !html.includes('__PALETTE__') && !html.includes('__ICONS__') && !html.includes('__NONCE__'));

  if (file === 'picker.en.html') {
    check('английский шаблон без кириллицы', !/[А-Яа-яЁё]/.test(template));
    check('английский шаблон: основные подписи', template.includes('Folder settings') && template.includes('Paint:') && template.includes('Rule scope') && template.includes('Badge on folder'));
  } else {
    check('русский шаблон: основные подписи', template.includes('Настройка папки') && template.includes('Красить:') && template.includes('Область действия правила'));
  }

  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  check('скриптов в шаблоне: 2', scripts.length === 2, String(scripts.length));
  let syntaxOk = true;
  let note = '';
  for (let i = 0; i < scripts.length; i++) {
    try {
      new vm.Script(scripts[i][1], { filename: `${file}-script-${i}.js` });
    } catch (e) {
      syntaxOk = false;
      note += `script ${i}: ${e.message}; `;
    }
  }
  check('синтаксис обоих скриптов', syntaxOk, note);
  const allNonce = [...html.matchAll(/<script\b[^>]*nonce="([^"]+)"/gi)].map((m) => m[1]);
  check('nonce одинаковый во всех скриптах', allNonce.length === 2 && allNonce.every((n) => n === nonce), allNonce.join(','));
  check('CSP с nonce', html.includes(`script-src 'nonce-${nonce}'`));
  const bridge = scripts[1][1];
  for (const marker of ["type: 'ready'", "type: 'rulesChanged'", "type: 'customIconsChanged'", "type: 'saveFile'", "type: 'closePanel'"]) {
    check('bridge: ' + marker, bridge.includes(marker));
  }
}

// package.nls
const nlsEn = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.nls.json'), 'utf8'));
const nlsRu = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.nls.ru.json'), 'utf8'));
check('package.nls.json (en) и package.nls.ru.json (ru) на месте', Object.keys(nlsEn).length >= 5 && Object.keys(nlsRu).length === Object.keys(nlsEn).length);

console.log(failed === 0 ? '\nИТОГ: WEBVIEW ШАБЛОНЫ В ПОРЯДКЕ' : `\nИТОГ: ошибок ${failed}`);
process.exit(failed === 0 ? 0 : 1);
