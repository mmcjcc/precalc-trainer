/** ig.ideal: PV = nRT for any one of its letters. Which R, then kelvin or moles, then the unknown. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, kelvin } from '@/content/chemistry/measure'
import { atomicMassList } from '@/content/chemistry/masses'
import { celsius, celsiusGiven, choose, fromAtm, inAtm, kelvinLine, kelvinPart, pressureNear, type Pressure, type PressureUnit, type Way } from '@/content/lessons/gasLaws/write'
import { cleanAnswer } from '@/content/lessons/stoichiometry/write'
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { agreeing, measuredPart, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { across, called, carried, constantFor, fullMolarMassOf, GAS_NUDGE, gasAgrees, GASES, gasRoutes, gasSlips, gasTask, kelvinStep, molar, near, oneAtom, pressureStep, size, R_ATM, R_LINES, shownPressure, staysGas, symbol, unitFor, type GasRow, type GasState, type Solved } from './write'

export type Unknown = 'n' | 'V' | 'P' | 'T'
/** One sample of gas; the unknown is left out (a pressure that is asked gives its unit). */
export interface IdealCase {
  p?: Pressure
  askedIn?: PressureUnit
  v?: string
  t?: string
  /** The amount, in moles or in grams of this gas. */
  n?: { text: string; unit: 'mol' | 'g' }
  gas?: GasRow
}

const FORMULA: Record<Unknown, Solved> = { n: ['PV', 'RT'], V: ['nRT', 'P'], P: ['nRT', 'V'], T: ['PV', 'nR'] }

const unknownOf = (c: IdealCase): Unknown => (!c.n ? 'n' : !c.v ? 'V' : !c.p ? 'P' : 'T')
const amountWay = (c: IdealCase): Way | undefined => c.n && [['*', c.n.text], ...(c.n.unit === 'g' ? ([['/', molar(c.gas!.formula)]] as Way) : [])]
const stateOf = (c: IdealCase): GasState => ({ p: c.p, askedIn: c.askedIn, v: c.v, t: c.t, n: amountWay(c) })

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

/** The same three choices on every seed of a kind; only the unit of the pressure decides. */
function constantPart(unit: PressureUnit, asked: boolean): Part {
  const [atm, kPa] = [CONSTANTS.gasAtm.text, CONSTANTS.gasKPa.text]
  const as = asked ? 'and the pressure comes out in the unit asked for' : 'with the pressure as it is given'
  const spoken = asked ? 'asked for' : 'given'
  return makePart(
    {
      id: 'a',
      label: 'Which R?',
      ask: 'Which R fits this problem, and how is it used?',
      kind: 'choice',
      layout: 'stack',
      choices: [
        { id: 'atm', text: `${atm}, ${as}` },
        { id: 'kPa', text: `${kPa}, ${as}` },
        { id: 'mmHg', text: asked ? `${atm}, and the pressure is turned from atm into mmHg at the end` : `${atm}, after the pressure is turned from mmHg into atm` },
      ],
      answer: unit,
      nudge: 'Look at the unit that is written behind each R. Which unit of pressure does it hold?',
      ruleCard: 'ig-ideal',
      reveal: [
        unit === 'mmHg'
          ? `The pressure is ${spoken} in mmHg, and no R here is written for that. So go through atm and use ${atm}.`
          : `The pressure is ${spoken} in ${unit}, and ${unit === 'kPa' ? kPa : atm} is the R with ${unit} in its unit.`,
      ],
      wrongNote: `Find the unit of the pressure in the problem first. Then find an R that is written with that unit, or a way to get to one.`,
    },
    [
      unit === 'mmHg' && { id: 'ig_mmhg_with_r', answer: 'atm', witness: `The pressure is ${spoken} in mmHg here, and ${atm} is written for atm.` },
      { id: 'ig_wrong_r', answer: unit === 'kPa' ? 'atm' : 'kPa', witness: `You chose the R that is written for ${unit === 'kPa' ? 'atm' : 'kPa'}. The pressure is ${spoken} in ${unit}.` },
    ],
  )
}

