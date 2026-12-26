import { describe, expect, it } from 'vitest'
import { exportProfileJson, parseProfileJson } from './profiles.ts'
import { EMPTY, EXAMPLE_FRAME, type State } from './state.ts'

const validState: State = {
  ...EMPTY,
  rider: { ...EMPTY.rider, height: 1780, inseam: 840, torso: 590 },
  frame: EXAMPLE_FRAME,
  setup: { saddleHeight: 740, stem: 100, spacers: 15 },
}

describe('profiles JSON export/import', () => {
  it('round-trips a valid profile cleanly', () => {
    const json = exportProfileJson(validState, 'Canyon Endurace M')
    const res = parseProfileJson(json)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.name).toBe('Canyon Endurace M')
    expect(res.state.rider.torso).toBe(590)
    expect(res.state.frame?.stack).toBe(EXAMPLE_FRAME.stack)
  })

  it('rejects corrupt JSON, wrong versions, and impossible geometry or body bounds', () => {
    expect(parseProfileJson('{not-json')).toEqual({ ok: false, reason: 'json' })
    expect(parseProfileJson(JSON.stringify({ version: 99, state: validState }))).toEqual({ ok: false, reason: 'version' })
    const badHeight = { ...validState, rider: { ...validState.rider, height: 9999 } }
    expect(parseProfileJson(exportProfileJson(badHeight))).toEqual({ ok: false, reason: 'invalid' })
    const badFrame = { ...validState, frame: { ...EXAMPLE_FRAME, stack: 9999 } }
    expect(parseProfileJson(exportProfileJson(badFrame))).toEqual({ ok: false, reason: 'invalid' })
  })
})
