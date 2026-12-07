'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

/* ------------------------------------------------------------------ */
/*  Палитра Material (используется для имён цветов в настройках)       */
/* ------------------------------------------------------------------ */

const PALETTE = (() => {
  const raw =
    'red-50:FFEBEE,red-100:FFCDD2,red-200:EF9A9A,red-300:E57373,red-400:EF5350,red-500:F44336,red-600:E53935,red-700:D32F2F,red-800:C62828,red-900:B71C1C,' +
    'pink-50:FCE4EC,pink-100:F8BBD0,pink-200:F48FB1,pink-300:F06292,pink-400:EC407A,pink-500:E91E63,pink-600:D81B60,pink-700:C2185B,pink-800:AD1457,pink-900:880E4F,' +
    'purple-50:F3E5F5,purple-100:E1BEE7,purple-200:CE93D8,purple-300:BA68C8,purple-400:AB47BC,purple-500:9C27B0,purple-600:8E24AA,purple-700:7B1FA2,purple-800:6A1B9A,purple-900:4A148C,' +
    'deep-purple-50:EDE7F6,deep-purple-100:D1C4E9,deep-purple-200:B39DDB,deep-purple-300:9575CD,deep-purple-400:7E57C2,deep-purple-500:673AB7,deep-purple-600:5E35B1,deep-purple-700:512DA8,deep-purple-800:4527A0,deep-purple-900:311B92,' +
    'indigo-50:E8EAF6,indigo-100:C5CAE9,indigo-200:9FA8DA,indigo-300:7986CB,indigo-400:5C6BC0,indigo-500:3F51B5,indigo-600:3949AB,indigo-700:303F9F,indigo-800:283593,indigo-900:1A237E,' +
    'blue-50:E3F2FD,blue-100:BBDEFB,blue-200:90CAF9,blue-300:64B5F6,blue-400:42A5F5,blue-500:2196F3,blue-600:1E88E5,blue-700:1976D2,blue-800:1565C0,blue-900:0D47A1,' +
    'light-blue-50:E1F5FE,light-blue-100:B3E5FC,light-blue-200:81D4FA,light-blue-300:4FC3F7,light-blue-400:29B6F6,light-blue-500:03A9F4,light-blue-600:039BE5,light-blue-700:0288D1,light-blue-800:0277BD,light-blue-900:01579B,' +
    'cyan-50:E0F7FA,cyan-100:B2EBF2,cyan-200:80DEEA,cyan-300:4DD0E1,cyan-400:26C6DA,cyan-500:00BCD4,cyan-600:00ACC1,cyan-700:0097A7,cyan-800:00838F,cyan-900:006064,' +
    'teal-50:E0F2F1,teal-100:B2DFDB,teal-200:80CBC4,teal-300:4DB6AC,teal-400:26A69A,teal-500:009688,teal-600:00897B,teal-700:00796B,teal-800:00695C,teal-900:004D40,' +
    'green-50:E8F5E9,green-100:C8E6C9,green-200:A5D6A7,green-300:81C784,green-400:66BB6A,green-500:4CAF50,green-600:43A047,green-700:388E3C,green-800:2E7D32,green-900:1B5E20,' +
    'light-green-50:F1F8E9,light-green-100:DCEDC8,light-green-200:C5E1A5,light-green-300:AED581,light-green-400:9CCC65,light-green-500:8BC34A,light-green-600:7CB342,light-green-700:689F38,light-green-800:558B2F,light-green-900:33691E,' +
    'lime-50:F9FBE7,lime-100:F0F4C3,lime-200:E6EE9C,lime-300:DCE775,lime-400:D4E157,lime-500:CDDC39,lime-600:C0CA33,lime-700:AFB42B,lime-800:9E9D24,lime-900:827717,' +
    'yellow-50:FFFDE7,yellow-100:FFF9C4,yellow-200:FFF59D,yellow-300:FFF176,yellow-400:FFEE58,yellow-500:FFEB3B,yellow-600:FDD835,yellow-700:FBC02D,yellow-800:F9A825,yellow-900:F57F17,' +
    'amber-50:FFF8E1,amber-100:FFECB3,amber-200:FFE082,amber-300:FFD54F,amber-400:FFCA28,amber-500:FFC107,amber-600:FFB300,amber-700:FFA000,amber-800:FF8F00,amber-900:FF6F00,' +
    'orange-50:FFF3E0,orange-100:FFE0B2,orange-200:FFCC80,orange-300:FFB74D,orange-400:FFA726,orange-500:FF9800,orange-600:FB8C00,orange-700:F57C00,orange-800:EF6C00,orange-900:E65100,' +
    'deep-orange-50:FBE9E7,deep-orange-100:FFCCBC,deep-orange-200:FFAB91,deep-orange-300:FF8A65,deep-orange-400:FF7043,deep-orange-500:FF5722,deep-orange-600:F4511E,deep-orange-700:E64A19,deep-orange-800:D84315,deep-orange-900:BF360C,' +
    'brown-50:EFEBE9,brown-100:D7CCC8,brown-200:BCAAA4,brown-300:A1887F,brown-400:8D6E63,brown-500:795548,brown-600:6D4C41,brown-700:5D4037,brown-800:4E342E,brown-900:3E2723,' +
    'gray-50:FAFAFA,gray-100:F5F5F5,gray-200:EEEEEE,gray-300:E0E0E0,gray-400:BDBDBD,gray-500:9E9E9E,gray-600:757575,gray-700:616161,gray-800:424242,gray-900:212121,' +
    'blue-gray-50:ECEFF1,blue-gray-100:CFD8DC,blue-gray-200:B0BEC5,blue-gray-300:90A4AE,blue-gray-400:78909C,blue-gray-500:607D8B,blue-gray-600:546E7A,blue-gray-700:455A64,blue-gray-800:37474F,blue-gray-900:263238';

  const out = { white: '#FFFFFF', black: '#000000' };
  for (const pair of raw.split(',')) {
    const [k, v] = pair.split(':');
    out[k] = '#' + v;
  }
  return out;
})();

