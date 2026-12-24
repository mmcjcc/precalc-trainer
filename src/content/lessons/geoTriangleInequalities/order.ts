/**
 * gti.order: the longest side is across from the largest angle.
 *
 * What the words always hold: "m∠A = 48°", "AB = 9", "m∠A = (5x − 5)°", and for two triangles on a shared side all six
 * angles, "m∠ABD = 62°". The last part says "from shortest to longest", "the longest side" and so on.
 */
import { makePart, planOf } from '@/content/parts/build'
import { DEGREES_HINT, frac, pretty, signed } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import { sharedFigure, triangleFigure, type Labels } from './figures'
import { across, at, bar, beside, deg, degrees, facts, lin, linTex, linText, measure, ORDERS, rad, SCALE_NOTE, SCALE_NOTE_AFTER, triangle, TRIANGLES, type Lin, type Tri } from './write'

type Triple = readonly [number, number, number]

export interface Telling {
  names: Tri
  /** The list runs from large to small, or the smallest is asked for. */
  down?: boolean
  opening?: number
  /** Turns the order in which the choices are shown. */
  shuffle?: number
  look?: number
  /** The angles that the triangle is drawn with before she answers. */
  shape?: Triple
}

/**
 * The first picture has a shape of its own, so that the order cannot be read off it. The true one comes after the last
 * part, with `found` as its labels where there is more to show by then.
 */
function pictures({ names, look = 0, shape = [58, 65, 57] }: Telling, angles: Triple, labels: Labels, found: Labels = labels): { figures?: PartsFigure[]; givens?: string[]; after: { figureAfter?: PartsFigure } } {
  const figure = triangleFigure(names, shape, labels, look, SCALE_NOTE)
  const after = figure && triangleFigure(names, angles, found, look, 'It is drawn to scale.')
  return { ...(figure ? { figures: [figure], givens: [after ? SCALE_NOTE_AFTER : SCALE_NOTE] } : {}), after: after ? { figureAfter: after } : {} }
}
const rank = (values: readonly number[]): number[] => values.map((_, i) => i).sort((p, q) => values[p]! - values[q]!)

// --- lists ------------------------------------------------------------------------------------------------------

/**
 * The four lists: the right one, the list that pairs each angle with a side beside it, and both of them backwards. So
 * the choices are two pairs of mirror images, and nothing in them says which pair or which end is right.
 */
function lists(right: readonly string[], besides: readonly string[], write: (s: string) => string, shuffle: number): { choices: PartChoice[]; idOf: (list: readonly string[]) => string } {
  const all = [right, [...right].reverse(), besides, [...besides].reverse()]
  const idOf = (list: readonly string[]) => list.join('-')
  return { choices: makeRng(mixSeed(shuffle, 0x3c1)).shuffle(all).map((l) => ({ id: idOf(l), text: l.map((s) => `$${write(s)}$`).join(', ') })), idOf }
}

const REVERSED = 'You started the list at the wrong end.'

