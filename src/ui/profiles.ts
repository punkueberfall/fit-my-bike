import type { Bike, FrameSize, Setup } from '../core/bike.ts'
import type { Pain } from '../core/fit.ts'
import type { FrontalResult, Measured, SideResult } from '../core/videoTypes.ts'
import { problems } from '../import/table.ts'
import { EMPTY, HEIGHT, INSEAM, type State, type VideoSnapshot } from './state.ts'
import { safeGet, safeSet } from './storage.ts'

export interface SavedProfile {
  id: string
  name: string
  savedAt: string
  state: State
}

export interface ProfileExportV1 {
  version: 1
  exportedAt: string
  name: string
  state: State
}

export const MAX_PROFILE_BYTES = 512 * 1024

const PROFILES_KEY = 'fitmybike.profiles.v1'
const DISCIPLINES = new Set(['road', 'gravel', 'tri'])
const GOALS = new Set(['comfort', 'performance'])
const HAMSTRINGS = new Set(['low', 'normal', 'high'])
const HIPS = new Set(['restricted', 'free'])
const PAINS = new Set<Pain>(['kneeFront', 'kneeBack', 'kneeOutside', 'kneeInside', 'lowBack', 'neck', 'hands', 'saddle', 'feet'])

const SETUP_BOUNDS: Record<keyof Setup, readonly [number, number]> = {
  saddleHeight: [500, 950],
  saddleSetback: [-120, 160],
  spacers: [0, 80],
  stem: [35, 150],
  stemAngle: [-20, 40],
  crank: [140, 185],
  barWidth: [340, 560],
  padStack: [450, 850],
  padReach: [250, 650],
}

const isFiniteIn = (v: unknown, [lo, hi]: readonly [number, number]): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi

const isMeasured = (v: unknown): v is Measured => {
  if (!v || typeof v !== 'object') return false
  const m = v as Record<string, unknown>
  return typeof m.value === 'number' && Number.isFinite(m.value)
    && typeof m.low === 'number' && Number.isFinite(m.low)
    && typeof m.high === 'number' && Number.isFinite(m.high)
}

function isSideResult(v: unknown): v is SideResult {
  if (!v || typeof v !== 'object') return false
  const s = v as Record<string, unknown>
  return isMeasured(s.kneeFlexionMin) && isMeasured(s.kneeFlexionMax) && isMeasured(s.hipAngleMin)
    && isMeasured(s.trunkAngle) && isMeasured(s.shoulderAngle) && isMeasured(s.elbowFlexion)
    && isMeasured(s.ankleRange) && isMeasured(s.kneeOverSpindle)
    && typeof s.cadence === 'number' && Number.isFinite(s.cadence)
    && typeof s.strokes === 'number' && Number.isFinite(s.strokes)
    && typeof s.usable === 'number' && Number.isFinite(s.usable)
    && typeof s.legSwaps === 'number' && Number.isFinite(s.legSwaps)
    && (s.side === 'left' || s.side === 'right')
}

function isFrontalResult(v: unknown): v is FrontalResult {
  if (!v || typeof v !== 'object') return false
  const f = v as Record<string, unknown>
  const kt = f.kneeTravel as Record<string, unknown> | undefined
  const ko = f.kneeOffset as Record<string, unknown> | undefined
  return Boolean(kt && isMeasured(kt.left) && isMeasured(kt.right))
    && Boolean(ko && typeof ko.left === 'number' && Number.isFinite(ko.left) && typeof ko.right === 'number' && Number.isFinite(ko.right))
    && isMeasured(f.pelvicTilt) && isMeasured(f.shoulderTilt)
    && typeof f.cadence === 'number' && Number.isFinite(f.cadence)
    && typeof f.strokes === 'number' && Number.isFinite(f.strokes)
    && typeof f.usable === 'number' && Number.isFinite(f.usable)
}

function sanitizeSetup(raw: unknown): Partial<Setup> | null {
  if (raw === undefined || raw === null) return {}
  if (typeof raw !== 'object' || Array.isArray(raw)) return null
  const out: Partial<Setup> = {}
  for (const [k, bounds] of Object.entries(SETUP_BOUNDS) as [keyof Setup, readonly [number, number]][]) {
    const val = (raw as Record<string, unknown>)[k]
    if (val === undefined) continue
    if (!isFiniteIn(val, bounds)) return null
    out[k] = val
  }
  return out
}

