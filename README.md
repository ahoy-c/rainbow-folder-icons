# Rainbow Folder Icons

**Color your folders and add icons right from the Explorer — with a visual picker, or with JSON rules if you prefer.**

Right-click any folder in VS Code, choose **Rainbow Folders: Set Color & Icon…** and a visual picker opens: pick a color, choose an icon, see the result live and press **Apply**. Rules are saved as plain settings, so you can also edit, commit or share them as JSON.

![Folder color & icon picker](images/screenshot-ui.png)

**Install from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons)** — search for *Rainbow Folder Icons*, or grab the [.vsix from GitHub Releases](https://github.com/ahoy-c/rainbow-folder-icons/releases/latest).

## Features

Everything is configured from the UI — right-click a folder in the Explorer → **Set Color & Icon…**. Rules are stored in settings as JSON, so you can also edit them by hand or share them with your team (see [Technical details](#technical-details-for-developers)):

- **Pick a color** — Material palette or any custom HEX, recent colors are remembered.
- **Pick an icon** — 270+ built-in Material folder icons with search and live preview.
- **Add your own icons** — SVG or PNG. Drag & drop files into the library, add them one by one, or import a JSON or ZIP pack. Built-in and custom icons live in separate **Built-in / Custom** tabs.
- **Instead of the folder or a badge on the folder** — choose how to use an icon when you set up a folder; the same custom icon works in both modes. Badge color can be picked manually or automatically for contrast.
- **Smart SVG recoloring** — SVGs are recolored to the folder color automatically (`currentColor`, `stroke`, inline styles and named colors are understood). Multicolor SVGs keep their original colors — toggle it per icon if you want them recolored too.
- **Three scopes** — only this folder, all folders with this name in the project, or all folders with this name in every project.
- **Inheritance** — subfolders inherit the color automatically. Turn inheritance off for a folder or give subfolders their own color.
- **Rules manager** — see, edit, delete, export and import rules in one place.
- **Live updates** — preview, icon grid, inheritance preview and the Explorer icons update after Apply; the icon theme is rebuilt automatically.
- **English / Russian UI** — follows the VS Code display language (English by default, Russian when VS Code is in Russian).
- **Works out of the box** — Material icons are bundled inside the extension, so Material Icon Theme is optional. Fully offline, no telemetry.

Other commands: **Rainbow Folders: Rules** and **Rainbow Folders: Custom Icons**.

## Custom icons

Add your own SVG or PNG icons — drag & drop files into the custom icon library, or import a JSON or ZIP pack. When you configure a folder, choose how to use the icon: **Instead of folder** or **Badge on folder** — the same icon works in both modes.

![Custom icons: your own SVG or PNG, used instead of the folder or as a badge on the folder](images/screenshot-custom-icon.png)

## Getting started

1. Install the extension.
2. Accept the prompt to activate the icon theme, or run **Rainbow Folders: Activate Icon Theme** from the Command Palette.
3. Open any project — folders are colored automatically. Right-click any folder to change its color and icon.

If icons do not refresh immediately, run **Developer: Reload Window** once.

## How inheritance works

Subfolders take the color of the nearest ancestor that has a rule, and new folders are picked up automatically.

![Inherited colors in the Explorer: subfolders of Features, Infrastructure and Migrations inherit their parent color](images/screenshot-inheritance.png)

An explicit rule always beats inheritance: if a nested folder gets its own rule, that rule wins and its children inherit from it instead.

## Technical details (for developers)

### How it works

Rainbow Folder Icons is a small JavaScript extension with no runtime dependencies. On startup it scans the workspace, collects folders and generates a VS Code icon theme (`dist/rainbow-icons.json`). Subfolders are colored during generation: each folder takes the color of the nearest ancestor that has a rule, unless it has its own rule or inheritance is disabled.

The built-in Material icons ship inside the extension and are recolored at build time, so the extension works offline and does not require Material Icon Theme to be installed. A filesystem watcher rebuilds the theme when folders are created or deleted.

### Rules and settings

Every change made in the picker is saved to these settings as JSON, so rules can also be edited by hand, committed with the project or shared with your team. Rules live in two places:

- `rainbowFolders.rules` in User settings — global rules for all projects, matched by folder name.
- `rainbowFolders.projectRules` in `.vscode/settings.json` — project rules matched by folder name or by relative path. Project rules take priority over global rules with the same name.

```json
"rainbowFolders.rules": [
  { "name": "Features",       "icon": "features",   "color": "#689F38" },
  { "name": "Domain",         "icon": "core",       "color": "#1976D2" },
  { "name": "Authorization",  "icon": "secure",     "color": "#F9A825" },
  { "name": "Infrastructure", "icon": "server",     "color": "#FBC02D" },
  { "name": "Migrations",     "icon": "migrations", "color": "#EC407A" }
]
```

Rule fields:

| Option | Description |
| --- | --- |
| `name` | Folder name to match (case-insensitive). |
| `names` | Extra names that get the same color and icon, e.g. `["feature", "features"]`. |
| `icon` | Material icon name **without** the `folder-` prefix: `features`, `core`, `secure`, `server`, `migrations`, `src`, `api`, `database`… Defaults to a plain folder. |
| `color` | `#RRGGBB` or a Material palette name: `blue-500`, `green-700`, `purple-400`, `amber-600`… |
| `path` | Relative folder path (project rules only) — applies to a single folder, e.g. `Features/CreateRecipe`. |
| `noInherit` | Subfolders do not inherit this folder's color. |
| `inheritColor` | Color inherited by subfolders (defaults to the folder color). |
| `badge` | Use the icon as a badge on top of the folder (custom icons). |
| `detailColor` | Color of the inner badge icon (overrides the automatic contrast color). |

Settings:

| Setting | Default | Description |
| --- | --- | --- |
| `rainbowFolders.inherit` | `true` | Color subfolders with the color of the nearest ancestor that has a rule. |
| `rainbowFolders.inheritedIcon` | `folder` | Icon for inherited subfolders (Material name without the `folder-` prefix). |
| `rainbowFolders.ignore` | `node_modules`, `bin`, `obj`, … | Folder names skipped while scanning. |
| `rainbowFolders.maxDepth` | `10` | Maximum scan depth from the workspace root. |
| `rainbowFolders.autoRebuild` | `true` | Rebuild icons when folders are created or deleted. |

Custom icons are stored in the extension's global storage (`custom-icons.json`); recent colors and icons are kept in workspace state. Diagnostics are written to the **Output** panel under `Rainbow Folder Icons`.

### Adding a new folder type via JSON

Add a rule to `rainbowFolders.rules` or `rainbowFolders.projectRules`:

```json
{ "name": "Contracts", "icon": "contract", "color": "#FFFFFF" }
```

If the folder name already exists in Material Icon Theme (`contracts` does), you can omit `icon` and only override the color.

> **Tip:** solid white (`#FFFFFF`) on a two-tone folder icon flattens it, because both shades collapse to the same color. To keep depth, either pick an icon like `contract` with a visible inner shape, or use a very light tint such as `gray-100` or `blue-gray-50`.

### Commands

- **Rainbow Folders: Activate Icon Theme**
- **Rainbow Folders: Rebuild Icons**
- **Rainbow Folders: Set Color & Icon…** (right-click a folder in the Explorer)
- **Rainbow Folders: Rules**
- **Rainbow Folders: Custom Icons**

### Known limitations

- **VS Code icon theme keys are limited.** `folderNames` supports only a folder name or a `parent/name` pair, so the “only this folder” scope uses the last two path segments. Paths deeper than two levels show a warning and may affect another folder with the same `parent/name` pair.
- **One name, one color.** Unless you use a per-path project rule, the same folder name gets the same color everywhere; if two rules conflict, the first match wins and a conflict warning is logged.
- Colors apply to the **folder icon**, not to the label text.
- Very large repositories take a moment to scan; lower `maxDepth` or disable `autoRebuild` if needed.

## Credits

Icons are taken from [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) by Philipp Kief, MIT licensed, and recolored at build time. This extension bundles those icons to work fully offline.

Inspired by the **Rainbow Folders** extension for Visual Studio.

## License

MIT

---

**Links:** [Marketplace](https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons) · [Repository](https://github.com/ahoy-c/rainbow-folder-icons) · [Issues](https://github.com/ahoy-c/rainbow-folder-icons/issues) · [Download .vsix](https://github.com/ahoy-c/rainbow-folder-icons/releases/latest)
