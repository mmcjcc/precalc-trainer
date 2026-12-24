/** ig.dalton: the pressure of one gas in a mixture, from the total, from water vapor, or from its share of the moles. */
import { atomicMassList } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, ratioOf, roundedTask, sumTask, type Num } from '@/content/chemistry/measure'
import { celsius, choose, kelvinLine, pressureNear, type Pressure, type PressureUnit } from '@/content/lessons/gasLaws/write'
import { cleanAnswer, names, numberPart } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { fixed, HINTS } from '@/content/parts/format'
import { agreeing, measuredPart } from '@/content/parts/grade'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ratAdd, ratDiv, ratMul, type Rat } from '@/engine/sigfigs/decimal'
import type { SigFigTask } from '@/shared/types'
import { across, called, CALM, carried, fullMolarMassOf, gasAgrees, gasOf, gasSlips, kelvinStep, knownSlips, molar, near, R_LINES, size, stepsFor, symbol, type GasRow, type GasState, type Solved } from './write'

const TITLE = 'Partial pressures'

// ---------------------------------------------------------------------------
// The one that is missing
// ---------------------------------------------------------------------------

export function sumDraft(total: string, unit: PressureUnit, known: readonly [readonly [GasRow, string], readonly [GasRow, string]], third: GasRow, where = 'A tank holds a mixture of three gases'): PartsDraft {
  const [[g1, p1], [g2, p2]] = known
  const task = sumTask(total, ['-', p1], ['-', p2])
  return {
    title: TITLE,
    prompt: `${where}: ${g1.name}, ${g2.name} and ${third.name}. The total pressure is ${total} ${unit}. The partial pressure of ${g1.name} is ${p1} ${unit}, and that of ${g2.name} is ${p2} ${unit}.`,
    parts: [
      measuredPart(
        {
          id: 'a',
          label: `Partial pressure of ${third.name}`,
          ask: `What is the partial pressure of ${third.name}, in ${unit}?`,
          unit,
          hint: HINTS.measured,
          nudge: 'Each gas pushes on its own. What do all the pushes together make?',
          ruleCard: 'ig-partial',
          reveal: [`${total} − ${p1} − ${p2} = ${answerText(task)} ${unit}`],
          wrongNote: 'One of the three given numbers already stands for all three gases together. Start from that one.',
        },
        task,
        [{ id: 'ig_partials_added', task: sumTask(total, ['+', p1], ['+', p2]), witness: 'You added the two partial pressures to the total. The total already holds them, and no single gas can push harder than all of them together.' }],
      ),
    ],
    params: { variant: 'the missing one', total: `${total} ${unit}`, known: `${p1}, ${p2}`, third: third.formula },
  }
}

// ---------------------------------------------------------------------------
// Collected over water
// ---------------------------------------------------------------------------

/** Vapor pressure of water in mmHg at a Celsius temperature. */
export const WATER_VAPOR: Readonly<Record<string, string>> = { '20': '17.5', '22': '19.8', '24': '22.4', '25': '23.8', '27': '26.7', '30': '31.8' }

const MOLES: Solved = ['PV', 'RT']

/** n = (P − P(water)) V / RT: the dry pressure goes in as a sum of its own, so nothing is rounded on the way. */
function dryMoles(total: string, vapor: string, v: string, t: string, how: '-' | 'kept' | 'mmHg' = '-'): SigFigTask {
  // The steps start with the pressure itself; the difference takes its place.
  const [, ...rest] = stepsFor(MOLES, { p: { text: total, unit: 'mmHg' }, v, t }, how === 'mmHg' ? { toR: [] } : {})
  const p: Num = how === 'kept' ? total : sumTask(total, ['-', vapor])
  return chainTask(p, ...rest)
}

