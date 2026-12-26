import { describe, expect, it } from 'vitest'
import { derive, EMPTY, EXAMPLE_FRAME, type State } from './state.ts'

describe('derive', () => {
  it('requires valid height, inseam, and plausible inseam/height ratio (0.4..0.55) for ready=true', () => {
    expect(derive(EMPTY).ready).toBe(false)
    expect(derive({ ...EMPTY, rider: { ...EMPTY.rider, height: 1780, inseam: 830 } }).ready).toBe(true)
    // Ratio too low (0.35) or too high (0.58)
    expect(derive({ ...EMPTY, rider: { ...EMPTY.rider, height: 1800, inseam: 630 } }).ready).toBe(false)
    expect(derive({ ...EMPTY, rider: { ...EMPTY.rider, height: 1700, inseam: 990 } }).ready).toBe(false)
    // Out-of-range height/inseam
    expect(derive({ ...EMPTY, rider: { ...EMPTY.rider, height: 1300, inseam: 620 } }).ready).toBe(false)
  })

  it('tracks known flags differently for road/gravel vs triathlon', () => {
    const roadPartial: State = {
      ...EMPTY,
      rider: { ...EMPTY.rider, discipline: 'road', height: 1780, inseam: 830 },
      frame: EXAMPLE_FRAME,
      setup: { saddleHeight: 735, stem: 100, spacers: 15 },
    }
    expect(derive(roadPartial).known).toEqual({ saddle: true, setback: false, cockpit: true })

    const triState: State = {
      ...EMPTY,
      rider: { ...EMPTY.rider, discipline: 'tri', height: 1780, inseam: 830 },
      frame: EXAMPLE_FRAME,
      setup: { saddleSetback: -20, padStack: 620, padReach: 455 },
    }
    expect(derive(triState).known).toEqual({ saddle: false, setback: true, cockpit: true })

    const triMissingPadReach: State = { ...triState, setup: { padStack: 620 } }
    expect(derive(triMissingPadReach).known.cockpit).toBe(false)
  })

  it('propagates optional torso length and redFlag status into the fit result', () => {
    const withTorso: State = {
      ...EMPTY,
      rider: { ...EMPTY.rider, height: 1780, inseam: 830, torso: 620, redFlag: true },
      frame: EXAMPLE_FRAME,
    }
    const d = derive(withTorso)
    expect(d.rider.body.torso).toBe(620)
    expect(d.rider.redFlag).toBe(true)
    expect(d.result.advice.length).toBeGreaterThan(0)
  })
})
