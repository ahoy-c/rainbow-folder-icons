# Changelog

All notable changes to this project are documented here.

## [1.1.7] — 2026-12-29

### Changed

- Reworded README intro: the visual picker is the main way to configure folders, while JSON rules remain fully supported and can be edited or shared.

## [1.1.6] — 2026-12-29

### Changed

- Added an Explorer tree screenshot to the "How inheritance works" section instead of the text diagram.

## [1.1.5] — 2026-12-29

### Changed

- Replaced the picker screenshot with the English UI screenshot and added a custom-icon (Custom tab) screenshot.

## [1.1.4] — 2026-12-29

### Changed

- Marketplace description rewritten in plain language: UI-first overview with the picker screenshot, technical details moved to the end.

## [1.1.3] — 2026-12-29

### Added

- English interface localization: commands via package.nls.json / package.nls.ru.json, webview via media/picker.en.html (Russian is used when VS Code language is Russian, otherwise English).

## [1.1.2] — 2026-12-29

### Changed

- Expanded README and Marketplace description: everything is configurable from the UI, custom SVG/PNG icons, JSON/ZIP import, drag & drop, badge color and smart SVG recoloring are now described prominently.

## [1.1.1] — 2026-12-29

### Fixed

- Picker preview now resolves the inherited color for nested folders from the real workspace path (not the demo tree).

## [1.1.0] — 2026-12-29

### Added

- **Right-click folder → «Rainbow Folders: Настроить цвет и иконку…»** — a visual picker panel (color palette, Material icons, live preview, inheritance preview).
- **Scope of rules**: only this folder (path), all folders with this name in the project (rainbowFolders.projectRules in .vscode/settings.json), or all folders in all projects (rainbowFolders.rules).
- **Per-rule inheritance controls**: disable inheritance (noInherit) or set a separate color for subfolders (inheritColor).
- **Badge color**: detailColor overrides the inner badge color; light folder colors automatically switch the badge to a dark tone.
- **Custom icons library** (stored in extension globalStorage): add SVG/PNG, import JSON/ZIP, export JSON, drag & drop, use an icon either instead of the folder or as a badge on top of it; multicolor SVG keeps its original colors (with a manual toggle).
- **Rules manager**, **recent colors/icons**, rules export/import.
- Commands: **Rainbow Folders: Правила**, **Rainbow Folders: Свои иконки**.
- New generator features are covered by tests (test-features.js, test-webview.js, test-extension.js).

## [1.0.0] — 2026-12-07

First release.

### Added

- Color folder icons by folder name, matched at any depth in the workspace tree.
- Color inheritance: every subfolder takes the color of the nearest ancestor that has a rule.
- Material Icon Theme icons, recolored at generation time. `Migrations` keeps its database folder, `Infrastructure` its server, `Authorization` its shield.
- Automatic rebuild when a folder is created or deleted, plus a workspace-change listener.
- Configuration: `rainbowFolders.rules`, `rainbowFolders.inherit`, `rainbowFolders.inheritedIcon`, `rainbowFolders.ignore`, `rainbowFolders.maxDepth`, `rainbowFolders.autoRebuild`.
- Commands: **Activate Icon Theme**, **Rebuild Icons**.
- All 1261 Material icons bundled — works fully offline, Material Icon Theme does not need to be installed.
