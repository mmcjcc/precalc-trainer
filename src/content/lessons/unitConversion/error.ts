/** ms.error: accuracy and precision from three trials, and a percent error with its sign. */
import { answerText, sumTask } from '@/content/chemistry/measure'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { MATERIALS } from './density'
import { exact, part, shownText, sound } from './write'

export type Verdict = 'both' | 'precise' | 'average' | 'neither'

const CHOICES: PartChoice[] = [
  { id: 'both', text: 'Accurate and precise' },
  { id: 'precise', text: 'Precise, not accurate' },
  { id: 'average', text: 'Accurate on average, not precise' },
  { id: 'neither', text: 'Neither accurate nor precise' },
]

export interface Trials {
  /** "the density of aluminum". */
  what: string
  /** Heading of the column: "Density". */
  heading: string
  /** As it stands in the table, without spaces around the slash: "g/mL". */
  unit: string
  accepted: string
  trials: readonly [string, string, string]
  /** Whose percent error part b asks for: one of the trials (1 to 3), their average, or a later trial with its own value. */
  of: { trial: 1 | 2 | 3 } | { average: string } | { later: string }
}

const FORMULA = 'Percent error = (measured − accepted) ÷ accepted × 100'

const errorTask = (measured: string, accepted: string, over: string): SigFigTask => ({
  kind: 'mixed',
  operands: [{ terms: [{ text: measured }, { text: accepted }], ops: ['-'] }, { text: over }, exact('100', 'defined: per cent means per 100')],
  ops: ['/', '*'],
})

const placesOf = (text: string): number => text.split('.')[1]?.length ?? 0

/** How the trials stand: to each other (their range) and to the accepted value (their average's distance). */
function standing({ accepted, trials }: Trials): { range: string; average: string; off: string } {
  const places = placesOf(accepted)
  const values = trials.map(Number)
  const average = values.reduce((s, v) => s + v, 0) / 3
  return {
    range: (Math.max(...values) - Math.min(...values)).toFixed(places),
    average: average.toFixed(places),
    off: Math.abs(average - Number(accepted)).toFixed(places),
  }
}

function verdictPart(t: Trials, verdict: Verdict): Part {
  const { range, average, off } = standing(t)
  const close = verdict === 'both' || verdict === 'precise'
  const near = verdict === 'both' || verdict === 'average'
  return makePart(
    {
      id: 'a',
      label: 'The three trials',
      ask: 'How would you describe the three trials?',
      kind: 'choice',
      answer: verdict,
      choices: CHOICES,
      nudge: 'Ask two questions. How close are the trials to each other? How close is their average to the accepted value?',
      ruleCard: 'ms-accuracy',
      reveal: [
        `The highest and the lowest trial are $${range}$ ${t.unit} apart, which is ${close ? 'very little' : 'a lot'} for this size of number.`,
        `Their average is about $${average}$ ${t.unit}, ${Number(off) === 0 ? 'the same as' : `$${off}$ ${t.unit} away from`} the accepted value.${Number(off) === 0 ? '' : near ? ' That is close.' : ' That is not close.'}`,
      ],
      wrongNote: 'Judge the two things separately: first the trials against each other, then their average against the accepted value.',
    },
    [
      verdict === 'precise' && { id: 'ms_accuracy_precision', answer: 'average', witness: 'You have the two words the wrong way around. One is about hitting the accepted value, the other about hitting the same spot every time.' },
      verdict === 'average' && { id: 'ms_accuracy_precision', answer: 'precise', witness: 'You have the two words the wrong way around. One is about hitting the accepted value, the other about hitting the same spot every time.' },
    ],
  )
}

function errorPart(t: Trials): Part {
  const { of, accepted, unit } = t
  const measured = 'trial' in of ? t.trials[of.trial - 1]! : 'average' in of ? of.average : of.later
  const ask =
    'trial' in of
      ? `Find the percent error of trial ${of.trial}. Keep its sign.`
      : 'average' in of
        ? 'Find the percent error of the average of the three trials. Keep its sign.'
        : `A fourth trial, done in a hurry, gives $${measured}$ ${unit}. Find its percent error, and keep the sign.`
  const task = errorTask(measured, accepted, accepted)
  const difference = answerText(sumTask(measured, ['-', accepted]))
  return part(
    {
      id: 'b',
      label: 'Percent error',
      ask,
      hint: 'Too low is negative, too high is positive. The figures of the difference set the figures of the answer.',
      unit: '%',
      nudge: 'Subtract first, in the order the formula gives, and count the figures of that difference.',
      ruleCard: 'ms-accuracy',
      reveal: [
        ...('average' in of ? [`The average is $(${t.trials.join(' + ')}) \\div 3 = ${measured}$ ${unit}.`] : []),
        `$${measured} - ${accepted} = ${difference}$`,
        `$${difference} \\div ${accepted} \\times 100 \\approx ${shownText(task)}\\%$`,
      ],
      wrongNote: 'Follow the formula from left to right: the difference, then the division, then × 100.',
      signed: true,
    },
    task,
    [
      { id: 'ms_error_over_measured', task: errorTask(measured, accepted, measured), witness: 'You divided by the measured value. The error is compared with the value it should have been.' },
      { id: 'ms_error_sign', task: errorTask(accepted, measured, accepted), witness: 'You subtracted the other way around, so the sign tells the opposite story about too high and too low.' },
    ],
  )
}

