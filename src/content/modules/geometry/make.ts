/**
 * Builds one geometry problem from a seed. Every trap is the value that slip produces on
 * this problem. A candidate equal to the right answer is dropped, and the earlier slip
 * keeps a value when two slips agree.
 */
import type { ErrorPatternId } from '@/shared/types'
import type { GeometryAnswer, GeometryStageId, RuleCard } from '@/content/types'
import type { Rng } from '@/content/rng'
import { ERROR_PATTERNS } from '@/engine'
import { rat } from '@/notation'
import { formatPoint, formatQty, geoQty, readGeoAnswer, sameGeoValue, simplifyRadical } from './answer'
import type { GeoBuilt } from './build'
import { assertClearFigure, assertLabelsInTheirAngles, drawX, fitPair, fitThrough, pickShare, redraw, shareOf } from './draw'
import { assertGeoAnswer, exampleShowsAnswer, exposed, gradeGeoStage } from './grade'
import {
  angleLabel,
  atX,
  evalLin,
  formatLin,
  lin,
  qIs,
  qText,
  showNum,
  showPt,
  solveEqual,
  solveText,
  type Lin,
} from './expr'
import {
  angleFan,
  complementaryFigure,
  gridFigure,
  linearFigure,
  measureLabel,
  plainAngle,
  segmentFigure,
  separateAngles,
  verticalFigure,
} from './figures'
import { ANGLE_RULES, GEO_RULE_FOR, GEO_RULE_IDS, SEGMENT_RULES } from './rules'

const INSTRUCTIONS = 'Type an exact value for each part.'
type StageId = GeometryStageId

interface Draft {
  id: ErrorPatternId
  stage: StageId
  text: string
  witness: string
}

interface Names {
  left: string
  right: string
  whole: string
}

const X_HINT = 'A number, like 7 or x = 7.'
// 2√3 is never a distance between grid points (12 is not a sum of two squares).
const LEN_HINT = 'A length. A square root should be in simplest form, like 2√3.'
const DEG_HINT = 'Degrees, like 50, 50°, or 50 deg.'
const PT_HINT = 'A point, like (2, -3).'
/** A format example that happens to be this part's answer is swapped for another. */
const OTHER_EXAMPLE: Record<string, string> = { '7': '9', '50': '35', '(2, -3)': '(-4, 1)' }
function hintFor(hint: string, answerText: string): string {
  const other = OTHER_EXAMPLE[answerText]
  return other && hint.includes(answerText) ? hint.split(answerText).join(other) : hint
}

function keep(out: Draft[], draft: Draft, right: string): void {
  const got = readGeoAnswer(draft.text)
  const expect = readGeoAnswer(right)
  if (!got.ok || !got.simplest || !expect.ok || !expect.simplest) return
  if (sameGeoValue(got.value, expect.value)) return
  if (out.some((t) => t.stage === draft.stage && sameText(t.text, draft.text))) return
  out.push(draft)
}

function sameText(a: string, b: string): boolean {
  const left = readGeoAnswer(a)
  const right = readGeoAnswer(b)
  return left.ok && right.ok && left.simplest && right.simplest && sameGeoValue(left.value, right.value)
}

function choose(traps: Draft[], seed: number): Draft {
  if (traps.length === 0) throw new Error('no trap')
  return traps[(seed - 1) % traps.length]!
}

function accept(built: GeoBuilt): GeoBuilt {
  assertGeoAnswer('draw', built.answer)
  return built
}

// --- the gate every drawn problem passes ------------------------------------------

/** An answer is found in either spelling, "(-3, 2)" or "(−3, 2)", and as a coefficient: 5 is in "5x". */
function shows(said: string, answerText: string): boolean {
  return exposed(said.replace(/−/g, '-'), answerText) || exampleShowsAnswer(said, answerText)
}

/** Why a drawn problem may not ship: a card, a note, or the figure gives an answer away, or a label is unreadable. */
function clashOf(answer: GeometryAnswer, cards: readonly RuleCard[]): string | null {
  // Like with like: a point on a card is no hint for a number, and the reverse.
  const sameKind = (text: string, answerText: string) => text.includes('(') === answerText.startsWith('(')
  for (const [i, stage] of answer.stages.entries()) {
    const right = stage.answerText
    const notes = [answer.prompt, stage.hint, stage.nudge, ...stage.traps.map((t) => t.witness)]
    for (const typed of ['banana', '1001', '(101, 103)']) {
      const g = gradeGeoStage(answer, stage.id, typed)
      notes.push(g.verdict === 'mistake' ? g.witness : g.message)
    }
    for (const earlier of answer.stages.slice(0, i)) notes.push(earlier.nudge, ...earlier.reveal, ...earlier.traps.map((t) => t.witness))
    if (notes.some((said) => shows(said, right))) return `a note shows ${right}`
    for (const trap of stage.traps) {
      const example = ERROR_PATTERNS[trap.id].example
      if (sameKind(example, right) && exampleShowsAnswer(example, right)) return `the example of ${trap.id} shows ${right}`
    }
    for (const card of cards) {
      const result = (card.example ?? '').split(/=|→/).pop()!.trim()
      if (sameKind(result, right) && exampleShowsAnswer(result, right)) return `the card ${card.id} shows ${right}`
    }
  }
  return null
}

function ship(built: GeoBuilt, cards: readonly RuleCard[]): GeoBuilt {
  accept(built)
  const clash = clashOf(built.answer, cards)
  if (clash) throw new Error(clash)
  assertClearFigure(built.answer.figure)
  assertLabelsInTheirAngles(built.answer.figure)
  return built
}

// --- worked lines -----------------------------------------------------------------

/** A term of a sum in a worked line: "(2x + 12)", "3x", or "41" for a measure the problem gives. */
function term(e: Lin): string {
  return e.a === 0 || e.b === 0 ? formatLin(e) : `(${formatLin(e)})`
}

function plus(e: Lin, f: Lin): Lin {
  return lin(e.a + f.a, e.b + f.b)
}

/** "AB = 3x + 4 = 3(12) + 4 = 40.": the asked expression with x put in. */
function putIn(name: string, e: Lin, x: number, unit: '' | '°'): string {
  return `${name} = ${formatLin(e)} = ${atX(e, x)}${unit}.`
}

