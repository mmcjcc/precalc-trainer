/**
 * The conditional bank for honors geometry Unit 2.
 * Each entry stores the hypothesis, the conclusion, both negations in full English, the truth value of
 * each related statement, and a counterexample for every false one. The audit at the bottom is the
 * check the tests call: the contrapositive matches the conditional, the inverse matches the converse,
 * and a counterexample makes that form's hypothesis true and its conclusion false.
 */
import type { GeoFigureSpec } from '@/shared/types'

export const LOGIC_FORMS = ['conditional', 'converse', 'inverse', 'contrapositive'] as const
export type LogicForm = (typeof LOGIC_FORMS)[number]

export interface Situation {
  id: string
  text: string
  /** Does the original hypothesis hold in this situation? */
  p: boolean
  /** Does the original conclusion hold in this situation? */
  q: boolean
}

export type LogicScene =
  | 'vertical'
  | 'linear'
  | 'adjacent'
  | 'midpoint'
  | 'ray'
  | 'collinear'
  | 'angles'
  | 'twoAngles'
  | 'lines'
  | 'segments'
  | 'number'
  | 'world'
  | 'life'

export interface BankEntry {
  id: string
  title: string
  /** Hypothesis, written so it can follow "If". */
  p: string
  /** Conclusion, written so it can follow "then". */
  q: string
  /** Negation of the hypothesis, in full English, ready to follow "If". */
  notP: string
  /** Negation of the conclusion, in full English, ready to follow "then". */
  notQ: string
  conditional: boolean
  converse: boolean
  inverse: boolean
  contrapositive: boolean
  /** One counterexample for each false form. Absent when that form is true. */
  counterexamples: Partial<Record<LogicForm, Situation>>
  /** Other honest situations: examples that fit, and decoys that miss a hypothesis. */
  situations: Situation[]
  scene: LogicScene
  /** The point letters its sentences and its figure use, when it names points. A problem draws new ones. */
  letters?: string
}

export interface LawChain {
  id: string
  p: string
  q: string
  r: string
  notP: string
  notQ: string
  notR: string
  /**
   * Another true opening with the same ending q ("If alt, then q"). Two if-thens that share an ending
   * prove nothing, and "If p, then alt" is plainly false, so the tempting conclusion is not secretly true.
   */
  alt: string
  /** The facts as a premise states them ("Angle 1 and angle 2 are vertical angles"), when not p, q, r themselves. */
  facts?: { p: string; q: string; r: string; notP: string; notQ: string }
  /** The point letters its sentences use. A chain has no scene: a drawing would agree with the second premise, contradict it, or settle the question. */
  letters?: string
}

function sit(id: string, text: string, p: boolean, q: boolean): Situation {
  return { id, text, p, q }
}

function ce(id: string, text: string, p: boolean, q: boolean): Situation {
  return sit(id, text, p, q)
}