export function sidesDraft(t: Telling, angles: Triple, given: readonly [number, number]): PartsDraft {
  const { names, down = false, opening = 0, shuffle = 0 } = t
  const [i, j] = given
  const k = 3 - i - j
  const order = down ? rank(angles).reverse() : rank(angles)
  const right = order.map((v) => across(names, v))
  const besides = order.map((v) => beside(names, v))
  const { choices, idOf } = lists(right, besides, bar, shuffle)
  const [p, q] = [`${measure(names[i]!)} = ${degrees(angles[i]!)}`, `${measure(names[j]!)} = ${degrees(angles[j]!)}`]
  const openings = [`In $${triangle(names)}$, $${p}$ and $${q}$.`, `Two angles of $${triangle(names)}$ are known: $${p}$ and $${q}$.`, `A sail has the shape of $${triangle(names)}$, with $${p}$ and $${q}$.`]
  const { after, ...drawn } = pictures(t, angles, { angles: [0, 1, 2].map((v) => (v === k ? undefined : `${angles[v]}°`)) }, { angles: angles.map((v) => `${v}°`) })
  return {
    title: 'From angles to sides',
    prompt: openings[opening % openings.length]!,
    ...drawn,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Third angle',
          ask: `Find $${measure(names[k]!)}$.`,
          kind: 'exact',
          answer: String(angles[k]),
          angle: 'deg',
          unit: '°',
          hint: DEGREES_HINT,
          nudge: 'What do the three angles of every triangle add up to?',
          ruleCard: 'gti-angle',
          reveal: [`$180 - ${angles[i]} - ${angles[j]} = ${angles[k]}$, so $${measure(names[k]!)} = ${degrees(angles[k]!)}$.`],
          wrongNote: 'Take both given angles away from 180°.',
        },
        [{ id: 'gti_angles_only_added', answer: String(angles[i]! + angles[j]!), witness: 'That is the two given angles together. The third angle is what is left of 180°.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Order of the sides',
          ask: `List the sides from ${down ? 'longest to shortest' : 'shortest to longest'}.`,
          kind: 'choice',
          answer: idOf(right),
          choices,
          layout: 'stack',
          nudge: 'Put the three angles in order first. Then find the side that belongs to each of them.',
          ruleCard: 'gti-order',
          reveal: [`From ${down ? 'largest to smallest' : 'smallest to largest'}, the angles are ${facts(order.map((v) => `\\angle ${names[v]}`))}.`, `The sides across from them, in the same order, are ${facts(right.map(bar))}.`],
          wrongNote: 'Take the angles one at a time. Which side does not touch that angle?',
          ...after,
        },
        [
          { id: 'gti_side_beside_angle', answer: idOf(besides), witness: 'You matched each angle with a side that touches it.' },
          { id: 'gti_order_reversed', answer: idOf([...right].reverse()), witness: REVERSED },
        ],
      ),
    ],
    params: { a: angles[0], b: angles[1], c: angles[2], variant: 'sides' },
  }
}

const solidAngles = ([a, b, c]: Triple): [number, number, number] => {
  const one = (x: number, y: number, z: number) => deg(Math.acos((y * y + z * z - x * x) / (2 * y * z)))
  return [one(a, b, c), one(b, c, a), one(c, a, b)]
}

/** `sides[i]` is the side across from vertex i. */
export function anglesDraft(t: Telling, sides: Triple): PartsDraft {
  const { names, down = false, opening = 0, shuffle = 0 } = t
  const order = down ? rank(sides).reverse() : rank(sides)
  const right = order.map((v) => names[v]!)
  // The vertex whose beside-side is this one.
  const besides = order.map((v) => names[[0, 1, 2].find((w) => beside(names, w) === across(names, v))!]!)
  const { choices, idOf } = lists(right, besides, (v) => `\\angle ${v}`, shuffle)
  const lengths = (unit: string) => facts([2, 0, 1].map((v) => `${across(names, v)} = ${sides[v]}${unit}`))
  const openings = [`In $${triangle(names)}$, ${lengths('')}.`, `The sides of $${triangle(names)}$ are ${lengths('')}.`, `Three buoys $${names[0]}$, $${names[1]}$ and $${names[2]}$ mark a triangle on a lake, with ${lengths('\\text{ km}')}.`]
  const { after, ...drawn } = pictures(t, solidAngles(sides), { sides: sides.map(String) })
  return {
    title: 'From sides to angles',
    prompt: openings[opening % openings.length]!,
    ...drawn,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Order of the angles',
          ask: `List the angles from ${down ? 'largest to smallest' : 'smallest to largest'}.`,
          kind: 'choice',
          answer: idOf(right),
          choices,
          layout: 'stack',
          nudge: 'Put the three sides in order first. Then find the angle that belongs to each of them.',
          ruleCard: 'gti-order',
          reveal: [`From ${down ? 'longest to shortest' : 'shortest to longest'}, the sides are ${facts(order.map((v) => `${across(names, v)} = ${sides[v]}`))}.`, `The angles across from them, in the same order, are ${facts(right.map((v) => `\\angle ${v}`))}.`],
          wrongNote: 'Take the sides one at a time. Which angle does that side not touch?',
          ...after,
        },
        [
          { id: 'gti_side_beside_angle', answer: idOf(besides), witness: 'You matched each side with an angle at one of its ends.' },
          { id: 'gti_order_reversed', answer: idOf([...right].reverse()), witness: REVERSED },
        ],
      ),
    ],
    params: { a: sides[0], b: sides[1], c: sides[2], variant: 'angles' },
  }
}

// --- angles in x ------------------------------------------------------------------------------------------------