/** A number inside a formula: "(−5)" after an operation, "5" when it is not negative. */
function inner(n: number): string {
  return n < 0 ? `(${showNum(n)})` : String(n)
}

/** An answer in a sentence, with the printed minus sign. */
function neat(answerText: string): string {
  return answerText.replace(/-/g, '−')
}

function num(n: number): string {
  return String(n)
}

function rulesFor(stages: GeometryAnswer['stages'], trap: ErrorPatternId): string[] {
  const ids = stages.map((s) => s.ruleCard)
  const extra = isMapped(trap) ? GEO_RULE_FOR[trap] : undefined
  return [...new Set([...ids, ...(extra ? [extra] : [])])]
}

function isMapped(id: ErrorPatternId): id is keyof typeof GEO_RULE_FOR {
  return Object.prototype.hasOwnProperty.call(GEO_RULE_FOR, id)
}

function pack(
  question: GeometryAnswer['question'],
  prompt: string,
  figure: GeometryAnswer['figure'],
  stages: GeometryAnswer['stages'],
  lengths: number[],
  angles: number[],
  reveal: string[],
  seed: number,
  title: string,
  params: Record<string, number | string | boolean>,
): GeoBuilt {
  const traps = stages.flatMap((s) => s.traps.map((t) => ({ ...t, stage: s.id })))
  const picked = choose(traps, seed)
  const answer: GeometryAnswer = {
    type: 'geometry',
    question,
    prompt,
    figure,
    stages,
    lengths,
    angles,
    expectedDisplay: stages.map((s) => `${s.label} = ${s.answerText}`).join(', '),
    reveal,
    ruleCards: rulesFor(stages, picked.id),
    trap: picked.id,
    trapStage: picked.stage,
    trapAnswer: picked.text,
  }
  return { answer, title, instructions: INSTRUCTIONS, params }
}

function numberStage(
  id: StageId,
  label: string,
  hint: string,
  answerText: string,
  nudge: string,
  ruleCard: string,
  reveal: string[],
  traps: Draft[],
): GeometryAnswer['stages'][number] {
  return {
    id,
    kind: 'number',
    ...(hint === DEG_HINT ? { unit: 'deg' as const } : {}),
    label,
    hint: hintFor(hint, answerText),
    answerText,
    nudge,
    ruleCard,
    reveal,
    traps: traps.filter((t) => t.stage === id).map(({ id: trapId, text, witness }) => ({ id: trapId, text, witness })),
  }
}

function pointStage(label: string, answerText: string, nudge: string, ruleCard: string, reveal: string[], traps: Draft[]): GeometryAnswer['stages'][number] {
  return {
    id: 'result',
    kind: 'point',
    label,
    hint: hintFor(PT_HINT, answerText),
    answerText,
    nudge,
    ruleCard,
    reveal,
    traps: traps.filter((t) => t.stage === 'result').map(({ id, text, witness }) => ({ id, text, witness })),
  }
}

// --- segment and angle addition ------------------------------------------------

interface SumSpec {
  x: number
  left: Lin
  right: Lin
  whole: Lin
  ask: 'left' | 'right' | 'whole'
}

type SumForm = 'number' | 'expression' | 'piece'

/** Half the wholes are numbers, three in ten are expressions, and in one problem of five a piece is a number. */
const SUM_FORMS: readonly (readonly [SumForm, number])[] = [
  ['number', 50],
  ['expression', 30],
  ['piece', 20],
]

function drawSumProblem(topic: 'segment' | 'angle', seed: number): GeoBuilt {
  const form = shareOf(seed, 401, SUM_FORMS)
  return redraw(`${topic} addition`, seed, 402, (rng) => ship(finishSum(topic, sumSpec(topic, form, rng), seed), topic === 'segment' ? SEGMENT_RULES : ANGLE_RULES))
}

function sumSpec(topic: 'segment' | 'angle', form: SumForm, rng: Rng): SumSpec {
  const x = drawX(rng)
  const [lo, hi, most] = topic === 'segment' ? [6, 60, 110] : [12, 95, 174]
  const p = rng.int(lo, hi)
  const q = rng.int(lo, hi)
  if (p === q || p + q > most) throw new Error('piece sizes')
  // An unmarked right angle would look like a fact the problem forgot to say.
  if (topic === 'angle' && [p, q, p + q].includes(90)) throw new Error('right angle')
  if (form === 'number') {
    const [left, right] = fitPair(rng, p, q, x)
    return { x, left, right, whole: lin(0, p + q), ask: rng.pick(['left', 'right'] as const) }
  }
  // The whole is asked in three of ten problems, and never where it is printed as a number.
  const wholeAsked = rng.chance(0.6)
  if (form === 'expression') {
    const [left, right] = fitPair(rng, p, q, x)
    const whole = fitThrough(rng, p + q, x, [left.a, right.a, left.a + right.a])
    return { x, left, right, whole, ask: wholeAsked ? 'whole' : rng.pick(['left', 'right'] as const) }
  }
  const numberFirst = rng.chance(0.5)
  const piece = fitThrough(rng, numberFirst ? q : p, x)
  const whole = fitThrough(rng, p + q, x, [piece.a])
  return {
    x,
    left: numberFirst ? lin(0, p) : piece,
    right: numberFirst ? piece : lin(0, q),
    whole,
    ask: wholeAsked ? 'whole' : numberFirst ? 'right' : 'left',
  }
}

/** The problem with these exact expressions, for the hand-worked cases. */
export function handAddition(topic: 'segment' | 'angle', spec: SumSpec, seed = 1): GeoBuilt {
  return accept(finishSum(topic, spec, seed))
}

