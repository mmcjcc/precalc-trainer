/** gb.temperature: what the signs of ΔH and ΔS say, and the temperature where the sign of ΔG flips. */
import { equationText } from '@/content/chemistry/equations'
import { makePart, planOf, rounded } from '@/content/parts/build'
import { fixed, toFigs } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { SAME_AT_EVERY_T, valuesOf, verdictChoices, type Values } from './gibbs'
import { ROWS } from './table'
import { choose, clean, entropyLine, heatLine, inKilo, slipOf } from './write'

/** The signs of ΔH and ΔS of reaction 1. */
export type Signs = '-+' | '+-' | '--' | '++'
type When = 'every' | 'never' | 'low' | 'high'
const WHEN: Readonly<Record<Signs, When>> = { '-+': 'every', '+-': 'never', '--': 'low', '++': 'high' }
const word = (sign: string): string => (sign === '-' ? 'negative' : 'positive')

function whenSlip(signs: Signs, to: When): PartTrap | false {
  const right = WHEN[signs]
  if (to === right) return false
  const [h, s] = signs
  if (right === 'every' || right === 'never') {
    return to === 'every' || to === 'never'
      ? { id: 'gb_sign_verdict', answer: to, witness: 'You found that temperature does not matter here. Now look again at the sign that ΔG has all the time, and at what it means.' }
      : { id: 'gb_pull_together', answer: to, witness: 'You let the temperature decide. Write down the sign of ΔH and the sign of −TΔS: do they pull against each other?' }
  }
  if (to === 'low' || to === 'high') return { id: 'gb_high_low_swapped', answer: to, witness: 'Temperature does decide here, but at the other end. Ask when TΔS is small, and which term is left then.' }
  const byHeat = (to === 'every') === (h === '-')
  return byHeat
    ? { id: 'gb_enthalpy_only', answer: to, witness: `You went by ΔH alone: heat ${h === '-' ? 'comes out, so it always runs' : 'goes in, so it never runs'}. ΔS has a say as well.` }
    : { id: 'gb_entropy_only', answer: to, witness: `You went by ΔS alone: it is ${word(s!)}, so the reaction ${s === '+' ? 'always' : 'never'} runs. ΔH has a say as well.` }
}

const UNITS_FIRST = 'ΔS went in with its joules, while ΔH is in kilojoules. Look at the units first, and then at which of the two is on top.'
/**
 * ΔH and ΔS divided with the units they are printed in, one way up or the other. Both come out near 1, and she is asked for a
 * whole number, so both can end as the same entry. Then the note says only what is true of both: the units never matched.
 */
function unmatched(h: number, s: number): PartTrap[] {
  const [plain, inverted] = [h / s, s / h]
  // `given`: "reaction 1", "reaction 2" and the coefficients print these small numbers too, and nobody copies them from there.
  const aboutOne = [plain, inverted].some((x) => toFigs(x, 2) === '1.0')
  if (aboutOne) return [plain, inverted].map((x) => ({ id: 'gb_no_kj', ...slipOf(x, 0), given: true, witness: UNITS_FIRST }))
  const upright = { id: 'gb_no_kj', witness: 'You divided kilojoules by joules per kelvin. One of the two has to change its unit first.' } as const
  const turned = { id: 'gb_cross_inverted', witness: 'You divided ΔS by ΔH.' } as const
  const [n, m] = [plain, inverted].map((x) => fixed(x, 0)) as [string, string]
  return [
    { ...upright, ...slipOf(plain, 0) },
    { ...turned, ...slipOf(inverted, 0) },
    ...(n === m ? [{ ...upright, answer: n, given: true as const, witness: UNITS_FIRST }] : [{ ...upright, answer: n, given: true as const }, { ...turned, answer: m, given: true as const }].filter((x) => x.answer !== '0')),
  ]
}

const TELLINGS = [
  'You know only the signs of ΔH and ΔS for reaction 1, but the values for reaction 2.',
  'Here are two reactions. For the first one, look at the signs. For the second one, find the temperature where ΔG changes its sign.',
  'What do the signs of ΔH and ΔS tell you about the first reaction, and what do their values tell you about the second one?',
] as const

