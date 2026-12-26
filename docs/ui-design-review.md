# Fit My Bike — UI/UX Design Review

> **Audit Date:** 2026-12-26 · **Status:** All `v0.2` (`#6`, `#7`) and `v0.3` (`#13`, `#14`, `#15`) UX findings implemented · **Reference Standards:** WCAG 2.1 AA, Vercel Web Interface Guidelines, Apple Human Interface Guidelines, Material Design 3, Linear / Refactoring UI

---

## Core Design Principles
- **Cycling-authentic semantic palette:** Celeste (`--celeste`) for current/neutral state and Giro pink (`--giro`) strictly reserved for changes/warnings, supporting System, Light, and Dark modes synced with the Three.js stage.
- **Typographic clarity:** `Barlow` + `Barlow Condensed` with `font-variant-numeric: tabular-nums` on measurements, tables, and 2D stage dimensions, `text-wrap: balance`, `-0.01em` heading tracking, and `62ch` max measure.
- **44 px touch targets & snappy ergonomics:** `min-height: 44px`, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, `150 ms cubic-bezier(0.2, 0, 0, 1)` transitions, restrained `:active` scale (`0.985`), and full `prefers-reduced-motion: reduce` support.
- **Scroll & layout stability:** `overscroll-behavior: contain` on scrollable lists/tables and `scrollbar-gutter: stable` on desktop.
- **Complete PDF/Print Export:** `@media print` strips navigation/controls, avoids page breaks inside recommendation cards, and `beforeprint`/`afterprint` automatically expands every `<details className="card">` so exported PDFs contain full explanations and sources.

---

## Audit Findings & Delivered Fixes (`v0.2`)

| # | Guideline Principle | Original Finding | Delivered Fix | Issue |
| --- | --- | --- | --- | :---: |
| 1 | **Semantic Radio Groups & Keyboard Navigation** (WCAG 2.1 AA, ARIA APG) | `Choice` (`fields.tsx`) and `Sizes` (`BikeStep.tsx`) omitted `name` on `<input type="radio">`. | Bound stable `useId()` `name` attributes per radio group in `Choice` and `Sizes`. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) ✅ |
| 2 | **Document Heading Hierarchy & ARIA Linkage** (WCAG 2.1 AA) | Missing `<h1>`; `BikeStep` tabs lacked `tabpanel`/`aria-controls`; `NumberField` errors lacked `aria-describedby`. | Added semantic `<h1 className="brand">`, wired full `tablist`/`tabpanel` + arrow-key navigation, and linked errors/hints via `aria-describedby`. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) ✅ |
| 3 | **Zero Tap Delay & Tactile Micro-Interactions** (Apple HIG, Vercel HIG, Linear) | Controls lacked `touch-action: manipulation`, tap-highlight reset, and `:active` press feedback. | Added `touch-action: manipulation`, tap-highlight reset, and `150 ms` snappy transitions + `:active` scale (disabled under `prefers-reduced-motion`). | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) ✅ |
| 4 | **Scroll Containment & Zero Layout Jitter** (Apple HIG, Vercel HIG) | `.bikes`, `.scroll`, and document lacked `overscroll-behavior: contain` and `scrollbar-gutter: stable`. | Applied `overscroll-behavior: contain` to `.bikes`/`.scroll` and `scrollbar-gutter: stable` globally, plus `100dvh` stage sizing. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) ✅ |
| 5 | **Dropzone Feedback, Stage Controls & Theme Control** (Material 3, Refactoring UI) | No drag highlight on `.drop`, opaque `.stage-bar`, un-memoized `rankSizes()`, OS-only theme. | Added `.drop.dragging`, frosted translucent `.stage-bar`, `useMemo` around `rankSizes()`, and Light / Dark / Auto theme toggle synced to WebGL palette. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) ✅ |

---

## Excellence Audit Workflow Fixes (`v0.3`)

| # | Guideline Principle | Original Finding | Delivered Fix | Issue |
| --- | --- | --- | --- | :---: |
| 6 | **Forgiving Numeric Entry & Crash Resilience** (Apple HIG, Vercel HIG) | Typing `-` for negative triathlon setback was immediately erased by React state sync; `Review` table showed stale `defaultValue` across imports; unhandled errors caused blank screens. | Focus-aware `NumberField` with `parseNumberInput()`, controlled `Review` table with `key={importGen}`, and bilingual `ErrorBoundary` with Reload/Reset actions. | [#13](https://github.com/punkueberfall/fit-my-bike/issues/13) ✅ |
| 7 | **Transparent Long-Task Progress & Video Trimming** (Material 3, Apple HIG) | Long trainer videos always analysed from `0 s` (capturing mount/clip-in); first-time ~43 MB model load showed `0 %` without context. | Added inline video preview + start-time trim slider for clips > `22 s` and explicit `model` / `video` / `analysing` status phases. | [#14](https://github.com/punkueberfall/fit-my-bike/issues/14) ✅ |
| 8 | **Effortless Discovery, Progress Visibility & Complete Print** (Linear, Refactoring UI) | 118-bike list lacked quick discipline filter chips; `loadBike()` errors failed silently; header steps lacked completion badges; PDF print missed collapsed cards. | Added 44 px discipline filter pills + live hit count, `loadBike()` error alert, stepper `✓` completion indicators, and `beforeprint`/`afterprint` full-card auto-expansion. | [#15](https://github.com/punkueberfall/fit-my-bike/issues/15) ✅ |
