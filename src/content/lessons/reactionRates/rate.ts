/** kr.rate: an average rate from two readings, then the rate of another substance from the coefficients. */
import { equationText, ownReaction, speciesIn, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { formulaDisplay } from '@/engine'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, toFigs } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

const TWO = { figs: 2 } as const
export const RATE_UNIT = 'mol/(L·s)'

export const RATE_REACTIONS: readonly ChemReaction[] = [
  ownReaction('kr.n2o5', 'N2O5(g)', 'NO2(g) + O2(g)'),
  ownReaction('kr.h2o2', 'H2O2(aq)', 'H2O(l) + O2(g)'),
  ownReaction('kr.nh3', 'N2(g) + H2(g)', 'NH3(g)'),
  ownReaction('kr.so3', 'SO2(g) + O2(g)', 'SO3(g)'),
  ownReaction('kr.no2', 'NO2(g)', 'NO(g) + O2(g)'),
  ownReaction('kr.no', 'NH3(g) + O2(g)', 'NO(g) + H2O(g)'),
  ownReaction('kr.hi', 'HI(g)', 'H2(g) + I2(g)'),
  ownReaction('kr.o3', 'O3(g)', 'O2(g)'),
  ownReaction('kr.ph3', 'PH3(g)', 'P4(g) + H2(g)'),
]

/** The substance measured and the one asked about, unequal coefficients only: with equal ones part b would repeat part a. */
interface Pair {
  r: ChemReaction
  measured: ChemSpecies
  other: ChemSpecies
}
const PAIRS: readonly Pair[] = RATE_REACTIONS.flatMap((r) =>
  r.species
    .filter((s) => s.side === 'reactant')
    .flatMap((measured) => r.species.filter((s) => s !== measured && s.coefficient !== measured.coefficient && s.state !== 'l').map((other): Pair => ({ r, measured, other }))),
)

export interface Readings {
  /** mol/L. */
  from: number
  to: number
  seconds: number
}

/** How the two readings are told. */
const TELLINGS = [
  (x: string, from: string, to: string, s: number) => `The concentration of ${x} falls from $${from}$ mol/L to $${to}$ mol/L in $${s}$ s.`,
  (x: string, from: string, to: string, s: number) => `A mixture starts with $${from}$ mol/L of ${x}. After $${s}$ s, $${to}$ mol/L of it is left.`,
  (x: string, from: string, to: string, s: number) => `During $${s}$ s of this reaction, the concentration of ${x} drops from $${from}$ mol/L to $${to}$ mol/L.`,
] as const

