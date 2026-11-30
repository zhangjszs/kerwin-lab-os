# Public link-first project showcase

The OS aggregates documented public work; it is not a deployment host for every project. `src/registry/projects.json` is the presentation source of truth. The app registry owns window/runtime modes; the pure reducer and existing deep links are unchanged.

| showcaseType | Required | Optional | Primary / secondary action |
|---|---|---|---|
| live-web | public repo, demoUrl, description, tags, evidence | screenshot, architecture, reviewed embedUrl | online demo / GitHub source |
| data-report | public repo, description, tags, workflow or highlights | demoUrl, reportUrl, dataDimensions, media | demo or report / GitHub source; source alone if neither |
| engineering-case | public repo, description, tags, architecture or modules | media, role, documented highlights | GitHub source only |

All current entries use documented public URLs. Missing media uses a labeled architecture/module overview. Never invent measured results, data, screenshots, release status, employment claims or links. Media is optional, locally bundled by Vite, and must have a descriptive alt, source HTTPS URL, dimensions, kind (screenshot or diagram) and safe file basename under `src/assets/projects/`. Source and architecture references must be real. An actual archived PhysVis screenshot is included. Guidance Astro and the personal homepage have optional release-build captures using verified public sites and visible text checks; missing captures fall back to a documented diagram, not a fake screenshot. The capture script does not publish a backend or make visitor-side requests to those sites.

Add a source-only project with id, name, subtitle, description, category, tags, repo (owner/name), showcaseType, color, highlights, architecture and optional reference/media. Add a verified demoUrl or reportUrl only when available. The primary destination url is derived for compatibility, not duplicated in JSON. Link order and labels are computed centrally in core/showcase.ts. Projects and Preview share ProjectLinks. Global project search opens the preview; the explicit Homepage application shortcut retains its direct-site behavior. No new app is needed for a normal project.

Use HTTPS links in new tabs with noopener noreferrer, no disabled demo buttons. App-side embedding is separately reviewed, off by default, and requires an independent origin and v1 bridge; see EMBED_PROTOCOL.md. A public repository link does not assert deployment or hardware validation. Snapshots retain public-repository allowlist and visibility checks.

Run npm test, npm run build, npm run test:e2e before merging. Test three types, all five entries, source-only and optional report/demo branches, theme contrast and mobile geometry. Verify actual external URLs and screenshot provenance; browser tests cannot guarantee future availability of an external site.

## 1.x baseline

The five current public projects and their evidence are audited in [V1.0.md](V1.0.md). All external destinations use reviewed HTTPS links with explicit new-tab isolation (public email is a mailto link). No empty app entries or invented results. The three local project apps use ProjectPreview; direct query links preserve the same project URL and share a static portfolio-level social card. Cached repository metrics are published only after public visibility is re-confirmed and cached fields are allowlisted. Runtime rendering accepts only registered snapshot fields; no HTML or remote scripts from project metadata.
