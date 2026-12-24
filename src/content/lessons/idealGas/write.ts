/**
 * What the problem types of idealGas share: the gases, and PV = nRT solved for any of its letters as a task for the
 * sig-fig engine, with what each slip gives on the same numbers and the other honest ways to the same answer.
 */
import { CONSTANTS } from '@/content/chemistry/constants'
import { atomCounts, atomicMassOf, fullMolarMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, kelvin, kelvinFull, type Num } from '@/content/chemistry/measure'
import { SUBSTANCES } from '@/content/modules/moles/facts'
import { celsius, choose, kelvinShown, toAtm, undo, type Pressure, type PressureUnit, type Way } from '@/content/lessons/gasLaws/write'
import { cleanAnswer, molar } from '@/content/lessons/stoichiometry/write'
import { agreeing, gradePart, type MeasuredSlip } from '@/content/parts/grade'
import type { PartsDraft } from '@/content/parts/types'
import { formulaDisplay } from '@/engine'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'

// ---------------------------------------------------------------------------
// Gases
// ---------------------------------------------------------------------------

export interface GasRow {
  formula: string
  name: string
}
/** The gases of chapter 10's table. Fluorine is left out: chapter 11 keeps it for its rule cards. */
export const GASES: readonly GasRow[] = SUBSTANCES.filter((s) => s.state === 'gas' && s.key !== 'F2').map((s) => ({ formula: s.key, name: s.name }))
export const NEON: GasRow = { formula: 'Ne', name: 'neon' }
export const gasOf = (formula: string): GasRow => [...GASES, NEON].find((g) => g.formula === formula)!

/** The coldest at which these are still gases at 1.3 atm. The others stay gases at every temperature drawn here. */
const COLDEST: Readonly<Record<string, number>> = { SO2: 0, NH3: -25, Cl2: -25, C3H8: -33 }
/** Whether this is a gas at all under these conditions: propane at 5 atm and −20 °C is a liquid. */
export function staysGas(g: GasRow, atm: number, t: number): boolean {
  const coldest = COLDEST[g.formula]
  return coldest === undefined || (atm <= 1.35 ? t >= coldest : atm <= 2.5 && t >= 15)
}

/** Gases that sit in one container without reacting. */
export const CALM: readonly GasRow[] = ['He', 'Ne', 'N2', 'O2', 'CO2'].map(gasOf)

export const symbol = (g: GasRow): string => formulaDisplay(g.formula)
/** "carbon dioxide (CO₂)" */
export const called = (g: GasRow): string => `${g.name} (${symbol(g)})`

// ---------------------------------------------------------------------------
// PV = nRT
// ---------------------------------------------------------------------------

/** What is known of one gas at one moment. `n` and `M` may be calculations of their own (grams ÷ molar mass). */
export interface GasState {
  p?: Pressure
  /** The unit a pressure is asked in. */
  askedIn?: PressureUnit
  v?: string
  t?: string
  n?: Way
  /** Grams of the gas, and its molar mass, for the two formulas of `ig.molarMass`. */
  m?: string
  M?: string
}
type Letter = 'P' | 'V' | 'n' | 'R' | 'T' | 'm' | 'M'
/** What is multiplied and what it is divided by: n = PV/RT is ['PV', 'RT']. The first letter of the top starts the chain. */
export type Solved = readonly [top: string, bottom: string]

export const unitOfState = (s: GasState): PressureUnit => s.p?.unit ?? s.askedIn ?? 'atm'
/** The R that goes with a pressure unit; mmHg has to become atm first. */
export const constantFor = (unit: PressureUnit) => (unit === 'kPa' ? CONSTANTS.gasKPa : CONSTANTS.gasAtm)
const otherConstant = (unit: PressureUnit) => (unit === 'kPa' ? CONSTANTS.gasAtm : CONSTANTS.gasKPa)

/** What one slip or one other honest route puts in place of the usual values. */
interface Change {
  R?: Num
  T?: string
  /** Steps that bring the pressure to the unit of R. */
  toR?: Way
}

function valueOfLetter(letter: Letter, s: GasState, change: Change): Way {
  const unit = unitOfState(s)
  switch (letter) {
    case 'P':
      return [['*', s.p!.text], ...(change.toR ?? (unit === 'mmHg' ? toAtm(unit) : []))]
    case 'V':
      return [['*', s.v!]]
    case 'n':
      return s.n!
    case 'R':
      return [['*', change.R ?? constantFor(unit)]]
    case 'T':
      return [['*', change.T ?? kelvin(s.t!)]]
    case 'm':
      return [['*', s.m!]]
    case 'M':
      return [['*', s.M!]]
  }
}

/** The whole calculation as steps, starting with a ×. An asked pressure is brought to its own unit at the end. */
export function stepsFor([top, bottom]: Solved, s: GasState, change: Change = {}, after: Way = []): Way {
  const letters = (word: string) => [...word] as Letter[]
  const back: Way = s.askedIn && !s.p ? undo(change.toR ?? (s.askedIn === 'mmHg' ? toAtm('mmHg') : [])) : []
  return [...letters(top).flatMap((l) => valueOfLetter(l, s, change)), ...letters(bottom).flatMap((l) => undo(valueOfLetter(l, s, change))), ...back, ...after]
}

const taskOf = ([first, ...rest]: Way): SigFigTask => chainTask(first![1], ...rest)
const ONE = { text: '1', exact: true, note: 'counted' } as const

/** A quantity from PV = nRT; `after` goes on from there (moles of the gas to grams of something else). */
export const gasTask = (f: Solved, s: GasState, after: Way = []): SigFigTask => taskOf(stepsFor(f, s, {}, after))

const uses = (f: Solved, letter: Letter): boolean => f.join('').includes(letter)