export function overWaterDraft(g: GasRow, total: string, t: string, v: string, made = `Some ${called(g)} is made in a reaction and collected over water`): PartsDraft {
  const vapor = WATER_VAPOR[t]!
  const dryTask = sumTask(total, ['-', vapor])
  const dry = answerText(dryTask)
  const moles = dryMoles(total, vapor, v, t)
  const dryState: GasState = { p: { text: dry, unit: 'mmHg' }, v, t }
  const gas = symbol(g)
  return {
    title: TITLE,
    prompt: `${made} at ${celsius(t)}. The jar then holds ${v} L of gas at a total pressure of ${total} mmHg. At ${celsius(t)} the vapor pressure of water is ${vapor} mmHg.`,
    givens: [...R_LINES],
    parts: [
      numberPart(
        {
          id: 'a',
          label: `Pressure of the dry ${gas}`,
          ask: `What is the pressure of the dry ${gas}, in mmHg?`,
          unit: 'mmHg',
          nudge: `The gas has bubbled up through water. What else is in the jar besides ${gas}?`,
          ruleCard: 'ig-partial',
          reveal: [`${total} − ${vapor} = ${dry} mmHg`],
          wrongNote: 'Two gases make the total pressure here, and you know what one of them does.',
        },
        dryTask,
        [
          { id: 'ig_water_kept', value: Number(total), witness: 'That is the pressure of everything in the jar, water vapor and all.' },
          { id: 'ig_water_added', task: sumTask(total, ['+', vapor]), witness: 'You added the vapor pressure of water. The total already holds it, and one gas alone cannot push harder than both together.' },
        ],
        [total],
      ),
      measuredPart(
        {
          id: 'b',
          label: `Moles of ${gas}`,
          ask: `How many moles of ${gas} are in the jar?`,
          unit: 'mol',
          hint: HINTS.measured,
          nudge: `Use the pressure that belongs to ${gas} alone, and look at its unit before you pick R.`,
          ruleCard: 'ig-ideal',
          reveal: [`Temperature: ${kelvinLine(t)}.`, `n = PV/(RT) = (${dry} mmHg ÷ 760 mmHg/atm) × ${v} L ÷ (0.08206 × ${kelvinStep(t)}) = ${answerText(moles)} mol`],
          wrongNote: 'Check three things: the pressure is the one of the dry gas, it is in atm when you use the R for atm, and the temperature is in kelvin.',
        },
        moles,
        [
          { id: 'ig_water_kept', task: dryMoles(total, vapor, v, t, 'kept'), witness: `You used ${total} mmHg, the pressure of the gas and the water vapor together.` },
          { id: 'ig_mmhg_with_r', task: dryMoles(total, vapor, v, t, 'mmHg'), witness: 'You put the pressure in mmHg next to 0.08206, and that R only knows atm.' },
          ...gasSlips(MOLES, dryState).filter((x) => x.id !== 'ig_mmhg_with_r'),
        ],
      ),
    ],
    cards: ['ig-kelvin', 'ig-keys'],
    params: { variant: 'over water', gas: g.formula, total, t, v },
  }
}

// ---------------------------------------------------------------------------
// A share of the moles
// ---------------------------------------------------------------------------

export interface Share {
  gas: GasRow
  amount: string
}

const whole = (text: string): Rat => ratioOf(text, '1')

/** Moles of a share as an exact value: the number itself, or its grams over a molar mass. */
const molesOf = (s: Share, unit: 'mol' | 'g', mass = molar): Rat => (unit === 'mol' ? whole(s.amount) : ratioOf(s.amount, mass(s.gas.formula)))
const over = (a: Rat, b: Rat): Rat => ratDiv(a, ratAdd(a, b))

