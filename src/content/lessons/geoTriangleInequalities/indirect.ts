/**
 * gti.indirect: the first line of an indirect proof, what follows from it, and what that contradicts.
 *
 * What the words always hold: "Given: ..." and "Prove: ..." on two lines.
 *
 * The four first lines are built so that they do not tell which is right. Every family has problems with the goal turned
 * around (prove "is", prove "is not"), and both kinds show the same choices.
 */
import { makePart, planOf } from '@/content/parts/build'
import type { PartChoice, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { ErrorPatternId } from '@/shared/types'
import { linesFigure, triangleFigure } from './figures'
import { across, bar, deg, degrees, lin, linTex, measure, ORDERS, triangle, TRIANGLES, type Tri } from './write'

/** One line she can pick. Without a slip it is wrong for a reason that has no name here. */
interface Line {
  id: string
  text: string
  slip?: ErrorPatternId
  witness?: string
}

interface Proof {
  given: string
  goal: string
  figure?: PartsFigure | null
  /** The right one is first; the draw shuffles them. */
  assume: { lines: readonly [Line, Line, Line, Line]; reveal: string }
  follow: { ask: string; lines: readonly [Line, Line, Line, Line]; reveal: string[]; nudge: string; wrongNote: string }
  clash: { with: 'given' | 'angles' | 'sides'; reveal: string }
  params: Record<string, string | number | boolean>
}

const CLASHES: Record<'given' | 'angles' | 'sides' | 'itself', string> = {
  given: 'What the problem gives',
  angles: 'The angle sum of a triangle',
  sides: 'The Triangle Inequality',
  itself: 'The temporary assumption',
}

const OPENINGS = ['You are going to write an indirect proof.', 'Prove this indirectly.', 'Set up an indirect proof.', 'A friend wants to prove this indirectly and asks you for help.'] as const

const GOAL = 'That is the statement you want to prove. If you assume it, the proof has nothing left to show.'
const GOAL_CASE = 'If that is true, then what you want to prove is true as well. You cannot start by taking it for granted.'
const DENIED = 'That says the opposite of a given fact. The given facts are true, so they are not what you question.'
const TAKEN = 'That is already given, so there is nothing to assume about it.'
const FROM_GOAL = 'That line goes with the statement you want to prove, not with your assumption.'
const FROM_GIVEN = 'That line comes from what is given, not from your assumption.'
const OTHER_SIGN = 'That line does not say exactly what your assumption says. Look at its sign again.'

const goalLine = (id: string, text: string): Line => ({ id, text, slip: 'gti_assumed_goal', witness: GOAL })
const goalCase = (id: string, text: string): Line => ({ id, text, slip: 'gti_assumed_goal', witness: GOAL_CASE })
const inexact = (id: string, text: string, witness: string): Line => ({ id, text, slip: 'gti_not_exact_opposite', witness })
/** A line about the given: its denial, or the given itself. */
const givenLine = (id: string, text: string, denied: boolean): Line => ({ id, text, slip: 'gti_denied_given', witness: denied ? DENIED : TAKEN })
const elsewhere = (id: string, text: string, witness: string): Line => ({ id, text, slip: 'gti_not_from_assumption', witness })
/** The assumption rewritten, with another sign than it has. */
const otherSign = (id: string, text: string): Line => ({ id, text, slip: 'gti_sign_changed', witness: OTHER_SIGN })

export interface Telling {
  opening?: number
  /** Turns the order of the choices; 0 leaves the right one first. */
  shuffle?: number
}

function proofDraft(t: Telling, variant: string, p: Proof): PartsDraft {
  const { opening = 0, shuffle = 0 } = t
  const mix = <T>(list: readonly T[], salt: number): T[] => (shuffle === 0 ? [...list] : makeRng(mixSeed(shuffle, salt)).shuffle(list))
  const shown = (lines: readonly Line[], salt: number, write: (s: string) => string): PartChoice[] => mix(lines, salt).map((l) => ({ id: l.id, text: write(l.text) }))
  const slips = (lines: readonly Line[]): PartTrap[] => lines.flatMap((l) => (l.slip ? [{ id: l.slip, answer: l.id, witness: l.witness! }] : []))
  return {
    title: 'Indirect proof',
    prompt: `${OPENINGS[opening % OPENINGS.length]!}\nGiven: ${p.given}\nProve: ${p.goal}`,
    ...(p.figure ? { figures: [p.figure] } : {}),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'First line',
          ask: 'What is the first line of the proof?',
          kind: 'choice',
          answer: p.assume.lines[0].id,
          choices: shown(p.assume.lines, 1, (s) => `Assume temporarily that ${s}.`),
          layout: 'stack',
          nudge: 'An indirect proof begins by doubting one statement. Which one, and what is its exact opposite?',
          ruleCard: 'gti-opposite',
          reveal: [p.assume.reveal],
          wrongNote: 'Find the statement after “Prove”. When exactly would it be false?',
        },
        slips(p.assume.lines),
      ),
      makePart(
        {
          id: 'b',
          label: 'Next line',
          ask: p.follow.ask,
          kind: 'choice',
          answer: p.follow.lines[0].id,
          choices: shown(p.follow.lines, 2, (s) => `Then ${s}.`),
          layout: 'stack',
          nudge: p.follow.nudge,
          ruleCard: 'gti-facts',
          reveal: p.follow.reveal,
          wrongNote: p.follow.wrongNote,
        },
        slips(p.follow.lines),
      ),
      makePart(
        {
          id: 'c',
          label: 'Contradiction',
          ask: 'What does the line you have just found contradict?',
          kind: 'choice',
          answer: p.clash.with,
          choices: mix(['given', 'angles', 'sides', 'itself'] as const, 3).map((id) => ({ id, text: CLASHES[id] })),
          layout: 'stack',
          nudge: 'The line you have just found cannot be true. What do you already know that says so?',
          ruleCard: 'gti-indirect',
          reveal: [p.clash.reveal, `So the assumption is false. This proves that ${p.goal}`],
          wrongNote: 'Hold the line you have just found against each of the four. Which one cannot be true together with it?',
        },
        [{ id: 'gti_contradicts_itself', answer: 'itself', witness: 'You got the new line from the assumption, so those two agree with each other.' }],
      ),
    ],
    params: { ...p.params, variant },
  }
}

