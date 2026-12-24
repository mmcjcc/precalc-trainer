/**
 * Honors geometry Unit 3. Every trap is the value that slip produces on this problem.
 * A candidate equal to the right answer is dropped. Figures use the problem's true angles;
 * labels are the given expressions or the angle numbers, never the solved answer.
 */
import type { ErrorPatternId, GeoFigureSpec } from '@/shared/types'
import type { GeometryAnswer, GeometryStageId } from '@/content/types'
import { ERROR_PATTERNS } from '@/engine'
import { makeRng, type Rng } from '@/content/rng'
import { rat, ratAdd, ratMul, ratSub, ratToString, type Rational } from '@/notation'
import type { GeoBuilt } from './build'
import { assertClearFigure, assertLabelsInTheirAngles, drawX, fitPair, fitThrough, pickShare, redraw, shareOf } from './draw'
import { angleLabel, atX, fitExpr, formatLin, lin, qText, showNum, showPt, solveEqual, solveText, type Lin } from './expr'
import { assertGeoAnswer, containsAnswer, exampleShowsAnswer, gradeGeoStage, isGeoMistake, stageDisplay } from './grade'
import { formatLine, readLine, slopeCoefficient } from './lines'
import { figureLayout, type Stroke } from './unit5Layout'
import { PARALLEL_RULES, POLYGON_RULES, UNIT3_RULE_FOR, UNIT3_RULE_IDS } from './unit3Rules'
import type { RuleCard } from '@/content/types'

const XS = [6, 5, 7, 8, 9, 10, 12, 13] as const
const X_HINT = 'A number, like 7 or x = 7.'
const DEG_HINT = 'Degrees, like 50, 50°, or 50 deg.'
const SLOPE_SAMPLES = ['3/2', '5/3', '2/5'] as const
const LINE_HINT = 'An equation, like y = x + 1.'
const SIDES_HINT = 'A number of sides, like 7.'
const OTHER_EXAMPLE: Record<string, string> = { '7': '9', '50': '35', '(2, -3)': '(-4, 1)' }
const PICK = 'Pick one choice for each part. Read every choice before you check.'
const TYPE = 'Type an exact value for each part.'
const MIXED = 'Type an exact value, then pick one choice. Read every choice before you check.'

type StageId = GeometryStageId
type Rel = 'corr' | 'alt-int' | 'alt-ext' | 'ssi' | 'vert' | 'linear' | 'none'

interface Draft {
  id: ErrorPatternId
  stage: StageId
  text: string
  witness: string
}

interface Pt {
  x: number
  y: number
}

const REL_CHOICES: { id: Rel; text: string }[] = [
  { id: 'corr', text: 'Corresponding' },
  { id: 'alt-int', text: 'Alternate interior' },
  { id: 'alt-ext', text: 'Alternate exterior' },
  { id: 'ssi', text: 'Same-side (consecutive) interior' },
  { id: 'vert', text: 'Vertical' },
  { id: 'linear', text: 'Linear pair' },
  { id: 'none', text: 'None of these' },
]

const FACTS: { id: string; text: string }[] = [
  { id: 'corr', text: 'Corresponding angles match' },
  { id: 'alt-int', text: 'Alternate interior angles match' },
  { id: 'alt-ext', text: 'Alternate exterior angles match' },
  { id: 'ssi', text: 'Same-side interior angles add to a straight angle' },
  { id: 'none', text: 'None of these facts' },
]

/** The numeric converse: the two measures show the lines are parallel, show they are not, or cannot tell. */
type Verdict = 'yes' | 'no' | 'cant'

const VERDICTS: readonly { id: Verdict; text: string }[] = [
  { id: 'yes', text: 'Yes' },
  { id: 'no', text: 'No' },
  { id: 'cant', text: 'Can’t tell from these angles' },
]

/**
 * The numeric converse names the pair itself, so one name is right whether the lines turn out parallel
 * or not. The algebraic converse keeps FACTS, since there the lines are parallel by construction.
 */
const DECIDING_PAIRS: readonly { id: string; text: string }[] = [
  { id: 'corr', text: 'Corresponding angles' },
  { id: 'alt-int', text: 'Alternate interior angles' },
  { id: 'alt-ext', text: 'Alternate exterior angles' },
  { id: 'ssi', text: 'Same-side interior angles' },
  { id: 'none', text: 'None: these two angles do not decide it' },
]

/** The worked line for a deciding pair: where the two angles sit, then the pair's name. */
const PAIR_WORDS: Record<'corr' | 'alt-int' | 'alt-ext' | 'ssi', string> = {
  corr: 'sit in the same corner at each crossing, so they are corresponding angles',
  'alt-int': 'sit between the lines on opposite sides of the transversal, so they are alternate interior angles',
  'alt-ext': 'sit outside the lines on opposite sides of the transversal, so they are alternate exterior angles',
  ssi: 'sit between the lines on the same side of the transversal, so they are same-side interior angles',
}

const LINE_REL = [
  { id: 'par', text: 'Parallel' },
  { id: 'perp', text: 'Perpendicular' },
  { id: 'neither', text: 'Neither' },
]

/** The slip each pair invites, by place (see `Look`). A pair not listed takes its relation's usual slip. */
const PAIR_BANK: readonly { a: number; b: number; rel: Rel; trap: Rel; id: ErrorPatternId }[] = [
  { a: 4, b: 6, rel: 'alt-int', trap: 'corr', id: 'geo_alt_int_corr_swapped' },
  { a: 1, b: 7, rel: 'alt-ext', trap: 'corr', id: 'geo_alt_ext_corr_swapped' },
  { a: 2, b: 6, rel: 'corr', trap: 'alt-int', id: 'geo_alt_int_corr_swapped' },
  { a: 3, b: 6, rel: 'ssi', trap: 'corr', id: 'geo_same_side_congruent' },
  { a: 3, b: 5, rel: 'alt-int', trap: 'corr', id: 'geo_alt_int_corr_swapped' },
  { a: 2, b: 8, rel: 'alt-ext', trap: 'corr', id: 'geo_alt_ext_corr_swapped' },
  { a: 1, b: 5, rel: 'corr', trap: 'alt-int', id: 'geo_alt_int_corr_swapped' },
  { a: 4, b: 8, rel: 'corr', trap: 'alt-ext', id: 'geo_alt_ext_corr_swapped' },
  { a: 3, b: 7, rel: 'corr', trap: 'alt-ext', id: 'geo_alt_ext_corr_swapped' },
  { a: 4, b: 5, rel: 'ssi', trap: 'corr', id: 'geo_same_side_congruent' },
  { a: 1, b: 3, rel: 'vert', trap: 'corr', id: 'geo_parallel_only_when_not' },
  { a: 2, b: 4, rel: 'vert', trap: 'alt-int', id: 'geo_parallel_only_when_not' },
  { a: 1, b: 2, rel: 'linear', trap: 'ssi', id: 'geo_parallel_only_when_not' },
  { a: 1, b: 6, rel: 'none', trap: 'corr', id: 'geo_parallel_only_when_not' },
]

/**
 * How a transversal figure is lettered and numbered. The code below names an angle by its place: 1 to 4 are the
 * upper crossing's upper-left, upper-right, lower-right, and lower-left angles, and 5 to 8 are the lower
 * crossing's in the same order. `numbers` is what each place is called in this problem.
 */
export interface Look {
  lines: readonly [string, string]
  numbers: readonly number[]
}

const LINE_NAMES: readonly (readonly [string, string])[] = [['m', 'n'], ['p', 'q'], ['r', 's']]

/** The four orders textbooks number the eight angles in. */
const NUMBERINGS: readonly (readonly number[])[] = [
  // Around each crossing from the upper left.
  [1, 2, 3, 4, 5, 6, 7, 8],
  // Row by row, left to right.
  [1, 2, 4, 3, 5, 6, 8, 7],
  // Around each crossing the other way, from the upper right.
  [2, 1, 4, 3, 6, 5, 8, 7],
  // Down the left side of the transversal, then down the right side.
  [1, 5, 6, 2, 3, 7, 8, 4],
]

const PLAIN_LOOK: Look = { lines: ['m', 'n'], numbers: NUMBERINGS[0]! }

function drawLook(rng: Rng): Look {
  return { lines: rng.pick(LINE_NAMES), numbers: rng.pick(NUMBERINGS) }
}

const printed = (look: Look, place: number): number => look.numbers[place - 1]!

/** Where each number sits, in words, for a reader who cannot see the figure. */
function numberingWords(look: Look): string {
  const [ul, ur, lr, ll, ...lower] = look.numbers
  const upper = `At the upper crossing, ${ul} is upper-left, ${ur} is upper-right, ${lr} is lower-right, and ${ll} is lower-left.`
  if (lower.every((n, i) => n === look.numbers[i]! + 4)) return `${upper} At the lower crossing, 5, 6, 7, and 8 follow the same order.`
  return `${upper} At the lower crossing, ${lower[0]} is upper-left, ${lower[1]} is upper-right, ${lower[2]} is lower-right, and ${lower[3]} is lower-left.`
}

/** Refuses a drawn problem that would not ship, or whose figure is hard to read. */
function ship(built: GeoBuilt): GeoBuilt {
  assertGeoAnswer('draw', built.answer)
  // An x of 9 may not be the 9 of "9x + 14" either. (A slope is different: reading it off the line is the question.)
  if (built.answer.question !== 'lineSlopes') {
    for (const stage of built.answer.stages) {
      if (stage.kind === 'number' && exampleShowsAnswer(built.answer.prompt, stage.answerText)) throw new Error(`the prompt shows ${stage.answerText}`)
    }
  }
  assertClearFigure(built.answer.figure)
  assertLinesStayApart(built.answer.figure)
  assertTwoLinesSeen(built.answer.figure)
  // The numbers of a transversal figure have no arcs, so each one has to be close to its own crossing.
  if (built.answer.figure.points.some((p) => p.id === 'L1')) assertLabelsInTheirAngles(built.answer.figure, 52)
  return built
}

function hintFor(hint: string, answerText: string): string {
  const other = OTHER_EXAMPLE[answerText]
  return other && hint.includes(answerText) ? hint.split(answerText).join(other) : hint
}

function slopeHint(answerText: string): string {
  const sample = SLOPE_SAMPLES.find((item) => item !== answerText) ?? '3/2'
  return `A slope, like ${sample}.`
}

function r3(n: number): number {
  return Math.round(n * 1000) / 1000
}

function rad(deg: number): number {
  return (deg * Math.PI) / 180
}

function wedge(v: Pt, a: Pt, b: Pt): number {
  const a1 = Math.atan2(a.y - v.y, a.x - v.x)
  const a2 = Math.atan2(b.y - v.y, b.x - v.x)
  let d = a2 - a1
  while (d <= -Math.PI) d += 2 * Math.PI
  while (d > Math.PI) d -= 2 * Math.PI
  return (Math.abs(d) * 180) / Math.PI
}

/** Odd angles are θ and even angles are 180 − θ when the lines are parallel and the top line is horizontal. */
const ANGLE_RAYS: Record<number, { vertex: 'P' | 'Q'; from: string; to: string }> = {
  1: { vertex: 'P', from: 'L1', to: 'U' },
  2: { vertex: 'P', from: 'R1', to: 'U' },
  3: { vertex: 'P', from: 'R1', to: 'Q' },
  4: { vertex: 'P', from: 'L1', to: 'Q' },
  5: { vertex: 'Q', from: 'L2', to: 'P' },
  6: { vertex: 'Q', from: 'R2', to: 'P' },
  7: { vertex: 'Q', from: 'R2', to: 'D' },
  8: { vertex: 'Q', from: 'L2', to: 'D' },
}

function transversalPoints(theta: number, delta: number): Record<string, Pt> {
  const th = rad(theta)
  const de = rad(delta)
  const down = { x: Math.cos(th), y: -Math.sin(th) }
  const P = { x: 0, y: 2.2 }
  // A shallow transversal needs a longer piece between the lines, or the numbers have no room there.
  const between = Math.max(3.6, 2.4 / Math.sin(th))
  const Q = { x: r3(P.x + down.x * between), y: r3(P.y + down.y * between) }
  const U = { x: r3(P.x - down.x * 1.7), y: r3(P.y - down.y * 1.7) }
  const D = { x: r3(Q.x + down.x * 1.7), y: r3(Q.y + down.y * 1.7) }
  const right = { x: Math.cos(de), y: Math.sin(de) }
  return {
    P: { x: 0, y: 2.2 },
    Q,
    U,
    D,
    L1: { x: -3.4, y: 2.2 },
    R1: { x: 3.4, y: 2.2 },
    L2: { x: r3(Q.x - right.x * 3.4), y: r3(Q.y - right.y * 3.4) },
    R2: { x: r3(Q.x + right.x * 3.4), y: r3(Q.y + right.y * 3.4) },
  }
}

function measureAngle(theta: number, delta: number, n: number): number {
  const pts = transversalPoints(theta, delta)
  const spec = ANGLE_RAYS[n]
  if (!spec) throw new Error(`no angle ${n}`)
  return wedge(pts[spec.vertex]!, pts[spec.from]!, pts[spec.to]!)
}

