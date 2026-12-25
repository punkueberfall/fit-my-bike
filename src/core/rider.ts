import { angleAt, deg, joint, polar, rad, type Point } from './math.ts'

export interface Body {
  height: number
  inseam: number
  /** Optional: tip of the shoulder to the wrist, arm hanging. */
  arm?: number
  /** Optional: seat to the notch above the breastbone, sitting upright. */
  torso?: number
}

export interface Segments {
  thigh: number
  shank: number
  /** Hip joint to shoulder joint. */
  trunk: number
  upperArm: number
  /** Elbow to the middle of the palm. */
  forearm: number
  /** Ball of the foot to the ankle, along the sole and above it. */
  footBack: number
  footUp: number
  /** Hip joint above the saddle surface. */
  hipUp: number
}

// Segment lengths as a share of body height: Winter, Biomechanics and Motor Control of Human
// Movement (after Drillis & Contini).
const W = { thigh: 0.245, shank: 0.246, trunk: 0.288, upperArm: 0.186, forearm: 0.146, hand: 0.108, ankle: 0.039, foot: 0.152 }
/** Hip joint height above the floor minus inseam, as a share of height (0.530 - 0.470). */
const HIP_ABOVE_CROTCH = 0.06
const SOLE_AND_PEDAL = 15
/**
 * Hip joint above the saddle, as a share of height. This is the model's one calibrated constant:
 * chosen so that an average rider at 0.883 x inseam shows about 35 degrees of knee flexion.
 */
export const HIP_ABOVE_SADDLE = 0.032

export function segments(b: Body): Segments {
  const h = b.height
  const leg = b.inseam + HIP_ABOVE_CROTCH * h - W.ankle * h
  const armScale = b.arm ? b.arm / ((W.upperArm + W.forearm) * h) : 1
  return {
    thigh: (leg * W.thigh) / (W.thigh + W.shank),
    shank: (leg * W.shank) / (W.thigh + W.shank),
    // Seat-to-notch runs from the sit bones; the hip joint sits higher and the shoulder joint a little lower.
    trunk: b.torso ? b.torso - 0.055 * h : W.trunk * h,
    upperArm: W.upperArm * h * armScale,
    forearm: (W.forearm + W.hand * 0.5) * h * armScale,
    footBack: 0.45 * W.foot * h,
    footUp: W.ankle * h + SOLE_AND_PEDAL,
    hipUp: HIP_ABOVE_SADDLE * h,
  }
}

/** Crank angle: 0 = top, 90 = forward, 180 = bottom. */
export const pedalAt = (crank: number, theta: number): Point => polar({ x: 0, y: 0 }, crank, 90 - theta)

/** Heel-up tilt of the foot over the stroke: flattest in the power phase, steepest on the way up. */
const footPitch = (theta: number) => 20 - 8 * Math.sin(rad(theta))

export function leg(seg: Segments, hip: Point, crank: number, theta: number) {
  const pedal = pedalAt(crank, theta)
  const p = rad(footPitch(theta))
  const ankle: Point = {
    x: pedal.x - seg.footBack * Math.cos(p) + seg.footUp * Math.sin(p),
    y: pedal.y + seg.footBack * Math.sin(p) + seg.footUp * Math.cos(p),
  }
  const knee = joint(hip, ankle, seg.thigh, seg.shank, 1)
  return { pedal, ankle, knee: knee.point, reachable: knee.reachable, kneeFlexion: 180 - angleAt(hip, knee.point, ankle) }
}

export const hipPoint = (seg: Segments, seat: Point): Point => ({ x: seat.x, y: seat.y + seg.hipUp })

/** Upper body between a fixed hip and fixed hands. On aero bars the elbow rests on the pad. */
export function upperBody(seg: Segments, hip: Point, hand: Point, elbowFlexion: number, aero: boolean) {
  const arm = aero
    ? seg.upperArm
    : Math.sqrt(seg.upperArm ** 2 + seg.forearm ** 2 + 2 * seg.upperArm * seg.forearm * Math.cos(rad(elbowFlexion)))
  const s = joint(hip, hand, seg.trunk, arm, 1)
  const shoulder = s.point
  const elbow = aero ? hand : joint(shoulder, hand, seg.upperArm, seg.forearm, -1).point
  return {
    shoulder, elbow, hand, reachable: s.reachable,
    trunkAngle: deg(Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x)),
    shoulderAngle: angleAt(hip, shoulder, elbow),
  }
}

/** Inverse of `upperBody`: where the hands must be for a wanted trunk and shoulder angle. */
export function handFor(seg: Segments, hip: Point, trunkAngle: number, shoulderAngle: number, elbowFlexion: number, aero: boolean): Point {
  const shoulder = polar(hip, seg.trunk, trunkAngle)
  const armDir = trunkAngle + 180 + shoulderAngle
  const elbow = polar(shoulder, seg.upperArm, armDir)
  return aero ? elbow : polar(elbow, seg.forearm, armDir + elbowFlexion)
}

/** Joint angles over one full pedal stroke. */
export function stroke(seg: Segments, hip: Point, shoulder: Point, crank: number) {
  const legs = Array.from({ length: 360 }, (_, theta) => leg(seg, hip, crank, theta))
  const flex = legs.map((l) => l.kneeFlexion)
  return {
    kneeFlexionMin: Math.min(...flex),
    kneeFlexionMax: Math.max(...flex),
    hipAngleMin: Math.min(...legs.map((l) => angleAt(shoulder, hip, l.knee))),
    /** Knee ahead (+) or behind (-) the pedal spindle with the crank level. */
    kneeOverSpindle: legs[90].knee.x - legs[90].pedal.x,
    reachable: legs.every((l) => l.reachable),
  }
}