// --- inequalities -------------------------------------------------------------------------------------------------

export type Sign = '<' | '>' | '≤' | '≥'
const SIGNS: readonly Sign[] = ['<', '>', '≤', '≥']
const OPPOSITE: Record<Sign, Sign> = { '<': '≥', '>': '≤', '≤': '>', '≥': '<' }
/** The same direction with the borderline case the other way: < and ≤. */
const EDGE: Record<Sign, Sign> = { '<': '≤', '>': '≥', '≤': '<', '≥': '>' }
const strict = (s: Sign): boolean => s === '<' || s === '>'
/** The goal with its borderline case the other way: a case of a goal with ≤ or ≥, but more than a goal with < or > says. */
const nearGoal = (goal: Sign, text: string): Line =>
  strict(goal) ? inexact(EDGE[goal], text, 'That still takes in every case where the statement to prove is true. The opposite has to leave all of those out.') : goalCase(EDGE[goal], text)
const TEX: Record<Sign, string> = { '<': '<', '>': '>', '≤': '\\le', '≥': '\\ge' }

/** What is wrong with the opposite when only its borderline case is off. */
const edgeWitness = (right: Sign, n: string): string => (strict(right) ? `When ${n}, the statement to prove is true. The opposite may not take that case in.` : `When ${n}, the statement to prove is false too. The opposite has to take that case in.`)

