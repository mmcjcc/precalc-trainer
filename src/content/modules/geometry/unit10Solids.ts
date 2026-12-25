/**
 * Honors geometry Unit 10, first half: module geoPrismsPyramids. Lateral area, total area and volume of right prisms
 * and regular pyramids. Every answer is exact: an integer, a fraction in lowest terms, a simplest radical, or two
 * unlike terms.
 *
 * Prompt grammar (the solve test reads this and no generator helper). A prompt is an optional opener with no digit,
 * then the facts, then one ask sentence. N is a length token, longest match first:
 *   `\d+√\d+` | `\(\d+√\d+\)/\d+` | `√\d+` | `\d+/\d+` | `\d+`
 * U is cm, m, in or ft. In a fact, an area is U² and a volume is U³. In an ask, U is "inches", U² "square inches" and
 * U³ "cubic inches" when U is in; otherwise the ask keeps U, U² and U³.
 *
 * OPENERS: "" | "Use the figure. " | "Study the figure. " | "Look at the figure. "
 *
 * sv.prism facts, one of:
 *   "A right prism has rectangular bases that are N U by N U, and the height of the prism is N U."
 *   "A right prism has square bases with sides of length N U, and the height of the prism is N U."
 *   "A right prism has right triangular bases with legs N U and N U, and the height of the prism is N U."
 *   "A right prism has equilateral triangular bases with sides of length N U, and the height of the prism is N U."
 *   "A right prism has regular hexagonal bases with sides of length N U, and the height of the prism is N U."
 *   "A cube has edges of length N U."
 *   Reverse height: the same base sentence with no height, then "The volume of the prism is N U³."
 *   Reverse edge: "The total area of a cube is N U²."
 * Ask, joined with commas and a final "and" when there are three or four:
 *   "Find the lateral area in U², the total area in U² and the volume in U³."
 *   "Find the height of the prism in U." | "Find the length of an edge in U."
 *   A single ask or two asks use the same words ("Find the lateral area in U²." / "… and the …").
 *
 * sv.pyramid facts:
 *   "A regular pyramid has a square base with sides of length N U."
 *   "A regular pyramid has a regular hexagonal base with sides of length N U."
 *   "A regular pyramid has an equilateral triangular base with sides of length N U."
 *   then one of "The height of the pyramid is N U." | "The slant height of the pyramid is N U."
 *   | "A lateral edge of the pyramid is N U."
 * Ask, in this order, two to four of them: slant height, height, lateral area, total area, volume.
 *   "Find the slant height in U, the lateral area in U² and the volume in U³."
 *
 * sv.reverse is the prism height reverse (the same base sentence, with the volume instead of the height), or a
 * square pyramid:
 *   base sentence, then "The volume of the pyramid is N U³. Find the height of the pyramid in U."
 *   or "The lateral area of the pyramid is N U². Find the slant height of the pyramid in U."
 * The cube whose total area is given stays on sv.prism.
 *
 * Figure:
 *   Prisms are drawn in an oblique projection with the base in the picture plane at true size (a regular hexagon stays
 *   regular, a right angle of the base stays a right angle) and depth a unit vector D, so a true height is drawn at its
 *   true length. Point ids: b0..b(n-1) around the base, counterclockwise; t0..t(n-1) the top, t_i = b_i + h·D.
 *   The first stated base length is edge b0–b1. A rectangle's second length is b1–b2. A right triangle's right angle
 *   is at b0, the second leg is the edge b2–b0, and the hypotenuse is not labeled. The height, when it is given, is
 *   labeled on a visible lateral edge. A cube labels one base edge and not the height. A prism lateral face is front
 *   when its outward normal has positive dot with D, past a thousandth; base edges are solid, a top edge is dashed
 *   when its face is not front, and a lateral edge is dashed when neither face beside it is front.
 *   Pyramids are drawn in the standard textbook oblique (cabinet) view: the base lies flat, with base point (x, z)
 *   drawn at page (x + k·z·cos θ, k·z·sin θ), k = 1/2 and θ ∈ {30°, 40°, 45°, 150°, 140°, 135°} (receding up-right
 *   or up-left), and the apex a sits straight above the base center o at its true height h (a vertical altitude).
 *   Point ids: b0..b(n-1) around the base, o the center, a the apex, m the midpoint of b0–b1. The base is turned a
 *   quarter turn so the apothem o–m runs horizontally along x at true length (toward the receding side), keeping the
 *   right-angle mark at o a true square and the slant height a–m at true length on the page. Visibility comes from the
 *   parallel-projection back-face test on each lateral face (b_i, b_{i+1}, a); the bottom base is never visible from
 *   above. A base edge is solid when its lateral face is visible and dashed otherwise; a lateral edge is solid when
 *   either face beside it is visible. The altitude a–o and apothem o–m are dashed; slant a–m is solid when given.
 *   The given base edge sits on a visible base edge (not b0–b1), preferring one parallel to x. The given height sits
 *   on a–o if it fits cleanly, otherwise on a vertical true-length copy y0–y1 beside the solid. A given slant height
 *   sits on a–m or a parallel copy z0–z1. A given lateral edge sits on a true-length copy x0–x1. Nothing but a given
 *   length is labeled.
 */
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { GeometryQuestion, GeometryStageId } from '@/content/types'
import type { ErrorPatternId, GeoFigureSpec, GeoPoint, GeoSegment } from '@/shared/types'
import { approxQty, formatQty, formatValue, geoSum, readGeoAnswer, sameGeoValue, type GeoQty } from './answer'
import type { GeoBuilt } from './build'
import { modeOf } from './unit8Build'
import { EXACT_HINT9 } from './unit9Polygons'
import { SOLID_RULE_IDS, SOLID_RULES } from './unit10SolidRules'
import {
  exactStage7,
  finish7,
  int,
  placeLabels7,
  qSay,
  rad,
  setDebug7,
  sqSay,
  squareQ,
  type Stage7,
  type TrapDraft7,
} from './unit7Build'

const INSTRUCTIONS =
  'Give each answer exactly: a whole number, a fraction, or a simplest radical. Two unlike terms are written with a plus. The box takes the number only.'

export const OPENERS = ['', 'Use the figure. ', 'Study the figure. ', 'Look at the figure. '] as const

/** The sum hint. Its example is reserved, and it is not the circle module's π hint. */
export const SUM_HINT10 = 'Two terms, like 43 + 7√11.'

/** No part may have one of these as its answer. The shared gate also refuses 0, 1, 43, 90 and 180. */
export const RESERVED10 = ['0', '1', '43', '43/2', '3√11', '(3√11)/2', '7√11', '43 + 7√11', '90', '180'] as const

const UNITS = ['cm', 'm', 'in', 'ft'] as const
type Unit = (typeof UNITS)[number]

const STAGE_IDS = ['a', 'b', 'c', 'd', 'e'] as const

type PrismBase = 'rectangle' | 'square' | 'right' | 'equilateral' | 'hexagon' | 'cube'
type PyrBase = 'square' | 'hexagon' | 'equilateral'
type PrismAsk = 'lateral' | 'total' | 'volume' | 'height' | 'edge'
type PyrAsk = 'slant' | 'height' | 'lateral' | 'total' | 'volume'
type PyrGiven = 'height' | 'slant' | 'edge' | 'volume' | 'lateral'

let lastWhy = 'no draw'

function fail(why: string): null {
  lastWhy = why
  return null
}

/** Why the last draw was refused (for the hand builders). */
export function lastRefusal(): string {
  return lastWhy
}

function runFinish(o: Parameters<typeof finish7>[0]): GeoBuilt | null {
  let why = ''
  setDebug7((w) => {
    why = w
  })
  try {
    const built = finish7(o)
    if (!built && why) lastWhy = why
    return built
  } finally {
    setDebug7(null)
  }
}

