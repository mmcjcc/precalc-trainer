/** th.phase: two or three steps along the heating curve of water, up or back down, each in kJ, and their total. */
import { CONSTANTS, type ChemConstant } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber, honestRoutes, sumTask, type Num } from '@/content/chemistry/measure'
import { choose } from '@/content/lessons/solutions/write'
import { coin, molar, numberPart, type Slip } from '@/content/lessons/stoichiometry/write'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import type { SigFigTask } from '@/shared/types'
import { carried, change, clear, degrees, inside, negative, say, SIGNED_HINT, steady, told } from './write'

const KJ = CONSTANTS.joulesPerKilojoule
const M = molar('H2O')

/** The five stretches of the curve, from cold to hot. */
export const STRETCHES = ['ice', 'melt', 'water', 'boil', 'steam'] as const
export type Stretch = (typeof STRETCHES)[number]
const isFlat = (x: Stretch): x is 'melt' | 'boil' => x === 'melt' || x === 'boil'
const C: Record<Exclude<Stretch, 'melt' | 'boil'>, ChemConstant> = { ice: CONSTANTS.heatIce, water: CONSTANTS.heatWater, steam: CONSTANTS.heatSteam }
const L: Record<'melt' | 'boil', ChemConstant> = { melt: CONSTANTS.fusionWater, boil: CONSTANTS.vaporizationWater }
const FLAT_AT = { melt: '0', boil: '100' } as const

/** A path: which stretches, in the order they are travelled, and the temperatures at its two ends. */
export interface Path {
  mass: string
  steps: readonly Stretch[]
  from: string
  to: string
}

const isDown = (p: Path): boolean => STRETCHES.indexOf(p.steps[0]!) > STRETCHES.indexOf(p.steps[1]!)

/** Where a slope of the path starts and ends: at one end of the path, or at 0 or 100 °C, where the state changes. */
function ends(p: Path, i: number): [string, string] {
  const before = p.steps[i - 1]
  const after = p.steps[i + 1]
  return [before && isFlat(before) ? FLAT_AT[before] : p.from, after && isFlat(after) ? FLAT_AT[after] : p.to]
}

/** 0 and 100 °C are where water changes its state by definition, so they never limit an answer: '28.0' to '100' is '72.0'. */
function changeOf([from, to]: [string, string]): Num {
  const tenth = (t: string): string => (t === '0' || t === '100' ? `${t}.0` : t)
  const size = change(tenth(from), tenth(to))
  return size.replace('-', '') === '100.0' ? { text: size, exact: true } : size
}
const textOf = (n: Num): string => (typeof n === 'string' ? n : (n as { text: string }).text)
/** ΔT as it is printed: from 0 to 100 °C it is simply 100. */
const shownChange = (n: Num): string => textOf(n).replace('100.0', '100')

const slope = (p: Path, i: number, c: Num): SigFigTask => chainTask(p.mass, ['*', c], ['*', changeOf(ends(p, i))], ['/', KJ])
/** Heat of the state change for each mole, with the sign of the path. */
const perMole = (p: Path, x: 'melt' | 'boil'): string => (isDown(p) ? negative(L[x].text) : L[x].text)
const flat = (p: Path, x: 'melt' | 'boil'): SigFigTask => chainTask(p.mass, ['/', M], ['*', perMole(p, x)])
const stepTask = (p: Path, i: number): SigFigTask => {
  const x = p.steps[i]!
  return isFlat(x) ? flat(p, x) : slope(p, i, C[x])
}
const totalTask = (parts: readonly SigFigTask[]): SigFigTask => sumTask(parts[0]!, ...parts.slice(1).map((t) => ['+', t] as const))

const valueOf = (task: SigFigTask): number => {
  if (task.kind !== 'muldiv') throw new Error('a step is one product')
  return task.terms.slice(1).reduce((v, t, i) => (task.ops[i] === '/' ? v / Number(t.text) : v * Number(t.text)), Number(task.terms[0]!.text))
}

// --- words ------------------------------------------------------------------------------------------------------

