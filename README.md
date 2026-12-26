# 🚴 Fit My Bike

[![Test and publish](https://github.com/punkueberfall/fit-my-bike/actions/workflows/pages.yml/badge.svg)](https://github.com/punkueberfall/fit-my-bike/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![100% Client-Side](https://img.shields.io/badge/100%25%20Client--Side-Browser%20Only-10b981.svg)](https://punkueberfall.github.io/fit-my-bike/)

**Free, privacy-first, open-source bike fitting for road, gravel, and triathlon bikes** — built around a single-source 2D/3D biomechanical model, on-device MediaPipe pose tracking with stroke-curve signal processing, deterministic literature-backed fitting rules (**A–D** evidence grades), an open **118-bike / 16-brand** geometry database, local PDF/table chart import, and full **English & German** UI. Runs entirely in your browser with zero backend and no account.

> **English summary below** · [Open Live App](https://punkueberfall.github.io/fit-my-bike/) · [Zur deutschen Anleitung springen](#-deutsch--funktionen--lokale-entwicklung) · [Roadmap & Release History](docs/ROADMAP.md) · [Architecture Review](docs/architecture-review-and-roadmap.md) · [Wiki](https://github.com/punkueberfall/fit-my-bike/wiki)

---

## Screenshot

![Fit My Bike — Result with 2D/3D side view of rider and bike, dimensions, and cited recommendations](docs/screenshot.jpg)

---

## Why Fit My Bike?

- **AI Measures, Cited Rules Decide:** MediaPipe Pose Landmarker extracts joint trajectories frame by frame on your device (cached across clips with monotonic real-time timestamps, explicit model-loading feedback, and a start-time trim slider for longer clips); a Web Worker runs two-state Viterbi leg untangling, Huber-reweighted Fourier stroke fitting, and block-bootstrap 95% confidence intervals. Pure, reproducible rules in [`src/core/fit.ts`](src/core/fit.ts) compare those angles against published literature in [`docs/evidence.md`](docs/evidence.md) — including intensity-based dynamic knee-flexion ranges (`33–43°` comfort vs. `30–40°` performance, Grade A) — and grade every recommendation **A** to **D**.
- **Before/After Video Comparison:** Save baseline video measurements and see exact angle deltas (`Δ°` / `Δ mm`) after small adjustments — compensating for 2D pose tracking's systematic offset.
- **Every Recommendation Says Why:** What to change, what the setting does, why it applies to you, how certain the evidence is, and the exact source link — and where research has no answer, the app says so explicitly. Printing / PDF export automatically expands all recommendation cards with full sources.
- **100% Client-Side & Privacy-First:** Static site with no backend, no accounts, and no analytics. Videos are never uploaded; a strict Content-Security-Policy (without `'unsafe-eval'`) and `no-referrer` policy in [`index.html`](index.html) block MediaPipe telemetry pings so only your own origin (and optionally `api.anthropic.com` if you supply your own key) is ever contacted.
- **Single-Source 2D & 3D Biomechanical Model:** One sagittal coordinate model (`src/core/bike.ts`, `src/core/rider.ts`) drives both the rule engine and the zero-allocation, demand-driven Three.js 2D/3D stage (pauses GPU loop when idle, includes an automatic 2D SVG fallback if WebGL is unavailable, and supports Auto / Light / Dark themes).
- **118 Sourced Bikes Across 16 Brands + Multi-Bike Profiles:** Filter 64 road, 38 gravel, and 16 triathlon/TT bikes sourced directly from manufacturer charts (see [Bike Database Wiki](https://github.com/punkueberfall/fit-my-bike/wiki/Bike-Database)), import any maker's PDF or pasted table locally, enter four frame values manually, save multiple local bike profiles with side-by-side comparison, and export/import strictly schema-validated JSON backups.
- **Optional Bring-Your-Own-Key Claude Helper:** Supply your own Anthropic API key (supports session-only mode, selectable models, 5 MB image cap, 45 s timeout/abort, XML report escaping, and 1-click key clear) to OCR geometry screenshots or ask follow-up questions about your finished report. Claude explains results — it never sets or overrides fit numbers.

### Two Ways to Use It

| | Simple Fit | Video Fit |
| --- | --- | --- |
| **You provide** | Height, inseam, two mobility checks, optional torso/shoulder/arm measurements, any pain | Plus 15–20 s of steady pedalling from the side (and optionally front & rear) |
| **The app does** | Predicts joint angles with the biomechanical body model | Measures joint angles on-device with MediaPipe Pose AI + Web Worker stroke curve fitting |
| **Time** | ~5 minutes | ~20 minutes including filming |

---

## Quick Start & Local Development

### Option A — Use Directly in Your Browser (Zero Setup)

Open **[punkueberfall.github.io/fit-my-bike](https://punkueberfall.github.io/fit-my-bike/)** on desktop, tablet, or phone.

### Option B — Local Development

```bash
git clone https://github.com/punkueberfall/fit-my-bike.git
cd fit-my-bike
npm install
npm run dev
```

Open `http://localhost:5173`.

### Run Checks Locally

```bash
npm run typecheck  # TypeScript strict typecheck (tsc --noEmit)
npm run lint       # Oxlint static analysis
npm test           # Vitest unit, signal-processing, architecture, security/profile & 118-bike DB tests (172 tests)
npm run build      # Typecheck + code-split Vite static production bundle in dist/
```

---

## 🇩🇪 Deutsch — Funktionen & Lokale Entwicklung

Kostenloses, datenschutzfreundliches **Open-Source-Bikefitting für Rennrad, Gravel und Triathlon** — vollständig im Browser, ohne Konto und ohne Server.

### Highlights

- **KI misst, belegte Regeln entscheiden:** MediaPipe Pose Landmarker erkennt deine Gelenke direkt auf deinem Gerät (kein Video-Upload, zwischen Clips gecacht, mit Startzeit-Schieberegler zum Überspringen von Aufsteigen/Einklicken und expliziter Modell-Ladephase). Ein Web Worker berechnet die Tretkurve (Viterbi-Beinentwirrung, robuste Fourier-Kurve, 95-%-Konfidenzintervall); deterministische Regeln in [`src/core/fit.ts`](src/core/fit.ts) leiten daraus die kleinste sinnvolle Änderung ab — inkl. optionaler Rumpflänge, intensitätsabhängiger Kniewinkel (`33–43°` Komfort vs. `30–40°` Tempo, Grad A), Evidenzgrad **A–D**, Quellenlinks aus [`docs/evidence.md`](docs/evidence.md) und vollständigem PDF-Druck (klappt alle Karten automatisch auf).
- **Vorher-/Nachher-Video-Vergleich:** Speichere einen Vorher-Clip als Baseline und vergleiche Winkel-Änderungen (`Δ°` / `Δ mm`) direkt nach jeder Einstellung.
- **Einheitliches 2D-/3D-Modell:** Die Seitenansicht (mit Stack-, Reach-, Sattelhöhen- und Rumpfwinkel-Bemaßung) sowie die drehbare 3D-Ansicht zeichnen exakt dieselben Koordinaten (Zero-Allocation, Demand-Driven GPU-Rendering im Leerlauf, 2D-SVG-Fallback ohne WebGL, Auto/Hell/Dunkel-Theme).
- **118 Räder von 16 Marken + Multi-Bike-Profile:** 64 Rennräder, 38 Gravelbikes und 16 Triathlon-/TT-Räder mit Kategorie-Filter direkt aus Hersteller-Tabellen ([vollständige Markenliste im Wiki](https://github.com/punkueberfall/fit-my-bike/wiki/Bike-Database)), lokaler PDF-/Tabellen-Import, manuelle Eingabe (4 Werte), Multi-Bike-Vergleich sowie streng validierter lokaler JSON-Export/Import.
- **Ehrliche Grenzen & Red-Flag-Schutz:** Bei medizinischen Warnzeichen (z. B. bleibende Taubheit, geschwollenes/blockiertes Knie, Wadenschwellung) zeigt die App bewusst keine Millimeter-Werte, sondern verweist auf ärztliche Abklärung.

### Lokal starten & testen

```bash
git clone https://github.com/punkueberfall/fit-my-bike.git
cd fit-my-bike
npm install
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm run typecheck  # TypeScript-Prüfung
npm run lint       # Oxlint-Prüfung
npm test           # 172 Vitest-Tests (Modell, Regeln, Architektur, Video-Signal, Sicherheit/Profile, 118 Bikes)
npm run build      # Typecheck + Code-Splitting-Build in dist/
```

---

## How Far to Trust It & Scientific Evidence

All biomechanical ranges and citations live in [`docs/evidence.md`](docs/evidence.md) and [`src/core/sources.json`](src/core/sources.json):

- **Pose AI Accuracy:** 2D pose tracking is typically off by **3° to 6°** at knee and hip. Comparing **before and after** a small adjustment from the same camera position is more reliable than any single number.
- **OpenVelo Cross-Check:** On four square-on sample clips, measured angles agreed within **3°** with [OpenVelo](https://github.com/pgeedh/OpenVelo) (same pose model), validating our angle & stroke math (not the pose model itself).
- **Front & Rear Analysis:** Currently tested with synthetic and occlusion trajectories only — real indoor-trainer footage validation remains a post-`v0.2` goal.
- **Inseam Formulas:** Only a starting point; published studies show 63–73% of riders land outside the target dynamic knee angle with formula-only setups.
- **Evidence Grades (A–D):** Many bike-fitting ranges reflect practitioner consensus rather than clinical trials. Every card states its grade (**A** = systematic reviews / multiple studies, **B** = single studies, **C** = fitter consensus, **D** = weak / assumption).
- **No Injury-Prevention Claim:** Current literature finds no proven causal link between bike fitting and 12-month injury prevention, so the app makes no such claim.

---

## Privacy, Network Boundaries & Local Storage

| Mechanism | Purpose & Privacy Boundary |
| --- | --- |
| **CSP & Referrer (`index.html`)** | `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `connect-src 'self' blob: data: https://api.anthropic.com`, `object-src 'none'`, `base-uri 'self'`, and `referrer=no-referrer` — blocks MediaPipe usage telemetry to Google while allowing local WASM/model loading and optional user-initiated Claude calls. |
| **`fitmybike.v1` (`localStorage`)** | Stores your rider measurements, selected bike/setup, video summary, and saved baseline clips locally in your browser. Clear anytime via **Clear my entries**. |
| **`fitmybike.profiles.v1` (`localStorage`)** | Stores optional named multi-bike profiles locally for switching, side-by-side comparison, and JSON export/import. |
| **`fitmybike.lang` & `fitmybike.theme` (`localStorage`)** | Stores your selected UI language (`de` / `en`) and optional Light / Dark / Auto theme preference. |
| **`fitmybike.anthropicKey` (`localStorage` or `sessionStorage`)** | Optional user-provided Anthropic API key (supports session-only mode & 1-click clear). Only a validated geometry image or finished JSON report is sent to `api.anthropic.com` when you explicitly trigger it. Videos are **never** sent. |

---

## Contributing — Add a Bike or Improve a Rule

- **Add a Bike:** Add one JSON file in [`data/bikes/`](data/bikes) copied directly from the manufacturer's own geometry page or PDF (with `source` URL and `retrieved` date — never scraped from Geometry Geeks or Bike Insights). Run `npm test` to verify schema, plausible bounds, monotonic stack, and top-tube trigonometry automatically.
- **Change a Rule:** Update [`src/core/fit.ts`](src/core/fit.ts), [`docs/evidence.md`](docs/evidence.md), and [`src/core/sources.json`](src/core/sources.json) with an explicit evidence grade, study population note, bilingual DE/EN explanation, and unit test.
- Full instructions: [`CONTRIBUTING.md`](CONTRIBUTING.md).

---

## ⚠️ Disclaimer (Medical & Safety)

Fit My Bike is **not a medical device** and does not replace a clinical examination, physiotherapy, or an in-person professional bike fit. When red-flag symptoms (e.g., persistent numbness, swollen/hot/locking knee, leg weakness, post-accident back pain, or unilateral calf swelling) are reported, the app intentionally withholds all setup numbers and advises prompt medical evaluation. Always adjust one setting at a time in small increments (2–5 mm) and test across rides. **Use at your own risk** (see [`LICENSE`](LICENSE)).

---

## License / Lizenz

Built with Claude Code. Source code is licensed under the **MIT License** — see [`LICENSE`](LICENSE). Third-party components (MediaPipe Pose Landmarker heavy model, pdf.js, Three.js, React, Barlow fonts, Anthropic SDK) are listed in [`THIRD_PARTY.md`](THIRD_PARTY.md).
