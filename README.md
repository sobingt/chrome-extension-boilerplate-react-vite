<div align="center">

# Chrome Extension Boilerplate — React + Vite + TypeScript

![](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![](https://img.shields.io/badge/Typescript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

A fork of [Jonghakseo/chrome-extension-boilerplate-react-vite][upstream], brought up to a
current toolchain.

</div>

[upstream]: https://github.com/Jonghakseo/chrome-extension-boilerplate-react-vite

---

## What this fork changes

This is the upstream boilerplate with its dependencies pulled forward and the breakage
that caused repaired. Nothing about its purpose or structure has changed — it is still a
general-purpose Chrome/Firefox extension starter.

### Toolchain

| | Upstream | Here |
|---|---|---|
| Vite | 6.3.6 | **8.2.2** — bundles with Rolldown |
| Tailwind | 3.4.17 | **4.3.3** — CSS-first config |
| ESLint | 9.27 | **10.9.1** |
| turbo | 2.5.3 | **2.10.12** |
| TypeScript | 5.8.3 | **5.9.3** |
| React | 19.1 | **19.2.8** |
| `@types/chrome` | 0.0.323 | **0.2.7** |
| Node (`.nvmrc`) | 22.15.1 | **25.9.0** |

Every leaf dependency was moved to its current release as well.

### Tailwind v4 migration

The `tailwind.config.ts` files are gone, along with the `@extension/tailwindcss-config`
package. Stylesheets now declare their own sources:

```css
@import '@extension/ui/global.css';
@source '../../**/*.tsx';
```

The [`@tailwindcss/vite`](https://tailwindcss.com/docs/installation/using-vite) plugin is
registered once in
[`withPageConfig`](packages/vite-config/lib/with-page-config.ts), so every page gets
Tailwind with no per-page setup.

**Content scripts no longer call Tailwind's private CLI.** Upstream imported
`tailwindcss/lib/cli/build` to compile shadow-DOM CSS in a separate pass — an internal
path that v4 removed. Each content script now imports its own stylesheet with `?inline`
and hands the string to `initAppWithShadow`. A dead `build-content-script.ts` helper that
did the same thing and was never exported went with it.

### Bugs fixed

Three latent bugs the newer tooling exposed. All predate this fork.

1. **`@extension/ui` was typed at raw source.** Its `package.json` pointed `types` at
   `index.ts`, so every page importing it tried to resolve the UI package's own `@/` path
   aliases against its own tsconfig and failed. `pnpm type-check` was broken on a clean
   checkout. It now ships the declarations its `ready` script already builds.

2. **Dev-mode i18n substituted the wrong placeholder index.** `i18n-dev.ts` used
   `` `$${idx++}` `` inside a `reduce`, where the post-increment is discarded — so it
   replaced `$0` while locale files and `chrome.i18n.getMessage` both use 1-based `$1`.
   Substitutions silently did nothing in dev and worked in prod.

3. **`useStorage` read a ref during render.** `eslint-plugin-react-hooks@7` flags this
   correctly. The flag tracked whether a *storage* had settled, not anything per-component,
   so it moved to a module-level `WeakSet` beside the storage map.

### TypeScript 7

Tried, then reverted. TS 7 (the Go-native compiler) type-checks this repo about three
times faster, but `typescript-eslint` throws
`"typescript-eslint does not support TS 7.0"` on load, taking linting down across all 19
packages.

The tsconfigs keep their TS 7-compatible shape, so the switch is a one-line change later:

- no `baseUrl` (removed in TS 7)
- `paths` targets written relative (`./src/*`, not `src/*`)
- asset modules declared in [`packages/tsconfig/assets.d.ts`](packages/tsconfig/assets.d.ts),
  since TS 7 rejects undeclared side-effect imports like `import './index.css'`

Track [typescript-eslint#10940][tsel].

[tsel]: https://github.com/typescript-eslint/typescript-eslint/issues/10940

### Other

- `chrome-extension`'s `ready` script now runs `tsc -b --force`. Without it, an unrelated
  shared input can make `tsc -b` declare the project up to date and silently keep a stale
  `manifest.js`, so edits to `manifest.ts` never reach `manifest.json`.
- `autoprefixer` and the per-page `postcss` blocks are gone; Tailwind v4 handles it.

---

## Installation

1. Clone this repository
2. Use the Node version in `.nvmrc` (`nvm use`) — [nvm](https://github.com/nvm-sh/nvm)
3. Edit `packages/i18n/locales/<locale>/messages.json` — change the `message` fields of
   `extensionName` and `extensionDescription` (leave `description` alone)
4. `npm install -g pnpm`
5. `pnpm install`
6. `pnpm update-version <version>` to set your extension's version

> [!IMPORTANT]
> On Windows, use WSL with a Linux distribution installed.
> [Installation guide](https://learn.microsoft.com/en-us/windows/wsl/install)

### Editor setup

**VS Code** — install the [ESLint][vsc-eslint] and [Prettier][vsc-prettier] extensions.
For imports to resolve under WSL, connect with [Remote - WSL][vsc-wsl].

**WebStorm** — configure [ESLint][ws-eslint] and [Prettier][ws-prettier]. Optionally
enable *Optimize imports* and *Reformat code* under
`Settings | Tools | Actions on Save`.

[vsc-eslint]: https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint
[vsc-prettier]: https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode
[vsc-wsl]: https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-wsl
[ws-eslint]: https://www.jetbrains.com/help/webstorm/eslint.html
[ws-prettier]: https://prettier.io/docs/en/webstorm.html

### Chrome

1. `pnpm dev` (development) or `pnpm build` (production)
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. **Load unpacked** → select the `dist` directory

### Firefox

1. `pnpm dev:firefox` or `pnpm build:firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. **Load Temporary Add-on...** → select `dist/manifest.json`

> [!NOTE]
> Firefox add-ons loaded this way are temporary — they disappear when the browser closes
> and must be reloaded each launch.

---

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Build in watch mode with HMR |
| `pnpm build` | Production build into `dist/` |
| `pnpm zip` | Build, then package into `dist-zip/` |
| `pnpm type-check` | `tsc --noEmit` across every package |
| `pnpm lint` / `pnpm lint:fix` | ESLint across every package |
| `pnpm e2e` | End-to-end tests (WebdriverIO) against the zipped extension |
| `pnpm module-manager` | Enable or delete pages you aren't using |
| `pnpm update-version <v>` | Set `version` across every `package.json` |

Add `:firefox` to `dev`, `build`, `zip`, or `e2e` to target Firefox.

---

## Installing dependencies

```bash
pnpm i <package> -w              # to the root
pnpm i <package> -F <module>     # to one workspace package
```

`<module>` is the `name` in that package's `package.json`, minus the `@extension/`
prefix — `pnpm i zod -F popup`.

---

## Structure

### `chrome-extension/`

- [`manifest.ts`](chrome-extension/manifest.ts) — compiles to `manifest.json`
- [`src/background`](chrome-extension/src/background) — MV3 service worker
- [`public/`](chrome-extension/public/) — icons; content CSS injected into pages

> [!IMPORTANT]
> The boilerplate requests `<all_urls>` to make development easy. In production, narrow
> `host_permissions` to only the sites you need. See
> [Declaring permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions).

### `pages/`

| Page | Purpose |
|---|---|
| [`content`](pages/content) | Scripts injected into matched pages |
| [`content-ui`](pages/content-ui) | React components injected into matched pages |
| [`content-runtime`](pages/content-runtime/src/) | [Injected on demand](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts#functionality) at runtime |
| [`devtools`](pages/devtools/) | [Extends DevTools](https://developer.chrome.com/docs/extensions/how-to/devtools/extend-devtools#creating) |
| [`devtools-panel`](pages/devtools-panel/) | [DevTools panel](https://developer.chrome.com/docs/extensions/reference/api/devtools/panels) |
| [`new-tab`](pages/new-tab/) | [Overrides the New Tab page](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages) |
| [`options`](pages/options/) | [Options page](https://developer.chrome.com/docs/extensions/develop/ui/options-page) |
| [`popup`](pages/popup/) | [Toolbar popup](https://developer.chrome.com/docs/extensions/reference/api/action#popup) |
| [`side-panel`](pages/side-panel/) | [Side panel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) (Chrome 114+) |

### `packages/`

| Package | Purpose |
|---|---|
| `dev-utils` | Manifest parser, logger |
| `env` | Typed access to `.env` — [docs](packages/env/README.md) |
| `hmr` | Custom Vite HMR plugin, reload injection, dev server |
| `i18n` | Type-safe translations — [docs](packages/i18n/README.md) |
| `shared` | Types, constants, hooks, HOCs shared across pages |
| `storage` | Typed [`chrome.storage`](https://developer.chrome.com/docs/extensions/reference/api/storage) helpers |
| `tsconfig` | Shared TS config and ambient asset declarations |
| `ui` | Shared components and `global.css` — [docs](packages/ui/README.md) |
| `vite-config` | Shared Vite config; registers the Tailwind plugin |
| `zipper` | `pnpm zip` packaging |
| `module-manager` | Enable/delete pages — [docs](packages/module-manager/README.md) |
| `e2e` | End-to-end tests against the zipped extension |

---

## Troubleshooting

### `manifest.json` doesn't reflect my `manifest.ts` edits

Should not happen — `ready` runs with `--force`. If it somehow does, delete
`chrome-extension/manifest.js` and `chrome-extension/pre-build.tsconfig.tsbuildinfo`,
then rebuild.

### Hot module reload seems frozen

Stop the dev server and restart it. If you hit a [`grpc` error][grpc], kill the `turbo`
process and run `pnpm dev` again.

[grpc]: https://github.com/Jonghakseo/chrome-extension-boilerplate-react-vite/issues/612

### Imports not resolving under WSL

Connect VS Code to WSL with the [Remote - WSL][vsc-wsl] extension.

### Tailwind classes aren't generated

v4 finds classes by scanning files listed in `@source` directives, not a config's
`content` array. If a new directory's classes go missing, add an `@source` line to the
stylesheet that covers it.

---

## Reference

- [Chrome Extensions](https://developer.chrome.com/docs/extensions)
- [Tailwind v4](https://tailwindcss.com/docs)
- [Vite](https://vite.dev/guide/)
- [Rolldown](https://rolldown.rs/)
- [Turborepo](https://turbo.build/repo/docs)

## Credits

Forked from [Jonghakseo/chrome-extension-boilerplate-react-vite][upstream], MIT licensed.
All of the original design and structure is theirs; this fork only moves the dependencies
forward. See [LICENSE](LICENSE).
