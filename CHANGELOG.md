# Changelog

All notable changes to this project are documented here.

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
