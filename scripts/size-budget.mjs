/**
 * Keeps the first load small: `node scripts/size-budget.mjs [dist]`, after a build (.github/workflows/ci.yml, deploy.yml).
 * `--store` for the store app's build, which has no chemistry and no reading and writing (src/content/packs.ts).
 * Reads the build's manifest, follows the static imports from index.html, and fails when the JavaScript a phone must
 * fetch before the first screen is over the budget, gzipped. One careless import can bring back mathjs and every lesson:
 * docs/progress/content-on-demand.md says how to find it. The other rows are for the reader; they have no budget.
 */
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

/** kB (1,000 bytes), gzipped. Measured 246 on 2026-12-24; each new lesson's titles cost about 0.5. */
const FIRST_LOAD_KB = 300

const args = process.argv.slice(2)
const store = args.includes('--store')
const dist = args.find((a) => !a.startsWith('--')) ?? 'dist'
const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'))

/** The files a chunk needs before it can run, itself included. */
function closure(key, seen = new Set()) {
  if (seen.has(key)) return seen
  seen.add(key)
  for (const next of manifest[key].imports ?? []) closure(next, seen)
  return seen
}

const sizes = new Map()
function kb(keys) {
  let bytes = 0
  for (const key of keys) {
    if (!sizes.has(key)) sizes.set(key, manifest[key].file.endsWith('.js') ? gzipSync(readFileSync(join(dist, manifest[key].file))).length : 0)
    bytes += sizes.get(key)
  }
  return bytes / 1000
}

/** A page or a pack by its source file. One that other chunks import too has no `src` in the manifest, only its name. */
function find(src) {
  const name = src.split('/').at(-1).replace(/\.tsx?$/, '')
  const key = manifest[src] ? src : Object.keys(manifest).find((k) => manifest[k].isDynamicEntry && manifest[k].name === name)
  if (!key) throw new Error(`${src} is not a chunk of this build: has it been renamed (scripts/size-budget.mjs)?`)
  return key
}

const entry = Object.keys(manifest).find((k) => manifest[k].isEntry)
const first = closure(entry)
const rows = [['First load', kb(first), first.size, String(FIRST_LOAD_KB)]]

const more = (label, sources) => {
  const all = new Set(sources.flatMap((s) => [...closure(find(s))]).filter((k) => !first.has(k)))
  rows.push([label, kb(all), all.size, ''])
}
/** What the first problem of a class waits for: the page, the class's lessons, and one of its problem screens. */
const problem = (pack, flow) => ['src/pages/Problem.tsx', `src/content/modules/packs/${pack}.ts`, `src/pages/flows/${flow}.tsx`]
more('+ first problem, precalculus (inequality)', problem('math', 'InequalityFlow'))
more('+ first problem, geometry', problem('geometry', 'GeometryFlow'))
if (!store) {
  more('+ first problem, chemistry (mole)', problem('chemistry', 'MoleFlow'))
  more('+ first problem, SAT reading lesson', problem('readingWriting', 'SatRwFlow'))
}
more('+ Study', ['src/pages/Study.tsx'])
more('+ Progress', ['src/pages/Progress.tsx'])
more('+ SAT practice', ['src/pages/sat/SatHub.tsx'])

const table = ['| JavaScript | kB gzip | files | budget |', '|---|---:|---:|---:|', ...rows.map(([what, size, files, max]) => `| ${what} | ${size.toFixed(1)} | ${files} | ${max} |`)].join('\n')
console.log(table)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Size\n\n${table}\n`)

if (rows[0][1] > FIRST_LOAD_KB) {
  console.error(`The first load is ${rows[0][1].toFixed(1)} kB, over its ${FIRST_LOAD_KB} kB. Something that belongs to a lesson or a page is imported by Home: docs/progress/content-on-demand.md, "The size budget".`)
  process.exit(1)
}