function finishSum(topic: 'segment' | 'angle', spec: SumSpec, seed: number): GeoBuilt {
  const { x, left, right, whole, ask } = spec
  const leftVal = evalLin(left, x)
  const rightVal = evalLin(right, x)
  const wholeVal = evalLin(whole, x)
  if (leftVal + rightVal !== wholeVal) throw new Error('parts do not add to the whole')
  if (leftVal <= 0 || rightVal <= 0 || wholeVal <= 0) throw new Error('nonpositive length')
  if (topic === 'angle' && (leftVal >= 180 || rightVal >= 180 || wholeVal >= 180)) throw new Error('angle out of range')
  const names: Names = topic === 'segment' ? { left: 'AB', right: 'BC', whole: 'AC' } : { left: 'm∠ABD', right: 'm∠DBC', whole: 'm∠ABC' }
  const askedVal = ask === 'left' ? leftVal : ask === 'right' ? rightVal : wholeVal
  const askedName = names[ask]
  const xText = num(x)
  const askedText = num(askedVal)
  const traps: Draft[] = []
  const parts = solveEqual(left, right)
  const partWhole = solveEqual(left, whole) ?? solveEqual(right, whole)
  if (parts) {
    keep(traps, {
      id: 'geo_parts_equal',
      stage: 'x',
      text: qText(parts),
      witness: `${names.left} is ${formatLin(left)} and ${names.right} is ${formatLin(right)}. Setting those equal gives x = ${neat(qText(parts))}. Nothing in the figure marks the two pieces congruent, so they are not the same ${topic === 'segment' ? 'length' : 'measure'}.`,
    }, xText)
  }
  if (partWhole) {
    const which = solveEqual(left, whole) ? names.left : names.right
    keep(traps, {
      id: 'geo_part_equals_whole',
      stage: 'x',
      text: qText(partWhole),
      witness: `Setting ${which} equal to ${names.whole} gives x = ${neat(qText(partWhole))}. ${which} is one piece of ${names.whole}, and the other piece is not zero.`,
    }, xText)
  }
  keep(traps, {
    id: 'geo_answered_x',
    stage: 'result',
    text: xText,
    witness: `${xText} is the value of x. ${askedName} is what you get after you substitute, and ${xText} is not that ${topic === 'segment' ? 'length' : 'measure'}.`,
  }, askedText)
  const halfVal = ask === 'whole' ? leftVal : wholeVal
  const halfName = ask === 'whole' ? names.left : names.whole
  keep(traps, {
    id: 'geo_half_for_whole',
    stage: 'result',
    text: num(halfVal),
    witness: `${num(halfVal)} is ${halfName}. This part asks for ${askedName}. One piece and the whole are not the same number.`,
  }, askedText)
  const want = ['geo_parts_equal', 'geo_part_equals_whole', 'geo_answered_x', 'geo_half_for_whole']
  if (!want.every((id) => traps.some((t) => t.id === id))) throw new Error(`missing traps ${traps.map((t) => t.id).join(',')}`)
  const rule = topic === 'segment' ? GEO_RULE_IDS.segment : GEO_RULE_IDS.angle
  const postulate = topic === 'segment' ? 'segment addition postulate' : 'angle addition postulate'
  const equation = `${term(left)} + ${term(right)} = ${formatLin(whole)}`
  const xReveal = [
    `The ${postulate} says ${names.left} + ${names.right} = ${names.whole}.`,
    `That is ${equation}.`,
    `Combine like terms: ${solveText(plus(left, right), whole)}.`,
  ]
  const resultReveal = [putIn(askedName, ask === 'left' ? left : ask === 'right' ? right : whole, x, topic === 'angle' ? '°' : '')]
  const prompt = topic === 'segment'
    ? `B is between A and C, with AB = ${formatLin(left)}, BC = ${formatLin(right)}, and AC = ${formatLin(whole)}. Find x, then the length of ${askedName}.`
    : `D is in the interior of ∠ABC, with m∠ABD = ${formatLin(left)}, m∠DBC = ${formatLin(right)}, and m∠ABC = ${formatLin(whole)}. Find x, then ${askedName}.`
  const figure = topic === 'segment'
    ? segmentFigure({
        ab: leftVal,
        ac: wholeVal,
        abLabel: formatLin(left),
        bcLabel: formatLin(right),
        acLabel: formatLin(whole),
        aria: `Points A, B, and C are collinear, with B between A and C. AB is labeled ${formatLin(left)}, BC is labeled ${formatLin(right)}, and AC is labeled ${formatLin(whole)}.`,
      })
    : angleFan({
        toD: leftVal,
        toC: wholeVal,
        abd: measureLabel(left),
        dbc: measureLabel(right),
        abc: measureLabel(whole),
        aria: `Ray BD is in the interior of angle ABC. Angle ABD is labeled ${measureLabel(left)}, angle DBC is labeled ${measureLabel(right)}, and angle ABC is labeled ${measureLabel(whole)}.`,
      })
  const xNudge = topic === 'segment'
    ? 'The two pieces of the segment together make the whole segment. Write that as one equation.'
    : 'The two pieces of the angle together make the whole angle. Write that as one equation.'
  return pack(
    topic === 'segment' ? 'addition' : 'angleAddition',
    prompt,
    figure,
    [
      numberStage('x', 'x', X_HINT, xText, xNudge, rule, xReveal, traps),
      numberStage('result', askedName, topic === 'segment' ? LEN_HINT : DEG_HINT, askedText, 'Put the value of x into the expression this part asks for.', GEO_RULE_IDS.substitute, resultReveal, traps),
    ],
    [leftVal, rightVal, wholeVal],
    topic === 'angle' ? [leftVal, rightVal, wholeVal] : [],
    [...xReveal, ...resultReveal],
    seed,
    topic === 'segment' ? 'Segment addition' : 'Angle addition',
    { x, ask, leftA: left.a, leftB: left.b, rightA: right.a, rightB: right.b, whole: wholeVal, asked: askedVal },
  )
}

// --- midpoint and bisector ----------------------------------------------------

interface HalfSpec {
  shape: 'A' | 'B'
  x: number
  left: Lin
  right: Lin
  /** Whole as an expression. Shape A still stores a constant so the value is easy to read. */
  whole: Lin
  ask: 'left' | 'whole'
}

function drawHalfProblem(topic: 'midpoint' | 'bisector', seed: number): GeoBuilt {
  const shape = shareOf(seed, 411, [['A', 50], ['B', 50]] as const)
  return redraw(topic, seed, 412, (rng) => ship(finishHalf(topic, halfSpec(topic, shape, rng), seed), topic === 'midpoint' ? SEGMENT_RULES : ANGLE_RULES))
}

