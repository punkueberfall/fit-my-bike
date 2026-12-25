import { useRef, useState } from 'react'
import type { Text } from '../core/fit.ts'
import { MAX_SECONDS, trackVideo } from '../video/pose.ts'
import { analyseFrontal, analyseSide, type Frame, type Measured, type VideoProblem } from '../video/signal.ts'
import { useTr } from './i18n.ts'
import type { Derived, SetState, State } from './state.ts'

type View = 'side' | 'front' | 'rear'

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
      {!d.ready && <p className="error">{tr('Bitte zuerst in Schritt 1 Größe und Schrittlänge eingeben. Daraus entsteht der Maßstab.', 'Please enter height and inseam in step 1 first. They set the scale.')}</p>}
      {views.map(([view, name, how]) => <Clip key={view} view={view} name={name} how={how} s={s} d={d} set={set} stop={stop} />)}
    </>
  )
}

function Clip({ view, name, how, s, d, set, stop }: { view: View; name: string; how: string; s: State; d: Derived; set: SetState; stop: AbortSignal }) {
  const tr = useTr()
  const canvas = useRef<HTMLCanvasElement>(null)
  const abort = useRef<AbortController>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [problem, setProblem] = useState<Text | null>(null)
  const done = s.video[view]

  function draw(video: HTMLVideoElement, frame?: Frame) {
    const c = canvas.current
    if (!c) return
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

  async function run(file: File) {
    const control = new AbortController()
    abort.current = control
    stop.addEventListener('abort', () => control.abort(), { once: true })
    setProblem(null); setProgress(0)
    if (canvas.current) canvas.current.width = 0
    try {
      const frames = await trackVideo(file, { start: 0, signal: control.signal, onProgress: (p, v, f) => { setProgress(p); draw(v, f) } })
      control.signal.throwIfAborted()
      const result = view === 'side' ? analyseSide(frames, d.setup.crank) : analyseFrontal(frames, d.rider.body.height)
      if ('problem' in result) { setProblem(PROBLEMS[result.problem]); set((now) => ({ video: { ...now.video, [view]: undefined } })) }
      else set((now) => ({ video: { ...now.video, [view]: result } }))
    } catch (e) {
      if (!control.signal.aborted) { console.error(e); setProblem(PROBLEMS.unreadable) }
    } finally {
      setProgress(null)
    }
  }

  const range = (m: Measured, unit = '°') => {
    const spread = Math.round((m.high - m.low) / 2)
    return `${Math.round(m.value)}${spread ? ` ± ${spread}` : ''}${unit}`
  }
  return (
    <section className="clip">
      <h3>{name}</h3>
      <p className="hint">{how}</p>
      <canvas ref={canvas} width={0} height={0} hidden={progress === null && !done} />
      {progress === null ? (
        <label className={`button ${d.ready ? '' : 'off'}`}>
          <input type="file" accept="video/*" disabled={!d.ready} onChange={(e) => { if (e.target.files?.[0]) void run(e.target.files[0]); e.target.value = '' }} />
          {done ? tr('Anderes Video wählen', 'Choose another clip') : tr('Video wählen', 'Choose a clip')}
        </label>
      ) : (
        <div className="progress">
          <progress value={progress} />
          <span>{Math.round(progress * 100)} % · {tr(`Die ersten ${MAX_SECONDS} Sekunden werden Bild für Bild gemessen.`, `Measuring the first ${MAX_SECONDS} seconds frame by frame.`)}</span>
          <button onClick={() => abort.current?.abort()}>{tr('Abbrechen', 'Cancel')}</button>
        </div>
      )}
      {problem && <p className="error" role="alert">{tr(problem)}</p>}
      {done && progress === null && (
        <>
          <dl className="values">
            {'kneeFlexionMin' in done ? <>
              <div><dt>{tr('Knie unten', 'Knee, bottom')}</dt><dd>{range(done.kneeFlexionMin)}</dd></div>
              <div><dt>{tr('Knie oben', 'Knee, top')}</dt><dd>{range(done.kneeFlexionMax)}</dd></div>
              <div><dt>{tr('Hüfte oben', 'Hip, top')}</dt><dd>{range(done.hipAngleMin)}</dd></div>
              <div><dt>{tr('Rumpf', 'Trunk')}</dt><dd>{range(done.trunkAngle)}</dd></div>
              <div><dt>{tr('Schulter', 'Shoulder')}</dt><dd>{range(done.shoulderAngle)}</dd></div>
              <div><dt>{tr('Ellbogen', 'Elbow')}</dt><dd>{range(done.elbowFlexion)}</dd></div>
            </> : <>
              <div><dt>{tr('Knie links', 'Knee, left')}</dt><dd>{range(done.kneeTravel.left, ' mm')}</dd></div>
              <div><dt>{tr('Knie rechts', 'Knee, right')}</dt><dd>{range(done.kneeTravel.right, ' mm')}</dd></div>
              <div><dt>{tr('Becken', 'Pelvis')}</dt><dd>{done.pelvicTilt.value.toFixed(1)}°</dd></div>
              <div><dt>{tr('Schultern', 'Shoulders')}</dt><dd>{done.shoulderTilt.value.toFixed(1)}°</dd></div>
            </>}
          </dl>
          <p className="hint">
            {done.strokes} {tr('Umdrehungen', 'turns')}, {Math.round(done.cadence)} rpm, {Math.round(done.usable * 100)} % {tr('der Bilder nutzbar.', 'of frames usable.')}{' '}
            {tr('Die Pose-AI weicht bei Knie und Hüfte typischerweise 3 bis 6° ab. Vergleiche vor und nach einer Änderung sind verlässlicher als der einzelne Wert.', 'Pose AI is typically off by 3 to 6° at knee and hip. Comparing before and after a change is more reliable than a single value.')}
          </p>
        </>
      )}
    </section>
  )
}
