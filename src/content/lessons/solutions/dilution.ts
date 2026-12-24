/** sn.dilution: M₁V₁ = M₂V₂ for the stock, the new molarity or the final volume, and then the water that goes in. */
import { answerText, chainTask, givenNumber, sumTask } from '@/content/chemistry/measure'
import { cleanAnswer, figuresIn, numberPart, type Slip } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { across, carried, near } from './write'

/** Stock solutions of a school lab, with the strongest one drawn. */
export interface Stock {
  /** "hydrochloric acid, HCl" */
  name: string
  top: number
}
export const STOCKS: readonly Stock[] = [
  { name: 'hydrochloric acid, HCl', top: 12 },
  { name: 'nitric acid, HNO₃', top: 12 },
  { name: 'acetic acid, CH₃COOH', top: 12 },
  { name: 'ammonia, NH₃', top: 12 },
  { name: 'sodium hydroxide, NaOH', top: 6 },
  { name: 'sodium chloride, NaCl', top: 4.5 },
  { name: 'calcium chloride, CaCl₂', top: 4 },
  { name: 'potassium nitrate, KNO₃', top: 2.2 },
]

/** Three of the four numbers; the one that is left out is asked. Volumes in mL, molarities in mol/L. */
export interface DilutionCase {
  m1: string
  v1?: string
  m2?: string
  v2?: string
}

const asked = (c: DilutionCase): 'v1' | 'm2' | 'v2' => (c.v1 === undefined ? 'v1' : c.m2 === undefined ? 'm2' : 'v2')
export function firstTask(c: DilutionCase): SigFigTask {
  if (asked(c) === 'v1') return chainTask(c.v2!, ['*', c.m2!], ['/', c.m1])
  if (asked(c) === 'm2') return chainTask(c.m1, ['*', c.v1!], ['/', c.v2!])
  return chainTask(c.v1!, ['*', c.m1], ['/', c.m2!])
}
export function waterTask(c: DilutionCase): SigFigTask {
  if (asked(c) === 'v1') return sumTask(c.v2!, ['-', firstTask(c)])
  return asked(c) === 'm2' ? sumTask(c.v2!, ['-', c.v1!]) : sumTask(firstTask(c), ['-', c.v1!])
}

const NUDGE = 'Water brings no solute along. What stays the same when you pour it in?'

function firstPart(c: DilutionCase): Part {
  const task = firstTask(c)
  const what = asked(c)
  const x = answerText(task)
  if (what === 'v1') {
    return numberPart(
      {
        id: 'a',
        label: 'Stock solution needed',
        ask: 'How many milliliters of the stock solution do you need?',
        unit: 'mL',
        nudge: NUDGE,
        ruleCard: 'sn-dilution',
        reveal: [`V₁ = M₂V₂ ÷ M₁ = ${c.m2} mol/L × ${c.v2} mL ÷ ${c.m1} mol/L = ${x} mL`],
        wrongNote: 'Write M₁V₁ = M₂V₂ and put the stock on one side, the new solution on the other. Three of the four numbers are known.',
      },
      task,
      [
        { id: 'sn_dilution_flipped', task: chainTask(c.v2!, ['*', c.m1], ['/', c.m2!]), witness: `You turned the two molarities over. You would need more stock than the ${c.v2} mL you are making.` },
      ],
    )
  }
  if (what === 'm2') {
    const slips: Slip[] = [
      { id: 'sn_dilution_flipped', task: chainTask(c.m1, ['*', c.v2!], ['/', c.v1!]), witness: 'You turned the two volumes over. Adding water would make the solution stronger that way.' },
      { id: 'sn_total_as_added', task: chainTask(c.m1, ['*', c.v1!], ['/', sumTask(c.v1!, ['+', c.v2!])]), witness: `You added the two volumes. The ${c.v2} mL already have the stock in them.` },
      { id: 'sn_total_as_added', task: chainTask(c.m1, ['*', c.v1!], ['/', sumTask(c.v2!, ['-', c.v1!])]), witness: 'You divided by the volume of the water alone. The stock is part of the new solution too.' },
    ]
    return numberPart(
      {
        id: 'a',
        label: 'New molarity',
        ask: 'What is the molarity of the diluted solution?',
        unit: 'mol/L',
        nudge: NUDGE,
        ruleCard: 'sn-dilution',
        reveal: [`M₂ = M₁V₁ ÷ V₂ = ${c.m1} mol/L × ${c.v1} mL ÷ ${c.v2} mL = ${x} mol/L`],
        wrongNote: 'Write M₁V₁ = M₂V₂. The second volume is that of the whole new solution. The answer has to be weaker than the stock.',
      },
      task,
      slips,
    )
  }
  return numberPart(
    {
      id: 'a',
      label: 'Final volume',
      ask: 'How many milliliters of the diluted solution do you get?',
      unit: 'mL',
      nudge: NUDGE,
      ruleCard: 'sn-dilution',
      reveal: [`V₂ = M₁V₁ ÷ M₂ = ${c.m1} mol/L × ${c.v1} mL ÷ ${c.m2} mol/L = ${x} mL`],
      wrongNote: 'Write M₁V₁ = M₂V₂ and put the stock on one side, the new solution on the other. The new volume has to be the larger one.',
    },
    task,
    [
      { id: 'sn_dilution_flipped', task: chainTask(c.v1!, ['*', c.m2!], ['/', c.m1]), witness: 'You turned the two molarities over. The volume would shrink when water goes in.' },
    ],
  )
}