/** Приводит "#689F38", "689f38", "green-700" к "#689F38". Возвращает null, если не распознано. */
function resolveColor(value) {
  if (!value || typeof value !== 'string') return null;
  const v = value.trim();
  const withHash = v.startsWith('#') ? v : '#' + v;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) return withHash.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash;
    return ('#' + r + r + g + g + b + b).toUpperCase();
  }
  const named = PALETTE[v.toLowerCase()];
  return named ? named.toUpperCase() : null;
}

/* ------------------------------------------------------------------ */
/*  Цветовые преобразования                                            */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  const h = resolveColor(hex);
  if (!h) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16)
  };
}

function rgbToHex({ r, g, b }) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return ('#' + c(r) + c(g) + c(b)).toUpperCase();
}

function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h, s, l };
}

function hslToRgb({ h, s, l }) {
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: hue2rgb(p, q, h + 1 / 3) * 255,
    g: hue2rgb(p, q, h) * 255,
    b: hue2rgb(p, q, h - 1 / 3) * 255
  };
}

/**
 * Перекрашивает SVG иконки.
 * Самый тёмный цвет становится целевым, остальные получают тот же оттенок,
 * сохраняя исходное соотношение светлоты (как в двухцветных иконках Material).
 */
function recolorSvg(svg, targetHex) {
  const target = hexToRgb(targetHex);
  const targetHsl = rgbToHsl(target);

  const fills = [...svg.matchAll(/fill="(#[0-9a-fA-F]{3,6})"/g)].map((m) => m[1]);
  if (fills.length === 0) return svg;

  const unique = [...new Set(fills.map((f) => resolveColor(f)))].filter(Boolean);
  const withL = unique
    .map((c) => ({ hex: c, l: rgbToHsl(hexToRgb(c)).l }))
    .sort((a, b) => a.l - b.l);

  const minL = withL[0].l;
  const map = new Map();
  for (const { hex, l } of withL) {
    const t = minL >= 0.999 ? 0 : (l - minL) / (1 - minL);
    const newL = targetHsl.l + (1 - targetHsl.l) * t;
    map.set(hex, rgbToHex(hslToRgb({ h: targetHsl.h, s: targetHsl.s, l: newL })));
  }

  return svg.replace(/fill="(#[0-9a-fA-F]{3,6})"/g, (whole, hex) => {
    const key = resolveColor(hex);
    const next = key ? map.get(key) : null;
    return next ? `fill="${next}"` : whole;
  });
}

/* ------------------------------------------------------------------ */
/*  Чтение установленного Material Icon Theme                          */
/* ------------------------------------------------------------------ */

const MATERIAL_EXT_IDS = [
  'PKief.material-icon-theme',
  'pkief.material-icon-theme'
];

