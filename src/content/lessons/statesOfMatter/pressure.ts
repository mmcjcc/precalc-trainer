/** sm.pressure: one conversion with atmospheres, then mmHg and kPa by way of atmospheres, or an open-tube manometer. */
import { CONSTANTS, measuredProblem } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber, sumTask, type Step } from '@/content/chemistry/measure'
import { planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { measured } from './write'

type Unit = 'atm' | 'mmHg' | 'kPa'
type Small = Exclude<Unit, 'atm'>
/** One conversion with atmospheres on one side: "2.35 atm to mmHg". */
export interface Change {
  text: string
  from: Unit
  to: Unit
}
/** The mercury stands `height` mm higher on one side of the tube; the air presses on the open side. */
export interface Tube {
  higher: 'open' | 'gas'
  height: number
  air: number
}

const PER_ATM: Record<Small, { factor: (typeof CONSTANTS)['mmHgPerAtm' | 'kPaPerAtm']; other: Small; name: string }> = {
  mmHg: { factor: CONSTANTS.mmHgPerAtm, other: 'kPa', name: 'millimeters of mercury (mmHg)' },
  kPa: { factor: CONSTANTS.kPaPerAtm, other: 'mmHg', name: 'kilopascals (kPa)' },
}
const LONG: Record<Unit, string> = { atm: 'atmospheres (atm)', mmHg: PER_ATM.mmHg.name, kPa: PER_ATM.kPa.name }

const qty = (text: string, unit: Unit): string => `${tex(text)}\\ \\text{${unit}}`
/** The fraction that changes `from` to `to`, one of them atmospheres. */
const fraction = (from: Unit, to: Unit): string => {
  const written = (u: Unit) => qty(u === 'atm' ? '1' : PER_ATM[u].factor.text, u)
  return `\\dfrac{${written(to)}}{${written(from)}}`
}
/** The steps of a conversion: times the factor away from atmospheres, divided by it on the way there. */
const toAtm = (u: Small): Step<'*' | '/'> => ['/', PER_ATM[u].factor]
const fromAtm = (u: Small): Step<'*' | '/'> => ['*', PER_ATM[u].factor]
const flip = ([op, by]: Step<'*' | '/'>): Step<'*' | '/'> => [op === '*' ? '/' : '*', by]

const UPSIDE_DOWN = 'You used the conversion factor upside down. The unit you start with has to cancel.'

function onePart({ text, from, to }: Change): Part {
  const small = (from === 'atm' ? to : from) as Small
  const step = from === 'atm' ? fromAtm(small) : toAtm(small)
  const mixed = from === 'atm' ? fromAtm(PER_ATM[small].other) : toAtm(PER_ATM[small].other)
  const task = chainTask(text, step)
  return measured(
    {
      id: 'a',
      label: 'The first gas',
      ask: `Change $${text}$ ${from} to ${LONG[to]}.`,
      hint: 'Keep the significant figures of the reading.',
      unit: to,
      nudge: 'Write one atmosphere in the other unit. Then decide which way up the fraction has to stand so that the old unit cancels.',
      ruleCard: 'sm-pressure',
      reveal: [`$${qty(text, from)} \\times ${fraction(from, to)} = ${qty(answerText(task), to)}$`],
      wrongNote: 'Look up how many of the smaller unit make one atmosphere. Then check that the unit you started with cancels.',
    },
    task,
    [
      { id: 'sm_pressure_inverted', task: chainTask(text, flip(step)), witness: UPSIDE_DOWN },
      { id: 'sm_pressure_mixed', task: chainTask(text, mixed), witness: `You used the number that belongs to ${PER_ATM[small].other}. Each unit has its own number for one atmosphere.` },
    ],
  )
}

function twoStepPart(text: string, from: Small): Part {
  const to = PER_ATM[from].other
  const task = chainTask(text, toAtm(from), fromAtm(to))
  const middle = chainTask(text, toAtm(from))
  return measured(
    {
      id: 'b',
      label: 'The second gas',
      ask: `Change $${text}$ ${from} to ${LONG[to]}.`,
      hint: 'Keep the significant figures of the reading.',
      unit: to,
      nudge: 'Neither unit is the atmosphere, but you know both of them for one atmosphere. Which one do you want to cancel?',
      ruleCard: 'sm-pressure',
      reveal: [`$${qty(text, from)} \\times ${fraction(from, 'atm')} \\times ${fraction('atm', to)} = ${qty(answerText(task), to)}$`],
      wrongNote: 'Go by way of atmospheres, one fraction at a time, and check in each step that the old unit cancels.',
    },
    task,
    [
      { id: 'sm_pressure_inverted', task: chainTask(text, flip(toAtm(from)), flip(fromAtm(to))), witness: UPSIDE_DOWN },
      { id: 'sm_stopped_at_atm', task: middle, witness: 'Your number is the pressure in atmospheres. One more step takes it to the unit the question asks for.' },
      { id: 'sm_pressure_inverted', task: chainTask(text, toAtm(from), flip(fromAtm(to))), witness: 'Your step to atmospheres is fine, but the fraction after it is upside down.' },
    ],
  )
}

function tubePart({ higher, height, air }: Tube): Part {
  const [h, p] = [String(height), String(air)]
  const task: SigFigTask = sumTask(p, [higher === 'open' ? '+' : '-', h])
  const open = higher === 'open'
  return measured(
    {
      id: 'b',
      label: 'The gas in the flask',
      ask: 'Find the pressure of the gas in the flask, in mmHg.',
      hint: 'Type a whole number of mmHg.',
      unit: 'mmHg',
      nudge: 'The gas and the air push on the mercury from the two ends. Look at which side is pushed down: who is pushing harder?',
      ruleCard: 'sm-manometer',
      reveal: [
        open ? 'The mercury is pushed down on the gas side, so the gas presses harder than the air.' : 'The mercury is pushed down on the open side, so the air presses harder than the gas.',
        `$${p} ${open ? '+' : '-'} ${h} = ${answerText(task)}\\ \\text{mmHg}$`,
      ],
      wrongNote: 'Decide first whether the gas presses harder than the air or not. The difference in heights is the difference between the two pressures.',
    },
    task,
    [
      { id: 'sm_manometer_sign', task: sumTask(p, [open ? '-' : '+', h]), witness: open ? 'You took the difference in heights away from the air pressure. That would mean the air presses harder than the gas.' : 'You added the difference in heights to the air pressure. That would mean the gas presses harder than the air.' },
      { id: 'sm_manometer_h_only', value: height, given: true, witness: 'That is only the difference between the two pressures. The air pressing on the open side counts too.' },
    ],
  )
}

export function pressureDraft(first: Change, second: { text: string; from: Small } | Tube, vessel = 'steel tank'): PartsDraft {
  const tube = 'height' in second
  const story = tube
    ? `The gas in a ${vessel} is at $${first.text}$ ${first.from}. Another gas is in a flask joined to a U-shaped tube of mercury, and the far end of the tube is open to the air. The mercury stands $${second.height}$ mm higher on the ${second.higher === 'open' ? 'open side' : 'side of the flask'}, and the air pressure is $${second.air}$ mmHg.`
    : `The gas in a ${vessel} is at $${first.text}$ ${first.from}. A second gas is at $${second.text}$ ${second.from}.`
  return {
    title: 'Units of pressure',
    prompt: story,
    givens: [CONSTANTS.mmHgPerAtm.line, CONSTANTS.kPaPerAtm.line],
    parts: [onePart(first), tube ? tubePart(second) : twoStepPart(second.text, second.from)],
    params: { a: `${first.text} ${first.from} to ${first.to}`, b: tube ? `${second.higher} ${second.height} ${second.air}` : `${second.text} ${second.from}`, variant: tube ? `manometer, higher on the ${second.higher} side` : 'two conversions' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** A whole number that does not end in 0, so nobody has to ask whether its last digit counts. */
function whole(rng: Rng, lo: number, hi: number): number {
  const n = rng.int(lo, hi)
  return n % 10 === 0 ? n + rng.int(1, 9) : n
}

/** Pressures between about a tenth of an atmosphere and nearly ten. */
function readingIn(rng: Rng, unit: Unit): string {
  if (unit === 'atm') return givenNumber(rng, 3, 0.101, 9.99)
  if (unit === 'kPa') return rng.chance(0.4) ? givenNumber(rng, 3, 12.1, 99.9) : givenNumber(rng, 3, 101, 939)
  return String(rng.chance(0.6) ? whole(rng, 201, 990) : whole(rng, 1001, 6990))
}

const VESSELS = ['steel tank', 'steel cylinder', 'sealed metal can', 'pressure vessel'] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { units: 50, open: 25, gas: 25 })
  const small = rng.pick(['mmHg', 'kPa'] as const)
  const out = rng.chance(0.5)
  const first: Change = out ? { text: readingIn(rng, 'atm'), from: 'atm', to: small } : { text: readingIn(rng, small), from: small, to: 'atm' }
  const from = rng.pick(['mmHg', 'kPa'] as const)
  const second = plan === 'units' ? { text: readingIn(rng, from), from } : { higher: plan, height: whole(rng, 25, 249), air: whole(rng, 735, 774) }
  const made = pressureDraft(first, second, rng.pick(VESSELS))
  return made.parts.some((p) => p.kind === 'measured' && measuredProblem(p.task) !== '') ? null : made
}

export const PRESSURE: PartsTemplate = {
  id: 'sm.pressure',
  title: 'Units of pressure',
  description: 'Change a pressure between atmospheres, millimeters of mercury and kilopascals, and read a mercury tube that is open to the air.',
  draw,
}