/** Shape A gives both halves in x. Shape B gives one half and the whole in x. */
function halfSpec(topic: 'midpoint' | 'bisector', shape: 'A' | 'B', rng: Rng): HalfSpec {
  const x = drawX(rng)
  const half = topic === 'midpoint' ? rng.int(6, 60) : rng.int(12, 85)
  if (topic === 'bisector' && half === 45) throw new Error('right angle')
  const left = fitThrough(rng, half, x)
  const ask = rng.pick(['left', 'whole'] as const)
  if (shape === 'A') return { shape, x, left, right: fitThrough(rng, half, x, [left.a]), whole: lin(0, 2 * half), ask }
  // Not left.a (part = whole would have no solution) and not 2 * left.a (2(part) = whole would be true for every x).
  return { shape, x, left, right: lin(0, 0), whole: fitThrough(rng, 2 * half, x, [left.a, 2 * left.a]), ask }
}

export function handHalves(topic: 'midpoint' | 'bisector', spec: HalfSpec, seed = 1): GeoBuilt {
  return accept(finishHalf(topic, spec, seed))
}

function finishHalf(topic: 'midpoint' | 'bisector', spec: HalfSpec, seed: number): GeoBuilt {
  const { shape, x, left, ask } = spec
  const halfVal = evalLin(left, x)
  const rightVal = shape === 'A' ? evalLin(spec.right, x) : halfVal
  const wholeVal = shape === 'A' ? 2 * halfVal : evalLin(spec.whole, x)
  if (halfVal !== rightVal || wholeVal !== 2 * halfVal) throw new Error('halves do not match')
  if (shape === 'B' && spec.whole.a === 2 * left.a) throw new Error('the whole is twice the piece for every x')
  if (halfVal <= 0 || wholeVal <= 0) throw new Error('nonpositive')
  if (topic === 'bisector' && (halfVal >= 180 || wholeVal >= 180)) throw new Error('angle out of range')
  const piece = topic === 'midpoint' ? 'AM' : 'm∠ABD'
  const other = topic === 'midpoint' ? 'MB' : 'm∠DBC'
  const wholeName = topic === 'midpoint' ? 'AB' : 'm∠ABC'
  const askedName = ask === 'whole' ? wholeName : piece
  const askedVal = ask === 'whole' ? wholeVal : halfVal
  const xText = num(x)
  const askedText = num(askedVal)
  const traps: Draft[] = []
  if (shape === 'B') {
    const slipped = solveEqual(left, spec.whole)
    if (!slipped || qIs(slipped, x)) throw new Error('part-equals-whole is not a different x')
    keep(traps, {
      id: 'geo_part_equals_whole',
      stage: 'x',
      text: qText(slipped),
      witness: `Setting ${piece} equal to ${wholeName} gives x = ${neat(qText(slipped))}. ${piece} is one piece, and ${wholeName} is twice that piece.`,
    }, xText)
  }
  const halfGiven = ask === 'whole' ? halfVal : wholeVal
  const halfGivenName = ask === 'whole' ? piece : wholeName
  keep(traps, {
    id: 'geo_half_for_whole',
    stage: 'result',
    text: num(halfGiven),
    witness: `${num(halfGiven)} is ${halfGivenName}. This part asks for ${askedName}. The whole is twice one piece, so the piece and the whole are different numbers.`,
  }, askedText)
  keep(traps, {
    id: 'geo_answered_x',
    stage: 'result',
    text: xText,
    witness: `${xText} is the value of x, not ${askedName}. Substitute it into the expression.`,
  }, askedText)
  const want = shape === 'A' ? ['geo_half_for_whole', 'geo_answered_x'] : ['geo_part_equals_whole', 'geo_half_for_whole', 'geo_answered_x']
  if (!want.every((id) => traps.some((t) => t.id === id))) throw new Error(`missing half traps ${traps.map((t) => t.id).join(',')}`)
  const rule = topic === 'midpoint' ? GEO_RULE_IDS.midpoint : GEO_RULE_IDS.bisector
  const who = topic === 'midpoint' ? 'M is the midpoint of AB' : 'BD bisects ∠ABC'
  const given = shape === 'A'
    ? `${piece} = ${formatLin(left)} and ${other} = ${formatLin(spec.right)}`
    : `${piece} = ${formatLin(left)} and ${wholeName} = ${formatLin(spec.whole)}`
  const prompt = `${who}. ${given}. Find x, then ${topic === 'midpoint' ? `the length of ${askedName}` : askedName}.`
  const xHow = shape === 'A'
    ? `The marks mean ${piece} = ${other}: ${solveText(left, spec.right)}.`
    : `${topic === 'midpoint' ? 'A midpoint' : 'A bisector'} makes the whole twice one piece: 2(${formatLin(left)}) = ${formatLin(spec.whole)}. That is ${solveText(plus(left, left), spec.whole)}.`
  const xReveal = [xHow]
  const unit = topic === 'bisector' ? '°' : ''
  const resultReveal = [
    ask === 'left'
      ? putIn(piece, left, x, unit)
      : shape === 'B'
        ? putIn(wholeName, spec.whole, x, unit)
        : `${piece} = ${atX(left, x)}${unit}, and the whole is twice that: ${wholeName} = 2 · ${halfVal} = ${wholeVal}${unit}.`,
  ]
  const figure = topic === 'midpoint'
    ? segmentFigure({
        ab: halfVal,
        ac: wholeVal,
        abLabel: formatLin(left),
        bcLabel: shape === 'A' ? formatLin(spec.right) : undefined,
        acLabel: shape === 'B' ? formatLin(spec.whole) : undefined,
        ticks: true,
        aria: `M is the midpoint of AB, and the two halves are marked with matching ticks. AM is labeled ${formatLin(left)}${shape === 'A' ? `, and MB is labeled ${formatLin(spec.right)}` : `, and AB is labeled ${formatLin(spec.whole)}`}.`,
      })
    : angleFan({
        toD: halfVal,
        toC: wholeVal,
        abd: measureLabel(left),
        dbc: shape === 'A' ? measureLabel(spec.right) : undefined,
        abc: shape === 'B' ? measureLabel(spec.whole) : undefined,
        congruent: true,
        aria: `BD bisects angle ABC, and the two halves are marked with matching arcs. Angle ABD is labeled ${measureLabel(left)}${shape === 'A' ? `, and angle DBC is labeled ${measureLabel(spec.right)}` : `, and angle ABC is labeled ${measureLabel(spec.whole)}`}.`,
      })
  const xNudge = shape === 'A'
    ? 'The marks show that the two pieces match. Write that as an equation.'
    : 'The marked point cuts the whole in half, so the whole is twice one piece.'
  // The midpoint figure names the middle point M, but segmentFigure always labels B. Rename by rebuilding points.
  const fixed = topic === 'midpoint' ? renameMidpoint(figure, halfVal, wholeVal) : figure
  return pack(
    topic === 'midpoint' ? 'midpoint' : 'bisector',
    prompt,
    fixed,
    [
      numberStage('x', 'x', X_HINT, xText, xNudge, rule, xReveal, traps),
      numberStage('result', askedName, topic === 'midpoint' ? LEN_HINT : DEG_HINT, askedText, 'The whole is twice one piece. Use the x you just found.', GEO_RULE_IDS.substitute, resultReveal, traps),
    ],
    [halfVal, wholeVal],
    topic === 'bisector' ? [halfVal, wholeVal] : [],
    [...xReveal, ...resultReveal],
    seed,
    topic === 'midpoint' ? 'Midpoint on a segment' : 'Angle bisector',
    { x, shape: shape === 'A' ? 0 : 1, half: halfVal, whole: wholeVal, ask: ask === 'whole' ? 1 : 0 },
  )
}

