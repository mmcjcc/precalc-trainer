/** ph.solution: the ion a strong acid or base supplies, its concentration, and the pH. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { formulaDisplay } from '@/engine'
import { mantissa, SCALE_HINT, scaleFromConc } from './convert'
import { acidityPart, concTex, FIGURES, GIVENS, ionTex, KW, logSteps, makePart, PLACES, readConc, rounded, roundedConc, roundedSlip, scaleTex, SUM, TWO_FIGURES, TWO_PLACES, twoFigures, twoPlaces, type Ion } from './write'

type Sort = 'acid' | 'one' | 'two'

export interface Solute {
  formula: string
  name: string
  sort: Sort
}
/** Without sulfuric acid: its second proton leaves only in part, so its pH needs more than this. */
export const SOLUTES: readonly Solute[] = [
  { formula: 'HCl', name: 'hydrochloric acid', sort: 'acid' },
  { formula: 'HBr', name: 'hydrobromic acid', sort: 'acid' },
  { formula: 'HI', name: 'hydroiodic acid', sort: 'acid' },
  { formula: 'HNO3', name: 'nitric acid', sort: 'acid' },
  { formula: 'HClO4', name: 'perchloric acid', sort: 'acid' },
  { formula: 'LiOH', name: 'lithium hydroxide', sort: 'one' },
  { formula: 'NaOH', name: 'sodium hydroxide', sort: 'one' },
  { formula: 'KOH', name: 'potassium hydroxide', sort: 'one' },
  { formula: 'Ca(OH)2', name: 'calcium hydroxide', sort: 'two' },
  { formula: 'Sr(OH)2', name: 'strontium hydroxide', sort: 'two' },
  { formula: 'Ba(OH)2', name: 'barium hydroxide', sort: 'two' },
]

function ionPart(s: Solute, molarity: number): Part {
  const F = formulaDisplay(s.formula)
  const ion: Ion = s.sort === 'acid' ? 'H⁺' : 'OH⁻'
  const c = s.sort === 'two' ? 2 * molarity : molarity
  return makePart(
    {
      id: 'a',
      // One label for acids and bases: which ion it is, she decides.
      label: 'Concentration of its ion',
      ask: `In water, ${F} supplies one of the two ions, H⁺ or OH⁻. Find the concentration of the ion that it supplies, in mol/L. ${FIGURES}`,
      ...rounded(c, TWO_FIGURES),
      unit: 'mol/L',
      hint: 'Type a number with two significant figures.',
      nudge: 'All of it splits in water, because it is strong. How many of the ions you want come out of one formula unit?',
      ruleCard: 'ph-base',
      reveal:
        s.sort === 'two'
          ? [`Each ${F} supplies two OH⁻, so $${ionTex(ion)} = 2 \\times ${concTex(molarity)} = ${concTex(c)}$ mol/L.`]
          : [`${F} is strong, and each unit supplies one ${ion}. So $${ionTex(ion)}$ is the same as the molarity, $${concTex(c)}$ mol/L.`],
      wrongNote: 'Decide first whether it supplies H⁺ or OH⁻. Then count how many of those ions one formula unit holds, and multiply the molarity by that.',
      ...(s.sort === 'two' ? {} : { printed: 'each unit supplies one ion, so the answer is the molarity that the problem gives' }),
    },
    [
      s.sort === 'two' && { id: 'ph_one_hydroxide', ...roundedSlip(molarity, TWO_FIGURES), given: true, witness: `That is the concentration of ${F}. Look at the formula again: how many OH⁻ does one unit bring along?` },
      { id: 'ph_h_oh_swapped', answer: twoFigures(KW / c), value: KW / c, witness: `That is what is left of the other ion. The question asks about the one that ${F} supplies.` },
    ],
  )
}

