/**
 * Later two-column proofs: gpf.triangles and gpf.quads (honors geometry, end of Unit 5) and gpf.similar (end of
 * Unit 6). Seventeen proofs are written out in `laterProofSkeletons.ts`; the letters, the shape of the figure, its turn,
 * and whether one row asks for its statement come from the seed. Six points at most, one part a row.
 *
 * What the problem prints:
 *   prompt      Given: FACT[, FACT]. [In the figure, WORDS.] Prove: FACT.
 *   a part      label "Reason for row N", note "Statement: FACT", answered with a reason from the bank; or
 *               label "Statement for row N", a note that describes the reason in other words, and four FACTs.
 *   FACT        AB ≅ CD | ∠ABC ≅ ∠DEF | ∠A ≅ ∠B | △ABC ≅ △DEF | △ABC ~ △DEF | AB ∥ CD | AB ⊥ CD |
 *               ∠ABC is a right angle | M is the midpoint of AB |
 *               ABCD is a parallelogram, a rectangle or a rhombus |
 *               AB/CD = EF/GH | AB · CD = EF · GH
 *   worked line Row N: FACT. [Reason: LABEL.] SENTENCES
 *   figure      points with coordinates; a tick, an arc, a square or an arrow only on what is given.
 */
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { GeometryAnswer } from '@/content/types'
import type { ErrorPatternId, GeoAngleMark, GeoFigureSpec, GeoPoint, GeoSegment } from '@/shared/types'
import type { GeoBuilt } from './build'
import { containsAnswer, stageDisplay, stageIdAt } from './grade'
import { LATER_RULE_IDS } from './laterProofRules'
import { QUAD_SKELETONS, SIMILAR_SKELETONS, TRIANGLE_SKELETONS, type Places, type Pt, type RowSpec, type Skeleton } from './laterProofSkeletons'
import { laterSwapsFor, reasonLabel, reasonWitness, type ReasonId } from './reasons'
import { LETTERS, pickLetters } from './unit4Geom'
import { figureIssues, figureLayout } from './unit5Layout'
import { settlePointSides } from './unit6Build'
import { turned } from './unit6Geom'
import { centerOf, pointOf } from './unit7Build'
import { modeOf } from './unit8Build'

const ATTEMPTS = 160
const REASON_HINT = 'Pick the reason that lets you write this row.'
const CHOICE_HINT = 'Pick the statement that belongs in this row.'
const CHOICE_NUDGE = 'A statement can be true and still belong somewhere else in the proof. Pick the one you can get from the rows above in a single step.'

/** Reasons that many classes use for the same step, by the reason this proof shows first. */
const TWINS: Partial<Record<ReasonId, { also: ReasonId; says: string }>> = {
  'thm-perp-adj': { also: 'thm-right-cong', says: '“All right angles are congruent” is accepted too, because perpendicular lines make right angles.' },
  'prop-cross': { also: 'eq-mul', says: '“Multiplication property of equality” is accepted too, because multiplying both sides by the two bottom lengths does the same thing.' },
}

/** Words that six random letters, or five and the fixed M, must not spell as the name of an angle, a triangle or a quadrilateral. */
const NO_WORDS = /ANUS|PUBE|SCAB|NEGR|GYP|FAG|GAY|FAT|HAG|PUS|GUN|RAPE|CUN|CUM|BUM|FUC|FUQ|WTF|ARSE|FART|CRAP|TURD|NUDE|DAGO|DRUG|SHAT|STAB|DEAF|PERV|SPAZ|TARD|WEEP|DUNG|HATE|DEAD/

// --- facts, in the letters of the skeleton ------------------------------------------------------------------

type Fact =
  | { k: 'seg' | 'par' | 'perp'; a: string; b: string }
  | { k: 'ang' | 'cong' | 'sim'; a: string; b: string }
  | { k: 'ratio' | 'product'; w: [string, string, string, string] }
  | { k: 'word' }

