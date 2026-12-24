// Cuts one skill's golden rows out of the math question set, four for each template, into <skill id>.json beside this file:
//   node src/content/sat/items/math/golden/cut.mjs alg.linear-functions [folder of the sat-math-*.golden.json files]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [skill, from = 'C:/work/math-briefs/specs'] = process.argv.slice(2)
if (!skill) throw new Error('say which skill: node cut.mjs alg.linear-functions')
const rows = ['a', 'b']
  .flatMap((f) => JSON.parse(readFileSync(join(from, `sat-math-${f}.golden.json`), 'utf8')))
  .filter((r) => r.skill === skill)
const count = new Map()
const kept = rows.filter((r) => {
  count.set(r.id, (count.get(r.id) ?? 0) + 1)
  return count.get(r.id) <= 4
})
if (kept.length === 0) throw new Error(`no golden rows for ${skill}`)
const lines = kept.map(({ id, params, question, answer, pool, solution, typed }) =>
  JSON.stringify({ id, params, question, answer, pool: pool.map(({ mistake, value, why }) => ({ mistake, value, why })), solution, ...(typed ? { typed } : {}) }),
)
writeFileSync(join(import.meta.dirname, `${skill}.json`), `[\n${lines.join(',\n')}\n]\n`)
console.log(`${skill}: ${kept.length} rows for ${count.size} templates`)
