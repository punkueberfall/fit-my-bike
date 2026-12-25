import { useState } from 'react'
import { frontalAdvice, trunkRange, type Advice } from '../core/fit.ts'
import SOURCES from '../core/sources.json'
import { askAboutFit, getKey } from '../import/claude.ts'
import { useTr, type Lang } from './i18n.ts'
import type { Derived, State } from './state.ts'

export function ResultStep({ s, d, lang, go }: { s: State; d: Derived; lang: Lang; go: (step: number) => void }) {
  const tr = useTr()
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
  const groups: [Advice['status'], string][] = [
    ['change', tr('Das würden wir ändern', 'What we would change')], ['check', tr('Das solltest du prüfen', 'What you should check')],
    ['info', tr('Startwerte und Hinweise', 'Starting values and notes')], ['keep', tr('Das passt', 'What is fine')],
  ]
  return (
    <>
      <h2 className="verdict">{todo.length
        ? <>{tr('Zuerst: ', 'First: ')}<mark>{tr(todo[0].title)}</mark> {tr(todo[0].target)}</>
        : measured && toCheck ? tr('Noch nichts ändern, erst prüfen.', 'Change nothing yet, check first.')
        : measured ? tr('Keine Änderung nötig.', 'Nothing needs changing.') : tr('Deine Startwerte', 'Your starting values')}</h2>
      <p>{todo.length > 1 ? tr('Immer nur eine Sache ändern, zwei Ausfahrten testen, dann die nächste. Sonst weißt du nicht, was geholfen hat.', 'Change one thing at a time, test it on two rides, then take the next. Otherwise you will not know what helped.')
        : !measured ? tr('Stell das Rad so ein und fahr zwei, drei Runden. Trag danach die echten Werte ein, dann bekommst du Korrekturen.', 'Set the bike up like this and ride it two or three times. Then enter the real values to get corrections.')
        : tr('Fühlt sich etwas trotzdem falsch an, zählt dein Gefühl mehr als der Zielbereich.', 'If something still feels wrong, your feeling counts more than the target range.')}</p>
      {!s.frame && <p className="note">{tr('Ohne Rahmendaten fehlen Lenker und Rahmengröße. ', 'Without frame data, handlebar and frame size are missing. ')}<button className="link" onClick={() => go(1)}>{tr('Rad wählen', 'Choose a bike')}</button></p>}
      {!s.video.side && <p className="note">{tr('Berechnet aus deinen Maßen, nicht gemessen. ', 'Calculated from your measurements, not measured. ')}<button className="link" onClick={() => go(2)}>{tr('Mit Video genauer machen', 'Make it more precise with video')}</button></p>}

      {groups.map(([status, title]) => {
        const items = advice.filter((a) => a.status === status)
        return items.length > 0 && <section key={status} className={`group ${status}`}><h3>{title}</h3>{items.map((a) => <Card key={a.id} a={a} open={status === 'change'} />)}</section>
      })}

      {s.frame && <section>
        <h3>{tr('Deine Position in Zahlen', 'Your position in numbers')}</h3>
        <div className="scroll"><table className="numbers">
          <thead><tr><th /><th>{tr('Jetzt', 'Now')}</th><th>{tr('Danach', 'After')}</th><th>{tr('Ziel', 'Target')}</th></tr></thead>
          <tbody>
            {([[tr('Rumpfwinkel', 'Trunk angle'), 'trunk', `${range.low}–${range.high}°`], [tr('Knie unten, Beugung', 'Knee flexion, bottom'), 'kneeMin', '30–40°'], [tr('Knie oben, Beugung', 'Knee flexion, top'), 'kneeMax', tr('bis 115°', 'up to 115°')]] as const).map(([name, k, goal]) => (
              <tr key={k}><th>{name}</th><td>{Math.round(result.before[k])}°</td><td>{Math.round(result.after[k])}°</td><td>{goal}</td></tr>))}
            <tr><th>{rider.discipline === 'tri' ? tr('Überhöhung zum Pad', 'Drop to the pads') : tr('Überhöhung zum Lenker', 'Drop to the bar')}</th><td>{Math.round(result.before.drop)} mm</td><td>{Math.round(result.after.drop)} mm</td><td>–</td></tr>
          </tbody>
        </table></div>
        <p className="hint">{tr('Vom Modell berechnet, mit durchschnittlichen Körperproportionen. Einzelne Winkel können um einige Grad abweichen.', 'Calculated by the model with average body proportions. Single angles can be off by a few degrees.')}</p>
      </section>}

      {getKey() && <Ask advice={advice} lang={lang} d={d} />}
      <p className="fine">{tr('Fit My Bike ist kein Medizinprodukt und ersetzt keine Untersuchung. Dass Bikefitting Verletzungen verhindert, ist nicht belegt. Bei Schmerzen, die nach zwei bis drei Wochen nicht besser werden, geh zu Arzt, Physiotherapie oder einem Bikefitter vor Ort.', 'Fit My Bike is not a medical device and does not replace an examination. There is no proof that bike fitting prevents injuries. If pain does not improve within two to three weeks, see a doctor, a physiotherapist or a bike fitter in person.')}</p>
      <button onClick={() => print()}>{tr('Drucken oder als PDF sichern', 'Print or save as PDF')}</button>
    </>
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
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  async function send() {
    setAnswer(''); setState('busy')
    // Only the calculated report leaves the browser, no name and no video.
    const report = JSON.stringify({ bikeType: d.rider.discipline, goal: d.rider.goal, body_mm: d.rider.body, pains: d.rider.pains, setup: d.setup, advice: advice.map((a) => ({ ...a, title: a.title[lang], target: a.target[lang], why: a.why[lang], reason: a.reason[lang], how: a.how?.[lang] })) })
    const error = await askAboutFit(question, report, lang, (t) => setAnswer((x) => x + t))
    setState(error ? 'error' : 'idle')
  }
  return (
    <section className="ask">
      <h3>{tr('Frag nach', 'Ask about it')}</h3>
      <form onSubmit={(e) => { e.preventDefault(); if (question.trim()) void send() }}>
        <span className="input"><input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label={tr('Frage zum Ergebnis', 'Question about the result')} placeholder={tr('Warum nicht gleich 10 mm höher?', 'Why not 10 mm at once?')} /></span>
        <button className="primary" disabled={state === 'busy' || !question.trim()}>{tr('Fragen', 'Ask')}</button>
      </form>
      {answer && <p className="answer" aria-live="polite">{answer}</p>}
      {state === 'error' && <p className="error">{tr('Keine Antwort von der Claude-API. Prüfe Key und Verbindung.', 'No reply from the Claude API. Check key and connection.')}</p>}
      <p className="hint">{tr('Claude erklärt dein Ergebnis. Die Werte kommen aus den Regeln, nicht aus der Antwort.', 'Claude explains your result. The values come from the rules, not from the answer.')}</p>
    </section>
  )
}
