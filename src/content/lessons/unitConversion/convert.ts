/** ms.convert: two conversions of different kinds: a rate, an area or a volume, a density, or a daily amount added up. */
import { chainTask, counted, givenNumber, type Step } from '@/content/chemistry/measure'
import { planOf } from '@/content/parts/build'
import type { MeasuredBase } from '@/content/parts/grade'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { exact, factorTex, part, qty, shownText, sound, tenSteps, type Slip } from './write'

/** One of the two conversions of a problem, without its place in it. */
export interface Item {
  kind: 'rate' | 'power' | 'density' | 'count'
  /** What the prompt says about it. */
  sentence: string
  base: Omit<MeasuredBase, 'id'>
  task: SigFigTask
  slips: (Slip | false)[]
}

const HINT = 'Type the number with the right significant figures. The conversion factors here are exact.'
const CANCEL = 'The unit you start with has to cancel, so it belongs on the opposite side of the fraction.'

// --- a rate: two units change at once ----------------------------------------------------------------------------

interface RateKind {
  from: string
  to: string
  ask: string
  /** What happens to the unit on top and to the one on the bottom, each as one exact step. */
  top: Step<'*' | '/'>
  bottom: Step<'*' | '/'>
  topTex: string
  bottomTex: string
  topDone: string
  bottomDone: string
}

const THOUSAND_M = exact('1000', 'defined: 1 km = 1000 m')
const AN_HOUR = exact('3600', 'defined: 1 h = 3600 s')
const THOUSAND_ML = exact('1000', 'defined: 1 L = 1000 mL')
const A_MINUTE = exact('60', 'defined: 1 min = 60 s')

const RATES = {
  'km/h': {
    from: 'km/h', to: 'm/s', ask: 'in meters per second (m/s)',
    top: ['*', THOUSAND_M], bottom: ['/', AN_HOUR],
    topTex: factorTex('1000', 'm', '1', 'km'), bottomTex: factorTex('1', 'h', '3600', 's'),
    topDone: 'You changed kilometers to meters, but your number still counts them for a whole hour.',
    bottomDone: 'You changed hours to seconds, but your number still counts kilometers.',
  },
  'm/s': {
    from: 'm/s', to: 'km/h', ask: 'in kilometers per hour (km/h)',
    top: ['/', THOUSAND_M], bottom: ['*', AN_HOUR],
    topTex: factorTex('1', 'km', '1000', 'm'), bottomTex: factorTex('3600', 's', '1', 'h'),
    topDone: 'You changed meters to kilometers, but your number still counts them for one second.',
    bottomDone: 'You changed seconds to hours, but your number still counts meters.',
  },
  'L/min': {
    from: 'L/min', to: 'mL/s', ask: 'in milliliters per second (mL/s)',
    top: ['*', THOUSAND_ML], bottom: ['/', A_MINUTE],
    topTex: factorTex('1000', 'mL', '1', 'L'), bottomTex: factorTex('1', 'min', '60', 's'),
    topDone: 'You changed liters to milliliters, but your number still counts them for a whole minute.',
    bottomDone: 'You changed minutes to seconds, but your number still counts liters.',
  },
  'mL/s': {
    from: 'mL/s', to: 'L/min', ask: 'in liters per minute (L/min)',
    top: ['/', THOUSAND_ML], bottom: ['*', A_MINUTE],
    topTex: factorTex('1', 'L', '1000', 'mL'), bottomTex: factorTex('60', 's', '1', 'min'),
    topDone: 'You changed milliliters to liters, but your number still counts them for one second.',
    bottomDone: 'You changed seconds to minutes, but your number still counts milliliters.',
  },
} as const satisfies Record<string, RateKind>

const flip = ([op, by]: Step<'*' | '/'>): Step<'*' | '/'> => [op === '*' ? '/' : '*', by]

