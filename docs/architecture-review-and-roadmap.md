# Fit My Bike — Architecture Review & Engineering Roadmap

> **Audit Date:** 2026-12-26 · **Baseline Commit:** `863a7d4` · **Test Suite:** 5 files / 105 tests passing (Vitest 5.1.2) · **Production Main Bundle:** 1,007.5 kB (`273.7 kB` gzip)

---

## 1. System Architecture Assessment

Fit My Bike is a zero-backend, 100% browser-resident TypeScript/React application built on Vite 8, Three.js, pdf.js, and MediaPipe Pose Landmarker. Its core strength is a single sagittal kinematic model driving both the deterministic rule engine and the 2D/3D visual stage:

```mermaid
flowchart LR
  subgraph UI["UI Layer (src/ui)"]
    App["App.tsx & state.ts (localStorage)"]
    Steps["RiderStep · BikeStep · VideoStep · ResultStep"]
    Stage["Stage.tsx + scene.ts (Three.js 2D/3D)"]
    App --> Steps
    App --> Stage
  end

  subgraph Core["Domain & Rule Engine (src/core)"]
    Math["math.ts (2D trig & IK joint)"]
    Bike["bike.ts (frame & contact points)"]
    Rider["rider.ts (Winter segments & stroke)"]
    Fit["fit.ts (cited rules, A–D grades) + sources.json"]
    Bike --> Math
    Rider --> Math
    Fit --> Bike
    Fit --> Rider
  end

  subgraph Video["On-Device Video Pipeline (src/video)"]
    Pose["pose.ts (MediaPipe PoseLandmarker WASM/GPU)"]
    Signal["signal.ts (Viterbi, Huber-IRLS Fourier, bootstrap)"]
    Pose --> Signal
  end

  subgraph Import["Geometry & Optional AI (src/import & data/)"]
    DB["bikes.ts → data/bikes/*.json (72 bikes / 11 brands)"]
    Table["table.ts (DE/EN chart parser & validator)"]
    Pdf["pdf.ts (pdfjs-dist row/tab extractor)"]
    Claude["claude.ts (optional BYOK OCR & Q&A)"]
  end

  Steps --> Core
  Stage --> Core
  Steps --> Video
  Steps --> Import
  Fit -. "type-only import (#4)" .-> Signal
```

### What Is Already Excellent
- **Strict "AI measures, cited rules decide" boundary:** MediaPipe extracts raw 2D joint coordinates locally; pure deterministic rules in [`src/core/fit.ts`](../src/core/fit.ts) produce identical, citable, evidence-graded (**A–D**) recommendations for identical inputs. Optional Claude calls (`src/import/claude.ts`) never alter numerical targets.
- **Single-source biomechanical geometry:** [`src/core/bike.ts`](../src/core/bike.ts) and [`src/core/rider.ts`](../src/core/rider.ts) use one BB-origin millimeter coordinate space shared by `fit.ts`, `Stage.tsx` SVG dimensions, and `scene.ts` 3D meshes — eliminating any drift between numbers and visuals.
- **Principled video signal processing (`src/video/signal.ts`):** Two-state Viterbi near/far leg untangling (`untangleLegs`), Huber-reweighted IRLS 3-harmonic Fourier stroke curves (`strokeCurve`), circle-fit crank phase estimation with shank-ratio rejection, camera-angle rejection (`MAX_SHOULDER_GAP`), and seeded whole-stroke block bootstrap for 95% confidence intervals.
- **Privacy-by-design CSP:** [`index.html`](../index.html) explicitly restricts `connect-src 'self' blob: data: https://api.anthropic.com`, blocking MediaPipe's default Google telemetry pings while keeping all video frames on-device.
- **Data & bilingual verification:** [`data/check.test.ts`](../data/check.test.ts) validates all 72 bike JSONs for schema completeness, plausible geometry bounds, monotonic stack across sizes, and horizontal top-tube trigonometry; [`src/core/fit.test.ts`](../src/core/fit.test.ts) verifies every advice permutation has valid source keys, finite values, and non-empty DE & EN text.

### Concrete Architecture, Performance & Code-Health Gaps Found

