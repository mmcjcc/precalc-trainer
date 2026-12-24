/** ph.convert: from one of [H⁺], [OH⁻], pH and pOH to the other three, and then acidic or basic. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import {
  acidityPart, concTex, fair, FIGURES, GIVENS, ionOf, ionTex, KW, logSteps, makePart, otherIon, PLACES, readConc, rounded, roundedConc, roundedSlip, scaleOf, scaleTex, SUM, tenSteps, TWO_FIGURES, TWO_PLACES,
  twoFigures, twoPlaces, type Ion, type Scale,
} from './write'

export type Start = Ion | Scale
export const isIon = (s: Start): s is Ion => s === 'H⁺' || s === 'OH⁻'

export const CONC_HINT = 'Scientific notation is best here. The ×10ⁿ key puts in the power of ten.'
export const SCALE_HINT = 'Type a number with two decimal places.'

/** −log of the ion's own concentration, which the problem prints. `more`: slips of the problem it stands in, and `inPowers` as the prompt writes it. */
export function scaleFromConc(id: string, ion: Ion, c: number, inPowers: boolean, more: readonly (PartTrap | false)[] = []): Part {
  const [scale, L] = [scaleOf(ion), Math.log10(c)]
  const power = -Math.floor(L)
  return makePart(
    {
      id,
      label: scale,
      ask: `Find the ${scale}. ${PLACES}`,
      ...rounded(-L, TWO_PLACES),
      hint: SCALE_HINT,
      nudge: `The ${scale} is a short way to write [${ion}]. Which operation asks “ten to what power gives this number?”`,
      ruleCard: 'ph-define',
      reveal: [`$${scaleTex(scale)} = -\\log${ionTex(ion)} = -\\log(${concTex(c, inPowers)}) \\approx ${twoPlaces(-L)}$`],
      wrongNote: `Take the log of [${ion}], with base ten, and change its sign. A quick check: your number has to lie next to the power of ten, without its minus sign.`,
    },
    [
      ...more,
      { id: 'ph_ln_for_log', ...roundedSlip(-Math.log(c), TWO_PLACES), witness: `That is what the LN key gives. The ${scale} counts powers of ten, not powers of e.` },
      { id: 'ph_sign_dropped', ...roundedSlip(L, TWO_PLACES), witness: `That is the log of [${ion}] itself. The ${scale} is the opposite of it, with a minus sign in front.` },
      { id: 'ph_exponent_only', ...roundedSlip(power, TWO_PLACES), witness: `You read off the power of ten and left out the ${mantissa(c)} in front of it.` },
    ],
  )
}
export const mantissa = (c: number): string => c.toExponential(1).split('e')[0]!

/** −log of a concentration that was written down with two figures first. */
const throughRounded = (c: number): number => -Math.log10(roundedConc(c))

/**
 * 14.00 minus the other one of the two. Rounded before or after, that is the same number, so there is no slack. The longer
 * road by way of the two concentrations and Kw may miss by a hundredth when they were rounded: a note, not a wrong answer.
 */
function scaleFromScale(id: string, scale: Scale, known: number, given: boolean): Part {
  const other: Scale = scale === 'pH' ? 'pOH' : 'pH'
  return makePart(
    {
      id,
      label: scale,
      ask: `Find the ${scale}. ${PLACES}`,
      ...rounded(SUM - known, TWO_PLACES),
      early: [throughRounded(KW / 10 ** -known), throughRounded(KW / roundedConc(10 ** -known)), SUM - throughRounded(10 ** -known)],
      hint: SCALE_HINT,
      nudge: `You know the ${other} already. What do the two of them always add up to at 25 °C?`,
      ruleCard: 'ph-water',
      reveal: [`$${scaleTex(scale)} = 14.00 - ${scaleTex(other)} = 14.00 - ${twoPlaces(known)} = ${twoPlaces(SUM - known)}$`],
      wrongNote: `Take the ${other} away from the number that the two add up to. When you add your ${scale} and the ${other}, that number has to come back.`,
    },
    [{ id: 'ph_h_oh_swapped', ...roundedSlip(known, TWO_PLACES), ...(given ? { given: true as const } : {}), witness: `That is the ${other}, which you had already. The ${scale} belongs to [${ionOf(scale)}].` }],
  )
}

/**
 * Ten to the minus of the ion's own pH or pOH, which is known. `other` is the concentration of the other ion, when she has
 * it already: then she may also divide Kw by it.
 */