export function temperatureDraft(signs: Signs, { h, s, r }: Values, telling = 0): PartsDraft {
  const t = clean((1000 * h) / s)
  const kj = s / 1000
  const [hText, sText] = [fixed(h, 1), inKilo(s)]
  const freeBelow = h < 0
  const values = `${heatLine(h)}, ${entropyLine(s)}`
  return {
    title: 'Where the sign flips',
    prompt: TELLINGS[telling % TELLINGS.length]!,
    display: [`Reaction 1: ΔH ${word(signs[0]!)}, ΔS ${word(signs[1]!)}`, ...(r ? [`Reaction 2: ${equationText(r)}`, values] : [`Reaction 2: ${values}`])],
    givens: [SAME_AT_EVERY_T],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Reaction 1',
          ask: 'When can reaction 1 run by itself?',
          kind: 'choice',
          answer: WHEN[signs],
          choices: [
            { id: 'every', text: 'At every temperature' },
            { id: 'never', text: 'At no temperature' },
            { id: 'low', text: 'Only at low temperatures' },
            { id: 'high', text: 'Only at high temperatures' },
          ],
          layout: 'stack',
          nudge: 'Write ΔG = ΔH − TΔS and give each term its sign. Then let T grow from very small to very large.',
          ruleCard: 'gb-signs',
          reveal: revealSigns(signs),
          wrongNote: 'Find the sign of ΔH and the sign of −TΔS, and see which one wins when T is small and when T is large.',
        },
        (['every', 'never', 'low', 'high'] as const).map((to) => whenSlip(signs, to)),
      ),
      makePart(
        {
          id: 'b',
          label: 'Where ΔG is zero',
          ask: 'At what temperature is ΔG of reaction 2 equal to zero? Give it in kelvins, to the nearest whole number.',
          ...rounded(t, { places: 0 }),
          early: [h / Number(fixed(kj, 3)), h / Number(fixed(kj, 2))],
          unit: 'K',
          hint: 'Type a whole number.',
          nudge: 'If ΔG is zero, what do ΔH and TΔS have to be to each other?',
          ruleCard: 'gb-flip',
          reveal: [`$\\Delta S = ${fixed(s, 1)} \\div 1000 = ${sText}$ kJ/K`, `$0 = \\Delta H - T\\Delta S$, so $T = \\frac{\\Delta H}{\\Delta S} = \\frac{${hText}}{${sText}} \\approx ${fixed(t, 0)}$ K`],
          wrongNote: 'Set ΔH equal to TΔS and get T alone. Then check that ΔH and ΔS are in the same energy unit.',
        },
        [
          ...unmatched(h, s),
          { id: 'gb_cross_inverted', ...slipOf(kj / h, 0), witness: 'You divided ΔS by ΔH.' },
          ...[273, 273.15].map((k): PartTrap => ({ id: 'gb_gave_celsius', ...slipOf(t - k, 0), witness: 'You subtracted 273 at the end. That is the temperature in degrees Celsius.' })),
          ...[273, 273.15].map((k): PartTrap => ({ id: 'gb_gave_celsius', ...slipOf(t + k, 0), witness: 'You added 273 at the end, as if the division had given degrees Celsius.' })),
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Below that temperature',
          ask: 'Below that temperature, reaction 2 is …',
          kind: 'choice',
          answer: freeBelow ? 'yes' : 'no',
          choices: verdictChoices(),
          layout: 'row',
          nudge: 'Below the change-over, which is larger in size: ΔH or TΔS?',
          ruleCard: 'gb-signs',
          reveal: [`Below ${fixed(t, 0)} K, TΔS is smaller in size than ΔH, so ΔG has the sign of ΔH. That is ${freeBelow ? 'negative: spontaneous' : 'positive: not spontaneous'}.`],
          wrongNote: 'Put a temperature a little below that one into ΔG = ΔH − TΔS and look at the sign.',
        },
        [{ id: 'gb_high_low_swapped', answer: freeBelow ? 'no' : 'yes', witness: 'That is what holds on the other side of the change-over. Put a lower temperature into ΔG = ΔH − TΔS and look at the sign.' }],
      ),
    ],
    params: { signs, reaction: r?.id ?? '', h, s, variant: r ? 'a reaction with its values' : 'values alone' },
  }
}

function revealSigns(signs: Signs): string[] {
  const first = `ΔH is ${word(signs[0]!)}. ΔS is ${word(signs[1]!)}, so −TΔS is ${word(signs[1] === '+' ? '-' : '+')}.`
  switch (WHEN[signs]) {
    case 'every':
      return [first, 'Both terms are negative, so ΔG is negative at every temperature.']
    case 'never':
      return [first, 'Both terms are positive, so ΔG is negative at no temperature.']
    case 'low':
      return [first, 'ΔH wins while TΔS is small, so ΔG is negative only at low temperatures.']
    case 'high':
      return [first, 'ΔH wins until TΔS is large, so ΔG is negative only at high temperatures.']
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const crossing = ({ h, s }: Values): number => (1000 * h) / s
const crosses = (v: Values): boolean => v.h * v.s > 0 && Math.abs(v.s) >= 20 && crossing(v) >= 200 && crossing(v) <= 2000
/** Reactions whose change-over lies where the substances still have the states of the equation. */
export const CROSSING: readonly Values[] = ROWS.flatMap((x) => [x.forward, x.back].map(valuesOf).filter((v) => crosses(v) && crossing(v) - 273 >= x.from && crossing(v) - 273 <= x.upTo))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const source = planOf(seed, { own: 45, free: 55 })
  const signs = choose(seed, 1, { '-+': 25, '+-': 25, '--': 25, '++': 25 })
  // With two equal signs in reaction 1, reaction 2 gets the other pair: the worked answer of part a would be part c word for
  // word. Otherwise its signs are drawn apart from those of reaction 1.
  const negative = signs === '++' || (signs !== '--' && choose(seed, 2, { negative: 50, positive: 50 }) === 'negative')
  const telling = rng.int(0, TELLINGS.length - 1)
  if (source === 'own') return temperatureDraft(signs, rng.pick(CROSSING.filter((v) => v.h < 0 === negative)), telling)
  const sign = negative ? -1 : 1
  for (let i = 0; i < 200; i++) {
    const values = { h: (sign * rng.int(100, 2500)) / 10, s: (sign * rng.int(300, 3000)) / 10 }
    if (crosses(values)) return temperatureDraft(signs, values, telling)
  }
  return null
}

export const TEMPERATURE: PartsTemplate = {
  id: 'gb.temperature',
  title: 'Where the sign flips',
  description: 'Judge a reaction by the signs of ΔH and ΔS, and find the temperature where another one changes its mind.',
  draw,
}
