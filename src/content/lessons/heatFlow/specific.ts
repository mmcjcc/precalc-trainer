/** th.specific: which way the heat goes, then q, c, the mass or the final temperature from q = mcΔT. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber, honestRoutes, sumTask } from '@/content/chemistry/measure'
import { coin, numberPart } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { heatLine, heatOf, hottest, STUFF, WATER, type Stuff } from './facts'
import { carried, change, clear, degrees, inJoules, inside, say, SIGNED_HINT, size, told } from './write'

const KJ = CONSTANTS.joulesPerKilojoule

export const DIRECTIONS = [
  { id: 'absorbs', text: 'It absorbs heat: endothermic, q is positive' },
  { id: 'releases', text: 'It releases heat: exothermic, q is negative' },
]

/** How the sample is named in a sentence: "the iron", and "the metal" when she is to find out what it is. */
const the = (s: Stuff, hidden = false): string => `the ${hidden ? s.sort : s.name}`

/** Every material of the table with this specific heat: "lead or gold". */
const namesFor = (c: string): string => STUFF.filter((s) => s.c === c).map((s) => s.name).join(' or ')

function directionPart(s: Stuff, warmer: boolean, why: string, hidden = false): Part {
  return makePart(
    {
      id: 'a',
      label: 'Direction of the heat',
      ask: `Look at ${the(s, hidden)} alone. Which way does the heat go?`,
      kind: 'choice',
      answer: warmer ? 'absorbs' : 'releases',
      choices: DIRECTIONS,
      nudge: 'Put yourself in the place of the sample. Does energy go into it, or does it come out of it?',
      ruleCard: 'th-sign',
      reveal: [why],
      wrongNote: 'Decide first whether the sample gets hotter or colder.',
    },
    [{ id: 'th_sign_flipped', answer: warmer ? 'releases' : 'absorbs', witness: 'You have the heat going the other way. Check what the temperature of the sample itself does, not what the surroundings do.' }],
  )
}

const goes = (s: Stuff, from: string, to: string, hidden = false): string => {
  const up = Number(to) > Number(from)
  return `${the(s, hidden).replace('t', 'T')} goes from ${from} °C to ${to} °C. It gets ${up ? 'hotter' : 'colder'}, so heat goes ${up ? 'in' : 'out'} and q is ${up ? 'positive' : 'negative'}.`
}
const changeLine = (from: string, to: string): string => `ΔT = ${to} °C − ${from} °C = ${say(change(from, to))} °C`

// --- q --------------------------------------------------------------------------------------------------------

const qTask = (s: Stuff, m: string, dT: string): SigFigTask => chainTask(m, ['*', heatOf(s)], ['*', dT], ['/', KJ])

export function heatDraft(s: Stuff, m: string, from: string, to: string, wording = 0): PartsDraft {
  const dT = change(from, to)
  const task = qTask(s, m, dT)
  return {
    title: 'Heat and temperature',
    prompt: [
      `${m} g of ${s.name} goes from ${from} °C to ${to} °C.`,
      `A sample of ${s.name} has a mass of ${m} g. Its temperature is ${from} °C at the start and ${to} °C at the end.`,
      `A thermometer touches ${m} g of ${s.name}. It reads ${from} °C at first and ${to} °C later.`,
    ][wording]!,
    givens: [heatLine(s)],
    parts: [
      directionPart(s, !dT.startsWith('-'), goes(s, from, to)),
      numberPart(
        {
          id: 'b',
          label: 'Heat q',
          ask: `What is q for ${the(s)}, in kJ? Give it with its sign.`,
          unit: 'kJ',
          signed: true,
          hint: SIGNED_HINT,
          nudge: 'Three things decide how much heat it is: how much there is, what it is made of, and how far the temperature moves. Which unit does the specific heat give you?',
          ruleCard: 'th-mct',
          reveal: [changeLine(from, to), `q = ${m} g × ${s.c} J/(g·°C) × ${inside(dT, '°C')} ÷ 1000 J/kJ = ${told(task)} kJ`],
          wrongNote: 'Multiply the mass, the specific heat and the temperature change. Then look at the unit and the sign.',
        },
        task,
        [
          { id: 'th_sign_flipped', task: qTask(s, m, change(to, from)), witness: 'The size is right, but the sign says the heat goes the other way. ΔT is the final temperature minus the starting one.' },
          { id: 'th_joules_for_kj', task: chainTask(m, ['*', s.c], ['*', dT]), witness: 'That is the number of joules. The question asks for kilojoules.' },
          { id: 'th_joules_for_kj', task: chainTask(size(m), ['*', s.c], ['*', change(to, from)]), witness: 'That is a number of joules, and its sign is turned too. The question asks for kilojoules.' },
          { id: 'th_temperature_for_change', task: qTask(s, m, to), witness: `You multiplied by the final temperature, ${to} °C. The formula needs how far the temperature moved.` },
        ],
      ),
    ],
    params: { variant: 'q', stuff: s.name, m, from, to },
  }
}

