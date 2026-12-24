/** ig.graham: which of two gases spreads faster, how much faster, and what that means for a time or for an unknown gas. */
import { atomicMassList } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, ratioOf, rootTask, type Step } from '@/content/chemistry/measure'
import { cleanAnswer } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { agreeing, measuredPart } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ratDiv, ratMul, type Rat } from '@/engine/sigfigs/decimal'
import type { SigFigTask } from '@/shared/types'
import { massSum } from './molarMass'
import { called, fullMolarMassOf, GASES, knownSlips, molar, NEON, symbol, type GasRow } from './write'

const POOL: readonly GasRow[] = [...GASES, NEON]
const M = (g: GasRow): number => Number(molar(g.formula))
/** At least 15 % apart: closer pairs hardly differ in speed. */
const PAIRS = POOL.flatMap((a) => POOL.filter((b) => M(b) >= 1.15 * M(a)).map((b) => [a, b] as const))

const one: Rat = ratioOf('1', '1')
const over = (x: Rat): Rat => ratDiv(one, x)
const square = (x: Rat): Rat => ratMul(x, x)
const whole = (text: string): Rat => ratioOf(text, '1')

/** What the third part asks: the time of the slower gas, or the molar mass of a gas that is slower than a known one. */
export type Last = { kind: 'time'; seconds: string } | { kind: 'unknown'; times: string; known: GasRow }

const THREE = 'Round to three significant figures.'

function lastPart(light: GasRow, heavy: GasRow, last: Last): Part {
  const mass = ratioOf(molar(heavy.formula), molar(light.formula))
  if (last.kind === 'time') {
    const t = whole(last.seconds)
    const task = rootTask(ratMul(square(t), mass), 3)
    return measuredPart(
      {
        id: 'c',
        label: 'Time for the slower gas',
        ask: `The faster gas takes ${last.seconds} s. How many seconds does the slower one take? ${THREE}`,
        unit: 's',
        hint: HINTS.measured,
        nudge: 'Both cover the same way. Does the slower gas need more time for it, or less?',
        ruleCard: 'ig-graham',
        reveal: [`${symbol(heavy)} is the slower one: ${last.seconds} s × √(${molar(heavy.formula)} ÷ ${molar(light.formula)}) = ${answerText(task)} s`],
        wrongNote: 'You know how many times as fast the one gas is. The times are in the same ratio, but which gas needs the longer one?',
      },
      task,
      [
        { id: 'ig_graham_flipped', task: rootTask(ratDiv(square(t), mass), 3), witness: 'You divided by the ratio, so the slower gas would be done first.' },
        { id: 'ig_root_left_out', task: chainTask(last.seconds, ['*', molar(heavy.formula)], ['/', molar(light.formula)]), witness: 'You multiplied the time by the ratio of the molar masses themselves. The square root is missing.' },
      ],
    )
  }
  const known = molar(last.known.formula)
  const task = unknownMass(known, last.times)
  const steps = (...s: Step<'*' | '/'>[]) => chainTask(known, ...s)
  return measuredPart(
    {
      id: 'c',
      label: 'Molar mass of the third gas',
      ask: `A third, unknown gas takes ${last.times} times as long as ${symbol(last.known)} under the same conditions. What is its molar mass?`,
      unit: 'g/mol',
      hint: HINTS.measured,
      nudge: 'Longer means slower. So is the unknown gas lighter or heavier than the one you know? And how do you undo a square root?',
      ruleCard: 'ig-graham',
      reveal: [`√(M ÷ ${known}) = ${last.times}, so M = ${known} g/mol × ${last.times}² = ${answerText(task)} g/mol`],
      wrongNote: 'Write the ratio of the two rates as a square root with the unknown M in it. Then square both sides.',
    },
    task,
    [
      { id: 'ig_root_left_out', task: steps(['*', last.times]), witness: `You multiplied the molar mass by ${last.times} once. The times compare as square roots, and undoing a root takes a square.` },
      { id: 'ig_graham_flipped', task: steps(['/', last.times], ['/', last.times]), witness: 'You made the slower gas the lighter one.' },
    ],
  )
}

const unknownMass = (known: string, times: string): SigFigTask => chainTask(known, ['*', times], ['*', times])

const TOLD = 'Equal amounts of two gases leak out of two flasks through equally small holes, at the same temperature'

