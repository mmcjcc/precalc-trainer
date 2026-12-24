/**
 * The tests of an item file, in one call: `testSatItems(def)`. Loads the item contract, the mistake catalog and KaTeX, and
 * nothing else of the app, so one file's tests run in seconds. How to write an item: items/README.md.
 */
import { describe, expect, it } from 'vitest'
import { bankItem, itemFromDraft, sectionOfSkill, templateItem, templateRef } from './build'
import { BANK_SKILLS, readBank, short, type BankRow } from './bankJson'
import { checkSatItem, orderProblems } from './checkItem'
import type { MathTemplate } from './math/kit'
import { choiceValue, richToPlain, sameTextKey, texToPlain } from './rich'
import { SAT_SLIP_CLASHES } from './slips'
import { entryForms, gradeTyped, readEntry } from './typed'
import { makeRng } from '../rng'
import type { Rich, SatDraft, SatItem, SatItemsDef, SatPool, SatTemplate } from './types'
// The language mistakes the class lessons already have.
import '../modules/satrw/mistakes'

const SEEDS = 200

/** The same problem on a hundred seeds is said once, with how often and where it came first. */
class Problems {
  private readonly seen = new Map<string, { first: string; times: number }>()

  /** `each`: say every one (bank rows, where the id is the point). */
  constructor(private readonly each = false) {}

  add(problem: string, where: string): void {
    // Numbers differ from seed to seed; the problem is the same one.
    const key = this.each ? problem : problem.replace(/\d+(\.\d+)?/g, '#').replace(/"[^"]*"|\$[^$]*\$/g, '~')
    const hit = this.seen.get(key)
    if (hit) hit.times += 1
    else this.seen.set(key, { first: `${problem}\n    first at ${where}`, times: 1 })
  }

  check(title: string): void {
    const all = [...this.seen.values()]
    if (all.length === 0) return
    const lines = all.slice(0, 12).map((p) => `- ${p.first}${p.times > 1 ? ` (${p.times} times in all)` : ''}`)
    if (all.length > 12) lines.push(`- and ${all.length - 12} more kinds of problem`)
    expect.fail(`${title}\n${lines.join('\n')}`)
  }
}

/** Seeds spread over the whole range, the same on every run. */
const seedAt = (k: number) => (Math.imul(k + 1, 0x9e3779b1) >>> 0) || 1

function draftProblems(draft: SatDraft): string[] {
  if (draft.format !== 'mc' || draft.order !== 'ascending') return []
  return orderProblems([draft.right.text, ...draft.wrong.map((w) => w.text)])
}

/** One question as a reader sees it, for `SAT_SHOW`. */
function printed(item: SatItem): string {
  const lines = [`\n=== ${item.ref} (level ${item.level})`]
  for (const s of item.stimulus) {
    if (s.kind === 'text') lines.push(`${s.label ? `[${s.label}] ` : ''}${s.lead ? `(${richToPlain(s.lead)}) ` : ''}${richToPlain(s.text)}`)
    else if (s.kind === 'notes') lines.push(richToPlain(s.intro), ...s.bullets.map((b) => `  * ${richToPlain(b)}`))
    else if (s.kind === 'equation') lines.push(...s.tex.map((t) => `    ${texToPlain(t)}`))
    else if (s.figure.kind === 'table') lines.push(`[table] ${s.figure.spec.caption ?? ''}`, ...[s.figure.spec.head, ...s.figure.spec.rows].map((r) => `    ${r.join(' | ')}`))
    else lines.push(`[${s.figure.kind}] ${s.figure.spec.ariaLabel}`)
  }
  lines.push(richToPlain(item.question))
  if (item.format === 'mc') for (const c of item.choices) lines.push(` ${c.right ? '>' : ' '}${c.id}. ${richToPlain(c.text)}   [${c.slip ?? 'right'}] ${richToPlain(c.why)}`)
  else lines.push(` > ${item.accept.join(', ')}`, ...item.traps.map((t) => `   ${t.value}   [${t.slip}] ${richToPlain(t.why)}`))
  return [...lines, ...item.solution.map((s, i) => `  (${i + 1}) ${richToPlain(s)}`)].join('\n')
}

/** `SAT_SHOW=3` in front of the test command prints three questions of each template, level and format. */
const SHOW = Number(process.env.SAT_SHOW ?? 0)

const questionOf = (item: SatItem) => `"${short(richToPlain(item.question), 110)}"`

export interface SatTestOptions {
  /** Fewer seeds while you are still writing. 200 when the file is finished. */
  seeds?: number
  /**
   * How many different questions a template must give over its seeds. Default 40; a template built on sentences (its items
   * have a `family`) is counted by its sentences, at least 3 in each pool.
   */
  distinct?: Record<string, number>
}

