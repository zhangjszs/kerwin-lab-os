# Changelog

## v3.0.0 — Native Workspaces

- Name three local workspaces, switch from Quick Settings, and organize windows from Activities without following a moved window. Keyboard switching preserves focus on both populated and empty workspaces.
- Opt-in session restore remembers eligible public items without persisting drafts or private files. Explicit deep links take precedence; mobile does not overwrite desktop layouts.
- Restored background apps load when first shown, then retain runtime state while hidden. The eight native desktop utilities and the public contact drawer remain available, including on narrow viewports.
- PhysVis remains link-only. Cross-origin embedding and Cloudflare changes are outside this release.

## v2.0.0 — Interactive Engineering Lab

- Engineering Lab brings project evidence, technical notes, the Knowledge Graph and interactive experiments into one workspace. Its archived Trackdrive comparison shows published simulator data, not vehicle or field measurements.
- Playground includes local A*, uniform-cost search and PID experiments with parameter controls, reset and direct links.
- Native desktop tools include Calculator, Text Editor, Code Editor, Image Viewer, Document Viewer, System Monitor, Clocks, Software Center, Notifications, Engineering Calculator and Contacts. The editors do not execute code.
- Activities adds keyboard focus handling. A focused desktop window can move to an adjacent workspace without losing its content; the dock and window controls continue to work in the mobile layout.
- PhysVis remains available through its standalone demo link. Live cross-origin embedding is explicitly outside this release; approvals stay empty and the iframe policy stays default-deny.

## v1.5.0 — Lab Assistant

- Local rule-based search of registered projects, notes, graph nodes, virtual files and applications with public evidence links.
- Multilingual explicit intent phrases, metadata-based project recommendations, deterministic ranking and explicit no-match responses.
- User-activated allowlisted navigation; window-local history, no external AI, runtime keys, private data or shell execution.
- V1.3/V1.4 review fixes: rate-limit classification, partial deployment results, release deduplication, virtual paths and terminal focus.

## v1.4.0 — Virtual Files

- Read-only virtual filesystem derived from Lab Registry, project metadata and bundled public notes; no real filesystem or execution access.
- Native Files app with Places, breadcrumbs, history, search, type/name sorting, grid/list, keyboard activation, preview, exact path deep links and safe source links.
- Terminal pwd/ls/cd/cat/open uses the same validated paths; localized bundled note source and bounded public resource summaries. Existing app commands retained.
- Media previews reuse source-backed project evidence; no fabricated PDFs, external code or video payloads. Nine locales and regression coverage.

## v1.3.0 — Mission Control and Journey

- Native Mission Control and Journey apps share a typed, build-time public GitHub event model; recent commits, releases, repository creation, default-branch CI and actual GitHub deployment status have source links and independent freshness.
- Journey filters by project, event type and time range; project evidence opens through validated Explorer navigation.
- Supplementary public endpoints use anonymous requests, allowlisted fields and fail-closed permission checks. Empty, stale and unavailable feeds are distinct; CI is not deployment or live system health evidence.
- Nine locales, no new runtime dependency, backend, API credential or external repository modification. History is bounded; no invented personal milestones or performance metrics.

## v1.2.0 — Engineering Graph

- Typed Lab Registry derived from existing project, notebook and public profile sources; stable IDs, source URLs and validated relationships.
- Lazy native Knowledge Graph with SVG drag, pan, zoom, search/type filtering, keyboard navigation, related evidence and precise deep links.
- Notebook tag filters and localized table of contents; project and note direct links; public Workbench background references.
- No new runtime dependencies, backend or external repository changes; no unsupported experiment/milestone entries or fabricated résumé data.

## v1.1.1 — Boot Experience

- First-visit Plymouth-inspired startup and optional verbose view of actual pending desktop, language and initial application module initialization; no simulated Linux diagnostics or minimum delay.
- Skip with a button or Escape; reduced-motion preference bypasses the splash. Startup preferences are browser-local and independent of window layout, language and theme.
- Candidate release; CI, deployed revision and browser acceptance must be recorded before archiving.

## v1.1.0 — Internationalization

- Nine locales: English, Simplified Chinese, Traditional Chinese, Japanese, Korean, German, French, Spanish and Russian, with a native selector and system-language preference.
- Lazy-load locale dictionaries and translated notebook documents; preserve desktop/window state, upstream commit messages, technical identifiers and external sites.
- Build-time validation for missing keys, placeholder parity, translated notes and canonical source links. AI-assisted translation authoring is documented; no runtime translation service or credentials.
- Preserve the immutable v1.0.0 release tag and verified evidence.

## v1.0.0 — Public Release

### Public experience
- Published a desktop portfolio with ten applications, including distinct local project windows for ROS2-LTS-Final, Guidance Astro and Weibo Sentiment Analysis.
- Three workspaces, Activities, window tiling and resize, minimize/restore, Dock pinning, calendar, keyboard shortcuts, optional local layout restoration and mobile single-window mode.
- Yaru light/dark appearance, original project icons, local wallpaper choices and manifest-derived runtime version labels.
- Five documented public projects, three searchable engineering notes, public contact links, and build-time repository snapshots with explicit stale/unavailable states.

### Release polish
- Static SEO, canonical URL, local favicon and Open Graph / Twitter large-image metadata; query deep links share the same generic portfolio card.
- Actual Chromium captures of the production build in Yaru Light and Dark, plus a 1200×630 PNG share cover. Publish hashes and build commit in release.json.
- Public content and source links reviewed against the public repositories and personal site. No live metrics, private repositories or hardware validation claims invented.
- Tightened fail-closed snapshot cache handling; current release prohibits all frames via CSP and retains the existing origin-checked, opt-in SDK contract for future reviewed embeds.
- Added release verification and versioned documentation; no new runtime dependencies.

### Development milestones
- v0.1: static desktop shell and app contracts.
- v0.2: registry search, terminal history, appearance and optional session memory.
- v0.3: engineering portfolio, evidence-based link-first project showcase and MDX notebook.
- v0.4: multi-workspace desktop and window interaction.
- v0.5: independent project windows and optional Bridge SDK v1.
- v0.6: one runtime version source, unique inline SVG project icons and whole-card empty workspace activation.

### Boundaries
GitHub repository activity is not deployment evidence or hardware validation. No remote command execution, accounts, backend, private data or live trading controls. SDK remains opt-in and no project embeds inline. Social-platform crawler caches and actual share previews depend on each platform; the public static metadata is verified separately. External websites and mail delivery are not under this project's control.
