import { defineSatItems } from '../../define'
import { gcd, lin, mathTemplate, num, range, rat, type MathTemplateSpec, type MathWrong } from '../../math/kit'
import { texToPlain } from '../../rich'
import { finish, upper } from './data.helpers'
import { cutTriangle, drawnWhen, exteriorAngle, isoscelesExtended, parallelLines, shortDecimal, wholeBelow, type AnglePair } from './geometry.helpers'

const PAIRS: readonly (readonly [AnglePair, boolean])[] = [['corresponding', true], ['alternate interior', true], ['same-side interior', false]]

/** Undoing + b on both sides: "take 8 from both sides", "add 8 to both sides". */
const undo = (b: number) => (b < 0 ? `add $${-b}$ to both sides` : `take $${b}$ from both sides`)

const parallelSpec = {
  id: 'st.la-parallel',
  version: 1,
  title: 'Angles at parallel lines',
  level: 1,
  whole: true,
  space: { t: range(0, 2), a: range(2, 7), b: range(-9, 24), x: range(6, 30) },
  first: { t: 2, a: 4, b: -8, x: 15 },
  build: ({ t, a, b, x }: { t: number; a: number; b: number; x: number }) => {
    const v = a * x + b
    if (b === 0 || v < 35 || v > 145 || v === 90) return null
    const [pair, equal] = PAIRS[t]!
    const c = equal ? v : 180 - v
    const expr = lin(a, b)
    return {
      question: `In the figure, two parallel lines are cut by a third line. The angles marked $(${expr})^\\circ$ and $${c}^\\circ$ are ${pair} angles. What is the value of $x$?`,
      stimulus: parallelLines(pair, v, `(${texToPlain(expr)})°`, `${c}°`),
      answer: x,
      pool: [
        equal
          ? { value: rat(180 - c - b, a), slip: 'geo_congruent_as_same_side', why: 'These two angles match. They do not add to 180°.' }
          : { value: rat(c - b, a), slip: 'geo_same_side_congruent', why: 'Same-side interior angles add to 180°. They are not equal.' },
        { value: v, slip: 'st_other_question', why: 'That is the measure of the angle. The question asks for $x$.' },
        { value: rat(v + b, a), slip: 'term_across_sign', why: `$${expr} = ${v}$: ${undo(b)}.` },
        { value: a * x, slip: 'st_stopped_early', why: `That is $${a}x$. Divide by ${a}.` },
        { value: rat(v - a * b, a), slip: 'op_on_one_term', why: `Dividing $${expr} = ${v}$ by ${a} has to reach the $${num(b)}$ as well. ${upper(undo(b))} first.` },
        { value: rat(v, a), slip: 'st_part_left_out', why: `That divides ${v} by ${a} and leaves out the $${num(b)}$.` },
      ],
      solution: [
        equal ? `Equal angles: $${expr} = ${c}$.` : `They add to 180°: $${expr} = 180 - ${c} = ${v}$.`,
        `$${a}x = ${a * x}$, so $x = ${x}$.`,
      ],
    }
  },
} satisfies MathTemplateSpec<{ t: number[]; a: number[]; b: number[]; x: number[] }>

/** Most slips here end above x. Only numbers that leave two whole ones below it are drawn, or the smallest choice would mostly be right. */
const parallel = drawnWhen(parallelSpec, (_p, built) => wholeBelow(built) >= 2)

const exterior = mathTemplate({
  id: 'st.la-exterior',
  version: 1,
  title: 'An exterior angle',
  level: 1,
  show: 'decimal',
  space: { a: range(25, 85), b: range(25, 95) },
  first: { a: 65, b: 81 },
  build: ({ a, b }) => {
    const e = a + b
    if (a === b || e < 95 || e > 160 || 180 - e === a || 180 - e === b) return null
    return {
      question: `In triangle $ABC$, side $BC$ is extended to point $D$. The measure of angle $ACD$ is ${e}° and the measure of angle $A$ is ${a}°. What is the measure, in degrees, of angle $B$?`,
      stimulus: exteriorAngle(a, b),
      answer: b,
      pool: [
        { value: 180 - e, slip: 'geo_exterior_adjacent', why: 'That is the angle of the triangle at $C$. Go on to angle $B$.' },
        { value: 180 - a, slip: 'st_part_left_out', why: 'That is angles $B$ and $C$ together.' },
        { value: 360 - e - a, slip: 'st_shape_parts', why: 'The angles of a triangle add to 180°, and the exterior angle is not one of them.' },
        { value: rat(e, 2), slip: 'st_equal_parts', why: `Angles $A$ and $B$ add to ${e}°, but they are not equal: angle $A$ is ${a}°.` },
      ],
      solution: [`An exterior angle equals the two far angles together: $${e} = ${a} + B$.`, `$B = ${b}^\\circ$.`],
    }
  },
})

