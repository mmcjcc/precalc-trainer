/** phc.diagram: a phase diagram: the state at a dot, the change along an arrow, and a special point or a temperature at 1 atm. */
import { makePart, planOf } from '@/content/parts/build'
import { fixed } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { PlotItem, XY } from '@/shared/plot'

export type Phase = 'solid' | 'liquid' | 'gas'
export type Change = 'melting' | 'freezing' | 'vaporization' | 'condensation' | 'sublimation' | 'deposition'

/** The diagram in its own units, °C and atm. */
export interface Diagram {
  /** The lower left corner, the size of one grid square, and how many squares each way. */
  corner: XY
  square: XY
  squares: XY
  triple: XY
  critical: XY
  /** Another point of the melting curve, which is a straight line. */
  melt: XY
  /** How strongly the two other curves bend: 0 is a straight line. */
  bend: { low: number; high: number }
}

// --- the three curves --------------------------------------------------------------------------------------------

/** From 0 to 1 as s goes from 0 to 1, slowly at first. */
const rise = (s: number, bend: number): number => (Math.abs(bend) < 1e-6 ? s : (Math.exp(bend * s) - 1) / (Math.exp(bend) - 1))

const meltAt = (d: Diagram, p: number): number => d.triple[0] + ((p - d.triple[1]) * (d.melt[0] - d.triple[0])) / (d.melt[1] - d.triple[1])
/** Solid with gas, from the left edge up to the triple point. */
const lowCurve = (d: Diagram, t: number): number => d.triple[1] * (0.02 + 0.98 * rise((t - d.corner[0]) / (d.triple[0] - d.corner[0]), d.bend.low))
/** Liquid with gas, from the triple to the critical point. */
const highCurve = (d: Diagram, t: number): number => d.triple[1] + (d.critical[1] - d.triple[1]) * rise((t - d.triple[0]) / (d.critical[0] - d.triple[0]), d.bend.high)