function generate(seed: number, salt: number, make: (rng: Rng) => GeoBuilt | null): GeoBuilt {
  const counts = new Map<string, number>()
  for (let n = 0; n < 160; n++) {
    const rng = makeRng(mixSeed(seed, salt + n * 97))
    const built = make(rng)
    if (built) return built
    const key = lastWhy.split(':')[0]!.slice(0, 70)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  throw new Error(`unit 10 solids seed ${seed} salt ${salt}: ${top.map(([k, v]) => `${v} ${k}`).join(', ')}`)
}

// --- exact quantities -----------------------------------------------------------------------------------------------

const times = (q: GeoQty, k: number): GeoQty => rad(q.n * k, q.d, q.rad)
const over = (q: GeoQty, k: number): GeoQty => rad(q.n, q.d * k, q.rad)

function mulQ(a: GeoQty, b: GeoQty): GeoQty {
  return rad(a.n * b.n, a.d * b.d, a.rad * b.rad)
}

/** Square root of a positive rational n/d. */
function sqrtRat(n: number, d: number): GeoQty | null {
  if (n <= 0 || d <= 0) return null
  return rad(1, d, n * d)
}

function squared(q: GeoQty): GeoQty {
  const [n, d] = squareQ(q)
  return rad(n, d, 1)
}

type Term = GeoQty | readonly GeoQty[]

function isTerms(v: Term): v is readonly GeoQty[] {
  return Array.isArray(v)
}

function textOf(v: Term): string {
  return isTerms(v) ? formatValue(geoSum(v)) : formatQty(v)
}

/** geoSum returns a GeoValue; a trap value is a quantity or the terms of a sum. */
function termOf(v: ReturnType<typeof geoSum>): Term {
  if (v.kind === 'sum') return v.terms
  if (v.kind === 'qty') return v.q
  throw new Error('a sum of areas is not a quantity')
}

function say(v: Term): string {
  return textOf(v)
}

function numOf(q: GeoQty): number {
  return approxQty(q)
}

function same(a: string, b: string): boolean {
  const ra = readGeoAnswer(a, { sum: true })
  const rb = readGeoAnswer(b, { sum: true })
  return ra.ok && rb.ok && sameGeoValue(ra.value, rb.value)
}

function isReserved(text: string): boolean {
  return RESERVED10.some((r) => same(r, text))
}

// --- base measures --------------------------------------------------------------------------------------------------

function eqArea(s: number): GeoQty {
  return rad(s * s, 4, 3)
}

function hexArea(s: number): GeoQty {
  return rad(3 * s * s, 2, 3)
}

/** Slant height from the height: ℓ² = h² + a², a the apothem. */
function slantFromHeight(base: PyrBase, s: number, h: GeoQty): GeoQty | null {
  const [hn, hd] = squareQ(h)
  if (base === 'square') return sqrtRat(4 * hn + s * s * hd, 4 * hd)
  if (base === 'hexagon') return sqrtRat(4 * hn + 3 * s * s * hd, 4 * hd)
  return sqrtRat(12 * hn + s * s * hd, 12 * hd)
}

/** Height from the slant height. */
function heightFromSlant(base: PyrBase, s: number, ell: GeoQty): GeoQty | null {
  const [en, ed] = squareQ(ell)
  if (base === 'square') return sqrtRat(4 * en - s * s * ed, 4 * ed)
  if (base === 'hexagon') return sqrtRat(4 * en - 3 * s * s * ed, 4 * ed)
  return sqrtRat(12 * en - s * s * ed, 12 * ed)
}

/** Lateral edge from the slant height: e² = ℓ² + (s/2)². */
function edgeFromSlant(s: number, ell: GeoQty): GeoQty | null {
  const [en, ed] = squareQ(ell)
  return sqrtRat(4 * en + s * s * ed, 4 * ed)
}

/** Slant height and height from a lateral edge. */
function fromEdge(base: PyrBase, s: number, e: GeoQty): { ell: GeoQty; h: GeoQty } | null {
  const [en, ed] = squareQ(e)
  const ell = sqrtRat(4 * en - s * s * ed, 4 * ed)
  if (!ell) return null
  const h = heightFromSlant(base, s, ell)
  if (!h) return null
  return { ell, h }
}

/** The slant height a student gets by using the radius of the base as its apothem. */
function slantFromRadius(base: PyrBase, s: number, h: GeoQty): GeoQty | null {
  const [hn, hd] = squareQ(h)
  if (base === 'square') return sqrtRat(2 * hn + s * s * hd, 2 * hd)
  if (base === 'hexagon') return sqrtRat(hn + s * s * hd, hd)
  return sqrtRat(3 * hn + s * s * hd, 3 * hd)
}

/** √|h² − a²|: the squares subtracted while finding the hypotenuse. */
function slantSubtracted(base: PyrBase, s: number, h: GeoQty): GeoQty | null {
  const [hn, hd] = squareQ(h)
  if (base === 'square') return sqrtRat(Math.abs(4 * hn - s * s * hd), 4 * hd)
  if (base === 'hexagon') return sqrtRat(Math.abs(4 * hn - 3 * s * s * hd), 4 * hd)
  return sqrtRat(Math.abs(12 * hn - s * s * hd), 12 * hd)
}

/** √(ℓ² + a²): the squares added while finding a leg. */
function heightAdded(base: PyrBase, s: number, ell: GeoQty): GeoQty | null {
  const [en, ed] = squareQ(ell)
  if (base === 'square') return sqrtRat(4 * en + s * s * ed, 4 * ed)
  if (base === 'hexagon') return sqrtRat(4 * en + 3 * s * s * ed, 4 * ed)
  return sqrtRat(12 * en + s * s * ed, 12 * ed)
}

function lateralPyr(p: number, ell: GeoQty): GeoQty {
  return over(mulQ(ell, int(p)), 2)
}

function volumePyr(B: GeoQty, h: GeoQty): GeoQty {
  return over(mulQ(B, h), 3)
}

interface PrismNums {
  p: number
  B: GeoQty
  L: GeoQty
  twoB: GeoQty
  T: Term
  V: GeoQty
  oneBase: Term
}

function prismNums(base: PrismBase, l: number, w: number, c: number, h: number): PrismNums | null {
  let p = 0
  let B: GeoQty
  if (base === 'rectangle') {
    if (l === w) return null
    p = 2 * (l + w)
    B = int(l * w)
  } else if (base === 'square' || base === 'cube') {
    p = 4 * l
    B = int(l * l)
  } else if (base === 'right') {
    if (c * c !== l * l + w * w) return null
    if ((l * w) % 2 !== 0) return null
    p = l + w + c
    B = int((l * w) / 2)
  } else if (base === 'equilateral') {
    p = 3 * l
    B = eqArea(l)
  } else {
    p = 6 * l
    B = hexArea(l)
  }
  const L = int(p * h)
  const twoB = times(B, 2)
  const total = geoSum([L, twoB])
  const V = mulQ(B, int(h))
  const one = geoSum([L, B])
  return { p, B, L, twoB, T: termOf(total), V, oneBase: termOf(one) }
}

interface PyrNums {
  p: number
  B: GeoQty
  h: GeoQty
  ell: GeoQty
  e: GeoQty
  L: GeoQty
  T: Term
  V: GeoQty
  twoBase: Term
}

function pyrNums(base: PyrBase, s: number, h: GeoQty, ell: GeoQty, e: GeoQty): PyrNums | null {
  const p = base === 'hexagon' ? 6 * s : base === 'equilateral' ? 3 * s : 4 * s
  const B = base === 'hexagon' ? hexArea(s) : base === 'equilateral' ? eqArea(s) : int(s * s)
  const L = lateralPyr(p, ell)
  const total = geoSum([L, B])
  const V = volumePyr(B, h)
  const two = geoSum([L, times(B, 2)])
  if (numOf(h) <= 0 || numOf(ell) <= 0 || numOf(e) <= 0) return null
  return {
    p,
    B,
    h,
    ell,
    e,
    L,
    T: termOf(total),
    V,
    twoBase: termOf(two),
  }
}

// --- witnesses (no digits) ------------------------------------------------------------------------------------------

const W = {
  thirdOff: 'You multiplied the base area by the height. A pyramid takes a third of that product.',
  thirdOn: 'You took a third of the base area times the height. A prism fills the whole product.',
  slantForHeight: 'You used the slant height in the volume. The volume takes the height, straight up from the base.',
  heightForSlant: 'You used the height of the pyramid as the slant height. The slant height runs down the middle of a face.',
  thirdLost: 'You divided the volume by the area of the base. The volume is only a third of the base times the height, so take three times the volume first.',
  slantIsHeight: 'That is the slant height. The height goes straight up from the base to the top.',
  noBases: 'That is the lateral area. The total area also counts the two bases.',
  noBase: 'That is the lateral area. The total area also counts the base.',
  fourFaces: 'That counts only the four side faces. The total area of a cube counts the two bases as well.',
  oneBase: 'You counted only one base. A prism has two.',
  twoBases: 'You added two bases. A pyramid has one.',
  edgeForSlant: 'You used a lateral edge as the slant height. The slant height meets the side of the base at a right angle, at its middle.',
  noHalf: 'You left the half off. The lateral area of a regular pyramid is half the perimeter times the slant height.',
  halfOn: 'You took half of the perimeter times the height. A right prism takes all of it: each face is a rectangle.',
  halfVolume: 'You took half of the base area times the height. A prism takes all of it.',
  heightTwice: 'That is twice the height. The volume of a prism is the whole base area times the height, so divide the volume by the base area once.',
  perim: 'You used the perimeter where the area of the base belongs.',
  radius: 'You used the radius of the base where the apothem belongs. The apothem goes to the middle of a side.',
  added: 'You added the squares. That side is a leg, so the squares are subtracted.',
  subtracted: 'You subtracted the squares. That side is the hypotenuse, so the squares are added.',
  notRoot: 'You stopped at the square of the length. Take the square root.',
  edges: 'You divided the total area by twelve, the number of edges. A cube has six faces, so divide by six. That gives the area of one face, and the edge is its square root.',
  faceForEdge: 'That is the area of one face. The edge is its square root.',
  doubledBase: 'You left the half off the area of the triangular base.',
} as const

// --- parts ----------------------------------------------------------------------------------------------------------

interface Draft {
  id: GeometryStageId
  label: string
  answer: Term
  card: string
  nudge: string
  reveal: string[]
  traps: { id: ErrorPatternId; value: Term; witness: string }[]
}

function part(p: Draft, givens: readonly GeoQty[]): Stage7 | null {
  const answerText = textOf(p.answer)
  const seen = new Set<string>()
  const traps: TrapDraft7[] = []
  for (const t of p.traps) {
    const text = textOf(t.value)
    if (text === answerText || seen.has(text)) continue
    if (text.startsWith('-') || text === '0') continue
    seen.add(text)
    traps.push({ id: t.id, stage: p.id, value: t.value, witness: t.witness })
  }
  if (traps.length === 0) return fail('a part has no slip')
  const hint = /\s[-+]\s/.test(answerText) ? SUM_HINT10 : EXACT_HINT9
  const stage = exactStage7({
    id: p.id,
    label: p.label,
    hint,
    answer: p.answer,
    nudge: p.nudge,
    ruleCard: p.card,
    reveal: p.reveal,
    traps,
    givens,
  })
  if (stage.traps.length === 0) return fail('every slip was a given or the answer')
  if (!stage.sum && stage.traps.some((t) => /\s[-+]\s/.test(t.text))) return { ...stage, sum: true, hint: SUM_HINT10 }
  return stage
}

function deliver(
  question: GeometryQuestion,
  title: string,
  prompt: string,
  figure: GeoFigureSpec | null,
  stages: Stage7[],
  givens: readonly GeoQty[],
  lengths: number[],
  params: Record<string, string | number | boolean>,
  rng: Rng,
): GeoBuilt | null {
  if (!figure) return null
  if (stages.some((s) => s.traps.length === 0)) return fail('a part has no slip')
  for (const s of stages) if (isReserved(s.answerText)) return fail(`answer ${s.answerText} is reserved`)
  const texts = stages.map((s) => s.answerText)
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) if (same(texts[i]!, texts[j]!)) return fail('two parts share an answer')
  }
  const givenTexts = givens.map((g) => formatQty(g))
  for (const s of stages) {
    if (givenTexts.some((g) => same(g, s.answerText))) return fail(`${s.answerText} is a given`)
  }
  const eligible: { id: ErrorPatternId; stage: GeometryStageId }[] = []
  stages.forEach((s, i) => {
    const later = texts.slice(i + 1)
    for (const t of s.traps) {
      if (givenTexts.some((g) => same(g, t.text))) continue
      if (later.some((a) => same(a, t.text))) continue
      eligible.push({ id: t.id, stage: s.id })
    }
  })
  if (eligible.length === 0) return fail('no slip to promise')
  const pick = eligible[rng.int(0, eligible.length - 1)]!
  return runFinish({
    question,
    prompt,
    figure,
    stages,
    lengths,
    title,
    instructions: INSTRUCTIONS,
    params,
    cards: SOLID_RULES,
    promise: [pick.id],
    promiseStage: pick.stage,
  })
}

