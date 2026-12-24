/**
 * Honors geometry Unit 11, module geoCoordinate: dividing a segment in a given ratio, centroids of triangles,
 * vectors (component form, magnitude, sums, scalar multiples, parallel/perpendicular/neither), perimeters and
 * areas of figures on the coordinate plane, and classifying a quadrilateral from its vertices. Every answer
 * is exact: a point, an integer, a reduced fraction, a simplest radical, a sum of unlike terms, or a choice.
 *
 * Prompt grammar (the solve test reads this and no generator helper). A prompt is an optional opener with no digit
 * (OPENERS below), then the facts, then the ask. Coordinates and vector components use Unicode minus (−) for negatives.
 *
 * OPENERS: "" | "Use the figure. " | "Study the figure. " | "Look at the figure. "
 *
 * cg.partition:
 *   "Segment AB has endpoints A(x, y) and B(x, y). Find the coordinates of point P on segment AB such that AP : PB = m : n." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the coordinates of the centroid of triangle ABC."
 *
 * cg.vector:
 *   "Vector AB starts at A(x, y) and ends at B(x, y). Find its component form ⟨a, b⟩ and its magnitude." |
 *   "Vector v has component form ⟨a, b⟩. Find the magnitude of v." |
 *   "Vectors u = ⟨a, b⟩ and v = ⟨c, d⟩ are shown from the origin. Find the component form ⟨a, b⟩ of u + v." |
 *   "Vector u = ⟨a, b⟩ is shown from the origin. Find the component form ⟨a, b⟩ of k·u." |
 *   "Vectors u = ⟨a, b⟩ and v = ⟨c, d⟩ are shown on the coordinate plane. Are u and v parallel, perpendicular, or neither?"
 *
 * cg.figure:
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the perimeter and area of triangle ABC." |
 *   "Quadrilateral ABCD has vertices A(x, y), B(x, y), C(x, y), and D(x, y). Find the perimeter and area of quadrilateral ABCD."
 *
 * cg.classify:
 *   "Quadrilateral ABCD has vertices A(x, y), B(x, y), C(x, y), and D(x, y). Find the slopes of sides AB and BC, then choose the most specific name for quadrilateral ABCD." |
 *   "Quadrilateral ABCD has vertices A(x, y), B(x, y), C(x, y), and D(x, y). Find the slope and length of side AB, then choose the most specific name for quadrilateral ABCD."
 */
import { ERROR_PATTERNS } from '@/engine'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { GeometryAnswer, GeometryQuestion, GeometryStageId, RuleCard } from '@/content/types'
import type { ErrorPatternId, GeoFigureSpec, GeoPoint, GeoSegment } from '@/shared/types'
import { formatQty, formatValue, geoSum, readGeoAnswer, sameGeoValue, type GeoQty } from './answer'
import type { GeoBuilt } from './build'
import { assertGeoAnswer, containsAnswer, exampleShowsAnswer, gradeGeoStage, isGeoMistake, stageDisplay } from './grade'
import { GEO_RULE_FOR } from './rules'
import { choiceStage, englishIssues, type ChoiceDraft5 } from './unit5Build'
import { readTexts, settlePointSides } from './unit6Build'
import { exactStage7, figureIssues7, gcdN, int, pointOf, rad, screenTexts7, smallestAngle, sqrtQ, type P2, type Stage7, type TrapDraft7 } from './unit7Build'
import { modeOf } from './unit8Build'
import {
  FRAC_POINT_HINT12,
  NUM_HINT12,
  OPENERS,
  addQ,
  buildCoordFigure,
  divQ,
  fitGrid,
  fr,
  mulQ,
  numSay,
  numStage12,
  pairSay,
  pointStage12,
  ptI,
  ptNum,
  ptSay,
  ptText,
  qSay,
  sameAnswer,
  samePt,
  shows12,
  subQ,
  type NumTrapDraft,
  type PointTrapDraft,
  type PtQ,
} from './unit12Transform'
import { COORDINATE_RULES, COORDINATE_RULE_IDS } from './unit11CoordinateRules'

const INSTRUCTIONS = 'Give each answer exactly: a point (x, y), an integer or fraction, a simplest radical, a sum of unlike terms, or one choice.'

export const EXACT_HINT11 = 'A whole number or a simplest radical, like 43 or 3√11.'
export const PERIM_HINT11 = 'An exact length or sum of unlike terms, like 43, 3√11, or 43 + 3√11.'
export const AREA_HINT11 = 'A whole number or fraction, like 43 or 43/2.'
export const SLOPE_HINT11 = 'A slope as an integer or fraction, like 43 or -43/47.'
export const SLOPE_UNDEF_HINT11 = 'A slope, like 43, -43/47, or undefined.'
export const PICK_HINT11 = 'Pick one.'

export const RESERVED11 = ['43', '-47', '43/2', '-43/47', '43/47', '3√11', '43 + 3√11', '(43, -47)', '(43/2, -47/2)'] as const

const MINUS = '\u2212'

let lastWhy = 'no draw'

function fail(why: string): null {
  lastWhy = why
  return null
}

/** Why the last draw was refused (for tuning and for the hand builders). */
export function lastRefusal11(): string {
  return lastWhy
}

function generate11(seed: number, salt: number, make: (rng: Rng) => GeoBuilt | null): GeoBuilt {
  for (let n = 0; n < 240; n++) {
    const rng = makeRng(mixSeed(seed, salt + n * 97))
    const built = make(rng)
    if (built) return built
  }
  throw new Error(`unit 11 coordinate seed ${seed} salt ${salt}: ${lastWhy}`)
}

const vecSay = (a: number, b: number): string => `⟨${numSay(a)}, ${numSay(b)}⟩`

function sameSumAnswer(a: string, b: string): boolean {
  const ra = readGeoAnswer(a, { sum: true, allowUndefined: true })
  const rb = readGeoAnswer(b, { sum: true, allowUndefined: true })
  if (!ra.ok || !rb.ok) return a.trim() === b.trim()
  return sameGeoValue(ra.value, rb.value)
}

function sumSay(terms: readonly GeoQty[]): string {
  return formatValue(geoSum(terms)).replace(/-/g, MINUS)
}

// --- coordinate figures (reusing fitGrid and buildCoordFigure from unit12Transform) -------------------------------

function buildCoordPolyFigure(opts: {
  points: readonly { id: string; p: P2; label: string }[]
  segments: readonly { from: string; to: string }[]
  images?: readonly P2[]
  aria: string
  allowLarge?: boolean
}): GeoFigureSpec | null {
  const drawn = opts.points.map((pt) => pt.p)
  const grid = fitGrid(drawn, opts.images ?? [], undefined, opts.allowLarge)
  if (!grid) return null
  const mid = {
    x: drawn.reduce((s, p) => s + p.x, 0) / drawn.length,
    y: drawn.reduce((s, p) => s + p.y, 0) / drawn.length,
  }
  const figPoints: GeoPoint[] = opts.points.map((pt) => {
    const away = Math.hypot(pt.p.x - mid.x, pt.p.y - mid.y) < 0.2 ? { x: pt.p.x - 1, y: pt.p.y - 1 } : mid
    return pointOf(pt.id, pt.p, away, pt.label)
  })
  const figSegs: GeoSegment[] = opts.segments.map((s) => ({ from: s.from, to: s.to }))
  const spec: GeoFigureSpec = {
    ariaLabel: opts.aria,
    grid,
    points: figPoints,
    ...(figSegs.length ? { segments: figSegs } : {}),
  }
  const settled = settlePointSides(spec)
  if (figureIssues7(settled).length > 0) return null
  return settled
}

// --- gate and leak checking ---------------------------------------------------------------------------------------

/**
 * "Square each change", "the square root", "the squared changes": arithmetic, not the name of the figure. "A square
 * of side 4" is the figure, so "square of" is not on the list.
 */
const SQUARING = /\bsquare roots?\b|\bsquar(?:ed|ing)\b|\bsquare each\b/g

export function showsChoice(blob: string, word: string): boolean {
  return blob.toLowerCase().replace(SQUARING, '').includes(word.toLowerCase())
}

/** A number inside a sum or under an exponent: a negative one in parentheses, a positive one as it is. */
const parSay = (n: number) => (n < 0 ? `(${numSay(n)})` : numSay(n))

function retries11(stage: Stage7): string[] {
  if (stage.kind === 'choice') return ['', 'not-a-choice']
  if (stage.kind === 'point') return ['???', '1001', '3, 2', '(1001, 1001)', `${stage.answerText}°`]
  return ['???', '1001', '(1001, 1001)', `${stage.answerText}°`]
}

function leakOf11(answer: GeometryAnswer, cards: readonly RuleCard[], givenNums: readonly GeoQty[]): string | null {
  const displays = answer.stages.map((s) => stageDisplay(s))
  for (const stage of answer.stages) {
    if (stage.kind !== 'choice' && RESERVED11.some((r) => sameSumAnswer(r, stage.answerText))) {
      return `answer ${stage.answerText} is reserved`
    }
  }
  const screenBlob = screenTexts7(answer).join('\n')
  for (let i = 0; i < answer.stages.length; i++) {
    const stage = answer.stages[i]!
    const display = displays[i]!
    if (stage.kind === 'choice') {
      if (containsAnswer(screenBlob, display)) return `“${display}” is on screen before she answers`
    } else if (shows12(screenBlob, display)) {
      return `“${display}” is on screen before she answers`
    }
  }
  for (const stage of answer.stages) {
    if (stage.kind === 'number') {
      if (givenNums.some((g) => sameSumAnswer(formatQty(g), stage.answerText))) {
        return `${stage.id} answer ${stage.answerText} is a number the problem gives`
      }
    }
  }
  for (let i = 0; i < answer.stages.length; i++) {
    for (let j = i + 1; j < answer.stages.length; j++) {
      const laterStage = answer.stages[j]!
      const laterDisplay = displays[j]!
      for (const line of answer.stages[i]!.reveal) {
        if (laterStage.kind === 'choice' ? showsChoice(line, laterDisplay) : shows12(line, laterDisplay)) {
          return `${answer.stages[i]!.id} reveal shows later answer ${laterDisplay}`
        }
      }
    }
  }
  for (const [index, stage] of answer.stages.entries()) {
    const display = stageDisplay(stage)
    for (const text of retries11(stage)) {
      const grade = gradeGeoStage(answer, stage.id, text)
      if (grade.verdict === 'correct') return `${stage.id} accepts nonsense ${text}`
      const said = grade.verdict === 'mistake' ? grade.witness : grade.message
      for (let j = index; j < displays.length; j++) {
        const other = displays[j]!
        const otherStage = answer.stages[j]!
        if (otherStage.kind === 'choice' ? showsChoice(said, other) : shows12(said, other)) {
          return `${stage.id} message for “${text}” shows “${other}”`
        }
      }
    }
    for (const trap of stage.traps) {
      if (!isGeoMistake(trap.id)) return `${trap.id} is not a geometry mistake`
      for (let j = 0; j < displays.length; j++) {
        const other = displays[j]!
        const otherStage = answer.stages[j]!
        if (otherStage.kind === 'choice' ? showsChoice(trap.witness, other) : shows12(trap.witness, other)) {
          return `${stage.id} ${trap.id} witness shows “${other}”`
        }
      }
      const info = ERROR_PATTERNS[trap.id]
      const catBlob = `${info.title}\n${info.lesson}\n${info.example}`
      if (stage.kind === 'choice') {
        if (showsChoice(catBlob, display)) return `${stage.id} catalog ${trap.id} shows “${display}”`
      } else {
        if (shows12(catBlob, display)) return `${stage.id} catalog ${trap.id} shows “${display}”`
        if (exampleShowsAnswer(info.example, display)) return `${stage.id} catalog example ${trap.id} shows ${display}`
      }
    }
    for (const card of cards) {
      const example = card.example ?? ''
      if (stage.kind === 'choice') {
        if (showsChoice(example, display)) return `${stage.id} rule card ${card.id} example shows “${display}”`
      } else {
        if (shows12(example, display)) return `${stage.id} rule card ${card.id} example shows “${display}”`
        const result = example.split(/=|→/).pop()?.trim() ?? ''
        if (result && exampleShowsAnswer(result, display)) return `${stage.id} rule card ${card.id} result shows ${display}`
        if (shows12(card.body, display)) return `${stage.id} rule card ${card.id} body shows ${display}`
      }
    }
  }
  return null
}