function renameMidpoint(figure: GeometryAnswer['figure'], half: number, whole: number): GeometryAnswer['figure'] {
  return {
    ...figure,
    points: [
      { id: 'A', x: 0, y: 0, label: 'A', labelSide: 'below' },
      { id: 'M', x: half, y: 0, label: 'M', labelSide: 'below' },
      { id: 'B', x: whole, y: 0, label: 'B', labelSide: 'below' },
    ],
    segments: (figure.segments ?? []).map((seg) => ({
      ...seg,
      from: seg.from === 'B' ? 'M' : seg.from,
      to: seg.to === 'B' ? 'M' : seg.to === 'C' ? 'B' : seg.to,
    })),
  }
}

// --- coordinate ---------------------------------------------------------------

/** Every pair of changes that fits on the grid and gives a whole-number distance: 3 and 4, 8 and 15, … */
const WHOLE_CHANGES: readonly (readonly [number, number])[] = Array.from({ length: 18 * 18 }, (_, i) => [1 + Math.floor(i / 18), 1 + (i % 18)] as const).filter(([dx, dy]) =>
  Number.isInteger(Math.sqrt(dx * dx + dy * dy)),
)

type CoordForm = 'midpoint' | 'halfMidpoint' | 'endpoint' | 'wholeDistance' | 'radicalDistance'

/** A third of the midpoints have a half in them. Half of the distances are whole numbers. */
const COORD_FORMS: readonly (readonly [CoordForm, number])[] = [
  ['midpoint', 22.7],
  ['halfMidpoint', 11.3],
  ['endpoint', 33],
  ['wholeDistance', 16.5],
  ['radicalDistance', 16.5],
]

function gridPoint(rng: Rng): [number, number] {
  return [rng.int(-9, 9), rng.int(-9, 9)]
}

/** Two points on the grid with these changes, in any direction. */
function placed(rng: Rng, dx: number, dy: number): { a: [number, number]; b: [number, number] } {
  const ends = (d: number): [number, number] => {
    const low = rng.int(-9, 9 - d)
    return rng.chance(0.5) ? [low, low + d] : [low + d, low]
  }
  const xs = ends(dx)
  const ys = ends(dy)
  return { a: [xs[0], ys[0]], b: [xs[1], ys[1]] }
}

function drawCoordProblem(seed: number): GeoBuilt {
  const form = shareOf(seed, 421, COORD_FORMS)
  return redraw('gs.coord', seed, 422, (rng) => ship(coordProblem(form, rng, seed), SEGMENT_RULES))
}

function coordProblem(form: CoordForm, rng: Rng, seed: number): GeoBuilt {
  if (form === 'midpoint' || form === 'halfMidpoint') {
    const a = gridPoint(rng)
    const b = gridPoint(rng)
    const whole = (a[0] + b[0]) % 2 === 0 && (a[1] + b[1]) % 2 === 0
    if (whole !== (form === 'midpoint')) throw new Error('midpoint form')
    if (a[0] === b[0] || a[1] === b[1]) throw new Error('level segment')
    return finishMidpoint(a, b, seed)
  }
  if (form === 'endpoint') {
    const a = gridPoint(rng)
    const m = gridPoint(rng)
    if (a[0] === m[0] || a[1] === m[1]) throw new Error('level segment')
    if (Math.abs(2 * m[0] - a[0]) > 9 || Math.abs(2 * m[1] - a[1]) > 9) throw new Error('B is off the grid')
    return finishEndpoint(a, m, seed)
  }
  let dx = 0
  let dy = 0
  if (form === 'wholeDistance') {
    ;[dx, dy] = rng.pick(WHOLE_CHANGES)
  } else {
    const simplifies = rng.chance(0.6)
    dx = rng.int(1, 13)
    dy = rng.int(1, 13)
    const sum = dx * dx + dy * dy
    const { n, rad } = simplifyRadical(1, 1, sum)
    if (sum >= 200 || rad === 1 || n > 1 !== simplifies) throw new Error('radical')
  }
  const { a, b } = placed(rng, dx, dy)
  // From the origin the changes are just B's own coordinates, so there is nothing to subtract.
  if ((a[0] === 0 && a[1] === 0) || (b[0] === 0 && b[1] === 0)) throw new Error('an end at the origin')
  return finishDistance(a, b, seed)
}

export function handMidpoint(a: [number, number], b: [number, number], seed = 1): GeoBuilt {
  return accept(finishMidpoint(a, b, seed))
}

export function handEndpoint(a: [number, number], m: [number, number], seed = 1): GeoBuilt {
  return accept(finishEndpoint(a, m, seed))
}

export function handDistance(a: [number, number], b: [number, number], seed = 1): GeoBuilt {
  return accept(finishDistance(a, b, seed))
}

function ptText(x: number, y: number): string {
  return formatPoint(geoQty(x, 1, 1), geoQty(y, 1, 1))
}

