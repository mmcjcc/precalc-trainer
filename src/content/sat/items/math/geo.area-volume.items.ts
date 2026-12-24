import { defineSatItems } from '../../define'
import { gcd, mathTemplate, num, range, rat, say, type MathTemplateSpec, type MathWrong, type Num } from '../../math/kit'
import { finish } from './data.helpers'
import { drawnWhen, piTex, sizedTemplate } from './geometry.helpers'

const big = (v: number) => say(v, { commas: true })

const BORDER: readonly ((L: number, W: number, w: number) => string)[] = [
  (L, W, w) => `A rectangular pool is ${L} meters by ${W} meters. A walkway ${w} ${w === 1 ? 'meter' : 'meters'} wide goes all the way around it. What is the area of the walkway, in square meters?`,
  (L, W, w) => `A photo ${L} inches by ${W} inches has a frame ${w} ${w === 1 ? 'inch' : 'inches'} wide on every side. What is the area of the frame, in square inches?`,
  (L, W, w) => `A garden ${L} feet by ${W} feet is surrounded by a gravel path ${w} ${w === 1 ? 'foot' : 'feet'} wide. What is the area of the path, in square feet?`,
]

const path = mathTemplate({
  id: 'st.av-path',
  version: 1,
  title: 'A border around a rectangle',
  level: 2,
  space: { L: range(8, 30), W: range(6, 24), w: [1, 2, 3, 4], c: range(0, 2) },
  first: { L: 22, W: 20, w: 1, c: 0 },
  build: ({ L, W, w, c }) => {
    if (L <= W) return null
    const [outL, outW] = [L + 2 * w, W + 2 * w]
    const [outside, inside] = [outL * outW, L * W]
    return {
      question: BORDER[c]!(L, W, w),
      answer: outside - inside,
      pool: [
        { value: (L + w) * (W + w) - inside, slip: 'st_shape_parts', why: `The border is on both sides, so each length grows by $2 \\cdot ${w} = ${2 * w}$.` },
        { value: 2 * (L + W) * w, slip: 'st_part_left_out', why: `That leaves out the four corner squares, ${w} by ${w} each.` },
        { value: outside, slip: 'geo_region_not_subtracted', why: `That is the whole outside rectangle. Take away the inside, ${inside}.` },
        { value: inside, slip: 'st_other_question', why: 'That is the area inside the border. The question asks for the border.' },
        { value: 2 * w * (outL + outW), slip: 'st_shape_parts', why: `Four strips as long as the outside edges cover each corner twice. Each corner square, ${w} by ${w}, counts once.` },
      ],
      solution: [`Outside: ${outL} by ${outW}, area ${outside}.`, `Inside: ${inside}.`, `Difference: ${outside - inside}.`],
    }
  },
})