export function readFact(text: string): Fact {
  const t = text.replace(/[{}]/g, '')
  let m = /^([A-Z]{2}) (≅|∥|⊥) ([A-Z]{2})$/.exec(t)
  if (m) return { k: m[2] === '≅' ? 'seg' : m[2] === '∥' ? 'par' : 'perp', a: m[1]!, b: m[3]! }
  m = /^∠([A-Z]+) ≅ ∠([A-Z]+)$/.exec(t)
  if (m) return { k: 'ang', a: m[1]!, b: m[2]! }
  m = /^△([A-Z]{3}) (≅|~) △([A-Z]{3})$/.exec(t)
  if (m) return { k: m[2] === '≅' ? 'cong' : 'sim', a: m[1]!, b: m[3]! }
  m = /^([A-Z]{2})(\/| · )([A-Z]{2}) = ([A-Z]{2})\2([A-Z]{2})$/.exec(t)
  if (m) return { k: m[2] === '/' ? 'ratio' : 'product', w: [m[1]!, m[3]!, m[4]!, m[5]!] }
  return { k: 'word' }
}

const seg = (s: string) => [...s].sort().join('')
const angle = (s: string) => (s.length === 3 ? `${s[1]}:${seg(`${s[0]}${s[2]}`)}` : s)
const both = (p: string, q: string) => [p, q].sort().join('|')

/** One key for every way to write the same fact: turned around, or with a proportion's terms traded. */
export function factKey(text: string): string {
  const f = readFact(text)
  switch (f.k) {
    case 'seg':
    case 'par':
    case 'perp':
      return `${f.k} ${both(seg(f.a), seg(f.b))}`
    case 'ang':
      return `ang ${both(angle(f.a), angle(f.b))}`
    case 'cong':
    case 'sim': {
      const way = (a: string, b: string) => [...a].map((ch, i) => `${ch}${b[i]!}`).sort().join('-')
      return `${f.k} ${both(way(f.a, f.b), way(f.b, f.a))}`
    }
    case 'ratio':
      // a/b = c/d says ad = bc, whatever way the proportion is turned.
      return `ratio ${both(both(seg(f.w[0]), seg(f.w[3])), both(seg(f.w[1]), seg(f.w[2])))}`
    case 'product':
      return `product ${both(both(seg(f.w[0]), seg(f.w[1])), both(seg(f.w[2]), seg(f.w[3])))}`
    case 'word':
      return text
  }
}

const len = (at: Places, s: string) => Math.hypot(at[s[0]!]!.x - at[s[1]!]!.x, at[s[0]!]!.y - at[s[1]!]!.y)
const deg = (r: number) => (r * 180) / Math.PI
const heading = (p: Pt, q: Pt) => Math.atan2(q.y - p.y, q.x - p.x)

/** An angle in degrees, 0 to 180. A one-letter name is looked up in `corners`. */
function measure(at: Places, name: string, corners: Record<string, string>): number {
  const s = name.length === 1 ? corners[name] : name
  if (!s) throw new Error(`angle ${name} is not a corner of this figure`)
  const d = Math.abs(deg(heading(at[s[1]!]!, at[s[0]!]!) - heading(at[s[1]!]!, at[s[2]!]!))) % 360
  return d > 180 ? 360 - d : d
}

/**
 * How far the figure is from this fact: 0 when it holds, 1 when anyone can see that it does not (a ratio of lengths off
 * by about an eighth, or an angle off by 8°). Null for a fact in words.
 */
export function gap(text: string, at: Places, corners: Record<string, string> = {}): number | null {
  const f = readFact(text)
  const ratio = (p: number, q: number) => Math.abs(Math.log(p / q)) / 0.12
  const lean = (s: string, t: string, off: number) => {
    const d = Math.abs(deg(heading(at[s[0]!]!, at[s[1]!]!) - heading(at[t[0]!]!, at[t[1]!]!))) % 180
    return Math.min(Math.abs(d - off), Math.abs(d - 180 - off), Math.abs(d + 180 - off)) / 8
  }
  const pairs = (a: string, b: string) => [[0, 1], [1, 2], [0, 2]].map(([i, j]) => Math.log(len(at, a[i!]! + a[j!]!) / len(at, b[i!]! + b[j!]!)))
  switch (f.k) {
    case 'seg':
      return ratio(len(at, f.a), len(at, f.b))
    case 'par':
      return lean(f.a, f.b, 0)
    case 'perp':
      return lean(f.a, f.b, 90)
    case 'ang':
      return Math.abs(measure(at, f.a, corners) - measure(at, f.b, corners)) / 8
    case 'cong':
      return Math.max(...pairs(f.a, f.b).map(Math.abs)) / 0.12
    case 'sim': {
      const r = pairs(f.a, f.b)
      return (Math.max(...r) - Math.min(...r)) / 0.12
    }
    case 'ratio':
      return ratio(len(at, f.w[0]) * len(at, f.w[3]), len(at, f.w[1]) * len(at, f.w[2]))
    case 'product':
      return ratio(len(at, f.w[0]) * len(at, f.w[1]), len(at, f.w[2]) * len(at, f.w[3]))
    case 'word':
      return null
  }
}