// --- c and the mass: both from q and a temperature change, worked with sizes ----------------------------------------

const cTask = (m: string, q: string, dT: string): SigFigTask => chainTask(q, ['*', KJ], ['/', m], ['/', size(dT)])
const massTask = (s: Stuff, q: string, dT: string): SigFigTask => chainTask(q, ['*', KJ], ['/', heatOf(s)], ['/', size(dT)])
const EXCHANGED = [
  (q: string) => `On the way, ${q} kJ of heat is exchanged with the surroundings.`,
  (q: string) => `The heat that is exchanged is ${q} kJ.`,
]

export function materialDraft(s: Stuff, m: string, q: string, from: string, to: string, wording = 0): PartsDraft {
  const dT = change(from, to)
  const task = cTask(m, q, dT)
  return {
    title: 'Heat and temperature',
    prompt: `${wording < 2 ? `${m} g of an unknown ${s.sort} goes from ${from} °C to ${to} °C.` : `A ${s.sort} without a label has a mass of ${m} g. It goes from ${from} °C to ${to} °C.`} ${EXCHANGED[wording % 2]!(q)}`,
    parts: [
      directionPart(s, !dT.startsWith('-'), goes(s, from, to, true), true),
      numberPart(
        {
          id: 'b',
          label: 'Specific heat',
          ask: `What is the specific heat of ${the(s, true)}? It is a positive number, whichever way the heat goes.`,
          unit: 'J/(g·°C)',
          nudge: 'The unit tells you what to do: joules, for each gram, for each degree.',
          ruleCard: 'th-mct',
          reveal: [
            `The temperature moves by ${size(dT)} °C, and ${q} kJ = ${inJoules(q)} J.`,
            `c = ${inJoules(q)} J ÷ (${m} g × ${size(dT)} °C) = ${told(task)} J/(g·°C)`,
            ...(told(task) === s.c ? [`In a table of specific heats, that is ${namesFor(s.c)}.`] : []),
          ],
          wrongNote: 'Write q = m · c · ΔT and solve it for c. Watch the unit of q.',
        },
        task,
        [
          { id: 'th_heat_inverted', task: chainTask(m, ['*', size(dT)], ['/', q], ['/', KJ]), witness: 'You divided the mass and the temperature change by the heat. That is grams times degrees for each joule.' },
          { id: 'th_temperature_for_change', task: chainTask(q, ['*', KJ], ['/', m], ['/', to]), witness: `You divided by the final temperature, ${to} °C. The formula needs how far the temperature moved.` },
          { id: 'th_joules_for_kj', task: chainTask(q, ['/', m], ['/', size(dT)]), witness: 'You used the kilojoules as they are. The unit of the specific heat has joules in it.' },
        ],
      ),
    ],
    params: { variant: 'c', stuff: s.name, m, q, from, to },
  }
}