function deliver11(opts: {
  question: Extract<GeometryQuestion, 'coordPartition' | 'coordVector' | 'coordFigure' | 'coordQuad'>
  title: string
  prompt: string
  figure: GeoFigureSpec | null
  stages: Stage7[]
  givenPoints: readonly PtQ[]
  givenNums: readonly GeoQty[]
  params: Record<string, string | number | boolean>
  rng: Rng
  preferPromise?: readonly ErrorPatternId[]
  hand?: boolean
}): GeoBuilt | null {
  if (!opts.figure) return fail('figure')
  if (opts.stages.some((s) => s.traps.length === 0)) return fail('a part has no slip')
  const givenPointTexts = opts.givenPoints.map(ptText)
  const givenNumTexts = opts.givenNums.map(formatQty)
  const eligible: { id: ErrorPatternId; stage: GeometryStageId; text: string }[] = []
  opts.stages.forEach((s, i) => {
    const later = opts.stages.slice(i + 1).map((x) => x.answerText)
    for (const t of s.traps) {
      if (!opts.hand && s.kind === 'point' && givenPointTexts.some((g) => sameAnswer(g, t.text))) continue
      if (!opts.hand && s.kind === 'number' && givenNumTexts.some((g) => sameSumAnswer(g, t.text))) continue
      if (s.kind !== 'choice' && later.some((a) => sameSumAnswer(a, t.text))) continue
      eligible.push({ id: t.id, stage: s.id, text: t.text })
    }
  })
  if (eligible.length === 0) return fail('no slip to promise')
  let picked = eligible[opts.rng.int(0, eligible.length - 1)]!
  if (opts.preferPromise?.length) {
    for (const id of opts.preferPromise) {
      const matches = eligible.filter((e) => e.id === id)
      if (matches.length > 0) {
        picked = matches[opts.rng.int(0, matches.length - 1)]!
        break
      }
    }
  }
  const known = new Set(COORDINATE_RULES.map((c) => c.id))
  for (const s of opts.stages) if (!known.has(s.ruleCard)) throw new Error(`${s.id}: unknown card ${s.ruleCard}`)
  const trapCards = opts.stages
    .flatMap((s) => s.traps.map((t) => GEO_RULE_FOR[t.id as keyof typeof GEO_RULE_FOR]))
    .filter((id): id is string => Boolean(id) && known.has(id!))
  const ruleCards = [...new Set([...opts.stages.map((s) => s.ruleCard), ...trapCards])]
  const answer: GeometryAnswer = {
    type: 'geometry',
    question: opts.question,
    prompt: opts.prompt,
    figure: opts.figure,
    stages: opts.stages,
    lengths: [],
    angles: [],
    expectedDisplay: opts.stages.map((s) => `${s.label}: ${stageDisplay(s)}`).join(' · '),
    reveal: opts.stages.flatMap((s) => s.reveal),
    ruleCards,
    trap: picked.id,
    trapStage: picked.stage,
    trapAnswer: picked.text,
  }
  for (const text of readTexts(answer)) {
    const issues = englishIssues(text)
    if (issues.length > 0) return fail(`english: ${issues[0]}`)
  }
  if (/\d/.test(opts.figure.ariaLabel)) return fail('aria has a digit')
  const figIssues = figureIssues7(opts.figure)
  if (figIssues.length > 0) return fail(`figure: ${figIssues[0]}`)
  for (const stage of opts.stages) {
    if (gradeGeoStage(answer, stage.id, stage.answerText).verdict !== 'correct') return fail(`${stage.id} answer fails grade`)
    for (const line of stage.reveal) if (answer.prompt.includes(line)) return fail('reveal in prompt')
    for (const trap of stage.traps) {
      const g = gradeGeoStage(answer, stage.id, trap.text)
      if (g.verdict !== 'mistake' || g.mistake !== trap.id) return fail(`${stage.id} trap ${trap.id} grades ${g.verdict}`)
    }
  }
  if (!opts.hand) {
    const leak = leakOf11(answer, COORDINATE_RULES, opts.givenNums)
    if (leak) return fail(`leak: ${leak}`)
    try {
      assertGeoAnswer(opts.title, answer)
    } catch (e) {
      return fail(`shared check: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return { answer, title: opts.title, instructions: INSTRUCTIONS, params: opts.params }
}

// =================================================================================================================
// cg.partition — dividing a segment in a given ratio, or finding the centroid of a triangle
// =================================================================================================================

export type PartitionVariant = 'partition' | 'centroid'
const PARTITION_VARIANTS: readonly PartitionVariant[] = ['partition', 'partition', 'centroid']

const RATIOS: readonly [number, number][] = [
  [1, 2], [2, 1], [1, 3], [3, 1], [1, 4], [4, 1],
  [2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3],
  [1, 5], [5, 1],
]

function partitionPoint(A: PtQ, B: PtQ, m: number, n: number): PtQ {
  const frac = fr(m, m + n)
  return {
    x: addQ(A.x, mulQ(frac, subQ(B.x, A.x))),
    y: addQ(A.y, mulQ(frac, subQ(B.y, A.y))),
  }
}

function partitionStage(A: PtQ, B: PtQ, m: number, n: number, givenPoints: readonly PtQ[]): Stage7 {
  const P = partitionPoint(A, B, m, n)
  const partRatio: PtQ = {
    x: addQ(A.x, mulQ(fr(m, n), subQ(B.x, A.x))),
    y: addQ(A.y, mulQ(fr(m, n), subQ(B.y, A.y))),
  }
  const wrongEnd = partitionPoint(A, B, n, m)
  const traps: PointTrapDraft[] = [
    {
      id: 'geo_partition_part_ratio',
      point: partRatio,
      witness: 'That uses the ratio m/n instead of m/(m + n) of the segment. Divide by the sum of the two parts to get the fraction of the whole segment.',
    },
    {
      id: 'geo_partition_wrong_end',
      point: wrongEnd,
      witness: 'That measures the fraction from B instead of from A. Start at A and move the first share of the ratio toward B.',
    },
  ]
  const total = m + n
  return pointStage12({
    id: 'a',
    label: 'Point P',
    hint: FRAC_POINT_HINT12,
    answer: P,
    nudge: 'Split the segment into m + n equal parts, then move m of those parts from A toward B.',
    card: COORDINATE_RULE_IDS.partition,
    reveal: [
      `Because AP : PB = ${m} : ${n}, point P is ${m}/${total} of the way from A${ptSay(A)} to B${ptSay(B)}.`,
      `The coordinates of P are (${qSay(A.x)} + (${m}/${total})(${qSay(subQ(B.x, A.x))}), ${qSay(A.y)} + (${m}/${total})(${qSay(subQ(B.y, A.y))})) = ${ptSay(P)}.`,
    ],
    traps,
    givenPoints,
  })
}

function centroidStage(A: PtQ, B: PtQ, C: PtQ, givenPoints: readonly PtQ[]): Stage7 {
  const sx = addQ(addQ(A.x, B.x), C.x)
  const sy = addQ(addQ(A.y, B.y), C.y)
  const G: PtQ = { x: divQ(sx, fr(3)), y: divQ(sy, fr(3)) }
  const divTwo: PtQ = { x: divQ(sx, fr(2)), y: divQ(sy, fr(2)) }
  const traps: PointTrapDraft[] = [
    {
      id: 'geo_centroid_div_two',
      point: divTwo,
      witness: 'That divides the coordinate sums by two as in the midpoint formula. The centroid averages all three vertices, so divide each sum by three.',
    },
  ]
  return pointStage12({
    id: 'a',
    label: 'Centroid',
    hint: FRAC_POINT_HINT12,
    answer: G,
    nudge: 'Add the x-coordinates of all three vertices and divide by three; do the same for the y-coordinates.',
    card: COORDINATE_RULE_IDS.centroid,
    reveal: [
      `Average the three vertices A${ptSay(A)}, B${ptSay(B)}, and C${ptSay(C)}: x = (${qSay(sx)})/3 = ${qSay(G.x)} and y = (${qSay(sy)})/3 = ${qSay(G.y)}.`,
      `The centroid is ${ptSay(G)}.`,
    ],
    traps,
    givenPoints,
  })
}

function buildPartitionSegment(rng: Rng): GeoBuilt | null {
  const [m, n] = rng.pick(RATIOS)
  const total = m + n
  const wantInt = rng.chance(0.5)
  let ax: number
  let ay: number
  let bx: number
  let by: number
  if (wantInt) {
    const steps = [-3, -2, -1, 1, 2, 3]
    const sx = rng.pick(steps)
    const sy = rng.pick(steps)
    const dx = sx * total
    const dy = sy * total
    if (Math.abs(dx) > 15 || Math.abs(dy) > 15) return fail('step too wide')
    const xMin = Math.max(-8, -8 - dx)
    const xMax = Math.min(8, 8 - dx)
    const yMin = Math.max(-8, -8 - dy)
    const yMax = Math.min(8, 8 - dy)
    if (xMin > xMax || yMin > yMax) return fail('no room for integer partition')
    ax = rng.int(xMin, xMax)
    ay = rng.int(yMin, yMax)
    bx = ax + dx
    by = ay + dy
  } else {
    ax = rng.int(-8, 8)
    ay = rng.int(-8, 8)
    bx = rng.int(-8, 8)
    by = rng.int(-8, 8)
    if (ax === bx || ay === by) return fail('axis-aligned segment')
    if (Math.hypot(bx - ax, by - ay) < 3.5) return fail('segment too short')
    if ((bx - ax) % total === 0 && (by - ay) % total === 0) return fail('not fractional')
  }
  const A = ptI(ax, ay)
  const B = ptI(bx, by)
  const P = partitionPoint(A, B, m, n)
  const givenPoints = [A, B]
  if (givenPoints.some((g) => samePt(g, P))) return fail('P equals endpoint')
  const stage = partitionStage(A, B, m, n, givenPoints)
  if (stage.traps.length < 2) return fail('missing partition trap')
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: { x: ax, y: ay }, label: 'A' },
      { id: 'B', p: { x: bx, y: by }, label: 'B' },
    ],
    segments: [{ from: 'A', to: 'B' }],
    images: [ptNum(P)],
    aria: 'Coordinate grid with segment AB and its endpoints A and B.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Segment AB has endpoints A${pairSay(ax, ay)} and B${pairSay(bx, by)}. Find the coordinates of point P on segment AB such that AP : PB = ${m} : ${n}.`
  return deliver11({
    question: 'coordPartition',
    title: 'Dividing a segment',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant: 'partition', m, n },
    rng,
    preferPromise: rng.chance(0.5) ? ['geo_partition_part_ratio'] : ['geo_partition_wrong_end'],
  })
}

function buildCentroid(rng: Rng): GeoBuilt | null {
  const bound = 7
  const ax = rng.int(-bound, bound)
  const ay = rng.int(-bound, bound)
  const bx = rng.int(-bound, bound)
  const by = rng.int(-bound, bound)
  let cx = rng.int(-bound, bound)
  let cy = rng.int(-bound, bound)
  if (rng.chance(0.5)) {
    // Snap C modulo 3 so the centroid has integer coordinates on half of seeds.
    const rx = (((-(ax + bx)) % 3) + 3) % 3
    const ry = (((-(ay + by)) % 3) + 3) % 3
    const xs = Array.from({ length: 2 * bound + 1 }, (_, i) => i - bound).filter((v) => ((v % 3) + 3) % 3 === rx)
    const ys = Array.from({ length: 2 * bound + 1 }, (_, i) => i - bound).filter((v) => ((v % 3) + 3) % 3 === ry)
    cx = rng.pick(xs)
    cy = rng.pick(ys)
  }
  const tri: [P2, P2, P2] = [{ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy }]
  const ab = Math.hypot(ax - bx, ay - by)
  const bc = Math.hypot(bx - cx, by - cy)
  const ca = Math.hypot(cx - ax, cy - ay)
  if (Math.min(ab, bc, ca) < 2.5) return fail('short triangle side')
  if (smallestAngle(tri[0], tri[1], tri[2]) < 22) return fail('thin triangle')
  const A = ptI(ax, ay)
  const B = ptI(bx, by)
  const C = ptI(cx, cy)
  const G: PtQ = { x: fr(ax + bx + cx, 3), y: fr(ay + by + cy, 3) }
  if (samePt(G, ptI(0, 0))) return fail('centroid at origin')
  const givenPoints = [A, B, C]
  if (givenPoints.some((g) => samePt(g, G))) return fail('centroid equals vertex')
  const stage = centroidStage(A, B, C, givenPoints)
  const figure = buildCoordFigure({
    triangle: tri,
    images: [ptNum(G)],
    aria: 'Coordinate grid with triangle ABC and its vertices A, B, and C.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Triangle ABC has vertices A${pairSay(ax, ay)}, B${pairSay(bx, by)}, and C${pairSay(cx, cy)}. Find the coordinates of the centroid of triangle ABC.`
  return deliver11({
    question: 'coordPartition',
    title: 'Centroid of a triangle',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant: 'centroid' },
    rng,
    preferPromise: ['geo_centroid_div_two'],
  })
}

export function drawPartition(seed: number): GeoBuilt {
  const variant = modeOf(seed, 1111, PARTITION_VARIANTS)
  return generate11(seed, 1112, (rng) => (variant === 'partition' ? buildPartitionSegment(rng) : buildCentroid(rng)))
}

export function handPartition(opts: { a: [number, number]; b: [number, number]; m: number; n: number }): GeoBuilt {
  const A = ptI(opts.a[0], opts.a[1])
  const B = ptI(opts.b[0], opts.b[1])
  const P = partitionPoint(A, B, opts.m, opts.n)
  const stage = partitionStage(A, B, opts.m, opts.n, [A, B])
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: { x: opts.a[0], y: opts.a[1] }, label: 'A' },
      { id: 'B', p: { x: opts.b[0], y: opts.b[1] }, label: 'B' },
    ],
    segments: [{ from: 'A', to: 'B' }],
    images: [ptNum(P)],
    aria: 'Coordinate grid with segment AB and its endpoints A and B.',
    allowLarge: true,
  })
  const prompt = `Segment AB has endpoints A${pairSay(opts.a[0], opts.a[1])} and B${pairSay(opts.b[0], opts.b[1])}. Find the coordinates of point P on segment AB such that AP : PB = ${opts.m} : ${opts.n}.`
  const built = deliver11({
    question: 'coordPartition',
    title: 'Dividing a segment',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [A, B],
    givenNums: [],
    params: { variant: 'hand-partition' },
    rng: makeRng(1113),
    preferPromise: ['geo_partition_part_ratio'],
    hand: true,
  })
  if (!built) throw new Error(`handPartition failed: ${lastWhy}`)
  return built
}

