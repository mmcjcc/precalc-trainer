/** lr.excess: which reactant runs out, how much of the other one it uses up, and what is left of that. */
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { answerText, sumTask } from '@/content/chemistry/measure'
import type { SigFigTask } from '@/shared/types'
import { cleanAnswer, equationLine, figuresIn, massesLine, names, numberPart, sameAgain, show, tripAgrees, tripReveal, tripSlips, tripTask, unitWord, type Slip, type Trip } from '../stoichiometry/write'
import { decide, drawMix, goesWith, molesText, SCENE_COUNT, sceneOf, sidesOf, whichPart, type Mix } from './mix'

/** From the reactant that runs out to the one that is left over, in the unit of the prompt. */
function usedTrip(mix: Mix): Trip {
  const { out, left } = decide(mix)
  return { r: mix.r, given: out.given, from: mix.unit, have: out.s, to: mix.unit, want: left.s }
}

const leftTask = (mix: Mix, used: SigFigTask | string): SigFigTask => sumTask(decide(mix).left.given, ['-', used])

export function excessDraft(mix: Mix, scene = 0): PartsDraft {
  const [one, two] = sidesOf(mix)
  const { out, left } = decide(mix)
  const [L, E] = [show(out.s), show(left.s)]
  const used = usedTrip(mix)
  const usedText = answerText(tripTask(used))
  const left3 = leftTask(mix, tripTask(used))
  const [name, unit] = [unitWord(mix.unit), mix.unit]
  const inMoles = mix.unit === 'g' ? [`${one.given} g of ${show(one.s)} is ${molesText(mix, one)} mol, and ${two.given} g of ${show(two.s)} is ${molesText(mix, two)} mol.`] : []
  return {
    title: 'What is left over',
    prompt: `${sceneOf(mix, scene)} Some of the other one is left over.`,
    display: [equationLine(mix.r)],
    ...(mix.unit === 'g' ? { givens: [massesLine(one.s, two.s)] } : {}),
    parts: [
      whichPart('a', mix, {
        nudge: mix.unit === 'g' ? 'Grams cannot be compared. Turn both into moles, then ask how much of one the other would need.' : 'Take all of one reactant and ask how many moles of the other it would need. Is there that much?',
        reveal: [...inMoles, `${molesText(mix, left)} mol of ${E} would need ${goesWith(mix, left, out.s)} mol of ${L}, but there is only ${molesText(mix, out)} mol. So ${L} runs out first.`],
        larger: `You picked the reactant there is more than enough of. The ${L} cannot use all of it up.`,
        wrongNote: 'Work out how much of one reactant it takes to use up the other, and compare that with what is there.',
      }),
      numberPart(
        {
          id: 'b',
          label: 'Amount that reacts',
          ask: `How many ${name} of the other reactant are used up?`,
          unit,
          nudge: 'The limiting reactant is gone at the end, so start from all of it. The mole ratio says how much of the other one went with it.',
          ruleCard: 'lr-road',
          reveal: tripReveal(used),
          wrongNote: `Start from the ${name} of ${L}, all of it, and find how much ${E} goes with that.`,
        },
        tripTask(used),
        tripSlips(used),
        mix.given,
      ),
      numberPart(
        {
          id: 'c',
          label: 'Amount left over',
          ask: `How many ${name} of that reactant are left?`,
          unit,
          nudge: 'You know what there was at the start and what was used up.',
          ruleCard: 'lr-left',
          reveal: [`${left.given} ${unit} − ${usedText} ${unit} = ${answerText(left3)} ${unit} of ${E} left.`],
          wrongNote: `Compare the ${name} of ${E} at the start with the ${name} that reacted.`,
        },
        left3,
        [
          ...sameAgain(tripTask(used)).map((again): Slip => ({ id: 'lr_used_not_left', ...again, witness: `That is the amount of ${E} that was used up, not the amount that is left.`, way: `giving the ${E} that was used up` })),
          ...(Number(left.given) > Number(out.given) ? [{ id: 'lr_subtract_limiting' as const, task: sumTask(left.given, ['-', out.given]), witness: `You took the ${name} of ${L} away from the ${name} of ${E}. Those are two different substances.`, way: `taking the ${name} of ${L} away from the ${name} of ${E}` }] : []),
        ],
        mix.given,
      ),
    ],
    cards: ['lr-keys'],
    params: { variant: mix.unit === 'g' ? 'grams' : 'moles', reaction: mix.r.id, out: out.s.formula },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const mix = drawMix(rng, seed, planOf(seed, { g: 70, mol: 30 }))
  if (!mix) return null
  const used = usedTrip(mix)
  if (!tripAgrees(used)) return null
  const task = tripTask(used)
  const rest = leftTask(mix, task)
  // Two figures at least, and the same whether she takes away the rounded amount or the full one.
  if (!cleanAnswer(rest) || figuresIn(answerText(rest)) < 2) return null
  if (!agreeing(rest, [0, 1].map((guard) => leftTask(mix, answerText(task, guard))))) return null
  // Part b typed once more is the slip to catch here. 12.5 g has no name when two figures are left: draw again.
  const draft = excessDraft(mix, rng.int(0, SCENE_COUNT - 1))
  return names(draft.parts[2]!, 'lr_used_not_left') ? draft : null
}

export const EXCESS: PartsTemplate = {
  id: 'lr.excess',
  title: 'What is left over',
  description: 'Find the limiting reactant, how much of the other reactant it uses up, and how much of that one is left.',
  draw,
}
