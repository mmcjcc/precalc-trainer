/**
 * gts.lines: the equation of a median, an altitude or a perpendicular bisector, from the coordinates of the vertices.
 *
 * What the words always hold: the three vertices as "A(1, 8)", then "the median from A to BC", "the altitude from A to BC"
 * or "the perpendicular bisector of BC".
 */
import { makePart, planOf } from '@/content/parts/build'
import { frac, joinList, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { gridFigure, isClear, roomForLetters, smallestAngle, type GridExtra } from './figures'
import { bar, footOf, freeLetter, interceptBottom, lineText, middle, perpendicular, pickNames, pointSlope, slopeOf, slopeWork, spotTex, spotText, type Slope, type Spot } from './write'

export type LineKind = 'median' | 'altitude' | 'perpBisector'

export interface LineProblem {
  kind: LineKind
  /** The vertex across from the side, then the two ends of the side; `mid` is a letter for the midpoint. */
  names: { apex: string; left: string; right: string; mid: string }
  a: Spot
  b: Spot
  c: Spot
}

const slopeText = (m: Slope): string => (m ? frac(...m) : 'undefined')
const slopeSays = (m: Slope): string => (m ? `$${tex(frac(...m))}$` : 'undefined')

function midpointPart(o: LineProblem, figure: ReturnType<typeof gridFigure> | undefined): Part {
  const m = middle(o.b, o.c)
  const { left, right } = o.names
  return makePart(
    {
      id: 'a',
      label: `Midpoint of ${left}${right}`,
      ask: `Find the midpoint of $${bar(left + right)}$.`,
      kind: 'point',
      as: 'point',
      answer: [`${m[0]}`, `${m[1]}`],
      hint: 'Type a point, like (43, −47).',
      nudge: `The midpoint is as far across from ${left} as from ${right}, and as far up. How do you find a number halfway between two others?`,
      ruleCard: 'gts-side',
      reveal: [`$\\left(\\dfrac{${o.b[0]} + ${wrap(o.c[0])}}{2},\\ \\dfrac{${o.b[1]} + ${wrap(o.c[1])}}{2}\\right) = ${spotTex(m)}$`],
      wrongNote: `Take the average of the two x-coordinates of ${left} and ${right}, then the average of the two y-coordinates.`,
      ...(figure ? { figureAfter: figure } : {}),
    },
    [
      { id: 'geo_midpoint_subtracted', answer: spotText([(o.b[0] - o.c[0]) / 2, (o.b[1] - o.c[1]) / 2]), witness: 'You halved the differences of the coordinates. The midpoint comes from their sums.' },
      { id: 'geo_midpoint_subtracted', answer: spotText([(o.c[0] - o.b[0]) / 2, (o.c[1] - o.b[1]) / 2]), witness: 'You halved the differences of the coordinates. The midpoint comes from their sums.' },
    ],
  )
}

const wrap = (n: number): string => (n < 0 ? `(${n})` : `${n}`)

function slopePart(o: LineProblem, id: 'a' | 'b'): Part {
  const m = slopeOf(o.b, o.c)
  const { left, right } = o.names
  return makePart(
    {
      id,
      label: `Slope of ${left}${right}`,
      ask: `Find the slope of $${bar(left + right)}$.`,
      kind: 'exact',
      answer: slopeText(m),
      words: ['undefined'],
      hint: 'Type a slope like 43 or −43/2, or choose “undefined”.',
      nudge: `Go from ${left} to ${right}. How far up or down is that, and how far across?`,
      ruleCard: 'gts-side',
      reveal: [slopeSteps(o)],
      wrongNote: 'Put the change in y over the change in x, starting both at the same point, and simplify the fraction.',
    },
    [
      m ? { id: 'geo_slope_inverted', answer: m[0] === 0 ? 'undefined' : frac(m[1], m[0]), witness: m[0] === 0 ? 'You divided by the change in y. The change in x goes on the bottom.' : 'You put the change in x over the change in y.' } : { id: 'geo_vertical_as_zero', answer: '0', witness: `That is the slope of a line that does not rise. ${left}${right} goes straight up and down.` },
      m && m[0] !== 0 && { id: 'gts_slope_order', answer: frac(-m[0], m[1]), witness: 'The size fits, but a sign got lost. Start the two subtractions at the same point, and watch the minus signs.' },
    ],
  )
}

/** The two changes as a fraction, and that fraction finished. */
function slopeSteps(o: LineProblem): string {
  const [up, across] = [o.c[1] - o.b[1], o.c[0] - o.b[0]]
  const m = slopeOf(o.b, o.c)
  const work = `${slopeWork(o.b, o.c)} = \\dfrac{${up}}{${across}}`
  if (!m) return `$${work}$. Nothing can be divided by $0$, so the slope is undefined.`
  return `$${work}${m[0] === up && m[1] === across ? '' : ` = ${tex(frac(...m))}`}$`
}

/** What makes this side's perpendicular come out wrong: the two half-done changes, and the slope kept. */
function perpendicularSlips(o: LineProblem, through: Spot): (PartTrap | null)[] {
  const m = slopeOf(o.b, o.c)
  const side = o.names.left + o.names.right
  const slanted = m !== null && m[0] !== 0 && Math.abs(m[0]) !== m[1]
  return [
    slanted ? { id: 'geo_perp_reciprocal_only', answer: lineText([m[0] < 0 ? -m[1] : m[1], Math.abs(m[0])], through), witness: `You flipped the slope of ${side}, but kept its sign.` } : null,
    slanted ? { id: 'geo_perp_sign_only', answer: lineText([-m[0], m[1]], through), witness: `You changed the sign of the slope of ${side}, but did not flip the fraction.` } : null,
    { id: 'geo_lines_relation_swapped', answer: lineText(m, through), witness: `You kept the slope of ${side}, so your line runs parallel to that side.` },
  ]
}

function linePart(o: LineProblem, id: 'b' | 'c', figure: ReturnType<typeof gridFigure> | undefined): Part {
  const { apex, left, right } = o.names
  const side = left + right
  const mid = middle(o.b, o.c)
  const own = slopeOf(o.b, o.c)
  const square = perpendicular(own)
  const [m, through, at] = o.kind === 'median' ? [slopeOf(o.a, mid), o.a, apex] : o.kind === 'altitude' ? [square, o.a, apex] : [square, mid, `the midpoint of ${side}`]
  const answer = lineText(m, through)
  const slopeLine =
    o.kind === 'median'
      ? `The median goes through $${apex}${spotTex(o.a)}$ and $${spotTex(mid)}$, so its slope is $${slopeWork(o.a, mid)} = ${tex(frac(...(m ?? [0, 1])))}$.`
      : own === null || own[0] === 0
        ? `$${bar(side)}$ is ${own ? 'horizontal' : 'vertical'}, so a line perpendicular to it is ${own ? 'vertical' : 'horizontal'}.`
        : `The slope of $${bar(side)}$ is ${slopeSays(own)}, so a perpendicular line has slope ${slopeSays(square)}.`
  const start = o.kind === 'median' ? [] : [`The line goes through ${o.kind === 'altitude' ? `$${apex}${spotTex(o.a)}$` : `the midpoint $${spotTex(mid)}$`}.`]
  const past = o.kind === 'altitude' ? { left, right, none: null }[footOf(o.a, o.b, o.c).beyond ?? 'none'] : null
  const outside = past ? [`The angle at $${past}$ is obtuse, so this altitude falls outside the triangle. It meets the line through $${left}$ and $${right}$ beyond $${past}$.`] : []
  const toMiddle: PartTrap = { id: 'gts_halves_assumed', answer: lineText(slopeOf(o.a, mid), o.a), witness: `Your line goes through the midpoint of ${side}. An altitude does not have to cut the side in half.` }
  const inverted = m && m[0] !== 0 ? lineText(reducedFlip(m), o.a) : null
  return makePart(
    {
      id,
      label: 'Equation of the line',
      ask: { median: `Write an equation of the line that contains the median from $${apex}$ to $${bar(side)}$.`, altitude: `Write an equation of the line that contains the altitude from $${apex}$ to $${bar(side)}$.`, perpBisector: `Write an equation of the perpendicular bisector of $${bar(side)}$.` }[o.kind],
      kind: 'equation',
      vars: ['x', 'y'],
      answer,
      hint: 'Type a whole equation, like y = 43x − 47 or x = 43. Any form of it is fine.',
      nudge: { median: 'Which two points does a median go through?', altitude: 'Which point does an altitude go through, and how does it meet the line of the side?', perpBisector: 'Which point of the side does this line go through, and how does it meet the side?' }[o.kind],
      ruleCard: 'gts-lines',
      reveal: [...outside, slopeLine, ...start, ...pointSlope(m, through), `$${tex(answer)}$`],
      wrongNote: `Check two things about your line: does it go through ${at}, and does it have the direction it needs?`,
      ...(figure ? { figureAfter: figure } : {}),
    },
    o.kind === 'median'
      ? [
          { id: 'gts_right_angle_assumed', answer: lineText(square, o.a), witness: `Your line meets ${side} at a right angle. A median goes to the middle of the side, at whatever angle that takes.` },
          inverted !== null && { id: 'geo_slope_inverted', answer: inverted, witness: 'Your line goes through the vertex, but its slope is the change in x over the change in y.' },
        ]
      : o.kind === 'altitude'
        ? [...perpendicularSlips(o, o.a), { id: 'gts_line_wrong_point', answer: lineText(square, mid), witness: `Your line goes through the midpoint of ${side} and not through ${apex}.` }, toMiddle]
        : [...perpendicularSlips(o, mid), { id: 'gts_line_wrong_point', answer: lineText(square, o.a), witness: `Your line goes through ${apex} and not through the midpoint of ${side}.` }],
  )
}

const reducedFlip = (m: readonly [number, number]): readonly [number, number] => (m[0] < 0 ? [-m[1], -m[0]] : [m[1], m[0]])

/** A second point of the line, for drawing it. */
const further = (m: Slope, p: Spot): Spot => (m ? [p[0] + m[1], p[1] + m[0]] : [p[0], p[1] + 1])

const TITLE: Record<LineKind, string> = { median: 'The line of a median', altitude: 'The line of an altitude', perpBisector: 'A perpendicular bisector on the grid' }

export function lineDraft(o: LineProblem): PartsDraft {
  const { apex, left, right, mid: M } = o.names
  const spots: Record<string, Spot> = { [apex]: o.a, [left]: o.b, [right]: o.c }
  const corners = Object.fromEntries(Object.keys(spots).sort().map((k) => [k, spots[k]!]))
  const side = left + right
  const mid = middle(o.b, o.c)
  const goal = { median: `the median from $${apex}$ to $${bar(side)}$`, altitude: `the altitude from $${apex}$ to $${bar(side)}$`, perpBisector: `the perpendicular bisector of $${bar(side)}$` }[o.kind]
  const square = perpendicular(slopeOf(o.b, o.c))
  const [m, through] = o.kind === 'median' ? [slopeOf(o.a, mid), o.a] : [square, o.kind === 'altitude' ? o.a : mid]
  const shown: GridExtra = o.kind === 'altitude' ? {} : { mid: { name: M, at: mid } }
  const clear = (f: ReturnType<typeof gridFigure>) => (isClear(f) ? f : undefined)
  const foot = footOf(o.a, o.b, o.c)
  const end = foot.beyond === 'left' ? left : right
  // The letter of the midpoint often has no room between the side and the line; then tick marks show the two halves.
  const endings: GridExtra[] = o.kind === 'altitude' ? [foot.beyond ? { beyond: { end, at: foot.at } } : {}] : [shown, { halves: [left, right] }]
  const ending = (e: GridExtra) => gridFigure(corners, { ...e, through: [through, further(m, through)] })
  const last = endings.map(ending).find(isClear) ?? clear(roomForLetters(ending(endings.at(-1)!)))
  return {
    title: TITLE[o.kind],
    prompt: `$\\triangle ${Object.keys(corners).join('')}$ has vertices ${joinList(Object.entries(corners).map(([k, s]) => `$${k}${spotTex(s)}$`))}. You will write an equation of ${goal}.`,
    figures: [gridFigure(corners)],
    parts:
      o.kind === 'median'
        ? [midpointPart(o, clear(gridFigure(corners, shown))), linePart(o, 'b', last)]
        : o.kind === 'altitude'
          ? [slopePart(o, 'a'), linePart(o, 'b', last)]
          : [midpointPart(o, clear(gridFigure(corners, shown))), slopePart(o, 'b'), linePart(o, 'c', last)],
    params: { variant: o.kind, a: spotText(o.a), b: spotText(o.b), c: spotText(o.c) },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------------------

/** Half of the side as steps across and up: the slopes p/q with p and q from 1 to 5, and what fits on the grid. */
const HALVES: readonly Spot[] = Array.from({ length: 55 }, (_, i): Spot => [Math.floor(i / 11) + 1, (i % 11) - 5]).filter(([, k]) => k !== 0)

function halfSide(rng: Rng, lie: 'slanted' | 'horizontal' | 'vertical'): Spot {
  if (lie === 'horizontal') return [rng.int(2, 6), 0]
  if (lie === 'vertical') return [0, rng.int(2, 6)]
  // Every slope has the same chance, however many sides show it.
  const slopes = [...new Set(HALVES.map(([h, k]) => frac(k, h)))]
  const slope = rng.pick(slopes)
  return rng.pick(HALVES.filter(([h, k]) => frac(k, h) === slope))
}

const LIE_SALT = 0x2e71
const distance2 = (p: Spot, q: Spot): number => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kind = planOf(seed, { median: 30, altitude: 40, perpBisector: 30 })
  const [h, k] = halfSide(rng, planOf(seed ^ LIE_SALT, { slanted: 80, horizontal: 10, vertical: 10 }))
  const mid: Spot = [rng.int(-7, 7), rng.int(-7, 7)]
  const turned = rng.chance(0.5)
  const ends: [Spot, Spot] = [
    [mid[0] - h, mid[1] - k],
    [mid[0] + h, mid[1] + k],
  ]
  const [b, c] = turned ? [ends[1], ends[0]] : ends
  const a: Spot = [rng.int(-9, 9), rng.int(-9, 9)]
  if ([...b, ...c].some((v) => Math.abs(v) > 9)) return null
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2
  if (area < 8 || distance2(a, b) === distance2(a, c)) return null
  const p2 = (s: Spot) => ({ x: s[0], y: s[1] })
  if (smallestAngle(p2(a), p2(b), p2(c)) < 18) return null
  const own = slopeOf(b, c)
  const [m, through] = kind === 'median' ? [slopeOf(a, mid), a] : [perpendicular(own), kind === 'altitude' ? a : mid]
  if (kind === 'median' && (!m || m[0] === 0 || m[1] > 5 || Math.abs(m[0]) > 9)) return null
  if (interceptBottom(m, through) > 5) return null
  // An altitude that meets the line of its side far off the grid could not be shown.
  if (kind === 'altitude' && footOf(a, b, c).at.some((v) => Math.abs(v) > 11)) return null
  const n = pickNames(rng)
  const made = lineDraft({ kind, names: { apex: n.apex, left: n.left, right: n.right, mid: freeLetter(rng, [n.apex, n.left, n.right], 'M') }, a, b, c })
  // Now and then the line and two sides leave the letter of a vertex no room at all.
  return made.parts.at(-1)!.figureAfter ? made : null
}

export const LINES: PartsTemplate = {
  id: 'gts.lines',
  title: 'Equations of these lines',
  description: 'Write the equation of a median, an altitude or a perpendicular bisector from the coordinates of a triangle.',
  draw,
}
