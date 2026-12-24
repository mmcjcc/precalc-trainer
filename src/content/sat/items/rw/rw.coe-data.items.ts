/**
 * Evidence from a table or a graph: a small study, its conclusion, and four readings of the numbers, of which one backs the
 * conclusion up. The studies are in rw.coe-data.scenarios.ts; this file draws the numbers and checks every choice against
 * them. The finished item has the shape of a bank row, so it is read by the same code (bankJson.ts).
 */
import type { Rng } from '../../../rng'
import { readBank, type BankRow, type BankStimulus } from '../../bankJson'
import { defineSatItems } from '../../define'
import type { SatDraft, SatTemplate } from '../../types'
import { pickByKey } from './language'
import { SCENARIOS, type Cells, type Reading, type Scenario } from './rw.coe-data.scenarios'

const quotesRight = (c: Cells, r: Reading) => r.cites.every(([row, column, stated]) => c[row]?.[column] === stated)
const covers = (s: Scenario, r: Reading) => s.needs.every(([row, column]) => r.cites.some(([a, b]) => a === row && b === column))

/** What is wrong with a scenario on these numbers. Anything here is a mistake of the writer. */
export function scenarioProblems(s: Scenario, c: Cells): string[] {
  const out: string[] = []
  const right = s.right(c)
  if (!quotesRight(c, right)) out.push('the right choice quotes a number that is not in the picture')
  if (right.holds === false) out.push('the right choice says something false')
  if (!covers(s, right)) out.push('the right choice leaves out a number that the conclusion needs')
  const wrong = s.wrong(c)
  for (const w of wrong) {
    const isTrue = quotesRight(c, w) && w.holds !== false
    if (w.as === 'true' && !isTrue) out.push(`"${w.text}" is meant to be true and is not`)
    if (w.as === 'true' && covers(s, w)) out.push(`"${w.text}" is true and backs the conclusion up`)
    if (w.as === 'misread' && quotesRight(c, w)) out.push(`"${w.text}" is meant to be a misreading and quotes every number correctly`)
  }
  if (!wrong.some((w) => w.as === 'true')) out.push('no wrong choice is a true reading')
  if (wrong.filter((w) => w.close).length < s.level - 1) out.push(`level ${s.level} needs ${s.level - 1} wrong choices that come close`)
  return out
}

/** Numbers for which the conclusion is true and no number of the picture can be mistaken for another. */
export function drawCells(s: Scenario, rng: Rng): Cells {
  for (let tries = 0; tries < 500; tries++) {
    const c = s.draw(rng)
    const used = s.repeats ? s.needs.map(([row, column]) => c[row]![column]!) : c.flat()
    if (new Set(used).size === used.length && s.claim(c)) return c
  }
  throw new Error(`${s.key}: no numbers make the conclusion true`)
}

function stimulusOf(s: Scenario, c: Cells): BankStimulus {
  const p = s.picture
  if (p.kind === 'table') {
    return { kind: 'table', table: { title: p.title, columns: [p.corner, ...p.columns], rows: p.rows.map((name, i) => [name, ...c[i]!]) }, text: s.text }
  }
  const { title, xLabel, yLabel, rows, columns, y } = p
  return { kind: p.kind, chart: { title, xLabel, yLabel, categories: rows, series: columns.map((name, j) => ({ name, values: c.map((r) => r[j]!) })), y }, text: s.text }
}

/** The finished item as a bank row (topic and truth are for the checkers and stand in the review file). */
export function scenarioRow(s: Scenario, c: Cells): BankRow {
  return {
    id: s.id,
    v: s.v,
    section: 'rw',
    domain: 'info',
    skill: 'rw.coe-data',
    difficulty: s.level,
    format: 'mc',
    pool: s.pool,
    topic: 'history',
    topicKey: s.key,
    truth: 'invented-study',
    stimulus: stimulusOf(s, c),
    question: `Which choice finishes the example with numbers from the ${s.picture.kind === 'table' ? 'table' : 'graph'} that back up the conclusion?`,
    choices: [{ text: s.right(c).text, right: true }, ...s.wrong(c).map(({ text, slip, why }) => ({ text, slip, why }))],
    solution: s.solution(c),
    facts: [],
  }
}

export function scenarioDraft(s: Scenario, c: Cells): SatDraft {
  const wrongs = scenarioProblems(s, c)
  if (wrongs.length > 0) throw new Error(`${s.key}: ${wrongs[0]}`)
  const { items, problems } = readBank([scenarioRow(s, c)], { drafts: true })
  if (!items[0]) throw new Error(problems.join('; '))
  const { id: _id, version: _version, level: _level, pool: _pool, ...draft } = items[0]
  return draft
}

const claim: SatTemplate = {
  id: 'rw.coe-data.claim',
  version: 2,
  title: 'Numbers that back up a conclusion',
  levels: [1, 2, 3],
  formats: ['mc'],
  make: (rng, level, _format, pool) => {
    const s = pickByKey(SCENARIOS.filter((x) => x.pool === pool && x.level === level), rng)
    return scenarioDraft(s, drawCells(s, rng))
  },
}

export default defineSatItems({ skill: 'rw.coe-data', templates: [claim] })