export function algebraDraft(t: Telling, e: readonly [Lin, Lin, Lin]): PartsDraft {
  const { names, down = false, opening = 0 } = t
  const [k, c] = [e[0].a + e[1].a + e[2].a, e[0].b + e[1].b + e[2].b]
  const x = (180 - c) / k
  const angles = e.map((l) => at(l, x)) as [number, number, number]
  const order = rank(angles)
  const [most, least] = down ? [order[0]!, order[2]!] : [order[2]!, order[0]!]
  const given = facts(e.map((l, i) => `${measure(names[i]!)} = (${linTex(l)})^\\circ`))
  const openings = [`In $${triangle(names)}$, ${given}.`, `The angles of $${triangle(names)}$ are ${given}.`]
  const answer = across(names, most)
  const { after, ...drawn } = pictures(t, angles, { angles: e.map((l) => `(${pretty(linText(l))})°`) }, { angles: angles.map((v) => `${v}°`) })
  return {
    title: down ? 'The shortest side' : 'The longest side',
    prompt: openings[opening % openings.length]!,
    ...drawn,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'x',
          ask: 'Find $x$.',
          kind: 'exact',
          answer: frac(180 - c, k),
          hint: 'Type the number, like 43 or x = 43.',
          nudge: 'What do the three angles add up to? That gives one equation.',
          ruleCard: 'gti-angle',
          reveal: [`Add the three angles: $${linTex(lin(k, c))} = 180$.`, ...(c === 0 ? [] : [`$${k}x = 180 ${signed(-c).trim()} = ${180 - c}$`]), `$x = ${180 - c} \\div ${k} = ${x}$`],
          wrongNote: 'Add the x-terms, then the plain numbers. Watch their signs, and set the sum equal to 180.',
        },
        [
          { id: 'term_across_sign', answer: frac(180 + c, k), witness: 'The plain number crossed the equals sign and kept its sign.' },
          { id: 'geo_interior_sum_n180', answer: frac(540 - c, k), witness: 'You used 180° for each of the three angles. All three together add up to 180°.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: down ? 'Shortest side' : 'Longest side',
          ask: `Which side is the ${down ? 'shortest' : 'longest'}?`,
          kind: 'choice',
          answer,
          choices: [2, 0, 1].map((v) => across(names, v)).map((s) => ({ id: s, text: `$${bar(s)}$` })),
          nudge: 'Put your value of x into each expression to get the three angles. Which angle do you need?',
          ruleCard: 'gti-order',
          reveal: [
            `${e.map((l, i) => `$${measure(names[i]!)} = ${l.a === 1 ? '' : `${l.a} \\cdot `}${x}${signed(l.b)} = ${angles[i]}$`).join(', ')}.`,
            `The ${down ? 'smallest' : 'largest'} angle is $\\angle ${names[most]}$, and the side across from it is $${bar(answer)}$.`,
          ],
          wrongNote: `Work out all three angles, and pick the ${down ? 'smallest' : 'largest'}. Which side does not touch it?`,
          ...after,
        },
        [
          { id: 'gti_side_beside_angle', answer: beside(names, most), witness: `That side touches the ${down ? 'smallest' : 'largest'} angle.` },
          { id: 'gti_order_reversed', answer: across(names, least), witness: `That side is across from the ${down ? 'largest' : 'smallest'} angle.` },
        ],
      ),
    ],
    params: { x, a: angles[0], b: angles[1], c: angles[2], variant: 'algebra' },
  }
}

// --- two triangles on a shared side -------------------------------------------------------------------------------

export type Four = readonly [string, string, string, string]

/** The five segments with their lengths when the shared one is 1. `one` is [at A, ABD, ADB], `two` is [at C, CBD, CDB]. */
export function fiveSegments([A, B, C, D]: Four, one: Triple, two: Triple): { name: string; length: number }[] {
  const s = (d: number) => Math.sin(rad(d))
  const name = (p: string, q: string) => [p, q].sort().join('')
  return [
    { name: name(A, B), length: s(one[2]) / s(one[0]) },
    { name: name(B, C), length: s(two[2]) / s(two[0]) },
    { name: name(C, D), length: s(two[1]) / s(two[0]) },
    { name: name(A, D), length: s(one[1]) / s(one[0]) },
    { name: name(B, D), length: 1 },
  ]
}

export interface SharedTelling {
  names: Four
  opening?: number
  shape?: readonly [number, number, number, number]
  look?: number
}