function sanitizeBike(raw: unknown): State['bike'] | 'invalid' {
  if (raw === undefined || raw === null) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) return 'invalid'
  const b = raw as Record<string, unknown>
  if (typeof b.brand !== 'string' || typeof b.model !== 'string') return 'invalid'
  if (!Array.isArray(b.sizes) || b.sizes.length === 0) return 'invalid'
  for (const sz of b.sizes) {
    if (!sz || typeof sz !== 'object' || problems(sz as FrameSize).length > 0) return 'invalid'
  }
  if (b.source !== undefined && (typeof b.source !== 'string' || !/^https:\/\//i.test(b.source))) return 'invalid'
  if (b.year !== undefined && (!Number.isInteger(b.year) || (b.year as number) < 1980 || (b.year as number) > 2100)) return 'invalid'
  if (b.note !== undefined && typeof b.note !== 'string') return 'invalid'
  return {
    brand: b.brand.slice(0, 80),
    model: b.model.slice(0, 120),
    sizes: b.sizes as Bike['sizes'],
    ...(b.year !== undefined ? { year: b.year as number } : {}),
    ...(b.source !== undefined ? { source: b.source as string } : {}),
    ...(b.note !== undefined ? { note: b.note.slice(0, 300) } : {}),
  }
}

function sanitizeSnapshot<T>(raw: unknown, check: (v: unknown) => v is T): VideoSnapshot<T> | undefined | 'invalid' {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) return 'invalid'
  const s = raw as Record<string, unknown>
  if (!check(s.result) || typeof s.savedAt !== 'string') return 'invalid'
  const setup = sanitizeSetup(s.setup)
  if (!setup) return 'invalid'
  return { result: s.result, savedAt: s.savedAt.slice(0, 64), setup }
}

