/**
 * Honors geometry Unit 12, module geoTransform: transformations in the coordinate plane (reflections, translations,
 * rotations, dilations, and compositions of two transformations in order). Every answer is exact: a point (x, y)
 * with integer or reduced-fraction coordinates, an integer translation shift, or a positive rational scale factor.
 *
 * Prompt grammar (the solve test reads this and no generator helper). A prompt is an optional opener with no digit
 * (OPENERS below), then the facts, then the ask. Coordinates use a Unicode minus sign (−) for negatives.
 *
 * OPENERS: "" | "Use the figure. " | "Study the figure. " | "Look at the figure. "
 *
 * LINE: "the x-axis" | "the y-axis" | "the line y = x" | "the line y = −x" | "the line x = I" | "the line y = I"
 * ROT:  "90° counterclockwise" | "90° clockwise" | "180° counterclockwise" | "180° clockwise" | "270° counterclockwise"
 * RULE: "(x, y) → (x ± N, y ± N)"
 * WORDS: "N unit(s) (left|right) and N unit(s) (up|down)"
 *
 * tf.reflect:
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V when triangle ABC is reflected across LINE." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Triangle ABC is reflected across LINE. Find the coordinates of A′, B′, and C′." |
 *   "Point A(x, y) is reflected across LINE. Find the coordinates of the image A′."
 *
 * tf.translate:
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V under the translation RULE." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Triangle ABC is translated by RULE. Find the coordinates of A′, B′, and C′." |
 *   "Point A(x, y) is translated by RULE. Find the coordinates of the image A′." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V when triangle ABC is translated WORDS." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Triangle ABC is translated WORDS. Find the coordinates of A′, B′, and C′." |
 *   "A translation maps point P(x, y) to P′(x, y). Write the translation rule in the form (x, y) → (x + a, y + b) by finding a and b."
 *
 * tf.rotate:
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V when triangle ABC is rotated ROT about the origin O(0, 0)." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Triangle ABC is rotated ROT about the origin O(0, 0). Find the coordinates of A′, B′, and C′." |
 *   "Point A(x, y) is rotated ROT about the origin O(0, 0). Find the coordinates of the image A′."
 *
 * tf.dilate:
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V under a dilation centered at the origin O(0, 0) with scale factor K." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Triangle ABC is dilated about the origin O(0, 0) with scale factor K. Find the coordinates of A′, B′, and C′." |
 *   "Point A(x, y) is dilated about the origin O(0, 0) with scale factor K. Find the coordinates of the image A′." |
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the image V′ of vertex V under a dilation centered at P(x, y) with scale factor K." |
 *   "Point A(x, y) is dilated about P(x, y) with scale factor K. Find the coordinates of the image A′." |
 *   "A dilation centered at the origin O(0, 0) maps point A(x, y) to A′(x, y). Find the scale factor of the dilation."
 *
 * tf.compose:
 *   STEP: "reflected across LINE" | "translated by RULE" | "rotated ROT about the origin O(0, 0)" | "dilated about the origin O(0, 0) with scale factor K"
 *   "Triangle ABC has vertices A(x, y), B(x, y), and C(x, y). Find the final image V″ of vertex V after triangle ABC is STEP, then STEP." |
 *   "Point A(x, y) is STEP, then STEP. Find the coordinates of the final image A″."
 */
import { ERROR_PATTERNS } from '@/engine'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { GeometryAnswer, GeometryStageId, RuleCard } from '@/content/types'
import type { ErrorPatternId, GeoFigureSpec, GeoPoint, GeoSegment } from '@/shared/types'
import { approxQty, formatPoint, formatQty, readGeoAnswer, sameGeoValue, simplifyRadical, type GeoQty } from './answer'
import type { GeoBuilt } from './build'
import { assertGeoAnswer, exampleShowsAnswer, exposedExact, gradeGeoStage, isGeoMistake, stageDisplay } from './grade'
import { GEO_RULE_FOR } from './rules'
import { englishIssues } from './unit5Build'
import { readTexts, settlePointSides } from './unit6Build'
import { figureIssues7, pointOf, screenTexts7, smallestAngle, type P2, type Stage7 } from './unit7Build'
import { modeOf } from './unit8Build'
import { TRANSFORM_RULES, TRANSFORM_RULE_IDS } from './unit12TransformRules'

const INSTRUCTIONS = 'Give each point as (x, y), or the exact number or fraction asked. The figure shows the pre-image on the coordinate grid before you answer.'

export const OPENERS = ['', 'Use the figure. ', 'Study the figure. ', 'Look at the figure. '] as const

export const POINT_HINT12 = 'A point, like (43, -47).'
export const FRAC_POINT_HINT12 = 'A point, like (43, -47) or (43/2, -47/2).'
export const NUM_HINT12 = 'An integer, like 43 or -47.'
export const SCALE_HINT12 = 'A whole number or fraction, like 43 or 43/47.'

export const RESERVED12 = ['43', '-47', '43/47', '(43, -47)', '(43/2, -47/2)'] as const

const MINUS = '\u2212'

let lastWhy = 'no draw'

function fail(why: string): null {
  lastWhy = why
  return null
}

/** Why the last draw was refused (for tuning and for the hand builders). */
export function lastRefusal12(): string {
  return lastWhy
}

function generate12(seed: number, salt: number, make: (rng: Rng) => GeoBuilt | null): GeoBuilt {
  for (let n = 0; n < 200; n++) {
    const rng = makeRng(mixSeed(seed, salt + n * 97))
    const built = make(rng)
    if (built) return built
  }
  throw new Error(`unit 12 transform seed ${seed} salt ${salt}: ${lastWhy}`)
}

// --- exact rational coordinates -----------------------------------------------------------------------------------

export const fr = (n: number, d = 1): GeoQty => simplifyRadical(n, d, 1)
export const negQ = (q: GeoQty): GeoQty => fr(-q.n, q.d)
export const addQ = (a: GeoQty, b: GeoQty): GeoQty => fr(a.n * b.d + b.n * a.d, a.d * b.d)
export const subQ = (a: GeoQty, b: GeoQty): GeoQty => fr(a.n * b.d - b.n * a.d, a.d * b.d)
export const mulQ = (a: GeoQty, b: GeoQty): GeoQty => fr(a.n * b.n, a.d * b.d)
export const divQ = (a: GeoQty, b: GeoQty): GeoQty => fr(a.n * b.d, a.d * b.n)

export interface PtQ {
  x: GeoQty
  y: GeoQty
}

export const ptI = (x: number, y: number): PtQ => ({ x: fr(x), y: fr(y) })
export const ptNum = (p: PtQ): P2 => ({ x: approxQty(p.x), y: approxQty(p.y) })
export const ptText = (p: PtQ): string => formatPoint(p.x, p.y)
export const ptSay = (p: PtQ): string => ptText(p).replace(/-/g, MINUS)
export const qSay = (q: GeoQty): string => formatQty(q).replace(/-/g, MINUS)
export const numSay = (n: number): string => (n < 0 ? `${MINUS}${Math.abs(n)}` : `${n}`)
export const pairSay = (x: number, y: number): string => `(${numSay(x)}, ${numSay(y)})`
export const samePt = (a: PtQ, b: PtQ): boolean => a.x.n === b.x.n && a.x.d === b.x.d && a.y.n === b.y.n && a.y.d === b.y.d

function shiftTerm(v: 'x' | 'y', d: number): string {
  return d >= 0 ? `${v} + ${d}` : `${v} ${MINUS} ${Math.abs(d)}`
}

function unitPhrase(n: number, dir: string): string {
  const m = Math.abs(n)
  return `${m} ${m === 1 ? 'unit' : 'units'} ${dir}`
}

export function sameAnswer(a: string, b: string): boolean {
  const ra = readGeoAnswer(a)
  const rb = readGeoAnswer(b)
  return ra.ok && rb.ok && sameGeoValue(ra.value, rb.value)
}

// --- transformation primitives ------------------------------------------------------------------------------------

export type ReflectLine =
  | { kind: 'xAxis' }
  | { kind: 'yAxis' }
  | { kind: 'yEqX' }
  | { kind: 'yEqNegX' }
  | { kind: 'vert'; c: number }
  | { kind: 'horiz'; c: number }

export type RotKind = 'ccw90' | 'cw90' | 'deg180' | 'ccw270'

export type StepOp =
  | { kind: 'reflect'; line: ReflectLine }
  | { kind: 'translate'; a: number; b: number }
  | { kind: 'rotate'; rot: RotKind; dir180?: 'counterclockwise' | 'clockwise' }
  | { kind: 'dilate'; kn: number; kd: number }

function applyReflect(p: PtQ, line: ReflectLine): PtQ {
  if (line.kind === 'xAxis') return { x: p.x, y: negQ(p.y) }
  if (line.kind === 'yAxis') return { x: negQ(p.x), y: p.y }
  if (line.kind === 'yEqX') return { x: p.y, y: p.x }
  if (line.kind === 'yEqNegX') return { x: negQ(p.y), y: negQ(p.x) }
  if (line.kind === 'vert') return { x: subQ(fr(2 * line.c), p.x), y: p.y }
  return { x: p.x, y: subQ(fr(2 * line.c), p.y) }
}

function applyTranslate(p: PtQ, a: number, b: number): PtQ {
  return { x: addQ(p.x, fr(a)), y: addQ(p.y, fr(b)) }
}

function applyRotate(p: PtQ, rot: RotKind): PtQ {
  if (rot === 'ccw90') return { x: negQ(p.y), y: p.x }
  if (rot === 'cw90' || rot === 'ccw270') return { x: p.y, y: negQ(p.x) }
  return { x: negQ(p.x), y: negQ(p.y) }
}

