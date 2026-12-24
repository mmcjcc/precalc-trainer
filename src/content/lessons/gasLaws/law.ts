/** gas.law: two quantities of a gas change and the rest stay put. How are the two related, and what is the new value? */
import { answerText, chainTask, foldSum, givenNumber, honestRoutes, kelvin } from '@/content/chemistry/measure'
import { cleanAnswer } from '@/content/lessons/stoichiometry/write'
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { agreeing, measuredPart, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { celsius, celsiusGiven, choose, farApart, inAtm, kelvinLine, kelvinPart, kelvinShown, minus, pressureNear, type PressureUnit } from './write'

export type What = 'P' | 'V' | 'T' | 'n'

/** The quantity that is known before and after. */
export interface Known {
  what: What
  before: string
  after: string
  /** 'atm', 'mL', '°C' ... */
  unit: string
  /** The prompt says how much gas went in, not how much there is afterwards. */
  added?: string
}
/** The quantity whose new value is asked. */
export interface Asked {
  what: What
  before: string
  unit: string
}

const NAMES: Record<What, string> = { P: 'pressure', V: 'volume', T: 'temperature', n: 'amount of gas' }
const UNITS: Record<string, string> = { atm: 'atm', kPa: 'kPa', mmHg: 'mmHg', L: 'liters', mL: 'milliliters', mol: 'moles', '°C': '°C' }

/** Pressure and volume trade off; every other pair goes together. */
const isInverse = (a: What, b: What): boolean => (a === 'P' && b === 'V') || (a === 'V' && b === 'P')

/** Why the pair behaves as it does: what stays put, and what the particles do. */
function why(a: What, b: What): string {
  const pair = [a, b].sort().join('')
  if (pair === 'PV') return 'The temperature and the amount of gas stay the same. In less room the particles hit the walls more often, and in more room less often. So one goes up as the other goes down: P₁V₁ = P₂V₂.'
  if (pair === 'TV') return 'The pressure and the amount of gas stay the same. Warmer gas needs more room, and cooler gas needs less. So they move together: V₁/T₁ = V₂/T₂.'
  if (pair === 'PT') return 'The volume and the amount of gas stay the same. Warmer particles hit the walls harder, and cooler ones hit them less hard. So they move together: P₁/T₁ = P₂/T₂.'
  return 'The temperature and the pressure stay the same. More gas needs more room, and less gas needs less. So they move together: V₁/n₁ = V₂/n₂.'
}

function relationPart(a: What, b: What): Part {
  const inverse = isInverse(a, b)
  return makePart(
    {
      id: 'a',
      label: 'The relation',
      ask: 'How are the two changing quantities related here?',
      kind: 'choice',
      layout: 'stack',
      choices: [
        { id: 'direct', text: 'Direct: they go up together and down together' },
        { id: 'inverse', text: 'Inverse: one goes up while the other goes down' },
      ],
      answer: inverse ? 'inverse' : 'direct',
      nudge: 'Find the two quantities that change, and think of the gas particles. If one of the two goes up, what must the other do?',
      ruleCard: 'gas-together',
      reveal: [why(a, b)],
      wrongNote: 'Look at the table for the two quantities that change, and picture what the gas particles do.',
    },
    [
      {
        id: 'gas_law_flipped',
        answer: inverse ? 'direct' : 'inverse',
        witness: inverse ? `You let the ${NAMES[a]} and the ${NAMES[b]} rise and fall together here.` : `You let the ${NAMES[a]} and the ${NAMES[b]} work against each other here.`,
      },
    ],
  )
}

export const withUnit = (text: string, unit: string): string => (unit === '°C' ? celsius(text) : `${text} ${unit}`)

const ROW: Record<What, string> = { P: 'Pressure', V: 'Volume', T: 'Temperature', n: 'Amount of gas' }

/** Before and after, in the units of the prompt; what is asked is a question mark. */
export function changeTable(rows: readonly { what: What; before: string; after: string }[]): PartsFigure {
  const order: What[] = ['P', 'V', 'T', 'n']
  const sorted = [...rows].sort((r, s) => order.indexOf(r.what) - order.indexOf(s.what))
  return { kind: 'table', spec: { head: ['', 'Before', 'After'], rows: sorted.map((r) => [ROW[r.what], r.before, r.after]), rowHeads: true } }
}

const SIZE_FIRST = 'Say first whether the answer has to be bigger or smaller than the old value. Then set up the ratio that makes it so.'

/** The new pressure, volume or amount: the old one times one ratio. */
function newValuePart(id: string, known: Known, asked: Asked): Part {
  const inverse = isInverse(known.what, asked.what)
  const hot = known.what === 'T'
  const [k1, k2] = hot ? [kelvin(known.before), kelvin(known.after)] : [known.before, known.after]
  const [top, bottom] = inverse ? [k1, k2] : [k2, k1]
  const task = chainTask(asked.before, ['*', top], ['/', bottom])
  const slips: MeasuredSlip[] = []
  if (hot && Number(known.before) > 0 && Number(known.after) > 0) slips.push({ id: 'gas_celsius_used', task: chainTask(asked.before, ['*', known.after], ['/', known.before]), witness: `You put ${celsius(known.before)} and ${celsius(known.after)} into the ratio as they are. A gas law only works in kelvin.` })
  slips.push({
    id: 'gas_law_flipped',
    task: chainTask(asked.before, ['*', bottom], ['/', top]),
    witness: inverse ? `You let the ${NAMES[asked.what]} follow the ${NAMES[known.what]}, as if the two rose and fell together.` : `Your ratio is upside down: the ${NAMES[asked.what]} moved against the ${NAMES[known.what]}.`,
  })
  const [K1, K2] = hot ? [`${kelvinShown(known.before)} K`, `${kelvinShown(known.after)} K`] : [withUnit(known.before, known.unit), withUnit(known.after, known.unit)]
  const [T, B] = inverse ? [K1, K2] : [K2, K1]
  return measuredPart(
    {
      id,
      label: `New ${NAMES[asked.what]}`,
      ask: `What is the new ${NAMES[asked.what]}, in ${UNITS[asked.unit]}?`,
      unit: asked.unit,
      hint: HINTS.measured,
      nudge: SIZE_FIRST,
      ruleCard: 'gas-together',
      reveal: [
        ...(hot ? [`Old temperature: ${kelvinLine(known.before)}.`] : []),
        ...(known.added ? [`Gas in it now: ${known.before} + ${known.added} = ${known.after} mol.`] : []),
        `New ${NAMES[asked.what]}: ${withUnit(asked.before, asked.unit)} × ${T} ÷ ${B} = ${withUnit(answerText(task), asked.unit)}`,
      ],
      wrongNote: known.added ? 'The law compares all the gas before with all the gas after. Count what was in there already.' : hot ? 'Check that both temperatures are in kelvin, and that your answer moved the right way.' : 'Check the direction first: should the new value be bigger or smaller than the old one?',
    },
    task,
    slips,
  )
}

/** The new temperature in °C, to the nearest degree. */
function newTemperaturePart(id: string, known: Known, t1: string): Part {
  const [k1, k2, t] = [Number(known.before), Number(known.after), Number(t1)]
  const T1 = t + 273
  const T2 = (T1 * k2) / k1
  const to = { places: 0 }
  return makePart(
    {
      id,
      label: 'New temperature',
      ask: 'What is the new temperature, in °C? Round to the nearest whole degree.',
      ...rounded(T2 - 273, to),
      unit: '°C',
      hint: 'Type a whole number of degrees.',
      nudge: 'The law works in kelvin and the question is in °C. So there is a change of scale at the start and another one at the end.',
      ruleCard: 'gas-kelvin',
      reveal: [`Old temperature: ${kelvinLine(t1)}.`, `New temperature: ${kelvinShown(t1)} K × ${withUnit(known.after, known.unit)} ÷ ${withUnit(known.before, known.unit)} = ${Math.round(T2)} K, and ${Math.round(T2)} − 273 = ${minus(Math.round(T2) - 273)} °C.`],
      wrongNote: 'Go in three steps: the old temperature in kelvin, then the ratio, then back to °C.',
    },
    [
      { id: 'gas_kelvin_given', ...roundedSlip(T2, to), witness: 'That is the new temperature in kelvin. The question asks for °C.' },
      t > 0 && { id: 'gas_celsius_used', ...roundedSlip((t * k2) / k1, to), witness: `You multiplied ${celsius(t1)} by the ratio without turning it into kelvin first.` },
      { id: 'gas_law_flipped', ...roundedSlip((T1 * k1) / k2 - 273, to), witness: `Your ratio is upside down: the temperature moved against the ${NAMES[known.what]}.` },
      { id: 'gas_kelvin_subtracted', ...roundedSlip(T2 + 273, to), witness: 'You found the kelvin temperature and then added 273 to it on the way to °C.' },
    ],
  )
}

/** One of the four laws, from the quantity known before and after and the one asked for. */
export function lawDraft(variant: string, known: Known, asked: Asked, prompt: string): PartsDraft {
  const parts = [relationPart(known.what, asked.what)]
  if (known.what === 'T') parts.push(kelvinPart('b', known.after, { label: 'New temperature in kelvin', ask: `What is the new temperature, ${celsius(known.after)}, in kelvin? Round to the nearest whole kelvin.`, ruleCard: 'gas-kelvin' }))
  const last = known.what === 'T' ? 'c' : 'b'
  parts.push(asked.what === 'T' ? newTemperaturePart(last, known, asked.before) : newValuePart(last, known, asked))
  return {
    title: 'Two at a time',
    prompt,
    figures: [
      changeTable([
        { what: known.what, before: withUnit(known.before, known.unit), after: known.added ? `${known.added} mol added` : withUnit(known.after, known.unit) },
        { what: asked.what, before: withUnit(asked.before, asked.unit), after: '?' },
      ]),
    ],
    parts,
    cards: ['gas-keys'],
    params: { variant, known: `${known.before} > ${known.after} ${known.unit}`, asked: `${asked.before} ${asked.unit}` },
  }
}

// ---------------------------------------------------------------------------
// Real containers, and numbers that suit them
// ---------------------------------------------------------------------------

/** What a scene is told with, units included. */
interface Told {
  before: string
  after: string
  start: string
  added: string
}
interface Scene {
  tell: (d: Told) => string
  /** Smallest and largest starting volume, in its unit. */
  size: [lo: number, hi: number, unit: 'L' | 'mL']
  /** Starting pressure in atm; new over old for what is known. */
  start?: [lo: number, hi: number]
  factor?: [lo: number, hi: number]
  /** Celsius before and after. */
  from?: [lo: number, hi: number]
  to?: [lo: number, hi: number]
}

// The numbers show which way the known quantity goes. A scene never says which way the other one goes: a balloon that
// "stretches" while its pressure falls has answered the first part. So nothing is pushed in, warmed or let out here.

/** Pressure known before and after, volume asked. */
const SQUEEZED: Scene[] = [
  { size: [20, 59, 'mL'], start: [0.96, 1.05], factor: [1.3, 3.2], tell: (d) => `A sealed syringe holds ${d.start} of air at ${d.before}. The plunger is moved slowly, so the air stays at room temperature, until its pressure is ${d.after}.` },
  { size: [20, 40, 'mL'], start: [0.96, 1.05], factor: [0.35, 0.75], tell: (d) => `A sealed syringe holds ${d.start} of air at ${d.before}. The plunger is moved slowly, so the air stays at room temperature, until its pressure is ${d.after}.` },
  { size: [1.1, 45, 'mL'], start: [2.2, 5.5], factor: [0.22, 0.75], tell: (d) => `A diver lets go of an air bubble of ${d.start} where the pressure is ${d.before}. The bubble rises through water that is equally warm all the way, up to a place where the pressure is ${d.after}.` },
  { size: [1.1, 24, 'L'], start: [0.6, 3], factor: [1.3, 3.5], tell: (d) => `A cylinder with a sliding piston holds ${d.start} of nitrogen at ${d.before}. The piston moves slowly, and a water bath keeps the gas equally warm all the time. The pressure ends at ${d.after}.` },
  { size: [1.1, 9, 'L'], start: [0.96, 1.05], factor: [0.3, 0.75], tell: (d) => `A balloon with ${d.start} of helium at ${d.before} hangs in a glass chamber. Air is pumped out of the chamber, and the temperature stays the same all the time. The balloon is soft, and in the end the gas in it is at ${d.after}.` },
]
/** Volume known before and after, pressure asked. */
const RESIZED: Scene[] = [
  { size: [110, 480, 'mL'], start: [0.96, 1.05], factor: [0.3, 0.75], tell: (d) => `The opening of a bicycle pump is blocked while it holds ${d.before} of air at ${d.start}. The handle is pushed down slowly, so the air stays at room temperature, until the air is squeezed into ${d.after}.` },
  { size: [2, 30, 'L'], start: [2.2, 8.5], factor: [1.4, 3.6], tell: (d) => `In a lab, a tank of ${d.before} holds helium at ${d.start} and room temperature. A valve to an empty tank is opened, and the helium spreads out until it fills ${d.after} in all. Then it is left until it is at room temperature again.` },
  { size: [1.2, 12, 'L'], start: [0.6, 2.6], factor: [0.3, 0.75], tell: (d) => `A cylinder with a sliding piston holds ${d.before} of oxygen at ${d.start}. The piston moves in slowly until the oxygen has only ${d.after}, and a water bath keeps it equally warm all the time.` },
  { size: [20, 40, 'mL'], start: [0.96, 1.05], factor: [1.3, 2.4], tell: (d) => `A sealed syringe holds ${d.before} of air at ${d.start}. The plunger is pulled out slowly, so the air stays at room temperature, until the air fills ${d.after}.` },
]
/** Temperature known before and after, volume asked. */
const SHRUNK: Scene[] = [
  { size: [0.6, 6, 'L'], from: [17, 36], to: [-60, -16], tell: (d) => `A soft balloon holds ${d.start} of air in a room at ${d.before}. It is moved to a lab freezer at ${d.after}. The rubber is so soft that the pressure in the balloon stays that of the air around it.` },
  { size: [0.6, 6, 'L'], from: [-35, -14], to: [17, 36], tell: (d) => `A soft balloon holds ${d.start} of helium outdoors on a winter day at ${d.before}. It is carried into a room at ${d.after}. The rubber is so soft that the pressure in the balloon stays that of the air around it.` },
  { size: [25, 72, 'mL'], from: [2, 32], to: [58, 98], tell: (d) => `A gas syringe with a loose plunger holds ${d.start} of air at ${d.before}. It is put into hot water, and the air warms up to ${d.after}. The plunger slides freely, so the pressure does not change.` },
  { size: [1.1, 30, 'L'], from: [12, 60], to: [110, 300], tell: (d) => `A cylinder holds ${d.start} of nitrogen at ${d.before} under a piston that slides without friction. An oven warms the gas to ${d.after}, and the piston moves so that the pressure stays the same.` },
  { size: [1.1, 30, 'L'], from: [90, 260], to: [-20, 45], tell: (d) => `A cylinder holds ${d.start} of hot argon at ${d.before} under a piston that slides without friction. The gas cools to ${d.after}, and the piston moves so that the pressure stays the same.` },
]
/** Temperature known before and after, pressure asked. */
const HEATED: Scene[] = [
  { size: [1, 1, 'L'], start: [1, 2.4], from: [4, 22], to: [47, 68], tell: (d) => `A closed steel can holds air at ${d.start} and ${d.before}. It is left in the sun until the air inside is at ${d.after}. The can keeps its shape.` },
  { size: [1, 1, 'L'], start: [2.5, 6], from: [15, 38], to: [-60, -12], tell: (d) => `A steel gas bottle holds oxygen at ${d.start} in a workshop at ${d.before}. It is moved to cold storage at ${d.after}. The bottle is stiff, and it stays shut.` },
  { size: [1, 1, 'L'], start: [2.1, 3.4], from: [-28, -6], to: [34, 62], tell: (d) => `On a cold morning the air in a tire is at ${d.before} and ${d.start}. After a long drive it is at ${d.after}. No air gets out, and the tire keeps its size.` },
  { size: [1, 1, 'L'], start: [0.4, 1.5], from: [15, 60], to: [110, 300], tell: (d) => `A gas is sealed in a glass bulb at ${d.start} and ${d.before}. An oven heats the bulb to ${d.after}. The glass keeps its size.` },
]
/** Volume known before and after, temperature asked. */
const TO_SIZE: Scene[] = [
  { size: [25, 60, 'mL'], from: [4, 32], factor: [1.14, 1.3], tell: (d) => `A gas syringe with a loose plunger holds ${d.before} of air at ${d.start}. It is put into an oil bath of another temperature. The plunger slides freely, so the pressure does not change, and in the end the air fills ${d.after}.` },
  { size: [1.1, 30, 'L'], from: [12, 60], factor: [1.2, 1.7], tell: (d) => `A cylinder holds ${d.before} of nitrogen at ${d.start} under a piston that slides without friction. The temperature of the gas is changed at the same pressure until it fills ${d.after}.` },
  { size: [1.1, 30, 'L'], from: [70, 260], factor: [0.5, 0.86], tell: (d) => `A cylinder holds ${d.before} of argon at ${d.start} under a piston that slides without friction. Later the argon has another temperature. It is still at the same pressure, and it fills ${d.after}.` },
]
/** Pressure known before and after, temperature asked. */
const TO_PRESSURE: Scene[] = [
  { size: [1, 1, 'L'], start: [1.1, 3.5], from: [12, 34], factor: [1.16, 1.8], tell: (d) => `A closed steel tank holds air at ${d.before} and ${d.start}. The temperature of the air is changed until the pressure inside is ${d.after}. The tank is stiff and keeps its size.` },
  { size: [1, 1, 'L'], start: [2.5, 6], from: [15, 38], factor: [0.74, 0.85], tell: (d) => `A steel gas bottle holds oxygen at ${d.before} and ${d.start}. It is moved to a storage room, and after a few hours the pressure in it is ${d.after}. The bottle is stiff, and nothing leaks.` },
  { size: [1, 1, 'L'], start: [0.4, 1.3], from: [15, 60], factor: [1.2, 1.7], tell: (d) => `A gas is sealed in a glass bulb at ${d.before} and ${d.start}. The temperature of the gas is changed until it is at ${d.after}. The glass keeps its size.` },
]
/** Amount known before and after, volume asked. */
const FILLED: Scene[] = [
  { size: [0.07, 0.6, 'L'], factor: [1.3, 2.4], tell: (d) => `A soft balloon holds ${d.before} of helium and has a volume of ${d.start}. Another ${d.added} of helium is blown in, at the same temperature and pressure.` },
  { size: [0.2, 2.5, 'L'], factor: [1.3, 2.6], tell: (d) => `A gas bag in a lab holds ${d.before} of nitrogen, which fills ${d.start}. Then ${d.added} more is let in, at the same temperature and pressure.` },
  { size: [0.2, 2.5, 'L'], factor: [0.35, 0.78], tell: (d) => `A gas bag in a lab holds ${d.before} of nitrogen, which fills ${d.start}. Some of it is let out until ${d.after} is left, at the same temperature and pressure.` },
]
/** Volume known before and after, amount asked. */
const COUNTED: Scene[] = [
  { size: [0.07, 0.6, 'L'], factor: [1.3, 2.4], tell: (d) => `A soft balloon holds ${d.start} of helium and has a volume of ${d.before}. The amount of helium in it is changed, at the same temperature and pressure, until the volume is ${d.after}.` },
  { size: [0.2, 2.5, 'L'], factor: [0.35, 0.78], tell: (d) => `A gas bag in a lab holds ${d.start} of nitrogen, which fills ${d.before}. A valve lets gas in or out, at the same temperature and pressure, until the bag has a volume of ${d.after}.` },
]

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const PRESSURE_UNITS = { atm: 50, kPa: 30, mmHg: 20 } as const
const three = (rng: Rng, lo: number, hi: number): string => givenNumber(rng, 3, lo, hi)
/** A new value beside an old one: old × a factor from the scene, give or take 2 %. */
const changed = (rng: Rng, old: number, [lo, hi]: [number, number]): number => old * (lo + rng.next() * (hi - lo))
const close = (rng: Rng, x: number): string => three(rng, x * 0.98, x * 1.02)

/** The pressure unit for this seed; a pressure over 999 mmHg would need four digits, so it goes in atm. */
function pressureUnit(seed: number, highest: number): PressureUnit {
  const unit = choose(seed, 1, PRESSURE_UNITS)
  return highest * 760 > 990 && unit === 'mmHg' ? 'atm' : unit
}

/** Both honest ways to kelvin, and the answer written without a doubt. */
function fair(known: Known, asked: Asked): boolean {
  if (asked.what === 'T') {
    const T = (zero: number) => ((Number(asked.before) + zero) * Number(known.after)) / Number(known.before) - zero
    const t2 = T(273)
    return t2 >= -60 && t2 <= 300 && Math.abs(t2 - Number(asked.before)) >= 40 && Math.round(t2) !== 0 && Math.round(t2) === Math.round(T(273.15)) && edgeDistance(t2, 0) > 0.03
  }
  const hot = known.what === 'T'
  if (hot && !farApart(known.before, known.after)) return false
  const [k1, k2] = hot ? [kelvin(known.before), kelvin(known.after)] : [known.before, known.after]
  const task = isInverse(known.what, asked.what) ? chainTask(asked.before, ['*', k1], ['/', k2]) : chainTask(asked.before, ['*', k2], ['/', k1])
  return cleanAnswer(task) && (!hot || agreeing(task, honestRoutes(task, { celsius: [known.before, known.after] })))
}

function drawBoyle(rng: Rng, seed: number): [Scene, Known, Asked] {
  const forVolume = choose(seed, 2, { V: 60, P: 40 }) === 'V'
  const scene = rng.pick(forVolume ? SQUEEZED : RESIZED)
  const [lo, hi, unit] = scene.size
  const start = scene.start!
  const factor = scene.factor!
  const V1 = three(rng, lo, hi)
  if (forVolume) {
    const u = pressureUnit(seed, start[1] * factor[1])
    const p1 = pressureNear(rng, u, ...start)
    const at = changed(rng, inAtm(p1), factor)
    const p2 = pressureNear(rng, u, at * 0.97, at * 1.03)
    return [scene, { what: 'P', before: p1.text, after: p2.text, unit: u }, { what: 'V', before: V1, unit }]
  }
  const u = pressureUnit(seed, start[1] / factor[0])
  const p1 = pressureNear(rng, u, ...start)
  return [scene, { what: 'V', before: V1, after: close(rng, changed(rng, Number(V1), factor)), unit }, { what: 'P', before: p1.text, unit: u }]
}

function drawWarm(rng: Rng, seed: number, about: 'V' | 'P', forTemperature: boolean): [Scene, Known, Asked] {
  const pool = about === 'V' ? (forTemperature ? TO_SIZE : SHRUNK) : forTemperature ? TO_PRESSURE : HEATED
  const scene = rng.pick(pool)
  const t1 = celsiusGiven(rng, ...scene.from!)
  const u = about === 'V' ? scene.size[2] : pressureUnit(seed, scene.start![1] * 1.8)
  const y1 = about === 'V' ? three(rng, scene.size[0], scene.size[1]) : pressureNear(rng, u as PressureUnit, ...scene.start!).text
  if (forTemperature) return [scene, { what: about, before: y1, after: close(rng, changed(rng, Number(y1), scene.factor!)), unit: u }, { what: 'T', before: t1, unit: '°C' }]
  return [scene, { what: 'T', before: t1, after: celsiusGiven(rng, ...scene.to!), unit: '°C' }, { what: about, before: y1, unit: u }]
}

function drawAmount(rng: Rng, seed: number): [Scene, Known, Asked] | null {
  const forVolume = choose(seed, 2, { V: 65, n: 35 }) === 'V'
  const scene = rng.pick(forVolume ? FILLED : COUNTED)
  const n1 = three(rng, scene.size[0], scene.size[1])
  // A mole of gas near room temperature and 1 atm fills about 24 L.
  const V1 = close(rng, Number(n1) * (23.2 + 1.8 * rng.next()))
  if (!forVolume) return [scene, { what: 'V', before: V1, after: close(rng, changed(rng, Number(V1), scene.factor!)), unit: 'L' }, { what: 'n', before: n1, unit: 'mol' }]
  const n2 = changed(rng, Number(n1), scene.factor!)
  if (scene.factor![0] < 1) return [scene, { what: 'n', before: n1, after: close(rng, n2), unit: 'mol' }, { what: 'V', before: V1, unit: 'L' }]
  const added = three(rng, (n2 - Number(n1)) * 0.95, (n2 - Number(n1)) * 1.05)
  // 0.945 + 1.32 would have to be rounded before it goes on.
  if (added.split('.')[1]?.length !== n1.split('.')[1]?.length) return null
  return [scene, { what: 'n', before: n1, after: foldSum([n1, added]), unit: 'mol', added }, { what: 'V', before: V1, unit: 'L' }]
}

const LAWS = { boyle: 45, charles: 21, gayLussac: 17, avogadro: 17 } as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const law = planOf(seed, LAWS)
  const forTemperature = (law === 'charles' || law === 'gayLussac') && choose(seed, 3, { T: 30, other: 70 }) === 'T'
  const found = law === 'boyle' ? drawBoyle(rng, seed) : law === 'avogadro' ? drawAmount(rng, seed) : drawWarm(rng, seed, law === 'charles' ? 'V' : 'P', forTemperature)
  if (!found) return null
  const [scene, known, asked] = found
  if (!fair(known, asked)) return null
  if (known.added && !/[1-9]$/.test(known.after)) return null
  const prompt = scene.tell({ before: withUnit(known.before, known.unit), after: withUnit(known.after, known.unit), start: withUnit(asked.before, asked.unit), added: `${known.added ?? ''} mol` })
  return lawDraft(`${law}${asked.what === 'T' ? ', temperature asked' : ''}`, known, asked, prompt)
}

export const LAW: PartsTemplate = {
  id: 'gas.law',
  title: 'Two at a time',
  description: 'Two things about a gas change and the rest stay the same: say how they are related, then find the new pressure, volume, temperature or amount.',
  draw,
}