export function handCentroid(opts: { a: [number, number]; b: [number, number]; c: [number, number] }): GeoBuilt {
  const A = ptI(opts.a[0], opts.a[1])
  const B = ptI(opts.b[0], opts.b[1])
  const C = ptI(opts.c[0], opts.c[1])
  const G: PtQ = { x: fr(opts.a[0] + opts.b[0] + opts.c[0], 3), y: fr(opts.a[1] + opts.b[1] + opts.c[1], 3) }
  const stage = centroidStage(A, B, C, [A, B, C])
  const figure = buildCoordFigure({
    triangle: [
      { x: opts.a[0], y: opts.a[1] },
      { x: opts.b[0], y: opts.b[1] },
      { x: opts.c[0], y: opts.c[1] },
    ],
    images: [ptNum(G)],
    aria: 'Coordinate grid with triangle ABC and its vertices A, B, and C.',
    allowLarge: true,
  })
  const prompt = `Triangle ABC has vertices A${pairSay(opts.a[0], opts.a[1])}, B${pairSay(opts.b[0], opts.b[1])}, and C${pairSay(opts.c[0], opts.c[1])}. Find the coordinates of the centroid of triangle ABC.`
  const built = deliver11({
    question: 'coordPartition',
    title: 'Centroid of a triangle',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [A, B, C],
    givenNums: [],
    params: { variant: 'hand-centroid' },
    rng: makeRng(1114),
    preferPromise: ['geo_centroid_div_two'],
    hand: true,
  })
  if (!built) throw new Error(`handCentroid failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// cg.vector — component form, magnitude, vector sum, scalar multiple, and parallel / perpendicular / neither
// =================================================================================================================

export type VectorVariant = 'fromPoints' | 'magnitude' | 'sum' | 'scalar' | 'relation'
const VECTOR_VARIANTS: readonly VectorVariant[] = ['fromPoints', 'magnitude', 'sum', 'scalar', 'relation']

const PYTH_PAIRS: readonly [number, number][] = [
  [3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5],
]

function magTraps(dx: number, dy: number): NumTrapDraft[] {
  const sqSum = dx * dx + dy * dy
  const absSum = Math.abs(dx) + Math.abs(dy)
  const out: NumTrapDraft[] = [
    {
      id: 'geo_magnitude_no_root',
      value: fr(sqSum),
      witness: 'That is the sum of the squared components without taking the square root. Take the square root to get the magnitude.',
    },
    {
      id: 'geo_magnitude_added',
      value: fr(absSum),
      witness: 'That adds the components instead of squaring each component, adding, and taking the square root.',
    },
  ]
  if (dx + dy > 0 && dx + dy !== absSum) {
    out.push({
      id: 'geo_magnitude_added',
      value: fr(dx + dy),
      witness: 'That adds the components directly instead of squaring each component, adding, and taking the square root.',
    })
  }
  return out
}

function vectorFromPointsStages(ax: number, ay: number, bx: number, by: number, givenNums: readonly GeoQty[]): Stage7[] {
  const dx = bx - ax
  const dy = by - ay
  const sqSum = dx * dx + dy * dy
  const mag = sqrtQ(sqSum)
  const stageA = numStage12({
    id: 'a',
    label: 'Component a',
    hint: NUM_HINT12,
    answer: fr(dx),
    nudge: 'Subtract the x-coordinate of the starting point A from the x-coordinate of the ending point B.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Subtract the x-coordinates in order from A to B: a = ${numSay(bx)} − (${numSay(ax)}) = ${numSay(dx)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(-dx),
        witness: 'That subtracts in the reverse order, from B to A instead of from A to B. Subtract the starting coordinate from the ending coordinate.',
      },
    ],
    givenNums,
  })
  const stageB = numStage12({
    id: 'b',
    label: 'Component b',
    hint: NUM_HINT12,
    answer: fr(dy),
    nudge: 'Subtract the y-coordinate of the starting point A from the y-coordinate of the ending point B.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Subtract the y-coordinates in order from A to B: b = ${numSay(by)} − (${numSay(ay)}) = ${numSay(dy)}, giving ${vecSay(dx, dy)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(-dy),
        witness: 'That subtracts in the reverse order, from B to A instead of from A to B. Subtract the starting coordinate from the ending coordinate.',
      },
    ],
    givenNums,
  })
  const stageC = numStage12({
    id: 'c',
    label: 'Magnitude',
    hint: EXACT_HINT11,
    answer: mag,
    nudge: 'Square both components of the vector, add the squares, and take the square root.',
    card: COORDINATE_RULE_IDS.vectorMag,
    reveal: [`The magnitude is √(${parSay(dx)}² + ${parSay(dy)}²) = √${sqSum}${qSay(mag) === `√${sqSum}` ? '' : ` = ${qSay(mag)}`}.`],
    traps: magTraps(dx, dy),
    givenNums,
  })
  return [stageA, stageB, stageC]
}

function buildVectorFromPoints(rng: Rng): GeoBuilt | null {
  let dx: number
  let dy: number
  if (rng.chance(0.35)) {
    const [p, q] = rng.pick(PYTH_PAIRS.slice(0, 4))
    dx = rng.chance(0.5) ? p : -p
    dy = rng.chance(0.5) ? q : -q
  } else {
    dx = rng.pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7])
    dy = rng.pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7])
  }
  if (Math.hypot(dx, dy) < 2.5) return fail('vector too short')
  const xMin = Math.max(-7, -7 - dx)
  const xMax = Math.min(7, 7 - dx)
  const yMin = Math.max(-7, -7 - dy)
  const yMax = Math.min(7, 7 - dy)
  if (xMin > xMax || yMin > yMax) return fail('no room for vector')
  const ax = rng.int(xMin, xMax)
  const ay = rng.int(yMin, yMax)
  const bx = ax + dx
  const by = ay + dy
  const givenNums = [fr(ax), fr(ay), fr(bx), fr(by)]
  const stages = vectorFromPointsStages(ax, ay, bx, by, givenNums)
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: { x: ax, y: ay }, label: 'A' },
      { id: 'B', p: { x: bx, y: by }, label: 'B' },
    ],
    segments: [{ from: 'A', to: 'B' }],
    aria: 'Coordinate grid with points A and B and segment AB.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Vector AB starts at A${pairSay(ax, ay)} and ends at B${pairSay(bx, by)}. Find its component form ⟨a, b⟩ and its magnitude.`
  return deliver11({
    question: 'coordVector',
    title: 'Vector components and magnitude',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(ax, ay), ptI(bx, by)],
    givenNums,
    params: { variant: 'fromPoints' },
    rng,
    preferPromise: rng.pick([['geo_vector_reversed'], ['geo_magnitude_no_root'], ['geo_magnitude_added']]),
  })
}

function buildVectorMagnitude(rng: Rng): GeoBuilt | null {
  let a: number
  let b: number
  if (rng.chance(0.3)) {
    const [p, q] = rng.pick(PYTH_PAIRS.slice(0, 4))
    a = rng.chance(0.5) ? p : -p
    b = rng.chance(0.5) ? q : -q
  } else {
    a = rng.pick([-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8])
    b = rng.pick([-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8])
  }
  if (Math.hypot(a, b) < 2) return fail('short vector')
  const sqSum = a * a + b * b
  const mag = sqrtQ(sqSum)
  const givenNums = [fr(a), fr(b)]
  const stage = numStage12({
    id: 'a',
    label: 'Magnitude',
    hint: EXACT_HINT11,
    answer: mag,
    nudge: 'Square each component, add the squares, and take the square root in simplest radical form.',
    card: COORDINATE_RULE_IDS.vectorMag,
    reveal: [`The magnitude of ${vecSay(a, b)} is √((${numSay(a)})² + (${numSay(b)})²) = √${sqSum}${qSay(mag) === `√${sqSum}` ? '' : ` = ${qSay(mag)}`}.`],
    traps: magTraps(a, b),
    givenNums,
  })
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'V', p: { x: a, y: b }, label: 'V' },
    ],
    segments: [{ from: 'O', to: 'V' }],
    aria: 'Coordinate grid with vector v drawn from the origin O to point V.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Vector v has component form ${vecSay(a, b)}. Find the magnitude of v.`
  return deliver11({
    question: 'coordVector',
    title: 'Magnitude of a vector',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [ptI(0, 0), ptI(a, b)],
    givenNums,
    params: { variant: 'magnitude' },
    rng,
    preferPromise: rng.chance(0.5) ? ['geo_magnitude_no_root'] : ['geo_magnitude_added'],
  })
}

function vectorSumStages(a1: number, b1: number, a2: number, b2: number, givenNums: readonly GeoQty[]): Stage7[] {
  const sx = a1 + a2
  const sy = b1 + b2
  const stageA = numStage12({
    id: 'a',
    label: 'Component a',
    hint: NUM_HINT12,
    answer: fr(sx),
    nudge: 'Add the first components of the two vectors.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Add the first components: a = ${numSay(a1)} + (${numSay(a2)}) = ${numSay(sx)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(a1 - a2),
        witness: 'That subtracts the second vector’s component instead of adding it, reversing the second vector.',
      },
      {
        id: 'geo_vector_reversed',
        value: fr(-sx),
        witness: 'That gives the opposite sign for the first component, reversing the sum.',
      },
    ],
    givenNums,
  })
  const stageB = numStage12({
    id: 'b',
    label: 'Component b',
    hint: NUM_HINT12,
    answer: fr(sy),
    nudge: 'Add the second components of the two vectors.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Add the second components: b = ${numSay(b1)} + (${numSay(b2)}) = ${numSay(sy)}, giving ${vecSay(sx, sy)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(b1 - b2),
        witness: 'That subtracts the second vector’s component instead of adding it, reversing the second vector.',
      },
      {
        id: 'geo_vector_reversed',
        value: fr(-sy),
        witness: 'That gives the opposite sign for the second component, reversing the sum.',
      },
    ],
    givenNums,
  })
  return [stageA, stageB]
}

