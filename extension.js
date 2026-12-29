'use strict';

const vscode = require('vscode');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const { generateManifest, findMaterialManifestPath, PALETTE } = require('./lib/generate');

const THEME_ID = 'rainbow-folder-icons';

function isRussian() {
  return String((vscode.env && vscode.env.language) || 'en').toLowerCase().startsWith('ru');
}
function t(en, ru) {
  return isRussian() ? ru : en;
}
const DEFAULT_IGNORE = [
  'node_modules', '.git', '.vs', '.idea', '.vscode', 'bin', 'obj', 'dist', 'out',
  'build', 'TestResults', '.next', '__pycache__'
];

let rebuildTimer = null;
let watchers = [];
let outputChannel = null;
let isRebuilding = false;
let pendingRebuild = false;
let iconsCache = null;
let panel = null;
let panelInfo = { mode: 'picker', folder: null, relPath: '' };

function log(msg) {
  if (!outputChannel) outputChannel = vscode.window.createOutputChannel('Rainbow Folder Icons');
  outputChannel.appendLine(`[${new Date().toLocaleTimeString()}] ${msg}`);
}

function config() {
  const c = vscode.workspace.getConfiguration('rainbowFolders');
  return {
    rules: c.get('rules', []),
    inherit: c.get('inherit', true),
    inheritedIcon: c.get('inheritedIcon', 'folder'),
    ignore: c.get('ignore', []),
    maxDepth: c.get('maxDepth', 10),
    autoRebuild: c.get('autoRebuild', true)
  };
}

function collectRules() {
  const globalRules = vscode.workspace.getConfiguration('rainbowFolders').get('rules', []) || [];
  const projectRules = [];
  for (const folder of vscode.workspace.workspaceFolders || []) {
    try {
      const pr = vscode.workspace.getConfiguration('rainbowFolders', folder.uri).get('projectRules', []);
      if (Array.isArray(pr)) projectRules.push(...pr);
    } catch {
      /* ignore */
    }
  }
  // project правила идут первыми — при совпадении имени они перекрывают глобальные
  return { globalRules, projectRules, merged: [...projectRules, ...globalRules] };
}

function themeDir(context) {
  return path.join(context.extensionPath, 'dist');
}

/* ------------------------------------------------------------------ */
/*  Свои иконки (globalStorage/custom-icons.json)                      */
/* ------------------------------------------------------------------ */

function customIconsFile(context) {
  return path.join(context.globalStorageUri.fsPath, 'custom-icons.json');
}

function loadCustomIcons(context) {
  try {
    const raw = fs.readFileSync(customIconsFile(context), 'utf8');
    const data = JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    /* файла ещё нет */
  }
  return {};
}

async function saveCustomIcons(context, icons) {
  try {
    await fsp.mkdir(context.globalStorageUri.fsPath, { recursive: true });
    await fsp.writeFile(customIconsFile(context), JSON.stringify(icons || {}, null, 2), 'utf8');
  } catch (err) {
    log('Не удалось сохранить свои иконки: ' + (err && err.message ? err.message : err));
  }
}

/* ------------------------------------------------------------------ */
/*  Встроенные иконки Material для webview                             */
/* ------------------------------------------------------------------ */

function loadIcons(context) {
  if (iconsCache) return iconsCache;
  const dir = path.join(context.extensionPath, 'vendor', 'icons');
  const icons = {};
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.svg')) continue;
      const stem = f.slice(0, -4);
      if (stem === 'folder') {
        icons.folder = fs.readFileSync(path.join(dir, f), 'utf8');
        continue;
      }
      if (!stem.startsWith('folder-')) continue;
      const name = stem.slice('folder-'.length);
      if (!/^[a-z0-9-]+$/.test(name) || name.endsWith('-open')) continue;
      icons[name] = fs.readFileSync(path.join(dir, f), 'utf8');
    }
  } catch (err) {
    log('Не удалось прочитать vendor/icons: ' + (err && err.message ? err.message : err));
  }
  iconsCache = icons;
  return icons;
}

/* ------------------------------------------------------------------ */
/*  Сканирование дерева проекта для webview                            */
/* ------------------------------------------------------------------ */

