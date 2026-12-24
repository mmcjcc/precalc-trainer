/**
 * gts.segments: a median, an altitude, an angle bisector or a perpendicular bisector.
 *
 * What the words of a problem always hold: which special segment (or line) it is, then every fact as "BD = 3x + 5" or
 * "m∠ADB = (9x + 12)°". Two facts belong to the definition, the others only look useful.
 */
import { makePart, planOf } from '@/content/parts/build'
import { DEGREES_HINT, frac, pretty } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { clearFigure, onSide, sideSketch, smallestAngle, type P2 } from './figures'
import { at, bar, facts, lin, linTex, linText, measure, meet, pickNames, pickX, putIn, signSlips, solveSteps, times, triangle, type Lin, type Names } from './write'

const X_HINT = 'Type the number, like 43 or x = 43.'
const LENGTH_HINT = 'Type a length, like 43.'

const ANSWERED_X = 'That is x itself. Put it back into the expressions to get the length.'
const ANSWERED_X_ANGLE = 'That is x itself. Put it back into the expressions to get the angle.'

/** Not a problem's numbers, but how it is told and drawn. */
export interface Telling {
  names: Names
  /** The order of the facts, by place. */
  order: readonly number[]
  /** Which way the opening sentence is put. */
  opening: number
  /** Where the search for a clear position starts. */
  look: number
  /** How tall the triangle is drawn, against its side. */
  tall: number
}

const say = (t: Telling, openings: readonly string[], given: readonly string[]): string =>
  `${openings[t.opening % openings.length]!} You are told that ${facts(t.order.filter((i) => i < given.length).map((i) => given[i]!))}.`

const fact = (name: string, e: Lin): string => `${name} = ${linTex(e)}`
const angleFact = (name: string, e: Lin): string => `${measure(name)} = (${linTex(e)})^\\circ`
const angleLabel = (e: Lin): string => `(${pretty(linText(e))})°`

const slipX = (id: PartTrap['id'], p: Lin, q: Lin, witness: string): PartTrap | null => {
  const x = meet(p, q)
  return x && { id, answer: frac(...x), witness }
}

function xPart(o: { p: Lin; q: Lin; card: string; nudge: string; wrongNote: string; steps?: string[]; slips: (PartTrap | null | false)[] }): Part {
  const x = meet(o.p, o.q)
  if (!x) throw new Error('gts.segments: no single x')
  return makePart(
    {
      id: 'a',
      label: 'Value of x',
      ask: 'Find $x$.',
      kind: 'exact',
      answer: frac(...x),
      hint: X_HINT,
      nudge: o.nudge,
      ruleCard: o.card,
      reveal: [...(o.steps ?? []), ...solveSteps(o.p, o.q)],
      wrongNote: o.wrongNote,
    },
    o.slips,
  )
}

const whole = (p: Lin, q: Lin): number => {
  const x = meet(p, q)
  if (!x || x[1] !== 1) throw new Error('gts.segments: x is not whole')
  return x[0]
}

const params = (variant: string, es: Record<string, Lin>): PartsDraft['params'] => ({ variant, ...Object.fromEntries(Object.entries(es).map(([k, e]) => [k, linText(e)])) })

const drawn = (figure: ReturnType<typeof clearFigure>) => (figure ? { figures: [figure] } : {})

// --- median -----------------------------------------------------------------------------------------------------