/** px + q against r. `extra` is the third choice: an opposite, or a goal, with its borderline case off. */
export function algebraDraft(t: Telling, o: { p: number; q: number; n: number; goal: Sign; extra: 'opposite' | 'goal'; denied: boolean }): PartsDraft {
  const { p, q, n, goal } = o
  const r = p * n + q
  const right = OPPOSITE[goal]
  const x = (s: Sign) => `$x ${TEX[s]} ${n}$`
  const left = linTex(lin(p, q))
  const line = (s: Sign) => `$${left} ${TEX[s]} ${r}$`
  const sign = o.denied ? right : goal
  const follow = (s: Sign): Line => (s === right ? { id: s, text: line(s) } : s === goal ? elsewhere(s, line(s), FROM_GIVEN) : otherSign(s, line(s)))
  return proofDraft(t, 'algebra', {
    given: `${line(goal)}.`,
    goal: `${x(goal)}.`,
    assume: {
      lines: [
        { id: right, text: x(right) },
        goalLine(goal, x(goal)),
        o.extra === 'opposite' ? inexact(EDGE[right], x(EDGE[right]), edgeWitness(right, `$x = ${n}$`)) : nearGoal(goal, x(EDGE[goal])),
        givenLine('given', line(sign), o.denied),
      ],
      reveal: `Assume the opposite of ${x(goal)}, which is ${x(right)}.`,
    },
    follow: {
      ask: `Which line about $${left}$ says the same thing as your assumption?`,
      lines: [follow(right), ...SIGNS.filter((s) => s !== right).map(follow)] as unknown as [Line, Line, Line, Line],
      reveal: [`Multiply both sides of ${x(right)} by $${p}$: $${p}x ${TEX[right]} ${p * n}$.`, `Then ${q < 0 ? 'subtract' : 'add'} $${Math.abs(q)}$ ${q < 0 ? 'from' : 'to'} both sides: ${line(right)}.`],
      nudge: 'Build the given expression from x, one step at a time, on both sides of your assumption.',
      wrongNote: 'Start from your assumption and do the same to both sides. What happens to the sign?',
    },
    clash: { with: 'given', reveal: `The problem gives ${line(goal)}, and ${line(right)} says the opposite.` },
    params: { p, q, n, goal },
  })
}

/** AB and BC are known; the goal is one of the two limits for AC. */
export function lengthDraft(t: Telling, o: { names: Tri; ab: number; bc: number; limit: 'upper' | 'lower' }): PartsDraft {
  const { names, ab, bc } = o
  const upper = o.limit === 'upper'
  const [AB, BC, AC] = [across(names, 2), across(names, 0), across(names, 1)]
  // For the lower limit the longer known side stands alone.
  const [long, short] = ab > bc ? [AB, BC] : [BC, AB]
  const limit = upper ? ab + bc : Math.abs(bc - ab)
  const goal: Sign = upper ? '<' : '>'
  const right = OPPOSITE[goal]
  const side = (s: Sign) => `$${AC} ${TEX[s]} ${limit}$`
  const sum = (s: Sign) => `$${upper ? AC : `${AC} + ${short}`} ${TEX[s]} ${upper ? `${AB} + ${BC}` : long}$`
  return proofDraft(t, 'length', {
    given: `$${triangle(names)}$ with $${AB} = ${ab}$ and $${BC} = ${bc}$.`,
    goal: `${side(goal)}.`,
    assume: {
      lines: [{ id: right, text: side(right) }, goalLine(goal, side(goal)), inexact(EDGE[right], side(EDGE[right]), edgeWitness(right, `$${AC} = ${limit}$`)), nearGoal(goal, side(EDGE[goal]))],
      reveal: `Assume the opposite of ${side(goal)}, which is ${side(right)}.`,
    },
    follow: {
      ask: 'Which line says the same thing as your assumption?',
      lines: [
        { id: right, text: sum(right) },
        elsewhere(goal, sum(goal), FROM_GOAL),
        otherSign(EDGE[right], sum(EDGE[right])),
        otherSign(EDGE[goal], sum(EDGE[goal])),
      ],
      reveal: upper ? [`$${AB} + ${BC} = ${ab} + ${bc} = ${limit}$`, `So ${side(right)} says that ${sum(right)}.`] : [`Add $${short} = ${Math.min(ab, bc)}$ to both sides of ${side(right)}: the right side becomes $${limit} + ${Math.min(ab, bc)} = ${Math.max(ab, bc)}$, which is $${long}$.`, `So ${sum(right)}.`],
      nudge: 'Where does the number in your assumption come from? Write it with the two given sides.',
      wrongNote: 'Keep the sign of your assumption, and write its number with the two given sides.',
    },
    clash: { with: 'sides', reveal: 'In every triangle, two sides together are longer than the third side.' },
    params: { ab, bc, limit: o.limit },
  })
}