function buildVectorSum(rng: Rng): GeoBuilt | null {
  const vals = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]
  const a1 = rng.pick(vals)
  const b1 = rng.pick(vals)
  const a2 = rng.pick(vals)
  const b2 = rng.pick(vals)
  const sx = a1 + a2
  const sy = b1 + b2
  if (sx === 0 || sy === 0 || Math.abs(sx) > 9 || Math.abs(sy) > 9) return fail('sum out of bounds')
  if (a1 * b2 === a2 * b1) return fail('collinear u and v')
  if (Math.hypot(a1, b1) < 2 || Math.hypot(a2, b2) < 2 || Math.hypot(a1 - a2, b1 - b2) < 2) return fail('points too close')
  const givenNums = [fr(a1), fr(b1), fr(a2), fr(b2)]
  const stages = vectorSumStages(a1, b1, a2, b2, givenNums)
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
      { id: 'V', p: { x: a2, y: b2 }, label: 'V' },
    ],
    segments: [
      { from: 'O', to: 'U' },
      { from: 'O', to: 'V' },
    ],
    images: [{ x: sx, y: sy }],
    aria: 'Coordinate grid with vectors u and v drawn from the origin O to points U and V.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Vectors u = ${vecSay(a1, b1)} and v = ${vecSay(a2, b2)} are shown from the origin. Find the component form ⟨a, b⟩ of u + v.`
  return deliver11({
    question: 'coordVector',
    title: 'Sum of two vectors',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(0, 0), ptI(a1, b1), ptI(a2, b2)],
    givenNums,
    params: { variant: 'sum' },
    rng,
    preferPromise: ['geo_vector_reversed'],
  })
}

function vectorScalarStages(k: number, a1: number, b1: number, givenNums: readonly GeoQty[]): Stage7[] {
  const rx = k * a1
  const ry = k * b1
  const stageA = numStage12({
    id: 'a',
    label: 'Component a',
    hint: NUM_HINT12,
    answer: fr(rx),
    nudge: 'Multiply the first component of the vector by the scalar.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Multiply the first component by ${numSay(k)}: a = ${numSay(k)} · (${numSay(a1)}) = ${numSay(rx)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(-rx),
        witness: 'That reverses the sign of the first component. Keep the sign of the product when scaling a vector.',
      },
    ],
    givenNums,
  })
  const stageB = numStage12({
    id: 'b',
    label: 'Component b',
    hint: NUM_HINT12,
    answer: fr(ry),
    nudge: 'Multiply the second component of the vector by the scalar.',
    card: COORDINATE_RULE_IDS.vectorForm,
    reveal: [`Multiply the second component by ${numSay(k)}: b = ${numSay(k)} · (${numSay(b1)}) = ${numSay(ry)}, giving ${vecSay(rx, ry)}.`],
    traps: [
      {
        id: 'geo_vector_reversed',
        value: fr(-ry),
        witness: 'That reverses the sign of the second component. Keep the sign of the product when scaling a vector.',
      },
    ],
    givenNums,
  })
  return [stageA, stageB]
}

function buildVectorScalar(rng: Rng): GeoBuilt | null {
  const k = rng.pick([-4, -3, -2, 2, 3, 4])
  const a1 = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4])
  const b1 = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4])
  const rx = k * a1
  const ry = k * b1
  if (Math.abs(rx) > 9 || Math.abs(ry) > 9) return fail('scaled out of bounds')
  if (Math.hypot(a1, b1) < 2) return fail('vector too short')
  const givenNums = [fr(k), fr(a1), fr(b1)]
  const stages = vectorScalarStages(k, a1, b1, givenNums)
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
    ],
    segments: [{ from: 'O', to: 'U' }],
    images: [{ x: rx, y: ry }],
    aria: 'Coordinate grid with vector u drawn from the origin O to point U.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Vector u = ${vecSay(a1, b1)} is shown from the origin. Find the component form ⟨a, b⟩ of ${numSay(k)}·u.`
  return deliver11({
    question: 'coordVector',
    title: 'Scalar multiple of a vector',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(0, 0), ptI(a1, b1)],
    givenNums,
    params: { variant: 'scalar', k },
    rng,
    preferPromise: ['geo_vector_reversed'],
  })
}

export type VecRel = 'par' | 'perp' | 'neither'
const VEC_RELS: readonly VecRel[] = ['par', 'perp', 'neither']

function vectorRelationStage(a1: number, b1: number, a2: number, b2: number, seed: number): { rel: VecRel; stage: Stage7 } {
  const cross = a1 * b2 - b1 * a2
  const dot = a1 * a2 + b1 * b2
  const rel: VecRel = cross === 0 ? 'par' : dot === 0 ? 'perp' : 'neither'
  const posRecip = a1 * a2 === b1 * b2 && dot !== 0
  const choices: ChoiceDraft5[] = [
    {
      id: 'par',
      text: 'Parallel',
      ...(rel !== 'par'
        ? {
            trap: 'geo_lines_relation_swapped' as const,
            witness: 'These vectors are not scalar multiples of each other, so they do not share the same slope.',
          }
        : {}),
    },
    {
      id: 'perp',
      text: 'Perpendicular',
      ...(rel === 'neither' && posRecip
        ? {
            trap: 'geo_vector_perp_sign' as const,
            witness: 'Those slopes are positive reciprocals rather than negative reciprocals, so the dot product is not zero.',
          }
        : rel !== 'perp'
          ? {
              trap: 'geo_lines_relation_swapped' as const,
              witness: 'Two nonzero vectors meet at a right angle only when their dot product is zero (slopes are negative reciprocals).',
            }
          : {}),
    },
    {
      id: 'neither',
      text: 'Neither',
      ...(rel === 'perp'
        ? {
            trap: 'geo_vector_perp_sign' as const,
            witness: 'Check the signs: the slopes are negative reciprocals and the dot product is zero, so these vectors meet at a right angle.',
          }
        : {}),
    },
  ]
  const reveal =
    rel === 'par'
      ? `The ratios of matching components are equal (${parSay(a1)}·${parSay(b2)} − ${parSay(b1)}·${parSay(a2)} = 0), so u and v are scalar multiples and are parallel.`
      : rel === 'perp'
        ? `The dot product is (${numSay(a1)})(${numSay(a2)}) + (${numSay(b1)})(${numSay(b2)}) = 0, so the slopes are negative reciprocals and u and v are perpendicular.`
        : `The components are not proportional and the dot product is (${numSay(a1)})(${numSay(a2)}) + (${numSay(b1)})(${numSay(b2)}) = ${numSay(dot)}, which is not zero, so u and v are neither.`
  const stage = choiceStage({
    id: 'a',
    label: 'Relationship',
    hint: PICK_HINT11,
    choices,
    answerId: rel,
    nudge: 'Check whether one vector is a scalar multiple of the other, or whether their dot product is zero (slopes are negative reciprocals).',
    ruleCard: COORDINATE_RULE_IDS.vectorRel,
    reveal: [reveal],
    seed,
    salt: 1125,
    keepOrder: true,
  })
  return { rel, stage }
}

