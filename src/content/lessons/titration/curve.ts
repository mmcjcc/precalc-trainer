/** tn.curve: the equivalence point, its pH, the kind of acid, the pH halfway there and the indicator, all from one titration curve. */
import { makePart, planOf } from '@/content/parts/build'
import { fixed, toFigs } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { capital } from './write'

export interface Titration {
  /** Null: a strong acid. */
  ka: number | null
  /** mL of the 0.100 M acid in the flask. */
  volume: number
  /** Molarity of the NaOH. */
  base: number
}
const ACID = 0.1

/** The pH after `v` mL of base, from the balance of charges alone: Na⁺ + H⁺ = OH⁻ + A⁻. */
export function pHAfter({ ka, volume, base }: Titration, v: number): number {
  const total = volume + v
  const [na, a] = [(base * v) / total, (ACID * volume) / total]
  let [lo, hi] = [0, 14]
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    const h = 10 ** -mid
    const rest = na + h - 1e-14 / h - (ka === null ? a : (a * ka) / (ka + h))
    if (rest > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

export const equivalence = ({ volume, base }: Titration): number => Number(((ACID * volume) / base).toFixed(6))

// --- the indicators -------------------------------------------------------------------------------------------------------

interface Indicator {
  id: string
  name: string
  from: number
  to: number
}
export const INDICATORS: readonly Indicator[] = [
  { id: 'cv', name: 'Crystal violet', from: 0, to: 1.6 },
  { id: 'qr', name: 'Quinaldine red', from: 1.4, to: 3.2 },
  { id: 'mr', name: 'Methyl red', from: 4.4, to: 6.2 },
  { id: 'bp', name: 'Bromocresol purple', from: 5.2, to: 6.8 },
  { id: 'bb', name: 'Bromothymol blue', from: 6, to: 7.6 },
  { id: 'tb', name: 'Thymol blue', from: 8, to: 9.6 },
  { id: 'pp', name: 'Phenolphthalein', from: 8.2, to: 10 },
  { id: 'ay', name: 'Alizarin yellow', from: 10.1, to: 12 },
  { id: 'ic', name: 'Indigo carmine', from: 11.4, to: 13 },
]
/** They change inside the jump of a strong acid, but before the jump of a weak one: only the curve tells her whether they fit. */
const DEPENDS: readonly string[] = ['mr', 'bp', 'bb']
/** They change inside the jump of every acid here. */
const FITS_ALL: readonly string[] = ['tb', 'pp']
/** They change far below or far above every jump. */
const NEVER: readonly string[] = ['cv', 'qr', 'ay', 'ic']
const indicatorOf = (id: string): Indicator => INDICATORS.find((x) => x.id === id)!
const written = ({ name, from, to }: Indicator): string => `${name} (${fixed(from, 1)} to ${fixed(to, 1)})`
const holdsSeven = ({ from, to }: Indicator): boolean => from <= 7 && to >= 7
const namesOf = (ids: readonly string[]): string => ids.map((id) => indicatorOf(id).name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')

/** Every way to choose from the list, in its order. */
const choicesOf = (shown: readonly string[]): string[][] => shown.reduce<string[][]>((sets, id) => [...sets, ...sets.map((x) => [...x, id])], [[]]).filter((x) => x.length > 0)

/** The same question and the same lists for both kinds of acid, so that only the curve can settle it. */
function indicatorPart(t: Titration, shown: readonly string[]): Part {
  const ve = equivalence(t)
  const pH = pHAfter(t, ve)
  const fits = shown.filter((id) => FITS_ALL.includes(id) || (t.ka === null && DEPENDS.includes(id)))
  const seven = shown.filter((id) => holdsSeven(indicatorOf(id)))
  const above = fits.filter((id) => FITS_ALL.includes(id))
  /** What is wrong with the ones she should not have chosen. */
  const outside = (picked: readonly string[]): string => {
    const wrong = picked.filter((id) => !fits.includes(id))
    const early = wrong.filter((id) => indicatorOf(id).to < pH)
    const late = wrong.filter((id) => indicatorOf(id).from > pH)
    return [
      early.length > 0 && `${capital(namesOf(early))} ${early.length > 1 ? 'have finished their' : 'has finished its'} change before the equivalence point.`,
      late.length > 0 && `${capital(namesOf(late))} ${late.length > 1 ? 'start' : 'starts'} to change only after the equivalence point.`,
      'Compare each range you chose with the steep part of the curve.',
    ].filter(Boolean).join(' ')
  }
  const [low, high] = [pHAfter(t, 0.995 * ve), pHAfter(t, 1.005 * ve)]
  return makePart(
    {
      id: 'e',
      label: 'Indicator',
      ask: 'Which of these indicators would show the equivalence point? Choose every one that would. The numbers are the pH range of the color change.',
      kind: 'multi',
      answer: fits,
      choices: shown.map((id) => ({ id, text: written(indicatorOf(id)) })),
      nudge: 'Each range tells you where the color changes. Where on the curve would that be: before the steep part, inside it, or after it?',
      ruleCard: 'tn-indicator',
      reveal: [
        `Right around ${ve} mL, a few drops of base carry the solution from a pH of about ${fixed(low, 0)} to about ${fixed(high, 0)}.`,
        `An indicator will do if its whole range lies inside this stretch. On this list that is true of ${namesOf(fits)}.`,
      ],
      wrongNote: 'Find the pH where the steep part begins and the pH where it ends. Then check every range on the list against the two.',
    },
    [
      seven.length > 0 && { id: 'tn_indicator_at_seven', answer: seven.join(','), witness: 'You chose only what changes around a pH of seven. What counts is the steep part of this curve, not the seven.' },
      above.length < fits.length && { id: 'tn_indicator_at_seven', answer: above.join(','), witness: 'You kept only what changes above a pH of seven. Compare the other ranges with the steep part of this curve too.' },
      ...choicesOf(shown).filter((x) => x.some((id) => !fits.includes(id))).map((x): PartTrap => ({ id: 'tn_indicator_outside', answer: x.join(','), witness: outside(x) })),
    ],
  )
}

// --- the figure -------------------------------------------------------------------------------------------------------------

/** How far the bottom axis goes, and its step: every volume asked for lies on a line or halfway between two. A buret holds 50 mL. */
export function axisFor(ve: number): { max: number; step: number } {
  const step = ve <= 28 ? 2 : 5
  return { step, max: Math.min(step === 2 ? 42 : 50, step * Math.ceil((1.6 * ve) / step)) }
}

export function curveFigure(t: Titration, read: boolean): PartsFigure {
  const ve = equivalence(t)
  const { max, step } = axisFor(ve)
  const at = new Set([0, ve / 2, ve, max])
  for (let i = 0; i <= 100; i++) at.add((max * i) / 100)
  // Where the curve is steep, the points stand closer.
  for (const d of [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.35]) for (const s of [-1, 1]) at.add(ve + s * d)
  const point = (v: number): XY => [Number(v.toFixed(4)), Number(pHAfter(t, v).toFixed(4))]
  return {
    kind: 'chart',
    spec: {
      kind: 'line',
      ariaLabel: `Titration curve: pH against milliliters of base added. The curve rises slowly, then steeply, and then levels off. Two points on it are marked P and Q.${read ? ` It starts at a pH of ${fixed(pHAfter(t, 0), 1)}, and the middle of the steep part is at ${ve} mL.` : ''}`,
      x: { label: 'Base added (mL)', min: 0, max, step },
      y: { label: 'pH', min: 0, max: 14, step: 1 },
      series: [{ points: [...at].sort((a, b) => a - b).map(point) }],
      marks: [
        { at: point(ve / 2), label: 'P' },
        { at: point(ve), label: 'Q' },
      ],
    },
  }
}

// --- the problem ------------------------------------------------------------------------------------------------------------

export function curveDraft(t: Titration, indicators: readonly string[], story = 0): PartsDraft {
  const strong = t.ka === null
  const ve = equivalence(t)
  const [V, M] = [fixed(t.volume, 1), toFigs(t.base, 3)]
  const [atStart, atHalf, atEnd] = [0, ve / 2, ve].map((v) => pHAfter(t, v)) as [number, number, number]
  const moles = (ACID * t.volume) / 1000
  return {
    title: 'Reading a titration curve',
    prompt: [
      `A flask holds ${V} mL of 0.100 M HA, an acid with one H⁺ to give. You add ${M} M NaOH from a buret and follow the pH. The graph shows what happens. Two points on the curve are marked P and Q.`,
      `You titrate ${V} mL of an acid, HA, with ${M} M NaOH. The acid is 0.100 M and has one H⁺ to give. A pH meter in the flask draws this curve, and two of its points are marked P and Q.`,
      `An acid, HA, has one H⁺ to give. You put ${V} mL of its 0.100 M solution into a flask and add ${M} M NaOH, a little at a time. The graph shows the pH along the way, with two points marked P and Q.`,
    ][story % 3]!,
    figures: [curveFigure(t, false)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Equivalence point',
          ask: 'How much base has been added at the equivalence point? Read it off the graph to the nearest milliliter.',
          kind: 'exact',
          answer: String(ve),
          unit: 'mL',
          hint: 'Type a whole number of milliliters.',
          nudge: 'At the equivalence point the acid is just used up. What does the pH do there when a little more base comes in?',
          ruleCard: 'tn-curve',
          reveal: [
            `The equivalence point is Q, in the middle of the steep part. Straight below it you read ${ve} mL.`,
            `The moles agree: $${fixed(t.volume / 1000, 4)} \\times 0.100 = ${toFigs(moles, 3)}$ mol of HA, and $${fixed(ve / 1000, 4)} \\times ${M} = ${toFigs(moles, 3)}$ mol of NaOH.`,
          ],
          wrongNote: 'Find the steep part of the curve, go to its middle, and read the volume on the bottom axis.',
          figureAfter: curveFigure(t, true),
        },
        [
          { id: 'tn_half_for_full', answer: String(ve / 2), witness: 'That is the volume at P. There the curve still climbs gently, so there is acid left in the flask.' },
          { id: 'tn_acid_volume', answer: String(t.volume), given: true, witness: `That is the volume of the acid in the flask. The bottom axis counts the ${M} M base that you add.` },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'pH at that point',
          ask: 'What is the pH at the equivalence point? The nearest whole number is close enough.',
          kind: 'reading',
          answer: fixed(atEnd, 1),
          value: atEnd,
          tol: 0.5,
          hint: 'Read the pH off the graph. A close reading counts.',
          nudge: 'Stay at the point you found, and go straight to the left until you reach the pH axis.',
          ruleCard: 'tn-curve',
          reveal: [`Q lies at a pH of about ${fixed(atEnd, 1)}.`],
          wrongNote: 'Go from the middle of the steep part straight to the left, and read the pH axis there.',
        },
        [!strong && { id: 'tn_seven_always', answer: '7', value: 7, witness: 'A pH of 7 is where pure water sits. Read the point on this curve again: it is not quite there.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Kind of acid',
          ask: 'Is HA a strong acid or a weak acid?',
          kind: 'choice',
          answer: strong ? 'strong' : 'weak',
          choices: [
            { id: 'strong', text: 'Strong acid' },
            { id: 'weak', text: 'Weak acid' },
          ],
          layout: 'row',
          nudge: 'Look at where the curve starts, at how it climbs before the jump, and at the pH in the middle of the jump.',
          ruleCard: 'tn-curve',
          reveal: [
            strong
              ? 'The curve starts where a 0.100 M acid has to start if all of it splits: at a pH of one. It stays low until the jump, and the middle of the jump lies at seven. So HA is strong.'
              : 'If all of a 0.100 M acid split, the curve would start at a pH of one. This one starts higher and climbs before the jump, and the middle of its jump lies above seven. So HA is weak.',
          ],
          wrongNote: 'What pH would a 0.100 M acid have if all of it split? Compare that with the start of the curve.',
        },
        [{ id: 'tn_curve_strength', answer: strong ? 'weak' : 'strong', witness: strong ? 'You called it weak. Check the pH where the curve starts against the pH of a 0.100 M acid that splits completely.' : 'You called it strong. A steep jump alone does not show that. Compare the start of the curve with the pH of a 0.100 M acid that splits completely.' }],
      ),
      makePart(
        {
          id: 'd',
          label: 'pH halfway there',
          ask: 'What was the pH when only half of that much base had been added?',
          kind: 'reading',
          answer: fixed(atHalf, 1),
          value: atHalf,
          // A strong acid's P lies little above the start of its curve, and the start must not pass for it.
          tol: strong ? 0.21 : 0.25,
          hint: 'Read the pH off the graph as closely as you can, to a tenth if possible. A close reading counts.',
          nudge: 'Take half of the volume you found first. Where on the curve is that?',
          ruleCard: 'tn-curve',
          reveal: [`Half of ${ve} mL is ${ve / 2} mL. That is P, and it lies at a pH of about ${fixed(atHalf, 1)}.`],
          wrongNote: 'Go to half of the volume on the bottom axis, straight up to the curve, and from there to the left. Between two lines of the pH axis, judge how far it is from each.',
        },
        [
          { id: 'tn_half_for_full', answer: fixed(atEnd, 1), value: atEnd, witness: 'That is the pH at Q, where all of that base is in the flask. Halfway there, it is only half of it.' },
          { id: 'tn_half_the_ph', answer: fixed(atEnd / 2, 1), value: atEnd / 2, witness: 'That is about half of the pH at Q. The curve is not a straight line, so half of the base does not mean half of the pH.' },
          { id: 'tn_start_for_half', answer: fixed(atStart, 1), value: atStart, witness: 'That is about the pH at the start of the curve, with no base in the flask yet. Read the pH that goes with half of the base.' },
        ],
      ),
      indicatorPart(t, indicators),
    ],
    params: { ka: t.ka ?? 0, volume: t.volume, base: t.base, variant: strong ? 'strong' : 'weak' },
  }
}

// --- the draw ---------------------------------------------------------------------------------------------------------------

const BASES = [0.08, 0.125, 0.15, 0.2, 0.25] as const
/** Volumes of acid and molarities of base whose equivalence point can be read off the axis, by that volume. */
const RUNS = new Map<number, Titration[]>()
for (const base of BASES)
  for (let volume = 10; volume <= 50; volume++) {
    const t: Titration = { ka: null, volume, base }
    const ve = equivalence(t)
    if (!Number.isInteger(ve) || ve < 10 || (ve > 28 && ve !== 30 && ve !== 35 && ve !== 40)) continue
    RUNS.set(ve, [...(RUNS.get(ve) ?? []), t])
  }

/**
 * The kind of acid and the indicators whose place depends on it are drawn together: whatever stands on the list, the acid is
 * strong in about three of seven problems. "Eight" and "nine" are weak acids with that pH at the equivalence point. For
 * the stronger of the two, only methyl red is clearly too early.
 */
const PLAN = { 'strong low': 17, 'strong one': 13, 'strong two': 13, 'eight low': 14, 'nine low': 9, 'nine one': 17, 'nine two': 17 } as const
/** Between the two ranges, half of the pH at Q comes close to the pH at P. */
const KA = { eight: [2.8e-4, 4.4e-4], nine: [2e-6, 1e-5] } as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [kind, list] = planOf(seed, PLAN).split(' ') as ['strong' | 'eight' | 'nine', 'low' | 'one' | 'two']
  const runs = RUNS.get(rng.pick([...RUNS.keys()]))!.filter((t) => kind !== 'strong' || t.base <= 0.15)
  if (runs.length === 0) return null
  const [low, high] = kind === 'strong' ? [1, 1] : KA[kind]
  const run: Titration = { ...rng.pick(runs), ka: kind === 'strong' ? null : Number((low * (high / low) ** rng.next()).toPrecision(2)) }
  const ve = equivalence(run)
  const [atStart, atHalf, atEnd] = [0, ve / 2, ve].map((v) => pHAfter(run, v)) as [number, number, number]
  // Near a half, two good readings of one point give two whole numbers.
  if (Math.abs((atEnd % 1) - 0.5) < 0.15 || (kind !== 'strong' && Math.round(atEnd) !== (kind === 'eight' ? 8 : 9))) return null
  // The slips of the pH halfway there lie well outside what counts as a good reading of it.
  if (kind !== 'strong' && [atEnd / 2, atStart].some((slip) => Math.abs(slip - atHalf) <= 0.52)) return null
  // The volume at P must not look like the pH that a later part asks for.
  if ([atEnd, atHalf].some((later) => Math.abs(ve / 2 - later) <= 0.5)) return null
  const depends = list === 'low' ? ['mr'] : rng.shuffle(DEPENDS).slice(0, list === 'two' ? 2 : 1)
  const always = rng.shuffle(FITS_ALL).slice(0, list !== 'two' && rng.chance(0.5) ? 2 : 1)
  const never = rng.shuffle(NEVER).slice(0, 4 - depends.length - always.length)
  return curveDraft(run, rng.shuffle([...depends, ...always, ...never]), rng.int(0, 2))
}

export const CURVE: PartsTemplate = {
  id: 'tn.curve',
  title: 'Read a titration curve',
  description: 'Find the equivalence point on a titration curve, tell a strong acid from a weak one, and choose an indicator.',
  draw,
}
