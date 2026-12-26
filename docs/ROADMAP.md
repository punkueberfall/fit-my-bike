# 🚴 Fit My Bike — Roadmap & Release History

> **Open-source, browser-only bike fitting (MIT)** · Single-source 2D/3D biomechanical model, on-device MediaPipe pose tracking, literature-backed fitting rules (**A–D** grades), 72-bike geometry database, and bilingual DE/EN UI.

---

## Release History (Retrospective)

### v0.1 — Public Open-Source Foundation (2026-12-25)
- **Initial Release (`2318ecb`):** Complete static browser app for road, gravel, and triathlon bike fitting — sagittal kinematic model (`src/core/bike.ts`, `src/core/rider.ts`), cited rule engine (`src/core/fit.ts`) with full bibliography (`docs/evidence.md`, `src/core/sources.json`), 72-bike / 11-brand geometry database (`data/bikes/`), local PDF & pasted-table parser (`src/import/table.ts`, `src/import/pdf.ts`), optional BYOK Claude Vision chart OCR & report Q&A (`src/import/claude.ts`), interactive Three.js 2D/3D stage (`src/ui/scene.ts`), on-device MediaPipe pose tracking with Viterbi leg untangling & Huber-IRLS Fourier stroke fitting (`src/video/pose.ts`, `src/video/signal.ts`), privacy-enforcing CSP, and GitHub Pages CI/CD.
- **Rebrand to Fit My Bike (`e5d993d`):** Unified repository, package, local-storage namespace (`fitmybike.*`), and DE/EN branding under **Fit My Bike**.
- **Video Concurrency & Lifecycle Reliability (`0cee5a6`, `863a7d4`):** Functional state merges so concurrent side/front/rear clip analyses preserve all results, plus shared `AbortController` cancellation when clearing entries or switching bike discipline.
- **Evidence Discipline (`b1e609d`):** Removed the knee-to-wall mobility check to keep rider intake strictly grounded in actionable, evidence-backed checks (straight leg raise & knee to chest).

---

## Upcoming Roadmap (Open Issues)

| Priority | Issue | Category | Milestone Scope |
| :---: | :---: | --- | --- |
| **Next** | [#1](https://github.com/punkueberfall/fit-my-bike/issues/1) | `performance`, `architecture` | **Zero-Allocation 3D Animation & Material Cleanup:** Reuse Three.js geometries in `pose()`, dispose materials on palette change/unmount, and add a graceful WebGL fallback. |
| **Next** | [#2](https://github.com/punkueberfall/fit-my-bike/issues/2) | `performance`, `architecture` | **Bundle Code-Splitting (<500 kB):** Lazy-load `Stage` / `three` / `OrbitControls` and split bike geometries into a compact search index + on-demand JSON loading. |
| **Next** | [#3](https://github.com/punkueberfall/fit-my-bike/issues/3) | `performance`, `architecture`, `bug` | **Video Pipeline Resilience & Worker Offload:** Cache `PoseLandmarker` across clips, move bootstrap/IRLS math to a Web Worker, guard `Infinity`/zero durations, and clean up abort listeners. |
| **Next** | [#6](https://github.com/punkueberfall/fit-my-bike/issues/6) | `ui-ux`, `accessibility`, `bug` | **WCAG 2.1 AA Accessibility Fixes:** Add shared `name` attributes to radio groups, add a semantic `<h1>` landmark, wire ARIA `tabpanel` / `aria-controls`, and connect field errors via `aria-describedby`. |
| **Planned** | [#4](https://github.com/punkueberfall/fit-my-bike/issues/4) | `architecture`, `enhancement` | **Layer Boundaries, Storage Guards & CI Lint:** Decouple `src/core/` from `src/video/` types, guard `localStorage` writes with `try/catch`, and add automated architecture-boundary + lint checks in CI. |
| **Planned** | [#5](https://github.com/punkueberfall/fit-my-bike/issues/5) | `architecture`, `enhancement` | **CSP Hardening & Claude BYOK Controls:** Tighten CSP (`object-src 'none'`, `base-uri 'self'`), validate image MIME types, add model selection / sensible token limits, session-only key option, and 1-click key clear. |
| **Planned** | [#7](https://github.com/punkueberfall/fit-my-bike/issues/7) | `ui-ux` | **UI Ergonomics & Polish:** Add `touch-action: manipulation`, tactile `:active` states, `overscroll-behavior: contain`, `scrollbar-gutter: stable`, dropzone drag highlight, `useMemo` for `rankSizes()`, and Light/Dark/System theme toggle. |
| **Roadmap** | [#8](https://github.com/punkueberfall/fit-my-bike/issues/8) | `biomechanics`, `enhancement`, `roadmap` | **Torso Measurement & Intensity-Based Knee Ranges:** Expose optional `torso` input in `RiderStep` and apply the documented Grade-A low- vs. high-intensity knee-flexion ranges (`33–43°` vs. `30–40°`). |
| **Roadmap** | [#9](https://github.com/punkueberfall/fit-my-bike/issues/9) | `biomechanics`, `roadmap` | **Before/After Clip Comparison & Real Frontal Validation:** Keep baseline vs. adjusted video snapshots with `Δ` diffs, and validate `analyseFrontal` on real indoor-trainer footage. |
| **Roadmap** | [#10](https://github.com/punkueberfall/fit-my-bike/issues/10) | `enhancement`, `roadmap` | **JSON Profile Export/Import & Multi-Bike Comparison:** Portable local profile backup/sharing and side-by-side frame/setup comparison without any backend. |

---

## Related Documentation
- [Architecture Review & Engineering Roadmap](architecture-review-and-roadmap.md)
- [UI/UX Design Review](ui-design-review.md)
- [Scientific Evidence Base](evidence.md)
- [Original Build Plan](PLAN.md)
- [Open Issues](https://github.com/punkueberfall/fit-my-bike/issues?q=is%3Aissue+is%3Aopen)