let numberingOk = false
function assertNumbering(): void {
  if (numberingOk) return
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const got = measureAngle(64, 0, n)
    const want = n % 2 === 1 ? 64 : 116
    if (Math.abs(got - want) > 0.8) throw new Error(`angle ${n} measures ${got.toFixed(2)} when parallel, want ${want}`)
  }
  numberingOk = true
}

function fitDelta(theta: number, angle: number, target: number): number {
  const parallel = measureAngle(theta, 0, angle)
  if (Math.abs(parallel - target) < 0.8) return 0
  let best = 12
  let bestErr = Infinity
  for (let i = -70; i <= 70; i += 0.5) {
    if (Math.abs(i) < 0.25) continue
    const err = Math.abs(measureAngle(theta, i, angle) - target)
    if (err < bestErr) {
      bestErr = err
      best = i
    }
  }
  if (bestErr > 0.8) throw new Error(`no tilt for angle ${angle} = ${target}`)
  return best
}

/**
 * Two lines cut by a transversal, drawn the way a textbook does: the eight angles carry their numbers
 * with no arcs (four arcs at one crossing would close into a circle), and the lines carry their names. The
 * description starts "Line m (the upper line) and line n (the lower line) are" and goes on with `words`.
 */
function transversalFigure(theta: number, delta: number, arrows: boolean, look: Look, words: string): GeoFigureSpec {
  assertNumbering()
  const pts = transversalPoints(theta, delta)
  const angles = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
    const spec = ANGLE_RAYS[look.numbers.indexOf(n) + 1]!
    const got = wedge(pts[spec.vertex]!, pts[spec.from]!, pts[spec.to]!)
    if (!(got > 0.5 && got < 179.5)) throw new Error(`angle ${n} drew at ${got}`)
    return { vertex: spec.vertex, from: spec.from, to: spec.to, label: String(n), arc: false }
  })
  const [upper, lower] = look.lines
  return {
    ariaLabel: `Line ${upper} (the upper line) and line ${lower} (the lower line) are ${words}`,
    points: Object.entries(pts).map(([id, p]) => ({ id, x: p.x, y: p.y })),
    lines: [
      { through: ['L1', 'R1'], label: upper, ...(arrows ? { arrows: 1 as const } : {}) },
      { through: ['L2', 'R2'], label: lower, ...(arrows ? { arrows: 1 as const } : {}) },
      { through: ['U', 'D'], label: 't' },
    ],
    angles,
  }
}

/** Two lines that are not parallel may not meet inside the picture: that would be a third crossing. */
function assertLinesStayApart(figure: GeoFigureSpec): void {
  const at = (id: string) => figure.points.find((p) => p.id === id)
  const [p, q, left, right] = [at('P'), at('Q'), at('L2'), at('R2')]
  if (!p || !q || !left || !right || Math.abs(right.y - left.y) < 0.01) return
  const meet = q.x + ((p.y - q.y) * (right.x - left.x)) / (right.y - left.y)
  const xs = figure.points.map((point) => point.x)
  if (meet > Math.min(...xs) - 3 && meet < Math.max(...xs) + 3) throw new Error('the lines meet inside the figure')
}

/** Pixels. Two lines closer than this all the way across the picture look like one thick line. */
const LINE_GAP = 12

