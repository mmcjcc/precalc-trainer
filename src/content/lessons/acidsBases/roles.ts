/** ab.roles: in HA + B ⇌ A⁻ + HB⁺, which species is the acid, what it turns into, and which one is the base. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { acidOf, ACIDS, baseOf, BASES, FACTS, particleOf, show, type Particle } from './species'

export interface Exchange {
  /** The proton giver and the proton taker, both on the left. */
  acid: string
  base: string
}

/** How the equation is written and the buttons are ordered. */
export interface Layout {
  baseFirst: boolean
  /** The product that the base turned into comes first. */
  productsTurned: boolean
  /** The four buttons, as places in [acid, base, conjugate base, conjugate acid]. */
  order: readonly number[]
  /** Which of the sentences above the equation. */
  story: number
}
const PLAIN: Layout = { baseFirst: false, productsTurned: false, order: [0, 1, 2, 3], story: 0 }

function sentence(acid: Particle, base: Particle, { baseFirst, story }: Layout): string {
  const water = [acid, base].find((p) => p.formula === 'H2O')
  if (water) {
    const other = FACTS[(water === acid ? base : acid).formula]!.called
    return [`In water, ${other} can take part in this reaction:`, `A beaker holds ${other} in water. This reaction runs in both directions:`, `Some protons change places when ${other} and water meet:`][story % 3]!
  }
  const [one, two] = (baseFirst ? [base, acid] : [acid, base]).map((p) => FACTS[p.formula]!.called)
  return [`One solution holds both ${one} and ${two}. A proton can move between them:`, `A chemist mixes two solutions. One holds ${one}, and the other holds ${two}. This reaction runs in both directions:`, `When ${one} and ${two} meet in water, a proton changes places:`][story % 3]!
}

export function rolesDraft(x: Exchange, layout: Partial<Layout> = {}): PartsDraft {
  const how = { ...PLAIN, ...layout }
  const [acid, base] = [particleOf(x.acid), particleOf(x.base)]
  const [left, right] = [baseOf(acid), acidOf(base)]
  const [HA, B, A, HB] = [acid, base, left, right].map((p) => show(p.formula)) as [string, string, string, string]
  const choices = how.order.map((i): PartChoice => ({ id: [acid, base, left, right][i]!.formula, text: [HA, B, A, HB][i]! }))
  const sides = [how.baseFirst ? [B, HA] : [HA, B], how.productsTurned ? [HB, A] : [A, HB]].map((s) => s.join(' + '))
  const same = { kind: 'choice' as const, choices, layout: 'grid' as const, printed: 'the choices are the four species of the printed equation' }
  return {
    title: 'Who gives the proton?',
    prompt: sentence(acid, base, how),
    display: [sides.join(' ⇌ ')],
    parts: [
      makePart(
        {
          ...same,
          id: 'a',
          label: 'The acid',
          ask: 'Which species on the left is the Brønsted-Lowry acid?',
          answer: acid.formula,
          nudge: 'Watch the H atoms and the charges as you go across the arrow. Which of the two on the left ends up with one H less?',
          ruleCard: 'ab-proton',
          // It names neither what the acid turns into nor the other reactant: those are the next questions.
          reveal: [`Follow ${HA} across the arrow: afterwards it has one H less. It gave a proton away, so it is the acid.`],
          wrongNote: 'Stay on the left of the arrow, and look for the species that has one H more there than its partner has on the right.',
        },
        [
          { id: 'ab_roles_swapped', answer: base.formula, witness: 'You chose the one that takes the proton. Follow it across the arrow: afterwards it has one H more.' },
          { id: 'ab_reverse_reaction', answer: right.formula, witness: `${HB} is an acid only for the reaction that runs back, from right to left. The question asks about the left side.` },
        ],
      ),
      makePart(
        {
          ...same,
          id: 'b',
          label: 'Its conjugate base',
          ask: 'Which species is the conjugate base of that acid?',
          answer: left.formula,
          nudge: 'The acid does not vanish when it gives its proton away. What is left of it?',
          ruleCard: 'ab-pairs',
          reveal: [`${HA} − H⁺ → ${A}, so the conjugate base is what is left of ${HA}: ${A}.`],
          wrongNote: 'Hold the acid next to each product. Its partner is the same species with one H less and a charge that is lower by one.',
        },
        [
          { id: 'ab_pair_across', answer: right.formula, witness: `${HB} is a product, but it is not made from ${HA}. It is what the other reactant turned into.` },
          { id: 'ab_pair_same_side', answer: base.formula, witness: `That one stands on the same side as ${HA} and reacts with it. The two halves of a conjugate pair stand on opposite sides of the arrow.` },
        ],
      ),
      makePart(
        {
          ...same,
          id: 'c',
          label: 'The base',
          ask: 'Which species on the left is the Brønsted-Lowry base?',
          answer: base.formula,
          nudge: 'The proton that the acid gives away has to go somewhere. Who picks it up?',
          ruleCard: 'ab-pairs',
          reveal: [`${B} + H⁺ → ${HB}, so ${B} takes the proton and is the base.`],
          wrongNote: 'Stay on the left of the arrow. The base there is the species that has one H more after the reaction.',
        },
        [
          { id: 'ab_roles_swapped', answer: acid.formula, witness: 'You chose the one that gives the proton away. Follow it across the arrow: afterwards it has one H less.' },
          { id: 'ab_reverse_reaction', answer: left.formula, witness: `${A} is a base only for the reaction that runs back, from right to left. The question asks about the left side.` },
        ],
      ),
    ],
    params: { acid: x.acid, base: x.base, variant: x.acid === 'H2O' ? 'water gives' : x.base === 'H2O' ? 'water takes' : 'others' },
  }
}