// --- the figure ---------------------------------------------------------------------------------------------

/** The rows and the true choices hold, the false ones are plainly false, and each triangle is easy to read. */
function checkPlaces(sk: Skeleton, at: Places): void {
  const corners = sk.corners ?? {}
  const holds = (say: string) => {
    const g = gap(say, at, corners)
    if (g !== null && g > 1e-6) throw new Error(`${sk.id}: ${say} is not true of the figure`)
  }
  for (const row of sk.rows) {
    holds(row.say)
    for (const offer of row.ask?.offers ?? []) {
      if (offer.is === 'true') holds(offer.say)
      else if ((gap(offer.say, at, corners) ?? 0) < 1) throw new Error(`${sk.id}: ${offer.say} looks true`)
    }
  }
  for (const t of sk.triangles) {
    const angles = [`${t[2]}${t[0]}${t[1]}`, t, `${t[1]}${t[2]}${t[0]}`].map((name) => measure(at, name, corners))
    if (Math.min(...angles) < 20) throw new Error(`${sk.id}: triangle ${t} is thin`)
    if (!sk.rightTriangles?.includes(t) && angles.some((a) => Math.abs(a - 90) < 6)) throw new Error(`${sk.id}: triangle ${t} looks right-angled`)
  }
}

type Rename = (text: string) => string

function drawFigure(sk: Skeleton, at: Places, name: Rename): GeoFigureSpec {
  const id = (key: string) => name(`{${key}}`)
  const keys = Object.keys(at)
  const center = centerOf(keys.map((key) => at[key]!))
  const points: GeoPoint[] = keys.map((key) => pointOf(id(key), at[key]!, center))
  const ends = (s: string) => ({ from: id(s[0]!), to: id(s[1]!) })
  // A tick on a piece of a longer segment draws that piece on its own, so the mark sits in the middle of the piece.
  const segments: GeoSegment[] = []
  const ticks = new Map((sk.ticks ?? []).map(([s, n]) => [seg(s), n]))
  for (const s of sk.segments) {
    const n = ticks.get(seg(s))
    ticks.delete(seg(s))
    segments.push(n ? { ...ends(s), ticks: n } : ends(s))
  }
  for (const [s, n] of ticks) segments.push({ ...ends(s), ticks: n })
  const mark = (s: string) => ({ vertex: id(s[1]!), from: id(s[0]!), to: id(s[2]!) })
  const angles: GeoAngleMark[] = [
    ...(sk.arcs ?? []).map(([s, n]) => ({ ...mark(s), marks: n })),
    ...(sk.rights ?? []).map((s) => ({ ...mark(s), right: true })),
  ]
  return {
    ariaLabel: name(sk.words),
    points,
    segments,
    ...(sk.parallel ? { lines: sk.parallel.map((s) => ({ through: [id(s[0]!), id(s[1]!)] as [string, string], arrows: 1 as const })) } : {}),
    ...(angles.length ? { angles } : {}),
  }
}

