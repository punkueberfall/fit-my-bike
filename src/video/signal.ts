import { angleAt, deg, dist, rad, type Point } from '../core/math.ts'

/** MediaPipe landmark numbers, left side; right side is +1. */
const LM = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 } as const
type JointName = keyof typeof LM
const NAMES = Object.keys(LM) as JointName[]
const LEG: JointName[] = ['knee', 'ankle', 'heel', 'toe']

export interface Landmark extends Point { visibility: number }
/** One video frame: time in seconds, landmarks in pixels with y pointing down. */
export interface Frame { t: number; points: Landmark[] }
export interface Measured { value: number; low: number; high: number }

type Side = Record<JointName, Landmark>
const MIN_VISIBILITY = 0.4
/**
 * Distance between both shoulders in the picture, as a share of trunk length. Square-on clips measured
 * 0.02 to 0.10, a clip shot at an angle 0.44 with knee angles 12° off another tool's reading.
 */
const MAX_SHOULDER_GAP = 0.3

export const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b)
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN
}
const quantile = (sorted: number[], q: number) => sorted[Math.round(q * (sorted.length - 1))]

const sideOf = (f: Frame, side: 0 | 1, flip: number): Side =>
  Object.fromEntries(NAMES.map((n) => {
    const p = f.points[LM[n] + side]
    return [n, { x: p.x * flip, y: -p.y, visibility: p.visibility }]
  })) as Side

/**
 * Pose models confuse the near and far leg for a few frames at a time. Pick, per frame, "as is" or
 * "swapped" so that both legs move as little as possible in total (two-state Viterbi).
 */
export function untangleLegs(near: Side[], far: Side[]): number {
  const thigh = median(near.map((s) => dist(s.hip, s.knee))) || 1
  const step = (i: number, a: number, b: number) => {
    const at = (k: number, state: number) => (state ? [far[k], near[k]] : [near[k], far[k]])
    const [n0, f0] = at(i - 1, a)
    const [n1, f1] = at(i, b)
    return LEG.reduce((sum, j) => sum + dist(n0[j], n1[j]) + dist(f0[j], f1[j]), 0) / LEG.length / thigh
  }
  const SWAP_PRIOR = 0.1
  let cost = [0, SWAP_PRIOR]
  const back: number[][] = []
  for (let i = 1; i < near.length; i++) {
    const from = [0, 1].map((b) => (cost[0] + step(i, 0, b) <= cost[1] + step(i, 1, b) ? 0 : 1))
    cost = [0, 1].map((b) => cost[from[b]] + step(i, from[b], b) + b * SWAP_PRIOR)
    back.push(from)
  }
  let state = cost[0] <= cost[1] ? 0 : 1
  let swaps = 0
  for (let i = near.length - 1; i >= 0; i--) {
    if (state) {
      swaps++
      for (const j of LEG) [near[i][j], far[i][j]] = [far[i][j], near[i][j]]
    }
    if (i > 0) state = back[i - 1][state]
  }
  return swaps
}

/** Solve A x = b for a small symmetric system. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    if (Math.abs(M[c][c]) < 1e-12) return Array(n).fill(NaN)
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c]
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]
    }
  }
  const x = Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - x.reduce((s, v, j) => s + (j > r ? M[r][j] * v : 0), 0)) / M[r][r]
  return x
}

function leastSquares(rows: number[][], y: number[], robust = true): number[] {
  let w = y.map(() => 1)
  let x: number[] = []
  for (let pass = 0; pass < (robust ? 6 : 1); pass++) {
    const n = rows[0].length
    const A = Array.from({ length: n }, () => Array(n).fill(0))
    const b = Array(n).fill(0)
    rows.forEach((r, i) => {
      for (let j = 0; j < n; j++) {
        b[j] += w[i] * r[j] * y[i]
        for (let k = 0; k < n; k++) A[j][k] += w[i] * r[j] * r[k]
      }
    })
    x = solve(A, b)
    const res = rows.map((r, i) => Math.abs(y[i] - r.reduce((s, v, j) => s + v * x[j], 0)))
    const scale = 1.4826 * median(res) || 1e-9
    w = res.map((e) => Math.min(1, (1.345 * scale) / (e || 1e-9)))
  }
  return x
}

const HARMONICS = 3
const basis = (theta: number) => {
  const r = [1]
  for (let k = 1; k <= HARMONICS; k++) r.push(Math.cos(k * rad(theta)), Math.sin(k * rad(theta)))
  return r
}

/** Smooth curve of a joint angle over the crank circle, one value per degree. */
export function strokeCurve(theta: number[], y: number[]): number[] {
  const c = leastSquares(theta.map(basis), y)
  return Array.from({ length: 360 }, (_, a) => basis(a).reduce((s, v, i) => s + v * c[i], 0))
}