const UP: Record<Stretch, string> = { ice: 'Warming the ice', melt: 'Melting', water: 'Warming the water', boil: 'Boiling', steam: 'Warming the steam' }
const DOWN: Record<Stretch, string> = { ice: 'Cooling the ice', melt: 'Freezing', water: 'Cooling the water', boil: 'Condensing', steam: 'Cooling the steam' }
const nameOf = (p: Path, i: number): string => (isDown(p) ? DOWN : UP)[p.steps[i]!]
/** What there is at one end of the path. */
function stateAt(p: Path, end: 'start' | 'end'): string {
  const x = end === 'start' ? p.steps[0]! : p.steps.at(-1)!
  if (!isFlat(x)) return x
  // A path that begins by melting begins with ice; one that ends by melting ends with water.
  const lower = (end === 'start') !== isDown(p)
  return x === 'melt' ? (lower ? 'ice' : 'water') : lower ? 'water' : 'steam'
}

function askFor(p: Path, i: number): string {
  const x = p.steps[i]!
  const [from, to] = ends(p, i)
  const down = isDown(p)
  if (x === 'melt') return `All of it ${down ? 'freezes' : 'melts'} at 0 °C. What is q for this step?`
  if (x === 'boil') return `All of it ${down ? 'condenses' : 'turns into steam'} at 100 °C. What is q for this step?`
  return `The ${x} goes from ${say(from)} °C to ${say(to)} °C. What is q for this step?`
}

// --- the picture ------------------------------------------------------------------------------------------------

/** Where the five stretches begin and end along the heat axis. The widths are not to scale: they only have to be seen. */
const AT = [0, 1.3, 3, 4.6, 7.4, 8.7]
const [COLDEST, HOTTEST] = [-50, 150]