/** The standard tests of one item file. Add a few items solved by hand beside it. */
export function testSatItems(def: SatItemsDef, opts: SatTestOptions = {}): void {
  const seeds = opts.seeds ?? SEEDS
  const section = sectionOfSkill(def.skill)
  describe(`${def.skill}: the item file`, () => {
    it('has ids and versions the app can save', () => {
      const p = new Problems()
      const ids = [...(def.templates ?? []), ...(def.bank ?? [])]
      if (ids.length === 0) p.add('no templates and no bank items', def.skill)
      const seen = new Set<string>()
      for (const { id, version } of ids) {
        if (seen.has(id)) p.add(`id ${id} is used twice`, id)
        seen.add(id)
        if (!/^[a-z0-9][a-z0-9.-]*$/i.test(id)) p.add(`id "${id}": letters, digits, dots and hyphens only`, id)
        if (!Number.isInteger(version) || version < 1) p.add(`version ${version}: a whole number from 1`, id)
      }
      for (const t of def.templates ?? []) {
        const prefix = section === 'math' ? 'st.' : 'rw.'
        if (!t.id.startsWith(prefix)) p.add(`template id ${t.id} must start with "${prefix}"`, t.id)
        if (t.levels.length === 0 || t.formats.length === 0) p.add('levels and formats each need an entry', t.id)
      }
      for (const clash of SAT_SLIP_CLASHES) p.add(clash, 'the slips files')
      p.check(`${def.skill}:`)
    })

    for (const template of def.templates ?? []) {
      it(`${template.id}: every level and format gives good questions`, { timeout: 60_000 }, () => templateTest(def, template, seeds, opts.distinct?.[template.id]))
    }

    if (def.bank && def.bank.length > 0) {
      it('every bank item is good', () => {
        const p = new Problems(true)
        for (const raw of def.bank!) {
          const item = bankItem(def.skill, raw, 1)
          if (SHOW) console.log(printed(item))
          for (const problem of [...checkSatItem(item), ...draftProblems(raw)]) p.add(`${raw.id}: ${problem}`, questionOf(item))
        }
        p.check(`${def.skill}, bank items:`)
      })
    }
  })
}

function templateTest(def: SatItemsDef, template: SatTemplate, seeds: number, wanted: number | undefined): void {
  const p = new Problems()
  const questions = new Set<string>()
  const places = [0, 0, 0, 0]
  let sized = 0
  const pools: SatPool[] = template.practiceOnly || sectionOfSkill(def.skill) === 'math' ? ['practice'] : ['practice', 'test']
  const families = new Map<SatPool, Set<string>>(pools.map((pool) => [pool, new Set<string>()]))
  let named = 0
  let made = 0
  for (const pool of pools) {
    for (const level of template.levels) {
      for (const format of template.formats) {
        for (let k = 0; k < seeds; k++) {
          const seed = seedAt(k)
          const where = `${templateRef(template, seed, level, format, pool)} (seed ${seed}, level ${level}, ${format})`
          let draft: SatDraft
          let item: SatItem
          let again: SatItem
          try {
            draft = template.make(makeRng(seed), level, format, pool)
            item = itemFromDraft(draft, { ref: templateRef(template, seed, level, format, pool), skill: def.skill, level, pool, sourceId: template.id }, seed)
            again = templateItem(def.skill, template, seed, level, format, pool)
          } catch (e) {
            p.add(`make() threw: ${e instanceof Error ? e.message : String(e)}`, where)
            continue
          }
          const said = `${where}\n    ${questionOf(item)}`
          made += 1
          if (k < SHOW) console.log(printed(item))
          if (draft.format !== format) p.add(`asked for ${format}, made ${draft.format}`, said)
          if (JSON.stringify(again) !== JSON.stringify(item)) {
            p.add('the same seed gave two different questions: draw only from the rng you are given, never Math.random or a counter', said)
          }
          for (const problem of [...checkSatItem(item), ...draftProblems(draft)]) p.add(problem, said)
          questions.add(JSON.stringify([item.stimulus, item.question, item.format === 'mc' ? item.choices.find((c) => c.right)!.text : item.accept]))
          if (item.family !== undefined) {
            named += 1
            families.get(pool)!.add(item.family)
          }
          if (draft.format === 'mc' && draft.order === 'ascending' && item.format === 'mc') {
            sized += 1
            places[item.choices.findIndex((c) => c.right)]! += 1
          }
        }
      }
    }
  }
  if (named > 0 && named < made) p.add(`${made - named} of ${made} questions have no family: give every one its sentence's name, or none`, template.id)
  if (named > 0) {
    for (const [pool, set] of families) {
      if (set.size < (wanted ?? 3)) p.add(`only ${set.size} different families in the ${pool} pool, and it needs ${wanted ?? 3}`, template.id)
    }
    const both = [...(families.get('test') ?? [])].filter((f) => families.get('practice')!.has(f))
    if (both.length > 0) p.add(`in both pools: ${both.slice(0, 5).join(', ')}. A sentence is for tests or for practice, never both`, template.id)
  } else if (questions.size < Math.min(wanted ?? 40, seeds)) {
    p.add(`only ${questions.size} different questions, and it needs ${Math.min(wanted ?? 40, seeds)}: widen the parameters or the settings`, template.id)
  }
  if (sized >= 100 && Math.max(...places) > sized * 0.85) {
    p.add(`the right answer is in one place ${Math.round((100 * Math.max(...places)) / sized)}% of the time: add wrong choices on the other side of it`, template.id)
  }
  p.check(`${template.id}:`)
}