function waterPart(c: DilutionCase): Part {
  const task = waterTask(c)
  const first = answerText(firstTask(c))
  const [small, total] = asked(c) === 'v1' ? [first, c.v2!] : asked(c) === 'm2' ? [c.v1!, c.v2!] : [c.v1!, first]
  return numberPart(
    {
      id: 'b',
      label: 'Water that goes in',
      ask: 'How many milliliters of water go into it? Take it that the volumes simply add up.',
      unit: 'mL',
      nudge: 'The diluted solution has two things in it. One of them is the stock.',
      ruleCard: 'sn-dilution',
      reveal: [`V₂ − V₁ = ${total} mL − ${small} mL = ${answerText(task)} mL`],
      wrongNote: 'Stock and water together make the final volume. Which of the three do you know by now?',
    },
    task,
    [
      { id: 'sn_total_as_added', ...(asked(c) === 'v2' ? { task: firstTask(c) } : { value: Number(c.v2) }), witness: 'That is the volume of the whole diluted solution. The stock takes up some of it.' },
    ],
    c.v2 === undefined ? [] : [c.v2],
  )
}

const TOLD: Record<'v1' | 'm2' | 'v2', readonly ((c: DilutionCase, name: string) => string)[]> = {
  v1: [
    (c, n) => `You need ${c.v2} mL of ${c.m2} mol/L ${n}. In the cabinet is a stock solution of ${c.m1} mol/L.`,
    (c, n) => `A stock solution of ${n}, has a molarity of ${c.m1} mol/L. A class makes ${c.v2} mL of a ${c.m2} mol/L solution from it, with water for the rest.`,
    (c, n) => `An experiment calls for ${c.v2} mL of ${n}, with a molarity of ${c.m2} mol/L. All you have is a bottle of ${c.m1} mol/L, and water.`,
  ],
  m2: [
    (c, n) => `${c.v1} mL of ${c.m1} mol/L ${n}, is diluted with water until there are ${c.v2} mL of solution.`,
    (c, n) => `A stock solution of ${n}, has a molarity of ${c.m1} mol/L. You dilute ${c.v1} mL of it to a final volume of ${c.v2} mL.`,
    (c, n) => `${c.v1} mL of ${c.m1} mol/L ${n}, goes into a flask with enough water to reach the ${c.v2} mL mark.`,
  ],
  v2: [
    (c, n) => `You have ${c.v1} mL of ${c.m1} mol/L ${n}. It is diluted with water until the molarity is ${c.m2} mol/L.`,
    (c, n) => `The last ${c.v1} mL of a ${c.m1} mol/L stock solution of ${n}, are diluted with water to a molarity of ${c.m2} mol/L.`,
    (c, n) => `A class dilutes ${c.v1} mL of ${n}, from ${c.m1} mol/L down to ${c.m2} mol/L with water.`,
  ],
}

export function dilutionDraft(stock: Stock, c: DilutionCase, wording = 0): PartsDraft {
  const what = asked(c)
  return {
    title: 'Diluting a stock solution',
    prompt: TOLD[what][wording]!(c, stock.name),
    parts: [firstPart(c), waterPart(c)],
    params: { variant: { v1: 'stock', m2: 'molarity', v2: 'volume' }[what], stock: stock.name, ...c },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { stock: 45, molarity: 35, volume: 20 })
  const stock = rng.pick(STOCKS)
  const m1 = givenNumber(rng, 3, stock.top / 4, stock.top)
  const v2 = givenNumber(rng, 3, 125, 975)
  const times = across(rng, 2.1, 26)
  if (Number(m1) / times < 0.1 || Number(v2) / times < 10) return null
  const m2 = near(rng, Number(m1) / times)
  const v1 = near(rng, Number(v2) / times)
  const c: DilutionCase = variant === 'stock' ? { m1, m2, v2 } : variant === 'molarity' ? { m1, v1, v2 } : { m1, v1, m2 }
  const [first, water] = [firstTask(c), waterTask(c)]
  if (!cleanAnswer(first) || !cleanAnswer(water)) return null
  // Water good to two figures would cut the total to two as well, and typing the total again could lose its name.
  if (figuresIn(answerText(water)) !== 3) return null
  if (variant === 'stock' && !agreeing(water, carried(first).map((x) => sumTask(v2, ['-', x])))) return null
  if (variant === 'volume' && !agreeing(water, carried(first).map((x) => sumTask(x, ['-', v1])))) return null
  return dilutionDraft(stock, c, rng.int(0, 2))
}

export const DILUTION: PartsTemplate = {
  id: 'sn.dilution',
  title: 'Diluting a stock solution',
  description: 'Use M₁V₁ = M₂V₂ for the stock, the new molarity or the final volume, and find the water that goes in.',
  draw,
}
