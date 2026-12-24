/**
 * Rule cards for the later two-column proofs: geoQuadProofs (honors geometry Unit 5) and geoSimilarProofs (Unit 6).
 * Letters only, and only J, K, L and X, which no problem uses. A named mistake that another unit already owns opens
 * that unit's card here too, so each module lists those cards as well.
 */
import type { RuleCard } from '@/content/types'
import type { GeoMistakeId } from './grade'
import { PROOF_RULES, UNIT2_RULE_IDS } from './unit2Rules'
import { TRIANGLE_PROOF_RULES, UNIT4_RULE_IDS } from './unit4Rules'
import { PARALLELOGRAM_RULES, UNIT5_RULE_IDS } from './unit5Rules'
import { SIMILAR_RULES } from './unit6Rules'

export const LATER_RULE_IDS = {
  overlap: 'geo5p-overlap',
  twoPairs: 'geo5p-two-pairs',
  converse: 'geo5p-converse',
  factsTests: 'geo5p-facts-tests',
  special: 'geo5p-special',
  perp: 'geo5p-perpendicular',
  similar: 'geo6p-similar',
  product: 'geo6p-product',
  /** Unit 4's ids: a mistake first named there opens these cards in every unit. */
  shared: UNIT4_RULE_IDS.shared,
  base: UNIT4_RULE_IDS.base,
  methods: UNIT4_RULE_IDS.methods,
  statement: UNIT4_RULE_IDS.correspondence,
  cpctc: UNIT4_RULE_IDS.cpctc,
  defs: UNIT4_RULE_IDS.defs,
} as const

export const LATER_PROOF_RULE_FOR: Partial<Record<GeoMistakeId, string>> = {
  geo_pf_theorem_for_converse: LATER_RULE_IDS.converse,
  geo_pf_converse_for_theorem: LATER_RULE_IDS.converse,
  geo_pf_property_for_test: LATER_RULE_IDS.factsTests,
  geo_pf_test_for_property: LATER_RULE_IDS.factsTests,
  geo_pf_congruent_for_similar: LATER_RULE_IDS.similar,
  geo_pf_similar_too_soon: LATER_RULE_IDS.similar,
  geo_pf_cross_skipped: LATER_RULE_IDS.product,
}

function borrowed(cards: readonly RuleCard[], id: string): RuleCard {
  const card = cards.find((item) => item.id === id)
  if (!card) throw new Error(`no rule card ${id}`)
  return card
}

const CONVERSE: RuleCard = {
  id: LATER_RULE_IDS.converse,
  title: 'A theorem and its converse',
  body: 'A theorem and its converse run in opposite directions. If you know that two lines are parallel, you get congruent angles. If you know that the angles are congruent, you get parallel lines. The same goes for an isosceles triangle: two congruent sides give two congruent angles, and the converse goes back from the angles to the sides. Ask what you already know, and pick the one that starts there.',
  example: 'lines known → angles; angles known → lines',
}

const SHARED: RuleCard = {
  id: LATER_RULE_IDS.shared,
  title: 'Parts you get without being told',
  body: 'A side or an angle that lies in both triangles is congruent to itself, and that still needs its own row. Two lines that cross make vertical angles, and vertical angles are congruent.',
  example: '△JKX and △LKX both use side KX → KX goes with KX',
}

export const QUAD_PROOF_RULES: RuleCard[] = [
  {
    id: LATER_RULE_IDS.overlap,
    title: 'Overlapping triangles',
    body: 'When two triangles lie on top of each other, name the two you need first. It helps to sketch them side by side. Then look for the side or the angle that lies in both. That part is congruent to itself, and it gets its own row.',
    example: 'two triangles on one picture → two sketches, with the common part in each',
  },
  {
    id: LATER_RULE_IDS.twoPairs,
    title: 'Two pairs of triangles',
    body: 'Sometimes the parts you want are not in triangles you can prove congruent yet. Prove an easier pair first and take one matching part from it. That part is what the second pair was missing.',
    example: 'easier pair congruent → one new part → the pair you want',
  },
  CONVERSE,
  {
    id: LATER_RULE_IDS.factsTests,
    title: 'Facts about a parallelogram, and tests for one',
    body: 'Facts start from a parallelogram: its opposite sides are congruent, its opposite angles are congruent, and its diagonals cut each other in half. Tests end with a parallelogram: they are how you show that a figure is one. The definition, with both pairs of opposite sides parallel, works in both directions.',
    example: 'you have a parallelogram → a fact; you want a parallelogram → a test',
  },
  {
    id: LATER_RULE_IDS.special,
    title: 'Rectangles and rhombuses',
    body: 'A rectangle and a rhombus are both parallelograms, so every fact about parallelograms is available. Each one also has its own definition: a rectangle has four right angles, and a rhombus has four congruent sides.',
    example: 'rhombus → four congruent sides, and everything a parallelogram has',
  },
  {
    id: LATER_RULE_IDS.perp,
    title: 'Perpendicular lines and the angles beside each other',
    body: 'Perpendicular lines meet in four right angles, so two angles next to each other are congruent. It also works backward: when two lines cross and two angles next to each other are congruent, each one is half of a straight angle, so the lines are perpendicular.',
    example: 'two neighbors that share a straight line and match → right angles',
  },
  SHARED,
  borrowed(TRIANGLE_PROOF_RULES, LATER_RULE_IDS.methods),
  borrowed(TRIANGLE_PROOF_RULES, LATER_RULE_IDS.statement),
  borrowed(TRIANGLE_PROOF_RULES, LATER_RULE_IDS.cpctc),
  borrowed(TRIANGLE_PROOF_RULES, LATER_RULE_IDS.defs),
  {
    id: LATER_RULE_IDS.base,
    title: 'Base angles of an isosceles triangle',
    body: 'If two sides of a triangle are congruent, the angles across from those sides are congruent. They are the base angles. The angle between the two congruent sides is the vertex angle, and it is not one of the pair.',
    example: 'side JK matches side JL → look across from each one, at L and at K',
  },
  borrowed(PARALLELOGRAM_RULES, UNIT5_RULE_IDS.pgramAngles),
  borrowed(PARALLELOGRAM_RULES, UNIT5_RULE_IDS.pgramDiagonals),
  borrowed(PROOF_RULES, UNIT2_RULE_IDS.definitions),
  borrowed(PROOF_RULES, UNIT2_RULE_IDS.theorems),
]

export const SIMILAR_PROOF_RULES: RuleCard[] = [
  {
    id: LATER_RULE_IDS.similar,
    title: 'Similar triangles in a proof',
    body: 'Two pairs of congruent angles are enough to prove two triangles similar. So are two pairs of sides in proportion with a congruent angle between them. After that row, and not before it, you may use what similar triangles give you: congruent angles and proportional sides. Similar triangles have the same shape. They do not have to be the same size, so their sides do not have to be congruent.',
    example: 'first show that the triangles are similar → then use their matching angles and sides',
  },
  {
    id: LATER_RULE_IDS.product,
    title: 'From a proportion to a product',
    body: 'Two equal ratios turn into two equal products when you multiply across. That is one more step, so it gets one more row. To choose the ratios, look at the product you want: the two lengths in it sit across from each other in the proportion, one on top and one on the bottom.',
    example: 'JK/JX = JL/KL → JK · KL = JX · JL',
  },
  CONVERSE,
  SHARED,
  borrowed(SIMILAR_RULES, LATER_RULE_IDS.statement),
  borrowed(TRIANGLE_PROOF_RULES, LATER_RULE_IDS.defs),
  borrowed(PROOF_RULES, UNIT2_RULE_IDS.theorems),
]