// ---------------------------------------------------------------------------------------------------------------
// Golden rows (math)
// ---------------------------------------------------------------------------------------------------------------

/** A row of the golden files that come with the math question set: worked out by a separate script. */
export interface GoldenRow {
  id: string
  params: Record<string, unknown>
  question: string
  answer: string
  pool: { mistake: string; value: string; why: string }[]
  solution: string[]
  typed?: string[]
}

/** One form for text from both sides: no spaces, one minus sign, straight quotes. */
const plainKey = (rich: Rich) =>
  sameTextKey(rich)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/,(?=\d{3})/g, '')
/** The rows are plain text: their dollar signs are money. */
const goldenKey = (text: string) => plainKey(text.replace(/\$/g, '{$}'))
/** Earlier golden files wrote sat. and sat_. */
const goldenId = (id: string) => id.replace(/^sat([._])/, 'st$1')

/** The golden parameters as the template's own values ("3/2" is the fraction in its space). */
function goldenParams(template: MathTemplate, row: GoldenRow): Record<string, unknown> {
  const text = (v: unknown): string => {
    if (typeof v === 'object' && v !== null && 'n' in v && 'd' in v) return v.d === 1 ? String(v.n) : `${String(v.n)}/${String(v.d)}`
    return typeof v === 'string' ? v.replace(/−/g, '-') : JSON.stringify(v)
  }
  return Object.fromEntries(
    Object.entries(row.params).map(([k, v]) => [k, template.space[k]?.find((x) => text(x) === text(v)) ?? v]),
  )
}

/**
 * The same question, answer, wrong choices, explanations, typed forms and steps as the golden rows. Compared as plain text,
 * so $6(x + 2)$ and "6(x + 2)" are the same.
 */
export function testGolden(def: SatItemsDef, rows: readonly GoldenRow[]): void {
  describe(`${def.skill}: golden items`, () => {
    for (const template of def.templates ?? []) {
      const mine = rows.filter((r) => goldenId(r.id) === template.id)
      if (mine.length === 0) continue
      it(`${template.id}: ${mine.length} golden items`, () => {
        const p = new Problems()
        const t = template as MathTemplate
        for (const row of mine) {
          const params = goldenParams(t, row)
          const where = `params ${JSON.stringify(row.params)}`
          const built = t.build(params)
          if (!built) {
            p.add('build() refused these parameters', where)
            continue
          }
          const same = (what: string, got: Rich, want: string) => {
            if (plainKey(got) !== goldenKey(want)) p.add(`${what}\n      golden: ${want}\n      yours:  ${richToPlain(got)}`, where)
          }
          const shown = (v: unknown): Rich => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : `${(v as { n: number }).n}/${(v as { d: number }).d}`)
          const equal = (got: Rich, want: string) => {
            const [a, b] = [choiceValue(got), choiceValue(want.replace(/\$/g, '{$}'))]
            if (a === null || b === null) return plainKey(got) === goldenKey(want)
            // A golden decimal may be a rounded one (56.3 for 56.25); yours is exact, and `show` rounds it.
            const places = /\.(\d+)$/.exec(want)?.[1]?.length
            const slack = places ? 0.5 * 10 ** -places : Number.isInteger(a) ? 0 : 0.05
            return Math.abs(a - b) <= slack + 1e-9
          }
          same('question', built.question, row.question)
          if (!equal(shown(built.answer), row.answer)) p.add(`answer\n      golden: ${row.answer}\n      yours:  ${richToPlain(shown(built.answer))}`, where)
          for (const w of row.pool) {
            const hit = built.pool.find((x) => x.slip === goldenId(w.mistake) && equal(shown(x.value), w.value))
            if (!hit) p.add(`no wrong choice ${w.value} with slip ${goldenId(w.mistake)}`, where)
            else same(`why of ${w.value}`, hit.why, w.why)
          }
          if (built.solution.length !== row.solution.length) p.add(`${built.solution.length} steps, the golden item has ${row.solution.length}`, where)
          else built.solution.forEach((s, i) => same(`step ${i + 1}`, s, row.solution[i]!))
          if (row.typed && typeof built.answer !== 'string') {
            const answer = shown(built.answer)
            for (const text of row.typed) {
              if (gradeTyped(text, { accept: [answer], traps: [] }).verdict !== 'right') p.add(`typed ${text} is not graded right`, where)
            }
            if (entryForms(readEntry(answer)!).length === 0) p.add(`the answer ${answer} cannot be typed`, where)
          }
        }
        p.check(`${template.id}:`)
      })
    }
  })
}

