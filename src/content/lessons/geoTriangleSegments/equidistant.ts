/**
 * gts.equidistant: a point on a perpendicular bisector or an angle bisector, the circumcenter and the incenter.
 *
 * What the words always hold: "PA = 4x + 3" for a length in x, "AB = 30" for a known one, "at D" for the foot of a
 * perpendicular, and "Find OC." in the last part.
 */
import { makePart, planOf } from '@/content/parts/build'
import { frac, pretty, radical, tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { GeoAngleMark, GeoSegment } from '@/shared/types'
import { clearFigure, smallestAngle, TURNS, type P2, type Sketch } from './figures'
import { fit } from './segments'
import { at, bar, facts, freeLetter, linTex, linText, meet, pickNames, pickX, putIn, signSlips, solveSteps, type Lin } from './write'

const ROOT_HINT = 'Type a whole number like 43, or a simplest radical like 3√11.'

const polar = (r: number, degrees: number, from: P2 = { x: 0, y: 0 }): P2 => ({ x: from.x + r * Math.cos((degrees * Math.PI) / 180), y: from.y + r * Math.sin((degrees * Math.PI) / 180) })

const angleAt = (v: P2, a: P2, b: P2): number => {
  const turn = (Math.abs(Math.atan2(a.y - v.y, a.x - v.x) - Math.atan2(b.y - v.y, b.x - v.x)) * 180) / Math.PI
  return Math.min(turn, 360 - turn)
}

const withFigure = (sketches: readonly Sketch[], look: number) => {
  const figure = clearFigure(sketches, look)
  return figure ? { figures: [figure] } : {}
}

// --- a point on a bisector ----------------------------------------------------------------------------------------

export interface OnBisector {
  /** The point, and what it is equally far from: two ends, or the two feet on the sides of an angle. */
  point: string
  ends: readonly [string, string]
  /** For an angle: its vertex, and a point on each side beyond the feet. */
  angle?: { vertex: string; sides: readonly [string, string] }
  lengths: readonly [Lin, Lin]
  /** Which of the two lengths is asked for. */
  asked: 0 | 1
  opening: number
  look: number
  /** How wide it is drawn: half the segment against the length, or half the angle in degrees. */
  wide: number
}

function bisectorFigure(o: OnBisector, value: number): Sketch {
  const labels = o.lengths.map((e) => pretty(linText(e))) as [string, string]
  if (!o.angle) {
    const [m, h] = [o.wide * value, value * Math.sqrt(1 - o.wide ** 2)]
    return {
      points: { [o.ends[0]]: { x: -m, y: 0 }, [o.ends[1]]: { x: m, y: 0 }, [o.point]: { x: 0, y: h }, mid: { x: 0, y: 0 } },
      silent: ['mid'],
      segments: [
        { from: o.ends[0], to: 'mid', ticks: 1 },
        { from: 'mid', to: o.ends[1], ticks: 1 },
        { from: o.point, to: o.ends[0], label: labels[0] },
        { from: o.point, to: o.ends[1], label: labels[1] },
      ],
      angles: [{ vertex: 'mid', from: o.point, to: o.ends[1], right: true }],
      lines: [{ through: ['mid', o.point] }],
      outline: [o.ends[0], o.ends[1], o.point],
      aria: `Segment ${o.ends.join('')} with its perpendicular bisector. Point ${o.point} is on that line, joined to ${o.ends[0]} and to ${o.ends[1]}.`,
    }
  }
  const { vertex, sides } = o.angle
  const out = value / Math.sin((o.wide * Math.PI) / 180)
  const foot = value / Math.tan((o.wide * Math.PI) / 180)
  const far = Math.max(foot * 1.45, foot + value * 0.5)
  return {
    points: { [vertex]: { x: 0, y: 0 }, [o.point]: { x: out, y: 0 }, [o.ends[0]]: polar(foot, o.wide), [o.ends[1]]: polar(foot, -o.wide), [sides[0]]: polar(far, o.wide), [sides[1]]: polar(far, -o.wide) },
    segments: [
      { from: o.point, to: o.ends[0], label: labels[0] },
      { from: o.point, to: o.ends[1], label: labels[1] },
      { from: vertex, to: sides[0] },
      { from: vertex, to: sides[1] },
      { from: vertex, to: o.point },
    ],
    angles: [
      { vertex: o.ends[0], from: o.point, to: vertex, right: true },
      { vertex: o.ends[1], from: o.point, to: vertex, right: true },
    ],
    outline: [vertex, o.ends[0], o.point, o.ends[1]],
    aria: `Angle ${sides[0]}${vertex}${sides[1]} with its bisector. From point ${o.point} on the bisector, perpendicular segments go to ${o.ends[0]} on one side and to ${o.ends[1]} on the other.`,
  }
}

export function onBisectorDraft(o: OnBisector): PartsDraft {
  const [p, q] = o.lengths
  const x = meet(p, q)
  if (!x || x[1] !== 1) throw new Error('gts.equidistant: x is not whole')
  const value = at(p, x[0])
  const names = o.ends.map((e) => o.point + e) as [string, string]
  const name = names[o.asked]
  const given = facts([`${names[0]} = ${linTex(p)}`, `${names[1]} = ${linTex(q)}`])
  const angle = o.angle && `${o.angle.sides[0]}${o.angle.vertex}${o.angle.sides[1]}`
  const place = o.angle
    ? [
        `Point $${o.point}$ is on the bisector of $\\angle ${angle}$. $${bar(names[0])} \\perp ${bar(o.angle.vertex + o.angle.sides[0])}$ at $${o.ends[0]}$, and $${bar(names[1])} \\perp ${bar(o.angle.vertex + o.angle.sides[1])}$ at $${o.ends[1]}$.`,
        `The bisector of $\\angle ${angle}$ passes through $${o.point}$. $${bar(names[0])} \\perp ${bar(o.angle.vertex + o.angle.sides[0])}$ at $${o.ends[0]}$, and $${bar(names[1])} \\perp ${bar(o.angle.vertex + o.angle.sides[1])}$ at $${o.ends[1]}$.`,
      ]
    : [`Point $${o.point}$ is on the perpendicular bisector of $${bar(o.ends.join(''))}$.`, `The perpendicular bisector of $${bar(o.ends.join(''))}$ passes through $${o.point}$.`]
  return {
    title: o.angle ? 'On an angle bisector' : 'On a perpendicular bisector',
    prompt: `${place[o.opening % place.length]!} Here ${given}.`,
    ...withFigure([bisectorFigure(o, value)], o.look),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Value of x',
          ask: 'Find $x$.',
          kind: 'exact',
          answer: frac(...x),
          hint: 'Type the number, like 43 or x = 43.',
          nudge: o.angle ? 'What do you know about a point on the bisector of an angle, and its distances to the two sides?' : 'What do you know about a point on the perpendicular bisector of a segment, and its distances to the two ends?',
          ruleCard: 'gts-equidistant',
          reveal: [`$${o.point}$ is the same distance from both ${o.angle ? 'sides of the angle' : 'ends of the segment'}, so $${names[0]} = ${names[1]}$.`, ...solveSteps(p, q)],
          wrongNote: `Write one equation from the place of ${o.point}, and solve it. Then put your x back into both expressions and compare.`,
        },
        signSlips(p, q),
      ),
      makePart(
        {
          id: 'b',
          label: `Length of ${name}`,
          ask: `Find $${name}$.`,
          kind: 'exact',
          answer: `${value}`,
          hint: 'Type a length, like 43.',
          nudge: 'Which expression stands for this length? Put your x into it.',
          ruleCard: 'gts-equidistant',
          reveal: [`$${name} = ${putIn(o.lengths[o.asked], x[0])} = ${value}$`],
          wrongNote: `Use the expression for ${name}, and multiply before you add or subtract.`,
        },
        [{ id: 'geo_answered_x', answer: `${x[0]}`, witness: 'That is x itself. Put it back into the expression to get the length.' }],
      ),
    ],
    params: { variant: o.angle ? 'angle' : 'perp', p: linText(p), q: linText(q), asked: o.asked },
  }
}

