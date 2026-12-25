export interface Point { x: number; y: number }

export const rad = (deg: number) => (deg * Math.PI) / 180
export const deg = (r: number) => (r * 180) / Math.PI
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Move from `p` by `length` in direction `angle` (degrees, counter-clockwise from +x). */
export const polar = (p: Point, length: number, angle: number): Point => ({
  x: p.x + length * Math.cos(rad(angle)),
  y: p.y + length * Math.sin(rad(angle)),
})

/** Inner angle at `b` in degrees, 0 to 180. */
export function angleAt(a: Point, b: Point, c: Point): number {
  const d = Math.abs(Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x))
  return deg(d > Math.PI ? 2 * Math.PI - d : d)
}

/**
 * Middle joint of a two-segment chain from `a` to `b`. `side` 1 puts the joint left of the
 * line a->b, -1 right of it. When `b` is out of reach the chain is drawn straight towards it
 * and `reachable` is false.
 */
export function joint(a: Point, b: Point, la: number, lb: number, side: 1 | -1) {
  const full = dist(a, b)
  const d = clamp(full, Math.abs(la - lb), la + lb)
  const along = d === 0 ? 0 : (la * la - lb * lb + d * d) / (2 * d)
  const off = Math.sqrt(Math.max(0, la * la - along * along)) * side
  const ux = full === 0 ? 1 : (b.x - a.x) / full
  const uy = full === 0 ? 0 : (b.y - a.y) / full
  return {
    point: { x: a.x + ux * along - uy * off, y: a.y + uy * along + ux * off },
    reachable: d === full,
  }
}