/** The first gas is the one that is asked for. */
export function shareDraft(one: Share, two: Share, unit: 'mol' | 'g', total: Pressure, where = 'A tank holds'): PartsDraft {
  const { fraction, partial } = shareTasks(one, two, unit, total)
  const [n1, n2] = [molesOf(one, unit), molesOf(two, unit)]
  const P = whole(total.text)
  const [A, B] = [symbol(one.gas), symbol(two.gas)]
  const round = (value: Rat) => roundedTask(value, 3)
  const byGrams = unit === 'g' ? over(whole(one.amount), whole(two.amount)) : null
  const x = answerText(fraction)
  const grams = unit === 'g'
  const m1 = answerText(round(n1))
  const m2 = answerText(round(n2))
  const swapped = { id: 'ig_fraction_of_other' as const, witness: `You compared ${A} with ${B} alone. A fraction needs all the moles below.` }
  const weighed = { id: 'ig_fraction_by_grams' as const, witness: 'You made the fraction out of the grams as they are.' }
  return {
    title: TITLE,
    prompt: `${where} ${one.amount} ${unit} of ${called(one.gas)} and ${two.amount} ${unit} of ${called(two.gas)}, and nothing else. The total pressure is ${total.text} ${total.unit}.`,
    ...(grams ? { givens: [`Atomic masses in g/mol: ${atomicMassList(one.gas.formula, two.gas.formula)}`] } : {}),
    parts: [
      measuredPart(
        {
          id: 'a',
          label: `Mole fraction of ${A}`,
          ask: `What is the mole fraction of ${A}?${grams ? ' Round to three significant figures.' : ''}`,
          hint: HINTS.measured,
          nudge: 'A mole fraction is a part over a whole, both of them counted in moles.',
          ruleCard: 'ig-partial',
          reveal: [
            ...(grams ? [`${A}: ${one.amount} g ÷ ${molar(one.gas.formula)} g/mol = ${m1} mol. ${B}: ${two.amount} g ÷ ${molar(two.gas.formula)} g/mol = ${m2} mol.`] : []),
            grams ? `${m1} ÷ (${m1} + ${m2}) = ${x}` : `${one.amount} ÷ (${one.amount} + ${two.amount}) = ${x}`,
          ],
          wrongNote: grams ? 'First every mass becomes moles. Then: the moles of one gas over the moles of both.' : 'Which number of moles is the part, and which is the whole?',
        },
        fraction,
        [
          { ...swapped, task: round(ratDiv(n1, n2)) },
          ...(byGrams ? [{ ...weighed, task: round(byGrams) }] : []),
        ],
      ),
      measuredPart(
        {
          id: 'b',
          label: `Partial pressure of ${A}`,
          ask: `What is the partial pressure of ${A}, in ${total.unit}?${grams ? ' Round to three significant figures.' : ''}`,
          unit: total.unit,
          hint: HINTS.measured,
          nudge: 'Every mole pushes equally hard. So what share of the total pressure comes from this gas?',
          ruleCard: 'ig-partial',
          reveal: [`${x} × ${total.text} ${total.unit} = ${answerText(partial)} ${total.unit}`],
          wrongNote: `The answer has to be smaller than the total pressure, and in the same proportion as the moles of ${A} to all the moles.`,
        },
        partial,
        [
          { id: 'ig_split_evenly', task: round(ratMul(P, ratioOf('1', '2'))), witness: 'You gave each of the two gases half of the pressure. They do not have equally many moles.' },
          { ...swapped, task: round(ratMul(P, ratDiv(n1, n2))) },
          ...(byGrams ? [{ ...weighed, task: round(ratMul(P, byGrams)) }] : []),
        ],
      ),
    ],
    ...(grams ? { cards: ['ig-molar-mass'] } : {}),
    params: { variant: grams ? 'share, from grams' : 'share', one: `${one.amount} ${unit} ${one.gas.formula}`, two: `${two.amount} ${unit} ${two.gas.formula}`, total: `${total.text} ${total.unit}` },
  }
}

