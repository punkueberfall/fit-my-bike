import { describe, expect, it } from 'vitest'
import { parseNumberInput } from './fields.tsx'

describe('parseNumberInput', () => {
  it('treats lone minus signs and decimal separators as intermediate states without wiping input', () => {
    expect(parseNumberInput('-', 1)).toEqual({ value: undefined, intermediate: true })
    expect(parseNumberInput('−', 1)).toEqual({ value: undefined, intermediate: true })
    expect(parseNumberInput('-.', 1)).toEqual({ value: undefined, intermediate: true })
    expect(parseNumberInput('.', 1)).toEqual({ value: undefined, intermediate: true })
  })

  it('parses negative numbers, German comma decimals, and cm-to-mm scaling', () => {
    expect(parseNumberInput('-30', 1)).toEqual({ value: -30, intermediate: false })
    expect(parseNumberInput('−6', 1)).toEqual({ value: -6, intermediate: false })
    expect(parseNumberInput('82,5', 10)).toEqual({ value: 825, intermediate: false })
    expect(parseNumberInput('82.', 10)).toEqual({ value: 820, intermediate: true })
  })

  it('returns undefined for empty or non-numeric input', () => {
    expect(parseNumberInput('', 1)).toEqual({ value: undefined, intermediate: false })
    expect(parseNumberInput('   ', 10)).toEqual({ value: undefined, intermediate: false })
    expect(parseNumberInput('abc', 1)).toEqual({ value: undefined, intermediate: false })
  })
})
