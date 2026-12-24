/** tn.solve: from two buret readings to the moles of the standard, the moles of the unknown, and its molarity. */
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, tex, toFigs } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { acidOf, baseOf, equationOf, isAcid, neutral, show } from './write'

export interface Run {
  /** What is in the flask, and what is in the buret. One is an acid and the other a base. */
  unknown: string
  standard: string
  /** mL in the flask. */
  sample: number
  molarity: number
  /** The two readings in hundredths of a milliliter, so that their difference is exact. */
  start: number
  end: number
}

const THREE = { figs: 3 } as const
const FIGURES = 'Give three significant figures.'
const HINT = 'Type a number with three significant figures, like 0.0437.'
const mL = (hundredths: number): string => fixed(hundredths / 100, 2)
/** 0.03150: hundredths of a milliliter in liters, every digit kept. */
const liters = (hundredths: number): string => fixed(hundredths / 100000, 5)
/** What to print between a product and its rounded text. */
const equals = (exact: number, text: string): string => (Math.abs(exact - Number(text)) < 1e-12 ? '=' : '\\approx')

export function solveDraft(run: Run, story = 0): PartsDraft {
  const { unknown, standard, sample, molarity, start, end } = run
  const acid = isAcid(unknown)
  const n = neutral(acid ? unknown : standard, acid ? standard : unknown)
  const [u, k] = acid ? [n.coefficients[0], n.coefficients[1]] : [n.coefficients[1], n.coefficients[0]]
  const [U, S] = [show(unknown), show(standard)]
  const name = (acid ? acidOf(unknown) : baseOf(unknown)).name
  const [M, V] = [toFigs(molarity, 3), fixed(sample, 1)]
  const used = end - start
  const known = (molarity * used) / 100000
  const moles = (known * u) / k
  const answer = moles / (sample / 1000)
  const [knownText, molesText] = [toFigs(known, 3), toFigs(moles, 3)]
  const sampleLiters = fixed(sample / 1000, 4)
  const same = u === k

  const first = makePart(
    {
      id: 'a',
      label: `Moles of ${S}`,
      ask: `How many moles of ${S} came out of the buret? ${FIGURES}`,
      ...rounded(known, THREE),
      unit: 'mol',
      hint: HINT,
      nudge: 'How much liquid really came out between the two readings? And which unit of volume belongs to a molarity?',
      ruleCard: 'tn-steps',
      reveal: [`${mL(end)} mL − ${mL(start)} mL = ${mL(used)} mL, which is ${liters(used)} L.`, `$${liters(used)} \\times ${M} ${equals(known, knownText)} ${tex(knownText)}$ mol of ${S}`],
      wrongNote: 'Take the difference of the two readings first, turn it into liters, and multiply it by the molarity in the buret.',
    },
    [
      { id: 'tn_final_reading', ...roundedSlip((molarity * end) / 100000, THREE), witness: `You used all ${mL(end)} mL of the last reading. The buret did not start at zero.` },
      { id: 'tn_milliliters', ...roundedSlip((molarity * used) / 100, THREE), witness: `Your volume is still in milliliters. ${M} M means ${M} mol in one liter.` },
      { id: 'tn_wrong_volume', ...roundedSlip((molarity * sample) / 1000, THREE), witness: `You used the ${V} mL in the flask. The ${M} M solution is the one in the buret.` },
    ],
  )
  const ratio = makePart(
    {
      id: 'b',
      label: `Moles of ${U}`,
      ask: `How many moles of ${U} were in the flask? ${FIGURES}`,
      ...rounded(moles, THREE),
      unit: 'mol',
      hint: HINT,
      nudge: 'What do the two coefficients in the balanced equation say about the moles of the two substances?',
      ruleCard: 'tn-ratio',
      reveal: [`The equation pairs ${k} mol of ${S} with ${u} mol of ${U}.`, `$${tex(knownText)} \\times \\dfrac{${u}}{${k}} ${equals((Number(knownText) * u) / k, molesText)} ${tex(molesText)}$ mol of ${U}`],
      wrongNote: `Multiply the moles of ${S} by a fraction made of the two coefficients, with ${U} on top.`,
    },
    [
      { id: 'tn_ratio_ignored', ...roundedSlip(known, THREE), witness: `Those are the moles of ${S} from the first part. In this equation the two do not react one to one.` },
      { id: 'tn_ratio_flipped', ...roundedSlip((known * k) / u, THREE), witness: `Your ratio is upside down: you used ${k} mol of ${U} for ${u} mol of ${S}.` },
    ],
  )
  const last = makePart(
    {
      id: same ? 'b' : 'c',
      label: `Molarity of ${U}`,
      ask: `What is the molarity of the ${U}${same ? '' : ' in the flask'}? ${FIGURES}`,
      ...rounded(answer, THREE),
      unit: 'mol/L',
      hint: HINT,
      nudge: `Molarity is moles for each liter. How many moles of ${U} were there, and in which volume?`,
      ruleCard: 'tn-steps',
      reveal: [
        ...(same ? [`The two react one to one, so the flask held ${molesText} mol of ${U} too.`] : []),
        `The sample is ${V} mL, which is ${sampleLiters} L.`,
        `$\\dfrac{${tex(molesText)}}{${sampleLiters}} ${equals(Number(molesText) / (sample / 1000), toFigs(answer, 3))} ${toFigs(answer, 3)}$ mol/L`,
      ],
      wrongNote: `Divide the moles of ${U} by the volume of the solution that the ${U} was in, in liters.`,
    },
    [
      { id: 'tn_wrong_volume', ...roundedSlip(moles / (used / 100000), THREE), given: true, witness: `You divided by the ${mL(used)} mL from the buret. That was the volume of the ${S}.` },
      { id: 'tn_ratio_ignored', ...roundedSlip(known / (sample / 1000), THREE), witness: `You divided the moles of ${S} by the volume of the sample. The molarity you want belongs to ${U}.` },
      { id: 'tn_milliliters', ...roundedSlip(moles / sample, THREE), witness: `You divided by ${V}, so your volume is still in milliliters.` },
    ],
  )

  return {
    title: 'What a titration tells you',
    prompt: [
      `You measure ${V} mL of ${name}, ${U}, of unknown molarity into a flask and titrate it with ${M} M ${S}. The buret reads ${mL(start)} mL at the start and ${mL(end)} mL at the end point.`,
      `A ${V} mL sample of ${name}, ${U}, has an unknown molarity. You add ${M} M ${S} from a buret until the indicator changes color for good. The reading goes from ${mL(start)} mL to ${mL(end)} mL.`,
      `To find the molarity of some ${name}, ${U}, you titrate ${V} mL of it with ${M} M ${S}. Before you begin, the buret shows ${mL(start)} mL. At the end point it shows ${mL(end)} mL.`,
      `A flask holds ${V} mL of ${name}, ${U}, and nobody wrote down its molarity. A buret with ${M} M ${S} stands at ${mL(start)} mL. When all of the ${U} has reacted, it stands at ${mL(end)} mL.`,
    ][story % 4]!,
    display: [equationOf(n)],
    parts: same ? [first, last] : [first, ratio, last],
    // One to one, there is no part about the ratio. So nothing says how many parts there are until she has worked on the first.
    countAfter: 'a',
    params: { unknown, standard, sample, molarity, start, end, variant: `${acid ? 'acid' : 'base'} ${u}:${k}` },
  }
}