function relationFigure(a1: number, b1: number, a2: number, b2: number, allowLarge = false): GeoFigureSpec | null {
  const sameLine = a1 * b2 === b1 * a2 && a1 * a2 + b1 * b2 > 0
  if (!sameLine) {
    return buildCoordPolyFigure({
      points: [
        { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
        { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
        { id: 'V', p: { x: a2, y: b2 }, label: 'V' },
      ],
      segments: [
        { from: 'O', to: 'U' },
        { from: 'O', to: 'V' },
      ],
      aria: 'Coordinate grid with vectors u and v drawn from the origin O.',
      allowLarge,
    })
  }
  // Same-direction parallel vectors: offset v to start at a point P off line OU so both segments are clearly visible.
  const shifts: readonly [number, number][] = [
    [-2, 0], [2, 0], [0, -2], [0, 2], [-3, 0], [3, 0], [0, -3], [0, 3], [-2, 2], [2, -2],
  ]
  for (const [px, py] of shifts) {
    const qx = px + a2
    const qy = py + b2
    if (!allowLarge && (Math.abs(qx) > 9 || Math.abs(qy) > 9)) continue
    if (px * b1 === py * a1) continue
    const fig = buildCoordPolyFigure({
      points: [
        { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
        { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
        { id: 'P', p: { x: px, y: py }, label: 'P' },
        { id: 'Q', p: { x: qx, y: qy }, label: 'Q' },
      ],
      segments: [
        { from: 'O', to: 'U' },
        { from: 'P', to: 'Q' },
      ],
      aria: 'Coordinate grid with vectors u and v drawn as segments OU and PQ.',
      allowLarge,
    })
    if (fig) return fig
  }
  return null
}

function buildVectorRelation(rng: Rng, seed: number): GeoBuilt | null {
  const target = modeOf(seed, 1127, VEC_RELS)
  const prims: readonly [number, number][] = [
    [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2],
    [1, 4], [4, 1], [3, 4], [4, 3], [2, 5], [5, 2],
  ]
  const [bp, bq] = rng.pick(prims)
  const p = rng.chance(0.5) ? bp : -bp
  const q = rng.chance(0.5) ? bq : -bq
  const s1 = rng.pick([-2, -1, 1, 2])
  const a1 = s1 * p
  const b1 = s1 * q
  let a2: number
  let b2: number
  if (target === 'par') {
    const s2 = rng.pick([-3, -2, -1, 1, 2, 3].filter((s) => s !== s1))
    a2 = s2 * p
    b2 = s2 * q
  } else if (target === 'perp') {
    const s2 = rng.pick([-2, -1, 1, 2])
    a2 = -s2 * q
    b2 = s2 * p
  } else {
    // Positive reciprocal slopes (swapped components with same sign product) so the reciprocal-without-minus trap fires.
    const s2 = rng.pick([-2, -1, 1, 2])
    a2 = s2 * q
    b2 = s2 * p
  }
  if (Math.max(Math.abs(a1), Math.abs(b1), Math.abs(a2), Math.abs(b2)) > 8) return fail('component > 8')
  if (Math.hypot(a1, b1) < 2 || Math.hypot(a2, b2) < 2) return fail('short vector')
  if (Math.hypot(a1 - a2, b1 - b2) < 2) return fail('tips too close')
  const { rel, stage } = vectorRelationStage(a1, b1, a2, b2, seed)
  if (rel !== target) return fail('relation mismatch')
  const figure = relationFigure(a1, b1, a2, b2)
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Vectors u = ${vecSay(a1, b1)} and v = ${vecSay(a2, b2)} are shown on the coordinate plane. Are u and v parallel, perpendicular, or neither?`
  return deliver11({
    question: 'coordVector',
    title: 'Parallel or perpendicular vectors',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [],
    givenNums: [],
    params: { variant: 'relation', rel },
    rng,
    preferPromise: target === 'par' ? ['geo_lines_relation_swapped'] : ['geo_vector_perp_sign'],
  })
}

export function drawVector(seed: number): GeoBuilt {
  const variant = modeOf(seed, 1121, VECTOR_VARIANTS)
  return generate11(seed, 1122, (rng) => {
    if (variant === 'fromPoints') return buildVectorFromPoints(rng)
    if (variant === 'magnitude') return buildVectorMagnitude(rng)
    if (variant === 'sum') return buildVectorSum(rng)
    if (variant === 'scalar') return buildVectorScalar(rng)
    return buildVectorRelation(rng, seed)
  })
}

export function handVectorFromPoints(opts: { a: [number, number]; b: [number, number] }): GeoBuilt {
  const [ax, ay] = opts.a
  const [bx, by] = opts.b
  const stages = vectorFromPointsStages(ax, ay, bx, by, [])
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: { x: ax, y: ay }, label: 'A' },
      { id: 'B', p: { x: bx, y: by }, label: 'B' },
    ],
    segments: [{ from: 'A', to: 'B' }],
    aria: 'Coordinate grid with points A and B and segment AB.',
    allowLarge: true,
  })
  const prompt = `Vector AB starts at A${pairSay(ax, ay)} and ends at B${pairSay(bx, by)}. Find its component form ⟨a, b⟩ and its magnitude.`
  const built = deliver11({
    question: 'coordVector',
    title: 'Vector components and magnitude',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(ax, ay), ptI(bx, by)],
    givenNums: [],
    params: { variant: 'hand-fromPoints' },
    rng: makeRng(1123),
    preferPromise: ['geo_vector_reversed'],
    hand: true,
  })
  if (!built) throw new Error(`handVectorFromPoints failed: ${lastWhy}`)
  return built
}

export function handVectorMagnitude(opts: { v: [number, number] }): GeoBuilt {
  const [a, b] = opts.v
  const sqSum = a * a + b * b
  const mag = sqrtQ(sqSum)
  const stage = numStage12({
    id: 'a',
    label: 'Magnitude',
    hint: EXACT_HINT11,
    answer: mag,
    nudge: 'Square each component, add the squares, and take the square root in simplest radical form.',
    card: COORDINATE_RULE_IDS.vectorMag,
    reveal: [`The magnitude of ${vecSay(a, b)} is √((${numSay(a)})² + (${numSay(b)})²) = √${sqSum}${qSay(mag) === `√${sqSum}` ? '' : ` = ${qSay(mag)}`}.`],
    traps: magTraps(a, b),
    givenNums: [],
  })
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'V', p: { x: a, y: b }, label: 'V' },
    ],
    segments: [{ from: 'O', to: 'V' }],
    aria: 'Coordinate grid with vector v drawn from the origin O to point V.',
    allowLarge: true,
  })
  const prompt = `Vector v has component form ${vecSay(a, b)}. Find the magnitude of v.`
  const built = deliver11({
    question: 'coordVector',
    title: 'Magnitude of a vector',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [ptI(0, 0), ptI(a, b)],
    givenNums: [],
    params: { variant: 'hand-magnitude' },
    rng: makeRng(1124),
    preferPromise: ['geo_magnitude_no_root'],
    hand: true,
  })
  if (!built) throw new Error(`handVectorMagnitude failed: ${lastWhy}`)
  return built
}

export function handVectorSum(opts: { u: [number, number]; v: [number, number] }): GeoBuilt {
  const [a1, b1] = opts.u
  const [a2, b2] = opts.v
  const stages = vectorSumStages(a1, b1, a2, b2, [])
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
      { id: 'V', p: { x: a2, y: b2 }, label: 'V' },
    ],
    segments: [
      { from: 'O', to: 'U' },
      { from: 'O', to: 'V' },
    ],
    images: [{ x: a1 + a2, y: b1 + b2 }],
    aria: 'Coordinate grid with vectors u and v drawn from the origin O to points U and V.',
    allowLarge: true,
  })
  const prompt = `Vectors u = ${vecSay(a1, b1)} and v = ${vecSay(a2, b2)} are shown from the origin. Find the component form ⟨a, b⟩ of u + v.`
  const built = deliver11({
    question: 'coordVector',
    title: 'Sum of two vectors',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(0, 0), ptI(a1, b1), ptI(a2, b2)],
    givenNums: [],
    params: { variant: 'hand-sum' },
    rng: makeRng(1126),
    preferPromise: ['geo_vector_reversed'],
    hand: true,
  })
  if (!built) throw new Error(`handVectorSum failed: ${lastWhy}`)
  return built
}

export function handVectorScalar(opts: { k: number; u: [number, number] }): GeoBuilt {
  const [a1, b1] = opts.u
  const stages = vectorScalarStages(opts.k, a1, b1, [])
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'U', p: { x: a1, y: b1 }, label: 'U' },
    ],
    segments: [{ from: 'O', to: 'U' }],
    images: [{ x: opts.k * a1, y: opts.k * b1 }],
    aria: 'Coordinate grid with vector u drawn from the origin O to point U.',
    allowLarge: true,
  })
  const prompt = `Vector u = ${vecSay(a1, b1)} is shown from the origin. Find the component form ⟨a, b⟩ of ${numSay(opts.k)}·u.`
  const built = deliver11({
    question: 'coordVector',
    title: 'Scalar multiple of a vector',
    prompt,
    figure,
    stages,
    givenPoints: [ptI(0, 0), ptI(a1, b1)],
    givenNums: [],
    params: { variant: 'hand-scalar' },
    rng: makeRng(1128),
    preferPromise: ['geo_vector_reversed'],
    hand: true,
  })
  if (!built) throw new Error(`handVectorScalar failed: ${lastWhy}`)
  return built
}

export function handVectorRelation(opts: { u: [number, number]; v: [number, number] }): GeoBuilt {
  const [a1, b1] = opts.u
  const [a2, b2] = opts.v
  const { rel, stage } = vectorRelationStage(a1, b1, a2, b2, 1129)
  const figure = relationFigure(a1, b1, a2, b2, true)
  const prompt = `Vectors u = ${vecSay(a1, b1)} and v = ${vecSay(a2, b2)} are shown on the coordinate plane. Are u and v parallel, perpendicular, or neither?`
  const built = deliver11({
    question: 'coordVector',
    title: 'Parallel or perpendicular vectors',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [],
    givenNums: [],
    params: { variant: 'hand-relation', rel },
    rng: makeRng(1129),
    preferPromise: rel === 'par' ? ['geo_lines_relation_swapped'] : ['geo_vector_perp_sign'],
    hand: true,
  })
  if (!built) throw new Error(`handVectorRelation failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// cg.figure — perimeter and area of a triangle or quadrilateral on the coordinate plane
// =================================================================================================================

export type FigureShape = 'triangle' | 'parallelogram' | 'trapezoid' | 'rectangle'
const FIGURE_SHAPES: readonly FigureShape[] = ['triangle', 'parallelogram', 'trapezoid', 'rectangle']

function segLenQ(p: P2, q: P2): GeoQty {
  const dx = q.x - p.x
  const dy = q.y - p.y
  return sqrtQ(dx * dx + dy * dy)
}

function perimStage(
  sides: readonly [P2, P2][],
  sideNames: readonly string[],
  area: GeoQty,
  givenNums: readonly GeoQty[],
): Stage7 {
  const lengths = sides.map(([p, q]) => segLenQ(p, q))
  const noRootTotal = sides.reduce((acc, [p, q]) => {
    const dx = Math.abs(q.x - p.x)
    const dy = Math.abs(q.y - p.y)
    return acc + (dx === 0 || dy === 0 ? dx + dy : dx * dx + dy * dy)
  }, 0)
  const manhattan = sides.reduce((acc, [p, q]) => acc + Math.abs(q.x - p.x) + Math.abs(q.y - p.y), 0)
  const traps: TrapDraft7[] = [
    {
      id: 'geo_distance_no_root',
      stage: 'a',
      value: int(noRootTotal),
      witness: 'That leaves off the square roots on the slanted sides. Take the square root of each sum of squares before adding the side lengths.',
    },
    {
      id: 'geo_distance_not_squared',
      stage: 'a',
      value: int(manhattan),
      witness: 'That adds horizontal and vertical steps instead of finding the straight-line side lengths with the distance formula.',
    },
    {
      id: 'geo_area_for_perimeter',
      stage: 'a',
      value: area,
      witness: 'That is the area of the figure. The perimeter is the sum of the lengths of all sides.',
    },
  ]
  const sideDesc = sideNames.map((name, i) => `${name} = ${qSay(lengths[i]!)}`).join(', ')
  const rawStage = exactStage7({
    id: 'a',
    label: 'Perimeter',
    hint: PERIM_HINT11,
    answer: lengths,
    nudge: 'Find each side length with the distance formula (or count grid units on a horizontal or vertical side), simplify each radical, and add them together.',
    ruleCard: COORDINATE_RULE_IDS.planePerim,
    reveal: [`The side lengths are ${sideDesc}, so the perimeter is ${sumSay(lengths)}.`],
    traps,
    givens: givenNums,
  })
  return rawStage.sum ? rawStage : { ...rawStage, sum: true }
}

function buildTriangleFigure(rng: Rng): GeoBuilt | null {
  const horiz = rng.chance(0.5)
  const base = rng.int(3, 9)
  const height = rng.int(3, 8)
  const x0 = rng.int(-7, horiz ? 7 - base : 7 - height)
  const y0 = rng.int(-7, horiz ? 7 - height : 7 - base)
  const apex = horiz ? rng.int(x0 - 2, x0 + base + 2) : rng.int(y0 - 2, y0 + base + 2)
  const A: P2 = { x: x0, y: y0 }
  const B: P2 = horiz ? { x: x0 + base, y: y0 } : { x: x0, y: y0 + base }
  const C: P2 = horiz ? { x: apex, y: y0 + height } : { x: x0 + height, y: apex }
  if (Math.max(Math.abs(C.x), Math.abs(C.y), Math.abs(B.x), Math.abs(B.y)) > 8) return fail('triangle out of bounds')
  if (smallestAngle(A, B, C) < 22) return fail('thin triangle')
  // Ensure at least one slanted side so perimeter distance slips differ cleanly.
  const sides: [P2, P2][] = [[A, B], [B, C], [C, A]]
  if (sides.every(([p, q]) => p.x === q.x || p.y === q.y)) return fail('no slanted side')
  const area = fr(base * height, 2)
  const givenNums = [A, B, C].flatMap((p) => [fr(p.x), fr(p.y)])
  const lengths = sides.map(([p, q]) => segLenQ(p, q))
  const stPerim = perimStage(sides, ['AB', 'BC', 'CA'], area, givenNums)
  const stArea = exactStage7({
    id: 'b',
    label: 'Area',
    hint: AREA_HINT11,
    answer: area,
    nudge: 'Use the side on the grid line as the base and the perpendicular grid distance to the third vertex as the height, then take half of base times height.',
    ruleCard: COORDINATE_RULE_IDS.planeArea,
    reveal: [`Side AB has base ${base} along a grid line and perpendicular height ${height} to C, so the area is (1/2)(${base})(${height}) = ${qSay(area)}.`],
    traps: [
      {
        id: 'geo_area_not_halved',
        stage: 'b',
        value: fr(base * height),
        witness: 'That multiplies base times height without taking half. A triangle’s area is half of base times height.',
      },
      {
        id: 'geo_perimeter_for_area',
        stage: 'b',
        value: lengths,
        witness: 'That is the perimeter, not the area. Use half of base times height for the area of a triangle.',
      },
    ],
    givens: givenNums,
  })
  const areaStage = stArea.traps.some((t) => /\s[-+]\s/.test(t.text)) ? { ...stArea, sum: true } : stArea
  const figure = buildCoordFigure({
    triangle: [A, B, C],
    images: [],
    aria: 'Coordinate grid with triangle ABC and its vertices A, B, and C.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Triangle ABC has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, and C${pairSay(C.x, C.y)}. Find the perimeter and area of triangle ABC.`
  return deliver11({
    question: 'coordFigure',
    title: 'Perimeter and area of a triangle',
    prompt,
    figure,
    stages: [stPerim, areaStage],
    givenPoints: [ptI(A.x, A.y), ptI(B.x, B.y), ptI(C.x, C.y)],
    givenNums,
    params: { shape: 'triangle' },
    rng,
    preferPromise: rng.chance(0.55) ? ['geo_area_not_halved'] : ['geo_distance_no_root', 'geo_distance_not_squared'],
  })
}

function buildParallelogramFigure(rng: Rng): GeoBuilt | null {
  const horiz = rng.chance(0.5)
  const base = rng.int(3, 8)
  const height = rng.int(3, 6)
  const shift = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4])
  const x0 = rng.int(-6, 4)
  const y0 = rng.int(-6, 4)
  const A: P2 = { x: x0, y: y0 }
  const B: P2 = horiz ? { x: x0 + base, y: y0 } : { x: x0, y: y0 + base }
  const C: P2 = horiz ? { x: x0 + base + shift, y: y0 + height } : { x: x0 + height, y: y0 + base + shift }
  const D: P2 = horiz ? { x: x0 + shift, y: y0 + height } : { x: x0 + height, y: y0 + shift }
  const pts = [A, B, C, D]
  if (pts.some((p) => Math.abs(p.x) > 8 || Math.abs(p.y) > 8)) return fail('pgram out of bounds')
  const angle = Math.atan2(height, Math.abs(shift)) * (180 / Math.PI)
  if (angle < 28) return fail('pgram too flat')
  const sides: [P2, P2][] = [[A, B], [B, C], [C, D], [D, A]]
  const lengths = sides.map(([p, q]) => segLenQ(p, q))
  const area = fr(base * height)
  const slant = segLenQ(A, D)
  const givenNums = pts.flatMap((p) => [fr(p.x), fr(p.y)])
  const stPerim = perimStage(sides, ['AB', 'BC', 'CD', 'DA'], area, givenNums)
  const stArea = exactStage7({
    id: 'b',
    label: 'Area',
    hint: AREA_HINT11,
    answer: area,
    nudge: 'Use the side on the grid line as the base and the perpendicular grid distance to the opposite side as the height.',
    ruleCard: COORDINATE_RULE_IDS.planeArea,
    reveal: [`Opposite sides are parallel with base ${base} on a grid line and perpendicular height ${height}, so the area is (${base})(${height}) = ${qSay(area)}.`],
    traps: [
      {
        id: 'geo_half_applied',
        stage: 'b',
        value: fr(base * height, 2),
        witness: 'That takes half of base times height as if the figure were a triangle. A parallelogram’s area is the whole product, base times height.',
      },
      {
        id: 'geo_slant_as_height',
        stage: 'b',
        value: rad(base * slant.n, slant.d, slant.rad),
        witness: 'That multiplies the base by the slanted side instead of the perpendicular height between the parallel sides.',
      },
      {
        id: 'geo_perimeter_for_area',
        stage: 'b',
        value: lengths,
        witness: 'That is the perimeter, not the area. Multiply base times perpendicular height to get the area.',
      },
    ],
    givens: givenNums,
  })
  const areaStage = stArea.traps.some((t) => /\s[-+]\s/.test(t.text)) ? { ...stArea, sum: true } : stArea
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: A, label: 'A' },
      { id: 'B', p: B, label: 'B' },
      { id: 'C', p: C, label: 'C' },
      { id: 'D', p: D, label: 'D' },
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
      { from: 'C', to: 'D' },
      { from: 'D', to: 'A' },
    ],
    aria: 'Coordinate grid with quadrilateral ABCD and its vertices A, B, C, and D.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Quadrilateral ABCD has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, C${pairSay(C.x, C.y)}, and D${pairSay(D.x, D.y)}. Find the perimeter and area of quadrilateral ABCD.`
  return deliver11({
    question: 'coordFigure',
    title: 'Perimeter and area on the plane',
    prompt,
    figure,
    stages: [stPerim, areaStage],
    givenPoints: pts.map((p) => ptI(p.x, p.y)),
    givenNums,
    params: { shape: 'parallelogram' },
    rng,
    preferPromise: rng.pick([['geo_half_applied'], ['geo_slant_as_height'], ['geo_distance_no_root']]),
  })
}

function buildTrapezoidFigure(rng: Rng): GeoBuilt | null {
  const horiz = rng.chance(0.5)
  const b1 = rng.int(4, 9)
  const b2 = rng.int(2, 8)
  if (b1 === b2) return fail('equal bases')
  const height = rng.int(3, 6)
  const shift = rng.int(-2, 3)
  const x0 = rng.int(-6, 4)
  const y0 = rng.int(-6, 4)
  const A: P2 = { x: x0, y: y0 }
  const B: P2 = horiz ? { x: x0 + b1, y: y0 } : { x: x0, y: y0 + b1 }
  const C: P2 = horiz ? { x: x0 + shift + b2, y: y0 + height } : { x: x0 + height, y: y0 + shift + b2 }
  const D: P2 = horiz ? { x: x0 + shift, y: y0 + height } : { x: x0 + height, y: y0 + shift }
  const pts = [A, B, C, D]
  if (pts.some((p) => Math.abs(p.x) > 8 || Math.abs(p.y) > 8)) return fail('trapezoid out of bounds')
  const sides: [P2, P2][] = [[A, B], [B, C], [C, D], [D, A]]
  if (sides.every(([p, q]) => p.x === q.x || p.y === q.y)) return fail('no slanted leg')
  if (Math.atan2(height, Math.abs(shift)) * (180 / Math.PI) < 28) return fail('left leg too flat')
  if (Math.atan2(height, Math.abs(shift + b2 - b1)) * (180 / Math.PI) < 28) return fail('right leg too flat')
  const lengths = sides.map(([p, q]) => segLenQ(p, q))
  const area = fr((b1 + b2) * height, 2)
  const givenNums = pts.flatMap((p) => [fr(p.x), fr(p.y)])
  const stPerim = perimStage(sides, ['AB', 'BC', 'CD', 'DA'], area, givenNums)
  const stArea = exactStage7({
    id: 'b',
    label: 'Area',
    hint: AREA_HINT11,
    answer: area,
    nudge: 'Add the two parallel base lengths along the grid lines, multiply by the perpendicular height between them, and take half.',
    ruleCard: COORDINATE_RULE_IDS.planeArea,
    reveal: [`The parallel bases have lengths ${b1} and ${b2} with height ${height}, so the area is (1/2)(${b1} + ${b2})(${height}) = ${qSay(area)}.`],
    traps: [
      {
        id: 'geo_area_not_halved',
        stage: 'b',
        value: fr((b1 + b2) * height),
        witness: 'That leaves off the half in the trapezoid area formula. Take half of the height times the sum of the bases.',
      },
      {
        id: 'geo_bases_multiplied',
        stage: 'b',
        value: fr(b1 * b2 * height, 2),
        witness: 'That multiplies the two bases instead of adding them. A trapezoid’s area uses the sum of the bases.',
      },
      {
        id: 'geo_perimeter_for_area',
        stage: 'b',
        value: lengths,
        witness: 'That is the perimeter, not the area. Use half the height times the sum of the two parallel bases.',
      },
    ],
    givens: givenNums,
  })
  const areaStage = stArea.traps.some((t) => /\s[-+]\s/.test(t.text)) ? { ...stArea, sum: true } : stArea
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: A, label: 'A' },
      { id: 'B', p: B, label: 'B' },
      { id: 'C', p: C, label: 'C' },
      { id: 'D', p: D, label: 'D' },
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
      { from: 'C', to: 'D' },
      { from: 'D', to: 'A' },
    ],
    aria: 'Coordinate grid with quadrilateral ABCD and its vertices A, B, C, and D.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Quadrilateral ABCD has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, C${pairSay(C.x, C.y)}, and D${pairSay(D.x, D.y)}. Find the perimeter and area of quadrilateral ABCD.`
  return deliver11({
    question: 'coordFigure',
    title: 'Perimeter and area on the plane',
    prompt,
    figure,
    stages: [stPerim, areaStage],
    givenPoints: pts.map((p) => ptI(p.x, p.y)),
    givenNums,
    params: { shape: 'trapezoid' },
    rng,
    preferPromise: rng.pick([['geo_area_not_halved'], ['geo_bases_multiplied'], ['geo_distance_no_root']]),
  })
}

function buildTiltedRectangleFigure(rng: Rng): GeoBuilt | null {
  const dirs: readonly [number, number][] = [
    [2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3], [4, 1], [1, 4], [4, 3], [3, 4],
  ]
  const [bp, bq] = rng.pick(dirs)
  const p = rng.chance(0.5) ? bp : -bp
  const q = rng.chance(0.5) ? bq : -bq
  const [s1, s2] = rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]] as const)
  const ux = s1 * p
  const uy = s1 * q
  const vx = -s2 * q
  const vy = s2 * p
  const xs0 = [0, ux, ux + vx, vx]
  const ys0 = [0, uy, uy + vy, vy]
  const xLo = -8 - Math.min(...xs0)
  const xHi = 8 - Math.max(...xs0)
  const yLo = -8 - Math.min(...ys0)
  const yHi = 8 - Math.max(...ys0)
  if (xLo > xHi || yLo > yHi) return fail('tilted rect too wide')
  const x0 = rng.int(xLo, xHi)
  const y0 = rng.int(yLo, yHi)
  const A: P2 = { x: x0, y: y0 }
  const B: P2 = { x: x0 + ux, y: y0 + uy }
  const C: P2 = { x: x0 + ux + vx, y: y0 + uy + vy }
  const D: P2 = { x: x0 + vx, y: y0 + vy }
  const pts = [A, B, C, D]
  const sides: [P2, P2][] = [[A, B], [B, C], [C, D], [D, A]]
  const lengths = sides.map(([a, b]) => segLenQ(a, b))
  const area = fr(s1 * s2 * (p * p + q * q))
  const givenNums = pts.flatMap((pt) => [fr(pt.x), fr(pt.y)])
  const stPerim = perimStage(sides, ['AB', 'BC', 'CD', 'DA'], area, givenNums)
  const stArea = exactStage7({
    id: 'b',
    label: 'Area',
    hint: AREA_HINT11,
    answer: area,
    nudge: 'Adjacent sides meet at right angles here: multiply the lengths of two adjacent sides, or subtract the four corner right triangles from a bounding box.',
    ruleCard: COORDINATE_RULE_IDS.planeArea,
    reveal: [`Adjacent sides AB and BC are perpendicular with AB = ${qSay(lengths[0]!)} and BC = ${qSay(lengths[1]!)}, so the area is (${qSay(lengths[0]!)})(${qSay(lengths[1]!)}) = ${qSay(area)}.`],
    traps: [
      {
        id: 'geo_half_applied',
        stage: 'b',
        value: fr(s1 * s2 * (p * p + q * q), 2),
        witness: 'That takes half of the product as if the figure were a triangle. Multiply the full lengths of two adjacent perpendicular sides.',
      },
      {
        id: 'geo_perimeter_for_area',
        stage: 'b',
        value: lengths,
        witness: 'That is the perimeter, not the area. Multiply two adjacent perpendicular side lengths to find the area.',
      },
    ],
    givens: givenNums,
  })
  const areaStage = stArea.traps.some((t) => /\s[-+]\s/.test(t.text)) ? { ...stArea, sum: true } : stArea
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: A, label: 'A' },
      { id: 'B', p: B, label: 'B' },
      { id: 'C', p: C, label: 'C' },
      { id: 'D', p: D, label: 'D' },
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
      { from: 'C', to: 'D' },
      { from: 'D', to: 'A' },
    ],
    aria: 'Coordinate grid with quadrilateral ABCD and its vertices A, B, C, and D.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}Quadrilateral ABCD has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, C${pairSay(C.x, C.y)}, and D${pairSay(D.x, D.y)}. Find the perimeter and area of quadrilateral ABCD.`
  return deliver11({
    question: 'coordFigure',
    title: 'Perimeter and area on the plane',
    prompt,
    figure,
    stages: [stPerim, areaStage],
    givenPoints: pts.map((pt) => ptI(pt.x, pt.y)),
    givenNums,
    params: { shape: 'rectangle' },
    rng,
    preferPromise: rng.pick([['geo_half_applied'], ['geo_distance_no_root'], ['geo_distance_not_squared']]),
  })
}

