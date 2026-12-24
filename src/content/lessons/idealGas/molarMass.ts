/** ig.molarMass: an unknown gas is weighed and named by its molar mass, or a named gas gets its density. */
import { atomCounts, atomicMassList, atomicMassOf, fullMolarMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask, kelvin } from '@/content/chemistry/measure'
import { celsius, celsiusGiven, inAtm, kelvinLine, pressureNear, type Pressure } from '@/content/lessons/gasLaws/write'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { measuredPart } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { across, called, carried, constantFor, GAS_NUDGE, gasAgrees, GASES, gasSlips, gasTask, kelvinStep, molar, near, oneAtom, pressureStep, R_ATM, R_LINES, shownPressure, staysGas, stepsFor, symbol, unitFor, type GasRow, type GasState, type Solved } from './write'

const MOLES: Solved = ['PV', 'RT']
const MOLAR_MASS: Solved = ['mRT', 'PV']
const DENSITY: Solved = ['PM', 'RT']

// ---------------------------------------------------------------------------
// An unknown gas
// ---------------------------------------------------------------------------

export interface Weighed {
  m: string
  v: string
  p: Pressure
  t: string
}

export function unknownDraft(w: Weighed, gas: GasRow, others: readonly [GasRow, GasRow], order: readonly number[] = [0, 1, 2], prompt = tellUnknown(w)): PartsDraft {
  const s: GasState = { p: w.p, v: w.v, t: w.t, m: w.m }
  const moles = gasTask(MOLES, s)
  const molarMass = gasTask(MOLAR_MASS, s)
  const M = answerText(molarMass)
  const R = constantFor(w.p.unit).text
  const row = [gas, ...others]
  return {
    title: 'Weighing a gas',
    prompt,
    givens: [...R_LINES],
    parts: [
      measuredPart(
        {
          id: 'a',
          label: 'Moles of gas',
          ask: 'How many moles of gas are in the sample?',
          unit: 'mol',
          hint: HINTS.measured,
          nudge: GAS_NUDGE,
          ruleCard: 'ig-ideal',
          reveal: [`Temperature: ${kelvinLine(w.t)}.`, `n = PV/(RT) = ${pressureStep(w.p)} × ${w.v} L ÷ (${R} × ${kelvinStep(w.t)}) = ${answerText(moles)} mol`],
          wrongNote: 'Check three things: R fits the pressure unit, the temperature is in kelvin, and n stands alone. The mass is not needed yet.',
        },
        moles,
        gasSlips(MOLES, s),
      ),
      measuredPart(
        {
          id: 'b',
          label: 'Molar mass',
          ask: 'What is the molar mass of the gas?',
          unit: 'g/mol',
          hint: HINTS.measured,
          nudge: 'Read the unit of a molar mass out loud. It says what is divided by what.',
          ruleCard: 'ig-molar-mass',
          reveal: [`M = m ÷ n = ${w.m} g ÷ ${answerText(moles)} mol = ${M} g/mol`],
          wrongNote: 'The scale gave you grams, and the part before gave you moles. The molar mass is made of just those two.',
        },
        molarMass,
        [
          { id: 'ig_molar_mass_inverted', task: chainTask({ text: '1', exact: true, note: 'counted' }, ['/', w.m], ...stepsFor(MOLES, s)), witness: 'You divided the moles by the grams. That is how many moles one gram holds.' },
          // Its upside-down form is the slip above.
          ...gasSlips(MOLAR_MASS, s, [], false),
        ],
      ),
      makePart({
        id: 'c',
        label: 'Which gas?',
        ask: 'Which of these gases can it be?',
        kind: 'choice',
        layout: 'stack',
        choices: order.map((i) => ({ id: row[i]!.formula, text: `${row[i]!.name}, ${symbol(row[i]!)} (${molar(row[i]!.formula)} g/mol)` })),
        answer: gas.formula,
        nudge: 'Every gas has a molar mass of its own. A measured one is never exactly the same, only very near.',
        ruleCard: 'ig-molar-mass',
        reveal: [`${M} g/mol is nearest to the ${molar(gas.formula)} g/mol of ${symbol(gas)}.`],
        wrongNote: 'Compare your molar mass with the three in the list. The right one is less than one gram per mole away.',
      }),
    ],
    cards: ['ig-kelvin', 'ig-keys'],
    params: { variant: 'unknown gas', gas: gas.formula, ...w, p: shownPressure(w.p) },
  }
}

