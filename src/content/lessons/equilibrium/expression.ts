/** eq.expression: which concentrations stand in K, where, and with which exponents; then what a very large or small K means. */
import { equationText, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { makePart, planOf } from '@/content/parts/build'
import { joinList, sci, tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { choose, facing, GASES, MORE_SOLIDS, SOLIDS, type Favored } from './rows'
import { concTex, halves, inLaw, lawTex, show } from './write'

const TELLINGS = [
  'This reaction can run both ways, and in a closed container it comes to equilibrium.',
  'In a closed container, this reaction reaches equilibrium.',
  'Left in a closed container, this reaction goes on until it is at equilibrium.',
] as const

const word = { s: 'solid', l: 'liquid' } as const

type Place = (s: ChemSpecies) => { on: 'top' | 'bottom' | 'out'; power: number }
const RIGHT: Place = (s) => ({ on: !inLaw(s) ? 'out' : s.side === 'product' ? 'top' : 'bottom', power: s.coefficient })

/** What the second part says about a K of this size. "Top and bottom" means nothing to someone who has just written K = [O₂]. */
function sizeWords(species: readonly ChemSpecies[], k: number, favored: Favored): { nudge: string; wrongNote: string; witness: string; reveal: string } {
  const shape = halves(species)
  const far = `$K = ${lawTex(species)}$ is far ${k > 1 ? 'above' : 'below'} one`
  const backwards = 'You read the size of K the other way round.'
  if (shape === 'both') {
    return {
      nudge: 'Look at your fraction. What must be true of its top and its bottom for K to have this size?',
      wrongNote: 'Compare K with one, and think of the fraction it stands for.',
      witness: `${backwards} Think of which substances stand on top in the fraction.`,
      reveal: `${far}, so the ${k > 1 ? 'top' : 'bottom'} of the fraction is by far the larger number: the ${favored} are favored.`,
    }
  }
  const one = species.filter(inLaw).length === 1
  const gas = one ? 'the gas' : 'the gases'
  const amount = (shape === 'top') === k > 1 ? 'a lot' : 'very little'
  return {
    nudge: `Your K holds ${gas} ${shape === 'top' ? 'alone, with nothing to divide by' : 'on the bottom, with only a one on top'}. When K has this size, is there a lot of ${gas} at equilibrium, or very little?`,
    wrongNote: `Compare K with one. What does its size say about ${gas}, and on which side of the equation ${one ? 'does' : 'do'} ${gas} stand?`,
    witness: `${backwards} Ask whether it means a lot of ${gas} or very little, and on which side of the equation ${gas} ${one ? 'stands' : 'stand'}.`,
    reveal: `${far}, so there is ${amount} of ${gas} at equilibrium. ${one ? 'The gas is' : 'The gases are'} on the side of the ${shape === 'top' ? 'products' : 'reactants'}, so the ${favored} are favored.`,
  }
}

export function expressionDraft(r: ChemReaction, k: number, telling = 0): PartsDraft {
  const written = (place: Place) => r.species.map((s) => {
    const { on, power } = place(s)
    return `${s.formula}=${on === 'out' ? 'o' : `${on[0]}${power}`}`
  }).join(';')
  const pure = r.species.filter((s) => !inLaw(s))
  const gases = r.species.filter(inLaw)
  const powered = gases.filter((s) => s.coefficient > 1)
  const turned = (place: Place): Place => (s) => {
    const { on, power } = place(s)
    return { on: on === 'top' ? 'bottom' : on === 'bottom' ? 'top' : 'out', power }
  }
  const withPure = (which: readonly ChemSpecies[], place: Place = RIGHT): Place => (s) => (which.includes(s) ? { on: s.side === 'product' ? 'top' : 'bottom', power: place === RIGHT ? s.coefficient : 1 } : place(s))
  const without = (which: readonly ChemSpecies[]): Place => (s) => (which.includes(s) ? { ...RIGHT(s), power: 1 } : RIGHT(s))
  const flat = without(powered)

  const flipped = (place: Place): PartTrap => ({ id: 'eq_flipped', answer: written(turned(place)), witness: 'You put the reactants on top and the products on the bottom.' })
  const included = (which: readonly ChemSpecies[], place: Place = RIGHT): PartTrap => ({
    id: 'eq_solid_included',
    answer: written(withPure(which, place)),
    witness: `You gave ${joinList(which.map(show))} a place in the fraction. Look at the letter in parentheses behind ${which.length === 1 ? 'it' : 'them'} in the equation.`,
  })
  const noPower = (which: readonly ChemSpecies[]): PartTrap => ({
    id: 'eq_no_powers',
    answer: written(without(which)),
    witness: which.length === 1 ? `The coefficient of ${show(which[0]!)} did not come into your expression.` : `The coefficients of ${joinList(which.map(show))} did not come into your expression.`,
  })

  const favored: Favored = k > 1 ? 'products' : 'reactants'
  const other: Favored = k > 1 ? 'reactants' : 'products'
  const size = sci(k, 2)
  const says = sizeWords(r.species, k, favored)
  return {
    title: 'The expression for K',
    prompt: `${TELLINGS[telling % TELLINGS.length]!} Write the expression for its equilibrium constant $K$.`,
    display: [equationText(r, { arrow: '⇌' })],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'K expression',
          ask: 'For each substance, choose top, bottom or not in it, and give its exponent.',
          kind: 'fraction',
          answer: written(RIGHT),
          species: r.species.map((s) => ({ id: s.formula, text: `[${show(s)}]` })),
          symbol: 'K',
          nudge: 'One side of the equation goes on top and the other on the bottom. But first ask of each substance: is there a concentration that can change?',
          ruleCard: 'eq-expression',
          reveal: [
            ...(pure.length > 0 ? [`${joinList(pure.map((s) => `${show(s)} is a pure ${word[s.state as 's' | 'l']}`))}, so ${pure.length === 1 ? 'it stays' : 'they stay'} out.`] : []),
            `$K = ${lawTex(r.species)}$`,
          ],
          wrongNote: 'Take the substances one at a time. On which side of the equation does it stand, what is its coefficient, and what does the letter in parentheses say about it?',
        },
        [
          flipped(RIGHT),
          ...(pure.length > 0 ? [included(pure), ...(pure.length > 1 ? pure.map((s) => included([s])) : []), included(pure, flat)] : []),
          ...(powered.length > 0 ? [noPower(powered), ...(powered.length > 1 ? powered.map((s) => noPower([s])) : []), flipped(flat)] : []),
          ...(pure.length > 0 ? [flipped(withPure(pure))] : []),
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'What the size of K says',
          ask: `At one temperature, $K = ${tex(size)}$. Which side of the equation does the equilibrium favor?`,
          kind: 'choice',
          answer: favored,
          choices: [
            { id: 'products', text: 'Products' },
            { id: 'reactants', text: 'Reactants' },
          ],
          layout: 'row',
          nudge: says.nudge,
          ruleCard: 'eq-size',
          reveal: [says.reveal],
          wrongNote: says.wrongNote,
        },
        [{ id: 'eq_size_backwards', answer: other, witness: says.witness }],
      ),
    ],
    params: { reaction: r.id, k, gases: gases.map((s) => concTex(s)).join(''), variant: pure.length === 0 ? 'gases only' : 'with a pure solid or liquid' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft {
  const kind = planOf(seed, { gases: 45, solids: 55 })
  const favors = choose(seed, 1, { products: 50, reactants: 50 })
  const r = rng.pick((kind === 'gases' ? GASES : [...SOLIDS, ...MORE_SOLIDS]).filter((x) => x.extreme))
  const [least, most] = r.extreme!
  // 1.1 to 9.9 times a power of ten between the two limits.
  const digits = rng.int(11, 99) / 10
  const k = favors === 'products' ? digits * 10 ** rng.int(least, most - 1) : digits * 10 ** -rng.int(least + 1, most)
  return expressionDraft(facing(r, favors), Number(k.toPrecision(2)), rng.int(0, TELLINGS.length - 1))
}

export const EXPRESSION: PartsTemplate = {
  id: 'eq.expression',
  title: 'Write the expression for K',
  description: 'Say which concentrations stand in the equilibrium constant, where they go and with which exponents, and read the size of K.',
  draw,
}