const cutSpec = {
  id: 'st.la-similar',
  version: 1,
  title: 'A line parallel to a side',
  level: 2,
  show: 'decimal',
  space: { ad: range(2, 12), db: range(2, 12), de: range(3, 24) },
  first: { ad: 7, db: 12, de: 7 },
  build: ({ ad, db, de }: { ad: number; db: number; de: number }) => {
    const ab = ad + db
    const bc = (de * ab) / ad
    if (ad === db || !Number.isInteger(bc)) return null
    return {
      question: `In triangle $ABC$, point $D$ is on side $AB$ and point $E$ is on side $AC$, and $DE$ is parallel to $BC$. $AD = ${ad}$, $DB = ${db}$ and $DE = ${de}$. What is the length of $BC$?`,
      stimulus: cutTriangle({ ad, db, bc, labels: { ad: String(ad), db: String(db), de: String(de) } }),
      answer: bc,
      pool: [
        { value: shortDecimal(rat(de * db, ad)), slip: 'geo_part_over_whole', why: `$AB$ is the whole side, $${ad} + ${db} = ${ab}$. Compare $AD$ with $AB$, not with $DB$.` },
        { value: de + db, slip: 'st_added_not_multiplied', why: `Similar triangles keep a ratio, ${ab} to ${ad}. They do not keep a difference.` },
        { value: shortDecimal(rat(de * ad, ab)), slip: 'geo_scale_factor_inverted', why: '$BC$ belongs to the larger triangle, so it is longer than $DE$.' },
        { value: shortDecimal(rat(de * ab, db)), slip: 'st_shape_parts', why: `Triangle $ADE$ has side $AD = ${ad}$. $DB$ is not a side of either triangle.` },
        { value: de * ab, slip: 'st_part_left_out', why: `That multiplies $DE$ by $AB = ${ab}$ but never divides by $AD = ${ad}$.` },
        { value: shortDecimal(rat(de * ab * ab, ad * ad)), slip: 'st_unit_power', why: `That uses the scale $\\frac{${ab}}{${ad}}$ twice, as for areas. A length uses it once.` },
      ],
      solution: [
        'Triangles $ADE$ and $ABC$ are similar.',
        `$\\frac{BC}{DE} = \\frac{AB}{AD} = \\frac{${ab}}{${ad}}$.`,
        `$BC = ${de} \\cdot \\frac{${ab}}{${ad}} = ${bc}$.`,
      ],
    }
  },
} satisfies MathTemplateSpec<{ ad: number[]; db: number[]; de: number[] }>

/** The figure is true to its numbers, so a triangle too flat or too narrow to read, or a D right beside A or B, is not drawn. */
const cut = drawnWhen(cutSpec, ({ ad, db, de }) => 5 * de >= 2 * ad && de <= 2 * ad && 3 * ad >= db && 3 * db >= ad)

const isosceles = mathTemplate({
  id: 'st.la-isosceles',
  version: 1,
  title: 'An isosceles triangle and a straight line',
  level: 2,
  show: 'decimal',
  space: { a: range(20, 140), w: [['ABC', 'A', 'B', 'C', 'D'], ['PQR', 'P', 'Q', 'R', 'S'], ['JKL', 'J', 'K', 'L', 'M']] },
  first: { a: 68, w: ['ABC', 'A', 'B', 'C', 'D'] },
  build: ({ a, w }) => {
    if (a % 2 !== 0 || a === 60 || a === 90) return null
    const [T, A, B, C, D] = w as [string, string, string, string, string]
    const base = (180 - a) / 2
    const pool: MathWrong[] = [
      { value: base, slip: 'st_stopped_early', why: `That is the angle of the triangle at $${C}$. Angle $${A}${C}${D}$ is next to it on the straight line.` },
      { value: 180 - a, slip: 'st_shape_parts', why: `That is both base angles together. Each one is ${base}°.` },
      { value: a, slip: 'geo_base_angles_wrong_vertex', why: `The equal angles are the ones opposite the equal sides, at $${B}$ and $${C}$.` },
      { value: 180 - a / 2, slip: 'st_shape_parts', why: `A base angle is not half of angle $${A}$. It is half of what angle $${A}$ leaves: $(180 - ${a}) \\div 2 = ${base}$.` },
      { value: rat(360 - base, 2), slip: 'st_step_count', why: `That halves twice. Each base angle is $(180 - ${a}) \\div 2 = ${base}$, and it is not halved again.` },
    ]
    // Angle A and angle B as a sum, with angle B taken as another angle A. Past 180° nobody would offer it.
    if (a < 90) pool.push({ value: 2 * a, slip: 'geo_base_angles_wrong_vertex', why: `Angle $${A}${C}${D}$ is angles $${A}$ and $${B}$ together, but angle $${B}$ is ${base}°, not ${a}°.` })
    return {
      question: `In triangle $${T}$, $${A}${B} = ${A}${C}$, and side $${B}${C}$ is extended past $${C}$ to point $${D}$. The measure of angle $${A}$ is ${a}°. What is the measure, in degrees, of angle $${A}${C}${D}$?`,
      stimulus: isoscelesExtended([A, B, C, D], a),
      answer: 180 - base,
      pool,
      solution: [`Base angles: $(180 - ${a}) \\div 2 = ${base}$.`, `Straight line: $180 - ${base} = ${180 - base}$.`],
    }
  },
})