function findMaterialManifestPath(extensionPath) {
  // 1. Локальная копия внутри нашего расширения (приоритет — самодостаточность).
  if (extensionPath) {
    const vendored = path.join(extensionPath, 'vendor', 'material-icons.json');
    if (fs.existsSync(vendored)) return vendored;
  }

  // 2. Установленное расширение Material.
  for (const id of MATERIAL_EXT_IDS) {
    let ext;
    try {
      // eslint-disable-next-line global-require
      ext = require('vscode').extensions.getExtension(id);
    } catch {
      ext = undefined;
    }
    if (ext) {
      const candidate = path.join(ext.extensionPath, 'dist', 'material-icons.json');
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  // 3. Резервный путь: ищем в каталоге расширений напрямую.
  const home = process.env.USERPROFILE || process.env.HOME || '';
  const roots = [
    path.join(home, '.vscode', 'extensions'),
    path.join(home, '.vscode-insiders', 'extensions'),
    path.join(home, '.vscode-server', 'extensions')
  ];
  for (const root of roots) {
    let entries = [];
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
      const candidate = path.join(root, dir, 'dist', 'material-icons.json');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Сканирование дерева и построение карты имён                        */
/* ------------------------------------------------------------------ */

const IGNORED_DEFAULT = new Set([
  'node_modules', '.git', '.vs', '.idea', '.vscode',
  'bin', 'obj', 'dist', 'out', 'build', 'testresults', '.next', '__pycache__'
]);

function buildRuleIndex(rules) {
  const index = new Map();
  rules.forEach((rule, i) => {
    const spec = { ruleIndex: i, rule };
    const names = [rule.name, ...(Array.isArray(rule.names) ? rule.names : [])];
    for (const n of names) {
      if (typeof n !== 'string' || !n.trim()) continue;
      const key = n.trim().toLowerCase();
      if (!index.has(key)) index.set(key, spec);
    }
  });
  return index;
}

/**
 * Обходит дерево и определяет эффективное правило для каждой папки.
 * Возвращает: name -> { icon, color, explicit }
 */
async function scanTree(rootPath, opts) {
  const { ruleIndex, inherit, ignore, maxDepth } = opts;
  const result = new Map();
  const conflicts = [];

  const assign = (name, entry) => {
    const key = name.toLowerCase();
    const existing = result.get(key);
    if (!existing) {
      result.set(key, entry);
      return;
    }
    if (existing.icon === entry.icon && existing.color === entry.color) return;

    if (entry.explicit && !existing.explicit) {
      result.set(key, entry);
      return;
    }
    if (!entry.explicit && existing.explicit) return;

    if (entry.explicit && existing.explicit) {
      conflicts.push({ name, kept: existing, dropped: entry });
    }
  };

  const walk = async (dirPath, depth, inheritedRule) => {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = await fsp.readdir(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    const subdirs = entries.filter((e) => e.isDirectory() && !e.isSymbolicLink());

    for (const dirent of subdirs) {
      const name = dirent.name;
      if (ignore.has(name.toLowerCase())) continue;

      const own = ruleIndex.get(name.toLowerCase());
      const effective = own ? own.rule : inheritedRule;

      if (own) {
        assign(name, {
          icon: own.rule.icon || 'folder',
          color: own.rule.color,
          explicit: true
        });
      } else if (effective && inherit) {
        assign(name, {
          icon: opts.inheritedIcon || 'folder',
          color: effective.color,
          explicit: false
        });
      }

      await walk(path.join(dirPath, name), depth + 1, effective || null);
    }
  };

  await walk(rootPath, 1, null);
  return { map: result, conflicts };
}

/* ------------------------------------------------------------------ */
/*  Генерация манифеста темы                                           */
/* ------------------------------------------------------------------ */

function toPosix(p) {
  return p.split(path.sep).join('/');
}

/** Путь от каталога темы до файла; всегда с префиксом "./" или "../". */
function relativeRef(fromDir, targetFile) {
  let rel = toPosix(path.relative(fromDir, targetFile));
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel;
}

/**
 * @returns {Promise<{manifestPath: string, stats: object, warnings: string[]}>}
 */
async function generateManifest(opts) {
  const {
    materialManifestPath,
    outDir,
    rules,
    inherit,
    inheritedIcon,
    ignore,
    maxDepth,
    workspaceRoots,
    materialIconRoot
  } = opts;
  const warnings = [];
  const base = materialManifestPath
    ? JSON.parse(await fsp.readFile(materialManifestPath, 'utf8'))
    : { iconDefinitions: {}, folderNames: {}, folderNamesExpanded: {} };

  const materialDistDir = materialManifestPath
    ? path.dirname(materialManifestPath)
    : outDir;

  const manifest = {
    iconDefinitions: {},
    folderNames: { ...(base.folderNames || {}) },
    folderNamesExpanded: { ...(base.folderNamesExpanded || {}) },
    rootFolderNames: { ...(base.rootFolderNames || {}) },
    rootFolderNamesExpanded: { ...(base.rootFolderNamesExpanded || {}) },
    fileExtensions: { ...(base.fileExtensions || {}) },
    fileNames: { ...(base.fileNames || {}) },
    languageIds: { ...(base.languageIds || {}) },
    file: base.file,
    folder: base.folder,
    folderExpanded: base.folderExpanded,
    rootFolder: base.rootFolder,
    rootFolderExpanded: base.rootFolderExpanded,
    hidesExplorerArrows: base.hidesExplorerArrows
  };

  if (base.light) {
    manifest.light = {
      folderNames: { ...(base.light.folderNames || {}) },
      folderNamesExpanded: { ...(base.light.folderNamesExpanded || {}) },
      rootFolderNames: { ...(base.light.rootFolderNames || {}) },
      rootFolderNamesExpanded: { ...(base.light.rootFolderNamesExpanded || {}) },
      fileExtensions: { ...(base.light.fileExtensions || {}) },
      fileNames: { ...(base.light.fileNames || {}) },
      languageIds: { ...(base.light.languageIds || {}) },
      file: base.light.file,
      folder: base.light.folder,
      folderExpanded: base.light.folderExpanded
    };
  }

  // 1. Переписываем пути ассетов на относительные от каталога нашей темы.
  // Vendor-манифест и иконки лежат внутри расширения, поэтому .vsix остаётся
  // самодостаточным и не ломается при обновлении или удалении Material.
  for (const [defId, def] of Object.entries(base.iconDefinitions || {})) {
    const next = { ...def };

    for (const key of ['iconPath', 'iconMaskPath']) {
      const raw = next[key];
      if (typeof raw !== 'string') continue;

      const abs = path.isAbsolute(raw) ? raw : path.resolve(materialDistDir, raw);

      // Если ассет лежит вне каталога темы, кладём его рядом с манифестом.
      // Так .vsix остаётся самодостаточным и не зависит от Material Icon Theme.
      const rel = path.relative(path.dirname(outDir), abs);
      if (rel.startsWith('..')) {
        const name = path.basename(abs);
        const target = path.join(outDir, 'assets', name);
        if (!fs.existsSync(target)) {
          try {
            await fsp.mkdir(path.dirname(target), { recursive: true });
            await fsp.copyFile(abs, target);
          } catch {
            warnings.push(`Не удалось скопировать ассет ${name}`);
          }
        }
        next[key] = `./assets/${name}`;
      } else {
        next[key] = relativeRef(outDir, abs);
      }

      if (!fs.existsSync(abs)) warnings.push(`Ассет не найден: ${raw}`);
    }

    manifest.iconDefinitions[defId] = next;
  }

  // 2. Сканируем рабочую папку.
  const ruleIndex = buildRuleIndex(rules);
  const ignoreSet = new Set(
    (Array.isArray(ignore) ? ignore : []).map((n) => String(n).toLowerCase())
  );
  if (ignoreSet.size === 0) for (const n of IGNORED_DEFAULT) ignoreSet.add(n);

  const nameAssignments = new Map();
  const allConflicts = [];

  for (const root of workspaceRoots) {
    const { map, conflicts } = await scanTree(root, {
      ruleIndex,
      inherit,
      ignore: ignoreSet,
      maxDepth: typeof maxDepth === 'number' && maxDepth > 0 ? maxDepth : 10,
      inheritedIcon
    });
    allConflicts.push(...conflicts);
    for (const [name, entry] of map) {
      const existing = nameAssignments.get(name);
      if (!existing) {
        nameAssignments.set(name, entry);
      } else if (entry.explicit && !existing.explicit) {
        nameAssignments.set(name, entry);
      }
    }
  }

  for (const c of allConflicts) {
    warnings.push(
      `Конфликт имени "${c.name}": в разных ветках разные цвета. Использован "${c.kept.color}", пропущен "${c.dropped.color}".`
    );
  }

  // 3. Создаём перекрашенные иконки.
  // Каталог icons/ создаётся лениво, только если реально есть что красить:
  // при "чистой" генерации (без правил) dist/ остаётся без лишних папок.
  const iconCache = new Map(); // `${icon}|${color}` -> { normal, open }

  const materialFolderRoot = (() => {
    // Переданный путь используем только если он реально существует.
    if (materialIconRoot && fs.existsSync(materialIconRoot)) return materialIconRoot;

    // Определяем каталог иконок по определению "folder" из манифеста.
    // Работает и для установленного Material, и для vendor-раскладки.
    const sample = (base.iconDefinitions || {})['folder'] ||
      (base.iconDefinitions || {})['folder-features'];
    if (sample) {
      const rel = sample.iconPath || sample.iconMaskPath;
      if (typeof rel === 'string') {
        const abs = path.isAbsolute(rel) ? rel : path.resolve(materialDistDir, rel);
        return path.dirname(abs);
      }
    }
    return materialManifestPath ? path.resolve(materialDistDir, '..', 'icons') : null;
  })();

  const materialIconFile = (iconName) => {
    if (!materialFolderRoot) return null;
    const stem = iconName === 'folder' ? 'folder' : `folder-${iconName}`;
    const normal = path.join(materialFolderRoot, `${stem}.svg`);
    const open = path.join(materialFolderRoot, `${stem}-open.svg`);
    if (!fs.existsSync(normal)) return null;
    return { normal, open: fs.existsSync(open) ? open : normal };
  };

  const ensureIcon = async (iconName, color) => {
    const key = `${iconName}|${color}`;
    if (iconCache.has(key)) return iconCache.get(key);

    const src = materialIconFile(iconName) ||
      (iconName === 'folder' && materialFolderRoot
        ? (() => {
            const n = path.join(materialFolderRoot, 'folder.svg');
            if (!fs.existsSync(n)) return null;
            const o = path.join(materialFolderRoot, 'folder-open.svg');
            return { normal: n, open: fs.existsSync(o) ? o : n };
          })()
        : null);

    const slug = `${iconName.replace(/[^a-z0-9-]/gi, '')}-${color.replace('#', '').toLowerCase()}`;
    const defId = `rainbow-${slug}`;
    const defIdOpen = `rainbow-${slug}-open`;

    if (!src) {
      warnings.push(`Иконка "${iconName}" не найдена в Material Icon Theme — используется стандартная папка.`);
      iconCache.set(key, { defId: manifest.folder || 'folder', defIdOpen: manifest.folderExpanded || manifest.folder || 'folder' });
      return iconCache.get(key);
    }

    const writeOne = async (srcFile, targetDefId, suffix) => {
      const svg = await fsp.readFile(srcFile, 'utf8');
      const recolored = recolorSvg(svg, color);
      const fileName = `folder-${slug}${suffix}.svg`;
      const iconsDir = path.join(outDir, 'icons');
      await fsp.mkdir(iconsDir, { recursive: true });
      await fsp.writeFile(path.join(iconsDir, fileName), recolored, 'utf8');
      manifest.iconDefinitions[targetDefId] = { iconPath: `./icons/${fileName}` };
      return targetDefId;
    };

    await writeOne(src.normal, defId, '');
    await writeOne(src.open, defIdOpen, '-open');

    const entry = { defId, defIdOpen };
    iconCache.set(key, entry);
    return entry;
  };

  // 4. Назначаем имена.
  for (const [name, entry] of nameAssignments) {
    const color = resolveColor(entry.color);
    if (!color) {
      warnings.push(`Не удалось разобрать цвет "${entry.color}" для папки "${name}".`);
      continue;
    }
    const { defId, defIdOpen } = await ensureIcon(entry.icon, color);
    manifest.folderNames[name] = defId;
    manifest.folderNamesExpanded[name] = defIdOpen;
    if (manifest.light) {
      manifest.light.folderNames[name] = defId;
      manifest.light.folderNamesExpanded[name] = defIdOpen;
    }
  }

  // 5. Пишем манифест (атомарно, чтобы watcher не прочитал половину файла).
  const manifestPath = path.join(outDir, 'rainbow-icons.json');
  const tmp = manifestPath + '.tmp';
  await fsp.writeFile(tmp, JSON.stringify(manifest, null, 2), 'utf8');
  await fsp.rename(tmp, manifestPath);

  return {
    manifestPath,
    warnings,
    stats: {
      folders: nameAssignments.size,
      icons: iconCache.size,
      material: materialManifestPath || 'не найден'
    }
  };
}

module.exports = {
  PALETTE,
  resolveColor,
  recolorSvg,
  generateManifest,
  findMaterialManifestPath
};
