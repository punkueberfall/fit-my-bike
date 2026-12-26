# Fit My Bike — Architecture Review & Engineering Roadmap

> **Audit Date:** 2026-12-26 · **Status:** All `v0.2` (`#1`–`#10`) and `v0.3` excellence audit findings (`#11`–`#16`) implemented · **Test Suite:** 11 files / 172 tests passing (Vitest 5.1.2) · **Main Entry Bundle:** 273.5 kB (`90.6 kB` gzip, down 73% from 1,007.5 kB) · **Lint:** 0 errors, 0 warnings (`oxlint`)

---

## 1. System Architecture Assessment

Fit My Bike is a zero-backend, 100% browser-resident TypeScript/React application built on Vite 8, Three.js, pdf.js, and MediaPipe Pose Landmarker. Strict layer boundaries and zero circular imports are enforced automatically by [`src/architecture.test.ts`](../src/architecture.test.ts):

```mermaid
flowchart LR
  subgraph UI["UI Layer (src/ui)"]
    App["App.tsx (lazy steps, theme, i18n)"]
    State["state.ts & profiles.ts & storage.ts"]
    Steps["RiderStep · BikeStep · VideoStep · ResultStep"]
    Stage["Stage.tsx (SVG fallback) → lazy scene.ts (Three.js)"]
    App --> State
    App --> Steps
    App --> Stage
  end

  subgraph Core["Pure Domain & Rule Engine (src/core — zero external deps)"]
    Math["math.ts (2D trig & IK joint)"]
    Bike["bike.ts (frame & contact points)"]
    Rider["rider.ts (Winter segments & stroke)"]
    Fit["fit.ts (cited rules, A–D grades) + sources.json"]
    VTypes["videoTypes.ts (shared video contracts)"]
    Bike --> Math
    Rider --> Math
    Fit --> Bike
    Fit --> Rider
    Fit --> VTypes
  end

  subgraph Video["On-Device Video Pipeline (src/video)"]
    Pose["pose.ts (cached PoseLandmarker WASM/GPU)"]
    Analyse["analyse.ts → worker.ts (Web Worker)"]
    Signal["signal.ts (Viterbi, Huber-IRLS Fourier, bootstrap)"]
    Analyse --> Signal
  end

  subgraph Import["Geometry & Optional AI (src/import & data/)"]
    DB["bikes.ts (virtual:bike-index + lazy JSONs)"]
    Table["table.ts (DE/EN chart parser & validator)"]
    Pdf["pdf.ts (pdfjs-dist row/tab extractor)"]
    Claude["claude.ts (optional BYOK OCR & Q&A)"]
  end

  Steps --> Core
  Stage --> Core
  Steps --> Video
  Steps --> Import
  Signal --> VTypes
```

### Architecture Highlights
- **Strict "AI measures, cited rules decide" boundary:** MediaPipe extracts raw 2D joint coordinates locally; pure deterministic rules in [`src/core/fit.ts`](../src/core/fit.ts) produce identical, citable, evidence-graded (**A–D**) recommendations. Optional Claude calls (`src/import/claude.ts`) never alter numerical targets.
- **Zero-dependency domain core:** [`src/architecture.test.ts`](../src/architecture.test.ts) guarantees `src/core/` has zero imports from `ui/`, `video/`, or `import/`, and zero circular imports exist across `src/`.
- **Zero-allocation, demand-driven 3D rendering & graceful fallback:** [`src/ui/scene.ts`](../src/ui/scene.ts) pre-allocates the moving leg/crank rig once per setup change, builds once on mount via initial state, pauses the WebGL animation loop completely when not pedalling (demand-driven rendering on update/resize/palette/orbit change), disposes all materials cleanly, lazy-loads `OrbitControls` in 3D mode, and falls back to a 2D SVG projection in [`src/ui/Stage.tsx`](../src/ui/Stage.tsx) if WebGL is unavailable.
- **Non-blocking, timestamp-accurate video pipeline:** [`src/video/pose.ts`](../src/video/pose.ts) caches `PoseLandmarker` across sequential clips with anchored real-time `~33 ms` monotonic timestamps (`frameTimestampMs`), explicit `model`/`video` phase callbacks, and idle release; [`src/video/worker.ts`](../src/video/worker.ts) runs Huber-IRLS harmonic fitting and 100-draw block bootstrap off the main thread.
- **Defense-in-depth CSP, validation & supply chain:** [`index.html`](../index.html) enforces `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'` (no `'unsafe-eval'`), `connect-src 'self' blob: data: https://api.anthropic.com`, `object-src 'none'`, `base-uri 'self'`, and `referrer=no-referrer`; [`src/ui/profiles.ts`](../src/ui/profiles.ts) validates every imported field, bound, URL scheme, and video snapshot; [`src/import/claude.ts`](../src/import/claude.ts) enforces `5 MB` image limits, `45 s` timeouts, abort signals, and `<report>` XML escaping; `.github/workflows/pages.yml` pins every GitHub Action to an immutable commit SHA.

---

## 2. Delivered Audit Findings (`v0.2`)

