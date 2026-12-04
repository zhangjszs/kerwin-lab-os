# Desktop utility candidate

2026-12-04, based on main 4d6fcda8c6f418fd7be1d3aa085c1cab1810eedc. Independent of V2.0 production origin blocker #22.

- Contacts: a top-panel shortcut and native contact window, sharing the public profile link registry with Workbench. Existing [public website contact configuration](https://github.com/zhangjszs/zhangjszs.github.io/blob/main/src/data/site.ts) confirms email, GitHub, CSDN and CNBlogs; the personal homepage is linked directly. No X handle has been confirmed, so none is displayed.
- Calculator: bounded local arithmetic parser, grouping, precedence, keyboard and keypad, rejection of non-finite results and executable identifiers. No evaluation of arbitrary code.
- Text Editor: editable plaintext, explicit browser-local draft save and .txt download; does not modify the read-only virtual Files tree or access a real filesystem. Unsaved changes are lost on close; no network upload. Clearing browser site data also clears the draft.
- All three utilities are lazy-loaded, have distinct local icons and nine-language UI strings. No new runtime dependency, backend, CSP change or version change.

Validation: local Node 22.16.0 arithmetic tests (3/3) passed, including multiple invalid expressions. New E2E covers contacts, calculator, text save/reload/download and mobile panel fit at 320/390 px. Full exact-head build, i18n and Chromium E2E remain required before merging. Local checkout blocked by GitHub DNS. Not production evidence or a formal new release.
