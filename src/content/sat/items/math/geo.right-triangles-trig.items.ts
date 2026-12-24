import { defineSatItems } from '../../define'
import { lin, mathTemplate, num, range, rat, ratDiv, type MathBuild, type MathTemplate, type MathWrong } from '../../math/kit'
import { finish } from './data.helpers'
import { equilateral, rightTriangle, root3Tex, shortDecimal, sizedTemplate, wholeBelow } from './geometry.helpers'

/** Whole-number right triangles, the two legs first. */
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]] as const

/** The legs and the hypotenuse of a triple times k, the legs the other way round when f is 1. */
function triangle(t: number, k: number, f: number): [number, number, number] {
  const [a, b, h] = TRIPLES[t]!
  return f ? [b * k, a * k, h * k] : [a * k, b * k, h * k]
}

const LEGS: readonly ((h: number, a: number) => string)[] = [
  (h, a) => `A ${h}-foot ramp rises ${a} feet. The ramp, the ground and the rise form a right triangle. How many feet along the ground does the ramp reach?`,
  (h, a) => `A ${h}-meter cable runs from the top of a pole to a point on level ground. The pole is ${a} meters tall. How many meters is that point from the foot of the pole?`,
  (h, a) => `In a right triangle, the hypotenuse is ${h} and one leg is ${a}. What is the length of the other leg?`,
]

const side = mathTemplate({
  id: 'st.rt-side',
  version: 1,
  title: 'A missing side',
  level: 1,
  show: 'decimal',
  space: { t: range(0, 5), k: range(1, 5), f: [0, 1], c: range(0, 2) },
  first: { t: 2, k: 2, f: 0, c: 0 },
  build: ({ t, k, f, c }) => {
    const [a, b, h] = triangle(t, k, f)
    if (h > 65 || (c === 0 && 2 * a >= h)) return null
    return {
      question: LEGS[c]!(h, a),
      answer: b,
      pool: [
        { value: h - a, slip: 'st_wrong_operation', why: `Square first: $${h}^2 - ${a}^2$, not $${h} - ${a}$.` },
        { value: b * b, slip: 'trig_side_not_rooted', why: 'That is the square of the leg. Take the square root.' },
        { value: rat(b * b, 2), slip: 'st_wrong_operation', why: 'A square root is not half. Find the number whose square it is.' },
        { value: rat(Math.floor(Math.sqrt(h * h + a * a) * 10 + 0.5), 10), slip: 'trig_pythag_added', why: `${h} is the longest side already, so subtract: $${h}^2 - ${a}^2$.` },
        { value: a, slip: 'st_equal_parts', why: `That is the leg you are given. Nothing says the two legs are equal.` },
        { value: rat(h, 2), slip: 'st_special_triangle', why: `A leg is half of the hypotenuse only in a 30-60-90 triangle. Use $${h}^2 - ${a}^2$ here.` },
      ],
      solution: [`$${a}^2 + b^2 = ${h}^2$.`, `$b^2 = ${h * h} - ${a * a} = ${b * b}$.`, `$b = ${b}$.`],
    }
  },
})

const ratio = mathTemplate({
  id: 'st.rt-ratio',
  version: 1,
  title: 'Sine, cosine or tangent from the sides',
  level: 1,
  space: { t: range(0, 5), k: range(1, 5), f: [0, 1], w: ['sin', 'cos', 'tan'], n: [['A', 'B', 'C'], ['P', 'Q', 'R'], ['J', 'K', 'L']] },
  first: { t: 0, k: 4, f: 0, w: 'cos', n: ['A', 'B', 'C'] },
  build: ({ t, k, f, w, n }) => {
    const [opp, adj, hyp] = triangle(t, k, f)
    if (hyp > 65) return null
    const [A, B, C] = n as [string, string, string]
    const values = { sin: rat(opp, hyp), cos: rat(adj, hyp), tan: rat(opp, adj) }
    const answer = values[w]
    const upsideDown = ratDiv(rat(1), answer)
    const pool: Record<typeof w, MathWrong[]> = {
      sin: [
        { value: values.cos, slip: 'trig_opposite_adjacent_swapped', why: `${adj} is next to angle $${A}$. The side across from $${A}$ is ${opp}.` },
        { value: values.tan, slip: 'st_trig_ratio', why: `That is the tangent. The sine has the hypotenuse, ${hyp}, on the bottom.` },
        { value: upsideDown, slip: 'trig_hypotenuse_as_leg', why: 'The hypotenuse goes on the bottom, so the value is less than 1.' },
      ],
      cos: [
        { value: values.sin, slip: 'trig_opposite_adjacent_swapped', why: `${opp} is across from angle $${A}$. The side next to $${A}$ is ${adj}.` },
        { value: values.tan, slip: 'st_trig_ratio', why: `That is the tangent. The cosine has the hypotenuse, ${hyp}, on the bottom.` },
        { value: upsideDown, slip: 'trig_hypotenuse_as_leg', why: 'The hypotenuse goes on the bottom, so the value is less than 1.' },
      ],
      tan: [
        { value: upsideDown, slip: 'trig_opposite_adjacent_swapped', why: `Tangent is opposite over adjacent: ${opp} over ${adj}.` },
        { value: values.sin, slip: 'st_trig_ratio', why: `That is the sine. The tangent does not use the hypotenuse, ${hyp}.` },
        { value: values.cos, slip: 'st_trig_ratio', why: `That is the cosine. The tangent does not use the hypotenuse, ${hyp}.` },
      ],
    }
    return {
      question: `In triangle $${A}${B}${C}$, angle $${C}$ is a right angle, $${B}${C} = ${opp}$, $${A}${C} = ${adj}$ and $${A}${B} = ${hyp}$. What is the value of $\\${w} ${A}$?`,
      stimulus: rightTriangle([A, B, C], opp, adj, hyp),
      answer,
      pool: pool[w],
      solution: [`From angle $${A}$: opposite ${opp}, adjacent ${adj}, hypotenuse ${hyp}.`, `$\\${w} ${A} = ${num(answer)}$.`],
    }
  },
})

