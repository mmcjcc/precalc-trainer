/** tm.given: sin, cos or tan of A + B or A − B from one ratio and the quadrant of each angle. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

/** A fraction of whole numbers, not reduced: [15, 65]. */
type Frac = readonly [number, number]
const typed = ([n, d]: Frac): string => frac(n, d)
const times = ([a, b]: Frac, [c, d]: Frac): Frac => [a * c, b * d]
const plus = ([a, b]: Frac, [c, d]: Frac): Frac => (b === d ? [a + c, b] : [a * d + c * b, b * d])
const minus = ([n, d]: Frac): Frac => [-n, d]
const over = ([a, b]: Frac, [c, d]: Frac): Frac => [a * d, b * c]
const same = ([a, b]: Frac, [c, d]: Frac): boolean => a * d === b * c

type Wave = 'sin' | 'cos'
type Quadrant = 1 | 2 | 3 | 4
const NUMERAL = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' } as const
const WORDS = { sin: 'sine', cos: 'cosine' } as const

/** One angle: which ratio is given, the triangle's two legs for sine and cosine, and its hypotenuse. */
export interface Given {
  known: Wave
  quadrant: Quadrant
  /** The leg across from the angle, the leg beside it, the hypotenuse. */
  triangle: readonly [number, number, number]
}

interface Ratios {
  sin: Frac
  cos: Frac
}

function ratiosOf({ quadrant, triangle: [across, beside, longest] }: Given): Ratios {
  return { sin: [quadrant > 2 ? -across : across, longest], cos: [quadrant === 2 || quadrant === 3 ? -beside : beside, longest] }
}
const missingOf = (g: Given): Wave => (g.known === 'sin' ? 'cos' : 'sin')
const tangent = ({ sin, cos }: Ratios): Frac => over(sin, cos)
/** The missing ratio with the positive root, whatever the quadrant. */
function positive(g: Given): Ratios {
  const own = ratiosOf(g)
  const name = missingOf(g)
  return { ...own, [name]: [Math.abs(own[name][0]), own[name][1]] }
}

const ofSine = (a: Ratios, b: Ratios, s: 1 | -1): Frac => plus(times(a.sin, b.cos), times([s, 1], times(a.cos, b.sin)))
const ofCosine = (a: Ratios, b: Ratios, s: 1 | -1): Frac => plus(times(a.cos, b.cos), times([-s, 1], times(a.sin, b.sin)))
/** `below` is the sign in front of the product: the opposite of `s` when the formula is right. */
const ofTangent = (a: Frac, b: Frac, s: 1 | -1, below: 1 | -1): Frac => over(plus(a, times([s, 1], b)), plus([1, 1], times([below, 1], times(a, b))))

const bracketed = (f: Frac): string => `\\left(${tex(typed(f))}\\right)`
/** After an operation sign: in brackets only when it is negative. */
const after = (f: Frac): string => (f[0] * f[1] < 0 ? bracketed(f) : tex(typed(f)))

/** The first two parts: the missing ratio of one angle, or its tangent. */
function anglePart(id: string, letter: 'A' | 'B', g: Given, asked: 'missing' | 'tangent'): Part {
  const own = ratiosOf(g)
  const name = missingOf(g)
  const numeral = NUMERAL[g.quadrant]
  const known = own[g.known]
  const value = own[name]
  const root = `$\\${name}^2 ${letter} = 1 - ${bracketed([Math.abs(known[0]), known[1]])}^2 = ${tex(frac(value[0] ** 2, value[1] ** 2))}$`
  const signed = `${WORDS[name][0]!.toUpperCase()}${WORDS[name].slice(1)} is ${value[0] < 0 ? 'negative' : 'positive'} in Quadrant ${numeral}, so $\\${name} ${letter} = ${tex(typed(value))}$.`
  if (asked === 'missing') {
    return makePart(
      {
        id,
        label: `${name} ${letter}`,
        ask: `Find $\\${name} ${letter}$.`,
        kind: 'exact',
        answer: typed(value),
        hint: 'Type a fraction like 43/2, with its sign.',
        nudge: `Draw a right triangle for angle ${letter} and find its missing side. Then let the quadrant choose the sign.`,
        ruleCard: 'tm-given',
        reveal: [`${root}.`, signed],
        wrongNote: `Check two things: the missing side of the triangle, and the sign of ${WORDS[name]} in Quadrant ${numeral}.`,
      },
      [value[0] < 0 && { id: 'ta_quadrant_sign', answer: typed(minus(value)), witness: `The size is right, but you took the positive root without looking at the sign of ${WORDS[name]} in Quadrant ${numeral}.` }],
    )
  }
  const tan = tangent(own)
  return makePart(
    {
      id,
      label: `tan ${letter}`,
      ask: `Find $\\tan ${letter}$.`,
      kind: 'exact',
      answer: typed(tan),
      hint: 'Type a fraction like 43/2, with its sign.',
      nudge: `Draw a right triangle for angle ${letter} and find its missing side. Tangent is sine over cosine, and the quadrant chooses the sign.`,
      ruleCard: 'tm-given',
      reveal: [`${root}. ${signed}`, `$\\tan ${letter} = \\dfrac{\\sin ${letter}}{\\cos ${letter}} = ${tex(typed(own.sin))} \\div ${after(own.cos)} = ${tex(typed(tan))}$.`],
      wrongNote: `Tangent is sine over cosine. Check which leg goes on top, and then the sign of tangent in Quadrant ${numeral}.`,
    },
    [g.quadrant !== 1 && { id: 'ta_quadrant_sign', answer: typed(minus(tan)), witness: `The size is right, but a sign got lost. Look at the signs of sine and cosine in Quadrant ${numeral}.` }],
  )
}