| Area | Finding | Resolution | Issue |
| --- | --- | --- | :---: |
| **3D Rendering & GPU Memory** | Per-frame Three.js geometry allocations in `pose()`, un-disposed materials, no WebGL fallback. | Pre-allocated unit-cylinder/sphere leg rig with transform-only updates, full material disposal, 2D SVG fallback. | [#1](https://github.com/punkueberfall/fit-my-bike/issues/1) ✅ |
| **Frontend Bundle Size** | Main entry chunk `1,007.5 kB` (`three` + 72 bike JSONs eager). | Lazy `scene.ts`, lazy `OrbitControls`, lazy steps, `virtual:bike-index` + on-demand bike JSONs → main entry **`271.9 kB`** (`89.9 kB` gzip). | [#2](https://github.com/punkueberfall/fit-my-bike/issues/2) ✅ |
| **Video Pipeline & Main Thread** | Reloaded 30 MB model per clip; synchronous bootstrap freeze; `Infinity`/zero-duration edge cases. | Pooled `PoseLandmarker`, dedicated Web Worker (`worker.ts`), duration/timestamp guards, abort cleanup. | [#3](https://github.com/punkueberfall/fit-my-bike/issues/3) ✅ |
| **Layer Boundaries, Storage & CI** | `core/fit.ts` imported `video/signal.ts`; unguarded `localStorage`; no linter/boundary tests. | Extracted `core/videoTypes.ts`, added `architecture.test.ts`, safe `storage.ts`, `typecheck` & `oxlint` in CI. | [#4](https://github.com/punkueberfall/fit-my-bike/issues/4) ✅ |
| **CSP & Claude BYOK Controls** | Partial CSP; hardcoded Opus + 16k tokens; unchecked image MIME; no session-only/clear key UX. | Tightened CSP, validated image MIME types, model selector & right-sized token caps, `sessionStorage` toggle & 1-click clear. | [#5](https://github.com/punkueberfall/fit-my-bike/issues/5) ✅ |
| **Accessibility (WCAG 2.1 AA)** | Radio inputs lacked `name`; no `<h1>`; incomplete ARIA `tabpanel`; unlinked field errors. | `useId()` radio groups, semantic `<h1>`, ARIA `tablist`/`tabpanel` + arrow keys, `aria-describedby` error/hint links. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) ✅ |
| **UI Ergonomics & Polish** | Missing tap/scroll ergonomics, drag highlight, theme toggle, and `rankSizes` memoization. | `touch-action: manipulation`, `150 ms` tactile feedback, scroll containment, frosted `.stage-bar`, `.drop.dragging`, `useMemo`, Light/Dark/Auto theme. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) ✅ |
| **Biomechanics Alignment** | `torso` unused in UI; single `[30, 40]` knee range instead of intensity split. | Exposed optional `torso` input and implemented Grade-A `kneeRange()` (`33–43°` comfort vs. `30–40°` performance). | [#8](https://github.com/punkueberfall/fit-my-bike/issues/8) ✅ |
| **Video Before/After & Frontal** | Overwrote single video slot; limited frontal edge-case tests. | Baseline video snapshots with `Δ` diffs in `VideoStep` & `ResultStep` + expanded frontal occlusion/edge-case tests. | [#9](https://github.com/punkueberfall/fit-my-bike/issues/9) ✅ |
| **Multi-Bike & Portability** | Single `localStorage` state; no export/import or side-by-side bike comparison. | Schema-versioned JSON export/import, local saved profiles, and side-by-side two-bike comparison table. | [#10](https://github.com/punkueberfall/fit-my-bike/issues/10) ✅ |

---

## 3. Delivered Excellence Audit Findings (`v0.3`)

| Area | Finding | Resolution | Issue |
| --- | --- | --- | :---: |
| **Video Timestamps & Lifecycle** | Per-frame timestamp accumulation caused quadratic drift across 600 frames; active clip tracking lacked unmount abort. | Anchored `clipBaseMs` + pure `frameTimestampMs()` preserving `~33 ms` deltas (`pose.test.ts`), plus unmount `AbortController` cleanup. | [#11](https://github.com/punkueberfall/fit-my-bike/issues/11) ✅ |
| **Security, Validation & CI Supply Chain** | JSON import didn't validate `video`/`baseline`/`setup`/`bike.source`; CSP kept `'unsafe-eval'`; Claude lacked size/timeout/XML guards; CI actions used floating tags. | Deep schema/bound/URL validation + `512 kB` cap (`profiles.test.ts`), `5 MB` image cap + `45 s` timeout + XML escaping (`claude.test.ts`), tightened CSP + `no-referrer`, SHA-pinned GitHub Actions. | [#12](https://github.com/punkueberfall/fit-my-bike/issues/12) ✅ |
| **Form State & Fault Tolerance** | `NumberField` wiped lone `-` while typing negative setback; `Review` used uncontrolled `defaultValue`; no React `ErrorBoundary`. | Focus-aware `NumberField` + `parseNumberInput()` (`fields.test.ts`), controlled `Review` + `key={importGen}`, bilingual `ErrorBoundary` with Reload/Reset recovery. | [#13](https://github.com/punkueberfall/fit-my-bike/issues/13) ✅ |
| **Video Workflow UX** | Always analysed from `t = 0` (capturing mount/clip-in); no distinction between 43 MB model download and frame tracking. | Interactive preview + start-time scrubber for clips > `22 s` and explicit `model` / `video` / `analysing` status phases. | [#14](https://github.com/punkueberfall/fit-my-bike/issues/14) ✅ |
| **Bike Search, Stepper & PDF Print** | No discipline filter pills; silent `loadBike` error; no step completion badges; collapsed cards omitted from print/PDF. | Filter pills + live hit counter, `loadBike()` error alert, header `✓` badges, `10 MB` doc cap, `beforeprint`/`afterprint` auto-expand of all cards. | [#15](https://github.com/punkueberfall/fit-my-bike/issues/15) ✅ |
| **3D GPU Idle & Test Coverage** | Continuous 60 FPS loop even when paused; triple initial `rebuild()` on mount; missing `state`/`fields`/`pose` unit tests. | Demand-driven rendering when paused, single initial `rebuild()` via `SceneInit`, cleaned stray test logs, expanded to **11 files / 172 tests**. | [#16](https://github.com/punkueberfall/fit-my-bike/issues/16) ✅ |