// --- wording --------------------------------------------------------------------------------------------------------

const sqFact = (u: Unit) => `${u}²`
const cuFact = (u: Unit) => `${u}³`
const askLen = (u: Unit) => (u === 'in' ? 'inches' : u)
const askArea = (u: Unit) => (u === 'in' ? 'square inches' : `${u}²`)
const askVol = (u: Unit) => (u === 'in' ? 'cubic inches' : `${u}³`)

function joinAsk(phrases: string[]): string {
  if (phrases.length === 1) return `Find the ${phrases[0]}.`
  if (phrases.length === 2) return `Find the ${phrases[0]} and the ${phrases[1]}.`
  return `Find the ${phrases.slice(0, -1).join(', the ')} and the ${phrases[phrases.length - 1]}.`
}

function prismFact(base: PrismBase, l: number, w: number, h: number, u: Unit, reverse: boolean): string {
  if (base === 'cube') return reverse ? '' : `A cube has edges of length ${l} ${u}.`
  const shape =
    base === 'rectangle'
      ? `rectangular bases that are ${l} ${u} by ${w} ${u}`
      : base === 'square'
        ? `square bases with sides of length ${l} ${u}`
        : base === 'right'
          ? `right triangular bases with legs ${l} ${u} and ${w} ${u}`
          : base === 'equilateral'
            ? `equilateral triangular bases with sides of length ${l} ${u}`
            : `regular hexagonal bases with sides of length ${l} ${u}`
  if (reverse) return `A right prism has ${shape}.`
  return `A right prism has ${shape}, and the height of the prism is ${h} ${u}.`
}

function pyrFact(base: PyrBase, s: number, u: Unit): string {
  const shape =
    base === 'square'
      ? `a square base with sides of length ${s} ${u}`
      : base === 'hexagon'
        ? `a regular hexagonal base with sides of length ${s} ${u}`
        : `an equilateral triangular base with sides of length ${s} ${u}`
  return `A regular pyramid has ${shape}.`
}

const PRISM_ARIA: Record<PrismBase, string> = {
  rectangle: 'A right prism with rectangular bases.',
  square: 'A right prism with square bases.',
  right: 'A right prism with triangular bases.',
  equilateral: 'A right prism with triangular bases.',
  hexagon: 'A right prism with hexagonal bases.',
  cube: 'A cube.',
}

const PYR_ARIA: Record<PyrBase, string> = {
  square: 'A regular pyramid with a square base.',
  hexagon: 'A regular pyramid with a hexagonal base.',
  equilateral: 'A regular pyramid with a triangular base.',
}

// --- the figure -----------------------------------------------------------------------------------------------------

interface Pt {
  x: number
  y: number
}

interface Pose {
  alpha: number
  turn: number
  flip: boolean
}

const DEG = Math.PI / 180

function rot(p: Pt, deg: number): Pt {
  const t = deg * DEG
  const c = Math.cos(t)
  const s = Math.sin(t)
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }
}

function refl(p: Pt): Pt {
  return { x: p.x, y: -p.y }
}

function dir(deg: number): Pt {
  return { x: Math.cos(deg * DEG), y: Math.sin(deg * DEG) }
}

function reachOf(verts: Pt[]): number {
  return Math.max(...verts.map((p) => Math.hypot(p.x, p.y)))
}

/** Angle in degrees, from 0 to 90, between an edge and the depth. 0 means the face is flat on the page. */
function angleBetween(e: Pt, d: Pt): number {
  const cross = Math.abs(e.x * d.y - e.y * d.x)
  const sin = cross / ((Math.hypot(e.x, e.y) * Math.hypot(d.x, d.y)) || 1)
  return (Math.asin(Math.min(1, sin)) * 180) / Math.PI
}

function outward(verts: Pt[], i: number): Pt {
  const n = verts.length
  const a = verts[i]!
  const b = verts[(i + 1) % n]!
  let nx = b.y - a.y
  let ny = -(b.x - a.x)
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  if (nx * mx + ny * my < 0) {
    nx = -nx
    ny = -ny
  }
  const L = Math.hypot(nx, ny) || 1
  return { x: nx / L, y: ny / L }
}

function frontOf(verts: Pt[], D: Pt): boolean[] {
  return verts.map((_, i) => {
    const n = outward(verts, i)
    return n.x * D.x + n.y * D.y > 1e-3
  })
}

function baseVerts(kind: PrismBase | PyrBase, l: number, w: number): Pt[] {
  if (kind === 'rectangle' || kind === 'square' || kind === 'cube') {
    const ww = kind === 'rectangle' ? w : l
    return [
      { x: -l / 2, y: -ww / 2 },
      { x: l / 2, y: -ww / 2 },
      { x: l / 2, y: ww / 2 },
      { x: -l / 2, y: ww / 2 },
    ]
  }
  if (kind === 'right') {
    const gx = l / 3
    const gy = w / 3
    return [
      { x: -gx, y: -gy },
      { x: l - gx, y: -gy },
      { x: -gx, y: w - gy },
    ]
  }
  if (kind === 'equilateral') {
    const H = (l * Math.sqrt(3)) / 2
    const ap = H / 3
    return [
      { x: -l / 2, y: -ap },
      { x: l / 2, y: -ap },
      { x: 0, y: H - ap },
    ]
  }
  return [240, 300, 0, 60, 120, 180].map((d) => ({ x: l * Math.cos(d * DEG), y: l * Math.sin(d * DEG) }))
}

/** Oblique (cabinet) foreshortening factor for pyramids. */
export const PYR_OBLIQUE_K = 0.5

/** Oblique depth angles in degrees: 30°, 40°, 45° receding up-right; 150°, 140°, 135° receding up-left. */
export const PYR_OBLIQUE_THETAS = [30, 40, 45, 150, 140, 135] as const

export type PyrTheta = (typeof PYR_OBLIQUE_THETAS)[number]

interface PyrPose {
  theta: PyrTheta
}

function pyrPoseOf(rng: Rng): PyrPose {
  return { theta: rng.pick(PYR_OBLIQUE_THETAS) }
}

function handPyrPoses(): PyrPose[] {
  return PYR_OBLIQUE_THETAS.map((theta) => ({ theta }))
}

function poseOf(rng: Rng): Pose {
  return { alpha: rng.int(0, 359), turn: rng.int(0, 359), flip: rng.chance(0.5) }
}

/** Enough poses that a hand-worked solid finds a page where every label sits clear. */
function handPoses(): Pose[] {
  const out: Pose[] = []
  for (const alpha of [22, 35, 48, 63, 78, 108, 124, 141, 158, 198, 214, 236, 255, 286, 312, 338]) {
    for (const turn of [0, 17, 40, 73, 110, 155, 210, 260]) {
      for (const flip of [false, true]) out.push({ alpha, turn, flip })
    }
  }
  return out
}

interface LabelOn {
  from: string
  to: string
  text: string
}

function drawFigure(
  points: GeoPoint[],
  segments: GeoSegment[],
  labels: LabelOn[],
  right: { vertex: string; from: string; to: string } | null,
  aria: string,
): GeoFigureSpec | null {
  const labeled = new Set(labels.map((l) => `${l.from}>${l.to}`))
  const segs = segments.map((s) => {
    const hit = labels.find((l) => l.from === s.from && l.to === s.to)
    return hit ? { ...s, label: hit.text } : s
  })
  // A label the caller asked for has to land on a segment that was actually drawn.
  if (labels.some((l) => !segs.some((s) => s.from === l.from && s.to === l.to && s.label === l.text))) return fail('missing label segment')
  if (labeled.size !== labels.length) return fail('repeated label')
  const spec: GeoFigureSpec = {
    ariaLabel: aria,
    points,
    segments: segs,
    ...(right ? { angles: [{ vertex: right.vertex, from: right.from, to: right.to, right: true }] } : {}),
  }
  const placed = placeLabels7(spec, [])
  if (!placed) return fail('labels')
  return placed
}

function proportion(verts: Pt[], h: number): boolean {
  const reach = reachOf(verts)
  if (!(reach > 0) || !(h > 0)) return false
  const ratio = h / reach
  return ratio >= 0.38 && ratio <= 4.25
}

function projectPrism(verts: Pt[], h: number, pose: Pose): { base: Pt[]; D: Pt } | null {
  if (!proportion(verts, h)) return fail('proportion')
  let base = verts.map((p) => rot(p, pose.turn))
  let D = dir(pose.alpha)
  if (pose.flip) {
    base = base.map(refl)
    D = refl(D)
  }
  for (let i = 0; i < base.length; i++) {
    const a = base[i]!
    const b = base[(i + 1) % base.length]!
    if (angleBetween({ x: b.x - a.x, y: b.y - a.y }, D) < 12) return fail('flat face')
  }
  return { base, D }
}

/** True when p lies inside or on the boundary of the convex CCW polygon poly. */
function pointInOrOnPoly(p: Pt, poly: readonly Pt[]): boolean {
  const n = poly.length
  for (let i = 0; i < n; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % n]!
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    if (cross < -1e-6) return false
  }
  return true
}