function applyDilate(p: PtQ, center: PtQ, k: GeoQty): PtQ {
  return {
    x: addQ(center.x, mulQ(k, subQ(p.x, center.x))),
    y: addQ(center.y, mulQ(k, subQ(p.y, center.y))),
  }
}

function applyOp(p: PtQ, op: StepOp): PtQ {
  if (op.kind === 'reflect') return applyReflect(p, op.line)
  if (op.kind === 'translate') return applyTranslate(p, op.a, op.b)
  if (op.kind === 'rotate') return applyRotate(p, op.rot)
  return applyDilate(p, ptI(0, 0), fr(op.kn, op.kd))
}

function lineWords(line: ReflectLine): string {
  if (line.kind === 'xAxis') return 'the x-axis'
  if (line.kind === 'yAxis') return 'the y-axis'
  if (line.kind === 'yEqX') return 'the line y = x'
  if (line.kind === 'yEqNegX') return 'the line y = −x'
  if (line.kind === 'vert') return `the line x = ${numSay(line.c)}`
  return `the line y = ${numSay(line.c)}`
}

function rotWords(rot: RotKind, dir180: 'counterclockwise' | 'clockwise' = 'counterclockwise'): string {
  if (rot === 'ccw90') return '90° counterclockwise'
  if (rot === 'cw90') return '90° clockwise'
  if (rot === 'ccw270') return '270° counterclockwise'
  return `180° ${dir180}`
}

function stepWords(op: StepOp): string {
  if (op.kind === 'reflect') return `reflected across ${lineWords(op.line)}`
  if (op.kind === 'translate') return `translated by (x, y) → (${shiftTerm('x', op.a)}, ${shiftTerm('y', op.b)})`
  if (op.kind === 'rotate') return `rotated ${rotWords(op.rot, op.dir180)} about the origin O(0, 0)`
  return `dilated about the origin O(0, 0) with scale factor ${qSay(fr(op.kn, op.kd))}`
}

// --- stages & gate ------------------------------------------------------------------------------------------------

export interface PointTrapDraft {
  id: ErrorPatternId
  point: PtQ
  witness: string
}

export interface NumTrapDraft {
  id: ErrorPatternId
  value: GeoQty
  witness: string
}

export function pointStage12(opts: {
  id: GeometryStageId
  label: string
  hint: string
  answer: PtQ
  nudge: string
  card: string
  reveal: string[]
  traps: readonly PointTrapDraft[]
  givenPoints: readonly PtQ[]
}): Stage7 {
  const answerText = ptText(opts.answer)
  const out: Stage7['traps'] = []
  for (const t of opts.traps) {
    const text = ptText(t.point)
    if (sameAnswer(text, answerText)) continue
    if (out.some((u) => sameAnswer(u.text, text))) continue
    if (opts.givenPoints.some((g) => samePt(g, t.point))) continue
    out.push({ id: t.id, text, witness: t.witness })
  }
  return {
    id: opts.id,
    kind: 'point',
    label: opts.label,
    hint: opts.hint,
    answerText,
    nudge: opts.nudge,
    ruleCard: opts.card,
    reveal: opts.reveal,
    traps: out,
  }
}

export function numStage12(opts: {
  id: GeometryStageId
  label: string
  hint: string
  answer: GeoQty
  nudge: string
  card: string
  reveal: string[]
  traps: readonly NumTrapDraft[]
  givenNums: readonly GeoQty[]
}): Stage7 {
  const answerText = formatQty(opts.answer)
  const out: Stage7['traps'] = []
  for (const t of opts.traps) {
    const text = formatQty(t.value)
    if (sameAnswer(text, answerText)) continue
    if (out.some((u) => sameAnswer(u.text, text))) continue
    if (opts.givenNums.some((g) => sameAnswer(formatQty(g), text))) continue
    out.push({ id: t.id, text, witness: t.witness })
  }
  return {
    id: opts.id,
    kind: 'number',
    label: opts.label,
    hint: opts.hint,
    answerText,
    nudge: opts.nudge,
    ruleCard: opts.card,
    reveal: opts.reveal,
    traps: out,
  }
}

export function spellings12(display: string): string[] {
  const out = [display]
  if (display.includes('-')) out.push(display.replace(/-/g, MINUS))
  return out
}

export function shows12(blob: string, display: string): boolean {
  const d = display.trim()
  if (!d || !blob) return false
  return spellings12(d).some((s) => exposedExact(blob, s))
}

function retries12(stage: Stage7): string[] {
  if (stage.kind === 'point') return ['???', '1001', '3, 2', '(1001, 1001)', `${stage.answerText}°`]
  return ['???', '1001', '(1001, 1001)', `${stage.answerText}°`]
}

function leakOf12(answer: GeometryAnswer, cards: readonly RuleCard[], givenNums: readonly GeoQty[]): string | null {
  const displays = answer.stages.map((s) => stageDisplay(s))
  for (const stage of answer.stages) {
    if (RESERVED12.some((r) => sameAnswer(r, stage.answerText))) return `answer ${stage.answerText} is reserved`
  }
  const screenBlob = screenTexts7(answer).join('\n')
  for (const display of displays) {
    if (shows12(screenBlob, display)) return `“${display}” is on screen before she answers`
  }
  for (const stage of answer.stages) {
    if (stage.kind === 'number') {
      if (givenNums.some((g) => sameAnswer(formatQty(g), stage.answerText))) return `${stage.id} answer ${stage.answerText} is a number the problem gives`
    }
  }
  for (let i = 0; i < answer.stages.length; i++) {
    for (let j = i + 1; j < answer.stages.length; j++) {
      for (const line of answer.stages[i]!.reveal) {
        if (shows12(line, displays[j]!)) return `${answer.stages[i]!.id} reveal shows later answer ${displays[j]}`
      }
    }
  }
  for (const [index, stage] of answer.stages.entries()) {
    const display = stageDisplay(stage)
    for (const text of retries12(stage)) {
      const grade = gradeGeoStage(answer, stage.id, text)
      if (grade.verdict === 'correct') return `${stage.id} accepts nonsense ${text}`
      const said = grade.verdict === 'mistake' ? grade.witness : grade.message
      for (const other of displays.slice(index)) {
        if (shows12(said, other)) return `${stage.id} message for “${text}” shows “${other}”`
      }
    }
    for (const trap of stage.traps) {
      if (!isGeoMistake(trap.id)) return `${trap.id} is not a geometry mistake`
      for (const other of displays) {
        if (shows12(trap.witness, other)) return `${stage.id} ${trap.id} witness shows “${other}”`
      }
      const info = ERROR_PATTERNS[trap.id]
      if (shows12(`${info.title}\n${info.lesson}\n${info.example}`, display)) return `${stage.id} catalog ${trap.id} shows “${display}”`
      if (exampleShowsAnswer(info.example, display)) return `${stage.id} catalog example ${trap.id} shows ${display}`
    }
    for (const card of cards) {
      const example = card.example ?? ''
      if (shows12(example, display)) return `${stage.id} rule card ${card.id} example shows “${display}”`
      const result = example.split(/=|→/).pop()?.trim() ?? ''
      if (result && exampleShowsAnswer(result, display)) return `${stage.id} rule card ${card.id} result shows ${display}`
      if (shows12(card.body, display)) return `${stage.id} rule card ${card.id} body shows ${display}`
    }
  }
  return null
}

