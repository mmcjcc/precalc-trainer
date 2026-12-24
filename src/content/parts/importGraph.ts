/// <reference types="vite/client" />
/**
 * What loads when a file is imported, read from the sources: a lesson's test must stay quick, so nothing it imports may
 * register another module. Tests only (it holds every source file as text).
 */
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })

function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith('@/') ? `/src/${spec.slice(2)}` : spec.startsWith('.') ? new URL(spec, `file://${from}`).pathname : null
  if (!base) return null
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((p) => p in sources) ?? null
}

/** Every file that importing `start` ("/src/...") loads, each with the file that first asked for it. */
export function loadedBy(start: string): Map<string, string> {
  const via = new Map<string, string>([[start, '']])
  const queue = [start]
  for (let file = queue.shift(); file; file = queue.shift()) {
    // Type-only imports are erased, so they load nothing.
    for (const m of sources[file]!.matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[\w*{][^;'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)) {
      const next = resolve(file, m[1]!)
      if (next && !via.has(next)) {
        via.set(next, file)
        queue.push(next)
      }
    }
  }
  return via
}

/** The files loaded with `start` that register a module (or load them all), each with the path that led there. */
export function otherModulesLoadedBy(start: string): string[] {
  const via = loadedBy(start)
  const trail = (file: string): string => (via.get(file) ? `${trail(via.get(file)!)} > ${file}` : file)
  const registers = (f: string): boolean =>
    f === '/src/content/index.ts' || f === '/src/content/modules/index.ts' || f === '/src/content/lessons/index.ts' || (/(?:registerModule|defineLesson|extendModule)\(/.test(sources[f]!) && !/\/parts\/|\/registry\.ts$/.test(f))
  return [...via.keys()].filter((f) => f !== start && registers(f)).map(trail)
}