// --- a right triangle at a center ----------------------------------------------------------------------------------

/** √n as it is typed. */
const root = (n: number): string => radical(1, n)
const rootTex = (n: number): string => tex(root(n))

/** "√(20² + 15²) = √625 = 25" */
const rootWork = (n: number, p: number, sign: '+' | '-', q: number): string => `\\sqrt{${p}^2 ${sign} ${q}^2} = \\sqrt{${n}}${root(n) === `√${n}` ? '' : ` = ${rootTex(n)}`}`

export interface Circum {
  /** The side with the known length, and the vertex across from it. */
  side: readonly [string, string]
  far: string
  center: string
  mid: string
  /** The whole side. */
  ab: number
  /** The other length: from the center to the midpoint, or to a vertex (the nearer one of the side, or the far one). */
  known: { to: 'mid' | 'near' | 'far'; length: number }
  opening: number
  look: number
  /** Where on the circle the far vertex is drawn, in degrees from the point across from the middle of the side. */
  turn: number
}

/** Whether the triangle can be read with its far vertex there: no needle, and no radius that nearly runs along a side. */
function circumReads(half: number, om: number, radius: number, turn: number): boolean {
  const [A, B, C]: P2[] = [{ x: -half, y: -om }, { x: half, y: -om }, polar(radius, 90 + turn)]
  return smallestAngle(A!, B!, C!) >= 16 && [angleAt(A!, B!, C!), angleAt(B!, A!, C!)].every((v) => Math.abs(v - 90) >= 10)
}