function deliver12(opts: {
  title: string
  prompt: string
  figure: GeoFigureSpec | null
  stages: Stage7[]
  givenPoints: readonly PtQ[]
  givenNums: readonly GeoQty[]
  params: Record<string, string | number | boolean>
  rng: Rng
  preferPromise?: readonly ErrorPatternId[]
}): GeoBuilt | null {
  if (!opts.figure) return fail('figure')
  if (opts.stages.some((s) => s.traps.length === 0)) return fail('a part has no slip')
  const givenPointTexts = opts.givenPoints.map(ptText)
  const givenNumTexts = opts.givenNums.map(formatQty)
  const eligible: { id: ErrorPatternId; stage: GeometryStageId; text: string }[] = []
  opts.stages.forEach((s, i) => {
    const later = opts.stages.slice(i + 1).map((x) => x.answerText)
    for (const t of s.traps) {
      if (s.kind === 'point' && givenPointTexts.some((g) => sameAnswer(g, t.text))) continue
      if (s.kind === 'number' && givenNumTexts.some((g) => sameAnswer(g, t.text))) continue
      if (later.some((a) => sameAnswer(a, t.text))) continue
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
  const known = new Set(TRANSFORM_RULES.map((c) => c.id))
  for (const s of opts.stages) if (!known.has(s.ruleCard)) throw new Error(`${s.id}: unknown card ${s.ruleCard}`)
  const trapCards = opts.stages
    .flatMap((s) => s.traps.map((t) => GEO_RULE_FOR[t.id as keyof typeof GEO_RULE_FOR]))
    .filter((id): id is string => Boolean(id) && known.has(id!))
  const ruleCards = [...new Set([...opts.stages.map((s) => s.ruleCard), ...trapCards])]
  const answer: GeometryAnswer = {
    type: 'geometry',
    question: 'imagePoint',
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
  const leak = leakOf12(answer, TRANSFORM_RULES, opts.givenNums)
  if (leak) return fail(`leak: ${leak}`)
  for (const stage of opts.stages) {
    if (gradeGeoStage(answer, stage.id, stage.answerText).verdict !== 'correct') return fail(`${stage.id} answer fails grade`)
    for (const line of stage.reveal) if (answer.prompt.includes(line)) return fail('reveal in prompt')
    for (const trap of stage.traps) {
      const g = gradeGeoStage(answer, stage.id, trap.text)
      if (g.verdict !== 'mistake' || g.mistake !== trap.id) return fail(`${stage.id} trap ${trap.id} grades ${g.verdict}`)
    }
  }
  try {
    assertGeoAnswer(opts.title, answer)
  } catch (e) {
    return fail(`shared check: ${e instanceof Error ? e.message : String(e)}`)
  }
  return { answer, title: opts.title, instructions: INSTRUCTIONS, params: opts.params }
}

// --- coordinate figures -------------------------------------------------------------------------------------------

function distToSeg(p: P2, a: P2, b: P2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function distToLine(p: P2, line: ReflectLine): number {
  if (line.kind === 'xAxis') return Math.abs(p.y)
  if (line.kind === 'yAxis') return Math.abs(p.x)
  if (line.kind === 'yEqX') return Math.abs(p.x - p.y) / Math.SQRT2
  if (line.kind === 'yEqNegX') return Math.abs(p.x + p.y) / Math.SQRT2
  if (line.kind === 'vert') return Math.abs(p.x - line.c)
  return Math.abs(p.y - line.c)
}

function lineEndpoints(line: ReflectLine, grid: NonNullable<GeoFigureSpec['grid']>): [P2, P2] {
  if (line.kind === 'xAxis') return [{ x: grid.xMin, y: 0 }, { x: grid.xMax, y: 0 }]
  if (line.kind === 'yAxis') return [{ x: 0, y: grid.yMin }, { x: 0, y: grid.yMax }]
  if (line.kind === 'yEqX') {
    const lo = Math.max(grid.xMin, grid.yMin)
    const hi = Math.min(grid.xMax, grid.yMax)
    return [{ x: lo, y: lo }, { x: hi, y: hi }]
  }
  if (line.kind === 'yEqNegX') {
    const lo = Math.max(grid.xMin, -grid.yMax)
    const hi = Math.min(grid.xMax, -grid.yMin)
    return [{ x: lo, y: -lo }, { x: hi, y: -hi }]
  }
  if (line.kind === 'vert') return [{ x: line.c, y: grid.yMin }, { x: line.c, y: grid.yMax }]
  return [{ x: grid.xMin, y: line.c }, { x: grid.xMax, y: line.c }]
}

/**
 * Fit the coordinate grid to both the drawn pre-image and where the image lands (without ever drawing the image).
 * For generated problems (all coordinates within 9), the window is symmetric [-M, M] x [-M, M] so the grid bounds
 * never hint which quadrant or side the image lands in.
 */
export function fitGrid(drawn: readonly P2[], images: readonly P2[], line?: ReflectLine, allowLarge = false): NonNullable<GeoFigureSpec['grid']> | null {
  const extra: P2[] = [{ x: 0, y: 0 }]
  if (line?.kind === 'vert') extra.push({ x: line.c, y: 0 })
  if (line?.kind === 'horiz') extra.push({ x: 0, y: line.c })
  const all = [...drawn, ...images, ...extra]
  const xs = all.map((p) => p.x)
  const ys = all.map((p) => p.y)
  const maxAbs = Math.max(...xs.map(Math.abs), ...ys.map(Math.abs))
  if (!allowLarge && maxAbs > 9) return null
  if (maxAbs <= 10) {
    const m = Math.max(6, Math.ceil(maxAbs) + 1)
    return { xMin: -m, xMax: m, yMin: -m, yMax: m }
  }
  return {
    xMin: Math.min(-2, Math.floor(Math.min(...xs)) - 2),
    xMax: Math.max(2, Math.ceil(Math.max(...xs)) + 2),
    yMin: Math.min(-2, Math.floor(Math.min(...ys)) - 2),
    yMax: Math.max(2, Math.ceil(Math.max(...ys)) + 2),
  }
}

export function buildCoordFigure(opts: {
  triangle?: [P2, P2, P2]
  points?: { id: string; p: P2; label: string }[]
  line?: ReflectLine
  images: readonly P2[]
  aria: string
  allowLarge?: boolean
}): GeoFigureSpec | null {
  const drawn: P2[] = []
  const figPoints: GeoPoint[] = []
  const segments: GeoSegment[] = []
  if (opts.triangle) {
    const [A, B, C] = opts.triangle
    const mid = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 }
    drawn.push(A, B, C)
    figPoints.push(pointOf('A', A, mid, 'A'), pointOf('B', B, mid, 'B'), pointOf('C', C, mid, 'C'))
    segments.push({ from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'A' })
  }
  for (const pt of opts.points ?? []) {
    drawn.push(pt.p)
    const away = { x: pt.p.x - 1, y: pt.p.y - 1 }
    figPoints.push(pointOf(pt.id, pt.p, away, pt.label))
  }
  const grid = fitGrid(drawn, opts.images, opts.line, opts.allowLarge)
  if (!grid) return null
  const lines: GeoFigureSpec['lines'] = []
  if (opts.line) {
    const [l1, l2] = lineEndpoints(opts.line, grid)
    figPoints.push({ id: 'L1', x: l1.x, y: l1.y, label: '' }, { id: 'L2', x: l2.x, y: l2.y, label: '' })
    lines.push({ through: ['L1', 'L2'] })
  }
  const spec: GeoFigureSpec = {
    ariaLabel: opts.aria,
    grid,
    points: figPoints,
    ...(segments.length ? { segments } : {}),
    ...(lines.length ? { lines } : {}),
  }
  const settled = settlePointSides(spec)
  if (figureIssues7(settled).length > 0) return null
  return settled
}

/** Pick a non-degenerate integer triangle ABC inside [-bound, bound] with readable sides and angles. */
function pickTriangle(rng: Rng, bound: number): [P2, P2, P2] | null {
  const A = { x: rng.int(-bound, bound), y: rng.int(-bound, bound) }
  const B = { x: rng.int(-bound, bound), y: rng.int(-bound, bound) }
  const C = { x: rng.int(-bound, bound), y: rng.int(-bound, bound) }
  const ab = Math.hypot(A.x - B.x, A.y - B.y)
  const bc = Math.hypot(B.x - C.x, B.y - C.y)
  const ca = Math.hypot(C.x - A.x, C.y - A.y)
  if (Math.min(ab, bc, ca) < 2.0) return null
  if (smallestAngle(A, B, C) < 20) return null
  return [A, B, C]
}

function triPromptFacts([A, B, C]: [P2, P2, P2]): string {
  return `Triangle ABC has vertices A${pairSay(A.x, A.y)}, B${pairSay(B.x, B.y)}, and C${pairSay(C.x, C.y)}.`
}

const VERTEX_NAMES = ['A', 'B', 'C'] as const
const STAGE_IDS3: readonly GeometryStageId[] = ['a', 'b', 'c']

// =================================================================================================================
// tf.reflect — reflections across axes, y = x, y = −x, x = a, y = b
// =================================================================================================================

export type ReflectKind = ReflectLine['kind']
const REFLECT_KINDS: readonly ReflectKind[] = ['xAxis', 'yAxis', 'yEqX', 'yEqNegX', 'vert', 'horiz']

function reflectRuleCard(line: ReflectLine): string {
  if (line.kind === 'xAxis' || line.kind === 'yAxis') return TRANSFORM_RULE_IDS.reflectAxes
  if (line.kind === 'yEqX' || line.kind === 'yEqNegX') return TRANSFORM_RULE_IDS.reflectDiag
  return TRANSFORM_RULE_IDS.reflectLine
}

function reflectStage(id: GeometryStageId, vName: string, p: PtQ, line: ReflectLine, givenPoints: readonly PtQ[]): Stage7 {
  const img = applyReflect(p, line)
  const card = reflectRuleCard(line)
  const traps: PointTrapDraft[] = []
  let nudge: string
  let reveal: string
  if (line.kind === 'xAxis') {
    nudge = 'Reflecting across the x-axis keeps the x-coordinate and changes the sign of the y-coordinate.'
    reveal = `Reflect ${vName}${ptSay(p)} across the x-axis by keeping x and changing the sign of y: ${vName}′ is ${ptSay(img)}.`
    traps.push({
      id: 'geo_reflect_other_axis',
      point: { x: negQ(p.x), y: p.y },
      witness: 'That reflects across the y-axis instead of the x-axis. Reflecting across the x-axis keeps x and changes the sign of y.',
    })
  } else if (line.kind === 'yAxis') {
    nudge = 'Reflecting across the y-axis keeps the y-coordinate and changes the sign of the x-coordinate.'
    reveal = `Reflect ${vName}${ptSay(p)} across the y-axis by keeping y and changing the sign of x: ${vName}′ is ${ptSay(img)}.`
    traps.push({
      id: 'geo_reflect_other_axis',
      point: { x: p.x, y: negQ(p.y) },
      witness: 'That reflects across the x-axis instead of the y-axis. Reflecting across the y-axis keeps y and changes the sign of x.',
    })
  } else if (line.kind === 'yEqX') {
    nudge = 'Reflecting across y = x swaps the x- and y-coordinates without changing their signs.'
    reveal = `Reflect ${vName}${ptSay(p)} across y = x by swapping the coordinates: ${vName}′ is ${ptSay(img)}.`
    traps.push({
      id: 'geo_reflect_diag_signs',
      point: { x: negQ(p.y), y: negQ(p.x) },
      witness: 'That swaps the coordinates and changes both signs, which reflects across y = −x. Across y = x, swap x and y and keep their signs.',
    })
  } else if (line.kind === 'yEqNegX') {
    nudge = 'Reflecting across y = −x swaps the x- and y-coordinates and changes both signs.'
    reveal = `Reflect ${vName}${ptSay(p)} across y = −x by swapping the coordinates and changing both signs: ${vName}′ is ${ptSay(img)}.`
    traps.push({
      id: 'geo_reflect_diag_signs',
      point: { x: p.y, y: p.x },
      witness: 'That swaps the coordinates without changing their signs, which reflects across y = x. Across y = −x, swap x and y and change both signs.',
    })
  } else if (line.kind === 'vert') {
    nudge = 'Across a vertical line x = a, y stays the same and the image sits the same horizontal distance on the other side of x = a.'
    reveal = `Reflect ${vName}${ptSay(p)} across x = ${numSay(line.c)}: keep y, and set the new x to 2(${numSay(line.c)}) − (${qSay(p.x)}) = ${qSay(img.x)}, giving ${vName}′${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_reflect_from_origin',
        point: { x: negQ(p.x), y: p.y },
        witness: 'That measures the reflection from the y-axis instead of from the given vertical line. Measure the horizontal distance to the line of reflection itself.',
      },
      {
        id: 'geo_reflect_other_axis',
        point: { x: p.x, y: subQ(fr(2 * line.c), p.y) },
        witness: 'That reflects across a horizontal line instead of a vertical line. Across a vertical line, y stays fixed and x flips across the line.',
      },
    )
  } else {
    nudge = 'Across a horizontal line y = b, x stays the same and the image sits the same vertical distance on the other side of y = b.'
    reveal = `Reflect ${vName}${ptSay(p)} across y = ${numSay(line.c)}: keep x, and set the new y to 2(${numSay(line.c)}) − (${qSay(p.y)}) = ${qSay(img.y)}, giving ${vName}′${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_reflect_from_origin',
        point: { x: p.x, y: negQ(p.y) },
        witness: 'That measures the reflection from the x-axis instead of from the given horizontal line. Measure the vertical distance to the line of reflection itself.',
      },
      {
        id: 'geo_reflect_other_axis',
        point: { x: subQ(fr(2 * line.c), p.x), y: p.y },
        witness: 'That reflects across a vertical line instead of a horizontal line. Across a horizontal line, x stays fixed and y flips across the line.',
      },
    )
  }
  return pointStage12({
    id,
    label: `Image ${vName}′`,
    hint: POINT_HINT12,
    answer: img,
    nudge,
    card,
    reveal: [reveal],
    traps,
    givenPoints,
  })
}

function reflectAria(isTri: boolean, line: ReflectLine): string {
  const subject = isTri ? 'triangle ABC' : 'point A'
  if (line.kind === 'xAxis') return `Coordinate grid with ${subject} and the horizontal reflection line along the x-axis.`
  if (line.kind === 'yAxis') return `Coordinate grid with ${subject} and the vertical reflection line along the y-axis.`
  if (line.kind === 'yEqX') return `Coordinate grid with ${subject} and the diagonal reflection line rising from left to right through the origin.`
  if (line.kind === 'yEqNegX') return `Coordinate grid with ${subject} and the diagonal reflection line falling from left to right through the origin.`
  if (line.kind === 'vert') return `Coordinate grid with ${subject} and a vertical line of reflection.`
  return `Coordinate grid with ${subject} and a horizontal line of reflection.`
}

function buildReflect(rng: Rng, kind: ReflectKind, whole: boolean): GeoBuilt | null {
  const c = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4])
  const line: ReflectLine =
    kind === 'vert' ? { kind: 'vert', c } : kind === 'horiz' ? { kind: 'horiz', c } : { kind }
  const tri = pickTriangle(rng, 6)
  if (!tri) return fail('triangle')
  for (const v of tri) if (distToLine(v, line) < 1) return fail('vertex on or near reflection line')
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const imgsQ = ptsQ.map((p) => applyReflect(p, line))
  const pickIdx = rng.int(0, 2)
  const asked = whole ? [0, 1, 2] : [pickIdx]
  for (const i of asked) {
    const p = tri[i]!
    const img = imgsQ[i]!
    if (ptsQ.some((g) => samePt(g, img))) return fail('image equals a pre-image vertex')
    if ((kind === 'xAxis' || kind === 'yAxis') && (p.x === 0 || p.y === 0)) return fail('vertex on axis')
    if ((kind === 'yEqX' || kind === 'yEqNegX') && (p.x === p.y || p.x === -p.y)) return fail('vertex on diagonal')
    if (kind === 'vert' && (p.x === c || p.x === 0)) return fail('vertex at line or axis')
    if (kind === 'horiz' && (p.y === c || p.y === 0)) return fail('vertex at line or axis')
  }
  const stages = asked.map((vi, idx) => reflectStage(STAGE_IDS3[idx]!, VERTEX_NAMES[vi]!, ptsQ[vi]!, line, ptsQ))
  const figure = buildCoordFigure({
    triangle: tri,
    line,
    images: asked.map((i) => ptNum(imgsQ[i]!)),
    aria: reflectAria(true, line),
  })
  const opener = rng.pick(OPENERS)
  const lw = lineWords(line)
  const prompt = whole
    ? `${opener}${triPromptFacts(tri)} Triangle ABC is reflected across ${lw}. Find the coordinates of A′, B′, and C′.`
    : `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} when triangle ABC is reflected across ${lw}.`
  return deliver12({
    title: 'Reflections on the coordinate plane',
    prompt,
    figure,
    stages,
    givenPoints: ptsQ,
    givenNums: [],
    params: { line: kind, whole },
    rng,
  })
}

export function drawReflect(seed: number): GeoBuilt {
  const kind = modeOf(seed, 1201, REFLECT_KINDS)
  const whole = makeRng(mixSeed(seed, 1202)).chance(0.4)
  return generate12(seed, 1203, (rng) => buildReflect(rng, kind, whole))
}

export function handReflect(opts: { point: [number, number]; line: ReflectLine }): GeoBuilt {
  const p = ptI(opts.point[0], opts.point[1])
  const img = applyReflect(p, opts.line)
  const stage = reflectStage('a', 'A', p, opts.line, [p])
  const figure = buildCoordFigure({
    points: [{ id: 'A', p: { x: opts.point[0], y: opts.point[1] }, label: 'A' }],
    line: opts.line,
    images: [ptNum(img)],
    aria: reflectAria(false, opts.line),
    allowLarge: true,
  })
  const prompt = `Point A${pairSay(opts.point[0], opts.point[1])} is reflected across ${lineWords(opts.line)}. Find the coordinates of the image A′.`
  const built = deliver12({
    title: 'Reflections on the coordinate plane',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [p],
    givenNums: [],
    params: { line: opts.line.kind, whole: false },
    rng: makeRng(1204),
  })
  if (!built) throw new Error(`handReflect failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// tf.translate — translations by rule, in words, or finding (a, b) from P and P′
// =================================================================================================================

export type TranslateVariant = 'rule' | 'words' | 'find'
const TRANSLATE_VARIANTS: readonly TranslateVariant[] = ['rule', 'words', 'find']

function translatePointStage(id: GeometryStageId, vName: string, p: PtQ, a: number, b: number, givenPoints: readonly PtQ[]): Stage7 {
  const img = applyTranslate(p, a, b)
  const xStep = a >= 0 ? `${qSay(p.x)} + ${a}` : `${qSay(p.x)} ${MINUS} ${Math.abs(a)}`
  const yStep = b >= 0 ? `${qSay(p.y)} + ${b}` : `${qSay(p.y)} ${MINUS} ${Math.abs(b)}`
  return pointStage12({
    id,
    label: `Image ${vName}′`,
    hint: POINT_HINT12,
    answer: img,
    nudge: 'Add the horizontal shift to the x-coordinate and the vertical shift to the y-coordinate.',
    card: TRANSFORM_RULE_IDS.translate,
    reveal: [`Apply the translation to ${vName}${ptSay(p)}: (${xStep}, ${yStep}) = ${ptSay(img)}.`],
    traps: [
      {
        id: 'geo_translate_reversed',
        point: applyTranslate(p, -a, -b),
        witness: 'That moves in the opposite direction. Right adds to x and left subtracts; up adds to y and down subtracts.',
      },
      {
        id: 'geo_translate_swapped',
        point: applyTranslate(p, b, a),
        witness: 'That swaps the horizontal and vertical shifts. Apply the horizontal shift to x and the vertical shift to y.',
      },
    ],
    givenPoints,
  })
}

function buildTranslateApply(rng: Rng, inWords: boolean, whole: boolean): GeoBuilt | null {
  const shifts = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]
  const a = rng.pick(shifts)
  const b = rng.pick(shifts)
  if (Math.abs(a) === Math.abs(b)) return fail('equal shift magnitudes')
  const tri = pickTriangle(rng, 5)
  if (!tri) return fail('triangle')
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const imgsQ = ptsQ.map((p) => applyTranslate(p, a, b))
  const pickIdx = rng.int(0, 2)
  const asked = whole ? [0, 1, 2] : [pickIdx]
  for (const i of asked) {
    if (ptsQ.some((g) => samePt(g, imgsQ[i]!))) return fail('image equals a pre-image vertex')
  }
  const stages = asked.map((vi, idx) => translatePointStage(STAGE_IDS3[idx]!, VERTEX_NAMES[vi]!, ptsQ[vi]!, a, b, ptsQ))
  const figure = buildCoordFigure({
    triangle: tri,
    images: asked.map((i) => ptNum(imgsQ[i]!)),
    aria: 'Coordinate grid with triangle ABC.',
  })
  const opener = rng.pick(OPENERS)
  const ruleStr = `(x, y) → (${shiftTerm('x', a)}, ${shiftTerm('y', b)})`
  const wordsStr = `${unitPhrase(a, a > 0 ? 'right' : 'left')} and ${unitPhrase(b, b > 0 ? 'up' : 'down')}`
  const prompt = inWords
    ? whole
      ? `${opener}${triPromptFacts(tri)} Triangle ABC is translated ${wordsStr}. Find the coordinates of A′, B′, and C′.`
      : `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} when triangle ABC is translated ${wordsStr}.`
    : whole
      ? `${opener}${triPromptFacts(tri)} Triangle ABC is translated by ${ruleStr}. Find the coordinates of A′, B′, and C′.`
      : `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} under the translation ${ruleStr}.`
  return deliver12({
    title: 'Translations on the coordinate plane',
    prompt,
    figure,
    stages,
    givenPoints: ptsQ,
    givenNums: [],
    params: { variant: inWords ? 'words' : 'rule', whole },
    rng,
  })
}

function buildTranslateFind(rng: Rng, from: [number, number], to: [number, number], opener: string, allowLarge = false): GeoBuilt | null {
  const [x1, y1] = from
  const [x2, y2] = to
  const a = x2 - x1
  const b = y2 - y1
  if (a === 0 || b === 0 || Math.abs(a) === Math.abs(b)) return fail('degenerate translation rule')
  if (Math.hypot(a, b) < 2.5) return fail('points too close')
  const givenAbs = new Set([Math.abs(x1), Math.abs(y1), Math.abs(x2), Math.abs(y2)])
  if (givenAbs.has(Math.abs(a)) || givenAbs.has(Math.abs(b))) return fail('shift matches a given coordinate')
  const givenNums = [fr(x1), fr(y1), fr(x2), fr(y2)]
  const xDiff = x1 < 0 ? `${numSay(x2)} ${MINUS} (${numSay(x1)})` : `${numSay(x2)} ${MINUS} ${numSay(x1)}`
  const yDiff = y1 < 0 ? `${numSay(y2)} ${MINUS} (${numSay(y1)})` : `${numSay(y2)} ${MINUS} ${numSay(y1)}`
  const stageA = numStage12({
    id: 'a',
    label: 'Horizontal shift a',
    hint: NUM_HINT12,
    answer: fr(a),
    nudge: 'Subtract the starting x-coordinate from the image’s x-coordinate to find a.',
    card: TRANSFORM_RULE_IDS.translate,
    reveal: [`Find the change in x: ${xDiff} = ${numSay(a)}, so a is ${numSay(a)}.`],
    traps: [
      {
        id: 'geo_translate_reversed',
        value: fr(-a),
        witness: 'That subtracts the image from the pre-image, reversing the direction. Subtract the starting x-coordinate from the image’s x-coordinate.',
      },
      {
        id: 'geo_translate_swapped',
        value: fr(b),
        witness: 'That is the vertical shift instead of the horizontal shift. Find the change in x for a.',
      },
    ],
    givenNums,
  })
  const stageB = numStage12({
    id: 'b',
    label: 'Vertical shift b',
    hint: NUM_HINT12,
    answer: fr(b),
    nudge: 'Subtract the starting y-coordinate from the image’s y-coordinate to find b.',
    card: TRANSFORM_RULE_IDS.translate,
    reveal: [`Find the change in y: ${yDiff} = ${numSay(b)}, so b is ${numSay(b)}.`],
    traps: [
      {
        id: 'geo_translate_reversed',
        value: fr(-b),
        witness: 'That subtracts the image from the pre-image, reversing the direction. Subtract the starting y-coordinate from the image’s y-coordinate.',
      },
      {
        id: 'geo_translate_swapped',
        value: fr(a),
        witness: 'That is the horizontal shift instead of the vertical shift. Find the change in y for b.',
      },
    ],
    givenNums,
  })
  const figure = buildCoordFigure({
    points: [
      { id: 'P', p: { x: x1, y: y1 }, label: 'P' },
      { id: 'P1', p: { x: x2, y: y2 }, label: 'P′' },
    ],
    images: [],
    aria: 'Coordinate grid with point P and its translated image P prime.',
    allowLarge,
  })
  const prompt = `${opener}A translation maps point P${pairSay(x1, y1)} to P′${pairSay(x2, y2)}. Write the translation rule in the form (x, y) → (x + a, y + b) by finding a and b.`
  return deliver12({
    title: 'Translations on the coordinate plane',
    prompt,
    figure,
    stages: [stageA, stageB],
    givenPoints: [ptI(x1, y1), ptI(x2, y2)],
    givenNums,
    params: { variant: 'find', whole: false },
    rng,
  })
}

export function drawTranslate(seed: number): GeoBuilt {
  const variant = modeOf(seed, 1211, TRANSLATE_VARIANTS)
  const whole = variant !== 'find' && makeRng(mixSeed(seed, 1212)).chance(0.35)
  return generate12(seed, 1213, (rng) => {
    if (variant === 'find') {
      const x1 = rng.int(-7, 7)
      const y1 = rng.int(-7, 7)
      const x2 = rng.int(-8, 8)
      const y2 = rng.int(-8, 8)
      return buildTranslateFind(rng, [x1, y1], [x2, y2], rng.pick(OPENERS))
    }
    return buildTranslateApply(rng, variant === 'words', whole)
  })
}

export function handTranslate(opts: { point: [number, number]; a: number; b: number; words?: boolean }): GeoBuilt {
  const p = ptI(opts.point[0], opts.point[1])
  const img = applyTranslate(p, opts.a, opts.b)
  const stage = translatePointStage('a', 'A', p, opts.a, opts.b, [p])
  const figure = buildCoordFigure({
    points: [{ id: 'A', p: { x: opts.point[0], y: opts.point[1] }, label: 'A' }],
    images: [ptNum(img)],
    aria: 'Coordinate grid with point A.',
    allowLarge: true,
  })
  const ruleStr = `(x, y) → (${shiftTerm('x', opts.a)}, ${shiftTerm('y', opts.b)})`
  const wordsStr = `${unitPhrase(opts.a, opts.a > 0 ? 'right' : 'left')} and ${unitPhrase(opts.b, opts.b > 0 ? 'up' : 'down')}`
  const prompt = opts.words
    ? `Point A${pairSay(opts.point[0], opts.point[1])} is translated ${wordsStr}. Find the coordinates of the image A′.`
    : `Point A${pairSay(opts.point[0], opts.point[1])} is translated by ${ruleStr}. Find the coordinates of the image A′.`
  const built = deliver12({
    title: 'Translations on the coordinate plane',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [p],
    givenNums: [],
    params: { variant: opts.words ? 'words' : 'rule', whole: false },
    rng: makeRng(1214),
  })
  if (!built) throw new Error(`handTranslate failed: ${lastWhy}`)
  return built
}

export function handTranslateFind(opts: { from: [number, number]; to: [number, number] }): GeoBuilt {
  const built = buildTranslateFind(makeRng(1215), opts.from, opts.to, '', true)
  if (!built) throw new Error(`handTranslateFind failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// tf.rotate — rotations about the origin: 90° CCW, 90° CW, 180°, 270° CCW
// =================================================================================================================

const ROT_KINDS: readonly RotKind[] = ['ccw90', 'cw90', 'deg180', 'ccw270']

function rotateStage(
  id: GeometryStageId,
  vName: string,
  p: PtQ,
  rot: RotKind,
  dir180: 'counterclockwise' | 'clockwise',
  givenPoints: readonly PtQ[],
): Stage7 {
  const img = applyRotate(p, rot)
  const traps: PointTrapDraft[] = []
  let nudge: string
  let reveal: string
  if (rot === 'ccw90') {
    nudge = 'Rotating ninety degrees counterclockwise about the origin sends (x, y) to (−y, x).'
    reveal = `Rotate ${vName}${ptSay(p)} by 90° counterclockwise about the origin using (x, y) → (−y, x): ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_rotate_wrong_direction',
        point: applyRotate(p, 'cw90'),
        witness: 'That turns ninety degrees clockwise instead of counterclockwise. A quarter turn counterclockwise sends (x, y) to (−y, x).',
      },
      {
        id: 'geo_rotate_no_swap',
        point: { x: negQ(p.x), y: p.y },
        witness: 'That changes a sign without swapping the coordinates. A quarter turn swaps x and y before setting the new sign.',
      },
    )
  } else if (rot === 'cw90') {
    nudge = 'Rotating ninety degrees clockwise about the origin sends (x, y) to (y, −x).'
    reveal = `Rotate ${vName}${ptSay(p)} by 90° clockwise about the origin using (x, y) → (y, −x): ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_rotate_wrong_direction',
        point: applyRotate(p, 'ccw90'),
        witness: 'That turns ninety degrees counterclockwise instead of clockwise. A quarter turn clockwise sends (x, y) to (y, −x).',
      },
      {
        id: 'geo_rotate_no_swap',
        point: { x: p.x, y: negQ(p.y) },
        witness: 'That changes a sign without swapping the coordinates. A quarter turn swaps x and y before setting the new sign.',
      },
    )
  } else if (rot === 'ccw270') {
    nudge = 'Rotating two hundred seventy degrees counterclockwise about the origin lands at the same point as ninety degrees clockwise: (x, y) → (y, −x).'
    reveal = `Rotate ${vName}${ptSay(p)} by 270° counterclockwise about the origin using (x, y) → (y, −x): ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_rotate_wrong_direction',
        point: applyRotate(p, 'ccw90'),
        witness: 'That turns two hundred seventy degrees clockwise instead of counterclockwise. Three quarters of a turn counterclockwise sends (x, y) to (y, −x).',
      },
      {
        id: 'geo_rotate_no_swap',
        point: { x: p.x, y: negQ(p.y) },
        witness: 'That changes a sign without swapping the coordinates. Three quarters of a turn swaps x and y before setting the new sign.',
      },
    )
  } else {
    nudge = 'Rotating half a turn about the origin sends (x, y) to (−x, −y), changing both signs without swapping.'
    reveal = `Rotate ${vName}${ptSay(p)} by ${rotWords('deg180', dir180)} about the origin using (x, y) → (−x, −y): ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_rotate_one_sign',
        point: { x: negQ(p.x), y: p.y },
        witness: 'That changes only the sign of x, which reflects across the y-axis. A half turn about the origin changes both signs.',
      },
      {
        id: 'geo_rotate_one_sign',
        point: { x: p.x, y: negQ(p.y) },
        witness: 'That changes only the sign of y, which reflects across the x-axis. A half turn about the origin changes both signs.',
      },
    )
  }
  return pointStage12({
    id,
    label: `Image ${vName}′`,
    hint: POINT_HINT12,
    answer: img,
    nudge,
    card: TRANSFORM_RULE_IDS.rotate,
    reveal: [reveal],
    traps,
    givenPoints,
  })
}

