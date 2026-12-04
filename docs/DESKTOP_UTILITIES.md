# Desktop utilities

2026-12-04, based on main 4d6fcda8c6f418fd7be1d3aa085c1cab1810eedc. Independent of V2.0 production origin blocker #22.

- Contacts: a top-panel shortcut and native contact window, sharing the public profile link registry with Workbench. Existing [public website contact configuration](https://github.com/zhangjszs/zhangjszs.github.io/blob/main/src/data/site.ts) confirms email, GitHub, CSDN and CNBlogs; the personal homepage is linked directly. No X handle has been confirmed, so none is displayed.
- Calculator: bounded local arithmetic parser, grouping, precedence, keyboard and keypad, rejection of non-finite results and executable identifiers. No evaluation of arbitrary code.
- Text Editor: editable plaintext, explicit browser-local draft save and .txt download; does not modify the read-only virtual Files tree or access a real filesystem. Unsaved changes are lost on close; no network upload. Clearing browser site data also clears the draft.
- All three utilities are lazy-loaded, have distinct local icons and nine-language UI strings. No new runtime dependency, backend, CSP change or version change.

## Extended desktop utilities

2026-12-04 — PR #23 added 11 utilities (28 registered apps total). Eight additional tools:

- System Monitor: browser-reported online flag (not a connectivity probe), logical processors, optional non-standard JS heap size, viewport and page uptime; actual WebOS window state. Unsupported values are unavailable. No host CPU utilization, system RAM or process inspection.
- Clocks: selectable world time zones; stopwatch and countdown based on monotonic timestamps, pause/reset and one local timer completion event. Minimized windows retain timers; closing the window or reloading cancels them; background browser throttling may delay notifications.
- Image Viewer: local raster file selection (up to 12 MiB), image dimensions, zoom and rotation. No SVG, remote URL import or upload.
- Document Viewer: local PDF selection (up to 30 MiB), signature screening, browser-native viewer in a new tab and exact download; browser settings may download rather than display. No inline PDF renderer; object/frame policies remain unchanged. Signature screening is not structural PDF validation. Object URLs are revoked when replacing/closing the file.
- Software Center: registered application search, native/project/pinned categories, real open and Dock pin/unpin through the host's constrained callback. No package installation.
- Notifications: up to 50 local session events derived from actual window transitions, Dock changes and timer completion; clear history, accessible from quick settings. No push, permission prompt, account synchronization or persistence.
- Engineering Calculator: 2×2 determinant/inverse/product, 3D vector dot/cross/norm, length/speed/angle/mass conversion. Strict finite input, bounded text; singular matrix rejected. Standard floating-point arithmetic, not a numerically conditioned arbitrary-size solver.
- Code Editor: local source file import, editable textarea, optional escaped token-color preview for common language modes, explicit browser-local draft, source download. Lightweight lexical preview, not compiler, language server, execution or full VS Code.

All use the existing lazy runtime, distinct SVG icons and the canonical nine-language catalogs. PR #23 merged to main at 0fc5f70. The follow-up changes do not alter dependencies, version, i18n keys, CSP, embed approvals, Bridge or Registry.

### Review follow-up

- Quick Settings lays out utility shortcuts before any lazy tool loads.
- Code Editor uses per-language lexical rules. The preview is deferred and falls back to escaped plain text for large or token-heavy input; the editor's existing file limit is unchanged.
- Image Viewer decodes the local File into a canvas without base64 or a blob URL (the unchanged production CSP disallows blob: images). Decoded bitmaps and canvas storage are released. Animated formats show a still preview. At 100% the image fits the pane; zoom uses scrollable layout bounds and keeps the rotated image reachable.
- Clocks previews a valid duration before Start and still displays zero after completion. Both calculators share the same result formatting. Notifications omit boot/restored-layout events and record explicit actions without a second state update.

The source changes are independent of the production release and do not verify the external origin in #22.
