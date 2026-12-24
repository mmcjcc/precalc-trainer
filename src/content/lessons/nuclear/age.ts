/** nu.age: from the part that is left back to the time (how old, how long), or to the length of one half-life. */
import { makePart, planOf, type PartBase } from '@/content/parts/build'
import { fixed, pretty, toFigs } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { billionsPart } from './billions'
import { aboutIsotope, ISOTOPES, isotopeName, type Isotope, type MassUnit } from './facts'
import { amount, chain, placesOf, shown, startsFor, times } from './halving'

export type Shown = { as: 'fraction' } | { as: 'percent' } | { as: 'mass'; start: number; unit: MassUnit }

/** `old`: she is asked how old something is. Otherwise she is asked how long it will take. */
export interface Source {
  isotope: Isotope
  /** Counts of half-lives that this story can really have. */
  counts: readonly number[]
  old?: readonly { thing: string; since: string; ask: string }[]
}

const since = (thing: string, ask: string) => ({ thing, since: 'that it had when the animal was alive', ask })
export const SOURCES: Record<string, Source> = {
  C14: {
    isotope: ISOTOPES.C14,
    counts: [2, 3, 4, 5],
    old: [
      { thing: 'A piece of charcoal from a cave', since: 'that a living tree has', ask: 'How old is the charcoal?' },
      { thing: 'A tree trunk from the bottom of a bog', since: 'that a living tree has', ask: 'How old is the trunk?' },
      since('A reindeer antler', 'How old is the antler?'),
      since('A mammoth tusk', 'How old is the tusk?'),
      // Not a cave bear: those had died out before three half-lives ago.
      since('A bison bone from a cave', 'How old is the bone?'),
      since('A shell from an old beach', 'How old is the shell?'),
    ],
  },
  K40: { isotope: ISOTOPES.K40, counts: [2, 3], old: [{ thing: 'A mineral in a rock', since: 'that it had when the rock formed', ask: 'How old is the rock, in billions of years?' }] },
  H3: { isotope: ISOTOPES.H3, counts: [2, 3, 4], old: [{ thing: 'Water from a deep well', since: 'that it had as rain', ask: 'How long ago did it fall as rain?' }] },
  ...Object.fromEntries((['I131', 'Co60', 'Ra226', 'Rn222', 'Tc99m', 'P32', 'Cs137', 'Sr90', 'Na24', 'F18', 'Au198'] as const).map((k) => [k, { isotope: ISOTOPES[k], counts: [2, 3, 4, 5] }])),
}

const percentOf = (n: number): string => `${100 / 2 ** n}%`

/** What is left, for a sentence: "$\frac{1}{8}$" or "12.5%". */
const partLeft = (n: number, as: 'fraction' | 'percent'): string => (as === 'fraction' ? `$\\frac{1}{${2 ** n}}$` : percentOf(n))

/** `isotope` is the one whose half-life is printed: 8.0 days is also what 2 · 2 · 2 gives, and that is no accident to draw again for. */
function countPart(n: number, how: Shown, isotope?: Isotope): Part {
  const whole = 2 ** n
  const half = isotope ? Number(isotope.half) : NaN
  const slip = (id: PartTrap['id'], count: number, witness: string, orHalf: string): PartTrap => ({
    id,
    answer: String(count),
    // The 32 of phosphorus-32 is nothing that anybody would copy.
    ...(count === half || count === isotope?.nuclide.a ? { given: true as const } : {}),
    witness: count === half ? `That number is the length of one half-life. ${orHalf}` : witness,
  })
  const reveal =
    how.as === 'mass'
      ? [`Halve the start until you reach what is left: ${chain(how.start, n)}.`]
      : how.as === 'percent'
        ? [`Halve 100% until you reach what is left: ${Array.from({ length: n + 1 }, (_, k) => `${100 / 2 ** k}%`).join(' → ')}.`]
        : [`Halve until you reach what is left: 1 → ${Array.from({ length: n }, (_, k) => `$\\frac{1}{${2 ** (k + 1)}}$`).join(' → ')}.`]
  return makePart(
    {
      id: 'a',
      label: 'Half-lives',
      ask: 'How many half-lives is that?',
      kind: 'exact',
      answer: String(n),
      hint: 'Type a number.',
      unit: 'half-lives',
      nudge: 'How many times do you have to halve the start until you reach what is left?',
      ruleCard: 'nu-count',
      reveal: [...reveal, `That is ${n} halvings.`],
      wrongNote: 'Halve step by step, and count the steps.',
    },
    [
      slip('nu_denominator_as_count', whole, how.as === 'fraction' ? 'You took the number under the line as the count. It says how many times smaller the part is, not how many times it was halved.' : 'That is how many times smaller the amount has become. Now ask how many halvings it takes to make it that small.', 'It is also how many times smaller the amount has become. Neither of them counts the halvings.'),
      slip('nu_miscounted_halvings', n - 1, 'Did you start counting at one half? Getting from the whole down to one half is a halving too.', 'Count how many times the amount was halved.'),
      slip('nu_miscounted_halvings', n + 1, 'If you listed the amounts and counted them, you counted the start as well. Count the steps between them.', 'Or did you list the amounts and count them? Then you counted the start as well. Count the steps between them.'),
      slip('nu_denominator_as_count', whole / 2, 'Halving is not the same as counting in twos. Start at the whole and halve step by step.', 'Or did you count in twos? Start at the whole, halve step by step, and count the steps.'),
    ],
  )
}