export function sharedDraft(t: SharedTelling, one: Triple, two: Triple): PartsDraft | null {
  const { names, opening = 0, shape = [58, 52, 50, 60], look = 0 } = t
  const [A, B, C, D] = names
  const figure = sharedFigure(names, one, two, shape, look)
  if (!figure) return null
  const five = fiveSegments(names, one, two)
  const [AB, BC, CD, AD, BD] = five.map((s) => s.name) as [string, string, string, string, string]
  const byLength = [...five].sort((p, q) => q.length - p.length)
  const longest = byLength[0]!.name
  const triangles = [
    { apex: A, angles: one, sides: [BD, AD, AB] as const, name: `\\triangle ${A}${B}${D}`, vertices: [A, `${A}${B}${D}`, `${A}${D}${B}`] as const },
    { apex: C, angles: two, sides: [BD, CD, BC] as const, name: `\\triangle ${C}${B}${D}`, vertices: [C, `${C}${B}${D}`, `${C}${D}${B}`] as const },
  ]
  const wide = triangles.map((g) => g.angles.indexOf(Math.max(...g.angles)))
  // The widest angle of the whole figure, and the two sides that touch it.
  const top = Math.max(...one) > Math.max(...two) ? 0 : 1
  const widest = { across: triangles[top]!.sides[wide[top]!]!, touching: triangles[top]!.sides.filter((_, i) => i !== wide[top]) }
  const said = triangles.map((g) => `In $${g.name}$, ${facts(g.vertices.map((v, i) => `${measure(v)} = ${degrees(g.angles[i]!)}`))}.`)
  const openings = [`$${bar(BD)}$ cuts quadrilateral $${names.join('')}$ into two triangles.`, `Two triangles share the side $${bar(BD)}$.`]
  const winner = triangles.findIndex((g) => g.sides[0] !== longest && (g.sides as readonly string[]).includes(longest))
  const list = (n: number) => `In $${triangles[n]!.name}$ the largest angle is $\\angle ${triangles[n]!.vertices[wide[n]!]}$, so $${bar(triangles[n]!.sides[wide[n]!]!)}$ is the longest side there.`
  const over = winner < 0 ? 0 : winner
  return {
    title: 'The longest of five segments',
    prompt: `${openings[opening % openings.length]!} ${said.join(' ')}`,
    figures: [figure],
    givens: [SCALE_NOTE],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Longest segment',
          ask: 'Which of the five segments is the longest?',
          kind: 'choice',
          answer: longest,
          choices: [AB, BC, CD, AD, BD].map((s) => ({ id: s, text: `$${bar(s)}$` })),
          nudge: 'Find the longest side of each triangle by itself. Which segment lets you compare the two triangles?',
          ruleCard: 'gti-shared',
          reveal: [list(1 - over), list(over), winner < 0 ? `$${bar(BD)}$ is the longest side of both triangles, so it is the longest of the five.` : `So $${longest} > ${BD}$, and $${bar(BD)}$ is longer than the other sides of the other triangle. The longest of the five is $${bar(longest)}$.`],
          wrongNote: 'Work with one triangle at a time. Then compare the longest side of each through the side they share.',
        },
        [
          widest.across !== longest && { id: 'gti_across_triangles', answer: widest.across, witness: 'That side is across from the largest angle of the whole figure. It is the longest side of its own triangle only.' },
          ...widest.touching.map((s): PartTrap => ({ id: 'gti_side_beside_angle', answer: s, witness: 'That side touches the largest angle of the figure.' })),
          { id: 'gti_order_reversed', answer: byLength[4]!.name, witness: 'That one is the shortest of the five.' },
        ],
      ),
    ],
    params: { one: one.join(','), two: two.join(','), variant: 'shared' },
  }
}

// --- the draw -----------------------------------------------------------------------------------------------------

/** Every set of three angles from 25° to 110°, at least 4° apart, smallest first. */
const ANGLES: readonly Triple[] = Array.from({ length: 36 }, (_, i) => i + 25).flatMap((a) => Array.from({ length: 90 }, (_, i): Triple => [a, a + 4 + i, 180 - 2 * a - 4 - i])).filter(([, b, c]) => c >= b + 4 && c <= 110)

/** Every set of three lengths from 5 to 24 whose angles are from 25° to 110° and at least 4° apart, shortest first. */
const LENGTHS: readonly Triple[] = Array.from({ length: 20 }, (_, i) => i + 5).flatMap((c) =>
  Array.from({ length: c - 5 }, (_, i) => i + 5).flatMap((b) =>
    Array.from({ length: b - 5 }, (_, i): Triple => [i + 5, b, c]).filter((s) => {
      if (s[0] + b <= c) return false
      const [p, q, r] = solidAngles(s)
      return p >= 25 && r <= 110 && q - p >= 4 && r - q >= 4
    }),
  ),
)