/** Two lines on the grid have to be told apart somewhere in the picture. */
function assertTwoLinesSeen(figure: GeoFigureSpec): void {
  if (!figure.grid || figure.lines?.length !== 2) return
  const [first, second] = figureLayout(figure).strokes as [Stroke, Stroke]
  const [x1, y1, x2, y2] = first
  const off = (x: number, y: number) => Math.abs((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / Math.hypot(x2 - x1, y2 - y1)
  if (Math.max(off(second[0], second[1]), off(second[2], second[3])) < LINE_GAP) throw new Error('the two lines look like one')
}

function thetaFor(angle: number, measure: number): number {
  if (angle < 1 || angle > 8) throw new Error(`angle ${angle}`)
  const theta = angle % 2 === 1 ? measure : 180 - measure
  if (theta <= 18 || theta >= 162) throw new Error(`theta ${theta} is too flat`)
  return theta
}

function pairWitness(rel: Rel): string {
  if (rel === 'ssi') {
    return 'These two sit between the lines on one side of the transversal, so they add to a straight angle. They are not a matching pair.'
  }
  if (rel === 'vert' || rel === 'linear' || rel === 'none') {
    return 'That name is a pair that needs the lines not to meet, or it is a different pair. These two angles do not have that relationship.'
  }
  return 'That name is a different pair from the one these two angles make. Check which side of each line they sit on, and which side of the transversal.'
}

function rulesFor(stages: GeometryAnswer['stages'], trap: ErrorPatternId, cards: RuleCard[]): string[] {
  const ids = stages.map((s) => s.ruleCard)
  const extra = isGeoMistake(trap) ? UNIT3_RULE_FOR[trap] : undefined
  const known = new Set(cards.map((card) => card.id))
  return [...new Set([...ids, ...(extra ? [extra] : [])])].filter((id) => known.has(id))
}

/** A card prints "y = 4x − 15", and the answer is stored as "y = 4x - 15". */
const typedSigns = (text: string): string => text.replace(/−/g, '-')

function leakOf(answer: GeometryAnswer, cards: RuleCard[]): string | null {
  for (const stage of answer.stages) {
    const display = stageDisplay(stage)
    const replies = [gradeGeoStage(answer, stage.id, stage.kind === 'choice' ? '' : '???'), gradeGeoStage(answer, stage.id, stage.kind === 'line' ? 'banana' : '1001')]
    for (const grade of replies) {
      if (grade.verdict === 'correct') continue
      const said = grade.verdict === 'mistake' ? grade.witness : grade.message
      if (containsAnswer(said, display)) return `${stage.id} message contains “${display}”`
    }
    for (const trap of stage.traps) {
      if (containsAnswer(trap.witness, display)) return `${stage.id} witness contains “${display}”`
      const info = ERROR_PATTERNS[trap.id]
      const lesson = typedSigns(`${info.title}\n${info.lesson}\n${info.example}`)
      if (containsAnswer(lesson, display)) return `${stage.id} catalog ${trap.id} contains “${display}”`
      if (!display.startsWith('(') && exampleShowsAnswer(info.example, display)) return `${stage.id} example shows ${display}`
    }
    for (const card of cards) {
      const blob = typedSigns(`${card.body}\n${card.example ?? ''}`)
      if (containsAnswer(blob, display)) return `${stage.id} rule card contains “${display}”`
      const result = (card.example ?? '').split(/=|→/).pop()?.trim() ?? ''
      if (result && exampleShowsAnswer(result, display)) return `${stage.id} rule result shows ${display}`
    }
    for (const said of [stage.hint, stage.nudge, stage.note ?? '']) {
      if (containsAnswer(said, display)) return `${stage.id} shows “${display}”`
    }
    const shared = [answer.prompt, answer.figure.ariaLabel, ...(answer.lines ?? [])]
    for (const p of answer.figure.points) shared.push(p.label ?? '')
    for (const s of answer.figure.segments ?? []) if (s.label) shared.push(s.label)
    for (const a of answer.figure.angles ?? []) if (a.label) shared.push(a.label)
    for (const l of answer.figure.lines ?? []) if (l.label) shared.push(l.label)
    if (containsAnswer(shared.join('\n'), display)) return `${stage.id} answer is on screen`
  }
  return null
}

/** A term of a sum in a worked line: "(2x + 12)", "3x", or "41" for a measure the problem gives. */
function term(e: Lin): string {
  return e.a === 0 || e.b === 0 ? formatLin(e) : `(${formatLin(e)})`
}

/** "m∠3 = 2x + 10 = 2(30) + 10 = 70°": the asked measure with x put in. */
function measureLine(name: string, e: Lin, x: number): string {
  return e.a === 0 ? `${name} = ${showNum(e.b)}°.` : `${name} = ${formatLin(e)} = ${atX(e, x)}°.`
}

/** What the worked line calls a pair of congruent angles at two parallel lines. */
const CONGRUENT_PAIR: Partial<Record<Rel, string>> = {
  corr: 'corresponding angles',
  'alt-int': 'alternate interior angles',
  'alt-ext': 'alternate exterior angles',
}

function pack(
  question: GeometryAnswer['question'],
  prompt: string,
  figure: GeoFigureSpec,
  stages: GeometryAnswer['stages'],
  angles: number[],
  reveal: string[],
  seed: number,
  title: string,
  instructions: string,
  cards: RuleCard[],
  params: Record<string, number | string | boolean>,
): GeoBuilt {
  const traps = stages.flatMap((s) => s.traps.map((t) => ({ ...t, stage: s.id })))
  if (traps.length === 0) throw new Error('no trap')
  for (const stage of stages) {
    const display = stageDisplay(stage)
    if (display === '4' || display === '-4' || display === 'x = 4') throw new Error('reserved answer')
  }
  const picked = traps[(seed - 1) % traps.length]!
  const answer: GeometryAnswer = {
    type: 'geometry',
    question,
    prompt,
    figure,
    stages,
    lengths: [],
    angles,
    expectedDisplay: stages.map((s) => `${s.label} = ${stageDisplay(s)}`).join(', '),
    reveal,
    ruleCards: rulesFor(stages, picked.id, cards),
    trap: picked.id,
    trapStage: picked.stage,
    trapAnswer: picked.text,
  }
  const leak = leakOf(answer, cards)
  if (leak) throw new Error(leak)
  return { answer, title, instructions, params }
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
  extra?: { unit?: 'deg'; allowUndefined?: boolean },
): GeometryAnswer['stages'][number] {
  const useDeg = hint === DEG_HINT || extra?.unit === 'deg'
  return {
    id,
    kind: 'number',
    ...(useDeg ? { unit: 'deg' as const } : {}),
    ...(extra?.allowUndefined ? { allowUndefined: true } : {}),
    label,
    hint: hintFor(hint, answerText),
    answerText,
    nudge,
    ruleCard,
    reveal,
    traps: traps.filter((t) => t.stage === id).map(({ id: trapId, text, witness }) => ({ id: trapId, text, witness })),
  }
}

function lineStage(label: string, answerText: string, nudge: string, ruleCard: string, reveal: string[], traps: Draft[]): GeometryAnswer['stages'][number] {
  const hint = answerText === 'y = x + 1' ? 'An equation, like x = 1.' : LINE_HINT
  return {
    id: 'result',
    kind: 'line',
    label,
    hint,
    answerText,
    nudge,
    ruleCard,
    reveal,
    traps: traps.filter((t) => t.stage === 'result').map(({ id, text, witness }) => ({ id, text, witness })),
  }
}

function choiceStage(
  id: StageId,
  label: string,
  hint: string,
  choices: { id: string; text: string; trap?: ErrorPatternId; witness?: string }[],
  answerId: string,
  nudge: string,
  ruleCard: string,
  reveal: string[],
  seed: number,
): GeometryAnswer['stages'][number] {
  const order = makeRng(seed + id.charCodeAt(0) * 17).shuffle(choices)
  const traps = order
    .filter((choice) => choice.trap && choice.witness)
    .map((choice) => ({ id: choice.trap!, text: choice.id, witness: choice.witness! }))
  return {
    id,
    kind: 'choice',
    label,
    hint,
    answerText: answerId,
    nudge,
    ruleCard,
    reveal,
    choices: order,
    traps,
  }
}

function evalAt(e: Lin, x: Rational): Rational {
  return ratAdd(ratMul(rat(e.a, 1), x), rat(e.b, 1))
}

function showInt(n: number): string {
  return n < 0 ? `−${-n}` : String(n)
}

/** "2x", "−3x", "(2/5)x", "−(1/5)x": a fractional slope is in parentheses, so it never reads as 2 over 5x. */
function slopeHead(m: Rational): string {
  if (ratToString(m) === '1') return 'x'
  if (ratToString(m) === '-1') return '−x'
  return `${slopeCoefficient(m, '−')}x`
}

/** "y = (2/3)x − 5": prompt form of a line that is not vertical, with the printed minus. */
function showSlopeEq(m: Rational, k: number): string {
  const head = slopeHead(m)
  if (k === 0) return `y = ${head}`
  return `y = ${head} ${k > 0 ? '+' : '−'} ${Math.abs(k)}`
}

function lineText(m: Rational | null, px: number, py: number): string {
  if (m === null) {
    const read = readLine(`x = ${px}`)
    if (!read.ok) throw new Error('vertical line')
    return formatLine(read.line)
  }
  const k = ratSub(rat(py, 1), ratMul(m, rat(px, 1)))
  const raw = `y = (${m.n}/${m.d})*x + (${k.n}/${k.d})`
  const read = readLine(raw)
  if (!read.ok) throw new Error(raw)
  return formatLine(read.line)
}

function slopeText(m: Rational | null): string {
  return m === null ? 'undefined' : ratToString(m)
}

function perpSlope(m: Rational | null): Rational | null {
  if (m === null) return rat(0, 1)
  if (ratToString(m) === '0') return null
  return rat(-m.d, m.n)
}

function reciprocalOnly(m: Rational): Rational {
  return rat(m.d, m.n)
}

function signOnly(m: Rational): Rational {
  return rat(-m.n, m.d)
}

// --- pairs ----------------------------------------------------------------------

/** The places that make each pair, by place number. */
const PLACE_PAIRS: Record<Rel, readonly (readonly [number, number])[]> = (() => {
  const out: Record<Rel, [number, number][]> = { corr: [], 'alt-int': [], 'alt-ext': [], ssi: [], vert: [], linear: [], none: [] }
  for (let a = 1; a <= 8; a++) for (let b = a + 1; b <= 8; b++) out[classifyBank(a, b)].push([a, b])
  return out
})()

/** The named pairs come up equally often. "None of these" is rarer, since it has nothing to name. */
const PAIR_SHARES: readonly (readonly [Rel, number])[] = [
  ['corr', 15.5],
  ['alt-int', 15.5],
  ['alt-ext', 15.5],
  ['ssi', 15.5],
  ['vert', 15.5],
  ['linear', 15.5],
  ['none', 7],
]

/** Two places in that relation, named in either order. */
function drawPlaces(rng: Rng, rel: Rel): [number, number] {
  const [a, b] = rng.pick(PLACE_PAIRS[rel])
  return rng.chance(0.5) ? [a, b] : [b, a]
}

/** A lower line that clearly tilts, but not so much that it meets the upper one inside the figure. */
function drawTilt(rng: Rng): number {
  return rng.sign() * rng.int(8, 18)
}

/** Where the two angles sit, then the name that goes with it. */
function placeWords(a: number, b: number, rel: Rel): string {
  if (rel === 'vert') return 'are opposite each other at one crossing, so they are vertical angles'
  if (rel === 'linear') return 'sit side by side on one line at one crossing, so they are a linear pair'
  if (parallelFacts(rel)) return PAIR_WORDS[rel]
  const outside = (place: number) => place <= 2 || place >= 7
  return outside(a) && outside(b)
    ? 'both sit outside the lines on the same side of the transversal. No name on the list means that, so the answer is “None of these”'
    : 'are on opposite sides of the transversal, with one between the lines and one outside them. No name on the list means that, so the answer is “None of these”'
}

export function drawTransversalPairs(seed: number): GeoBuilt {
  const rel = shareOf(seed, 601, PAIR_SHARES)
  return redraw('gl3.pairs', seed, 602, (rng) => {
    const look = drawLook(rng)
    const [a, b] = drawPlaces(rng, rel)
    return ship(finishPairs(a, b, look, rng.intExcept(25, 155, [90]), drawTilt(rng), seed))
  })
}

/** ∠a and ∠b by place, on the plain figure. */
export function handTransversalPairs(a: number, b: number, look: Look = PLAIN_LOOK): GeoBuilt {
  return finishPairs(a, b, look, 64, 18, 1)
}

function finishPairs(a: number, b: number, look: Look, theta: number, tilt: number, seed: number): GeoBuilt {
  const rel = classifyBank(a, b)
  const slip = pairSlip(a, b, rel)
  const [m, n] = look.lines
  const figure = transversalFigure(theta, tilt, false, look, `cut by transversal t. The angles are numbered 1 to 8. ${numberingWords(look)}`)
  const prompt = `Lines ${m} and ${n} are cut by a transversal. What is the relationship between ∠${printed(look, a)} and ∠${printed(look, b)}?`
  const witness = pairWitness(rel)
  const stage = choiceStage(
    'a',
    'The relationship',
    'Look at where each angle sits: above or below its line, and on which side of the transversal.',
    REL_CHOICES.map((choice) => (choice.id === slip.pick ? { ...choice, trap: slip.trap, witness } : choice)),
    rel,
    'The name comes from the positions, not from the lines being parallel.',
    UNIT3_RULE_IDS.transversal,
    [`∠${printed(look, a)} and ∠${printed(look, b)} ${placeWords(a, b, rel)}.`],
    seed,
  )
  return pack('transversalPairs', prompt, figure, [stage], [], stage.reveal, seed, 'Angle relationship', PICK, PARALLEL_RULES, {
    a: printed(look, a),
    b: printed(look, b),
    rel,
  })
}

// --- solve ----------------------------------------------------------------------

/** The two angles by place, their expressions, x, and which of the two is asked. */
export interface SolveSpec {
  a: number
  b: number
  left: Lin
  right: Lin
  x: number
  ask: number
}

/** The figure numbers its angles 1 to 8, so x starts at 9: a smaller x would be on screen. */
function solveSpec(rng: Rng, rel: Rel): SolveSpec {
  const [a, b] = drawPlaces(rng, rel)
  const x = drawX(rng, 9)
  const measure = rng.intExcept(24, 156, [90])
  const [left, right] = fitPair(rng, measure, rel === 'ssi' ? 180 - measure : measure, x)
  return { a, b, left, right, x, ask: rng.pick([a, b]) }
}

const MATCHING: readonly Rel[] = ['corr', 'alt-int', 'alt-ext']

function finishSolve(spec: SolveSpec, look: Look, seed: number): GeoBuilt {
  const rel = classifyBank(spec.a, spec.b)
  if (!parallelFacts(rel)) throw new Error('not a pair the parallel lines decide')
  const sameSide = rel === 'ssi'
  const [nameA, nameB, nameAsk] = [spec.a, spec.b, spec.ask].map((place) => printed(look, place)) as [number, number, number]
  const xRat = rat(spec.x, 1)
  const askedExpr = spec.ask === spec.a ? spec.left : spec.right
  const asked = evalAt(askedExpr, xRat)
  if (asked.d !== 1) throw new Error('asked measure is not an integer')
  const wrong = sameSide ? solveEqual(spec.left, spec.right) : solveEqual(lin(spec.left.a + spec.right.a, spec.left.b + spec.right.b), lin(0, 180))
  if (!wrong || (wrong.n === spec.x && wrong.d === 1)) throw new Error('trap collided')
  const theta = thetaFor(spec.a, evalAt(spec.left, xRat).n)
  const drawnAsk = measureAngle(theta, 0, spec.ask)
  if (Math.abs(drawnAsk - asked.n) > 1) throw new Error(`drew ${drawnAsk} for ${asked.n}`)
  const id: ErrorPatternId = sameSide ? 'geo_same_side_congruent' : 'geo_congruent_as_same_side'
  const witness = sameSide
    ? 'Those angles add to a straight angle. Setting them equal is a different relationship.'
    : 'Those angles match. Adding them to a straight angle is a different relationship.'
  const traps: Draft[] = [{ id, stage: 'x', text: qText(wrong), witness }]
  const [m, n] = look.lines
  const prompt = `Lines ${m} and ${n} are parallel and are cut by a transversal. ∠${nameA} = (${formatLin(spec.left)})° and ∠${nameB} = (${formatLin(spec.right)})°. Find x, then m∠${nameAsk}.`
  const figure = transversalFigure(theta, 0, true, look, `parallel, marked with arrows, and cut by transversal t. ${numberingWords(look)}`)
  const pairSum = lin(spec.left.a + spec.right.a, spec.left.b + spec.right.b)
  const xReveal = [
    sameSide
      ? `∠${nameA} and ∠${nameB} are same-side interior angles, so they add to 180°: ${term(spec.left)} + ${term(spec.right)} = 180. Combine like terms: ${solveText(pairSum, lin(0, 180))}.`
      : `∠${nameA} and ∠${nameB} are ${CONGRUENT_PAIR[rel] ?? 'a matching pair'}, so they are congruent: ${solveText(spec.left, spec.right)}.`,
  ]
  const resultReveal = measureLine(`m∠${nameAsk}`, askedExpr, spec.x)
  const stages = [
    numberStage('x', 'x', X_HINT, String(spec.x), 'Write the equation the two positions call for, then solve it.', UNIT3_RULE_IDS.parallelAngles, xReveal, traps),
    numberStage(
      'result',
      `m∠${nameAsk}`,
      DEG_HINT,
      String(asked.n),
      'Put the value of x into the expression this part asks for.',
      UNIT3_RULE_IDS.parallelAngles,
      [resultReveal],
      [],
    ),
  ]
  return pack('parallelSolve', prompt, figure, stages, [evalAt(spec.left, xRat).n, evalAt(spec.right, xRat).n], [...xReveal, resultReveal], seed, 'Parallel lines', TYPE, PARALLEL_RULES, {
    a: nameA,
    b: nameB,
    rel,
  })
}

export function drawParallelSolve(seed: number): GeoBuilt {
  const form = shareOf(seed, 611, [['equal', 60], ['sum', 40]] as const)
  return redraw('gl3.solve', seed, 612, (rng) => {
    const look = drawLook(rng)
    return ship(finishSolve(solveSpec(rng, form === 'sum' ? 'ssi' : rng.pick(MATCHING)), look, seed))
  })
}

export function handParallelSolve(spec: SolveSpec, look: Look = PLAIN_LOOK): GeoBuilt {
  return finishSolve(spec, look, 1)
}

// --- converse -------------------------------------------------------------------

function factFor(rel: Rel): string {
  if (rel === 'corr' || rel === 'alt-int' || rel === 'alt-ext' || rel === 'ssi') return rel
  return 'none'
}

/** The four pairs with one angle at each crossing that a parallel-lines converse names. */
function parallelFacts(rel: Rel): rel is 'corr' | 'alt-int' | 'alt-ext' | 'ssi' {
  return rel === 'corr' || rel === 'alt-int' || rel === 'alt-ext' || rel === 'ssi'
}

function measuresFit(rel: Rel, left: number, right: number): boolean {
  if (rel === 'ssi') return left + right === 180
  if (rel === 'corr' || rel === 'alt-int' || rel === 'alt-ext') return left === right
  return false
}

type Choice = { id: string; text: string; trap?: ErrorPatternId; witness?: string }
type Slip = { trap: ErrorPatternId; witness: string }

/**
 * Where the two measures leave lines m and n. A deciding pair settles it either way: parallel when
 * the measures fit the pair, not parallel when they do not. A pair at one crossing settles nothing.
 */
function verdictOf(rel: Rel, left: number, right: number): Verdict {
  if (!parallelFacts(rel)) return 'cant'
  return measuresFit(rel, left, right) ? 'yes' : 'no'
}

/**
 * Wrong first-part picks that a named slip produces on THIS problem. On a pair at one crossing, deciding
 * either way treats the pair as if it could decide. On a deciding pair, mixing up "match" and "add to a
 * straight angle" is named only when it lands on a different verdict; any other wrong pick is plain wrong.
 */
function verdictSlips(rel: Rel, verdict: Verdict, left: number, right: number): Partial<Record<Verdict, Slip>> {
  if (verdict === 'cant') {
    const why =
      rel === 'vert'
        ? 'Opposite angles at one crossing match whether or not the lines are parallel.'
        : 'Two angles side by side on one line add to a straight angle whether or not the lines are parallel.'
    return {
      yes: { trap: 'geo_parallel_only_when_not', witness: `${why} So these measures do not show that the lines are parallel.` },
      no: { trap: 'geo_parallel_only_when_not', witness: `${why} So these measures do not show that the lines meet, either.` },
    }
  }
  if (rel === 'ssi') {
    // She sets the one-side pair equal, as if it matched.
    const slip: Verdict = left === right ? 'yes' : 'no'
    if (slip === verdict) return {}
    return {
      [slip]: {
        trap: 'geo_same_side_congruent',
        witness: 'These two angles sit between the lines on one side of the transversal. When the lines are parallel, that pair adds to a straight angle; it does not match.',
      },
    }
  }
  // She adds a matching pair to a straight angle, as if it were the one-side pair.
  const slip: Verdict = left + right === 180 ? 'yes' : 'no'
  if (slip === verdict) return {}
  return {
    [slip]: {
      trap: 'geo_congruent_as_same_side',
      witness: 'When the lines are parallel, this pair matches. Adding the two angles to a straight angle is the test for a different pair.',
    },
  }
}

/** The second-part pick that names a different pair, with the same slip the angle-pairs template uses. */
function pairSlip(a: number, b: number, rel: Rel): Slip & { pick: string } {
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const row = PAIR_BANK.find((item) => item.a === lo && item.b === hi && item.rel === rel)
  const pick = row?.trap ?? (rel === 'corr' ? 'alt-int' : rel === 'linear' ? 'ssi' : 'corr')
  const trap: ErrorPatternId =
    row?.id ??
    (rel === 'vert' || rel === 'linear' || rel === 'none'
      ? 'geo_parallel_only_when_not'
      : rel === 'ssi'
        ? 'geo_same_side_congruent'
        : rel === 'alt-ext'
          ? 'geo_alt_ext_corr_swapped'
          : 'geo_alt_int_corr_swapped')
  if (rel === 'vert' || rel === 'linear') {
    const where =
      rel === 'vert' ? 'Those two angles are opposite each other at one crossing.' : 'Those two angles sit side by side on one line at one crossing.'
    return { pick, trap, witness: `${where} A pair named for parallel lines has one angle at each crossing.` }
  }
  if (rel === 'ssi') {
    return {
      pick,
      trap,
      witness: 'These two angles sit between the lines on one side of the transversal. That pair adds to a straight angle when the lines are parallel; it is not a matching pair.',
    }
  }
  return {
    pick,
    trap,
    witness: 'That name is a different pair from the one these two angles make. Check which side of each line they sit on, and which side of the transversal.',
  }
}

function withSlips(choices: readonly { id: string; text: string }[], slips: Partial<Record<string, Slip>>): Choice[] {
  return choices.map((choice) => {
    const slip = slips[choice.id]
    return slip ? { ...choice, trap: slip.trap, witness: slip.witness } : { ...choice }
  })
}

/**
 * "∠a = 70° and ∠b = 70°. Are lines m and n parallel?" A deciding pair (one angle at each crossing in a
 * named position) answers yes when the measures fit it and no when they do not, since parallel lines
 * would make them fit. Vertical angles and a linear pair fit whatever the lines do, so the honest answer
 * is that these angles cannot tell. The figure draws the true measures. A can't-tell figure is drawn
 * with the lines looking parallel (`tilt` 0) or not (`tilt` degrees), so the picture never answers for her.
 * `tilt` matters only there: a deciding pair's own measures fix the figure.
 */
function finishConverseNumbers(a: number, b: number, left: number, right: number, look: Look, tilt: number, seed: number): GeoBuilt {
  const [nameA, nameB] = [printed(look, a), printed(look, b)]
  const [m, n] = look.lines
  const rel = classifyBank(a, b)
  // Every other pair with one angle at each crossing still decides the lines, in two steps (∠1 and ∠6:
  // ∠1 = ∠3 as vertical angles, then ∠3 and ∠6 are same-side interior). "Can't tell" would be wrong there,
  // and no single named pair decides it, so this template does not ask those pairs.
  if (rel === 'none') throw new Error(`∠${a} and ∠${b} decide the lines in two steps`)
  // Vertical angles always match and a linear pair always adds to 180°. Other measures are no figure at all.
  if (rel === 'vert' && left !== right) throw new Error('vertical angles that differ')
  if (rel === 'linear' && left + right !== 180) throw new Error('a linear pair that does not add to 180')
  const verdict = verdictOf(rel, left, right)
  const flat = verdict === 'yes' || (verdict === 'cant' && tilt === 0)
  const top = a <= 4 ? a : b <= 4 ? b : 0
  let theta: number
  let delta: number
  if (top) {
    const topMeasure = top === a ? left : right
    theta = thetaFor(top, topMeasure)
    const bottom = top === a ? b : a
    const bottomMeasure = top === a ? right : left
    delta = bottom > 4 ? fitDelta(theta, bottom, bottomMeasure) : tilt
  } else {
    // Both angles at the lower crossing: the transversal is free. `match` would make the lines parallel.
    const match = thetaFor(a - 4, left)
    theta = match + tilt
    if (theta <= 18 || theta >= 162) throw new Error(`theta ${theta} is too flat`)
    delta = fitDelta(theta, a, left)
  }
  if (flat && Math.abs(delta) > 0.8) throw new Error('the lines should look parallel')
  if (!flat && Math.abs(delta) < 1) throw new Error('the lines should not look parallel')
  const gotA = measureAngle(theta, delta, a)
  const gotB = measureAngle(theta, delta, b)
  if (Math.abs(gotA - left) > 1.2 || Math.abs(gotB - right) > 1.2) throw new Error(`drew ${gotA.toFixed(1)} and ${gotB.toFixed(1)}`)
  const decides = parallelFacts(rel)
  const pair = pairSlip(a, b, rel)
  const verdictReveal =
    verdict === 'yes'
      ? 'These two angles are a pair that decides it, and their measures fit that pair, so the lines are parallel.'
      : verdict === 'no'
        ? 'These two angles are a pair that decides it, and their measures do not fit that pair. Parallel lines would make them fit, so the lines are not parallel.'
        : rel === 'vert'
          ? 'Vertical angles are congruent whether or not the lines are parallel, so these two measures cannot tell you.'
          : 'A linear pair adds to 180° whether or not the lines are parallel, so these two measures cannot tell you.'
  const pairReveal = `∠${nameA} and ∠${nameB} ${placeWords(a, b, rel)}${decides ? '' : ', and that pair does not decide it'}.`
  const stages = [
    choiceStage(
      'a',
      'Parallel?',
      'Decide from the two angles.',
      withSlips(VERDICTS, verdictSlips(rel, verdict, left, right)),
      verdict,
      'First ask whether these two positions can decide it. If they can, check whether the measures fit that pair.',
      UNIT3_RULE_IDS.converse,
      [verdictReveal],
      seed,
    ),
    choiceStage(
      'b',
      'The angle pair',
      'Name the pair from where the two angles sit.',
      withSlips(DECIDING_PAIRS, { [pair.pick]: pair }),
      decides ? rel : 'none',
      'Look at where each angle sits: which crossing, above or below its line, and which side of the transversal.',
      UNIT3_RULE_IDS.converse,
      [pairReveal],
      seed + 3,
    ),
  ]
  const prompt = `∠${nameA} = ${left}° and ∠${nameB} = ${right}°. Are lines ${m} and ${n} parallel? Name the angle pair that decides it.`
  const figure = transversalFigure(theta, delta, false, look, `cut by transversal t. ${numberingWords(look)}`)
  const angles = [left, right].filter((n) => n > 0 && n < 180)
  return pack('parallelConverse', prompt, figure, stages, angles, stages.flatMap((s) => s.reveal), seed, 'Parallel or not', PICK, PARALLEL_RULES, {
    a: nameA,
    b: nameB,
    verdict,
  })
}

function classifyBank(a: number, b: number): Rel {
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const hit = PAIR_BANK.find((row) => row.a === lo && row.b === hi)
  if (hit) return hit.rel
  const corr = new Set(['1,5', '2,6', '3,7', '4,8'])
  const altInt = new Set(['3,5', '4,6'])
  const altExt = new Set(['1,7', '2,8'])
  const ssi = new Set(['3,6', '4,5'])
  const vert = new Set(['1,3', '2,4', '5,7', '6,8'])
  const linear = new Set(['1,2', '2,3', '3,4', '1,4', '5,6', '6,7', '7,8', '5,8'])
  const key = `${lo},${hi}`
  if (corr.has(key)) return 'corr'
  if (altInt.has(key)) return 'alt-int'
  if (altExt.has(key)) return 'alt-ext'
  if (ssi.has(key)) return 'ssi'
  if (vert.has(key)) return 'vert'
  if (linear.has(key)) return 'linear'
  return 'none'
}

function finishConverseX(spec: SolveSpec, look: Look, seed: number): GeoBuilt {
  const rel = classifyBank(spec.a, spec.b)
  if (!parallelFacts(rel)) throw new Error('not a parallel pair')
  const sameSide = rel === 'ssi'
  const [nameA, nameB] = [printed(look, spec.a), printed(look, spec.b)]
  const [m, n] = look.lines
  const xRat = rat(spec.x, 1)
  const leftM = evalAt(spec.left, xRat)
  const rightM = evalAt(spec.right, xRat)
  if (leftM.d !== 1 || rightM.d !== 1) throw new Error('measures')
  if (!measuresFit(rel, leftM.n, rightM.n)) throw new Error('x does not make the lines parallel')
  const wrong = sameSide ? solveEqual(spec.left, spec.right) : solveEqual(lin(spec.left.a + spec.right.a, spec.left.b + spec.right.b), lin(0, 180))
  if (!wrong || (wrong.n === spec.x && wrong.d === 1)) throw new Error('trap collided')
  const theta = thetaFor(spec.a, leftM.n)
  if (Math.abs(measureAngle(theta, 0, spec.b) - rightM.n) > 1) throw new Error('figure')
  const id: ErrorPatternId = sameSide ? 'geo_same_side_congruent' : 'geo_congruent_as_same_side'
  const traps: Draft[] = [
    {
      id,
      stage: 'x',
      text: qText(wrong),
      witness: sameSide
        ? 'Those angles add to a straight angle. Setting them equal is a different relationship.'
        : 'Those angles match. Adding them to a straight angle is a different relationship.',
    },
  ]
  const fact = factFor(rel)
  const factTrap = fact === 'corr' ? 'alt-int' : 'corr'
  const factId: ErrorPatternId = rel === 'alt-ext' ? 'geo_alt_ext_corr_swapped' : rel === 'ssi' ? 'geo_same_side_congruent' : 'geo_alt_int_corr_swapped'
  // This line is on screen while the fact is still open, so it says what the angles have to do, not what the pair is called.
  const xReveal = sameSide
    ? `When the lines are parallel, these two angles add to 180°: ${term(spec.left)} + ${term(spec.right)} = 180. Combine like terms: ${solveText(lin(spec.left.a + spec.right.a, spec.left.b + spec.right.b), lin(0, 180))}.`
    : `When the lines are parallel, these two angles are equal: ${solveText(spec.left, spec.right)}.`
  const factReveal = `∠${nameA} and ∠${nameB} ${PAIR_WORDS[rel]}. With x = ${spec.x} ${sameSide ? `they measure ${leftM.n}° and ${rightM.n}°, which add to 180°` : `both measure ${leftM.n}°`}.`
  const stages = [
    numberStage('x', 'x', X_HINT, String(spec.x), 'Write the equation these two positions need, then solve it.', UNIT3_RULE_IDS.converse, [xReveal], traps),
    choiceStage(
      'result',
      'The fact',
      'Pick the fact that fits these two angles.',
      FACTS.map((choice) => (choice.id === factTrap ? { ...choice, trap: factId, witness: 'That fact is about a different pair than these two angles.' } : choice)),
      fact,
      'The fact names the positions of the two angles.',
      UNIT3_RULE_IDS.converse,
      [factReveal],
      seed,
    ),
  ]
  const prompt = `∠${nameA} = (${formatLin(spec.left)})° and ∠${nameB} = (${formatLin(spec.right)})°. Find x so that lines ${m} and ${n} are parallel, and name the fact that decides it.`
  const figure = transversalFigure(theta, 0, false, look, `cut by transversal t. ${numberingWords(look)}`)
  return pack('parallelConverse', prompt, figure, stages, [leftM.n, rightM.n], [xReveal, factReveal], seed, 'Make the lines parallel', MIXED, PARALLEL_RULES, {
    a: nameA,
    b: nameB,
    findX: true,
  })
}

type ConverseForm = 'yes' | 'no' | 'vert' | 'linear' | 'findX'

/** One in five finds x. The rest give two measures: a pair that decides it, or one that cannot. */
const CONVERSE_FORMS: readonly (readonly [ConverseForm, number])[] = [
  ['yes', 28],
  ['no', 28],
  ['vert', 12],
  ['linear', 12],
  ['findX', 20],
]

export function drawParallelConverse(seed: number): GeoBuilt {
  const form = shareOf(seed, 621, CONVERSE_FORMS)
  return redraw('gl3.converse', seed, 622, (rng) => {
    const look = drawLook(rng)
    if (form === 'findX') return ship(finishConverseX(solveSpec(rng, rng.pick([...MATCHING, 'ssi' as const])), look, seed))
    if (form === 'vert' || form === 'linear') {
      const [a, b] = drawPlaces(rng, form)
      const left = rng.intExcept(24, 156, [90])
      // Half of these figures look parallel and half do not, so the picture never answers for her.
      return ship(finishConverseNumbers(a, b, left, form === 'vert' ? left : 180 - left, look, rng.chance(0.5) ? 0 : drawTilt(rng), seed))
    }
    const rel = rng.pick([...MATCHING, 'ssi' as const])
    const [a, b] = drawPlaces(rng, rel)
    const partner = (measure: number) => (rel === 'ssi' ? 180 - measure : measure)
    if (form === 'yes') {
      const left = rng.intExcept(24, 156, [90])
      return ship(finishConverseNumbers(a, b, left, partner(left), look, 0, seed))
    }
    // Two in five give the measures that the other kind of pair would need, so mixing the two tests up says yes.
    if (rng.chance(0.4)) {
      const left = rng.intExcept(80, 100, [90])
      return ship(finishConverseNumbers(a, b, left, 180 - partner(left), look, 0, seed))
    }
    const left = rng.int(24, 156)
    const right = partner(left) + rng.sign() * rng.int(6, 20)
    if (left === 90 || right === 90 || right < 24 || right > 156 || right === 180 - partner(left)) throw new Error('measures')
    return ship(finishConverseNumbers(a, b, left, right, look, 0, seed))
  })
}

export function handConverse(a: number, b: number, left: number, right: number, tilt = 0): GeoBuilt {
  return finishConverseNumbers(a, b, left, right, PLAIN_LOOK, tilt, 1)
}

export function handConverseX(spec: SolveSpec): GeoBuilt {
  return finishConverseX(spec, PLAIN_LOOK, 1)
}

// --- slopes ---------------------------------------------------------------------

/** A line as a problem states it, with the worked words for its slope. */
interface GivenLine {
  /** null for a vertical line. */
  m: Rational | null
  /** The intercept. For a vertical line, the x every point has. */
  k: Rational
  /** "y = (2/3)x − 5", "2x + 3y = 12", or "x = 2". */
  text: string
  /** "The slope of y = 3x − 1 is 3." */
  why: string
  /** Two points the line was given by. */
  through?: readonly [Pt, Pt]
}

/** Every slope a/b with a and b from 1 to 7. Equal ones appear once. */
const SLOPE_SIZES: readonly Rational[] = Array.from({ length: 49 }, (_, i) => rat(1 + Math.floor(i / 7), 1 + (i % 7))).filter(
  (m, i, all) => all.findIndex((other) => other.n === m.n && other.d === m.d) === i,
)

function drawSlope(rng: Rng): Rational {
  const size = rng.pick(SLOPE_SIZES)
  return rat(rng.sign() * size.n, size.d)
}

const isLevel = (m: Rational | null): boolean => m !== null && m.n === 0
const slopeWords = (m: Rational | null): string => slopeText(m).replace('-', '−')
/** A number inside a formula: "(−5)" when it is negative. */
const inner = (n: number): string => (n < 0 ? `(${showInt(n)})` : String(n))
const innerSlope = (m: Rational): string => (m.n < 0 || m.d !== 1 ? `(${slopeWords(m)})` : slopeWords(m))

function givenBySlope(m: Rational, k: number): GivenLine {
  const text = showSlopeEq(m, k)
  return { m, k: rat(k, 1), text, why: `The slope of ${text} is ${slopeWords(m)}.` }
}

function givenLevel(kind: 'vertical' | 'horizontal', at: number): GivenLine {
  return kind === 'vertical'
    ? { m: null, k: rat(at, 1), text: `x = ${showInt(at)}`, why: `The line x = ${showInt(at)} is vertical, so it has no slope number.` }
    : { m: rat(0, 1), k: rat(at, 1), text: `y = ${showInt(at)}`, why: `The line y = ${showInt(at)} is horizontal, so its slope is 0.` }
}

/** ax + by = c, with a positive. */
function givenByStandard(a: number, b: number, c: number): GivenLine {
  if (a <= 0 || b === 0 || gcd(gcd(a, Math.abs(b)), Math.abs(c)) !== 1) throw new Error('standard form')
  const part = (n: number, name: string) => `${n === 1 ? '' : n}${name}`
  const text = `${part(a, 'x')} ${b < 0 ? '−' : '+'} ${part(Math.abs(b), 'y')} = ${showInt(c)}`
  const m = rat(-a, b)
  const k = rat(c, b)
  return { m, k, text, why: `Solve ${text} for y: y = ${slopeHead(m)}${tailWords(k)}, so its slope is ${slopeWords(m)}.` }
}

function tailWords(k: Rational): string {
  if (k.n === 0) return ''
  return k.n < 0 ? ` − ${ratToString(rat(-k.n, k.d))}` : ` + ${ratToString(k)}`
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

/** A standard form with this slope. `whole` keeps the y-intercept a whole number. */
function drawStandard(rng: Rng, m: Rational, whole: boolean): GivenLine {
  const scale = whole ? 1 : rng.pick([1, 1, 2])
  const a = Math.abs(m.n) * scale
  const b = (m.n < 0 ? 1 : -1) * m.d * scale
  const c = whole ? b * rng.intExcept(-9, 9, [0]) : rng.intExcept(-20, 30, [0])
  if (Math.abs(c) > 45) throw new Error('constant')
  return givenByStandard(a, b, c)
}

function givenByPoints(p: Pt, q: Pt): GivenLine {
  if (p.x === q.x || p.y === q.y) throw new Error('level line through two points')
  const rise = q.y - p.y
  const run = q.x - p.x
  const m = rat(rise, run)
  const raw = run < 0 ? `${inner(rise)}/${inner(run)}` : `${showInt(rise)}/${run}`
  const steps = [`(${showInt(q.y)} − ${inner(p.y)}) / (${showInt(q.x)} − ${inner(p.x)})`, raw]
  if (raw !== slopeWords(m)) steps.push(slopeWords(m))
  return {
    m,
    k: ratSub(rat(p.y, 1), ratMul(m, rat(p.x, 1))),
    text: `through ${showPt(p.x, p.y)} and ${showPt(q.x, q.y)}`,
    why: `The slope of the line is ${steps.join(' = ')}.`,
    through: [p, q],
  }
}

function drawPoints(rng: Rng, m: Rational): GivenLine {
  const step = rng.sign() * rng.pick([1, 1, 2, 3])
  const p = { x: rng.int(-9, 9), y: rng.int(-9, 9) }
  const q = { x: p.x + step * m.d, y: p.y + step * m.n }
  if (Math.abs(q.x) > 9 || Math.abs(q.y) > 9) throw new Error('off the grid')
  return givenByPoints(p, q)
}

/** The slope asked for, in words: "A parallel line has the same slope, 3." */
function turnWords(given: GivenLine, dir: 'parallel' | 'perp'): string {
  const { m } = given
  if (m === null) return dir === 'parallel' ? 'A parallel line is vertical too, so its slope is undefined.' : 'A perpendicular line is horizontal, so its slope is 0.'
  if (isLevel(m)) return dir === 'parallel' ? 'A parallel line has the same slope, 0.' : 'A perpendicular line is vertical, so its slope is undefined.'
  return dir === 'parallel' ? `A parallel line has the same slope, ${slopeWords(m)}.` : `A perpendicular line flips the fraction and changes the sign: ${slopeWords(perpSlope(m))}.`
}

function gridFigure(lines: GivenLine[], point: Pt | null, aria: string): GeoFigureSpec {
  const pts: { id: string; x: number; y: number; label?: string }[] = []
  const drawn: { through: [string, string] }[] = []
  lines.forEach((line, i) => {
    const [p, q] = line.through ?? lineEnds(line.m, line.k.n / line.k.d, i)
    pts.push({ id: `A${i}`, x: p.x, y: p.y }, { id: `B${i}`, x: q.x, y: q.y })
    drawn.push({ through: [`A${i}`, `B${i}`] })
  })
  if (point) pts.push({ id: 'P', x: point.x, y: point.y, label: 'P' })
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const pad = 1
  return {
    ariaLabel: aria,
    grid: {
      xMin: Math.floor(Math.min(-1, ...xs)) - pad,
      xMax: Math.ceil(Math.max(1, ...xs)) + pad,
      yMin: Math.floor(Math.min(-1, ...ys)) - pad,
      yMax: Math.ceil(Math.max(1, ...ys)) + pad,
    },
    points: pts,
    lines: drawn,
  }
}

function lineEnds(m: Rational | null, k: number, salt: number): [Pt, Pt] {
  if (m === null) return [{ x: k, y: -1 }, { x: k, y: 3 }]
  if (ratToString(m) === '0') return [{ x: -2, y: k }, { x: 3, y: k }]
  const x1 = salt % 2 === 0 ? 0 : -1
  const x2 = x1 + m.d
  const y1 = r3((m.n / m.d) * x1 + k)
  const y2 = r3((m.n / m.d) * x2 + k)
  return [{ x: x1, y: y1 }, { x: x2, y: y2 }]
}

function slopeTraps(given: Rational | null, asked: 'parallel' | 'perp'): Draft[] {
  const right = asked === 'parallel' ? given : perpSlope(given)
  const traps: Draft[] = []
  const push = (id: ErrorPatternId, value: Rational | null, witness: string) => {
    const text = slopeText(value)
    if (text === slopeText(right) || traps.some((t) => t.text === text)) return
    traps.push({ id, stage: 'result', text, witness })
  }
  if (asked === 'perp' && given && ratToString(given) !== '0') {
    push('geo_perp_reciprocal_only', reciprocalOnly(given), 'Flipping only the fraction, and not the sign, is a different slope.')
    push('geo_perp_sign_only', signOnly(given), 'Changing only the sign, and not flipping the fraction, is a different slope.')
    push('geo_lines_relation_swapped', given, 'That is the slope you were given. A right angle changes it.')
  } else if (asked === 'parallel' && given && ratToString(given) !== '0') {
    push('geo_lines_relation_swapped', perpSlope(given), 'That flip is the slope for a right angle. A line that does not meet this one keeps the slope.')
  }
  if (slopeText(right) === 'undefined') {
    push('geo_vertical_as_zero', rat(0, 1), 'A vertical line has no number for its slope. The number you wrote is the horizontal one.')
  }
  if (slopeText(right) === '0') {
    push('geo_vertical_as_zero', null, 'A horizontal line has a slope you can write down. A vertical line is the one with no slope number.')
  }
  return traps
}

function finishSlopeValue(given: GivenLine, dir: 'parallel' | 'perp', seed: number): GeoBuilt {
  const answer = slopeText(dir === 'parallel' ? given.m : perpSlope(given.m))
  const traps = slopeTraps(given.m, dir)
  if (traps.length === 0) throw new Error('no slope trap')
  const stage = numberStage(
    'result',
    'Slope',
    slopeHint(answer),
    answer,
    'Use the slope the question asks for. A right angle flips the fraction and changes the sign.',
    UNIT3_RULE_IDS.slope,
    [given.why, turnWords(given, dir)],
    traps,
    { allowUndefined: answer === 'undefined' || traps.some((t) => t.text === 'undefined') },
  )
  const prompt = `What is the slope of a line ${dir === 'parallel' ? 'parallel' : 'perpendicular'} to the line ${given.text}?`
  return pack('lineSlopes', prompt, gridFigure([given], null, `A coordinate grid showing the line ${given.text}.`), [stage], [], stage.reveal, seed, 'Slope', TYPE, PARALLEL_RULES, { kind: 'slope' })
}

function finishEquation(given: GivenLine, px: number, py: number, dir: 'parallel' | 'perp', seed: number): GeoBuilt {
  const slope = dir === 'parallel' ? given.m : perpSlope(given.m)
  const answer = lineText(slope, px, py)
  const original = given.m === null ? lineText(null, given.k.n / given.k.d, 0) : formatLine(readBack(`y = (${given.m.n}/${given.m.d})*x + (${given.k.n}/${given.k.d})`))
  // With either slope, a point on the given line would make the old line the answer, or a line she can read off.
  if (lineText(given.m, px, py) === original) throw new Error('point is on the given line')
  const traps: Draft[] = []
  const slip = (id: ErrorPatternId, text: string, witness: string) => {
    if (text !== answer && !traps.some((t) => t.text === text)) traps.push({ id, stage: 'result', text, witness })
  }
  if (dir === 'parallel') {
    slip('geo_parallel_kept_intercept', original, 'That equation still has the original line’s intercept, so it misses the point.')
  } else if (given.m && !isLevel(given.m)) {
    slip('geo_perp_reciprocal_only', lineText(reciprocalOnly(given.m), px, py), 'Flipping only the fraction, and not the sign, is a different line.')
    slip('geo_perp_sign_only', lineText(signOnly(given.m), px, py), 'Changing only the sign, and not flipping the fraction, is a different line.')
    slip('geo_lines_relation_swapped', lineText(given.m, px, py), 'That line goes through the point with the slope you were given. A right angle changes the slope.')
  } else {
    slip('geo_vertical_as_zero', lineText(given.m, px, py), 'A vertical line and a horizontal line are not the same. A right angle switches which one you have.')
  }
  if (traps.length === 0) throw new Error('no equation trap')
  const at = showPt(px, py)
  const finishWords =
    slope === null
      ? `A vertical line through ${at} is x = ${showInt(px)}.`
      : isLevel(slope)
        ? `A horizontal line through ${at} is y = ${showInt(py)}.`
        : throughWords(slope, px, py, answer)
  const stage = lineStage(
    'Equation',
    answer,
    'Keep the slope the question asks for, then make the line contain the point.',
    UNIT3_RULE_IDS.line,
    [given.why, turnWords(given, dir), finishWords],
    traps,
  )
  const word = dir === 'parallel' ? 'parallel' : 'perpendicular'
  const prompt = `What is an equation of the line that passes through ${at} and is ${word} to the line ${given.text}?`
  const figure = gridFigure([given], { x: px, y: py }, `A coordinate grid showing the line ${given.text} and the point P ${at}.`)
  return pack('lineSlopes', prompt, figure, [stage], [], stage.reveal, seed, 'Equation of a line', TYPE, PARALLEL_RULES, { kind: 'equation', dir })
}

/** "Put (−6, 2) into y = (3/2)x + b: 2 = (3/2)(−6) + b, so b = 11 and the line is y = (3/2)x + 11." */
function throughWords(m: Rational, px: number, py: number, answer: string): string {
  const b = ratSub(rat(py, 1), ratMul(m, rat(px, 1)))
  const product = m.d === 1 && m.n === 1 ? showInt(px) : m.d === 1 && m.n === -1 ? `−${inner(px)}` : `${slopeCoefficient(m, '−')}(${showInt(px)})`
  return `Put ${showPt(px, py)} into y = ${slopeHead(m)} + b: ${showInt(py)} = ${product} + b, so b = ${ratToString(b).replace('-', '−')} and the line is ${answer.replace(/-/g, '−')}.`
}

function readBack(text: string) {
  const read = readLine(text)
  if (!read.ok) throw new Error(text)
  return read.line
}

function finishRelation(first: GivenLine, second: GivenLine, seed: number): GeoBuilt {
  const m1 = first.m
  const m2 = second.m
  if (first.text === second.text) throw new Error('the same line twice')
  const same = slopeText(m1) === slopeText(m2)
  if (same && first.k.n === second.k.n && first.k.d === second.k.d) throw new Error('the same line in two forms')
  const right = (m1 === null && isLevel(m2)) || (m2 === null && isLevel(m1)) || (m1 !== null && m2 !== null && ratToString(ratMul(m1, m2)) === '-1')
  const answer = same ? 'par' : right ? 'perp' : 'neither'
  const trapId = answer === 'par' ? 'perp' : 'par'
  const stage = choiceStage(
    'a',
    'The lines',
    'Compare the two slopes.',
    LINE_REL.map((choice) =>
      choice.id === trapId
        ? { ...choice, trap: 'geo_lines_relation_swapped' as const, witness: 'Check whether the slopes match, multiply to −1, or do something else. A vertical line has no slope number.' }
        : choice,
    ),
    answer,
    'Same slope, a right angle between the lines, or something else.',
    UNIT3_RULE_IDS.slope,
    [`${first.why} ${second.why}`, relationWords(m1, m2, answer)],
    seed,
  )
  const prompt = `The line ${first.text} and the line ${second.text} are drawn. Are the lines parallel, perpendicular, or neither?`
  const figure = gridFigure([first, second], null, `A coordinate grid showing ${first.text} and ${second.text}.`)
  return pack('lineSlopes', prompt, figure, [stage], [], stage.reveal, seed, 'Parallel or perpendicular', PICK, PARALLEL_RULES, { kind: 'relation' })
}

function relationWords(m1: Rational | null, m2: Rational | null, answer: 'par' | 'perp' | 'neither'): string {
  if (m1 === null && m2 === null) return 'Two vertical lines are parallel.'
  if (m1 === null || m2 === null) return answer === 'perp' ? 'A vertical line and a horizontal line are perpendicular.' : 'A vertical line is parallel only to a vertical line and perpendicular only to a horizontal one, so these lines are neither.'
  if (answer === 'par') return 'The slopes are equal and the lines are different, so the lines are parallel.'
  const product = `${slopeWords(m1)} · ${innerSlope(m2)} = ${slopeWords(ratMul(m1, m2))}`
  if (answer === 'perp') return `The product of the slopes is ${product}, so the lines are perpendicular.`
  return `The slopes are not equal, and their product is ${product}, not −1. So the lines are neither parallel nor perpendicular.`
}

type SlopeForm = 'slope' | 'relation' | 'equation' | 'equationStandard'

/** A slope, a comparison, or an equation. A third of the equations start from standard form. */
const SLOPE_FORMS: readonly (readonly [SlopeForm, number])[] = [
  ['slope', 25],
  ['relation', 25],
  ['equation', 33.3],
  ['equationStandard', 16.7],
]

export function drawLineSlopes(seed: number): GeoBuilt {
  const form = shareOf(seed, 631, SLOPE_FORMS)
  // Vertical and horizontal lines are one problem in ten. They have no standard form to solve.
  const level = shareOf(seed, 632, [['level', 10], ['slanted', 90]] as const) === 'level'
  return redraw('gl3.slopes', seed, 633, (rng) => {
    const dir = rng.pick(['parallel', 'perp'] as const)
    if (form === 'relation') return ship(level ? drawLevelRelation(rng, seed) : drawRelation(rng, seed))
    const at = rng.intExcept(-9, 9, [0])
    if (form === 'slope') return ship(finishSlopeValue(level ? givenLevel(rng.pick(['vertical', 'horizontal'] as const), at) : drawGiven(rng), dir, seed))
    const px = rng.intExcept(-9, 9, [0])
    const py = rng.int(-9, 9)
    if (level) return ship(finishEquation(givenLevel(rng.pick(['vertical', 'horizontal'] as const), at), px, py, dir, seed))
    const m = drawSlope(rng)
    const given = form === 'equationStandard' ? drawStandard(rng, m, true) : givenBySlope(m, rng.intExcept(-9, 9, [0]))
    const slope = dir === 'parallel' ? m : perpSlope(m)!
    const b = ratSub(rat(py, 1), ratMul(slope, rat(px, 1)))
    if (b.d !== 1 || Math.abs(b.n) > 20) throw new Error('intercept')
    return ship(finishEquation(given, px, py, dir, seed))
  })
}

/** A slanted line, from an equation or from two points. */
function drawGiven(rng: Rng): GivenLine {
  const m = drawSlope(rng)
  const source = pickShare(rng, [['slope', 40], ['points', 35], ['standard', 25]] as const)
  if (source === 'points') return drawPoints(rng, m)
  return source === 'standard' ? drawStandard(rng, m, false) : givenBySlope(m, rng.intExcept(-9, 9, [0]))
}

function drawEquationOf(rng: Rng, m: Rational): GivenLine {
  return rng.chance(0.4) ? drawStandard(rng, m, false) : givenBySlope(m, rng.intExcept(-9, 9, [0]))
}

/** A third each. The lines that are neither are usually a half-done perpendicular. */
function drawRelation(rng: Rng, seed: number): GeoBuilt {
  const m = drawSlope(rng)
  const kind = rng.pick(['par', 'perp', 'neither'] as const)
  const other = kind === 'par' ? m : kind === 'perp' ? perpSlope(m)! : rng.pick([reciprocalOnly(m), rat(-m.n, m.d), drawSlope(rng)])
  const built = finishRelation(drawEquationOf(rng, m), drawEquationOf(rng, other), seed)
  if (built.answer.stages[0]!.answerText !== kind) throw new Error('relation')
  return built
}

function drawLevelRelation(rng: Rng, seed: number): GeoBuilt {
  const at = () => rng.intExcept(-9, 9, [0])
  const kind = rng.pick(['vertical', 'horizontal'] as const)
  const first = givenLevel(kind, at())
  const second = pickShare(rng, [
    [() => givenLevel(kind, at()), 1],
    [() => givenLevel(kind === 'vertical' ? 'horizontal' : 'vertical', at()), 1],
    [() => givenBySlope(drawSlope(rng), at()), 1],
  ] as const)()
  return rng.chance(0.5) ? finishRelation(first, second, seed) : finishRelation(second, first, seed)
}

export type HandLine = { m: [number, number]; k: number } | { standard: [number, number, number] } | { points: [[number, number], [number, number]] } | { x: number } | { y: number }

function handLine(line: HandLine): GivenLine {
  if ('m' in line) return givenBySlope(rat(line.m[0], line.m[1]), line.k)
  if ('standard' in line) return givenByStandard(...line.standard)
  if ('points' in line) return givenByPoints({ x: line.points[0][0], y: line.points[0][1] }, { x: line.points[1][0], y: line.points[1][1] })
  return 'x' in line ? givenLevel('vertical', line.x) : givenLevel('horizontal', line.y)
}

export function handSlope(line: HandLine, dir: 'parallel' | 'perp'): GeoBuilt {
  return finishSlopeValue(handLine(line), dir, 1)
}

export function handEquation(line: HandLine, through: [number, number], dir: 'parallel' | 'perp'): GeoBuilt {
  return finishEquation(handLine(line), through[0], through[1], dir, 1)
}

export function handRelation(first: HandLine, second: HandLine): GeoBuilt {
  return finishRelation(handLine(first), handLine(second), 1)
}

// --- triangles ------------------------------------------------------------------

function triangleFigure(A: number, B: number, C: number, labels: { A?: string; B?: string; C?: string; E?: string }): GeoFigureSpec {
  const AB = (5 * Math.sin(rad(C))) / Math.sin(rad(A))
  const ax = r3(AB * Math.cos(rad(B)))
  const ay = r3(AB * Math.sin(rad(B)))
  const pts: Record<string, Pt> = {
    B: { x: 0, y: 0 },
    C: { x: 5, y: 0 },
    A: { x: ax, y: ay },
  }
  if (labels.E) pts.D = { x: 7, y: 0 }
  const at = (id: string) => pts[id]!
  const gotA = wedge(at('A'), at('B'), at('C'))
  const gotB = wedge(at('B'), at('A'), at('C'))
  const gotC = wedge(at('C'), at('B'), at('A'))
  if (Math.abs(gotA - A) > 1.2 || Math.abs(gotB - B) > 1.2 || Math.abs(gotC - C) > 1.2) {
    throw new Error(`triangle drew ${gotA.toFixed(1)}, ${gotB.toFixed(1)}, ${gotC.toFixed(1)}`)
  }
  if (labels.E && Math.abs(wedge(at('C'), at('D'), at('A')) - (A + B)) > 1.2) throw new Error('exterior arc missed')
  const angles = [
    ...(labels.A ? [{ vertex: 'A', from: 'B', to: 'C', label: labels.A, radius: 22 }] : []),
    ...(labels.B ? [{ vertex: 'B', from: 'A', to: 'C', label: labels.B, radius: 22 }] : []),
    ...(labels.C ? [{ vertex: 'C', from: 'B', to: 'A', label: labels.C, radius: 26 }] : []),
    ...(labels.E ? [{ vertex: 'C', from: 'D', to: 'A', label: labels.E, radius: 36 }] : []),
  ]
  return {
    ariaLabel: labels.E
      ? 'Triangle ABC with side BC extended through C to D, and the given angles labeled.'
      : 'Triangle ABC with the given interior angles labeled.',
    points: [
      { id: 'A', x: ax, y: ay, label: 'A', labelSide: 'above' },
      { id: 'B', x: 0, y: 0, label: 'B', labelSide: 'below' },
      { id: 'C', x: 5, y: 0, label: 'C', labelSide: 'below' },
      ...(labels.E ? [{ id: 'D', x: 7, y: 0, label: 'D', labelSide: 'below' as const }] : []),
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'A', to: 'C' },
      { from: 'B', to: 'C' },
    ],
    rays: labels.E ? [{ from: 'C', through: 'D' }] : [],
    angles,
  }
}

function finishTriangleSum(angles: [number, number, number], exprs: [Lin, Lin, Lin], x: number, ask: 0 | 1 | 2, seed: number): GeoBuilt {
  const names = ['A', 'B', 'C'] as const
  const wrong = solveEqual(lin(exprs[0].a + exprs[1].a + exprs[2].a, exprs[0].b + exprs[1].b + exprs[2].b), lin(0, 540))
  if (!wrong || (wrong.d === 1 && wrong.n === x)) throw new Error('trap collided')
  const asked = angles[ask]
  const traps: Draft[] = [
    {
      id: 'geo_interior_sum_n180',
      stage: 'x',
      text: qText(wrong),
      witness: 'A triangle has one straight angle in total, not one for each of its three angles.',
    },
  ]
  const labels = {
    A: angleLabel(exprs[0]),
    B: angleLabel(exprs[1]),
    C: angleLabel(exprs[2]),
  }
  const prompt = `In △ABC, m∠A = (${formatLin(exprs[0])})°, m∠B = (${formatLin(exprs[1])})°, and m∠C = (${formatLin(exprs[2])})°. Find x, then m∠${names[ask]}.`
  const figure = triangleFigure(angles[0], angles[1], angles[2], labels)
  const sum = lin(exprs[0].a + exprs[1].a + exprs[2].a, exprs[0].b + exprs[1].b + exprs[2].b)
  const xReveal = `The three angles of a triangle add to 180°: ${exprs.map(term).join(' + ')} = 180. Combine like terms: ${solveText(sum, lin(0, 180))}.`
  const resultReveal = measureLine(`m∠${names[ask]}`, exprs[ask], x)
  const stages = [
    numberStage('x', 'x', X_HINT, String(x), 'The three angles of a triangle make one straight angle.', UNIT3_RULE_IDS.triangle, [xReveal], traps),
    numberStage('result', `m∠${names[ask]}`, DEG_HINT, String(asked), 'Put the value of x into the expression for this angle.', UNIT3_RULE_IDS.triangle, [resultReveal], []),
  ]
  return pack('triangleAngles', prompt, figure, stages, [...angles], [xReveal, resultReveal], seed, 'Triangle angles', TYPE, POLYGON_RULES, { kind: 'sum' })
}

function finishExterior(remote1: Lin, remote2: Lin, exterior: Lin, x: number, seed: number): GeoBuilt {
  const xRat = rat(x, 1)
  const A = evalAt(remote1, xRat)
  const B = evalAt(remote2, xRat)
  const E = evalAt(exterior, xRat)
  if (A.d !== 1 || B.d !== 1 || E.d !== 1) throw new Error('not integers')
  if (A.n + B.n !== E.n) throw new Error('exterior theorem failed')
  const C = 180 - E.n
  if (A.n <= 0 || B.n <= 0 || C <= 0 || E.n <= 0 || E.n >= 180 || C >= 180) throw new Error('angle range')
  const adjacent = solveEqual(exterior, lin(-(remote1.a + remote2.a), 180 - remote1.b - remote2.b))
  const allThree = solveEqual(lin(remote1.a + remote2.a + exterior.a, remote1.b + remote2.b + exterior.b), lin(0, 180))
  const traps: Draft[] = []
  if (adjacent && !(adjacent.n === x && adjacent.d === 1)) {
    traps.push({
      id: 'geo_exterior_adjacent',
      stage: 'x',
      text: qText(adjacent),
      witness: 'The angle beside the exterior adds with it to a straight angle. The exterior equals the two angles that are not beside it.',
    })
  }
  if (allThree && !(allThree.n === x && allThree.d === 1) && (!adjacent || qText(allThree) !== qText(adjacent))) {
    traps.push({
      id: 'geo_exterior_adjacent',
      stage: 'x',
      text: qText(allThree),
      witness: 'Adding the exterior in with the two remote angles treats it as a third interior angle. It equals the two that are not beside it.',
    })
  }
  if (traps.length === 0) throw new Error('no exterior trap')
  const prompt = `The exterior angle at C of △ABC measures (${formatLin(exterior)})°. The remote interior angles measure (${formatLin(remote1)})° and (${formatLin(remote2)})°. Find x, then the exterior angle.`
  const figure = triangleFigure(A.n, B.n, C, {
    A: angleLabel(remote1),
    B: angleLabel(remote2),
    E: angleLabel(exterior),
  })
  const remoteSum = lin(remote1.a + remote2.a, remote1.b + remote2.b)
  const xReveal = `The exterior angle equals the two remote interior angles together: ${formatLin(exterior)} = ${term(remote1)} + ${term(remote2)}. Combine like terms: ${solveText(exterior, remoteSum)}.`
  // The figure extends BC through C to D, so the exterior angle at C is ∠ACD.
  const resultReveal = measureLine('m∠ACD', exterior, x)
  const stages = [
    numberStage('x', 'x', X_HINT, String(x), 'The exterior angle equals the two interior angles that are not beside it.', UNIT3_RULE_IDS.triangle, [xReveal], traps),
    numberStage('result', 'The exterior angle', DEG_HINT, String(E.n), 'Put the value of x into the exterior angle.', UNIT3_RULE_IDS.triangle, [resultReveal], []),
  ]
  return pack('triangleAngles', prompt, figure, stages, [A.n, B.n, C, E.n], [xReveal, resultReveal], seed, 'Exterior angle', TYPE, POLYGON_RULES, { kind: 'exterior' })
}

export function drawTriangleAngles(seed: number): GeoBuilt {
  // (3x + 2) + (2x + 1) is 5x + 3, so the exterior has to be a different expression. x = 8 is the only solution.
  if (seed === 1) return finishExterior(lin(3, 2), lin(2, 1), lin(6, -5), 8, seed)
  if (seed === 2) return finishTriangleSum([40, 60, 80], [lin(2, 0), lin(3, 0), lin(4, 0)], 20, 1, seed)
  let last = 'no candidate'
  for (let bump = 0; bump < 24; bump++) {
    try {
      const s = seed + bump
      const x = XS[(s - 1) % XS.length]!
      if (s % 2 === 0) {
        let A = 28 + ((s * 3) % 30)
        let B = 30 + ((s * 5) % 28)
        if (A + B >= 150) B = 24
        const E = A + B
        if (E === 90 || E >= 170) throw new Error('skip')
        const exprs = [fitExpr(A, x, s), fitExpr(B, x, s + 2), fitExpr(E, x, s + 4)] as [Lin, Lin, Lin]
        return finishExterior(exprs[0], exprs[1], exprs[2], x, seed)
      }
      let A = 30 + ((s * 3) % 25)
      let B = 34 + ((s * 5) % 25)
      let C = 180 - A - B
      if (C < 25) {
        A = 40
        B = 50
        C = 90
      }
      if (C >= 180 || A >= 180 || B >= 180) throw new Error('range')
      const exprs: [Lin, Lin, Lin] = [fitExpr(A, x, s), fitExpr(B, x, s + 3), fitExpr(C, x, s + 6)]
      const ask = (s % 3) as 0 | 1 | 2
      return finishTriangleSum([A, B, C], exprs, x, ask, seed)
    } catch (e) {
      last = e instanceof Error ? e.message : 'bad'
    }
  }
  throw new Error(`gpa.triangle/${seed}: ${last}`)
}

// --- polygons -------------------------------------------------------------------

function polygonPoints(n: number): Pt[] {
  const r = 2.2
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const ang = Math.PI / 2 + (2 * Math.PI * i) / n
    pts.push({ x: r3(r * Math.cos(ang)), y: r3(r * Math.sin(ang)) })
  }
  let sign = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % n]!
    const c = pts[(i + 2) % n]!
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-4) throw new Error('flat polygon')
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) throw new Error('not convex')
  }
  return pts
}