export function massDraft(s: Stuff, q: string, from: string, to: string, wording = 0): PartsDraft {
  const dT = change(from, to)
  const task = massTask(s, q, dT)
  return {
    title: 'Heat and temperature',
    prompt: `${s.sort === 'metal' ? `A block of ${s.name}` : `Some ${s.name} in a flask`} goes from ${from} °C to ${to} °C. ${EXCHANGED[wording % 2]!(q)}`,
    givens: [heatLine(s)],
    parts: [
      directionPart(s, !dT.startsWith('-'), goes(s, from, to)),
      numberPart(
        {
          id: 'b',
          label: 'Mass',
          ask: `What is the mass of ${the(s)}?`,
          unit: 'g',
          nudge: 'You know the heat, the specific heat and how far the temperature moves. How much heat would one single gram need?',
          ruleCard: 'th-mct',
          reveal: [
            `The temperature moves by ${size(dT)} °C, and ${q} kJ = ${inJoules(q)} J.`,
            `m = ${inJoules(q)} J ÷ (${s.c} J/(g·°C) × ${size(dT)} °C) = ${told(task)} g`,
          ],
          wrongNote: 'Write q = m · c · ΔT and solve it for m. Watch the unit of q.',
        },
        task,
        [
          { id: 'th_temperature_for_change', task: chainTask(q, ['*', KJ], ['/', s.c], ['/', to]), witness: `You divided by the final temperature, ${to} °C. The formula needs how far the temperature moved.` },
          { id: 'th_joules_for_kj', task: chainTask(q, ['/', s.c], ['/', size(dT)]), witness: 'You used the kilojoules as they are. The unit of the specific heat has joules in it.' },
          { id: 'th_heat_inverted', task: chainTask(s.c, ['*', size(dT)], ['/', q], ['/', KJ]), witness: 'You divided the specific heat and the temperature change by the heat. The heat belongs on top.' },
        ],
      ),
    ],
    params: { variant: 'mass', stuff: s.name, q, from, to },
  }
}

// --- the final temperature -------------------------------------------------------------------------------------

const stepTask = (s: Stuff, m: string, q: string): SigFigTask => chainTask(q, ['*', KJ], ['/', m], ['/', heatOf(s)])
const finalTask = (s: Stuff, m: string, q: string, from: string, warmer: boolean): SigFigTask => sumTask(from, [warmer ? '+' : '-', stepTask(s, m, q)])

const WARMING = [
  (s: Stuff, m: string, q: string, from: string) => `${m} g of ${s.name} at ${from} °C sits on a hot plate. The plate passes ${q} kJ of heat to it.`,
  (s: Stuff, m: string, q: string, from: string) => `A lamp shines on ${m} g of ${s.name} that starts at ${from} °C, and ${q} kJ of heat goes from the lamp into it.`,
]
const COOLING = [
  (s: Stuff, m: string, q: string, from: string) => `${m} g of ${s.name} at ${from} °C stands in a cold room and passes ${q} kJ of heat to the air.`,
  (s: Stuff, m: string, q: string, from: string) => `${m} g of ${s.name} at ${from} °C sits on a block of ice, and ${q} kJ of heat goes from it into the ice.`,
]

export function finalDraft(s: Stuff, m: string, q: string, from: string, warmer: boolean, wording = 0): PartsDraft {
  const step = stepTask(s, m, q)
  const task = finalTask(s, m, q, from, warmer)
  return {
    title: 'Heat and temperature',
    prompt: (warmer ? WARMING : COOLING)[wording % 2]!(s, m, q, from),
    givens: [heatLine(s)],
    parts: [
      directionPart(s, warmer, warmer ? `The heat goes into ${the(s)}, so q is positive.` : `The heat comes out of ${the(s)}, so q is negative.`),
      numberPart(
        {
          id: 'b',
          label: 'Final temperature',
          ask: `What is the final temperature of ${the(s)}?`,
          unit: '°C',
          nudge: 'First find how far the temperature moves. Then think about where it started and which way it goes.',
          ruleCard: 'th-mct',
          reveal: [
            `Size of ΔT: ${inJoules(q)} J ÷ (${m} g × ${s.c} J/(g·°C)) = ${told(step)} °C`,
            `The temperature goes ${warmer ? 'up' : 'down'}: ${from} °C ${warmer ? '+' : '−'} ${told(step)} °C = ${told(task)} °C`,
          ],
          wrongNote: 'Turn the heat into joules, divide it by the mass and by the specific heat, and go on from the starting temperature.',
        },
        task,
        [
          { id: 'th_change_as_final', task: step, witness: `That is how far the temperature moves. The sample started at ${from} °C, not at zero.` },
          { id: 'th_sign_flipped', task: finalTask(s, m, q, from, !warmer), witness: 'You moved the temperature the wrong way. Look again at which way the heat goes.' },
        ],
      ),
    ],
    params: { variant: 'final', stuff: s.name, m, q, from, warmer },
  }
}

