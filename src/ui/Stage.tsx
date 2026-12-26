import { useEffect, useMemo, useRef, useState } from 'react'
import { bikePoints, handPoint, saddleSeat, type Discipline } from '../core/bike.ts'
import { ELBOW } from '../core/fit.ts'
import { dist, type Point } from '../core/math.ts'
import { hipPoint, leg, segments, upperBody } from '../core/rider.ts'
import { useTr } from './i18n.ts'
import type { createScene } from './scene.ts'
import type { Derived } from './state.ts'

type SceneHandle = ReturnType<typeof createScene>

/** The model: exactly the points the rules work with, as a drawing (2D) or a figure to turn (3D). */
export function Stage({ d, compare, example }: { d: Derived; compare: boolean; example: boolean }) {
  const tr = useTr()
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<SceneHandle | null>(null)
  const [project, setProject] = useState<((p: Point) => Point) | null>(null)
  const [flat, setFlat] = useState(true)
  const [spin, setSpin] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [after, setAfter] = useState(false)
  const [fallback, setFallback] = useState(false)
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
  }, [rider.body, rider.discipline, frame, setup])

  const latestRef = useRef({ view, rider, setup, after, moved, flat, spin })
  latestRef.current = { view, rider, setup, after, moved, flat, spin }

  useEffect(() => {
    let cancelled = false
    let cleanup: (() => void) | undefined

    void import('./scene.ts')
      .then(({ createScene: initScene }) => {
        if (cancelled || !host.current) return
        try {
          const readPalette = () => {
            const css = getComputedStyle(document.documentElement)
            const c = (n: string) => css.getPropertyValue(n).trim()
            return { frame: c('--frame'), part: c('--part'), rider: c('--rider'), target: c('--giro'), ground: c('--muted') }
          }
          const cur = latestRef.current
          const s = initScene(host.current, (fn) => setProject(() => fn), {
            palette: readPalette(),
            input: {
              bike: cur.view.bike, seg: cur.view.seg, type: cur.rider.discipline,
              crank: cur.setup.crank, barWidth: cur.setup.barWidth, elbowFlexion: ELBOW,
              targets: cur.after ? [] : cur.moved,
            },
            flat: cur.flat,
            spinning: cur.spin,
          })
          scene.current = s
          const paint = () => s.setPalette(readPalette())

          const dark = matchMedia('(prefers-color-scheme: dark)')
          dark.addEventListener('change', paint)
          const obs = new MutationObserver(paint)
          obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
          cleanup = () => {
            dark.removeEventListener('change', paint)
            obs.disconnect()
            s.dispose()
            scene.current = null
          }
        } catch {
          setFallback(true)
        }
      })
      .catch(() => { if (!cancelled) setFallback(true) })

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [])

  useEffect(() => {
    scene.current?.update({ bike: view.bike, seg: view.seg, type: rider.discipline, crank: setup.crank, barWidth: setup.barWidth, elbowFlexion: ELBOW, targets: after ? [] : moved })
  }, [view, rider.discipline, setup.crank, setup.barWidth, compare, after])
  useEffect(() => scene.current?.setFlat(flat), [flat])
  useEffect(() => scene.current?.setSpinning(spin), [spin])

  return (
    <section className="stage" aria-label={tr('Modell von Rad und Fahrer', 'Model of bike and rider')}>
      {fallback ? (
        <SvgFallback v={view} crank={setup.crank} type={rider.discipline} targets={after ? [] : moved} />
      ) : (
        <div className="canvas" ref={host} role="img" aria-label={tr(
          `Seitenansicht: Rumpfwinkel ${Math.round(view.upper.trunkAngle)} Grad, Sattelhöhe ${Math.round(setup.saddleHeight)} Millimeter`,
          `Side view: trunk angle ${Math.round(view.upper.trunkAngle)} degrees, saddle height ${Math.round(setup.saddleHeight)} millimetres`)} />
      )}
      {!fallback && flat && project && <Dimensions project={project} v={view} stack={frame.stack} reach={frame.reach} saddle={setup.saddleHeight} />}
      <div className="stage-bar">
        {!fallback && (
          <>
            <div className="switch" role="group" aria-label={tr('Ansicht', 'View')}>
              <button aria-pressed={flat} onClick={() => setFlat(true)}>2D</button>
              <button aria-pressed={!flat} onClick={() => setFlat(false)}>3D</button>
            </div>
            <button aria-pressed={spin} onClick={() => setSpin(!spin)}>{spin ? tr('Anhalten', 'Pause') : tr('Treten', 'Pedal')}</button>
          </>
        )}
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

/** Lightweight 2D SVG fallback when WebGL is unavailable. */
function SvgFallback({ v, crank, type, targets }: {
  v: { seg: ReturnType<typeof segments>; bike: ReturnType<typeof bikePoints>; hip: Point; hand: Point; upper: ReturnType<typeof upperBody> }
  crank: number; type: Discipline; targets: Point[]
}) {
  const { bike: b, seg, hip, hand, upper } = v
  const l = leg(seg, hip, crank, 90)
  const p = (pt: Point) => ({ x: pt.x, y: -pt.y })
  const segLine = (a: Point, c: Point, cls: string) => {
    const [pa, pc] = [p(a), p(c)]
    return <line x1={pa.x} y1={pa.y} x2={pc.x} y2={pc.y} className={cls} />
  }
  const r = b.wheelRadius
  return (
    <svg className="canvas svg-fallback" viewBox="-900 -1450 2200 1900" role="img" aria-label={`2D ${type} bike and rider`}>
      <circle cx={p(b.rearAxle).x} cy={p(b.rearAxle).y} r={r} className="part" />
      <circle cx={p(b.frontAxle).x} cy={p(b.frontAxle).y} r={r} className="part" />
      {segLine(b.bb, b.seatTubeTop, 'frame')}{segLine(b.bb, b.headBottom, 'frame')}{segLine(b.seatTubeTop, b.headTop, 'frame')}
      {segLine(b.headTop, b.headBottom, 'frame')}{segLine(b.bb, b.rearAxle, 'frame')}{segLine(b.seatTubeTop, b.rearAxle, 'frame')}
      {segLine(b.headBottom, b.frontAxle, 'frame')}{segLine(b.seatTubeTop, b.seat, 'part')}{segLine(b.headTop, b.stemBase, 'part')}
      {segLine(b.stemBase, b.barClamp, 'part')}{segLine(b.barClamp, hand, 'part')}{segLine(b.bb, l.pedal, 'part')}
      {segLine(hip, l.knee, 'rider')}{segLine(l.knee, l.ankle, 'rider')}{segLine(l.ankle, l.pedal, 'rider')}
      {segLine(hip, upper.shoulder, 'rider')}{segLine(upper.shoulder, upper.elbow, 'rider')}{segLine(upper.elbow, hand, 'rider')}
      {targets.map((pt, i) => <circle key={i} cx={p(pt).x} cy={p(pt).y} r={22} className="target" />)}
    </svg>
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
