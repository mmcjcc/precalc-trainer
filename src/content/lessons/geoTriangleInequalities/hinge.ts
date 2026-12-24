/**
 * gti.hinge: two triangles with two pairs of equal sides.
 *
 * What the words always hold: which sides are equal ("AB = DE and BC = EF"), then what is known as "m∠B = 71°",
 * "m∠E = (3x − 15)°", "AC = 14", or "the perimeter of △ABC is 28". The angle between the equal sides is at the middle letter.
 */
import { makePart, planOf } from '@/content/parts/build'
import { frac, pretty, signed } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import { pairFigure } from './figures'
import { across, deg, degrees, facts, lin, linTex, linText, measure, rad, SCALE_NOTE, SCALE_NOTE_AFTER, triangle, type Lin, type Tri } from './write'

export interface Telling {
  names: readonly [Tri, Tri]
  opening?: number
  look?: number
  /** The two marked sides as they are drawn, and the angle both triangles are drawn with before she answers. */
  legs?: readonly [number, number]
  angle?: number
}

const PAIRS: readonly (readonly [Tri, Tri])[] = [
  ['ABC', 'DEF'],
  ['GHJ', 'KLM'],
  ['PQR', 'STU'],
  ['RST', 'UVW'],
  ['JKL', 'PQR'],
  ['DEF', 'RST'],
  ['KLM', 'UVW'],
].map(([p, q]) => [[...p!] as unknown as Tri, [...q!] as unknown as Tri])

const first = (t: Tri) => across(t, 2)
const second = (t: Tri) => across(t, 0)
const third = (t: Tri) => across(t, 1)
const angle = (t: Tri) => measure(t[1])

/** The opening words. `values` are the two marked lengths, where the problem gives them. */
function matching({ names: [p, q], opening = 0 }: Telling, values?: readonly [number, number]): string {
  const equal = [`${first(p)} = ${first(q)}${values ? ` = ${values[0]}` : ''}`, `${second(p)} = ${second(q)}${values ? ` = ${values[1]}` : ''}`]
  const both = `$${equal[0]}$ and $${equal[1]}$`
  return [
    `In $${triangle(p)}$ and $${triangle(q)}$, ${both}.`,
    `Two sides of $${triangle(p)}$ match two sides of $${triangle(q)}$: ${both}.`,
    `The tick marks on $${triangle(p)}$ and $${triangle(q)}$ show that ${both}.`,
  ][opening % (values ? 2 : 3)]!
}

interface Marks {
  angles?: readonly [string, string]
  thirds?: readonly [string, string]
}

const LEGS = [5, 4.2] as const

/** Both triangles in one shape, so that the picture does not answer the question. */
function drawnAlike(t: Telling, marks: Marks): PartsFigure | null {
  const [a, b] = t.legs ?? LEGS
  const of = (n: 0 | 1) => ({ names: t.names[n], first: a, second: b, angle: t.angle ?? 68, ...(marks.angles ? { angleLabel: marks.angles[n] } : {}), ...(marks.thirds ? { thirdLabel: marks.thirds[n] } : {}) })
  return pairFigure([of(0), of(1)], t.look ?? 0, 'The triangles are not drawn to scale.')
}

function drawnTrue(t: Telling, legs: readonly [number, number], angles: readonly [number, number], marks: Marks): PartsFigure | null {
  const of = (n: 0 | 1) => ({ names: t.names[n], first: legs[0], second: legs[1], angle: angles[n], ...(marks.angles ? { angleLabel: marks.angles[n] } : {}), ...(marks.thirds ? { thirdLabel: marks.thirds[n] } : {}) })
  return pairFigure([of(0), of(1)], t.look ?? 0, 'The triangles are drawn to scale.')
}

const angleFrom = (a: number, b: number, c: number): number => deg(Math.acos((a * a + b * b - c * c) / (2 * a * b)))

type Compared = 'more' | 'less' | 'equal'
const compared = (p: number, q: number): Compared => (p > q ? 'more' : p < q ? 'less' : 'equal')
const other = (c: Compared): Compared => (c === 'more' ? 'less' : 'more')
const SIGN = { more: '>', less: '<', equal: '=' } as const