function polygonFigure(n: number, aria: string): GeoFigureSpec {
  const points = polygonPoints(n).map((p, i) => ({ id: `V${i}`, x: p.x, y: p.y }))
  return { ariaLabel: aria, points, segments: points.map((_, i) => ({ from: `V${i}`, to: `V${(i + 1) % n}` })) }
}

/**
 * One corner of a regular polygon, with its true angle. "How many sides?" may not draw the whole polygon, because
 * she could count them. The two sides run on dashed, and the picture stops there.
 */
function cornerFigure(kind: 'int' | 'ext', degrees: number): GeoFigureSpec {
  const inside = kind === 'int' ? degrees : 180 - degrees
  // An interior angle opens downward, evenly. For an exterior angle one side is level, so its extension is too.
  const toA = kind === 'int' ? 270 - inside / 2 : 180
  const toB = toA + inside
  const out = (r: number, deg: number): Pt => ({ x: r3(r * Math.cos(rad(deg))), y: r3(r * Math.sin(rad(deg))) })
  const points: GeoFigureSpec['points'] = [
    { id: 'V', x: 0, y: 0 },
    { id: 'A', ...out(2, toA) },
    { id: 'A2', ...out(3, toA) },
    { id: 'B', ...out(2, toB) },
    { id: 'B2', ...out(3, toB) },
  ]
  const segments: GeoFigureSpec['segments'] = [
    { from: 'V', to: 'A' },
    { from: 'A', to: 'A2', dashed: true },
    { from: 'V', to: 'B' },
    { from: 'B', to: 'B2', dashed: true },
  ]
  const label = `${degrees}°`
  if (kind === 'int') {
    return {
      ariaLabel: `One corner of a regular polygon. The interior angle there is marked ${degrees} degrees, and the two sides run on past the picture.`,
      points,
      segments,
      angles: [{ vertex: 'V', from: 'A', to: 'B', label, radius: 22 }],
    }
  }
  return {
    ariaLabel: `One corner of a regular polygon. One side is extended past the corner, the exterior angle there is marked ${degrees} degrees, and the two sides run on past the picture.`,
    points: [...points, { id: 'E', ...out(2.4, 0) }],
    segments,
    rays: [{ from: 'V', through: 'E' }],
    angles: [{ vertex: 'V', from: 'E', to: 'B', label, radius: 22 }],
  }
}

