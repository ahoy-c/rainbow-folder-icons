# Rainbow Folder Icons

**Color your folders by name — and let every subfolder inherit the color.**

Ever opened a repository and could not tell which folder belongs to which module? Rainbow Folder Icons colors folder icons by name and passes the color down to all nested subfolders, so a whole module reads as one visual block.

It brings the **Rainbow Folders** experience from Visual Studio to VS Code — with the icons you already like from **Material Icon Theme**.

![Feature folders colored green](images/screenshot-features.png)

**Install from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons)** — search for *Rainbow Folder Icons*, or grab the [.vsix from GitHub Releases](https://github.com/ahoy-c/rainbow-folder-icons/releases/latest).

---

## Everything from the UI (1.1)

No JSON editing needed — right-click a folder in the Explorer and choose **Rainbow Folders: Настроить цвет и иконку…**:

- **Localized UI** — English by default, Russian when VS Code display language is Russian.
- **Color & icon picker** — Material palette or any HEX color, 270+ bundled Material folder icons with search and live preview.
- **Custom icons** — add your own SVG or PNG, drag & drop files into the library, or import a JSON or ZIP pack. Use an icon **instead of the folder** or as a **badge on the folder**; choose the badge color manually or let the extension pick a contrasting one.
- **Smart SVG recoloring** — understands `currentColor`, `stroke`, `style="fill:…"` and named colors; multicolor SVGs keep their original colors (with a manual toggle per icon).
- **Scope** — only this folder, all folders with this name in the project, or all folders in all projects.
- **Inheritance controls** — turn inheritance off for a folder or give subfolders their own color.
- **Rules manager** — see, edit, delete, export and import all rules in one place; recent colors and icons are remembered.

Everything updates live — preview, icon grid, inheritance preview and the Explorer — and the icon theme is rebuilt automatically after every change.

Other commands: **Rainbow Folders: Правила** (rules manager and export/import) and **Rainbow Folders: Свои иконки** (custom icon library).

## Why this exists

VS Code lets you color folder icons only by **exact folder name**, one name at a time. That breaks down immediately in real projects:

```
src/Modules/Recipes/Recipes/
├── Features/
│   ├── CreateRecipe/      ← VS Code: gray, no way to color it
│   ├── DeleteRecipe/      ← gray
│   └── GetRecipeById/     ← gray
├── Domain/
└── Migrations/
```

Listing every possible folder name is not viable — `CreateRecipe`, `DeleteRecipe`, `GetRecipeById` are unique. There is no inheritance in the icon theme format.

Rainbow Folder Icons solves this by **scanning your workspace at startup** and generating an icon theme where every subfolder of `Features` gets the `Features` color. Create a new folder inside `Features` tomorrow — it becomes green automatically.

## Features

- **Everything via UI** — right-click a folder to pick colors, Material icons, custom SVG/PNG icons and badges.
- **Color by folder name**, matched at any depth in the tree.
- **Color inheritance** — subfolders take the color of the nearest ancestor that has a rule.
- **Material icons preserved** — `Migrations` keeps its pink database folder, `Infrastructure` its yellow server, `Authorization` its shield. Icons are recolored, not replaced.
- **Works with new folders** — filesystem watcher rebuilds icons on folder creation and deletion.
- **Zero configuration to start** — sensible defaults for common layered architectures.
- **Fully offline** — all icons are bundled, no network access, no telemetry.
- **Material Icon Theme is optional** — the icons ship inside this extension, so it works on a clean install.

## Getting started

1. Install the extension.
2. Accept the prompt to activate the icon theme, or run **Rainbow Folders: Activate Icon Theme** from the Command Palette.
3. Open any project. Folders are colored automatically.

If icons do not refresh immediately, run **Developer: Reload Window** once.

> The theme is generated on startup from the folders actually present in your workspace.
> A freshly installed extension shows plain folder icons until it has scanned your project.

## Configuration

```json
"rainbowFolders.rules": [
  { "name": "Features",       "icon": "features",   "color": "#689F38" },
  { "name": "Domain",         "icon": "core",       "color": "#1976D2" },
  { "name": "Authorization",  "icon": "secure",     "color": "#F9A825" },
  { "name": "Infrastructure", "icon": "server",     "color": "#FBC02D" },
  { "name": "Migrations",     "icon": "migrations", "color": "#EC407A" }
]
```

| Option | Description |
| --- | --- |
| `name` | Folder name to match. Case-insensitive. |
| `names` | Extra names that should get the same color and icon, e.g. `["feature", "features"]`. |
| `icon` | Material icon name **without** the `folder-` prefix: `features`, `core`, `secure`, `server`, `migrations`, `src`, `api`, `admin`, `database`… Defaults to a plain folder. |
| `color` | `#RRGGBB` or a Material palette name: `blue-500`, `green-700`, `purple-400`, `amber-600`… |

### Other settings

| Setting | Default | Description |
| --- | --- | --- |
| `rainbowFolders.inherit` | `true` | Color subfolders with the color of the nearest ancestor that has a rule. |
| `rainbowFolders.inheritedIcon` | `folder` | Icon used for inherited subfolders. |
| `rainbowFolders.ignore` | `node_modules`, `bin`, `obj`, … | Folder names skipped while scanning. |
| `rainbowFolders.maxDepth` | `10` | Maximum scan depth from the workspace root. |
| `rainbowFolders.autoRebuild` | `true` | Rebuild icons when folders are created or deleted. |

## How inheritance works

An explicit rule always beats inheritance.

```
src/Modules/Recipes/Recipes/
├── Features/           → green (explicit rule)
│   ├── CreateRecipe/   → green (inherited)
│   ├── Recipe/         → green (inherited)
│   └── Domain/         → BLUE (explicit rule wins over parent)
│       └── Entities/   → blue (inherited from Domain)
└── Migrations/         → pink (explicit rule)
```

If you deliberately declare a rule for a nested folder, that rule wins and its own children inherit from it.

## Commands

- **Rainbow Folders: Activate Icon Theme**
- **Rainbow Folders: Rebuild Icons**

Diagnostics are written to the **Output** panel under `Rainbow Folder Icons`.

## Adding a new folder type

No code required — just add a rule:

```json
{ "name": "Contracts", "icon": "contract", "color": "#FFFFFF" }
```

If the folder name already exists in Material Icon Theme (`contracts` does), you can omit `icon` and only override the color.

> **Tip:** solid white (`#FFFFFF`) on a two-tone folder icon flattens it, because both shades collapse to the same color. To keep depth, either pick `icon: "contract"`-style icons with a visible inner shape, or use a very light tint such as `gray-100` or `blue-gray-50`.

## Known limitations

- **One name, one color.** The icon theme format keys on the folder name only, with no path. If `Domain` appears in two modules and must be a different color in each, the first match wins and a conflict warning is logged.
- Colors apply to the **folder icon**, not to the label text.
- Very large repositories take a moment to scan; lower `maxDepth` or disable `autoRebuild` if needed.

## Credits

Icons are taken from [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) by Philipp Kief, MIT licensed, and recolored at build time. This extension bundles those icons to work fully offline.

Inspired by the **Rainbow Folders** extension for Visual Studio.

## License

MIT

---

**Links:** [Marketplace](https://marketplace.visualstudio.com/items?itemName=ahoy-c.rainbow-folder-icons) · [Repository](https://github.com/ahoy-c/rainbow-folder-icons) · [Issues](https://github.com/ahoy-c/rainbow-folder-icons/issues) · [Download .vsix](https://github.com/ahoy-c/rainbow-folder-icons/releases/latest)