function fitCircle(p: Point[]) {
  // x² + y² = 2ax + 2by + c. Centred first, so the system stays well conditioned.
  const mx = median(p.map((q) => q.x))
  const my = median(p.map((q) => q.y))
  const [a, b, c] = leastSquares(p.map((q) => [2 * (q.x - mx), 2 * (q.y - my), 1]), p.map((q) => (q.x - mx) ** 2 + (q.y - my) ** 2))
  return { x: a + mx, y: b + my, r: Math.sqrt(c + a * a + b * b) }
}

function unwrap(theta: number[]): number[] {
  let turn = 0
  return theta.map((v, i) => {
    if (i) {
      const d = v - theta[i - 1]
      if (d < -180) turn += 360
      else if (d > 180) turn -= 360
    }
    return v + turn
  })
}

/** Small seeded generator, so the same video always gives the same range. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

/** Statistic of the fitted curve, with a 95 % range from resampling whole strokes. */
function measure(phase: number[], y: number[], stat: (curve: number[]) => number): Measured {
  const groups = new Map<number, number[]>()
  phase.forEach((p, i) => {
    const k = Math.floor((p - phase[0]) / 360)
    groups.set(k, [...(groups.get(k) ?? []), i])
  })
  const strokes = [...groups.values()]
  const value = stat(strokeCurve(phase, y))
  const next = random(7)
  const draws = Array.from({ length: 100 }, () => {
    const idx = strokes.flatMap(() => strokes[Math.floor(next() * strokes.length)])
    return stat(strokeCurve(idx.map((i) => phase[i]), idx.map((i) => y[i])))
  }).filter(Number.isFinite).sort((a, b) => a - b)
  return { value, low: quantile(draws, 0.025), high: quantile(draws, 0.975) }
}

const min = (c: number[]) => Math.min(...c)
const max = (c: number[]) => Math.max(...c)
const mean = (c: number[]) => c.reduce((s, v) => s + v, 0) / c.length

export interface SideResult {
  kneeFlexionMin: Measured
  kneeFlexionMax: Measured
  hipAngleMin: Measured
  trunkAngle: Measured
  shoulderAngle: Measured
  elbowFlexion: Measured
  /** Total ankle movement over the stroke. */
  ankleRange: Measured
  /** mm, knee ahead of the pedal spindle at 3 o'clock. */
  kneeOverSpindle: Measured
  cadence: number
  strokes: number
  usable: number
  legSwaps: number
  side: 'left' | 'right'
}

export type VideoProblem = 'noRider' | 'notPedalling' | 'tooShort' | 'notSquare'

export function analyseSide(frames: Frame[], crankLength: number): SideResult | { problem: VideoProblem } {
  if (frames.length < 30) return { problem: 'noRider' }
  const visible = (s: 0 | 1) => mean(frames.map((f) => mean(NAMES.map((n) => f.points[LM[n] + s].visibility))))
  const side: 0 | 1 = visible(0) >= visible(1) ? 0 : 1
  const lean = median(frames.map((f) => f.points[LM.shoulder + side].x - f.points[LM.hip + side].x))
  const flip = lean >= 0 ? 1 : -1
  const gap = median(frames.map(({ points: p }) => Math.abs(p[LM.shoulder].x - p[LM.shoulder + 1].x) / (dist(p[LM.shoulder + side], p[LM.hip + side]) || 1)))
  if (gap > MAX_SHOULDER_GAP) return { problem: 'notSquare' }
  const near = frames.map((f) => sideOf(f, side, flip))
  const far = frames.map((f) => sideOf(f, side ? 0 : 1, flip))
  const legSwaps = untangleLegs(near, far)

  const good = near.map((s, i) => ({ s, t: frames[i].t })).filter(({ s }) => NAMES.every((n) => s[n].visibility >= MIN_VISIBILITY))
  const usable = good.length / frames.length
  if (good.length < 30) return { problem: 'noRider' }

  const ball = good.map(({ s }) => ({ x: s.heel.x + 0.7 * (s.toe.x - s.heel.x), y: s.heel.y + 0.7 * (s.toe.y - s.heel.y) }))
  const circle = fitCircle(ball)
  const shank = median(good.map(({ s }) => dist(s.knee, s.ankle)))
  // Real cranks are 0.35 to 0.5 of the shank; far outside that the foot is not going round.
  if (!(circle.r > 0.2 * shank && circle.r < 0.8 * shank)) return { problem: 'notPedalling' }
  const phase = unwrap(ball.map((b) => (deg(Math.atan2(b.x - circle.x, b.y - circle.y)) + 360) % 360))
  const turns = (phase.at(-1)! - phase[0]) / 360
  const minutes = (good.at(-1)!.t - good[0].t) / 60
  if (turns < 1) return { problem: 'notPedalling' }
  if (turns < 5) return { problem: 'tooShort' }

  const m = (f: (s: Side, i: number) => number, stat: (c: number[]) => number) => measure(phase, good.map(({ s }, i) => f(s, i)), stat)
  const flexion = (s: Side) => 180 - angleAt(s.hip, s.knee, s.ankle)
  const mmPerPixel = crankLength / circle.r
  return {
    kneeFlexionMin: m(flexion, min),
    kneeFlexionMax: m(flexion, max),
    hipAngleMin: m((s) => angleAt(s.shoulder, s.hip, s.knee), min),
    trunkAngle: m((s) => deg(Math.atan2(s.shoulder.y - s.hip.y, s.shoulder.x - s.hip.x)), mean),
    shoulderAngle: m((s) => angleAt(s.hip, s.shoulder, s.elbow), mean),
    elbowFlexion: m((s) => 180 - angleAt(s.shoulder, s.elbow, s.wrist), mean),
    ankleRange: m((s) => angleAt(s.knee, s.ankle, s.toe), (c) => max(c) - min(c)),
    kneeOverSpindle: m((s, i) => (s.knee.x - ball[i].x) * mmPerPixel, (c) => c[90]),
    cadence: turns / minutes,
    strokes: Math.floor(turns),
    usable, legSwaps,
    side: side ? 'right' : 'left',
  }
}

