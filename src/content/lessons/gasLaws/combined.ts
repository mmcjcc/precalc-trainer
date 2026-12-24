/** gas.combined: pressure, volume and temperature all change. T₁ in kelvin, then the one that is missing. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber, honestRoutes, kelvin } from '@/content/chemistry/measure'
import { cleanAnswer } from '@/content/lessons/stoichiometry/write'
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { agreeing, measuredPart, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { changeTable } from './law'
import { celsius, celsiusGiven, choose, farApart, fromAtm, inAtm, kelvinLine, kelvinPart, kelvinShown, minus, pressureNear, toAtm, undo, type Pressure, type PressureUnit, type Way } from './write'

/** A sealed sample before and after. The one that is asked for is left out; `unit` is the unit a new pressure is asked in. */
export interface Sample {
  p1: Pressure
  p2?: Pressure
  unit?: PressureUnit
  v1: string
  v2?: string
  volume: 'L' | 'mL'
  t1: string
  t2?: string
}

/** The unit of the second pressure, given or asked. */
const secondUnit = (s: Sample): PressureUnit => s.p2?.unit ?? s.unit ?? s.p1.unit
const isMixed = (s: Sample): boolean => secondUnit(s) !== s.p1.unit

/** P₁ ÷ P₂ as steps, with the unit change in it when the two are printed in different units. */
function pressureRatio(s: Sample): Way {
  const change: Way = isMixed(s) ? [...toAtm(s.p1.unit), ...undo(toAtm(s.p2!.unit))] : []
  return [['*', s.p1.text], ...change, ['/', s.p2!.text]]
}
const heat = (top: string, bottom: string): Way => [['*', top], ['/', bottom]]

/** The new volume or pressure: the task, and each slip's own task. */
interface Worked {
  task: SigFigTask
  slips: MeasuredSlip[]
  line: string
}

const mixedLine = (s: Sample): string => (isMixed(s) ? (secondUnit(s) === 'mmHg' || s.p1.unit === 'mmHg' ? CONSTANTS.mmHgPerAtm.line : CONSTANTS.kPaPerAtm.line) : '')

/** The old pressure in the unit of the new one: "745 mmHg ÷ 760 mmHg/atm". */
function changedUnit(s: Sample): string {
  const { text, unit } = s.p1
  if (!isMixed(s)) return `${text} ${unit}`
  const other = unit === 'atm' ? secondUnit(s) : unit
  const per = `${other === 'mmHg' ? CONSTANTS.mmHgPerAtm.text : CONSTANTS.kPaPerAtm.text} ${other}/atm`
  return `${text} ${unit} ${unit === 'atm' ? '×' : '÷'} ${per}`
}

/**
 * Both answers are `first` × one ratio × T₂ ÷ T₁. `other` is the ratio that is not the temperature's; a unit change is part
 * of it for a volume, and stays with the pressure itself (`own`) when a pressure is asked.
 */
function worked(s: Sample): Worked {
  const [T1, T2] = [kelvin(s.t1), kelvin(s.t2!)]
  const forVolume = s.p2 !== undefined
  const first = forVolume ? s.v1 : s.p1.text
  const own: Way = !forVolume && isMixed(s) ? [...toAtm(s.p1.unit), ...undo(toAtm(secondUnit(s)))] : []
  const other: Way = forVolume ? pressureRatio(s) : [['*', s.v1], ['/', s.v2!]]
  const slips: MeasuredSlip[] = []
  if (Number(s.t1) > 0 && Number(s.t2) > 0) slips.push({ id: 'gas_celsius_used', task: chainTask(first, ...own, ...other, ...heat(s.t2!, s.t1)), witness: `You put ${celsius(s.t1)} and ${celsius(s.t2!)} into the law as they are. A gas law only works in kelvin.` })
  slips.push(
    { id: 'gas_law_flipped', task: chainTask(first, ...own, ...other, ...heat(T1, T2)), witness: 'You turned the temperature ratio over: the old temperature went on top and the new one below.' },
    { id: 'gas_law_flipped', task: chainTask(first, ...own, ...undo(other), ...heat(T2, T1)), witness: forVolume ? 'You let the volume follow the pressure, as if the two rose and fell together.' : 'You let the pressure follow the volume, as if the two rose and fell together.' },
    { id: 'gas_left_one_out', task: chainTask(first, ...own, ...other), witness: 'You left the change of temperature out, as if the gas had stayed equally warm.' },
    { id: 'gas_left_one_out', task: chainTask(first, ...own, ...heat(T2, T1)), witness: `You left the change of ${forVolume ? 'pressure' : 'volume'} out and used only the temperatures.` },
  )
  const task = chainTask(first, ...own, ...other, ...heat(T2, T1))
  const [K1, K2] = [`${kelvinShown(s.t1)} K`, `${kelvinShown(s.t2!)} K`]
  const line = forVolume
    ? `V₂ = ${s.v1} ${s.volume} × ${isMixed(s) ? `(${changedUnit(s)})` : changedUnit(s)} × ${K2} ÷ (${K1} × ${s.p2!.text} ${s.p2!.unit}) = ${answerText(task)} ${s.volume}`
    : `P₂ = ${isMixed(s) ? `(${changedUnit(s)})` : changedUnit(s)} × ${s.v1} ${s.volume} × ${K2} ÷ (${K1} × ${s.v2} ${s.volume}) = ${answerText(task)} ${secondUnit(s)}`
  return { task, slips, line }
}