const LIST: Record<string, readonly (readonly [string, string])[]> = {
  'acid 1:1': [['HCl', 'NaOH'], ['HCl', 'KOH'], ['HNO3', 'NaOH'], ['HNO3', 'KOH'], ['HBr', 'NaOH'], ['CH3COOH', 'NaOH'], ['CH3COOH', 'KOH']],
  'base 1:1': [['NaOH', 'HCl'], ['KOH', 'HCl'], ['KOH', 'HNO3'], ['LiOH', 'HCl'], ['NaOH', 'HNO3']],
  'acid 1:2': [['H2SO4', 'NaOH'], ['H2SO4', 'KOH']],
  'base 1:2': [['Ba(OH)2', 'HCl'], ['Ba(OH)2', 'HNO3']],
  'acid 2:1': [['HCl', 'Ba(OH)2'], ['HNO3', 'Ba(OH)2'], ['HBr', 'Ba(OH)2']],
  'base 2:1': [['NaOH', 'H2SO4'], ['KOH', 'H2SO4'], ['LiOH', 'H2SO4']],
  'acid 1:3': [['H3PO4', 'NaOH'], ['H3PO4', 'KOH']],
}
/** Water holds about 0.2 mol of barium hydroxide in a liter. */
const mostOf = (formula: string): number => (formula === 'Ba(OH)2' ? 0.2 : 1.2)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'acid 1:1': 22, 'base 1:1': 13, 'acid 1:2': 21, 'base 1:2': 8, 'acid 2:1': 12, 'base 2:1': 9, 'acid 1:3': 15 })
  const [unknown, standard] = rng.pick(LIST[plan]!)
  const used = 10 * rng.int(120, 450)
  const start = 10 * rng.int(2, 60)
  // The scale of a buret ends at 50 mL.
  if (start + used > 5000) return null
  const sample = rng.pick([10, 15, 20, 25, 30])
  const molarity = rng.pick([0.1, 0.15, 0.2, 0.25].filter((m) => m <= mostOf(standard)))
  const [u, k] = plan.split(' ')[1]!.split(':').map(Number) as [number, number]
  const known = toFigs((molarity * used) / 100000, 3)
  const moles = (molarity * used * u) / (100000 * k)
  const result = moles / (sample / 1000)
  if (result < 0.03 || result > mostOf(unknown)) return null
  // Whoever rounds on the way, as the worked lines do, has to end at the same digits.
  if (toFigs((Number(known) * u) / k, 3) !== toFigs(moles, 3) || toFigs(Number(toFigs(moles, 3)) / (sample / 1000), 3) !== toFigs(result, 3)) return null
  const draft = solveDraft({ unknown, standard, sample, molarity, start, end: start + used }, rng.int(0, 3))
  // The two readings are the point of the first part, so their slip has to show.
  return draft.parts[0]!.traps.some((t) => t.id === 'tn_final_reading') ? draft : null
}

export const SOLVE: PartsTemplate = {
  id: 'tn.solve',
  title: 'Work the titration',
  description: 'Go from two buret readings to the moles of the standard and on to the molarity of the unknown.',
  draw,
}