function tellUnknown(w: Weighed): string {
  return `A sample of an unknown gas weighs ${w.m} g. It fills ${w.v} L at ${shownPressure(w.p)} and ${celsius(w.t)}.`
}
const UNKNOWNS: ((w: Weighed) => string)[] = [
  tellUnknown,
  (w) => `The label of a gas bottle has come off. A sample of the gas fills a flask of ${w.v} L at ${shownPressure(w.p)} and ${celsius(w.t)}, and the gas in the flask weighs ${w.m} g.`,
  (w) => `An empty flask is weighed, filled with an unknown gas, and weighed again. The gas in it weighs ${w.m} g. The flask holds ${w.v} L, and the gas is at ${shownPressure(w.p)} and ${celsius(w.t)}.`,
]

const M = (g: GasRow): number => Number(molar(g.formula))
/** Far enough apart to be told apart with three figures. */
const differ = (a: GasRow, b: GasRow): boolean => Math.max(M(a), M(b)) > 1.1 * Math.min(M(a), M(b))

function drawUnknown(rng: Rng, seed: number): PartsDraft | null {
  const gas = rng.pick(GASES)
  const p = pressureNear(rng, unitFor(seed), 0.86, 1.3)
  const v = near(rng, across(rng, 0.31, 9.4))
  const t = celsiusGiven(rng, 14, 96)
  const n = (inAtm(p) * Number(v)) / (R_ATM * Number(kelvin(t)))
  if (n * M(gas) < 0.12) return null
  const m = near(rng, n * M(gas), 0.004)
  const w: Weighed = { m, v, p, t }
  const s: GasState = { ...w }
  if (!gasAgrees(MOLES, s)) return null
  if (!gasAgrees(MOLAR_MASS, s, carried(gasTask(MOLES, s)).map((x) => chainTask(m, ['/', x])))) return null
  if (Math.abs(Number(answerText(gasTask(MOLAR_MASS, s))) / M(gas) - 1) > 0.005) return null
  // The two others are neighbors in molar mass, so that a rough guess does not settle it.
  const rest = rng.shuffle(GASES.filter((g) => differ(g, gas) && Math.max(M(g) / M(gas), M(gas) / M(g)) < 3.2))
  const one = rest[0]
  const two = rest.find((g) => one && differ(g, one))
  if (!one || !two) return null
  return unknownDraft(w, gas, [one, two], rng.shuffle([0, 1, 2]), rng.pick(UNKNOWNS)(w))
}

// ---------------------------------------------------------------------------
// The density of a known gas
// ---------------------------------------------------------------------------

/** "12.01 + 2 × 16.00 = 44.01 g/mol" */
export function massSum(g: GasRow): string {
  const atoms = [...atomCounts(g.formula)].map(([el, n]) => `${n === 1 ? '' : `${n} × `}${atomicMassOf(el)}`)
  return atoms.length === 1 && !atoms[0]!.includes('×') ? `${atoms[0]} g/mol` : `${atoms.join(' + ')} = ${molar(g.formula)} g/mol`
}

