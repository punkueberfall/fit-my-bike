import { useEffect, useRef, useState } from 'react'
import type { Text } from '../core/fit.ts'
import type { Measured, VideoProblem } from '../core/videoTypes.ts'
import { analyseFrontalAsync, analyseSideAsync } from '../video/analyse.ts'
import { MAX_SECONDS, trackVideo } from '../video/pose.ts'
import type { Frame } from '../video/signal.ts'
import { useTr } from './i18n.ts'
import type { Derived, SetState, State } from './state.ts'

type View = 'side' | 'front' | 'rear'
type Phase = 'idle' | 'model' | 'video' | 'analysing'

const BONES = [[11, 13], [13, 15], [11, 23], [23, 25], [25, 27], [27, 29], [29, 31], [27, 31]]
const PROBLEMS: Record<VideoProblem | 'unreadable', Text> = {
  noRider: { de: 'Zu wenige Bilder, auf denen der ganze Körper zu sehen ist. Geh weiter weg, sorge für mehr Licht und trage enge Kleidung.', en: 'Too few frames show the whole body. Move further away, add light and wear tight clothing.' },
  notPedalling: { de: 'Keine gleichmäßige Tretbewegung erkannt. Zeigt das Video die richtige Seite, und trittst du die ganze Zeit?', en: 'No steady pedalling found. Is this the right view, and are you pedalling the whole time?' },
  tooShort: { de: 'Weniger als fünf Umdrehungen. Bitte mindestens 15 Sekunden gleichmäßig treten.', en: 'Fewer than five turns. Please pedal steadily for at least 15 seconds.' },
  notSquare: { de: 'Die Kamera steht schräg zum Rad, beide Schultern sind nebeneinander zu sehen. Die Winkel wären falsch. Stell sie genau im rechten Winkel auf.', en: 'The camera is at an angle to the bike, both shoulders show side by side. The angles would be wrong. Place it exactly square to the bike.' },
  unreadable: { de: 'Der Browser kann dieses Video nicht öffnen. MP4 (H.264) funktioniert überall.', en: 'The browser cannot open this video. MP4 (H.264) works everywhere.' },
}

export function VideoStep({ s, d, set, stop }: { s: State; d: Derived; set: SetState; stop: AbortSignal }) {
  const tr = useTr()
  const views: [View, string, string][] = [
    ['side', tr('Von der Seite', 'From the side'), tr('Das wichtigste Video. Kamera genau im rechten Winkel zum Rad, Höhe zwischen Knie und Hüfte, etwa 4 m entfernt, Rad in der Bildmitte.', 'The most important clip. Camera exactly square to the bike, between knee and hip height, about 4 m away, bike in the middle.')],
    ['front', tr('Von vorn', 'From the front'), tr('Kamera mittig vor dem Vorderrad auf Hüfthöhe. Schultern bis Füße müssen zu sehen sein.', 'Camera centred in front of the wheel at hip height. Shoulders to feet must be visible.')],
    ['rear', tr('Von hinten', 'From behind'), tr('Kamera mittig hinter dem Sattel auf Hüfthöhe.', 'Camera centred behind the saddle at hip height.')],
  ]
  return (
    <>
      <p>{tr('Freiwillig, aber genauer: Die Pose-AI misst deine Winkel beim Treten. Alles läuft auf deinem Gerät, kein Video wird hochgeladen.', 'Optional but more precise: pose AI measures your angles while you pedal. Everything runs on your device, no video is uploaded.')}</p>
      <ul className="tips">
        <li>{tr('Rad auf die Rolle, 5 Minuten warm fahren, dann in deinem normalen Tempo filmen.', 'Bike on a trainer, warm up for 5 minutes, then film at your normal effort.')}</li>
        <li>{tr('Enge Kleidung, helles Licht, 15 bis 20 Sekunden, Querformat.', 'Tight clothing, bright light, 15 to 20 seconds, landscape.')}</li>
        <li>{tr('Hände an den Bremsgriffen, beim Triathlonrad auf dem Auflieger.', 'Hands on the brake hoods, or on the aero bars on a triathlon bike.')}</li>
      </ul>
      {!d.ready && <p className="error" role="alert">{tr('Bitte zuerst in Schritt 1 Größe und Schrittlänge eingeben. Daraus entsteht der Maßstab.', 'Please enter height and inseam in step 1 first. They set the scale.')}</p>}
      {views.map(([view, name, how], idx) => <Clip key={view} index={idx + 1} view={view} name={name} how={how} s={s} d={d} set={set} stop={stop} />)}
    </>
  )
}

