import { describe, expect, it } from 'vitest'
import { bikePoints, setbackFor, saddleSeat, type FrameSize, type Setup } from './bike.ts'
import { angleAt, dist, joint } from './math.ts'
import { handFor, hipPoint, leg, segments, stroke, upperBody } from './rider.ts'

const frame: FrameSize = { label: 'M', stack: 560, reach: 385, headAngle: 73, seatAngle: 73.5, headTube: 145, chainstay: 410, bbDrop: 70, wheelbase: 985 }
const setup: Setup = { saddleHeight: 728, saddleSetback: setbackFor(728, 73.5), spacers: 10, stem: 100, stemAngle: -6, crank: 170, barWidth: 420, padStack: 640, padReach: 460 }
const body = { height: 1740, inseam: 820 }

describe('math', () => {
  it('measures a right angle and builds a 3-4-5 triangle', () => {
    expect(angleAt({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90)
    const j = joint({ x: 0, y: 0 }, { x: 5, y: 0 }, 3, 4, 1)
    expect(j.point.x).toBeCloseTo(1.8)
    expect(j.point.y).toBeCloseTo(2.4)
    expect(joint({ x: 0, y: 0 }, { x: 9, y: 0 }, 3, 4, 1).reachable).toBe(false)
  })
})

describe('bike', () => {
  const p = bikePoints(frame, setup, 'road')
  it('places the chart points', () => {
    expect(p.headTop).toEqual({ x: 385, y: 560 })
    expect(dist(p.bb, p.rearAxle)).toBeCloseTo(410)
    expect(p.frontAxle.x - p.rearAxle.x).toBeCloseTo(985)
    expect(dist(p.headTop, p.headBottom)).toBeCloseTo(145)
    expect(p.headBottom.x).toBeGreaterThan(p.headTop.x)
    expect(dist(p.stemBase, p.barClamp)).toBeCloseTo(100)
  })
  it('keeps saddle height as the distance to the bottom bracket', () => {
    expect(dist(p.bb, p.seat)).toBeCloseTo(728)
    expect(angleAt({ x: -1, y: 0 }, p.bb, p.seat)).toBeCloseTo(73.5)
  })
})

describe('rider', () => {
  const seg = segments(body)
  const hip = hipPoint(seg, saddleSeat(setup))
  it('keeps segment lengths and bends the knee forward', () => {
    const l = leg(seg, hip, 170, 90)
    expect(dist(hip, l.knee)).toBeCloseTo(seg.thigh)
    expect(dist(l.knee, l.ankle)).toBeCloseTo(seg.shank)
    expect(l.knee.x).toBeGreaterThan(hip.x)
  })
  it('is calibrated to about 35 degrees at 0.883 x inseam', () => {
    for (const b of [{ height: 1600, inseam: 750 }, { height: 1740, inseam: 820 }, { height: 1900, inseam: 895 }]) {
      const sg = segments(b)
      const h = b.inseam * 0.883
      const hp = hipPoint(sg, saddleSeat({ saddleHeight: h, saddleSetback: setbackFor(h, 73.5) }))
      const s = stroke(sg, hp, { x: 0, y: 9999 }, b.inseam * 0.207)
      console.log(b.height, s.kneeFlexionMin.toFixed(1), s.kneeFlexionMax.toFixed(1), s.kneeOverSpindle.toFixed(0))
      expect(s.kneeFlexionMin).toBeGreaterThan(32)
      expect(s.kneeFlexionMin).toBeLessThan(38)
    }
  })
  it('raising the saddle opens the knee', () => {
    const at = (h: number) => stroke(seg, hipPoint(seg, saddleSeat({ ...setup, saddleHeight: h })), hip, 170).kneeFlexionMin
    expect(at(740)).toBeLessThan(at(720))
  })
  it('hand position and trunk angle are inverse to each other', () => {
    for (const aero of [false, true]) {
      const hand = handFor(seg, hip, aero ? 18 : 42, aero ? 80 : 85, 20, aero)
      const u = upperBody(seg, hip, hand, 20, aero)
      expect(u.trunkAngle).toBeCloseTo(aero ? 18 : 42, 3)
      expect(u.shoulderAngle).toBeCloseTo(aero ? 80 : 85, 3)
    }
  })
  it('gives a plausible position on a real size M road bike', () => {
    const p = bikePoints(frame, setup, 'road')
    const u = upperBody(seg, hip, p.hoods, 20, false)
    console.log('trunk', u.trunkAngle.toFixed(1), 'shoulder', u.shoulderAngle.toFixed(1), 'hip', stroke(seg, hip, u.shoulder, 170).hipAngleMin.toFixed(1), 'hoods', p.hoods)
    expect(u.trunkAngle).toBeGreaterThan(30)
    expect(u.trunkAngle).toBeLessThan(55)
  })
})
