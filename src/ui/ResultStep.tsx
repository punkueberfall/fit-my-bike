import { useEffect, useMemo, useRef, useState } from 'react'
import { frontalAdvice, kneeRange, trunkRange, type Advice } from '../core/fit.ts'
import SOURCES from '../core/sources.json'
import { askAboutFit, getKey, type AiError } from '../import/claude.ts'
import { useTr, type Lang } from './i18n.ts'
import {
  defaultProfileName, exportProfileJson, loadProfiles, MAX_PROFILE_BYTES, parseProfileJson,
  removeProfile, upsertProfile, type SavedProfile,
} from './profiles.ts'
import { derive, type Derived, type SetState, type State } from './state.ts'

export function ResultStep({ s, d, lang, go, set }: { s: State; d: Derived; lang: Lang; go: (step: number) => void; set: SetState }) {
  const tr = useTr()

  // Temporarily expand all advice cards when printing to PDF, then restore original state.
  useEffect(() => {
    const prev = new Map<HTMLDetailsElement, boolean>()
    const onBeforePrint = () => {
      prev.clear()
      document.querySelectorAll<HTMLDetailsElement>('details.card').forEach((el) => {
        prev.set(el, el.open)
        el.open = true
      })
    }
    const onAfterPrint = () => {
      prev.forEach((wasOpen, el) => { el.open = wasOpen })
      prev.clear()
    }
    window.addEventListener('beforeprint', onBeforePrint)
    window.addEventListener('afterprint', onAfterPrint)
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint)
      window.removeEventListener('afterprint', onAfterPrint)
    }
  }, [])

  if (!d.ready) return <Missing text={tr('Für ein Ergebnis fehlen noch Körpergröße und Schrittlänge.', 'Height and inseam are still missing for a result.')} button={tr('Maße eingeben', 'Enter measurements')} onClick={() => go(0)} />
  if (s.rider.redFlag) return (
    <section className="refer" role="alert">
      <h2>{tr('Bitte zuerst ärztlich abklären', 'Please see a doctor first')}</h2>
      <p>{tr('Du hast ein Warnzeichen angegeben, das ein Bikefitting nicht lösen kann. Deshalb zeigen wir hier bewusst keine Einstellwerte.', 'You reported a warning sign that a bike fit cannot solve. That is why we show no settings here.')}</p>
      <p><b>{tr('Sofort den Notruf 112 wählen', 'Call emergency services now (112 in the EU)')}</b> {tr('bei Taubheit im Genital- oder Afterbereich zusammen mit Rückenschmerzen, Schwäche in beiden Beinen, Problemen mit Blase oder Darm, Brustschmerz oder Atemnot.', 'if you have numbness around the genitals or anus together with back pain, weakness in both legs, bladder or bowel problems, chest pain or shortness of breath.')}</p>
      <p>{tr('Bei geschwollenem, heißem oder blockiertem Knie und bei Schmerz und Schwellung in einer Wade noch heute ärztlichen Rat holen.', 'For a swollen, hot or locked knee, or pain and swelling in one calf, get medical advice today.')}</p>
      <button onClick={() => go(0)}>{tr('Angabe ändern', 'Change my answer')}</button>
    </section>
  )
  const { result, rider } = d
  const advice = [
    // Without a real frame the front end is unknown, so nothing is said about it.
    ...result.advice.filter((a) => s.frame || !['cockpit', 'frame'].includes(a.id)),
    ...(s.video.front ? [frontalAdvice(s.video.front, 'front')] : []),
    ...(s.video.rear ? [frontalAdvice(s.video.rear, 'rear')] : []),
  ]
  const todo = advice.filter((a) => a.status === 'change')
  const toCheck = advice.some((a) => a.status === 'check')
  const measured = Object.values(d.known).some(Boolean) || Boolean(s.video.side)
  const range = trunkRange(rider)
  const [kneeLo, kneeHi] = kneeRange(rider)
  const groups: [Advice['status'], string][] = [
    ['change', tr('Das würden wir ändern', 'What we would change')], ['check', tr('Das solltest du prüfen', 'What you should check')],
    ['info', tr('Startwerte und Hinweise', 'Starting values and notes')], ['keep', tr('Das passt', 'What is fine')],
  ]
  const sideBase = s.baseline?.side?.result
  const sideNow = s.video.side

  return (
    <>
      <div className={`verdict-card ${todo.length ? 'has-changes' : 'is-dialed'}`}>
        <span className="step-kicker">
          {tr('Schritt 04 / 04 · Auswertung', 'Step 04 / 04 · Verdict')}
        </span>
        <h2 className="verdict">{todo.length
          ? <>{tr('Zuerst: ', 'First: ')}<mark>{tr(todo[0].title)}</mark> {tr(todo[0].target)}</>
          : measured && toCheck ? tr('Noch nichts ändern, erst prüfen.', 'Change nothing yet, check first.')
          : measured ? tr('Keine Änderung nötig.', 'Nothing needs changing.') : tr('Deine Startwerte', 'Your starting values')}</h2>
        <p>{todo.length > 1 ? tr('Immer nur eine Sache ändern, zwei Ausfahrten testen, dann die nächste. Sonst weißt du nicht, was geholfen hat.', 'Change one thing at a time, test it on two rides, then take the next. Otherwise you will not know what helped.')
          : !measured ? tr('Stell das Rad so ein und fahr zwei, drei Runden. Trag danach die echten Werte ein, dann bekommst du Korrekturen.', 'Set the bike up like this and ride it two or three times. Then enter the real values to get corrections.')
          : tr('Fühlt sich etwas trotzdem falsch an, zählt dein Gefühl mehr als der Zielbereich.', 'If something still feels wrong, your feeling counts more than the target range.')}</p>
      </div>
      {!s.frame && <p className="note">{tr('Ohne Rahmendaten fehlen Lenker und Rahmengröße. ', 'Without frame data, handlebar and frame size are missing. ')}<button className="link" onClick={() => go(1)}>{tr('Rad wählen', 'Choose a bike')}</button></p>}
      {!s.video.side && <p className="note">{tr('Berechnet aus deinen Maßen, nicht gemessen. ', 'Calculated from your measurements, not measured. ')}<button className="link" onClick={() => go(2)}>{tr('Mit Video genauer machen', 'Make it more precise with video')}</button></p>}

      {groups.map(([status, title]) => {
        const items = advice.filter((a) => a.status === status)
        return items.length > 0 && <section key={status} className={`group ${status}`}><h3>{title}</h3>{items.map((a) => <Card key={a.id} a={a} open={status === 'change'} />)}</section>
      })}

      {sideBase && sideNow && (
        <section>
          <h3>{tr('Video-Vergleich: Vorher vs. Nachher', 'Video comparison: Before vs. After')}</h3>
          <div className="scroll">
            <table className="numbers">
              <thead><tr><th /><th>{tr('Vorher', 'Before')}</th><th>{tr('Nachher', 'After')}</th><th>Δ</th></tr></thead>
              <tbody>
                {([
                  [tr('Knie unten', 'Knee, bottom'), sideBase.kneeFlexionMin.value, sideNow.kneeFlexionMin.value],
                  [tr('Knie oben', 'Knee, top'), sideBase.kneeFlexionMax.value, sideNow.kneeFlexionMax.value],
                  [tr('Hüfte oben', 'Hip, top'), sideBase.hipAngleMin.value, sideNow.hipAngleMin.value],
                  [tr('Rumpf', 'Trunk'), sideBase.trunkAngle.value, sideNow.trunkAngle.value],
                ] as const).map(([label, before, after]) => {
                  const delta = Math.round(after - before)
                  return (
                    <tr key={label}>
                      <th>{label}</th>
                      <td>{Math.round(before)}°</td>
                      <td>{Math.round(after)}°</td>
                      <td>{delta === 0 ? '±0°' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)}°`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {s.frame && <section>
        <h3>{tr('Deine Position in Zahlen', 'Your position in numbers')}</h3>
        <div className="scroll"><table className="numbers">
          <thead><tr><th /><th>{tr('Jetzt', 'Now')}</th><th>{tr('Danach', 'After')}</th><th>{tr('Ziel', 'Target')}</th></tr></thead>
          <tbody>
            {([[tr('Rumpfwinkel', 'Trunk angle'), 'trunk', `${range.low}–${range.high}°`], [tr('Knie unten, Beugung', 'Knee flexion, bottom'), 'kneeMin', `${kneeLo}–${kneeHi}°`], [tr('Knie oben, Beugung', 'Knee flexion, top'), 'kneeMax', tr('bis 115°', 'up to 115°')]] as const).map(([name, k, goal]) => (
              <tr key={k}><th>{name}</th><td>{Math.round(result.before[k])}°</td><td>{Math.round(result.after[k])}°</td><td>{goal}</td></tr>))}
            <tr><th>{rider.discipline === 'tri' ? tr('Überhöhung zum Pad', 'Drop to the pads') : tr('Überhöhung zum Lenker', 'Drop to the bar')}</th><td>{Math.round(result.before.drop)} mm</td><td>{Math.round(result.after.drop)} mm</td><td>–</td></tr>
          </tbody>
        </table></div>
        <p className="hint">{tr('Vom Modell berechnet, mit durchschnittlichen Körperproportionen. Einzelne Winkel können um einige Grad abweichen.', 'Calculated by the model with average body proportions. Single angles can be off by a few degrees.')}</p>
      </section>}

      <Profiles s={s} d={d} set={set} />

      {getKey() && <Ask advice={advice} lang={lang} d={d} />}
      <p className="fine">{tr('Fit My Bike ist kein Medizinprodukt und ersetzt keine Untersuchung. Dass Bikefitting Verletzungen verhindert, ist nicht belegt. Bei Schmerzen, die nach zwei bis drei Wochen nicht besser werden, geh zu Arzt, Physiotherapie oder einem Bikefitter vor Ort.', 'Fit My Bike is not a medical device and does not replace an examination. There is no proof that bike fitting prevents injuries. If pain does not improve within two to three weeks, see a doctor, a physiotherapist or a bike fitter in person.')}</p>
      <button onClick={() => print()}>{tr('Drucken oder als PDF sichern', 'Print or save as PDF')}</button>
    </>
  )
}

function Profiles({ s, d, set }: { s: State; d: Derived; set: SetState }) {
  const tr = useTr()
  const [profiles, setProfiles] = useState<SavedProfile[]>(loadProfiles)
  const [name, setName] = useState(() => defaultProfileName(s))
  const [compareId, setCompareId] = useState<string>('')
  const [status, setStatus] = useState('')

  const compared = useMemo(() => {
    const found = profiles.find((p) => p.id === compareId)
    return found ? { profile: found, derived: derive(found.state) } : null
  }, [profiles, compareId])

  const onSave = () => {
    const next = upsertProfile(profiles, name || defaultProfileName(s), s)
    setProfiles(next)
    setStatus(tr('Profil lokal gespeichert.', 'Profile saved locally.'))
  }

  const onExport = () => {
    const json = exportProfileJson(s, name || defaultProfileName(s))
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(name || defaultProfileName(s)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fit-my-bike'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function onImport(file: File) {
    if (file.size > MAX_PROFILE_BYTES) {
      setStatus(tr('Die Profil-Datei ist zu groß (max. 512 kB).', 'The profile file is too large (max. 512 kB).'))
      return
    }
    const parsed = parseProfileJson(await file.text())
    if (!parsed.ok) {
      setStatus(
        parsed.reason === 'version'
          ? tr('Unbekannte Profil-Version.', 'Unsupported profile version.')
          : parsed.reason === 'tooLarge'
            ? tr('Die Profil-Datei ist zu groß.', 'The profile file is too large.')
            : tr('Die Datei ist kein gültiges Fit-My-Bike-Profil.', 'This file is not a valid Fit My Bike profile.'),
      )
      return
    }
    set(parsed.state)
    setName(parsed.name)
    setStatus(tr(`Profil „${parsed.name}“ geladen.`, `Loaded profile “${parsed.name}”.`))
  }

  return (
    <details className="profiles">
      <summary>{tr('Profile, JSON-Export & Rad-Vergleich', 'Profiles, JSON export & bike comparison')}</summary>
      <p className="hint">{tr('Speichere mehrere Räder lokal im Browser, vergleiche zwei Setups nebeneinander oder exportiere deine Daten als JSON (100 % lokal).', 'Save multiple bikes locally in your browser, compare two setups side by side, or export your data as JSON (100% local).')}</p>
      <div className="profile-bar">
        <span className="input">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label={tr('Profilname', 'Profile name')} placeholder={defaultProfileName(s)} />
        </span>
        <button type="button" onClick={onSave}>{tr('Profil speichern', 'Save profile')}</button>
        <button type="button" onClick={onExport}>{tr('JSON exportieren', 'Export JSON')}</button>
        <label className="button">
          <input type="file" accept="application/json,.json" onChange={(e) => { if (e.target.files?.[0]) void onImport(e.target.files[0]); e.target.value = '' }} />
          {tr('JSON importieren', 'Import JSON')}
        </label>
      </div>
      {status && <p className="hint" role="status">{status}</p>}

      {profiles.length > 0 && (
        <ul className="profile-list">
          {profiles.map((p) => (
            <li key={p.id}>
              <span><b>{p.name}</b> <small>({p.state.rider.discipline})</small></span>
              <span className="profile-actions">
                <button type="button" onClick={() => { set(p.state); setName(p.name) }}>{tr('Laden', 'Load')}</button>
                <button type="button" aria-pressed={compareId === p.id} onClick={() => setCompareId(compareId === p.id ? '' : p.id)}>
                  {compareId === p.id ? tr('Vergleich aus', 'Stop comparing') : tr('Vergleichen', 'Compare')}
                </button>
                <button type="button" className="link" onClick={() => { setProfiles(removeProfile(profiles, p.id)); if (compareId === p.id) setCompareId('') }}>
                  {tr('Löschen', 'Delete')}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {compared && (
        <div className="scroll">
          <table className="numbers">
            <thead>
              <tr>
                <th />
                <th>{tr('Aktuell', 'Current')}</th>
                <th>{compared.profile.name}</th>
                <th>Δ</th>
              </tr>
            </thead>
            <tbody>
              {([
                ['Stack', d.frame.stack, compared.derived.frame.stack, ' mm'],
                ['Reach', d.frame.reach, compared.derived.frame.reach, ' mm'],
                [tr('Sattelhöhe', 'Saddle height'), d.setup.saddleHeight, compared.derived.setup.saddleHeight, ' mm'],
                [tr('Überhöhung', 'Drop'), d.result.before.drop, compared.derived.result.before.drop, ' mm'],
                [tr('Rumpfwinkel', 'Trunk angle'), d.result.before.trunk, compared.derived.result.before.trunk, '°'],
                [tr('Knie unten', 'Knee bottom'), d.result.before.kneeMin, compared.derived.result.before.kneeMin, '°'],
              ] as const).map(([label, a, b, unit]) => {
                const diff = Math.round(a - b)
                return (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>{Math.round(a)}{unit}</td>
                    <td>{Math.round(b)}{unit}</td>
                    <td>{diff === 0 ? `±0${unit}` : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}${unit}`}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
}

const Missing = ({ text, button, onClick }: { text: string; button: string; onClick: () => void }) => (
  <section className="missing"><p>{text}</p><button className="primary" onClick={onClick}>{button}</button></section>
)

function Card({ a, open }: { a: Advice; open: boolean }) {
  const tr = useTr()
  const grades = {
    A: tr('Gut belegt: mehrere Studien', 'Well supported: several studies'), B: tr('Teilweise belegt: einzelne Studien', 'Partly supported: single studies'),
    C: tr('Erfahrungswert von Fittern', 'Fitter experience'), D: tr('Schwach belegt oder Annahme', 'Weak evidence or assumption'),
  }
  const read = { full: '', abs: tr(' (nur Zusammenfassung gelesen)', ' (only the abstract was read)'), web: '' }
  return (
    <details className="card" open={open}>
      <summary><span className="card-title">{tr(a.title)}</span><span className="card-target">{a.current && a.status !== 'info' && (a.status === 'change' ? <s>{a.current}</s> : <span className="now">{a.current}</span>)} {tr(a.target)}</span></summary>
      <dl>
        <dt>{tr('Warum für dich', 'Why for you')}</dt><dd>{tr(a.reason)}</dd>
        <dt>{tr('Warum es zählt', 'Why it matters')}</dt><dd>{tr(a.why)}</dd>
        {a.how && <><dt>{tr('So gehst du vor', 'How to do it')}</dt><dd>{tr(a.how)}</dd></>}
        <dt>{tr('Wie sicher', 'How certain')}</dt>
        <dd><span className={`grade g${a.grade}`} aria-hidden="true">{a.grade}</span> {grades[a.grade]}
          <ul className="sources">{a.sources.map((k) => { const q = SOURCES[k as keyof typeof SOURCES]; return <li key={k}><a href={q.url} target="_blank" rel="noreferrer">{q.ref}</a>{read[q.read as keyof typeof read]}</li> })}</ul>
        </dd>
      </dl>
    </details>
  )
}

function Ask({ advice, d, lang }: { advice: Advice[]; d: Derived; lang: Lang }) {
  const tr = useTr()
  const abortRef = useRef<AbortController | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | AiError>('idle')

  useEffect(() => () => { abortRef.current?.abort() }, [])

  async function send() {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setAnswer(''); setState('busy')
    // Only the calculated report leaves the browser, no name and no video.
    const report = JSON.stringify({ bikeType: d.rider.discipline, goal: d.rider.goal, body_mm: d.rider.body, pains: d.rider.pains, setup: d.setup, advice: advice.map((a) => ({ ...a, title: a.title[lang], target: a.target[lang], why: a.why[lang], reason: a.reason[lang], how: a.how?.[lang] })) })
    const error = await askAboutFit(question, report, lang, (t) => setAnswer((x) => x + t), ctrl.signal)
    setState(error ?? 'idle')
  }
  return (
    <section className="ask">
      <h3>{tr('Frag nach', 'Ask about it')}</h3>
      <form onSubmit={(e) => { e.preventDefault(); if (question.trim()) void send() }}>
        <span className="input"><input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label={tr('Frage zum Ergebnis', 'Question about the result')} placeholder={tr('Warum nicht gleich 10 mm höher?', 'Why not 10 mm at once?')} /></span>
        {state === 'busy' ? (
          <button type="button" onClick={() => abortRef.current?.abort()}>{tr('Abbrechen', 'Cancel')}</button>
        ) : (
          <button className="primary" disabled={!question.trim()}>{tr('Fragen', 'Ask')}</button>
        )}
      </form>
      {answer && <p className="answer" aria-live="polite">{answer}</p>}
      {state !== 'idle' && state !== 'busy' && (
        <p className="error" role="alert">
          {state === 'timeout'
            ? tr('Die Claude-API hat nicht rechtzeitig geantwortet.', 'The Claude API timed out.')
            : tr('Keine Antwort von der Claude-API. Prüfe Key und Verbindung.', 'No reply from the Claude API. Check key and connection.')}
        </p>
      )}
      <p className="hint">{tr('Claude erklärt dein Ergebnis. Die Werte kommen aus den Regeln, nicht aus der Antwort.', 'Claude explains your result. The values come from the rules, not from the answer.')}</p>
    </section>
  )
}
