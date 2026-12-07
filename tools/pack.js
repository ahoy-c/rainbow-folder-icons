'use strict';

/**
 * Сборка .vsix:
 *  1. генерирует "чистый" манифест темы (без привязки к конкретной папке);
 *  2. упаковывает расширение в zip-контейнер OPC.
 *
 * Запуск: node tools/pack.js
 */

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const { generateManifest, findMaterialManifestPath } = require('../lib/generate');

const ROOT = path.join(__dirname, '..');

const INCLUDE_DIRS = ['lib', 'dist', 'vendor'];
const INCLUDE_FILES = ['package.json', 'extension.js', 'README.md', 'LICENSE.txt'];

/* ---------------- zip writer ---------------- */

function crc32(buf) {
  if (!crc32.table) {
    const t = new Int32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    crc32.table = t;
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ crc32.table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function makeZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const d = new Date();
  const tm = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
  const dt = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);

  for (const e of entries) {
    const nb = Buffer.from(e.name, 'utf8');
    const z = zlib.deflateRawSync(e.data, { level: 9 });
    const use = z.length < e.data.length;
    const p = use ? z : e.data;
    const m = use ? 8 : 0;
    const c = crc32(e.data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(m, 8);
    local.writeUInt16LE(tm, 10);
    local.writeUInt16LE(dt, 12);
    local.writeUInt32LE(c, 14);
    local.writeUInt32LE(p.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(nb.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nb, p);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(m, 10);
    cen.writeUInt16LE(tm, 12);
    cen.writeUInt16LE(dt, 14);
    cen.writeUInt32LE(c, 16);
    cen.writeUInt32LE(p.length, 20);
    cen.writeUInt32LE(e.data.length, 24);
    cen.writeUInt16LE(nb.length, 28);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([cen, nb]));

    offset += local.length + nb.length + p.length;
  }

  const cb = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cb.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cb, end]);
}

function walk(dir, base, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, acc);
    else {
      acc.push({
        name: 'extension/' + path.relative(base, full).split(path.sep).join('/'),
        data: fs.readFileSync(full)
      });
    }
  }
}

/* ---------------- main ---------------- */

async function main() {
  const material = findMaterialManifestPath(ROOT);
  if (!material) {
    console.error('Не найден vendor/material-icons.json. Запустите tools/bundle-material.js');
    process.exit(1);
  }

  // Чистый манифест: только иконки Material, без привязки к конкретному дереву.
  // При первом запуске расширение перегенерирует его под реальную папку.
  const fresh = await generateManifest({
    materialManifestPath: material,
    outDir: path.join(ROOT, 'dist'),
    rules: [],
    inherit: false,
    inheritedIcon: 'folder',
    ignore: [],
    maxDepth: 1,
    workspaceRoots: []
  });
  console.log(`Чистый манифест: ${path.basename(fresh.manifestPath)}`);

  // Старые сгенерированные иконки не нужны в поставке.
  const iconsDir = path.join(ROOT, 'dist', 'icons');
  if (fs.existsSync(iconsDir)) fs.rmSync(iconsDir, { recursive: true, force: true });

  const entries = [];
  for (const f of INCLUDE_FILES) {
    const full = path.join(ROOT, f);
    if (fs.existsSync(full)) entries.push({ name: `extension/${f}`, data: fs.readFileSync(full) });
  }
  for (const d of INCLUDE_DIRS) {
    const full = path.join(ROOT, d);
    if (fs.existsSync(full)) walk(full, ROOT, entries);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const out = path.join(ROOT, `rainbow-folder-icons-${pkg.version}.vsix`);

  entries.push({
    name: 'extension.vsixmanifest',
    data: Buffer.from(
      `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="local.rainbow-folder-icons" Version="${pkg.version}" Publisher="local" />
    <DisplayName>${pkg.displayName}</DisplayName>
    <Description xml:space="preserve">${pkg.description}</Description>
    <GalleryFlags>Public</GalleryFlags>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
  </Assets>
</PackageManifest>`,
      'utf8'
    )
  });

  entries.push({
    name: '[Content_Types].xml',
    data: Buffer.from(
      `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="js" ContentType="application/javascript" />
  <Default Extension="svg" ContentType="image/svg+xml" />
  <Default Extension="md" ContentType="text/markdown" />
  <Default Extension="txt" ContentType="text/plain" />
  <Default Extension="vsixmanifest" ContentType="text/xml" />
</Types>`,
      'utf8'
    )
  });

  const buf = makeZip(entries);
  fs.writeFileSync(out, buf);
  console.log(`Файлов: ${entries.length}`);
  console.log(`Готово: ${out} (${(buf.length / 1048576).toFixed(2)} MB)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
