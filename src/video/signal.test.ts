import { describe, expect, it } from 'vitest'
import { saddleSeat, setbackFor } from '../core/bike.ts'
import { hipPoint, leg, segments, stroke, upperBody } from '../core/rider.ts'
import { polar } from '../core/math.ts'
import { analyseFrontal, analyseSide, type Frame, type Landmark } from './signal.ts'

const seg = segments({ height: 1740, inseam: 820 })
const h = 724
const hip = hipPoint(seg, saddleSeat({ saddleHeight: h, saddleSetback: setbackFor(h, 73.5) }))
const CRANK = 170
const up = upperBody(seg, hip, { x: 580, y: 640 }, 20, false)
const truth = stroke(seg, hip, up.shoulder, CRANK)

let seed = 1
const noise = (a: number) => {
  seed = (seed * 16807) % 2147483647
  return (seed / 2147483647 - 0.5) * 2 * a
}

/** Film the model itself: 30 fps, 88 rpm, 0.4 px per mm, with jitter and optional defects. */
function film(o: { seconds?: number; facing?: 1 | -1; jitter?: number; swapEvery?: number; rpm?: number } = {}): Frame[] {
  const { seconds = 15, facing = 1, jitter = 2, swapEvery = 0, rpm = 88 } = o
  return Array.from({ length: seconds * 30 }, (_, i) => {
    const t = i / 30
    const points: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }))
    const put = (n: number, p: { x: number; y: number }, visibility: number) => {
      points[n] = { x: 960 + facing * p.x * 0.4 + noise(jitter), y: 800 - p.y * 0.4 + noise(jitter), visibility }
    }
    for (const side of [0, 1]) {
      const theta = (((t * rpm * 6 + side * 180) % 360) + 360) % 360
      const l = leg(seg, hip, CRANK, theta)
      const v = side ? 0.6 : 0.95
      const swapped = swapEvery > 0 && i % swapEvery < 3 ? 1 - side : side
      const dx = l.pedal.x - l.ankle.x
      const heel = { x: l.ankle.x - dx * 0.35, y: l.ankle.y - 60 }
      const toe = { x: heel.x + (l.pedal.x - heel.x) / 0.7, y: heel.y + (l.pedal.y - heel.y) / 0.7 }
      put(11 + side, up.shoulder, v); put(13 + side, up.elbow, v); put(15 + side, up.hand, v); put(23 + side, hip, v)
      put(25 + swapped, l.knee, v); put(27 + swapped, l.ankle, v); put(29 + swapped, heel, v); put(31 + swapped, toe, v)
    }
    return { t, points }
  })
}

describe('side view', () => {
  const check = (frames: Frame[]) => {
    const r = analyseSide(frames, CRANK)
    if ('problem' in r) throw new Error(r.problem)
    expect(Math.abs(r.kneeFlexionMin.value - truth.kneeFlexionMin)).toBeLessThan(1.5)
    expect(Math.abs(r.kneeFlexionMax.value - truth.kneeFlexionMax)).toBeLessThan(1.5)
    expect(Math.abs(r.hipAngleMin.value - truth.hipAngleMin)).toBeLessThan(1.5)
    expect(Math.abs(r.trunkAngle.value - up.trunkAngle)).toBeLessThan(0.5)
    expect(Math.abs(r.shoulderAngle.value - up.shoulderAngle)).toBeLessThan(1)
    expect(Math.abs(r.elbowFlexion.value - 20)).toBeLessThan(1.5)
    expect(Math.abs(r.kneeOverSpindle.value - truth.kneeOverSpindle)).toBeLessThan(8)
    expect(Math.abs(r.cadence - 88)).toBeLessThan(1)
    expect(r.kneeFlexionMin.low).toBeLessThanOrEqual(r.kneeFlexionMin.value + 0.3)
    expect(r.kneeFlexionMin.high).toBeGreaterThanOrEqual(r.kneeFlexionMin.value - 0.3)
    return r
  }
  it('recovers known angles from a noisy clip', () => { check(film()) })
  it('works for a rider facing left', () => { check(film({ facing: -1 })) })
  it('repairs swapped legs', () => { expect(check(film({ swapEvery: 40 })).legSwaps).toBeGreaterThan(20) })
  it('refuses clips it cannot judge', () => {
    expect(analyseSide(film({ seconds: 2 }), CRANK)).toEqual({ problem: 'tooShort' })
    expect(analyseSide(film({ rpm: 0 }), CRANK)).toEqual({ problem: 'notPedalling' })
    expect(analyseSide([], CRANK)).toEqual({ problem: 'noRider' })
    const zeroDuration = film().map((f) => ({ ...f, t: 0 }))
    expect(analyseSide(zeroDuration, CRANK)).toEqual({ problem: 'tooShort' })
    const angled = film().map((f) => ({ ...f, points: f.points.map((p, n) => (n === 11 ? { ...p, x: p.x + 90 } : p)) }))
    expect(analyseSide(angled, CRANK)).toEqual({ problem: 'notSquare' })
  })
})

describe('front view', () => {
  const front = (sway: number, tiltDeg: number, seconds = 15): Frame[] =>
    Array.from({ length: seconds * 30 }, (_, i) => {
      const t = i / 30
      const points: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }))
      for (const side of [0, 1]) {
        const a = (t * 88 * 6 + side * 180) * (Math.PI / 180)
        const out = side ? -1 : 1
        const put = (n: number, x: number, y: number) => {
          points[n + side] = { x: 500 + x * 0.4 + noise(1), y: 900 - y * 0.4 + noise(1), visibility: 0.9 }
        }
        const pelvis = polar({ x: 0, y: 780 }, 90 * out, tiltDeg * Math.cos(t * 88 * 6 * (Math.PI / 180)))
        put(11, 180 * out, 1250); put(23, pelvis.x, pelvis.y)
        put(25, 80 * out + (side ? 0 : sway / 2) * Math.cos(a), 480 + CRANK * Math.cos(a)); put(27, 75 * out, 110 + CRANK * Math.cos(a) * 0.9)
      }
      return { t, points }
    })
  it('measures knee travel per side and pelvic tilt', () => {
    const r = analyseFrontal(front(40, 2), 1740)
    if ('problem' in r) throw new Error(r.problem)
    expect(r.kneeTravel.left.value).toBeGreaterThan(30)
    expect(r.kneeTravel.left.value).toBeLessThan(56)
    expect(r.kneeTravel.right.value).toBeLessThan(12)
    expect(Math.abs(r.pelvicTilt.value - 4)).toBeLessThan(1)
    expect(Math.abs(r.cadence - 88)).toBeLessThan(2)
  })
  it('rejects short, static, and zero-duration frontal clips cleanly', () => {
    expect(analyseFrontal(front(40, 2, 2), 1740)).toEqual({ problem: 'tooShort' })
    expect(analyseFrontal(front(40, 2).map((f) => ({ ...f, t: 0 })), 1740)).toEqual({ problem: 'tooShort' })
    expect(analyseFrontal([], 1740)).toEqual({ problem: 'noRider' })
  })
  it('handles intermittent occlusion in frontal clips without NaN', () => {
    const occluded = front(35, 2.5).map((f, idx) =>
      idx % 10 === 0
        ? { ...f, points: f.points.map((p) => ({ ...p, visibility: 0.1 })) }
        : f,
    )
    const r = analyseFrontal(occluded, 1740)
    if ('problem' in r) throw new Error(r.problem)
    expect(r.usable).toBeCloseTo(0.9, 1)
    expect(Number.isFinite(r.cadence)).toBe(true)
    expect(r.kneeTravel.left.value).toBeGreaterThan(22)
  })
})
