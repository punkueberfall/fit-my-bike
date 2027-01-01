import { useId, useMemo, useRef, useState } from 'react'
import { BIKE_INDEX, loadBike, type BikeSummary } from '../bikes.ts'
import type { Discipline, FrameSize, Setup } from '../core/bike.ts'
import { rankSizes } from '../core/fit.ts'
import {
  CLAUDE_MODELS, clearKey, getKey, getModel, isSessionOnly, readChart,
  setKey, setModel, setSessionOnly, type AiError,
} from '../import/claude.ts'
import { parseGeometry, problems } from '../import/table.ts'
import { NumberField } from './fields.tsx'
import { useTr } from './i18n.ts'
import type { Derived, State } from './state.ts'

type Tab = 'database' | 'import' | 'manual'
const TAB_ORDER: Tab[] = ['database', 'import', 'manual']
const MAX_DOC_BYTES = 10 * 1024 * 1024

export function BikeStep({ s, d, set }: { s: State; d: Derived; set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const baseId = useId()
  const [tab, setTab] = useState<Tab>(s.bike?.source || !s.frame ? 'database' : 'manual')
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})
  const tabs: [Tab, string][] = [
    ['database', tr('Rad suchen', 'Find a bike')],
    ['import', tr('Tabelle einlesen', 'Read a chart')],
    ['manual', tr('Selbst eingeben', 'Enter it yourself')],
  ]

  const onTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next = idx
    if (e.key === 'ArrowRight') next = (idx + 1) % TAB_ORDER.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TAB_ORDER.length - 1
    else return
    e.preventDefault()
    const target = TAB_ORDER[next]
    setTab(target)
    tabRefs.current[target]?.focus()
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={tr('Geometrie-Quelle', 'Geometry source')}>
        {tabs.map(([id, name], idx) => (
          <button
            key={id}
            ref={(el) => { tabRefs.current[id] = el }}
            id={`${baseId}-tab-${id}`}
            role="tab"
            tabIndex={tab === id ? 0 : -1}
            aria-selected={tab === id}
            aria-controls={`${baseId}-panel-${id}`}
            onKeyDown={(e) => onTabKeyDown(e, idx)}
            onClick={() => setTab(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div id={`${baseId}-panel-${tab}`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`}>
        {tab === 'database' && <Database s={s} set={set} />}
        {tab === 'import' && <Import set={set} />}
        {tab === 'manual' && <Manual frame={s.frame} set={set} />}
      </div>
      {tab !== 'manual' && s.bike && <Sizes s={s} d={d} set={set} />}
      {s.frame && <Current s={s} d={d} set={set} />}
    </>
  )
}

function Database({ s, set }: { s: State; set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Discipline | 'all'>(s.rider.discipline)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')
  const kinds = { road: tr('Rennrad', 'Road'), gravel: 'Gravel', tri: 'Triathlon' }

  const hits = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return BIKE_INDEX.filter((b) =>
      (filter === 'all' || b.type === filter)
      && words.every((w) => `${b.brand} ${b.model} ${b.year} ${b.type}`.toLowerCase().includes(w)),
    )
  }, [query, filter])

  async function pick(summary: BikeSummary) {
    setLoadingId(summary.id)
    setLoadError('')
    try {
      const bike = await loadBike(summary.id)
      set({ bike, frame: null })
    } catch {
      setLoadError(tr('Die Geometriedaten konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.', 'Could not load geometry data. Check your connection and try again.'))
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <>
      <label className="field">
        <span className="field-label">{tr('Marke oder Modell', 'Brand or model')}</span>
        <span className="input"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Canyon Endurace" /></span>
      </label>
      <div className="filter-pills" role="group" aria-label={tr('Kategorie filtern', 'Filter category')}>
        {([
          ['all', tr('Alle', 'All')],
          ['road', tr('Rennrad', 'Road')],
          ['gravel', 'Gravel'],
          ['tri', 'Triathlon'],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      <ul className="bikes">
        {hits.map((b) => (
          <li key={b.id}>
            <button
              aria-pressed={s.bike?.model === b.model && s.bike.brand === b.brand && s.bike.year === b.year}
              disabled={loadingId === b.id}
              onClick={() => void pick(b)}
            >
              <b>{b.brand} {b.model}</b><small>{kinds[b.type]} · {b.year}</small>
            </button>
          </li>
        ))}
      </ul>
      {!hits.length && <p>{tr('Nicht in der Datenbank. Lies die Tabelle des Herstellers ein oder tippe die Werte ab.', 'Not in the database. Read in the maker’s chart or type the values.')}</p>}
      <p className="hint">
        {hits.length} / {BIKE_INDEX.length} {tr('Räder angezeigt, alle Werte aus Tabellen der Hersteller. Hersteller ändern Geometrien: Vergleiche vor einem Kauf mit dem Original.', 'bikes shown, all values from the makers’ own charts. Makers change geometries, so check the original before you buy.')}
      </p>
    </>
  )
}

function Sizes({ s, d, set }: { s: State; d: Derived; set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const sizeGroup = useId()
  const bike = s.bike!
  const ranked = useMemo(() => (d.ready ? rankSizes(d.rider, bike.sizes) : []), [d.ready, d.rider, bike.sizes])
  const chosen = ranked.find((r) => r.size.label === s.frame?.label)
  return (
    <fieldset className="choice">
      <legend>{bike.brand} {bike.model}: {tr('Welche Größe?', 'Which size?')}</legend>
      <div className="options sizes">
        {bike.sizes.map((size) => {
          const rank = ranked.findIndex((r) => r.size === size)
          const fits = ranked[rank]?.fits
          const close = fits && rank === 1 && ranked[rank].score - ranked[0].score < 3
          const fitClass = !d.ready ? '' : rank === 0 && fits ? 'fit-best' : close ? 'fit-good' : fits ? 'fit-ok' : 'fit-bad'
          return (
            <label key={size.label} className={`${s.frame?.label === size.label ? 'on' : ''} ${fitClass}`.trim()}>
              <input type="radio" name={sizeGroup} value={size.label} checked={s.frame?.label === size.label} onChange={() => set({ frame: size })} />
              <b>{size.label}</b>
              <small>{!d.ready ? `${size.stack} / ${size.reach}` : rank === 0 && fits ? tr('passt am besten', 'best match') : close ? tr('auch gut', 'also good') : fits ? tr('Kompromiss', 'compromise') : tr('passt nicht', 'does not fit')}</small>
            </label>
          )
        })}
      </div>
      <p className="hint">
        {d.ready ? chosen && <>{tr('So wäre es in deiner Position: ', 'In your position this means: ')}{tr(chosen.note)} </> : tr('Mit deinen Maßen aus Schritt 1 zeigen wir hier, welche Größe passt. ', 'With your measurements from step 1 we show which size fits. ')}
        {bike.source && /^https:\/\//i.test(bike.source) && <a href={bike.source} target="_blank" rel="noreferrer">{tr('Quelle beim Hersteller', 'Source at the maker')}</a>}{bike.note && <span lang="en"> {bike.note}</span>}
      </p>
    </fieldset>
  )
}

function Import({ set }: { set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [found, setFound] = useState<FrameSize[] | null>(null)
  const [importGen, setImportGen] = useState(0)
  const [message, setMessage] = useState('')
  const [key, setKeyText] = useState(getKey)
  const [sessionOnly, setSessionOnlyState] = useState(isSessionOnly)
  const [model, setModelState] = useState(getModel)
  const errors: Record<AiError, string> = {
    key: tr('Der API-Key wurde abgelehnt. Prüfe ihn in der Claude Console.', 'The API key was rejected. Check it in the Claude Console.'),
    busy: tr('Zu viele Anfragen. Warte eine Minute und versuche es erneut.', 'Too many requests. Wait a minute and try again.'),
    offline: tr('Keine Verbindung zur Claude-API.', 'No connection to the Claude API.'),
    unsupported: tr('Bildformat nicht unterstützt. Bitte PNG, JPG, WebP oder GIF verwenden.', 'Image format not supported. Please use PNG, JPG, WebP, or GIF.'),
    tooLarge: tr('Das Bild ist größer als 5 MB. Bitte zuschneiden oder komprimieren.', 'The image is larger than 5 MB. Please crop or compress it.'),
    timeout: tr('Die Claude-API hat nicht rechtzeitig geantwortet. Bitte erneut versuchen.', 'The Claude API timed out. Please try again.'),
    failed: tr('Das Bild konnte nicht gelesen werden. Schneide es auf die Tabelle zu oder tippe die Werte ab.', 'The picture could not be read. Crop it to the table or type the values.'),
  }
  const take = (sizes: FrameSize[]) => {
    setImportGen((n) => n + 1)
    setFound(sizes.length ? sizes : null)
    setMessage(sizes.length ? '' : tr('Keine Geometrietabelle gefunden. Nötig sind mindestens die Größen, Stack und Reach.', 'No geometry chart found. It needs at least the sizes, stack and reach.'))
  }
  async function open(file: File) {
    setBusy(true); setMessage(''); setFound(null)
    try {
      if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic|avif)$/i.test(file.name)) {
        if (!getKey()) { setMessage(tr('Bilder liest Claude. Trage dafür unten deinen API-Key ein. PDF und eingefügter Text funktionieren ohne.', 'Claude reads pictures. Enter your API key below for that. PDF and pasted text work without one.')); return }
        const r = await readChart(file)
        if ('error' in r) setMessage(errors[r.error])
        else take(r)
      } else {
        if (file.size > MAX_DOC_BYTES) {
          setMessage(tr('Die Datei ist zu groß (max. 10 MB).', 'The file is too large (max. 10 MB).'))
          return
        }
        const { pdfText } = await import('../import/pdf.ts')
        take(parseGeometry(file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf') ? await pdfText(file) : await file.text()))
      }
    } catch {
      setMessage(tr('Die Datei konnte nicht geöffnet werden.', 'The file could not be opened.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <label
        className={`drop ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) void open(e.dataTransfer.files[0]) }}
      >
        <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif,text/plain,text/csv" disabled={busy} onChange={(e) => { if (e.target.files?.[0]) void open(e.target.files[0]); e.target.value = '' }} />
        <b>{busy ? tr('Wird gelesen …', 'Reading …') : tr('PDF oder Screenshot wählen', 'Choose a PDF or screenshot')}</b>
        <small>{tr('oder hierher ziehen', 'or drop it here')}</small>
      </label>
      <label className="field">
        <span className="field-label">{tr('Oder die Tabelle von der Herstellerseite kopieren und hier einfügen', 'Or copy the table from the maker’s page and paste it here')}</span>
        <textarea rows={5} value={text} onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) take(parseGeometry(e.target.value)) }} />
      </label>
      {message && <p className="error" role="alert">{message}</p>}
      {found && <Review key={importGen} sizes={found} change={setFound} accept={() => set({ bike: { brand: '', model: tr('Dein Import', 'Your import'), sizes: found }, frame: null })} />}
      <details>
        <summary>{tr('Claude für Screenshots und Rückfragen einrichten', 'Set up Claude for screenshots and questions')}</summary>
        <p className="hint">{tr('Freiwillig. Der Key bleibt in diesem Browser. Nur wenn du ein Bild einliest oder eine Frage stellst, geht dieses Bild oder dein Ergebnis an die Claude-API. Das kostet dich dort ein paar Cent. Videos werden nie gesendet.', 'Optional. The key stays in this browser. Only when you read a picture or ask a question does that picture or your result go to the Claude API, which costs you a few cents there. Videos are never sent.')}</p>
        <div className="claude-controls">
          <label className="field">
            <span className="field-label">Anthropic API key</span>
            <span className="input">
              <input type="password" autoComplete="off" value={key} onChange={(e) => { setKeyText(e.target.value); setKey(e.target.value) }} placeholder="sk-ant-…" />
            </span>
          </label>
          <label className="field">
            <span className="field-label">{tr('Modell', 'Model')}</span>
            <select value={model} onChange={(e) => { setModelState(e.target.value); setModel(e.target.value) }}>
              {CLAUDE_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={sessionOnly} onChange={(e) => { setSessionOnlyState(e.target.checked); setSessionOnly(e.target.checked) }} />
            <span>{tr('Key nur für diese Sitzung merken (sessionStorage, für fremde Geräte)', 'Keep key for this session only (sessionStorage, for shared devices)')}</span>
          </label>
          {key && (
            <button type="button" onClick={() => { clearKey(); setKeyText('') }}>
              {tr('API-Key löschen', 'Clear API key')}
            </button>
          )}
        </div>
      </details>
    </>
  )
}