function deltaText(current: number, prev: number | undefined, unit = '°', decimals = 0): string | null {
  if (prev === undefined) return null
  const diff = current - prev
  const rounded = decimals ? Number(diff.toFixed(decimals)) : Math.round(diff)
  if (rounded === 0) return `±0${unit}`
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}${unit}`
}

interface StagedClip {
  file: File
  url: string
  duration: number
}

function Clip({ index, view, name, how, s, d, set, stop }: { index: number; view: View; name: string; how: string; s: State; d: Derived; set: SetState; stop: AbortSignal }) {
  const tr = useTr()
  const canvas = useRef<HTMLCanvasElement>(null)
  const previewVideo = useRef<HTMLVideoElement>(null)
  const abort = useRef<AbortController | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [problem, setProblem] = useState<Text | null>(null)
  const [staged, setStaged] = useState<StagedClip | null>(null)
  const [startSec, setStartSec] = useState(0)
  const done = s.video[view]
  const base = s.baseline?.[view]

  // Abort active analysis and clean up preview object URL on unmount.
  useEffect(() => () => { abort.current?.abort() }, [])
  useEffect(() => {
    const url = staged?.url
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [staged])

  function draw(video: HTMLVideoElement, frame?: Frame) {
    const c = canvas.current
    if (!c || !video.videoWidth) return
    const k = 640 / video.videoWidth
    if (c.width !== 640) { c.width = 640; c.height = Math.round(video.videoHeight * k) }
    const g = c.getContext('2d')!
    g.drawImage(video, 0, 0, c.width, c.height)
    if (!frame) return
    g.lineWidth = 4
    for (const side of [0, 1]) for (const [a, b] of BONES) {
      const [p, q] = [frame.points[a + side], frame.points[b + side]]
      g.globalAlpha = Math.min(p.visibility, q.visibility)
      g.strokeStyle = side ? '#ff6fa6' : '#7bd8c5'
      g.beginPath(); g.moveTo(p.x * k, p.y * k); g.lineTo(q.x * k, q.y * k); g.stroke()
    }
    g.globalAlpha = 1
  }

  function stageFile(file: File) {
    setProblem(null)
    setStartSec(0)
    const url = URL.createObjectURL(file)
    const probe = document.createElement('video')
    probe.preload = 'metadata'
    probe.muted = true
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 0
      if (dur > MAX_SECONDS + 2) {
        setStaged({ file, url, duration: dur })
      } else {
        URL.revokeObjectURL(url)
        setStaged(null)
        void run(file, 0)
      }
    }
    probe.onerror = () => {
      URL.revokeObjectURL(url)
      setStaged(null)
      void run(file, 0)
    }
    probe.src = url
  }

  async function run(file: File, start: number) {
    const control = new AbortController()
    abort.current = control
    const onStop = () => control.abort()
    stop.addEventListener('abort', onStop, { once: true })
    setProblem(null); setProgress(0); setPhase('model')
    if (canvas.current) canvas.current.width = 0
    try {
      const frames = await trackVideo(file, {
        start,
        signal: control.signal,
        onPhase: (p) => setPhase(p),
        onProgress: (p, v, f) => { setProgress(p); draw(v, f) },
      })
      control.signal.throwIfAborted()
      setPhase('analysing')
      const result = view === 'side'
        ? await analyseSideAsync(frames, d.setup.crank, control.signal)
        : await analyseFrontalAsync(frames, d.rider.body.height, control.signal)
      control.signal.throwIfAborted()
      if ('problem' in result) {
        setProblem(PROBLEMS[result.problem])
        set((now) => ({ video: { ...now.video, [view]: undefined } }))
      } else {
        set((now) => {
          const prev = now.video[view]
          const nextBaseline = prev && !now.baseline?.[view]
            ? { ...now.baseline, [view]: { result: prev, savedAt: new Date().toISOString(), setup: now.setup } }
            : now.baseline
          return { video: { ...now.video, [view]: result }, baseline: nextBaseline }
        })
      }
    } catch (e) {
      if (!control.signal.aborted) { console.error(e); setProblem(PROBLEMS.unreadable) }
    } finally {
      stop.removeEventListener('abort', onStop)
      setPhase('idle')
    }
  }

  const saveAsBaseline = () => {
    if (!done) return
    set((now) => ({
      baseline: {
        ...now.baseline,
        [view]: { result: done, savedAt: new Date().toISOString(), setup: now.setup },
      },
    }))
  }

  const clearBaseline = () => {
    set((now) => ({
      baseline: { ...now.baseline, [view]: undefined },
    }))
  }

  const range = (m: Measured, unit = '°') => {
    const spread = Math.round((m.high - m.low) / 2)
    return `${Math.round(m.value)}${spread ? ` ± ${spread}` : ''}${unit}`
  }

  const metric = (label: string, text: string, diff: string | null) => (
    <div>
      <dt>{label}</dt>
      <dd>
        {text}
        {diff && <small className="delta"> ({diff})</small>}
      </dd>
    </div>
  )

  const busy = phase !== 'idle'
  const maxStart = staged ? Math.max(0, Math.floor(staged.duration - 5)) : 0

  return (
    <section className={`clip ${done ? 'is-measured' : ''}`}>
      <div className="clip-head">
        <span className="clip-index" aria-hidden="true">0{index}</span>
        <h3>{name}</h3>
        {done && <span className="clip-badge">{tr('Gemessen', 'Measured')}</span>}
      </div>
      <p className="hint">{how}</p>
      <canvas ref={canvas} width={0} height={0} hidden={!busy && !done} />

      {staged && !busy && (
        <div className="trim-box">
          <video ref={previewVideo} className="trim-video" src={staged.url} muted playsInline preload="metadata" />
          <label className="field">
            <span className="field-label">
              {tr(`Messung starten ab ${startSec} s (bis ${Math.min(Math.round(staged.duration), startSec + MAX_SECONDS)} s)`, `Start measuring at ${startSec} s (up to ${Math.min(Math.round(staged.duration), startSec + MAX_SECONDS)} s)`)}
            </span>
            <input
              type="range"
              min={0}
              max={maxStart}
              step={1}
              value={startSec}
              onChange={(e) => {
                const sec = Number(e.target.value)
                setStartSec(sec)
                if (previewVideo.current) previewVideo.current.currentTime = sec
              }}
            />
            <span className="hint">{tr('Schiebe den Regler auf den Moment, ab dem du gleichmäßig trittst (überspringt Aufsteigen/Einklicken).', 'Move the slider to where steady pedalling begins (skips mounting and clipping in).')}</span>
          </label>
          <div className="clip-actions">
            <button type="button" className="primary" onClick={() => { const f = staged.file; setStaged(null); void run(f, startSec) }}>
              {tr('Analyse starten', 'Start analysis')}
            </button>
            <button type="button" onClick={() => setStaged(null)}>{tr('Abbrechen', 'Cancel')}</button>
          </div>
        </div>
      )}

      {!busy && !staged && (
        <div className="clip-actions">
          <label className={`button ${d.ready ? '' : 'off'}`}>
            <input type="file" accept="video/*" disabled={!d.ready} onChange={(e) => { if (e.target.files?.[0]) stageFile(e.target.files[0]); e.target.value = '' }} />
            {done ? tr('Neues Video wählen (Nachher)', 'Choose new clip (After)') : tr('Video wählen', 'Choose a clip')}
          </label>
          {done && (
            <button type="button" onClick={saveAsBaseline}>
              {base ? tr('Als neuen Vorher-Wert setzen', 'Update baseline') : tr('Als Vorher-Wert merken', 'Save as baseline')}
            </button>
          )}
          {base && (
            <button type="button" className="link" onClick={clearBaseline}>
              {tr('Vorher-Vergleich löschen', 'Clear baseline')}
            </button>
          )}
        </div>
      )}

      {busy && (
        <div className="progress">
          <div
            className={`progress-track ${phase !== 'video' ? 'is-indeterminate' : ''}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={phase === 'video' ? Math.round(progress * 100) : undefined}
          >
            <div
              className="progress-fill"
              style={phase === 'video' ? { transform: `scaleX(${Math.max(0.02, Math.min(1, progress)).toFixed(4)})` } : undefined}
            />
          </div>
          <span>
            {phase === 'model'
              ? tr('Pose-AI-Modell wird geladen (einmalig ~43 MB, bleibt lokal) …', 'Loading pose AI model (once, ~43 MB, stays local) …')
              : phase === 'analysing'
                ? tr('Tretkurve und Konfidenzintervalle werden berechnet …', 'Calculating stroke curve and confidence intervals …')
                : `${Math.round(progress * 100)} % · ${tr(`Bis zu ${MAX_SECONDS} Sekunden werden Bild für Bild gemessen.`, `Measuring up to ${MAX_SECONDS} seconds frame by frame.`)}`}
          </span>
          <button type="button" onClick={() => abort.current?.abort()}>{tr('Abbrechen', 'Cancel')}</button>
        </div>
      )}

      {problem && <p className="error" role="alert">{tr(problem)}</p>}
      {done && !busy && (
        <>
          <dl className="values">
            {'kneeFlexionMin' in done ? <>
              {metric(tr('Knie unten', 'Knee, bottom'), range(done.kneeFlexionMin), deltaText(done.kneeFlexionMin.value, base && 'kneeFlexionMin' in base.result ? base.result.kneeFlexionMin.value : undefined))}
              {metric(tr('Knie oben', 'Knee, top'), range(done.kneeFlexionMax), deltaText(done.kneeFlexionMax.value, base && 'kneeFlexionMin' in base.result ? base.result.kneeFlexionMax.value : undefined))}
              {metric(tr('Hüfte oben', 'Hip, top'), range(done.hipAngleMin), deltaText(done.hipAngleMin.value, base && 'kneeFlexionMin' in base.result ? base.result.hipAngleMin.value : undefined))}
              {metric(tr('Rumpf', 'Trunk'), range(done.trunkAngle), deltaText(done.trunkAngle.value, base && 'kneeFlexionMin' in base.result ? base.result.trunkAngle.value : undefined))}
              {metric(tr('Schulter', 'Shoulder'), range(done.shoulderAngle), deltaText(done.shoulderAngle.value, base && 'kneeFlexionMin' in base.result ? base.result.shoulderAngle.value : undefined))}
              {metric(tr('Ellbogen', 'Elbow'), range(done.elbowFlexion), deltaText(done.elbowFlexion.value, base && 'kneeFlexionMin' in base.result ? base.result.elbowFlexion.value : undefined))}
            </> : <>
              {metric(tr('Knie links', 'Knee, left'), range(done.kneeTravel.left, ' mm'), deltaText(done.kneeTravel.left.value, base && 'kneeTravel' in base.result ? base.result.kneeTravel.left.value : undefined, ' mm'))}
              {metric(tr('Knie rechts', 'Knee, right'), range(done.kneeTravel.right, ' mm'), deltaText(done.kneeTravel.right.value, base && 'kneeTravel' in base.result ? base.result.kneeTravel.right.value : undefined, ' mm'))}
              {metric(tr('Becken', 'Pelvis'), `${done.pelvicTilt.value.toFixed(1)}°`, deltaText(done.pelvicTilt.value, base && 'kneeTravel' in base.result ? base.result.pelvicTilt.value : undefined, '°', 1))}
              {metric(tr('Schultern', 'Shoulders'), `${done.shoulderTilt.value.toFixed(1)}°`, deltaText(done.shoulderTilt.value, base && 'kneeTravel' in base.result ? base.result.shoulderTilt.value : undefined, '°', 1))}
            </>}
          </dl>
          <p className="hint">
            {done.strokes} {tr('Umdrehungen', 'turns')}, {Math.round(done.cadence)} rpm, {Math.round(done.usable * 100)} % {tr('der Bilder nutzbar.', 'of frames usable.')}{' '}
            {base && <>{tr('Werte in Klammern zeigen die Veränderung gegenüber dem gespeicherten Vorher-Clip.', 'Values in parentheses show the change vs. your saved baseline clip.')}{' '}</>}
            {tr('Die Pose-AI weicht bei Knie und Hüfte typischerweise 3 bis 6° ab. Vergleiche vor und nach einer Änderung sind verlässlicher als der einzelne Wert.', 'Pose AI is typically off by 3 to 6° at knee and hip. Comparing before and after a change is more reliable than a single value.')}
          </p>
        </>
      )}
    </section>
  )
}
