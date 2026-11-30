# Embed protocol v1

The host passes `?embed=os`. A standalone app may hide its own outer navigation in this mode; existing apps without the protocol keep their ordinary UI. No migration is required to link an app externally.

Messages are JSON objects with `version: 1`. App → OS: `{type:'APP_READY',version:1}`. OS → app: `{type:'OS_THEME_SYNC',version:1,theme:'dark'|'light'}` and `{type:'OS_WINDOW_VISIBILITY',version:1,visible:boolean,focused:boolean}`. All senders use an explicit target origin, never `*`. The host verifies `event.source === iframe.contentWindow`, `event.origin === registeredOrigin`, version and event type. The app must verify the expected configured OS origin and `event.source === window.parent`. On readiness the host sends the current theme and visibility. Visibility is false when minimized, mobile-inactive or browser-hidden; focus alone is not a suspension command. The app owns its simulation timeline and determines which rendering work can pause. Closing removes the iframe.

Host uses `sandbox="allow-scripts allow-same-origin"` only for cross-origin, trusted registered HTTPS apps; same-origin embeds are blocked. No top-level navigation, popups, forms or device permissions are granted. Each app must allow the OS origin in its own `frame-ancestors`/framing policy. Subdomains are distinct origins. No credentials, personal records or live trading controls are allowed. Deployment origin must be configured before enabling app-side bridge. `APP_READY` timeout signals unconfirmed bridge, not definitive frame failure. Standalone link is always available.

PhysVis is linked but not modified. The existing live deployment's embed response and actual bridge are not verified in this checkout. Implement app-side contract in its own reviewed change if desired.

## Link-first project integration (V0.3)

See [PROJECT_SHOWCASE.md](PROJECT_SHOWCASE.md). The public URL is always the default. A registered embed app opens its project preview unless the project explicitly defines a separately reviewed embedUrl on an independent HTTPS origin. The production OS origin (including sibling GitHub Pages paths) and current runtime origin are both refused. Current registry entries do not opt in. Future optional embeds keep the existing sandbox, exact origin/source/version checks, eight-second readiness timeout and preview fallback with retry. No same-origin path whitelist.

## App-side SDK (V0.5)

See [APP_SDK.md](APP_SDK.md) for the dependency-free reference implementation. Protocol version, message types, host security policy, timeout and fallback remain unchanged. The SDK must be copied into the independent application's own reviewed source tree; no dynamic remote script loading or origin inference. SDK availability is not evidence of a live bridge.

## 1.x security baseline

V1.0 has no enabled embeds. The host HTML meta CSP and optional Cloudflare `_headers` both set `frame-src 'none'`; GitHub Pages does not implement arbitrary `_headers`, so only supported meta directives are enforced on Pages. The Cloudflare header separately denies framing of the host. Any future embed opt-in needs an independent reviewed HTTPS origin, explicit CSP allowlist change and actual source/origin/version handshake validation. Do not weaken CSP to same-origin or wildcard frames. SDK v1 remains unchanged; public release is not proof that any external bridge is live.