// --- "is" and "is not" ----------------------------------------------------------------------------------------------

const EQUAL = { true: '=', false: '\\ne' } as const
const eq = (left: string, right: string, same: boolean): string => `$${left} ${EQUAL[`${same}`]} ${right}$`

/** Two sides and the angles across from them. With equal lengths the goal is that the angles are equal. */
export function isoscelesDraft(t: Telling, o: { names: Tri; ab: number; ac: number; more: boolean; denied: boolean }): PartsDraft {
  const { names, ab, ac } = o
  const same = ab === ac
  const [B, C] = [measure(names[1]), measure(names[2])]
  const [AB, AC, BC] = [across(names, 2), across(names, 1), across(names, 0)]
  const angles = (e: boolean) => eq(B, C, e)
  const sides = (e: boolean) => eq(AB, AC, e)
  const uneven = `$${B} ${o.more ? '>' : '<'} ${C}$`
  const lengths = `$${AB} = ${ab}$ and $${AC} = ${ac}$`
  return proofDraft(t, 'isosceles', {
    given: `$${triangle([...names].sort() as unknown as Tri)}$ with ${lengths}.`,
    goal: `${angles(same)}.`,
    assume: {
      lines: [
        { id: 'opposite', text: angles(!same) },
        goalLine('goal', angles(same)),
        same ? inexact('uneven', uneven, 'That is only one of the two ways for the angles to differ. The opposite has to cover both.') : goalCase('uneven', uneven),
        givenLine('given', sides(o.denied ? !same : same), o.denied),
      ],
      reveal: `Assume the opposite of ${angles(same)}, which is ${angles(!same)}.`,
    },
    follow: {
      ask: 'What does your assumption tell you about the sides?',
      lines: [
        { id: 'opposite', text: sides(!same) },
        elsewhere('given', sides(same), FROM_GIVEN),
        { id: 'beside', text: eq(AB, BC, !same), slip: 'gti_side_beside_angle', witness: `$${bar(BC)}$ touches both of these angles, so it is not across from either of them.` },
        { id: 'other', text: eq(AB, BC, same) },
      ],
      reveal: [`$${bar(AC)}$ is across from $\\angle ${names[1]}$, and $${bar(AB)}$ is across from $\\angle ${names[2]}$.`, `${same ? 'Different' : 'Equal'} angles have ${same ? 'different' : 'equal'} sides across from them, so ${sides(!same)}.`],
      nudge: 'Your assumption compares two angles of one triangle. Which side is across from each of them?',
      wrongNote: 'Find the side that does not touch the first angle, and the side that does not touch the second.',
    },
    clash: { with: 'given', reveal: `The problem gives ${lengths}, so ${sides(same)}.` },
    params: { ab, ac },
  })
}