export function ageDraft(source: Source, n: number, how: Shown, story = 0): PartsDraft {
  const { half, unit } = source.isotope
  const name = isotopeName(source.isotope)
  const h = Number(half)
  const answer = times(half, n)
  const places = placesOf(answer)
  const value = Number(answer)
  // 5730 has three figures, and so has 17,200 for 17,190.
  const short = Number(toFigs(value, 3).replace(/ x 10\^/, 'e'))
  const at = (x: number) => ({ answer: fixed(x, places), value: x })
  // Nobody weighs the carbon-14 of a bone: the stories about age tell what part is left.
  const old = how.as === 'mass' ? undefined : source.old?.[story % source.old.length]
  const sentence = old
    ? `${old.thing} has only ${partLeft(n, how.as as 'fraction' | 'percent')} of the ${name} ${old.since}.`
    : how.as === 'mass'
      ? [`A sealed tube holds ${amount(how.start)} ${how.unit} of ${name}. After some time, only ${amount(how.start / 2 ** n)} ${how.unit} of it is left.`, `At first a sample contains ${amount(how.start)} ${how.unit} of ${name}, and in the end ${amount(how.start / 2 ** n)} ${how.unit}.`][story % 2]!
      : [`A lab wants to keep a sample of ${name} locked away until only ${partLeft(n, how.as)} of it is left.`, `A box of ${name} may be opened again when ${partLeft(n, how.as)} of it is left.`][story % 2]!
  return {
    title: old ? 'How old is it?' : 'How long does it take?',
    prompt: `${sentence} The half-life of ${name} is ${shown(half)} ${unit}.${aboutIsotope(source.isotope)}`,
    parts: [
      countPart(n, how, source.isotope),
      timePart(
        {
          id: 'b',
          label: old ? 'Age' : 'Time',
          ask: old ? old.ask : how.as === 'mass' ? 'How much time has passed?' : 'How long does that take?',
          kind: 'decimal',
          answer,
          value,
          places,
          exact: true,
          ...(short !== value ? { alt: [short] } : {}),
          unit,
          hint: 'Type a number like 43.7. You do not need to round it.',
          nudge: 'You know how many half-lives it is and how long one of them lasts.',
          ruleCard: 'nu-count',
          reveal: [`${n} half-lives of ${shown(half)} ${unit} each: $${n} \\times ${half} = ${answer}$.`],
          wrongNote: 'Put that many half-lives one after another.',
        },
        [
          { id: 'nu_denominator_as_count', ...at(2 ** n * h), witness: 'You multiplied the half-life by how many times smaller the amount has become. Multiply it by the number of halvings.' },
          n === 2
            ? { id: 'nu_miscounted_halvings', ...at(h), given: true, witness: 'That is the length of one half-life. Compare with your count from the first part.' }
            : { id: 'nu_miscounted_halvings', ...at((n - 1) * h), witness: 'That is too short: a half-life is missing. Compare with your count from the first part.' },
          { id: 'nu_miscounted_halvings', ...at((n + 1) * h), witness: 'That is too long: there is a half-life too many. Compare with your count from the first part.' },
          { id: 'nu_count_upside_down', ...at(h / n), witness: 'You divided the half-life by the count. Several half-lives have to last longer than one.' },
          { id: 'nu_count_upside_down', ...at(h / 2 ** n), ...(h / 2 ** n < 1 ? { answer: String(Number((h / 2 ** n).toPrecision(3))) } : {}), witness: 'You took that part of one half-life. Several half-lives have passed, so the time has to be longer than one of them.' },
        ],
      ),
    ],
    params: { isotope: name, n, shown: how.as, variant: 'time' },
  }
}

/** An age in billions of years may also come written out in full, which is no wrong answer. */
const timePart = (base: Extract<PartBase, { kind: 'decimal' }>, slips: readonly PartTrap[]): Part => (base.unit === 'billion years' ? billionsPart(base, slips) : makePart(base, slips))