| Area | Finding | Impact | Tracked Issue |
| --- | --- | --- | --- |
| **3D Rendering & GPU Memory** | `src/ui/scene.ts` calls `clear(moving)` and allocates ~40+ fresh `CylinderGeometry`/`SphereGeometry`/`TorusGeometry` meshes on **every animation frame** while pedalling; `setPalette()` and `dispose()` leak `MeshStandardMaterial`s; `Stage.tsx` has no fallback if WebGL fails. | High GC/GPU churn and battery drain on mobile; blank stage on WebGL-disabled browsers. | [#1](https://github.com/punkueberfall/fit-my-bike/issues/1) |
| **Frontend Bundle Size** | `dist/assets/index-*.js` is **1,007.5 kB** (`273.7 kB` gzip) — >2× Vite's 500 kB limit — because `three` + `OrbitControls` and all 72 bike JSONs load eagerly in the entry chunk. | Slow cold load on mobile networks + Rollup/Vite chunk warning. | [#2](https://github.com/punkueberfall/fit-my-bike/issues/2) |
| **Video Pipeline & Main Thread** | `src/video/pose.ts` reloads the 30 MB model + 13.8 MB WASM on every clip; `analyseSide()` runs 100 bootstrap × 6 IRLS passes synchronously on the main thread (~880 ms in Node); non-finite WebM durations and zero-duration clips are unguarded; `stop` abort listeners in `VideoStep.tsx` are not cleaned up in `finally`. | Redundant multi-second model loads across side/front/rear clips, UI freeze at 100%, and edge-case `NaN`/`Infinity` crashes. | [#3](https://github.com/punkueberfall/fit-my-bike/issues/3) |
| **Layer Boundaries, Storage & CI** | `src/core/fit.ts` has a type-only upward import from `../video/signal.ts`; `localStorage.setItem` in `state.ts` and `claude.ts` lacks `try/catch`; CI lacks a linter, formatter check, and automated layer-boundary test. | Restricted/private browsing can throw unhandled storage errors; layer violations can creep in unnoticed. | [#4](https://github.com/punkueberfall/fit-my-bike/issues/4) |
| **CSP & Claude BYOK Controls** | `index.html` meta CSP sets only `connect-src` (missing `object-src 'none'`, `base-uri 'self'`); `claude.ts` hardcodes `claude-opus-5-6` with `max_tokens: 16000`, blindly casts `image.type as 'image/png'`, and offers no session-only key mode or 1-click key clear. | Unnecessary API cost for users, unsupported image MIME failures, weaker defense-in-depth. | [#5](https://github.com/punkueberfall/fit-my-bike/issues/5) |
| **Accessibility (WCAG 2.1 AA)** | `Choice` (`fields.tsx`) and `Sizes` (`BikeStep.tsx`) omit `name` on `<input type="radio">`; page has no `<h1>` landmark; `tablist` lacks `tabpanel`/`aria-controls`; `NumberField` omits `aria-describedby` for errors. | Broken keyboard arrow-key navigation in radio groups and degraded screen-reader semantics. | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) |
| **UI Ergonomics & Render Efficiency** | Missing `touch-action: manipulation`, `:active` press feedback, `overscroll-behavior: contain`, `scrollbar-gutter: stable`, drag-over feedback on `.drop`, manual theme toggle, and `useMemo` around `rankSizes()` in `Sizes`. | Mobile scroll chaining, desktop scrollbar jitter, redundant 360°-stroke calculations on re-render. | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) |

---

## 2. Biomechanical & Rider Workflow Opportunities

Comparing the current implementation against [`docs/evidence.md`](evidence.md) and real-world DIY bike-fitting workflows highlights three high-value next steps:

1. **Torso Proportions & Intensity-Dependent Knee Targets ([#8](https://github.com/punkueberfall/fit-my-bike/issues/8)):** `src/core/rider.ts` already supports optional `torso` length in segment math, and `docs/evidence.md` already documents the Grade-A Swart & Holliday (2019) split (`33–43°` low intensity vs. `30–40°` high intensity) — exposing both brings the rule engine into full alignment with its own evidence base.
2. **Before/After Video Delta Tracking & Real Frontal Validation ([#9](https://github.com/punkueberfall/fit-my-bike/issues/9)):** Because 2D pose tracking has a systematic 3–6° offset, *before-vs-after deltas* are the single most reliable workflow. Persisting timestamped baseline measurements next to the adjusted clip (plus validating `analyseFrontal` on real footage) turns that advice into a first-class feature.
3. **Local Multi-Bike & JSON Profile Portability ([#10](https://github.com/punkueberfall/fit-my-bike/issues/10)):** Riders comparing two candidate frames before buying — or maintaining road, gravel, and triathlon bikes — benefit strongly from local JSON export/import and side-by-side frame comparison without compromising the zero-backend design.

---

## 3. Issue Backlog & Delivery Plan

### Phase 1 — Performance, Stability & Architecture Hardening
- **[#1](https://github.com/punkueberfall/fit-my-bike/issues/1)** `perf(3d)` — Reuse Three.js geometries per frame, dispose materials, and add WebGL fallback
- **[#2](https://github.com/punkueberfall/fit-my-bike/issues/2)** `perf(web)` — Code-split Three.js stage and bike database below 500 kB main chunk
- **[#3](https://github.com/punkueberfall/fit-my-bike/issues/3)** `perf(video)` — Cache `PoseLandmarker`, offload signal processing to Web Worker, guard video edge cases
- **[#4](https://github.com/punkueberfall/fit-my-bike/issues/4)** `arch(boundaries)` — Decouple `core/` from `video/`, guard `localStorage` writes, add architecture & lint CI checks
- **[#5](https://github.com/punkueberfall/fit-my-bike/issues/5)** `security(csp)` — Tighten CSP, validate image MIME types, add Claude model & key controls

### Phase 2 — Accessibility & UI/UX Polish
- **[#6](https://github.com/punkueberfall/fit-my-bike/issues/6)** `ui(a11y)` — Fix radio `name` attributes, add `<h1>` landmark, wire ARIA `tabpanel` & `aria-describedby`
- **[#7](https://github.com/punkueberfall/fit-my-bike/issues/7)** `ui(polish)` — Touch ergonomics, scroll containment, tactile micro-interactions, dropzone highlight, `useMemo`, and theme toggle

### Phase 3 — Biomechanics & Rider Roadmap
- **[#8](https://github.com/punkueberfall/fit-my-bike/issues/8)** `feat(biomechanics)` — Expose optional torso input and intensity-based knee-flexion ranges
- **[#9](https://github.com/punkueberfall/fit-my-bike/issues/9)** `feat(video)` — Before/after video comparison snapshots and real-footage frontal validation
- **[#10](https://github.com/punkueberfall/fit-my-bike/issues/10)** `feat(profiles)` — Schema-versioned JSON profile export/import and multi-bike comparison