/** Two lines and a pair of corresponding angles. With equal measures the goal is that the lines are parallel. */
export function parallelDraft(t: Telling, o: { lines: readonly [string, string, string]; angles: readonly [number, number]; mirror: boolean; denied: boolean }): PartsDraft {
  const [m, n, across3] = o.lines
  const same = o.angles[0] === o.angles[1]
  const lines = (how: string) => `line $${m}$ ${how} line $${n}$`
  const parallel = (e: boolean) => lines(e ? 'is parallel to' : 'is not parallel to')
  const angles = (how: string) => `the two corresponding angles are ${how}`
  const congruent = (e: boolean) => angles(e ? 'congruent' : 'not congruent')
  const measures = `$${degrees(o.angles[0])}$ and $${degrees(o.angles[1])}$`
  return proofDraft(t, 'parallel', {
    given: same ? `line $${across3}$ crosses lines $${m}$ and $${n}$, and two corresponding angles measure $${degrees(o.angles[0])}$ each.` : `line $${across3}$ crosses lines $${m}$ and $${n}$, and two corresponding angles measure ${measures}.`,
    goal: `${parallel(same)}.`,
    figure: linesFigure(o.lines, o.angles, o.mirror),
    assume: {
      lines: [
        { id: 'opposite', text: parallel(!same) },
        goalLine('goal', parallel(same)),
        same ? inexact('square', lines('is perpendicular to'), 'That is only one way for two lines not to be parallel. The opposite has to cover all of them.') : goalCase('square', lines('is perpendicular to')),
        givenLine('given', congruent(o.denied ? !same : same), o.denied),
      ],
      reveal: `Assume the opposite of what you want to prove: ${parallel(!same)}.`,
    },
    follow: {
      ask: 'What does your assumption tell you about the two marked angles?',
      lines: [
        { id: 'opposite', text: congruent(!same) },
        elsewhere('given', congruent(same), FROM_GIVEN),
        { id: 'supplementary', text: angles('supplementary'), ...(same ? {} : { slip: 'geo_congruent_as_same_side' as const, witness: 'You used the rule for two angles between the lines on the same side. The marked angles are a different pair.' }) },
        { id: 'complementary', text: angles('complementary') },
      ],
      reveal: [same ? 'Corresponding angles are congruent only when the lines are parallel.' : 'When the lines are parallel, corresponding angles are congruent.', `So ${congruent(!same)}.`],
      nudge: 'What do you know about corresponding angles when lines are parallel, and when they are not?',
      wrongNote: 'Use only your assumption about the lines. What does it say about angles in the same position?',
    },
    clash: { with: 'given', reveal: `The problem gives the measures ${measures}, so ${congruent(same)}.` },
    params: { first: o.angles[0], second: o.angles[1] },
  })
}