function buildRotate(rng: Rng, rot: RotKind, whole: boolean): GeoBuilt | null {
  const tri = pickTriangle(rng, 6)
  if (!tri) return fail('triangle')
  const O = { x: 0, y: 0 }
  for (const v of tri) if (Math.hypot(v.x, v.y) < 1.8) return fail('vertex near origin')
  for (let i = 0; i < 3; i++) {
    if (distToSeg(O, tri[i]!, tri[(i + 1) % 3]!) < 1.0) return fail('side near origin')
  }
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const imgsQ = ptsQ.map((p) => applyRotate(p, rot))
  const pickIdx = rng.int(0, 2)
  const asked = whole ? [0, 1, 2] : [pickIdx]
  for (const i of asked) {
    const p = tri[i]!
    if (p.x === 0 || p.y === 0 || Math.abs(p.x) === Math.abs(p.y)) return fail('symmetric or axis vertex')
    if (ptsQ.some((g) => samePt(g, imgsQ[i]!))) return fail('image equals pre-image vertex')
  }
  const dir180 = rng.chance(0.5) ? 'counterclockwise' : 'clockwise'
  const givenPoints = [...ptsQ, ptI(0, 0)]
  const stages = asked.map((vi, idx) => rotateStage(STAGE_IDS3[idx]!, VERTEX_NAMES[vi]!, ptsQ[vi]!, rot, dir180, givenPoints))
  const figure = buildCoordFigure({
    triangle: tri,
    points: [{ id: 'O', p: O, label: 'O' }],
    images: asked.map((i) => ptNum(imgsQ[i]!)),
    aria: 'Coordinate grid with triangle ABC and the origin O as the center of rotation.',
  })
  const opener = rng.pick(OPENERS)
  const rw = rotWords(rot, dir180)
  const prompt = whole
    ? `${opener}${triPromptFacts(tri)} Triangle ABC is rotated ${rw} about the origin O(0, 0). Find the coordinates of A′, B′, and C′.`
    : `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} when triangle ABC is rotated ${rw} about the origin O(0, 0).`
  return deliver12({
    title: 'Rotations about the origin',
    prompt,
    figure,
    stages,
    givenPoints,
    givenNums: [],
    params: { rot, whole },
    rng,
  })
}

