/** sn.percent: a percent by mass or by volume, and back from a percent to the solute and the water. */
import { answerText, chainTask, counted, givenNumber, sumTask } from '@/content/chemistry/measure'
import { cleanAnswer, coin, numberPart } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { across, carried } from './write'

const HUNDRED = counted(100)

/** What is mixed: "sodium chloride", and how the finished solution is spoken of. */
export interface Mix {
  solute: string
  /** The strongest percent drawn. */
  top: number
}
export const BY_MASS: readonly Mix[] = [
  { solute: 'sodium chloride', top: 22 },
  { solute: 'glucose', top: 32 },
  { solute: 'sucrose', top: 38 },
  { solute: 'potassium nitrate', top: 18 },
  { solute: 'ammonium chloride', top: 22 },
  { solute: 'baking soda', top: 7.5 },
  { solute: 'calcium chloride', top: 32 },
]
export const BY_VOLUME: readonly Mix[] = [
  { solute: 'ethanol', top: 38 },
  { solute: 'isopropyl alcohol', top: 38 },
  { solute: 'ethylene glycol', top: 38 },
  { solute: 'acetone', top: 32 },
  { solute: 'glycerol', top: 32 },
]

export interface PercentCase {
  /** Grams or milliliters of solute. */
  solute: string
  /** Grams of water, or milliliters of finished solution. */
  other: string
  /** The second solution: how much of it, and its percent. */
  amount: string
  percent: string
  /** Whether the water in it is asked for too (by mass only). */
  water: boolean
}

export const percentTask = (by: 'mass' | 'volume', solute: string, other: string): SigFigTask => (by === 'mass' ? chainTask(solute, ['/', sumTask(solute, ['+', other])], ['*', HUNDRED]) : chainTask(solute, ['/', other], ['*', HUNDRED]))
const soluteTask = (c: PercentCase): SigFigTask => chainTask(c.amount, ['*', c.percent], ['/', HUNDRED])
const waterTask = (c: PercentCase): SigFigTask => sumTask(c.amount, ['-', soluteTask(c)])

function percentPart(by: 'mass' | 'volume', c: PercentCase, mix: Mix): Part {
  const task = percentTask(by, c.solute, c.other)
  const total = by === 'mass' ? answerText(sumTask(c.solute, ['+', c.other])) : c.other
  return numberPart(
    {
      id: 'a',
      label: `Percent by ${by}`,
      ask: `What is the percent by ${by} of ${mix.solute} in this solution?`,
      unit: '%',
      nudge: 'A percent compares the part with the whole. What is the part here, and what is the whole?',
      ruleCard: 'sn-percent',
      reveal: by === 'mass' ? [`Whole solution: ${c.solute} g + ${c.other} g = ${total.replace(/\.$/, '')} g`, `${c.solute} g ÷ ${total.replace(/\.$/, '')} g × 100 = ${answerText(task)} %`] : [`${c.solute} mL ÷ ${c.other} mL × 100 = ${answerText(task)} %`],
      wrongNote: by === 'mass' ? 'Find the mass of the whole solution first, then divide the solute by it and multiply by 100.' : 'Read what the second volume is the volume of. Then divide the part by the whole and multiply by 100.',
    },
    task,
    by === 'mass'
      ? [{ id: 'mo_percent_part_over_part', task: chainTask(c.solute, ['/', c.other], ['*', HUNDRED]), witness: 'You divided by the water alone. The solute is part of the solution too.' }]
      : [
          { id: 'mo_percent_part_over_part', task: chainTask(c.solute, ['/', sumTask(c.other, ['+', c.solute])], ['*', HUNDRED]), witness: `You added the ${mix.solute} to the ${c.other} mL. It is in there already: that is the volume of the whole solution.` },
          { id: 'mo_percent_part_over_part', task: chainTask(c.solute, ['/', sumTask(c.other, ['-', c.solute])], ['*', HUNDRED]), witness: `You took the ${mix.solute} away from the volume first and divided by the rest. The volume in the problem is the whole solution.` },
        ],
  )
}