/** One obtuse angle A. The goal is that angle B is not right, or that it is acute; both goals show the same four choices. */
export function angleSumDraft(t: Telling, o: { names: Tri; at: number; angle: number; goal: 'notRight' | 'acute' }): PartsDraft {
  const { names, angle } = o
  const other = (o.at + 1) % 3
  const [A, B] = [names[o.at]!, names[other]!]
  const is = (how: string) => `$\\angle ${B}$ ${how}`
  const total = angle + 90
  const sum = (sign: string) => `$${measure(A)} + ${measure(B)} ${sign} ${degrees(total)}$`
  const notRight = o.goal === 'notRight'
  const goal = is(notRight ? 'is not a right angle' : 'is acute')
  const right = is(notRight ? 'is a right angle' : 'is not acute')
  return proofDraft(t, 'angleSum', {
    given: `$${triangle(names)}$ with $${measure(A)} = ${degrees(angle)}$.`,
    goal: `${goal}.`,
    assume: {
      lines: notRight
        ? [
            { id: 'right', text: right },
            goalLine('notRight', goal),
            goalCase('acute', is('is acute')),
            inexact('notAcute', is('is not acute'), 'That also allows an obtuse angle, and then the statement to prove would still be true.'),
          ]
        : [
            { id: 'notAcute', text: right },
            goalLine('acute', goal),
            inexact('right', is('is a right angle'), 'That is only one way for the statement to prove to be false. The opposite has to cover all of them.'),
            inexact('notRight', is('is not a right angle'), 'That still allows the statement to prove to be true.'),
          ],
      reveal: `Assume the opposite of what you want to prove: ${right}.`,
    },
    follow: {
      ask: 'Which line says the same thing as your assumption?',
      lines: notRight
        ? [{ id: 'right', text: sum('=') }, elsewhere('notRight', sum('\\ne'), FROM_GOAL), otherSign('notAcute', sum('\\ge')), otherSign('acute', sum('<'))]
        : [{ id: 'notAcute', text: sum('\\ge') }, elsewhere('acute', sum('<'), FROM_GOAL), otherSign('right', sum('=')), otherSign('notRight', sum('\\ne'))],
      reveal: [`Your assumption means $${measure(B)} ${notRight ? '=' : '\\ge'} 90^\\circ$.`, `$${angle} + 90 = ${total}$, so ${sum(notRight ? '=' : '\\ge')}.`],
      nudge: `Write your assumption as a line about $${measure(B)}$ and a number. Then add $${measure(A)}$ to both sides.`,
      wrongNote: `What does your assumption say about $${measure(B)}$: equal to a number, more, less, or not equal? The sum keeps that sign.`,
    },
    clash: { with: 'angles', reveal: `All three angles add up to $180^\\circ$, and $${total}^\\circ$ is already more than that.` },
    params: { angle, goal: o.goal },
  })
}

/** A point and the two ends of a segment. With equal distances the goal is that the point is on the perpendicular bisector. */
export function bisectorDraft(t: Telling, o: { point: string; ends: readonly [string, string]; lengths: readonly [number, number]; base: number; look: number; denied: boolean }): PartsDraft {
  const { point: P, ends, lengths } = o
  const [PA, PB] = ends.map((e) => P + e) as [string, string]
  const AB = ends.join('')
  const same = lengths[0] === lengths[1]
  const on = (how: string) => `$${P}$ ${how} $${bar(AB)}$`
  const place = (e: boolean) => on(e ? 'is on the perpendicular bisector of' : 'is not on the perpendicular bisector of')
  const equal = (e: boolean) => eq(PA, PB, e)
  const known = `$${PA} = ${lengths[0]}$ and $${PB} = ${lengths[1]}$`
  // Sides across from P, A and B.
  const [p, a, b] = [o.base, lengths[1], lengths[0]]
  const corner = (x: number, y: number, z: number) => deg(Math.acos((y * y + z * z - x * x) / (2 * y * z)))
  const figure = triangleFigure([P, ends[0], ends[1]], [corner(p, a, b), corner(a, p, b), corner(b, p, a)], { sides: [undefined, String(a), String(b)] }, o.look)
  if (figure?.kind === 'geo') figure.spec = { ...figure.spec, ariaLabel: `Point ${P} joined to both ends of segment ${AB}, with the two lengths written beside the segments.` }
  return proofDraft(t, 'bisector', {
    given: `${known}.`,
    goal: `${place(same)}.`,
    figure,
    assume: {
      lines: [
        { id: 'opposite', text: place(!same) },
        goalLine('goal', place(same)),
        same ? goalCase('middle', on('is the midpoint of')) : inexact('middle', on('is the midpoint of'), 'That is only one of the places where the statement to prove would be false. The opposite has to cover all of them.'),
        givenLine('given', equal(o.denied ? !same : same), o.denied),
      ],
      reveal: `Assume the opposite of what you want to prove: ${place(!same)}.`,
    },
    follow: {
      ask: `What does your assumption tell you about distances from $${P}$?`,
      lines: [{ id: 'opposite', text: equal(!same) }, elsewhere('given', equal(same), FROM_GIVEN), { id: 'base', text: eq(PA, AB, !same) }, { id: 'other', text: eq(PA, AB, same) }],
      reveal: [`A point is on the perpendicular bisector of $${bar(AB)}$ exactly when it is equally far from $${ends[0]}$ and $${ends[1]}$.`, `So ${equal(!same)}.`],
      nudge: 'What is special about the distances from a point on the perpendicular bisector of a segment?',
      wrongNote: `Compare the distances from $${P}$ to the two ends of the segment.`,
    },
    clash: { with: 'given', reveal: `The problem gives ${known}, so ${equal(same)}.` },
    params: { first: lengths[0], second: lengths[1] },
  })
}