/** No letter on a line or on another letter, no two points too close to tell apart, no arc hidden by a letter. */
function checkFigure(figure: GeoFigureSpec): void {
  const issues = figureIssues(figure)
  if (issues.length) throw new Error(`figure: ${issues[0]}`)
  const lay = figureLayout(figure)
  if (lay.height > 380) throw new Error('figure: too tall')
  const spot = (p: GeoPoint) => ({ x: lay.sx(p.x), y: lay.sy(p.y) })
  figure.points.forEach((p, i) => {
    for (const q of figure.points.slice(i + 1)) {
      if (Math.hypot(spot(p).x - spot(q).x, spot(p).y - spot(q).y) < 34) throw new Error('figure: two points are close together')
    }
  })
  for (const { kind, box } of lay.marks) {
    if (kind === 'arrow' && figure.points.map(spot).some((p) => p.x > box.l - 6 && p.x < box.r + 6 && p.y > box.t - 6 && p.y < box.b + 6)) {
      throw new Error('figure: an arrow mark is on a point')
    }
  }
  for (const mark of figure.angles ?? []) {
    const v = spot(figure.points.find((p) => p.id === mark.vertex)!)
    for (const label of lay.labels) {
      const nearest = { x: Math.min(Math.max(v.x, label.l), label.r), y: Math.min(Math.max(v.y, label.t), label.b) }
      const reach = mark.right ? 18 : 26
      const inside = [mark.from, mark.to].map((other) => {
        const o = spot(figure.points.find((p) => p.id === other)!)
        return { x: o.x - v.x, y: o.y - v.y }
      }) as [Pt, Pt]
      const d = { x: (label.l + label.r) / 2 - v.x, y: (label.t + label.b) / 2 - v.y }
      const turn = (p: Pt, q: Pt) => p.x * q.y - p.y * q.x
      const between = turn(inside[0], d) * turn(inside[0], inside[1]) > 0 && turn(inside[1], d) * turn(inside[1], inside[0]) > 0
      if (between && Math.hypot(nearest.x - v.x, nearest.y - v.y) < reach) throw new Error('figure: a letter covers an angle mark')
    }
  }
}

// --- the parts ----------------------------------------------------------------------------------------------

function cardFor(why: ReasonId, sk: Skeleton): string {
  switch (why) {
    case 'given':
      return sk.plan
    case 'cong-refl':
    case 'thm-vertical':
      return LATER_RULE_IDS.shared
    case 'thm-isos':
      return LATER_RULE_IDS.base
    case 'thm-alt-int':
    case 'thm-alt-int-conv':
    case 'post-corr':
      return LATER_RULE_IDS.converse
    case 'thm-cpctc':
      return LATER_RULE_IDS.cpctc
    case 'def-midpoint':
    case 'def-perp':
    case 'thm-right-cong':
      return LATER_RULE_IDS.defs
    case 'thm-perp-adj':
    case 'thm-adj-perp':
      return LATER_RULE_IDS.perp
    case 'def-rect':
    case 'def-rhombus':
      return LATER_RULE_IDS.special
    case 'def-pgm':
    case 'thm-pgm-sides':
    case 'thm-pgm-angles':
    case 'thm-pgm-diag':
    case 'thm-test-pair':
    case 'thm-test-diag':
      return sk.plan === LATER_RULE_IDS.special ? LATER_RULE_IDS.special : LATER_RULE_IDS.factsTests
    case 'post-aa':
    case 'thm-sas-sim':
    case 'sim-sides':
    case 'sim-angles':
      return LATER_RULE_IDS.similar
    case 'prop-cross':
      return LATER_RULE_IDS.product
    default:
      return LATER_RULE_IDS.methods
  }
}

/** A question about the statement she can see. It depends on the statement alone, so it cannot give the reason away. */
function nudgeFor(say: string): string {
  switch (readFact(say).k) {
    case 'cong':
      return 'Count what you already have for these two triangles: pairs of sides, pairs of angles, and what sits between what.'
    case 'sim':
      return 'Similar means the same shape. Look above for what these two triangles share: pairs of angles, or pairs of sides in proportion.'
    case 'seg':
    case 'ang':
      return 'Ask where this pair comes from. It could be on the Given list, lie in both triangles, come from what kind of figure this is, or follow from a row above.'
    case 'par':
    case 'perp':
      return 'Ask what you knew before this row, and what is new in it. The reason has to start from the first and end with the second.'
    case 'ratio':
      return 'Ask where two equal ratios could come from here: the Given list, or something a row above says about the triangles.'
    case 'product':
      return 'Compare this row with the one just above it. What was done to get from one to the other?'
    case 'word':
      return 'Ask what you knew before this row, and what is new in it. The reason has to connect the two.'
  }
}