const perimeter = mathTemplate({
  id: 'st.la-perimeter',
  version: 1,
  title: 'Perimeters of similar figures',
  level: 2,
  whole: true,
  space: { p: range(2, 9), q: range(2, 15), k: range(4, 15), s: [2, 3, 4] },
  first: { p: 2, q: 13, k: 10, s: 4 },
  build: ({ p, q, k, s }) => {
    const P = p * (k + s)
    if (p >= q || gcd(p, q) > 1 || P <= 2 * p * s) return null
    const [ab, de] = [p * s, q * s]
    const answer = q * (k + s)
    const scale = num(rat(q, p))
    return {
      question: `Triangle $ABC$ is similar to triangle $DEF$, with $A$ matching $D$ and $B$ matching $E$. $AB = ${ab}$, $DE = ${de}$, and the perimeter of triangle $ABC$ is ${P}. What is the perimeter of triangle $DEF$?`,
      answer,
      pool: [
        { value: P + de - ab, slip: 'st_added_not_multiplied', why: 'That adds the difference of one pair of sides. Every side is multiplied by the same number.' },
        { value: rat(P * q * q, p * p), slip: 'geo_perimeter_ratio_squared', why: 'Areas use the square of the scale factor. Perimeters use the scale factor itself.' },
        { value: rat(P * p, q), slip: 'geo_scale_factor_inverted', why: `$DEF$ is the larger triangle, so its perimeter is more than ${P}.` },
        { value: P + 3 * (de - ab), slip: 'st_added_not_multiplied', why: 'The three sides do not grow by equal amounts. They are multiplied by the same number.' },
        { value: P * de, slip: 'st_part_left_out', why: `That multiplies by $DE = ${de}$ but never divides by $AB = ${ab}$.` },
        { value: P * (de - ab), slip: 'st_wrong_operation', why: `The scale factor is $DE$ divided by $AB$, not $DE$ minus $AB$.` },
        { value: 3 * de, slip: 'st_equal_parts', why: `That takes all three sides of $DEF$ to be ${de}. Nothing says they are equal.` },
      ],
      solution: [`Scale factor: $\\frac{${de}}{${ab}} = ${scale}$.`, `$${P} \\cdot ${scale} = ${answer}$.`],
    }
  },
})

const area = mathTemplate({
  id: 'st.la-area',
  version: 1,
  title: 'Area cut off by a parallel line',
  level: 3,
  whole: true,
  space: { p: range(1, 5), q: range(1, 5), k: range(1, 12) },
  first: { p: 1, q: 2, k: 4 },
  build: ({ p, q, k }) => {
    const T = p * p * k
    if (gcd(p, q) > 1 || T < 4) return null
    const side = p + q
    const whole = side * side * k
    return {
      question: `In triangle $ABC$, point $D$ is on side $AB$ and point $E$ is on side $AC$, and $DE$ is parallel to $BC$. The ratio of $AD$ to $DB$ is ${p} to ${q}, and the area of triangle $ADE$ is ${T} square units. What is the area, in square units, of quadrilateral $DBCE$?`,
      stimulus: cutTriangle({ ad: p, db: q, bc: 1.2 * side, shaded: true }),
      answer: whole - T,
      pool: [
        { value: whole, slip: 'st_stopped_early', why: `That is the whole triangle $ABC$. Take away triangle $ADE$, ${T}.` },
        { value: rat(T * q, p), slip: 'geo_area_ratio_not_squared', why: `Lengths are in the ratio ${p} to ${side}, so areas are in the ratio ${p * p} to ${side * side}.` },
        { value: q * q * k, slip: 'geo_part_over_whole', why: `$DB$ is not a side of a similar triangle. Compare $AD$ with $AB$: ${p} to ${side}.` },
        { value: rat(T * side, p), slip: 'st_unit_power', why: `$${p === 1 ? side : `\\frac{${side}}{${p}}`}$ is the scale for lengths. Square it for areas.` },
        { value: whole + T, slip: 'st_wrong_operation', why: `Triangle $ADE$ is a part of triangle $ABC$. Take its area away from ${whole}. Do not add it.` },
      ],
      solution: [
        `Triangles $ADE$ and $ABC$ are similar, with sides in the ratio ${p} to ${side}.`,
        p === 1 ? `Areas: 1 to ${side * side}, so $ABC$ has area ${whole}.` : `Areas: ${p * p} to ${side * side}, so $ABC$ has area $${T} \\cdot \\frac{${side * side}}{${p * p}} = ${whole}$.`,
        `$${whole} - ${T} = ${whole - T}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'geo.lines-angles-triangles', templates: [parallel, exterior, cut, isosceles, perimeter, area].map(finish) })
