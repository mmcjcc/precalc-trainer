import { defineSatItems } from '../../define'
import { gcd, lin, mathTemplate, num, paren, point, range, rat, ratDiv, ratNeg, terms, toRat, type MathWrong, type Num } from '../../math/kit'
import { finish } from './data.helpers'
import { centralAngle, piTex, sizedTemplate } from './geometry.helpers'

/** (x - 5)^2 + (y + 1)^2 */
const circle = (h: number, k: number) => `(${lin(1, -h)})^2 + (${lin(1, -k, 'y')})^2`

const read = mathTemplate({
  id: 'st.ci-read',
  version: 1,
  title: 'Center and radius',
  level: 1,
  formats: ['mc'],
  space: { h: range(-9, 9), k: range(-9, 9), r: range(2, 12) },
  first: { h: -5, k: 6, r: 2 },
  build: ({ h, k, r }) => {
    if (h * k === 0 || Math.abs(h) === Math.abs(k)) return null
    const both = (x: number, y: number, size: number) => `Center $${point(x, y)}$, radius ${size}`
    return {
      question: `What are the center and the radius of the circle $${circle(h, k)} = ${r * r}$?`,
      answer: both(h, k, r),
      pool: [
        { value: both(-h, -k, r), slip: 'geo_center_signs_flipped', why: `$${lin(1, -h)}$ is 0 at $x = ${h}$. The center has the opposite signs.` },
        { value: both(h, k, r * r), slip: 'geo_radius_unsquared', why: `The right side is the square of the radius: $\\sqrt{${r * r}} = ${r}$.` },
        { value: both(k, h, r), slip: 'gf_swapped_coordinates', why: 'The number with $x$ comes first in the center.' },
      ],
      solution: [`$${lin(1, -h)} = 0$ at $${h}$ and $${lin(1, -k, 'y')} = 0$ at $${k}$.`, `$\\sqrt{${r * r}} = ${r}$.`],
    }
  },
})

const complete = mathTemplate({
  id: 'st.ci-complete',
  version: 1,
  title: 'Radius by completing the square',
  level: 3,
  show: 'decimal',
  space: { h: range(-9, 9), k: range(-9, 9), r: range(2, 12) },
  first: { h: -2, k: 9, r: 9 },
  build: ({ h, k, r }) => {
    const c = h * h + k * k - r * r
    if (h * k === 0 || c === 0 || r === Math.abs(c)) return null
    const xs = terms([1, 'x^2'], [-2 * h, 'x'])
    const ys = terms([1, 'y^2'], [-2 * k, 'y'])
    return {
      question: `What is the radius of the circle $${terms([1, 'x^2'], [1, 'y^2'], [-2 * h, 'x'], [-2 * k, 'y'], [c, ''])} = 0$ in the $xy$-plane?`,
      answer: r,
      pool: [
        { value: r * r, slip: 'geo_radius_unsquared', why: 'That is the square of the radius. Take the square root.' },
        { value: 2 * r, slip: 'geo_diameter_for_radius', why: 'That is the diameter.' },
        { value: Math.abs(h) + Math.abs(k), slip: 'st_power_covers', why: `Half of each middle coefficient has to be squared: $${paren(h)}^2$ and $${paren(k)}^2$.` },
        { value: Math.abs(c), slip: 'st_power_covers', why: 'The constant is not the square of the radius until both squares are complete.' },
        { value: Math.abs(h), slip: 'st_other_question', why: `$${h}$ is the $x$-coordinate of the center.` },
        { value: Math.abs(k), slip: 'st_other_question', why: `$${k}$ is the $y$-coordinate of the center.` },
        { value: rat(r, 2), slip: 'geo_circle_diameter_as_radius', why: `$\\sqrt{${r * r}} = ${r}$ is the radius already, not the diameter. Do not halve it.` },
      ],
      solution: [
        `Group: $${xs}$ and $${ys}$. Add ${h * h} and ${k * k} to both sides.`,
        `$${circle(h, k)} = ${-c} + ${h * h} + ${k * k} = ${r * r}$.`,
        `Radius: $\\sqrt{${r * r}} = ${r}$.`,
      ],
    }
  },
})

const arc = mathTemplate({
  id: 'st.ci-arc',
  version: 1,
  title: 'Arc length from the circumference',
  level: 1,
  whole: true,
  space: { t: [30, 36, 40, 45, 60, 72, 80, 90, 100, 108, 120, 135, 140, 144, 150, 160], k: range(2, 15) },
  first: { t: 60, k: 13 },
  build: ({ t, k }) => {
    const g = gcd(t, 360)
    const [top, bottom] = [t / g, 360 / g]
    const C = bottom * k
    const v = top * k
    const part = num(rat(t, 360))
    const pool: MathWrong[] = [
      { value: C - v, slip: 'geo_major_minor_swapped', why: `That is the other arc, the one for ${360 - t}°.` },
      { value: 2 * v, slip: 'st_turn_size', why: 'A full circle is 360°, not 180°.' },
      { value: t, slip: 'geo_arc_measure_for_length', why: 'That is the measure in degrees. The question asks for a length.' },
      { value: rat(v, 2), slip: 'st_shape_parts', why: `${C} is already the whole way around. Do not halve it.` },
    ]
    if (top > 1) pool.push({ value: k, slip: 'st_stopped_early', why: `That is $\\frac{1}{${bottom}}$ of the circle. The arc is $${part}$ of it.` })
    pool.push({ value: Math.round(C / (2 * Math.PI)), slip: 'st_stopped_early', why: `That is about the length of the radius, $${C} \\div 2\\pi$. The arc is $${part}$ of the ${C}, and the radius is not needed.` })
    if (top === 1) pool.push({ value: bottom, slip: 'st_other_question', why: `That is how many arcs of ${t}° fit around the circle. The question asks how long one of them is.` })
    return {
      question: `A circle has a circumference of ${C} centimeters. What is the length, in centimeters, of an arc of the circle with a central angle of ${t}°?`,
      stimulus: centralAngle(t),
      answer: v,
      pool,
      solution: [`Fraction of the circle: $\\frac{${t}}{360} = ${part}$.`, `$${part} \\cdot ${C} = ${v}$.`],
    }
  },
})

