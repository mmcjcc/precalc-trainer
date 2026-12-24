/**
 * What the four geometry item files share and the kit does not have: number choices with π or √3 in them, a stricter draw,
 * decimals cut to one place, and the figures. Every figure is drawn from the question's own numbers.
 */
import type { GeoFigureSpec, GeoPoint } from '@/shared/types'
import type { Rng } from '../../../rng'
import {
  isWhole,
  mathTemplate,
  num,
  rat,
  ratMul,
  toRat,
  type MathBuild,
  type MathTemplate,
  type MathTemplateSpec,
  type MathWrong,
  type Num,
  type ParamsOf,
  type Rational,
  type Space,
} from '../../math/kit'
import { choiceValue } from '../../rich'
import type { Rich, SatStimulus } from '../../types'

// ---------------------------------------------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------------------------------------------

/** 684\pi, \pi, \frac{15}{2}\pi */
export const piTex = (v: Num): string => (isWhole(v) && toRat(v).n === 1 ? '\\pi' : `${num(v)}\\pi`)
/** 21\sqrt{3}, \sqrt{3} */
export const root3Tex = (v: number): string => `${v === 1 ? '' : v}\\sqrt{3}`

/** To one decimal place, half up. */
export const toTenth = (v: Rational): Rational => rat(Math.floor((20 * v.n + v.d) / (2 * v.d)), 10)
/** As it is when two decimal places hold it, else to one place: 62.5, 12.25, 11.1. */
export const shortDecimal = (v: Rational): Rational => (isWhole(ratMul(v, rat(100))) ? v : toTenth(v))

// ---------------------------------------------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------------------------------------------

/**
 * A template whose choices are numbers the kit takes for text (684π, 81√3). They are put in order of size, and the place of
 * the right answer is drawn as the kit draws it for plain numbers: evenly among the places the wrong values allow.
 */
export function sizedTemplate<const S extends Space>(spec: MathTemplateSpec<S>): MathTemplate<S> {
  const make: MathTemplate<S>['make'] = (rng, level, format, pool) => {
    const build = (p: ParamsOf<S>): MathBuild | null => {
      const built = spec.build(p)
      return built && { ...built, pool: threeByPlace(built, rng) }
    }
    const draft = mathTemplate({ ...spec, build }).make(rng, level, format, pool)
    return draft.format === 'mc' ? { ...draft, order: 'ascending' } : draft
  }
  return { ...mathTemplate(spec), make }
}

/** Three wrong values, or none when there are too few and the parameters have to be drawn again. */
function threeByPlace(built: MathBuild, rng: Rng): MathWrong[] {
  const size = (v: MathWrong['value']) => {
    const n = choiceValue(typeof v === 'string' ? v : `$${num(v)}$`)
    if (n === null) throw new Error(`"${String(v)}" is not one number`)
    return n
  }
  const right = size(built.answer)
  const sized: { w: MathWrong; v: number }[] = []
  for (const w of built.pool) {
    const v = size(w.value)
    if ([right, ...sized.map((x) => x.v)].every((o) => Math.abs(o - v) > 1e-9)) sized.push({ w, v })
  }
  const below = rng.shuffle(sized.filter((x) => x.v < right))
  const above = rng.shuffle(sized.filter((x) => x.v > right))
  const places = [0, 1, 2, 3].filter((n) => n <= below.length && 3 - n <= above.length)
  if (places.length === 0) return []
  const n = rng.pick(places)
  return [...below.slice(0, n), ...above.slice(0, 3 - n)].map((x) => x.w)
}

/**
 * A template that draws only the parameters `keep` likes, while `build` still takes every set the question set allows. For
 * sets that make a true question but a poor one: a figure too thin to read, or no wrong value below the right answer.
 */
export function drawnWhen<const S extends Space>(spec: MathTemplateSpec<S>, keep: (p: ParamsOf<S>, built: MathBuild) => boolean): MathTemplate<S> {
  const build = (p: ParamsOf<S>): MathBuild | null => {
    const built = spec.build(p)
    return built && keep(p, built) ? built : null
  }
  return { ...mathTemplate({ ...spec, build }), build: spec.build }
}

/** How many different whole wrong values are smaller than the right answer. */
export function wholeBelow(built: MathBuild): number {
  const right = toRat(built.answer as Num)
  const seen = new Set<number>()
  for (const { value } of built.pool) {
    const v = toRat(value as Num)
    if (v.d === 1 && v.n < right.n) seen.add(v.n)
  }
  return seen.size
}