function comparePart(o: { left: string; right: string; answer: Compared; label: string; nudge: string; reveal: string[]; wrongNote: string; after: PartsFigure | null }, slips: Parameters<typeof makePart>[1]): Part {
  return makePart(
    {
      id: 'a',
      label: o.label,
      ask: `Compare $${o.left}$ and $${o.right}$.`,
      kind: 'choice',
      answer: o.answer,
      choices: (['more', 'less', 'equal'] as const).map((id) => ({ id, text: `$${o.left} ${SIGN[id]} ${o.right}$` })),
      nudge: o.nudge,
      ruleCard: 'gti-hinge',
      reveal: o.reveal,
      wrongNote: o.wrongNote,
      ...(o.after ? { figureAfter: o.after } : {}),
    },
    slips,
  )
}

const CONGRUENT = { id: 'gti_hinge_congruent' as const, answer: 'equal', witness: 'You treated the triangles as congruent. Two pairs of equal sides do not make them so.' }

/** The third sides from the angles between. `ends` are the other two angles of the first triangle, when those are given instead. */
export function compareSidesDraft(t: Telling, b: number, e: number, ends?: readonly [number, number]): PartsDraft | null {
  const [p, q] = t.names
  const marks: Marks = { angles: [`${b}°`, `${e}°`] }
  const figure = drawnAlike(t, ends ? {} : marks)
  if (!figure) return null
  const answer = compared(b, e)
  const given = ends ? facts([`${measure(p[0])} = ${degrees(ends[0])}`, `${measure(p[2])} = ${degrees(ends[1])}`, `${angle(q)} = ${degrees(e)}`]) : facts([`${angle(p)} = ${degrees(b)}`, `${angle(q)} = ${degrees(e)}`])
  const after = drawnTrue(t, t.legs ?? LEGS, [b, e], marks)
  const found = ends ? [`$${angle(p)} = 180 - ${ends[0]} - ${ends[1]} = ${b}$`] : []
  // What she gets when one of the two given angles is compared with the angle of the other triangle.
  const fits = ends && [compared(ends[0], e), compared(ends[1], e)]
  const otherPart = (answer: Compared, end = '') => ({ id: 'gti_hinge_other_part' as const, answer, witness: `That fits the angle at $${p[0]}$ or the angle at $${p[2]}$. Neither of them is between the two marked sides.${end}` })
  return {
    title: 'Compare the third sides',
    prompt: `${matching(t)} Also, ${given}.`,
    figures: [figure],
    givens: [after ? SCALE_NOTE_AFTER : SCALE_NOTE],
    parts: [
      comparePart(
        {
          left: third(p),
          right: third(q),
          answer,
          label: 'Third sides',
          nudge: 'Which angle of each triangle lies between the two marked sides? Compare those two.',
          reveal: [
            ...found,
            answer === 'equal'
              ? `$${angle(p)} = ${angle(q)}$, so the triangles are congruent by SAS, and $${third(p)} = ${third(q)}$.`
              : `$${Math.max(b, e)} > ${Math.min(b, e)}$, so the angle between the marked sides is wider in $${triangle(answer === 'more' ? p : q)}$.`,
            ...(answer === 'equal' ? [] : [`The wider angle has the longer third side: $${third(p)} ${SIGN[answer]} ${third(q)}$.`]),
          ],
          wrongNote: 'Find the angle between the marked sides in each triangle. Then think of a door that opens to that angle.',
          after,
        },
        [
          // The theorem used backwards leads to the same choice, so the note speaks to both.
          ...(fits && answer !== 'equal' && fits[0] === fits[1] ? [otherPart(fits[0]!, ' If you did find the angle that is, you gave the shorter third side to the wider angle.')] : []),
          ...(fits && answer === 'equal' ? [otherPart(fits[0]!), otherPart(fits[1]!)] : []),
          answer !== 'equal' && { id: 'gti_hinge_reversed', answer: other(answer), witness: ends ? 'That gives the shorter third side to the wider of the two angles between the marked sides.' : 'You gave the shorter third side to the wider angle.' },
          answer !== 'equal' && CONGRUENT,
        ],
      ),
    ],
    params: { b, e, variant: ends ? 'sidesDerived' : 'compareSides' },
  }
}