function concFromScale(id: string, ion: Ion, x: number, other: { value: number; given: boolean } | null): Part {
  const scale = scaleOf(ion)
  const whole = Math.floor(x)
  const minusLost = `That is ten to the power +${twoPlaces(x)}. The minus sign in front of the ${scale} is missing.`
  return makePart(
    {
      id,
      label: `[${ion}]`,
      ask: `Find [${ion}] in mol/L. ${FIGURES}`,
      ...rounded(10 ** -x, TWO_FIGURES),
      // The written form is always a power of ten, also from 0.001 up.
      answer: twoFigures(10 ** -x),
      slack: 1,
      unit: 'mol/L',
      hint: CONC_HINT,
      nudge: other ? `There are two ways: undo the ${scale}, or use what [H⁺] times [OH⁻] always makes at 25 °C.` : `The ${scale} came from a log. What undoes a log with base ten?`,
      ruleCard: other ? 'ph-water' : 'ph-define',
      reveal: [
        `$${ionTex(ion)} = 10^{-${scaleTex(scale)}} = 10^{-${twoPlaces(x)}} \\approx ${concTex(10 ** -x, true)}$ mol/L`,
        ...(other ? [`The other way: $${ionTex(ion)} = \\dfrac{K_w}{${ionTex(otherIon(ion))}} = \\dfrac{1.0 \\times 10^{-14}}{${concTex(other.value, true)}}$, which comes out the same up to rounding.`] : []),
      ],
      wrongNote: `Raise ten to the minus ${scale}. The power of ten in your answer has to lie next to the ${scale}, with a minus sign.`,
    },
    [
      other && { id: 'ph_h_oh_swapped', ...conc(other.value), ...(other.given ? { given: true as const } : {}), witness: `That is [${otherIon(ion)}], which you had already. This part asks about the other ion.` },
      // Kw upside down gives the very same number, so the note must be true of that road too.
      { id: 'ph_sign_dropped', ...conc(10 ** x), witness: other ? `${minusLost} Dividing [${otherIon(ion)}] by Kw, the wrong way up, gives the same huge number.` : minusLost },
      other && { id: 'ph_times_kw', ...conc(KW * other.value), witness: `You multiplied [${otherIon(ion)}] by Kw. The two concentrations multiplied together make Kw, so one of them comes from a division.` },
      { id: 'ph_ln_for_log', ...conc(Math.exp(-x)), witness: `That is e to the minus ${twoPlaces(x)}. The ${scale} counts powers of ten, not powers of e.` },
      whole > 0 && { id: 'ph_exponent_only', ...conc(10 ** -whole), witness: `You used only the ${whole} of the ${scale}. The digits behind the decimal point count too: they make the number in front of the power of ten.` },
    ],
  )
}
/** A slip on a concentration, written with a power of ten. */
const conc = (value: number): { answer: string; value: number } => ({ answer: twoFigures(value), value })

/** What is known, in the prompt's words: "[H⁺] = 3.2 × 10⁻⁴ mol/L", "pH = 8.25". */
const known = (start: Start, value: number): string => (isIon(start) ? `[${start}] = ${readConc(value, true)} mol/L` : `${start} = ${twoPlaces(value)}`)

/** The sentences tell nothing about the solution but its number: a drink or a cleaner would give the last part away. */
const STORIES: readonly ((what: string) => string)[] = [
  (w) => `A clear solution is at 25 °C and has ${w}.`,
  (w) => `You test a solution at 25 °C and find ${w}.`,
  (w) => `The label on a flask says: 25 °C, ${w}.`,
  (w) => `A lab report describes a solution at 25 °C with ${w}.`,
  (w) => `Your lab partner measured a solution at 25 °C and wrote down ${w}.`,
  (w) => `A sample from a chemical plant is at 25 °C and has ${w}.`,
]

export function convertDraft(start: Start, value: number, story = 0): PartsDraft {
  const own: Ion = isIon(start) ? start : ionOf(start)
  const other = otherIon(own)
  /** pH or pOH of the ion the problem starts from. */
  const x = isIon(start) ? -Math.log10(value) : value
  const c = isIon(start) ? value : 10 ** -value
  const parts = isIon(start)
    ? [scaleFromConc('a', own, value, true), scaleFromScale('b', scaleOf(other), x, false), concFromScale('c', other, SUM - x, { value: c, given: true })]
    : [concFromScale('a', own, x, null), scaleFromScale('b', scaleOf(other), x, true), concFromScale('c', other, SUM - x, { value: c, given: false })]
  const pH = own === 'H⁺' ? x : SUM - x
  const first = isIon(start) ? logSteps(`The ${scaleOf(own)}`, value) : tenSteps(`[${own}]`, scaleOf(own), x)
  const last = tenSteps(`[${other}]`, scaleOf(other), SUM - x)
  return {
    title: 'One number gives the other three',
    prompt: STORIES[story % STORIES.length]!(known(start, value)),
    givens: GIVENS,
    parts: [...parts, acidityPart('d', pH)],
    calc: { ti84: [first[0], last[0]], nspire: [first[1], last[1]] },
    params: { start, value, variant: `from ${isIon(start) ? `[${start}]` : start}` },
  }
}

/** Her own rounded numbers, carried on by either road, must not cost her the next part. */
export function carriesOn(draft: PartsDraft): boolean {
  const [a, b, c] = draft.parts as [Part, Part, Part, Part]
  const value = (p: Part): number => (p.kind === 'decimal' ? p.value : NaN)
  if (a.label.startsWith('p')) {
    const x = Number(twoPlaces(value(a)))
    const y = twoPlaces(SUM - x)
    const given = Number(draft.params!.value)
    // The worked line prints ten to the rounded number, so that one has to give the very answer.
    return fair(b, [y]) && twoFigures(10 ** -Number(y)) === (c as { answer: string }).answer && fair(c, [twoFigures(KW / given)])
  }
  return fair(c, [twoFigures(KW / roundedConc(value(a)))])
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const start = planOf(seed, { 'H⁺': 25, 'OH⁻': 25, pH: 25, pOH: 25 })
  // Hundredths of a pH, or a mantissa in tenths and a power of ten.
  const value = isIon(start) ? Number(`${rng.int(11, 98)}e-${rng.int(3, 14)}`) : rng.int(70, 1330) / 100
  const x = isIon(start) ? -Math.log10(value) : value
  // Next to neutral, "acidic or basic" would hang on a rounding.
  if (x < 0.7 || x > 13.3 || (x >= 6.5 && x <= 7.5)) return null
  const draft = convertDraft(start, value, rng.int(0, STORIES.length - 1))
  return carriesOn(draft) ? draft : null
}

export const CONVERT: PartsTemplate = {
  id: 'ph.convert',
  title: 'One number gives the other three',
  description: 'Go from one of [H⁺], [OH⁻], pH and pOH to the others, and say what kind of solution it is.',
  draw,
}
