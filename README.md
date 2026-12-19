# Kerwin Lab OS

A public, Ubuntu/GNOME-inspired engineering desktop by Kerwin Zhang. Explore robotics, scientific visualization, data analysis and technical notes in a lightweight, interactive workspace.

**[Launch Lab OS](https://zhangjszs.github.io/kerwin-lab-os/)** · [PhysVis](https://zhangjszs.github.io/kerwin-lab-os/?open=physvis) · [ROS2](https://zhangjszs.github.io/kerwin-lab-os/?open=ros2) · [Engineering notes](https://zhangjszs.github.io/kerwin-lab-os/?open=notebook) · [Changelog](CHANGELOG.md)

## ROS 1: one frame, two outcomes

F001 follows one synthetic LiDAR frame from point filtering and clustering through pose matching, path validation and message delivery. These links open the replay paused at the result:

- [Normal route: message received and consumed once](https://zhangjszs.github.io/kerwin-lab-os/?open=perception&lesson=pipeline&step=8&scenario=stable)
- [Route replaced by V18: see why publication was blocked](https://zhangjszs.github.io/kerwin-lab-os/?open=perception&lesson=pipeline&step=6&scenario=replace)

Resume or step through the replay to see how each outcome arises. This is a synthetic teaching example, not measured ROS latency or on-vehicle validation. See the [ROS 1 engineering series](https://zhangjszs.github.io/blog/#ros1-performance-series) for the separate measurements and their limitations.

| Yaru Light | Yaru Dark |
|---|---|
| ![Actual Lab OS desktop in Yaru Light](https://zhangjszs.github.io/kerwin-lab-os/social/yaru-light.png) | ![Actual Lab OS desktop in Yaru Dark](https://zhangjszs.github.io/kerwin-lab-os/social/yaru-dark.png) |

Screenshots are generated from the real production build by Chromium. The formal release archives them as well.


[HUAT Labwork](https://zhangjszs.github.io/kerwin-lab-os/?open=huatlab) is a native shortcut window for the university course archive. It links to the independent [Win7 lab](https://huat-kerwin-labwork.pages.dev/) and [course index](https://huat-kerwin-labwork.pages.dev/projects/) without embedding them.

## Try an experiment

- [PID Playground](https://zhangjszs.github.io/kerwin-lab-os/?open=playground&experiment=pid): adjust the gains and setpoint, share the exact configuration, or download the 501 locally computed samples as CSV. Unsupported or malformed presets use the defaults.
- [Driving Perception](https://zhangjszs.github.io/kerwin-lab-os/?open=perception): pause, advance one observation, then switch between raw returns, cone clusters and planning at the same instant. This is a procedural teaching model, not an on-vehicle recording. When WebGL is unavailable, the static track and source links remain accessible.

## Run locally

Use Node 22 (the CI version) and npm. Install the dependencies from the committed lockfile and start the desktop:

```bash
npm ci
npm run dev
```

To run the local release checks, stop the dev server and run:

```bash
npm test
npm run build
npx playwright install chromium
npm run capture:release
npm run test:e2e
```

`npm run build` produces `dist/`; use Cloudflare Pages with build command `npm run build` and output `dist`. The base is relative, so static GitHub Pages project paths also work. No server, domain, or token is required to browse the shell. `?open=physvis`, `?open=notebook`, etc. are shareable direct entries. For static non-root deployment use the actual base URL followed by the query.

## Implemented

- Top bar, Ubuntu-like dock, original SVG wallpaper, launcher and Ctrl/Cmd+K.
- Single-instance windows with focus stacking, mouse drag/resize, minimize/restore, maximize and close. Mobile uses one visible app, with other windows retained until closed.
- Workbench, five documented projects, three searchable MDX notes, a limited local command interpreter, theme settings persisted in localStorage.
- Independent PhysVis embed adapter with direct fallback, explicit bridge status, source/origin/version checks. External site integration remains opt-in; no remote app code was changed.
- Public repository snapshot generator and GitHub Actions CI/build artifact workflows. Configure `SNAPSHOT_PREVIOUS_URL` to reuse the previous deployed snapshot when a fetch fails. GitHub Pages deployment runs after all checks on main, scheduled daily, or manually. Select GitHub Actions under Settings → Pages → Source once. The expected project URL is https://zhangjszs.github.io/kerwin-lab-os/.

## Architecture

`registry → core contracts / runtime → shell + apps + adapters`; apps call `AppContext`, not internal window state. Project metadata is separate from launchable applications. A TypeScript pure reducer owns desktop transitions; Zustand is deferred, because v0.1 needs no shared state beyond this boundary. MDX compiles at build time, no remote script evaluation. `docs/EMBED_PROTOCOL.md` documents the three-event protocol.

## Public release & verification

The V0.6 baseline passed hosted CI and Pages; V1.0 adds public-release checks. The source manifest is the runtime version authority. [Deployment revision](https://zhangjszs.github.io/kerwin-lab-os/release.json) identifies the deployed build. CI runs unit tests, production build, browser capture and E2E tests. Pages verifies the exact published revision and PNG hashes before release archiving. External project demos, mail delivery and social-platform previews are independent acceptance boundaries. GitHub Pages is the reference host; other static hosts may have different response-header policies.

Local setup and CI both use `npm ci` so ordinary installation does not rewrite `package-lock.json`. See [V1.0 acceptance and boundaries](docs/V1.0.md), [project showcase](docs/PROJECT_SHOWCASE.md) and [embed protocol](docs/EMBED_PROTOCOL.md).

## Icon artwork

Seven application icons use official Ubuntu [Yaru](https://github.com/ubuntu/yaru) HiDPI originals (96×96), shipped as pixel-identical lossless WebP, tag `26.04.5.1ubuntu`, pinned to `f01c3e9a257296242806f8e0c5d4a660516f2181`. Verified symbolic SVGs use the same source; remaining controls have original local fallback marks. Vite bundles every asset locally. See [attribution](src/design-system/yaru/ATTRIBUTION.md) and [CC BY-SA 4.0 license](src/design-system/yaru/LICENSE_CCBYSA.txt), also published under `licenses/yaru/`. PhysVis uses the System Monitor artwork as a visual proxy. Homepage remains launcher-only.

## V0.2 — System Interaction

- Ctrl/Cmd+K: local app and project search by ID, title, description, category and tags. Enter opens the first result. Empty query shows all apps; external projects keep their standalone URL.
- Settings: three bundled original wallpapers, persisted alongside the existing theme preference. Optional window-layout memory defaults off to keep first visits on Workbench. Deep links take precedence over saved focus. Desktop geometry is not written from mobile. Disabling memory deletes the stored session. Window metadata is validated; content and terminal history are not persisted.
- Terminal: allowlisted `find`, `theme`, `wallpaper` commands and in-memory up/down history. No real shell, no arbitrary code or network command execution.
- Existing application assets, embed restrictions, registry, deployment workflow and pure window transition functions remain unchanged.

## V0.3 — Engineering Workspace

- Public profile, research interests, FSAC background and contact links follow the existing personal homepage. No unverified degree, dates or metrics are asserted.
- Project registry includes public PhysVis, ROS2-LTS-Final, Guidance Astro (team project), Weibo Sentiment Analysis and the personal homepage. Source-only projects link to their public repository rather than claiming a live demo. Public commit, star and release snapshots are generated by the existing workflow; commits are not deployment proof.
- Shared project previews contain an upstream PhysVis screenshot, technology tags, architecture overview, source links and an obvious standalone CTA. Same-origin embedding remains prohibited. Cross-origin attempts without a validated readiness message after eight seconds return to the preview; retry remains optional.
- Notebook has three indexed MDX references with local category and metadata search. No remote Markdown or executable content is loaded.
- See [V0.3 scope and provenance](docs/V0.3.md) and [external app integration](docs/EMBED_PROTOCOL.md).

### Project showcase standard

The registry separates three presentation types from executable app mode. See [PROJECT_SHOWCASE.md](docs/PROJECT_SHOWCASE.md). Public links and documented engineering evidence are primary; inline embedding is explicit opt-in on a reviewed separate origin, and no current project opts in. No backend is required to publish a source-only project.

## V0.4 — Desktop Experience

- Activities opens a three-workspace overview with lightweight window summaries. Windows remain single-instance globally; switching workspaces hides rather than unmounts apps.
- Drag a floating window to the left/right edge to tile, or top to maximize. Right-click a Dock icon or titlebar for window actions and workspace moves. Restore floating window recovers the stored floating size; eight edges/corners support resizing.
- Dock favorites are persisted independently of optional session memory. Unpinned running apps remain visible; pin again from Applications via right-click. The clock opens a local calendar.
- Shortcuts: Ctrl/Cmd+K search; Ctrl+Alt+O Activities; Ctrl+Alt+Left/Right switch workspace; Ctrl+Alt+Shift+Left/Right move the focused desktop window and follow it (outside editable fields); Alt+Backquote cycle windows; Alt+Shift+Left/Right tile, Up maximize/restore, Down floating restore. Browser/OS shortcuts may take precedence. Mobile keeps one visible window and disables tiling/resizing.
- See [V0.4 design and verification](docs/V0.4.md).

## V0.5 — Application Ecosystem

- ROS2-LTS-Final, Guidance Astro and Weibo Sentiment Analysis can open as independent, single-instance project windows from Applications, Projects, Terminal or direct links (`?open=ros2`, `?open=guidance`, `?open=weibo`). Pin any to the Dock if desired. Existing project details and external links remain available.
- Project windows reuse the local evidence renderer and never start external servers, fetch private data or execute remote code. All three showcase types retain their link-first policy.
- Optional app-side [Bridge SDK v1](docs/APP_SDK.md) is a small dependency-free module for independently hosted, explicitly reviewed HTTPS applications. No current project opts into embedding; no upstream repository is modified.
- [V0.5 scope and acceptance](docs/V0.5.md).

## V0.6 — Experience refinement

- Runtime version labels (Workbench, Settings, Terminal and about command) derive from package.json.
- Three original, locally inlined Yaru/Suru-inspired project icons distinguish robotics, Guidance and data analytics. The seven existing official Yaru assets stay unchanged.
- Entire empty Activities cards are native workspace-switch buttons; occupied cards preserve window actions.
- See [V0.6 scope and acceptance](docs/V0.6.md). The manifest is the release version authority; release is not complete until Pages deployment succeeds and the online version is checked.

## V1.0 — Public Release

- Public release identity, share metadata, favicon, actual browser screenshots and immutable GitHub release archive.
- Public content verification, fail-closed snapshot cache, default-deny frame CSP and production revision verification.
- See [V1.0 baseline](docs/V1.0.md) and [complete changelog](CHANGELOG.md).

## V1.1 — Internationalization and startup

Nine locales with lazy-loaded translations; V1.1.1 adds a first-visit, skippable startup view and Settings preferences. See [internationalization](docs/I18N.md), [boot design and acceptance](docs/V1.1.1.md) and [roadmap](docs/ROADMAP.md).

## V1.2 — Engineering Graph

The native Knowledge Graph aggregates public project, note, technology, resource and research relationships from existing sources. See [design and acceptance](docs/V1.2.md). Precise links: `?open=graph&node=project%3Aphysvis`, `?open=explorer&project=physvis`, `?open=notebook&note=physics`. The graph UI is lazy-loaded; no graph database or runtime API.

## V1.3 — Mission Control and Journey

The native Mission Control (`?open=mission`) and Journey (`?open=journey`) consume the same build-time GitHub snapshot and typed event model. Five existing registered public projects, bounded history, independent source freshness and safe direct links. A GitHub CI or deployment status is not a live system health check. See [design and acceptance](docs/V1.3.md).

## V1.4 — Virtual Files

Open `?open=files` or a validated virtual path, e.g. `?open=files&path=%2Fnotes%2Fphysics.mdx`. Browse public Lab Registry resources, preview bundled notes and evidence, and use `pwd`, `ls`, `cd`, `cat`, `open` in Terminal. No real filesystem or arbitrary execution. [Design and scope](docs/V1.4.md).

## V1.5 — Lab Assistant

Open `?open=assistant` for local rule-based public resource retrieval. Try `Recommend projects: LiDAR`, `Find notes: SimulationResult` or `Open: /notes/physics.mdx`. Results cite existing sources and require explicit selection to navigate. Queries remain in the current window; no external AI or private data access. [Scope and acceptance](docs/V1.5.md).

## V2.0 development candidate

Engineering Lab combines independent project evidence, small reproducible Playground models and source-pinned ROS2 Trackdrive simulator records. Release status is separate from development; see [V2.0 scope and gates](docs/V2.0.md). No live external iframe or field-validation claim.