export function grahamDraft(light: GasRow, heavy: GasRow, last: Last, lightFirst = true, told: string = TOLD): PartsDraft {
  const mass = ratioOf(molar(heavy.formula), molar(light.formula))
  const task = rootTask(mass, 3)
  const [first, second] = lightFirst ? [light, heavy] : [heavy, light]
  const others = last.kind === 'unknown'
  return {
    title: 'Which gas spreads faster?',
    prompt: `${told}. One is ${called(first)}, the other is ${called(second)}.`,
    givens: [`Atomic masses in g/mol: ${atomicMassList(first.formula, second.formula)}`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The faster gas',
          ask: 'Which of the two is faster?',
          kind: 'choice',
          layout: 'stack',
          choices: [first, second].map((g) => ({ id: g.formula, text: `${g.name}, ${symbol(g)}` })),
          answer: light.formula,
          nudge: 'At one temperature both kinds of particles have the same energy on average. Find the two molar masses, and think about what the same energy does to a light particle and to a heavy one.',
          ruleCard: 'ig-graham',
          reveal: [`${symbol(first)}: ${massSum(first)}. ${symbol(second)}: ${massSum(second)}.`, `With the same energy, the lighter particles move faster, and those are the ones of ${symbol(light)}.`],
          wrongNote: 'Find both molar masses first. Then think about which particle the same energy moves faster.',
        },
        [{ id: 'ig_graham_flipped', answer: heavy.formula, witness: 'You gave the higher speed to the gas with the heavier particles.' }],
      ),
      measuredPart(
        {
          id: 'b',
          label: 'Times as fast',
          ask: `How many times as fast as the slower gas is the faster one? ${THREE}`,
          hint: HINTS.measured,
          nudge: 'Energy goes with mass times speed squared. So the speeds do not compare as the masses do. What undoes a square?',
          ruleCard: 'ig-graham',
          reveal: [`√(${molar(heavy.formula)} ÷ ${molar(light.formula)}) = ${answerText(task)}`],
          wrongNote: 'You are asked for the faster one compared with the slower one, so the number has to be more than one. Check which molar mass is on top, and what is done to the ratio.',
        },
        task,
        [
          { id: 'ig_root_left_out', task: chainTask(molar(heavy.formula), ['/', molar(light.formula)]), witness: 'That is how the molar masses compare. The square root is missing.' },
          { id: 'ig_graham_flipped', task: rootTask(over(mass), 3), witness: 'Your ratio is upside down: it makes the faster gas the slower one.' },
        ],
      ),
      lastPart(light, heavy, last),
    ],
    cards: ['ig-keys'],
    params: { variant: others ? 'an unknown gas' : 'a time', light: light.formula, heavy: heavy.formula, last: others ? `${last.times} x ${last.known.formula}` : last.seconds },
  }
}

const TELLINGS = [
  TOLD,
  'Two identical balloons hold equal amounts of gas in the same room, and each has one tiny hole of the same size. The gases leak out slowly',
  'Two gases start at one end of two equal glass tubes and spread to the other end, at the same temperature',
  'Two gases seep through the same porous wall, one after the other, in equal amounts and at the same temperature',
] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kind = planOf(seed, { time: 50, unknown: 50 })
  const [light, heavy] = rng.pick(PAIRS)
  const [m1, m2] = [molar(light.formula), molar(heavy.formula)]
  const [f1, f2] = [fullMolarMassOf(light.formula), fullMolarMassOf(heavy.formula)]
  const speed = rootTask(ratioOf(m2, m1), 3)
  const rough = answerText(speed)
  // She may round the ratio of the molar masses, or take the unrounded ones of the periodic table.
  if (!cleanAnswer(speed) || !agreeing(speed, [rootTask(ratioOf(f2, f1), 3), ...[0, 1].map((g) => rootTask(whole(answerText(chainTask(m2, ['/', m1]), g)), 3))])) return null
  let last: Last
  if (kind === 'time') {
    const seconds = givenNumber(rng, 3, 11, 95)
    const task = rootTask(ratMul(square(whole(seconds)), ratioOf(m2, m1)), 3)
    if (!cleanAnswer(task) || !agreeing(task, [rootTask(ratMul(square(whole(seconds)), ratioOf(f2, f1)), 3), chainTask(seconds, ['*', rough]), chainTask(seconds, ['*', answerText(speed, 1)])])) return null
    last = { kind, seconds }
  } else {
    const known = rng.pick([light, heavy])
    const times = givenNumber(rng, 3, 1.22, 2.6)
    const own = molar(known.formula)
    const task = unknownMass(own, times)
    if (!cleanAnswer(task) || !agreeing(task, [unknownMass(fullMolarMassOf(known.formula), times), ...[0, 1].map((g) => chainTask(own, ['*', answerText(chainTask(times, ['*', times]), g)]))])) return null
    const unknown = Number(answerText(task))
    if (unknown < 16 || unknown > 150) return null
    last = { kind, times, known }
  }
  return knownSlips(grahamDraft(light, heavy, last, rng.chance(0.5), rng.pick(TELLINGS)))
}

export const GRAHAM: PartsTemplate = {
  id: 'ig.graham',
  title: 'Which gas spreads faster?',
  description: 'Compare two gases by their molar masses: which one is faster, how many times as fast, and what that says about a time or an unknown gas.',
  draw,
}
