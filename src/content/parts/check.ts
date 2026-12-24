/**
 * The gate every seed passes before a student sees it. A lesson describes a problem; this file looks for everything
 * that could make it unfair or broken: a right answer that does not grade right, a slip that would be called something
 * else, an answer she can read off the page, a rounding that depends on the calculator, a figure outside its window.
 *
 * Two sorts of issue come out. Unlucky NUMBERS (the answer happens to equal a number in the prompt) are met by
 * drawing again. A fault in the LESSON (a card that does not exist, "undefined" in a sentence, a slip nobody can make)
 * would only be hidden by drawing again, so it is marked `lesson`, and the standard tests (testing.ts) fail on it.
 */
import { ERROR_PATTERNS, validateSigFigTask } from '@/engine'
import { drawingIssues, layoutIssues } from '@/engine/plot'
import { lessonMistakeNames } from '@/engine/matchers/mistakeNames'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import { mathPieces } from '@/shared/mathText'
import type { ChartSpec, PlotSpec, TableSpec, XY } from '@/shared/plot'
import type { ErrorPatternId } from '@/shared/types'
import type { RuleCard } from '../types'
import { figureIssues7 } from '../modules/geometry/unit7Build'
import { ContentNotLoaded } from '../outline'
import { ownShapeIssue, readExpr } from './expr'
import { HINTS, RESERVED } from './format'
import { answerEntries, gradePart, showAnswer, trapEntries } from './grade'
import { askedUnit, dollarsPair, figureTexts, flat, hits, isAnswerWord, sameNumber, severalOf, shows, standing, targetOf, unitOf, valueOf } from './leaks'
import type { LessonDef, Part, PartGrade, PartTrap, PartsAnswer, PartsFigure } from './types'

export interface Issue {
  text: string
  /** The lesson is at fault, not this seed's numbers: drawing again would only hide it. */
  lesson: boolean
}

/** What the gate needs to know of a lesson. */
export type LessonWords = Pick<LessonDef, 'cards' | 'mistakes'> & Partial<Pick<LessonDef, 'cardFor'>>

/** The card a slip opens on a part: the lesson's choice for it, else the part's own card. */
export function cardForMistake(def: Pick<LessonDef, 'mistakes' | 'cardFor'>, part: Part, id: ErrorPatternId): string {
  return def.cardFor?.[id] ?? def.mistakes[id]?.card ?? part.ruleCard
}

// --- KaTeX, checked by the tests only -----------------------------------------------------------------------

/**
 * Renders one piece of TeX and returns what is wrong with it, or null. The tests plug KaTeX in here (testing.ts). The
 * app does not: a formula that cannot be drawn is a fault in the lesson, never bad luck with the numbers, and the
 * content layer is loaded before the first screen, where KaTeX would cost every student time.
 */
let renderIssue: ((tex: string) => string | null) | null = null
export function checkTexWith(render: ((tex: string) => string | null) | null): void {
  renderIssue = render
}

// --- everything she reads -----------------------------------------------------------------------------------

/** One text on the screen, and which parts it must not give away. */
interface Surface {
  where: string
  text: string
  /** Checked against the parts from this index on: before it, she has already answered them. */
  from: number
  sort: 'prompt' | 'figure' | 'table' | 'words' | 'card'
}

function figureSurfaces(figure: PartsFigure, where: string, from: number): Surface[] {
  return figureTexts(figure).map((text) => ({ where, text, from, sort: figure.kind === 'table' ? 'table' : 'figure' }))
}