function molarMassPart(g: GasRow): Part {
  const atoms = [...atomCounts(g.formula)]
  const single = oneAtom(g)
  const once = atoms.reduce((sum, [el]) => sum + Number(atomicMassOf(el)), 0)
  const to = { places: 2 }
  return makePart(
    {
      id: 'a',
      label: 'Molar mass',
      ask: `What is the molar mass of ${symbol(g)}? Round to the nearest hundredth.`,
      ...rounded(M(g), to),
      alt: [Number(fullMolarMassOf(g.formula))],
      unit: 'g/mol',
      nudge: 'Each atom in the formula brings its atomic mass along. How many atoms of each kind are there?',
      ruleCard: 'ig-molar-mass',
      reveal: [`${symbol(g)}: ${massSum(g)}`],
      wrongNote: 'Go through the formula one element at a time: the atomic mass, times the small number behind the symbol.',
    },
    [
      single !== null && { id: 'mo_diatomic_single', ...roundedSlip(Number(single), to), given: true, witness: `That is the mass of a single ${g.name} atom. The formula ${symbol(g)} has a pair of them.` },
      atoms.length > 1 && { id: 'mo_subscripts_ignored', ...roundedSlip(once, to), witness: `You counted one atom of each element. The small numbers in ${symbol(g)} never came in.` },
      atoms.length > 1 && { id: 'mo_atomic_mass_for_molar', ...roundedSlip(Number(atomicMassOf(atoms[0]![0])), to), given: true, witness: `That is only the ${atoms[0]![0]} in ${symbol(g)}. The rest of the formula is missing.` },
    ],
  )
}

export function densityDraft(g: GasRow, p: Pressure, t: string, prompt = `How heavy is one liter of ${called(g)} at ${shownPressure(p)} and ${celsius(t)}?`): PartsDraft {
  const s: GasState = { p, t, M: molar(g.formula) }
  const task = gasTask(DENSITY, s)
  return {
    title: 'Weighing a gas',
    prompt,
    givens: [...R_LINES, `Atomic masses in g/mol: ${atomicMassList(g.formula)}`],
    parts: [
      molarMassPart(g),
      measuredPart(
        {
          id: 'b',
          label: 'Density',
          ask: `What is the density of ${symbol(g)} under these conditions?`,
          unit: 'g/L',
          hint: HINTS.measured,
          nudge: 'Density is grams in one liter. How many moles are in one liter here, and what do they weigh?',
          ruleCard: 'ig-molar-mass',
          reveal: [`Temperature: ${kelvinLine(t)}.`, `density = PM/(RT) = ${pressureStep(p)} × ${molar(g.formula)} g/mol ÷ (${constantFor(p.unit).text} × ${kelvinStep(t)}) = ${answerText(task)} g/L`],
          wrongNote: 'Find the moles in exactly one liter with PV = nRT, and turn them into grams. Check R and the kelvin temperature on the way.',
        },
        task,
        gasSlips(DENSITY, s),
      ),
    ],
    cards: ['ig-ideal', 'ig-kelvin', 'ig-keys'],
    params: { variant: 'density', gas: g.formula, p: shownPressure(p), t },
  }
}

const DENSITIES: ((g: string, at: string) => string)[] = [
  (g, at) => `A flask is full of ${g} at ${at}. One liter of the gas has a certain mass, and that is its density.`,
  (g, at) => `A chemist needs the density of ${g} at ${at} and has no scale at hand.`,
  (g, at) => `A balloon is full of ${g} at ${at}. The density of the gas helps decide whether the balloon floats in air.`,
]

function drawDensity(rng: Rng, seed: number): PartsDraft | null {
  // Helium's molar mass is its atomic mass, which the prompt prints.
  const g = rng.pick(GASES.filter((x) => x.formula !== 'He'))
  const p = pressureNear(rng, unitFor(seed), 0.52, 1.3)
  const t = celsiusGiven(rng, -45, 120)
  if (!staysGas(g, inAtm(p), Number(t))) return null
  const s: GasState = { p, t, M: molar(g.formula) }
  if (!gasAgrees(DENSITY, s, [gasTask(DENSITY, { ...s, M: fullMolarMassOf(g.formula) })])) return null
  return densityDraft(g, p, t, rng.pick(DENSITIES)(called(g), `${shownPressure(p)} and ${celsius(t)}`))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  return planOf(seed, { unknown: 55, density: 45 }) === 'unknown' ? drawUnknown(rng, seed) : drawDensity(rng, seed)
}

export const MOLAR_MASS_OF_GAS: PartsTemplate = {
  id: 'ig.molarMass',
  title: 'Weighing a gas',
  description: 'Find the molar mass of an unknown gas and name it, or work out the density of a gas you know.',
  draw,
}
