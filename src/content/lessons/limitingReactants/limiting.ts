/** lr.limiting: what each reactant could make alone, which one runs out, and the mass of product that really forms. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { productsOf, type ChemSpecies } from '@/content/chemistry/equations'
import { molarMassOf } from '@/content/chemistry/masses'
import { cleanAnswer, equationLine, figuresIn, massesLine, numberPart, show, singleMass, tripAgrees, tripReveal, tripSlips, tripTask, type Slip, type Trip } from '../stoichiometry/write'
import { decide, drawMix, goesWith, molesText, SCENE_COUNT, sceneOf, sidesOf, whichPart, type Mix, type Side } from './mix'

const toProduct = (mix: Mix, side: Side, product: ChemSpecies, to: 'mol' | 'g'): Trip => ({ r: mix.r, given: side.given, from: mix.unit, have: side.s, to, want: product })

function makesPart(id: string, mix: Mix, side: Side, other: Side, product: ChemSpecies): Part {
  const t = toProduct(mix, side, product, 'mol')
  const [A, P] = [show(side.s), show(product)]
  return numberPart(
    {
      id,
      label: `Moles of ${P} from the ${A}`,
      ask: `How many moles of ${P} could the ${A} make if there were plenty of ${show(other.s)}?`,
      unit: 'mol',
      nudge: mix.unit === 'g' ? 'Look at this reactant alone. Grams to moles first, then the mole ratio.' : 'Look at this reactant alone. It is in moles already, so only the mole ratio is left.',
      ruleCard: 'lr-road',
      reveal: tripReveal(t),
      wrongNote: `Use only the ${A}: its moles, times the coefficient of ${P} over the coefficient of ${A}.`,
    },
    tripTask(t),
    tripSlips(t),
    mix.given,
  )
}

/** Have, needs, makes, side by side: shown once she knows which one runs out. */
function sideBySide(mix: Mix, product: ChemSpecies): PartsFigure {
  const [one, two] = sidesOf(mix)
  return {
    kind: 'table',
    spec: {
      caption: 'The two reactants side by side, in moles',
      head: ['', show(one.s), show(two.s)],
      rowHeads: true,
      rows: [
        ['There is', molesText(mix, one), molesText(mix, two)],
        ['Needed to use up the other', goesWith(mix, two, one.s), goesWith(mix, one, two.s)],
        [`Could make, of ${show(product)}`, goesWith(mix, one, product), goesWith(mix, two, product)],
      ],
    },
  }
}

export function limitingDraft(mix: Mix, product: ChemSpecies, scene = 0): PartsDraft {
  const [one, two] = sidesOf(mix)
  const { out, left } = decide(mix)
  const P = show(product)
  const mass = toProduct(mix, out, product, 'g')
  const M = Number(molarMassOf(product.formula))
  const could = (side: Side) => (side.moles * product.coefficient) / side.s.coefficient
  const single = singleMass(product)
  const slips: Slip[] = [
    { id: 'lr_excess_used', task: tripTask(toProduct(mix, left, product, 'g')), witness: `You worked from the reactant that is left over. There is not enough of the other one to make that much ${P}.`, way: 'working from the reactant that is left over' },
    { id: 'lr_yields_added', value: (could(one) + could(two)) * M, witness: `You added what the two reactants could make. They make the same ${P} together, not one batch each.`, way: 'adding what the two reactants could make' },
    ...tripSlips(mass).filter((s) => s.id === 'mo_stopped_at_moles' || (single !== null && s.id === 'mo_diatomic_single')),
  ]
  return {
    title: 'Limiting reactant',
    prompt: `${sceneOf(mix, scene)} How much ${P} forms?`,
    display: [equationLine(mix.r)],
    givens: [massesLine(...(mix.unit === 'g' ? [one.s, two.s] : []), product)],
    parts: [
      makesPart('a', mix, one, two, product),
      makesPart('b', mix, two, one, product),
      {
        ...whichPart('c', mix, {
          nudge: `You know what each reactant could make alone. Can the flask ever hold more ${P} than the smaller of the two?`,
          reveal: [`The ${show(left.s)} could make ${goesWith(mix, left, product)} mol of ${P}, but the ${show(out.s)} only ${goesWith(mix, out, product)} mol. The smaller amount decides, so ${show(out.s)} runs out first.`],
          larger: `You picked the reactant that could make more ${P}. The reaction stops at the smaller amount.`,
          wrongNote: `Compare the two amounts of ${P} you found, not the amounts you started with.`,
        }),
        figureAfter: sideBySide(mix, product),
      },
      numberPart(
        {
          id: 'd',
          label: `Grams of ${P}`,
          ask: `How many grams of ${P} form?`,
          unit: 'g',
          nudge: 'The reactant that runs out sets the moles of product. What is left is one step, to grams.',
          ruleCard: 'lr-limit',
          reveal: tripReveal(mass),
          wrongNote: `Take the moles of ${P} from the limiting reactant and turn them into grams.`,
        },
        tripTask(mass),
        slips,
        mix.given,
      ),
    ],
    cards: ['lr-keys'],
    params: { variant: mix.unit === 'g' ? 'grams' : 'moles', reaction: mix.r.id, product: product.formula, out: out.s.formula },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const mix = drawMix(rng, seed, planOf(seed, { g: 70, mol: 30 }))
  if (!mix) return null
  // From moles, a product with a reactant's own coefficient would have its answer printed in the prompt.
  const products = productsOf(mix.r).filter((p) => mix.unit === 'g' || sidesOf(mix).every(({ s }) => s.coefficient !== p.coefficient))
  if (products.length === 0) return null
  const product = rng.pick(products)
  // 2.02 g/mol has three figures: with a fourth in the amounts, the mass would have to lose one again.
  if (product.formula === 'H2' && mix.given.some((g) => figuresIn(g) > 3)) return null
  const { out } = decide(mix)
  const trips = [...sidesOf(mix).map((side) => toProduct(mix, side, product, 'mol')), toProduct(mix, out, product, 'g')]
  return trips.every((t) => cleanAnswer(tripTask(t))) && trips.every(tripAgrees) ? limitingDraft(mix, product, rng.int(0, SCENE_COUNT - 1)) : null
}

export const LIMITING: PartsTemplate = {
  id: 'lr.limiting',
  title: 'Limiting reactant',
  description: 'Two reactants, two amounts: what each could make alone, which one runs out first, and how much product forms.',
  draw,
}