export function medianDraft(t: Telling, bd: Lin, dc: Lin, angle: Lin): PartsDraft {
  const { apex, left, right, foot } = t.names
  const x = whole(bd, dc)
  const half = at(bd, x)
  const [BC, BD, DC, AD] = [left + right, left + foot, foot + right, apex + foot]
  const theta = ((180 - at(angle, x)) * Math.PI) / 180
  const long = t.tall * 2 * half
  return {
    title: 'A median',
    prompt: say(t, [`In $${triangle(t.names)}$, $${bar(AD)}$ is a median.`, `$${bar(AD)}$ is a median of $${triangle(t.names)}$, with $${foot}$ on side $${bar(BC)}$.`], [fact(BD, bd), fact(DC, dc), angleFact(apex + foot + left, angle)]),
    ...drawn(
      clearFigure(
        [
          sideSketch(t.names, half, half, { x: long * Math.cos(theta), y: long * Math.sin(theta) }, {
            labels: [pretty(linText(bd)), pretty(linText(dc))],
            angles: [{ vertex: foot, from: apex, to: left, label: angleLabel(angle) }],
            aria: onSide(t.names),
          }),
        ],
        t.look,
      ),
    ),
    parts: [
      xPart({
        p: bd,
        q: dc,
        card: 'gts-median',
        nudge: 'What does a median do to the side it meets? Only some of the facts belong to that.',
        wrongNote: 'Start from what the word “median” promises, and write that as an equation. Then put your x back in and check that it holds.',
        steps: [`A median ends at the middle of the side, so $${BD} = ${DC}$.`],
        slips: [
          slipX('gts_right_angle_assumed', angle, lin(0, 90), `You set the angle at ${foot} equal to 90°. A median reaches the middle of the side, but nothing says that it meets the side at a right angle.`),
          ...signSlips(bd, dc),
        ],
      }),
      makePart(
        {
          id: 'b',
          label: `Length of ${BC}`,
          ask: `Find $${BC}$.`,
          kind: 'exact',
          answer: `${2 * half}`,
          hint: LENGTH_HINT,
          nudge: 'Put your x back into the expressions. Which pieces make up this side?',
          ruleCard: 'gts-median',
          reveal: [`$${BD} = ${putIn(bd, x)} = ${half}$`, `$${BC} = 2 \\cdot ${half} = ${2 * half}$`],
          wrongNote: `Find ${BD} and ${DC} with your x. ${BC} is both of them together.`,
        },
        [
          { id: 'geo_half_for_whole', answer: `${half}`, witness: `That is ${BD} alone. ${BC} runs all the way from ${left} to ${right}.` },
          { id: 'geo_answered_x', answer: `${x}`, witness: ANSWERED_X },
        ],
      ),
    ],
    params: params('median', { bd, dc, angle }),
  }
}

// --- altitude ---------------------------------------------------------------------------------------------------

/** `asked` is the piece she finds: the one at the left end or the one at the right end. */
export function altitudeDraft(t: Telling, angle: Lin, bd: Lin, dc: Lin, asked: 'left' | 'right'): PartsDraft {
  const { apex, left, right, foot } = t.names
  const x = whole(angle, lin(0, 90))
  const [BC, BD, DC, AD] = [left + right, left + foot, foot + right, apex + foot]
  const [name, wanted] = asked === 'left' ? [BD, bd] : [DC, dc]
  const [b, c] = [at(bd, x), at(dc, x)]
  return {
    title: 'An altitude',
    prompt: say(t, [`In $${triangle(t.names)}$, $${bar(AD)}$ is an altitude.`, `$${bar(AD)}$ is an altitude of $${triangle(t.names)}$, with $${foot}$ on side $${bar(BC)}$.`], [angleFact(apex + foot + left, angle), fact(BD, bd), fact(DC, dc)]),
    ...drawn(
      clearFigure(
        [
          sideSketch(t.names, b, c, { x: 0, y: t.tall * (b + c) }, {
            labels: [pretty(linText(bd)), pretty(linText(dc))],
            angles: [{ vertex: foot, from: apex, to: left, label: angleLabel(angle) }],
            aria: onSide(t.names),
          }),
        ],
        t.look,
      ),
    ),
    parts: [
      xPart({
        p: angle,
        q: lin(0, 90),
        card: 'gts-altitude',
        nudge: 'What does an altitude do when it reaches the side? Only one of the facts belongs to that.',
        wrongNote: 'Start from what the word “altitude” promises, and write that as an equation. Then put your x back in and check that it holds.',
        steps: [`An altitude meets the side at a right angle, so $${measure(apex + foot + left)} = 90^\\circ$.`],
        slips: [
          slipX('gts_halves_assumed', bd, dc, `You set ${BD} equal to ${DC}. An altitude does not have to cut the side in half.`),
          ...signSlips(angle, lin(0, 90)),
        ],
      }),
      makePart(
        {
          id: 'b',
          label: `Length of ${name}`,
          ask: `Find $${name}$.`,
          kind: 'exact',
          answer: `${at(wanted, x)}`,
          hint: LENGTH_HINT,
          nudge: `Which expression stands for this piece? Put your x into that one.`,
          ruleCard: 'gts-altitude',
          reveal: [`$${name} = ${putIn(wanted, x)} = ${at(wanted, x)}$`],
          wrongNote: `Use the expression for ${name}, and multiply before you add or subtract.`,
        },
        [{ id: 'geo_answered_x', answer: `${x}`, witness: ANSWERED_X }],
      ),
    ],
    params: { ...params('altitude', { angle, bd, dc }), asked },
  }
}

