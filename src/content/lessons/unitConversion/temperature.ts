/** ms.temperature: two readings changed to another scale, and sometimes how far a temperature moved. */
import { makePart, planOf, rounded, roundedSlip, type PartBase } from '@/content/parts/build'
import { inBrackets } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

/** From one scale to another. °F always goes with a multiple of 5 °C, so that every answer is a whole number. */
export type Way = 'CK' | 'KC' | 'CF' | 'FC'
export type Asked = { way: Way; from: number } | { change: 'K' | 'F'; from: number; to: number }

const HINT = 'Type a whole number. Put a minus sign in front when it is below zero.'
/** The scales are 273.15 apart; the class works with 273, and she has to know that before she types. */
const KELVIN_HINT = `Take 273 for the shift between the two scales. ${HINT}`
const CHANGE_HINT = 'Type a whole number. The question already says which way the temperature went, so it takes no minus sign.'
const SIGN = { C: '°C', K: 'K', F: '°F' } as const
const LONG = { C: 'degrees Celsius (°C)', K: 'kelvins (K)', F: 'degrees Fahrenheit (°F)' } as const
const TEX = { C: '^\\circ\\text{C}', K: '\\ \\text{K}', F: '^\\circ\\text{F}' } as const

/** 9 °F for every 5 °C, in whole numbers, so that no rounding comes in. */
const toF = (c: number): number => (c * 9) / 5 + 32
const toC = (f: number): number => ((f - 32) * 5) / 9
/** At most one decimal place, without the noise of a double: 1.8 × 57 is 102.6. */
const tenths = (x: number): string => String(Math.round(x * 10) / 10)

const BACKWARDS = 'You moved 273 the wrong way. Kelvins start at the lowest temperature there is, so the kelvin number is always the larger one.'

const scales = (way: Way): ['C' | 'K' | 'F', 'C' | 'K' | 'F'] => [way[0] as 'C' | 'K' | 'F', way[1] as 'C' | 'K' | 'F']
const reading = (way: Way, t: number): string => `$${t}$ ${SIGN[scales(way)[0]]}`

function readingPart(id: string, way: Way, t: number): Part {
  const [from, to] = scales(way)
  const base = {
    id,
    label: `From ${SIGN[from]} to ${SIGN[to]}`,
    ask: `Write ${reading(way, t)} in ${LONG[to]}.`,
    hint: HINT,
    unit: SIGN[to],
    ruleCard: 'ms-temperature',
  }
  if (way === 'CK' || way === 'KC') {
    const by = way === 'CK' ? 273 : -273
    const words = {
      hint: KELVIN_HINT,
      nudge: 'The two scales have steps of the same size. Only their zeros are in different places.',
      wrongNote: 'Kelvin and Celsius differ by one fixed number, taken as 273 here. Check your adding or subtracting, and which of the two readings has to be the larger one.',
      reveal: [`$${t} ${way === 'CK' ? '+' : '-'} 273 = ${t + by}${TEX[to]}$`],
    }
    return makePart({ ...base, ...words, kind: 'exact', answer: `${t + by}` }, [{ id: 'ms_kelvin_backwards', answer: `${t - by}`, witness: BACKWARDS }])
  }
  if (way === 'CF') {
    const f = toF(t)
    const early = 1.8 * (t + 32)
    const witness = 'You added 32 before you multiplied. The multiplication belongs to the Celsius reading alone.'
    return makePart(
      {
        ...base,
        kind: 'exact',
        answer: `${f}`,
        nudge: 'Two things differ here: the size of a degree and the place of zero. Deal with the size first.',
        wrongNote: 'Multiply first, and add the shift at the very end.',
        reveal: [`$1.8 \\times ${inBrackets(t)} + 32 = ${tenths(1.8 * t)} + 32 = ${f}${TEX.F}$`],
      },
      // It never comes out whole, and the box asks for a whole number, so she may well round it.
      [
        { id: 'ms_fahrenheit_order', answer: tenths(early), witness },
        { id: 'ms_fahrenheit_order', answer: `${Math.round(early)}`, witness },
      ],
    )
  }
  const c = toC(t)
  const last: PartBase = {
    ...base,
    ...rounded(c, { places: 0 }),
    nudge: 'You are going back from Fahrenheit, so undo the steps in the opposite order.',
    wrongNote: 'Take the shift away first, and divide after that.',
    reveal: [`$(${t} - 32) \\div 1.8 = ${t - 32} \\div 1.8 = ${c}${TEX.C}$`],
  }
  return makePart(last, [{ id: 'ms_fahrenheit_order', ...roundedSlip(t / 1.8 - 32, { places: 1 }), witness: 'You divided before you took away 32. The shift has to come off first.' }])
}