const UNIT_WORDS = { L: 'liters', mL: 'milliliters' } as const
const nudgeFor = (s: Sample): string =>
  isMixed(s)
    ? `One pressure is in ${s.p1.unit} and the other in ${secondUnit(s)}. Bring them to one unit first. Then set up one ratio for each thing that changes.`
    : 'Two things change here, so there are two ratios. For each one, decide on its own whether it makes the answer bigger or smaller.'

function measuredAnswer(s: Sample): Part {
  const { task, slips, line } = worked(s)
  const forVolume = s.p2 !== undefined
  const unit = forVolume ? s.volume : secondUnit(s)
  return measuredPart(
    {
      id: 'b',
      label: forVolume ? 'New volume' : 'New pressure',
      ask: `What is the new ${forVolume ? 'volume' : 'pressure'}, in ${forVolume ? UNIT_WORDS[s.volume] : unit}?`,
      unit,
      hint: HINTS.measured,
      nudge: nudgeFor(s),
      ruleCard: 'gas-combined',
      reveal: [`New temperature: ${kelvinLine(s.t2!)}.`, line],
      wrongNote: isMixed(s) ? 'Check the units first: both pressures in one unit, both temperatures in kelvin. Then check which way each ratio goes.' : 'Check each ratio on its own: which way does this change push the answer?',
    },
    task,
    slips,
  )
}

/** The new temperature before rounding, in kelvin, with this many kelvins at 0 °C. */
function newKelvin(s: Sample, zero = 273): number {
  return ((Number(s.t1) + zero) * inAtm(s.p2!) * Number(s.v2)) / (inAtm(s.p1) * Number(s.v1))
}