// ---------------------------------------------------------------------------------------------------------------
// Figures
// ---------------------------------------------------------------------------------------------------------------

export const figure = (spec: GeoFigureSpec): SatStimulus[] => [{ kind: 'figure', figure: { kind: 'geo', spec }, toScale: true }]

type Side = GeoPoint['labelSide']
/** A point with its letter, or without one: then neither letter nor dot is drawn. */
const at = (id: string, x: number, y: number, side?: Side): GeoPoint => ({ id, x: round(x), y: round(y), ...(side ? { label: id, labelSide: side } : {}) })
const round = (v: number) => Math.round(v * 1e4) / 1e4
const rad = (deg: number) => (deg * Math.PI) / 180

export type AnglePair = 'corresponding' | 'alternate interior' | 'same-side interior'

/** Two level parallel lines and a third line. The first angle (`deg`) is marked at the upper line, the second at the lower one. */
export function parallelLines(pair: AnglePair, deg: number, first: Rich, second: Rich): SatStimulus[] {
  // The third line's angle with the lines, counterclockwise from the right.
  const tilt = pair === 'same-side interior' ? 180 - deg : deg
  const gap = 4
  const dx = gap / Math.tan(rad(tilt)) / 2
  const past = (y: number) => (dx * (2 * y - gap)) / gap
  const spots = {
    corresponding: ['above that line and to the right of the third line', { from: 'T', to: 'E1' }],
    'alternate interior': ['below that line and to the left of the third line', { from: 'Q', to: 'W1' }],
    'same-side interior': ['below that line and to the right of the third line', { from: 'Q', to: 'E1' }],
  } as const
  const [where, sides] = spots[pair]
  return figure({
    points: [
      at('W1', -5, gap), at('E1', 5, gap), at('W2', -5, 0), at('E2', 5, 0),
      at('P', dx, gap), at('Q', -dx, 0), at('T', past(gap + 1.6), gap + 1.6), at('U', past(-1.6), -1.6),
    ],
    lines: [{ through: ['W1', 'E1'], arrows: 1 }, { through: ['W2', 'E2'], arrows: 1 }, { through: ['U', 'T'] }],
    angles: [{ vertex: 'P', ...sides, label: first }, { vertex: 'Q', from: 'P', to: 'E2', label: second }],
    ariaLabel: `Two parallel level lines are cut by a slanted third line. At the upper line, the angle ${where} is marked ${first}. At the lower line, the angle above that line and to the right of the third line is marked ${second}.`,
  })
}

/** Triangle ABC with B and C on a level line and BC extended past C to D. Angle A and angle ACD are marked. */
export function exteriorAngle(a: number, b: number): SatStimulus[] {
  const c = 180 - a - b
  const ab = (10 * Math.sin(rad(c))) / Math.sin(rad(a))
  return figure({
    points: [at('A', ab * Math.cos(rad(b)), ab * Math.sin(rad(b)), 'above'), at('B', 0, 0, 'below'), at('C', 10, 0, 'below'), at('D', 16, 0, 'below')],
    segments: [{ from: 'A', to: 'B' }, { from: 'A', to: 'C' }, { from: 'B', to: 'D' }],
    angles: [{ vertex: 'A', from: 'B', to: 'C', label: `${a}°` }, { vertex: 'C', from: 'D', to: 'A', label: `${a + b}°` }],
    ariaLabel: `Triangle ABC, with side BC level and A above it. Side BC is extended past C to point D. Angle A is marked ${a}° and angle ACD is marked ${a + b}°.`,
  })
}

/** An isosceles triangle with its base extended: `apex` degrees at the first letter, matching ticks on the two sides from it. */
export function isoscelesExtended([A, B, C, D]: readonly [string, string, string, string], apex: number): SatStimulus[] {
  const height = 5 / Math.tan(rad(apex / 2))
  return figure({
    points: [at(A, 5, height, 'above'), at(B, 0, 0, 'below'), at(C, 10, 0, 'below'), at(D, 16, 0, 'below')],
    segments: [{ from: A, to: B, ticks: 1 }, { from: A, to: C, ticks: 1 }, { from: B, to: D }],
    angles: [{ vertex: A, from: B, to: C, label: `${apex}°` }],
    ariaLabel: `Triangle ${A}${B}${C}, with side ${B}${C} level and ${A} above it. Sides ${A}${B} and ${A}${C} have matching tick marks. Side ${B}${C} is extended past ${C} to point ${D}. Angle ${A} is marked ${apex}°.`,
  })
}