/** The problem says nothing about where the far vertex is, so it may move along the circle until the label has room. */
const circumFigures = (o: Circum, om: number, radius: number): Sketch[] =>
  [o.turn, 12, -12, 24, -24, 36, -36, 48, -48].filter((turn, i) => i === 0 || circumReads(o.ab / 2, om, radius, turn)).map((turn, i) => ({
    ...circumFigure({ ...o, turn }, om, radius),
    // A circle is equally large however it is turned, so more turns would find little that these do not.
    turns: i === 0 ? TURNS : [0, 90],
  }))

function circumFigure(o: Circum, om: number, radius: number): Sketch {
  const [A, B] = o.side
  const half = o.ab / 2
  const [toMid, toVertex] = o.known.to === 'mid' ? [`${om}`, undefined] : [undefined, `${o.known.length}`]
  // Of the radii only the one that is given or asked is drawn; the other ones are hers to add.
  const end = o.known.to === 'near' ? A : o.far
  return {
    points: { [o.center]: { x: 0, y: 0 }, [A]: { x: -half, y: -om }, [B]: { x: half, y: -om }, [o.far]: polar(radius, 90 + o.turn), [o.mid]: { x: 0, y: -om } },
    segments: [
      // The label of the whole side would stand at its middle, on the other segment. The prompt has that length.
      { from: A, to: B },
      { from: B, to: o.far },
      { from: o.far, to: A },
      { from: o.center, to: o.mid, ...(toMid ? { label: toMid } : {}) },
      { from: o.center, to: end, ...(toVertex ? { label: toVertex } : {}) },
    ],
    outline: [A, B, o.far],
    circle: { center: o.center, r: radius },
    aria: `Triangle ${[A, B, o.far].sort().join('')} in a circle with center ${o.center}. Segments join ${o.center} to ${o.mid}, the midpoint of side ${A}${B}, and to ${end}.`,
  }
}

