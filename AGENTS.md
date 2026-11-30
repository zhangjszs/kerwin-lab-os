# Kerwin Lab OS — agent contract

- Scope: public browser desktop for independent engineering projects. Preserve independent repos, build processes and direct URLs. Never expose secrets, private repository metadata, live trading controls, or remote execution.
- `core/` owns pure contracts, transitions, command interpretation and app runtime. `shell/` owns desktop presentation; `apps/` consumes AppContext. Apps must not mutate the window manager or import shell internals. `registry/` has separate app and project definitions. External apps use `adapters/`; protocol is documented in `docs/EMBED_PROTOCOL.md`.
- Keep the shell lightweight. Lazy-load apps. Close releases resources; minimize retains state and notifies supported embeds. Focus is not a physics pause command. Never claim remote readiness without a validated message.
- Public snapshot is generated at build time, not by committing daily data to main. Label stale and unavailable entries; commits are not deployment evidence.
- Default to trunk-based development: coherent commits, local test/build and review before push, no force push or bypass of branch protections. Major architecture/security changes need independent review. Avoid noise-only issues/PRs.
- Before delivery run `npm test`, `npm run build`, `npm run capture:release`, `npm run test:e2e` (after browser install). Report actual results and unverified conditions separately. Do not mark source-only, mock or local preview tests as production verification.

- Release acceptance: verify the exact deployed source revision, real screenshot assets and static share metadata; archive v1.0.0 only after all gates pass. Do not move an existing release tag. Repository About settings require owner/admin access, never a build token.

- Internationalization: English source messages and English MDX are canonical. When editing user-facing text or technical notes, use the execution agent to generate and review translations for all supported locales in the same change; retain placeholders, technical identifiers, public links and evidence boundaries. Run `npm run i18n:check` before delivery. See `docs/I18N.md`. Do not add a runtime translation API or credentials.