export function drawFigure(seed: number): GeoBuilt {
  const shape = modeOf(seed, 1131, FIGURE_SHAPES)
  return generate11(seed, 1132, (rng) => {
    if (shape === 'triangle') return buildTriangleFigure(rng)
    if (shape === 'parallelogram') return buildParallelogramFigure(rng)
    if (shape === 'trapezoid') return buildTrapezoidFigure(rng)
    return buildTiltedRectangleFigure(rng)
  })
}

export function handTriangleFigure(opts: { a: [number, number]; b: [number, number]; c: [number, number] }): GeoBuilt {
  const A: P2 = { x: opts.a[0], y: opts.a[1] }
  const B: P2 = { x: opts.b[0], y: opts.b[1] }
  const C: P2 = { x: opts.c[0], y: opts.c[1] }
  const sides: [P2, P2][] = [[A, B], [B, C], [C, A]]
  const lengths = sides.map(([p, q]) => segLenQ(p, q))
  const twiceArea = Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x))
  const area = fr(twiceArea, 2)
  const stPerim = perimStage(sides, ['AB', 'BC', 'CA'], area, [])
  const stArea = exactStage7({
    id: 'b',
    label: 'Area',
    hint: AREA_HINT11,
    answer: area,
    nudge: 'Use a side along a grid line as the base and the perpendicular grid distance to the opposite vertex as the height, then take half.',
    ruleCard: COORDINATE_RULE_IDS.planeArea,
    reveal: [`The area of triangle ABC is (1/2)(${twiceArea}) = ${qSay(area)}.`],
    traps: [
      {
        id: 'geo_area_not_halved',
        stage: 'b',
        value: fr(twiceArea),
        witness: 'That multiplies base times height without taking half. A triangle’s area is half of base times height.',
      },
      {
        id: 'geo_perimeter_for_area',
        stage: 'b',
        value: lengths,
        witness: 'That is the perimeter, not the area. Use half of base times height for the area of a triangle.',
      },
    ],
    givens: [],
  })
  const areaStage = stArea.traps.some((t) => /\s[-+]\s/.test(t.text)) ? { ...stArea, sum: true } : stArea
  const figure = buildCoordFigure({
    triangle: [A, B, C],
    images: [],
    aria: 'Coordinate grid with triangle ABC and its vertices A, B, and C.',
    allowLarge: true,
  })
  const prompt = `Triangle ABC has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, and C${pairSay(C.x, C.y)}. Find the perimeter and area of triangle ABC.`
  const built = deliver11({
    question: 'coordFigure',
    title: 'Perimeter and area of a triangle',
    prompt,
    figure,
    stages: [stPerim, areaStage],
    givenPoints: [ptI(A.x, A.y), ptI(B.x, B.y), ptI(C.x, C.y)],
    givenNums: [],
    params: { shape: 'hand-triangle' },
    rng: makeRng(1133),
    preferPromise: ['geo_area_not_halved'],
    hand: true,
  })
  if (!built) throw new Error(`handTriangleFigure failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// cg.classify — naming a quadrilateral from its four vertices
// =================================================================================================================

export type QuadKind = 'parallelogram' | 'rectangle' | 'rhombus' | 'square' | 'trapezoid' | 'none'
const QUAD_KINDS: readonly QuadKind[] = ['parallelogram', 'rectangle', 'rhombus', 'square', 'trapezoid', 'none']

function classifyVerts(A: P2, B: P2, C: P2, D: P2): QuadKind {
  const ab = { x: B.x - A.x, y: B.y - A.y }
  const bc = { x: C.x - B.x, y: C.y - B.y }
  const cd = { x: D.x - C.x, y: D.y - C.y }
  const da = { x: A.x - D.x, y: A.y - D.y }
  const parAB = ab.x * cd.y - ab.y * cd.x === 0
  const parBC = bc.x * da.y - bc.y * da.x === 0
  if (parAB && parBC) {
    const right = ab.x * bc.x + ab.y * bc.y === 0
    const lenAB2 = ab.x * ab.x + ab.y * ab.y
    const lenBC2 = bc.x * bc.x + bc.y * bc.y
    const eqSides = lenAB2 === lenBC2
    if (right && eqSides) return 'square'
    if (right) return 'rectangle'
    if (eqSides) return 'rhombus'
    return 'parallelogram'
  }
  if (parAB || parBC) return 'trapezoid'
  return 'none'
}

function slopeStage(
  id: GeometryStageId,
  sideName: string,
  p: P2,
  q: P2,
  givenNums: readonly GeoQty[],
): Stage7 {
  const dx = q.x - p.x
  const dy = q.y - p.y
  if (dx === 0) {
    return {
      id,
      kind: 'number',
      allowUndefined: true,
      label: `Slope of ${sideName}`,
      hint: SLOPE_UNDEF_HINT11,
      answerText: 'undefined',
      nudge: 'Compute rise over run: change in y divided by change in x.',
      ruleCard: COORDINATE_RULE_IDS.quadClassify,
      reveal: [`Side ${sideName} is vertical (change in x is 0), so its slope is undefined.`],
      traps: [
        {
          id: 'geo_vertical_as_zero',
          text: '0',
          witness: 'A vertical segment has an undefined slope; zero is the slope of a horizontal segment.',
        },
      ],
    }
  }
  const m = fr(dy, dx)
  if (dy === 0) {
    return {
      id,
      kind: 'number',
      allowUndefined: true,
      label: `Slope of ${sideName}`,
      hint: SLOPE_UNDEF_HINT11,
      answerText: '0',
      nudge: 'Compute rise over run: change in y divided by change in x.',
      ruleCard: COORDINATE_RULE_IDS.quadClassify,
      reveal: [`The slope of ${sideName} is (${numSay(q.y)} − ${parSay(p.y)}) / (${numSay(q.x)} − ${parSay(p.x)}) = 0.`],
      traps: [
        {
          id: 'geo_vertical_as_zero',
          text: 'undefined',
          witness: 'A horizontal segment has slope zero; an undefined slope belongs to a vertical segment.',
        },
      ],
    }
  }
  const inv = fr(dx, dy)
  return numStage12({
    id,
    label: `Slope of ${sideName}`,
    hint: SLOPE_HINT11,
    answer: m,
    nudge: 'Compute rise over run: change in y divided by change in x, reduced to lowest terms.',
    card: COORDINATE_RULE_IDS.quadClassify,
    reveal: [`The slope of ${sideName} is (${numSay(q.y)} − ${parSay(p.y)}) / (${numSay(q.x)} − ${parSay(p.x)}) = ${qSay(m)}.`],
    traps: [
      {
        id: 'geo_slope_inverted',
        value: inv,
        witness: 'That divides run by rise instead of rise by run. Slope is the change in y over the change in x.',
      },
    ],
    givenNums,
  })
}

function sideLengthStage(id: GeometryStageId, sideName: string, p: P2, q: P2, givenNums: readonly GeoQty[]): Stage7 {
  const dx = q.x - p.x
  const dy = q.y - p.y
  const sqSum = dx * dx + dy * dy
  const len = sqrtQ(sqSum)
  return numStage12({
    id,
    label: `Length of ${sideName}`,
    hint: EXACT_HINT11,
    answer: len,
    nudge: 'Use the distance formula: square each change (in x and in y), add the two results, and take the square root.',
    card: COORDINATE_RULE_IDS.quadClassify,
    reveal: [`The length of ${sideName} is √(${parSay(dx)}² + ${parSay(dy)}²) = √${sqSum}${qSay(len) === `√${sqSum}` ? '' : ` = ${qSay(len)}`}.`],
    traps: [
      {
        id: 'geo_distance_no_root',
        value: fr(sqSum),
        witness: 'That is the sum of the squared changes. The length is the square root of that sum.',
      },
      {
        id: 'geo_distance_not_squared',
        value: fr(Math.abs(dx) + Math.abs(dy)),
        // A capital "Square" here is the choice's own text: the shared check would refuse the draw, and a saved seed
        // would open as another problem.
        witness: 'That adds the horizontal and vertical changes as they are. First square each change, then add, then take the square root.',
      },
    ],
    givenNums,
  })
}

function slopeWord(p: P2, q: P2): string {
  const dx = q.x - p.x
  const dy = q.y - p.y
  return dx === 0 ? 'undefined' : qSay(fr(dy, dx))
}

function quadChoiceStage(A: P2, B: P2, C: P2, D: P2, kind: QuadKind, seed: number): Stage7 {
  const choices: ChoiceDraft5[] = [
    {
      id: 'parallelogram',
      text: 'Parallelogram',
      ...(kind === 'square' || kind === 'rectangle' || kind === 'rhombus'
        ? {
            trap: 'geo_coord_quad_less_specific' as const,
            witness: 'Both pairs of opposite sides are parallel, but the angles or side lengths make the figure more specific. Check adjacent slopes and side lengths.',
          }
        : kind === 'trapezoid'
          ? {
              trap: 'geo_coord_quad_one_pair' as const,
              witness: 'Only one pair of opposite sides has matching slopes; the other pair is not parallel. Check both pairs of opposite sides.',
            }
          : kind === 'none'
            ? {
                trap: 'geo_coord_quad_one_pair' as const,
                witness: 'Neither pair of opposite sides is parallel here. Check the slopes of all four sides.',
              }
            : {}),
    },
    {
      id: 'rectangle',
      text: 'Rectangle',
      ...(kind === 'square'
        ? {
            trap: 'geo_coord_quad_less_specific' as const,
            witness: 'This figure does have four right angles, but all four sides also have equal length. Choose the most specific name.',
          }
        : {}),
    },
    {
      id: 'rhombus',
      text: 'Rhombus',
      ...(kind === 'square'
        ? {
            trap: 'geo_coord_quad_less_specific' as const,
            witness: 'This figure does have four equal sides, but adjacent sides also meet at right angles. Choose the most specific name.',
          }
        : {}),
    },
    {
      id: 'square',
      text: 'Square',
    },
    {
      id: 'trapezoid',
      text: 'Trapezoid',
      ...(kind === 'parallelogram'
        ? {
            trap: 'geo_coord_quad_one_pair' as const,
            witness: 'Both pairs of opposite sides have matching slopes here, not just one pair. Check the slopes of both pairs of opposite sides.',
          }
        : kind === 'none'
          ? {
              trap: 'geo_coord_quad_one_pair' as const,
              witness: 'Neither pair of opposite sides has matching slopes here. Check all four sides before naming a figure with parallel sides.',
            }
          : {}),
    },
    {
      id: 'none',
      text: 'None of these',
    },
  ]
  const mAB = slopeWord(A, B)
  const mBC = slopeWord(B, C)
  const mCD = slopeWord(C, D)
  const mDA = slopeWord(D, A)
  const lAB = qSay(segLenQ(A, B))
  const lBC = qSay(segLenQ(B, C))
  const summary: Record<QuadKind, string> = {
    square: `Opposite sides share slopes ${mAB} and ${mBC} whose product is −1 (right angles), and all four sides have length ${lAB}, so the most specific name is square.`,
    rectangle: `Opposite sides share slopes ${mAB} and ${mBC} whose product is −1 (right angles), with unequal adjacent lengths ${lAB} and ${lBC}, so the most specific name is rectangle.`,
    rhombus: `Opposite sides share slopes ${mAB} and ${mBC} (not perpendicular), and all four sides have equal length ${lAB}, so the most specific name is rhombus.`,
    parallelogram: `Opposite sides share slopes ${mAB} and ${mBC} (not perpendicular) with unequal adjacent lengths ${lAB} and ${lBC}, so the most specific name is parallelogram.`,
    trapezoid: `The slopes are AB: ${mAB}, BC: ${mBC}, CD: ${mCD}, and DA: ${mDA}, so exactly one pair of opposite sides is parallel and the most specific name is trapezoid.`,
    none: `The slopes are AB: ${mAB}, BC: ${mBC}, CD: ${mCD}, and DA: ${mDA}, so neither pair of opposite sides is parallel and the answer is none of these.`,
  }
  return choiceStage({
    id: 'c',
    label: 'Most specific name',
    hint: PICK_HINT11,
    choices,
    answerId: kind,
    nudge: 'Check the slopes of all four sides to see how many pairs of opposite sides are parallel, then check for right angles and equal side lengths.',
    ruleCard: COORDINATE_RULE_IDS.quadClassify,
    reveal: [summary[kind]],
    seed,
    salt: 1145,
    keepOrder: true,
  })
}

const TILT_DIRS: readonly [number, number][] = [
  [2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3],
  [4, 3], [3, 4], [5, 2], [2, 5], [5, 3], [3, 5],
  [5, 4], [4, 5], [5, 1], [1, 5],
]

const RHOMBUS_PAIRS: readonly [[number, number], [number, number]][] = [
  [[2, 1], [1, 2]],
  [[3, 1], [1, 3]],
  [[3, 2], [3, -2]],
  [[2, 3], [-2, 3]],
  [[4, 3], [4, -3]],
  [[3, 4], [-3, 4]],
  [[5, 1], [1, 5]],
  [[5, 2], [2, 5]],
  [[5, 2], [5, -2]],
  [[2, 5], [-2, 5]],
  [[5, 3], [5, -3]],
  [[3, 5], [-3, 5]],
  [[5, 4], [5, -4]],
  [[4, 5], [-4, 5]],
  [[6, 1], [1, 6]],
  [[7, 2], [2, 7]],
  [[7, 3], [3, 7]],
  [[7, 4], [-8, 1]],
]

function isStrictlyConvex(pts: readonly [P2, P2, P2, P2]): boolean {
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const p0 = pts[i]!
    const p1 = pts[(i + 1) % 4]!
    const p2 = pts[(i + 2) % 4]!
    const cross = (p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x)
    if (cross === 0) return false
    const s = cross > 0 ? 1 : -1
    if (sign === 0) sign = s
    else if (sign !== s) return false
    const ux = p0.x - p1.x
    const uy = p0.y - p1.y
    const vx = p2.x - p1.x
    const vy = p2.y - p1.y
    const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy))
    const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
    if (deg < 28 || deg > 152) return false
  }
  return true
}

function placeQuad(rng: Rng, u: P2, v: P2): [P2, P2, P2, P2] | null {
  const xs = [0, u.x, u.x + v.x, v.x]
  const ys = [0, u.y, u.y + v.y, v.y]
  const xLo = -8 - Math.min(...xs)
  const xHi = 8 - Math.max(...xs)
  const yLo = -8 - Math.min(...ys)
  const yHi = 8 - Math.max(...ys)
  if (xLo > xHi || yLo > yHi) return null
  const x0 = rng.int(xLo, xHi)
  const y0 = rng.int(yLo, yHi)
  return [
    { x: x0, y: y0 },
    { x: x0 + u.x, y: y0 + u.y },
    { x: x0 + u.x + v.x, y: y0 + u.y + v.y },
    { x: x0 + v.x, y: y0 + v.y },
  ]
}

function pickQuadVertices(rng: Rng, target: QuadKind): [P2, P2, P2, P2] | null {
  if (target === 'square') {
    const [bp, bq] = rng.pick(TILT_DIRS)
    const p = rng.chance(0.5) ? bp : -bp
    const q = rng.chance(0.5) ? bq : -bq
    const s = Math.max(Math.abs(p), Math.abs(q)) <= 3 && rng.chance(0.4) ? 2 : 1
    const u = { x: s * p, y: s * q }
    const v = rng.chance(0.5) ? { x: -s * q, y: s * p } : { x: s * q, y: -s * p }
    return placeQuad(rng, u, v)
  }
  if (target === 'rectangle') {
    const [bp, bq] = rng.pick(TILT_DIRS.slice(0, 8))
    const p = rng.chance(0.5) ? bp : -bp
    const q = rng.chance(0.5) ? bq : -bq
    const [s1, s2] = rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]] as const)
    const u = { x: s1 * p, y: s1 * q }
    const v = rng.chance(0.5) ? { x: -s2 * q, y: s2 * p } : { x: s2 * q, y: -s2 * p }
    return placeQuad(rng, u, v)
  }
  if (target === 'rhombus') {
    const [[p1, q1], [p2, q2]] = rng.pick(RHOMBUS_PAIRS)
    const sx = rng.chance(0.5) ? 1 : -1
    const sy = rng.chance(0.5) ? 1 : -1
    const u = { x: sx * p1, y: sy * q1 }
    const v = { x: sx * p2, y: sy * q2 }
    if (u.x * v.x + u.y * v.y === 0) return null
    return placeQuad(rng, u, v)
  }
  if (target === 'parallelogram') {
    const [p1, q1] = rng.pick(TILT_DIRS)
    const [p2, q2] = rng.pick(TILT_DIRS)
    const u = { x: rng.chance(0.5) ? p1 : -p1, y: rng.chance(0.5) ? q1 : -q1 }
    const v = { x: rng.chance(0.5) ? p2 : -p2, y: rng.chance(0.5) ? q2 : -q2 }
    if (u.x * v.y - u.y * v.x === 0) return null
    if (u.x * v.x + u.y * v.y === 0) return null
    if (u.x * u.x + u.y * u.y === v.x * v.x + v.y * v.y) return null
    return placeQuad(rng, u, v)
  }
  if (target === 'trapezoid') {
    const [bp, bq] = rng.pick(TILT_DIRS.slice(0, 8))
    const p = rng.chance(0.5) ? bp : -bp
    const q = rng.chance(0.5) ? bq : -bq
    const [s1, s2] = rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]] as const)
    const ab = { x: s1 * p, y: s1 * q }
    const dc = { x: s2 * p, y: s2 * q }
    const [rp, rq] = rng.pick(TILT_DIRS)
    const ad = { x: rng.chance(0.5) ? rp : -rp, y: rng.chance(0.5) ? rq : -rq }
    if (ab.x * ad.y - ab.y * ad.x === 0) return null
    const rels: [P2, P2, P2, P2] = [
      { x: 0, y: 0 },
      ab,
      { x: ad.x + dc.x, y: ad.y + dc.y },
      ad,
    ]
    const xs = rels.map((pt) => pt.x)
    const ys = rels.map((pt) => pt.y)
    const xLo = -8 - Math.min(...xs)
    const xHi = 8 - Math.max(...xs)
    const yLo = -8 - Math.min(...ys)
    const yHi = 8 - Math.max(...ys)
    if (xLo > xHi || yLo > yHi) return null
    const x0 = rng.int(xLo, xHi)
    const y0 = rng.int(yLo, yHi)
    return rels.map((pt) => ({ x: x0 + pt.x, y: y0 + pt.y })) as [P2, P2, P2, P2]
  }
  // 'none': strictly convex quad with neither pair of opposite sides parallel.
  const pts: P2[] = []
  for (let i = 0; i < 4; i++) pts.push({ x: rng.int(-7, 7), y: rng.int(-7, 7) })
  const cx = pts.reduce((s, p) => s + p.x, 0) / 4
  const cy = pts.reduce((s, p) => s + p.y, 0) / 4
  pts.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx))
  return pts as [P2, P2, P2, P2]
}

function buildClassify(rng: Rng, seed: number, target: QuadKind): GeoBuilt | null {
  const verts = pickQuadVertices(rng, target)
  if (!verts) return fail('quad vertices')
  if (!isStrictlyConvex(verts)) return fail('not convex')
  const [A, B, C, D] = verts
  if (classifyVerts(A, B, C, D) !== target) return fail('quad kind mismatch')
  const sides: [P2, P2][] = [[A, B], [B, C], [C, D], [D, A]]
  for (const [p, q] of sides) {
    const dx = Math.abs(q.x - p.x)
    const dy = Math.abs(q.y - p.y)
    if (Math.hypot(dx, dy) < 2.2) return fail('short quad side')
    // Keep generated slopes non-zero, non-vertical, and != +-1 so geo_slope_inverted always applies cleanly.
    if (dx === 0 || dy === 0 || dx === dy) return fail('degenerate slope')
  }
  const style = rng.chance(0.55) ? 'slopes' : 'slopeAndLength'
  const givenNums = verts.flatMap((p) => [fr(p.x), fr(p.y)])
  const stA = slopeStage('a', 'AB', A, B, givenNums)
  const stB = style === 'slopes' ? slopeStage('b', 'BC', B, C, givenNums) : sideLengthStage('b', 'AB', A, B, givenNums)
  const stC = quadChoiceStage(A, B, C, D, target, seed)
  if (sameSumAnswer(stA.answerText, stB.answerText)) return fail('stage a and b match')
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: A, label: 'A' },
      { id: 'B', p: B, label: 'B' },
      { id: 'C', p: C, label: 'C' },
      { id: 'D', p: D, label: 'D' },
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
      { from: 'C', to: 'D' },
      { from: 'D', to: 'A' },
    ],
    aria: 'Coordinate grid with quadrilateral ABCD and its vertices A, B, C, and D.',
  })
  const opener = rng.pick(OPENERS)
  const ask =
    style === 'slopes'
      ? 'Find the slopes of sides AB and BC, then choose the most specific name for quadrilateral ABCD.'
      : 'Find the slope and length of side AB, then choose the most specific name for quadrilateral ABCD.'
  const prompt = `${opener}Quadrilateral ABCD has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, C${pairSay(C.x, C.y)}, and D${pairSay(D.x, D.y)}. ${ask}`
  const preferChoice: ErrorPatternId[] =
    target === 'square' || target === 'rectangle' || target === 'rhombus'
      ? ['geo_coord_quad_less_specific']
      : ['geo_coord_quad_one_pair']
  return deliver11({
    question: 'coordQuad',
    title: 'Naming a quadrilateral',
    prompt,
    figure,
    stages: [stA, stB, stC],
    givenPoints: verts.map((p) => ptI(p.x, p.y)),
    givenNums,
    params: { kind: target, style },
    rng,
    preferPromise: rng.chance(0.6) ? preferChoice : ['geo_slope_inverted', 'geo_distance_no_root'],
  })
}

export function drawClassify(seed: number): GeoBuilt {
  const target = modeOf(seed, 1141, QUAD_KINDS)
  return generate11(seed, 1142, (rng) => buildClassify(rng, seed, target))
}

export function handClassify(opts: {
  a: [number, number]
  b: [number, number]
  c: [number, number]
  d: [number, number]
  style?: 'slopes' | 'slopeAndLength'
}): GeoBuilt {
  const A: P2 = { x: opts.a[0], y: opts.a[1] }
  const B: P2 = { x: opts.b[0], y: opts.b[1] }
  const C: P2 = { x: opts.c[0], y: opts.c[1] }
  const D: P2 = { x: opts.d[0], y: opts.d[1] }
  const kind = classifyVerts(A, B, C, D)
  const style = opts.style ?? 'slopes'
  const stA = slopeStage('a', 'AB', A, B, [])
  const stB = style === 'slopes' ? slopeStage('b', 'BC', B, C, []) : sideLengthStage('b', 'AB', A, B, [])
  const stC = quadChoiceStage(A, B, C, D, kind, 1143)
  const figure = buildCoordPolyFigure({
    points: [
      { id: 'A', p: A, label: 'A' },
      { id: 'B', p: B, label: 'B' },
      { id: 'C', p: C, label: 'C' },
      { id: 'D', p: D, label: 'D' },
    ],
    segments: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
      { from: 'C', to: 'D' },
      { from: 'D', to: 'A' },
    ],
    aria: 'Coordinate grid with quadrilateral ABCD and its vertices A, B, C, and D.',
    allowLarge: true,
  })
  const ask =
    style === 'slopes'
      ? 'Find the slopes of sides AB and BC, then choose the most specific name for quadrilateral ABCD.'
      : 'Find the slope and length of side AB, then choose the most specific name for quadrilateral ABCD.'
  const prompt = `Quadrilateral ABCD has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, C${pairSay(C.x, C.y)}, and D${pairSay(D.x, D.y)}. ${ask}`
  const built = deliver11({
    question: 'coordQuad',
    title: 'Naming a quadrilateral',
    prompt,
    figure,
    stages: [stA, stB, stC],
    givenPoints: [ptI(A.x, A.y), ptI(B.x, B.y), ptI(C.x, C.y), ptI(D.x, D.y)],
    givenNums: [],
    params: { kind, style, hand: true },
    rng: makeRng(1143),
    preferPromise: kind === 'square' || kind === 'rectangle' || kind === 'rhombus' ? ['geo_coord_quad_less_specific'] : ['geo_coord_quad_one_pair'],
    hand: true,
  })
  if (!built) throw new Error(`handClassify failed: ${lastWhy}`)
  return built
}

export { gcdN }