export function drawRotate(seed: number): GeoBuilt {
  const rot = modeOf(seed, 1221, ROT_KINDS)
  const whole = makeRng(mixSeed(seed, 1222)).chance(0.4)
  return generate12(seed, 1223, (rng) => buildRotate(rng, rot, whole))
}

export function handRotate(opts: { point: [number, number]; rot: RotKind; dir180?: 'counterclockwise' | 'clockwise' }): GeoBuilt {
  const p = ptI(opts.point[0], opts.point[1])
  const img = applyRotate(p, opts.rot)
  const dir180 = opts.dir180 ?? 'counterclockwise'
  const givenPoints = [p, ptI(0, 0)]
  const stage = rotateStage('a', 'A', p, opts.rot, dir180, givenPoints)
  const figure = buildCoordFigure({
    points: [
      { id: 'A', p: { x: opts.point[0], y: opts.point[1] }, label: 'A' },
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
    ],
    images: [ptNum(img)],
    aria: 'Coordinate grid with point A and the origin O as the center of rotation.',
    allowLarge: true,
  })
  const prompt = `Point A${pairSay(opts.point[0], opts.point[1])} is rotated ${rotWords(opts.rot, dir180)} about the origin O(0, 0). Find the coordinates of the image A′.`
  const built = deliver12({
    title: 'Rotations about the origin',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { rot: opts.rot, whole: false },
    rng: makeRng(1224),
  })
  if (!built) throw new Error(`handRotate failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// tf.dilate — dilations about the origin, about another center P, or finding the scale factor
// =================================================================================================================

export type DilateVariant = 'origin' | 'center' | 'find'
const DILATE_VARIANTS: readonly DilateVariant[] = ['origin', 'center', 'find']

const ORIGIN_FACTORS: readonly [number, number][] = [
  [2, 1],
  [3, 1],
  [1, 2],
  [3, 2],
  [1, 3],
  [2, 3],
]
const CENTER_FACTORS: readonly [number, number][] = [
  [2, 1],
  [3, 1],
  [1, 2],
  [3, 2],
]
const FIND_FACTORS: readonly [number, number][] = [
  [2, 1],
  [3, 1],
  [4, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [3, 2],
  [3, 4],
  [4, 3],
  [2, 5],
  [5, 2],
  [3, 5],
  [5, 3],
  [4, 5],
  [5, 4],
]

function dilatePointStage(
  id: GeometryStageId,
  vName: string,
  p: PtQ,
  center: PtQ,
  kn: number,
  kd: number,
  givenPoints: readonly PtQ[],
): Stage7 {
  const k = fr(kn, kd)
  const kInv = fr(kd, kn)
  const img = applyDilate(p, center, k)
  const atOrigin = center.x.n === 0 && center.y.n === 0
  const traps: PointTrapDraft[] = []
  let nudge: string
  let reveal: string
  if (atOrigin) {
    nudge = 'For a dilation centered at the origin, multiply both coordinates by the scale factor.'
    reveal = `Multiply both coordinates of ${vName}${ptSay(p)} by ${qSay(k)}: ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_dilation_one_coord',
        point: { x: mulQ(k, p.x), y: p.y },
        witness: 'That multiplies only the x-coordinate by the scale factor. A dilation scales both coordinates.',
      },
      {
        id: 'geo_dilation_one_coord',
        point: { x: p.x, y: mulQ(k, p.y) },
        witness: 'That multiplies only the y-coordinate by the scale factor. A dilation scales both coordinates.',
      },
      {
        id: 'geo_dilation_scale_inverted',
        point: applyDilate(p, center, kInv),
        witness: 'That divides by the scale factor instead of multiplying by it. Multiply each coordinate by the scale factor.',
      },
    )
  } else {
    const dx = subQ(p.x, center.x)
    const dy = subQ(p.y, center.y)
    nudge = 'Find the horizontal and vertical steps from the center P to the point, multiply both steps by the scale factor, and add them back to P.'
    reveal = `From P${ptSay(center)} to ${vName}${ptSay(p)} the step is (${qSay(dx)}, ${qSay(dy)}). Scale by ${qSay(k)} and add to P: ${vName}′ is ${ptSay(img)}.`
    traps.push(
      {
        id: 'geo_dilation_from_origin',
        point: applyDilate(p, ptI(0, 0), k),
        witness: 'That dilates about the origin instead of about the given center P. Scale the steps from P, then add back to P.',
      },
      {
        id: 'geo_dilation_one_coord',
        point: { x: img.x, y: p.y },
        witness: 'That dilates only the x-coordinate from the center. Scale both the horizontal and vertical steps from P.',
      },
      {
        id: 'geo_dilation_one_coord',
        point: { x: p.x, y: img.y },
        witness: 'That dilates only the y-coordinate from the center. Scale both the horizontal and vertical steps from P.',
      },
      {
        id: 'geo_dilation_scale_inverted',
        point: applyDilate(p, center, kInv),
        witness: 'That divides the steps from the center by the scale factor instead of multiplying by it.',
      },
    )
  }
  return pointStage12({
    id,
    label: `Image ${vName}′`,
    hint: FRAC_POINT_HINT12,
    answer: img,
    nudge,
    card: atOrigin ? TRANSFORM_RULE_IDS.dilateOrigin : TRANSFORM_RULE_IDS.dilateCenter,
    reveal: [reveal],
    traps,
    givenPoints,
  })
}