async function scanProjectTree(rootPath, ignoreList, maxDepth) {
  const ignore = new Set((Array.isArray(ignoreList) && ignoreList.length ? ignoreList : DEFAULT_IGNORE).map((n) => String(n).toLowerCase()));
  const paths = [];
  const childrenMap = {};
  const limit = typeof maxDepth === 'number' && maxDepth > 0 ? maxDepth : 10;

  const walk = async (dir, rel, depth) => {
    if (depth > limit) return;
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    const subdirs = entries
      .filter((e) => e.isDirectory() && !e.isSymbolicLink() && !ignore.has(e.name.toLowerCase()))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b));
    if (!subdirs.length) return;
    childrenMap[rel] = subdirs;
    for (const name of subdirs) {
      const childRel = rel ? `${rel}/${name}` : name;
      paths.push(childRel);
      await walk(path.join(dir, name), childRel, depth + 1);
    }
  };

  await walk(rootPath, '', 1);
  return { paths, childrenMap };
}

/* ------------------------------------------------------------------ */
/*  Rebuild темы                                                        */
/* ------------------------------------------------------------------ */

async function rebuild(context, reason) {
  if (isRebuilding) {
    pendingRebuild = true;
    return;
  }
  isRebuilding = true;
  try {
    const roots = (vscode.workspace.workspaceFolders || [])
      .filter((f) => f.uri.scheme === 'file')
      .map((f) => f.uri.fsPath);

    if (roots.length === 0) {
      log('No workspace folder is open, generation skipped.');
      return;
    }

    const cfg = config();
    const material = findMaterialManifestPath(context.extensionPath);
    if (!material) {
      log('Material icon manifest not found. Using default folder icons only.');
      vscode.window.showWarningMessage('Rainbow Folder Icons: Material assets are missing. Reinstall the extension.');
    }

    const { merged } = collectRules();
    const customIcons = loadCustomIcons(context);

    const result = await generateManifest({
      materialManifestPath: material,
      outDir: themeDir(context),
      rules: merged,
      inherit: cfg.inherit,
      inheritedIcon: cfg.inheritedIcon,
      ignore: cfg.ignore,
      maxDepth: cfg.maxDepth,
      workspaceRoots: roots,
      customIcons
    });

    log(`Done (${reason}). Folders mapped: ${result.stats.folders}, icons generated: ${result.stats.icons}.`);
    for (const w of result.warnings) log('! ' + w);
  } catch (err) {
    log('Generation failed: ' + (err && err.stack ? err.stack : String(err)));
    vscode.window.showErrorMessage('Rainbow Folder Icons: ' + (err.message || err));
  } finally {
    isRebuilding = false;
    if (pendingRebuild) {
      pendingRebuild = false;
      setTimeout(() => rebuild(context, 'deferred rebuild'), 150);
    }
  }
}

function scheduleRebuild(context, reason) {
  if (rebuildTimer) clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    rebuildTimer = null;
    rebuild(context, reason);
  }, 400);
}

function isDirectory(uri) {
  try {
    return fs.statSync(uri.fsPath).isDirectory();
  } catch {
    return false;
  }
}

function disposeWatchers() {
  for (const w of watchers) {
    try {
      w.dispose();
    } catch {
      /* ignore */
    }
  }
  watchers = [];
}

function setupWatchers(context) {
  disposeWatchers();
  if (!config().autoRebuild) return;

  for (const folder of vscode.workspace.workspaceFolders || []) {
    if (folder.uri.scheme !== 'file') continue;

    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(folder, '**/*'),
      false,
      true,
      false
    );

    watcher.onDidCreate((uri) => {
      if (isDirectory(uri)) scheduleRebuild(context, 'folder created');
    });

    watcher.onDidDelete((uri) => {
      if (!path.extname(uri.fsPath)) scheduleRebuild(context, 'folder deleted');
    });

    watchers.push(watcher);
  }
}

/* ------------------------------------------------------------------ */
/*  Тема                                                                */
/* ------------------------------------------------------------------ */

async function activateTheme() {
  const current = vscode.workspace.getConfiguration('workbench').get('iconTheme');
  if (current === THEME_ID) {
    vscode.window.showInformationMessage(t('Rainbow Folder Icons is already active.', 'Rainbow Folder Icons уже активна.'));
    return;
  }

  await vscode.workspace
    .getConfiguration('workbench')
    .update('iconTheme', THEME_ID, vscode.ConfigurationTarget.Global);

  vscode.window.showInformationMessage(
    t('Rainbow Folder Icons activated. If icons did not refresh, run "Developer: Reload Window".',
      'Rainbow Folder Icons активирована. Если иконки не обновились, выполните "Developer: Reload Window".')
  );
}

/* ------------------------------------------------------------------ */
/*  Webview-панель                                                      */
/* ------------------------------------------------------------------ */