const FOURS: readonly Four[] = ['ABCD', 'EFGH', 'JKLM', 'PQRS', 'RSTU', 'WXYZ', 'KLMN'].map((s) => [...s] as unknown as Four)

const mixed = (rng: Rng, s: Triple): Triple => {
  const o = rng.pick(ORDERS)
  return [s[o[0]]!, s[o[1]]!, s[o[2]]!]
}

/** ax + b with the given value at x, a from 1 to 8 and a number that is neither missing nor huge. */
function expression(rng: Rng, value: number, x: number): Lin | null {
  const fits = Array.from({ length: 8 }, (_, i) => i + 1).filter((a) => value !== a * x && Math.abs(value - a * x) <= 40)
  if (fits.length === 0) return null
  const a = rng.pick(fits)
  return lin(a, value - a * x)
}

function drawAlgebra(rng: Rng, seed: number, t: Telling): PartsDraft | null {
  const [low, mid, high] = rng.pick(ANGLES)
  // The side beside the angle that counts has to be the middle one, or it would be the slip of the wrong end as well.
  const most = rng.int(0, 2)
  const angles: number[] = []
  angles[most] = t.down ? low : high
  angles[(most + 2) % 3] = mid
  angles[(most + 1) % 3] = t.down ? high : low
  // From the seed and not from the try: small numbers fit more expressions. Not 7 or 24, which catalog examples print.
  const x = makeRng(mixSeed(seed, 0x6b1d)).intExcept(5, 25, [7, 24])
  const e = angles.map((v) => expression(rng, v, x))
  return e.every((l) => l !== null) ? algebraDraft(t, e as unknown as [Lin, Lin, Lin]) : null
}

function drawShared(rng: Rng, seed: number): PartsDraft | null {
  const names = rng.pick(FOURS)
  const both = makeRng(mixSeed(seed, 0x5e7)).chance(0.22)
  for (let k = 0; k < 400; k++) {
    const pair: [Triple, Triple] = [mixed(rng, rng.pick(ANGLES)), mixed(rng, rng.pick(ANGLES))]
    const [one, two] = rng.chance(0.5) ? pair : [pair[1], pair[0]]
    if (one[1] + two[1] > 170 || one[2] + two[2] > 170 || Math.max(...one) === Math.max(...two)) continue
    const five = fiveSegments(names, one, two)
    const byLength = [...five].sort((p, q) => q.length - p.length)
    if (byLength[0]!.length < 1.05 * byLength[1]!.length || byLength[3]!.length < 1.02 * byLength[4]!.length) continue
    const shared = five[4]!.name
    if (both) {
      if (byLength[0]!.name !== shared) continue
    } else {
      // The shared side is the longest of one triangle, lies across from the largest angle of all, and still is not the longest.
      const top = Math.max(...one) > Math.max(...two) ? one : two
      if (byLength[0]!.name === shared || top[0] !== Math.max(...top)) continue
    }
    const shape = [rng.int(52, 62), rng.int(52, 62), rng.int(52, 62), rng.int(52, 62)] as const
    return sharedDraft({ names, opening: rng.int(0, 1), shape, look: rng.int(0, 19) }, one, two)
  }
  return null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { sides: 25, angles: 25, algebra: 25, shared: 25 })
  const [one, two] = [rng.int(53, 66), rng.int(53, 66)]
  const t: Telling = { names: rng.pick(TRIANGLES), down: rng.chance(0.5), opening: rng.int(0, 5), shuffle: rng.int(1, 1e6), look: rng.int(0, 19), shape: [one, two, 180 - one - two] }
  if (variant === 'sides') {
    const [i, j] = rng.pick(ORDERS)
    return sidesDraft(t, mixed(rng, rng.pick(ANGLES)), i < j ? [i, j] : [j, i])
  }
  if (variant === 'angles') return anglesDraft(t, mixed(rng, rng.pick(LENGTHS)))
  return variant === 'algebra' ? drawAlgebra(rng, seed, t) : drawShared(rng, seed)
}

export const ORDER: PartsTemplate = {
  id: 'gti.order',
  title: 'Longest side, largest angle',
  description: 'Order the sides of a triangle by its angles and the angles by its sides, in one triangle and in two that share a side.',
  draw,
}