/** `what` is the thing in the question ("the speed of the car"); the sentence holds V where the number goes. */
export function rateItem(text: string, unit: keyof typeof RATES, sentence: string, what: string): Item {
  const r: RateKind = RATES[unit]
  const task = chainTask(text, r.top, r.bottom)
  return {
    kind: 'rate',
    sentence: sentence.replace('V', `$${text}$ ${r.from}`),
    base: {
      label: 'Changing a rate',
      ask: `Write ${what} ${r.ask}.`,
      hint: HINT,
      unit: r.to,
      nudge: 'Two units change here, the one on top and the one on the bottom. Give each of them its own factor.',
      ruleCard: 'ms-factors',
      reveal: [`$${qty(text, r.from)} \\times ${r.topTex} \\times ${r.bottomTex}$`, `$\\approx ${qty(shownText(task), r.to)}$`],
      wrongNote: 'Write both factors as fractions and cross out the units. Only the two units you want may be left.',
    },
    task,
    slips: [
      { id: 'ms_one_unit_only', task: chainTask(text, r.top), witness: r.topDone },
      { id: 'ms_one_unit_only', task: chainTask(text, r.bottom), witness: r.bottomDone },
      { id: 'ms_factor_inverted', task: chainTask(text, flip(r.top), flip(r.bottom)), witness: `You used both factors upside down. ${CANCEL}` },
    ],
  }
}

// --- an area or a volume: the factor is squared or cubed --------------------------------------------------------------

interface PowerKind {
  from: string
  to: string
  ask: string
  power: 2 | 3
  /** Length units, and the power of ten one of the first becomes in the second. */
  lengths: [string, string]
  ten: number
}

const POWERS = {
  'cm²': { from: 'cm²', to: 'm²', ask: 'in square meters (m²)', power: 2, lengths: ['cm', 'm'], ten: -2 },
  'm²': { from: 'm²', to: 'cm²', ask: 'in square centimeters (cm²)', power: 2, lengths: ['m', 'cm'], ten: 2 },
  'cm³': { from: 'cm³', to: 'm³', ask: 'in cubic meters (m³)', power: 3, lengths: ['cm', 'm'], ten: -2 },
  'm³': { from: 'm³', to: 'cm³', ask: 'in cubic centimeters (cm³)', power: 3, lengths: ['m', 'cm'], ten: 2 },
  'mm³': { from: 'mm³', to: 'cm³', ask: 'in cubic centimeters (cm³)', power: 3, lengths: ['mm', 'cm'], ten: -1 },
  'cm³ to mm³': { from: 'cm³', to: 'mm³', ask: 'in cubic millimeters (mm³)', power: 3, lengths: ['cm', 'mm'], ten: 1 },
} as const satisfies Record<string, PowerKind>

export function powerItem(text: string, unit: keyof typeof POWERS, sentence: string, what: string): Item {
  const k: PowerKind = POWERS[unit]
  const by = (n: number) => chainTask(text, ...tenSteps(n, 'defined'))
  const task = by(k.ten * k.power)
  const many = `1${'0'.repeat(Math.abs(k.ten))}`
  const [from, to] = k.lengths
  const factor = k.ten > 0 ? factorTex(many, to, '1', from) : factorTex('1', to, many, from)
  const flat = k.power === 2
  return {
    kind: 'power',
    sentence: sentence.replace('V', `$${text}$ ${k.from}`),
    base: {
      label: flat ? 'Changing an area' : 'Changing a volume',
      ask: `Write ${what} ${k.ask}.`,
      hint: HINT,
      unit: k.to,
      nudge: flat ? 'A square has a length and a width, and both of them change units.' : 'A cube has a length, a width and a height, and all of them change units.',
      ruleCard: 'ms-powers',
      reveal: [`$${qty(text, k.from)} \\times \\left(${factor}\\right)^{${k.power}} = ${qty(shownText(task), k.to)}$`],
      wrongNote: `Start from the factor for lengths, between ${from} and ${to}. Then think about how often an ${flat ? 'area' : 'amount of space'} needs it.`,
    },
    task,
    slips: [
      { id: 'ms_unit_not_powered', task: by(k.ten), witness: `You used the factor between ${from} and ${to} once. That is right for a length, but not for ${flat ? 'an area' : 'a volume'}.` },
      { id: 'ms_factor_inverted', task: by(-k.ten * k.power), witness: `Your factor is upside down. ${CANCEL}` },
    ],
  }
}

// --- a density: grams or kilograms on top, a volume on the bottom ------------------------------------------------------