// --- angle bisector ----------------------------------------------------------------------------------------------

/** Where the vertex is when its bisector cuts the side into these two pieces and the whole angle is `full` degrees. */
export function bisectorApex(bd: number, dc: number, full: number): P2 {
  const k = (bd + dc) / Math.sqrt(bd ** 2 + dc ** 2 - 2 * bd * dc * Math.cos((full * Math.PI) / 180))
  // The two sides are k · bd and k · dc.
  const x = ((k * bd) ** 2 - (k * dc) ** 2 + (bd + dc) ** 2) / (2 * (bd + dc))
  return { x: x - bd, y: Math.sqrt((k * bd) ** 2 - x ** 2) }
}

export function bisectorDraft(t: Telling, bad: Lin, dac: Lin, bd: Lin, dc: Lin): PartsDraft {
  const { apex, left, right, foot } = t.names
  const x = whole(bad, dac)
  const half = at(bad, x)
  const [BC, BD, DC, AD] = [left + right, left + foot, foot + right, apex + foot]
  const [one, two, all] = [left + apex + foot, foot + apex + right, left + apex + right]
  const [b, c] = [at(bd, x), at(dc, x)]
  return {
    title: 'An angle bisector',
    prompt: say(t, [`In $${triangle(t.names)}$, $${bar(AD)}$ bisects $\\angle ${all}$.`, `$${bar(AD)}$ is the bisector of $\\angle ${all}$ in $${triangle(t.names)}$, with $${foot}$ on side $${bar(BC)}$.`], [angleFact(one, bad), angleFact(two, dac), fact(BD, bd), fact(DC, dc)]),
    ...drawn(
      clearFigure(
        [
          sideSketch(t.names, b, c, bisectorApex(b, c, 2 * half), {
            labels: [pretty(linText(bd)), pretty(linText(dc))],
            angles: [
              { vertex: apex, from: left, to: foot, label: angleLabel(bad), radius: 26 },
              { vertex: apex, from: foot, to: right, label: angleLabel(dac), radius: 32 },
            ],
            aria: onSide(t.names),
          }),
        ],
        t.look,
      ),
    ),
    parts: [
      xPart({
        p: bad,
        q: dac,
        card: 'gts-angle-bisector',
        nudge: 'What does this segment cut into two equal parts? Only some of the facts belong to that.',
        wrongNote: 'Start from what the word “bisector” promises here, and write that as an equation. Then put your x back in and check that it holds.',
        steps: [`The two angles at $${apex}$ are equal.`],
        slips: [
          slipX('gts_halves_assumed', bd, dc, `You set ${BD} equal to ${DC}. An angle bisector cuts the angle in half, and usually not the side.`),
          ...signSlips(bad, dac),
        ],
      }),
      makePart(
        {
          id: 'b',
          label: `Measure of angle ${all}`,
          ask: `Find $${measure(all)}$.`,
          kind: 'exact',
          angle: 'deg',
          unit: '°',
          answer: `${2 * half}`,
          hint: DEGREES_HINT,
          nudge: 'Put your x back into the expressions. Which angles make up this one?',
          ruleCard: 'gts-angle-bisector',
          reveal: [`$${measure(one)} = (${putIn(bad, x)})^\\circ = ${half}^\\circ$`, `$${measure(all)} = 2 \\cdot ${half}^\\circ = ${2 * half}^\\circ$`],
          wrongNote: `Find both angles at ${apex} with your x. Angle ${all} is the two of them together.`,
        },
        [
          { id: 'geo_half_for_whole', answer: `${half}`, witness: `That is angle ${one} alone. Angle ${all} opens all the way from ${apex + left} to ${apex + right}.` },
          { id: 'geo_answered_x', answer: `${x}`, witness: ANSWERED_X_ANGLE },
        ],
      ),
    ],
    params: params('bisector', { bad, dac, bd, dc }),
  }
}

// --- perpendicular bisector ----------------------------------------------------------------------------------------

