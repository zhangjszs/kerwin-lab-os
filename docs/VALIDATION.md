# Initial validation — 2026-11-30

**Status: source implementation and local smoke tests, not a production release.**

- Node 22.16.0 / TypeScript 5.8.3: transpiled the TS/TSX sources and tests using `transpileModule` (syntax/transpilation only; not full type checking).
- `node --test` against the transpiled core tests: 8 passed, 0 failed. Registry cross references, single instance, focus/stacking, minimize/restore/close, maximize and restored bounds, viewport clamping, limited commands, HTTPS URL construction and bridge origin/source/version/type checks.
- Local Chromium/Playwright smoke test: 8 scenario groups passed, no page errors. Desktop render, filtered projects, mouse drag, maximize/minimize/restore, terminal opening content, light-theme toggle, iframe sandbox/direct link/removal, mobile single-window navigation. The browser's network policy blocked navigation to a local HTTP origin, so the harness loaded the transpiled sources in memory with preinstalled React 16.0, rendered the subset of the MDX note used here, and mocked fetch/history. This is evidence for the tested UI and core transitions only, not the intended React 18/Vite/MDX production build, URL persistence, real snapshot fetching or live remote integration.
- Screenshots: local browser render, not generated concept imagery.
- GitHub connector returned 404 for the proposed `zhangjszs/kerwin-lab-os` and did not expose repository creation. No remote commit or deployment performed. PhysVis public repository/README was accessible; no changes were made to it or the personal homepage.

## Pending release gate

Install dependencies on a connected machine, commit the generated lockfile, run `npm test`, `npm run build`, `npx playwright install chromium`, `npm run test:e2e`; run `npm run snapshot` against public GitHub API; configure Pages, verify the deployment URL, direct links, persistence, and CSP. Verify the actual PhysVis response and app-side bridge before claiming full integration. The subsequent Pages workflow runs tests, generates the snapshot, builds, and deploys only after passing the gates; hosted results remain to be verified.