/** Back-face test for parallel projection: lateral face i is (b[i], b[(i+1)%n], apex) in outward CCW order. */
function pyramidFrontOf(base: readonly Pt[], apex: Pt): boolean[] {
  const n = base.length
  return base.map((a, i) => {
    const b = base[(i + 1) % n]!
    return (b.x - a.x) * (apex.y - a.y) - (b.y - a.y) * (apex.x - a.x) > 1e-6
  })
}

function projectPyramid(verts: Pt[], h: number, pose: PyrPose): { base: Pt[]; apex: Pt; front: boolean[] } | null {
  if (!proportion(verts, h)) return fail('proportion')
  const radT = pose.theta * DEG
  const kx = PYR_OBLIQUE_K * Math.cos(radT)
  const ky = PYR_OBLIQUE_K * Math.sin(radT)
  // Turn the base a quarter turn so edge 0's apothem runs horizontally along x (toward the receding side),
  // keeping the right-angle mark at o a true square and the slant height a–m at true length on a visible face.
  const turned: Pt[] = kx >= 0 ? verts.map((p) => ({ x: -p.y, y: p.x })) : verts.map((p) => ({ x: p.y, y: -p.x }))
  // Cabinet oblique view: base point (x, z) maps to page (x + k·z·cos θ, k·z·sin θ); +y is up in GeoFigure.
  const base: Pt[] = turned.map((p) => ({ x: p.x + kx * p.y, y: ky * p.y }))
  const apex: Pt = { x: 0, y: h }
  if (pointInOrOnPoly(apex, base)) return fail('apex in base')
  const m = { x: (base[0]!.x + base[1]!.x) / 2, y: (base[0]!.y + base[1]!.y) / 2 }
  const dot = apex.x * m.x + apex.y * m.y
  const scale = Math.hypot(apex.x, apex.y) * Math.hypot(m.x, m.y)
  if (scale === 0 || Math.abs(dot) / scale > 1e-6) return fail('right angle')
  const front = pyramidFrontOf(base, apex)
  if (!front.some(Boolean) || front.every(Boolean)) return fail('visibility')
  return { base, apex, front }
}

function pt(id: string, p: Pt): GeoPoint {
  return { id, x: p.x, y: p.y, label: '' }
}

function prismFigure(
  kind: PrismBase,
  l: number,
  w: number,
  h: number,
  pose: Pose,
  labelHeight: boolean,
  labelEdge: boolean,
  aria: string,
): GeoFigureSpec | null {
  const verts = baseVerts(kind, l, w)
  const projected = projectPrism(verts, h, pose)
  if (!projected) return null
  const { base, D } = projected
  const n = base.length
  const top = base.map((p) => ({ x: p.x + h * D.x, y: p.y + h * D.y }))
  const drawn = Math.hypot(top[0]!.x - base[0]!.x, top[0]!.y - base[0]!.y)
  if (Math.abs(drawn - h) > 1e-6) return fail('height length')
  const front = frontOf(base, D)
  const points: GeoPoint[] = []
  for (let i = 0; i < n; i++) points.push(pt(`b${i}`, base[i]!))
  for (let i = 0; i < n; i++) points.push(pt(`t${i}`, top[i]!))
  const segments: GeoSegment[] = []
  for (let i = 0; i < n; i++) segments.push({ from: `b${i}`, to: `b${(i + 1) % n}` })
  for (let i = 0; i < n; i++) segments.push({ from: `t${i}`, to: `t${(i + 1) % n}`, dashed: !front[i] })
  for (let i = 0; i < n; i++) {
    const prev = front[(i - 1 + n) % n]!
    const here = front[i]!
    segments.push({ from: `b${i}`, to: `t${i}`, dashed: !prev && !here })
  }
  const labels: LabelOn[] = []
  if (labelEdge) {
    if (kind === 'rectangle') {
      labels.push({ from: 'b0', to: 'b1', text: String(l) }, { from: 'b1', to: 'b2', text: String(w) })
    } else if (kind === 'right') {
      // The second leg is drawn b2→b0, the same edge as b0–b2.
      labels.push({ from: 'b0', to: 'b1', text: String(l) }, { from: 'b2', to: 'b0', text: String(w) })
    } else if (kind === 'hexagon' || kind === 'equilateral') {
      labels.push({ from: 'b1', to: 'b2', text: String(l) })
    } else {
      labels.push({ from: 'b0', to: 'b1', text: String(l) })
    }
  }
  if (labelHeight) {
    let at = -1
    for (let i = 0; i < n; i++) {
      const prev = front[(i - 1 + n) % n]!
      const here = front[i]!
      const touchesRight = kind === 'right' ? i === 0 : kind === 'rectangle' || kind === 'square' ? i === 0 : false
      if ((prev || here) && !touchesRight) {
        at = i
        break
      }
    }
    if (at < 0) {
      for (let i = 0; i < n; i++) {
        const prev = front[(i - 1 + n) % n]!
        const here = front[i]!
        if (prev || here) {
          at = i
          break
        }
      }
    }
    if (at < 0) return fail('no visible height')
    labels.push({ from: `b${at}`, to: `t${at}`, text: String(h) })
  }
  const right =
    kind === 'right'
      ? { vertex: 'b0', from: 'b1', to: 'b2' }
      : kind === 'rectangle' || kind === 'square' || kind === 'cube'
        ? { vertex: 'b0', from: 'b1', to: 'b3' }
        : null
  return drawFigure(points, segments, labels, right, aria)
}

interface SegPt {
  a: Pt
  b: Pt
}

function distPointSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l2 = dx * dx + dy * dy || 1
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function sameSeg(a: Pt, b: Pt, o: SegPt): boolean {
  const near = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-6
  return (near(a, o.a) && near(b, o.b)) || (near(a, o.b) && near(b, o.a))
}

/** Model-unit room for a label on the clearer side of a segment. */
function roomOf(a: Pt, b: Pt, obstacles: SegPt[]): number {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  let best = 0
  for (const sign of [1, -1]) {
    const probe = { x: mx + (-dy / len) * sign * 0.2, y: my + (dx / len) * sign * 0.2 }
    let gap = Infinity
    for (const o of obstacles) {
      if (sameSeg(a, b, o)) continue
      gap = Math.min(gap, distPointSeg(probe, o.a, o.b))
    }
    best = Math.max(best, gap)
  }
  return best
}

/** A parallel copy of from→to, just outside the solid, of the same length. */
function witnessOf(from: Pt, to: Pt, solid: Pt[], sign: 1 | -1, pad: number): { p: Pt; q: Pt } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const nx = -uy * sign
  const ny = ux * sign
  let support = -Infinity
  for (const p of solid) support = Math.max(support, p.x * nx + p.y * ny)
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  const shift = support - (mid.x * nx + mid.y * ny) + pad
  const c = { x: mid.x + nx * shift, y: mid.y + ny * shift }
  return {
    p: { x: c.x - ux * (len / 2), y: c.y - uy * (len / 2) },
    q: { x: c.x + ux * (len / 2), y: c.y + uy * (len / 2) },
  }
}

function pyramidFigure(
  kind: PyrBase,
  s: number,
  hNum: number,
  pose: PyrPose,
  show: { edge: string; height: string; slant: string; lateral: string; lateralLen: number },
  aria: string,
): GeoFigureSpec | null {
  const verts = baseVerts(kind, s, s)
  const projected = projectPyramid(verts, hNum, pose)
  if (!projected) return null
  const { base, apex, front } = projected
  const n = base.length
  const m = { x: (base[0]!.x + base[1]!.x) / 2, y: (base[0]!.y + base[1]!.y) / 2 }
  const o = { x: 0, y: 0 }
  const solid: Pt[] = [...base, apex, o, m]
  const obstacles: SegPt[] = []
  for (let i = 0; i < n; i++) obstacles.push({ a: base[i]!, b: base[(i + 1) % n]! })
  for (let i = 0; i < n; i++) obstacles.push({ a: apex, b: base[i]! })
  obstacles.push({ a: apex, b: o }, { a: o, b: m })
  if (show.slant) obstacles.push({ a: apex, b: m })
  // Edge 0 carries the apothem; label a visible base edge, preferring one parallel to x (true length).
  const baseCandidates: number[] = []
  for (let i = 1; i < n; i++) {
    if (front[i]) baseCandidates.push(i)
  }
  if (baseCandidates.length === 0) return fail('no visible base edge')
  baseCandidates.sort((i, j) => {
    const horiz = (k: number) => Math.abs(base[k]!.y - base[(k + 1) % n]!.y) < 1e-6
    if (horiz(i) !== horiz(j)) return horiz(i) ? -1 : 1
    return roomOf(base[j]!, base[(j + 1) % n]!, obstacles) - roomOf(base[i]!, base[(i + 1) % n]!, obstacles)
  })
  // Picture length of a lateral edge is foreshortened, so the number goes on a true-length copy.
  // The copy takes the direction of a visible lateral edge.
  const lateralDir = [...Array(n).keys()].sort((i, j) => {
    const hidden = (k: number) => !front[(k - 1 + n) % n] && !front[k]
    if (hidden(i) !== hidden(j)) return hidden(i) ? 1 : -1
    return roomOf(apex, base[j]!, obstacles) - roomOf(apex, base[i]!, obstacles)
  })[0]!
  const pad = Math.max(1.25, s * 0.22, hNum * 0.14)
  const heightModes: Array<'seg' | 1 | -1 | 0> = show.height ? ['seg', 1, -1] : [0]
  const slantModes: Array<'seg' | 1 | -1 | 0> = show.slant ? ['seg', 1, -1] : [0]
  const lateralSides: Array<1 | -1 | 0> = show.lateral ? [1, -1] : [0]
  const right = { vertex: 'o', from: 'm', to: 'a' }
  for (const hs of heightModes) {
    for (const sm of slantModes) {
      for (const lat of lateralSides) {
        for (const baseAt of baseCandidates) {
          const points: GeoPoint[] = [pt('o', o), pt('a', apex), pt('m', m)]
          for (let i = 0; i < n; i++) points.push(pt(`b${i}`, base[i]!))
          const segments: GeoSegment[] = []
          for (let i = 0; i < n; i++) segments.push({ from: `b${i}`, to: `b${(i + 1) % n}`, dashed: !front[i] })
          for (let i = 0; i < n; i++) {
            const prev = front[(i - 1 + n) % n]!
            const here = front[i]!
            segments.push({ from: 'a', to: `b${i}`, dashed: !prev && !here })
          }
          segments.push({ from: 'a', to: 'o', dashed: true })
          segments.push({ from: 'o', to: 'm', dashed: true })
          if (show.slant) segments.push({ from: 'a', to: 'm' })
          const labels: LabelOn[] = []
          if (show.edge) labels.push({ from: `b${baseAt}`, to: `b${(baseAt + 1) % n}`, text: show.edge })
          if (hs === 'seg') labels.push({ from: 'a', to: 'o', text: show.height })
          else if (hs !== 0) {
            const w = witnessOf(o, apex, solid, hs, pad)
            points.push(pt('y0', w.p), pt('y1', w.q))
            segments.push({ from: 'y0', to: 'y1' })
            labels.push({ from: 'y0', to: 'y1', text: show.height })
          }
          if (sm === 'seg') labels.push({ from: 'a', to: 'm', text: show.slant })
          else if (sm !== 0) {
            const w = witnessOf(apex, m, solid, sm, pad)
            points.push(pt('z0', w.p), pt('z1', w.q))
            segments.push({ from: 'z0', to: 'z1' })
            labels.push({ from: 'z0', to: 'z1', text: show.slant })
          }
          if (lat !== 0) {
            const dx = base[lateralDir]!.x - apex.x
            const dy = base[lateralDir]!.y - apex.y
            const pic = Math.hypot(dx, dy) || 1
            const end = { x: apex.x + (dx / pic) * show.lateralLen, y: apex.y + (dy / pic) * show.lateralLen }
            const w = witnessOf(apex, end, solid, lat, pad)
            points.push(pt('x0', w.p), pt('x1', w.q))
            segments.push({ from: 'x0', to: 'x1' })
            labels.push({ from: 'x0', to: 'x1', text: show.lateral })
          }
          const figure = drawFigure(points, segments, labels, right, aria)
          if (figure) return figure
        }
      }
    }
  }
  return fail('labels')
}