/** The angles between from the third sides. `legs` are the two marked lengths, when the first triangle is given by its perimeter. */
export function compareAnglesDraft(t: Telling, ac: number, df: number, legs?: readonly [number, number]): PartsDraft | null {
  const [p, q] = t.names
  const thirds: Marks = { thirds: [`${ac}`, `${df}`] }
  const figure = drawnAlike(t, legs ? {} : thirds)
  if (!figure) return null
  const answer = compared(ac, df)
  const around = legs ? legs[0] + legs[1] + ac : 0
  const given = legs ? `The perimeter of $${triangle(p)}$ is $${around}$, and $${third(q)} = ${df}$.` : `Also, ${facts([`${third(p)} = ${ac}`, `${third(q)} = ${df}`])}.`
  // The marked sides are not printed: any two that fit both triangles will do for the picture at the end.
  const ratio = (t.legs ?? LEGS)[1] / (t.legs ?? LEGS)[0]
  const open = [t.angle ?? 68, 75, 60, 90, 100].map((v) => {
    const a = Math.max(ac, df) / Math.sqrt(1 + ratio ** 2 - 2 * ratio * Math.cos(rad(v)))
    return [a, a * ratio] as const
  })
  const fit = [...(legs ? [legs] : []), ...open].find((l) => [ac, df].every((s) => s < l[0] + l[1] && s > Math.abs(l[0] - l[1]) && angleFrom(l[0], l[1], s) >= 25 && angleFrom(l[0], l[1], s) <= 145))
  const after = fit ? drawnTrue(t, fit, [angleFrom(fit[0], fit[1], ac), angleFrom(fit[0], fit[1], df)], thirds) : null
  return {
    title: 'Compare the angles',
    prompt: `${matching(t, legs)} ${given}`,
    figures: [figure],
    givens: [after ? SCALE_NOTE_AFTER : SCALE_NOTE],
    parts: [
      comparePart(
        {
          left: angle(p),
          right: angle(q),
          answer,
          label: 'Angles',
          nudge: 'Which side is across from each of these two angles? Compare those sides.',
          reveal: [
            ...(legs ? [`$${third(p)} = ${around} - ${legs[0]} - ${legs[1]} = ${ac}$`] : []),
            answer === 'equal'
              ? `$${third(p)} = ${third(q)}$, so the triangles are congruent by SSS, and $${angle(p)} = ${angle(q)}$.`
              : `$${Math.max(ac, df)} > ${Math.min(ac, df)}$, so the third side is longer in $${triangle(answer === 'more' ? p : q)}$.`,
            ...(answer === 'equal' ? [] : [`The longer third side is across from the wider angle: $${angle(p)} ${SIGN[answer]} ${angle(q)}$.`]),
          ],
          wrongNote: 'Compare the sides that carry no tick marks. Then think of a door: when is its edge farther from the frame?',
          after,
        },
        [
          legs && answer === 'equal' && { id: 'gti_hinge_other_part', answer: 'more', witness: `That fits the perimeter, which is more than $${third(q)}$. But the perimeter is all three sides of $${triangle(p)}$ together.` },
          answer !== 'equal' && {
            id: 'gti_hinge_reversed',
            answer: other(answer),
            // Here the perimeter, taken for the third side, leads to the same choice.
            witness: !legs ? 'You gave the narrower angle to the longer third side.' : `That gives the narrower angle to the longer of the two third sides.${answer === 'less' ? ` The perimeter of $${triangle(p)}$ is not its third side.` : ''}`,
          },
          answer !== 'equal' && CONGRUENT,
        ],
      ),
    ],
    params: { ac, df, variant: legs ? 'anglesDerived' : 'compareAngles' },
  }
}

// --- x in the angle -----------------------------------------------------------------------------------------------

const X_HINT = 'Type a number or a fraction, like 43 or 43/2.'