const sector = sizedTemplate({
  id: 'st.ci-sector',
  version: 1,
  title: 'Area of a sector',
  level: 2,
  formats: ['mc'],
  space: { r: range(3, 30), t: [30, 40, 45, 60, 72, 80, 90, 100, 120, 135, 150, 160, 200, 210, 225, 240, 270] },
  first: { r: 8, t: 90 },
  build: ({ r, t }) => {
    const whole = r * r
    const v = (t * whole) / 360
    if (!Number.isInteger(v)) return null
    const pi = (n: Num) => `$${piTex(n)}$`
    const part = num(rat(t, 360))
    return {
      question: `A circle has a radius of ${r} inches. What is the area, in square inches, of a sector of the circle with a central angle of ${t}°?`,
      stimulus: centralAngle(t, r),
      answer: pi(v),
      pool: [
        { value: pi(rat(2 * t * r, 360)), slip: 'geo_arc_sector_swapped', why: 'That is the length of the arc. The area uses $\\pi r^2$.' },
        { value: pi(whole), slip: 'geo_sector_fraction_left_off', why: `That is the whole circle. Take $${part}$ of it.` },
        { value: pi(2 * v), slip: 'st_turn_size', why: 'A full circle is 360°, not 180°.' },
        { value: pi(rat(t * r, 360)), slip: 'geo_circle_radius_not_squared', why: `The area of a circle uses $r^2 = ${whole}$, not $r$.` },
        { value: pi(whole - v), slip: 'geo_major_minor_swapped', why: `That is the rest of the circle, the sector for ${360 - t}°.` },
      ],
      solution: [`Whole circle: $${whole}\\pi$.`, `Fraction: $\\frac{${t}}{360} = ${part}$.`, `$${part} \\cdot ${whole}\\pi = ${piTex(v)}$.`],
    }
  },
})

/** 35π/36 as one fraction, π on top. */
const piOver = (q: Num) => {
  const { n, d } = toRat(q)
  const top = n === 1 ? '\\pi' : `${n}\\pi`
  return d === 1 ? top : `\\frac{${top}}{${d}}`
}

const radians = mathTemplate({
  id: 'st.ci-radians',
  version: 1,
  title: 'Degrees to radians',
  level: 1,
  formats: ['mc'],
  space: { t: range(10, 355, 5).filter((t) => t % 90 !== 0 && t !== 60) },
  first: { t: 175 },
  build: ({ t }) => {
    const turned = rat(180, t)
    const right = piOver(rat(t, 180))
    return {
      question: `An angle has a measure of ${t}°. What is its measure in radians?`,
      answer: `$${right}$`,
      pool: [
        { value: `$${piOver(rat(t, 360))}$`, slip: 'st_turn_size', why: '$\\pi$ radians is half a turn, 180°, not 360°.' },
        { value: `$${piOver(rat(t, 90))}$`, slip: 'st_turn_size', why: '$\\pi$ radians is 180°. A right angle, 90°, is $\\frac{\\pi}{2}$.' },
        // The thin space keeps the bottom together when the fraction is read out on one line: 36/(35 π), not 36/35π.
        { value: `$\\frac{${turned.n}}{${turned.d === 1 ? '\\pi' : `${turned.d}\\,\\pi`}}$`, slip: 'trig_conversion_inverted', why: 'Going to radians, $\\pi$ goes on top and 180 on the bottom.' },
      ],
      solution: ['180° is $\\pi$ radians.', `$\\frac{${t}}{180} = ${num(rat(t, 180))}$, so ${t}° = $${right}$.`],
    }
  },
})

const STEPS = [-12, -8, -6, -5, -4, -3, 3, 4, 5, 6, 8, 12]

const tangent = mathTemplate({
  id: 'st.ci-tangent',
  version: 1,
  title: 'A line tangent to a circle',
  level: 3,
  space: { h: range(-6, 6), k: range(-6, 6), u: STEPS, v: STEPS },
  first: { h: 5, k: 6, u: -5, v: -12 },
  build: ({ h, k, u, v }) => {
    if (![25, 100, 169].includes(u * u + v * v)) return null
    const m = rat(v, u)
    const flipped = ratDiv(rat(1), m)
    const slope = ratNeg(flipped)
    return {
      question: `A circle in the $xy$-plane has its center at $${point(h, k)}$. A line is tangent to the circle at the point $${point(h + u, k + v)}$. What is the slope of the line?`,
      answer: slope,
      pool: [
        { value: m, slip: 'st_parallel_for_perp', why: 'That is the slope of the radius. The tangent line is perpendicular to it.' },
        { value: ratNeg(m), slip: 'geo_perp_sign_only', why: 'You changed the sign of the radius’s slope. Flip the fraction too.' },
        { value: flipped, slip: 'geo_perp_reciprocal_only', why: 'You flipped the radius’s slope. Change its sign too.' },
      ],
      solution: [`Slope of the radius: $${v} \\div ${paren(u)} = ${num(m)}$.`, `Perpendicular: $${num(slope)}$.`],
    }
  },
})

export default defineSatItems({ skill: 'geo.circles', templates: [read, arc, radians, sector, complete, tangent].map(finish) })