// --- assembling a problem -------------------------------------------------------------------------------------------

interface PrismSpec {
  base: PrismBase
  l: number
  w: number
  c: number
  h: number
  ask: readonly PrismAsk[]
  reverse: boolean
  unit: Unit
  opener: string
}

function apothemOf(base: PyrBase, s: number): GeoQty {
  if (base === 'square') return rad(s, 2, 1)
  if (base === 'hexagon') return rad(s, 2, 3)
  return rad(s, 6, 3)
}

function prismBaseLine(spec: PrismSpec, nums: PrismNums): string {
  if (spec.base === 'rectangle') return `B = ${spec.l} · ${spec.w} = ${qSay(nums.B)}.`
  if (spec.base === 'square' || spec.base === 'cube') return `B = ${spec.l}² = ${qSay(nums.B)}.`
  if (spec.base === 'right') return `B = ½ · ${spec.l} · ${spec.w} = ${qSay(nums.B)}.`
  if (spec.base === 'equilateral') return `B = (√3/4) · ${spec.l}² = ${qSay(nums.B)}.`
  return `B = (3√3/2) · ${spec.l}² = ${qSay(nums.B)}.`
}

function pyrBaseExpr(base: PyrBase, s: number): string {
  if (base === 'square') return `${s}²`
  if (base === 'equilateral') return `(√3/4) · ${s}²`
  return `(3√3/2) · ${s}²`
}

function pyrBaseLine(base: PyrBase, s: number, B: GeoQty): string {
  return `B = ${pyrBaseExpr(base, s)} = ${qSay(B)}.`
}

function buildPrism(spec: PrismSpec, pose: Pose, rng: Rng): GeoBuilt | null {
  const nums = prismNums(spec.base, spec.l, spec.w, spec.c, spec.h)
  if (!nums) return fail('measures')
  const u = spec.unit
  const givens: GeoQty[] = []
  const lengths: number[] = []
  let prompt = ''
  if (spec.reverse && spec.ask.length === 1 && spec.ask[0] === 'edge') {
    if (isTerms(nums.T)) return fail('cube total')
    const T = textOf(nums.T)
    prompt = `${spec.opener}The total area of a cube is ${T} ${sqFact(u)}. Find the length of an edge in ${askLen(u)}.`
    givens.push(nums.T)
    lengths.push(nums.T.n / nums.T.d)
  } else if (spec.reverse && spec.ask.length === 1 && spec.ask[0] === 'height') {
    const V = textOf(nums.V)
    prompt = `${spec.opener}${prismFact(spec.base, spec.l, spec.w, spec.h, u, true)} The volume of the prism is ${V} ${cuFact(u)}. Find the height of the prism in ${askLen(u)}.`
    givens.push(int(spec.l), nums.V)
    if (spec.w) givens.push(int(spec.w))
    lengths.push(spec.l, spec.w, spec.c)
  } else {
    const phrases = spec.ask.map((kind) =>
      kind === 'lateral'
        ? `lateral area in ${askArea(u)}`
        : kind === 'total'
          ? `total area in ${askArea(u)}`
          : `volume in ${askVol(u)}`,
    )
    prompt = `${spec.opener}${prismFact(spec.base, spec.l, spec.w, spec.h, u, false)} ${joinAsk(phrases)}`
    givens.push(int(spec.l))
    if (spec.base === 'rectangle' || spec.base === 'right') givens.push(int(spec.w))
    if (spec.base !== 'cube') givens.push(int(spec.h))
    lengths.push(spec.l, spec.w, spec.h, spec.c)
  }
  const labelEdge = !(spec.reverse && spec.ask[0] === 'edge')
  const labelHeight = !spec.reverse && spec.base !== 'cube'
  const figure = prismFigure(spec.base, spec.l, spec.w, spec.h, pose, labelHeight, labelEdge, PRISM_ARIA[spec.base])
  const answerByKind: Record<PrismAsk, Term> = {
    lateral: nums.L,
    total: nums.T,
    volume: nums.V,
    height: int(spec.h),
    edge: int(spec.l),
  }
  const laterHas = (i: number, v: Term) => {
    const t = textOf(v)
    return spec.ask.slice(i + 1).some((k) => same(textOf(answerByKind[k]!), t))
  }
  let baseShown = false
  const drafts: Draft[] = []
  for (let i = 0; i < spec.ask.length; i++) {
    const kind = spec.ask[i]!
    const id = STAGE_IDS[i]!
    if (kind === 'height') {
      const h = int(spec.h)
      baseShown = true
      drafts.push({
        id,
        label: 'Height',
        answer: h,
        card: SOLID_RULE_IDS.prismVolume,
        nudge: 'Divide the volume by the area of the base.',
        reveal: [
          prismBaseLine(spec, nums),
          `V = B · h gives ${qSay(nums.V)} = ${qSay(nums.B)} · h, so h = ${qSay(h)}.`,
        ],
        traps: [
          { id: 'geo_prism_volume_third', value: int(spec.h * 3), witness: W.thirdOn },
          { id: 'geo_half_applied', value: int(spec.h * 2), witness: W.heightTwice },
          { id: 'geo_perimeter_for_area', value: over(nums.V, nums.p), witness: W.perim },
          // A triangular base whose half was left off is twice as big, so the height comes out half as tall.
          ...(spec.base === 'right' || spec.base === 'equilateral'
            ? [{ id: 'geo_area_not_halved' as const, value: over(int(spec.h), 2), witness: W.doubledBase }]
            : []),
        ],
      })
    } else if (kind === 'edge') {
      const s = int(spec.l)
      const Tq = nums.T
      if (isTerms(Tq)) return fail('cube total')
      const Tn = Tq.n
      const Td = Tq.d
      const fourFaces = sqrtRat(Tn, 4 * Td)
      const fiveFaces = sqrtRat(Tn, 5 * Td)
      if (!fourFaces || !fiveFaces) return fail('cube edge trap')
      const face = over(Tq, 6)
      drafts.push({
        id,
        label: 'Edge',
        answer: s,
        card: SOLID_RULE_IDS.prismTotal,
        nudge: 'The total area is six times the area of one face. Divide by six and take the square root.',
        reveal: [`T = 6s² gives ${qSay(Tq)} = 6s², so s² = ${qSay(face)} and s = ${qSay(s)}.`],
        traps: [
          { id: 'trig_side_not_rooted', value: over(Tq, 6), witness: W.faceForEdge },
          { id: 'geo_bases_left_off', value: fourFaces, witness: W.fourFaces },
          { id: 'geo_prism_one_base', value: fiveFaces, witness: W.oneBase },
          { id: 'geo_cube_edges_for_faces', value: over(Tq, 12), witness: W.edges },
        ],
      })
    } else if (kind === 'lateral') {
      const pLeaks = laterHas(i, int(nums.p))
      const hypLine =
        spec.base === 'right' && !pLeaks && !laterHas(i, int(spec.c))
          ? [`Hypotenuse c = ${spec.c}, so p = ${spec.l} + ${spec.w} + ${spec.c} = ${nums.p}.`]
          : []
      drafts.push({
        id,
        label: 'Lateral area',
        answer: nums.L,
        card: SOLID_RULE_IDS.prismLateral,
        nudge: 'Multiply the perimeter of one base by the height of the prism.',
        reveal: [
          ...hypLine,
          pLeaks ? `L = p · h = ${say(nums.L)}.` : `L = p · h = ${nums.p} · ${spec.h} = ${say(nums.L)}.`,
        ],
        traps: [
          { id: 'geo_half_applied', value: over(nums.L, 2), witness: W.halfOn },
          { id: 'geo_perimeter_for_area', value: int(nums.p), witness: W.perim },
        ],
      })
    } else if (kind === 'total') {
      const bLeaks = laterHas(i, nums.B)
      const lLeaks = laterHas(i, nums.L)
      const bLine = !baseShown && !bLeaks ? [prismBaseLine(spec, nums)] : []
      if (bLine.length) baseShown = true
      const lExpr = lLeaks ? `${nums.p} · ${spec.h}` : qSay(nums.L)
      const bExpr = bLeaks ? 'B' : qSay(nums.B)
      drafts.push({
        id,
        label: 'Total area',
        answer: nums.T,
        card: SOLID_RULE_IDS.prismTotal,
        nudge: 'Add the area of both bases to the lateral area.',
        reveal: [...bLine, `T = L + 2B = ${lExpr} + 2 · ${bExpr} = ${say(nums.T)}.`],
        traps: [
          { id: 'geo_bases_left_off', value: nums.L, witness: W.noBases },
          { id: 'geo_prism_one_base', value: nums.oneBase, witness: W.oneBase },
        ],
      })
    } else {
      const bLine = !baseShown ? [prismBaseLine(spec, nums)] : []
      baseShown = true
      const traps: Draft['traps'] = [
        { id: 'geo_prism_volume_third', value: over(nums.V, 3), witness: W.thirdOn },
        { id: 'geo_perimeter_for_area', value: nums.L, witness: W.perim },
      ]
      if (spec.base === 'right' || spec.base === 'equilateral') {
        traps.push({ id: 'geo_area_not_halved', value: times(nums.V, 2), witness: W.doubledBase })
      } else {
        traps.push({ id: 'geo_half_applied', value: over(nums.V, 2), witness: W.halfVolume })
      }
      drafts.push({
        id,
        label: 'Volume',
        answer: nums.V,
        card: SOLID_RULE_IDS.prismVolume,
        nudge: 'Multiply the area of one base by the height of the prism.',
        reveal: [...bLine, `V = B · h = ${qSay(nums.B)} · ${spec.h} = ${say(nums.V)}.`],
        traps,
      })
    }
  }
  const stages: Stage7[] = []
  for (const d of drafts) {
    const stage = part(d, givens.filter((g) => g.n !== 0))
    if (!stage) return null
    stages.push(stage)
  }
  const question: GeometryQuestion = spec.ask.some((k) => k === 'volume' || k === 'height') ? 'solidVolume' : 'solidArea'
  return deliver(question, 'Prisms', prompt, figure, stages, givens.filter((g) => g.n > 0), lengths.filter((n) => n > 0), {
    base: spec.base,
    ask: spec.ask.join('+'),
    given: spec.reverse ? (spec.ask[0] === 'edge' ? 'total' : 'volume') : 'height',
    unit: u,
    reverse: spec.reverse,
  }, rng)
}

