/** ms.prefix: one conversion with the base unit, and one from prefix to prefix through the base unit. */
import { chainTask, givenNumber } from '@/content/chemistry/measure'
import { planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { factorTex, part, qty, shownText, tenSteps } from './write'

interface Prefix {
  symbol: string
  name: string
  /** The power of ten it stands for. The base unit itself is the empty prefix, 0. */
  power: number
}

const PREFIXES = {
  M: { symbol: 'M', name: 'mega', power: 6 },
  k: { symbol: 'k', name: 'kilo', power: 3 },
  d: { symbol: 'd', name: 'deci', power: -1 },
  c: { symbol: 'c', name: 'centi', power: -2 },
  m: { symbol: 'm', name: 'milli', power: -3 },
  µ: { symbol: 'µ', name: 'micro', power: -6 },
  n: { symbol: 'n', name: 'nano', power: -9 },
} as const satisfies Record<string, Prefix>

type Key = keyof typeof PREFIXES
type BaseUnit = 'm' | 'g' | 'L' | 's'

const NAMES: Record<BaseUnit, string> = { m: 'meters', g: 'grams', L: 'liters', s: 'seconds' }

/** Pairs of units people really meet together. The deciliter stands for all of deci, which is rare. */
const PAIRS: Record<BaseUnit, readonly (readonly [Key, Key])[]> = {
  m: [['k', 'c'], ['k', 'm'], ['c', 'm'], ['c', 'µ'], ['m', 'µ'], ['m', 'n'], ['µ', 'n'], ['c', 'n'], ['M', 'k']],
  g: [['k', 'm'], ['k', 'c'], ['k', 'µ'], ['m', 'µ'], ['c', 'm'], ['µ', 'n'], ['m', 'n'], ['c', 'µ']],
  L: [['M', 'k'], ['k', 'm'], ['d', 'm'], ['m', 'µ'], ['c', 'm'], ['µ', 'n'], ['k', 'c']],
  s: [['m', 'µ'], ['µ', 'n'], ['m', 'n']],
}
const SINGLES: Record<BaseUnit, readonly Key[]> = {
  m: ['k', 'k', 'c', 'c', 'm', 'm', 'µ', 'n', 'M'],
  g: ['k', 'k', 'm', 'm', 'm', 'µ', 'µ', 'n', 'c'],
  L: ['m', 'm', 'm', 'µ', 'µ', 'd', 'c', 'k', 'M'],
  s: ['m', 'm', 'µ', 'µ', 'n'],
}

/** "Change 385 mg to g": '' is the base unit without a prefix. */
export interface Conversion {
  text: string
  base: BaseUnit
  from: Key | ''
  to: Key | ''
}

interface Side extends Conversion {
  p: Prefix
  q: Prefix
  fromUnit: string
  toUnit: string
}

const prefixOf = (key: Key | ''): Prefix => (key === '' ? { symbol: '', name: '', power: 0 } : PREFIXES[key])
const sideOf = (c: Conversion): Side => ({ ...c, p: prefixOf(c.from), q: prefixOf(c.to), fromUnit: `${c.from}${c.base}`, toUnit: `${c.to}${c.base}` })
const toWords = (c: Side): string => `${c.q.name}${NAMES[c.base]} (${c.toUnit})`
const powerText = (n: number): string => (n <= 3 ? `1${'0'.repeat(n)}` : `10^${n}`)

/** The step between a prefix and the base unit as a fraction: 1000 m over 1 km, or 1 g over 1000 mg. */
function stepTex(p: Prefix, base: BaseUnit, toBase: boolean): string {
  const own: [string, string] = p.power < 0 ? [powerText(-p.power), `${p.symbol}${base}`] : ['1', `${p.symbol}${base}`]
  const plain: [string, string] = p.power < 0 ? ['1', base] : [powerText(p.power), base]
  return toBase ? factorTex(...plain, ...own) : factorTex(...own, ...plain)
}

const times = (text: string, n: number): SigFigTask => chainTask(text, ...tenSteps(n, 'defined by the prefix'))

/** Answers of 10 000 and more are written with a power of ten here: the powers are what this problem type is about. */
const BOOK = 10_000

const HINT = 'Keep the significant figures. For a very large or very small number, the power of ten goes in its own box.'
const CANCEL = 'The unit you start with has to cancel, so it belongs on the opposite side of the fraction.'

export function prefixDraft(first: Conversion, second: Conversion): PartsDraft {
  const a = sideOf(first)
  const b = sideOf(second)
  const taskA = times(a.text, a.p.power - a.q.power)
  const taskB = times(b.text, b.p.power - b.q.power)
  const middle = shownText(times(b.text, b.p.power), BOOK)
  const toBase = a.to === ''
  // Prefixes that mirror each other (kilo and milli): one step the wrong way brings the given number back.
  const mirrored = b.p.power + b.q.power === 0
  return {
    title: 'Metric prefixes',
    prompt: `Two measurements need new units: $${a.text}$ ${a.fromUnit} and $${b.text}$ ${b.fromUnit}.`,
    parts: [
      part(
        {
          id: 'a',
          label: 'First measurement',
          ask: `Change $${a.text}$ ${a.fromUnit} to ${toWords(a)}.`,
          hint: HINT,
          unit: a.toUnit,
          nudge: 'Which of the two units is bigger? It takes fewer of the big ones to make the same amount.',
          ruleCard: 'ms-prefixes',
          reveal: [`$${qty(a.text, a.fromUnit)} \\times ${stepTex(toBase ? a.p : a.q, a.base, toBase)} = ${qty(shownText(taskA, BOOK), a.toUnit)}$`],
          wrongNote: 'Look up the power of ten the prefix stands for, then count how many places the decimal point moves.',
        },
        taskA,
        [{ id: 'ms_factor_inverted', task: times(a.text, a.q.power - a.p.power), witness: `You used the conversion factor upside down. ${CANCEL}` }],
        BOOK,
      ),
      part(
        {
          id: 'b',
          label: 'Second measurement',
          ask: `Change $${b.text}$ ${b.fromUnit} to ${toWords(b)}.`,
          hint: HINT,
          unit: b.toUnit,
          nudge: 'Neither unit is the base unit. Go to the base unit first, and from there to the unit you want.',
          ruleCard: 'ms-prefixes',
          reveal: [
            `$${qty(b.text, b.fromUnit)} \\times ${stepTex(b.p, b.base, true)} = ${qty(middle, b.base)}$`,
            `$${qty(middle, b.base)} \\times ${stepTex(b.q, b.base, false)} = ${qty(shownText(taskB, BOOK), b.toUnit)}$`,
          ],
          wrongNote: 'Take it one prefix at a time, and check in each step that the old unit cancels.',
        },
        taskB,
        [
          // First in the list: from milli to micro, two factors upside down give the base unit too, and this note is true either way.
          { id: 'ms_stopped_at_base', task: times(b.text, b.p.power), witness: `Your number is still in ${NAMES[b.base]}. One more step takes it to the unit the question asks for.` },
          { id: 'ms_factor_inverted', task: times(b.text, b.q.power - b.p.power), witness: `You used the conversion factors upside down. ${CANCEL}` },
          !mirrored && { id: 'ms_factor_inverted', task: times(b.text, b.p.power + b.q.power), witness: `Your step to ${NAMES[b.base]} is fine, but the factor after it is upside down.` },
          !mirrored && { id: 'ms_factor_inverted', task: times(b.text, -b.p.power - b.q.power), witness: `The factor that takes you to ${NAMES[b.base]} is upside down.` },
        ],
        BOOK,
      ),
    ],
    params: { a: `${a.text} ${a.fromUnit} to ${a.toUnit}`, b: `${b.text} ${b.fromUnit} to ${b.toUnit}`, variant: toBase ? 'to the base unit' : 'from the base unit' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** A measurement with two to four figures, written without a power of ten. */
function size(rng: Rng): string {
  const [lo, hi] = rng.pick([[0.0101, 0.0999], [0.101, 0.999], [1.01, 9.99], [1.01, 9.99], [10.1, 99.9], [101, 999], [101, 999]] as const)
  return givenNumber(rng, hi > 100 ? 3 : rng.pick([2, 3, 3, 3, 4]), lo, hi)
}

/** Results stay between a billionth and a billion. */
function inRange(c: Conversion): boolean {
  const v = Number(c.text) * 10 ** (prefixOf(c.from).power - prefixOf(c.to).power)
  return v >= 1e-9 && v <= 1e9
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { toBase: 60, fromBase: 40 })
  const [base, other] = rng.pick([['m', 'g'], ['g', 'm'], ['g', 'L'], ['L', 'g'], ['m', 'L'], ['L', 'm'], ['s', 'm'], ['m', 's'], ['s', 'g'], ['L', 's']] as const)
  const one = rng.pick(SINGLES[base])
  const [p, q] = rng.pick(PAIRS[other])
  const down = rng.chance(0.5)
  const first: Conversion = { text: size(rng), base, from: plan === 'toBase' ? one : '', to: plan === 'toBase' ? '' : one }
  const second: Conversion = { text: size(rng), base: other, from: down ? p : q, to: down ? q : p }
  return inRange(first) && inRange(second) ? prefixDraft(first, second) : null
}

export const PREFIX: PartsTemplate = {
  id: 'ms.prefix',
  title: 'Metric prefixes',
  description: 'Change a measurement from one metric prefix to another, from mega down to nano, by way of the base unit.',
  draw,
}
