# Kerwin Lab OS · v0.2.0

Ubuntu/GNOME-inspired personal engineering workspace. A lightweight desktop shell with separate application and project registries. PhysVis stays in its own GitHub repository and deployment.

## Run locally

Node 22+, npm. From the repository root:

```bash
npm install
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run build` produces `dist/`; use Cloudflare Pages with build command `npm run build` and output `dist`. The base is relative, so static GitHub Pages project paths also work. No server, domain, or token is required to browse the shell. `?open=physvis`, `?open=notebook`, etc. are shareable direct entries. For static non-root deployment use the actual base URL followed by the query.

## Implemented

- Top bar, Ubuntu-like dock, original SVG wallpaper, launcher and Ctrl/Cmd+K.
- Single-instance windows with focus stacking, mouse drag/resize, minimize/restore, maximize and close. Mobile uses one visible app, with other windows retained until closed.
- Workbench, searchable Projects, one MDX architecture note, a limited local command interpreter, theme settings persisted in localStorage.
- Independent PhysVis embed adapter with direct fallback, explicit bridge status, source/origin/version checks. External site integration remains opt-in; no remote app code was changed.
- Public repository snapshot generator and GitHub Actions CI/build artifact workflows. Configure `SNAPSHOT_PREVIOUS_URL` to reuse the previous deployed snapshot when a fetch fails. GitHub Pages deployment runs after all checks on main, scheduled daily, or manually. Select GitHub Actions under Settings → Pages → Source once. The expected project URL is https://zhangjszs.github.io/kerwin-lab-os/.

## Architecture

`registry → core contracts / runtime → shell + apps + adapters`; apps call `AppContext`, not internal window state. Project metadata is separate from launchable applications. A TypeScript pure reducer owns desktop transitions; Zustand is deferred, because v0.1 needs no shared state beyond this boundary. MDX compiles at build time, no remote script evaluation. `docs/EMBED_PROTOCOL.md` documents the three-event protocol.

## Initial delivery caveats

The authoring environment did not have npm registry access, so dependencies and a lockfile could not be installed/generated there. The real Vite/React 18/MDX production build, full TypeScript checking, hosted CI and live embed are pending. A local browser smoke test can use the environment's preinstalled React runtime and transpiled source; it is not production-build evidence. Generate and commit the dependency lockfile on a network-enabled machine, then switch CI to `npm ci`.

Only the public PhysVis and original homepage entries are registered. No other projects or metrics are invented. The initial snapshot is explicitly unavailable until the first successful fetch.

## Icon artwork

Seven application icons use official Ubuntu [Yaru](https://github.com/ubuntu/yaru) HiDPI PNGs (96×96), tag `26.04.5.1ubuntu`, pinned to `f01c3e9a257296242806f8e0c5d4a660516f2181`. Verified symbolic SVGs use the same source; remaining controls have original local fallback marks. Vite bundles every asset locally. See [attribution](src/design-system/yaru/ATTRIBUTION.md) and [CC BY-SA 4.0 license](src/design-system/yaru/LICENSE_CCBYSA.txt), also published under `licenses/yaru/`. PhysVis uses the System Monitor artwork as a visual proxy. Homepage remains launcher-only.

## V0.2 — System Interaction

- Ctrl/Cmd+K / Activities: local app and project search by ID, title, description, category and tags. Enter opens the first result. Empty query shows all apps; external projects keep their standalone URL.
- Settings: three bundled original wallpapers, persisted alongside the existing theme preference. Optional window-layout memory defaults off to keep first visits on Workbench. Deep links take precedence over saved focus. Desktop geometry is not written from mobile. Disabling memory deletes the stored session. Window metadata is validated; content and terminal history are not persisted.
- Terminal: allowlisted `find`, `theme`, `wallpaper` commands and in-memory up/down history. No real shell, no arbitrary code or network command execution.
- Existing application assets, embed restrictions, registry, deployment workflow and pure window transition functions remain unchanged.