export function rangeDraft(t: Telling, b: number, e: Lin, ac: number, df: number): PartsDraft | null {
  const [p, q] = t.names
  const text = `(${pretty(linText(e))})°`
  // Tall and narrow, so that the expression has room inside its triangle.
  const figure = drawnAlike({ ...t, legs: [5, t.legs && t.legs[1] < 4.8 ? 4.7 : 5.3], angle: 46 }, { angles: [`${b}°`, text], thirds: [`${ac}`, `${df}`] })
  if (!figure) return null
  const narrower = df < ac
  const [from, to] = narrower ? [0, b] : [b, 180]
  const when = (bound: number) => frac(bound - e.b, e.a)
  /** c on the other side with its own sign. */
  const kept = (bound: number) => frac(bound + e.b, e.a)
  const solve = (sign: '<' | '>', bound: number): string[] => [
    `$${linTex(e)} ${sign} ${bound}$`,
    ...(e.b === 0 ? [] : [`$${e.a}x ${sign} ${bound === 0 ? -e.b : `${bound} ${signed(-e.b).trim()} = ${bound - e.b}`}$`]),
    `$x ${sign} ${when(bound)}$`,
  ]
  const byAngle = (sign: string, bound: number) => `Every angle of a triangle is ${sign === '>' ? 'more' : 'less'} than $${degrees(bound)}$.`
  const bySides = `$${third(q)} ${narrower ? '<' : '>'} ${third(p)}$, so $${angle(q)} ${narrower ? '<' : '>'} ${angle(p)}$.`
  const crossed = (bound: number) => ({ id: 'term_across_sign' as const, answer: kept(bound), witness: 'The plain number crossed the inequality sign and kept its sign.' })
  const [low, high] = [when(from), when(to)]
  return {
    title: 'Limits for x',
    prompt: `${matching(t)} Also, ${facts([`${angle(p)} = ${degrees(b)}`, `${angle(q)} = (${linTex(e)})^\\circ`, `${third(p)} = ${ac}`, `${third(q)} = ${df}`])}.`,
    figures: [figure],
    givens: [SCALE_NOTE],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Lower limit',
          ask: 'What you know about the two triangles puts $x$ between two limits. $x$ is greater than which number?',
          kind: 'exact',
          answer: low,
          hint: X_HINT,
          nudge: `Two things limit $${angle(q)}$: how the third sides compare, and what any angle of a triangle can be. Which one says that it is more than something?`,
          ruleCard: narrower ? 'gti-angle' : 'gti-hinge',
          reveal: [narrower ? byAngle('>', 0) : bySides, ...solve('>', from)],
          wrongNote: `Write down what $${angle(q)}$ has to be greater than, as an inequality with the whole expression. Then solve it.`,
        },
        [
          narrower && { id: 'gti_angle_not_positive', answer: '0', witness: `It is $${angle(q)}$ that has to be more than $${degrees(0)}$, not $x$ itself.` },
          !narrower && { id: 'gti_limit_for_angle', answer: String(b), given: true, witness: `That is what $${angle(q)}$ has to be greater than. The question is about $x$.` },
          crossed(from),
          // With DF < AC the same slip gives the answer of part b, so it cannot be named here.
          !narrower && { id: 'gti_hinge_reversed', answer: when(0), witness: `That comes from $${angle(q)} > ${degrees(0)}$. The third sides tell you more than that.` },
          { id: 'gti_next_whole', answer: frac(from - e.b + e.a, e.a), witness: 'That is the next whole number above the limit. $x$ does not have to be whole, so give the limit itself.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Upper limit',
          ask: '$x$ is less than which number?',
          kind: 'exact',
          answer: high,
          hint: X_HINT,
          nudge: `One of the two facts gave you the lower limit. What does the other one say about $${angle(q)}$?`,
          ruleCard: narrower ? 'gti-hinge' : 'gti-angle',
          reveal: [narrower ? bySides : byAngle('<', 180), ...solve('<', to)],
          wrongNote: `Write down what $${angle(q)}$ has to be less than, as an inequality with the whole expression. Then solve it.`,
        },
        [
          { id: 'gti_limit_for_angle', answer: String(to), ...(narrower ? { given: true as const } : {}), witness: `That is what $${angle(q)}$ has to be less than. The question is about $x$.` },
          crossed(to),
          { id: 'gti_hinge_reversed', answer: when(narrower ? 180 : b), witness: narrower ? `That comes from $${angle(q)} < ${degrees(180)}$. The third sides tell you more than that.` : `That comes from $${angle(q)} < ${angle(p)}$. Compare the third sides again.` },
          { id: 'gti_next_whole', answer: frac(to - e.b - e.a, e.a), witness: 'That is the next whole number below the limit. $x$ does not have to be whole, so give the limit itself.' },
        ],
      ),
    ],
    params: { b, k: e.a, c: e.b, ac, df, variant: 'range' },
  }
}

