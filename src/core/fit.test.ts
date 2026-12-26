import { describe, expect, it } from 'vitest'
import type { SideResult } from './videoTypes.ts'
import type { FrameSize } from './bike.ts'
import { fit, frontalAdvice, kneeRange, kneeToSaddle, position, rankSizes, saddleHeightStart, startSetup, trunkRange, type Advice, type Rider } from './fit.ts'
import { segments } from './rider.ts'
import sources from './sources.json'

// Three neighbouring sizes of a generic endurance frame.
const sizes: FrameSize[] = [
  { label: 'S', stack: 545, reach: 372, headAngle: 72, seatAngle: 74, headTube: 130 },
  { label: 'M', stack: 570, reach: 380, headAngle: 73, seatAngle: 73.5, headTube: 150 },
  { label: 'L', stack: 595, reach: 390, headAngle: 73.3, seatAngle: 73, headTube: 175 },
  { label: 'XL', stack: 625, reach: 402, headAngle: 73.5, seatAngle: 72.8, headTube: 205 },
]
const M = sizes[1]
const rider: Rider = { discipline: 'road', goal: 'comfort', body: { height: 1740, inseam: 820 }, shoulderWidth: 410, hamstrings: 'normal', hips: 'free', pains: [], redFlag: false }
const all = { saddle: true, setback: true, cockpit: true }
const none = { saddle: false, setback: false, cockpit: false }
const m = (value: number) => ({ value, low: value - 1, high: value + 1 })
const video = (knee: number): SideResult => ({ kneeFlexionMin: m(knee), kneeFlexionMax: m(110), hipAngleMin: m(60), trunkAngle: m(48), shoulderAngle: m(80), elbowFlexion: m(20), ankleRange: m(20), kneeOverSpindle: m(0), cadence: 88, strokes: 20, usable: 1, legSwaps: 0, side: 'right' })
const find = (a: Advice[], id: string) => a.find((x) => x.id === id)!

describe('saddle height', () => {
  it('starts between the two formulas', () => {
    const e = saddleHeightStart(820, 170)
    expect(e.start).toBeCloseTo((0.883 * 820 + 1.095 * 820 - 170) / 2)
  })
  it('gives a starting value, not a correction, when the height is unknown', () => {
    expect(find(fit(rider, M, startSetup(rider, M), none).advice, 'saddleHeight').status).toBe('info')
  })
  it('leaves a saddle in range alone and corrects one that is far off', () => {
    const s = startSetup(rider, M)
    expect(find(fit(rider, M, s, all).advice, 'saddleHeight').status).toBe('keep')
    const low = fit(rider, M, { ...s, saddleHeight: 690 }, all)
    expect(find(low.advice, 'saddleHeight').status).toBe('change')
    expect(low.recommended.saddleHeight).toBeGreaterThan(690)
  })
  it('trusts "too high" on video but wants a second sign for "too low"', () => {
    const s = startSetup(rider, M)
    const high = fit(rider, M, s, all, video(24))
    expect(high.recommended.saddleHeight).toBeLessThan(s.saddleHeight)
    expect(find(fit(rider, M, s, all, video(51)).advice, 'saddleHeight').status).toBe('check')
    expect(fit(rider, M, s, all, video(51)).recommended.saddleHeight).toBe(s.saddleHeight)
    const hurting = fit({ ...rider, pains: ['kneeFront'] }, M, s, all, video(51))
    expect(hurting.recommended.saddleHeight).toBeGreaterThan(s.saddleHeight)
  })
  it('uses intensity-based dynamic knee ranges (33-43 comfort vs 30-40 performance)', () => {
    expect(kneeRange({ goal: 'comfort' })).toEqual([33, 43])
    expect(kneeRange({ goal: 'performance' })).toEqual([30, 40])
    const s = startSetup(rider, M)
    // 31° is inside performance (30-40) but too straight for comfort (33-43)
    expect(find(fit({ ...rider, goal: 'performance' }, M, s, all, video(31)).advice, 'saddleHeight').status).toBe('keep')
    expect(find(fit({ ...rider, goal: 'comfort' }, M, s, all, video(31)).advice, 'saddleHeight').status).toBe('change')
  })
  it('propagates optional torso length into trunk position', () => {
    const s = startSetup(rider, M)
    const shortTorso = position({ ...rider, body: { ...rider.body, torso: 520 } }, M, s)
    const longTorso = position({ ...rider, body: { ...rider.body, torso: 650 } }, M, s)
    expect(longTorso.trunk).not.toBeCloseTo(shortTorso.trunk, 1)
  })
  it('converts degrees to millimetres like the literature (1.9 to 2.6 mm per degree)', () => {
    const seg = segments({ height: 1740, inseam: 820 })
    expect(kneeToSaddle(seg, 31, 30)).toBeGreaterThan(1.6)
    expect(kneeToSaddle(seg, 41, 40)).toBeLessThan(2.8)
  })
})

