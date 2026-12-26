import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const VIRTUAL_ID = 'virtual:bike-index'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

function bikeIndexPlugin(): Plugin {
  const dir = path.resolve(import.meta.dirname, 'data/bikes')
  return {
    name: 'fit-my-bike-index',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      const items = readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => {
          const data = JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
          return { id: f.slice(0, -5), brand: data.brand, model: data.model, year: data.year, type: data.type }
        })
        .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`) || b.year - a.year)
      return `export default ${JSON.stringify(items)}`
    },
  }
}

// Relative base so the build works under any GitHub Pages path.
export default defineConfig({
  base: './',
  plugins: [react(), bikeIndexPlugin()],
  build: {
    // Main entry chunk stays < 300 kB; Three.js itself ships as a single ~580 kB async chunk.
    chunkSizeWarningLimit: 600,
  },
})