/** Grams of a gas into moles. */
export function molesPart(id: string, g: GasRow, grams: string): Part {
  const M = molar(g.formula)
  const single = oneAtom(g)
  const task = chainTask(grams, ['/', M])
  const slips: MeasuredSlip[] = [{ id: 'mo_molar_mass_inverted', task: chainTask(grams, ['*', M]), witness: `You multiplied ${grams} g by the molar mass.` }]
  if (single) slips.push({ id: 'mo_diatomic_single', task: chainTask(grams, ['/', single]), witness: `You used the mass of a single ${g.name} atom, but ${symbol(g)} has a pair of them.` })
  return measuredPart(
    {
      id,
      label: 'Moles of gas',
      ask: `How many moles of ${symbol(g)} is that?`,
      unit: 'mol',
      hint: HINTS.measured,
      nudge: 'R counts gas in moles, and the balance gave you grams. What takes you from one to the other?',
      ruleCard: 'ig-molar-mass',
      reveal: [`${grams} g ÷ ${M} g/mol = ${answerText(task)} mol of ${symbol(g)}`],
      wrongNote: `Work out the molar mass of ${symbol(g)} from its formula first. Then see which way it is used.`,
    },
    task,
    slips,
  )
}

const LABEL: Record<Unknown, string> = { n: 'Moles of gas', V: 'Volume', P: 'Pressure', T: 'Temperature' }

function unknownPart(id: string, c: IdealCase): Part {
  const s = stateOf(c)
  const what = unknownOf(c)
  const f = FORMULA[what]
  const unit = c.p?.unit ?? c.askedIn!
  const R = `${constantFor(unit).text}`
  const n = c.n && (c.n.unit === 'g' ? `${answerText(chainTask(c.n.text, ['/', molar(c.gas!.formula)]))} mol` : `${c.n.text} mol`)
  const ask = { n: 'How many moles of gas is that?', V: 'What volume does the gas fill, in liters?', P: `What is the pressure of the gas, in ${unit}?`, T: 'What is the temperature of the gas, in kelvin? Round to the nearest whole kelvin.' }[what]
  const task = gasTask(f, s)
  const hot = what !== 'T' && c.n?.unit === 'g' ? [`Temperature: ${kelvinLine(c.t!)}.`] : []
  const worked = {
    n: () => `n = PV/(RT) = ${pressureStep(c.p!)} × ${c.v} L ÷ (${R} × ${kelvinStep(c.t!)}) = ${answerText(task)} mol`,
    V: () => `V = nRT/P = ${n} × ${R} × ${kelvinStep(c.t!)} ÷ ${pressureStep(c.p!)} = ${answerText(task)} L`,
    P: () => `P = nRT/V = ${n} × ${R} × ${kelvinStep(c.t!)} ÷ ${c.v} L${unit === 'mmHg' ? ` × ${CONSTANTS.mmHgPerAtm.text} mmHg/atm` : ''} = ${answerText(task)} ${unit}`,
    T: () => `T = PV/(nR) = ${pressureStep(c.p!)} × ${c.v} L ÷ (${n} × ${R}) = ${Math.round(size(task))} K`,
  }[what]()
  const base = {
    id,
    label: LABEL[what],
    ask,
    unit: { n: 'mol', V: 'L', P: unit, T: 'K' }[what],
    nudge: GAS_NUDGE,
    ruleCard: 'ig-ideal',
    reveal: [...hot, worked],
    wrongNote: what === 'T' ? 'Check that R fits the pressure unit, and that the temperature really stands alone in your formula.' : 'Check three things: R fits the pressure unit, the temperature is in kelvin, and the letter you want stands alone.',
  }
  const slips = gasSlips(f, s)
  if (what !== 'T') return measuredPart({ ...base, hint: HINTS.measured }, task, slips)
  return makePart(
    { ...base, hint: 'Type a whole number of kelvins.', ...rounded(size(task), { places: 0 }) },
    // Far too small for a temperature, so shown with three figures and not as 0 K.
    slips.map(({ id: slip, task: wrong, witness }) => {
      const value = size(wrong!)
      return value < 100 ? { id: slip, answer: String(Number(value.toPrecision(3))), value, witness } : { id: slip, ...roundedSlip(value, { places: 0 }), witness }
    }),
  )
}