export function errorDraft(t: Trials, verdict: Verdict): PartsDraft {
  return {
    title: 'Accuracy, precision and percent error',
    prompt: `You measure ${t.what} three times. The accepted value is $${t.accepted}$ ${t.unit}.`,
    givens: [FORMULA],
    figures: [{ kind: 'table', spec: { head: ['Trial', `${t.heading} (${t.unit})`], rows: t.trials.map((x, i) => [`Trial ${i + 1}`, x]), rowHeads: true } }],
    parts: [verdictPart(t, verdict), errorPart(t)],
    params: { accepted: t.accepted, trials: t.trials.join(', '), variant: 'trial' in t.of ? 'one trial' : 'average' in t.of ? 'the average' : 'a later trial' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** What is measured, with the accepted value in units of its last place. */
interface Target {
  what: string
  heading: string
  unit: string
  accepted: number
  places: number
}

function targetOf(rng: Rng): Target {
  const metal = rng.pick([MATERIALS.aluminum, MATERIALS.iron, MATERIALS.copper])
  const liquid = rng.pick([['ethanol', 784], ['acetone', 561], ['methanol', 647]] as const)
  return rng.pick<Target>([
    { what: `the density of ${metal.name}`, heading: 'Density', unit: 'g/cm³', accepted: Math.round(Number(metal.density) * 100), places: 2 },
    { what: `the boiling point of ${liquid[0]}`, heading: 'Boiling point', unit: '°C', accepted: liquid[1], places: 1 },
    { what: 'the concentration of a test solution', heading: 'Concentration', unit: 'mol/L', accepted: rng.int(212, 886), places: 3 },
    { what: 'the mass of a brass weight', heading: 'Mass', unit: 'g', accepted: rng.int(2010, 4990), places: 2 },
    { what: 'the length of a steel rod', heading: 'Length', unit: 'cm', accepted: rng.int(212, 948), places: 1 },
    { what: 'the volume of a glass bulb', heading: 'Volume', unit: 'mL', accepted: rng.int(212, 948), places: 1 },
  ])
}

/**
 * Three deviations from the accepted value. "Close" is under one part in a hundred and "far" at least five, so that nobody
 * can argue about the words.
 */
function deviations(rng: Rng, A: number, verdict: Verdict): number[] {
  const small = Math.max(1, Math.floor(A * 0.004))
  const pct = (lo: number, hi: number) => Math.round((A * (lo + rng.next() * (hi - lo))) / 100)
  if (verdict === 'both' || verdict === 'precise') {
    const middle = verdict === 'both' ? 0 : rng.sign() * pct(5, 16)
    const s = rng.int(1, small)
    return rng.shuffle([middle - s, middle, middle + s])
  }
  if (verdict === 'average') {
    const [up, down] = [pct(3.2, 9), pct(3.2, 9)]
    return rng.shuffle([up, -down, down - up])
  }
  const middle = rng.sign() * pct(14, 26)
  const [up, down] = [pct(4, 8), pct(4, 8)]
  return rng.shuffle([middle + up, middle - down, middle + down - up])
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const verdict = planOf<Verdict>(seed, { both: 25, precise: 25, average: 25, neither: 25 })
  const { what, heading, unit, accepted: A, places } = targetOf(rng)
  const text = (n: number) => (n / 10 ** places).toFixed(places)
  const dev = deviations(rng, A, verdict)
  const trials = dev.map((d) => text(A + d)) as [string, string, string]
  // Ten units of the last place or more leave the difference two figures.
  const wide = ([1, 2, 3] as const).filter((i) => Math.abs(dev[i - 1]!) >= 10)
  const mean = dev.reduce((s, d) => s + d, 0) / 3
  const options: Trials['of'][] = [
    ...wide.map((trial) => ({ trial })),
    ...(Math.abs(mean) >= 10 ? [{ average: text(A + mean) }, { average: text(A + mean) }] : []),
    { later: text(A + rng.sign() * Math.round(A * (0.04 + rng.next() * 0.14))) },
  ]
  return sound(errorDraft({ what, heading, unit, accepted: text(A), trials, of: rng.pick(options) }, verdict))
}

export const ERROR: PartsTemplate = {
  id: 'ms.error',
  title: 'Accuracy, precision and percent error',
  description: 'Judge three trials against each other and against the accepted value, then find a percent error with its sign.',
  draw,
}
