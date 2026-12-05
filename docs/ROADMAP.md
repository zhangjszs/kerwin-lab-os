# Kerwin Lab OS — roadmap

Status is determined by the exact main SHA, CI, production manifest and archive, not version numbers alone.

| Version | Scope | State |
|---|---|---|
| V0.1 | Desktop Foundation | Historical |
| V0.2 | System Interaction | Historical |
| V0.3 | Engineering Workspace | Historical |
| V0.4 | Desktop Experience | Historical |
| V0.5 | Application Ecosystem | Historical |
| V0.6 | Experience Refinement | Historical |
| V1.0.0 | Public Release | Archived |
| V1.1.0 | Internationalization, nine locales | Pages verification passed at 3bd145b65a853326174d2fc148ff2abd7971a08b; no formal release found |
| V1.1.1 | Boot Experience | Deployed and archived at aab53fb4caafc4901d6974196bdd3ec6747ccf56; owner acceptance separate |
| V1.2.0 | Engineering Graph | Deployed and archived at 9a32f9f75baad474ad040795cb77574e7bc60952; Owner authorized merge without independent review |
| V1.3.0 | Mission Control and Journey | Deployed and archived at d651a81eeab6ef9f6f273e0ed48d940cf58602bf; Owner review deferred |
| V1.4.0 | Virtual Files | Archived at 5fc3da9962d5eeea2655849f4fe75c713aea8dc7; production hardening verified at 7fe8f7d23d5aa3375e8f0654d83dc61552a4cccd |
| V1.5.0 | Lab Assistant | Deployed and archived at ecad0cbef3eb4f6314175aed9e8fad2e1dbe880f; Owner review deferred |
| V1.6 | Cross-Origin Embedded Apps | Host readiness merged (#17); independent PhysVis origin, upstream opt-in, real handshake and security review remain required |
| V1.7 | Playground | Merged (#19) and deployed in the 1.5.0-labeled build; formal release blocked by V1.6 integration/security gate |
| V2.0 | Interactive Engineering Lab | Merged (#20) and deployed at 475d78f56f9470390520f567c55d8957b10728c6; no release before prerequisite gates |
| V2.x | Rapid iteration (see [agent contract](../AGENTS.md)) | Trunk-first process adopted; formal releases remain gated |
| V3.0 | Next native desktop milestone | Scope not committed; keyboard workspace improvements can land independently without a version bump |

## Ordered execution and acceptance

1. V1.1.1: real initialization, first-visit policy, skip, settings, reduced motion, mobile and nine locales. No artificial dwell or kernel/hardware fiction.
2. V1.2.0: aggregate Lab Registry over existing sources with stable typed IDs, provenance and validated references; graph search/filter/keyboard/pan/zoom/drag, details and exact links; Notebook tags/sections and evidence-based Workbench. Major contract changes require independent review.
3. V1.3.0: extend allowlisted build-time GitHub snapshots with release/commit/CI/deployment/milestone provenance, freshness and failure states. Shared event model for Mission Control and Journey; distinguish deployment from activity.
4. V1.4.0: read-only virtual directory tree derived from Lab Registry, navigation/history/views/search/preview/deep links; terminal pwd/ls/cd/cat/open confined to public virtual resources. No real shell or filesystem permissions. PDF preview cannot relax frame-src policy.

5. V1.5.0: local deterministic Lab Assistant, registry-derived search, multilingual explicit intent phrases, evidence-linked project recommendations and knowledge discovery, validated user-activated app/file/content navigation, explicit no-match states. No generative service, credentials, backend, or runtime dependency.

6. V1.6: independently hosted PhysVis origin, upstream explicit opt-in, exact reviewed URL and origin allowlist, production Bridge SDK v1, theme/window visibility/lifecycle sync, ready handshake, timeout and link-first fallback. Test fixtures are not live integration evidence. Keep production frame-src none until a separately approved change. The separately authorized upstream opt-in candidate is [PhysVis #259](https://github.com/zhangjszs/physical-modelvis/pull/259), not an approved deployment.

Owner requested continuous development through V2.0. Isolated stacked development candidates may be prepared without merging or publishing while a prerequisite is blocked; the preceding release gates remain mandatory before release. Preserve OS/application separation, Yaru attribution, core reducer, lazy app loading, nine languages, public-only evidence and default-deny iframe policy. Do not add a required backend or paid service.

For each version: investigate, design, implement, self-review, tests and fixes, review, merge, deploy, verify exact revision, archive without moving old tags. Run i18n:check, npm test, npm run build, npm run capture:release, npm run test:e2e; verify real online browser behavior, mobile, themes, keyboard, direct links, layout and language. Record owner acceptance separately. Deferred version scope beyond known prior decisions is deliberately unconfirmed.

V2.0 candidate: native Engineering Lab organizes existing PhysVis and ROS2 project evidence, Playground experiments, Notebook, Knowledge Graph, Assistant and archived ROS2 Trackdrive comparisons. Source-pinned historical simulation output is not field validation. Keep heavy runtimes in independent repos. Quant/Agent labs and LiDAR/verified preset routes remain deferred pending public evidence. Separate independent review and complete production release gates required.

## Current release boundary

[PR #21](https://github.com/zhangjszs/kerwin-lab-os/pull/21) is merged. It provides the cumulative release checks, not live cross-origin acceptance. The public [deployment manifest](https://zhangjszs.github.io/kerwin-lab-os/release.json) remains the authority for the running version and source revision. [Issue #22](https://github.com/zhangjszs/kerwin-lab-os/issues/22) still tracks the real independent PhysVis HTTPS deployment, its exact source revision, and the required live browser handshake. Until verified, the embedded app remains link-first. Development of native desktop behavior does not change this gate.

## Historical closeout evidence — 2026-12-02
- OS main: 475d78f56f9470390520f567c55d8957b10728c6. [Pages run 46702776231](https://github.com/zhangjszs/kerwin-lab-os/actions/runs/46702776231) verified this revision under version 1.5.0; the formal release remains v1.5.0.
- [OS #21](https://github.com/zhangjszs/kerwin-lab-os/pull/21), prior head c3449ffed68020cabfca1d16f083e6b48bb7332b, passed [CI 46827422181](https://github.com/zhangjszs/kerwin-lab-os/actions/runs/46827422181). That evidence does not cover subsequent commits or production execution of the new probes. The workflow migration, artifact round-trip and rapid iteration contract are candidate changes pending exact-head CI and independent review.
- PhysVis main: fba8b15cf4a949b02c4ce874ee3fdd300b5ba480. [PhysVis #259](https://github.com/zhangjszs/physical-modelvis/pull/259), head a1112b3420bd6a96a5b4d850d79281f3ae566f3e, remains draft and passed CI, CodeQL, QA, Actions security and workflow lint. The Pages subpath artifact upload precedes the root-path check; both succeeded.
- Independent HTTPS origin not supplied or verified; no live header, handshake, theme or visibility evidence. Production approvals remain empty and frame-src remains none. See [V2.0 release draft](V2.0.md). No release authorization, version bump or tag in this closeout.
