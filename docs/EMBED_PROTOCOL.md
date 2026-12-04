# Embed protocol v1

The host passes `?embed=os`. A standalone app may hide its own outer navigation in this mode; existing apps without the protocol keep their ordinary UI. No migration is required to link an app externally.

Messages are JSON objects with `version: 1`. App → OS: `{type:'APP_READY',version:1}`. OS → app: `{type:'OS_THEME_SYNC',version:1,theme:'dark'|'light'}` and `{type:'OS_WINDOW_VISIBILITY',version:1,visible:boolean,focused:boolean}`. All senders use an explicit target origin, never `*`. The host verifies `event.source === iframe.contentWindow`, `event.origin === registeredOrigin`, version and event type. The app must verify the expected configured OS origin and `event.source === window.parent`. On readiness the host sends the current theme and visibility. Visibility is false when minimized, mobile-inactive or browser-hidden; focus alone is not a suspension command. The app owns its simulation timeline and determines which rendering work can pause. Closing removes the iframe.

Host uses `sandbox="allow-scripts allow-same-origin"` only for cross-origin, trusted registered HTTPS apps; same-origin embeds are blocked. No top-level navigation, popups, forms or device permissions are granted. Each app must allow the OS origin in its own `frame-ancestors`/framing policy. Subdomains are distinct origins. No credentials, personal records or live trading controls are allowed. Deployment origin must be configured before enabling app-side bridge. `APP_READY` timeout signals unconfirmed bridge, not definitive frame failure. Standalone link is always available.

PhysVis remains linked in production. A separately authorized upstream opt-in candidate exists in [PhysVis #259](https://github.com/zhangjszs/physical-modelvis/pull/259); it has not been merged or deployed to a verified independent origin. No live handshake is established.

## Link-first project integration (V0.3)

See [PROJECT_SHOWCASE.md](PROJECT_SHOWCASE.md). The public URL is always the default. A registered embed app opens its project preview unless the project explicitly defines a separately reviewed embedUrl on an independent HTTPS origin. The production OS origin (including sibling GitHub Pages paths) and current runtime origin are both refused. Current registry entries do not opt in. Future optional embeds keep the existing sandbox, exact origin/source/version checks, eight-second readiness timeout and preview fallback with retry. No same-origin path whitelist.

## App-side SDK (V0.5)

See [APP_SDK.md](APP_SDK.md) for the dependency-free reference implementation. Protocol version, message types, host security policy, timeout and fallback remain unchanged. The SDK must be copied into the independent application's own reviewed source tree; no dynamic remote script loading or origin inference. SDK availability is not evidence of a live bridge.

## 1.x security baseline

V1.0 has no enabled embeds. The host HTML meta CSP and optional Cloudflare `_headers` both set `frame-src 'none'`; GitHub Pages does not implement arbitrary `_headers`, so only supported meta directives are enforced on Pages. The Cloudflare header separately denies framing of the host. Any future embed opt-in needs an independent reviewed HTTPS origin, explicit CSP allowlist change and actual source/origin/version handshake validation. Do not weaken CSP to same-origin or wildcard frames. SDK v1 remains unchanged; public release is not proof that any external bridge is live.

## V1.6 host readiness (candidate)

The production approval manifest is empty. Registry validation rejects any embedUrl without an exact project/URL review record. Tests compare both production CSP frame-src directives against the reviewed origins. A review record links to a PR; this is configuration evidence, not automatic proof of independent approval. No wildcard, credential-bearing URL, same-origin path exception or user-configurable origin. No production host CSP changes; the upstream candidate is separate and remains draft.

The public project preview remains the default even after future approval; entering an inline frame requires an explicit user action. Each frame attempt has a separate bridge session. Synchronization requires validated APP_READY from the exact current frame and origin. A subsequent frame load invalidates prior readiness and must establish a fresh handshake; a document sending APP_READY before a subsequent load may require explicit retry under protocol v1. Timeout, return to preview and close dispose the session. Visibility clamps focused to false when invisible. Theme and window visibility are hints, not simulation controls.

CI exercises the real browser bridge over test-only intercepted HTTPS origins; these are not public deployments and never enter the production registry or CSP. A separately reviewed independent PhysVis deployment and real production handshake remain mandatory for full V1.6 acceptance.

## V2.0 closeout evidence and live gate (2026-12-02)

OS main 475d78f56f9470390520f567c55d8957b10728c6; [OS #21](https://github.com/zhangjszs/kerwin-lab-os/pull/21) prior head c3449ffed68020cabfca1d16f083e6b48bb7332b passed its [candidate CI](https://github.com/zhangjszs/kerwin-lab-os/actions/runs/46827422181). PhysVis main fba8b15cf4a949b02c4ce874ee3fdd300b5ba480; [upstream #259](https://github.com/zhangjszs/physical-modelvis/pull/259) head a1112b3420bd6a96a5b4d850d79281f3ae566f3e passed [CI](https://github.com/zhangjszs/physical-modelvis/actions/runs/46831666101), including the isolated root build after Pages artifact upload and simulated Bridge tests. Both PRs are draft; no independent approval or live deployment is inferred.

The independent Origin is not supplied. Do not use an example URL, wildcard, sibling Pages path, or change approvals/CSP until a real HTTPS deployment is verified. Owner must supply its exact URL and source revision. Check HTTP 200, actual frame-ancestors header allowing only the host Origin, no conflicting X-Frame-Options, asset loads, and embedded OCR isolation versus standalone behavior. An origin is not a path; all content on the host origin is trusted for this policy.

After independent review, a separate exact approval record and matching frame-src entries may be proposed. Before release, verify actual browser APP_READY within 8000 ms, theme sync, visibility/focus clamping, disposal, timeout/retry and denial of unapproved/same-origin frames. Preserve sandbox and other permission limits; a hidden window is not a simulation pause command. Test-only origins and candidate CI do not establish production readiness. Revert approval, embedUrl and both CSP frame-src entries together to restore link-first fallback if verification fails.