export interface FrontalResult {
  /** Sideways travel of each knee over the stroke, mm. */
  kneeTravel: { left: Measured; right: Measured }
  /** Mean knee position inside (-) or outside (+) the hip-ankle line, mm. */
  kneeOffset: { left: number; right: number }
  /** Side-to-side tilt of the pelvis and shoulders over the stroke, degrees. */
  pelvicTilt: Measured
  shoulderTilt: Measured
  cadence: number
  strokes: number
  usable: number
}

/** Front or rear view. `bodyHeight` in mm sets the scale through the shank (0.246 of height). */
export function analyseFrontal(frames: Frame[], bodyHeight: number): FrontalResult | { problem: VideoProblem } {
  const need: JointName[] = ['shoulder', 'hip', 'knee', 'ankle']
  const good = frames.filter((f) => need.every((n) => Math.min(f.points[LM[n]].visibility, f.points[LM[n] + 1].visibility) >= MIN_VISIBILITY))
  const usable = frames.length ? good.length / frames.length : 0
  if (good.length < 30) return { problem: 'noRider' }
  const at = (f: Frame, n: JointName, side: 0 | 1) => f.points[LM[n] + side]

  // Knee height difference swings like cos(crank angle); with its slope it gives the phase.
  const diff = good.map((f) => at(f, 'knee', 1).y - at(f, 'knee', 0).y)
  const centre = mean(diff)
  const s = diff.map((v) => v - centre)
  const slope = s.map((_, i) => {
    const a = Math.max(0, i - 2)
    const b = Math.min(s.length - 1, i + 2)
    return (s[b] - s[a]) / (good[b].t - good[a].t || 1)
  })
  const rms = (v: number[]) => Math.sqrt(mean(v.map((q) => q * q)))
  const omega = rms(slope) / (rms(s) || 1e-9)
  const phase = unwrap(s.map((v, i) => (deg(Math.atan2(-slope[i] / omega, v)) + 360) % 360))
  const turns = (phase.at(-1)! - phase[0]) / 360
  const minutes = (good.at(-1)!.t - good[0].t) / 60
  // The feet foreshorten little in this view; the longest visible shank is the one seen square-on.
  const shanks = good.flatMap((f) => ([0, 1] as const).map((q) => dist(at(f, 'knee', q), at(f, 'ankle', q)))).sort((a, b) => a - b)
  const mm = (0.246 * bodyHeight) / quantile(shanks, 0.95)
  if (turns < 1 || rms(s) * mm < 20) return { problem: 'notPedalling' }
  if (turns < 5) return { problem: 'tooShort' }

  const outward = (f: Frame, side: 0 | 1) => {
    const h = at(f, 'hip', side)
    const k = at(f, 'knee', side)
    const a = at(f, 'ankle', side)
    const line = h.x + ((a.x - h.x) * (k.y - h.y)) / (a.y - h.y || 1)
    return (k.x - line) * Math.sign(h.x - at(f, 'hip', side ? 0 : 1).x) * mm
  }
  const tilt = (f: Frame, n: 'hip' | 'shoulder') => {
    const a = at(f, n, 0)
    const b = at(f, n, 1)
    return deg(Math.atan2(a.y - b.y, Math.abs(a.x - b.x)))
  }
  const swing = (c: number[]) => max(c) - min(c)
  const m = (f: (q: Frame) => number) => measure(phase, good.map(f), swing)
  return {
    kneeTravel: { left: m((f) => at(f, 'knee', 0).x * mm), right: m((f) => at(f, 'knee', 1).x * mm) },
    kneeOffset: { left: median(good.map((f) => outward(f, 0))), right: median(good.map((f) => outward(f, 1))) },
    pelvicTilt: m((f) => tilt(f, 'hip')),
    shoulderTilt: m((f) => tilt(f, 'shoulder')),
    cadence: Math.abs(turns) / minutes,
    strokes: Math.floor(Math.abs(turns)),
    usable,
  }
}