interface PyrSpec {
  base: PyrBase
  s: number
  given: PyrGiven
  h: GeoQty
  ell: GeoQty
  e: GeoQty
  ask: readonly PyrAsk[]
  unit: Unit
  opener: string
}

function buildPyramid(spec: PyrSpec, pose: PyrPose, rng: Rng): GeoBuilt | null {
  const nums = pyrNums(spec.base, spec.s, spec.h, spec.ell, spec.e)
  if (!nums) return fail('measures')
  const asked = new Set(spec.ask)
  if (asked.has('total') && asked.has('volume') && same(textOf(nums.T), textOf(nums.V))) return fail('total equals volume')
  const u = spec.unit
  const hNum = numOf(spec.h)
  const show = {
    edge: String(spec.s),
    height: spec.given === 'height' ? textOf(spec.h) : '',
    slant: spec.given === 'slant' ? textOf(spec.ell) : '',
    lateral: spec.given === 'edge' ? textOf(spec.e) : '',
    lateralLen: spec.given === 'edge' ? numOf(spec.e) : 0,
  }
  // A reverse problem states an area or a volume, not the length it asks for, and the figure labels only the base.
  if (spec.given === 'volume' || spec.given === 'lateral') {
    show.height = ''
    show.slant = ''
    show.lateral = ''
  }
  const figure = pyramidFigure(spec.base, spec.s, hNum, pose, show, PYR_ARIA[spec.base])
  const givens: GeoQty[] = [int(spec.s)]
  const lengths = [spec.s]
  let fact = `${spec.opener}${pyrFact(spec.base, spec.s, u)}`
  if (spec.given === 'height') {
    fact += ` The height of the pyramid is ${textOf(spec.h)} ${u}.`
    givens.push(spec.h)
    if (spec.h.rad === 1 && spec.h.d === 1) lengths.push(spec.h.n)
  } else if (spec.given === 'slant') {
    fact += ` The slant height of the pyramid is ${textOf(spec.ell)} ${u}.`
    givens.push(spec.ell)
    if (spec.ell.rad === 1 && spec.ell.d === 1) lengths.push(spec.ell.n)
  } else if (spec.given === 'edge') {
    fact += ` A lateral edge of the pyramid is ${textOf(spec.e)} ${u}.`
    givens.push(spec.e)
    if (spec.e.rad === 1 && spec.e.d === 1) lengths.push(spec.e.n)
  } else if (spec.given === 'volume') {
    fact += ` The volume of the pyramid is ${textOf(nums.V)} ${cuFact(u)}.`
    givens.push(nums.V)
  } else {
    fact += ` The lateral area of the pyramid is ${textOf(nums.L)} ${sqFact(u)}.`
    givens.push(nums.L)
  }
  const phrases = spec.ask.map((kind) =>
    kind === 'slant'
      ? `slant height in ${askLen(u)}`
      : kind === 'height'
        ? spec.ask.length === 1
          ? `height of the pyramid in ${askLen(u)}`
          : `height in ${askLen(u)}`
        : kind === 'lateral'
          ? `lateral area in ${askArea(u)}`
          : kind === 'total'
            ? `total area in ${askArea(u)}`
            : `volume in ${askVol(u)}`,
  )
  const prompt = `${fact} ${joinAsk(phrases)}`
  const answerByKind: Record<PyrAsk, Term> = {
    slant: spec.ell,
    height: spec.h,
    lateral: nums.L,
    total: nums.T,
    volume: nums.V,
  }
  const laterHas = (i: number, v: Term) => {
    const t = textOf(v)
    return spec.ask.slice(i + 1).some((k) => same(textOf(answerByKind[k]!), t))
  }
  let baseShown = false
  const drafts: Draft[] = []
  for (let i = 0; i < spec.ask.length; i++) {
    const kind = spec.ask[i]!
    const id = STAGE_IDS[i]!
    if (kind === 'slant') {
      // Each slip belongs to the way this slant height is found: from the height (the slant is the hypotenuse), from
      // a lateral edge (the slant is a leg beside half a base edge), or from the lateral area (no square roots).
      const traps: Draft['traps'] = []
      let reveal: string[]
      if (spec.given === 'lateral') {
        traps.push({ id: 'geo_area_not_halved', value: over(spec.ell, 2), witness: W.noHalf })
        const halfP = over(int(nums.p), 2)
        reveal = [
          `L = ½ · p · ℓ gives ${qSay(nums.L)} = ½ · ${nums.p} · ℓ.`,
          `So ℓ = ${qSay(nums.L)} ÷ ${qSay(halfP)} = ${qSay(spec.ell)}.`,
        ]
      } else if (spec.given === 'edge') {
        traps.push({ id: 'trig_side_not_rooted', value: squared(spec.ell), witness: W.notRoot })
        const wrongA = edgeFromSlant(spec.s, spec.e)
        if (wrongA) traps.push({ id: 'trig_pythag_added', value: wrongA, witness: W.added })
        const half = rad(spec.s, 2, 1)
        const ell2 = squared(spec.ell)
        const mid = laterHas(i, ell2) ? '' : ` = ${qSay(ell2)}`
        reveal = [`Use ℓ² = e² − (s/2)² = ${sqSay(spec.e)} − ${sqSay(half)}${mid}, so ℓ = ${qSay(spec.ell)}.`]
      } else {
        traps.push({ id: 'trig_side_not_rooted', value: squared(spec.ell), witness: W.notRoot })
        const wrongS = slantSubtracted(spec.base, spec.s, spec.h)
        const wrongR = slantFromRadius(spec.base, spec.s, spec.h)
        if (wrongS) traps.push({ id: 'trig_pythag_subtracted', value: wrongS, witness: W.subtracted })
        if (wrongR) traps.push({ id: 'geo_apothem_for_radius', value: wrongR, witness: W.radius })
        const a = apothemOf(spec.base, spec.s)
        const ell2 = squared(spec.ell)
        const mid = laterHas(i, ell2) ? '' : ` = ${qSay(ell2)}`
        reveal = [
          ...(laterHas(i, a) ? [] : [`Apothem a = ${qSay(a)}.`]),
          `Use ℓ² = h² + a² = ${sqSay(spec.h)} + ${sqSay(a)}${mid}, so ℓ = ${qSay(spec.ell)}.`,
        ]
      }
      drafts.push({
        id,
        label: 'Slant height',
        answer: spec.ell,
        card:
          spec.given === 'lateral'
            ? SOLID_RULE_IDS.pyramidLateral
            : spec.given === 'edge'
              ? SOLID_RULE_IDS.lateralEdge
              : SOLID_RULE_IDS.slant,
        nudge:
          spec.given === 'lateral'
            ? 'The lateral area is half the perimeter of the base times the slant height. Divide the lateral area by half the perimeter.'
            : spec.given === 'edge'
              ? 'The slant height is a leg. Its other leg is half a base edge, and the lateral edge is the hypotenuse. Subtract the squares, then take the square root.'
              : 'The slant height is the hypotenuse of the height and the apothem. Add the squares, then take the square root.',
        reveal,
        traps,
      })
    } else if (kind === 'height') {
      const traps: Draft['traps'] = []
      let reveal: string[]
      if (spec.given === 'volume') {
        // h = 3V / B, so no square root is taken: the slips are the third and the perimeter in place of the base.
        traps.push({ id: 'geo_pyramid_volume_not_third', value: over(spec.h, 3), witness: W.thirdLost })
        traps.push({ id: 'geo_perimeter_for_area', value: over(times(nums.V, 3), nums.p), witness: W.perim })
        const threeV = times(nums.V, 3)
        baseShown = true
        reveal = [
          pyrBaseLine(spec.base, spec.s, nums.B),
          `V = ⅓ · B · h gives h = 3V ÷ B = ${qSay(threeV)} ÷ ${qSay(nums.B)} = ${qSay(spec.h)}.`,
        ]
      } else {
        traps.push({ id: 'trig_side_not_rooted', value: squared(spec.h), witness: W.notRoot })
        const added = heightAdded(spec.base, spec.s, spec.ell)
        if (added) traps.push({ id: 'trig_pythag_added', value: added, witness: W.added })
        if (spec.given !== 'edge') traps.push({ id: 'geo_slant_for_height', value: spec.ell, witness: W.slantIsHeight })
        const a = apothemOf(spec.base, spec.s)
        const h2 = squared(spec.h)
        const mid = laterHas(i, h2) ? '' : ` = ${qSay(h2)}`
        reveal = [
          ...(laterHas(i, a) ? [] : [`Apothem a = ${qSay(a)}.`]),
          `Use h² = ℓ² − a² = ${sqSay(spec.ell)} − ${sqSay(a)}${mid}, so h = ${qSay(spec.h)}.`,
        ]
      }
      drafts.push({
        id,
        label: 'Height',
        answer: spec.h,
        card: spec.given === 'volume' ? SOLID_RULE_IDS.pyramidVolume : SOLID_RULE_IDS.slant,
        nudge:
          spec.given === 'volume'
            ? 'Multiply the volume by three and divide by the area of the base.'
            : 'The height is a leg. Subtract the square of the apothem from the square of the slant height, then take the square root.',
        reveal,
        traps,
      })
    } else if (kind === 'lateral') {
      const sides = spec.base === 'hexagon' ? 6 : spec.base === 'equilateral' ? 3 : 4
      const pExpr = laterHas(i, int(nums.p)) ? `(${sides} · ${spec.s})` : `${nums.p}`
      drafts.push({
        id,
        label: 'Lateral area',
        answer: nums.L,
        card: SOLID_RULE_IDS.pyramidLateral,
        nudge: 'Take half the perimeter of the base times the slant height.',
        reveal: [`L = ½ · p · ℓ = ½ · ${pExpr} · ${qSay(spec.ell)} = ${qSay(nums.L)}.`],
        traps: [
          { id: 'geo_area_not_halved', value: times(nums.L, 2), witness: W.noHalf },
          { id: 'geo_height_for_slant', value: lateralPyr(nums.p, spec.h), witness: W.heightForSlant },
          { id: 'geo_lateral_edge_for_slant', value: lateralPyr(nums.p, spec.e), witness: W.edgeForSlant },
        ],
      })
    } else if (kind === 'total') {
      const bLeaks = laterHas(i, nums.B)
      const lLeaks = laterHas(i, nums.L)
      const bLine = !baseShown && !bLeaks ? [pyrBaseLine(spec.base, spec.s, nums.B)] : []
      if (bLine.length) baseShown = true
      const lExpr = lLeaks ? `½ · ${nums.p} · ${qSay(spec.ell)}` : qSay(nums.L)
      const bExpr = bLeaks ? pyrBaseExpr(spec.base, spec.s) : qSay(nums.B)
      const totalLine =
        isTerms(nums.T) && !bLeaks && !lLeaks
          ? `T = L + B = ${say(nums.T)}.`
          : `T = L + B = ${lExpr} + ${bExpr} = ${say(nums.T)}.`
      drafts.push({
        id,
        label: 'Total area',
        answer: nums.T,
        card: SOLID_RULE_IDS.pyramidTotal,
        nudge: 'Add the one base to the lateral area.',
        reveal: [...bLine, totalLine],
        traps: [
          { id: 'geo_bases_left_off', value: nums.L, witness: W.noBase },
          { id: 'geo_pyramid_two_bases', value: nums.twoBase, witness: W.twoBases },
          { id: 'geo_area_not_halved', value: termOf(geoSum([times(nums.L, 2), nums.B])), witness: W.noHalf },
        ],
      })
    } else {
      const bLine = !baseShown ? [pyrBaseLine(spec.base, spec.s, nums.B)] : []
      baseShown = true
      drafts.push({
        id,
        label: 'Volume',
        answer: nums.V,
        card: SOLID_RULE_IDS.pyramidVolume,
        nudge: 'Take one third of the base area times the height of the pyramid.',
        reveal: [...bLine, `V = ⅓ · B · h = ⅓ · ${qSay(nums.B)} · ${qSay(spec.h)} = ${qSay(nums.V)}.`],
        traps: [
          { id: 'geo_pyramid_volume_not_third', value: times(nums.V, 3), witness: W.thirdOff },
          { id: 'geo_slant_for_height', value: volumePyr(nums.B, spec.ell), witness: W.slantForHeight },
        ],
      })
    }
  }
  const stages: Stage7[] = []
  for (const d of drafts) {
    const stage = part(d, givens)
    if (!stage) return null
    stages.push(stage)
  }
  const question: GeometryQuestion =
    spec.ask.includes('volume') || spec.given === 'volume' ? 'solidVolume' : 'solidArea'
  const title = spec.given === 'volume' || spec.given === 'lateral' ? 'Working backwards' : 'Regular pyramids'
  return deliver(question, title, prompt, figure, stages, givens, lengths, {
    base: spec.base,
    ask: spec.ask.join('+'),
    given: spec.given,
    unit: u,
    reverse: spec.given === 'volume' || spec.given === 'lateral',
  }, rng)
}

