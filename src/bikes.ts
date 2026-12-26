import bikeIndex from 'virtual:bike-index'
import type { Bike, Discipline } from './core/bike.ts'

export interface BikeSummary {
  id: string
  brand: string
  model: string
  year: number
  type: Discipline
}

/** Compact searchable bike list (~4 kB); full geometry JSONs load on demand. */
export const BIKE_INDEX: readonly BikeSummary[] = bikeIndex

const loaders = import.meta.glob<Bike>('../data/bikes/*.json', { import: 'default' })
const cache = new Map<string, Promise<Bike>>()

export function loadBike(id: string): Promise<Bike> {
  const hit = cache.get(id)
  if (hit) return hit
  const loader = loaders[`../data/bikes/${id}.json`]
  if (!loader) return Promise.reject(new Error(`Unknown bike id: ${id}`))
  const promise = loader()
  cache.set(id, promise)
  return promise
}