/** `lean` is how far beside the line the third vertex stands, against the side. */
export function perpBisectorDraft(t: Telling, bd: Lin, bc: Lin, lean = 0.22): PartsDraft {
  const { left, right, foot } = t.names
  const x = whole(times(2, bd), bc)
  const half = at(bd, x)
  const [BC, BD] = [left + right, left + foot]
  return {
    title: 'A perpendicular bisector',
    prompt: say(t, [`In $${triangle(t.names)}$, a line is the perpendicular bisector of side $${bar(BC)}$ and meets it at $${foot}$.`, `The perpendicular bisector of side $${bar(BC)}$ of $${triangle(t.names)}$ crosses that side at $${foot}$.`], [fact(BD, bd), fact(BC, bc)]),
    ...drawn(
      clearFigure(
        [
          sideSketch(t.names, half, half, { x: lean * 2 * half, y: t.tall * 2 * half }, { line: true, labels: [pretty(linText(bd)), ''], aria: onSide(t.names, true) }),
        ],
        t.look,
      ),
    ),
    parts: [
      xPart({
        p: times(2, bd),
        q: bc,
        card: 'gts-perp-bisector',
        nudge: `Where on ${BC} does this line cross? That tells you how ${BD} and ${BC} compare.`,
        wrongNote: `One of the two lengths is a part of the other. How many pieces like ${BD} make up ${BC}?`,
        steps: [`$${foot}$ is the middle of $${bar(BC)}$, so $2 \\cdot ${BD} = ${BC}$.`, `$2(${linTex(bd)}) = ${linTex(bc)}$`],
        slips: [
          slipX('partial_distribute', lin(2 * bd.a, bd.b), bc, `You doubled only the first term of the expression for ${BD}. The 2 multiplies all of it.`),
          slipX('geo_part_equals_whole', bd, bc, `You set ${BD} equal to ${BC}, but ${BD} is only one piece of that side.`),
          ...signSlips(times(2, bd), bc),
        ],
      }),
      makePart(
        {
          id: 'b',
          label: `Length of ${BC}`,
          ask: `Find $${BC}$.`,
          kind: 'exact',
          answer: `${2 * half}`,
          hint: LENGTH_HINT,
          nudge: 'Which expression stands for the whole side? Put your x into it.',
          ruleCard: 'gts-perp-bisector',
          reveal: [`$${BC} = ${putIn(bc, x)} = ${2 * half}$`],
          wrongNote: `Use the expression for ${BC}, and multiply before you add or subtract.`,
        },
        [
          { id: 'geo_half_for_whole', answer: `${half}`, witness: `That is ${BD} alone. ${BC} runs all the way from ${left} to ${right}.` },
          { id: 'geo_answered_x', answer: `${x}`, witness: ANSWERED_X },
        ],
      ),
    ],
    params: params('perpBisector', { bd, bc }),
  }
}

// --- naming it from the marks -----------------------------------------------------------------------------------------

export type Kind = 'median' | 'altitude' | 'angleBisector' | 'perpBisector'

export const KINDS: readonly PartChoice[] = [
  { id: 'median', text: 'Median' },
  { id: 'altitude', text: 'Altitude' },
  { id: 'angleBisector', text: 'Angle bisector' },
  { id: 'perpBisector', text: 'Perpendicular bisector' },
]

/** What the marks say, as one line of the worked answer. */
const BECAUSE: Record<Kind, string> = {
  median: 'The tick marks show two equal pieces, and the segment starts at a vertex. That is a median.',
  altitude: 'The square shows a right angle, and the segment starts at a vertex. That is an altitude.',
  angleBisector: 'The two angles at the vertex have the same measure. That is an angle bisector.',
  perpBisector: 'The marks show two equal pieces and a right angle, and the line passes through no vertex. That is a perpendicular bisector.',
}

/** The slip behind each wrong pick. A pick that no clear thought explains is left to the note. */
const NAME_SLIPS: Record<Kind, readonly PartTrap[]> = {
  median: [
    { id: 'gts_right_angle_assumed', answer: 'altitude', witness: 'That one needs a right angle, and the figure does not mark any.' },
    { id: 'gts_right_angle_assumed', answer: 'perpBisector', witness: 'That one needs a right angle, and the figure does not mark any.' },
  ],
  altitude: [
    { id: 'gts_halves_assumed', answer: 'median', witness: 'That one needs two equal pieces of the side, and the figure has no tick marks that say so.' },
    { id: 'gts_halves_assumed', answer: 'perpBisector', witness: 'That one needs two equal pieces of the side, and the figure has no tick marks that say so.' },
  ],
  angleBisector: [
    { id: 'gts_halves_assumed', answer: 'median', witness: 'That one needs two equal pieces of the side, and the figure has no tick marks that say so.' },
    { id: 'gts_right_angle_assumed', answer: 'altitude', witness: 'That one needs a right angle, and the figure does not mark any.' },
    { id: 'gts_halves_assumed', answer: 'perpBisector', witness: 'That one needs two equal pieces of the side, and the figure has no tick marks that say so.' },
  ],
  perpBisector: [
    { id: 'gts_vertex_missed', answer: 'altitude', witness: 'That one starts at a vertex. Follow the line in the figure and see which corners it goes through.' },
    { id: 'gts_vertex_missed', answer: 'median', witness: 'That one starts at a vertex. Follow the line in the figure and see which corners it goes through.' },
  ],
}

