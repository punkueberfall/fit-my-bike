# 🚴 Fit My Bike — Roadmap & Release History

> **Open-source, browser-only bike fitting (MIT)** · Single-source 2D/3D biomechanical model, on-device MediaPipe pose tracking, literature-backed fitting rules (**A–D** grades), 118-bike geometry database, and bilingual DE/EN UI.

---

## Release History

### v0.1 — Public Open-Source Foundation (2026-12-25)
- **Initial Release (`2318ecb`):** Complete static browser app for road, gravel, and triathlon bike fitting — sagittal kinematic model (`src/core/bike.ts`, `src/core/rider.ts`), cited rule engine (`src/core/fit.ts`) with full bibliography (`docs/evidence.md`, `src/core/sources.json`), 72-bike / 11-brand geometry database (`data/bikes/`), local PDF & pasted-table parser (`src/import/table.ts`, `src/import/pdf.ts`), optional BYOK Claude Vision chart OCR & report Q&A (`src/import/claude.ts`), interactive Three.js 2D/3D stage (`src/ui/scene.ts`), on-device MediaPipe pose tracking with Viterbi leg untangling & Huber-IRLS Fourier stroke fitting (`src/video/pose.ts`, `src/video/signal.ts`), privacy-enforcing CSP, and GitHub Pages CI/CD.
- **Rebrand to Fit My Bike (`e5d993d`):** Unified repository, package, local-storage namespace (`fitmybike.*`), and DE/EN branding under **Fit My Bike**.
- **Video Concurrency & Lifecycle Reliability (`0cee5a6`, `863a7d4`):** Functional state merges so concurrent side/front/rear clip analyses preserve all results, plus shared `AbortController` cancellation when clearing entries or switching bike discipline.
- **Evidence Discipline (`b1e609d`):** Removed the knee-to-wall mobility check to keep rider intake strictly grounded in actionable, evidence-backed checks (straight leg raise & knee to chest).

