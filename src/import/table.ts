import type { FrameSize } from '../core/bike.ts'
import { rad } from '../core/math.ts'

type Field = Exclude<keyof FrameSize, 'label'>

// First match wins, so angles come before tube lengths and "actual" lengths are ruled out early.
const ROWS: [RegExp, Field | null][] = [
  [/stand-?over|überstand|actual top|seat ?post|sattelst(ü|ue)tze|trail|nachlauf|front.?cent|bb height|tretlagerh|ratio|verhältnis/i, null],
  [/head(?: ?tube)? angle|steuer(rohr|kopf)?-?winkel|lenk(kopf)?winkel/i, 'headAngle'],
  [/seat(?: ?tube)? angle|sitz(rohr)?-?winkel/i, 'seatAngle'],
  [/bb drop|bottom bracket (?:drop|offset)|tretlager-?(absenkung|drop)|bb-?absenkung/i, 'bbDrop'],
  [/(fork|gabel).*(rake|offset|vorbiegung|versatz|vorlauf)|^\W*(rake|offset)/i, 'forkRake'],
  [/(fork|gabel).*(length|länge|axle|einbau)/i, 'forkLength'],
  [/head ?tube|steuerrohr/i, 'headTube'],
  [/seat ?tube|sitzrohr/i, 'seatTube'],
  [/top ?tube|oberrohr/i, 'topTube'],
  [/chain ?-?stay|kettenstrebe|hinterbau/i, 'chainstay'],
  [/wheel ?base|radstand/i, 'wheelbase'],
  [/stem|vorbau/i, 'stem'],
  [/(handle)?bar width|lenkerbreite/i, 'barWidth'],
  [/crank|kurbel/i, 'crank'],
  [/\bstack\b/i, 'stack'],
  [/\breach\b/i, 'reach'],
]

const SIZE = String.raw`(?:[2-5]?X{0,3}[SL]|ML?|[SML]\/[SMLX]{1,2}|X{1,3}S\/[SX]{1,3}|(?:4[0-9]|5[0-9]|6[0-6])(?:[.,]5)?(?: ?cm)?)`
const SIZE_CELL = new RegExp(`^${SIZE}$`, 'i')
const SIZE_LABEL = /^\W*(frame )?(size|größe|groesse|rahmengr(ö|oe)(ß|ss)e|rahmenhöhe)\b[^\dA-Z]*/i

/** Decimal comma or point; "1.006" is a wheelbase with a thousands separator, not one millimetre. */
const num = (s: string) => Number(/^1[.,]\d{3}$/.test(s) ? s.replace(/[.,]/, '') : s.replace(',', '.'))
const cellsOf = (line: string) => line.split(/\t|\s*\|\s*|\s{2,}/).map((c) => c.trim()).filter(Boolean)

function headerSizes(line: string): string[] | null {
  const rest = line.replace(SIZE_LABEL, '')
  const cells = /\t|\||\s{2,}/.test(rest.trim()) ? cellsOf(rest) : rest.trim().split(/\s+(?!cm)/)
  // Any title may stand in front of the sizes, e.g. "FRAME GEOMETRY  XS  S  M".
  // Some PDFs print a second table to the right, so only the unbroken run of sizes counts.
  const first = cells.findIndex((c) => SIZE_CELL.test(c))
  const run = cells.slice(first).findIndex((c) => !SIZE_CELL.test(c))
  const inner = first < 0 ? [] : cells.slice(first, run < 0 ? undefined : first + run)
  if (inner.length >= 3 || (inner.length === 2 && run < 0)) cells.splice(0, cells.length, ...inner)
  const labelled = rest !== line
  if (!cells.length || !cells.every((c) => SIZE_CELL.test(c))) return null
  return labelled || cells.length >= 2 ? cells.map((c) => c.toUpperCase().replace(/ ?CM$/, '')) : null
}

const NUMBER_CELL = /^\d+(?:[.,]\d+)?\W*(?:mm|cm|deg)?$/i

/** Label and numbers of one row. With columns, only the first unbroken block of number cells. */
function splitRow(line: string): { label: string; numbers: number[] } {
  const cells = cellsOf(line)
  const start = cells.findIndex((c) => NUMBER_CELL.test(c))
  if (cells.length > 2 && start > 0) {
    const run = cells.slice(start).findIndex((c) => !NUMBER_CELL.test(c))
    return { label: cells.slice(0, start).join(' '), numbers: cells.slice(start, run < 0 ? undefined : start + run).map((c) => num(c.match(/[\d.,]*\d/)![0])) }
  }
  const match = ROWS.map(([re]) => line.match(re)).find(Boolean)
  const from = match ? match.index! + match[0].length : 0
  return { label: line, numbers: (line.slice(from).match(/\d+(?:[.,]\d+)?/g) ?? []).map(num) }
}

function parseRows(lines: string[]): FrameSize[] {
  let sizes: string[] = []
  const values = new Map<Field, number[]>()
  for (const line of lines) {
    const header = headerSizes(line)
    if (header && header.length > sizes.length && values.size === 0) { sizes = header; continue }
    const { label, numbers } = splitRow(line)
    const row = ROWS.find(([re]) => re.test(label))
    if (!row?.[1] || values.has(row[1])) continue
    // A row that does not line up with the sizes would put numbers under the wrong size.
    if (numbers.length === sizes.length && sizes.length) values.set(row[1], numbers)
  }
  return sizes.map((label, i) => {
    const size = { label } as FrameSize
    for (const [field, v] of values) {
      const isAngle = field === 'headAngle' || field === 'seatAngle'
      const cm = !isAngle && Math.max(...v) < (field === 'forkRake' || field === 'bbDrop' ? 10 : 100) && field !== 'stem'
      size[field] = cm ? Math.round(v[i] * 100) / 10 : v[i]
    }
    return size
  })
}

const complete = (s: FrameSize[]) => s.length > 0 && s[0].stack !== undefined && s[0].reach !== undefined

/** Read a geometry chart from text, sizes across or sizes down. German and English labels. */
export function parseGeometry(text: string): FrameSize[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  const direct = parseRows(lines)
  if (complete(direct)) return direct
  const grid = lines.map(cellsOf).filter((r) => r.length > 2)
  if (!grid.length) return []
  const turned = grid[0].map((_, c) => grid.map((r) => r[c] ?? '').join('\t'))
  const result = parseRows(turned)
  return complete(result) ? result : []
}

const LIMITS: Partial<Record<Field, [number, number]>> = {
  stack: [430, 720], reach: [320, 530], headAngle: [65, 76], seatAngle: [69, 87], headTube: [45, 280],
  seatTube: [330, 660], topTube: [450, 660], chainstay: [385, 480], bbDrop: [40, 95], wheelbase: [920, 1160],
}

/** Values that cannot be right. Used on imports and on every bike in the database. */
export function problems(s: FrameSize): string[] {
  const out: string[] = []
  for (const k of ['stack', 'reach', 'headAngle', 'seatAngle'] as const) if (!Number.isFinite(s[k])) out.push(k)
  for (const [k, [lo, hi]] of Object.entries(LIMITS) as [Field, [number, number]][]) {
    const v = s[k]
    if (v !== undefined && (v < lo || v > hi)) out.push(k)
  }
  // The horizontal top tube follows from stack, reach and seat angle; a mismatch means a misread cell.
  if (!out.length && s.topTube && Math.abs(s.topTube - (s.reach + s.stack / Math.tan(rad(s.seatAngle)))) > 25) out.push('topTube')
  return out
}