const MARKS: Record<Kind, (n: Names) => string> = {
  median: (n) => `${onSide(n)} One tick mark is on ${n.left}${n.foot} and one is on ${n.foot}${n.right}.`,
  altitude: (n) => `${onSide(n)} A small square marks the angle at ${n.foot}.`,
  angleBisector: (n) => `${onSide(n)} The two angles at ${n.apex} are marked with their measures.`,
  perpBisector: (n) => `${onSide(n, true)} One tick mark is on ${n.left}${n.foot} and one is on ${n.foot}${n.right}. A small square marks the angle at ${n.foot}.`,
}

/** The shape of the triangle: the two pieces of the side, where the vertex is above it, and half of the angle there. */
export interface Shape {
  bd: number
  dc: number
  apex: P2
  half?: number
}

export function nameDraft(n: Names, kind: Kind, shape: Shape, choices: readonly PartChoice[], look: number): PartsDraft | null {
  const line = kind === 'perpBisector'
  const right = { vertex: n.foot, from: line ? 'up' : n.apex, to: n.left, right: true }
  // Two equal arcs side by side look like one long arc, so the angles carry their measure.
  const arcs = [
    { vertex: n.apex, from: n.left, to: n.foot, label: `${shape.half}°` },
    { vertex: n.apex, from: n.foot, to: n.right, label: `${shape.half}°` },
  ]
  const figure = clearFigure(
    [
      sideSketch(n, shape.bd, shape.dc, shape.apex, {
        line,
        ticks: kind === 'median' || line,
        ...(kind === 'altitude' || line ? { angles: [right] } : kind === 'angleBisector' ? { angles: arcs } : {}),
        aria: MARKS[kind](n),
      }),
    ],
    look,
  )
  // Every mark is part of the question, so a figure without room for one is no good.
  if (figure?.kind !== 'geo' || (kind === 'angleBisector' && figure.spec.angles?.length !== 2)) return null
  return {
    title: 'Read the marks',
    prompt: `Point $${n.foot}$ is on side $${bar(n.left + n.right)}$ of $${triangle(n)}$. Look at what is drawn through $${n.foot}$ and at the marks in the figure.`,
    figures: [figure],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Its name',
          ask: `What is drawn through $${n.foot}$?`,
          kind: 'choice',
          answer: kind,
          choices: [...choices],
          nudge: 'Go by the marks, not by how the figure looks: equal ticks, a square, equal angles. Then see whether it goes through a vertex.',
          ruleCard: 'gts-names',
          reveal: [BECAUSE[kind]],
          wrongNote: 'Say in words what each mark in the figure tells you, and compare that with what each name promises.',
        },
        NAME_SLIPS[kind],
      ),
    ],
    params: { variant: `name: ${kind}`, bd: shape.bd, dc: shape.dc },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------

/** An expression in x that has this value there, with a number added or taken away. */
export function fit(rng: Rng, x: number, value: number, not = 0): Lin | null {
  const fits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((a) => a !== not && value !== a * x && Math.abs(value - a * x) <= 60)
  if (fits.length === 0) return null
  const a = rng.pick(fits)
  return lin(a, value - a * x)
}

const apart = (p: number, q: number): boolean => Math.abs(p - q) >= 0.1 * Math.max(p, q)

/** A tempting equation has to have a believable x of its own. */
const tempts = (p: Lin, q: Lin, x: number): boolean => {
  const t = meet(p, q)
  return t !== null && t[0] > 0 && t[0] !== x * t[1]
}

