# Embed protocol v1

The host passes `?embed=os`. A standalone app may hide its own outer navigation in this mode; existing apps without the protocol keep their ordinary UI. No migration is required to link an app externally.

Messages are JSON objects with `version: 1`. App → OS: `{type:'APP_READY',version:1}`. OS → app: `{type:'OS_THEME_SYNC',version:1,theme:'dark'|'light'}` and `{type:'OS_WINDOW_VISIBILITY',version:1,visible:boolean,focused:boolean}`. All senders use an explicit target origin, never `*`. The host verifies `event.source === iframe.contentWindow`, `event.origin === registeredOrigin`, version and event type. The app must verify the expected configured OS origin and `event.source === window.parent`. On readiness the host sends the current theme and visibility. Visibility is false when minimized, mobile-inactive or browser-hidden; focus alone is not a suspension command. The app owns its simulation timeline and determines which rendering work can pause. Closing removes the iframe.

Host uses `sandbox="allow-scripts allow-same-origin"` only for cross-origin, trusted registered HTTPS apps; same-origin embeds are blocked. No top-level navigation, popups, forms or device permissions are granted. Each app must allow the OS origin in its own `frame-ancestors`/framing policy. Subdomains are distinct origins. No credentials, personal records or live trading controls are allowed. Deployment origin must be configured before enabling app-side bridge. `APP_READY` timeout signals unconfirmed bridge, not definitive frame failure. Standalone link is always available.

PhysVis is linked but not modified. The existing live deployment's embed response and actual bridge are not verified in this checkout. Implement app-side contract in its own reviewed change if desired.

## V0.3 visitor-first fallback

A registered project carries presentation metadata separately from its executable app. Same-origin destinations never create an iframe and do not show Retry; they render the local project preview immediately with an online-demo link. A cross-origin iframe that does not produce a validated APP_READY within eight seconds is removed and replaced with the preview and optional inline retry. This is an unconfirmed readiness state, not proof that the remote website is down. The sandbox, explicit target origin and source/version checks are unchanged. To enable true inline PhysVis, use a distinct deployment origin, the reviewed app-side bridge, and framing policy; do not whitelist paths within the OS origin. The standalone URL must always remain available.
