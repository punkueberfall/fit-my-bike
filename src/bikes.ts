import type { Bike } from './core/bike.ts'

/** Every file in data/bikes, sorted by name. Adding a bike means adding one JSON file. */
export const BIKES: Bike[] = Object.values(import.meta.glob<Bike>('../data/bikes/*.json', { eager: true, import: 'default' }))
  .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`) || b.year - a.year)