export function circumDraft(o: Circum): PartsDraft {
  const [A, B] = o.side
  const half = o.ab / 2
  const findRadius = o.known.to === 'mid'
  const square = findRadius ? o.known.length ** 2 + half ** 2 : o.known.length ** 2 - half ** 2
  const [om, radius] = findRadius ? [o.known.length, Math.sqrt(square)] : [Math.sqrt(square), o.known.length]
  const [OM, OA, OC] = [o.center + o.mid, o.center + A, o.center + o.far]
  const given = { mid: OM, near: OA, far: OC }[o.known.to]
  const asked = findRadius ? OC : OM
  const tri = `\\triangle ${[A, B, o.far].sort().join('')}`
  const whole = o.ab ** 2
  return {
    title: 'The circumcenter',
    prompt: `${[`$${o.center}$ is the circumcenter of $${tri}$, and $${o.mid}$ is the midpoint of $${bar(A + B)}$.`, `The perpendicular bisectors of the sides of $${tri}$ meet at $${o.center}$. The midpoint of $${bar(A + B)}$ is $${o.mid}$.`][o.opening % 2]!} You know that $${A}${B} = ${o.ab}$ and $${given} = ${o.known.length}$.`,
    ...withFigure(circumFigures(o, om, radius), o.look),
    parts: [
      makePart(
        {
          id: 'a',
          label: `Length of ${asked}`,
          ask: `Find $${asked}$.`,
          kind: 'exact',
          answer: root(square),
          hint: ROOT_HINT,
          nudge: `Look for a right triangle with a corner at ${o.mid}. Which other distances from ${o.center} do you know?`,
          ruleCard: 'gts-circumcenter',
          reveal: [
            `$${A}${o.mid} = ${o.ab} \\div 2 = ${half}$, and $${o.center}${o.mid} \\perp ${A}${B}$.`,
            findRadius ? `$${OA} = ${rootWork(square, om, '+', half)}$` : `${o.known.to === 'far' ? `$${OA} = ${OC} = ${radius}$, and ` : ''}$${OM} = ${rootWork(square, radius, '-', half)}$`,
            ...(findRadius ? [`$${OC} = ${OA}$, because $${o.center}$ is the same distance from every vertex.`] : []),
          ],
          wrongNote: `Draw the right triangle with corners ${o.center}, ${o.mid} and ${A}, write a length on each side you know, and see which side is missing.`,
        },
        [
          { id: 'gts_distance_swapped', answer: `${o.known.length}`, given: true, witness: findRadius ? `You gave the distance from ${o.center} to a side. ${OC} runs from ${o.center} to a vertex.` : `You gave the distance from ${o.center} to a vertex. ${OM} runs from ${o.center} to a side.` },
          findRadius
            ? { id: 'geo_half_not_taken', answer: root(o.known.length ** 2 + whole), witness: `You used all of ${A}${B} as a leg. The right triangle at ${o.mid} has only ${A}${o.mid} in it.` }
            : o.known.length ** 2 > whole && { id: 'geo_half_not_taken', answer: root(o.known.length ** 2 - whole), witness: `You used all of ${A}${B} as a leg. The right triangle at ${o.mid} has only ${A}${o.mid} in it.` },
          findRadius
            ? half !== om && { id: 'trig_pythag_subtracted', answer: root(Math.abs(o.known.length ** 2 - half ** 2)), witness: 'You subtracted the squares. Both lengths you used are legs, and the missing side is the hypotenuse.' }
            : { id: 'trig_pythag_added', answer: root(o.known.length ** 2 + half ** 2), witness: 'You added the squares. The segment to the vertex is the hypotenuse, and the missing side is a leg.' },
          { id: 'trig_side_not_rooted', answer: `${square}`, witness: 'That is the square of the length. The square root is still to be taken.' },
        ],
      ),
    ],
    params: { variant: 'circum', ab: o.ab, known: o.known.length, to: o.known.to },
  }
}

export interface Incenter {
  /** The vertex on the known side, the vertex both feet are next to, and the third one. */
  vertices: readonly [string, string, string]
  center: string
  /** The foot on the side of the first two vertices, and the one on the side of the last two. */
  feet: readonly [string, string]
  ad: number
  /** From the center to the first vertex, or to one of the two feet. */
  known: { to: 'vertex' | 'near' | 'far'; length: number }
  opening: number
  look: number
  /** Half the angle at the second vertex, in degrees, against what is left for it. */
  share: number
}