function buildDilateOrigin(rng: Rng, whole: boolean): GeoBuilt | null {
  const [kn, kd] = rng.pick(ORIGIN_FACTORS)
  const k = fr(kn, kd)
  const bound = kn / kd >= 2.5 ? 3 : kn / kd >= 1.5 ? 4 : 6
  const tri = pickTriangle(rng, bound)
  if (!tri) return fail('triangle')
  const O = { x: 0, y: 0 }
  for (const v of tri) if (Math.hypot(v.x, v.y) < 1.8) return fail('vertex near origin')
  for (let i = 0; i < 3; i++) {
    if (distToSeg(O, tri[i]!, tri[(i + 1) % 3]!) < 1.0) return fail('side near origin')
  }
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const imgsQ = ptsQ.map((p) => applyDilate(p, ptI(0, 0), k))
  const pickIdx = rng.int(0, 2)
  const asked = whole ? [0, 1, 2] : [pickIdx]
  for (const i of asked) {
    const p = tri[i]!
    if (p.x === 0 || p.y === 0) return fail('coordinate zero')
    if (ptsQ.some((g) => samePt(g, imgsQ[i]!))) return fail('image equals pre-image vertex')
  }
  const givenPoints = [...ptsQ, ptI(0, 0)]
  const stages = asked.map((vi, idx) => dilatePointStage(STAGE_IDS3[idx]!, VERTEX_NAMES[vi]!, ptsQ[vi]!, ptI(0, 0), kn, kd, givenPoints))
  const figure = buildCoordFigure({
    triangle: tri,
    points: [{ id: 'O', p: O, label: 'O' }],
    images: asked.map((i) => ptNum(imgsQ[i]!)),
    aria: 'Coordinate grid with triangle ABC and the origin O as the center of dilation.',
  })
  const opener = rng.pick(OPENERS)
  const kStr = qSay(k)
  const prompt = whole
    ? `${opener}${triPromptFacts(tri)} Triangle ABC is dilated about the origin O(0, 0) with scale factor ${kStr}. Find the coordinates of A′, B′, and C′.`
    : `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} under a dilation centered at the origin O(0, 0) with scale factor ${kStr}.`
  return deliver12({
    title: 'Dilations on the coordinate plane',
    prompt,
    figure,
    stages,
    givenPoints,
    givenNums: [],
    params: { variant: 'origin', whole },
    rng,
  })
}

