declare module 'virtual:bike-index' {
  import type { Discipline } from './core/bike.ts'
  const index: { id: string; brand: string; model: string; year: number; type: Discipline }[]
  export default index
}
