/**
 * What the chapter 12 problem types share (this folder and limitingReactants): the reaction pools, a "trip" from one
 * substance to another as a task for the sig-fig engine, what each slip gives on that trip, and the words around it.
 * It registers nothing, so the other lesson may import it.
 */
import { formulaDisplay } from '@/engine'
import { CONSTANTS, measuredProblem } from '@/content/chemistry/constants'
import { equationText, moleRatio, reactantsOf, tableReactions, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { atomCounts, atomicMassList, atomicMassOf, molarMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, honestRoutes, type Step } from '@/content/chemistry/measure'
import { agreeing, measuredPart, type MeasuredBase, type MeasuredSlip } from '@/content/parts/grade'
import { HINTS } from '@/content/parts/format'
import type { Part } from '@/content/parts/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'

// ---------------------------------------------------------------------------
// Pools: derived from chapter 11's table, pinned by a test
// ---------------------------------------------------------------------------

const all = tableReactions()
const without = (...ids: string[]) => all.filter((r) => !ids.includes(r.id))

/** Reactions whose coefficients are not all 1: in the others a mole ratio cannot be got wrong. */
export const RATIO_POOL: readonly ChemReaction[] = all.filter((r) => r.species.some((s) => s.coefficient !== 1))
export const MASS_POOL: readonly ChemReaction[] = without('d.h2co3', 'c.p4o10')
export const LIMIT_POOL: readonly ChemReaction[] = all.filter((r) => reactantsOf(r).length === 2)

/** Written as gases in the table, but not safely gases at 0 °C and 1 atm, so never measured in liters here. */
const NOT_AT_STP = ['H2O', 'SO3', 'C4H8']
export const isGas = (s: ChemSpecies): boolean => s.state === 'g' && !NOT_AT_STP.includes(s.formula)
export const gasesOf = (r: ChemReaction): ChemSpecies[] => r.species.filter(isGas)
export const GAS_POOL: readonly ChemReaction[] = MASS_POOL.filter((r) => gasesOf(r).length > 0 && r.id !== 'b.c4h8')

// ---------------------------------------------------------------------------
// Choices that belong to the seed
// ---------------------------------------------------------------------------

/**
 * A yes or no that stays the same on every try of a seed, like `planOf` but for a second question beside the variant. Drawn
 * from `rng`, the answer that is harder to find numbers for would come up too seldom.
 */
export function coin(seed: number, question: number, share: number): boolean {
  return makeRng(mixSeed(seed, 0x5700 + question)).chance(share)
}

// ---------------------------------------------------------------------------
// A trip through the equation
// ---------------------------------------------------------------------------

export type Unit = 'g' | 'mol' | 'L'

const MASSES = new Map<string, string>()
/** `molarMassOf`, worked out once for a formula: a draw asks for it hundreds of times. */
export function molar(formula: string): string {
  const known = MASSES.get(formula) ?? molarMassOf(formula)
  MASSES.set(formula, known)
  return known
}

/** So much of one substance, and how much of another goes with it. */
export interface Trip {
  r: ChemReaction
  given: string
  from: Unit
  have: ChemSpecies
  to: Unit
  want: ChemSpecies
}

type Way = Step<'*' | '/'>[]

const perMole = (s: ChemSpecies, unit: Unit) => (unit === 'g' ? molar(s.formula) : CONSTANTS.molarVolume)
const into = (s: ChemSpecies, unit: Unit): Way => (unit === 'mol' ? [] : [['/', perMole(s, unit)]])
const outOf = (s: ChemSpecies, unit: Unit): Way => (unit === 'mol' ? [] : [['*', perMole(s, unit)]])
/** Liters to liters: 22.4 would only cancel, and it is good to three figures. */
const direct = (t: Trip): boolean => t.from === 'L' && t.to === 'L'

/** What is done to the given number, for a longer calculation that goes on from there. */
export function tripSteps(t: Trip): Way {
  const ratio = moleRatio(t.r, t.have, t.want)
  return direct(t) ? ratio : [...into(t.have, t.from), ...ratio, ...outOf(t.want, t.to)]
}

export const tripTask = (t: Trip): SigFigTask => chainTask(t.given, ...tripSteps(t))

/** Moles of what she has. */
export const startMoles = (t: Trip): SigFigTask => chainTask(t.given, ...into(t.have, t.from))

/** An answer she can write without a doubt: fair to round, and not a whole number padded with zeros (1120 for three figures). */
export const cleanAnswer = (task: SigFigTask): boolean => measuredProblem(task) === '' && !/^\d+0$/.test(answerText(task))

/** The significant figures of a drawn number or an answer; both are written so that every digit from the first nonzero one counts. */
export const figuresIn = (text: string): number => text.replace(/^[0.]+|\./g, '').length

/** The same moles from the printed masses and from the unrounded ones. */
export function startAgrees(t: Trip): boolean {
  const task = startMoles(t)
  return cleanAnswer(task) && agreeing(task, honestRoutes(task, { masses: t.from === 'g' ? [t.have.formula] : [] }))
}

/** How many figures a mass of these substances can be asked to: hydrogen's 2.02 g/mol has only three. */
export const figsFor = (figs: number, ...species: ChemSpecies[]): number => (species.some((s) => s.formula === 'H2') ? 3 : figs)

/**
 * Whether two careful students get the same last digit: one keeps every digit, one rounds the moles on the way (to the
 * figures of the answer, or one more), one uses the periodic table's unrounded masses.
 */
export function tripAgrees(t: Trip): boolean {
  const task = tripTask(t)
  if (!cleanAnswer(task)) return false
  const ratio = moleRatio(t.r, t.have, t.want)
  const carried: SigFigTask[] = []
  if (!direct(t)) {
    if (t.from !== 'mol') for (const guard of [0, 1]) carried.push(chainTask(answerText(startMoles(t), guard), ...ratio, ...outOf(t.want, t.to)))
    if (t.to !== 'mol') for (const guard of [0, 1]) carried.push(chainTask(answerText(tripTask({ ...t, to: 'mol' }), guard), ...outOf(t.want, t.to)))
  }
  const masses = direct(t) ? [] : [...(t.from === 'g' ? [t.have.formula] : []), ...(t.to === 'g' ? [t.want.formula] : [])]
  return agreeing(task, [...carried, ...honestRoutes(task, { masses })])
}

// ---------------------------------------------------------------------------
// Slips
// ---------------------------------------------------------------------------

const PAIRS = new Map([
  ['H2', 'hydrogen'],
  ['N2', 'nitrogen'],
  ['O2', 'oxygen'],
  ['Cl2', 'chlorine'],
  ['Br2', 'bromine'],
])

/** One atom's mass of an element that is found in pairs. */
export const singleMass = (s: ChemSpecies): string | null => (PAIRS.has(s.formula) ? atomicMassOf([...atomCounts(s.formula).keys()][0]!) : null)
export const singleWitness = (s: ChemSpecies): string => `For ${show(s)} you used the mass of a single ${PAIRS.get(s.formula)} atom, but the formula has a pair of them.`

/** A slip, and how it reads when another one leads to the same number: "turning the mole ratio over". */
export interface Slip extends MeasuredSlip {
  way?: string
}

export const singleWay = (s: ChemSpecies): string => `taking the mass of a single ${PAIRS.get(s.formula)} atom for ${show(s)}`

const UNIT_WORD = { g: 'grams', mol: 'moles', L: 'liters' } as const
export const unitWord = (unit: Unit): string => UNIT_WORD[unit]

/** What each slip gives on this trip, the most telling first: when two give the same number, the first one stays. */
export function tripSlips(t: Trip): Slip[] {
  const { r, given, from, to, have, want } = t
  const ratio = moleRatio(r, have, want)
  const turned = moleRatio(r, want, have)
  const start = direct(t) ? [] : into(have, from)
  const end = direct(t) ? [] : outOf(want, to)
  const [A, B] = [show(have), show(want)]
  const chain = (...ways: Way[]): SigFigTask => chainTask(given, ...ways.flat())
  const plain = `${unitWord(from)} of ${A}`
  const out: Slip[] = [
    { id: 'sto_ratio_flipped', task: chain(start, turned, end), witness: `You turned the mole ratio over: the coefficient of ${A} went on top and the coefficient of ${B} went below.`, way: 'turning the mole ratio over' },
    {
      id: 'sto_ratio_left_out',
      task: chain(start, [['*', { text: '1', exact: true }]], end),
      witness: from === 'L' && to === 'L' ? `You kept the liters of ${A} for ${B}, as if the two trade one for one.` : `You kept the moles of ${A} for ${B}, as if the two trade one for one. The coefficients never came in.`,
      way: 'leaving the coefficients out',
    },
  ]
  if (from === 'g') out.push({ id: 'sto_grams_in_ratio', task: chain(ratio), witness: `You put the ${plain} straight into the mole ratio, without turning them into moles.`, way: `putting the ${plain} straight into the mole ratio` })
  if (to !== 'mol' && !direct(t)) out.push({ id: 'mo_stopped_at_moles', task: chain(start, ratio), witness: `That is the moles of ${B}. You stopped one step before the ${unitWord(to)}.`, way: `stopping at the moles of ${B}` })
  if (from === 'L' && !direct(t)) out.push({ id: 'mo_molar_volume_inverted', task: chain([['*', CONSTANTS.molarVolume]], ratio, end), witness: `You multiplied the liters of ${A} by the molar volume on the way to moles.`, way: `multiplying the liters of ${A} by the molar volume` })
  if (to === 'L' && !direct(t)) out.push({ id: 'mo_molar_volume_inverted', task: chain(start, ratio, [['/', CONSTANTS.molarVolume]]), witness: `You divided the moles of ${B} by the molar volume on the way to liters.`, way: `dividing the moles of ${B} by the molar volume` })
  // Before the coefficient slip: 2NaCl → Cl₂ gives one number for both, and the single atom is the more common of the two.
  const [one, other] = [from === 'g' ? singleMass(have) : null, to === 'g' ? singleMass(want) : null]
  if (one) out.push({ id: 'mo_diatomic_single', task: chain([['/', one]], ratio, end), witness: singleWitness(have), way: singleWay(have) })
  if (other) out.push({ id: 'mo_diatomic_single', task: chain(start, ratio, [['*', other]]), witness: singleWitness(want), way: singleWay(want) })
  if (from === 'g' && to === 'g') {
    const twice = (s: ChemSpecies) => `You used the coefficient of ${show(s)} twice: once in the mole ratio, and once more on its molar mass.`
    const twiceWay = (s: ChemSpecies) => `using the coefficient of ${show(s)} a second time, on its molar mass`
    if (want.coefficient > 1) out.push({ id: 'sto_coefficient_in_mass', task: chain(start, ratio, end, [['*', { text: String(want.coefficient), exact: true }]]), witness: twice(want), way: twiceWay(want) })
    if (have.coefficient > 1) out.push({ id: 'sto_coefficient_in_mass', task: chain(start, ratio, end, [['/', { text: String(have.coefficient), exact: true }]]), witness: twice(have), way: twiceWay(have) })
  }
  if (from === 'g') out.push({ id: 'mo_molar_mass_inverted', task: chain([['*', molar(have.formula)]], ratio, end), witness: `You multiplied the grams of ${A} by its molar mass on the way to moles.`, way: `multiplying the grams of ${A} by its molar mass` })
  return out
}

/**
 * A measured part whose slips may copy a number the prompt prints. Leaving the ratio out of a moles question IS copying the
 * given number, so that is no accident. The kit keeps the first of two slips with the same number; the note then names both,
 * because nobody can tell which of the two she made.
 */
export function numberPart(base: Omit<MeasuredBase, 'hint'> & { hint?: string }, task: SigFigTask, slips: readonly Slip[], printed: readonly string[] = []): Part {
  const part = measuredPart({ hint: HINTS.measured, ...base }, task, slips)
  const copies = printed.map(Number)
  for (const trap of part.traps) if (copies.includes(Number(trap.answer))) trap.given = true
  const named = (p: ReturnType<typeof measuredPart>) => [...p.traps, ...(p.moreTraps ?? [])]
  const kept = named(part).map((trap) => ({ trap, ways: [slips.find((s) => s.witness === trap.witness)?.way] }))
  for (const s of slips) {
    if (s.way === undefined || kept.some((k) => k.ways.includes(s.way))) continue
    const own = named(measuredPart({ hint: HINTS.measured, ...base }, task, [s]))[0]
    kept.find((k) => k.trap.answer === own?.answer && k.ways[0] !== undefined)?.ways.push(s.way)
  }
  for (const { trap, ways } of kept) if (ways.length > 1) trap.witness = `That number comes from ${ways.join(', or from ')}. Check both steps.`
  return part
}

/**
 * An earlier answer typed once more, as a slip: worked out in full, or else as it stands in her earlier box. 16.599 has a 5
 * next when it is cut to two figures and would not stand among the traps, but what she types is 16.6.
 */
export const sameAgain = (earlier: SigFigTask): Pick<MeasuredSlip, 'task' | 'value'>[] => [{ task: earlier }, { value: Number(answerText(earlier)) }]

/** Whether a part has a name for this slip on its numbers. */
export const names = (part: Part, id: string): boolean => part.traps.some((trap) => trap.id === id)

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

export const show = (s: ChemSpecies): string => formulaDisplay(s.formula)
export const amount = (text: string, unit: Unit, s: ChemSpecies): string => `${text} ${unit} of ${show(s)}`
export const equationLine = (r: ChemReaction, form: 'balanced' | 'skeleton' = 'balanced'): string => equationText(r, { form })

/** "Atomic masses in g/mol: Al 26.98, Cl 35.45". */
export const massesLine = (...species: ChemSpecies[]): string => `Atomic masses in g/mol: ${atomicMassList(...species.map((s) => s.formula))}`

/** "3 × 40.08 + 2 × 30.97 + 8 × 16.00 = 310.18 g/mol" */
function massSum(s: ChemSpecies): string {
  const atoms = [...atomCounts(s.formula)].map(([symbol, n]) => `${n === 1 ? '' : `${n} × `}${atomicMassOf(symbol)}`)
  return atoms.length === 1 && !atoms[0]!.includes('×') ? `${atoms[0]} g/mol` : `${atoms.join(' + ')} = ${molar(s.formula)} g/mol`
}

/** The worked line for the molar masses of these substances. */
export function molarMassLine(...species: ChemSpecies[]): string {
  return `Molar mass${species.length > 1 ? 'es' : ''}: ${species.map((s) => `${show(s)} ${massSum(s)}`).join('; ')}.`
}

export const ratioWords = (have: ChemSpecies, want: ChemSpecies): string => `(${want.coefficient} mol ${show(want)} ÷ ${have.coefficient} mol ${show(have)})`

/** The worked line of a trip: "5.396 g ÷ 26.98 g/mol × (3 mol Cl₂ ÷ 2 mol Al) × 70.90 g/mol = 21.27 g of Cl₂". */
export function tripLine(t: Trip): string {
  const { from, to, have, want } = t
  const per = (s: ChemSpecies, unit: Unit) => (unit === 'g' ? `${molar(s.formula)} g/mol` : '22.4 L/mol')
  const ratio = direct(t) ? `(${want.coefficient} L ${show(want)} ÷ ${have.coefficient} L ${show(have)})` : ratioWords(have, want)
  const steps = [`${t.given} ${from}`, ...(from === 'mol' || direct(t) ? [] : [`÷ ${per(have, from)}`]), `× ${ratio}`, ...(to === 'mol' || direct(t) ? [] : [`× ${per(want, to)}`])]
  return `${steps.join(' ')} = ${answerText(tripTask(t))} ${to} of ${show(want)}.`
}

/** The worked lines of a trip, with the molar masses it needs in front. */
export function tripReveal(t: Trip): string[] {
  const weighed = [...(t.from === 'g' ? [t.have] : []), ...(t.to === 'g' ? [t.want] : [])]
  return [...(weighed.length > 0 ? [molarMassLine(...weighed)] : []), tripLine(t)]
}

/** What happens to an amount she is given: "5.396 g of Al reacted completely with Cl₂", "2.28 mol of O₂ formed". */
export function happens(r: ChemReaction, given: string, unit: Unit, s: ChemSpecies): string {
  const what = amount(given, unit, s)
  if (s.side === 'product') return `${what} formed`
  const [other] = reactantsOf(r).filter((x) => x !== s)
  if (!other) return `${what} broke down completely`
  if (r.type === 'combustion' && other.formula === 'O2') return `${what} burned completely in O₂`
  return `${what} reacted completely with ${show(other)}`
}

/** The question for a trip: "how many grams of Cl₂ did that take?". */
export function asksFor({ to, have, want }: Pick<Trip, 'to' | 'have' | 'want'>): string {
  const what = `how many ${unitWord(to)} of ${show(want)}`
  if (want.side === 'product') return have.side === 'product' ? `${what} formed along with it?` : `${what} formed?`
  return `${what} did that take?`
}

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** Two runs of one reaction in one prompt: how each is told, and how each is asked about. */
export interface Runs {
  one: string
  two: string
  first: string
  second: string
}
const RUNS: readonly Runs[] = [
  { one: 'In the first run, ', two: 'In the second run, ', first: 'First run: ', second: 'Second run: ' },
  { one: 'On Monday, ', two: 'On Tuesday, ', first: 'Monday: ', second: 'Tuesday: ' },
  { one: 'In flask A, ', two: 'In flask B, ', first: 'Flask A: ', second: 'Flask B: ' },
  { one: 'In the morning, ', two: 'In the afternoon, ', first: 'Morning: ', second: 'Afternoon: ' },
]
export const pickRuns = (rng: Rng): Runs => rng.pick(RUNS)

/** Every ordered pair of different substances of a reaction that fits. */
export function pairsOf(r: ChemReaction, fits: (have: ChemSpecies, want: ChemSpecies) => boolean): [ChemSpecies, ChemSpecies][] {
  return r.species.flatMap((have) => r.species.filter((want) => want !== have && fits(have, want)).map((want): [ChemSpecies, ChemSpecies] => [have, want]))
}

/** A mass that is about this many moles, from 0.05 to 5, small amounts as often as large ones; at most 400 g. */
export function massNear(rng: Rng, s: ChemSpecies, figs: number, lo = 0.05, hi = 5): string {
  const M = Number(molar(s.formula))
  const top = Math.min(hi, 400 / M)
  const moles = lo * (top / lo) ** rng.next()
  return givenNumber(rng, figs, Math.max(lo * M, moles * M * 0.94), Math.min(top * M, moles * M * 1.06))
}