/** The bend that takes the liquid's curve through a point, or null when it would look wrong. */
export function bendThrough(d: Pick<Diagram, 'triple' | 'critical'>, [t, p]: XY): number | null {
  const s = (t - d.triple[0]) / (d.critical[0] - d.triple[0])
  const want = (p - d.triple[1]) / (d.critical[1] - d.triple[1])
  let [lo, hi] = [0.6, 4]
  if (rise(s, lo) < want || rise(s, hi) > want) return null
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (rise(s, mid) > want) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** What is there at a point; null from the critical point on, up and to the right, where nobody can tell liquid from gas. */
export function phaseAt(d: Diagram, [t, p]: XY): Phase | null {
  const [tt, pt] = d.triple
  const [tc, pc] = d.critical
  if (p < pt) return t < tt && p > lowCurve(d, t) ? 'solid' : 'gas'
  if (t < meltAt(d, p)) return 'solid'
  // Points along an arrow and on the curve carry rounding noise, so the edges get a little room.
  if (t >= tc - 1e-6 * d.square[0] && p >= pc - 1e-6 * d.square[1]) return null
  if (t <= tt) return 'liquid'
  return t < tc && p > highCurve(d, t) ? 'liquid' : 'gas'
}

const top = (d: Diagram): number => d.corner[1] + d.square[1] * d.squares[1]
const right = (d: Diagram): number => d.corner[0] + d.square[0] * d.squares[0]

function curvesOf(d: Diagram, pieces = 40): XY[][] {
  const along = (from: number, to: number, f: (t: number) => number): XY[] => Array.from({ length: pieces + 1 }, (_, i): XY => [from + ((to - from) * i) / pieces, f(from + ((to - from) * i) / pieces)])
  return [along(d.corner[0], d.triple[0], (t) => lowCurve(d, t)), [d.triple, [meltAt(d, top(d)), top(d)]], along(d.triple[0], d.critical[0], (t) => highCurve(d, t))]
}

/** How far a point is from a segment, in grid squares. */
function offSegment(d: Diagram, p: XY, a: XY, b: XY): number {
  const grid = ([x, y]: XY): XY => [x / d.square[0], y / d.square[1]]
  const [q, r, s] = [grid(p), grid(a), grid(b)]
  const [ux, uy] = [s[0] - r[0], s[1] - r[1]]
  const len = ux * ux + uy * uy
  const k = len === 0 ? 0 : Math.min(1, Math.max(0, ((q[0] - r[0]) * ux + (q[1] - r[1]) * uy) / len))
  return Math.hypot(q[0] - r[0] - k * ux, q[1] - r[1] - k * uy)
}
const offCurves = (d: Diagram, curves: readonly XY[][], p: XY): number => Math.min(...curves.flatMap((c) => c.slice(1).map((b, i) => offSegment(d, p, c[i]!, b))))

// --- the picture --------------------------------------------------------------------------------------------------

const clean = (x: number): number => Number(x.toFixed(6))
const placesOf = (d: Diagram): number => (d.square[1] < 1 ? 2 : 1)
const degrees = (t: number): string => `${t < 0 ? '−' : ''}${Math.abs(clean(t))} °C`
const atm = (p: number): string => `${clean(p)} atm`
const place = ([t, p]: XY): string => `${degrees(t)}, ${atm(p)}`

type Named = { name: string; at: XY }

/** The three curves in words: where each one passes, and nothing about what they separate. */
function curveWords(d: Diagram): string {
  const at = (t: number, p: number) => `(${degrees(Math.round(t * 10) / 10)}, ${fixed(p, placesOf(d))} atm)`
  const columns = (from: number, to: number) => Array.from({ length: d.squares[0] + 1 }, (_, i) => clean(d.corner[0] + i * d.square[0])).filter((t) => t > from && t < to)
  const pass = (from: number, to: number, f: (t: number) => number) => columns(from, to).map((t) => at(t, f(t))).join(', ')
  const low = pass(d.corner[0], d.triple[0], (t) => lowCurve(d, t))
  const high = pass(d.triple[0], d.critical[0], (t) => highCurve(d, t))
  const rows = Array.from({ length: d.squares[1] + 1 }, (_, i) => clean(d.corner[1] + i * d.square[1])).filter((p) => p > d.triple[1])
  return [
    `Three curves meet at (${place(d.triple)}).`,
    `The first comes from the lower left through ${low}.`,
    `The second goes steeply up to the top edge through ${rows.map((p) => at(meltAt(d, p), p)).join(', ')}.`,
    `The third goes up to the right through ${high} and stops at (${place(d.critical)}).`,
  ].join(' ')
}

function figureOf(d: Diagram, dots: readonly Named[], arrow: readonly [XY, XY] | null): PartsFigure {
  const items: PlotItem[] = [
    ...curvesOf(d).map((c): PlotItem => ({ kind: 'curve', pieces: [c], color: 'navy' })),
    ...(arrow ? [{ kind: 'vector', from: arrow[0], to: arrow[1], color: 'coral' } as const] : []),
    ...dots.map(({ name, at }): PlotItem => ({ kind: 'point', at, color: 'teal', label: name })),
  ]
  const words = [
    `Pressure in atm against temperature in °C, from ${degrees(d.corner[0])} to ${degrees(right(d))} and from ${atm(d.corner[1])} to ${atm(top(d))}.`,
    curveWords(d),
    `Marked points: ${dots.map((p) => `${p.name} (${place(p.at)})`).join(', ')}.`,
    ...(arrow ? [`An arrow goes from (${place(arrow[0])}) to (${place(arrow[1])}).`] : []),
  ]
  return {
    kind: 'plot',
    spec: { x: [d.corner[0], right(d)], y: [d.corner[1], clean(top(d))], square: false, step: { x: d.square[0], y: d.square[1] }, axes: { x: 'Temperature (°C)', y: 'Pressure (atm)' }, items, ariaLabel: words.join(' ') },
  }
}

// --- the parts ----------------------------------------------------------------------------------------------------

const PHASES: readonly { id: Phase; text: string }[] = [
  { id: 'solid', text: 'Solid' },
  { id: 'liquid', text: 'Liquid' },
  { id: 'gas', text: 'Gas' },
]

const WHERE: Record<Phase, string> = {
  solid: 'on the cold side, to the left of the curves',
  liquid: 'between the steep curve and the one that ends in the open',
  gas: 'below the curves, at low pressure for its temperature',
}

/** The dot read with its two numbers exchanged: as many squares up as it is to the right, and the other way round. */
function exchanged(d: Diagram, [t, p]: XY): Phase | null {
  const [i, j] = [(t - d.corner[0]) / d.square[0], (p - d.corner[1]) / d.square[1]]
  const at: XY = [d.corner[0] + j * d.square[0], d.corner[1] + i * d.square[1]]
  return i > d.squares[1] || j > d.squares[0] || offCurves(d, curvesOf(d), at) < 0.3 ? null : phaseAt(d, at)
}

function phasePart(d: Diagram, dot: Named): Part {
  const phase = phaseAt(d, dot.at)!
  const swapped = exchanged(d, dot.at)
  return makePart(
    {
      id: 'a',
      label: `The state at ${dot.name}`,
      ask: `What state is the substance in at point ${dot.name}?`,
      kind: 'choice',
      answer: phase,
      choices: [...PHASES],
      layout: 'row',
      nudge: 'Cold and squeezed together, or hot with little pressure: which corners of the diagram are those, and where is this point?',
      ruleCard: 'phc-diagram',
      reveal: [`Point ${dot.name} lies ${WHERE[phase]}. The substance is a ${phase} there.`],
      wrongNote: 'The three curves cut the diagram into three regions. Name the region at the top left, the one at the bottom right and the one between them, and then find the point.',
    },
    [swapped !== null && { id: 'phc_axes_swapped', answer: swapped, witness: 'You read the axes the wrong way round. Temperature runs along the bottom, and pressure goes up the side.' }],
  )
}

const ENDS: Record<Change, readonly [Phase, Phase]> = {
  melting: ['solid', 'liquid'],
  freezing: ['liquid', 'solid'],
  vaporization: ['liquid', 'gas'],
  condensation: ['gas', 'liquid'],
  sublimation: ['solid', 'gas'],
  deposition: ['gas', 'solid'],
}
const CHANGES = Object.keys(ENDS) as Change[]
const changeOf = (from: Phase, to: Phase): Change => CHANGES.find((c) => ENDS[c][0] === from && ENDS[c][1] === to)!

function changePart(d: Diagram, arrow: readonly [XY, XY]): Part {
  const [from, to] = [phaseAt(d, arrow[0])!, phaseAt(d, arrow[1])!]
  const answer = changeOf(from, to)
  const skipped: Partial<Record<Change, readonly Change[]>> = { sublimation: ['melting', 'vaporization'], deposition: ['freezing', 'condensation'] }
  return makePart(
    {
      id: 'b',
      label: 'The change along the arrow',
      ask: 'What is the change along the arrow called?',
      kind: 'choice',
      answer,
      choices: CHANGES.map((id) => ({ id, text: `${id[0]!.toUpperCase()}${id.slice(1)}` })),
      layout: 'grid',
      nudge: 'Name the state where the arrow starts and the state where it ends. Which word goes from the first to the second?',
      ruleCard: 'phc-changes',
      reveal: [`The arrow starts where the substance is a ${from} and ends where it is a ${to}. From ${from} to ${to} is called ${answer}.`],
      wrongNote: 'The arrow crosses one curve. Say which state is on each side of it, and keep the direction of the arrow in mind.',
    },
    [
      { id: 'phc_change_reversed', answer: changeOf(to, from), witness: 'You named the change that goes the opposite way. Start at the tail of the arrow and end at its tip.' },
      ...(skipped[answer] ?? []).map((c) => ({ id: 'phc_skips_liquid' as const, answer: c, witness: 'You put a liquid at one end of the arrow. At this low pressure it goes straight past that region.' })),
    ],
  )
}

/** Four points on the curves: where the curves meet, where one ends, and two that are nothing special. */
export interface Marks {
  /** The letters in the order: triple point, critical point, on the steep curve, on the curve to the right. */
  letters: readonly string[]
  wanted: 'triple' | 'critical'
}

function specialPart(d: Diagram, { letters, wanted }: Marks): Part {
  const onSteep = clean(d.triple[1] + (top(d) - d.triple[1]) * 0.6)
  const onHigh = clean(d.triple[0] + (d.critical[0] - d.triple[0]) * 0.55)
  const points: Named[] = [d.triple, d.critical, [meltAt(d, onSteep), onSteep] as XY, [onHigh, highCurve(d, onHigh)] as XY].map((at, i) => ({ name: letters[i]!, at }))
  const shown = [...points].sort((a, b) => (a.name < b.name ? -1 : 1))
  const [triple, critical] = [letters[0]!, letters[1]!]
  const isTriple = wanted === 'triple'
  return makePart(
    {
      id: 'c',
      label: 'A special point',
      ask: isTriple ? 'At which marked point do the solid, the liquid and the gas exist together?' : 'Which marked point shows the highest temperature at which squeezing the gas can still make a liquid?',
      kind: 'choice',
      answer: isTriple ? triple : critical,
      choices: shown.map((p) => ({ id: p.name, text: p.name })),
      layout: 'row',
      nudge: isTriple ? 'On a curve, two states exist together. What has to happen for all three to be there?' : 'A gas turns into a liquid when it crosses the curve between the two. Beyond which temperature is there no such curve?',
      ruleCard: 'phc-diagram',
      figure: figureOf(d, shown.map((p) => ({ name: p.name, at: [Math.round(p.at[0]), Number(p.at[1].toFixed(placesOf(d)))] as XY })), null),
      reveal: [isTriple ? `All three curves meet at ${triple}. It is called the triple point.` : `The curve between liquid and gas ends at ${critical}. It is called the critical point.`],
      wrongNote: isTriple ? 'Each curve belongs to two states. Look for the place where all three curves are.' : 'Follow the curve between the liquid and the gas as far as it goes.',
    },
    [{ id: 'phc_triple_critical', answer: isTriple ? critical : triple, witness: isTriple ? 'You picked the point where a curve ends. Only two states are on that curve.' : 'You picked the point where the curves meet. A gas can be squeezed into a liquid at much higher temperatures than that.' }],
  )
}

/** The reading of part c: where the pressure is 1 atm. */
export type Normal = 'melting' | 'boiling'

const atOneAtmosphere = (curve: (p: number) => number): number => Math.round(curve(1) * 1000) / 1000
function boilingAt(d: Diagram, p: number): number {
  let [lo, hi] = [d.triple[0], d.critical[0]]
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (highCurve(d, mid) < p) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function normalPart(d: Diagram, which: Normal): Part {
  const melts = atOneAtmosphere((p) => meltAt(d, p))
  const boils = atOneAtmosphere((p) => boilingAt(d, p))
  const [value, other] = which === 'melting' ? [melts, boils] : [boils, melts]
  return makePart(
    {
      id: 'c',
      label: `Normal ${which} point`,
      ask: `Read the normal ${which} point of the substance off the diagram. “Normal” means at a pressure of $1$ atm.`,
      kind: 'reading',
      answer: String(Math.round(value)),
      value,
      tol: 4,
      unit: '°C',
      hint: 'Read the value off the diagram. Put a minus sign in front of a temperature below zero.',
      nudge: 'Go across the diagram at the height of 1 atm. You cross two curves. What changes at each of them?',
      ruleCard: 'phc-diagram',
      reveal: [`At $1$ atm, the line across meets the curve between ${which === 'melting' ? 'solid and liquid' : 'liquid and gas'} at $${Math.round(value)}$ °C.`],
      wrongNote: 'Find 1 atm on the pressure axis and go straight across to the curve between the two states in question. Then go down to the temperature axis.',
    },
    [{ id: 'phc_plateau_swapped', answer: String(Math.round(other)), value: other, witness: 'You stopped at the other curve. Going across from the cold side, a substance melts first and boils later.' }],
  )
}

/** `asked` is the place in `dots` of the point of part a. */
export function diagramDraft(d: Diagram, dots: readonly Named[], asked: number, arrow: readonly [XY, XY], last: Marks | Normal): PartsDraft {
  const change = changePart(d, arrow)
  return {
    title: 'Reading a phase diagram',
    prompt: `This is the phase diagram of a made-up substance, with ${dots.length} marked points, ${dots.map((p) => p.name).join(', ')}. The arrow shows the substance changing from one state to another.`.replace(', N.', ' and N.').replace('3 marked', 'three marked'),
    figures: [figureOf(d, dots, arrow)],
    parts: [phasePart(d, dots[asked]!), change, typeof last === 'string' ? normalPart(d, last) : specialPart(d, last)],
    params: { triple: place(d.triple), critical: place(d.critical), change: String(change.answer), asked: dots[asked]!.name, variant: typeof last === 'string' ? `normal ${last} point` : `${last.wanted} point` },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** A diagram whose two special points sit on grid crossings. With `normal`, 1 atm is the fifth line up. */
function drawDiagram(rng: Rng, normal: boolean): Diagram | null {
  const square: XY = [rng.pick([10, 20]), normal ? 0.2 : rng.pick([1, 1, 2, 5])]
  const squares: XY = [12, 12]
  const corner: XY = [square[0] * rng.int(square[0] === 20 ? -6 : -10, square[0] === 20 ? 1 : 4), 0]
  const at = (i: number, j: number): XY => [clean(corner[0] + i * square[0]), clean(corner[1] + j * square[1])]
  const [i, j] = [rng.int(3, 4), rng.int(2, 3)]
  const triple = at(i, j)
  const critical = at(i + rng.int(6, 7), normal ? rng.int(9, 11) : rng.int(8, 10))
  const leans = rng.chance(0.75) ? 1 : -1
  if (!normal) return { corner, square, squares, triple, critical, melt: at(i + leans * rng.pick([0.8, 1, 1.4, 1.8]), 12), bend: { low: 3, high: rng.pick([1.6, 2, 2.4]) } }
  const melt = at(i + leans * 0.5, 5)
  const high = bendThrough({ triple, critical }, at(i + rng.int(4, 10) / 2, 5))
  return high === null ? null : { corner, square, squares, triple, critical, melt, bend: { low: 3, high } }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [third, change] = planOf(
    seed,
    Object.fromEntries((['triple 25', 'critical 25', 'melting 25', 'boiling 25'] as const).flatMap((x) => CHANGES.filter((c) => !(x.startsWith('melting') && c === 'melting')).map((c) => [`${x.split(' ')[0]} ${c}`, 1]))),
  ).split(' ') as ['triple' | 'critical' | Normal, Change]
  const normal = third === 'melting' || third === 'boiling'
  const d = drawDiagram(rng, normal)
  if (!d) return null
  const curves = curvesOf(d, 16)
  const at = (i: number, j: number): XY => [clean(d.corner[0] + i * d.square[0]), clean(d.corner[1] + j * d.square[1])]
  const cells = Array.from({ length: 11 }, (_, i) => Array.from({ length: 11 }, (_, j) => ({ i: i + 1, j: j + 1, at: at(i + 1, j + 1) }))).flat()
  const spots = cells.map((c) => ({ ...c, phase: phaseAt(d, c.at), off: offCurves(d, curves, c.at) }))

  // An arrow along a gridline, over exactly one curve and clear of the two special points. Sublimation and deposition
  // stay below the triple point, because the note on them speaks of low pressure.
  const [from, to] = ENDS[change]
  const dry = change === 'sublimation' || change === 'deposition'
  const usable = spots.filter((s) => s.off >= 0.5 && (!dry || s.at[1] < d.triple[1] - 0.5 * d.square[1]))
  const starts = usable.filter((s) => s.phase === from)
  const ends = usable.filter((s) => s.phase === to)
  const crossesOne = (a: XY, b: XY): boolean => {
    const seen = Array.from({ length: 31 }, (_, k) => phaseAt(d, [a[0] + ((b[0] - a[0]) * k) / 30, a[1] + ((b[1] - a[1]) * k) / 30]))
    return seen.filter((p, k) => k > 0 && p !== seen[k - 1]).length === 1
  }
  const far = (s: { i: number; j: number }, e: { i: number; j: number }): number => Math.abs(s.i - e.i) + Math.abs(s.j - e.j)
  const pairs = starts.flatMap((s) => ends.filter((e) => (s.i === e.i) !== (s.j === e.j) && far(s, e) >= 2 && far(s, e) <= 6).map((e) => [s.at, e.at] as const))
  const arrow = rng.shuffle(pairs).find(([a, b]) => offSegment(d, d.triple, a, b) >= 0.5 && offSegment(d, d.critical, a, b) >= 0.5 && crossesOne(a, b))
  if (!arrow) return null

  // One dot in each region, away from the curves, from the arrow and from each other. None is as high as the critical
  // point once it is as hot, because the region past it begins there.
  const past = (at: XY): boolean => at[1] > d.critical[1] || (at[0] > d.critical[0] - 0.5 * d.square[0] && at[1] > d.critical[1] - 0.5 * d.square[1])
  const names = rng.shuffle(PHASES.map((p) => p.id))
  const dots: Named[] = []
  for (const [k, phase] of names.entries()) {
    const free = spots.filter((s) => s.phase === phase && s.off >= 0.95 && !past(s.at) && offSegment(d, s.at, arrow[0], arrow[1]) >= 1 && dots.every((o) => offSegment(d, s.at, o.at, o.at) >= 1.5))
    if (free.length === 0) return null
    dots.push({ name: 'KLN'[k]!, at: rng.pick(free).at })
  }
  const last: Marks | Normal = normal ? third : { wanted: third, letters: rng.shuffle(['P', 'Q', 'R', 'S']) }
  return diagramDraft(d, dots, rng.int(0, 2), arrow, last)
}

export const DIAGRAM: PartsTemplate = {
  id: 'phc.diagram',
  title: 'Reading a phase diagram',
  description: 'Say which state a point is in, name the change along an arrow, and find the triple point, the critical point or a normal boiling point.',
  draw,
}