/** Nobody waits a hundred years to find a half-life. */
export type AskedUnit = 'minutes' | 'hours' | 'days'

export function unknownDraft(half: number, unit: AskedUnit, n: number, start: number, massUnit: 'mg' | 'µg', story = 0): PartsDraft {
  const time = n * half
  const places = placesOf(String(half))
  const at = (x: number) => ({ answer: fixed(x, places), value: x })
  const [from, to] = [`${amount(start)} ${massUnit}`, `${amount(start / 2 ** n)} ${massUnit}`]
  const lasted = `${pretty(String(time))} ${unit}`
  return {
    title: 'An unknown isotope',
    prompt: [
      `A lab has a radioactive isotope and does not know which one it is. In one sample, the amount of it drops from ${from} to ${to} in ${lasted}.`,
      `To find out which isotope it has, a team watches a sample for ${lasted}. At the start there are ${from} of the isotope, and at the end ${to}.`,
      `The label on a bottle of a radioactive isotope is gone. The sample inside held ${from} at first. Now, ${lasted} later, ${to} is left.`,
    ][story]!,
    parts: [
      countPart(n, { as: 'mass', start, unit: massUnit }),
      makePart(
        {
          id: 'b',
          label: 'Half-life',
          ask: 'How long is one half-life of this isotope?',
          kind: 'decimal',
          answer: fixed(half, places),
          value: half,
          places,
          exact: true,
          unit,
          hint: 'Type a number like 43.7. You do not need to round it.',
          nudge: 'All the half-lives together fill the whole time, and each one is as long as the next.',
          ruleCard: 'nu-count',
          reveal: [`${n} equal half-lives fill the ${time} ${unit}: $${time} \\div ${n} = ${half}$.`],
          wrongNote: 'Share the whole time out among the half-lives.',
        },
        [
          { id: 'nu_denominator_as_count', ...at(time / 2 ** n), witness: 'You divided the time by how many times smaller the amount has become. Divide it by the number of halvings.' },
          // With three half-lives, one counted too few gives the same.
          { id: 'nu_one_halving', ...at(time / 2), witness: n === 3 ? 'That is half of the time. Compare with your count from the first part: how many half-lives share it?' : 'You took half of the time. The half in half-life is about the amount.' },
          { id: 'nu_miscounted_halvings', ...at(time / (n + 1)), witness: 'You shared the time among too many half-lives. Compare with your count from the first part.' },
          n === 2
            ? { id: 'nu_miscounted_halvings', ...at(time), given: true, witness: 'That is the whole time, and more than one half-life passes in it.' }
            : { id: 'nu_miscounted_halvings', ...at(time / (n - 1)), witness: 'You shared the time among too few half-lives. Compare with your count from the first part.' },
          { id: 'nu_count_upside_down', ...at(time * n), witness: 'You multiplied the time by the count. One half-life has to be shorter than all of them together.' },
        ],
      ),
    ],
    params: { half, unit, n, start, variant: 'half-life' },
  }
}

const RANGE: Record<AskedUnit, [number, number]> = { minutes: [12, 90], hours: [3, 60], days: [4, 60] }

function draw(rng: Rng, seed: number): PartsDraft | null {
  const how = planOf(seed, { fraction: 35, percent: 17.5, mass: 17.5, 'half-life': 30 })
  if (how === 'half-life') {
    const unit = rng.pick(['minutes', 'hours', 'days'] as const)
    const n = rng.int(2, 5)
    const half = rng.int(...RANGE[unit]) + (rng.chance(0.25) ? 0.5 : 0)
    // The examples on the rule cards use a half-life of 7 days.
    if (half === 7 && unit === 'days') return null
    return unknownDraft(half, unit, n, rng.pick(startsFor(n)), unit === 'minutes' ? 'µg' : rng.pick(['mg', 'µg'] as const), rng.int(0, 2))
  }
  // Carbon dating is the use everybody meets first, so it comes up more often than the other isotopes.
  const others = Object.keys(SOURCES).filter((k) => k !== 'C14' && (how !== 'mass' || k !== 'K40'))
  const source = SOURCES[how !== 'mass' && rng.chance(0.35) ? 'C14' : rng.pick(others)]!
  const n = rng.pick(source.counts)
  return ageDraft(source, n, how === 'mass' ? { as: how, start: rng.pick(startsFor(n)), unit: rng.pick(source.isotope.masses) } : { as: how }, rng.int(0, 5))
}

export const AGE: PartsTemplate = {
  id: 'nu.age',
  title: 'How long, or how old?',
  description: 'Work back from what is left: count the halvings, then find the time or the half-life.',
  draw,
}