function finishMidpoint([ax, ay]: [number, number], [bx, by]: [number, number], seed: number): GeoBuilt {
  const right = formatPoint(geoQty(ax + bx, 2, 1), geoQty(ay + by, 2, 1))
  const wrong = formatPoint(geoQty(ax - bx, 2, 1), geoQty(ay - by, 2, 1))
  const halves = `(${showNum(ax + bx)}/2, ${showNum(ay + by)}/2)`
  const traps: Draft[] = []
  keep(traps, {
    id: 'geo_midpoint_subtracted',
    stage: 'result',
    text: wrong,
    witness: `The midpoint of ${showPt(ax, ay)} and ${showPt(bx, by)} adds the coordinates, then divides by 2. Subtracting them gives ${neat(wrong)}.`,
  }, right)
  if (traps.length !== 1) throw new Error('midpoint trap missing')
  const reveal = [
    `The midpoint is ((${showNum(ax)} + ${inner(bx)}) / 2, (${showNum(ay)} + ${inner(by)}) / 2) = ${halves === neat(right) ? '' : `${halves} = `}${neat(right)}.`,
  ]
  return pack(
    'coord',
    'Find the midpoint of AB.',
    gridFigure({
      points: [
        { id: 'A', x: ax, y: ay },
        { id: 'B', x: bx, y: by },
      ],
      segments: [{ from: 'A', to: 'B' }],
      aria: `Point A at ${showPt(ax, ay)} and point B at ${showPt(bx, by)} on a coordinate grid.`,
    }),
    [pointStage('Midpoint', right, 'Add each pair of coordinates, then divide by 2.', GEO_RULE_IDS.midFormula, reveal, traps)],
    [Math.abs(bx - ax) + Math.abs(by - ay)],
    [],
    reveal,
    seed,
    'Midpoint in the plane',
    { mode: 0, ax, ay, bx, by },
  )
}

function finishEndpoint([ax, ay]: [number, number], [mx, my]: [number, number], seed: number): GeoBuilt {
  const bx = 2 * mx - ax
  const by = 2 * my - ay
  const right = ptText(bx, by)
  const avg = formatPoint(geoQty(ax + mx, 2, 1), geoQty(ay + my, 2, 1))
  const traps: Draft[] = []
  keep(traps, {
    id: 'geo_endpoint_averaged',
    stage: 'result',
    text: avg,
    witness: `Averaging A ${showPt(ax, ay)} and M ${showPt(mx, my)} gives ${neat(avg)}, the midpoint of AM. B is 2M − A.`,
  }, right)
  if (traps.length !== 1) throw new Error('endpoint trap missing')
  const reveal = [`B = 2M − A = (2 · ${inner(mx)} − ${inner(ax)}, 2 · ${inner(my)} − ${inner(ay)}) = ${neat(right)}.`]
  return pack(
    'coord',
    `M is the midpoint of AB. Find the coordinates of B.`,
    gridFigure({
      points: [
        { id: 'A', x: ax, y: ay },
        { id: 'M', x: mx, y: my },
      ],
      segments: [{ from: 'A', to: 'M' }],
      aria: `Point A at ${showPt(ax, ay)} and midpoint M at ${showPt(mx, my)} on a coordinate grid.`,
    }),
    [pointStage('B', right, 'M is already the average of A and B, so B = 2M − A.', GEO_RULE_IDS.endpoint, reveal, traps)],
    [Math.abs(bx - ax) + Math.abs(by - ay)],
    [],
    reveal,
    seed,
    'The other endpoint',
    { mode: 1, ax, ay, mx, my, bx, by },
  )
}

function finishDistance([ax, ay]: [number, number], [bx, by]: [number, number], seed: number): GeoBuilt {
  const dx = bx - ax
  const dy = by - ay
  const sum = dx * dx + dy * dy
  const taxi = Math.abs(dx) + Math.abs(dy)
  const right = formatQty(simplifyRadical(1, 1, sum))
  const traps: Draft[] = []
  keep(traps, {
    id: 'geo_distance_not_squared',
    stage: 'result',
    text: num(taxi),
    witness: `From ${showPt(ax, ay)} to ${showPt(bx, by)}, |Δx| + |Δy| is ${taxi}. The distance squares those changes and then takes the square root.`,
  }, right)
  keep(traps, {
    id: 'geo_distance_no_root',
    stage: 'result',
    text: num(sum),
    witness: `Δx² + Δy² is ${sum}. That sum is the square of the distance, not the distance itself.`,
  }, right)
  if (traps.length !== 2) throw new Error(`distance traps ${traps.map((t) => t.id).join(',')}`)
  const root = `√${sum}`
  const reveal = [
    `AB = √((${showNum(bx)} − ${inner(ax)})² + (${showNum(by)} − ${inner(ay)})²) = √(${inner(dx)}² + ${inner(dy)}²).`,
    `That is √(${dx * dx} + ${dy * dy}) = ${root}${right === root ? '' : ` = ${right}`}.`,
  ]
  return pack(
    'coord',
    'Find the distance from A to B.',
    gridFigure({
      points: [
        { id: 'A', x: ax, y: ay },
        { id: 'B', x: bx, y: by },
      ],
      segments: [{ from: 'A', to: 'B' }],
      aria: `Point A at ${showPt(ax, ay)} and point B at ${showPt(bx, by)} on a coordinate grid.`,
    }),
    [numberStage('result', 'Distance', LEN_HINT, right, 'Square the change in x and the change in y, add, then take the square root.', GEO_RULE_IDS.distance, reveal, traps)],
    [taxi],
    [],
    reveal,
    seed,
    'Distance in the plane',
    { mode: 2, ax, ay, bx, by, radical: right.includes('√') ? 1 : 0 },
  )
}

// --- angle pairs --------------------------------------------------------------

type PairKind = 'comp' | 'supp' | 'vertical' | 'linear'

function drawPairProblem(seed: number): GeoBuilt {
  const kind = shareOf(seed, 431, [['comp', 25], ['supp', 25], ['vertical', 25], ['linear', 25]] as const)
  return redraw('ga.pairs', seed, 432, (rng) => {
    const x = drawX(rng)
    const p = rng.int(12, kind === 'comp' ? 78 : 168)
    const q = kind === 'comp' ? 90 - p : kind === 'vertical' ? p : 180 - p
    if (p === 90 || (kind !== 'vertical' && p === q)) throw new Error('pair measures')
    const [left, right] = fitPair(rng, p, q, x)
    return ship(finishPair(kind, x, left, right, rng.pick(['left', 'right'] as const), seed), ANGLE_RULES)
  })
}

