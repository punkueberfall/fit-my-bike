import { describe, expect, it } from 'vitest'
import type { Bike } from '../src/core/bike.ts'
import { problems } from '../src/import/table.ts'

const bikes = Object.entries(import.meta.glob<Bike>('./bikes/*.json', { eager: true, import: 'default' }))

/** Every bike in the database must be complete, sourced and geometrically possible. */
describe('bike database', () => {
  it.each(bikes)('%s', (_, bike) => {
    expect(bike.brand && bike.model).toBeTruthy()
    expect(['road', 'gravel', 'tri']).toContain(bike.type)
    expect(bike.year).toBeGreaterThan(2015)
    expect(bike.source).toMatch(/^https:\/\//)
    expect(bike.retrieved).toMatch(/^\d{4}-\d\d-\d\d$/)
    expect(bike.sizes.length).toBeGreaterThan(0)
    expect(new Set(bike.sizes.map((s) => s.label)).size).toBe(bike.sizes.length)
    for (const s of bike.sizes) expect(problems(s), `size ${s.label}`).toEqual([])
    // Sizes are listed small to large. Equal stack is fine, a drop is a typing error.
    bike.sizes.forEach((s, i) => i && expect(s.stack, `stack of ${s.label}`).toBeGreaterThanOrEqual(bike.sizes[i - 1].stack))
  })

  it('lists each bike once', () => {
    expect(new Set(bikes.map(([, b]) => `${b.brand} ${b.model} ${b.year}`)).size).toBe(bikes.length)
  })
})
