import { useEffect, useMemo, useRef, useState } from 'react'
import { bikePoints, handPoint, saddleSeat } from '../core/bike.ts'
import { ELBOW } from '../core/fit.ts'
import { dist, type Point } from '../core/math.ts'
import { hipPoint, segments, upperBody } from '../core/rider.ts'
import { useTr } from './i18n.ts'
import { createScene } from './scene.ts'
import type { Derived } from './state.ts'

/** The model: exactly the points the rules work with, as a drawing (2D) or a figure to turn (3D). */
export function Stage({ d, compare, example }: { d: Derived; compare: boolean; example: boolean }) {
  const tr = useTr()
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof createScene>>(null)
  const [project, setProject] = useState<((p: Point) => Point) | null>(null)
  const [flat, setFlat] = useState(true)
  const [spin, setSpin] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [after, setAfter] = useState(false)
  const { rider, frame, result } = d
  const contacts = (s: typeof d.setup) => { const b = bikePoints(frame, s, rider.discipline); return [b.seat, handPoint(b, rider.discipline)] }
  const now = contacts(d.setup)
  const moved = compare ? contacts(result.recommended).filter((p, i) => dist(p, now[i]) > 1) : []
  const setup = after && moved.length ? result.recommended : d.setup

  const view = useMemo(() => {
    const seg = segments(rider.body)
    const bike = bikePoints(frame, setup, rider.discipline)
    const hand = handPoint(bike, rider.discipline)
    const hip = hipPoint(seg, saddleSeat(setup))
    return { seg, bike, hand, hip, upper: upperBody(seg, hip, hand, ELBOW, rider.discipline === 'tri') }
  }, [d, setup])

  useEffect(() => {
    const s = createScene(host.current!, (fn) => setProject(() => fn))
    scene.current = s
    const css = getComputedStyle(document.documentElement)
    const paint = () => {
      const c = (n: string) => css.getPropertyValue(n).trim()
      s.setPalette({ frame: c('--frame'), part: c('--part'), rider: c('--rider'), target: c('--giro'), ground: c('--muted') })
    }
    paint()
    const dark = matchMedia('(prefers-color-scheme: dark)')
    dark.addEventListener('change', paint)
    return () => { dark.removeEventListener('change', paint); s.dispose() }
  }, [])
  useEffect(() => {
    scene.current?.update({ bike: view.bike, seg: view.seg, type: rider.discipline, crank: setup.crank, barWidth: setup.barWidth, elbowFlexion: ELBOW, targets: after ? [] : moved })
  }, [view, compare, after])
  useEffect(() => scene.current?.setFlat(flat), [flat])
  useEffect(() => scene.current?.setSpinning(spin), [spin])

  return (
    <section className="stage" aria-label={tr('Modell von Rad und Fahrer', 'Model of bike and rider')}>
      <div className="canvas" ref={host} role="img" aria-label={tr(
        `Seitenansicht: Rumpfwinkel ${Math.round(view.upper.trunkAngle)} Grad, Sattelhöhe ${Math.round(setup.saddleHeight)} Millimeter`,
        `Side view: trunk angle ${Math.round(view.upper.trunkAngle)} degrees, saddle height ${Math.round(setup.saddleHeight)} millimetres`)} />
      {flat && project && <Dimensions project={project} v={view} stack={frame.stack} reach={frame.reach} saddle={setup.saddleHeight} />}
      <div className="stage-bar">
        <div className="switch" role="group" aria-label={tr('Ansicht', 'View')}>
          <button aria-pressed={flat} onClick={() => setFlat(true)}>2D</button>
          <button aria-pressed={!flat} onClick={() => setFlat(false)}>3D</button>
        </div>
        <button aria-pressed={spin} onClick={() => setSpin(!spin)}>{spin ? tr('Anhalten', 'Pause') : tr('Treten', 'Pedal')}</button>
        {moved.length > 0 && (
          <div className="switch" role="group" aria-label={tr('Vergleich', 'Compare')}>
            <button aria-pressed={!after} onClick={() => setAfter(false)}>{tr('Jetzt', 'Now')}</button>
            <button aria-pressed={after} onClick={() => setAfter(true)}>{tr('Empfehlung', 'Advice')}</button>
          </div>
        )}
      </div>
      {example && <p className="stage-note">{tr('Noch mit Beispielwerten', 'Example values for now')}</p>}
    </section>
  )
}

function Dimensions({ project, v, stack, reach, saddle }: {
  project: (p: Point) => Point
  v: { bike: ReturnType<typeof bikePoints>; hip: Point; upper: ReturnType<typeof upperBody> }
  stack: number; reach: number; saddle: number
}) {
  const { bike: b, hip, upper } = v
  const line = (a: Point, c: Point, cls = '') => {
    const [p, q] = [project(a), project(c)]
    return <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className={cls} />
  }
  const label = (at: Point, text: string, dx = 0, dy = 0, anchor: 'start' | 'middle' | 'end' = 'middle') => {
    const p = project(at)
    return <text x={p.x + dx} y={p.y + dy} textAnchor={anchor}>{text}</text>
  }
  const corner = { x: 0, y: b.headTop.y }
  const from = project(hip)
  const level = project({ x: hip.x + 170, y: hip.y })
  const r = level.x - from.x
  const a = (upper.trunkAngle * Math.PI) / 180
  const arc = `M ${level.x} ${level.y} A ${r} ${r} 0 0 0 ${from.x + r * Math.cos(a)} ${from.y - r * Math.sin(a)}`
  return (
    <svg className="dims" aria-hidden="true">
      {line(b.bb, corner)}{line(corner, b.headTop)}
      {label({ x: 0, y: stack * 0.42 }, `Stack ${Math.round(stack)}`, 6, 0, 'start')}
      {label({ x: reach * 0.5, y: stack }, `Reach ${Math.round(reach)}`, 0, 15)}
      {line(b.bb, b.seat, 'strong')}
      {label({ x: b.seat.x * 0.62, y: b.seat.y * 0.62 }, String(Math.round(saddle)), -8, 0, 'end')}
      {line(hip, { x: hip.x + 230, y: hip.y })}{line(hip, upper.shoulder)}
      <path d={arc} className="strong" />
      {label({ x: hip.x + 195, y: hip.y + 45 }, `${Math.round(upper.trunkAngle)}°`, 0, 0, 'start')}
    </svg>
  )
}