export function handPair(kind: PairKind, x: number, left: Lin, right: Lin, ask: 'left' | 'right', seed = 1): GeoBuilt {
  return accept(finishPair(kind, x, left, right, ask, seed))
}

function finishPair(kind: PairKind, x: number, left: Lin, right: Lin, ask: 'left' | 'right', seed: number): GeoBuilt {
  const p = evalLin(left, x)
  const q = evalLin(right, x)
  const total = kind === 'comp' ? 90 : kind === 'vertical' ? 0 : 180
  if (kind !== 'vertical' && p + q !== total) throw new Error('pair total')
  if (kind === 'vertical' && p !== q) throw new Error('vertical not equal')
  const xText = num(x)
  const askedVal = ask === 'left' ? p : q
  const askedName = ask === 'left' ? 'm∠1' : 'm∠2'
  const askedText = num(askedVal)
  const sum = lin(left.a + right.a, left.b + right.b)
  const traps: Draft[] = []
  if (kind === 'comp' || kind === 'supp') {
    const wrongTotal = kind === 'comp' ? 180 : 90
    const slipped = solveEqual(sum, lin(0, wrongTotal))
    if (!slipped) throw new Error('swapped has no solution')
    keep(traps, {
      id: 'geo_comp_supp_swapped',
      stage: 'x',
      text: qText(slipped),
      witness: `These angles are ${kind === 'comp' ? 'complementary' : 'supplementary'}. Using ${wrongTotal}° instead of ${total}° gives x = ${neat(qText(slipped))}.`,
    }, xText)
  } else if (kind === 'vertical') {
    const slipped = solveEqual(sum, lin(0, 180))
    if (!slipped) throw new Error('vertical sum has no solution')
    keep(traps, {
      id: 'geo_vertical_as_supplementary',
      stage: 'x',
      text: qText(slipped),
      witness: `∠1 and ∠2 are vertical angles, so they have the same measure. Adding them to 180° gives x = ${neat(qText(slipped))}.`,
    }, xText)
  } else {
    const slipped = solveEqual(left, right)
    if (!slipped) throw new Error('linear pair has no equal-solution')
    keep(traps, {
      id: 'geo_linear_pair_equal',
      stage: 'x',
      text: qText(slipped),
      witness: `∠1 and ∠2 are a linear pair, so they add to 180°. Setting them equal gives x = ${neat(qText(slipped))}.`,
    }, xText)
  }
  keep(traps, {
    id: 'geo_answered_x',
    stage: 'result',
    text: xText,
    witness: `${xText} is the value of x, not ${askedName}. Substitute it into ${ask === 'left' ? formatLin(left) : formatLin(right)}.`,
  }, askedText)
  const relation = kind === 'comp' ? 'complementary' : kind === 'supp' ? 'supplementary' : kind === 'vertical' ? 'vertical angles' : 'a linear pair'
  const rule = kind === 'comp' ? GEO_RULE_IDS.comp : kind === 'supp' ? GEO_RULE_IDS.supp : kind === 'vertical' ? GEO_RULE_IDS.vertical : GEO_RULE_IDS.linear
  const prompt = `∠1 and ∠2 are ${relation}. m∠1 = ${formatLin(left)} and m∠2 = ${formatLin(right)}. Find x, then ${askedName}.`
  const figure = kind === 'comp'
    ? complementaryFigure(p, angleLabel(left), angleLabel(right))
    : kind === 'supp'
      ? separateAngles(angleLabel(left), angleLabel(right), p, q)
      : kind === 'vertical'
        ? verticalFigure(p, angleLabel(left), angleLabel(right))
        : linearFigure(p, angleLabel(left), angleLabel(right))
  const how = kind === 'vertical'
    ? `Vertical angles are congruent: ${solveText(left, right)}.`
    : `${kind === 'comp' ? 'Complementary angles add to 90°' : kind === 'supp' ? 'Supplementary angles add to 180°' : 'A linear pair adds to 180°'}: ${term(left)} + ${term(right)} = ${total}. Combine like terms: ${solveText(sum, lin(0, total))}.`
  const xReveal = [how]
  const resultReveal = [putIn(askedName, ask === 'left' ? left : right, x, '°')]
  const xNudge = kind === 'vertical'
    ? 'Vertical angles have the same measure. Set the two expressions equal.'
    : kind === 'comp'
      ? 'Complementary angles add to 90°. Write that equation.'
      : kind === 'linear'
        ? 'A linear pair adds to 180°. Write that equation.'
        : 'Supplementary angles add to 180°. Write that equation.'
  return pack(
    'pairs',
    prompt,
    figure,
    [
      numberStage('x', 'x', X_HINT, xText, xNudge, rule, xReveal, traps),
      numberStage('result', askedName, DEG_HINT, askedText, 'Put the value of x into the expression for this angle.', GEO_RULE_IDS.substitute, resultReveal, traps),
    ],
    [],
    [p, q],
    [...xReveal, ...resultReveal],
    seed,
    'Angle pairs',
    { kind: kind === 'comp' ? 0 : kind === 'supp' ? 1 : kind === 'vertical' ? 2 : 3, x, p, q, ask: ask === 'left' ? 0 : 1 },
  )
}

// --- word problems ------------------------------------------------------------

interface WordSpec {
  kind: 'comp' | 'supp'
  rel: 'more' | 'less' | 'times'
  k: number
  n: number
}

export interface WordRow {
  spec: WordSpec
  angle: number
  reversed: number
  /** Her answer with the other total. It can be a fraction. */
  swapped: { n: number; d: number }
  partner: number
}