function incenterFigure(o: Incenter, r: number): Sketch {
  const [A, B, C] = o.vertices
  const alpha = (Math.atan2(r, o.ad) * 180) / Math.PI
  const beta = (90 - alpha) * o.share
  const bd = r / Math.tan((beta * Math.PI) / 180)
  // Side AB on the x-axis with its foot at the origin and the center above it.
  const be = polar(bd, 180 - 2 * beta, { x: bd, y: 0 })
  const ce = r * Math.tan(((alpha + beta) * Math.PI) / 180)
  const cAt = polar(bd + ce, 180 - 2 * beta, { x: bd, y: 0 })
  const [D, E] = o.feet
  const segments: GeoSegment[] = [
    { from: A, to: D, label: `${o.ad}` },
    { from: D, to: B },
    { from: B, to: C },
    { from: C, to: A },
    { from: o.center, to: D, ...(o.known.to === 'near' ? { label: `${o.known.length}` } : {}) },
    { from: o.center, to: E, ...(o.known.to === 'far' ? { label: `${o.known.length}` } : {}) },
    { from: o.center, to: A, ...(o.known.to === 'vertex' ? { label: `${o.known.length}` } : {}) },
  ]
  const angles: GeoAngleMark[] = [
    { vertex: D, from: o.center, to: B, right: true },
    { vertex: E, from: o.center, to: C, right: true },
  ]
  return {
    points: { [o.center]: { x: 0, y: r }, [A]: { x: -o.ad, y: 0 }, [B]: { x: bd, y: 0 }, [C]: cAt, [D]: { x: 0, y: 0 }, [E]: be },
    segments,
    angles,
    circle: { center: o.center, r },
    outline: [A, B, C],
    pieces: [0],
    aria: `Triangle ${[A, B, C].sort().join('')} with a circle inside that touches its sides. From the center ${o.center}, segments go to ${A}, to ${D} on side ${A}${B} and to ${E} on side ${B}${C}, with right angles at ${D} and ${E}.`,
  }
}

/** With both lengths; the one on the side beside it or on a dimension line; else with one of the two alone. */
function incenterFigures(o: Incenter, r: number): Sketch[] {
  const both = incenterFigure(o, r)
  const { pieces: _pieces, ...free } = both
  const beside = { ...free, turns: TURNS }
  const [first, ...rest] = both.segments
  const sideOnly = [first!, ...rest.map(({ label: _label, ...s }) => s)]
  return [both, beside, { ...both, turns: TURNS, segments: sideOnly }, { ...beside, segments: sideOnly }, { ...beside, segments: [{ from: first!.from, to: first!.to }, ...rest] }]
}

