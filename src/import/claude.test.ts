import { describe, expect, it } from 'vitest'
import { normalizeImageMime } from './claude.ts'

describe('normalizeImageMime', () => {
  it('accepts supported MIME types and falls back to extension when browser omits type', () => {
    expect(normalizeImageMime({ type: 'image/png', name: 'chart.png' })).toBe('image/png')
    expect(normalizeImageMime({ type: 'IMAGE/JPEG', name: 'photo.jpg' })).toBe('image/jpeg')
    expect(normalizeImageMime({ type: '', name: 'table.webp' })).toBe('image/webp')
    expect(normalizeImageMime({ type: '', name: 'frame.gif' })).toBe('image/gif')
  })

  it('rejects unsupported formats', () => {
    expect(normalizeImageMime({ type: 'image/svg+xml', name: 'chart.svg' })).toBeNull()
    expect(normalizeImageMime({ type: 'image/heic', name: 'photo.heic' })).toBeNull()
    expect(normalizeImageMime({ type: 'application/pdf', name: 'geo.pdf' })).toBeNull()
  })
})