/** How much more tightly the base holds the proton than the acid did: far below zero, next to nothing reacts. */
const pull = (x: Exchange): number => FACTS[x.base]!.holds! - FACTS[baseOf(particleOf(x.acid)).formula]!.holds!

/** Left out: the strong acids, because their reaction does not run back, so ⇌ would be wrong. */
const GIVERS = ACIDS.filter((f) => f !== 'H2SO4' && f !== 'H3O^+' && f !== 'H2O')
const TAKERS = BASES.filter((f) => f !== 'H2O')

/**
 * Families that do more than pass a proton on when they meet: one oxidizes the other. Bleach and ammonia give off a poisonous
 * gas, and hypochlorite or nitrous acid destroys a sulfide or a sulfite, so no problem mixes them.
 */
const REACT_OTHERWISE: readonly (readonly [string, string])[] = [
  ...['N', 'S', 'SO3', 'NO2', 'CN'].map((f) => ['ClO', f] as const),
  ['NO2', 'S'],
  ['NO2', 'SO3'],
  ['S', 'SO3'],
]
const onlyProtons = (x: Exchange): boolean => {
  const met = [x.acid, x.base].map((f) => particleOf(f).family)
  return !REACT_OTHERWISE.some((pair) => pair.every((f) => met.includes(f)))
}

/** Every exchange a problem may show. The two never come from one family, or a species would stand on both sides. */
export const EXCHANGES: Record<'water gives' | 'water takes' | 'others', readonly Exchange[]> = {
  // A base that lets go of its proton this easily takes none from water that anybody would notice.
  'water gives': TAKERS.filter((base) => particleOf(base).family !== 'O' && FACTS[base]!.holds! > 3).map((base) => ({ acid: 'H2O', base })),
  'water takes': GIVERS.map((acid) => ({ acid, base: 'H2O' })),
  others: GIVERS.flatMap((acid) => TAKERS.map((base) => ({ acid, base }))).filter((x) => particleOf(x.acid).family !== particleOf(x.base).family && pull(x) >= -2 && pull(x) <= 9 && onlyProtons(x)),
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { 'water gives': 25, 'water takes': 25, others: 50 })
  return rolesDraft(rng.pick(EXCHANGES[variant]), { baseFirst: rng.chance(0.5), productsTurned: rng.chance(0.5), order: rng.shuffle([0, 1, 2, 3]), story: rng.int(0, 2) })
}

export const ROLES: PartsTemplate = {
  id: 'ab.roles',
  title: 'Who gives and who takes',
  description: 'Find the acid, its conjugate base and the base in an equation where a proton moves.',
  draw,
}