// --- drawing ---------------------------------------------------------------------------------------------------

/** Two temperatures from 5.0 to 99.0 °C, 10.0 to 80.0 degrees apart. */
function twoTemperatures(rng: Rng, s: Stuff, warmer: boolean): [string, string] {
  const top = hottest(s)
  const step = rng.int(100, Math.min(800, (top - 5) * 10)) / 10
  const low = degrees(rng, 5, top - step)
  const high = (Number(low) + step).toFixed(1)
  return warmer ? [low, high] : [high, low]
}

/** Other books take 4.184 for water. */
const routes = (s: Stuff, task: SigFigTask): SigFigTask[] => (s === WATER ? honestRoutes(task, { constants: [CONSTANTS.heatWater] }) : [])
const fair = (s: Stuff, task: SigFigTask, others: SigFigTask[] = []): boolean => clear(task) && agreeing(task, [...routes(s, task), ...others])

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { q: 35, c: 20, final: 25, mass: 20 })
  const warmer = coin(seed, 1, 0.55)
  const s = rng.pick(STUFF)
  const wording = rng.int(0, 2)
  const m = givenNumber(rng, 3, 25.5, 849)
  if (variant === 'final') {
    const [from, to] = twoTemperatures(rng, s, warmer)
    const kJ = (Number(m) * Number(s.c) * Math.abs(Number(to) - Number(from))) / 1000
    const q = givenNumber(rng, 3, kJ * 0.98, kJ * 1.02)
    const [step, task] = [stepTask(s, m, q), finalTask(s, m, q, from, warmer)]
    const [moved, end] = [Number(answerText(step)), Number(answerText(task))]
    if (moved < 10 || moved > 80 || end < 5 || end > hottest(s) || !clear(step)) return null
    return fair(s, task, carried(step).map((n) => sumTask(from, [warmer ? '+' : '-', n]))) ? finalDraft(s, m, q, from, warmer, wording) : null
  }
  for (let k = 0; k < 40; k++) {
    const [from, to] = twoTemperatures(rng, s, warmer)
    const dT = change(from, to)
    if (variant === 'q') {
      if (fair(s, qTask(s, m, dT))) return heatDraft(s, m, from, to, wording)
      continue
    }
    const kJ = (Number(m) * Number(s.c) * Number(size(dT))) / 1000
    if (variant === 'c') {
      const q = kJ.toPrecision(3)
      // The number in the table, not one beside it: she can look the material up.
      if (!/[eE]|0$/.test(q) && answerText(cTask(m, q, dT)) === s.c && clear(cTask(m, q, dT))) return materialDraft(s, m, q, from, to, wording)
      continue
    }
    const q = givenNumber(rng, 3, kJ * 0.97, kJ * 1.03)
    const task = massTask(s, q, dT)
    const mass = Number(answerText(task))
    if (mass >= 25.5 && mass <= 850 && fair(s, task)) return massDraft(s, q, from, to, wording)
  }
  return null
}

export const SPECIFIC: PartsTemplate = {
  id: 'th.specific',
  title: 'q = mcΔT',
  description: 'Say which way the heat goes, then find the heat, the specific heat, the mass or the final temperature.',
  draw,
}