const PROMPTS: readonly ((a: string, b: string, goal: string) => string)[] = [
  (a, b, goal) => `Angle $A$ is in Quadrant ${a}. Angle $B$ is in Quadrant ${b}. Find the exact value of ${goal}.`,
  (a, b, goal) => `Find the exact value of ${goal}. Angle $A$ is in Quadrant ${a}, and angle $B$ is in Quadrant ${b}.`,
]

export interface Pair {
  asked: 'sin' | 'cos' | 'tan'
  sign: 1 | -1
  A: Given
  B: Given
  prompt?: number
}

/** The value asked for; null when it is zero or does not exist. */
function resultOf({ asked, sign, A, B }: Pair): Frac | null {
  const [a, b] = [ratiosOf(A), ratiosOf(B)]
  const value = asked === 'sin' ? ofSine(a, b, sign) : asked === 'cos' ? ofCosine(a, b, sign) : ofTangent(tangent(a), tangent(b), sign, sign === 1 ? -1 : 1)
  return value[0] === 0 || value[1] === 0 ? null : value
}

const SIGN_LOST = 'The size is right, but a sign got lost. Check the sign of each value you put in, and then the signs in your last line.'

export function givenDraft(pair: Pair): PartsDraft | null {
  const { asked, sign, A, B, prompt = 0 } = pair
  const result = resultOf(pair)
  if (!result) return null
  const [a, b] = [ratiosOf(A), ratiosOf(B)]
  const [pa, pb] = [positive(A), positive(B)]
  const op = sign === 1 ? '+' : '-'
  const sayOp = sign === 1 ? '+' : '−'
  const against = sign === 1 ? '-' : '+'
  const goal = `\\${asked}(A ${op} B)`
  const given = (letter: string, g: Given, own: Ratios): string => `${NUMERAL[g.quadrant]} with $\\${g.known} ${letter} = ${tex(typed(own[g.known]))}$`

  const formula =
    asked === 'sin' ? `\\sin A\\cos B ${op} \\cos A\\sin B` : asked === 'cos' ? `\\cos A\\cos B ${against} \\sin A\\sin B` : `\\dfrac{\\tan A ${op} \\tan B}{1 ${against} \\tan A\\tan B}`
  const product = (f: Frac, g: Frac): string => `${bracketed(f)}${bracketed(g)}`
  const slip = (id: PartTrap['id'], value: Frac, witness: string): PartTrap | false => value[1] !== 0 && !same(value, result) && { id, answer: typed(value), witness }
  let reveal: string[]
  let slips: (PartTrap | false)[]
  if (asked === 'tan') {
    const [ta, tb] = [tangent(a), tangent(b)]
    const lost = (g: Given, t: Frac): Frac => (g.quadrant === 1 ? t : minus(t))
    const [la, lb] = [lost(A, ta), lost(B, tb)]
    const below = sign === 1 ? -1 : 1
    const top = plus(ta, times([sign, 1], tb))
    const bottom = plus([1, 1], times([below, 1], times(ta, tb)))
    // With tan B negated the formula gives the tangent of the other combination, which is also what swapping both of its signs gives.
    const turned = (letter: string): string => `That is what the opposite sign on tan ${letter} leads to. Compare that sign with your answer above, and check both signs in the formula.`
    reveal = [
      `$${goal} = ${formula}$. On top: $${tex(typed(ta))} ${op} ${after(tb)} = ${tex(typed(top))}$. Below: $1 ${against} ${product(ta, tb)} = ${tex(typed(bottom))}$.`,
      `$${goal} = ${tex(typed(top))} \\div ${after(bottom)} = ${tex(typed(result))}$`,
    ]
    slips = [
      slip('ta_quadrant_sign', ofTangent(la, lb, sign, below), same(ofTangent(la, lb, sign, below), minus(result)) ? SIGN_LOST : turned(A.quadrant === 1 ? 'B' : 'A')),
      slip('tm_tan_sign', ofTangent(ta, tb, sign, sign), 'You used the same sign on top and below in the tangent formula.'),
      slip('tm_sum_split', top, `You worked out tan A ${sayOp} tan B. That is only the top of the formula.`),
      slip('ta_quadrant_sign', ofTangent(la, tb, sign, below), turned('A')),
      slip('ta_quadrant_sign', ofTangent(ta, lb, sign, below), turned('B')),
    ]
  } else {
    const [mine, theirs] = asked === 'sin' ? [ofSine, ofCosine] : [ofCosine, ofSine]
    const [first, second] = asked === 'sin' ? ([[a.sin, b.cos], [a.cos, b.sin]] as const) : ([[a.cos, b.cos], [a.sin, b.sin]] as const)
    const middle = asked === 'sin' ? op : against
    const [m, n] = [times(...first), times(...second)]
    const wrongMiddle = mine(a, b, sign === 1 ? -1 : 1)
    // The missing ratios were right in the parts before this one, and one number can come from several lost signs.
    const rootSlip = (value: Frac): PartTrap | false =>
      slip(
        'ta_quadrant_sign',
        value,
        same(value, minus(result)) ? SIGN_LOST
        : same(value, wrongMiddle) ? 'One of the two products has the wrong sign. Check the sign in the middle of the formula, and the sign of each ratio.'
        : `The product ${asked} A cos B has the wrong sign. Compare the sign of each of its two ratios with the problem and with your answers above.`,
      )
    reveal = [
      `$${goal} = ${formula}$`,
      `$${product(...first)} ${middle} ${product(...second)} = ${tex(`${m[0]}/${m[1]}`)} ${middle} ${n[0] < 0 ? `\\left(${tex(`${n[0]}/${n[1]}`)}\\right)` : tex(`${n[0]}/${n[1]}`)} = ${tex(typed(result))}$`,
    ]
    slips = [
      // Before the quadrant: a lost sign in the second product alone gives the same number.
      asked === 'cos' && slip('ta_cos_sign', wrongMiddle, 'You used the same sign in the middle of the cosine formula as the one between A and B.'),
      rootSlip(mine(pa, pb, sign)),
      slip('ta_formula_mix', theirs(a, b, sign), `That is what the formula for ${WORDS[asked === 'sin' ? 'cos' : 'sin']} gives. The question asks for ${WORDS[asked]}.`),
      slip('tm_sum_split', plus(a[asked], times([sign, 1], b[asked])), `You worked out ${asked} A ${sayOp} ${asked} B. ${WORDS[asked][0]!.toUpperCase()}${WORDS[asked].slice(1)} does not split that way.`),
      rootSlip(mine(pa, b, sign)),
      rootSlip(mine(a, pb, sign)),
    ]
  }

  const kind = asked === 'tan' ? 'tangent' : 'missing'
  return {
    title: `${{ sin: 'Sine', cos: 'Cosine', tan: 'Tangent' }[asked]} of a ${sign === 1 ? 'sum' : 'difference'}`,
    prompt: PROMPTS[prompt]!(given('A', A, a), given('B', B, b), `$${goal}$`),
    parts: [
      anglePart('a', 'A', A, kind),
      anglePart('b', 'B', B, kind),
      makePart(
        {
          id: 'c',
          label: `${asked}(A ${sayOp} B)`,
          ask: `Now find $${goal}$.`,
          kind: 'exact',
          answer: typed(result),
          hint: 'Type a fraction like 43/2, with its sign.',
          nudge: asked === 'tan' ? 'Write the tangent formula down first, with one sign on top and the other below. Then put your two tangents in.' : 'Write the formula down first, with the right sign in the middle. Then put your four ratios in, each with its sign.',
          ruleCard: asked === 'tan' ? 'tm-tan-sum' : 'tm-given',
          reveal,
          wrongNote: 'Compare your line with the formula, one factor at a time, signs included. Then check the fractions.',
        },
        slips,
      ),
    ],
    params: { asked, sign, qa: A.quadrant, qb: B.quadrant, variant: `${asked} of a ${sign === 1 ? 'sum' : 'difference'}` },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  // With both angles in Quadrant I there is no sign to watch, so that is rare.
  const [asked, where] = planOf(seed, { 'sin any': 32, 'cos any': 32, 'tan any': 21, 'sin first': 5.5, 'cos first': 5.5, 'tan first': 4 }).split(' ') as [Pair['asked'], string]
  const [one, two] = rng.shuffle([0, 1, 2, 3])
  const [qa, qb] = where === 'first' ? [1, 1] : rng.pick([1, 2, 3, 4].flatMap((x) => [1, 2, 3, 4].map((y) => [x, y])).slice(1))
  const angle = (triple: number, quadrant: number): Given => {
    const [x, y, z] = TRIPLES[triple]!
    return { known: rng.pick(['sin', 'cos'] as const), quadrant: quadrant as Quadrant, triangle: rng.chance(0.5) ? [x, y, z] : [y, x, z] }
  }
  return givenDraft({ asked, sign: rng.pick([1, -1] as const), A: angle(one!, qa!), B: angle(two!, qb!), prompt: rng.int(0, PROMPTS.length - 1) })
}

export const GIVEN: PartsTemplate = {
  id: 'tm.given',
  title: 'sin, cos or tan of A ± B from two triangles',
  description: 'From one ratio and the quadrant of each angle, find the missing ratios, then a sine, cosine or tangent of A + B or A − B.',
  draw,
}