const COLUMNS = ['stack', 'reach', 'headAngle', 'seatAngle', 'headTube', 'seatTube', 'topTube', 'chainstay', 'bbDrop', 'wheelbase'] as const

function Review({ sizes, change, accept }: { sizes: FrameSize[]; change: (s: FrameSize[]) => void; accept: () => void }) {
  const tr = useTr()
  const issues = sizes.map(problems)
  const blocked = issues.some((i) => i.length)
  const names: Record<(typeof COLUMNS)[number], string> = {
    stack: 'Stack', reach: 'Reach', headAngle: tr('Lenkwinkel', 'Head angle'), seatAngle: tr('Sitzwinkel', 'Seat angle'), headTube: tr('Steuerrohr', 'Head tube'),
    seatTube: tr('Sitzrohr', 'Seat tube'), topTube: tr('Oberrohr', 'Top tube'), chainstay: tr('Kettenstrebe', 'Chainstay'), bbDrop: tr('Tretlagerabs.', 'BB drop'), wheelbase: tr('Radstand', 'Wheelbase'),
  }
  return (
    <div className="review">
      <h3>{tr('Bitte mit dem Original vergleichen', 'Please compare with the original')}</h3>
      <div className="scroll">
        <table>
          <thead><tr><th />{sizes.map((s) => <th key={s.label}>{s.label}</th>)}</tr></thead>
          <tbody>
            {COLUMNS.filter((c) => ['stack', 'reach', 'headAngle', 'seatAngle'].includes(c) || sizes.some((s) => s[c] !== undefined)).map((c) => (
              <tr key={c}><th>{names[c]}</th>{sizes.map((s, i) => (
                <td key={s.label} className={issues[i].includes(c) ? 'bad' : ''}>
                  <input
                    inputMode="decimal"
                    aria-label={`${names[c]} ${s.label}`}
                    value={s[c] ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.trim()
                      const v = Number(raw.replace(',', '.'))
                      change(sizes.map((x, j) => (j === i ? { ...x, [c]: raw && Number.isFinite(v) ? v : undefined } : x)))
                    }}
                  />
                </td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {blocked && <p className="error" role="alert">{tr('Die markierten Werte fehlen oder können so nicht stimmen. Bitte korrigieren.', 'The marked values are missing or cannot be right. Please correct them.')}</p>}
      <button className="primary" disabled={blocked} onClick={accept}>{tr('Werte übernehmen', 'Use these values')}</button>
    </div>
  )
}

function Manual({ frame, set }: { frame: FrameSize | null; set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const [draft, setDraft] = useState<Partial<FrameSize>>(frame ?? {})
  const edit = (p: Partial<FrameSize>) => {
    const next = { ...draft, ...p, label: draft.label ?? '–' }
    setDraft(next)
    set({ bike: null, frame: problems(next as FrameSize).length ? null : (next as FrameSize) })
  }
  const field = (k: keyof FrameSize, label: string, unit: 'mm' | '°', range: [number, number], optional = false) => (
    <NumberField key={k} label={label} unit={unit} range={range} optional={optional} value={draft[k] as number | undefined} onChange={(v) => edit({ [k]: v })} />
  )
  return (
    <>
      <p className="hint">{tr('Die ersten vier Werte brauchen wir. Du findest sie in der Geometrietabelle des Herstellers.', 'We need the first four values. You find them in the maker’s geometry chart.')}</p>
      <div className="grid">
        {field('stack', 'Stack', 'mm', [430, 720])}{field('reach', 'Reach', 'mm', [320, 530])}
        {field('headAngle', tr('Lenkwinkel', 'Head angle'), '°', [65, 76])}{field('seatAngle', tr('Sitzwinkel', 'Seat angle'), '°', [69, 87])}
        {field('headTube', tr('Steuerrohr', 'Head tube'), 'mm', [45, 280], true)}{field('seatTube', tr('Sitzrohr', 'Seat tube'), 'mm', [330, 660], true)}
        {field('chainstay', tr('Kettenstrebe', 'Chainstay'), 'mm', [385, 480], true)}{field('bbDrop', tr('Tretlagerabsenkung', 'BB drop'), 'mm', [40, 95], true)}
        {field('wheelbase', tr('Radstand', 'Wheelbase'), 'mm', [920, 1160], true)}
      </div>
    </>
  )
}

function Current({ s, d, set }: { s: State; d: Derived; set: (p: Partial<State>) => void }) {
  const tr = useTr()
  const f = (k: keyof Setup, label: string, range: [number, number], hint?: string, unit: 'mm' | '°' = 'mm') => (
    <NumberField key={k} label={label} unit={unit} range={range} optional value={s.setup[k]} hint={hint} placeholder={String(Math.round(d.setup[k]))}
      onChange={(v) => set({ setup: { ...s.setup, [k]: v } })} />
  )
  return (
    <>
      <h3>{tr('So ist dein Rad jetzt eingestellt', 'How your bike is set up now')}</h3>
      <p className="hint">{tr('Lass leer, was du nicht weißt oder wenn du das Rad noch nicht hast. Dann bekommst du Startwerte statt Korrekturen.', 'Leave empty what you do not know, or if you do not own the bike yet. You then get starting values instead of corrections.')}</p>
      <div className="grid">
        {f('saddleHeight', tr('Sattelhöhe', 'Saddle height'), [500, 950], tr('Mitte Tretlager bis Satteloberkante, entlang des Sitzrohrs.', 'Centre of the bottom bracket to the top of the saddle, along the seat tube.'))}
        {f('saddleSetback', tr('Sattelspitze hinter Tretlager', 'Saddle nose behind bottom bracket'), [-120, 160], tr('Waagerecht gemessen. Liegt die Spitze davor, ein Minus davor setzen.', 'Measured level. Use a minus if the nose is in front.'))}
        {d.rider.discipline === 'tri' ? <>
          {f('padStack', tr('Armpad-Stack', 'Pad stack'), [450, 850], tr('Senkrecht von Mitte Tretlager bis Padoberkante.', 'Straight up from the bottom bracket centre to the top of the pad.'))}
          {f('padReach', tr('Armpad-Reach', 'Pad reach'), [250, 650], tr('Waagerecht von Mitte Tretlager bis Padmitte.', 'Level from the bottom bracket centre to the middle of the pad.'))}
        </> : <>
          {f('stem', tr('Vorbaulänge', 'Stem length'), [35, 150])}
          {f('spacers', tr('Spacer unter dem Vorbau', 'Spacers under the stem'), [0, 80])}
          {f('stemAngle', tr('Vorbauwinkel', 'Stem angle'), [-20, 40], tr('Steht oft auf dem Vorbau. Zeigt er nach unten: −6.', 'Often printed on the stem. Pointing down: −6.'), '°')}
          {f('barWidth', tr('Lenkerbreite', 'Handlebar width'), [340, 560], tr('Mitte bis Mitte an den Bremsgriffen.', 'Centre to centre at the brake hoods.'))}
        </>}
        {f('crank', tr('Kurbellänge', 'Crank length'), [140, 185], tr('Steht innen auf dem Kurbelarm.', 'Printed on the inside of the crank arm.'))}
      </div>
    </>
  )
}