function intAnswer(n: number, which: PolygonAsk): { text: string; trap: string; id: keyof typeof POLYGON_WITNESS; angles: number[] } {
  if (which === 'sum') {
    const value = (n - 2) * 180
    return { text: String(value), trap: String(n * 180), id: 'geo_interior_sum_n180', angles: [] }
  }
  if (which === 'ext-sum') {
    if (n === 4) throw new Error('exterior sum trap equals the answer')
    return { text: '360', trap: String((n - 2) * 180), id: 'geo_exterior_sum_as_interior', angles: [] }
  }
  if (which === 'each-ext') {
    const value = rat(360, n)
    const trap = rat(180, n)
    if (ratToString(value) === ratToString(trap)) throw new Error('trap collided')
    const angles = value.d === 1 && value.n > 0 && value.n < 180 ? [value.n] : []
    return { text: ratToString(value), trap: ratToString(trap), id: 'geo_exterior_180_over_n', angles }
  }
  const value = rat((n - 2) * 180, n)
  const trap = String((n - 2) * 180)
  if (ratToString(value) === trap) throw new Error('trap collided')
  const angles = value.d === 1 && value.n > 0 && value.n < 180 ? [value.n] : []
  return { text: ratToString(value), trap, id: 'geo_interior_not_divided', angles }
}