/** Every text of the problem that can be on screen while some part is still open. */
function surfacesOf(answer: PartsAnswer, def: LessonWords, around: Around): Surface[] {
  const out: Surface[] = [{ where: 'the prompt', text: answer.prompt, from: 0, sort: 'prompt' }]
  if (around.title) out.push({ where: 'the title', text: around.title, from: 0, sort: 'prompt' })
  if (around.instructions) out.push({ where: 'the instructions', text: around.instructions, from: 0, sort: 'prompt' })
  for (const line of answer.display ?? []) out.push({ where: 'a displayed line', text: line, from: 0, sort: 'prompt' })
  for (const line of answer.givens ?? []) out.push({ where: 'the givens', text: line, from: 0, sort: 'prompt' })
  for (const figure of answer.figures ?? []) out.push(...figureSurfaces(figure, 'a figure', 0))
  answer.parts.forEach((part, i) => {
    const p = `part ${part.id}`
    out.push({ where: `the label of ${p}`, text: part.label, from: 0, sort: 'words' })
    if (part.ask) out.push({ where: `the question of ${p}`, text: part.ask, from: 0, sort: 'words' })
    // The kit's own hints hold only reserved examples and facts such as "an empty exponent counts as 1".
    if (part.hint !== HINTS[part.kind]) out.push({ where: `the hint of ${p}`, text: part.hint, from: 0, sort: 'words' })
    out.push({ where: `the nudge of ${p}`, text: part.nudge, from: 0, sort: 'words' })
    out.push({ where: `the note after a wrong answer to ${p}`, text: part.wrongNote, from: i, sort: 'words' })
    // What stands in and around her box is there for this part, and stays on screen for the ones after it.
    for (const text of fieldTexts(part)) out.push({ where: `the answer box of ${p}`, text, from: i + 1, sort: 'prompt' })
    // All choices as one text: naming one of them tells nothing when the others are there too.
    const options = part.kind === 'choice' || part.kind === 'multi' ? part.choices : part.kind === 'order' ? part.items : []
    if (options.length > 0) out.push({ where: `the choices of ${p}`, text: options.flatMap((c) => [c.text, ...(c.figure ? figureTexts(c.figure) : [])]).join(' • '), from: i + 1, sort: 'prompt' })
    for (const line of part.reveal) out.push({ where: `the worked line of ${p}`, text: line, from: i + 1, sort: 'words' })
    if (part.figure) out.push(...figureSurfaces(part.figure, `the figure of ${p}`, i))
    if (part.figureAfter) out.push(...figureSurfaces(part.figureAfter, `the figure after ${p}`, i + 1))
    for (const trap of part.traps) {
      out.push({ where: `the message for ${trap.id} on ${p}`, text: trap.witness, from: i, sort: 'words' })
      const info = ERROR_PATTERNS[trap.id]
      if (info) for (const text of [info.title, info.lesson, info.example]) out.push({ where: `the catalog entry ${trap.id}`, text, from: i, sort: 'card' })
    }
  })
  const cards = new Map(def.cards.map((c) => [c.id, c]))
  for (const id of answer.ruleCards) {
    const card = cards.get(id)
    if (card) for (const text of cardTexts(card)) out.push({ where: `rule card ${id}`, text, from: 0, sort: 'card' })
  }
  return out
}

/** The words printed at a part's own box or boxes. */
function fieldTexts(part: Part): string[] {
  const boxes = part.kind === 'boxes' ? part.boxes.flatMap((b) => [b.label, b.before, b.after]) : []
  return [part.unit, ...boxes].filter((t): t is string => Boolean(t))
}

export function cardTexts(card: RuleCard): string[] {
  return [card.title, card.body, ...(card.example ? [card.example] : [])]
}

/** What the screen prints around the problem and the stored answer does not hold. */
export interface Around {
  title?: string
  instructions?: string
}

/** The first text that gives a part's answer away. */
function leakIssue(answer: PartsAnswer, surfaces: readonly Surface[]): string | null {
  for (const surface of surfaces) {
    for (let j = surface.from; j < answer.parts.length; j++) {
      const part = answer.parts[j]!
      if (part.printed && surface.sort !== 'words' && surface.sort !== 'card') continue
      // A reading is meant to be read off its graph or table.
      if (part.kind === 'reading' && (surface.sort === 'figure' || surface.sort === 'table')) continue
      if (shows(surface.text, part, surface.sort === 'words' || surface.sort === 'card')) return `${part.id}: the answer “${showAnswer(part)}” can be read in ${surface.where}`
    }
  }
  return null
}

// --- plain English -----------------------------------------------------------------------------------------

const ONE_MANY = 'units?|meters?|kilometers?|centimeters?|millimeters?|inches|feet|yards?|miles?|grams?|kilograms?|milligrams?|liters?|milliliters?|moles?|molecules?|atoms?|ions?|particles?|electrons?|protons?|neutrons?|seconds?|minutes?|hours?|days?|weeks?|months?|years?|degrees?|radians?|dollars?|cents?|pounds?|ounces?|newtons?|joules?|kilojoules?|solutions?|terms?|points?|rows?|columns?|students?|people|ways|sides?|decimal places|decimals|significant figures|digits?|bonds?|periods?|turns?'
const MANY = new RegExp(`(?<![\\d.,/^_-])1 (?:${ONE_MANY.replace(/s\?/g, 's')})\\b`)

