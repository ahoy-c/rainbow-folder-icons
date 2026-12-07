'use strict';

const vscode = require('vscode');
const fs = require('node:fs');
const path = require('node:path');

const { generateManifest, findMaterialManifestPath } = require('./lib/generate');

const THEME_ID = 'rainbow-folder-icons';

let rebuildTimer = null;
let watchers = [];
let outputChannel = null;
let isRebuilding = false;
let pendingRebuild = false;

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

function themeDir(context) {
  return path.join(context.extensionPath, 'dist');
}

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
      vscode.window.showWarningMessage(
        'Rainbow Folder Icons: Material assets are missing. Reinstall the extension.'
      );
    }

    const result = await generateManifest({
      materialManifestPath: material,
      outDir: themeDir(context),
      rules: cfg.rules,
      inherit: cfg.inherit,
      inheritedIcon: cfg.inheritedIcon,
      ignore: cfg.ignore,
      maxDepth: cfg.maxDepth,
      workspaceRoots: roots
    });

    log(
      `Done (${reason}). Folders mapped: ${result.stats.folders}, icons generated: ${result.stats.icons}.`
    );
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

async function activateTheme() {
  const current = vscode.workspace.getConfiguration('workbench').get('iconTheme');
  if (current === THEME_ID) {
    vscode.window.showInformationMessage('Rainbow Folder Icons is already active.');
    return;
  }

  await vscode.workspace
    .getConfiguration('workbench')
    .update('iconTheme', THEME_ID, vscode.ConfigurationTarget.Global);

  vscode.window.showInformationMessage(
    'Rainbow Folder Icons activated. If icons did not refresh, run "Developer: Reload Window".'
  );
}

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
      vscode.window.showInformationMessage('Rainbow Folder Icons: icons rebuilt.');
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
}

module.exports = { activate, deactivate };