function shareTasks(one: Share, two: Share, unit: 'mol' | 'g', total: Pressure, mass = molar): { fraction: SigFigTask; partial: SigFigTask } {
  if (unit === 'mol') {
    const all = sumTask(one.amount, ['+', two.amount])
    return { fraction: chainTask(one.amount, ['/', all]), partial: chainTask(total.text, ['*', one.amount], ['/', all]) }
  }
  // Grams on both sides of the plus sign: more brackets than one task can hold, so the exact value is worked out here.
  const x = over(molesOf(one, unit, mass), molesOf(two, unit, mass))
  return { fraction: roundedTask(x, 3), partial: roundedTask(ratMul(x, whole(total.text)), 3) }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const PLACES = ['A tank holds a mixture of three gases', 'A test chamber is filled with three gases', 'Three gases are mixed in a steel bottle', 'In a lab, three gases are let into one empty flask'] as const

function drawSum(rng: Rng, seed: number): PartsDraft | null {
  const unit = choose(seed, 1, { atm: 30, kPa: 25, mmHg: 45 })
  // Whole mmHg, tenths of a kPa and hundredths of an atm: every pressure of a problem is read to the same place.
  const [places, lo, hi] = { atm: [2, 21, 420], kPa: [1, 101, 640], mmHg: [0, 101, 420] }[unit] as [number, number, number]
  const parts = [0, 1, 2].map(() => Math.round(across(rng, lo, hi)))
  const total = parts[0]! + parts[1]! + parts[2]!
  if ([...parts, total].some((x) => x % 10 === 0) || total > (unit === 'atm' ? 949 : unit === 'kPa' ? 1500 : 999)) return null
  const text = (x: number) => fixed(x / 10 ** places, places)
  const where = rng.pick(PLACES)
  const gases = rng.shuffle([...CALM])
  return sumDraft(text(total), unit, [[gases[0]!, text(parts[0]!)], [gases[1]!, text(parts[1]!)]], gases[2]!, where)
}

const OVER_WATER: ((g: GasRow) => string)[] = [
  (g) => `Some ${called(g)} is made in a reaction and collected over water`,
  (g) => `A reaction gives off ${called(g)}, which bubbles through water into an upside-down jar`,
  (g) => `In a lab, ${called(g)} from a reaction is caught in a jar over water`,
]

function drawOverWater(rng: Rng): PartsDraft | null {
  const t = rng.pick(Object.keys(WATER_VAPOR))
  const total = givenNumber(rng, 4, 731, 774)
  const v = near(rng, across(rng, 0.13, 2.7))
  const g = rng.pick(['H2', 'O2', 'N2'].map(gasOf))
  const vapor = WATER_VAPOR[t]!
  const dry = sumTask(total, ['-', vapor])
  const task = dryMoles(total, vapor, v, t)
  if (!cleanAnswer(dry) || !cleanAnswer(task)) return null
  // From here on it is PV = nRT with the dry pressure, whose four figures lose nothing.
  if (!gasAgrees(MOLES, { p: { text: answerText(dry), unit: 'mmHg' }, v, t })) return null
  return overWaterDraft(g, total, t, v, rng.pick(OVER_WATER)(g))
}

/**
 * Whether half of a pressure can be written in three figures: 70.1 ÷ 2 = 35.05 could be 35.0 or 35.1, and then the kit has no
 * name for the pressure split evenly, the main slip here.
 */
const halves = (text: string): boolean => /^[0.]*1/.test(text) || /[2468]$/.test(text)

function drawShare(rng: Rng, seed: number): PartsDraft | null {
  const unit = choose(seed, 1, { mol: 50, g: 50 })
  const [g1, g2] = rng.shuffle([...CALM]) as [GasRow, GasRow]
  const x = rng.chance(0.5) ? 0.16 + 0.28 * rng.next() : 0.56 + 0.28 * rng.next()
  const n = across(rng, 0.4, 9)
  const amount = (g: GasRow, moles: number) => near(rng, unit === 'mol' ? moles : moles * Number(molar(g.formula)), 0.02)
  const [one, two] = [{ gas: g1, amount: amount(g1, n * x) }, { gas: g2, amount: amount(g2, n * (1 - x)) }]
  if (unit === 'g' && Math.max(Number(one.amount), Number(two.amount)) > 250) return null
  const unitOfTotal = choose(seed, 3, { atm: 50, kPa: 30, mmHg: 20 })
  let total = pressureNear(rng, unitOfTotal, 0.62, 1.31)
  while (!halves(total.text)) total = pressureNear(rng, unitOfTotal, 0.62, 1.31)
  const own = shareTasks(one, two, unit, total)
  const real = size(own.fraction)
  if (real < 0.15 || real > 0.86 || (real > 0.44 && real < 0.56)) return null
  if (!cleanAnswer(own.fraction) || !cleanAnswer(own.partial)) return null
  const others = shareTasks(one, two, unit, total, fullMolarMassOf)
  const [n1, n2] = [molesOf(one, unit), molesOf(two, unit)].map((r) => carried(roundedTask(r, 3))) as [string[], string[]]
  const byHand = n1.map((a, i) => roundedTask(over(whole(a), whole(n2[i]!)), 3))
  if (!agreeing(own.fraction, [...(unit === 'g' ? [others.fraction, ...byHand] : [])])) return null
  if (!agreeing(own.partial, [...(unit === 'g' ? [others.partial] : []), ...carried(own.fraction).map((f) => chainTask(f, ['*', total.text]))])) return null
  const draft = shareDraft(one, two, unit, total, rng.pick(['A tank holds', 'A steel bottle holds', 'A sealed flask holds']))
  // From grams the slips are held to the place of the answer: beside 101 kPa, half of 117 is a tie after all.
  return names(draft.parts[1]!, 'ig_split_evenly') ? knownSlips(draft) : null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kind = planOf(seed, { sum: 30, water: 40, share: 30 })
  return kind === 'sum' ? drawSum(rng, seed) : kind === 'water' ? drawOverWater(rng) : drawShare(rng, seed)
}

export const DALTON: PartsTemplate = {
  id: 'ig.dalton',
  title: 'Partial pressures',
  description: 'Find the pressure of one gas in a mixture: what is missing from the total, a gas collected over water, or a share by moles.',
  draw,
}
