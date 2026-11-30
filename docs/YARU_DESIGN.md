# Ubuntu-inspired visual system (V0.1)
 
Based on the owner-provided Ubuntu 26.04 / GNOME 50 / Yaru brief. This is an original interpretation, not a port of GNOME or an official Ubuntu theme.
 
- Light is the first-visit default; existing explicitly stored light/dark preferences are honored. Dark retains the same geometry.
- Design tokens live in `src/design-system/tokens.css`. Accent #E95420 and hover #D34615 are used for controls and selection. Dark button text provides readable contrast; link/selected foreground is #A33610 on light, #FFAE91 on dark. Theme surfaces and muted text follow the owner's requested values. The top panel is #131313 and dock #1D1D1D in both themes.
- Ubuntu UI font (400/500/700) and Ubuntu Mono (400/700) are self-hosted via pinned Fontsource dependencies; system fonts provide non-Latin fallback. No runtime font CDN.
- Desktop: 32px top panel, 70px opaque dock, 12px window radius, 16px quick settings and launcher surfaces. Original abstract SVG wallpaper, darkened in Dark mode.
- Workbench is the default personal introduction, with a featured PhysVis project and public GitHub/homepage links. No private contact details are published.
- Quick settings controls only the existing theme state; it does not invent OS or hardware status. Window reducer, registry, core runtime, bridge and MDX content are unchanged.
- Original unit and E2E cases remain. Additional tests exercise first-visit default, font loading, both palettes, theme persistence, quick settings, keyboard launcher and mobile 320/390px layout. Hosted build/test/deploy results are the release evidence.
 
Known existing deployment limitation: the PhysVis adapter intentionally refuses same-origin iframes for sandbox safety. GitHub project sites under the same `zhangjszs.github.io` origin therefore use the standalone fallback; enabling the real embedded bridge requires a separate origin and an app-side bridge.

## Icon polish

`AppIcon.tsx` maps the existing seven registry icon keys to original full-color Suru-inspired drawings on a 64px master canvas, identical squircle silhouette, restrained highlight and lower edge shadow. `Icon.tsx` uses original monochrome 16px symbolic marks. SVG gradient IDs are unique per instance; no external paths or assets. The Dock is opaque #1D1D1D with a 6% white hairline border; focus backing and orange running dots remain. Quick settings shows one theme symbol and one chevron, including mobile. Homepage is still launcher-only because registry behavior is intentionally unchanged. All existing tests remain; added two-theme alignment/containment checks at 1440, 390 and 320px. Visual inspiration credited in README, no upstream SVG reuse.