/** `undefined` is a word of algebra ("the slope is undefined"), and also what a broken template prints. */
const UNDEFINED_AS_A_WORD = /(?:\b(?:is|are|be|was|were|becomes?|leaves?|left|makes?|stays?|remains?|or|an|the|called|say|write|type|it|slope|expression|function)|["“'‘(,])\s+$|["“'‘(]$|^$/i

/** The students are American: "labelled" and "neighbour" look like slips to them. */
const BRITISH = new RegExp(
  `\\b(?:${[
    '(?:col|fav|neighb|behavi|vap|lab|od|hum|harb)our\\w*',
    'centre[sd]?|(?:kilo|centi|milli|nano)?metres?|(?:kilo|milli)?litres?|fibres?|theatres?',
    'practis(?:e|es|ed|ing)|(?:licen|defen|offen)ce',
    '(?:label|cancel|travel|model|level|fuel)l(?:ed|ing|ers?)',
    'grey|maths|learnt|whilst|per cent|anticlockwise|analys(?:e|es|ed|ing)|catalogues?|programmes?',
    '(?:ion|oxid|crystall|neutral|vapor|minim|maxim|recogn|organ|real|summar|general|normal|emphas|standard|util)is(?:e|es|ed|ing|ation)',
    'sulph\\w+|aluminium|caesium',
  ].join('|')})\\b`,
  'i',
)
/** ( ) are parentheses. Brackets are the square ones, and the pointed ones of a vector. */
const ROUND_BRACKETS = /\bbrackets?\b/i
const REAL_BRACKETS = /\b(?:square|pointed|curly)\b|[[\]⟨⟩]|\\[lr]angle/i

/** What is wrong with a sentence (math text), or null. */
export function englishIssue(text: string): string | null {
  if (!text.trim()) return 'an empty text'
  if (!dollarsPair(text)) return `a dollar sign without its partner: “${text}”`
  if (/\[object|\bNaN\b|(?<!^|[.?!:] )\bInfinity\b|\bnull\b/.test(text)) return `broken text: “${text}”`
  for (const m of text.matchAll(/undefined/g)) {
    const before = text.slice(0, m.index)
    const after = text.slice(m.index + 'undefined'.length)
    if (!UNDEFINED_AS_A_WORD.test(before) || /^[\w$]/.test(after)) return `broken text: “${text}”`
  }
  for (const piece of mathPieces(text)) {
    if (!piece.tex && / {2}/.test(piece.text)) return `two spaces in a row: “${text}”`
    if (piece.tex && /(?<![\d.,_^/{A-Za-z])1[xyntrθ](?![A-Za-z])/.test(piece.text)) return `a coefficient of 1 written out: “${text}”`
  }
  const british = BRITISH.exec(text)
  if (british) return `British spelling, “${british[0]}”: “${text}”`
  if (ROUND_BRACKETS.test(text) && !REAL_BRACKETS.test(text)) return `( ) are called parentheses: “${text}”`
  const s = flat(text)
  // A capital A inside a sentence is a point or a matrix: "point A 8 units away".
  if (/(?<![A-Za-z^_])a (?:8|1[18](?!\d))|(?:^|[.?!] )A (?:8|1[18](?!\d))/.test(s)) return `“a” before a number that starts with a vowel sound: “${text}”`
  if (/\b[Aa]n (?!8|1[18](?!\d))\d/.test(s)) return `“an” before a number that does not start with a vowel sound: “${text}”`
  if (MANY.test(s)) return `a plural after 1: “${text}”`
  if (/[+-] ?- ?[\d√π(]/.test(s)) return `two signs in a row: “${text}”`
  // The sentence with each formula as one letter, so spaces inside TeX do not count.
  const words = mathPieces(text).map((p) => (p.tex ? 'X' : p.text)).join('')
  if (/[A-Za-z\d] [.,;?!](?:\s|$)/.test(words)) return `a space before punctuation: “${text}”`
  if (/(?<!\.)\.\.(?!\.)|,,|\?\?/.test(words)) return `doubled punctuation: “${text}”`
  return null
}

/** Every text the student reads at some point, in order. */
export function textsOf(answer: PartsAnswer): string[] {
  const out = [answer.prompt, ...(answer.display ?? []), ...(answer.givens ?? [])]
  const figure = (f: PartsFigure) => out.push(...figureTexts(f))
  answer.figures?.forEach(figure)
  for (const part of answer.parts) {
    out.push(part.label, part.hint, part.nudge, ...part.reveal, part.wrongNote, ...part.traps.map((t) => t.witness))
    if (part.ask !== undefined) out.push(part.ask)
    if (part.figure) figure(part.figure)
    if (part.figureAfter) figure(part.figureAfter)
    const options = part.kind === 'choice' || part.kind === 'multi' ? part.choices : part.kind === 'order' ? part.items : []
    for (const c of options) {
      if (c.text || !c.figure) out.push(c.text)
      if (c.figure) figure(c.figure)
    }
    if (part.kind === 'boxes') for (const b of part.boxes) out.push(b.label, ...[b.before, b.after].filter((t): t is string => Boolean(t)))
  }
  return out
}

// --- figures -----------------------------------------------------------------------------------------------

const inside = (v: number, [lo, hi]: readonly [number, number]) => v >= lo - 1e-6 * (hi - lo) && v <= hi + 1e-6 * (hi - lo)

function plotIssues(spec: PlotSpec): string[] {
  const out: string[] = []
  if (!(spec.x[0] < spec.x[1] && spec.y[0] < spec.y[1])) return ['an empty window']
  const check = (what: string, points: readonly XY[]) => {
    if (points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) out.push(`${what} has a point that is not a number`)
    else if (points.some(([x, y]) => !inside(x, spec.x) || !inside(y, spec.y))) out.push(`${what} leaves the window`)
  }
  for (const item of spec.items) {
    if (item.kind === 'curve') item.pieces.forEach((p) => check('a curve', p))
    else if (item.kind === 'segment' || item.kind === 'vector') check(`a ${item.kind}`, [item.from, item.to])
    else if (item.kind === 'region') check('a region', item.points)
    else if (item.kind === 'line') {
      if (!item.through.every(Number.isFinite) || (item.slope !== 'vertical' && !Number.isFinite(item.slope))) out.push('a line has a point that is not a number')
      else if (!lineMeets(item.through, item.slope, spec)) out.push('a line misses the window')
    } else check(item.kind === 'text' ? 'a text' : item.kind === 'angle' ? 'an angle' : 'a point', [item.at])
  }
  return out
}

function lineMeets([px, py]: XY, slope: number | 'vertical', spec: PlotSpec): boolean {
  if (slope === 'vertical') return inside(px, spec.x)
  const ys = spec.x.map((x) => py + slope * (x - px))
  return Math.max(...ys) >= spec.y[0] && Math.min(...ys) <= spec.y[1]
}

function chartIssues(spec: ChartSpec): string[] {
  const out: string[] = []
  const axes = [...('x' in spec ? [spec.x] : []), ...('y' in spec ? [spec.y] : []), ...('axis' in spec ? [spec.axis] : [])]
  // A step of 0 is an axis without numbers ("Reaction progress").
  if (axes.some((a) => !(a.min < a.max && a.step >= 0))) return ['an axis with no length or a step that is not a number']
  const on = (what: string, values: readonly number[], axis: { min: number; max: number }) => {
    if (values.some((v) => !Number.isFinite(v) || !inside(v, [axis.min, axis.max]))) out.push(`${what} leaves its axis`)
  }
  const points = (what: string, pts: readonly XY[], s: { x: { min: number; max: number }; y: { min: number; max: number } }) => {
    on(what, pts.map((p) => p[0]), s.x)
    on(what, pts.map((p) => p[1]), s.y)
  }
  if (spec.kind === 'scatter') points('a point', spec.points, spec)
  else if (spec.kind === 'line') {
    spec.series.forEach((s) => points('a curve', s.points, spec))
    points('a mark', (spec.marks ?? []).map((m) => m.at), spec)
  } else if (spec.kind === 'bar') {
    on('a bar', spec.bars.flatMap((b) => b.values), spec.y)
    if (spec.bars.some((b) => b.values.length !== (spec.series?.length ?? 1))) out.push('a bar without its value in every series')
  } else if (spec.kind === 'histogram') {
    on('a bin', spec.bins.flatMap((b) => [b.from, b.to]), spec.x)
    on('a bin', spec.bins.map((b) => b.count), spec.y)
  } else if (spec.kind === 'dot') on('a dot', spec.values, spec.axis)
  else {
    on('a box plot', spec.plots.flatMap((p) => [p.min, p.max]), spec.axis)
    if (spec.plots.some((p) => !(p.min <= p.q1 && p.q1 <= p.median && p.median <= p.q3 && p.q3 <= p.max))) out.push('a box plot whose five numbers are out of order')
  }
  return out
}

function tableIssues(spec: TableSpec): string[] {
  if (spec.rows.length === 0) return ['a table without rows']
  return spec.rows.some((r) => r.length !== spec.head.length) ? ['a table row that does not match its headings'] : []
}

/** A figure's own faults: outside its window, no words for a screen reader, labels on top of each other. */
export function figureIssues(figure: PartsFigure, small = false): string[] {
  // The draw loop looks at a problem's figures, and the tests look again: laying one out is the slowest thing the gate does.
  const kept = looked.get(figure.spec)?.[small ? 1 : 0]
  if (kept) return kept
  const found = issuesInFigure(figure, small)
  const both = looked.get(figure.spec) ?? [undefined, undefined]
  both[small ? 1 : 0] = found
  looked.set(figure.spec, both)
  return found
}

const looked = new WeakMap<object, [string[] | undefined, string[] | undefined]>()

function issuesInFigure(figure: PartsFigure, small: boolean): string[] {
  if (figure.kind === 'table') return tableIssues(figure.spec)
  if (!figure.spec.ariaLabel.trim()) return ['a figure without words for a screen reader']
  if (figure.kind === 'geo') return figureIssues7(figure.spec)
  if (figure.kind === 'drawing') return drawingIssues(figure.spec.drawing)
  const own = figure.kind === 'plot' ? plotIssues(figure.spec) : chartIssues(figure.spec)
  return own.length > 0 ? own : layoutIssues(figure.spec, { small })
}

/** Every figure; the ones inside a choice are drawn small. */
function figuresOf(answer: PartsAnswer): { figure: PartsFigure; small: boolean }[] {
  const large = [...(answer.figures ?? []), ...answer.parts.flatMap((p) => [p.figure, p.figureAfter])]
  const small = answer.parts.flatMap((p) => (p.kind === 'choice' || p.kind === 'multi' ? p.choices : p.kind === 'order' ? p.items : []).map((c) => c.figure))
  return [...large.map((figure) => ({ figure, small: false })), ...small.map((figure) => ({ figure, small: true }))].filter((f): f is { figure: PartsFigure; small: boolean } => f.figure !== undefined)
}

// --- each part on its own ----------------------------------------------------------------------------------

const RESERVED_VALUES = RESERVED.map(valueOf)

/** A slip this near the right answer may be honest rounding, and she must never be told "slip" for that. */
export function slipTooNear(part: Extract<Part, { kind: 'decimal' }>, slip: PartTrap): boolean {
  const v = slip.value ?? valueOf(slip.answer)
  return v !== null && Math.abs(v - part.value) <= ((part.slack ?? 0) + 2) * askedUnit(part) * (1 + 1e-9)
}

/** What makes this number a bad one to ask for: a coin-flip rounding, a value a hint uses as its example. */
function numberIssues(part: Part): string[] {
  const out: string[] = []
  const reservedText = part.kind === 'exact' || part.kind === 'decimal' || part.kind === 'reading' || part.kind === 'measured' ? [part.answer] : part.kind === 'point' || part.kind === 'values' ? part.answer : part.kind === 'boxes' ? part.answer.split(';') : []
  const hit = reservedText.find((t) => {
    const v = valueOf(t)
    return v !== null && RESERVED_VALUES.some((r) => r !== null && sameNumber(r, v))
  })
  if (hit !== undefined) out.push(`the answer ${hit.trim()} is a reserved example number`)
  if (part.kind === 'decimal' && !isAnswerWord(part.answer)) {
    const unit = askedUnit(part)
    if (!Number.isFinite(part.value) || !(unit > 0)) return [...out, 'the value is not a number']
    // Within a thousandth of a half, two honest calculators can round two ways.
    if (Math.abs((Math.abs(part.value) / unit) % 1 - 0.5) < 1e-3) out.push('the value lies on a rounding edge')
    for (const t of part.traps) {
      if (slipTooNear(part, t)) out.push(`the slip ${t.id} is too near the right answer to tell apart`)
    }
  }
  if (part.kind === 'point' && part.places !== undefined && part.values?.some((v) => Math.abs((Math.abs(v) * 10 ** part.places!) % 1 - 0.5) < 1e-3)) out.push('a coordinate lies on a rounding edge')
  if (part.kind === 'reading') {
    const values = part.traps.map((t) => ({ id: t.id, v: t.value ?? valueOf(t.answer) ?? NaN }))
    values.forEach((a, i) => {
      if (Math.abs(a.v - part.value) <= 2 * part.tol) out.push(`the slip ${a.id} is too near the right answer to tell apart`)
      if (values.slice(0, i).some((b) => Math.abs(a.v - b.v) <= 2 * part.tol)) out.push(`the slip ${a.id} is too near another slip to tell apart`)
    })
  }
  if (part.kind === 'measured') {
    const { rounded } = analyseSigFigTask(part.task)
    if (rounded.firstDropped === 5) out.push('the value lies on a rounding edge')
    // 870 meant as three figures reads as two. 1790 asked to three figures is clear: its last kept digit is the 9.
    if (rounded.place >= 0 && rounded.m % 10n === 0n && rounded.m !== 0n && !/[eE×x]/.test(part.answer)) out.push(`${part.answer} ends in a zero whose meaning is unclear`)
  }
  return out
}

/** Is this text the value, rounded: at the text's own last digit, or at the place the part asks for? */
function rounds(value: number, text: string, asked: number): boolean {
  const shown = valueOf(text)
  return shown === null || Math.abs(value - shown) <= Math.max(unitOf(text), asked) * 0.5000001
}

/** A slip's two halves, the text and the full value, must be one number: she is graded by the second and shown the first. */
function halvesIssues(part: Part): string[] {
  const out: string[] = []
  if (part.kind === 'decimal' && !isAnswerWord(part.answer)) {
    const asked = askedUnit(part)
    if (!rounds(part.value, part.answer, asked)) out.push(`the answer ${part.answer} is not its value ${part.value}, rounded`)
    for (const t of part.traps) if (t.value !== undefined && !rounds(t.value, t.answer, asked)) out.push(`the slip ${t.id} shows ${t.answer}, but its value is ${t.value}`)
  }
  if (part.kind === 'reading') for (const t of part.traps) if (t.value !== undefined && !rounds(t.value, t.answer, 2 * part.tol)) out.push(`the slip ${t.id} shows ${t.answer}, but its value is ${t.value}`)
  if (part.kind === 'point' && part.places !== undefined) {
    const asked = 10 ** -part.places
    if (part.values?.some((v, i) => !rounds(v, part.answer[i] ?? '', asked))) out.push(`the answer ${part.answer.join(', ')} is not its values, rounded`)
    for (const t of part.traps) {
      const texts = t.answer.replace(/^\s*[(⟨<]|[)⟩>]\s*$/g, '').split(',')
      if (t.values?.some((v, i) => !rounds(v, texts[i] ?? '', asked))) out.push(`the slip ${t.id} shows ${t.answer}, but its values are ${t.values.join(', ')}`)
    }
  }
  return out
}

/** Is the stored answer itself in the form the part asks for? It is what the worked answer shows, and what hers is held to. */
function formIssue(part: Part): string | null {
  if (part.kind !== 'expression' || !part.form || part.form === 'any') return null
  const read = readExpr(part.answer, { vars: part.vars })
  const issue = read.ok ? ownShapeIssue(read.node, part.form) : null
  return issue && `the right answer ${part.answer} is not in the form asked for (${part.form}: ${issue})`
}

/** Faults in how the part is written, whatever its numbers. */
function shapeIssues(part: Part): string[] {
  const out: string[] = halvesIssues(part)
  const form = formIssue(part)
  if (form) out.push(form)
  if (part.kind === 'decimal' && (part.places === undefined) === (part.figs === undefined)) out.push('a decimal part needs places or figs, one of them')
  if (part.kind === 'reading' && !(part.tol > 0)) out.push('a reading needs a tolerance')
  if (part.kind === 'measured' && validateSigFigTask(part.task).length > 0) out.push(`the sig-fig task is not valid: ${validateSigFigTask(part.task)[0]}`)
  if ((part.kind === 'exact' || part.kind === 'decimal' || part.kind === 'values') && part.words) {
    const words = Array.isArray(part.answer) ? part.answer : [part.answer]
    const lost = words.find((w) => isAnswerWord(w) && !part.words!.some((b) => b === w))
    if (lost) out.push(`the answer “${lost}” has no button`)
  }
  if (part.kind === 'boxes') {
    const n = part.boxes.length
    if (part.answer.split(';').length !== n) out.push('the answer does not fill the boxes')
    if (new Set(part.boxes.map((b) => b.id)).size !== n) out.push('two boxes share an id')
    if ((part.layout === 'matrix') !== (part.matrix !== undefined) || (part.matrix && part.matrix[0] * part.matrix[1] !== n)) out.push('the matrix shape does not match its boxes')
    for (const t of part.traps) if (t.answer.split(';').length !== n) out.push(`the slip ${t.id} does not fill the boxes`)
  }
  if (part.kind === 'point' && part.places !== undefined) {
    if (part.values?.length !== part.answer.length) out.push('a rounded point needs its full-precision values')
    for (const t of part.traps) if (t.values && t.values.length !== part.answer.length) out.push(`the slip ${t.id} has a value too many or too few`)
  }
  const cards = part.kind === 'choice' || part.kind === 'multi' ? part.choices : part.kind === 'order' ? part.items : null
  if (cards) {
    const ids = new Set(cards.map((c) => c.id))
    if (ids.size !== cards.length) out.push('two choices share an id')
    const texts = cards.filter((c) => !c.figure).map((c) => flat(c.text).toLowerCase())
    if (new Set(texts).size !== texts.length) out.push('two choices say the same thing')
    const wanted = typeof part.answer === 'string' ? [part.answer] : (part.answer as string[])
    if (wanted.some((id) => !ids.has(id))) out.push('the answer is not one of the choices')
    for (const t of part.traps) if (t.answer.split(',').some((id) => id.trim() !== '' && !ids.has(id.trim()))) out.push(`the slip ${t.id} is not one of the choices`)
    if (part.kind === 'choice' && cards.length < 2) out.push('a choice needs at least two options')
    if (part.kind === 'choice') {
      for (const id of part.accept ?? []) {
        if (!ids.has(id)) out.push(`the accepted answer ${id} is not one of the choices`)
        if (part.traps.some((t) => t.answer.trim() === id)) out.push(`a slip sits on ${id}, which is also a right answer`)
      }
    }
    if (part.kind === 'order' && wanted.length !== cards.length) out.push('the order leaves a card out')
  }
  return out
}

function tryGrade(part: Part, entries: () => Record<string, string>): PartGrade | { verdict: 'threw'; message: string } {
  try {
    return gradePart(part, entries())
  } catch (e) {
    return { verdict: 'threw', message: e instanceof Error ? e.message : String(e) }
  }
}

function answerIssue(part: Part): string | null {
  const g = tryGrade(part, () => answerEntries(part))
  if (g.verdict !== 'correct') return `the right answer grades ${g.verdict}${'message' in g ? ` (${g.message})` : ''}`
  // The stored answer is what the worked answer shows, so it has to be in the form asked for.
  return g.note ? `the right answer needs a note (${g.note})` : null
}

function trapIssue(part: Part, trap: PartTrap): Issue | null {
  const g = tryGrade(part, () => trapEntries(part, trap))
  if (g.verdict === 'mistake' && g.mistake === trap.id) return null
  if (g.verdict === 'mistake') return { text: `the slips ${trap.id} and ${g.mistake} give the same answer`, lesson: false }
  if (g.verdict === 'correct') return { text: `the slip ${trap.id} gives the right answer`, lesson: false }
  // "invalid" can be bad luck (the slip lands on the answer in another form); a slip nobody recognises cannot.
  return { text: `the slip ${trap.id} grades ${g.verdict} (${g.message})`, lesson: g.verdict !== 'invalid' }
}

/** Would typing this slip on a later part be right there? Then its message would tell her that part's answer. */
function answersLater(part: Part, trap: PartTrap, later: Part): boolean {
  const target = targetOf(later)
  if (targetOf(part) && target) {
    const v = trap.value ?? valueOf(trap.answer)
    return v !== null && hits(v, target)
  }
  if (part.kind !== later.kind || trap.answer.includes('*')) return false
  if (part.kind === 'choice' || part.kind === 'multi' || part.kind === 'order' || part.kind === 'custom') return false
  const several = severalOf(later)
  if (several && part.kind !== 'boxes' && part.kind !== 'point' && part.kind !== 'values') return false
  if (part.kind === 'boxes' && later.kind === 'boxes' && part.boxes.length !== later.boxes.length) return false
  return tryGrade(later, () => trapEntries(later, trap)).verdict === 'correct'
}

// --- the gate ----------------------------------------------------------------------------------------------

/**
 * Everything wrong with this problem. With `first`, stops at the first find and leaves KaTeX out: that is how the draw
 * loop asks, and leaving KaTeX out there means the tests and the app always draw the same problem from a seed.
 */
export function issuesOf(answer: PartsAnswer, def: LessonWords, options: { first?: boolean; around?: Around } = {}): Issue[] {
  const out: Issue[] = []
  const lesson = (text: string) => out.push({ text, lesson: true })
  const numbers = (text: string) => out.push({ text, lesson: false })
  const done = () => options.first === true && out.length > 0

  // 1. How it is written.
  if (answer.parts.length === 0) lesson('no parts')
  answer.parts.forEach((part, i) => {
    if (part.id !== String.fromCharCode(97 + i)) lesson(`part ${i + 1} is called “${part.id}”: parts are a, b, c ... in order`)
    for (const s of shapeIssues(part)) lesson(`${part.id}: ${s}`)
  })
  const cards = new Set(def.cards.map((c) => c.id))
  const known = (id: string) => Object.hasOwn(ERROR_PATTERNS, id) || Object.hasOwn(def.mistakes, id)
  for (const part of answer.parts) {
    if (!cards.has(part.ruleCard)) lesson(`${part.id}: rule card ${part.ruleCard} is not in this lesson`)
    if (part.reveal.length === 0) lesson(`${part.id}: no worked line`)
    for (const t of part.traps) {
      if (known(t.id)) continue
      // Another lesson's mistake, and that lesson is not loaded. Drawing again would give this seed another problem.
      const owner = lessonMistakeNames().find((m) => m.id === t.id)
      if (owner) throw new ContentNotLoaded(owner.lessonId, `the mistake ${t.id}`)
      lesson(`${part.id}: ${t.id} is not a mistake in the catalog`)
    }
  }
  if (answer.countAfter !== undefined && !answer.parts.some((p) => p.id === answer.countAfter)) lesson(`countAfter names part ${answer.countAfter}, which does not exist`)
  for (const id of answer.ruleCards) if (!cards.has(id)) lesson(`rule card ${id} is not in this lesson`)
  if (done()) return out

  // 2. The numbers, and what the grader says about them.
  if (answer.parts.every((p) => p.traps.length === 0)) numbers('no slip on any part')
  for (const part of answer.parts) {
    for (const s of numberIssues(part)) numbers(`${part.id}: ${s}`)
    if (done()) return out
    const wrong = answerIssue(part)
    if (wrong) lesson(`${part.id}: ${wrong}`)
    for (const trap of part.traps) {
      const issue = trapIssue(part, trap)
      if (issue) out.push({ ...issue, text: `${part.id}: ${issue.text}` })
    }
    if (done()) return out
  }
  answer.parts.forEach((part, i) => {
    for (const trap of part.traps) {
      for (const later of answer.parts.slice(i + 1)) if (answersLater(part, trap, later)) numbers(`${part.id}: the slip ${trap.id} gives the answer of part ${later.id}`)
    }
  })
  if (done()) return out

  // 3. What can be read before she answers.
  const surfaces = surfacesOf(answer, def, options.around ?? {})
  const printed = surfaces.filter((s) => s.sort === 'prompt' || (s.sort === 'figure' && s.from === 0)).flatMap((s) => standing(flat(s.text)).map((t) => t.value))
  for (const part of answer.parts) {
    // A slip that lands on a printed number reads as copying it, not as the slip. Reading the wrong curve is the exception,
    // and so is a slip that says itself that it copies one (`given`).
    if (part.kind === 'reading' || part.printed || !targetOf(part)) continue
    for (const trap of part.traps) {
      if (trap.given) continue
      const v = valueOf(trap.answer)
      if (v !== null && printed.some((p) => sameNumber(p, v))) numbers(`${part.id}: the slip ${trap.id} gives a number the problem prints`)
    }
  }
  const leak = leakIssue(answer, surfaces)
  if (leak) numbers(leak)
  for (const part of answer.parts) {
    if (part.kind === 'order' && part.items.every((item, i) => item.id === part.answer[i])) numbers(`${part.id}: the cards are already in order`)
  }
  if (done()) return out

  // 4. The words.
  const texts = [...textsOf(answer), ...[options.around?.title, options.around?.instructions].filter((t) => t !== undefined)]
  for (const text of texts) {
    const issue = englishIssue(text)
    if (issue) out.push({ text: issue, lesson: /^(?:broken text|an empty text|a dollar sign|British|\( \) are)/.test(issue) })
    if (done()) return out
  }

  // 5. The figures.
  for (const { figure, small } of figuresOf(answer)) {
    for (const issue of figureIssues(figure, small)) numbers(`figure: ${issue}`)
    if (done()) return out
  }

  // 6. The formulas.
  if (!options.first && renderIssue) {
    for (const text of texts) {
      for (const piece of mathPieces(text)) {
        const issue = piece.tex ? renderIssue(piece.text) : null
        if (issue) lesson(`KaTeX cannot draw “${piece.text}”: ${issue}`)
      }
    }
  }
  return out
}

/** Why this problem may not ship; empty when it may. */
export function problemsOf(answer: PartsAnswer, def: LessonWords, around: Around = {}): string[] {
  return issuesOf(answer, def, { around }).map((i) => i.text)
}