// --- the draw -----------------------------------------------------------------------------------------------------

/** Two different numbers, at least `gap` and at most `most` apart, in either order. */
function apart(rng: Rng, low: number, high: number, gap: number, most: number): [number, number] {
  const a = rng.int(low, high - gap)
  const b = rng.int(a + gap, Math.min(high, a + most))
  return rng.chance(0.5) ? [a, b] : [b, a]
}

/** Lengths of the marked sides exist that make both triangles, with angle b between them in the first: the best ones are two equal sides. */
export const possible = (b: number, ac: number, df: number): boolean => df < (ac / Math.sin(rad(b / 2))) * 0.97

function drawRange(rng: Rng, seed: number, t: Telling): PartsDraft | null {
  const plan = makeRng(mixSeed(seed, 0x77d))
  const narrower = plan.chance(0.5)
  // From the seed and not from the try, so that small limits are not favored. Not 7, which a catalog example prints.
  const low = plan.intExcept(4, 30, [7])
  const k = rng.int(2, 6)
  if (narrower) {
    if (k * low > 66) return null
    const b = k * rng.int(Math.ceil(30 / k), Math.floor(140 / k))
    const e = lin(k, -k * low)
    const [df, ac] = apart(rng, 6, 24, 2, 9).sort((p, q) => p - q) as [number, number]
    return rangeDraft(t, b, e, ac, df)
  }
  const b = 180 - k * rng.int(Math.ceil(40 / k), Math.floor(150 / k))
  const e = lin(k, b - k * low)
  if (e.b === 0 || Math.abs(e.b) > 60) return null
  const [ac, df] = apart(rng, 6, 24, 2, 9).sort((p, q) => p - q) as [number, number]
  return possible(b, ac, df) ? rangeDraft(t, b, e, ac, df) : null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { compareSides: 20, sidesDerived: 10, compareAngles: 20, anglesDerived: 10, range: 40 })
  const t: Telling = { names: rng.pick(PAIRS), opening: rng.int(0, 5), look: rng.int(0, 7), legs: [5, rng.int(38, 58) / 10], angle: rng.int(58, 84) }
  if (variant === 'range') return drawRange(rng, seed, t)
  // Half of the problems with one more step end in a tie.
  const tie = makeRng(mixSeed(seed, 0x7e1)).chance(0.5)
  if (variant === 'compareSides' || variant === 'sidesDerived') {
    const [b, e] = apart(rng, 30, 140, 5, 40)
    if (variant === 'compareSides') return compareSidesDraft(t, b, e)
    const a = rng.int(22, 158 - b)
    if (b > 136 || a < 22 || 180 - a - b < 22) return null
    const other = tie ? b : e
    // Every angle that is printed is a different number.
    return new Set([a, 180 - a - b, b, other]).size < (tie ? 3 : 4) || [a, 180 - a - b].includes(other) ? null : compareSidesDraft(t, b, other, [a, 180 - a - b])
  }
  const [ac, df] = apart(rng, 6, 24, 1, 8)
  if (variant === 'compareAngles') return compareAnglesDraft(t, ac, df)
  const legs = [rng.int(6, 18), rng.int(6, 18)] as const
  const end = tie ? ac : df
  const fits = [ac, end].every((s) => s < legs[0] + legs[1] && s > Math.abs(legs[0] - legs[1]) && angleFrom(legs[0], legs[1], s) >= 25 && angleFrom(legs[0], legs[1], s) <= 145)
  return fits && legs[0] !== legs[1] && !legs.includes(ac) && !legs.includes(end) ? compareAnglesDraft(t, ac, end, legs) : null
}

export const HINGE: PartsTemplate = {
  id: 'gti.hinge',
  title: 'Two triangles, two equal sides',
  description: 'Compare the third sides or the angles between, and find the limits for an angle written with x.',
  draw,
}
