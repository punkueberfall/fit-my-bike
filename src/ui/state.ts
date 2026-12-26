import type { Bike, FrameSize, Setup } from '../core/bike.ts'
import { fit, startSetup, type Rider } from '../core/fit.ts'
import type { FrontalResult, SideResult } from '../core/videoTypes.ts'
import { safeGet, safeSet } from './storage.ts'

export type RiderForm = Omit<Rider, 'body'> & { height?: number; inseam?: number; arm?: number; torso?: number }

export interface VideoSnapshot<T> {
  result: T
  savedAt: string
  setup: Partial<Setup>
}

export interface State {
  rider: RiderForm
  frame: FrameSize | null
  /** Set when the frame comes from the database or an import with several sizes. */
  bike: Pick<Bike, 'brand' | 'model' | 'sizes'> & { year?: number; source?: string; note?: string } | null
  setup: Partial<Setup>
  video: { side?: SideResult; front?: FrontalResult; rear?: FrontalResult }
  /** Optional saved baseline clips for before/after comparison. */
  baseline?: {
    side?: VideoSnapshot<SideResult>
    front?: VideoSnapshot<FrontalResult>
    rear?: VideoSnapshot<FrontalResult>
  }
}

/** Slow work passes a function, so it merges into the state at the end and not the one it started with. */
export type SetState = (p: Partial<State> | ((now: State) => Partial<State>)) => void

export const EMPTY: State = {
  rider: { discipline: 'road', goal: 'comfort', hamstrings: 'normal', hips: 'free', pains: [], redFlag: false },
  frame: null, bike: null, setup: {}, video: {}, baseline: {},
}

const KEY = 'fitmybike.v1'
export function load(): State {
  try {
    const raw = safeGet(KEY)
    const saved = JSON.parse(raw ?? 'null')
    return saved
      ? { ...EMPTY, ...saved, rider: { ...EMPTY.rider, ...saved.rider }, video: saved.video ?? {}, baseline: saved.baseline ?? {} }
      : EMPTY
  } catch {
    return EMPTY
  }
}
export const save = (s: State) => { safeSet(KEY, JSON.stringify(s)) }

/** Shown until the rider picks a bike, so the drawing is never empty. */
export const EXAMPLE_FRAME: FrameSize = { label: 'M', stack: 565, reach: 382, headAngle: 72.8, seatAngle: 73.7, headTube: 145, seatTube: 500, chainstay: 415, bbDrop: 72, wheelbase: 995 }

export const HEIGHT = [1400, 2150] as const
export const INSEAM = [600, 1050] as const
const inside = (v: number | undefined, [lo, hi]: readonly [number, number]): v is number => v !== undefined && v >= lo && v <= hi

/** Everything the screens show, calculated from the form in one place. */
export function derive(s: State) {
  const { height, inseam, arm, torso, ...rest } = s.rider
  const ready = inside(height, HEIGHT) && inside(inseam, INSEAM) && inseam / height > 0.4 && inseam / height < 0.55
  const rider: Rider = { ...rest, body: ready ? { height, inseam, arm, torso } : { height: 1750, inseam: 825 } }
  const frame = s.frame ?? EXAMPLE_FRAME
  const start = startSetup(rider, frame)
  const entered = Object.fromEntries(Object.entries(s.setup).filter(([, v]) => v !== undefined))
  const setup: Setup = { ...start, ...entered }
  const tri = rider.discipline === 'tri'
  const known = {
    saddle: s.setup.saddleHeight !== undefined,
    setback: s.setup.saddleSetback !== undefined,
    cockpit: tri ? s.setup.padStack !== undefined && s.setup.padReach !== undefined : s.setup.stem !== undefined && s.setup.spacers !== undefined,
  }
  return { ready, rider, frame, setup, known, result: fit(rider, frame, setup, known, s.video.side) }
}
export type Derived = ReturnType<typeof derive>