/** What the seed settles before any redraw, so that a pose which is harder to letter comes up just as often. */
interface Look {
  asks: boolean
  turn: boolean
  flip: boolean
}

function build(sk: Skeleton, seed: number, { asks, turn, flip }: Look, rng: Rng): GeoBuilt {
  const letters = pickLetters(rng, sk.names.length)
  const name: Rename = (text) =>
    text.replace(/\{([A-Z]+)\}/g, (_, word: string) => [...word].map((ch) => (ch === 'M' ? 'M' : letters[sk.names.indexOf(ch)]!)).join(''))

  const base = sk.place(rng)
  checkPlaces(sk, base)
  const keys = Object.keys(base)
  const posed = turned(
    keys.map((key) => base[key]!),
    turn ? rng.int(15, 345) : 0,
    flip,
  )
  const figure = settlePointSides(drawFigure(sk, Object.fromEntries(keys.map((key, i) => [key, posed[i]!])), name))
  checkFigure(figure)

  const full: string[] = []
  const stages: GeometryAnswer['stages'] = sk.rows.map((row: RowSpec, index) => {
    const say = name(row.say)
    const label = reasonLabel(row.why)
    const twin = row.also ? TWINS[row.why] : undefined
    if (row.also && twin?.also !== row.also) throw new Error(`${sk.id}: row ${index + 1} accepts a reason with no explanation`)
    const why = [name(row.because), ...(twin ? [twin.says] : [])].join(' ')
    const worked = `Row ${index + 1}: ${say}. Reason: ${label}. ${why}`
    full.push(worked)
    if (asks && row.ask) {
      const offers = row.ask.offers.map((offer, i) => ({
        id: ['one', 'two', 'three'][i]!,
        text: name(offer.say),
        ...(offer.trap ? { trap: offer.trap, witness: name(offer.witness!) } : {}),
      }))
      const choices = makeRng(mixSeed(seed, index + 11)).shuffle([{ id: 'right', text: say }, ...offers])
      if (new Set([row.say, ...row.ask.offers.map((offer) => offer.say)].map(factKey)).size !== 4) throw new Error(`${sk.id}: two choices say the same thing`)
      // A later row may ask for this same reason, so its name stays out of the lines she can open on this row.
      const later = sk.rows.slice(index + 1).some((other) => other.why === row.why)
      return {
        id: stageIdAt(index),
        kind: 'choice' as const,
        label: `Statement for row ${index + 1}`,
        hint: CHOICE_HINT,
        nudge: CHOICE_NUDGE,
        note: name(row.ask.note),
        answerText: 'right',
        choices,
        ruleCard: cardFor(row.why, sk),
        reveal: [later ? `Row ${index + 1}: ${say}. ${why}` : worked],
        traps: offers.flatMap((offer) => (offer.trap ? [{ id: offer.trap as ErrorPatternId, text: offer.id, witness: offer.witness! }] : [])),
      }
    }
    const traps = laterSwapsFor(row.why)
      .filter((swap) => swap.picked !== row.also)
      .filter((swap) => !(row.rightAngle && swap.mistake === 'geo_hl_no_right'))
      .map((swap) => ({ id: swap.mistake, text: swap.picked, witness: reasonWitness(swap.mistake, swap.picked) }))
    return {
      id: stageIdAt(index),
      kind: 'reason' as const,
      label: `Reason for row ${index + 1}`,
      hint: REASON_HINT,
      nudge: nudgeFor(row.say),
      note: `Statement: ${say}`,
      answerText: row.why,
      ...(row.also ? { accept: [row.also] } : {}),
      ruleCard: cardFor(row.why, sk),
      reveal: [worked],
      traps,
    }
  })

  // The promised slip: one of the mistakes this problem can name, then one row and pick that shows it.
  const slips = stages.flatMap((stage) => stage.traps.map((trap) => ({ stage: stage.id, id: trap.id, text: trap.text })))
  const promised = rng.pick([...new Set(slips.map((slip) => slip.id))])
  const slip = rng.pick(slips.filter((item) => item.id === promised))

  const given = sk.given.map(name)
  const prompt = `Given: ${given.join(', ')}. ${sk.setup ? `${name(sk.setup)} ` : ''}Prove: ${name(sk.prove)}.`
  const answer: GeometryAnswer = {
    type: 'geometry',
    question: 'laterProof',
    prompt,
    figure,
    stages,
    lengths: [],
    angles: [],
    expectedDisplay: stages.map((stage) => stageDisplay(stage)).join(' · '),
    reveal: full,
    ruleCards: [...new Set(stages.map((stage) => stage.ruleCard))],
    trap: slip.id,
    trapStage: slip.stage,
    trapAnswer: slip.text,
  }
  finish(sk, answer)
  return {
    answer,
    title: 'Two-column proof',
    instructions: 'Each row is missing its statement or its reason. Pick the missing piece.',
    params: { skeleton: sk.id, asks: asks ? 'statement' : 'reasons' },
  }
}

