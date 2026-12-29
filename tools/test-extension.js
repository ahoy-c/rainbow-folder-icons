'use strict';

/* Интеграционный тест расширения с моком VS Code API (без запуска VS Code). */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Module = require('node:module');

const ROOT = path.join(__dirname, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const DEFAULT_RULES = PKG.contributes.configuration.properties['rainbowFolders.rules'].default;
const TMP = path.join(os.tmpdir(), 'rf-ext-test');
const WS = path.join(TMP, 'WebApplication1');
const EXT = path.join(TMP, 'ext');

let failed = 0;
const check = (name, cond, note) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'}  ${name}${note ? ' — ' + note : ''}`);
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await sleep(100);
  }
  return false;
}

async function main() {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(path.join(WS, 'Features', 'CreateRecipe', 'Steps'), { recursive: true });
  fs.mkdirSync(path.join(WS, 'Features', 'DeleteRecipe'), { recursive: true });
  fs.mkdirSync(path.join(WS, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(WS, 'tests'), { recursive: true });
  fs.mkdirSync(path.join(EXT, 'media'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'media', 'picker.html'), path.join(EXT, 'media', 'picker.html'));
  fs.copyFileSync(path.join(ROOT, 'media', 'picker.en.html'), path.join(EXT, 'media', 'picker.en.html'));
  fs.cpSync(path.join(ROOT, 'vendor'), path.join(EXT, 'vendor'), { recursive: true });

  const globalCfg = { rules: undefined };
  const projectByUri = new Map();
  const workbench = { iconTheme: undefined };
  const commands = new Map();
  const panels = [];
  const savedDialogs = [];
  let saveTarget = null;

  const uri = (p) => ({ fsPath: p, scheme: 'file', toString: () => 'file:///' + p.replace(/\\/g, '/') });
  const workspaceFolder = {
    uri: uri(WS),
    name: 'WebApplication1',
    index: 0
  };

  const workspaceState = new Map();
  const globalState = new Map();
  const stateApi = (map) => ({
    get: (k, d) => (map.has(k) ? map.get(k) : d),
    update: async (k, v) => { map.set(k, v); }
  });

  const mock = {
    Uri: {
      file: uri,
      joinPath: (base, ...parts) => uri(path.join(base.fsPath, ...parts))
    },
    ViewColumn: { Active: -1 },
    env: { language: 'ru' },
    ConfigurationTarget: { Global: 1, Workspace: 2, WorkspaceFolder: 3 },
    RelativePattern: function (base, pattern) { this.base = base; this.pattern = pattern; },
    workspace: {
      workspaceFolders: [workspaceFolder],
      getWorkspaceFolder: (u) => (u && String(u.fsPath).startsWith(WS) ? workspaceFolder : undefined),
      getConfiguration: (section, u) => ({
        get(name, def) {
          if (section === 'workbench') return workbench.iconTheme;
          if (section !== 'rainbowFolders') return def;
          if (name === 'rules') return globalCfg.rules !== undefined ? globalCfg.rules : DEFAULT_RULES;
          if (name === 'projectRules') return (u && projectByUri.has(u.fsPath)) ? projectByUri.get(u.fsPath) : (def || []);
          const defaults = { inherit: true, inheritedIcon: 'folder', ignore: [], maxDepth: 10, autoRebuild: true };
          return name in defaults ? defaults[name] : def;
        },
        async update(name, value) {
          if (section === 'workbench') { workbench.iconTheme = value; return; }
          if (name === 'rules') { globalCfg.rules = value; return; }
          if (name === 'projectRules') { projectByUri.set(u ? u.fsPath : '__default__', value); return; }
        }
      }),
      onDidChangeConfiguration: () => ({ dispose() {} }),
      onDidChangeWorkspaceFolders: () => ({ dispose() {} }),
      createFileSystemWatcher: () => ({
        onDidCreate: () => ({ dispose() {} }),
        onDidDelete: () => ({ dispose() {} }),
        dispose() {}
      })
    },
    window: {
      createOutputChannel: () => ({ appendLine() {}, dispose() {} }),
      showInformationMessage: async () => undefined,
      showWarningMessage: async () => undefined,
      showErrorMessage: async () => undefined,
      showSaveDialog: async (opts) => {
        savedDialogs.push(opts);
        return saveTarget;
      },
      createWebviewPanel: () => {
        let msgHandler = null;
        let disposeCb = null;
        const panel = {
          disposed: false,
          messages: [],
          webview: {
            html: '',
            cspSource: 'vscode-webview://test',
            onDidReceiveMessage(cb) { msgHandler = cb; return { dispose() {} }; },
            postMessage(msg) { panel.messages.push(msg); return Promise.resolve(true); }
          },
          onDidDispose(cb) { disposeCb = cb; return { dispose() {} }; },
          dispose() { panel.disposed = true; if (disposeCb) disposeCb(); },
          reveal() {},
          async emit(msg) { return msgHandler ? msgHandler(msg) : undefined; },
          get lastMessage() { return panel.messages[panel.messages.length - 1]; }
        };
        panels.push(panel);
        return panel;
      }
    },
    commands: {
      registerCommand(name, fn) { commands.set(name, fn); return { dispose() {} }; },
      executeCommand: async (name, ...args) => commands.get(name)?.(...args)
    }
  };

  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === 'vscode') return mock;
    return origLoad.apply(this, arguments);
  };

  const ext = require(path.join(ROOT, 'extension.js'));
  const context = {
    extensionPath: EXT,
    extensionUri: uri(EXT),
    globalStorageUri: uri(path.join(TMP, 'globalStorage')),
    globalState: stateApi(globalState),
    workspaceState: stateApi(workspaceState),
    subscriptions: []
  };

  ext.activate(context);
  const distReady = await waitFor(() => fs.existsSync(path.join(EXT, 'dist', 'rainbow-icons.json')));

  check('команды зарегистрированы', ['rainbowFolders.configure', 'rainbowFolders.manageRules', 'rainbowFolders.manageIcons'].every((c) => commands.has(c)));
  check('startup rebuild создал dist/rainbow-icons.json', distReady);

  // 1. Команда ПКМ по папке
  await commands.get('rainbowFolders.configure')(uri(path.join(WS, 'Features', 'CreateRecipe')));
  const picker = panels[panels.length - 1];
  check('панель создана', !!picker && picker.webview.html.length > 50000);
  check('webview: нет placeholder-ов', !picker.webview.html.includes('__ICONS__') && !picker.webview.html.includes('__PALETTE__') && !picker.webview.html.includes('__NONCE__'));
  check('webview: CSP с nonce', /script-src 'nonce-[a-zA-Z0-9]+'/.test(picker.webview.html));
  check('webview: русский шаблон при языке ru', picker.webview.html.includes('Настройка папки'));

  // 2. ready → init
  await picker.emit({ type: 'ready' });
  await sleep(50);
  const init = picker.messages.find((m) => m.type === 'init');
  check('init получен', !!init);
  check('init: mode picker', init && init.mode === 'picker');
  check('init: путь Features/CreateRecipe', init && init.path === 'Features/CreateRecipe', init && init.path);
  check('init: глобальные правила по умолчанию (5)', init && init.rules.global.length === 5, init && init.rules.global.length);
  check('init: workspacePaths содержит папку', init && init.workspacePaths.includes('Features/CreateRecipe'));
  check('init: childrenMap для Features', init && Array.isArray(init.childrenMap['Features']) && init.childrenMap['Features'].includes('CreateRecipe'));

  // 3. rulesChanged → сохраняем настройки + rebuild
  const newGlobal = [...init.rules.global, { name: 'Docs', icon: 'docs', color: '#00BCD4' }];
  const newProject = [{ name: 'CreateRecipe', path: 'Features/CreateRecipe', icon: 'controller', color: '#F44336', inheritColor: '#9C27B0' }];
  await picker.emit({ type: 'rulesChanged', globalRules: newGlobal, projectRules: newProject });
  await waitFor(() => { try { const mm = JSON.parse(fs.readFileSync(path.join(EXT, 'dist', 'rainbow-icons.json'), 'utf8')); return !!mm.folderNames['docs'] && !!mm.folderNames['features/createrecipe']; } catch (e) { return false; } });
  check('глобальные правила сохранены', Array.isArray(globalCfg.rules) && globalCfg.rules.some((r) => r.name === 'Docs'));
  check('projectRules сохранены', (projectByUri.get(WS) || []).some((r) => r.path === 'Features/CreateRecipe' && r.color === '#F44336'));
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT, 'dist', 'rainbow-icons.json'), 'utf8'));
  check('манифест: path-ключ features/createrecipe', !!manifest.folderNames['features/createrecipe']);
  check('манифест: Docs', !!manifest.folderNames['docs']);
  const pathDef = manifest.iconDefinitions[manifest.folderNames['features/createrecipe']];
  check('манифест: файл path-иконки существует', pathDef && fs.existsSync(path.resolve(EXT, 'dist', pathDef.iconPath)), pathDef && pathDef.iconPath);

  // 4. customIconsChanged → файл + rebuild
  const STAR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#000000" d="M8 1l2 4 4 .5-3 3 .8 4.5L8 11l-3.8 2 .8-4.5-3-3L6 5z"/></svg>';
  await picker.emit({ type: 'customIconsChanged', customIcons: { 'custom:star': { name: 'star.svg', kind: 'svg', svg: STAR, keepColors: false } } });
  await sleep(600);
  const iconsFile = path.join(TMP, 'globalStorage', 'custom-icons.json');
  check('custom-icons.json записан', fs.existsSync(iconsFile) && fs.readFileSync(iconsFile, 'utf8').includes('custom:star'));

  // 5. recents
  await picker.emit({ type: 'recentsChanged', recentColors: ['#F44336'], recentIcons: ['features'] });
  check('recents сохранены в workspaceState', workspaceState.get('rainbowRecents')?.colors?.[0] === '#F44336');

  // 6. saveFile
  saveTarget = uri(path.join(TMP, 'saved-rules.json'));
  await picker.emit({ type: 'saveFile', filename: 'rainbow-rules.json', content: '{"ok":true}' });
  check('файл сохранён через диалог', fs.existsSync(path.join(TMP, 'saved-rules.json')) && fs.readFileSync(path.join(TMP, 'saved-rules.json'), 'utf8') === '{"ok":true}');

  // 7. closePanel
  await picker.emit({ type: 'closePanel' });
  check('панель закрыта по closePanel', picker.disposed === true);

  // 8. manageRules / manageIcons режимы
  await commands.get('rainbowFolders.manageRules')();
  const rulesPanel = panels[panels.length - 1];
  await rulesPanel.emit({ type: 'ready' });
  await sleep(50);
  check('manageRules: mode rules', rulesPanel.messages.find((m) => m.type === 'init')?.mode === 'rules');
  await rulesPanel.emit({ type: 'closePanel' });

  await commands.get('rainbowFolders.manageIcons')();
  const libPanel = panels[panels.length - 1];
  await libPanel.emit({ type: 'ready' });
  await sleep(50);
  check('manageIcons: mode library', libPanel.messages.find((m) => m.type === 'init')?.mode === 'library');
  await libPanel.emit({ type: 'closePanel' });

  // 9. Английская локаль
  mock.env.language = 'en';
  await commands.get('rainbowFolders.configure')(uri(path.join(WS, 'docs')));
  const enPanel = panels[panels.length - 1];
  check('en: выбран английский шаблон', enPanel.webview.html.includes('Folder settings') && enPanel.webview.html.includes('Rule scope'));
  check('en: в шаблоне нет кириллицы', !/[А-Яа-яЁё]/.test(enPanel.webview.html));
  await enPanel.emit({ type: 'ready' });
  await sleep(50);
  check('en: init mode picker', enPanel.messages.find((m) => m.type === 'init')?.mode === 'picker');
  await enPanel.emit({ type: 'closePanel' });

  ext.deactivate();
  console.log(failed === 0 ? '\nИТОГ: РАСШИРЕНИЕ РАБОТАЕТ В МОКЕ VS CODE' : `\nИТОГ: ошибок ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