export function densityItem(text: string, unit: 'g/cm³' | 'kg/m³', sentence: string, what: string): Item {
  const up = unit === 'g/cm³'
  const by = (n: number) => chainTask(text, ...tenSteps(n, 'defined'))
  const mass = up ? -3 : 3
  const volume = up ? 6 : -6
  const task = by(mass + volume)
  const to = up ? 'kg/m³' : 'g/cm³'
  const massTex = up ? factorTex('1', 'kg', '1000', 'g') : factorTex('1000', 'g', '1', 'kg')
  const volumeTex = `\\left(${up ? factorTex('100', 'cm', '1', 'm') : factorTex('1', 'm', '100', 'cm')}\\right)^{3}`
  return {
    kind: 'density',
    sentence: sentence.replace('V', `$${text}$ ${unit}`),
    base: {
      label: 'Changing a density',
      ask: `Write ${what} ${up ? 'in kilograms per cubic meter (kg/m³)' : 'in grams per cubic centimeter (g/cm³)'}.`,
      hint: HINT,
      unit: to,
      nudge: 'The mass and the volume both change units, and the volume is a cube.',
      ruleCard: 'ms-powers',
      reveal: [`$${qty(text, unit)} \\times ${massTex} \\times ${volumeTex}$`, `$= ${qty(shownText(task), to)}$`],
      wrongNote: 'Change the mass with one factor and the volume with another. The factor for the volume is a cube.',
    },
    task,
    slips: [
      { id: 'ms_unit_not_powered', task: by(mass + volume / 3), witness: 'You used the factor between cm and m once. It belongs to a length, and the unit here is a volume.' },
      { id: 'ms_one_unit_only', task: by(mass), witness: up ? 'You changed grams to kilograms, but the volume is still in cm³.' : 'You changed kilograms to grams, but the volume is still in m³.' },
      { id: 'ms_one_unit_only', task: by(volume), witness: up ? 'You changed the volume to m³, but the mass is still in grams.' : 'You changed the volume to cm³, but the mass is still in kilograms.' },
    ],
  }
}

// --- the same amount many times: counts and time ---------------------------------------------------------------------

export interface CountStory {
  /** The sentence, with E for one amount, N for how many in each period and S for the whole time. */
  sentence: string
  ask: string
  unit: 'mg' | 'mL' | 'g'
  to: 'g' | 'L' | 'kg'
  /** What is counted, with the period it is counted in: "tablets each day". */
  per: string
}

const LONG: Record<CountStory['unit'], string> = { mg: 'milligrams', mL: 'milliliters', g: 'grams' }

/** `span` periods of one kind, each holding `inOne` of the periods the count is made in (7 days in a week). */
export function countItem(story: CountStory, each: string, count: number, span: number, spanUnit: 'days' | 'weeks' | 'hours'): Item {
  const { unit, to } = story
  const inOne = { days: 1, weeks: 7, hours: 60 }[spanUnit]
  const small = spanUnit === 'hours' ? 'minutes' : 'days'
  const spanStep: Step<'*' | '/'>[] = inOne === 1 ? [] : [['*', exact(String(inOne), spanUnit === 'weeks' ? 'defined: 1 week = 7 days' : 'defined: 1 h = 60 min')]]
  const thousand = exact('1000', `defined: 1 ${to} = 1000 ${unit}`)
  const start: Step<'*' | '/'>[] = [['*', counted(count)], ['*', counted(span)]]
  const task = chainTask(each, ...start, ...spanStep, ['/', thousand])
  const times = count * span * inOne
  const spanTex = inOne === 1 ? `${span}` : `${span} \\times ${inOne}`
  return {
    kind: 'count',
    sentence: story.sentence.replace('E', `$${each}$ ${unit}`).replace('N', `$${count}$`).replace('S', `$${span}$ ${spanUnit}`),
    base: {
      label: 'Adding it all up',
      ask: story.ask,
      hint: 'Counted numbers and conversion factors are exact, so only the measured amount sets the significant figures.',
      unit: to,
      nudge: `First find how many times the amount is used in all. Then deal with ${LONG[unit]}.`,
      ruleCard: 'ms-factors',
      reveal: [`$${count} \\times ${spanTex} = ${times}$ ${story.per} in all`, `$${times} \\times ${qty(each, unit)} \\times ${factorTex('1', to, '1000', unit)} \\approx ${qty(shownText(task), to)}$`],
      wrongNote: 'Write every number with its unit and see which ones cancel. Only the unit you want may be left.',
    },
    task,
    slips: [
      { id: 'ms_stopped_at_base', task: chainTask(each, ...start, ...spanStep), witness: `Your total is right, but it is still in ${LONG[unit]}.` },
      { id: 'ms_factor_inverted', task: chainTask(each, ...start, ...spanStep, ['*', thousand]), witness: `You used the last factor upside down. ${CANCEL}` },
      inOne !== 1 && { id: 'ms_one_unit_only', task: chainTask(each, ...start, ['/', thousand]), witness: `You changed ${LONG[unit]}, but you counted ${spanUnit} as if they were ${small}.` },
    ],
  }
}

