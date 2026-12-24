/** What the three problem types share: the two constants, how a concentration is written, calculator steps, and the last question. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { makePart, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, pretty, sci, tex, toFigs } from '@/content/parts/format'
import { gradePart } from '@/content/parts/grade'
import type { Part } from '@/content/parts/types'
import type { CalcStep } from '@/shared/types'

export const GIVENS = [CONSTANTS.waterProduct.line, CONSTANTS.phSum.line]
export const KW = CONSTANTS.waterProduct.value
export const SUM = CONSTANTS.phSum.value

export const TWO_PLACES = { places: 2 } as const
export const TWO_FIGURES = { figs: 2 } as const
export const PLACES = 'Round to two decimal places.'
export const FIGURES = 'Give two significant figures.'

export type Ion = 'H⁺' | 'OH⁻'
export type Scale = 'pH' | 'pOH'
export const scaleOf = (ion: Ion): Scale => (ion === 'H⁺' ? 'pH' : 'pOH')
export const ionOf = (scale: Scale): Ion => (scale === 'pH' ? 'H⁺' : 'OH⁻')
export const otherIon = (ion: Ion): Ion => (ion === 'H⁺' ? 'OH⁻' : 'H⁺')

/** KaTeX: "[\mathrm{H^+}]", "\mathrm{pOH}". */
export const ionTex = (ion: Ion): string => (ion === 'H⁺' ? '[\\mathrm{H^+}]' : '[\\mathrm{OH^-}]')
export const scaleTex = (scale: Scale): string => `\\mathrm{${scale}}`

/** A concentration as it is typed and as it is read: 0.00045 plainly, or with a power of ten. */
export const typedConc = (c: number, inPowers = false): string => (inPowers ? sci(c, 2) : toFigs(c, 2))
export const readConc = (c: number, inPowers = false): string => pretty(typedConc(c, inPowers))
export const concTex = (c: number, inPowers = false): string => tex(typedConc(c, inPowers))

/** Every entry an honest student may reach with rounded numbers has to be right too, or these numbers are not used. */
export function fair(part: Part, entries: readonly string[]): boolean {
  return entries.every((text) => gradePart(part, { [part.id]: text }).verdict === 'correct')
}
export const twoPlaces = (x: number): string => fixed(x, 2)
export const twoFigures = (x: number): string => sci(x, 2)
/** A concentration as she writes it down: with two figures. */
export const roundedConc = (c: number): number => Number(twoFigures(c).replace(' x 10^', 'e'))

export { makePart, rounded, roundedSlip }

// --- the calculator -----------------------------------------------------------------------------------------------------

export const ROUND_LAST = 'Keep all the digits until the end, and round only what you write down.'
const mantissaAndPower = (c: number): [string, number] => {
  const [m, e] = c.toExponential(1).split('e') as [string, string]
  return [m, Number(e)]
}
const nsNumber = (c: number): string => {
  const [m, e] = mantissaAndPower(c)
  return `${m}·10^(−${-e})`
}

/** −log of a concentration. */
export function logSteps(name: string, c: number): [CalcStep, CalcStep] {
  const [m, e] = mantissaAndPower(c)
  const shows = `The screen shows about ${fixed(-Math.log10(c), 4)}. ${ROUND_LAST}`
  return [
    { title: name, keys: `(−) LOG ${m} 2nd , (EE) (−) ${-e} ) → ENTER`, why: `2nd , (EE) types “times ten to the”. ${shows}`, caution: 'Use the (−) key for both minus signs, not the subtraction key. LN is a different key and gives a different number.' },
    { title: name, keys: `−log(${nsNumber(c)},10) → ctrl enter`, why: `The base 10 goes behind the comma. ${shows}`, caution: 'Use the (−) key for both minus signs, not the subtraction key. ln gives a different number.' },
  ]
}

/** Ten to the minus of a pH or a pOH. */
export function tenSteps(name: string, scale: Scale, x: number): [CalcStep, CalcStep] {
  const c = 10 ** -x
  const [m, e] = [(c / 10 ** Math.floor(Math.log10(c))).toFixed(4), Math.floor(Math.log10(c))]
  const means = (screen: string) => `The screen shows about ${screen}, which means ${m} × 10${e === -1 ? '⁻¹' : pretty(`^(${e})`)}. ${ROUND_LAST}`
  const caution = 'Type the minus with the (−) key. Without it you get a huge number, and that cannot be a concentration.'
  return [
    { title: name, keys: `2nd LOG (10ˣ) (−) ${twoPlaces(x)} → ENTER`, why: `2nd LOG undoes LOG, so it takes you from the ${scale} back to the concentration. ${means(e >= -3 ? c.toPrecision(5) : `${m}ᴇ−${-e}`)}`, caution },
    { title: name, keys: `10^(−${twoPlaces(x)}) → ctrl enter`, why: `Ten to a power undoes log, so it takes you from the ${scale} back to the concentration. ${means(e >= -3 ? c.toPrecision(5) : `${m}ᴇ−${-e}`)}`, caution },
  ]
}

// --- the last question ----------------------------------------------------------------------------------------------------

/** Acidic or basic, once the pH is known. */
export function acidityPart(id: string, pH: number): Part {
  const acidic = pH < 7
  return makePart(
    {
      id,
      label: 'Acidic or basic',
      ask: 'What kind of solution is it?',
      kind: 'choice',
      answer: acidic ? 'acidic' : 'basic',
      choices: [
        { id: 'acidic', text: 'Acidic' },
        { id: 'basic', text: 'Basic' },
      ],
      layout: 'row',
      nudge: 'Pure water sits in the middle of the scale at 25 °C. On which side of it is this pH?',
      ruleCard: 'ph-scale',
      reveal: [`The pH is ${twoPlaces(pH)}. That is ${acidic ? 'below' : 'above'} 7, so there is more ${acidic ? 'H⁺ than OH⁻' : 'OH⁻ than H⁺'}, and the solution is ${acidic ? 'acidic' : 'basic'}.`],
      wrongNote: 'Compare the pH with the pH of pure water, which is 7 at 25 °C.',
    },
    [{ id: 'ph_scale_backwards', answer: acidic ? 'basic' : 'acidic', witness: `You read a pH of ${twoPlaces(pH)} from the wrong end of the scale. The pH goes down when there is more H⁺.` }],
  )
}
