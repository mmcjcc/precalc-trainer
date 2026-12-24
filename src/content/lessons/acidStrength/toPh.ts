/** ka.toPh: the pH of a weak acid, or of ammonia, from its K and its molarity. */
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, sci } from '@/content/parts/format'
import { gradePart } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { formulaDisplay } from '@/engine'
import type { CalcStep } from '@/shared/types'
import { AMMONIA, capital, CONC_HINT, FIGURES, fullRoot, H, molar, MOLARITIES, OH, PLACES, powerTex, SCALE_HINT, SUM, SUM_LINE, TWO_FIGURES, TWO_PLACES, WEAK_ACIDS, weakOf, type Weak } from './write'

const conc = (x: number) => ({ answer: sci(x, 2), value: x })

function promptOf(w: Weak, c: string, story: number): string {
  const [F, base] = [formulaDisplay(w.formula), w === AMMONIA]
  const K = `$K_${base ? 'b' : 'a'} = ${powerTex(w.k)}$`
  const kind = base ? 'a weak base' : 'a weak acid'
  // Only the first proton counts here, and the table gives a K for each step.
  const known = w.formula === 'H2CO3' ? `${capital(w.name)}, ${F}, is ${kind}. For its first step, ${K}.` : `${capital(w.name)}, ${F}, is ${kind} with ${K}.`
  return [
    `${known} You have a ${c} M solution of it at 25 °C.`,
    `${known} A flask in the lab holds a ${c} M solution of it at 25 °C.`,
    `${known} For an experiment you make a ${c} M solution of it, at 25 °C.`,
    `${known} A bottle is labeled ${c} M ${F}, and it stands at 25 °C.`,
  ][story % 4]!
}

