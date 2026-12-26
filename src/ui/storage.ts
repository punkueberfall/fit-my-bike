type StoreKind = 'local' | 'session'

function store(kind: StoreKind): Storage | null {
  try {
    return kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage
  } catch {
    return null
  }
}

export function safeGet(key: string, kind: StoreKind = 'local'): string | null {
  try {
    return store(kind)?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function safeSet(key: string, value: string, kind: StoreKind = 'local'): boolean {
  try {
    store(kind)?.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function safeRemove(key: string, kind: StoreKind = 'local'): void {
  try {
    store(kind)?.removeItem(key)
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}
