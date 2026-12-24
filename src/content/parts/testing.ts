/**
 * The standard tests every lesson runs, and the tools for the tests it writes itself. Imported by tests only.
 *
 *   lessonContract(myLesson)                                  every rule a template must keep, over 300 seeds
 *   expectDraft(draft, { a: '5' }, { a: { vec_slip: '7' } })  a case worked by hand
 *   solveAgain(myLesson, 'vec.dot', (p) => ({ a: ... }))       solve it again from the printed words, over the same seeds
 */
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ERROR_PATTERNS } from '@/engine'
import { SPECIES } from '@/components/monsters/species'
import { lessonEntry } from '@/shared/lessons'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { getModule } from '../registry'
import { cardTexts, checkTexWith, englishIssue, problemsOf, type LessonWords } from './check'
import { commonRefusals, defineLesson, drawLesson, extendModule, lessonDef, lessonExtensions, lessonOf, TRIES, type Refusal } from './define'
import { fixed, RESERVED, toFigs } from './format'
import { answerEntries, entryText, gradePart, showAnswer, showEntry, trapEntries } from './grade'
import { flat, numbersIn, sameNumber, severalOf, shows, targetOf, tight, unitOf, valueOf } from './leaks'
import type { LessonDef, ModuleExtension, Part, PartEntries, PartsAnswer, PartsDraft, PartsTemplate } from './types'
import { falseLines, workOut } from './worked'

// --- KaTeX --------------------------------------------------------------------------------------------------

const rendered = new Map<string, string | null>()

/** What KaTeX says about one piece of TeX, or null. The same strictness as components/Katex.tsx, but it does not forgive errors. */
export function texIssue(tex: string): string | null {
  const known = rendered.get(tex)
  if (known !== undefined) return known
  let issue: string | null = null
  try {
    katex.renderToString(tex, { throwOnError: true, strict: 'ignore', output: 'html' })
  } catch (e) {
    issue = e instanceof Error ? e.message : String(e)
  }
  rendered.set(tex, issue)
  return issue
}

checkTexWith(texIssue)

// --- reading a problem back from its words ------------------------------------------------------------------

/**
 * Every number printed in a math text, in order and with its own minus sign: "$v = \langle 3, -4\rangle$" gives [3, -4].
 * A coefficient counts ("3x" gives 3); an index, an exponent on a letter and the numbers in a formula (x₁, x², H₂O) do not.
 */
export function readNumbers(text: string): number[] {
  return numbersIn(flat(text))
    .filter((t) => !t.inName)
    .map((t) => t.value)
}