function curveOf(p: Path): PartsFigure {
  const down = isDown(p)
  const x = (v: number): number => (down ? AT[5]! - v : v)
  const whole: XY[] = [[AT[0]!, COLDEST], [AT[1]!, 0], [AT[2]!, 0], [AT[3]!, 100], [AT[4]!, 100], [AT[5]!, HOTTEST]]
  const first = STRETCHES.indexOf(p.steps[0]!)
  const last = STRETCHES.indexOf(p.steps.at(-1)!)
  /** A point of the slope at this temperature, or the end of a flat stretch. */
  const pointAt = (stretch: number, t: string, far: boolean): XY => {
    const [a, b] = [whole[stretch]!, whole[stretch + 1]!]
    if (isFlat(STRETCHES[stretch]!)) return far ? b : a
    return [a[0] + ((Number(t) - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), Number(t)]
  }
  const start = pointAt(first, p.from, down)
  const end = pointAt(last, p.to, !down)
  const corners = down ? whole.slice(last + 1, first + 1).reverse() : whole.slice(first + 1, last + 1)
  const put = ([a, t]: XY): XY => [x(a), t]
  return {
    kind: 'chart',
    spec: {
      kind: 'line',
      ariaLabel: `Curve of temperature against heat ${down ? 'removed' : 'added'} for water. The path starts at ${say(p.from)} °C and ends at ${say(p.to)} °C, with a flat stretch wherever the state changes.`,
      x: { label: down ? 'Heat removed' : 'Heat added', min: -0.2, max: 8.9, step: 0 },
      y: { label: 'Temperature (°C)', min: COLDEST, max: HOTTEST, step: 50 },
      series: [
        { points: whole.map(put), color: 'gray', dashed: true },
        { points: [start, ...corners, end].map(put), color: 'navy' },
      ],
      marks: [
        { at: put(start), label: 'start' },
        { at: put(end), label: 'end' },
      ],
    },
  }
}

// --- the problem ------------------------------------------------------------------------------------------------

function stepPart(p: Path, i: number): Part {
  const x = p.steps[i]!
  const task = stepTask(p, i)
  const flipped: Slip = { id: 'th_sign_flipped', value: -valueOf(task), witness: 'The size is right, but the sign is turned. Does this step need heat, or does it give heat out?' }
  const base = {
    id: String.fromCharCode(97 + i),
    label: `${nameOf(p, i)}, q`,
    ask: askFor(p, i),
    unit: 'kJ',
    signed: true,
    hint: SIGNED_HINT,
    ruleCard: 'th-curve',
  }
  if (isFlat(x)) {
    const other = L[x === 'melt' ? 'boil' : 'melt'].text
    const own = L[x].text
    const sign = isDown(p) ? '-' : ''
    // On the way to a second change of state the other number leads to that later answer, so its note may not say so yet.
    const both = p.steps.slice(i + 1).some(isFlat)
    return numberPart(
      {
        ...base,
        nudge: 'The temperature stands still in this step, so there is no ΔT. What does the state change cost for each mole, and how many moles are there?',
        reveal: [`${p.mass} g ÷ ${M} g/mol × ${inside(sign + own, 'kJ/mol')} = ${told(task)} kJ`],
        wrongNote: `Turn the grams into moles, and multiply by the heat that belongs to this change of state.${both ? ' There are two such heats in the list, so check that you took the right one.' : ''} Then look at the sign.`,
      },
      task,
      [
        flipped,
        !both && { id: 'th_fusion_vapor_swapped', task: chainTask(p.mass, ['/', M], ['*', sign + other]), witness: `You multiplied by ${other} kJ/mol. That number belongs to the other change of state.` },
        { id: 'mo_stopped_at_moles', task: chainTask(p.mass, ['/', M]), witness: 'That is the number of moles. One more step leads to the heat.' },
        { id: 'th_per_gram', task: chainTask(p.mass, ['*', sign + own]), witness: `You multiplied the grams by ${own} kJ/mol. That number is for each mole.` },
      ].filter((s): s is Slip => s !== false),
    )
  }
  const [from, to] = ends(p, i)
  const dT = changeOf([from, to])
  const c = C[x]
  return numberPart(
    {
      ...base,
      nudge: 'The temperature moves in this step. Which state is it in, and which unit does the specific heat give you?',
      reveal: [
        `ΔT = ${say(to)} °C − ${inside(from, '°C')} = ${say(shownChange(dT))} °C`,
        `q = ${p.mass} g × ${c.text} J/(g·°C) × ${inside(shownChange(dT), '°C')} ÷ 1000 J/kJ = ${told(task)} kJ`,
      ],
      wrongNote: 'Multiply the mass, the specific heat of this state and the temperature change. Then look at the unit and the sign.',
    },
    task,
    [
      flipped,
      ...(x === 'water' ? [] : [{ id: 'th_wrong_phase_heat', task: slope(p, i, CONSTANTS.heatWater.text), witness: `You used ${CONSTANTS.heatWater.text}, the specific heat of liquid water. In this step it is not liquid.` } as const]),
      { id: 'th_joules_for_kj', task: chainTask(p.mass, ['*', c.text], ['*', dT]), witness: 'That is the number of joules. The question asks for kilojoules.' },
      ...(to === '0' ? [] : [{ id: 'th_temperature_for_change', task: chainTask(p.mass, ['*', c.text], ['*', to], ['/', KJ]), witness: `You multiplied by the temperature at the end of this step, ${say(to)} °C. The formula needs how far the temperature moved.` } as const]),
    ],
  )
}

export function phaseDraft(p: Path, wording = 0): PartsDraft {
  const tasks = p.steps.map((_, i) => stepTask(p, i))
  const total = totalTask(tasks)
  const values = tasks.map(valueOf)
  const sum = values.reduce((a, b) => a + b, 0)
  const [first, last] = [`${stateAt(p, 'start')} at ${say(p.from)} °C`, `${stateAt(p, 'end')} at ${say(p.to)} °C`]
  const slopes = p.steps.flatMap((x, i) => (isFlat(x) ? [] : [i]))
  const slips: Slip[] = [
    { id: 'th_sign_flipped', value: -sum, witness: 'The size is right, but the sign is turned. Does the sample gain heat on this path, or lose it?' },
    ...values.map((v, i): Slip => ({ id: 'th_phase_step_left_out', value: sum - v, witness: `One step is missing from your total: ${nameOf(p, i).toLowerCase()}.` })),
    ...slopes.map((i): Slip => ({ id: 'th_joules_for_kj', value: sum + 999 * values[i]!, witness: `You added one step in joules to the others in kilojoules: ${nameOf(p, i).toLowerCase()}.` })),
  ]
  return {
    title: 'Energy through a phase change',
    prompt: `${[
      `${p.mass} g of ${first} becomes ${last}.`,
      `You start with ${p.mass} g of ${first}, and you end with ${last}.`,
      `A sample of ${p.mass} g of ${first} is turned into ${last}.`,
    ][wording]!} Find q for each step and for the whole path, in kJ and with its sign.`,
    givens: [CONSTANTS.heatIce.line, CONSTANTS.heatWater.line, CONSTANTS.heatSteam.line, CONSTANTS.fusionWater.line, CONSTANTS.vaporizationWater.line, `Molar mass of water = ${M} g/mol`],
    figures: [curveOf(p)],
    parts: [
      ...p.steps.map((_, i) => stepPart(p, i)),
      numberPart(
        {
          id: String.fromCharCode(97 + p.steps.length),
          label: 'Total q',
          ask: 'What is q for the whole path?',
          unit: 'kJ',
          signed: true,
          hint: SIGNED_HINT,
          nudge: 'Every step of the path counts, and they all have to be in the same unit.',
          ruleCard: 'th-curve',
          reveal: [`${tasks.map((t, i) => (i === 0 ? told(t) : inside(answerText(t)))).join(' + ')} = ${told(total)} kJ`],
          wrongNote: 'Add the heats of all the steps. In a sum, the number that is good to the fewest decimal places decides how to round.',
        },
        total,
        slips,
      ),
    ],
    params: { variant: `${p.steps.length} steps ${isDown(p) ? 'down' : 'up'}`, mass: p.mass, from: p.from, to: p.to, steps: p.steps.join(' ') },
  }
}

// --- drawing ---------------------------------------------------------------------------------------------------

/** The temperature at an end of the path that lies on a slope. */
function endOn(rng: Rng, x: Stretch): string {
  if (x === 'ice') return degrees(rng, -40, -10)
  if (x === 'steam') return degrees(rng, 110, 148)
  return x === 'water' ? degrees(rng, 11, 89) : x === 'melt' ? '0' : '100'
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const long = coin(seed, 1, 0.3)
  const down = coin(seed, 2, 0.35)
  const first = long ? choose(seed, 3, { ice: 1, melt: 1, water: 1 }) : choose(seed, 4, { ice: 1, melt: 1, water: 1, boil: 1 })
  const at = STRETCHES.indexOf(first)
  const upward = STRETCHES.slice(at, at + (long ? 3 : 2))
  const steps = down ? [...upward].reverse() : upward
  for (let k = 0; k < 40; k++) {
    const p: Path = { mass: givenNumber(rng, 3, 12.5, 94.9), steps, from: endOn(rng, steps[0]!), to: endOn(rng, steps.at(-1)!) }
    if (fair(p)) return phaseDraft(p, rng.int(0, 2))
  }
  return null
}

/** Whether every step and the total come out the same for each careful way of working them. */
function fair(p: Path): boolean {
  const { steps } = p
  const tasks = steps.map((_, i) => stepTask(p, i))
  const values = tasks.map(valueOf)
  if (!values.every((v, i) => steady(v, v * (steps[i] === 'water' ? 4.184 / 4.18 : 1)))) return false
  const total = totalTask(tasks)
  if (![...tasks, total].every(clear)) return false
  const same = tasks.every((t, i) => {
    const x = steps[i]!
    if (x === 'water') return agreeing(t, honestRoutes(t, { constants: [CONSTANTS.heatWater] }))
    if (!isFlat(x)) return true
    // The moles come first in this step, so many will write them down before they go on.
    const fromMoles = carried(chainTask(p.mass, ['/', M])).map((n) => chainTask(n, ['*', perMole(p, x)]))
    return agreeing(t, [...honestRoutes(t, { masses: ['H2O'] }), ...fromMoles])
  })
  // Her rounded steps, or the steps with one digit more, must add up to the same total.
  const again = [0, 1].map((guard) => tasks.map((t) => carried(t)[guard]!)).map(([a, ...rest]) => sumTask(a!, ...rest.map((n) => ['+', n] as const)))
  return same && agreeing(total, again)
}

export const PHASE: PartsTemplate = {
  id: 'th.phase',
  title: 'Energy through a phase change',
  description: 'Follow ice, water and steam along the heating curve, one step at a time, and add up the heat.',
  draw,
}