type PolygonAsk = 'sum' | 'each-int' | 'each-ext' | 'ext-sum'

const POLYGON_NUDGE: Record<PolygonAsk, string> = {
  'ext-sum': 'One exterior angle at each vertex makes a full turn.',
  'each-ext': 'A full turn is shared equally by the sides.',
  'each-int': 'Find the interior sum, then share it equally.',
  sum: 'Use a straight angle for each side after the first two.',
}

const POLYGON_WITNESS = {
  geo_interior_sum_n180: 'That count uses one straight angle for every side. The first two sides do not add another straight angle.',
  geo_interior_not_divided: 'That is the sum of the interior angles. Each one is that sum shared equally.',
  geo_exterior_180_over_n: 'Each exterior angle is a full turn shared by the sides, not a straight angle shared by the sides.',
  geo_exterior_sum_as_interior: 'That sum grows with the number of sides. One exterior angle at each vertex makes a full turn.',
} as const

/** The formula with this polygon's numbers, then the answer. */
function polygonReveal(n: number, which: PolygonAsk, answer: string): string[] {
  const inside = (n - 2) * 180
  if (which === 'sum') return [`The sum is (n − 2) · 180 = ${n - 2} · 180 = ${inside}°.`]
  if (which === 'each-int') return [`The interior angles add to (n − 2) · 180 = ${n - 2} · 180 = ${inside}°. The ${n} angles are equal, so each one is ${inside} / ${n} = ${answer}°.`]
  if (which === 'each-ext') return [`The exterior angles add to 360°, and the ${n} of them are equal, so each one is 360 / ${n} = ${answer}°.`]
  return ['One exterior angle at each vertex makes a full turn, however many sides there are, so the sum is 360°.']
}