### v0.2 — Architecture Hardening, Performance, UI/A11y Polish & Multi-Bike Profiles (2026-12-26)
- **Zero-Allocation 3D Animation & WebGL Fallback ([#1](https://github.com/punkueberfall/fit-my-bike/issues/1)):** Pre-allocated Three.js leg/crank rig updated purely via transform matrices per frame, full material disposal on palette switch/unmount, and a pure 2D SVG fallback when WebGL is unavailable.
- **73% Smaller Main Bundle ([#2](https://github.com/punkueberfall/fit-my-bike/issues/2)):** Lazy-loaded Three.js stage, on-demand `OrbitControls`, lazy route steps, and virtual compact bike search index (`virtual:bike-index` + on-demand bike JSON loading) cutting the main entry chunk from **1,007.5 kB → 271.9 kB** (`89.9 kB` gzip).
- **Resilient Video Pipeline & Web Worker Offload ([#3](https://github.com/punkueberfall/fit-my-bike/issues/3)):** Cached `PoseLandmarker` with monotonic timestamps & idle release, dedicated Web Worker (`src/video/worker.ts`) for Huber-IRLS/bootstrap math, guards for `Infinity`/zero durations, and clean abort-listener disposal.
- **Strict Layer Boundaries, Safe Storage & CI Lint ([#4](https://github.com/punkueberfall/fit-my-bike/issues/4)):** Decoupled `src/core/` via `src/core/videoTypes.ts`, automated boundary & circular-import tests (`src/architecture.test.ts`), `try/catch` storage wrappers (`src/ui/storage.ts`), plus `typecheck` and `oxlint` in CI.
- **CSP Hardening & Claude BYOK Controls ([#5](https://github.com/punkueberfall/fit-my-bike/issues/5)):** Tightened CSP (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`), strict image MIME validation, selectable Claude models & sensible token limits, `sessionStorage`-only toggle, and 1-click key clear.
- **WCAG 2.1 AA Accessibility Fixes ([#6](https://github.com/punkueberfall/fit-my-bike/issues/6)):** Shared `useId()` radio `name` attributes in `Choice` and `Sizes`, semantic `<h1>` landmark, full ARIA `tablist`/`tabpanel` + arrow-key navigation in `BikeStep`, and `aria-describedby` field error/hint linkage.
- **UI/UX Guidelines Polish ([#7](https://github.com/punkueberfall/fit-my-bike/issues/7)):** `touch-action: manipulation`, snappy `150 ms` tactile `:active` micro-interactions (respecting `prefers-reduced-motion`), `overscroll-behavior: contain`, `scrollbar-gutter: stable`, frosted `.stage-bar`, drag-over highlight on `.drop`, `useMemo` for `rankSizes()`, and Light / Dark / Auto theme toggle.
- **Torso Length & Intensity-Based Knee Ranges ([#8](https://github.com/punkueberfall/fit-my-bike/issues/8)):** Exposed optional `torso` measurement in `RiderStep` and implemented Grade-A Swart & Holliday (2019) knee-flexion ranges (`33–43°` comfort / moderate intensity vs. `30–40°` performance / high intensity).
- **Before/After Video Comparison & Frontal Validation Tests ([#9](https://github.com/punkueberfall/fit-my-bike/issues/9)):** Saved baseline snapshots with live `Δ` diffs in `VideoStep` & `ResultStep`, plus expanded occlusion/edge-case frontal tests.
- **Local Multi-Bike Profiles & JSON Export/Import ([#10](https://github.com/punkueberfall/fit-my-bike/issues/10)):** Schema-versioned JSON profile export/import (`src/ui/profiles.ts`), local profile switcher, and side-by-side two-bike geometry/position comparison table.
- **Expanded Open Bike Database (+46 Official Models → 118 Bikes / 16 Brands):** Added verified manufacturer geometries from Cervélo (8), Wilier (11), Pinarello (8), Merida (+5), KTM (5), Colnago (5), and Winspace (+4) across 64 road, 38 gravel, and 16 triathlon/TT frames.

### v0.3 — Excellence Audit Hardening, Security, Video UX & GPU Efficiency (2026-12-26)
- **MediaPipe Timestamp Drift & Video Lifecycle Fix ([#11](https://github.com/punkueberfall/fit-my-bike/issues/11)):** Fixed quadratic per-frame timestamp growth across pooled clips via anchored `clipBaseMs` + pure `frameTimestampMs()` preserving real `~33 ms` inter-frame timing, and added unmount `AbortController` cleanup in `VideoStep`.
- **Security Hardening & Pinned CI Supply Chain ([#12](https://github.com/punkueberfall/fit-my-bike/issues/12)):** Deep validation of JSON profile imports (`512 kB` cap, `pains` allowlist, body/setup bounds, `bike.sizes`, `^https://` URL guard, `video`/`baseline` schema checks), Claude request guards (`5 MB` image cap, `45 s` timeout + abort, XML report escaping, plain-text replies), removed `'unsafe-eval'` from CSP + added `no-referrer`, and SHA-pinned all GitHub Actions in `.github/workflows/pages.yml`.
- **Form Reliability & React ErrorBoundary ([#13](https://github.com/punkueberfall/fit-my-bike/issues/13)):** Fixed `NumberField` wiping lone minus signs/trailing decimals while typing negative triathlon setback via focus-aware sync + `parseNumberInput()`, converted `Review` inputs to controlled values with `key={importGen}`, and wrapped steps in a bilingual `ErrorBoundary` with Reload/Reset recovery.
- **Video Start-Time Trim Slider & Model-Loading Phase ([#14](https://github.com/punkueberfall/fit-my-bike/issues/14)):** Added interactive clip preview + start-time scrubber for videos longer than `22 s` (skipping mount/clip-in) and explicit `model` (~43 MB once) / `video` / `analysing` progress phases.
- **Workflow Polish & Full PDF Report Export ([#15](https://github.com/punkueberfall/fit-my-bike/issues/15)):** Added category filter pills (`All` / `Road` / `Gravel` / `Triathlon`) with live hit counter, `loadBike()` error alert, header stepper completion indicators (`✓`), `MAX_DOC_BYTES` (10 MB) guard, and `beforeprint`/`afterprint` auto-expand of all recommendation cards for complete PDF exports.
- **Demand-Driven 3D GPU Idle & Expanded Tests ([#16](https://github.com/punkueberfall/fit-my-bike/issues/16)):** Switched `scene.ts` to demand-driven rendering when paused (zero idle GPU work; renders on update/resize/palette/orbit change), eliminated triple initial `rebuild()` on mount, and expanded tests to **11 files / 172 passing tests**.

---

## Future Ideas (Post-v0.3)
- Real indoor-trainer front/rear video validation dataset alongside synthetic benchmarks.
- Expanded open bike database (community PRs welcome — see [`CONTRIBUTING.md`](../CONTRIBUTING.md)).

---

## Related Documentation
- [Architecture Review & Engineering Roadmap](architecture-review-and-roadmap.md)
- [UI/UX Design Review](ui-design-review.md)
- [Scientific Evidence Base](evidence.md)
- [Original Build Plan](PLAN.md)
- [Issues & History](https://github.com/punkueberfall/fit-my-bike/issues?q=is%3Aissue)