// --- random problems ------------------------------------------------------------------------------------------------

const TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [6, 8, 10],
  [9, 12, 15],
  [12, 16, 20],
  [15, 20, 25],
  [5, 12, 13],
  [10, 24, 26],
  [7, 24, 25],
  [8, 15, 17],
  [16, 30, 34],
  [9, 40, 41],
  [20, 21, 29],
  [12, 35, 37],
  [12, 16, 20],
  [18, 24, 30],
  [7, 24, 25],
]

const PRISM_BASES = ['square', 'rectangle', 'right', 'equilateral', 'hexagon', 'cube'] as const
const PRISM_ASKS = ['three', 'lateral', 'total', 'volume', 'height', 'cubeEdge'] as const
const PYR_BASES = ['square', 'hexagon', 'equilateral'] as const
const PYR_GIVEN = ['height', 'slant', 'edge'] as const
const PYR_EXTRAS: readonly (readonly PyrAsk[])[] = [
  ['lateral'],
  ['total'],
  ['volume'],
  ['lateral', 'total'],
  ['lateral', 'volume'],
  ['total', 'volume'],
  ['lateral', 'total', 'volume'],
]
const PYR_ORDER: readonly PyrAsk[] = ['slant', 'height', 'lateral', 'total', 'volume']
const REVERSE_KINDS = ['prismHeight', 'pyramidHeight', 'pyramidSlant'] as const

function scene(rng: Rng): { unit: Unit; opener: string } {
  return { unit: rng.pick(UNITS), opener: rng.pick(OPENERS) }
}

function rollPrism(seed: number, rng: Rng): PrismSpec | null {
  const askMode = modeOf(seed, 12, PRISM_ASKS)
  let base: PrismBase = modeOf(seed, 11, PRISM_BASES)
  if (askMode === 'cubeEdge') base = 'cube'
  if (askMode === 'height' && base === 'cube') base = modeOf(seed, 13, ['square', 'rectangle', 'right', 'equilateral', 'hexagon'] as const)
  const { unit, opener } = scene(rng)
  let l = rng.int(4, 15)
  let w = 0
  let c = 0
  let h = rng.int(4, 18)
  if (base === 'rectangle') {
    l = rng.int(3, 14)
    w = rng.int(3, 14)
    if (w === l) w = l === 14 ? 3 : l + 1
  } else if (base === 'right') {
    const t = TRIPLES[rng.int(0, TRIPLES.length - 1)]!
    l = rng.chance(0.5) ? t[0] : t[1]
    w = l === t[0] ? t[1] : t[0]
    c = t[2]
  } else if (base === 'cube') {
    h = l
  } else if (base === 'square' && h === l) {
    h = l === 18 ? 4 : l + 1
  }
  const ask: PrismAsk[] =
    askMode === 'three'
      ? ['lateral', 'total', 'volume']
      : askMode === 'lateral'
        ? ['lateral']
        : askMode === 'total'
          ? ['total']
          : askMode === 'volume'
            ? ['volume']
            : askMode === 'height'
              ? ['height']
              : ['edge']
  // Lateral area 90 is a real answer of one hand-worked prism, and the shared gate reserves 90, so a generated
  // problem never asks for 90 itself.
  const nums = prismNums(base, l, w, c, h)
  if (!nums) return null
  if (ask.some((k) => k === 'lateral') && textOf(nums.L) === '90') return null
  return { base, l, w, c, h, ask, reverse: askMode === 'height' || askMode === 'cubeEdge', unit, opener }
}

/** Largest square-free radicand a textbook answer carries here. */
const MAX_RAD10 = 50

/** A length she finds with the Pythagorean theorem: a whole number or a whole multiple of a small root. */
function tidyLength(q: GeoQty): boolean {
  return q.d === 1 && q.rad <= MAX_RAD10
}

/** An area or a volume: every term under a small root. */
function tidyTerm(v: Term): boolean {
  return (isTerms(v) ? v : [v]).every((q) => q.rad <= MAX_RAD10)
}