/** What a question calls a polygon: the names her class uses, else "15-gon". */
const ASKED_AS: Record<number, string> = { 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'decagon', 12: 'dodecagon' }

function finishPolygonAsk(n: number, which: PolygonAsk, seed: number): GeoBuilt {
  const solved = intAnswer(n, which)
  const regular = which === 'each-int' || which === 'each-ext'
  const noun = regular ? 'regular' : 'convex'
  const name = ASKED_AS[n] ?? `${n}-gon`
  const what =
    which === 'sum'
      ? `What is the sum of the interior angles of a convex ${name}?`
      : which === 'each-int'
        ? `What is each interior angle of a regular ${name}?`
        : which === 'each-ext'
          ? `What is each exterior angle of a regular ${name}?`
          : `What is the sum of the exterior angles of a convex ${name}, one at each vertex?`
  const label = which === 'sum' || which === 'ext-sum' ? 'The sum' : 'Each angle'
  const card = which === 'ext-sum' || which === 'each-ext' ? UNIT3_RULE_IDS.exterior : UNIT3_RULE_IDS.polygon
  const stage = numberStage('result', label, DEG_HINT, solved.text, POLYGON_NUDGE[which], card, polygonReveal(n, which, solved.text), [
    { id: solved.id, stage: 'result', text: solved.trap, witness: POLYGON_WITNESS[solved.id] },
  ])
  const figure = polygonFigure(n, `A ${noun} ${name}.`)
  return pack('polygonAngles', what, figure, [stage], solved.angles, stage.reveal, seed, 'Polygon angles', TYPE, POLYGON_RULES, { n, which })
}

function finishSides(kind: 'int' | 'ext', degrees: number, seed: number): GeoBuilt {
  const n = kind === 'ext' ? 360 / degrees : 360 / (180 - degrees)
  if (!Number.isInteger(n) || n < 3 || n > 36) throw new Error('n')
  const trap = kind === 'ext' ? rat(180, degrees) : rat(360, degrees)
  const trapText = ratToString(trap)
  if (trapText === String(n)) throw new Error('trap collided')
  const id: ErrorPatternId = kind === 'ext' ? 'geo_sides_from_exterior_180' : 'geo_sides_from_interior_360'
  const witness =
    kind === 'ext'
      ? 'The number of sides is a full turn divided by one exterior angle. A straight angle is only half of that turn.'
      : 'Dividing a full turn by the interior angle uses the inside angle. Use the turn at the vertex, which is a straight angle minus that interior angle.'
  const prompt =
    kind === 'ext'
      ? `Each exterior angle of a regular polygon measures ${degrees}°. How many sides does it have?`
      : `Each interior angle of a regular polygon measures ${degrees}°. How many sides does it have?`
  const stage = numberStage('result', 'The number of sides', SIDES_HINT, String(n), witness, UNIT3_RULE_IDS.exterior, [`${kind === 'ext' ? '' : `Each exterior angle is 180 − ${degrees} = ${180 - degrees}°. `}The exterior angles add to 360°, so there are 360 / ${kind === 'ext' ? degrees : 180 - degrees} = ${n} sides.`], [
    { id, stage: 'result', text: trapText, witness },
  ])
  return pack('polygonAngles', prompt, cornerFigure(kind, degrees), [stage], kind === 'ext' || (degrees > 0 && degrees < 180) ? [degrees] : [], stage.reveal, seed, 'How many sides', TYPE, POLYGON_RULES, {
    n,
    which: kind,
  })
}

/** An angle problem's answers as a figure sees them: the true angles, and one expression in x for each. */
interface PolygonSpec {
  kind: 'interior' | 'exterior'
  /** One letter for each vertex, in order around the polygon. */
  names: string
  exprs: readonly Lin[]
  x: number
  shape?: PolygonShape
}

/** The choices the angles leave open. The plain shape has its first side along the bottom and nearly equal sides. */
interface PolygonShape {
  /** Degrees the whole figure is turned. */
  turn: number
  /** The side lengths to come close to. */
  sides: readonly number[]
  /** How far past its vertex an extended side runs. */
  reach: number
}