function temperatureParts(s: Sample): Part[] {
  const T1 = Number(s.t1) + 273
  const T2 = newKelvin(s)
  const [p, v] = [inAtm(s.p2!) / inAtm(s.p1), Number(s.v2) / Number(s.v1)]
  const to = { places: 0 }
  const whole = Math.round(T2)
  return [
    makePart(
      {
        id: 'b',
        label: 'New temperature in kelvin',
        ask: 'What is the new temperature, in kelvin? Round to the nearest whole kelvin.',
        ...rounded(T2, to),
        unit: 'K',
        hint: 'Type a whole number of kelvins.',
        nudge: nudgeFor(s),
        ruleCard: 'gas-combined',
        reveal: [`T₂ = ${kelvinShown(s.t1)} K × ${s.p2!.text} ${s.p2!.unit} × ${s.v2} ${s.volume} ÷ (${isMixed(s) ? `(${changedUnit(s)})` : changedUnit(s)} × ${s.v1} ${s.volume}) = ${whole} K`],
        wrongNote: isMixed(s) ? 'Check the units first: both pressures have to be in one unit. Then check which way each ratio goes.' : 'Check each ratio on its own: more pressure and more room both belong to a warmer gas.',
      },
      [
        Number(s.t1) > 0 && { id: 'gas_celsius_used', ...roundedSlip(Number(s.t1) * p * v, to), witness: `You multiplied ${celsius(s.t1)} by the ratios instead of the kelvin temperature.` },
        { id: 'gas_law_flipped', ...roundedSlip((T1 * v) / p, to), witness: 'You turned the pressure ratio over: the old pressure went on top and the new one below.' },
        { id: 'gas_law_flipped', ...roundedSlip((T1 * p) / v, to), witness: 'You turned the volume ratio over: the old volume went on top and the new one below.' },
        { id: 'gas_left_one_out', ...roundedSlip(T1 * p, to), witness: 'You left the change of volume out and used only the pressures.' },
        { id: 'gas_left_one_out', ...roundedSlip(T1 * v, to), witness: 'You left the change of pressure out and used only the volumes.' },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'New temperature in °C',
        ask: 'What is that in °C? Round to the nearest whole degree.',
        ...rounded(T2 - 273, to),
        unit: '°C',
        hint: 'Type a whole number of degrees.',
        nudge: 'The two scales have equally big degrees, and only their starting points differ.',
        ruleCard: 'gas-kelvin',
        reveal: [`${whole} − 273 = ${minus(whole - 273)} °C`],
        wrongNote: 'Undo what you did in the first part, where you went the other way.',
      },
      [
        { id: 'gas_kelvin_given', ...roundedSlip(T2, to), witness: 'That is still the temperature in kelvin. The question asks for °C.' },
        { id: 'gas_kelvin_subtracted', ...roundedSlip(T2 + 273, to), witness: 'You added 273 on the way to °C. It is added on the way to kelvin, and here you are going back.' },
      ],
    ),
  ]
}

export function combinedDraft(s: Sample, prompt: string): PartsDraft {
  const asked = s.t2 === undefined ? 'temperature' : s.p2 === undefined ? 'pressure' : 'volume'
  return {
    title: 'Everything changes at once',
    prompt,
    ...(isMixed(s) ? { givens: [mixedLine(s)] } : {}),
    figures: [
      changeTable([
        { what: 'P', before: `${s.p1.text} ${s.p1.unit}`, after: s.p2 ? `${s.p2.text} ${s.p2.unit}` : `? ${secondUnit(s)}` },
        { what: 'V', before: `${s.v1} ${s.volume}`, after: s.v2 ? `${s.v2} ${s.volume}` : `? ${s.volume}` },
        { what: 'T', before: celsius(s.t1), after: s.t2 ? celsius(s.t2) : '? °C' },
      ]),
    ],
    parts: [
      kelvinPart('a', s.t1, { label: 'Old temperature in kelvin', ask: `What is the old temperature, ${celsius(s.t1)}, in kelvin? Round to the nearest whole kelvin.`, ruleCard: 'gas-kelvin' }),
      ...(asked === 'temperature' ? temperatureParts(s) : [measuredAnswer(s)]),
    ],
    cards: ['gas-keys'],
    params: { variant: `${asked}${isMixed(s) ? ', two units' : ''}`, before: `${s.p1.text} ${s.p1.unit}, ${s.v1} ${s.volume}, ${s.t1}`, after: `${s.p2?.text ?? '?'}, ${s.v2 ?? '?'}, ${s.t2 ?? '?'}` },
  }
}

// ---------------------------------------------------------------------------
// Real containers, and numbers that suit them
// ---------------------------------------------------------------------------

interface Told {
  p1: string
  p2: string
  v1: string
  v2: string
  t1: string
  t2: string
}
/** Pressures in atm, volumes in their own unit, temperatures in °C. */
interface Scene {
  size: [lo: number, hi: number, unit: 'L' | 'mL']
  p1: [number, number]
  t1: [number, number]
  /** New over old pressure or volume, whichever is told. */
  factor: [number, number]
  /** The new temperature: drawn from here, or for a temperature that is asked, what its answer has to stay within. */
  t2: [number, number]
  /** New over old volume, when the pressure and the volume are both told. */
  stretch?: [number, number]
  tell: (d: Told) => string
}

