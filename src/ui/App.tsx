import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { BIKE_INDEX } from '../bikes.ts'
import { releasePoseModel } from '../video/pose.ts'
import { ErrorBoundary } from './ErrorBoundary.tsx'
import { Hero } from './Hero.tsx'
import { LangContext, type Lang } from './i18n.ts'
import { RiderStep } from './RiderStep.tsx'
import { Stage } from './Stage.tsx'
import { derive, EMPTY, load, save, type SetState, type State } from './state.ts'
import { safeGet, safeRemove, safeSet } from './storage.ts'

const BikeStep = lazy(() => import('./BikeStep.tsx').then((m) => ({ default: m.BikeStep })))
const VideoStep = lazy(() => import('./VideoStep.tsx').then((m) => ({ default: m.VideoStep })))
const ResultStep = lazy(() => import('./ResultStep.tsx').then((m) => ({ default: m.ResultStep })))

const LANG = 'fitmybike.lang'
const THEME = 'fitmybike.theme'
type Theme = 'system' | 'light' | 'dark'
const THEMES: Theme[] = ['system', 'light', 'dark']
const BRAND_COUNT = new Set(BIKE_INDEX.map((b) => b.brand)).size

function loadTheme(): Theme {
  const saved = safeGet(THEME)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function ThemeIcon({ theme }: { theme: Theme }) {
  if (theme === 'light') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    )
  }
  if (theme === 'dark') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M13.2 9.9A5.5 5.5 0 0 1 6.1 2.8a5.6 5.6 0 1 0 7.1 7.1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 2.5a5.5 5.5 0 0 1 0 11V2.5Z" fill="currentColor" />
    </svg>
  )
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => (safeGet(LANG) ?? navigator.language.slice(0, 2)) === 'de' ? 'de' : 'en')
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [s, setState] = useState<State>(load)
  const [step, setStep] = useState(0)
  const [analyses, setAnalyses] = useState(() => new AbortController())
  const studioRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const d = useMemo(() => derive(s), [s])
  const set: SetState = (p) => setState((x) => ({ ...x, ...(typeof p === 'function' ? p(x) : p) }))
  /** Clips still being measured belong to entries that are about to go. */
  const stopAnalyses = () => { analyses.abort(); setAnalyses(new AbortController()) }
  const resetAll = () => { stopAnalyses(); releasePoseModel(); setState(EMPTY); go(0) }

  useEffect(() => save(s), [s])
  useEffect(() => { document.documentElement.lang = lang; safeSet(LANG, lang) }, [lang])
  useEffect(() => {
    if (theme === 'system') {
      document.documentElement.removeAttribute('data-theme')
      safeRemove(THEME)
    } else {
      document.documentElement.setAttribute('data-theme', theme)
      safeSet(THEME, theme)
    }
  }, [theme])

  /* Hairline GPU scroll-progress bar */
  useEffect(() => {
    const bar = progressRef.current
    if (!bar) return
    let ticking = false
    const update = () => {
      ticking = false
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const p = Math.min(1, Math.max(0, window.scrollY / max))
      bar.style.transform = `scaleX(${p.toFixed(4)})`
    }
    const onScroll = () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(update)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    update()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const scrollToStudio = () => {
    const el = studioRef.current
    if (!el) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 68)
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  }

  const go = (n: number) => {
    setStep(n)
    scrollToStudio()
  }

  const de = lang === 'de'
  const names = de ? ['Du', 'Rad', 'Video', 'Ergebnis'] : ['You', 'Bike', 'Video', 'Result']
  const heads = de ? ['Über dich', 'Dein Rad', 'Videoanalyse', ''] : ['About you', 'Your bike', 'Video analysis', '']
  const stepHints = de
    ? [
      'Körpermaße, Beweglichkeit und Beschwerden bestimmen deinen Ausgangspunkt.',
      'Wähle aus 118 Hersteller-Geometrien, importiere eine Tabelle oder gib 4 Werte ein.',
      'Optional: 15–20 s Treten von der Seite messen reale Winkel direkt im Browser.',
      '',
    ]
    : [
      'Body measurements, mobility checks and discomfort define your starting envelope.',
      'Pick from 118 maker charts, import a PDF/table or enter four frame numbers.',
      'Optional: 15–20 s of steady pedalling measures real angles on your device.',
      '',
    ]
  const doneFlags = [d.ready, Boolean(s.frame), Boolean(s.video.side || s.video.front || s.video.rear), false]
  const themeLabel: Record<Theme, string> = de
    ? { system: 'Auto', light: 'Hell', dark: 'Dunkel' }
    : { system: 'Auto', light: 'Light', dark: 'Dark' }
  const nextTheme = () => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length])
  const bikeBadge = s.bike && s.frame
    ? `${s.bike.brand ? `${s.bike.brand} ` : ''}${s.bike.model} · ${s.frame.label}`
    : s.frame
      ? `${de ? 'Eigener Rahmen' : 'Custom frame'} · ${Math.round(s.frame.stack)}/${Math.round(s.frame.reach)}`
      : undefined

  return (
    <LangContext value={lang}>
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />
      <header className="topbar">
        <div className="topbar-inner">
          <a href="#top" className="brand" aria-label="Fit My Bike">
            <svg className="brand-mark" width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="12.5" stroke="var(--celeste)" strokeWidth="2.6" />
              <circle cx="16" cy="16" r="3" fill="var(--ink)" />
              <path d="M16 16 24.5 9.5" stroke="var(--giro)" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M16 16H26.5" stroke="var(--celeste)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 3" />
            </svg>
            <span className="brand-name">FIT MY BIKE</span>
          </a>
          <nav className="stepper" aria-label={de ? 'Schritte' : 'Steps'}>
            {names.map((n, i) => (
              <button
                key={n}
                type="button"
                aria-current={i === step ? 'step' : undefined}
                className={doneFlags[i] ? 'is-done' : undefined}
                onClick={() => go(i)}
              >
                <span className="step-num" aria-hidden="true">0{i + 1}</span>
                <span>{n}</span>
                {doneFlags[i] && <span className="step-done" aria-label={de ? ' ausgefüllt' : ' completed'}>✓</span>}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="pill-btn theme-btn"
              onClick={nextTheme}
              aria-label={de ? `Farbschema: ${themeLabel[theme]}` : `Theme: ${themeLabel[theme]}`}
            >
              <ThemeIcon theme={theme} />
              <span>{themeLabel[theme]}</span>
            </button>
            <button
              type="button"
              className="pill-btn lang"
              lang={de ? 'en' : 'de'}
              onClick={() => setLang(de ? 'en' : 'de')}
            >
              {de ? 'EN' : 'DE'}
            </button>
          </div>
        </div>
      </header>

      <Hero
        bikeCount={BIKE_INDEX.length}
        brandCount={BRAND_COUNT}
        ready={d.ready}
        onStart={scrollToStudio}
      />

      <main ref={studioRef} id="studio" className="studio">
        <Stage
          d={d}
          compare={step === 3 && d.ready && !s.rider.redFlag && s.frame !== null}
          example={!d.ready || !s.frame}
          bikeBadge={bikeBadge}
        />
        <div className="panel">
          <ErrorBoundary lang={lang} onReset={resetAll}>
            <div key={step} className="step-body">
              {heads[step] && (
                <div className="step-header">
                  <span className="step-kicker">
                    {de ? `Schritt 0${step + 1} / 04` : `Step 0${step + 1} / 04`}
                  </span>
                  <h2>{heads[step]}</h2>
                  {stepHints[step] && <p className="step-lead">{stepHints[step]}</p>}
                </div>
              )}
              {step === 0 && <RiderStep rider={s.rider} set={(p) => {
                const newType = p.discipline && p.discipline !== s.rider.discipline
                if (newType) stopAnalyses()
                set({ rider: { ...s.rider, ...p }, ...(newType ? { bike: null, frame: null, setup: {}, video: {}, baseline: {} } : {}) })
              }} />}
              <Suspense fallback={<p className="hint">{de ? 'Wird geladen …' : 'Loading …'}</p>}>
                {step === 1 && <BikeStep s={s} d={d} set={set} />}
                {step === 2 && <VideoStep s={s} d={d} set={set} stop={analyses.signal} />}
                {step === 3 && <ResultStep s={s} d={d} lang={lang} go={go} set={set} />}
              </Suspense>
            </div>
          </ErrorBoundary>
          {step < 3 && (
            <div className="next">
              <button type="button" className="primary" onClick={() => go(step + 1)}>
                {de ? 'Weiter: ' : 'Next: '}{names[step + 1]}
              </button>
              {step === 1 && (
                <button type="button" onClick={() => go(3)}>
                  {de ? 'Ohne Video zum Ergebnis' : 'Skip video, show result'}
                </button>
              )}
            </div>
          )}
          <footer className="panel-footer">
            <p>
              {de ? 'Alles bleibt lokal auf deinem Gerät.' : 'Everything stays locally on your device.'}{' '}
              <button type="button" className="link" onClick={resetAll}>
                {de ? 'Eingaben löschen' : 'Clear my entries'}
              </button>
            </p>
          </footer>
        </div>
      </main>

      <section id="architecture" className="spec-band" aria-labelledby="spec-title">
        <div className="spec-inner">
          <div className="spec-head">
            <span className="section-index">02 · {de ? 'Methodik & Datenschutz' : 'Evidence & Privacy'}</span>
            <h2 id="spec-title">
              {de ? 'Kein Black-Box-Orakel. Nachprüfbare Biomechanik.' : 'No black-box oracle. Auditable biomechanics.'}
            </h2>
          </div>

          <div className="spec-grid">
            <div className="spec-card spec-wide">
              <h3>{de ? 'Wie eine Empfehlung entsteht' : 'How every recommendation is derived'}</h3>
              <ol className="pipeline-list">
                <li>
                  <span className="pipe-num">01</span>
                  <div>
                    <b>{de ? 'Geometrie & Körpermodell' : 'Geometry & Body Model'}</b>
                    <p>{de ? 'Ein einzelnes Koordinatensystem speist 2D-Zeichnung, 3D-Szene und alle Regelberechnungen.' : 'One sagittal coordinate system drives the 2D drawing, 3D scene and every rule calculation.'}</p>
                  </div>
                </li>
                <li>
                  <span className="pipe-num">02</span>
                  <div>
                    <b>{de ? 'Lokale Pose-AI & Signalverarbeitung' : 'On-Device Pose AI & Signal Worker'}</b>
                    <p>{de ? 'MediaPipe läuft lokal im Browser; ein Web Worker entwirrt Beine per Viterbi, fittet robuste Fourier-Kurven und berechnet 95-%-Intervalle.' : 'MediaPipe runs locally; a Web Worker runs Viterbi leg untangling, Huber-reweighted Fourier stroke fitting and 95% confidence intervals.'}</p>
                  </div>
                </li>
                <li>
                  <span className="pipe-num">03</span>
                  <div>
                    <b>{de ? 'Deterministische Regeln (Grad A–D)' : 'Deterministic Rules (Grades A–D)'}</b>
                    <p>{de ? 'Jede Änderung nennt Grund, Literaturquelle und Evidenzgrad. Typische 2D-Pose-Abweichung von 3–6° wird offen benannt.' : 'Every adjustment states its reason, source link and evidence grade. Typical 3–6° 2D pose offset is stated openly.'}</p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="spec-card spec-narrow">
              <h3>{de ? 'Datenschutz & Grenzen' : 'Privacy & Network Boundary'}</h3>
              <dl className="spec-ledger">
                <div>
                  <dt>CSP</dt>
                  <dd><code>default-src &apos;self&apos;</code></dd>
                </div>
                <div>
                  <dt>{de ? 'Videos' : 'Videos'}</dt>
                  <dd>{de ? 'Nie hochgeladen (0 KB extern)' : 'Never uploaded (0 KB outbound)'}</dd>
                </div>
                <div>
                  <dt>{de ? 'Speicher' : 'Storage'}</dt>
                  <dd><code>localStorage</code> {de ? 'im Browser' : 'in browser'}</dd>
                </div>
                <div>
                  <dt>Claude BYOK</dt>
                  <dd>{de ? 'Freiwillig · nur Bild/Bericht' : 'Optional · chart/report only'}</dd>
                </div>
                <div>
                  <dt>{de ? 'Lizenz' : 'License'}</dt>
                  <dd>MIT · Open Source</dd>
                </div>
              </dl>
              <div className="spec-links">
                <a href="https://github.com/punkueberfall/fit-my-bike" target="_blank" rel="noreferrer">GitHub Repository</a>
                <a href="https://github.com/punkueberfall/fit-my-bike/wiki/Bike-Database" target="_blank" rel="noreferrer">{de ? '118-Räder-Wiki' : '118-Bike Wiki'}</a>
                <a href="https://github.com/punkueberfall/fit-my-bike/blob/main/docs/evidence.md" target="_blank" rel="noreferrer">{de ? 'Quellen (evidence.md)' : 'Evidence Log'}</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </LangContext>
  )
}
