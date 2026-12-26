# Fit My Bike — UI/UX Design Review

> **Audit Date:** 2026-12-26 · **Reference Standards:** WCAG 2.1 AA, Vercel Web Interface Guidelines, Apple Human Interface Guidelines, Material Design 3, Linear / Refactoring UI

---

## What Works Well Today
- **Cycling-authentic semantic palette:** Celeste (`--celeste`) for current/neutral state and Giro pink (`--giro`) strictly reserved for changes/warnings, with strong contrast in both light and dark color schemes.
- **Strong typographic foundation:** `Barlow` + `Barlow Condensed` with `font-variant-numeric: tabular-nums` on measurements, tables, and 2D stage dimensions, plus `text-wrap: balance` on headings and `62ch` max line length.
- **44 px base touch targets & reduced-motion respect:** Core buttons and choice cards enforce `min-height: 44px`, `:focus-visible` has a clear `3px` outline, and pedalling animation automatically pauses under `prefers-reduced-motion: reduce`.
- **Clean print stylesheet:** `@media print` strips navigation/controls and avoids page breaks inside recommendation cards.

---

## Audit Summary & Actionable Findings

| # | Guideline Principle | Current Finding in Fit My Bike | Fix Plan | Tracked Issue |
| --- | --- | --- | --- | :---: |
| 1 | **Semantic Radio Groups & Keyboard Navigation** (WCAG 2.1 AA, ARIA APG) | `Choice` (`src/ui/fields.tsx`) and `Sizes` (`src/ui/BikeStep.tsx`) render `<input type="radio">` without a shared `name` attribute, breaking arrow-key radio selection and screen-reader group counts. | Bind a stable `useId()` `name` per radio group in `Choice` and `Sizes`. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) |
| 2 | **Document Heading Hierarchy & ARIA Linkage** (WCAG 2.1 AA) | Page has no `<h1>` (`App.tsx` uses `<p className="brand">` and `<h2>` step headings); `BikeStep` tabs lack `aria-controls`/`role="tabpanel"`; `NumberField` errors are not linked via `aria-describedby`. | Add a semantic `<h1>`, complete `tablist`/`tabpanel` linkage + arrow-key switching, and wire `aria-describedby` on `NumberField`. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) |
| 3 | **Zero Tap Delay & Tactile Micro-Interactions** (Apple HIG, Vercel HIG, Linear) | Controls lack `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, subtle `:active` press feedback, and smooth hover/disclosure transitions. | Add `touch-action: manipulation`, tap-highlight reset, and restrained `:active` press feedback (`150 ms` snappy easing, disabled under `prefers-reduced-motion`). | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) |
| 4 | **Scroll Containment & Zero Layout Jitter** (Apple HIG, Vercel HIG) | Scrollable lists/containers (`.bikes`, `.scroll`, `.panel`) lack `overscroll-behavior: contain` and desktop `scrollbar-gutter: stable`, causing mobile scroll chaining and desktop scrollbar shifts when opening cards. | Apply `overscroll-behavior: contain` to `.bikes` / `.scroll` and desktop `scrollbar-gutter: stable` on the main panel/document. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) |
| 5 | **Dropzone Feedback, Stage Controls & Theme Control** (Material 3, Refactoring UI) | `.drop` in `BikeStep.tsx` shows no active drag-over highlight; `.stage-bar` lacks a translucent surface over geometry lines; `Sizes` recomputes `rankSizes()` without `useMemo`; theme follows OS only with no manual override. | Add drag-over state to `.drop`, frosted backdrop to `.stage-bar`, memoize `rankSizes()`, and add a Light / Dark / System theme toggle synced to `Stage`'s WebGL palette. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) |