/** The number after "name =": readNamed('… at $\theta = 40°$', 'θ') is 40. Throws when there is none. */
export function readNamed(text: string, name: string): number {
  const s = flat(text)
  const at = new RegExp(`(?<![\\p{L}\\d])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=\\s*`, 'u').exec(s)
  const next = at ? numbersIn(s).find((t) => t.end > at.index + at[0].length) : undefined
  if (!at || !next || !/^[-(\s]*$/.test(s.slice(at.index + at[0].length, Math.max(next.start, at.index + at[0].length)))) throw new Error(`“${name} = a number” is not in “${s}”`)
  return next.value
}

/** Every ordered pair, triple or vector printed in a math text: "(3, -4)", "⟨1/2, 5⟩". */
export function readTuples(text: string): number[][] {
  const out: number[][] = []
  for (const m of flat(text).matchAll(/[(⟨<]([^()⟨⟩<>]*,[^()⟨⟩<>]*)[)⟩>]/g)) {
    const values = m[1]!.split(',').map(valueOf)
    if (values.every((v): v is number => v !== null)) out.push(values)
  }
  return out
}

/** The value of an exact text as an answer is written: "(3√11)/2", "-7/3", "4π - 8". Throws when it is not a number. */
export function readValue(text: string): number {
  const v = valueOf(text)
  if (v === null) throw new Error(`“${text}” is not a number`)
  return v
}

/** A math text as one plain line, for a regular expression: `$\frac{3}{4}x$` reads "3/4x". */
export { flat as readPlain, numbersIn } from './leaks'

// --- cases worked by hand -----------------------------------------------------------------------------------

/** The entries for an answer written the way the part's own answer is written (boxes joined with "; ", ids with ","). */
export function entriesFor(part: Part, text: string): PartEntries {
  return trapEntries(part, { id: 'typed' as ErrorPatternId, answer: text, witness: '' })
}

/**
 * A hand-worked case: every named part takes the answer worked by hand, and grades each worked slip as that slip.
 * The draft's own answers and slips are held to the same numbers, so a wrong formula in the lesson cannot hide.
 */
export function expectDraft(draft: PartsDraft | PartsAnswer | null, answers: Record<string, string>, slips: Record<string, Partial<Record<string, string>>> = {}): void {
  if (!draft) throw new Error('the template turned these numbers down')
  const partOf = (id: string): Part => {
    const part = draft.parts.find((p) => p.id === id)
    if (!part) throw new Error(`there is no part ${id}`)
    return part
  }
  for (const [id, text] of Object.entries(answers)) {
    const part = partOf(id)
    const grade = gradePart(part, entriesFor(part, text))
    expect({ part: id, typed: text, verdict: grade.verdict }, grade.message).toEqual({ part: id, typed: text, verdict: 'correct' })
    expect(gradePart(part, answerEntries(part)).verdict, `the stored answer of part ${id}`).toBe('correct')
  }
  for (const [id, worked] of Object.entries(slips)) {
    const part = partOf(id)
    for (const [slip, text] of Object.entries(worked)) {
      if (text === undefined) continue
      const grade = gradePart(part, entriesFor(part, text))
      expect({ part: id, typed: text, got: grade.verdict === 'mistake' ? grade.mistake : grade.verdict }, grade.message).toEqual({ part: id, typed: text, got: slip })
    }
  }
}

// --- the contract -------------------------------------------------------------------------------------------

export interface ContractOptions {
  /**
   * Parts that may repeat an answer more often than the rule allows, by "<template id>/<part id>": a part whose answer
   * can only be −1, 0 or 1. `max` is a share of the seeds that have the part.
   */
  repeats?: Record<string, { max: number; reason: string }>
  /** Numbers a rule card or catalog entry must print (273 in K = °C + 273). */
  cardNumbers?: { numbers: number[]; reason: string }
  /** Templates with fewer than 40 different problems in 60 seeds, by template id. */
  fewer?: Record<string, { atLeast: number; reason: string }>
  /** Declared mistakes that no template promises, by id. */
  unpromised?: Record<string, string>
}

interface Seen {
  seed: number
  draft: PartsDraft
  answer: PartsAnswer
}

interface Sweep {
  seen: Seen[]
  refusals: Refusal[]
  /** Seeds that found no problem at all, with the reasons. */
  empty: string[]
}

export function sweep(def: LessonWords, template: PartsTemplate, seeds: number): Sweep {
  const out: Sweep = { seen: [], refusals: [], empty: [] }
  for (let seed = 1; seed <= seeds; seed++) {
    const { drawn, refusals } = drawLesson(template, def, seed)
    for (const r of refusals) out.refusals.push(r)
    if (drawn) out.seen.push({ seed, ...drawn })
    else out.empty.push(`seed ${seed}: ${commonRefusals(refusals).join(' | ')}`)
  }
  return out
}

/** Numbers that are part of a rule rather than an example: a full turn, "per cent", "one", a square root of 2. */
const FACTS: readonly number[] = [0, 1, 2, 10, 90, 100, 180, 360]

export function strayNumbers(text: string, allowed: readonly number[]): string[] {
  const s = flat(text)
  return numbersIn(s)
    .filter((t) => !t.inName && !t.coefficient)
    .filter((t) => !allowed.some((a) => sameNumber(Math.abs(a), Math.abs(t.value))) && !/π/.test(s.slice(t.start, t.end)))
    .map((t) => s.slice(t.start, t.end))
}

/** What she might type that is not the answer, for checking that no reply gives the answer away. */
function nearTries(part: Part): PartEntries[] {
  const value = part.kind === 'exact' || part.kind === 'decimal' || part.kind === 'measured' || part.kind === 'reading' ? valueOf(part.answer) : null
  // A rate of 0.0010 mol/(L·s) exists: what is right is no wrong entry.
  const fixed = ['', '???', '1001', '-1001', '0.001'].filter((text) => value === null || Number.isNaN(Number(text)) || !text || !sameNumber(Number(text), value))
  const tries = fixed.map((text): PartEntries => ({ [part.id]: text }))
  if (value !== null) for (const v of [-value, value * 2, value / 2, value + 1, value * 10]) tries.push({ [part.id]: String(Number(v.toPrecision(6))) })
  if (part.kind === 'boxes') tries.push({}, entriesFor(part, part.boxes.map(() => '1001').join('; ')))
  return tries
}

/** The replies to wrong and unreadable entries that show an answer she has not given. */
export function tellingReplies(answer: PartsAnswer): string[] {
  const out: string[] = []
  answer.parts.forEach((part, i) => {
    for (const entries of nearTries(part)) {
      const typed = Object.values(entries).join('; ')
      const grade = gradePart(part, entries)
      if (grade.verdict === 'correct') {
        if (['', '???', '1001', '-1001', '0.001'].includes(typed) && part.kind !== 'reading') out.push(`${part.id} accepts “${typed}”`)
        continue
      }
      const said = grade.verdict === 'mistake' ? `${grade.witness}\n${grade.message}` : grade.message
      if (!said.trim()) out.push(`${part.id} says nothing to “${typed}”`)
      if (said.includes(part.wrongNote) || !typed) continue // the wrong note and the blank reply are checked elsewhere
      // A reply may quote what she typed; it may not tell her an answer she still has to find.
      if (!shows(typed, part) && answer.parts.slice(i).some((p) => shows(said, p) && !shows(typed, p))) out.push(`${part.id}, “${typed}”: “${said}” shows an answer`)
    }
  })
  return out
}

function tally(values: readonly string[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

/** Answers that come up too often, so that a student could guess: the share is of the seeds that have the part. */
export function repeatedAnswers(template: PartsTemplate, seen: readonly Seen[], options: ContractOptions): string[] {
  const out: string[] = []
  const ids = new Set(seen.flatMap((s) => s.answer.parts.map((p) => p.id)))
  for (const id of ids) {
    const parts = seen.flatMap((s) => s.answer.parts.filter((p) => p.id === id))
    const relaxed = options.repeats?.[`${template.id}/${id}`]
    const groups: { what: string; max: number; values: string[] }[] = []
    const picks = parts.filter((p): p is Extract<Part, { kind: 'choice' }> => p.kind === 'choice')
    const typed = parts.filter((p) => p.kind !== 'choice' && p.kind !== 'multi' && p.kind !== 'order')
    const sets = parts.filter((p) => p.kind === 'multi' || p.kind === 'order')
    if (picks.length > 0) {
      groups.push({ what: 'choice', max: 0.6, values: picks.map((p) => p.choices.find((c) => c.id === p.answer)!.text || p.answer) })
      groups.push({ what: 'place among the choices', max: 0.6, values: picks.map((p) => `number ${p.choices.findIndex((c) => c.id === p.answer) + 1}`) })
    }
    if (typed.length > 0) groups.push({ what: 'answer', max: 0.1, values: typed.map((p) => entryText(p, answerEntries(p))) })
    if (sets.length > 0) groups.push({ what: 'selection', max: 0.6, values: sets.map((p) => (Array.isArray(p.answer) ? p.answer.join(',') : p.answer)) })
    for (const g of groups) {
      // A part that only a rare variant has says nothing about guessing from a handful of seeds.
      if (g.values.length < 30) continue
      const [value, n] = tally(g.values)[0]!
      const max = relaxed?.max ?? g.max
      if (n / g.values.length > max) out.push(`part ${id}: the ${g.what} “${value}” comes up in ${n} of ${g.values.length} problems (at most ${Math.round(max * 100)} % allowed)`)
    }
  }
  return out
}

/** A variant the gate always turns away would silently never be seen: its text gives an answer away, or its slips clash. */
export function lostVariants({ seen, refusals }: Sweep): string[] {
  const kept = new Set(seen.map((s) => String(s.draft.params?.variant)))
  const turned = refusals.filter((r) => r.params?.variant !== undefined && !kept.has(String(r.params.variant)))
  return [...new Set(turned.map((r) => String(r.params!.variant)))].map((v) => `variant ${v} never passes: ${commonRefusals(turned.filter((r) => String(r.params!.variant) === v)).join(' | ')}`)
}

/** Where a value holds something JSON cannot carry: NaN, an infinity, a function. (-0 comes back as 0, which is harmless.) */
export function notJson(value: unknown, path = 'problem'): string[] {
  if (typeof value === 'number') return Number.isFinite(value) ? [] : [`${path} is ${value}`]
  if (typeof value === 'function' || typeof value === 'bigint' || typeof value === 'symbol') return [`${path} is a ${typeof value}`]
  if (value === null || typeof value !== 'object') return []
  if (value instanceof Map || value instanceof Set) return [`${path} is a Map or a Set`]
  return Object.entries(value).flatMap(([k, v]) => notJson(v, `${path}.${k}`))
}

function problemText(a: PartsAnswer): string {
  return JSON.stringify([a.prompt, a.display, a.figures, a.parts.map((p) => [p.ask, p.answer])])
}

/** Vitest prints a whole list badly; the first few lines are what an author needs. */
function expectNone(found: readonly string[]): void {
  expect(found.slice(0, 8)).toEqual([])
}

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}
const longRun = env.SWEEP === '1'

/** A problem as plain text, answers and slips included: what an author reads before anybody else does. */
export function writtenOut({ seed, draft, answer }: Seen): string {
  const lines = [`seed ${seed}: ${draft.title}${draft.params?.variant === undefined ? '' : ` (${String(draft.params.variant)})`}`, `  ${flat(answer.prompt)}`]
  for (const line of [...(answer.display ?? []), ...(answer.givens ?? [])]) lines.push(`  | ${flat(line)}`)
  for (const p of answer.parts) {
    lines.push(`  ${p.id}. ${p.label}: ${flat(p.ask ?? '')} -> ${showAnswer(p)}${p.unit ? ` ${p.unit}` : ''}`)
    for (const r of p.reveal) lines.push(`       ${flat(r)}`)
    for (const t of p.traps) lines.push(`     x ${t.id}: ${showEntry(p, t.answer)}. ${t.witness}`)
  }
  for (const step of draft.calc?.ti84 ?? []) lines.push(`     TI-84, ${step.title}: ${step.keys}`)
  return lines.join('\n')
}

/** Two problems of every variant, how often each variant came up, and what the gate turned away. */
function look({ seen, refusals }: Sweep): string {
  const shares = new Map<string, Seen[]>()
  for (const s of seen) {
    const v = String(s.draft.params?.variant ?? 'one kind')
    shares.set(v, [...(shares.get(v) ?? []), s])
  }
  const problems = [...shares.values()].flatMap((list) => list.slice(0, 2).map(writtenOut))
  const counts = [...shares].map(([v, list]) => `${v} ${list.length}`).join(', ')
  return [...problems, `variants: ${counts}`, `tries for each seed: ${(1 + refusals.length / Math.max(1, seen.length)).toFixed(2)}`, ...commonRefusals(refusals, 8).map((r) => `  ${r}`)].join('\n\n')
}

const SEEDS = longRun ? 2000 : 300

/** Each template is swept once in a test file: the contract and `solveAgain` look at the same problems. */
const sweeps = new Map<PartsTemplate, Sweep>()
function sweepOf(t: PartsTemplate): Sweep {
  const had = sweeps.get(t)
  if (had) return had
  const made = sweep(lessonOf(t.id)!, t, SEEDS)
  sweeps.set(t, made)
  return made
}

/** A lesson that is a module, or one that adds problem types to a module. */
type AnyLesson = LessonDef | ModuleExtension

function register(def: AnyLesson): ModuleId {
  if ('module' in def) {
    if (!lessonExtensions().includes(def)) extendModule(def)
    return def.module
  }
  if (lessonDef(def.id) !== def) defineLesson(def)
  return def.id as ModuleId
}

// --- solving it again from the words ------------------------------------------------------------------------

/** What an independent solution gives for one part: its full value, all its numbers, or the text she would type (a choice's id). */
export type Solved = number | readonly number[] | string

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

/** Why the independent solution and the lesson disagree about a part, or null. */
export function disagreement(part: Part, solved: Solved): string | null {
  const stored = showAnswer(part)
  if (typeof solved === 'string') return gradePart(part, entriesFor(part, solved)).verdict === 'correct' ? null : `solved “${solved}”, the lesson says “${stored}”`
  const own = part.kind === 'decimal' || part.kind === 'reading' ? [part.value] : (part.kind === 'point' && part.values) || (severalOf(part)?.targets ?? [targetOf(part)]).map((t) => t?.value ?? NaN)
  const hers = typeof solved === 'number' ? [solved] : [...solved]
  const [a, b] = part.kind === 'values' && !part.ordered ? [[...own].sort((x, y) => x - y), hers.sort((x, y) => x - y)] : [own, hers]
  // A measured answer is held only as its rounded text, and the engine is tested on its own.
  const same = part.kind === 'measured' ? Math.abs(own[0]! - hers[0]!) <= unitOf(part.answer) * 0.5000001 : a.length === b.length && a.every((v, i) => close(v, b[i]!))
  if (!same) return `solved ${hers.join(', ')}, the lesson says “${stored}”`
  if (part.kind !== 'decimal') return null
  const typed = part.places !== undefined ? fixed(hers[0]!, part.places) : toFigs(hers[0]!, part.figs!)
  return gradePart(part, { [part.id]: typed }).verdict === 'correct' ? null : `“${typed}” is not taken as right`
}

/**
 * Declares a test that solves every problem of a template again, from nothing but its printed words, with plain Math and
 * none of the lesson's own code. `solve` reads the prompt (`readNumbers`, `readTuples`, `readNamed`, `readPlain`) and
 * returns an answer for every part.
 */
export function solveAgain(def: AnyLesson, templateId: string, solve: (answer: PartsAnswer) => Record<string, Solved | undefined>): void {
  it(`${templateId}, solved again from its words`, () => {
    register(def)
    const { seen } = sweepOf(def.templates.find((t) => t.id === templateId)!)
    expect(seen.length).toBeGreaterThan(0)
    expectNone(
      seen.flatMap(({ seed, answer }) => {
        const solved = solve(answer)
        return answer.parts.flatMap((part) => {
          const own = solved[part.id]
          const issue = own === undefined ? 'was not solved' : disagreement(part, own)
          return issue ? [`seed ${seed}, part ${part.id}: ${issue} (${flat(answer.prompt)})`] : []
        })
      }),
    )
  }, 600_000)
}

/** The equalities of numbers in a problem's texts that are not true, its worked lines first. */
export function untrue(answer: PartsAnswer): string[] {
  return [
    ...answer.parts.flatMap((part) => falseLines(part.reveal).map((x) => `${part.id}, worked line: ${x}`)),
    ...[answer.prompt, ...(answer.givens ?? []), ...answer.parts.flatMap((p) => [p.ask ?? '', p.hint, p.nudge, p.wrongNote, ...p.traps.map((x) => x.witness)])].flatMap((text) => workOut(text).wrong),
  ]
}

/** Declares the standard tests for a lesson. Call it once at the top level of the lesson's test file. */
export function lessonContract(def: AnyLesson, options: ContractOptions = {}): void {
  describe(`lesson ${def.id}: the standard tests`, () => {
    const moduleId = register(def)
    const seeds = SEEDS
    const wordsOf = (t: PartsTemplate): LessonWords => lessonOf(t.id)!

    for (const t of def.templates) {
      describe(t.id, () => {
        it(`draws a good problem from each of ${seeds} seeds`, () => {
          const s = sweepOf(t)
          expectNone(s.empty)
          expectNone(s.seen.flatMap(({ seed, draft, answer }) => problemsOf(answer, wordsOf(t), draft).map((p) => `seed ${seed}: ${p}`)))
        }, 600_000)

        it('says nothing untrue: every equality of numbers in its texts is worked out', () => {
          expectNone(sweepOf(t).seen.flatMap(({ seed, answer }) => untrue(answer).map((p) => `seed ${seed}: ${p}`)))
        }, 600_000)

        it('needs no luck: no broken draw, no lost variant, few tries', () => {
          const s = sweepOf(t)
          expectNone([...new Set(s.refusals.filter((r) => r.lesson).map((r) => r.text))])
          expectNone(lostVariants(s))
          // A template that needs a quarter of its tries on average will some day run out of them for a student.
          expect(s.refusals.length / seeds, commonRefusals(s.refusals).join(' | ')).toBeLessThan(TRIES / 8)
        }, 600_000)

        if (env.LOOK === '1') it('is written out', () => console.log(`\n${t.id}\n\n${look(sweepOf(t))}`), 600_000)

        it('gives the same problem from the same seed, and the module passes it on', () => {
          const made = getModule(moduleId).templates.find((x) => x.id === t.id)!
          for (const seed of [1, 2, 3, 77, 123456789, 4294967295]) {
            const once = made.generate(seed, {})
            expect(made.generate(seed, {})).toEqual(once)
            expect(once.answer).toEqual(drawLesson(t, wordsOf(t), seed).drawn?.answer)
            // It is stored and sent as JSON, where these are lost.
            expect(notJson(once)).toEqual([])
          }
        }, 600_000)

        it('has enough different problems', () => {
          const first = sweepOf(t).seen.filter((s) => s.seed <= 60)
          const fewer = options.fewer?.[t.id]
          expect(new Set(first.map((s) => problemText(s.answer))).size, fewer?.reason).toBeGreaterThanOrEqual(fewer?.atLeast ?? 40)
        }, 600_000)

        it('has no answer worth guessing', () => {
          expectNone(repeatedAnswers(t, sweepOf(t).seen, options))
        }, 600_000)

        it('never gives an answer away in a reply', () => {
          expectNone(sweepOf(t).seen.slice(0, 60).flatMap(({ seed, answer }) => tellingReplies(answer).map((p) => `seed ${seed}: ${p}`)))
        }, 600_000)

        it('grades the slip it promises as that slip', () => {
          for (const { seed, answer } of sweepOf(t).seen) {
            const part = answer.parts.find((p) => p.id === answer.trapPart)!
            const grade = gradePart(part, trapEntries(part, part.traps.find((x) => x.id === answer.trap)!))
            expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `seed ${seed}`).toBe(answer.trap)
          }
        }, 600_000)
      })
    }

    it('promises every mistake it declares', () => {
      const promised = new Set(def.templates.flatMap((t) => sweepOf(t).seen.map((s) => s.answer.trap as string)))
      expectNone(Object.keys(def.mistakes).filter((id) => !promised.has(id) && !(options.unpromised && Object.hasOwn(options.unpromised, id))))
    }, 600_000)

    it('has a home for every monster and a prefix of its own', () => {
      const species = new Set<string>(SPECIES.map((s) => s.id))
      expectNone(Object.entries(def.mistakes).filter(([, m]) => !species.has(m.species)).map(([id, m]) => `${id}: there is no species ${m.species}`))
      const listed = lessonEntry(def.id)
      if (listed) {
        const { prefix } = listed
        expectNone(def.templates.filter((t) => !t.id.startsWith(`${prefix}.`)).map((t) => `template ${t.id} does not start with ${prefix}.`))
        expectNone(Object.keys(def.mistakes).filter((id) => !id.startsWith(`${prefix}_`)))
      }
    })

    it('teaches in clean words, with reserved examples only', () => {
      const allowed = [...RESERVED.map(readValue), ...FACTS, ...(options.cardNumbers?.numbers ?? [])]
      const texts = [
        ...def.cards.flatMap((c) => cardTexts(c).map((text) => ({ where: `card ${c.id}`, text }))),
        ...Object.keys(def.mistakes).flatMap((id) => {
          const info = ERROR_PATTERNS[id as ErrorPatternId]
          return [info.title, info.lesson, info.example].map((text) => ({ where: id, text }))
        }),
      ]
      expectNone(texts.flatMap(({ where, text }) => strayNumbers(text, allowed).map((n) => `${where} prints ${n}: “${text}”`)))
      expectNone(texts.flatMap(({ where, text }) => [englishIssue(text)].filter((x) => x !== null).map((x) => `${where}: ${x}`)))
      // An example that shows the slip first, marked ✗, is false there on purpose.
      expectNone(texts.filter(({ text }) => !text.includes('✗')).flatMap(({ where, text }) => workOut(text).wrong.map((x) => `${where}: ${x}`)))
      const about = [...('title' in def ? [def.title] : []), ...(def.blurb !== undefined ? [def.blurb] : []), ...def.templates.flatMap((t) => [t.title, t.description])]
      expectNone(about.flatMap((text) => [englishIssue(text)].filter((x): x is string => x !== null)))
    })
  })
}

/** For a test's own comparisons: two math texts that read the same once spaces and spelling are set aside. */
export function sameText(a: string, b: string): boolean {
  return tight(flat(a)) === tight(flat(b))
}
