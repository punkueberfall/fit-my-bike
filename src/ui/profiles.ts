import { problems } from '../import/table.ts'
import { EMPTY, HEIGHT, INSEAM, type State } from './state.ts'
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

const PROFILES_KEY = 'fitmybike.profiles.v1'
const DISCIPLINES = new Set(['road', 'gravel', 'tri'])
const GOALS = new Set(['comfort', 'performance'])
const HAMSTRINGS = new Set(['low', 'normal', 'high'])
const HIPS = new Set(['restricted', 'free'])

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
  const clean = name.trim() || defaultProfileName(state)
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
    name: name?.trim() || defaultProfileName(state),
    state,
  }
  return JSON.stringify(payload, null, 2)
}

export type ImportProfileResult =
  | { ok: true; name: string; state: State }
  | { ok: false; reason: 'json' | 'version' | 'invalid' }

export function parseProfileJson(raw: string): ImportProfileResult {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'json' }
  }
  if (!data || typeof data !== 'object') return { ok: false, reason: 'invalid' }
  const obj = data as Record<string, unknown>
  if (obj.version !== 1) return { ok: false, reason: 'version' }
  if (!obj.state || typeof obj.state !== 'object') return { ok: false, reason: 'invalid' }

  const rawState = obj.state as Partial<State>
  const rider = rawState.rider
  if (!rider || typeof rider !== 'object') return { ok: false, reason: 'invalid' }
  if (!DISCIPLINES.has(rider.discipline) || !GOALS.has(rider.goal)) return { ok: false, reason: 'invalid' }
  if (!HAMSTRINGS.has(rider.hamstrings) || !HIPS.has(rider.hips)) return { ok: false, reason: 'invalid' }
  if (rider.height !== undefined && (typeof rider.height !== 'number' || rider.height < HEIGHT[0] || rider.height > HEIGHT[1])) {
    return { ok: false, reason: 'invalid' }
  }
  if (rider.inseam !== undefined && (typeof rider.inseam !== 'number' || rider.inseam < INSEAM[0] || rider.inseam > INSEAM[1])) {
    return { ok: false, reason: 'invalid' }
  }
  if (rawState.frame && problems(rawState.frame).length > 0) {
    return { ok: false, reason: 'invalid' }
  }

  const normalized: State = {
    ...EMPTY,
    ...rawState,
    rider: {
      ...EMPTY.rider,
      ...rider,
      pains: Array.isArray(rider.pains) ? rider.pains : [],
      redFlag: Boolean(rider.redFlag),
    },
    setup: rawState.setup && typeof rawState.setup === 'object' ? rawState.setup : {},
    video: rawState.video && typeof rawState.video === 'object' ? rawState.video : {},
    baseline: rawState.baseline && typeof rawState.baseline === 'object' ? rawState.baseline : {},
  }

  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : defaultProfileName(normalized)
  return { ok: true, name, state: normalized }
}