/** Two different sizes with whole pieces that fit in x; most of the pairs differ enough to see. */
function twoPieces(rng: Rng, x: number): { b: number; c: number; bd: Lin; dc: Lin } | null {
  const [b, c] = [rng.int(6, 60), rng.int(6, 60)]
  const [bd, dc] = [fit(rng, x, b), fit(rng, x, c)]
  return bd && dc && apart(b, c) && Math.max(b, c) <= 3.5 * Math.min(b, c) && tempts(bd, dc, x) ? { b, c, bd, dc } : null
}

function drawName(rng: Rng, kind: Kind, look: number): PartsDraft | null {
  const n = pickNames(rng)
  const choices = rng.shuffle(KINDS)
  const side = rng.sign()
  const tall = rng.int(65, 100) / 100
  if (kind === 'median') {
    const angle = ((90 + side * rng.int(18, 34)) * Math.PI) / 180
    return nameDraft(n, kind, { bd: 50, dc: 50, apex: { x: 100 * tall * Math.cos(angle), y: 100 * tall * Math.sin(angle) } }, choices, look)
  }
  if (kind === 'perpBisector') return nameDraft(n, kind, { bd: 50, dc: 50, apex: { x: side * rng.int(14, 34), y: 100 * tall } }, choices, look)
  const bd = rng.chance(0.5) ? rng.int(28, 40) : rng.int(60, 72)
  if (kind === 'altitude') return nameDraft(n, kind, { bd, dc: 100 - bd, apex: { x: 0, y: 100 * tall } }, choices, look)
  const half = rng.int(31, 50)
  const apex = bisectorApex(bd, 100 - bd, 2 * half)
  // An angle bisector that meets the side nearly square would look like an altitude.
  if (Math.abs(Math.atan2(apex.y, apex.x) - Math.PI / 2) < 0.17) return null
  return nameDraft(n, kind, { bd, dc: 100 - bd, apex, half }, choices, look)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { median: 22, altitude: 22, bisector: 22, perpBisector: 14, nameMedian: 5, nameAltitude: 5, nameAngleBisector: 5, namePerpBisector: 5 })
  const look = rng.int(0, 15)
  if (plan === 'nameMedian') return drawName(rng, 'median', look)
  if (plan === 'nameAltitude') return drawName(rng, 'altitude', look)
  if (plan === 'nameAngleBisector') return drawName(rng, 'angleBisector', look)
  if (plan === 'namePerpBisector') return drawName(rng, 'perpBisector', look)
  const x = pickX(seed)
  const t: Telling = { names: pickNames(rng), order: rng.shuffle([0, 1, 2, 3]), opening: rng.int(0, 1), look, tall: rng.int(65, 100) / 100 }
  if (plan === 'median') {
    const [half, angle] = [rng.int(6, 60), rng.int(50, 130)]
    const [bd, dc, theta] = [fit(rng, x, half), fit(rng, x, half), fit(rng, x, angle)]
    if (!bd || !dc || !theta || bd.a === dc.a || Math.abs(angle - 90) <= 8 || !tempts(theta, lin(0, 90), x)) return null
    return medianDraft(t, bd, dc, theta)
  }
  if (plan === 'altitude') {
    const [angle, sides] = [fit(rng, x, 90), twoPieces(rng, x)]
    return angle && sides ? altitudeDraft(t, angle, sides.bd, sides.dc, rng.chance(0.5) ? 'left' : 'right') : null
  }
  if (plan === 'bisector') {
    const [half, sides] = [rng.int(12, 72), twoPieces(rng, x)]
    const [bad, dac] = [fit(rng, x, half), fit(rng, x, half)]
    if (!sides || !bad || !dac || bad.a === dac.a) return null
    if (smallestAngle(bisectorApex(sides.b, sides.c, 2 * half), { x: -sides.b, y: 0 }, { x: sides.c, y: 0 }) < 16) return null
    return bisectorDraft(t, bad, dac, sides.bd, sides.dc)
  }
  const half = rng.int(6, 40)
  const [bd, bc] = [fit(rng, x, half), fit(rng, x, 2 * half)]
  if (!bd || !bc || bc.a === 2 * bd.a || !tempts(lin(2 * bd.a, bd.b), bc, x)) return null
  return perpBisectorDraft(t, bd, bc, rng.sign() * rng.pick([0.16, 0.22, 0.28]))
}

export const SEGMENTS: PartsTemplate = {
  id: 'gts.segments',
  title: 'Special segments',
  description: 'Tell a median, an altitude, an angle bisector and a perpendicular bisector apart, and use what each one promises.',
  draw,
}