const FOR_VOLUME: Scene[] = [
  { size: [4, 60, 'L'], p1: [0.95, 1.04], t1: [12, 34], factor: [0.27, 0.62], t2: [-60, -28], tell: (d) => `A research balloon leaves the ground with ${d.v1} of helium in it, at ${d.p1} and ${d.t1}. High up, the helium in it is at ${d.p2} and ${d.t2}.` },
  { size: [1.1, 24, 'L'], p1: [0.6, 3], t1: [12, 45], factor: [0.3, 0.8], t2: [90, 240], tell: (d) => `A cylinder with a sliding piston holds ${d.v1} of nitrogen at ${d.p1} and ${d.t1}. The piston moves while the gas is heated, until the gas is at ${d.p2} and ${d.t2}.` },
  { size: [1.1, 24, 'L'], p1: [0.6, 3], t1: [12, 45], factor: [1.3, 3], t2: [90, 240], tell: (d) => `A pump takes in ${d.v1} of argon at ${d.p1} and ${d.t1} and squeezes it. The argon comes out hot, at ${d.p2} and ${d.t2}.` },
  { size: [110, 620, 'mL'], p1: [0.95, 1.05], t1: [16, 36], factor: [1.2, 2.6], t2: [-60, -24], tell: (d) => `A thick rubber bag holds ${d.v1} of air at ${d.p1} and ${d.t1}. In a cold pressure chamber the air in the bag ends up at ${d.p2} and ${d.t2}.` },
]
const FOR_PRESSURE: Scene[] = [
  { size: [1.1, 24, 'L'], p1: [0.6, 3], t1: [12, 45], factor: [0.4, 0.85], t2: [90, 240], tell: (d) => `A cylinder with a sliding piston holds ${d.v1} of oxygen at ${d.p1} and ${d.t1}. The piston squeezes the oxygen into ${d.v2}, and it warms up to ${d.t2}.` },
  { size: [110, 480, 'mL'], p1: [0.96, 1.05], t1: [12, 34], factor: [0.25, 0.6], t2: [75, 170], tell: (d) => `A pump takes in ${d.v1} of air at ${d.p1} and ${d.t1}. One quick push squeezes the air into ${d.v2} and heats it to ${d.t2}.` },
  { size: [2, 24, 'L'], p1: [2.2, 6], t1: [16, 38], factor: [1.4, 3], t2: [-60, -24], tell: (d) => `A tank of ${d.v1} holds helium at ${d.p1} and ${d.t1}. All of it is moved into a tank of ${d.v2} in a cold room, where it cools to ${d.t2}.` },
]
const FOR_TEMPERATURE: Scene[] = [
  { size: [1.1, 24, 'L'], p1: [0.6, 3], t1: [12, 60], factor: [1.2, 2.6], stretch: [0.5, 1.3], t2: [-60, 300], tell: (d) => `A cylinder with a sliding piston holds ${d.v1} of nitrogen at ${d.p1} and ${d.t1}. Later the same nitrogen fills ${d.v2} at ${d.p2}. Its temperature has changed too.` },
  { size: [4, 60, 'L'], p1: [0.95, 1.04], t1: [12, 34], factor: [0.27, 0.6], stretch: [1.3, 2.9], t2: [-60, -10], tell: (d) => `A research balloon leaves the ground with ${d.v1} of helium in it, at ${d.p1} and ${d.t1}. High up, the helium fills ${d.v2} at ${d.p2}, and it is colder than it was.` },
  { size: [110, 480, 'mL'], p1: [0.96, 1.05], t1: [12, 34], factor: [1.8, 4.2], stretch: [0.3, 0.7], t2: [75, 300], tell: (d) => `A pump takes in ${d.v1} of air at ${d.p1} and ${d.t1}. One quick push squeezes the air into ${d.v2} at ${d.p2}, and the air gets hot.` },
]

const three = (rng: Rng, x: number): string => givenNumber(rng, 3, x * 0.97, x * 1.03)
const times = (rng: Rng, [lo, hi]: [number, number]): number => lo + rng.next() * (hi - lo)

/** The two pressure units of a seed: 25 % of the time not the same one. */
function units(seed: number, highest: number): [PressureUnit, PressureUnit] {
  const pick = <K extends PressureUnit>(weights: Record<K, number>, question: number): PressureUnit => choose(seed, question, weights)
  // 999 mmHg is the most that three figures can say.
  const small = highest * 760 < 990
  const one: PressureUnit = small ? pick({ atm: 50, kPa: 30, mmHg: 20 }, 1) : pick({ atm: 65, kPa: 35 }, 1)
  if (choose(seed, 2, { same: 75, mixed: 25 }) === 'same') return [one, one]
  // The other unit always trades with atm, so the prompt needs only one line for it.
  if (one !== 'atm') return [one, 'atm']
  return ['atm', small ? pick({ mmHg: 60, kPa: 40 }, 3) : 'kPa']
}