interface Cofunction {
  a: number
  b: number
  c: number
  d: number
  x: number
}

function cofunctionBuild({ a, b, c, d, x }: Cofunction): MathBuild | null {
  const first = a * x + b
  if ((a + c) * x + b + d !== 90 || a === c || b === 0 || d === 0) return null
  if (first < 5 || first > 85 || first === 45) return null
  const [one, two] = [lin(a, b), lin(c, d)]
  const rest = 90 - b - d
  return {
    question: `The angles $(${one})^\\circ$ and $(${two})^\\circ$ are both acute, and $\\sin(${one})^\\circ = \\cos(${two})^\\circ$. What is the value of $x$?`,
    answer: x,
    pool: [
      { value: rat(180 - b - d, a + c), slip: 'geo_comp_supp_swapped', why: 'Sine and cosine match for angles that add to 90°, not to 180°.' },
      { value: rat(d - b, a - c), slip: 'st_cofunction_set_equal', why: 'Equal angles would need sin = cos, which happens only at 45°. Here the two angles add to 90°.' },
      { value: first, slip: 'st_other_question', why: 'That is the measure of one of the angles. The question asks for $x$.' },
      { value: rest, slip: 'st_stopped_early', why: `That is $${a + c}x$. Divide by ${a + c}.` },
      { value: rat(45 - b, a), slip: 'st_equal_parts', why: `That makes $(${one})^\\circ$ equal to 45°. The two angles add to 90°, but nothing says each is half of it.` },
      { value: rat(90 + b + d, a + c), slip: 'term_across_sign', why: `$${a + c}x ${b + d < 0 ? '-' : '+'} ${Math.abs(b + d)} = 90$: moved to the other side, the ${Math.abs(b + d)} changes its sign.` },
    ],
    solution: [
      'The sine of an angle equals the cosine of its complement, so the angles add to 90°.',
      `$${one} + ${two} = 90$, so $${a + c}x = ${rest}$.`,
      `$x = ${x}$.`,
    ],
  }
}

const D = range(-9, 30)

/** d follows from the other four: drawn freely, four sets in a thousand would work. */
const cofunctionDraw = mathTemplate({
  id: 'st.rt-cofunction',
  version: 1,
  title: 'Sine of one angle, cosine of another',
  level: 3,
  whole: true,
  space: { a: range(1, 7), b: range(-9, 30), c: range(1, 7), x: range(4, 25) },
  first: { a: 5, b: 30, c: 2, x: 6 },
  build: ({ a, b, c, x }) => {
    const d = 90 - (a + c) * x - b
    const built = D.includes(d) ? cofunctionBuild({ a, b, c, d, x }) : null
    // With fewer whole wrong values below x the right choice would mostly be the first or the second.
    return built && wholeBelow(built) >= 2 ? built : null
  },
})

const cofunction = {
  ...cofunctionDraw,
  space: { ...cofunctionDraw.space, d: D },
  first: { ...cofunctionDraw.first, d: 18 },
  build: cofunctionBuild,
} as unknown as MathTemplate