export function rateDraft(r: ChemReaction, measuredFormula: string, otherFormula: string, { from, to, seconds }: Readings, telling = 0): PartsDraft {
  const measured = speciesIn(r, measuredFormula)
  const other = speciesIn(r, otherFormula)
  // Whole thousandths, so that no binary dust gets into a rate.
  const [first, last] = [Math.round(from * 1000), Math.round(to * 1000)]
  const drop = first - last
  const rate = drop / (1000 * seconds)
  const second = (drop * other.coefficient) / (1000 * seconds * measured.coefficient)
  const [x, y] = [formulaDisplay(measured.formula), formulaDisplay(other.formula)]
  const [start, end] = [fixed(first / 1000, 3), fixed(last / 1000, 3)]
  const forms = other.side === 'product'
  const shown = toFigs(rate, 2)
  const ratio = `\\frac{${other.coefficient}}{${measured.coefficient}}`
  const exact = Number(toFigs(second, 2)) === Number(second.toPrecision(12))
  // Part a comes out exactly, so b takes no slack. Only a ratio in thirds, cut to 0.66 or 0.67, or a rounded step in between
  // can lead an honest student past the last figure: that gets a note.
  const times = other.coefficient / measured.coefficient
  const early = [rate * Number(times.toFixed(2)), rate * (Math.floor(100 * times + 1e-9) / 100), Number(toFigs(rate / measured.coefficient, 2)) * other.coefficient]
  return {
    title: 'Average rate of a reaction',
    prompt: `${TELLINGS[telling]!(x, start, end, seconds)} Give both rates as positive numbers, to two significant figures.`,
    display: [equationText(r)],
    parts: [
      makePart(
        {
          id: 'a',
          label: `Rate of ${x}`,
          ask: `Find the average rate at which ${x} is used up.`,
          ...rounded(rate, TWO),
          unit: RATE_UNIT,
          hint: 'Type a decimal number like 0.43.',
          nudge: `A rate says how much changes in each second. How much ${x} is gone, and how long did that take?`,
          ruleCard: 'kr-rate',
          reveal: [`$\\frac{${start} - ${end}}{${seconds}} = \\frac{${fixed(drop / 1000, 3)}}{${seconds}} = ${shown}$`],
          wrongNote: `Find how much ${x} is gone between the two readings, then share that out over the seconds.`,
        },
        [
          { id: 'kr_rate_negative', ...roundedSlip(-rate, TWO), witness: 'You kept the minus sign of the change. The amount goes down, but the rate at which it is used up is written as a positive number.' },
          { id: 'kr_rate_no_time', ...roundedSlip(drop / 1000, TWO), witness: 'You found how much the concentration changed. A rate also needs the time that the change took.' },
          { id: 'kr_rate_not_change', ...roundedSlip(last / (1000 * seconds), TWO), witness: 'You divided the last reading by the time. That is what is left, not what was used up.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: `Rate of ${y}`,
          ask: `Find the average rate at which ${y} ${forms ? 'forms' : 'is used up'} over the same time.`,
          ...rounded(second, TWO),
          early,
          unit: RATE_UNIT,
          hint: 'Type a decimal number like 0.43.',
          nudge: `Compare the coefficients of ${y} and ${x} in the equation. Should the rate of ${y} be larger or smaller than the one you just found?`,
          ruleCard: 'kr-ratio',
          reveal: [`For every ${measured.coefficient} ${x} used up, ${other.coefficient} ${y} ${forms ? (other.coefficient === 1 ? 'forms' : 'form') : other.coefficient === 1 ? 'is used up' : 'are used up'}.`, `$${shown} \\times ${ratio} ${exact ? '=' : '\\approx'} ${toFigs(second, 2)}$`],
          wrongNote: `Multiply the rate of ${x} by a fraction made of the two coefficients.`,
        },
        [
          { id: 'kr_rate_ratio_flipped', ...roundedSlip((drop * measured.coefficient) / (1000 * seconds * other.coefficient), TWO), witness: `You used the coefficients upside down. Check it against the equation: which of the two should change faster, ${x} or ${y}?` },
          { id: 'kr_rate_ratio_ignored', ...roundedSlip(rate, TWO), witness: `You gave ${y} the same rate as ${x}. Their coefficients differ, so their rates do too.` },
        ],
      ),
    ],
    params: { reaction: r.id, measured: measured.formula, other: other.formula, from, to, seconds, variant: forms ? 'product' : 'reactant' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const TIMES = [20, 25, 40, 50, 60, 80, 100, 120, 200]

/**
 * Every pair of readings, sorted by the rate it gives, from 0.0015 to 0.0090 in half-thousandths, so that each rate comes up
 * as often as the next. (0.0010 is left out: the kit types 0.001 to see whether a blind guess is ever right.)
 */
const READINGS: readonly (readonly Readings[])[] = Array.from({ length: 16 }, (_, i) => i + 3).map((half) =>
  TIMES.filter((s) => (half * s) % 2 === 0).flatMap((seconds) => {
    const drop = (half * seconds) / 2
    return Array.from({ length: 12 }, (_, k) => 100 * (k + 1))
      // What is left over the time must not be mistaken for the rate itself: more than two units of its second figure away.
      .filter((first) => first - drop >= 0.2 * first && Math.abs(first - 2 * drop) > 0.25 * seconds)
      .map((first): Readings => ({ from: first / 1000, to: (first - drop) / 1000, seconds }))
  }),
)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const side = planOf(seed, { product: 70, reactant: 30 })
  const pairs = PAIRS.filter((p) => p.other.side === side)
  // The reaction first: ammonia burning has more pairs than the others.
  const r = rng.pick([...new Set(pairs.map((p) => p.r))])
  const { measured, other } = rng.pick(pairs.filter((p) => p.r === r))
  const readings = rng.pick(rng.pick(READINGS))
  const second = ((readings.from - readings.to) * other.coefficient) / (readings.seconds * measured.coefficient)
  if (Math.abs(second - 0.001) < 1e-9) return null
  const draft = rateDraft(r, measured.formula, other.formula, readings, rng.int(0, TELLINGS.length - 1))
  // 0.0102 beside 0.0085 (ammonia burning): the kit cannot tell the slip from rounding, and "the same rate" must have its name.
  return draft.parts[1]!.traps.length === 2 ? draft : null
}

export const RATE: PartsTemplate = {
  id: 'kr.rate',
  title: 'Average rate from two readings',
  description: 'Turn two concentration readings into an average rate, then use the equation to get the rate of another substance.',
  draw,
}
