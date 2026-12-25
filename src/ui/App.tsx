import { useEffect, useMemo, useState } from 'react'
import { BikeStep } from './BikeStep.tsx'
import { LangContext, type Lang } from './i18n.ts'
import { ResultStep } from './ResultStep.tsx'
import { RiderStep } from './RiderStep.tsx'
import { Stage } from './Stage.tsx'
import { derive, EMPTY, load, save, type SetState, type State } from './state.ts'
import { VideoStep } from './VideoStep.tsx'

const LANG = 'fitmybike.lang'

export function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem(LANG) ?? navigator.language.slice(0, 2)) === 'de' ? 'de' : 'en')
  const [s, setState] = useState<State>(load)
  const [step, setStep] = useState(0)
  const [analyses, setAnalyses] = useState(() => new AbortController())
  const d = useMemo(() => derive(s), [s])
  const set: SetState = (p) => setState((x) => ({ ...x, ...(typeof p === 'function' ? p(x) : p) }))
  /** Clips still being measured belong to entries that are about to go. */
  const stopAnalyses = () => { analyses.abort(); setAnalyses(new AbortController()) }
  useEffect(() => save(s), [s])
  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem(LANG, lang) }, [lang])
  const go = (n: number) => { setStep(n); scrollTo({ top: 0 }) }
  const de = lang === 'de'
  const names = de ? ['Du', 'Rad', 'Video', 'Ergebnis'] : ['You', 'Bike', 'Video', 'Result']
  const heads = de ? ['Über dich', 'Dein Rad', 'Videoanalyse', ''] : ['About you', 'Your bike', 'Video analysis', '']
  return (
    <LangContext value={lang}>
      <header>
        <p className="brand">Fit My Bike</p>
        <nav aria-label={de ? 'Schritte' : 'Steps'}>
          {names.map((n, i) => <button key={n} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>{n}</button>)}
        </nav>
        <button className="lang" lang={de ? 'en' : 'de'} onClick={() => setLang(de ? 'en' : 'de')}>{de ? 'English' : 'Deutsch'}</button>
      </header>
      <main>
        <Stage d={d} compare={step === 3 && d.ready && !s.rider.redFlag && s.frame !== null} example={!d.ready || !s.frame} />
        <div className="panel">
          {heads[step] && <h2>{heads[step]}</h2>}
          {step === 0 && <RiderStep rider={s.rider} set={(p) => {
            const newType = p.discipline && p.discipline !== s.rider.discipline
            if (newType) stopAnalyses()
            set({ rider: { ...s.rider, ...p }, ...(newType ? { bike: null, frame: null, setup: {}, video: {} } : {}) })
          }} />}
          {step === 1 && <BikeStep s={s} d={d} set={set} />}
          {step === 2 && <VideoStep s={s} d={d} set={set} stop={analyses.signal} />}
          {step === 3 && <ResultStep s={s} d={d} lang={lang} go={go} />}
          {step < 3 && <div className="next">
            <button className="primary" onClick={() => go(step + 1)}>{de ? 'Weiter: ' : 'Next: '}{names[step + 1]}</button>
            {step === 1 && <button onClick={() => go(3)}>{de ? 'Ohne Video zum Ergebnis' : 'Skip video, show result'}</button>}
          </div>}
          <footer>
            <p>{de ? 'Alles bleibt auf deinem Gerät.' : 'Everything stays on your device.'} <button className="link" onClick={() => { stopAnalyses(); setState(EMPTY); go(0) }}>{de ? 'Eingaben löschen' : 'Clear my entries'}</button></p>
          </footer>
        </div>
      </main>
    </LangContext>
  )
}
