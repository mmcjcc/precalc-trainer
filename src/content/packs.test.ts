/**
 * Each pack is only its own modules. One import too many (a module that takes a helper from another class's index.ts)
 * would bring that class's lessons with it, and no screen would look different. So the imports are followed here, in the
 * source, the way the build follows them.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../', import.meta.url)).replaceAll('\\', '/')
/** What a file loads at once: not its types, and not what it asks for later with `import()`. */
const IMPORTS = /^\s*(?:import|export)\s(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm

function resolve(from: string, name: string): string | null {
  const base = name.startsWith('@/') ? SRC + name.slice(2) : name.startsWith('.') ? join(dirname(from), name).replaceAll('\\', '/') : null
  if (base === null) return null
  return ['.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => base + end).find((file) => existsSync(file)) ?? null
}

const importsOf = new Map<string, string[]>()
function imports(file: string): string[] {
  let list = importsOf.get(file)
  if (!list) {
    list = [...readFileSync(file, 'utf8').matchAll(IMPORTS)].map((m) => resolve(file, m[1]!)).filter((f): f is string => f !== null)
    importsOf.set(file, list)
  }
  return list
}

/** Every file it brings, with the file that asked for it. */
function closure(start: string): Map<string, string> {
  const found = new Map([[start, '']])
  for (const file of found.keys()) for (const next of imports(file)) if (!found.has(next)) found.set(next, file)
  return found
}

it('a problem screen does not bring what loads later: the worked example, the tutor’s context, another screen', () => {
  const later = ['problem/workedExample.ts', 'problem/tutorContext.ts', 'components/WorkedExample.tsx'].map((f) => SRC + f)
  for (const file of later) expect(existsSync(file), file).toBe(true)
  const screens = readdirSync(`${SRC}pages/flows`).filter((f) => /Flow\.tsx$/.test(f)).map((f) => `${SRC}pages/flows/${f}`)
  expect(screens.length).toBeGreaterThan(30)
  for (const start of [`${SRC}pages/Problem.tsx`, ...screens]) {
    const brought = [...closure(start)].filter(([file]) => later.includes(file) || (start.endsWith('/Problem.tsx') && screens.includes(file)))
    expect(brought.map(([file, by]) => `${file.slice(SRC.length)}, imported by ${by.slice(SRC.length)}`), `${start.slice(SRC.length)}: take tutorVerdict.ts, exampleOffer.ts or WorkedExampleLater.tsx`).toEqual([])
  }
}, 120_000)

const PACKS = ['math', 'geometry', 'chemistry', 'readingWriting'].map((p) => `${SRC}content/modules/packs/${p}.ts`)

it('a pack brings its own modules and no other', () => {
  for (const pack of PACKS) {
    const own = imports(pack)
    expect(own.length, pack).toBeGreaterThan(0)
    const strangers = [...closure(pack)].filter(([file]) => file !== pack && !own.includes(file) && (/\/content\/modules\/\w+\/index\.ts$/.test(file) || /\/content\/(lessons|modules\/packs)\//.test(file) || file.endsWith('/content/modules/index.ts')))
    expect(strangers.map(([file, by]) => `${file.slice(SRC.length)}, imported by ${by.slice(SRC.length)}`), `Not of ${pack.slice(SRC.length)}: import the file with the helper, not the module's index.ts`).toEqual([])
  }
}, 120_000)