export function loadProfiles(): SavedProfile[] {
  try {
    const parsed = JSON.parse(safeGet(PROFILES_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.state) : []
  } catch {
    return []
  }
}

export function persistProfiles(profiles: SavedProfile[]): void {
  safeSet(PROFILES_KEY, JSON.stringify(profiles))
}

export function upsertProfile(profiles: SavedProfile[], name: string, state: State): SavedProfile[] {
  const clean = (name.trim() || defaultProfileName(state)).slice(0, 100)
  const existing = profiles.find((p) => p.name.toLowerCase() === clean.toLowerCase())
  const entry: SavedProfile = {
    id: existing?.id ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    savedAt: new Date().toISOString(),
    state,
  }
  const next = existing ? profiles.map((p) => (p.id === existing.id ? entry : p)) : [entry, ...profiles]
  persistProfiles(next)
  return next
}

export function removeProfile(profiles: SavedProfile[], id: string): SavedProfile[] {
  const next = profiles.filter((p) => p.id !== id)
  persistProfiles(next)
  return next
}

export function defaultProfileName(s: State): string {
  if (s.bike) {
    const label = s.frame?.label ? ` (${s.frame.label})` : ''
    return `${s.bike.brand} ${s.bike.model}${label}`.trim()
  }
  return `${s.rider.discipline.toUpperCase()} ${s.frame?.label ?? 'Setup'}`.trim()
}

export function exportProfileJson(state: State, name?: string): string {
  const payload: ProfileExportV1 = {
    version: 1,
    exportedAt: new Date().toISOString(),
    name: (name?.trim() || defaultProfileName(state)).slice(0, 100),
    state,
  }
  return JSON.stringify(payload, null, 2)
}

export type ImportProfileResult =
  | { ok: true; name: string; state: State }
  | { ok: false; reason: 'json' | 'version' | 'invalid' | 'tooLarge' }

export function parseProfileJson(raw: string): ImportProfileResult {
  if (raw.length > MAX_PROFILE_BYTES) return { ok: false, reason: 'tooLarge' }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'json' }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'invalid' }
  const obj = data as Record<string, unknown>
  if (obj.version !== 1) return { ok: false, reason: 'version' }
  if (!obj.state || typeof obj.state !== 'object' || Array.isArray(obj.state)) return { ok: false, reason: 'invalid' }

  const rawState = obj.state as Record<string, unknown>
  const rider = rawState.rider as Record<string, unknown> | undefined
  if (!rider || typeof rider !== 'object' || Array.isArray(rider)) return { ok: false, reason: 'invalid' }
  if (!DISCIPLINES.has(String(rider.discipline)) || !GOALS.has(String(rider.goal))) return { ok: false, reason: 'invalid' }
  if (!HAMSTRINGS.has(String(rider.hamstrings)) || !HIPS.has(String(rider.hips))) return { ok: false, reason: 'invalid' }
  if (rider.height !== undefined && !isFiniteIn(rider.height, HEIGHT)) return { ok: false, reason: 'invalid' }
  if (rider.inseam !== undefined && !isFiniteIn(rider.inseam, INSEAM)) return { ok: false, reason: 'invalid' }
  if (rider.arm !== undefined && !isFiniteIn(rider.arm, [450, 750])) return { ok: false, reason: 'invalid' }
  if (rider.torso !== undefined && !isFiniteIn(rider.torso, [450, 750])) return { ok: false, reason: 'invalid' }
  if (rider.shoulderWidth !== undefined && !isFiniteIn(rider.shoulderWidth, [300, 520])) return { ok: false, reason: 'invalid' }

  const pains: Pain[] = []
  if (rider.pains !== undefined) {
    if (!Array.isArray(rider.pains)) return { ok: false, reason: 'invalid' }
    for (const p of rider.pains) {
      if (typeof p !== 'string' || !PAINS.has(p as Pain)) return { ok: false, reason: 'invalid' }
      if (!pains.includes(p as Pain)) pains.push(p as Pain)
    }
  }

  let frame: FrameSize | null = null
  if (rawState.frame !== undefined && rawState.frame !== null) {
    if (typeof rawState.frame !== 'object' || Array.isArray(rawState.frame) || problems(rawState.frame as FrameSize).length > 0) {
      return { ok: false, reason: 'invalid' }
    }
    frame = rawState.frame as FrameSize
  }

  const bike = sanitizeBike(rawState.bike)
  if (bike === 'invalid') return { ok: false, reason: 'invalid' }

  const setup = sanitizeSetup(rawState.setup)
  if (!setup) return { ok: false, reason: 'invalid' }

  const video: State['video'] = {}
  if (rawState.video !== undefined && rawState.video !== null) {
    if (typeof rawState.video !== 'object' || Array.isArray(rawState.video)) return { ok: false, reason: 'invalid' }
    const rv = rawState.video as Record<string, unknown>
    if (rv.side !== undefined) {
      if (!isSideResult(rv.side)) return { ok: false, reason: 'invalid' }
      video.side = rv.side
    }
    if (rv.front !== undefined) {
      if (!isFrontalResult(rv.front)) return { ok: false, reason: 'invalid' }
      video.front = rv.front
    }
    if (rv.rear !== undefined) {
      if (!isFrontalResult(rv.rear)) return { ok: false, reason: 'invalid' }
      video.rear = rv.rear
    }
  }

  const baseline: NonNullable<State['baseline']> = {}
  if (rawState.baseline !== undefined && rawState.baseline !== null) {
    if (typeof rawState.baseline !== 'object' || Array.isArray(rawState.baseline)) return { ok: false, reason: 'invalid' }
    const rb = rawState.baseline as Record<string, unknown>
    const sideSnap = sanitizeSnapshot(rb.side, isSideResult)
    const frontSnap = sanitizeSnapshot(rb.front, isFrontalResult)
    const rearSnap = sanitizeSnapshot(rb.rear, isFrontalResult)
    if (sideSnap === 'invalid' || frontSnap === 'invalid' || rearSnap === 'invalid') return { ok: false, reason: 'invalid' }
    if (sideSnap) baseline.side = sideSnap
    if (frontSnap) baseline.front = frontSnap
    if (rearSnap) baseline.rear = rearSnap
  }

  const normalized: State = {
    ...EMPTY,
    rider: {
      discipline: rider.discipline as State['rider']['discipline'],
      goal: rider.goal as State['rider']['goal'],
      hamstrings: rider.hamstrings as State['rider']['hamstrings'],
      hips: rider.hips as State['rider']['hips'],
      ...(rider.height !== undefined ? { height: rider.height as number } : {}),
      ...(rider.inseam !== undefined ? { inseam: rider.inseam as number } : {}),
      ...(rider.arm !== undefined ? { arm: rider.arm as number } : {}),
      ...(rider.torso !== undefined ? { torso: rider.torso as number } : {}),
      ...(rider.shoulderWidth !== undefined ? { shoulderWidth: rider.shoulderWidth as number } : {}),
      pains,
      redFlag: Boolean(rider.redFlag),
    },
    frame,
    bike,
    setup,
    video,
    baseline,
  }

  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 100) : defaultProfileName(normalized)
  return { ok: true, name, state: normalized }
}