/** What each slip gives, the most telling first. `inverted` is left out where a slip of the problem's own takes its place. */
export function gasSlips(f: Solved, s: GasState, after: Way = [], inverted = true): MeasuredSlip[] {
  const unit = unitOfState(s)
  const asked = s.p === undefined && s.askedIn !== undefined
  const slip = (change: Change) => taskOf(stepsFor(f, s, change, after))
  const out: MeasuredSlip[] = []
  if (unit === 'mmHg') out.push({ id: 'ig_mmhg_with_r', task: slip({ toR: [] }), witness: asked ? `With ${CONSTANTS.gasAtm.text} the pressure comes out in atm. That is where you stopped, and the question asks for mmHg.` : `You put ${s.p!.text} mmHg next to ${CONSTANTS.gasAtm.text}, and that R only knows atm.` })
  out.push({ id: 'ig_wrong_r', task: slip({ R: otherConstant(unit) }), witness: `You used ${otherConstant(unit).text}, the R that goes with ${unit === 'kPa' ? 'atm' : 'kPa'}. That is not the pressure unit you were working in.` })
  if (uses(f, 'T') && Number(s.t) > 0) out.push({ id: 'gas_celsius_used', task: slip({ T: s.t! }), witness: `You put ${celsius(s.t!)} in for T as it is. In PV = nRT the temperature is in kelvin.` })
  if (inverted) out.push({ id: 'ig_ideal_inverted', task: chainTask(ONE, ...undo(stepsFor(f, s, {}, after))), witness: 'Your fraction is upside down: what belongs on top went below, and what belongs below went on top.' })
  return out
}

/**
 * The same calculation by the other honest routes: R to three figures, 273.15, the other R with the pressure changed to its
 * unit, and the periodic table's unrounded masses.
 */
export function gasRoutes(f: Solved, s: GasState, after: Way = []): SigFigTask[] {
  const unit = unitOfState(s)
  const R = constantFor(unit)
  const toOther: Way = unit === 'kPa' ? toAtm('kPa') : [...toAtm(unit), ['*', CONSTANTS.kPaPerAtm]]
  const changes: Change[] = [{ R: R.others[0]! }, { R: otherConstant(unit), toR: toOther }]
  if (uses(f, 'T')) changes.push({ T: kelvinFull(s.t!) }, { T: kelvinFull(s.t!), R: R.others[0]! })
  return changes.map((c) => taskOf(stepsFor(f, s, c, after)))
}

/** Every honest route gives the same digits, and the answer can be written without a doubt. */
export function gasAgrees(f: Solved, s: GasState, others: readonly SigFigTask[] = [], after: Way = []): boolean {
  const task = gasTask(f, s, after)
  return cleanAnswer(task) && agreeing(task, [...gasRoutes(f, s, after), ...others])
}

/** A task's answer carried on, rounded as she would write it and with one digit more. */
export const carried = (task: SigFigTask): string[] => [answerText(task), answerText(task, 1)]

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** Both values of R on every problem: choosing between them is hers. */
export const R_LINES: readonly string[] = [CONSTANTS.gasAtm.line, CONSTANTS.gasKPa.line, CONSTANTS.mmHgPerAtm.line]

export const shownPressure = (p: Pressure): string => `${p.text} ${p.unit}`

/** The pressure in the unit of R: "104 kPa", or "(684 mmHg ÷ 760 mmHg/atm)". */
export const pressureStep = (p: Pressure): string => (p.unit === 'mmHg' ? `(${p.text} mmHg ÷ ${CONSTANTS.mmHgPerAtm.text} mmHg/atm)` : shownPressure(p))
export const kelvinStep = (t: string): string => `${kelvinShown(t)} K`

export const GAS_NUDGE = 'Write PV = nRT, circle the letter you want, and get it alone. Every other letter has to be known before you type anything.'

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** Shares of the pressure units, the same on every try of a seed. */
export const unitFor = (seed: number): PressureUnit => choose(seed, 1, { atm: 45, kPa: 35, mmHg: 20 })

/** Three figures near x. 109.6 to 110.4 holds no such number with a nonzero last digit; then the range grows. */
export function near(rng: Rng, x: number, spread = 0.03): string {
  const unit = 10 ** (Math.floor(Math.log10(x)) - 2)
  const by = Math.max(x * spread, 1.1 * unit)
  return givenNumber(rng, 3, x - by, x + by)
}

/** A number from lo to hi, small ones as often as large ones. */
export const across = (rng: Rng, lo: number, hi: number): number => lo * (hi / lo) ** rng.next()

export const R_ATM = CONSTANTS.gasAtm.value

export { fullMolarMassOf, molar }

/** The mass of one atom of a gas that comes in pairs; null for every other gas. */
export function oneAtom(g: GasRow): string | null {
  const [only, ...more] = [...atomCounts(g.formula)]
  return more.length === 0 && only![1] === 2 ? atomicMassOf(only![0]) : null
}

/** A task's value before rounding. */
export function size(task: SigFigTask): number {
  const { n, d } = analyseSigFigTask(task).exactValue
  // Each of the two is far too long for a double.
  const scale = 10n ** 18n
  return Number((n * scale) / d) / Number(scale)
}

/**
 * The draft, or null when a slip of it would not be known again. An answer the engine only rounds (a square root, a share
 * worked out from grams) lends its slips its decimal place and not its figures: 9.83 s beside 214 s would be written "10.".
 */
export function knownSlips(draft: PartsDraft): PartsDraft | null {
  return draft.parts.every((p) => p.kind !== 'measured' || p.traps.every((t) => gradePart(p, { [p.id]: t.answer }).verdict === 'mistake')) ? draft : null
}