function changePart(id: string, scale: 'K' | 'F', from: number, to: number): Part {
  const change = Math.abs(to - from)
  const moved = to > from ? 'rise' : 'fall'
  const answer = scale === 'K' ? change : (change * 9) / 5
  const [hot, cold] = [Math.max(from, to), Math.min(from, to)]
  const slip: PartTrap = {
    id: 'ms_change_shifted',
    answer: scale === 'K' ? `${change + 273}` : `${answer + 32}`,
    witness: scale === 'K' ? 'You added 273 to a change. Both readings move up by 273, so it drops out when you subtract them.' : 'You added 32 to a change. Both readings move up by 32, so it drops out when you subtract them.',
  }
  return makePart(
    {
      id,
      label: `The change in ${SIGN[scale]}`,
      ask: `By how many ${scale === 'K' ? 'kelvins (K)' : 'degrees Fahrenheit (°F)'} did the temperature of the sample ${moved}?`,
      kind: 'exact',
      answer: `${answer}`,
      hint: CHANGE_HINT,
      unit: SIGN[scale],
      nudge: 'This asks how far the temperature moved, not where it stands. Which part of the formula is about the size of a degree?',
      ruleCard: 'ms-temperature',
      reveal: [
        `The change is $${hot} - ${inBrackets(cold)} = ${change}${TEX.C}$.`,
        scale === 'K' ? `One kelvin is as big as one degree Celsius, so the change is $${answer}${TEX.K}$.` : `A change of one degree Celsius is a change of 1.8 degrees Fahrenheit: $1.8 \\times ${change} = ${answer}${TEX.F}$.`,
      ],
      wrongNote: 'Take the lower reading away from the higher one, so there is no minus sign in the answer. Then think about the size of one degree on each scale.',
    },
    [slip],
  )
}

const isReading = (a: Asked): a is { way: Way; from: number } => 'way' in a

export function temperatureDraft(asked: readonly Asked[]): PartsDraft {
  const readings = asked.filter(isReading)
  const shown = [...new Set(readings.map((r) => reading(r.way, r.from)))]
  const change = asked.find((a) => !isReading(a)) as Extract<Asked, { change: unknown }> | undefined
  const sentences = [
    shown.length === 2 && `A lab notebook lists two temperatures, ${shown[0]} and ${shown[1]}.`,
    shown.length === 1 && `A lab notebook lists a temperature of ${shown[0]}.`,
    change && `${shown.length > 0 ? 'Later, a' : 'A'} sample ${change.to > change.from ? 'warms' : 'cools'} from $${change.from}$ °C to $${change.to}$ °C.`,
  ]
  return {
    title: 'Three temperature scales',
    prompt: sentences.filter(Boolean).join(' '),
    parts: asked.map((a, i) => (isReading(a) ? readingPart('abc'[i]!, a.way, a.from) : changePart('abc'[i]!, a.change, a.from, a.to))),
    params: { variant: [...readings.map((r) => r.way).sort(), ...(change ? [`change in ${change.change}`] : [])].join(', ') },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Celsius readings with a whole number of °F. */
const five = (rng: Rng, lo: number, hi: number): number => 5 * rng.int(lo / 5, hi / 5)

function startOf(rng: Rng, way: Way): number {
  if (way === 'CK') return rng.int(-95, 325)
  if (way === 'KC') return rng.int(105, 890)
  // −40 is the same on both scales.
  const c = five(rng, -35, 260)
  return way === 'CF' ? c : toF(c)
}

const PAIRS: Record<string, readonly [Way, Way]> = { kelvinOut: ['CK', 'CF'], kelvinFahrenheit: ['CK', 'FC'], kelvinBack: ['KC', 'CF'], bothBack: ['KC', 'FC'], fahrenheit: ['CF', 'FC'] }

function draw(rng: Rng, seed: number): PartsDraft {
  const [pair, change] = planOf(seed, {
    'kelvinOut -': 15, 'kelvinFahrenheit -': 15, 'kelvinBack -': 12, 'bothBack -': 12, 'fahrenheit -': 6,
    'kelvinOut K': 5, 'kelvinFahrenheit K': 5, 'kelvinBack K': 5, 'bothBack K': 5,
    'kelvinOut F': 5, 'kelvinFahrenheit F': 5, 'kelvinBack F': 5, 'bothBack F': 5,
  }).split(' ') as [string, string]
  const [first, second] = rng.chance(0.5) ? PAIRS[pair]! : [...PAIRS[pair]!].reverse() as [Way, Way]
  const one = startOf(rng, first)
  // Sometimes both questions are about one reading, when both start from Celsius.
  const start = pair === 'kelvinOut' && rng.chance(0.4) ? five(rng, -35, 260) : null
  const asked: Asked[] = [
    { way: first, from: start ?? one },
    { way: second, from: start ?? startOf(rng, second) },
  ]
  if (change === 'K' || change === 'F') {
    const from = rng.int(6, 88)
    // A change that is a multiple of 5 °C is a whole number of °F.
    const size = change === 'F' ? 5 * rng.int(2, 13) : rng.int(8, 64)
    const to = from + size <= 98 && (from - size < 2 || rng.chance(0.6)) ? from + size : from - size
    asked.push({ change, from, to })
  }
  return temperatureDraft(asked)
}

export const TEMPERATURE: PartsTemplate = {
  id: 'ms.temperature',
  title: 'Three temperature scales',
  description: 'Change between Celsius, Kelvin and Fahrenheit, and tell a temperature from a temperature change.',
  draw,
}