/** The angle, its partner, and what each slip gives. Null when the angle is not a whole number of degrees. */
export function wordRow(spec: WordSpec): WordRow | null {
  const total = spec.kind === 'comp' ? 90 : 180
  const other = spec.kind === 'comp' ? 180 : 90
  const den = spec.k + 1
  const n = spec.rel === 'less' ? -spec.n : spec.n
  // a = k(total − a) + n, so (k + 1)a = k · total + n.
  if ((spec.k * total + n) % den !== 0) return null
  const angle = (spec.k * total + n) / den
  const partner = total - angle
  const swapped = rat(spec.k * other + n, den)
  if (angle <= 0 || partner <= 0 || swapped.n <= 0) return null
  if (partner === angle || (swapped.d === 1 && (swapped.n === angle || swapped.n === partner))) return null
  return { spec, angle, reversed: partner, swapped, partner }
}

type WordForm = 'more' | 'less' | 'times' | 'timesMore'

/**
 * "Twice its complement" has only seven problems with a whole-number angle, and "more than its complement" has
 * thirty-eight, so the two forms with a multiple and a difference come up more often than those.
 */
const WORD_FORMS: readonly (readonly [WordForm, number])[] = [
  ['more', 20],
  ['less', 35],
  ['times', 10],
  ['timesMore', 35],
]

function drawWordProblem(seed: number): GeoBuilt {
  const form = shareOf(seed, 441, WORD_FORMS)
  const kind = shareOf(seed, 442, [['comp', 50], ['supp', 50]] as const)
  return redraw('ga.words', seed, 443, (rng) => {
    // k = 1 is "less than its complement", with no multiple in the sentence.
    const k = form === 'more' ? 1 : form === 'less' ? pickShare(rng, [[1, 3], [2, 2], [3, 2], [4, 1], [5, 1]] as const) : rng.int(2, 5)
    const row = wordRow({ kind, rel: form === 'times' ? 'times' : form === 'less' ? 'less' : 'more', k, n: form === 'times' ? 0 : rng.int(3, 40) })
    if (!row) throw new Error('not a whole number of degrees')
    return ship(finishWord(row, seed), ANGLE_RULES)
  })
}

export function handWord(spec: WordSpec, seed = 1): GeoBuilt {
  const row = wordRow(spec)
  if (!row) throw new Error(`word spec is not a whole-number angle: ${spec.kind} ${spec.rel} ${spec.k} ${spec.n}`)
  return accept(finishWord(row, seed))
}

function timesWord(k: number): string {
  if (k === 2) return 'twice'
  if (k === 3) return 'three times'
  if (k === 4) return 'four times'
  if (k === 5) return 'five times'
  return `${k} times`
}

function wordPrompt(spec: WordSpec): string {
  const partner = spec.kind === 'comp' ? 'complement' : 'supplement'
  const times = timesWord(spec.k)
  if (spec.rel === 'times') return `An angle measures ${times} its ${partner}. Find the angle.`
  if (spec.k === 1 && spec.rel === 'more') return `An angle measures ${spec.n} more than its ${partner}. Find the angle.`
  if (spec.k === 1 && spec.rel === 'less') return `An angle measures ${spec.n} less than its ${partner}. Find the angle.`
  if (spec.rel === 'more') return `An angle measures ${spec.n} more than ${times} its ${partner}. Find the angle.`
  return `An angle measures ${spec.n} less than ${times} its ${partner}. Find the angle.`
}

function finishWord(row: WordRow, seed: number): GeoBuilt {
  const { spec, angle, reversed, swapped, partner } = row
  const partnerName = spec.kind === 'comp' ? 'complement' : 'supplement'
  const traps: Draft[] = []
  keep(traps, {
    id: 'geo_complement_reversed',
    stage: 'result',
    text: num(reversed),
    witness: `That writes the ${partnerName} in the angle’s place. ${reversed}° is the ${partnerName}, and the sentence asks for the angle.`,
  }, num(angle))
  const wrongTotal = spec.kind === 'comp' ? 180 : 90
  keep(traps, {
    id: 'geo_comp_supp_swapped',
    stage: 'result',
    text: qText(swapped),
    witness: `The sentence is about a ${partnerName}. Using ${wrongTotal}° instead gives ${neat(qText(swapped))}°.`,
  }, num(angle))
  if (traps.length !== 2) throw new Error('word traps')
  const prompt = wordPrompt(spec)
  const total = spec.kind === 'comp' ? 90 : 180
  const { k, n } = spec
  const signed = spec.rel === 'less' ? -n : n
  const equation = `a = ${k === 1 ? '' : k}(${total} − a)${signed === 0 ? '' : signed < 0 ? ` − ${n}` : ` + ${n}`}`
  const reveal = [
    `Let the angle be a. Its ${partnerName} is ${total} − a.`,
    `The sentence says ${equation}. That is a = ${k * total + signed} − ${k === 1 ? '' : k}a, so ${k + 1}a = ${k * total + signed} and a = ${angle}.`,
    `Check: the ${partnerName} is ${total} − ${angle} = ${partner}, and ${k === 1 ? '' : `${k} · `}${partner}${signed === 0 ? '' : signed < 0 ? ` − ${n}` : ` + ${n}`} = ${angle}.`,
  ]
  return pack(
    'words',
    prompt,
    plainAngle(),
    [numberStage('result', 'The angle', DEG_HINT, num(angle), `Let the angle be a and write its ${partnerName} as ${total} − a. Then translate the sentence.`, GEO_RULE_IDS.words, reveal, traps)],
    [],
    [angle, partner],
    reveal,
    seed,
    'Angle word problems',
    { kind: spec.kind === 'comp' ? 0 : 1, rel: spec.rel === 'more' ? 0 : spec.rel === 'less' ? 1 : 2, k: spec.k, n: spec.n, angle, partner },
  )
}

export function drawSegmentAddition(seed: number): GeoBuilt {
  return drawSumProblem('segment', seed)
}

export function drawAngleAddition(seed: number): GeoBuilt {
  return drawSumProblem('angle', seed)
}

export function drawMidpoint(seed: number): GeoBuilt {
  return drawHalfProblem('midpoint', seed)
}

export function drawBisector(seed: number): GeoBuilt {
  return drawHalfProblem('bisector', seed)
}

export function drawCoordinate(seed: number): GeoBuilt {
  return drawCoordProblem(seed)
}

export function drawPairs(seed: number): GeoBuilt {
  return drawPairProblem(seed)
}

export function drawWords(seed: number): GeoBuilt {
  return drawWordProblem(seed)
}