/** The pH of a base, by way of its pOH. */
function basePart(s: Solute, molarity: number): Part {
  const c = s.sort === 'two' ? 2 * molarity : molarity
  const pOH = -Math.log10(c)
  const power = -Math.floor(Math.log10(c))
  const F = formulaDisplay(s.formula)
  return makePart(
    {
      id: 'b',
      label: 'pH',
      ask: `Find the pH. ${PLACES}`,
      ...rounded(SUM - pOH, TWO_PLACES),
      // Rounding the pOH first gives the same pH. The road through a rounded [H⁺] may not: a note, not a wrong answer.
      early: [-Math.log10(roundedConc(KW / c))],
      hint: SCALE_HINT,
      nudge: 'Which of the two, pH or pOH, belongs to the concentration you have just found? Start there.',
      ruleCard: 'ph-base',
      reveal: [`$${scaleTex('pOH')} = -\\log${ionTex('OH⁻')} = -\\log(${concTex(c)}) \\approx ${twoPlaces(pOH)}$`, `$${scaleTex('pH')} = 14.00 - ${twoPlaces(pOH)} = ${twoPlaces(SUM - Number(twoPlaces(pOH)))}$`],
      wrongNote: 'The concentration you found is that of OH⁻. So its log gives you the pOH, with the sign changed, and one more step takes you to the pH.',
    },
    [
      { id: 'ph_poh_as_ph', ...roundedSlip(pOH, TWO_PLACES), witness: 'That is the pOH. You took the log of [OH⁻] and stopped one step early.' },
      { id: 'ph_exponent_only', ...roundedSlip(SUM - power, TWO_PLACES), witness: `Your pOH was only the power of ten. The ${mantissa(c)} in front of it has a say too.` },
      s.sort === 'two' && { id: 'ph_one_hydroxide', ...roundedSlip(SUM + Math.log10(molarity), TWO_PLACES), witness: `You took the log of the concentration of ${F}, not of the OH⁻ that you found in the first part.` },
      { id: 'ph_ln_for_log', ...roundedSlip(SUM + Math.log(c), TWO_PLACES), witness: 'Your pOH came from the LN key. The pOH counts powers of ten, not powers of e.' },
      { id: 'ph_sign_dropped', ...roundedSlip(SUM + pOH, TWO_PLACES), witness: 'That is 14.00 plus the size of the pOH. Either you added, or your pOH was negative because the minus sign in front of the log was missing.' },
    ],
  )
}

const STORIES: readonly ((s: Solute, m: string) => string)[] = [
  (s, m) => `A ${m} M solution of ${s.name}, ${formulaDisplay(s.formula)}, is at 25 °C.`,
  (s, m) => (s.sort === 'acid' ? `You dilute ${s.name}, ${formulaDisplay(s.formula)}, with water until it is ${m} M. The solution is at 25 °C.` : `You dissolve ${s.name}, ${formulaDisplay(s.formula)}, in water. The solution you get is ${m} M, at 25 °C.`),
  (s, m) => `A bottle in the lab holds ${m} M ${s.name}, ${formulaDisplay(s.formula)}, at 25 °C.`,
  (s, m) => `For an experiment you need ${m} M ${s.name}, ${formulaDisplay(s.formula)}, at 25 °C.`,
]

export function solutionDraft(formula: string, molarity: number, story = 0): PartsDraft {
  const s = SOLUTES.find((x) => x.formula === formula)!
  const acid = s.sort === 'acid'
  const c = s.sort === 'two' ? 2 * molarity : molarity
  const pH = acid ? -Math.log10(c) : SUM + Math.log10(c)
  const toOther: PartTrap = { id: 'ph_h_oh_swapped', ...roundedSlip(SUM - pH, TWO_PLACES), witness: 'That is the pOH. You found [H⁺], and its log leads to the pH without a detour.' }
  const steps = logSteps(acid ? 'The pH' : 'The pOH', c)
  const subtract = { title: 'The pH', keys: '14 − 2nd (−) (ANS) → ENTER', why: 'ANS is the pOH with all its digits.' }
  return {
    title: 'From a molarity to the pH',
    prompt: STORIES[story % STORIES.length]!(s, readConc(molarity)),
    givens: GIVENS,
    parts: [ionPart(s, molarity), acid ? scaleFromConc('b', 'H⁺', c, false, [toOther]) : basePart(s, molarity), acidityPart('c', pH)],
    calc: { ti84: acid ? [steps[0]] : [steps[0], subtract], nspire: acid ? [steps[1]] : [steps[1], { ...subtract, keys: '14 − ctrl (−) (ans) → ctrl enter' }] },
    params: { formula, molarity, variant: s.sort === 'acid' ? 'acid' : s.sort === 'one' ? 'one OH⁻' : 'two OH⁻' },
  }
}

const RANGE: Record<Sort, readonly [number, number]> = { acid: [0.0002, 0.5], one: [0.0002, 0.5], two: [0.001, 0.01] }

function draw(rng: Rng, seed: number): PartsDraft | null {
  const sort = planOf(seed, { acid: 45, one: 25, two: 30 })
  const digits = rng.int(10, 99)
  // Doubled, a molarity of two figures must still have two.
  if (sort === 'two' && 2 * digits > 99 && (2 * digits) % 10 !== 0) return null
  const molarity = Number(`${digits}e-${rng.int(2, 5)}`)
  if (molarity < RANGE[sort][0] || molarity > RANGE[sort][1]) return null
  return solutionDraft(rng.pick(SOLUTES.filter((s) => s.sort === sort)).formula, molarity, rng.int(0, STORIES.length - 1))
}

export const SOLUTION: PartsTemplate = {
  id: 'ph.solution',
  title: 'The pH of a strong acid or base',
  description: 'Find the concentration of the ion a strong acid or base supplies, and from it the pH.',
  draw,
}