const TIMES: Record<number, string> = { 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times' }
const PLOTS = [['field', 'meters'], ['poster', 'inches'], ['patio', 'feet']] as const

const rect = mathTemplate({
  id: 'st.av-rect',
  version: 1,
  title: 'Area from a perimeter',
  level: 1,
  space: { k: [2, 3, 4, 5, 6], w: range(3, 25), c: range(0, 2) },
  first: { k: 4, w: 23, c: 2 },
  build: ({ k, w, c }) => {
    const P = 2 * (k + 1) * w
    const [thing, unit] = PLOTS[c]!
    const long = k * w
    return {
      question: `The length of a rectangular ${thing} is ${TIMES[k]!} its width. Its perimeter is ${P} ${unit}. What is its area, in square ${unit}?`,
      answer: long * w,
      pool: [
        { value: 4 * long * w, slip: 'st_shape_parts', why: `The perimeter has two lengths and two widths: $${2 * (k + 1)}w = ${P}$.` },
        { value: w * w, slip: 'st_power_covers', why: `The area is length times width, $${long} \\cdot ${w}$, not width times width.` },
        { value: long, slip: 'st_other_question', why: 'That is the length. Multiply by the width for the area.' },
        { value: (k + 1) * w * w, slip: 'st_shape_parts', why: `Half the perimeter, ${long + w}, is the length and the width together. The length alone is ${long}.` },
        { value: long + w, slip: 'st_wrong_operation', why: `That is the length plus the width. For the area, multiply them: $${long} \\cdot ${w}$.` },
      ],
      solution: [`Width $w$, length $${k}w$: $${2 * (k + 1)}w = ${P}$, so $w = ${w}$.`, `Length ${long}.`, `$${long} \\cdot ${w} = ${long * w}$.`],
    }
  },
})

const CANS = [['can', 'centimeters'], ['candle', 'centimeters'], ['storage tank', 'feet']] as const
const pi = (v: Num) => `$${piTex(v)}$`

const cylinder = sizedTemplate({
  id: 'st.av-cylinder',
  version: 1,
  title: 'Volume of a cylinder',
  level: 1,
  formats: ['mc'],
  space: { r: range(2, 12), h: range(3, 25), c: range(0, 2) },
  first: { r: 11, h: 25, c: 0 },
  build: ({ r, h, c }) => {
    if (r === 2 || h === r) return null
    const [thing, unit] = CANS[c]!
    return {
      question: `A ${thing} is a right circular cylinder with a diameter of ${2 * r} ${unit} and a height of ${h} ${unit}. What is its volume, in cubic ${unit}?`,
      answer: pi(r * r * h),
      pool: [
        { value: pi(4 * r * r * h), slip: 'geo_circle_diameter_as_radius', why: `The formula uses the radius, half of ${2 * r}.` },
        { value: pi(2 * r * h), slip: 'st_shape_parts', why: 'That is the area of the curved side. Volume is base area times height.' },
        { value: pi(r * h), slip: 'geo_circle_radius_not_squared', why: `The base is a circle of area $\\pi \\cdot ${r}^2 = ${r * r}\\pi$.` },
        { value: pi(2 * r * r * h), slip: 'st_shape_parts', why: 'A cylinder has two bases, but its volume is one base area times the height.' },
        { value: pi(2 * r * (r + h)), slip: 'st_other_question', why: 'That is the surface area: two circles and the curved side. The question asks for the volume.' },
      ],
      solution: [`Radius: $${2 * r} \\div 2 = ${r}$.`, `Base area: $${r * r}\\pi$.`, `$${r * r}\\pi \\cdot ${h} = ${r * r * h}\\pi$.`],
    }
  },
})

const SILOS = [['A silo', 'feet'], ['A glass jar', 'centimeters']] as const

const silo = sizedTemplate({
  id: 'st.av-silo',
  version: 1,
  title: 'A cylinder with a half sphere on top',
  level: 3,
  formats: ['mc'],
  space: { r: [3, 6, 9, 12], h: range(5, 40), c: range(0, 1) },
  first: { r: 3, h: 31, c: 0 },
  build: ({ r, h, c }) => {
    if (h === r) return null
    const [thing, unit] = SILOS[c]!
    const [tube, dome] = [r * r * h, (2 * r ** 3) / 3]
    return {
      question: `${thing} has the shape of a right circular cylinder with half of a sphere on top. The cylinder has a radius of ${r} ${unit} and a height of ${h} ${unit}, and the half sphere has the same radius. What is the total volume, in cubic ${unit}?`,
      answer: pi(tube + dome),
      pool: [
        { value: pi(tube + 2 * dome), slip: 'st_shape_parts', why: 'That adds a whole sphere. Only half of one is on top.' },
        { value: pi(tube), slip: 'st_part_left_out', why: 'That is the cylinder alone. Add the half sphere.' },
        { value: pi(tube + (2 * r * r) / 3), slip: 'st_power_covers', why: `A sphere’s volume uses $r^3 = ${r ** 3}$, not $r^2 = ${r * r}$.` },
        { value: pi(tube + r ** 3), slip: 'st_shape_parts', why: `That treats the top as a cylinder ${r} ${unit} high. Half a sphere fills only two thirds of that.` },
        { value: pi(tube + r ** 3 / 3), slip: 'st_shape_parts', why: `That treats the top as a cone ${r} ${unit} high. Half a sphere holds twice as much as that cone.` },
      ],
      solution: [
        `Cylinder: $\\pi \\cdot ${r * r} \\cdot ${h} = ${tube}\\pi$.`,
        `Half sphere: $\\frac{2}{3}\\pi \\cdot ${r ** 3} = ${dome}\\pi$.`,
        `Total: $${tube + dome}\\pi$.`,
      ],
    }
  },
})

const similarSpec = {
  id: 'st.av-similar',
  version: 1,
  title: 'Similar solids',
  level: 3,
  whole: true,
  space: { p: [1, 2, 3, 4, 5], q: [2, 3, 4, 5, 6], k: range(1, 12), s: [['cones', 'cone'], ['cylinders', 'cylinder'], ['pyramids', 'pyramid']] },
  first: { p: 1, q: 3, k: 9, s: ['cylinders', 'cylinder'] },
  build: ({ p, q, k, s }) => {
    if (p >= q || gcd(p, q) > 1) return null
    const [many, one] = s
    const V = p ** 3 * k
    const answer = q ** 3 * k
    const [length, area, volume] = [rat(q, p), rat(q * q, p * p), rat(q ** 3, p ** 3)]
    const cube = p === 1 ? `${q}^3` : `\\left(${num(length)}\\right)^3`
    const pool: MathWrong[] = [
      { value: rat(V * q * q, p * p), slip: 'st_unit_power', why: `$${num(area)}$ is the scale for areas. Volumes scale by the cube of $${num(length)}$.` },
      { value: rat(V * q, p), slip: 'st_unit_power', why: `$${num(length)}$ is the scale for lengths. Cube it for volumes.` },
      { value: rat(V * q ** 6, p ** 6), slip: 'geo_scale_from_areas_not_rooted', why: `Take the square root of the area ratio first: $${num(length)}$.` },
      { value: V + q * q - p * p, slip: 'st_added_not_multiplied', why: 'Similar figures grow by multiplying, not by adding.' },
      { value: rat(3 * V * q, p), slip: 'st_power_covers', why: `The volume scale is $${cube}$, which means three factors of $${num(length)}$, not $3 \\cdot ${num(length)}$.` },
      { value: rat(V * q ** 4, p ** 4), slip: 'st_unit_power', why: `That squares the area scale. Volumes scale by the cube of the length scale, $${num(length)}$.` },
    ]
    if (p > 1) pool.push({ value: V * q ** 3, slip: 'st_part_left_out', why: `That multiplies by ${q ** 3} but never divides by ${p ** 3}. The volume scale is $${num(volume)}$.` })
    return {
      question: `Two right ${many!} are similar. The surface areas of the smaller and the larger ${one!} are in the ratio ${p * p} to ${q * q}. The volume of the smaller ${one!} is ${big(V)} cubic inches. What is the volume of the larger ${one!}, in cubic inches?`,
      answer,
      pool,
      solution: [`Length scale: $\\sqrt{${num(area)}} = ${num(length)}$.`, `Volume scale: $${cube} = ${num(volume)}$.`, `$${V} \\cdot ${num(volume)} = ${answer}$.`],
    }
  },
} satisfies MathTemplateSpec<{ p: number[]; q: number[]; k: number[]; s: string[][] }>

/** Every size is given in cubic inches, so a volume of 1 is not drawn. */
const similar = drawnWhen(similarSpec, ({ p, k }) => p * k > 1)

const cube = mathTemplate({
  id: 'st.av-cube',
  version: 1,
  title: 'Volume of a cube from its surface',
  level: 2,
  space: { s: range(2, 40), c: range(0, 1) },
  first: { s: 14, c: 1 },
  build: ({ s, c }) => {
    if (s === 3 || s === 6) return null
    const S = 6 * s * s
    return {
      question:
        c === 0
          ? `The surface area of a cube is ${big(S)} square centimeters. What is the volume of the cube, in cubic centimeters?`
          : `It takes ${big(S)} square inches of paper to cover a cube exactly, with no overlap. What is the volume of the cube, in cubic inches?`,
      answer: s ** 3,
      pool: [
        { value: s * s, slip: 'st_stopped_early', why: 'That is the area of one face.' },
        { value: s, slip: 'st_other_question', why: 'That is the length of one edge. Cube it for the volume.' },
        { value: 3 * s, slip: 'st_power_covers', why: `$${s}^3$ means $${s} \\cdot ${s} \\cdot ${s}$, not $3 \\cdot ${s}$.` },
        { value: 6 * s ** 3, slip: 'st_shape_parts', why: `Divide by the 6 faces first. One face has area ${s * s}.` },
        { value: s ** 4, slip: 'st_shape_parts', why: `That multiplies the area of a face by itself. Multiply it by the length of an edge, ${s}.` },
      ],
      solution: [`One face: $${S} \\div 6 = ${s * s}$.`, `Edge: $\\sqrt{${s * s}} = ${s}$.`, `Volume: $${s}^3 = ${s ** 3}$.`],
    }
  },
})

export default defineSatItems({ skill: 'geo.area-volume', templates: [rect, cylinder, path, cube, silo, similar].map(finish) })