/**
 * The height and the slant height are whole multiples of small roots, and so is every area and volume she is asked.
 * Without this an equilateral base with an odd edge gives heights like (7√141)/6.
 */
function tidyPyramid(nums: PyrNums, ask: readonly PyrAsk[]): boolean {
  if (!tidyLength(nums.h) || !tidyLength(nums.ell)) return false
  if (ask.includes('lateral') && !tidyTerm(nums.L)) return false
  if (ask.includes('total') && !tidyTerm(nums.T)) return false
  if (ask.includes('volume') && !tidyTerm(nums.V)) return false
  return true
}

/**
 * The base edge. A square or a hexagon takes an even edge and an equilateral triangle an edge of 6, 12 or 18, so the
 * apothem squared is a whole number and the Pythagorean lengths come out whole or as simple roots.
 */
function pyrEdge(base: PyrBase, rng: Rng): number {
  return base === 'equilateral' ? 6 * rng.int(1, 3) : 2 * rng.int(2, 8)
}

function rollLengths(base: PyrBase, given: 'height' | 'slant' | 'edge', rng: Rng): { s: number; h: GeoQty; ell: GeoQty; e: GeoQty } | null {
  const s = pyrEdge(base, rng)
  if (given === 'height') {
    const h = int(rng.int(3, 18))
    const ell = slantFromHeight(base, s, h)
    if (!ell) return null
    const e = edgeFromSlant(s, ell)
    if (!e) return null
    return { s, h, ell, e }
  }
  if (given === 'slant') {
    const least = base === 'hexagon' ? Math.ceil((s * Math.sqrt(3)) / 2) + 1 : Math.ceil(s / 2) + 1
    const ell = int(rng.int(least, least + 14))
    const h = heightFromSlant(base, s, ell)
    if (!h) return null
    const e = edgeFromSlant(s, ell)
    if (!e) return null
    return { s, h, ell, e }
  }
  const least = Math.ceil((s * Math.SQRT2) / 2) + 1
  const e = int(rng.int(Math.max(least, Math.ceil(s / 2) + 1), Math.max(least, Math.ceil(s / 2) + 1) + 12))
  const got = fromEdge(base, s, e)
  if (!got) return null
  return { s, h: got.h, ell: got.ell, e }
}

function pyrAsk(given: 'height' | 'slant' | 'edge', extra: readonly PyrAsk[]): PyrAsk[] {
  const missing: PyrAsk[] = given === 'height' ? ['slant'] : given === 'slant' ? ['height'] : ['slant', 'height']
  let extras = [...extra]
  if (missing.length + extras.length > 4) extras = extras.filter((k) => k !== 'total')
  const wanted = new Set<PyrAsk>([...missing, ...extras])
  return PYR_ORDER.filter((k) => wanted.has(k))
}

function rollPyramid(seed: number, rng: Rng): PyrSpec | null {
  const base = modeOf(seed, 21, PYR_BASES)
  let given = modeOf(seed, 22, PYR_GIVEN)
  // Lateral edges are given on square bases only. An equilateral base takes its height instead: few whole slant
  // heights over an equilateral base leave a tidy height, so slant-given problems there would keep repeating.
  if (base !== 'square' && given === 'edge') given = base === 'equilateral' ? 'height' : 'slant'
  const extra = PYR_EXTRAS[makeRng(mixSeed(seed, 23)).int(0, PYR_EXTRAS.length - 1)]!
  const lengths = rollLengths(base, given, rng)
  if (!lengths) return null
  const ask = pyrAsk(given, extra)
  const nums = pyrNums(base, lengths.s, lengths.h, lengths.ell, lengths.e)
  if (!nums || !tidyPyramid(nums, ask)) return null
  const { unit, opener } = scene(rng)
  return { base, s: lengths.s, given, h: lengths.h, ell: lengths.ell, e: lengths.e, ask, unit, opener }
}

function rollReverse(seed: number, rng: Rng): PrismSpec | PyrSpec | null {
  const kind = modeOf(seed, 31, REVERSE_KINDS)
  const { unit, opener } = scene(rng)
  if (kind === 'prismHeight') {
    const base = modeOf(seed, 32, ['square', 'rectangle', 'right', 'equilateral', 'hexagon'] as const)
    let l = rng.int(4, 14)
    let w = 0
    let c = 0
    const h = rng.int(3, 16)
    if (base === 'rectangle') {
      l = rng.int(3, 12)
      w = rng.int(3, 12)
      if (w === l) w = l === 12 ? 3 : l + 1
    } else if (base === 'right') {
      const t = TRIPLES[rng.int(0, TRIPLES.length - 1)]!
      l = t[0]
      w = t[1]
      c = t[2]
    } else if (base === 'square') {
      // A square prism whose height equals the edge is a cube; this ask is the height, so keep them apart.
      if (h === l) l = l === 14 ? 4 : l + 1
    }
    return { base, l, w, c, h, ask: ['height'], reverse: true, unit, opener }
  }
  const s = rng.int(4, 14)
  if (kind === 'pyramidHeight') {
    const h = int(rng.int(3, 16))
    const ell = slantFromHeight('square', s, h)
    if (!ell) return null
    const e = edgeFromSlant(s, ell)
    if (!e) return null
    return { base: 'square', s, given: 'volume', h, ell, e, ask: ['height'], unit, opener }
  }
  const least = Math.ceil(s / 2) + 1
  const ell = int(rng.int(least, least + 12))
  const h = heightFromSlant('square', s, ell)
  if (!h) return null
  const e = edgeFromSlant(s, ell)
  if (!e) return null
  return { base: 'square', s, given: 'lateral', h, ell, e, ask: ['slant'], unit, opener }
}

export function drawPrism(seed: number): GeoBuilt {
  return generate(seed, 41, (rng) => {
    const spec = rollPrism(seed, rng)
    if (!spec) return fail('roll')
    return buildPrism(spec, poseOf(rng), rng)
  })
}

export function drawPyramid(seed: number): GeoBuilt {
  return generate(seed, 51, (rng) => {
    const spec = rollPyramid(seed, rng)
    if (!spec) return fail('roll')
    return buildPyramid(spec, pyrPoseOf(rng), rng)
  })
}

export function drawReverse(seed: number): GeoBuilt {
  return generate(seed, 61, (rng) => {
    const spec = rollReverse(seed, rng)
    if (!spec) return fail('roll')
    if ('reverse' in spec) return buildPrism(spec, poseOf(rng), rng)
    return buildPyramid(spec, pyrPoseOf(rng), rng)
  })
}

// --- hand-worked problems -------------------------------------------------------------------------------------------

export interface HandPrism {
  base: PrismBase
  l: number
  w?: number
  c?: number
  h?: number
  ask: readonly PrismAsk[]
  reverse?: boolean
  unit?: Unit
  opener?: string
}

export function handPrism(spec: HandPrism): GeoBuilt {
  const full: PrismSpec = {
    base: spec.base,
    l: spec.l,
    w: spec.w ?? 0,
    c: spec.c ?? (spec.base === 'right' ? Math.round(Math.hypot(spec.l, spec.w ?? 0)) : 0),
    h: spec.h ?? spec.l,
    ask: spec.ask,
    reverse: spec.reverse ?? false,
    unit: spec.unit ?? 'cm',
    opener: spec.opener ?? '',
  }
  // A fixed stream picks which slip is promised; the pose is what the retries vary.
  const rng = makeRng(mixSeed(full.l * 100 + full.w * 10 + full.h, spec.ask.length + (spec.reverse ? 8 : 1)))
  const counts = new Map<string, number>()
  for (const pose of handPoses()) {
    const built = buildPrism(full, pose, rng)
    if (built) return built
    const key = lastWhy.slice(0, 420)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  throw new Error(`hand prism ${spec.base} ${spec.l}: ${top.map(([k, n]) => `${n}× ${k}`).join('\n')}`)
}

export interface HandPyramid {
  base: PyrBase
  s: number
  given: PyrGiven
  /** The given length when it is a whole number: the height, the slant height, or the lateral edge. */
  n?: number
  /** True height, when the given is not the height (a reverse volume still needs it). */
  h?: number
  /** True slant height, when the given is the lateral area. */
  ell?: number
  ask: readonly PyrAsk[]
  unit?: Unit
  opener?: string
}

export function handPyramid(spec: HandPyramid): GeoBuilt {
  const unit = spec.unit ?? 'cm'
  const opener = spec.opener ?? ''
  let h: GeoQty
  let ell: GeoQty
  let e: GeoQty
  if (spec.given === 'height' || spec.given === 'volume') {
    h = int(spec.h ?? spec.n ?? 0)
    const s = slantFromHeight(spec.base, spec.s, h)
    const edge = s ? edgeFromSlant(spec.s, s) : null
    if (!s || !edge) throw new Error(`hand pyramid has no slant`)
    ell = s
    e = edge
  } else if (spec.given === 'slant' || spec.given === 'lateral') {
    ell = int(spec.ell ?? spec.n ?? 0)
    const height = heightFromSlant(spec.base, spec.s, ell)
    const edge = edgeFromSlant(spec.s, ell)
    if (!height || !edge) throw new Error(`hand pyramid has no height`)
    h = height
    e = edge
  } else {
    e = int(spec.n ?? 0)
    const got = fromEdge(spec.base, spec.s, e)
    if (!got) throw new Error(`hand pyramid has no height from the edge`)
    h = got.h
    ell = got.ell
  }
  const full: PyrSpec = { base: spec.base, s: spec.s, given: spec.given, h, ell, e, ask: spec.ask, unit, opener }
  const rng = makeRng(mixSeed(spec.s * 50 + (spec.n ?? 0), spec.ask.length + 3))
  const counts = new Map<string, number>()
  for (const pose of handPyrPoses()) {
    const built = buildPyramid(full, pose, rng)
    if (built) return built
    const key = lastWhy.slice(0, 420)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  throw new Error(`hand pyramid ${spec.base} ${spec.s} ${spec.given}: ${top.map(([k, n]) => `${n}× ${k}`).join('\n')}`)
}
