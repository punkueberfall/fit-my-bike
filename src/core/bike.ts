import { polar, rad, type Point } from './math.ts'

export type Discipline = 'road' | 'gravel' | 'tri'

/** One size of a frame as printed in a geometry chart. mm and degrees. */
export interface FrameSize {
  label: string
  stack: number
  reach: number
  headAngle: number
  seatAngle: number
  headTube?: number
  seatTube?: number
  topTube?: number
  chainstay?: number
  bbDrop?: number
  wheelbase?: number
  forkLength?: number
  forkRake?: number
  stem?: number
  barWidth?: number
  crank?: number
}

export interface Bike {
  brand: string
  model: string
  year: number
  type: Discipline
  source: string
  retrieved: string
  /** Shown next to the source, e.g. when the values come from an image and not from a page. */
  note?: string
  sizes: FrameSize[]
}

/** Everything on the bike a rider can change. mm and degrees. */
export interface Setup {
  /** Bottom bracket centre to the middle of the saddle top. */
  saddleHeight: number
  /** Horizontal distance of the saddle nose behind the bottom bracket. Negative = in front. */
  saddleSetback: number
  spacers: number
  stem: number
  /** 0 = square to the steerer, negative = pointing down. */
  stemAngle: number
  crank: number
  barWidth: number
  /** Aero bars only: centre of the arm pads, measured from the bottom bracket. */
  padStack: number
  padReach: number
}

/** Average saddle: nose to the spot between the sit bones. */
export const SADDLE_NOSE_TO_SEAT = 150
/** Compact drop bar: clamp to the hollow of the brake hood where the hand rests. */
export const HOOD = { forward: 105, up: 15 }
const HEADSET_AND_HALF_STEM = 30
/** The elbow joint sits this far above the pad surface. */
export const ELBOW_ABOVE_PAD = 30
export const TYRE: Record<Discipline, number> = { road: 28, gravel: 42, tri: 28 }

const TYPICAL = {
  road: { chainstay: 412, bbDrop: 71, wheelbase: 990 },
  gravel: { chainstay: 430, bbDrop: 75, wheelbase: 1035 },
  tri: { chainstay: 410, bbDrop: 75, wheelbase: 995 },
}

/** Side view of the bike, origin at the bottom bracket, x forward, y up. */
export function bikePoints(f: FrameSize, s: Setup, type: Discipline) {
  const t = TYPICAL[type]
  const chainstay = f.chainstay ?? t.chainstay
  const bbDrop = f.bbDrop ?? t.bbDrop
  const headTop: Point = { x: f.reach, y: f.stack }
  const headDown = -f.headAngle
  const rearAxle: Point = { x: -Math.sqrt(chainstay ** 2 - bbDrop ** 2), y: bbDrop }
  const frontAxle: Point = { x: rearAxle.x + (f.wheelbase ?? t.wheelbase), y: bbDrop }
  const headBottom = polar(headTop, f.headTube ?? Math.max(80, (f.stack - 390) * 0.85), headDown)
  const stemBase = polar(headTop, -(s.spacers + HEADSET_AND_HALF_STEM), headDown)
  const barClamp = polar(stemBase, s.stem, 90 - f.headAngle + s.stemAngle)
  const seat = saddleSeat(s)
  return {
    bb: { x: 0, y: 0 } as Point,
    rearAxle, frontAxle, headTop, headBottom, stemBase, barClamp, seat,
    saddleNose: { x: seat.x + SADDLE_NOSE_TO_SEAT, y: seat.y } as Point,
    seatTubeTop: polar({ x: 0, y: 0 }, f.seatTube ?? f.stack * 0.9, 180 - f.seatAngle),
    hoods: { x: barClamp.x + HOOD.forward, y: barClamp.y + HOOD.up } as Point,
    pads: { x: s.padReach, y: s.padStack } as Point,
    wheelRadius: 311 + TYRE[type],
    /** Chart values the source did not give; the drawing uses a typical number instead. */
    assumed: (['chainstay', 'bbDrop', 'wheelbase', 'headTube', 'seatTube'] as const).filter((k) => f[k] === undefined),
  }
}

export type BikePoints = ReturnType<typeof bikePoints>

export function saddleSeat(s: Pick<Setup, 'saddleHeight' | 'saddleSetback'>): Point {
  const x = -(s.saddleSetback + SADDLE_NOSE_TO_SEAT)
  return { x, y: Math.sqrt(Math.max(0, s.saddleHeight ** 2 - x ** 2)) }
}

/** Where the hands (or elbows on aero pads) carry the upper body. */
export const handPoint = (p: BikePoints, type: Discipline): Point =>
  type === 'tri' ? { x: p.pads.x, y: p.pads.y + ELBOW_ABOVE_PAD } : p.hoods

/** Setback of the nose that puts the seat on the line of the given seat angle. */
export const setbackFor = (saddleHeight: number, seatAngle: number) =>
  saddleHeight * Math.cos(rad(seatAngle)) - SADDLE_NOSE_TO_SEAT