const POLYGON_NAMES: Record<number, string> = { 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon' }

/**
 * A convex polygon with these interior angles. The angles fix every side's direction, and the side lengths are the
 * ones closest to `shape.sides` that close the figure.
 */
function polygonFrom(interior: readonly number[], shape: PolygonShape): Pt[] {
  const n = interior.length
  const along: Pt[] = []
  let heading = shape.turn
  for (let i = 0; i < n; i++) {
    if (i > 0) heading += 180 - interior[i]!
    along.push({ x: Math.cos(rad(heading)), y: Math.sin(rad(heading)) })
  }
  const total = (f: (d: Pt, i: number) => number) => along.reduce((sum, d, i) => sum + f(d, i), 0)
  const sx = total((d, i) => d.x * shape.sides[i]!)
  const sy = total((d, i) => d.y * shape.sides[i]!)
  const xx = total((d) => d.x * d.x)
  const xy = total((d) => d.x * d.y)
  const yy = total((d) => d.y * d.y)
  const det = xx * yy - xy * xy
  const p = (yy * sx - xy * sy) / det
  const q = (xx * sy - xy * sx) / det
  const pts: Pt[] = [{ x: 0, y: 0 }]
  for (let i = 0; i < n; i++) {
    const length = shape.sides[i]! - p * along[i]!.x - q * along[i]!.y
    if (length < 0.55 || length > 1.8) throw new Error('a side is too short or too long')
    const last = pts[pts.length - 1]!
    pts.push({ x: r3(last.x + 3 * length * along[i]!.x), y: r3(last.y + 3 * length * along[i]!.y) })
  }
  const end = pts.pop()!
  if (Math.hypot(end.x, end.y) > 0.02) throw new Error('the polygon does not close')
  return pts
}

function algebraFigure(spec: PolygonSpec, interior: readonly number[], aria: string): GeoFigureSpec {
  const n = interior.length
  const shape = spec.shape ?? { turn: 0, sides: interior.map(() => 1), reach: 1.5 }
  const pts = polygonFrom(interior, shape)
  const center = { x: pts.reduce((sum, p) => sum + p.x, 0) / n, y: pts.reduce((sum, p) => sum + p.y, 0) / n }
  const points: GeoFigureSpec['points'] = pts.map((p, i) => ({ id: `V${i}`, x: p.x, y: p.y, label: spec.names[i]!, labelSide: p.y > center.y ? 'above' : 'below' }))
  const segments: NonNullable<GeoFigureSpec['segments']> = pts.map((_, i) => ({ from: `V${i}`, to: `V${(i + 1) % n}` }))
  const angles: NonNullable<GeoFigureSpec['angles']> = []
  pts.forEach((v, i) => {
    const before = pts[(i + n - 1) % n]!
    const next = `V${(i + 1) % n}`
    if (spec.kind === 'interior') {
      angles.push({ vertex: `V${i}`, from: `V${(i + n - 1) % n}`, to: next, label: angleLabel(spec.exprs[i]!), radius: 16 })
      return
    }
    // The side coming into this vertex runs on past it, and the exterior angle is from there to the next side.
    const length = Math.hypot(v.x - before.x, v.y - before.y)
    points.push({ id: `E${i}`, x: r3(v.x + ((v.x - before.x) / length) * shape.reach), y: r3(v.y + ((v.y - before.y) / length) * shape.reach) })
    segments.push({ from: `V${i}`, to: `E${i}` })
    // Listed from the next side: a label with no room in a narrow angle then goes past the extension, not into the polygon.
    angles.push({ vertex: `V${i}`, from: next, to: `E${i}`, label: angleLabel(spec.exprs[i]!), radius: 16 })
  })
  return { ariaLabel: aria, points, segments, angles }
}

/** An interior angle's label has to be inside the polygon, and an exterior angle's label outside it. */
function assertLabelSides(figure: GeoFigureSpec, kind: 'interior' | 'exterior'): void {
  const layout = figureLayout(figure)
  const corners = figure.points.filter((p) => p.id.startsWith('V')).map((p) => ({ x: layout.sx(p.x), y: layout.sy(p.y) }))
  const isInside = (at: Pt) => {
    const turns = corners.map((a, i) => {
      const b = corners[(i + 1) % corners.length]!
      return Math.sign((b.x - a.x) * (at.y - a.y) - (b.y - a.y) * (at.x - a.x))
    })
    return new Set(turns).size === 1
  }
  for (const label of layout.labels) {
    if (label.kind !== 'angle') continue
    const spots = [label.l, (label.l + label.r) / 2, label.r].flatMap((x) => [label.t, label.b].map((y) => ({ x, y })))
    if (kind === 'interior' ? !spots.every(isInside) : spots.some(isInside)) throw new Error(`the label ${label.text} is on the wrong side of the polygon`)
  }
}

function list(items: readonly string[]): string {
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]!}`
}

function finishPolygonX(spec: PolygonSpec, seed: number): GeoBuilt {
  const { kind, names, exprs, x } = spec
  const n = names.length
  const word = POLYGON_NAMES[n]
  if (!word || exprs.length !== n) throw new Error('polygon size')
  const measures = exprs.map((e) => e.a * x + e.b)
  const inside = (n - 2) * 180
  const total = kind === 'interior' ? inside : 360
  if (measures.reduce((sum, m) => sum + m, 0) !== total) throw new Error('the angles do not have the right sum')
  const sum = exprs.reduce((a, e) => lin(a.a + e.a, a.b + e.b), lin(0, 0))
  const slipTotal = kind === 'interior' ? n * 180 : inside
  // On a quadrilateral the two sums are the same number, so the slip cannot be told from the right equation.
  if (slipTotal === total) throw new Error('the slip gives the right equation')
  const wrong = solveEqual(sum, lin(0, slipTotal))
  if (!wrong) throw new Error('no x')
  const largest = measures.indexOf(Math.max(...measures))
  const at = names[largest]!
  const id: ErrorPatternId = kind === 'interior' ? 'geo_interior_sum_n180' : 'geo_exterior_sum_as_interior'
  // She typed an x, so the note starts from that x. The sum questions have notes about a sum.
  const from = `x = ${qText(wrong).replace('-', '−')} comes from making these angles add to`
  const note =
    kind === 'interior'
      ? `${from} ${n} · 180 = ${slipTotal}°. That counts a straight angle for every side.`
      : `${from} ${slipTotal}°, the interior sum of a ${word}. These are exterior angles, one at each vertex.`
  const traps: Draft[] = [
    { id, stage: 'x', text: qText(wrong), witness: note },
    { id: 'geo_answered_x', stage: 'result', text: String(x), witness: `${x} is the value of x, not the measure of the angle. Substitute it into ${formatLin(exprs[largest]!)}.` },
  ]
  const label = kind === 'interior' ? `m∠${at}` : `Exterior angle at ${at}`
  const prompt =
    kind === 'interior'
      ? `In convex ${word} ${names}, ${list(exprs.map((e, i) => `m∠${names[i]!} = (${formatLin(e)})°`))}. Find x, then m∠${at}, the largest of these angles.`
      : `Convex ${word} ${names} has one exterior angle drawn at each vertex: ${list(exprs.map((e, i) => `(${formatLin(e)})° at ${names[i]!}`))}. Find x, then the exterior angle at ${at}, the largest of these angles.`
  const aria = `Convex ${word} ${names}${kind === 'interior' ? '' : ', with each side extended past a vertex to make one exterior angle there'}. ${list(exprs.map((e, i) => `The ${kind} angle at ${names[i]!} is labeled ${angleLabel(e)}`).map((s, i) => (i === 0 ? s : s.replace('The', 'the'))))}.`
  const card = kind === 'interior' ? UNIT3_RULE_IDS.polygon : UNIT3_RULE_IDS.exterior
  const start =
    kind === 'interior'
      ? `The interior angles of a ${word} add to (${n} − 2) · 180 = ${total}°`
      : 'One exterior angle at each vertex makes a full turn, so these add to 360°'
  const stages = [
    numberStage(
      'x',
      'x',
      X_HINT,
      String(x),
      kind === 'interior' ? POLYGON_NUDGE.sum : POLYGON_NUDGE['ext-sum'],
      card,
      [`${start}: ${exprs.map(term).join(' + ')} = ${total}. Combine like terms: ${solveText(sum, lin(0, total))}.`],
      traps,
    ),
    numberStage('result', label, DEG_HINT, String(measures[largest]), 'Put the value of x into the expression for this angle.', card, [measureLine(kind === 'interior' ? label : `The exterior angle at ${at}`, exprs[largest]!, x)], traps),
  ]
  const figure = algebraFigure(spec, kind === 'interior' ? measures : measures.map((m) => 180 - m), aria)
  return pack('polygonAngles', prompt, figure, stages, measures, stages.flatMap((s) => s.reveal), seed, 'Polygon angles', TYPE, POLYGON_RULES, { n, which: kind === 'interior' ? 'int-x' : 'ext-x' })
}

/** Runs of the alphabet without I, J, K, L, M, O, or x: a polygon is named the way a book names one. */
const VERTEX_RUNS = ['ABCDEFGH', 'PQRSTUVW'] as const

/** The first draw that passes, or a refusal of the whole problem. */
function firstOf<T>(tries: number, what: string, make: () => T | null): T {
  for (let attempt = 0; attempt < tries; attempt++) {
    const got = make()
    if (got) return got
  }
  throw new Error(what)
}

function drawPolygonX(rng: Rng, kind: 'interior' | 'exterior', seed: number): GeoBuilt {
  const n = kind === 'interior' ? rng.int(4, 6) : rng.int(5, 6)
  // Sharper angles than these leave no room for an expression inside, and flatter ones do not look like corners.
  const [lo, hi, total] = kind === 'interior' ? [15 * n - 15, 5 * n + 135, (n - 2) * 180] : [15, 120, 360]
  const measures = firstOf(200, 'angle sizes', () => {
    const some = Array.from({ length: n - 1 }, () => rng.int(lo, hi))
    const all = [...some, total - some.reduce((sum, m) => sum + m, 0)]
    if (all.some((m) => m < lo || m > hi || m === 90) || new Set(all).size !== n) return null
    // A clear gap, so the largest angle also looks like the largest.
    const [first, second] = [...all].sort((a, b) => b - a)
    return first! - second! < 5 ? null : all
  })
  const { x, exprs } = firstOf(200, 'expressions', () => {
    const at = drawX(rng)
    // Every angle needs a p from 1 to 6 with a q from −40 to 60.
    if (measures.some((m) => m > 6 * at + 60 || m < at - 40)) return null
    const fitted = measures.map((m) => fitThrough(rng, m, at, [], 6))
    return new Set(fitted.map((e) => e.a)).size < 3 ? null : { x: at, exprs: fitted }
  })
  const run = rng.pick(VERTEX_RUNS)
  const start = rng.int(0, run.length - n)
  const names = run.slice(start, start + n)
  // The numbers are settled. Now a shape whose labels all fit: a turn, side lengths, and how far the sides extend.
  const shape = firstOf(40, 'no shape fits the labels', () => {
    const tried: PolygonShape = {
      turn: kind === 'interior' ? 0 : rng.int(0, 359),
      sides: measures.map(() => rng.int(7, 14) / 10),
      reach: rng.int(12, 24) / 10,
    }
    try {
      const figure = algebraFigure({ kind, names, exprs, x, shape: tried }, kind === 'interior' ? measures : measures.map((m) => 180 - m), '')
      assertClearFigure(figure)
      assertLabelSides(figure, kind)
      return tried
    } catch {
      return null
    }
  })
  return ship(finishPolygonX({ kind, names, exprs, x, shape }, seed))
}

export function handPolygonX(spec: PolygonSpec): GeoBuilt {
  return finishPolygonX(spec, 1)
}

type PolygonForm = 'sum' | 'each-int' | 'each-ext' | 'sides-int' | 'sides-ext' | 'ext-sum' | 'int-x' | 'ext-x'

const POLYGON_FORMS: readonly (readonly [PolygonForm, number])[] = [
  ['sum', 15],
  ['each-int', 15],
  ['each-ext', 10],
  ['sides-int', 10],
  ['sides-ext', 10],
  ['ext-sum', 5],
  ['int-x', 20],
  ['ext-x', 15],
]

/** Every regular polygon from 5 to 36 sides whose angles are whole numbers of degrees. */
const REGULAR_SIDES: readonly number[] = Array.from({ length: 32 }, (_, i) => i + 5).filter((n) => 360 % n === 0)

export function drawPolygonAngles(seed: number): GeoBuilt {
  const form = shareOf(seed, 641, POLYGON_FORMS)
  return redraw('gpa.polygon', seed, 642, (rng) => {
    if (form === 'int-x' || form === 'ext-x') return drawPolygonX(rng, form === 'int-x' ? 'interior' : 'exterior', seed)
    if (form === 'sum' || form === 'ext-sum') return ship(finishPolygonAsk(rng.int(5, 20), form, seed))
    const n = rng.pick(REGULAR_SIDES)
    if (form === 'sides-int') return ship(finishSides('int', 180 - 360 / n, seed))
    if (form === 'sides-ext') return ship(finishSides('ext', 360 / n, seed))
    return ship(finishPolygonAsk(n, form, seed))
  })
}

export function handPolygon(n: number, which: PolygonAsk): GeoBuilt {
  return finishPolygonAsk(n, which, 1)
}

export function handSides(kind: 'int' | 'ext', degrees: number): GeoBuilt {
  return finishSides(kind, degrees, 1)
}