// --- the problem ---------------------------------------------------------------------------------------------------

export function convertDraft(first: Item, second: Item): PartsDraft {
  const names: Record<Item['kind'], string> = { rate: 'rate', power: 'area or volume', density: 'density', count: 'counts' }
  return {
    title: 'Conversions with several steps',
    prompt: `${first.sentence} ${second.sentence}`,
    parts: [part({ id: 'a', ...first.base }, first.task, first.slips), part({ id: 'b', ...second.base }, second.task, second.slips)],
    params: { variant: [names[first.kind], names[second.kind]].sort().join(' and ') },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** A thing with a sensible range for its number: the sentence, its name in the question, lowest, highest, figures. */
type Thing<U> = readonly [unit: U, sentence: string, what: string, lo: number, hi: number, figs: number]

const RATE_THINGS: readonly Thing<keyof typeof RATES>[] = [
  ['km/h', 'A car drives at V.', 'the speed of the car', 61, 129, 3],
  ['km/h', 'A cyclist rides at V.', 'the speed of the cyclist', 14, 42, 3],
  ['km/h', 'A train passes at V.', 'the speed of the train', 135, 298, 3],
  ['m/s', 'A runner covers the last stretch at V.', 'the speed of the runner', 4.1, 9.7, 3],
  ['m/s', 'The wind blows at V.', 'the speed of the wind', 5.2, 24, 3],
  ['m/s', 'A river flows at V.', 'the speed of the river', 0.51, 2.9, 3],
  ['L/min', 'A garden hose delivers V.', 'the flow of the hose', 11, 24, 3],
  ['L/min', 'A shower uses V.', 'the flow of the shower', 6.1, 12.4, 3],
  ['L/min', 'A small pump moves V.', 'the flow of the pump', 0.31, 2.9, 3],
  ['mL/s', 'Water runs from a tap at V.', 'the flow of the tap', 41, 180, 3],
  ['mL/s', 'A coffee machine pours at V.', 'the flow of the machine', 3.1, 9.4, 3],
]

const POWER_THINGS: readonly Thing<keyof typeof POWERS>[] = [
  ['cm²', 'A phone screen has an area of V.', 'the area of the screen', 71, 118, 3],
  ['cm²', 'A notebook cover has an area of V.', 'the area of the cover', 212, 478, 3],
  ['cm²', 'A postage stamp has an area of V.', 'the area of the stamp', 4.1, 9.8, 3],
  ['m²', 'A tabletop has an area of V.', 'the area of the tabletop', 0.62, 1.9, 3],
  ['m²', 'A window has an area of V.', 'the area of the window', 0.41, 2.4, 3],
  ['cm³', 'A mug holds V.', 'the volume of the mug', 243, 418, 3],
  ['cm³', 'A brick takes up V.', 'the volume of the brick', 1105, 1985, 4],
  ['m³', 'A backpack holds V.', 'the volume of the backpack', 0.0181, 0.0459, 3],
  ['m³', 'A suitcase holds V.', 'the volume of the suitcase', 0.0312, 0.0968, 3],
  ['mm³', 'A pill takes up V.', 'the volume of the pill', 212, 748, 3],
  ['mm³', 'A small bead takes up V.', 'the volume of the bead', 21, 96, 3],
  ['cm³ to mm³', 'A glass marble takes up V.', 'the volume of the marble', 1.2, 2.4, 3],
  ['cm³ to mm³', 'A plain ring takes up V.', 'the volume of the ring', 0.31, 0.92, 3],
]

const DENSITY_THINGS: readonly Thing<'g/cm³' | 'kg/m³'>[] = [
  ['g/cm³', 'A piece of window glass has a density of V.', 'the density of the glass', 2.41, 2.78, 3],
  ['g/cm³', 'An oak board has a density of V.', 'the density of the board', 0.61, 0.88, 3],
  ['g/cm³', 'A steel bolt has a density of V.', 'the density of the steel', 7.72, 7.99, 3],
  ['g/cm³', 'A rubber ball has a density of V.', 'the density of the rubber', 1.06, 1.42, 3],
  ['kg/m³', 'A cooking oil has a density of V.', 'the density of the oil', 911, 928, 3],
  ['kg/m³', 'A pine board has a density of V.', 'the density of the board', 372, 561, 3],
  ['kg/m³', 'A sample of sea water has a density of V.', 'the density of the sea water', 1021, 1029, 4],
  ['kg/m³', 'A slab of concrete has a density of V.', 'the density of the concrete', 2305, 2395, 4],
]

type CountThing = readonly [story: CountStory, lo: number, hi: number, counts: [number, number], span: readonly ['days' | 'weeks' | 'hours', number, number]]
const COUNT_THINGS: readonly CountThing[] = [
  [{ sentence: 'A patient takes N tablets a day for S, and each tablet holds E of a medicine.', ask: 'How many grams (g) of the medicine is that in all?', unit: 'mg', to: 'g', per: 'tablets' }, 112, 875, [2, 4], ['days', 5, 24]],
  [{ sentence: 'A patient takes N tablets a day for S, and each tablet holds E of a medicine.', ask: 'How many grams (g) of the medicine is that in all?', unit: 'mg', to: 'g', per: 'tablets' }, 112, 875, [2, 4], ['weeks', 2, 6]],
  [{ sentence: 'A greenhouse gives a plant N drinks a day for S, and each drink is E of water.', ask: 'How many liters (L) of water is that in all?', unit: 'mL', to: 'L', per: 'drinks' }, 112, 385, [2, 4], ['weeks', 2, 8]],
  [{ sentence: 'A cat gets N meals a day for S, and each meal has a mass of E.', ask: 'How many kilograms (kg) of food is that in all?', unit: 'g', to: 'kg', per: 'meals' }, 31, 88, [2, 4], ['weeks', 2, 9]],
  [{ sentence: 'A machine fills N bottles a minute for S, with E of juice in each.', ask: 'How many liters (L) of juice is that in all?', unit: 'mL', to: 'L', per: 'bottles' }, 212, 485, [3, 9], ['hours', 2, 6]],
]

/** A number with its last digit not a zero, to the figures the thing calls for. */
const numberFor = (rng: Rng, [, , , lo, hi, figs]: Thing<string>): string => givenNumber(rng, figs, lo, hi)

function itemOf(rng: Rng, kind: Item['kind']): Item {
  if (kind === 'count') {
    const [story, lo, hi, counts, [spanUnit, from, to]] = rng.pick(COUNT_THINGS)
    return countItem(story, givenNumber(rng, 3, lo, hi), rng.int(...counts), rng.int(from, to), spanUnit)
  }
  if (kind === 'rate') {
    const thing = rng.pick(RATE_THINGS)
    return rateItem(numberFor(rng, thing), thing[0], thing[1], thing[2])
  }
  if (kind === 'power') {
    const thing = rng.pick(POWER_THINGS)
    return powerItem(numberFor(rng, thing), thing[0], thing[1], thing[2])
  }
  const thing = rng.pick(DENSITY_THINGS)
  return densityItem(numberFor(rng, thing), thing[0], thing[1], thing[2])
}

const KINDS: Record<string, readonly [Item['kind'], Item['kind']]> = {
  ratePower: ['rate', 'power'],
  rateCount: ['rate', 'count'],
  powerCount: ['power', 'count'],
  rateDensity: ['rate', 'density'],
  countDensity: ['count', 'density'],
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kinds = KINDS[planOf(seed, { ratePower: 32, rateCount: 22, powerCount: 18, rateDensity: 16, countDensity: 12 })]!
  const items = kinds.map((k) => itemOf(rng, k))
  const [first, second] = rng.chance(0.5) ? items : items.reverse()
  return sound(convertDraft(first!, second!))
}

export const CONVERT: PartsTemplate = {
  id: 'ms.convert',
  title: 'Conversions with several steps',
  description: 'Change rates, areas, volumes and densities to other metric units, and add up a daily amount.',
  draw,
}