// ---------------------------------------------------------------------------------------------------------------
// Bank files and frames (reading)
// ---------------------------------------------------------------------------------------------------------------

/** The plain question sentences (sat-rw.md 5.5). A question is one of these, in our own words, never the official ones. */
export const RW_QUESTIONS: readonly RegExp[] = [
  /^Which word or phrase fits the blank best, judging by the rest of the text\?$/,
  /^What does the (?:word|phrase) ".+" mean in this text\?$/,
  /^How is the text organized\?$/,
  /^What is the text mainly doing\?$/,
  /^What job does the underlined (?:sentence|part|phrase) do in the text\?$/,
  /^How would the author of Text 2 probably answer the claim in Text 1 that .+\?$/,
  /^Which sentence sums up the text best\?$/,
  /^What does the text say about .+\?$/,
  /^Which result would (?:give the strongest support to|count most against) .+\?$/,
  /^Which choice finishes the example with numbers from the (?:table|graph) that back up the conclusion\?$/,
  /^Which ending follows from what the text says\?$/,
  /^The student wants to .+\. Which sentence does that best, using the notes\?$/,
  /^Which choice makes the text correct in standard written English\?$/,
  /^Which transition fits the way these ideas connect\?$/,
]
const RW_LEADS = [/^This is from an? (?:short story|poem|novel|play|essay) written for this app\./, /^A student made these notes for a project:?\.?$/]
/** Evidence questions about literature and longer sets of skills may need their own sentence. */
const FREE_QUESTION: ReadonlySet<string> = new Set(['rw.coe-text'])
const ROW_FIELDS = new Set(['id', 'v', 'section', 'domain', 'skill', 'difficulty', 'format', 'pool', 'topic', 'topicKey', 'truth', 'stimulus', 'question', 'choices', 'solution', 'facts', 'review'])
const SENTENCES = /[.!?]["”’)]?\s+(?=["“‘(]?[A-Z])/g

/** What a bank row needs beyond being a good question: the fields for the checkers, and the rules of the guide. */
export function bankRowProblems(row: BankRow): string[] {
  const out: string[] = []
  const skill = BANK_SKILLS[row.skill]
  for (const key of Object.keys(row)) if (!ROW_FIELDS.has(key)) out.push(`unknown field "${key}"`)
  if (row.section !== 'rw') out.push('section: "rw"')
  if (row.format !== 'mc') out.push('format: "mc"')
  if (skill) {
    if (!new RegExp(`^rw-${skill.code}-\\d{4}$`).test(row.id)) out.push(`id: rw-${skill.code}- and four digits`)
    if (row.domain !== skill.domain) out.push(`domain: "${skill.domain}" for ${row.skill}`)
  }
  if (!['literature', 'history', 'humanities', 'science'].includes(row.topic)) out.push('topic: literature, history, humanities or science')
  if (!['fact', 'fiction', 'invented-study'].includes(row.truth)) out.push('truth: fact, fiction or invented-study')
  if (!Array.isArray(row.facts)) out.push('facts: a list ([] unless truth is "fact")')
  else {
    if (row.truth === 'fact' && row.facts.length === 0) out.push('truth is "fact" and facts is empty: list each checkable claim with its source')
    row.facts.forEach((f, i) => {
      if (!f.claim || !f.source || !f.status) out.push(`facts[${i}]: claim, source and status`)
    })
  }
  if (!FREE_QUESTION.has(row.skill) && !RW_QUESTIONS.some((q) => q.test(row.question))) {
    out.push(`question: "${short(row.question, 80)}" is not one of the standard questions (RW_QUESTIONS in testkit.ts)`)
  }
  const lead = 'lead' in row.stimulus ? row.stimulus.lead : undefined
  if (lead && !RW_LEADS.some((l) => l.test(lead))) out.push(`lead: "${short(lead, 80)}" does not start with a standard lead (RW_LEADS in testkit.ts)`)
  if (row.truth === 'fiction' && !lead) out.push('fiction needs its lead: "This is from a short story written for this app."')
  for (const c of row.choices) {
    if (c.right) continue
    if (c.why && (c.why.match(SENTENCES)?.length ?? 0) > 0) out.push(`why of "${short(c.text)}": one sentence only`)
    if (/\ball of the above\b|\bnone of the above\b/i.test(c.text)) out.push(`choice "${short(c.text)}": no "above" choices`)
  }
  const { stimulus: s } = row
  const passages = s.kind === 'pair' ? s.texts.map((t) => t.text) : s.kind === 'notes' ? s.notes : [s.text]
  const written = [...passages, row.question, ...row.solution, ...row.choices.flatMap((c) => [c.text, c.why ?? ''])].join('\n')
  if (/[{}]/.test(written)) {
    out.push('a { or } in the text: bank files use ______ for the gap and *stars* for italics, no other markup')
  }
  if (/(?<!_)(?:_{1,5}|_{7,})(?!_)/.test(written)) out.push('the gap is exactly six underscores')
  if (/ - |--/.test(written)) out.push('a hyphen used as a dash: write — with no spaces')
  return out
}