function getWebviewHtml(context) {
  const templatePath = path.join(context.extensionPath, 'media', isRussian() ? 'picker.html' : 'picker.en.html');
  let html = fs.readFileSync(templatePath, 'utf8');
  const nonce = crypto.randomBytes(16).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
  const icons = loadIcons(context);
  html = html.replace('/*__PALETTE__*/{}', JSON.stringify(PALETTE));
  html = html.replace('/*__ICONS__*/{}', JSON.stringify(icons).replace(/<\/script/gi, '<\\/script'));
  html = html.split('__NONCE__').join(nonce);
  return html;
}

async function sendInit(context, targetPanel) {
  const info = panelInfo || {};
  let folder = info.folder;
  if (!folder) folder = (vscode.workspace.workspaceFolders || [])[0] || null;

  let globalRules = [];
  let projectRules = [];
  try {
    globalRules = vscode.workspace.getConfiguration('rainbowFolders').get('rules', []) || [];
  } catch {
    globalRules = [];
  }
  if (folder) {
    try {
      projectRules = vscode.workspace.getConfiguration('rainbowFolders', folder.uri).get('projectRules', []) || [];
    } catch {
      projectRules = [];
    }
  }

  let workspacePaths = [];
  let childrenMap = {};
  if (folder) {
    const cfg = config();
    const scan = await scanProjectTree(folder.uri.fsPath, cfg.ignore, cfg.maxDepth);
    workspacePaths = scan.paths;
    childrenMap = scan.childrenMap;
  }

  const rec = context.workspaceState.get('rainbowRecents', { colors: [], icons: [] });
  targetPanel.webview.postMessage({
    type: 'init',
    mode: info.mode || 'picker',
    path: info.relPath || '',
    rules: { global: globalRules, project: projectRules },
    customIcons: loadCustomIcons(context),
    workspacePaths,
    childrenMap,
    recentColors: Array.isArray(rec.colors) ? rec.colors : [],
    recentIcons: Array.isArray(rec.icons) ? rec.icons : []
  });
}

async function applyRulesFromWebview(globalRules, projectRules) {
  await vscode.workspace
    .getConfiguration('rainbowFolders')
    .update('rules', Array.isArray(globalRules) ? globalRules : [], vscode.ConfigurationTarget.Global);

  let folder = panelInfo && panelInfo.folder;
  if (!folder) folder = (vscode.workspace.workspaceFolders || [])[0] || null;
  if (!folder) return;

  const cfg = vscode.workspace.getConfiguration('rainbowFolders', folder.uri);
  try {
    await cfg.update('projectRules', Array.isArray(projectRules) ? projectRules : [], vscode.ConfigurationTarget.WorkspaceFolder);
  } catch {
    try {
      await cfg.update('projectRules', Array.isArray(projectRules) ? projectRules : [], vscode.ConfigurationTarget.Workspace);
    } catch (err) {
      log('Не удалось сохранить projectRules: ' + (err && err.message ? err.message : err));
    }
  }
}

async function saveFileDialog(filename, content) {
  const ws = (vscode.workspace.workspaceFolders || [])[0];
  const defaultUri = ws ? vscode.Uri.joinPath(ws.uri, filename) : vscode.Uri.file(path.join(os.homedir(), filename));
  const target = await vscode.window.showSaveDialog({
    defaultUri,
    filters: { JSON: ['json'] }
  });
  if (!target) return;
  try {
    await fsp.writeFile(target.fsPath, String(content == null ? '' : content), 'utf8');
    vscode.window.showInformationMessage(t('Saved: ', 'Сохранено: ') + target.fsPath);
  } catch (err) {
    vscode.window.showErrorMessage(t('Could not save file: ', 'Не удалось сохранить файл: ') + (err && err.message ? err.message : err));
  }
}

async function handleWebviewMessage(context, sourcePanel, msg) {
  if (!msg || typeof msg !== 'object') return;
  try {
    switch (msg.type) {
      case 'ready':
        await sendInit(context, sourcePanel);
        break;
      case 'rulesChanged':
        await applyRulesFromWebview(msg.globalRules, msg.projectRules);
        await rebuild(context, 'webview');
        break;
      case 'customIconsChanged':
        await saveCustomIcons(context, msg.customIcons || {});
        await rebuild(context, 'custom icons');
        break;
      case 'recentsChanged':
        await context.workspaceState.update('rainbowRecents', {
          colors: Array.isArray(msg.recentColors) ? msg.recentColors : [],
          icons: Array.isArray(msg.recentIcons) ? msg.recentIcons : []
        });
        break;
      case 'saveFile':
        await saveFileDialog(msg.filename || 'rainbow.json', msg.content || '');
        break;
      case 'closePanel':
        if (sourcePanel) sourcePanel.dispose();
        break;
      default:
        break;
    }
  } catch (err) {
    log('Ошибка webview-сообщения: ' + (err && err.stack ? err.stack : err));
  }
}

