import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { releasePoseModel } from '../video/pose.ts'
import { ErrorBoundary } from './ErrorBoundary.tsx'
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

function loadTheme(): Theme {
  const saved = safeGet(THEME)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => (safeGet(LANG) ?? navigator.language.slice(0, 2)) === 'de' ? 'de' : 'en')
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [s, setState] = useState<State>(load)
  const [step, setStep] = useState(0)
  const [analyses, setAnalyses] = useState(() => new AbortController())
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

  const go = (n: number) => { setStep(n); scrollTo({ top: 0 }) }
  const de = lang === 'de'
  const names = de ? ['Du', 'Rad', 'Video', 'Ergebnis'] : ['You', 'Bike', 'Video', 'Result']
  const heads = de ? ['Über dich', 'Dein Rad', 'Videoanalyse', ''] : ['About you', 'Your bike', 'Video analysis', '']
  const doneFlags = [d.ready, Boolean(s.frame), Boolean(s.video.side || s.video.front || s.video.rear), false]
  const themeLabel: Record<Theme, string> = de
    ? { system: 'Auto', light: 'Hell', dark: 'Dunkel' }
    : { system: 'Auto', light: 'Light', dark: 'Dark' }
  const nextTheme = () => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length])

  return (
    <LangContext value={lang}>
      <header>
        <h1 className="brand">Fit My Bike</h1>
        <nav aria-label={de ? 'Schritte' : 'Steps'}>
          {names.map((n, i) => (
            <button
              key={n}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => go(i)}
            >
              {n}{doneFlags[i] && <span className="step-done" aria-label={de ? ' ausgefüllt' : ' completed'}> ✓</span>}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="theme-btn"
            onClick={nextTheme}
            aria-label={de ? `Farbschema: ${themeLabel[theme]}` : `Theme: ${themeLabel[theme]}`}
          >
            {themeLabel[theme]}
          </button>
          <button className="lang" lang={de ? 'en' : 'de'} onClick={() => setLang(de ? 'en' : 'de')}>{de ? 'English' : 'Deutsch'}</button>
        </div>
      </header>
      <main>
        <Stage d={d} compare={step === 3 && d.ready && !s.rider.redFlag && s.frame !== null} example={!d.ready || !s.frame} />
        <div className="panel">
          <ErrorBoundary lang={lang} onReset={resetAll}>
            {heads[step] && <h2>{heads[step]}</h2>}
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
          </ErrorBoundary>
          {step < 3 && <div className="next">
            <button className="primary" onClick={() => go(step + 1)}>{de ? 'Weiter: ' : 'Next: '}{names[step + 1]}</button>
            {step === 1 && <button onClick={() => go(3)}>{de ? 'Ohne Video zum Ergebnis' : 'Skip video, show result'}</button>}
          </div>}
          <footer>
            <p>{de ? 'Alles bleibt auf deinem Gerät.' : 'Everything stays on your device.'} <button className="link" onClick={resetAll}>{de ? 'Eingaben löschen' : 'Clear my entries'}</button></p>
          </footer>
        </div>
      </main>
    </LangContext>
  )
}
