/**
 * Rule cards for honors geometry Unit 2. Examples use a square, JK and LM, x = 4, and angle 8
 * measuring 17: none of those is an answer a Unit 2 template generates. The wording never uses a
 * reason's button label or a choice a template can mark correct ("It is true.", "Given", "There is
 * no valid conclusion.", and the rest of that list). The exception is the three names to learn,
 * converse, inverse and contrapositive: the card a student can open while naming a sentence uses all
 * three or none, in its title, its body and its example alike (RELATED_FORMS, checked by
 * `ruleCardLeaks`), so it teaches the words without picking one. The contrapositive's own card is for
 * the part that already asks for the contrapositive by name.
 */
import type { GeometryAnswer, RuleCard } from '@/content/types'
import { singlesOut } from '@/content/vocabulary'
import { containsAnswer, type GeoMistakeId } from './grade'

export const UNIT2_RULE_IDS = {
  related: 'geo2-related',
  contra: 'geo2-contra',
  biconditional: 'geo2-biconditional',
  counterexample: 'geo2-counterexample',
  detachment: 'geo2-detachment',
  syllogism: 'geo2-syllogism',
  fallacy: 'geo2-fallacy',
  equality: 'geo2-equality',
  congruence: 'geo2-congruence',
  definitions: 'geo2-definitions',
  postulates: 'geo2-postulates',
  theorems: 'geo2-theorems',
} as const

export const UNIT2_RULE_FOR: Partial<Record<GeoMistakeId, string>> = {
  geo_converse_inverse_swapped: UNIT2_RULE_IDS.related,
  geo_false_converse: UNIT2_RULE_IDS.related,
  // Also made while naming a sentence, where the contrapositive's own card would name the answer.
  geo_contrapositive_half: UNIT2_RULE_IDS.related,
  geo_contrapositive_unswitched: UNIT2_RULE_IDS.related,
  geo_counterexample_hypothesis: UNIT2_RULE_IDS.counterexample,
  geo_affirm_conclusion: UNIT2_RULE_IDS.fallacy,
  geo_deny_hypothesis: UNIT2_RULE_IDS.fallacy,
  geo_syllogism_order: UNIT2_RULE_IDS.syllogism,
  geo_missed_detachment: UNIT2_RULE_IDS.detachment,
  geo_midpoint_for_addition: UNIT2_RULE_IDS.postulates,
  geo_equality_for_postulate: UNIT2_RULE_IDS.postulates,
  geo_vertical_for_linear: UNIT2_RULE_IDS.postulates,
  geo_addition_for_midpoint: UNIT2_RULE_IDS.definitions,
  geo_congruent_for_midpoint: UNIT2_RULE_IDS.definitions,
  geo_substitution_for_transitive: UNIT2_RULE_IDS.equality,
  geo_reflexive_for_symmetric: UNIT2_RULE_IDS.equality,
  geo_linear_for_vertical: UNIT2_RULE_IDS.theorems,
}

/** The names of the three related conditionals, as the choices write them. */
export const RELATED_FORMS = ['the converse', 'the inverse', 'the contrapositive'] as const

export const isRelatedForm = (display: string): boolean => (RELATED_FORMS as readonly string[]).includes(display)

/**
 * Does a Unit 2 rule card give this answer away? A related conditional's name is vocabulary the card teaches, so the
 * card may use it beside the other two but may not single it out: not in its title, not in its body, not in its
 * example, whatever the rest of the card says. Any other answer may not be on the card at all.
 */
export function ruleCardLeaks(card: Omit<RuleCard, 'id'>, display: string): boolean {
  const parts = [card.title, card.body, card.example ?? '']
  if (!isRelatedForm(display)) return containsAnswer(parts.join('\n'), display)
  const name = (form: string) => form.replace(/^the /, '')
  return parts.some((part) => singlesOut(part, name(display), RELATED_FORMS.map(name)))
}

/** The cards the hint can show while this part is open: its own, the problem's others, and the card of each slip. */
export function cardsBefore(answer: GeometryAnswer, stage: GeometryAnswer['stages'][number], cards: readonly RuleCard[]): RuleCard[] {
  const ids = new Set([stage.ruleCard, ...answer.ruleCards, ...stage.traps.map((trap) => UNIT2_RULE_FOR[trap.id as GeoMistakeId])])
  return cards.filter((card) => ids.has(card.id))
}