/** What Unit 4's proofs check too: the prompt, one goal row at the end, 8 rows at most, and nothing given away. */
function finish(sk: Skeleton, answer: GeometryAnswer): void {
  const { stages } = answer
  if (stages.length === 0 || stages.length > 8) throw new Error(`${sk.id}: ${stages.length} rows`)
  if (!/^Given: .+\. Prove: .+\.$/.test(answer.prompt)) throw new Error(`${sk.id}: prompt is not Given/Prove`)
  const goals = sk.rows.filter((row) => row.say === sk.prove)
  if (goals.length !== 1 || sk.rows.at(-1) !== goals[0] || goals[0]!.ask) throw new Error(`${sk.id}: the proof does not end on its goal`)
  const listed = sk.rows.filter((row) => row.why === 'given').map((row) => row.say)
  if (listed.join() !== sk.given.join()) throw new Error(`${sk.id}: the given rows are not the Given list`)
  if (sk.rows.some((row) => row.say.includes(' and '))) throw new Error(`${sk.id}: a row states two facts`)
  if (sk.rows.some((row) => row.ask && row.why === 'given')) throw new Error(`${sk.id}: a given row asks for its statement`)
  for (const point of answer.figure.points) {
    if (point.id !== 'M' && !LETTERS.includes(point.id)) throw new Error(`${sk.id}: ${point.id} is not in the letter pool`)
  }
  const spoken = [answer.prompt, answer.figure.ariaLabel, ...answer.reveal, ...stages.flatMap((stage) => (stage.choices ?? []).map((choice) => choice.text))].join('\n')
  if (NO_WORDS.test(spoken)) throw new Error(`${sk.id}: the letters spell a word`)
  const shared = [answer.prompt, answer.figure.ariaLabel, ...stages.flatMap((stage) => [stage.hint, stage.nudge, stage.note ?? ''])].join('\n')
  for (const stage of stages) {
    const display = stageDisplay(stage)
    if (stage.answerText !== 'given' && containsAnswer(shared, display)) throw new Error(`${sk.id}: “${display}” is on screen`)
  }
}

function draw(skeletons: readonly Skeleton[], salt: number, seed: number): GeoBuilt {
  const id = modeOf(seed, salt, skeletons.map((sk) => sk.id))
  const sk = skeletons.find((item) => item.id === id)!
  const look: Look = {
    asks: makeRng(mixSeed(seed, salt + 1)).chance(0.5),
    turn: makeRng(mixSeed(seed, salt + 50)).chance(0.5),
    flip: makeRng(mixSeed(seed, salt + 51)).chance(0.5),
  }
  let last = ''
  for (let n = 0; n < ATTEMPTS; n++) {
    try {
      return build(sk, seed, look, makeRng(mixSeed(seed, salt + 2 + n * 97)))
    } catch (e) {
      last = e instanceof Error ? e.message : String(e)
    }
  }
  throw new Error(`later proof ${seed}: ${last}`)
}

export const drawTwoTriangleProof = (seed: number): GeoBuilt => draw(TRIANGLE_SKELETONS, 5101, seed)
export const drawQuadProof = (seed: number): GeoBuilt => draw(QUAD_SKELETONS, 5201, seed)
export const drawSimilarProof = (seed: number): GeoBuilt => draw(SIMILAR_SKELETONS, 6101, seed)
