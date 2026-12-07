'use strict';

/**
 * Подготовка пакета: копирует SVG-ассеты Material Icon Theme и манифест
 * внутрь расширения, чтобы .vsix был самодостаточным.
 *
 * Запуск: node tools/bundle-material.js
 * Результат: vendor/material-icons.json + vendor/icons/*.svg
 */

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.USERPROFILE || process.env.HOME || '';

function findMaterialRoot() {
  const candidates = [
    path.join(HOME, '.vscode', 'extensions'),
    path.join(HOME, '.vscode-insiders', 'extensions'),
    path.join(HOME, '.vscode-server', 'extensions')
  ];

  for (const root of candidates) {
    let entries;
    try {
      entries = fs.readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    const dirs = entries
      .filter((e) => e.isDirectory() && /^pkief\.material-icon-theme-/i.test(e.name))
      .map((e) => e.name)
      .sort()
      .reverse();

    for (const dir of dirs) {
      const manifest = path.join(root, dir, 'dist', 'material-icons.json');
      if (fs.existsSync(manifest)) {
        return { root: path.join(root, dir), manifest };
      }
    }
  }
  return null;
}

function main() {
  const found = findMaterialRoot();
  if (!found) {
    console.error('Material Icon Theme не найден в каталоге расширений VS Code.');
    process.exit(1);
  }

  const vendorDir = path.join(__dirname, '..', 'vendor');
  const vendorIcons = path.join(vendorDir, 'icons');
  fs.mkdirSync(vendorIcons, { recursive: true });

  const raw = JSON.parse(fs.readFileSync(found.manifest, 'utf8'));
  const iconsRoot = path.join(found.root, 'icons');
  const distDir = path.dirname(found.manifest);

  let copied = 0;
  let missing = 0;

  for (const def of Object.values(raw.iconDefinitions || {})) {
    for (const key of ['iconPath', 'iconMaskPath']) {
      const rel = def[key];
      if (typeof rel !== 'string') continue;

      const abs = path.isAbsolute(rel) ? rel : path.resolve(distDir, rel);
      const name = path.basename(abs);
      const target = path.join(vendorIcons, name);

      if (!fs.existsSync(abs)) {
        missing++;
        continue;
      }
      if (!fs.existsSync(target)) {
        fs.copyFileSync(abs, target);
        copied++;
      }

      // Переписываем путь так, чтобы он был валиден внутри vendor/.
      def[key] = `./icons/${name}`;
    }
  }

  // Манифест-источник храним как есть; пути в нём относительны dist/,
  // а наш генератор разрешает их через materialDistDir.
  fs.writeFileSync(
    path.join(vendorDir, 'material-icons.json'),
    JSON.stringify(raw, null, 0),
    'utf8'
  );

  // Сообщаем, где лежат иконки, чтобы генератор мог их найти без установленного расширения.
  fs.writeFileSync(
    path.join(vendorDir, 'source.json'),
    JSON.stringify(
      {
        vendor: true,
        iconDir: 'icons',
        manifest: 'material-icons.json',
        fromVersion: path.basename(found.root)
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(`Скопировано иконок: ${copied}, отсутствует: ${missing}`);
  console.log(`Каталог: ${vendorDir}`);
}

main();