export function incenterDraft(o: Incenter): PartsDraft {
  const [A, B, C] = o.vertices
  const [D, E] = o.feet
  const findSide = o.known.to === 'vertex'
  const square = findSide ? o.known.length ** 2 - o.ad ** 2 : o.known.length ** 2 + o.ad ** 2
  const r = findSide ? Math.sqrt(square) : o.known.length
  const [AI, ID, IE, AD] = [A + o.center, o.center + D, o.center + E, A + D]
  const given = { vertex: AI, near: ID, far: IE }[o.known.to]
  const asked = findSide ? IE : AI
  const tri = `\\triangle ${[A, B, C].sort().join('')}`
  return {
    title: 'The incenter',
    prompt: `${[`$${o.center}$ is the incenter of $${tri}$.`, `The angle bisectors of $${tri}$ meet at $${o.center}$.`][o.opening % 2]!} $${bar(ID)} \\perp ${bar(A + B)}$ at $${D}$, and $${bar(IE)} \\perp ${bar(B + C)}$ at $${E}$. You know that $${AD} = ${o.ad}$ and $${given} = ${o.known.length}$.`,
    ...withFigure(incenterFigures(o, r), o.look),
    parts: [
      makePart(
        {
          id: 'a',
          label: `Length of ${asked}`,
          ask: `Find $${asked}$.`,
          kind: 'exact',
          answer: root(square),
          hint: ROOT_HINT,
          nudge: `Look for a right triangle with a corner at ${D}. How do the distances from ${o.center} to the sides compare?`,
          ruleCard: 'gts-incenter',
          reveal: findSide
            ? [`$\\triangle ${A}${o.center}${D}$ has its right angle at $${D}$.`, `$${ID} = ${rootWork(square, o.known.length, '-', o.ad)}$`, `$${IE} = ${ID}$, because $${o.center}$ is the same distance from every side.`]
            : [`$\\triangle ${A}${o.center}${D}$ has its right angle at $${D}$${o.known.to === 'far' ? `, and $${ID} = ${IE} = ${r}$` : ''}.`, `$${AI} = ${rootWork(square, r, '+', o.ad)}$`],
          wrongNote: `Draw the right triangle with corners ${A}, ${o.center} and ${D}, write a length on each side you know, and see which side is missing.`,
        },
        [
          { id: 'gts_distance_swapped', answer: `${o.known.length}`, given: true, witness: findSide ? `You gave the distance from ${o.center} to a vertex. ${IE} runs from ${o.center} to a side.` : `You gave the distance from ${o.center} to a side. ${AI} runs from ${o.center} to a vertex.` },
          findSide
            ? { id: 'trig_pythag_added', answer: root(o.known.length ** 2 + o.ad ** 2), witness: 'You added the squares. The segment to the vertex is the hypotenuse, and the missing side is a leg.' }
            : r !== o.ad && { id: 'trig_pythag_subtracted', answer: root(Math.abs(o.known.length ** 2 - o.ad ** 2)), witness: 'You subtracted the squares. Both lengths you used are legs, and the missing side is the hypotenuse.' },
          { id: 'trig_side_not_rooted', answer: `${square}`, witness: 'That is the square of the length. The square root is still to be taken.' },
        ],
      ),
    ],
    params: { variant: 'incenter', ad: o.ad, known: o.known.length, to: o.known.to },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------

/** Right triangles with whole sides up to 60, both ways around: [leg, other leg, hypotenuse]. */
const TRIPLES: readonly (readonly [number, number, number])[] = Array.from({ length: 60 }, (_, i) => i + 1).flatMap((a) =>
  Array.from({ length: 60 }, (_, j) => j + 1).flatMap((b) => (Number.isInteger(Math.hypot(a, b)) && Math.hypot(a, b) <= 60 ? [[a, b, Math.hypot(a, b)] as const] : [])),
)

/** The number under the root once every square is out of it. */
function insideRoot(n: number): number {
  let left = n
  for (let k = 2; k * k <= left; k++) while (left % (k * k) === 0) left /= k * k
  return left
}

/** A short radical: one that simplifies, with a small number left under the root. */
const isShort = (n: number): boolean => insideRoot(n) > 1 && insideRoot(n) <= 15 && insideRoot(n) < n

const PAIRS: readonly (readonly [number, number])[] = Array.from({ length: 18 }, (_, i) => i + 3).flatMap((p) => Array.from({ length: 18 }, (_, j) => [p, j + 3] as const))
/** Two legs whose hypotenuse is a short radical. */
const LEGS = PAIRS.filter(([p, q]) => isShort(p * p + q * q))
/** A leg and a hypotenuse whose other leg is a short radical. */
const LEG_HYPOTENUSE = PAIRS.filter(([p, q]) => q > p && isShort(q * q - p * p))

const between = (v: number, low: number, high: number): boolean => v >= low && v <= high

function drawOnBisector(rng: Rng, x: number, plan: 'perp' | 'angle', look: number): PartsDraft | null {
  const value = rng.int(8, 80)
  const [p, q] = [fit(rng, x, value), fit(rng, x, value)]
  if (!p || !q || p.a === q.a) return null
  const n = pickNames(rng)
  const shared = { lengths: [p, q] as const, asked: rng.chance(0.5) ? (0 as const) : (1 as const), opening: rng.int(0, 1), look }
  if (plan === 'perp') return onBisectorDraft({ ...shared, point: freeLetter(rng, [n.left, n.right], 'P'), ends: [n.left, n.right], wide: rng.int(50, 80) / 100 })
  const taken = [n.apex, n.left, n.right]
  const point = freeLetter(rng, taken, 'P')
  const first = freeLetter(rng, [...taken, point])
  const second = freeLetter(rng, [...taken, point, first])
  return onBisectorDraft({ ...shared, point, ends: [first, second], angle: { vertex: n.apex, sides: [n.left, n.right] }, wide: rng.int(26, 38) })
}

function drawCircum(rng: Rng, look: number): PartsDraft | null {
  const findRadius = rng.chance(0.5)
  const short = rng.chance(0.2)
  const [om, half, radius] = short
    ? findRadius
      ? (([p, q]) => [p, q, Math.hypot(p, q)] as const)(rng.pick(LEGS))
      : (([p, q]) => [Math.sqrt(q * q - p * p), p, q] as const)(rng.pick(LEG_HYPOTENUSE))
    : rng.pick(TRIPLES)
  if (!between(om / half, 0.3, 3.5)) return null
  const n = pickNames(rng, 'M')
  const taken = [n.apex, n.left, n.right]
  const center = freeLetter(rng, [...taken, 'M'], rng.chance(0.75) ? 'O' : undefined)
  const mid = freeLetter(rng, [...taken, center], 'M')
  const turn = rng.sign() * rng.int(12, 48)
  if (!circumReads(half, om, radius, turn)) return null
  const made = circumDraft({ side: [n.left, n.right], far: n.apex, center, mid, ab: 2 * half, known: findRadius ? { to: 'mid', length: om } : { to: rng.chance(0.5) ? 'near' : 'far', length: radius }, opening: rng.int(0, 1), look, turn })
  // About one shape in ten is so narrow or so flat that the one given length has no clear place in it.
  const figure = made.figures?.[0]
  return figure?.kind === 'geo' && figure.spec.segments?.some((s) => s.label) ? made : null
}

function drawIncenter(rng: Rng, look: number): PartsDraft | null {
  const findSide = rng.chance(0.5)
  const short = rng.chance(0.2)
  const [r, ad, ai] = short
    ? findSide
      ? (([p, q]) => [Math.sqrt(q * q - p * p), p, q] as const)(rng.pick(LEG_HYPOTENUSE))
      : (([p, q]) => [p, q, Math.hypot(p, q)] as const)(rng.pick(LEGS))
    : rng.pick(TRIPLES)
  if (!between(r / ad, 0.3, 1.6)) return null
  const n = pickNames(rng, 'DE')
  const taken = [n.apex, n.left, n.right]
  const center = freeLetter(rng, [...taken, 'D', 'E', 'M'], rng.chance(0.75) ? 'I' : undefined)
  const first = freeLetter(rng, [...taken, center])
  const second = freeLetter(rng, [...taken, center, first])
  const o: Incenter = { vertices: [n.left, n.apex, n.right], center, feet: [first, second], ad, known: findSide ? { to: 'vertex', length: ai } : { to: rng.chance(0.5) ? 'near' : 'far', length: r }, opening: rng.int(0, 1), look, share: rng.int(34, 66) / 100 }
  const { points } = incenterFigure(o, r)
  // Two segments from the center that look like one straight line would be read as one.
  return angleAt(points[center]!, points[n.left]!, points[second]!) > 166 ? null : incenterDraft(o)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { perp: 20, angle: 20, circum: 30, incenter: 30 })
  const look = rng.int(0, 15)
  if (plan === 'circum') return drawCircum(rng, look)
  if (plan === 'incenter') return drawIncenter(rng, look)
  return drawOnBisector(rng, pickX(seed), plan, look)
}

export const EQUIDISTANT: PartsTemplate = {
  id: 'gts.equidistant',
  title: 'Points on a bisector',
  description: 'Use equal distances: on a perpendicular bisector, on an angle bisector, at the circumcenter and at the incenter.',
  draw,
}