export const STATEMENT_BANK: readonly BankEntry[] = [
  {
    id: 'vertical-congruent',
    title: 'Vertical angles are congruent',
    p: 'two angles are vertical angles',
    q: 'the two angles are congruent',
    notP: 'two angles are not vertical angles',
    notQ: 'the two angles are not congruent',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('vert-ft', 'Angle 1 and angle 2 both measure 40 degrees, and they sit next to each other instead of opposite each other.', false, true),
      inverse: ce('vert-ft', 'Angle 1 and angle 2 both measure 40 degrees, and they sit next to each other instead of opposite each other.', false, true),
    },
    situations: [
      sit('vert-tt', 'Angle 1 and angle 3 are opposite angles where two lines cross, and both measure 40 degrees.', true, true),
      sit('vert-ff', 'Angle 1 measures 30 degrees and angle 2 measures 50 degrees, and the angles are not opposite each other.', false, false),
    ],
    scene: 'vertical',
  },
  {
    id: 'linear-supplementary',
    title: 'A linear pair is supplementary',
    p: 'two angles form a linear pair',
    q: 'the two angles are supplementary',
    notP: 'two angles do not form a linear pair',
    notQ: 'the two angles are not supplementary',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('lin-ft', 'Angle 1 measures 40 degrees and angle 2 measures 140 degrees, and the angles are not adjacent.', false, true),
      inverse: ce('lin-ft', 'Angle 1 measures 40 degrees and angle 2 measures 140 degrees, and the angles are not adjacent.', false, true),
    },
    situations: [
      sit('lin-tt', 'Angle 1 and angle 2 are adjacent and form a straight line, so one measures 40 degrees and the other measures 140 degrees.', true, true),
      sit('lin-ff', 'Angle 1 measures 40 degrees and angle 2 measures 50 degrees, and the angles are not adjacent.', false, false),
    ],
    scene: 'linear',
  },
  {
    id: 'right-angles-congruent',
    title: 'Right angles are congruent',
    p: 'two angles are right angles',
    q: 'the two angles are congruent',
    notP: 'the two angles are not both right angles',
    notQ: 'the two angles are not congruent',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('right-ft', 'Angle 1 and angle 2 both measure 45 degrees.', false, true),
      inverse: ce('right-ft', 'Angle 1 and angle 2 both measure 45 degrees.', false, true),
    },
    situations: [
      sit('right-tt', 'Angle 1 and angle 2 both measure 90 degrees.', true, true),
      sit('right-ff', 'Angle 1 measures 30 degrees and angle 2 measures 60 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'midpoint-equal-parts',
    title: 'A midpoint makes equal parts',
    p: 'M is the midpoint of AB',
    q: 'AM equals MB',
    notP: 'M is not the midpoint of AB',
    notQ: 'AM does not equal MB',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('mid-ft', 'AM equals MB, and M is not on line AB.', false, true),
      inverse: ce('mid-ft', 'AM equals MB, and M is not on line AB.', false, true),
    },
    situations: [
      sit('mid-tt', 'M is the midpoint of AB, so AM and MB are the same length.', true, true),
      sit('mid-ff', 'M is not on line AB, and AM is longer than MB.', false, false),
    ],
    scene: 'midpoint',
    letters: 'AB',
  },
  {
    id: 'segment-between',
    title: 'Betweenness and segment addition',
    p: 'B is between A and C',
    q: 'AB + BC equals AC',
    notP: 'B is not between A and C',
    notQ: 'AB + BC does not equal AC',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('bet-tt', 'A, B, and C are on one line with B between A and C, and the two pieces add to the whole.', true, true),
      sit('bet-ff', 'A, B, and C are the vertices of a triangle, so B is not between A and C and the pieces do not add to AC.', false, false),
    ],
    scene: 'collinear',
    letters: 'ABC',
  },
  {
    id: 'complementary-sum',
    title: 'Complementary angles add to 90',
    p: 'two angles are complementary',
    q: 'the measures of the two angles add to 90 degrees',
    notP: 'two angles are not complementary',
    notQ: 'the measures of the two angles do not add to 90 degrees',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('comp-tt', 'Angle 1 measures 30 degrees and angle 2 measures 60 degrees.', true, true),
      sit('comp-ff', 'Angle 1 measures 30 degrees and angle 2 measures 40 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'supplementary-sum',
    title: 'Supplementary angles add to 180',
    p: 'two angles are supplementary',
    q: 'the measures of the two angles add to 180 degrees',
    notP: 'two angles are not supplementary',
    notQ: 'the measures of the two angles do not add to 180 degrees',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('supp-tt', 'Angle 1 measures 40 degrees and angle 2 measures 140 degrees.', true, true),
      sit('supp-ff', 'Angle 1 measures 40 degrees and angle 2 measures 50 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'right-measure',
    title: 'A right angle measures 90',
    p: 'an angle is a right angle',
    q: 'the angle measures 90 degrees',
    notP: 'an angle is not a right angle',
    notQ: 'the angle does not measure 90 degrees',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('rm-tt', 'Angle 1 is a right angle, so it measures 90 degrees.', true, true),
      sit('rm-ff', 'Angle 1 measures 40 degrees.', false, false),
    ],
    scene: 'angles',
  },
  {
    id: 'perpendicular-right',
    title: 'Perpendicular lines form a right angle',
    p: 'two lines are perpendicular',
    q: 'the two lines intersect to form a right angle',
    notP: 'two lines are not perpendicular',
    notQ: 'the two lines do not intersect to form a right angle',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('perp-tt', 'Line AB is perpendicular to line CD, and they meet in a right angle.', true, true),
      sit('perp-ff', 'Line AB and line CD meet in a 40 degree angle.', false, false),
    ],
    scene: 'lines',
    letters: 'ABCDE',
  },
  {
    id: 'congruent-angles',
    title: 'Congruent angles have the same measure',
    p: 'two angles are congruent',
    q: 'the two angles have the same measure',
    notP: 'two angles are not congruent',
    notQ: 'the two angles do not have the same measure',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('ca-tt', 'Angle 1 and angle 2 are congruent, and both measure 40 degrees.', true, true),
      sit('ca-ff', 'Angle 1 measures 30 degrees and angle 2 measures 50 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'congruent-segments',
    title: 'Congruent segments have the same length',
    p: 'two segments are congruent',
    q: 'the two segments have the same length',
    notP: 'two segments are not congruent',
    notQ: 'the two segments do not have the same length',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('cs-tt', 'Segment AB is congruent to segment CD, and both are 5 units long.', true, true),
      sit('cs-ff', 'Segment AB is 5 units long and segment CD is 8 units long.', false, false),
    ],
    scene: 'segments',
    letters: 'ABCD',
  },
  {
    id: 'acute-not-obtuse',
    title: 'An acute angle is not obtuse',
    p: 'an angle is acute',
    q: 'the angle is not obtuse',
    notP: 'an angle is not acute',
    notQ: 'the angle is obtuse',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('acute-ft', 'Angle 1 measures 90 degrees.', false, true),
      inverse: ce('acute-ft', 'Angle 1 measures 90 degrees.', false, true),
    },
    situations: [
      sit('acute-tt', 'Angle 1 measures 40 degrees.', true, true),
      sit('acute-ff', 'Angle 1 measures 120 degrees.', false, false),
    ],
    scene: 'angles',
  },
  {
    id: 'complementary-acute',
    title: 'Complementary angles are acute',
    p: 'two angles are complementary',
    q: 'the two angles are both acute',
    notP: 'two angles are not complementary',
    notQ: 'the two angles are not both acute',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('ca2-ft', 'Angle 1 measures 30 degrees and angle 2 measures 40 degrees.', false, true),
      inverse: ce('ca2-ft', 'Angle 1 measures 30 degrees and angle 2 measures 40 degrees.', false, true),
    },
    situations: [
      sit('ca2-tt', 'Angle 1 measures 30 degrees and angle 2 measures 60 degrees.', true, true),
      sit('ca2-ff', 'Angle 1 measures 100 degrees and angle 2 measures 80 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'collinear-between',
    title: 'Three collinear points have one between the others',
    p: 'A, B, and C are three distinct collinear points',
    q: 'one of the three points is between the other two',
    notP: 'A, B, and C are not three distinct collinear points',
    notQ: 'none of the three points is between the other two',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('col-tt', 'A, B, and C lie on one line, with B between A and C.', true, true),
      sit('col-ff', 'A, B, and C are the three vertices of a triangle.', false, false),
    ],
    scene: 'collinear',
    letters: 'ABC',
  },
  {
    id: 'bisector-congruent',
    title: 'An angle bisector makes congruent angles',
    p: 'ray BD bisects angle ABC',
    // "Divides" puts BD inside the angle. "Angle ABD is congruent to angle DBC" alone has a false
    // converse: BD can point straight out of the angle and still make two congruent angles.
    q: 'ray BD divides angle ABC into two congruent angles',
    notP: 'ray BD does not bisect angle ABC',
    notQ: 'ray BD does not divide angle ABC into two congruent angles',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('bis-tt', 'Ray BD bisects angle ABC, and the two pieces measure 20 degrees each.', true, true),
      sit('bis-ff', 'Ray BD splits angle ABC into a 20 degree angle and a 30 degree angle.', false, false),
    ],
    scene: 'ray',
    letters: 'ABCD',
  },
  {
    id: 'linear-adjacent',
    title: 'A linear pair is adjacent',
    p: 'two angles form a linear pair',
    q: 'the two angles are adjacent',
    notP: 'two angles do not form a linear pair',
    notQ: 'the two angles are not adjacent',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('adj-ft', 'Angle ABD and angle DBC share ray BD and together make a 70 degree angle, not a straight line.', false, true),
      inverse: ce('adj-ft', 'Angle ABD and angle DBC share ray BD and together make a 70 degree angle, not a straight line.', false, true),
    },
    situations: [
      sit('adj-tt', 'Angle 1 and angle 2 are next to each other and form a straight line.', true, true),
      sit('adj-ff', 'Angle 1 and angle 2 are opposite angles formed by two crossing lines.', false, false),
    ],
    scene: 'adjacent',
    letters: 'ABCD',
  },
  {
    id: 'saturday-school',
    title: 'Saturday means no school',
    p: 'it is Saturday',
    q: 'there is no school',
    notP: 'it is not Saturday',
    notQ: 'there is school',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('sat-ft', 'It is Sunday, and there is no school.', false, true),
      inverse: ce('sat-ft', 'It is Sunday, and there is no school.', false, true),
    },
    situations: [
      sit('sat-tt', 'It is Saturday, and there is no school.', true, true),
      sit('sat-ff', 'It is Wednesday, and there is school.', false, false),
    ],
    scene: 'life',
  },
  {
    id: 'rain-wet',
    title: 'Rain makes the ground wet',
    p: 'it is raining',
    q: 'the ground is wet',
    notP: 'it is not raining',
    notQ: 'the ground is dry',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('rain-ft', 'The sprinkler is on, so the ground is wet, and it is not raining.', false, true),
      inverse: ce('rain-ft', 'The sprinkler is on, so the ground is wet, and it is not raining.', false, true),
    },
    situations: [
      sit('rain-tt', 'It is raining, and the ground is wet.', true, true),
      sit('rain-ff', 'It is sunny, and the ground is dry.', false, false),
    ],
    scene: 'life',
  },
  {
    id: 'congruent-means-right',
    title: 'Congruent angles need not be right angles',
    p: 'two angles are congruent',
    q: 'the two angles are right angles',
    notP: 'two angles are not congruent',
    notQ: 'the two angles are not both right angles',
    conditional: false,
    converse: true,
    inverse: true,
    contrapositive: false,
    counterexamples: {
      conditional: ce('cmr-tf', 'Angle 1 and angle 2 both measure 40 degrees.', true, false),
      contrapositive: ce('cmr-tf', 'Angle 1 and angle 2 both measure 40 degrees.', true, false),
    },
    situations: [
      sit('cmr-tt', 'Angle 1 and angle 2 both measure 90 degrees.', true, true),
      sit('cmr-ff', 'Angle 1 measures 30 degrees and angle 2 measures 50 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'complementary-means-supplementary',
    title: 'Complementary is not supplementary',
    p: 'two angles are complementary',
    q: 'the two angles are supplementary',
    notP: 'two angles are not complementary',
    notQ: 'the two angles are not supplementary',
    conditional: false,
    converse: false,
    inverse: false,
    contrapositive: false,
    counterexamples: {
      conditional: ce('cms-tf', 'Angle 1 measures 30 degrees and angle 2 measures 60 degrees.', true, false),
      converse: ce('cms-ft', 'Angle 1 measures 100 degrees and angle 2 measures 80 degrees.', false, true),
      inverse: ce('cms-ft', 'Angle 1 measures 100 degrees and angle 2 measures 80 degrees.', false, true),
      contrapositive: ce('cms-tf', 'Angle 1 measures 30 degrees and angle 2 measures 60 degrees.', true, false),
    },
    situations: [
      sit('cms-ff', 'Angle 1 measures 20 degrees and angle 2 measures 30 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'ten-five',
    title: 'Divisible by 10 and by 5',
    p: 'a number is divisible by 10',
    q: 'the number is divisible by 5',
    notP: 'a number is not divisible by 10',
    notQ: 'the number is not divisible by 5',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('tf-ft', 'The number is 35, which is divisible by 5 and not by 10.', false, true),
      inverse: ce('tf-ft', 'The number is 35, which is divisible by 5 and not by 10.', false, true),
    },
    situations: [
      sit('tf-tt', 'The number is 60, which is divisible by 10 and by 5.', true, true),
      sit('tf-ff', 'The number is 12, which is not divisible by 10 or by 5.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'five-square',
    title: 'The square of 5',
    p: 'a number is 5',
    q: 'the square of the number is 25',
    notP: 'a number is not 5',
    notQ: 'the square of the number is not 25',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('fs-ft', 'The number is −5, and its square is 25.', false, true),
      inverse: ce('fs-ft', 'The number is −5, and its square is 25.', false, true),
    },
    situations: [
      sit('fs-tt', 'The number is 5, and its square is 25.', true, true),
      sit('fs-ff', 'The number is 3, and its square is 9.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'zero-even',
    title: 'A whole number that ends in 0 is even',
    p: 'a whole number ends in 0',
    q: 'the whole number is even',
    notP: 'a whole number does not end in 0',
    notQ: 'the whole number is not even',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('ze-ft', 'The whole number is 14, which is even and ends in 4.', false, true),
      inverse: ce('ze-ft', 'The whole number is 14, which is even and ends in 4.', false, true),
    },
    situations: [
      sit('ze-tt', 'The whole number is 70, which is even and ends in 0.', true, true),
      sit('ze-ff', 'The whole number is 23, which is odd and ends in 3.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'texas-states',
    title: 'Cities in Texas',
    p: 'a city is in Texas',
    q: 'the city is in the United States',
    notP: 'a city is not in Texas',
    notQ: 'the city is not in the United States',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('tx-ft', 'The city is Chicago, which is in Illinois, in the United States.', false, true),
      inverse: ce('tx-ft', 'The city is Chicago, which is in Illinois, in the United States.', false, true),
    },
    situations: [
      sit('tx-tt', 'The city is Dallas, which is in Texas, in the United States.', true, true),
      sit('tx-ff', 'The city is Tokyo, which is in Japan.', false, false),
    ],
    scene: 'world',
  },
  {
    id: 'whale-mammal',
    title: 'Whales are mammals',
    p: 'an animal is a whale',
    q: 'the animal is a mammal',
    notP: 'an animal is not a whale',
    notQ: 'the animal is not a mammal',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('wm-ft', 'The animal is a horse, which is a mammal and lives on land.', false, true),
      inverse: ce('wm-ft', 'The animal is a horse, which is a mammal and lives on land.', false, true),
    },
    situations: [
      sit('wm-tt', 'The animal is a blue whale, which is a mammal that lives in the ocean.', true, true),
      sit('wm-ff', 'The animal is a shark, which is a fish.', false, false),
    ],
    scene: 'world',
  },
  {
    id: 'obtuse-over-90',
    title: 'An obtuse angle measures more than 90',
    p: 'an angle is obtuse',
    q: 'the angle measures more than 90 degrees',
    notP: 'an angle is not obtuse',
    notQ: 'the angle does not measure more than 90 degrees',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('ob-ft', 'Angle 1 is a straight angle, so it measures 180 degrees.', false, true),
      inverse: ce('ob-ft', 'Angle 1 is a straight angle, so it measures 180 degrees.', false, true),
    },
    situations: [
      sit('ob-tt', 'Angle 1 is obtuse and measures 130 degrees.', true, true),
      sit('ob-ff', 'Angle 1 is acute and measures 70 degrees.', false, false),
    ],
    scene: 'angles',
  },
  {
    id: 'perpendicular-intersect',
    title: 'Perpendicular lines intersect',
    p: 'two lines are perpendicular',
    q: 'the two lines intersect',
    notP: 'two lines are not perpendicular',
    notQ: 'the two lines do not intersect',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('pi-ft', 'Line AB and line CD cross at a 50 degree angle.', false, true),
      inverse: ce('pi-ft', 'Line AB and line CD cross at a 50 degree angle.', false, true),
    },
    situations: [
      sit('pi-tt', 'Line AB and line CD cross at a 90 degree angle.', true, true),
      sit('pi-ff', 'Line AB and line CD are parallel, so they never meet.', false, false),
    ],
    scene: 'lines',
    letters: 'ABCDE',
  },
  {
    id: 'right-supplementary',
    title: 'Two right angles are supplementary',
    p: 'two angles are right angles',
    q: 'the two angles are supplementary',
    notP: 'the two angles are not both right angles',
    notQ: 'the two angles are not supplementary',
    conditional: true,
    converse: false,
    inverse: false,
    contrapositive: true,
    counterexamples: {
      converse: ce('rs-ft', 'Angle 1 measures 70 degrees and angle 2 measures 110 degrees.', false, true),
      inverse: ce('rs-ft', 'Angle 1 measures 70 degrees and angle 2 measures 110 degrees.', false, true),
    },
    situations: [
      sit('rs-tt', 'Angle 1 and angle 2 both measure 90 degrees.', true, true),
      sit('rs-ff', 'Angle 1 measures 20 degrees and angle 2 measures 60 degrees.', false, false),
    ],
    scene: 'twoAngles',
  },
  {
    id: 'three-nine',
    title: 'Divisible by 3 and by 9',
    p: 'a number is divisible by 3',
    q: 'the number is divisible by 9',
    notP: 'a number is not divisible by 3',
    notQ: 'the number is not divisible by 9',
    conditional: false,
    converse: true,
    inverse: true,
    contrapositive: false,
    counterexamples: {
      conditional: ce('tn-tf', 'The number is 12, which is divisible by 3 and not by 9.', true, false),
      contrapositive: ce('tn-tf', 'The number is 12, which is divisible by 3 and not by 9.', true, false),
    },
    situations: [
      sit('tn-tt', 'The number is 18, which is divisible by 3 and by 9.', true, true),
      sit('tn-ff', 'The number is 20, which is not divisible by 3 or by 9.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'under-ten',
    title: 'Less than 10 and less than 5',
    p: 'a number is less than 10',
    q: 'the number is less than 5',
    notP: 'a number is not less than 10',
    notQ: 'the number is not less than 5',
    conditional: false,
    converse: true,
    inverse: true,
    contrapositive: false,
    counterexamples: {
      conditional: ce('ut-tf', 'The number is 7.', true, false),
      contrapositive: ce('ut-tf', 'The number is 7.', true, false),
    },
    situations: [
      sit('ut-tt', 'The number is 2.', true, true),
      sit('ut-ff', 'The number is 16.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'collinear-order',
    title: 'Three points on one line',
    p: 'A, B, and C are collinear',
    q: 'B is between A and C',
    notP: 'A, B, and C are not collinear',
    notQ: 'B is not between A and C',
    conditional: false,
    converse: true,
    inverse: true,
    contrapositive: false,
    counterexamples: {
      conditional: ce('co-tf', 'A, B, and C are on one line, and C is between A and B.', true, false),
      contrapositive: ce('co-tf', 'A, B, and C are on one line, and C is between A and B.', true, false),
    },
    situations: [
      sit('co-tt', 'A, B, and C are on one line, and B is between A and C.', true, true),
      sit('co-ff', 'A, B, and C are the three corners of a triangle.', false, false),
    ],
    scene: 'collinear',
    letters: 'ABC',
  },
  {
    id: 'even-three',
    title: 'Even numbers and multiples of 3',
    p: 'a number is even',
    q: 'the number is divisible by 3',
    notP: 'a number is not even',
    notQ: 'the number is not divisible by 3',
    conditional: false,
    converse: false,
    inverse: false,
    contrapositive: false,
    counterexamples: {
      conditional: ce('et-tf', 'The number is 8, which is even and not divisible by 3.', true, false),
      converse: ce('et-ft', 'The number is 15, which is odd and divisible by 3.', false, true),
      inverse: ce('et-ft', 'The number is 15, which is odd and divisible by 3.', false, true),
      contrapositive: ce('et-tf', 'The number is 8, which is even and not divisible by 3.', true, false),
    },
    situations: [
      sit('et-ff', 'The number is 7, which is odd and not divisible by 3.', false, false),
    ],
    scene: 'number',
  },
  {
    id: 'monday-tuesday',
    title: 'Monday and Tuesday',
    p: 'today is Monday',
    q: 'tomorrow is Tuesday',
    notP: 'today is not Monday',
    notQ: 'tomorrow is not Tuesday',
    conditional: true,
    converse: true,
    inverse: true,
    contrapositive: true,
    counterexamples: {},
    situations: [
      sit('mt-tt', 'Today is Monday, and tomorrow is Tuesday.', true, true),
      sit('mt-ff', 'Today is Friday, and tomorrow is Saturday.', false, false),
    ],
    scene: 'life',
  },
]

/** Chains whose two implications are both true, so detachment and syllogism have something honest to use. */
export const LAW_CHAINS: readonly LawChain[] = [
  {
    id: 'vertical-chain',
    p: 'two angles are vertical angles',
    q: 'the two angles are congruent',
    r: 'the two angles have the same measure',
    notP: 'two angles are not vertical angles',
    notQ: 'the two angles are not congruent',
    notR: 'the two angles do not have the same measure',
    alt: 'two angles are right angles',
    facts: {
      p: 'angle 1 and angle 2 are vertical angles',
      q: 'angle 1 and angle 2 are congruent',
      r: 'angle 1 and angle 2 have the same measure',
      notP: 'angle 1 and angle 2 are not vertical angles',
      notQ: 'angle 1 and angle 2 are not congruent',
    },
  },
  {
    id: 'linear-chain',
    p: 'two angles form a linear pair',
    q: 'the two angles are supplementary',
    r: 'the measures of the two angles add to 180 degrees',
    notP: 'two angles do not form a linear pair',
    notQ: 'the two angles are not supplementary',
    notR: 'the measures of the two angles do not add to 180 degrees',
    alt: 'two angles are right angles',
    facts: {
      p: 'angle 1 and angle 2 form a linear pair',
      q: 'angle 1 and angle 2 are supplementary',
      r: 'the measures of angle 1 and angle 2 add to 180 degrees',
      notP: 'angle 1 and angle 2 do not form a linear pair',
      notQ: 'angle 1 and angle 2 are not supplementary',
    },
  },
  {
    id: 'midpoint-chain',
    p: 'M is the midpoint of AB',
    q: 'AM equals MB',
    r: 'segment AM is congruent to segment MB',
    notP: 'M is not the midpoint of AB',
    notQ: 'AM does not equal MB',
    notR: 'segment AM is not congruent to segment MB',
    alt: 'AM and MB are each 5 units long',
    letters: 'AB',
  },
  {
    id: 'bisector-chain',
    p: 'ray BD bisects angle ABC',
    q: 'angle ABD is congruent to angle DBC',
    r: 'angle ABD and angle DBC have the same measure',
    notP: 'ray BD does not bisect angle ABC',
    notQ: 'angle ABD is not congruent to angle DBC',
    notR: 'angle ABD and angle DBC do not have the same measure',
    alt: 'angle ABD and angle DBC are both right angles',
    letters: 'ABCD',
  },
  {
    id: 'saturday-chain',
    p: 'it is Saturday',
    q: 'there is no school',
    r: 'the school bell does not ring',
    notP: 'it is not Saturday',
    notQ: 'there is school',
    notR: 'the school bell rings',
    alt: 'it is Sunday',
  },
  {
    id: 'rain-chain',
    p: 'it is raining',
    q: 'the ground is wet',
    r: 'the sidewalk is dark',
    notP: 'it is not raining',
    notQ: 'the ground is dry',
    notR: 'the sidewalk is not dark',
    alt: 'the sprinkler is on',
  },
  {
    id: 'right-supplementary-chain',
    p: 'two angles are right angles',
    q: 'the two angles are supplementary',
    r: 'the measures of the two angles add to 180 degrees',
    notP: 'the two angles are not both right angles',
    notQ: 'the two angles are not supplementary',
    notR: 'the measures of the two angles do not add to 180 degrees',
    alt: 'two angles form a linear pair',
    facts: {
      p: 'angle 1 and angle 2 are right angles',
      q: 'angle 1 and angle 2 are supplementary',
      r: 'the measures of angle 1 and angle 2 add to 180 degrees',
      notP: 'angle 1 and angle 2 are not both right angles',
      notQ: 'angle 1 and angle 2 are not supplementary',
    },
  },
  {
    id: 'complementary-chain',
    p: 'two angles are complementary',
    q: 'the two angles are both acute',
    r: 'the two angles each measure less than 90 degrees',
    notP: 'two angles are not complementary',
    notQ: 'the two angles are not both acute',
    notR: 'the two angles do not each measure less than 90 degrees',
    alt: 'two angles each measure 30 degrees',
    facts: {
      p: 'angle 1 and angle 2 are complementary',
      q: 'angle 1 and angle 2 are both acute',
      r: 'angle 1 and angle 2 each measure less than 90 degrees',
      notP: 'angle 1 and angle 2 are not complementary',
      notQ: 'angle 1 and angle 2 are not both acute',
    },
  },
  {
    id: 'obtuse-chain',
    p: 'an angle is obtuse',
    q: 'the angle is not acute',
    r: 'the angle measures at least 90 degrees',
    notP: 'an angle is not obtuse',
    notQ: 'the angle is acute',
    notR: 'the angle does not measure at least 90 degrees',
    alt: 'an angle is a right angle',
    facts: {
      p: 'angle 1 is obtuse',
      q: 'angle 1 is not acute',
      r: 'angle 1 measures at least 90 degrees',
      notP: 'angle 1 is not obtuse',
      notQ: 'angle 1 is acute',
    },
  },
  {
    id: 'perpendicular-chain',
    p: 'two lines are perpendicular',
    q: 'the two lines intersect',
    r: 'the two lines are not parallel',
    notP: 'two lines are not perpendicular',
    notQ: 'the two lines do not intersect',
    notR: 'the two lines are parallel',
    alt: 'two lines cross at a 50 degree angle',
    facts: {
      p: 'line AB and line CD are perpendicular',
      q: 'line AB and line CD intersect',
      r: 'line AB and line CD are not parallel',
      notP: 'line AB and line CD are not perpendicular',
      notQ: 'line AB and line CD do not intersect',
    },
    letters: 'ABCDE',
  },
  {
    id: 'between-chain',
    p: 'B is between A and C',
    q: 'A, B, and C are collinear',
    r: 'one line passes through A, B, and C',
    notP: 'B is not between A and C',
    notQ: 'A, B, and C are not collinear',
    notR: 'no line passes through A, B, and C',
    alt: 'C is between A and B',
    letters: 'ABC',
  },
  {
    id: 'equal-lengths-chain',
    p: 'AB and CD are each 6 units long',
    q: 'AB equals CD',
    r: 'segment AB is congruent to segment CD',
    notP: 'AB and CD are not each 6 units long',
    notQ: 'AB does not equal CD',
    notR: 'segment AB is not congruent to segment CD',
    alt: 'AB and CD are each 9 units long',
    letters: 'ABCD',
  },
  {
    id: 'ten-chain',
    p: 'a number is divisible by 10',
    q: 'the number is divisible by 5',
    r: 'the number is a multiple of 5',
    notP: 'a number is not divisible by 10',
    notQ: 'the number is not divisible by 5',
    notR: 'the number is not a multiple of 5',
    alt: 'a number is 35',
    facts: {
      p: 'the number is divisible by 10',
      q: 'the number is divisible by 5',
      r: 'the number is a multiple of 5',
      notP: 'the number is not divisible by 10',
      notQ: 'the number is not divisible by 5',
    },
  },
  {
    id: 'six-chain',
    p: 'a whole number is divisible by 6',
    q: 'the whole number is divisible by 3',
    r: 'the digits of the whole number add to a multiple of 3',
    notP: 'a whole number is not divisible by 6',
    notQ: 'the whole number is not divisible by 3',
    notR: 'the digits of the whole number do not add to a multiple of 3',
    alt: 'a whole number is 15',
    facts: {
      p: 'the whole number is divisible by 6',
      q: 'the whole number is divisible by 3',
      r: 'the digits of the whole number add to a multiple of 3',
      notP: 'the whole number is not divisible by 6',
      notQ: 'the whole number is not divisible by 3',
    },
  },
  {
    id: 'zero-chain',
    p: 'a whole number ends in 0',
    q: 'the whole number is even',
    r: 'the whole number is divisible by 2',
    notP: 'a whole number does not end in 0',
    notQ: 'the whole number is not even',
    notR: 'the whole number is not divisible by 2',
    alt: 'a whole number ends in 6',
    facts: {
      p: 'the whole number ends in 0',
      q: 'the whole number is even',
      r: 'the whole number is divisible by 2',
      notP: 'the whole number does not end in 0',
      notQ: 'the whole number is not even',
    },
  },
  {
    id: 'square-chain',
    p: 'a number is 6',
    q: 'the square of the number is 36',
    r: 'the number is not 0',
    notP: 'a number is not 6',
    notQ: 'the square of the number is not 36',
    notR: 'the number is 0',
    alt: 'a number is −6',
    facts: {
      p: 'the number is 6',
      q: 'the square of the number is 36',
      r: 'the number is not 0',
      notP: 'the number is not 6',
      notQ: 'the square of the number is not 36',
    },
  },
  {
    id: 'negative-chain',
    p: 'a number is less than −3',
    q: 'the number is negative',
    r: 'the number is less than 5',
    notP: 'a number is not less than −3',
    notQ: 'the number is not negative',
    notR: 'the number is not less than 5',
    alt: 'a number is −1',
    facts: {
      p: 'the number is less than −3',
      q: 'the number is negative',
      r: 'the number is less than 5',
      notP: 'the number is not less than −3',
      notQ: 'the number is not negative',
    },
  },
  {
    id: 'whale-chain',
    p: 'an animal is a whale',
    q: 'the animal is a mammal',
    r: 'the animal breathes air',
    notP: 'an animal is not a whale',
    notQ: 'the animal is not a mammal',
    notR: 'the animal does not breathe air',
    alt: 'an animal is a horse',
    facts: {
      p: 'the animal is a whale',
      q: 'the animal is a mammal',
      r: 'the animal breathes air',
      notP: 'the animal is not a whale',
      notQ: 'the animal is not a mammal',
    },
  },
  {
    id: 'italy-chain',
    p: 'a city is in Italy',
    q: 'the city is in Europe',
    r: 'the city is north of the equator',
    notP: 'a city is not in Italy',
    notQ: 'the city is not in Europe',
    notR: 'the city is not north of the equator',
    alt: 'a city is in Poland',
    facts: {
      p: 'the city is in Italy',
      q: 'the city is in Europe',
      r: 'the city is north of the equator',
      notP: 'the city is not in Italy',
      notQ: 'the city is not in Europe',
    },
  },
  {
    id: 'card-chain',
    p: 'a card is a heart',
    q: 'the card is red',
    r: 'the card is not a spade',
    notP: 'a card is not a heart',
    notQ: 'the card is not red',
    notR: 'the card is a spade',
    alt: 'a card is a diamond',
    facts: {
      p: 'the card is a heart',
      q: 'the card is red',
      r: 'the card is not a spade',
      notP: 'the card is not a heart',
      notQ: 'the card is not red',
    },
  },
  {
    id: 'battery-chain',
    p: 'the phone battery is empty',
    q: 'the phone is off',
    r: 'the phone does not ring',
    notP: 'the phone battery is not empty',
    notQ: 'the phone is on',
    notR: 'the phone rings',
    alt: 'you turned the phone off',
  },
  {
    id: 'bus-chain',
    p: 'the bus is late',
    q: 'you miss first period',
    r: 'you need a late pass',
    notP: 'the bus is not late',
    notQ: 'you do not miss first period',
    notR: 'you do not need a late pass',
    alt: 'you oversleep',
  },
  {
    id: 'practice-chain',
    p: 'there is lightning',
    q: 'practice is canceled',
    r: 'the team goes home early',
    notP: 'there is no lightning',
    notQ: 'practice is not canceled',
    notR: 'the team does not go home early',
    alt: 'the coach is sick',
  },
  {
    id: 'library-chain',
    p: 'your library book is late',
    q: 'you owe a fine',
    r: 'you cannot borrow another book',
    notP: 'your library book is not late',
    notQ: 'you do not owe a fine',
    notR: 'you can borrow another book',
    alt: 'your library book is damaged',
  },
  {
    id: 'power-chain',
    p: 'the power is out',
    q: 'the lights are off',
    r: 'the kitchen is dark',
    notP: 'the power is not out',
    notQ: 'the lights are on',
    notR: 'the kitchen is not dark',
    alt: 'everyone has gone to bed',
  },
  {
    id: 'sold-out-chain',
    p: 'the show is sold out',
    q: 'you cannot buy a ticket',
    r: 'you stay home',
    notP: 'the show is not sold out',
    notQ: 'you can buy a ticket',
    notR: 'you do not stay home',
    alt: 'the box office is closed',
  },
]

/** A premise's fact as the problem states it: about angle 1 and angle 2 when the chain has them. */
export function factOf(chain: LawChain, key: 'p' | 'q' | 'r' | 'notP' | 'notQ'): string {
  return chain.facts?.[key] ?? chain[key]
}

/**
 * The shared subject of a statement, in the forms the bank writes it. A sentence names it once ("two
 * angles") and then says "they", the way a textbook writes "If two angles are congruent, then they
 * are vertical angles."
 */
const SUBJECTS: readonly { forms: readonly string[]; first: string; pronoun: string; noun: string; possessive?: [string, string] }[] = [
  { forms: ['the two angles', 'two angles'], first: 'two angles', pronoun: 'they', noun: 'the angles', possessive: ['the measures of the two angles', 'their measures'] },
  { forms: ['the two lines', 'two lines'], first: 'two lines', pronoun: 'they', noun: 'the lines' },
  { forms: ['the two segments', 'two segments'], first: 'two segments', pronoun: 'they', noun: 'the segments' },
  { forms: ['the angle', 'an angle'], first: 'an angle', pronoun: 'it', noun: 'the angle' },
  { forms: ['the number', 'a number'], first: 'a number', pronoun: 'it', noun: 'the number', possessive: ['the square of the number', 'its square'] },
  { forms: ['the whole number', 'a whole number'], first: 'a whole number', pronoun: 'it', noun: 'the number', possessive: ['the digits of the whole number', 'its digits'] },
  { forms: ['the city', 'a city'], first: 'a city', pronoun: 'it', noun: 'the city' },
  { forms: ['the animal', 'an animal'], first: 'an animal', pronoun: 'it', noun: 'the animal' },
  { forms: ['the card', 'a card'], first: 'a card', pronoun: 'it', noun: 'the card' },
]

/** "AM equals MB" with A and B renamed. A name is a run of capitals made only of the bank's own letters. */
function renameIn(text: string, names: ReadonlyMap<string, string>): string {
  return text.replace(/\b[A-Z]{1,3}\b/g, (name) => ([...name].every((c) => names.has(c)) ? [...name].map((c) => names.get(c)!).join('') : name))
}

function renaming(from: string, to: readonly string[]): Map<string, string> {
  if (to.length < from.length || new Set(to).size !== to.length) throw new Error(`letters ${to.join('')} for ${from}`)
  // M is the midpoint in every problem, so it keeps its name.
  const names = new Map([...from].map((c, i) => [c, to[i]!]))
  names.set('M', 'M')
  return names
}

/** The same statement about other points. An entry that names no points is returned as it is. */
export function entryWith(entry: BankEntry, to: readonly string[]): BankEntry {
  if (!entry.letters) return entry
  const names = renaming(entry.letters, to)
  const t = (text: string) => renameIn(text, names)
  const move = (situation: Situation): Situation => ({ ...situation, text: t(situation.text) })
  return {
    ...entry,
    p: t(entry.p),
    q: t(entry.q),
    notP: t(entry.notP),
    notQ: t(entry.notQ),
    counterexamples: Object.fromEntries(Object.entries(entry.counterexamples).map(([form, situation]) => [form, move(situation)])),
    situations: entry.situations.map(move),
    letters: to.slice(0, entry.letters.length).join(''),
  }
}

export function chainWith(chain: LawChain, to: readonly string[]): LawChain {
  if (!chain.letters) return chain
  const names = renaming(chain.letters, to)
  const t = (text: string) => renameIn(text, names)
  const { facts } = chain
  return {
    ...chain,
    p: t(chain.p),
    q: t(chain.q),
    r: t(chain.r),
    notP: t(chain.notP),
    notQ: t(chain.notQ),
    notR: t(chain.notR),
    alt: t(chain.alt),
    ...(facts ? { facts: { p: t(facts.p), q: t(facts.q), r: t(facts.r), notP: t(facts.notP), notQ: t(facts.notQ) } } : {}),
    letters: to.slice(0, chain.letters.length).join(''),
  }
}

/** "If hyp, then conc." with the subject named once and then referred back to. */
export function ifThen(hyp: string, conc: string): string {
  const [h, c] = sharedSubject(hyp, conc)
  return `If ${h}, then ${c}.`
}

function sharedSubject(first: string, second: string): [string, string] {
  for (const subject of SUBJECTS) {
    const lead = subject.forms.find((form) => first.startsWith(`${form} `))
    const inner = lead ? undefined : subject.forms.find((form) => form.startsWith('the ') && first.includes(` ${form} `))
    if (!lead && !inner) continue
    const opening = lead ? subject.first + first.slice(lead.length) : first.replace(` ${inner} `, ` ${subject.first} `)
    const again = subject.forms.find((form) => second.startsWith(`${form} `))
    if (again) return [opening, (lead ? subject.pronoun : subject.noun) + second.slice(again.length)]
    if (lead && subject.possessive && second.startsWith(subject.possessive[0])) {
      return [opening, subject.possessive[1] + second.slice(subject.possessive[0].length)]
    }
    return [opening, second]
  }
  return [first, second]
}

/** "the two angles are congruent, but they are not both right angles": one part of a statement holds and the other fails. */
export function oneHolds(holds: string, fails: string): string {
  const subject = SUBJECTS.find((item) => holds.startsWith(`${item.first} `))
  const opening = subject ? `the ${subject.first.replace(/^an? /, '')}${holds.slice(subject.first.length)}` : holds
  return `${opening}, but ${sharedSubject(holds, fails)[1]}`
}

export function statementOf(entry: BankEntry, form: LogicForm): string {
  switch (form) {
    case 'conditional':
      return ifThen(entry.p, entry.q)
    case 'converse':
      return ifThen(entry.q, entry.p)
    case 'inverse':
      return ifThen(entry.notP, entry.notQ)
    case 'contrapositive':
      return ifThen(entry.notQ, entry.notP)
  }
}

export function biconditionalOf(entry: BankEntry): string {
  const [p, q] = sharedSubject(entry.p, entry.q)
  return `${p.charAt(0).toUpperCase() + p.slice(1)} if and only if ${q}.`
}

/** A contrapositive attempt that negates only one part. */
export function halfNegation(entry: BankEntry, which: 0 | 1): string {
  return which === 0 ? ifThen(entry.notQ, entry.p) : ifThen(entry.notP, entry.q)
}

/** Hypothesis and conclusion of a related form, in terms of the original p and q. */
export function formAtoms(form: LogicForm, p: boolean, q: boolean): { hyp: boolean; conc: boolean } {
  switch (form) {
    case 'conditional':
      return { hyp: p, conc: q }
    case 'converse':
      return { hyp: q, conc: p }
    case 'inverse':
      return { hyp: !p, conc: !q }
    case 'contrapositive':
      return { hyp: !q, conc: !p }
  }
}

export function formTruth(entry: BankEntry, form: LogicForm): boolean {
  return entry[form]
}

export function biconditionalTruth(entry: BankEntry): boolean {
  return entry.conditional && entry.converse
}

export function situationPool(entry: BankEntry): Situation[] {
  const out: Situation[] = []
  const seen = new Set<string>()
  const add = (situation: Situation) => {
    if (seen.has(situation.text)) return
    seen.add(situation.text)
    out.push(situation)
  }
  for (const situation of entry.situations) add(situation)
  for (const form of LOGIC_FORMS) {
    const counter = entry.counterexamples[form]
    if (counter) add(counter)
  }
  return out
}

export function isCounterexample(form: LogicForm, situation: Situation): boolean {
  const atoms = formAtoms(form, situation.p, situation.q)
  return atoms.hyp && !atoms.conc
}

/** What is wrong with this entry, if anything. Empty means the bank row is logically consistent. */
export function auditEntry(entry: BankEntry): string[] {
  const errors: string[] = []
  if (!entry.p.trim() || !entry.q.trim() || !entry.notP.trim() || !entry.notQ.trim()) errors.push('a clause is empty')
  if (entry.notP.trim() === entry.p.trim()) errors.push('notP copies p')
  if (entry.notQ.trim() === entry.q.trim()) errors.push('notQ copies q')
  if (entry.contrapositive !== entry.conditional) errors.push('contrapositive does not match the conditional')
  if (entry.inverse !== entry.converse) errors.push('inverse does not match the converse')
  const texts = new Set<string>()
  for (const form of LOGIC_FORMS) {
    const sentence = statementOf(entry, form)
    if (texts.has(sentence)) errors.push(`duplicate wording for ${form}`)
    texts.add(sentence)
    const counter = entry.counterexamples[form]
    if (entry[form]) {
      if (counter) errors.push(`${form} is true but has a counterexample`)
    } else if (!counter) {
      errors.push(`${form} is false and has no counterexample`)
    } else {
      const atoms = formAtoms(form, counter.p, counter.q)
      if (!atoms.hyp || atoms.conc) errors.push(`${form} counterexample does not make the hypothesis true and the conclusion false`)
    }
  }
  const pool = situationPool(entry)
  for (const form of LOGIC_FORMS) {
    if (entry[form]) {
      for (const situation of pool) {
        if (isCounterexample(form, situation)) errors.push(`${situation.id} counters the true ${form}`)
      }
    }
    if (!pool.some((situation) => !formAtoms(form, situation.p, situation.q).hyp)) {
      errors.push(`${form} has no situation that misses the hypothesis`)
    }
  }
  return errors
}

export function auditBank(entries: readonly BankEntry[] = STATEMENT_BANK): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const entry of entries) {
    if (ids.has(entry.id)) errors.push(`duplicate id ${entry.id}`)
    ids.add(entry.id)
    for (const error of auditEntry(entry)) errors.push(`${entry.id}: ${error}`)
  }
  return errors
}

const pt = (id: string, x: number, y: number, label: string | undefined, labelSide: NonNullable<GeoFigureSpec['points'][number]['labelSide']>) => ({
  id,
  x,
  y,
  ...(label ? { label } : {}),
  labelSide,
})

/** Statements with nothing to draw: everyday ones, and ones about numbers. */
export const isUndrawn = (scene: LogicScene): boolean => scene === 'life' || scene === 'number' || scene === 'world'

/**
 * A small figure for a geometry statement. A statement with nothing to draw gets no points, so the screen skips
 * the picture. `letters` renames A, B, C, … in order.
 */
export function sceneFigure(scene: LogicScene, aria: string, letters?: string): GeoFigureSpec {
  const figure = canonicalFigure(scene, aria)
  if (!letters) return figure
  return { ...figure, points: figure.points.map((p) => ({ ...p, ...(p.label && p.label !== 'M' ? { label: letters['ABCDE'.indexOf(p.label)] ?? p.label } : {}) })) }
}

function canonicalFigure(scene: LogicScene, aria: string): GeoFigureSpec {
  if (isUndrawn(scene)) return { points: [], ariaLabel: aria }
  if (scene === 'segments') {
    return {
      ariaLabel: aria,
      points: [pt('A', 0, 1.4, 'A', 'left'), pt('B', 3, 1.4, 'B', 'right'), pt('C', 1, 0, 'C', 'left'), pt('D', 4, 0, 'D', 'right')],
      segments: [
        { from: 'A', to: 'B' },
        { from: 'C', to: 'D' },
      ],
    }
  }
  if (scene === 'vertical') {
    return {
      ariaLabel: aria,
      points: [
        pt('A', -3, 0, 'A', 'left'),
        pt('B', 3, 0, 'B', 'right'),
        pt('C', 0, 2.4, 'C', 'above'),
        pt('D', 0, -2.4, 'D', 'below'),
        pt('O', 0, 0, undefined, 'above'),
      ],
      lines: [
        { through: ['A', 'B'] },
        { through: ['C', 'D'] },
      ],
      angles: [
        { vertex: 'O', from: 'A', to: 'C', label: '1' },
        { vertex: 'O', from: 'B', to: 'D', label: '2' },
      ],
    }
  }
  if (scene === 'linear' || scene === 'adjacent') {
    return {
      ariaLabel: aria,
      points: [
        pt('A', -3, 0, 'A', 'left'),
        pt('B', 0, 0, 'B', 'below'),
        pt('C', 3, 0, 'C', 'right'),
        pt('D', 1.2, 2.2, 'D', 'above'),
      ],
      segments: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
      ],
      rays: [{ from: 'B', through: 'D' }],
      angles: [
        { vertex: 'B', from: 'A', to: 'D', label: '1' },
        { vertex: 'B', from: 'D', to: 'C', label: '2', radius: 28 },
      ],
    }
  }
  if (scene === 'midpoint') {
    return {
      ariaLabel: aria,
      points: [
        pt('A', 0, 0, 'A', 'below'),
        pt('M', 2, 0, 'M', 'below'),
        pt('B', 4, 0, 'B', 'below'),
      ],
      segments: [
        { from: 'A', to: 'M', ticks: 1, labelSide: 'above' },
        { from: 'M', to: 'B', ticks: 1, labelSide: 'above' },
      ],
    }
  }
  if (scene === 'collinear') {
    // B between A and C, the order the betweenness statements name.
    return {
      ariaLabel: aria,
      points: [
        pt('A', 0, 0, 'A', 'below'),
        pt('B', 2.2, 0, 'B', 'below'),
        pt('C', 5, 0, 'C', 'below'),
      ],
      segments: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
      ],
    }
  }
  if (scene === 'twoAngles') {
    // Two separate angles, 1 and 2, for statements about a pair of angles.
    return {
      ariaLabel: aria,
      points: [
        pt('B', 0, 0, 'B', 'below-left'),
        pt('A', 2.4, 0, 'A', 'right'),
        pt('C', 1.1, 1.9, 'C', 'above'),
        pt('E', 4, 0, 'E', 'below-left'),
        pt('D', 6.4, 0, 'D', 'right'),
        pt('F', 5.4, 1.7, 'F', 'above'),
      ],
      segments: [
        { from: 'B', to: 'A' },
        { from: 'B', to: 'C' },
        { from: 'E', to: 'D' },
        { from: 'E', to: 'F' },
      ],
      angles: [
        { vertex: 'B', from: 'A', to: 'C', label: '1' },
        { vertex: 'E', from: 'D', to: 'F', label: '2' },
      ],
    }
  }
  if (scene === 'ray') {
    // D on the bisector of angle ABC, with matching arcs.
    return {
      ariaLabel: aria,
      points: [
        pt('A', -2.4, 0.2, 'A', 'left'),
        pt('B', 0, 0, 'B', 'below'),
        pt('C', 2.6, 0.4, 'C', 'right'),
        pt('D', -0.08, 2.4, 'D', 'above'),
      ],
      rays: [
        { from: 'B', through: 'A' },
        { from: 'B', through: 'C' },
        { from: 'B', through: 'D' },
      ],
      angles: [
        { vertex: 'B', from: 'A', to: 'D', label: '1', marks: 1 },
        { vertex: 'B', from: 'D', to: 'C', label: '2', marks: 1 },
      ],
    }
  }
  if (scene === 'lines') {
    return {
      ariaLabel: aria,
      points: [
        pt('A', -2.6, -1.4, 'A', 'left'),
        pt('B', 2.6, 1.4, 'B', 'right'),
        pt('C', -2.2, 1.6, 'C', 'above'),
        pt('D', 2.2, -1.6, 'D', 'below'),
        pt('E', 0, 0, 'E', 'below'),
      ],
      lines: [
        { through: ['A', 'B'] },
        { through: ['C', 'D'] },
      ],
      angles: [{ vertex: 'E', from: 'B', to: 'C', label: '1' }],
    }
  }
  return {
    ariaLabel: aria,
    points: [
      pt('A', -2.2, 0, 'A', 'left'),
      pt('B', 0, 0, 'B', 'below'),
      pt('C', 2.4, 1.6, 'C', 'above'),
    ],
    rays: [
      { from: 'B', through: 'A' },
      { from: 'B', through: 'C' },
    ],
    angles: [{ vertex: 'B', from: 'A', to: 'C', label: '1' }],
  }
}