/** Triangle ABC cut by DE, parallel to BC. */
export function cutTriangle(o: { ad: number; db: number; bc: number; labels?: { ad: Rich; db: Rich; de: Rich }; shaded?: boolean }): SatStimulus[] {
  const ab = o.ad + o.db
  const A = { x: ab * Math.cos(rad(60)), y: ab * Math.sin(rad(60)) }
  const part = o.ad / ab
  const between = (x: number) => A.x + (x - A.x) * part
  const y = A.y * (1 - part)
  const { labels, shaded } = o
  const said = [
    'Triangle ABC, with side BC level and A above it. Point D is on side AB and point E is on side AC. Segment DE is parallel to BC.',
    labels ? `AD is labeled ${labels.ad}, DB is labeled ${labels.db}, and DE is labeled ${labels.de}.` : '',
    shaded ? 'The part below DE, quadrilateral DBCE, is shaded.' : '',
  ]
  return figure({
    points: [at('A', A.x, A.y, 'above'), at('B', 0, 0, 'below-left'), at('C', o.bc, 0, 'below-right'), at('D', between(0), y, 'left'), at('E', between(o.bc), y, 'right')],
    segments: [
      { from: 'A', to: 'D', ...(labels ? { label: labels.ad } : {}) },
      { from: 'D', to: 'B', ...(labels ? { label: labels.db } : {}) },
      { from: 'D', to: 'E', ...(labels ? { label: labels.de } : {}) },
      { from: 'A', to: 'C' },
      { from: 'B', to: 'C' },
    ],
    ...(shaded ? { regions: [{ kind: 'compound' as const, loops: [{ shape: 'polygon' as const, points: ['D', 'B', 'C', 'E'] }] }] } : {}),
    ariaLabel: said.filter(Boolean).join(' '),
  })
}

/** A right triangle with the square at the third letter and all three sides labeled. */
export function rightTriangle([A, B, C]: readonly [string, string, string], bc: number, ac: number, ab: number): SatStimulus[] {
  return figure({
    points: [at(A, -ac, 0, 'below-left'), at(B, 0, bc, 'above'), at(C, 0, 0, 'below-right')],
    segments: [
      { from: A, to: B, label: String(ab) },
      { from: A, to: C, label: String(ac), labelSide: 'below' },
      { from: C, to: B, label: String(bc), labelSide: 'below' },
    ],
    angles: [{ vertex: C, from: A, to: B, right: true }],
    ariaLabel: `Triangle ${A}${B}${C} with a right-angle square at ${C}. ${B}${C} is labeled ${bc}, ${A}${C} is labeled ${ac}, and ${A}${B} is labeled ${ab}.`,
  })
}

/** Three equal sides, one of them labeled. */
export function equilateral(side: number): SatStimulus[] {
  return figure({
    points: [at('A', 0, 0), at('B', side, 0), at('C', side / 2, (side * Math.sqrt(3)) / 2)],
    segments: [{ from: 'A', to: 'C', ticks: 1 }, { from: 'C', to: 'B', ticks: 1 }, { from: 'A', to: 'B', ticks: 1, label: String(side), labelSide: 'below' }],
    ariaLabel: `A triangle with matching tick marks on its three sides. One side is labeled ${side}.`,
  })
}

/** A circle with two radii. The angle runs clockwise from the level radius, so the radius's label stands outside it. */
export function centralAngle(deg: number, sectorOfRadius?: number): SatStimulus[] {
  const shaded = sectorOfRadius !== undefined
  const r = 10
  const smaller = deg < 180
  const said = [
    `A circle with two radii drawn from its center.`,
    shaded ? `One radius is labeled ${sectorOfRadius}. The sector between the radii with a central angle of ${deg}° is shaded.` : `The angle between them is marked ${deg}°.`,
  ]
  return figure({
    points: [at('O', 0, 0), at('A', r, 0), at('B', r * Math.cos(rad(-deg)), r * Math.sin(rad(-deg)))],
    circles: [{ center: 'O', r }],
    segments: [{ from: 'O', to: 'A', ...(shaded ? { label: String(sectorOfRadius) } : {}) }, { from: 'O', to: 'B' }],
    // The figure marks an angle on its smaller side, so one past a half turn is only shaded.
    ...(smaller ? { angles: [{ vertex: 'O', from: 'A', to: 'B', label: `${deg}°` }] } : {}),
    ...(shaded ? { regions: [{ kind: 'sector' as const, center: 'O', from: 'B', to: 'A' }] } : {}),
    ariaLabel: said.join(' '),
  })
}