export function idealDraft(c: IdealCase, prompt: string): PartsDraft {
  const what = unknownOf(c)
  const unit = c.p?.unit ?? c.askedIn!
  const parts = [constantPart(unit, what === 'P')]
  if (c.n?.unit === 'g') parts.push(molesPart('b', c.gas!, c.n.text))
  else if (c.t) parts.push(kelvinPart('b', c.t, { label: 'Temperature in kelvin', ask: `What is ${celsius(c.t)} in kelvin? Round to the nearest whole kelvin.`, ruleCard: 'ig-kelvin' }))
  parts.push(unknownPart(parts.length === 1 ? 'b' : 'c', c))
  return {
    title: 'PV = nRT',
    prompt,
    givens: [...R_LINES, ...(c.n?.unit === 'g' ? [`Atomic masses in g/mol: ${atomicMassList(c.gas!.formula)}`] : [])],
    parts,
    cards: ['ig-kelvin', 'ig-keys'],
    params: { variant: `${what}${c.n?.unit === 'g' ? ', from grams' : ''}`, gas: c.gas?.formula ?? '', p: c.p ? shownPressure(c.p) : `? ${unit}`, v: c.v ?? '?', n: c.n ? `${c.n.text} ${c.n.unit}` : '?', t: c.t ?? '?' },
  }
}

// ---------------------------------------------------------------------------
// Real containers, and numbers that suit them
// ---------------------------------------------------------------------------

interface Told {
  /** "0.315 mol of nitrogen (N₂)", or the gas's name alone when the amount is asked. */
  gas: string
  p: string
  v: string
  t: string
}
/** Volume in liters, pressure in atm, temperature in °C. */
interface Place {
  v: [number, number]
  p: [number, number]
  t: [number, number]
  tell: Record<Unknown, ((d: Told) => string) | null>
}
const PLACES: Place[] = [
  {
    v: [0.16, 4.9], p: [0.3, 1.9], t: [-40, 180],
    tell: {
      n: (d) => `A sealed glass flask with a volume of ${d.v} holds ${d.gas} at ${d.p} and ${d.t}.`,
      V: null,
      P: (d) => `A glass flask with a volume of ${d.v} is pumped empty. Then ${d.gas} is let in, and the flask is sealed and kept at ${d.t}.`,
      T: (d) => `A sealed glass flask with a volume of ${d.v} holds ${d.gas}. The pressure of the gas in it is ${d.p}.`,
    },
  },
  {
    v: [6, 94], p: [1.3, 9.2], t: [-30, 60],
    tell: {
      n: (d) => `A steel tank with a volume of ${d.v} is filled with ${d.gas} at ${d.p} and ${d.t}.`,
      V: null,
      P: (d) => `A steel tank with a volume of ${d.v} holds ${d.gas} and nothing else, at ${d.t}.`,
      T: (d) => `A steel tank with a volume of ${d.v} holds ${d.gas} at a pressure of ${d.p}.`,
    },
  },
  {
    v: [0.6, 30], p: [0.92, 1.08], t: [4, 38],
    tell: {
      n: (d) => `A gas bag with a volume of ${d.v} is full of ${d.gas} at ${d.p} and ${d.t}.`,
      V: (d) => `An empty gas bag is filled with ${d.gas}. The gas in the bag settles at ${d.p} and ${d.t}.`,
      P: null,
      T: null,
    },
  },
  {
    v: [0.4, 40], p: [0.5, 6], t: [-30, 250],
    tell: {
      n: (d) => `Under a sliding piston, ${d.gas} fills ${d.v} at ${d.p} and ${d.t}.`,
      V: (d) => `A cylinder with a sliding piston holds ${d.gas}. The piston comes to rest when the gas is at ${d.p} and ${d.t}.`,
      P: (d) => `A cylinder with a locked piston holds ${d.gas} in a space of ${d.v}, at ${d.t}.`,
      T: (d) => `A cylinder with a locked piston holds ${d.gas} in a space of ${d.v}, at a pressure of ${d.p}.`,
    },
  },
]