/** Whether the new value is at least a tenth away from the old one: leaving out a smaller change lands beside the right answer. */
const changes = (before: number, after: number): boolean => Math.abs(after / before - 1) >= 0.1

/** The other honest ways to the same answer agree, and it is written without a doubt. */
function fair(s: Sample): boolean {
  if (s.p2 && !changes(inAtm(s.p1), inAtm(s.p2))) return false
  if (s.v2 !== undefined && !changes(Number(s.v1), Number(s.v2))) return false
  if (s.t2 !== undefined) {
    if (!farApart(s.t1, s.t2)) return false
    const { task } = worked(s)
    if (!cleanAnswer(task)) return false
    const kPa = isMixed(s) && [s.p1.unit, secondUnit(s)].includes('kPa')
    const routes = honestRoutes(task, { celsius: [s.t1, s.t2] })
    if (kPa) routes.push({ ...task, terms: ('terms' in task ? task.terms : []).map((t) => (t.text === '101.3' ? { text: '101.325' } : t)) } as SigFigTask)
    return agreeing(task, routes)
  }
  const T2 = newKelvin(s)
  const t2 = T2 - 273
  return Math.abs(t2 - Number(s.t1)) >= 40 && Math.round(t2) !== 0 && Math.round(T2) === Math.round(newKelvin(s, 273.15)) && Math.round(t2) === Math.round(newKelvin(s, 273.15) - 273.15) && edgeDistance(T2, 0) > 0.05
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const asked = planOf(seed, { volume: 40, pressure: 35, temperature: 25 })
  const scene = rng.pick({ volume: FOR_VOLUME, pressure: FOR_PRESSURE, temperature: FOR_TEMPERATURE }[asked])
  const [u1, u2] = units(seed, Math.max(scene.p1[1], scene.p1[1] * (asked === 'pressure' ? 1.7 / scene.factor[0] : scene.factor[1])))
  const [lo, hi, volume] = scene.size
  const p1 = pressureNear(rng, u1, ...scene.p1)
  const v1 = givenNumber(rng, 3, lo, hi)
  const base = { p1, v1, volume, t1: celsiusGiven(rng, ...scene.t1) }
  const p2 = () => {
    const atm = inAtm(p1) * times(rng, scene.factor)
    return pressureNear(rng, u2, atm * 0.97, atm * 1.03)
  }
  const s: Sample =
    asked === 'volume'
      ? { ...base, p2: p2(), t2: celsiusGiven(rng, ...scene.t2) }
      : asked === 'pressure'
        ? { ...base, unit: u2, v2: three(rng, Number(v1) * times(rng, scene.factor)), t2: celsiusGiven(rng, ...scene.t2) }
        : { ...base, p2: p2(), v2: three(rng, Number(v1) * times(rng, scene.stretch!)) }
  if (!fair(s)) return null
  // A pressure that is asked in kPa or mmHg stays inside the sizes that are given elsewhere.
  if (asked === 'pressure' && Number(answerText(worked(s).task)) > fromAtm(u2 === 'mmHg' ? 1.31 : 9.5, u2)) return null
  if (asked === 'temperature' && !(newKelvin(s) - 273 >= scene.t2[0] && newKelvin(s) - 273 <= scene.t2[1])) return null
  const at = (p?: Pressure) => (p ? `${p.text} ${p.unit}` : '')
  return combinedDraft(s, scene.tell({ p1: at(s.p1), p2: at(s.p2), v1: `${s.v1} ${volume}`, v2: `${s.v2 ?? ''} ${volume}`, t1: celsius(s.t1), t2: s.t2 ? celsius(s.t2) : '' }))
}

export const COMBINED: PartsTemplate = {
  id: 'gas.combined',
  title: 'Everything changes at once',
  description: 'Pressure, volume and temperature of one sealed gas all change: put the temperature in kelvin, then find the one value that is missing.',
  draw,
}
