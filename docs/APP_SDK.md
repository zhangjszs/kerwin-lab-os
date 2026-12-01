# Application integration SDK v1 (V0.5)

Keep independent apps in their own repositories and deployments. The public project link is sufficient; do not add a bridge merely to appear in Lab OS. Project applications are local evidence windows, not live installations.

## Optional independent HTTPS embed

Copy `public/sdk/bridge-v1.mjs` (and `bridge-v1.d.mts` for TypeScript) from a reviewed release into your application source tree. Bundle locally; do not dynamically load a remote SDK at runtime. Set the exact host origin deliberately, not from an arbitrary query parameter or referrer.

```js
import { connectLabOS } from './bridge-v1.mjs';

const bridge = connectLabOS({
  hostOrigin: 'https://zhangjszs.github.io',
  onTheme: theme => applyTheme(theme),
  onVisibility: ({ visible, focused }) => updateRenderingVisibility(visible, focused),
});
// Only after app initialization and required resources are ready:
bridge.ready();
// During unmount/disposal:
bridge.dispose();
```

The helper is inactive when standalone, the query lacks `embed=os`, the host origin is invalid, or host and app share an origin. `connected` indicates local SDK setup, not host acknowledgement. `ready()` explicitly sends APP_READY; call after app readiness. Only the parent with the configured origin can send the two documented version-1 events. Focus is not a command to pause physics. The app owns any rendering/simulation decisions. Dispose the listener when unmounting. No wildcard origins, no secrets, no remote actions.

The host must explicitly opt in a registered cross-origin live-web project, independently review the deployment and framing policy, and verify the actual handshake. Same-origin GitHub Pages paths remain blocked. All registered projects currently remain link-first; no external app is modified by this version. See [EMBED_PROTOCOL.md](EMBED_PROTOCOL.md).

## Adding a project window

Register its public evidence and optional unique `appId` in `src/registry/projects.json`. V0.5 derives a local project-mode application from that binding unless the app already has the existing explicit PhysVis adapter. Application windows are lazy-loaded and share the ProjectPreview renderer. The home page continues to be an explicit external app. The launcher project-result row still opens Explorer details (except existing PhysVis); the application tile opens its own window. No install, account, private metadata, or backend is required.

## V1.6 readiness gate

The host now requires an exact reviewed project/embed URL record in the static approval manifest and an origin matching production frame-src. The manifest remains empty. The app-side SDK v1 contract is unchanged. Test-only cross-origin browser handshake evidence does not establish live deployment approval. After a subsequent frame navigation, readiness must be re-established or the user must retry. No production external embed is enabled.