function buildDilateCenter(rng: Rng): GeoBuilt | null {
  const [kn, kd] = rng.pick(CENTER_FACTORS)
  const k = fr(kn, kd)
  const px = rng.int(-3, 3)
  const py = rng.int(-3, 3)
  if (px === 0 && py === 0) return fail('center is origin')
  const P = { x: px, y: py }
  const tri = pickTriangle(rng, 4)
  if (!tri) return fail('triangle')
  for (const v of tri) if (Math.hypot(v.x - px, v.y - py) < 1.8) return fail('vertex near center')
  for (let i = 0; i < 3; i++) {
    if (distToSeg(P, tri[i]!, tri[(i + 1) % 3]!) < 1.0) return fail('side near center')
  }
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const centerQ = ptI(px, py)
  const imgsQ = ptsQ.map((p) => applyDilate(p, centerQ, k))
  const pickIdx = rng.int(0, 2)
  const v = tri[pickIdx]!
  if (v.x === px || v.y === py) return fail('aligned with center')
  if (ptsQ.some((g) => samePt(g, imgsQ[pickIdx]!)) || samePt(centerQ, imgsQ[pickIdx]!)) return fail('image equals given point')
  const givenPoints = [...ptsQ, centerQ]
  const stage = dilatePointStage('a', VERTEX_NAMES[pickIdx]!, ptsQ[pickIdx]!, centerQ, kn, kd, givenPoints)
  const figure = buildCoordFigure({
    triangle: tri,
    points: [{ id: 'P', p: P, label: 'P' }],
    images: [ptNum(imgsQ[pickIdx]!)],
    aria: 'Coordinate grid with triangle ABC and center of dilation P.',
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}${triPromptFacts(tri)} Find the image ${VERTEX_NAMES[pickIdx]}′ of vertex ${VERTEX_NAMES[pickIdx]} under a dilation centered at P${pairSay(px, py)} with scale factor ${qSay(k)}.`
  return deliver12({
    title: 'Dilations on the coordinate plane',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant: 'center', whole: false },
    rng,
  })
}

function buildDilateFind(rng: Rng, from: [number, number], to: [number, number], opener: string, allowLarge = false): GeoBuilt | null {
  const [x1, y1] = from
  const [x2, y2] = to
  if (x1 === 0 || y1 === 0 || x2 === 0 || y2 === 0) return fail('zero coordinate')
  const k = divQ(fr(x2), fr(x1))
  const ky = divQ(fr(y2), fr(y1))
  if (k.n <= 0 || k.n !== ky.n || k.d !== ky.d || (k.n === 1 && k.d === 1)) return fail('invalid scale factor')
  const kInv = fr(k.d, k.n)
  if (Math.hypot(x2 - x1, y2 - y1) < 1.8 || Math.hypot(x1, y1) < 1.5 || Math.hypot(x2, y2) < 1.5) return fail('points too close')
  const givenNums = [fr(0), fr(x1), fr(y1), fr(x2), fr(y2)]
  // Avoid leaking k (or its numerator when k is a whole number) via any coordinate's magnitude.
  const coordAbs = new Set([0, Math.abs(x1), Math.abs(y1), Math.abs(x2), Math.abs(y2)])
  if (k.d === 1 && coordAbs.has(k.n)) return fail('scale factor matches a coordinate')
  if (kInv.d === 1 && coordAbs.has(kInv.n)) return fail('inverted scale factor matches a coordinate')
  const stage = numStage12({
    id: 'a',
    label: 'Scale factor',
    hint: SCALE_HINT12,
    answer: k,
    nudge: 'Divide an image coordinate by the matching pre-image coordinate.',
    card: TRANSFORM_RULE_IDS.dilateOrigin,
    reveal: [`Divide the image’s x-coordinate by the pre-image’s x-coordinate: ${numSay(x2)} / ${numSay(x1)} = ${qSay(k)}.`],
    traps: [
      {
        id: 'geo_dilation_scale_inverted',
        value: kInv,
        witness: 'That divides the pre-image by the image, putting the scale factor upside down. Divide the image coordinate by the pre-image coordinate.',
      },
    ],
    givenNums,
  })
  const figure = buildCoordFigure({
    points: [
      { id: 'O', p: { x: 0, y: 0 }, label: 'O' },
      { id: 'A', p: { x: x1, y: y1 }, label: 'A' },
      { id: 'A1', p: { x: x2, y: y2 }, label: 'A′' },
    ],
    images: [],
    aria: 'Coordinate grid with the origin O, point A, and its dilated image A prime.',
    allowLarge,
  })
  const prompt = `${opener}A dilation centered at the origin O(0, 0) maps point A${pairSay(x1, y1)} to A′${pairSay(x2, y2)}. Find the scale factor of the dilation.`
  return deliver12({
    title: 'Dilations on the coordinate plane',
    prompt,
    figure,
    stages: [stage],
    givenPoints: [ptI(0, 0), ptI(x1, y1), ptI(x2, y2)],
    givenNums,
    params: { variant: 'find', whole: false },
    rng,
  })
}

export function drawDilate(seed: number): GeoBuilt {
  const variant = modeOf(seed, 1231, DILATE_VARIANTS)
  const whole = variant === 'origin' && makeRng(mixSeed(seed, 1232)).chance(0.3)
  return generate12(seed, 1233, (rng) => {
    if (variant === 'origin') return buildDilateOrigin(rng, whole)
    if (variant === 'center') return buildDilateCenter(rng)
    const [kn, kd] = rng.pick(FIND_FACTORS)
    const maxStep = Math.floor(9 / Math.max(kn, kd))
    if (maxStep < 1) return fail('factor out of range')
    const sx = rng.int(1, maxStep) * (rng.chance(0.5) ? 1 : -1)
    const sy = rng.int(1, maxStep) * (rng.chance(0.5) ? 1 : -1)
    const x1 = sx * kd
    const y1 = sy * kd
    const x2 = sx * kn
    const y2 = sy * kn
    return buildDilateFind(rng, [x1, y1], [x2, y2], rng.pick(OPENERS))
  })
}

export function handDilate(opts: { point: [number, number]; center: [number, number]; kn: number; kd: number }): GeoBuilt {
  const p = ptI(opts.point[0], opts.point[1])
  const c = ptI(opts.center[0], opts.center[1])
  const k = fr(opts.kn, opts.kd)
  const img = applyDilate(p, c, k)
  const atOrigin = opts.center[0] === 0 && opts.center[1] === 0
  const givenPoints = [p, c]
  const stage = dilatePointStage('a', 'A', p, c, opts.kn, opts.kd, givenPoints)
  const figure = buildCoordFigure({
    points: [
      { id: 'A', p: { x: opts.point[0], y: opts.point[1] }, label: 'A' },
      { id: atOrigin ? 'O' : 'P', p: { x: opts.center[0], y: opts.center[1] }, label: atOrigin ? 'O' : 'P' },
    ],
    images: [ptNum(img)],
    aria: atOrigin
      ? 'Coordinate grid with point A and the origin O as the center of dilation.'
      : 'Coordinate grid with point A and center of dilation P.',
    allowLarge: true,
  })
  const prompt = atOrigin
    ? `Point A${pairSay(opts.point[0], opts.point[1])} is dilated about the origin O(0, 0) with scale factor ${qSay(k)}. Find the coordinates of the image A′.`
    : `Point A${pairSay(opts.point[0], opts.point[1])} is dilated about P${pairSay(opts.center[0], opts.center[1])} with scale factor ${qSay(k)}. Find the coordinates of the image A′.`
  const built = deliver12({
    title: 'Dilations on the coordinate plane',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant: atOrigin ? 'origin' : 'center', whole: false },
    rng: makeRng(1234),
  })
  if (!built) throw new Error(`handDilate failed: ${lastWhy}`)
  return built
}

export function handDilateFind(opts: { from: [number, number]; to: [number, number] }): GeoBuilt {
  const built = buildDilateFind(makeRng(1235), opts.from, opts.to, '', true)
  if (!built) throw new Error(`handDilateFind failed: ${lastWhy}`)
  return built
}

// =================================================================================================================
// tf.compose — compositions of two non-commuting transformations in order
// =================================================================================================================

export type ComposeVariant = 'reflectTranslate' | 'translateReflect' | 'rotateReflect' | 'dilateTranslate'
const COMPOSE_VARIANTS: readonly ComposeVariant[] = ['reflectTranslate', 'translateReflect', 'rotateReflect', 'dilateTranslate']

function composeExtraTraps(p: PtQ, first: StepOp, second: StepOp): PointTrapDraft[] {
  const out: PointTrapDraft[] = []
  const altStep = (op: StepOp): { id: ErrorPatternId; op: StepOp; witness: string } | null => {
    if (op.kind === 'reflect' && (op.line.kind === 'xAxis' || op.line.kind === 'yAxis')) {
      const other: ReflectLine = op.line.kind === 'xAxis' ? { kind: 'yAxis' } : { kind: 'xAxis' }
      return {
        id: 'geo_reflect_other_axis',
        op: { kind: 'reflect', line: other },
        witness: 'That reflects across the wrong axis before finishing the composition. Check which axis is named.',
      }
    }
    if (op.kind === 'translate') {
      return {
        id: 'geo_translate_reversed',
        op: { kind: 'translate', a: -op.a, b: -op.b },
        witness: 'That reverses the direction of the translation step. Check the sign of each shift.',
      }
    }
    if (op.kind === 'rotate' && op.rot !== 'deg180') {
      const opp: RotKind = op.rot === 'ccw90' ? 'cw90' : 'ccw90'
      return {
        id: 'geo_rotate_wrong_direction',
        op: { kind: 'rotate', rot: opp },
        witness: 'That turns in the opposite direction during the rotation step. Check clockwise versus counterclockwise.',
      }
    }
    return null
  }
  const a1 = altStep(first)
  if (a1) out.push({ id: a1.id, point: applyOp(applyOp(p, a1.op), second), witness: a1.witness })
  const a2 = altStep(second)
  if (a2) out.push({ id: a2.id, point: applyOp(applyOp(p, first), a2.op), witness: a2.witness })
  return out
}

function composeStage(vName: string, p: PtQ, first: StepOp, second: StepOp, givenPoints: readonly PtQ[]): Stage7 {
  const mid = applyOp(p, first)
  const fin = applyOp(mid, second)
  const wrongOrder = applyOp(applyOp(p, second), first)
  return pointStage12({
    id: 'a',
    label: `Final image ${vName}″`,
    hint: POINT_HINT12,
    answer: fin,
    nudge: 'Apply the first transformation to find the intermediate point, then apply the second transformation to that result.',
    card: TRANSFORM_RULE_IDS.compose,
    reveal: [
      `First, ${vName}${ptSay(p)} is ${stepWords(first)}, giving ${vName}′${ptSay(mid)}.`,
      `Next, ${vName}′${ptSay(mid)} is ${stepWords(second)}, giving ${vName}″${ptSay(fin)}.`,
    ],
    traps: [
      {
        id: 'geo_compose_wrong_order',
        point: wrongOrder,
        witness: 'That applies the two transformations in the reverse order. Order matters: do the first transformation before the second.',
      },
      ...composeExtraTraps(p, first, second),
    ],
    givenPoints,
  })
}

function composeAria(isTri: boolean, line?: ReflectLine, hasOrigin?: boolean): string {
  const subject = isTri ? 'triangle ABC' : 'point A'
  if (line && hasOrigin) return `Coordinate grid with ${subject}, the origin O, and the line of reflection.`
  if (line) return `Coordinate grid with ${subject} and the line of reflection.`
  if (hasOrigin) return `Coordinate grid with ${subject} and the origin O.`
  return `Coordinate grid with ${subject}.`
}

function buildCompose(rng: Rng, variant: ComposeVariant): GeoBuilt | null {
  const shifts = [-4, -3, -2, -1, 1, 2, 3, 4]
  let first: StepOp
  let second: StepOp
  let bound = 5
  if (variant === 'reflectTranslate' || variant === 'translateReflect') {
    const line: ReflectLine = rng.pick([{ kind: 'xAxis' }, { kind: 'yAxis' }, { kind: 'yEqX' }])
    const a = rng.pick(shifts)
    const b = rng.pick(shifts)
    if (line.kind === 'yEqX' && a === b) return fail('commuting translate and y = x')
    const ref: StepOp = { kind: 'reflect', line }
    const tr: StepOp = { kind: 'translate', a, b }
    ;[first, second] = variant === 'reflectTranslate' ? [ref, tr] : [tr, ref]
  } else if (variant === 'rotateReflect') {
    const rot: RotKind = rng.pick(['ccw90', 'cw90', 'ccw270'])
    const line: ReflectLine = rng.pick([{ kind: 'xAxis' }, { kind: 'yAxis' }])
    first = { kind: 'rotate', rot }
    second = { kind: 'reflect', line }
  } else {
    bound = 3
    const a = rng.pick([-3, -2, -1, 1, 2, 3])
    const b = rng.pick([-3, -2, -1, 1, 2, 3])
    const dil: StepOp = { kind: 'dilate', kn: 2, kd: 1 }
    const tr: StepOp = { kind: 'translate', a, b }
    ;[first, second] = rng.chance(0.5) ? [dil, tr] : [tr, dil]
  }
  const tri = pickTriangle(rng, bound)
  if (!tri) return fail('triangle')
  const needsOrigin = (op: StepOp) => op.kind === 'rotate' || op.kind === 'dilate'
  const line = first.kind === 'reflect' ? first.line : second.kind === 'reflect' ? second.line : undefined
  const hasOrigin = needsOrigin(first) || needsOrigin(second)
  const O = { x: 0, y: 0 }
  if (line) {
    for (const v of tri) if (distToLine(v, line) < 1) return fail('vertex near reflection line')
  }
  if (hasOrigin) {
    for (const v of tri) if (Math.hypot(v.x, v.y) < 1.8) return fail('vertex near origin')
    for (let i = 0; i < 3; i++) if (distToSeg(O, tri[i]!, tri[(i + 1) % 3]!) < 1.0) return fail('side near origin')
  }
  const ptsQ = tri.map((v) => ptI(v.x, v.y))
  const pickIdx = rng.int(0, 2)
  const p = ptsQ[pickIdx]!
  const mid = applyOp(p, first)
  const fin = applyOp(mid, second)
  const wrongOrder = applyOp(applyOp(p, second), first)
  // Each step must move the point it acts on: an intermediate point on the mirror line (or at a dilation's center)
  // would make one step do nothing, so skipping it would still give the right answer.
  if (samePt(mid, p) || samePt(fin, mid)) return fail('a step leaves its point where it is')
  if (samePt(fin, wrongOrder)) return fail('transformations commute on this vertex')
  if (ptsQ.some((g) => samePt(g, fin)) || ptsQ.some((g) => samePt(g, wrongOrder))) return fail('result equals pre-image vertex')
  const givenPoints = hasOrigin ? [...ptsQ, ptI(0, 0)] : ptsQ
  if (samePt(ptI(0, 0), fin) || (hasOrigin && samePt(ptI(0, 0), wrongOrder))) return fail('lands on origin')
  const stage = composeStage(VERTEX_NAMES[pickIdx]!, p, first, second, givenPoints)
  if (!stage.traps.some((t) => t.id === 'geo_compose_wrong_order')) return fail('wrong order trap dropped')
  const figure = buildCoordFigure({
    triangle: tri,
    ...(hasOrigin ? { points: [{ id: 'O', p: O, label: 'O' }] } : {}),
    ...(line ? { line } : {}),
    images: [ptNum(mid), ptNum(fin)],
    aria: composeAria(true, line, hasOrigin),
  })
  const opener = rng.pick(OPENERS)
  const prompt = `${opener}${triPromptFacts(tri)} Find the final image ${VERTEX_NAMES[pickIdx]}″ of vertex ${VERTEX_NAMES[pickIdx]} after triangle ABC is ${stepWords(first)}, then ${stepWords(second)}.`
  return deliver12({
    title: 'Compositions of transformations',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant },
    rng,
    preferPromise: rng.chance(0.55) ? ['geo_compose_wrong_order'] : undefined,
  })
}

export function drawCompose(seed: number): GeoBuilt {
  const variant = modeOf(seed, 1241, COMPOSE_VARIANTS)
  return generate12(seed, 1242, (rng) => buildCompose(rng, variant))
}

export function handCompose(opts: { point: [number, number]; first: StepOp; second: StepOp }): GeoBuilt {
  const p = ptI(opts.point[0], opts.point[1])
  const mid = applyOp(p, opts.first)
  const fin = applyOp(mid, opts.second)
  const line = opts.first.kind === 'reflect' ? opts.first.line : opts.second.kind === 'reflect' ? opts.second.line : undefined
  const hasOrigin =
    opts.first.kind === 'rotate' || opts.first.kind === 'dilate' || opts.second.kind === 'rotate' || opts.second.kind === 'dilate'
  const givenPoints = hasOrigin ? [p, ptI(0, 0)] : [p]
  const stage = composeStage('A', p, opts.first, opts.second, givenPoints)
  const points = [{ id: 'A', p: { x: opts.point[0], y: opts.point[1] }, label: 'A' }]
  if (hasOrigin) points.push({ id: 'O', p: { x: 0, y: 0 }, label: 'O' })
  const figure = buildCoordFigure({
    points,
    ...(line ? { line } : {}),
    images: [ptNum(mid), ptNum(fin)],
    aria: composeAria(false, line, hasOrigin),
    allowLarge: true,
  })
  const prompt = `Point A${pairSay(opts.point[0], opts.point[1])} is ${stepWords(opts.first)}, then ${stepWords(opts.second)}. Find the coordinates of the final image A″.`
  const built = deliver12({
    title: 'Compositions of transformations',
    prompt,
    figure,
    stages: [stage],
    givenPoints,
    givenNums: [],
    params: { variant: 'hand' },
    rng: makeRng(1244),
    preferPromise: ['geo_compose_wrong_order'],
  })
  if (!built) throw new Error(`handCompose failed: ${lastWhy}`)
  return built
}