export function toPhDraft(formula: string, c: number, story = 0): PartsDraft {
  const w = weakOf(formula)
  const base = w === AMMONIA
  const [F, C] = [formulaDisplay(formula), molar(c)]
  const [ion, ionTex, K, Kw] = base ? ['OH⁻', OH, 'K_b', 'Kb'] : ['H⁺', H, 'K_a', 'Ka']
  const x = Math.sqrt(w.k * c)
  const full = fullRoot(w.k, c)
  const scale = (v: number) => (base ? SUM + Math.log10(v) : -Math.log10(v))
  const pH = scale(x)
  const long = powerTex(x, 4)
  const pOH = -Math.log10(x)
  const whole = -Math.floor(Math.log10(x))
  const first = makePart(
    {
      id: 'a',
      label: `[${ion}]`,
      ask: `Find [${ion}] in mol/L. ${FIGURES}`,
      ...rounded(x, TWO_FIGURES),
      answer: sci(x, 2),
      alt: [full],
      unit: 'mol/L',
      hint: CONC_HINT,
      nudge: `Call the part that splits x. Which two concentrations are equal to x, and what is about equal to C?`,
      ruleCard: 'ka-small',
      reveal: [
        `$${K} = \\dfrac{x^2}{C - x} \\approx \\dfrac{x^2}{C}$, so $x^2 = ${K} \\times C = ${powerTex(w.k)} \\times ${C} = ${powerTex(w.k * c, 3)}$`,
        `$x = ${ionTex} = \\sqrt{${powerTex(w.k * c, 3)}} \\approx ${powerTex(x)}$ mol/L`,
      ],
      wrongNote: `Set ${Kw} equal to x²/C and solve it for x. Then put your x back in and see whether ${Kw} comes out.`,
    },
    [
      { id: 'ka_no_square_root', ...conc(w.k * c), given: true, witness: `That is ${Kw} times the molarity, which is x². One more step takes you to x.` },
      { id: 'ka_treated_as_strong', ...roundedSlip(c, TWO_FIGURES), given: true, witness: `That is the molarity of ${F}. It would be [${ion}] only if every molecule made an ion, and ${F} is weak.` },
      { id: 'ka_divided_by_molarity', ...conc(Math.sqrt(w.k / c)), witness: `You took the square root of ${Kw} divided by the molarity. Solve ${Kw} = x²/C for x² once more.` },
    ],
  )
  const second = makePart(
    {
      id: 'b',
      label: 'pH',
      ask: `Find the pH. ${PLACES}`,
      ...rounded(pH, TWO_PLACES),
      alt: [scale(full)],
      slack: 1,
      hint: SCALE_HINT,
      nudge: `Which of the two, pH or pOH, belongs to the ion you have just found? Start there.`,
      ruleCard: 'ka-ph',
      reveal: base
        ? [`$\\mathrm{pOH} = -\\log${OH} = -\\log(${long}) \\approx ${fixed(pOH, 2)}$`, `$\\mathrm{pH} = 14.00 - ${fixed(pOH, 2)} = ${fixed(SUM - Number(fixed(pOH, 2)), 2)}$`]
        : [`$\\mathrm{pH} = -\\log${H} = -\\log(${long}) \\approx ${fixed(pH, 2)}$`],
      wrongNote: base ? 'The log of [OH⁻], with its sign changed, is the pOH. One more step takes you to the pH.' : 'Take the log of [H⁺], with base ten, and change its sign.',
    },
    [
      base && { id: 'ph_poh_as_ph', ...roundedSlip(pOH, TWO_PLACES), witness: 'That is the pOH. You took the log of [OH⁻] and stopped one step early.' },
      { id: 'ka_treated_as_strong', ...roundedSlip(scale(c), TWO_PLACES), witness: `That is the pH of something strong with this molarity. You used ${C} mol/L for [${ion}], and not the small part that has split.` },
      { id: 'ka_no_square_root', ...roundedSlip(scale(w.k * c), TWO_PLACES), witness: `You used ${Kw} times the molarity as [${ion}]${c === 1 ? `, which at this molarity is the same number as ${Kw}` : ''}. That is x², not x.` },
      { id: 'ka_log_of_k', ...roundedSlip(scale(w.k), TWO_PLACES), witness: `You used ${Kw} as if it were [${ion}]. ${Kw} belongs to the ${base ? 'base' : 'acid'}, whatever the molarity is.` },
      !base && { id: 'ka_step_too_many', ...roundedSlip(SUM - pH, TWO_PLACES), witness: 'That is the pOH. You took one step too many: [H⁺] leads straight to the pH.' },
      { id: 'ph_ln_for_log', ...roundedSlip(base ? SUM + Math.log(x) : -Math.log(x), TWO_PLACES), witness: `Your number comes from the LN key. The ${base ? 'pOH' : 'pH'} counts powers of ten, not powers of e.` },
      !base && { id: 'ph_sign_dropped', ...roundedSlip(-pH, TWO_PLACES), witness: 'That is the log of [H⁺] itself. The pH is the opposite of it, with a minus sign in front.' },
      base && { id: 'ph_sign_dropped', ...roundedSlip(SUM + pOH, TWO_PLACES), witness: 'You added the pOH to 14.00. The pH and the pOH together make 14.00, so here neither of them can be larger than that.' },
      { id: 'ph_exponent_only', ...roundedSlip(base ? SUM - whole : whole, TWO_PLACES), witness: `Your ${base ? 'pOH' : 'pH'} was only the power of ten. The number in front of it has a say too.` },
    ],
  )
  const last = 'Keep all the digits until the end, and round only what you write down.'
  const [m, e] = w.k.toExponential(1).split('e-') as [string, string]
  const ti: CalcStep[] = [
    { title: `[${ion}]`, keys: `2nd x² (√) ${m} 2nd , (EE) (−) ${Number(e)} × ${C} ) → ENTER`, why: `2nd , (EE) types “times ten to the”. ${last}`, caution: 'Use the (−) key for the minus of the power, not the subtraction key.' },
    { title: base ? 'The pOH' : 'The pH', keys: '(−) LOG 2nd (−) (ANS) ) → ENTER', why: 'ANS is the concentration with all its digits.' },
    ...(base ? [{ title: 'The pH', keys: '14 − 2nd (−) (ANS) → ENTER', why: 'Now ANS is the pOH.' }] : []),
  ]
  const ns: CalcStep[] = [
    { title: `[${ion}]`, keys: `x := √(${m}·10^(−${Number(e)})·${C}) → ctrl enter`, why: `This also keeps the concentration as x, with all its digits. ${last}`, caution: 'Use the (−) key for the minus of the power, not the subtraction key.' },
    { title: base ? 'The pOH' : 'The pH', keys: '−log(x,10) → ctrl enter', why: 'The base 10 goes behind the comma.' },
    ...(base ? [{ title: 'The pH', keys: '14 − ctrl (−) (ans) → ctrl enter', why: 'ans is the pOH with all its digits.' }] : []),
  ]
  return {
    title: 'From K to the pH',
    prompt: promptOf(w, C, story),
    givens: ['You may take C − x as C here, because x is very small.', ...(base ? [SUM_LINE] : [])],
    parts: [first, second],
    calc: { ti84: ti, nspire: ns },
    params: { formula, c, variant: base ? 'base' : 'acid' },
  }
}

/** Whether her own rounded concentration, carried on, still gives a pH that is taken as right. */
export function carriesOn({ parts, params }: PartsDraft): boolean {
  const [a, b] = parts as [Part, Part]
  const values = a.kind === 'decimal' ? [a.value, ...(a.alt ?? [])] : []
  return values.every((v) => {
    const hers = Number(sci(v, 2).replace(' x 10^', 'e'))
    const pH = params!.variant === 'base' ? SUM - Number(fixed(-Math.log10(hers), 2)) : -Math.log10(hers)
    return gradePart(b, { b: fixed(pH, 2) }).verdict === 'correct'
  })
}

/** Small enough for the shortcut, as textbooks draw the line. */
const shortcut = (w: Weak, c: number): boolean => c / w.k >= 400 && c <= w.most
const fitting = (w: Weak): number[] => MOLARITIES.filter((c) => shortcut(w, c))

/** Without benzoic acid: water holds so little of it that only two molarities would be left. */
const SOLUTES = WEAK_ACIDS.filter((w) => fitting(w).length > 2)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const w = planOf(seed, { acid: 75, base: 25 }) === 'base' ? AMMONIA : rng.pick(SOLUTES)
  const draft = toPhDraft(w.formula, rng.pick(fitting(w)), rng.int(0, 3))
  return carriesOn(draft) && !String(draft.parts[0]!.answer).startsWith('1.0 ') ? draft : null
}

export const TO_PH: PartsTemplate = {
  id: 'ka.toPh',
  title: 'The pH of a weak acid or base',
  description: 'Use Ka or Kb and the molarity to find [H⁺] or [OH⁻], and from it the pH.',
  draw,
}