// --- the draw -----------------------------------------------------------------------------------------------------

/** One name for a length or an angle pair: the same twice, or two that differ. */
const pairOf = (rng: Rng, low: number, high: number, gap: number, most: number, same: boolean): [number, number] => {
  const a = rng.int(low, high)
  if (same) return [a, a]
  const b = a + rng.sign() * rng.int(gap, most)
  return [a, b]
}

const LINES = [
  ['j', 'k', 't'],
  ['m', 'n', 't'],
  ['p', 'q', 't'],
  ['a', 'b', 'c'],
  ['r', 's', 't'],
  ['k', 'n', 'p'],
] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { algebra: 14, isosceles: 13, parallel: 13, bisector: 13, angleSum: 23, length: 24 })
  // From the seed, so that both kinds of goal come up as often as planned.
  const same = makeRng(mixSeed(seed, 0x9b3)).chance(0.5)
  const t: Telling = { opening: rng.int(0, 3), shuffle: rng.int(1, 1e6) }
  const denied = rng.chance(0.5)
  if (variant === 'algebra') {
    const goal = rng.pick(SIGNS)
    return algebraDraft(t, { p: rng.int(2, 7), q: rng.sign() * rng.int(2, 15), n: rng.int(2, 14), goal, extra: rng.chance(0.5) ? 'opposite' : 'goal', denied })
  }
  if (variant === 'length') {
    const [ab, bc] = pairOf(rng, 6, 25, 2, 12, false)
    return Math.min(ab, bc) < 3 ? null : lengthDraft(t, { names: rng.pick(TRIANGLES), ab, bc, limit: same ? 'upper' : 'lower' })
  }
  if (variant === 'angleSum') return angleSumDraft(t, { names: rng.pick(TRIANGLES), at: rng.int(0, 2), angle: rng.int(91, 145), goal: same ? 'notRight' : 'acute' })
  if (variant === 'parallel') {
    const angles = pairOf(rng, 55, 125, 4, 12, same)
    // Two angles that add to 180° would make one of the wrong lines true.
    return angles[0] + angles[1] === 180 ? null : parallelDraft(t, { lines: rng.pick(LINES), angles, mirror: rng.chance(0.5), denied })
  }
  const [one, two] = pairOf(rng, 7, 24, 2, 6, same)
  if (two < 5) return null
  if (variant === 'isosceles') {
    // Any of the three vertices can be the one between the two known sides.
    const o = rng.pick(ORDERS)
    const names = rng.pick(TRIANGLES)
    const turned = [names[o[0]]!, ...[names[o[1]]!, names[o[2]]!].sort()] as unknown as Tri
    return isoscelesDraft(t, { names: turned, ab: one, ac: two, more: rng.chance(0.5), denied })
  }
  const base = rng.int(Math.ceil((one + two) * 0.45), Math.floor((one + two) * 0.75))
  const ends = rng.pick([['A', 'B'], ['C', 'D'], ['E', 'F'], ['J', 'K'], ['R', 'S']] as const)
  return bisectorDraft(t, { point: rng.pick(['P', 'Q', 'T', 'W']), ends, lengths: [one, two], base, look: rng.int(0, 19), denied })
}

export const INDIRECT: PartsTemplate = {
  id: 'gti.indirect',
  title: 'Indirect proof',
  description: 'Choose the first line of an indirect proof, find what follows from it, and see what it contradicts.',
  draw,
}