function openPanel(context, mode, info) {
  if (panel) {
    try {
      panel.dispose();
    } catch {
      /* ignore */
    }
    panel = null;
  }

  const newPanel = vscode.window.createWebviewPanel(
    'rainbowFolders.panel',
    'Rainbow Folder Icons',
    vscode.ViewColumn.Active,
    {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
      retainContextWhenHidden: true
    }
  );

  panel = newPanel;
  panelInfo = { mode, folder: info && info.folder ? info.folder : null, relPath: info && info.relPath ? info.relPath : '' };

  newPanel.webview.onDidReceiveMessage((msg) => handleWebviewMessage(context, newPanel, msg));
  newPanel.onDidDispose(() => {
    if (panel === newPanel) panel = null;
  });
  newPanel.webview.html = getWebviewHtml(context);
}

function resolveFolderTarget(uri) {
  const workspaceFolder =
    vscode.workspace.getWorkspaceFolder(uri) || (vscode.workspace.workspaceFolders || [])[0] || null;
  if (!workspaceFolder) {
    vscode.window.showWarningMessage(t('Rainbow Folder Icons: the folder is outside the workspace.', 'Rainbow Folder Icons: папка вне рабочего пространства.'));
    return null;
  }
  const rel = path.relative(workspaceFolder.uri.fsPath, uri.fsPath).split(path.sep).join('/');
  if (!rel || rel.startsWith('..')) {
    vscode.window.showWarningMessage(t('Rainbow Folder Icons: could not resolve the folder path in the project. Right-click a folder inside the project.', 'Rainbow Folder Icons: не удалось определить путь папки в проекте. Нажмите ПКМ по папке внутри проекта.'));
    return null;
  }
  return { folder: workspaceFolder, relPath: rel };
}

/* ------------------------------------------------------------------ */
/*  activate / deactivate                                               */
/* ------------------------------------------------------------------ */

function activate(context) {
  outputChannel = vscode.window.createOutputChannel('Rainbow Folder Icons');
  context.subscriptions.push(outputChannel);

  context.subscriptions.push(
    vscode.commands.registerCommand('rainbowFolders.activate', async () => {
      await activateTheme();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('rainbowFolders.rebuild', async () => {
      await rebuild(context, 'manual');
      vscode.window.showInformationMessage(t('Rainbow Folder Icons: icons rebuilt.', 'Rainbow Folder Icons: иконки пересобраны.'));
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('rainbowFolders.configure', (uri) => {
      if (!uri || typeof uri.fsPath !== 'string') {
        vscode.window.showInformationMessage(t('Right-click a folder in the Explorer and choose "Set color & icon…".', 'Нажмите правой кнопкой по папке в Проводнике и выберите «Настроить цвет и иконку…».'));
        return;
      }
      const target = resolveFolderTarget(uri);
      if (!target) return;
      openPanel(context, 'picker', target);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('rainbowFolders.manageRules', () => {
      openPanel(context, 'rules', { folder: (vscode.workspace.workspaceFolders || [])[0] || null, relPath: '' });
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('rainbowFolders.manageIcons', () => {
      openPanel(context, 'library', { folder: (vscode.workspace.workspaceFolders || [])[0] || null, relPath: '' });
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('rainbowFolders')) {
        scheduleRebuild(context, 'settings changed');
      }
      if (e.affectsConfiguration('rainbowFolders.autoRebuild')) {
        setupWatchers(context);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      setupWatchers(context);
      scheduleRebuild(context, 'workspace folders changed');
    })
  );

  rebuild(context, 'startup').then(() => setupWatchers(context));

  const current = vscode.workspace.getConfiguration('workbench').get('iconTheme');
  if (current !== THEME_ID) {
    const KEY = 'rainbowFolders.prompted';
    if (!context.globalState.get(KEY)) {
      context.globalState.update(KEY, true);
      vscode.window
        .showInformationMessage(
          'Rainbow Folder Icons installed. Activate the colored folder icons?',
          'Activate',
          'Later'
        )
        .then((answer) => {
          if (answer === 'Activate') activateTheme();
        });
    }
  }
}

function deactivate() {
  if (rebuildTimer) clearTimeout(rebuildTimer);
  disposeWatchers();
  if (panel) {
    try {
      panel.dispose();
    } catch {
      /* ignore */
    }
    panel = null;
  }
}

module.exports = { activate, deactivate };