const equal = sizedTemplate({
  id: 'st.rt-equilateral',
  version: 1,
  title: 'Area of an equilateral triangle',
  level: 2,
  formats: ['mc'],
  space: { s: range(4, 60, 2), u: ['centimeters', 'inches', 'meters', 'feet'] },
  first: { s: 42, u: 'centimeters' },
  build: ({ s, u }) => {
    const half = s / 2
    const height = root3Tex(half)
    const right = root3Tex((s * s) / 4)
    const pool: MathWrong[] = [
      { value: `$${root3Tex((s * s) / 2)}$`, slip: 'geo_area_not_halved', why: `A triangle is half of base times height: ½ · $${s} \\cdot ${height}$.` },
      { value: `$${(s * s) / 2}$`, slip: 'geo_slant_as_height', why: `The side is slanted. The height is $${height}$, not ${s}.` },
      { value: `$${height}$`, slip: 'st_stopped_early', why: 'That is the height. Multiply by half of the base.' },
    ]
    if (s % 4 === 0) pool.push({ value: `$${root3Tex((s * s) / 8)}$`, slip: 'st_shape_parts', why: `Take one half once. The $${height}$ is the full height, so the area is ½ · $${s} \\cdot ${height}$.` })
    pool.push(
      { value: `$${(s * s) / 4}$`, slip: 'st_part_left_out', why: `That uses ${half} for the height. The height is the longer leg of a 30-60-90 triangle, $${height}$.` },
      { value: `$${3 * s}$`, slip: 'geo_perimeter_for_area', why: 'That is the distance around the triangle. The question asks for the area.' },
    )
    return {
      question: `Each side of an equilateral triangle is ${s} ${u} long. What is the area of the triangle, in square ${u}?`,
      stimulus: equilateral(s),
      answer: `$${right}$`,
      pool,
      solution: [`The height cuts the base in half: a 30-60-90 triangle with short leg ${half}.`, `Height: $${height}$.`, `Area: ½ · $${s} \\cdot ${height} = ${right}$.`],
    }
  },
})

const scaled = mathTemplate({
  id: 'st.rt-similar',
  version: 1,
  title: 'Tangent carries over to a similar triangle',
  level: 3,
  show: 'decimal',
  space: { t: range(0, 5), f: [0, 1], m: range(2, 12), n: [['A', 'B', 'C', 'D', 'E', 'F'], ['P', 'Q', 'R', 'X', 'Y', 'Z']] },
  first: { t: 0, f: 1, m: 3, n: ['A', 'B', 'C', 'D', 'E', 'F'] },
  build: ({ t, f, m, n }) => {
    const [p, q, h] = triangle(t, 1, f)
    if (h * m > 150) return null
    const [A, B, C, X, Y, Z] = n as [string, string, string, string, string, string]
    const tan = num(rat(p, q))
    const long = h * m
    return {
      question: `Triangles $${A}${B}${C}$ and $${X}${Y}${Z}$ are similar, with $${A}$ matching $${X}$, $${B}$ matching $${Y}$, and right angles at $${C}$ and $${Z}$. The value of $\\tan ${A}$ is $${tan}$, and $${X}${Y} = ${long}$. What is the length of $${Y}${Z}$?`,
      answer: p * m,
      pool: [
        { value: q * m, slip: 'trig_opposite_adjacent_swapped', why: `$${Y}${Z}$ is across from angle $${X}$, so it matches the ${p} in $${tan}$.` },
        { value: p, slip: 'st_part_left_out', why: `With legs ${p} and ${q} the hypotenuse is ${h}. Here it is ${long}, which is ${m} times as long.` },
        { value: shortDecimal(rat(long * p, q)), slip: 'st_trig_ratio', why: `$${X}${Y}$ is the hypotenuse. The ratio of $${Y}${Z}$ to the hypotenuse is $${num(rat(p, h))}$, not $${tan}$.` },
        { value: p + long - h, slip: 'st_added_not_multiplied', why: `From ${h} to ${long} the hypotenuse is multiplied by ${m}. The leg is multiplied by ${m} too, not made ${long - h} longer.` },
        { value: long - q * m, slip: 'st_wrong_operation', why: `That is the hypotenuse minus the other leg, $${long} - ${q * m}$. In a right triangle the squares subtract, not the sides.` },
      ],
      solution: [
        `Similar triangles have equal angles, so $\\tan ${X} = ${tan}$.`,
        `Legs ${p} and ${q} go with a hypotenuse of $\\sqrt{${p * p} + ${q * q}} = ${h}$.`,
        `Scale: $${long} \\div ${h} = ${m}$, so $${Y}${Z} = ${p} \\cdot ${m} = ${p * m}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'geo.right-triangles-trig', templates: [side, ratio, equal, cofunction, scaled].map(finish) })