describe('cockpit', () => {
  it('moves an upright performance rider into range with a small change', () => {
    const r: Rider = { ...rider, goal: 'performance' }
    const s = { ...startSetup(r, M), stem: 80, spacers: 30, stemAngle: 6 }
    const f = fit(r, M, s, all)
    const range = trunkRange(r)
    expect(f.before.trunk).toBeGreaterThan(range.high + 3)
    expect(find(f.advice, 'cockpit').status).toBe('change')
    expect(f.after.trunk).toBeLessThanOrEqual(range.high + 3.5)
  })
  it('says so when no stem can rescue the frame', () => {
    const tall: Rider = { ...rider, body: { height: 1950, inseam: 930 } }
    expect(find(fit(tall, sizes[0], startSetup(tall, sizes[0]), all).advice, 'frame')).toBeDefined()
  })
  it('puts aero pads where the trunk angle ends up in range', () => {
    const tri: Rider = { ...rider, discipline: 'tri' }
    const f = fit(tri, M, startSetup(tri, M), none)
    const range = trunkRange(tri)
    // Pads are given in whole millimetres, which costs a fraction of a degree.
    expect(f.after.trunk).toBeGreaterThan(range.low - 0.5)
    expect(f.after.trunk).toBeLessThan(range.high + 0.5)
    // Fitters report 100 to 200 mm for age groupers; level pads would be a road position.
    expect(f.after.drop).toBeGreaterThan(40)
  })
  it('finds a triathlon frame for an average rider', () => {
    // Canyon Speedmax CFR 2026
    const speedmax: FrameSize[] = [
      { label: 'S', stack: 470, reach: 419, headAngle: 73, seatAngle: 81 }, { label: 'M', stack: 481, reach: 440, headAngle: 73, seatAngle: 81 },
      { label: 'L', stack: 511, reach: 463, headAngle: 73, seatAngle: 81 }, { label: 'XL', stack: 542, reach: 486, headAngle: 73, seatAngle: 81 },
    ]
    for (const goal of ['comfort', 'performance'] as const) {
      const best = rankSizes({ ...rider, discipline: 'tri', goal, body: { height: 1780, inseam: 840 } }, speedmax)[0]
      expect(best.fits).toBe(true)
      expect(best.size.label).not.toBe('XL')
    }
  })
})

it('picks bigger frames for taller riders', () => {
  for (const goal of ['comfort', 'performance'] as const) {
    const pick = (height: number, inseam: number) => sizes.indexOf(rankSizes({ ...rider, goal, body: { height, inseam } }, sizes)[0].size)
    const order = [pick(1680, 790), pick(1740, 820), pick(1820, 860), pick(1950, 930)]
    expect(order).toEqual([...order].sort())
    if (goal === 'comfort') expect(order).toEqual([0, 1, 2, 3])
    else expect(order[3]).toBeGreaterThan(1)
  }
})

it('never judges knee travel against an invented limit', () => {
  const base = { kneeOffset: { left: 0, right: 0 }, pelvicTilt: m(3), shoulderTilt: m(1), cadence: 88, strokes: 20, usable: 1 }
  expect(frontalAdvice({ ...base, kneeTravel: { left: m(60), right: m(60.5) } }, 'front').status).toBe('info')
  expect(frontalAdvice({ ...base, kneeTravel: { left: m(20), right: m(40) } }, 'front').status).toBe('check')
})

it('backs every piece of advice with a listed source and both languages', () => {
  const pains: Rider['pains'] = ['kneeFront', 'kneeBack', 'kneeOutside', 'lowBack', 'neck', 'hands', 'saddle', 'feet']
  for (const discipline of ['road', 'gravel', 'tri'] as const) for (const goal of ['comfort', 'performance'] as const)
    for (const p of [[], pains]) for (const known of [all, none]) for (const v of [undefined, video(24), video(35), video(48)]) {
      const r: Rider = { ...rider, discipline, goal, pains: p }
      const s = startSetup(r, M)
      const res = fit(r, M, s, known, v)
      expect(position(r, M, res.recommended).reachable).toBe(true)
      for (const a of res.advice) {
        expect(a.sources.length, a.id).toBeGreaterThan(0)
        for (const k of a.sources) expect(Object.keys(sources), a.id).toContain(k)
        for (const text of [a.title, a.target, a.why, a.reason]) expect(text.de.trim() && text.en.trim(), a.id).toBeTruthy()
        expect(JSON.stringify(a)).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
})