export const LOGIC_RULES: RuleCard[] = [
  {
    id: UNIT2_RULE_IDS.related,
    title: 'Converse, inverse, contrapositive',
    body: 'An if-then (a conditional) has three related sentences. The converse swaps the two parts and negates neither. The inverse keeps the order and negates both. The contrapositive does both: it swaps the parts and negates them. The converse and the inverse are true or false together, and both can fail while the conditional holds.',
    example: 'If a figure is a square, then it is a rectangle. Converse: if it is a rectangle, then it is a square ✗ (a non-square rectangle). Inverse: if it is not a square, then it is not a rectangle ✗ (the same figure). Contrapositive: if it is not a rectangle, then it is not a square, which holds.',
  },
  {
    id: UNIT2_RULE_IDS.contra,
    title: 'Contrapositive: negate both parts and swap them',
    body: 'The contrapositive negates both parts and also swaps their order. It is true exactly when the conditional is true. Swapping without negating gives the converse, negating without swapping gives the inverse, and negating only one part gives neither of them.',
    example: 'If a figure is a square, then it is a rectangle. Contrapositive: if a figure is not a rectangle, then it is not a square.',
  },
  {
    id: UNIT2_RULE_IDS.biconditional,
    title: 'Both directions have to hold',
    body: 'A sentence with "if and only if" holds exactly when the if-then and the swapped if-then are both true. One direction is not enough. "A figure is a square if and only if it is a rectangle" fails because a rectangle need not be a square.',
    example: 'Square if and only if rectangle ✗ → both directions have to hold, and the swapped one fails',
  },
  {
    id: UNIT2_RULE_IDS.counterexample,
    title: 'A counterexample fits the opening',
    body: 'A counterexample makes the opening true and the ending false. A situation that misses the opening does not test the sentence. For a swapped sentence, the opening is the original ending. A sentence with "if and only if" has no single opening: it fails when either part is true and the other is false.',
    example: 'If a figure is a square, then it is a rectangle. A triangle misses the opening. A non-square rectangle knocks down the swapped sentence.',
  },
  {
    id: UNIT2_RULE_IDS.fallacy,
    title: 'Two classic bad moves',
    body: 'From an if-then, the ending being true does not give you the opening, and the opening being false does not cross off the ending. A rectangle has four sides without being a square, and a shape that is not a square can still have four sides.',
    example: 'If it is a square, then it has four sides. It has four sides ✗ → you may not decide it is a square',
  },
  {
    id: UNIT2_RULE_IDS.syllogism,
    title: 'Law of Syllogism: chain through the middle',
    body: 'If the first sentence ends where the second begins, the opening of the first leads to the ending of the second. Reversing that chain, or joining two sentences that only share an ending, does not give a conclusion.',
    example: 'Square leads to rectangle, and rectangle leads to four sides. So four sides lead to a square ✗ → a square leads to four sides',
  },
  {
    id: UNIT2_RULE_IDS.detachment,
    title: 'Law of Detachment: the opening was handed to you',
    body: 'When an if-then is on the table and you are also told that its opening happened, the ending follows. Saying that nothing follows leaves out a conclusion you were allowed to draw.',
    example: 'If it is a square, then it has four sides. It is a square. Nothing follows ✗ → it has four sides',
  },
]

export const PROOF_RULES: RuleCard[] = [
  {
    id: UNIT2_RULE_IDS.equality,
    title: 'Equality moves',
    body: 'Swapping the two sides of an equality is not the same as saying a quantity equals itself: JK = LM can be rewritten with the sides the other way. Chaining two equalities that share a middle quantity is its own move: if JK = LM and LM = 17, then JK = 17 because both equal the middle. When you are asked to name the move for a single chain like that, name the chaining property. Inside a longer proof, many books call that same step substitution, and either name is accepted there.',
    example: 'JK = LM, so JK = JK ✗ → LM = JK',
  },
  {
    id: UNIT2_RULE_IDS.congruence,
    title: 'Congruence moves',
    body: 'Congruence swaps and chains the same way equality does. Writing an angle congruent to itself is not the same as reversing a congruence you already had. A chain of two congruences uses the middle angle twice.',
    example: 'Angle JKL is congruent to angle 8, so angle 8 is congruent to itself ✗ → angle 8 is congruent to angle JKL',
  },
  {
    id: UNIT2_RULE_IDS.definitions,
    title: 'Definitions say what the word means',
    body: 'A midpoint is the point that divides a segment into two congruent segments, so the two pieces also have the same length. Until a line says the pieces are congruent, the midpoint itself is the reason they are equal. Congruent segments are segments with equal lengths: that meaning turns a congruence already written in the proof into equal lengths, or equal lengths into a congruence. A right angle measures 90 degrees, and perpendicular lines meet to form right angles. M the midpoint of JK means JM and MK match, not merely that they add to JK.',
    example: 'M is the midpoint of JK. Next line: JM = MK because congruent segments have equal lengths ✗ → JM = MK because M is the midpoint of JK',
  },
  {
    id: UNIT2_RULE_IDS.postulates,
    title: 'Postulates about pieces',
    body: 'If a point lies between the endpoints of a segment, the two pieces add to the whole segment. If a ray lies inside an angle, the two pieces add to the whole angle. Two angles that sit side by side and make a straight line add to 180. Those facts come from the figure. They are not the move that adds the same number to both sides of an equation, and the pieces are not automatically the same length.',
    example: 'K is between J and L, so JK = KL ✗ → JK + KL = JL',
  },
  {
    id: UNIT2_RULE_IDS.theorems,
    title: 'Theorems you may quote',
    body: 'Opposite angles made by two crossing lines match each other. Two angles that are supplements of the same angle match each other, and the same idea works for complements. Every right angle matches every other right angle. Opposite angles are not the pair that makes a straight line.',
    example: 'Angle 8 and the angle across the crossing are called a straight pair ✗ → those opposite angles match',
  },
]
