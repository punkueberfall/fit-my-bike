import { describe, expect, it } from 'vitest'
import type { SideResult } from '../core/videoTypes.ts'
import { exportProfileJson, MAX_PROFILE_BYTES, parseProfileJson } from './profiles.ts'
import { EMPTY, EXAMPLE_FRAME, type State } from './state.ts'

const m = (value: number) => ({ value, low: value - 1, high: value + 1 })

const validSide: SideResult = {
  kneeFlexionMin: m(36),
  kneeFlexionMax: m(110),
  hipAngleMin: m(52),
  trunkAngle: m(44),
  shoulderAngle: m(84),
  elbowFlexion: m(18),
  ankleRange: m(16),
  kneeOverSpindle: m(5),
  cadence: 86,
  strokes: 22,
  usable: 0.94,
  legSwaps: 0,
  side: 'right',
}

const validState: State = {
  ...EMPTY,
  rider: { ...EMPTY.rider, height: 1780, inseam: 840, torso: 590, pains: ['kneeFront'] },
  frame: EXAMPLE_FRAME,
  bike: { brand: 'Canyon', model: 'Endurace', year: 2025, source: 'https://www.canyon.com/', sizes: [EXAMPLE_FRAME] },
  setup: { saddleHeight: 740, stem: 100, spacers: 15 },
  video: { side: validSide },
  baseline: { side: { result: validSide, savedAt: '2026-01-01T10:00:00Z', setup: { saddleHeight: 730 } } },
}

describe('profiles JSON export/import', () => {
  it('round-trips a valid profile with video and baseline cleanly', () => {
    const json = exportProfileJson(validState, 'Canyon Endurace M')
    const res = parseProfileJson(json)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.name).toBe('Canyon Endurace M')
    expect(res.state.rider.torso).toBe(590)
    expect(res.state.rider.pains).toEqual(['kneeFront'])
    expect(res.state.frame?.stack).toBe(EXAMPLE_FRAME.stack)
    expect(res.state.video.side?.kneeFlexionMin.value).toBe(36)
    expect(res.state.baseline?.side?.setup.saddleHeight).toBe(730)
  })

  it('rejects corrupt JSON, oversized files, wrong versions, and impossible geometry or body bounds', () => {
    expect(parseProfileJson('{not-json')).toEqual({ ok: false, reason: 'json' })
    expect(parseProfileJson('x'.repeat(MAX_PROFILE_BYTES + 1))).toEqual({ ok: false, reason: 'tooLarge' })
    expect(parseProfileJson(JSON.stringify({ version: 99, state: validState }))).toEqual({ ok: false, reason: 'version' })
    const badHeight = { ...validState, rider: { ...validState.rider, height: 9999 } }
    expect(parseProfileJson(exportProfileJson(badHeight))).toEqual({ ok: false, reason: 'invalid' })
    const badFrame = { ...validState, frame: { ...EXAMPLE_FRAME, stack: 9999 } }
    expect(parseProfileJson(exportProfileJson(badFrame))).toEqual({ ok: false, reason: 'invalid' })
  })

  it('rejects adversarial URLs, unknown pains, out-of-bounds setup, and malformed video/baseline shapes', () => {
    const xssBike = { ...validState, bike: { ...validState.bike!, source: 'javascript:alert(1)' } }
    expect(parseProfileJson(exportProfileJson(xssBike))).toEqual({ ok: false, reason: 'invalid' })

    const badPain = { ...validState, rider: { ...validState.rider, pains: ['unknownPain' as never] } }
    expect(parseProfileJson(exportProfileJson(badPain))).toEqual({ ok: false, reason: 'invalid' })

    const badSetup = { ...validState, setup: { saddleHeight: 2000 } }
    expect(parseProfileJson(exportProfileJson(badSetup))).toEqual({ ok: false, reason: 'invalid' })

    const badVideo = { ...validState, video: { side: {} as unknown as SideResult } }
    expect(parseProfileJson(exportProfileJson(badVideo))).toEqual({ ok: false, reason: 'invalid' })

    const badBaseline = {
      ...validState,
      baseline: { side: { result: {} as unknown as SideResult, savedAt: '2026-01-01', setup: {} } },
    }
    expect(parseProfileJson(exportProfileJson(badBaseline))).toEqual({ ok: false, reason: 'invalid' })
  })
})