/** The tests of one bank file, reviewed or not. rw/bank/bank.test.ts calls it for every file: a writer adds no test. */
export function testSatBank(name: string, raw: unknown): void {
  describe(name, () => {
    const { skill, items, problems } = readBank(raw, { drafts: true })
    const rows = (Array.isArray(raw) ? raw : []) as BankRow[]

    it('every row can be read', () => {
      const p = new Problems(true)
      for (const problem of problems) p.add(problem, name)
      if (rows.length === 0) p.add('the file is empty', name)
      if (skill && !name.startsWith(`${skill}.`)) p.add(`it holds ${skill}: call it ${skill}.<batch>.json`, name)
      p.check(`${name}:`)
    })

    it('every item is good, by the rules of the guide', () => {
      const p = new Problems(true)
      for (const item of items) {
        const row = rows.find((r) => r.id === item.id)!
        const built = bankItem(skill!, item, 1)
        if (SHOW) console.log(printed(built))
        for (const problem of [...checkSatItem(built), ...bankRowProblems(row)]) p.add(`${item.id}: ${problem}`, item.id)
      }
      p.check(`${name}:`)
    })

    it('the choices give nothing away: the right one is longest in at most a third of a batch', () => {
      const longest = items.filter((i) => i.format === 'mc' && i.wrong.every((w) => w.text.length < i.right.text.length))
      // A handful of rows says nothing about a habit.
      if (items.length >= 8 && longest.length > items.length * 0.35) {
        expect.fail(`${name}: the right choice is the longest in ${longest.length} of ${items.length}: ${longest.map((i) => i.id).join(', ')}`)
      }
    })
  })
}

/** The tag every authored sentence behind a generated language question carries. */
export interface SatFrameTag {
  /** Its name, used as the item's `family`: never reused. */
  key: string
  /** Raised when a visible word changes; the review has to be done again. */
  v: number
  pool: SatPool
}

/** The review records beside the frames: `items/rw/review/<skill id>.frames.json`, key to record. */
export type FrameReviews = Record<string, { status: string; v: number; [more: string]: unknown }>

/** Every sentence in use was passed by a reader in its present version, and no name is used twice. */
export function testSatFrames(skill: string, frames: readonly SatFrameTag[], reviews: FrameReviews): void {
  it(`${skill}: every sentence in use has passed its review`, () => {
    const p = new Problems(true)
    const seen = new Set<string>()
    for (const { key, v } of frames) {
      if (seen.has(key)) p.add(`frame key ${key} is used twice`, skill)
      seen.add(key)
      const review = reviews[key]
      if (!review) p.add(`${key}: no record in items/rw/review/${skill}.frames.json`, skill)
      else if (review.status !== 'passed') p.add(`${key}: its review says "${review.status}"`, skill)
      else if (review.v !== v) p.add(`${key}: version ${v} is in use and version ${review.v} was read`, skill)
    }
    for (const key of Object.keys(reviews)) if (!seen.has(key)) p.add(`${key}: reviewed, and no frame has this key`, skill)
    p.check(`${skill}, frames:`)
  })
}
