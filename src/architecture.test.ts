import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = path.resolve(import.meta.dirname)

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full)
  }
  return out
}

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g

function localImports(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const deps: string[] = []
  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2]
    if (!spec || !spec.startsWith('.')) continue
    deps.push(path.resolve(path.dirname(file), spec))
  }
  return deps
}

const rel = (f: string) => path.relative(SRC, f).replace(/\\/g, '/')
const layerOf = (f: string) => rel(f).split('/')[0]

describe('architecture boundaries', () => {
  const files = walk(SRC)

  it('keeps src/core/ strictly independent of ui, video, and import layers', () => {
    const violations: string[] = []
    for (const file of files.filter((f) => layerOf(f) === 'core')) {
      for (const dep of localImports(file)) {
        if (layerOf(dep) !== 'core') violations.push(`${rel(file)} -> ${rel(dep)}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('prevents video/ and import/ modules from importing ui/', () => {
    const violations: string[] = []
    for (const file of files.filter((f) => ['video', 'import'].includes(layerOf(f)))) {
      for (const dep of localImports(file)) {
        if (layerOf(dep) === 'ui') violations.push(`${rel(file)} -> ${rel(dep)}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('has zero circular imports across src/', () => {
    const graph = new Map(files.map((f) => [f, localImports(f).filter((d) => files.includes(d))]))
    const visited = new Set<string>()
    const stack = new Set<string>()
    const cycles: string[] = []

    const dfs = (node: string, trail: string[]) => {
      visited.add(node)
      stack.add(node)
      for (const next of graph.get(node) ?? []) {
        if (stack.has(next)) cycles.push([...trail.slice(trail.indexOf(next)), next].map(rel).join(' -> '))
        else if (!visited.has(next)) dfs(next, [...trail, next])
      }
      stack.delete(node)
    }

    for (const f of files) if (!visited.has(f)) dfs(f, [f])
    expect(cycles).toEqual([])
  })
})
