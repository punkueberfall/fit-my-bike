import { describe, expect, it } from 'vitest'
import { frameTimestampMs } from './pose.ts'

describe('frameTimestampMs', () => {
  it('preserves ~33 ms inter-frame deltas across a 600-frame clip without quadratic drift', () => {
    let lastTs = 0
    const clipBaseMs = 0
    const timestamps: number[] = []
    for (let i = 0; i < 600; i++) {
      const elapsedSec = i / 30
      const ts = frameTimestampMs(clipBaseMs, elapsedSec, lastTs)
      timestamps.push(ts)
      lastTs = ts
    }
    expect(timestamps[0]).toBe(1)
    expect(timestamps[599]).toBeCloseTo(19_967, -1)
    for (let i = 1; i < timestamps.length; i++) {
      const dt = timestamps[i] - timestamps[i - 1]
      expect(dt).toBeGreaterThanOrEqual(32)
      expect(dt).toBeLessThanOrEqual(34)
    }
  })

  it('stays strictly monotonic with a clean 1 s gap across sequential clips on a pooled model', () => {
    let lastTs = 19_967
    const clip2Base = lastTs + 1000
    const first = frameTimestampMs(clip2Base, 0, lastTs)
    expect(first).toBe(20_967)
    lastTs = first
    const second = frameTimestampMs(clip2Base, 1 / 30, lastTs)
    expect(second - first).toBe(33)
  })
})