/** Both honest ways to each number agree. */
function fair(c: IdealCase): boolean {
  const s = stateOf(c)
  const what = unknownOf(c)
  const f = FORMULA[what]
  const others: SigFigTask[] = []
  if (c.n?.unit === 'g') {
    const moles = chainTask(c.n.text, ['/', molar(c.gas!.formula)])
    if (!cleanAnswer(moles) || !agreeing(moles, [chainTask(c.n.text, ['/', { text: fullMolarMassOf(c.gas!.formula), exact: true }])])) return false
    for (const n of carried(moles)) others.push(gasTask(f, { ...s, n: [['*', n]] }))
  }
  if (what !== 'T') return gasAgrees(f, s, others)
  const T = size(gasTask(f, s))
  return T >= 215 && T <= 570 && edgeDistance(T, 0) > 0.03 && [...gasRoutes(f, s), ...others].every((o) => Math.round(size(o)) === Math.round(T))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const what = planOf(seed, { n: 30, V: 25, P: 25, T: 20 })
  const unit = unitFor(seed)
  const place = rng.pick(PLACES.filter((x) => x.tell[what] && (unit !== 'mmHg' || x.p[0] < 1)))
  const gas = rng.pick(GASES)
  // 999 mmHg is the most that three figures can say.
  const p = pressureNear(rng, unit, place.p[0], unit === 'mmHg' ? Math.min(place.p[1], 1.31) : place.p[1])
  const v = near(rng, across(rng, place.v[0] * 1.03, place.v[1] * 0.97))
  const t = celsiusGiven(rng, ...place.t)
  const moles = (inAtm(p) * Number(v)) / (R_ATM * Number(kelvin(t)))
  const grams = choose(seed, 2, { mol: 50, g: 50 }) === 'g'
  const mass = moles * Number(molar(gas.formula))
  if (moles < 0.0102 || mass > 400 || mass < 0.11 || !staysGas(gas, inAtm(p), Number(t))) return null
  const n = { text: near(rng, grams ? mass : moles, 0.01), unit: grams ? ('g' as const) : ('mol' as const) }
  const all: Required<Pick<IdealCase, 'p' | 'v' | 't' | 'n'>> & IdealCase = { p, v, t, n, gas }
  const c: IdealCase = { ...all, ...(what === 'P' ? { p: undefined, askedIn: unit } : { [what.toLowerCase()]: undefined }) }
  if (!fair(c)) return null
  if (what === 'P' && Number(answerText(gasTask(FORMULA.P, stateOf(c)))) > fromAtm(unit === 'mmHg' ? 1.31 : 9.49, unit)) return null
  // Which R fits is asked before the pressure itself is, so the prompt has to say in which unit it is wanted.
  const wanted = what === 'P' ? ` You are looking for its pressure in ${unit}.` : ''
  const amount = what === 'n' ? called(gas) : `${n.text} ${n.unit} of ${called(gas)}`
  return idealDraft(c, place.tell[what]!({ gas: amount, p: shownPressure(p), v: `${v} L`, t: celsius(t) }) + wanted)
}

export const IDEAL: PartsTemplate = {
  id: 'ig.ideal',
  title: 'PV = nRT',
  description: 'Choose the right R, put temperature and amount into the right units, and solve for the moles, volume, pressure or temperature of a gas.',
  draw,
}