function solutePart(by: 'mass' | 'volume', c: PercentCase, mix: Mix): Part {
  const u = by === 'mass' ? 'g' : 'mL'
  const task = soluteTask(c)
  return numberPart(
    {
      id: 'b',
      label: `${mix.solute.charAt(0).toUpperCase()}${mix.solute.slice(1)} in the bottle`,
      ask: `Another bottle holds ${c.amount} ${u} of a solution that is ${c.percent} % ${mix.solute} by ${by}. How many ${by === 'mass' ? 'grams' : 'milliliters'} of ${mix.solute} are in it?`,
      unit: u,
      nudge: 'The percent says how much solute there is in every hundred parts of solution. How do you write that as a decimal?',
      ruleCard: 'sn-percent',
      reveal: [`${c.amount} ${u} × (${c.percent} ÷ 100) = ${answerText(task)} ${u}`],
      wrongNote: 'Turn the percent into a decimal and multiply the whole solution by it.',
    },
    task,
    [
      { id: 'at_percent_not_decimal', task: chainTask(c.amount, ['*', c.percent]), witness: `You multiplied by ${c.percent} itself. ${Number(c.percent) > 1 ? 'That would be more solute than there is solution.' : 'The percent sign got lost on the way.'}` },
    ],
  )
}

function waterPart(c: PercentCase, mix: Mix): Part {
  const task = waterTask(c)
  return numberPart(
    {
      id: 'c',
      label: 'Water in the bottle',
      ask: 'How many grams of water are in that same bottle?',
      unit: 'g',
      nudge: 'The bottle holds two things only. You know the mass of everything in it.',
      ruleCard: 'sn-percent',
      reveal: [`${c.amount} g − ${answerText(soluteTask(c))} g = ${answerText(task)} g`],
      wrongNote: `Whatever is not ${mix.solute} is water.`,
    },
    task,
    [],
  )
}

export function percentDraft(by: 'mass' | 'volume', mix: Mix, c: PercentCase, wording = 0): PartsDraft {
  const [s, x] = [mix.solute, wording]
  const told =
    by === 'mass'
      ? [`You dissolve ${c.solute} g of ${s} in ${c.other} g of water.`, `A solution is made from ${c.solute} g of ${s} and ${c.other} g of water.`, `A beaker holds ${c.other} g of water. You stir in ${c.solute} g of ${s}, and all of it dissolves.`]
      : [`You pour ${c.solute} mL of ${s} into a flask and fill it up with water until there are ${c.other} mL of solution.`, `A bottle holds ${c.other} mL of a solution of ${s} in water. It was made with ${c.solute} mL of ${s}.`, `A lab needs ${c.other} mL of finished solution and uses ${c.solute} mL of ${s} for it. The rest is water.`]
  const parts = [percentPart(by, c, mix), solutePart(by, c, mix)]
  if (c.water && by === 'mass') parts.push(waterPart(c, mix))
  return { title: 'Percent solutions', prompt: told[x]!, parts, params: { variant: by, mix: s, ...c } }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const by = planOf(seed, { mass: 55, volume: 45 })
  const mix = rng.pick(by === 'mass' ? BY_MASS : BY_VOLUME)
  const share = across(rng, Math.min(3, mix.top / 2), mix.top) / 100
  const other = givenNumber(rng, 3, 125, by === 'mass' ? 875 : 975)
  const part = by === 'mass' ? (Number(other) * share) / (1 - share) : Number(other) * share
  const solute = givenNumber(rng, 3, part * 0.96, part * 1.04)
  const amount = givenNumber(rng, 3, 125, 975)
  const percent = givenNumber(rng, 3, Math.min(0.9, mix.top / 3), mix.top)
  const c: PercentCase = { solute, other, amount, percent, water: by === 'mass' && coin(seed, 1, 0.8) }
  const first = percentTask(by, solute, other)
  if (!cleanAnswer(first) || !cleanAnswer(soluteTask(c)) || Math.abs(Number(answerText(first)) - Number(percent)) < 1) return null
  // The mass of the whole solution, rounded to the ones as she would write it, has to lead to the same percent.
  if (by === 'mass' && !agreeing(first, carried(sumTask(solute, ['+', other])).map((x) => chainTask(solute, ['/', x], ['*', HUNDRED])))) return null
  if (c.water && !(cleanAnswer(waterTask(c)) && agreeing(waterTask(c), carried(soluteTask(c)).map((x) => sumTask(amount, ['-', x]))))) return null
  return percentDraft(by, mix, c, rng.int(0, 2))
}

export const PERCENT: PartsTemplate = {
  id: 'sn.percent',
  title: 'Percent solutions',
  description: 'Find a percent by mass or by volume, and go back from a percent to the solute and the water.',
  draw,
}
