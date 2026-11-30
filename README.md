# Kerwin Lab OS · v0.1.0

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

Application icons are original, locally bundled SVG components inspired by Ubuntu Yaru / Suru. System glyphs are original GNOME Symbolic-inspired 16px drawings. Visual references: [Ubuntu Yaru](https://github.com/ubuntu/yaru) and [GNOME design guidelines](https://developer.gnome.org/hig/). No upstream SVG artwork was copied or redistributed; these are not official Ubuntu icons. The existing registry icon keys select the same artwork in Dock, launcher and window titles. Homepage remains an external launcher entry.
