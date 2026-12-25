/**
 * uc.solve: every angle in [0°, 360°) or [0, 2π) where a function has a special value (sin θ = −√3/2, tan θ = 1,
 * cos θ = 0, csc θ = 2, sec θ = −√2), typed as a list in any order. Usually two answers, sometimes one. Values whose
 * answers include θ = 0 are left out (sin θ = 0, tan θ = 0, cos θ = 1, sec θ = 1): the range itself starts with 0,
 * so it would read as showing an answer. The figure is the unit circle and its axes; the answer angles are drawn once
 * she is done.
 */
import type { Rng } from '@/content/rng'
import type { TrigPart } from '@/content/types'
import {
  angleSay,
  exactDiv,
  exactInt,
  exactNum,
  exactTex,
  exactText,
  listText,
  qText,
  readExact,
  solveAnswer,
  solveSlips,
  type AngleUnit,
  type Q,
  type TrigExact,
  type TrigFn,
} from '@/engine/trig'
import { nspireExactKeys, tiExactKeys, ucSolveCalc } from '../trig/calc'
import { solveFigure } from '../trig/figure'
import { placing, placingLines } from '../trig/placing'
import { m } from '../trig/text'
import type { UcDrafted } from './drafted'
import { LIST_DEG_HINT, LIST_RAD_HINT } from './hints'
import { UC_RULE_IDS } from './rules'

/** The special values each function is solved for (as typed), none with θ = 0 among the answers. */
export const SOLVE_VALUES: Record<TrigFn, string[]> = {
  sin: ['1/2', '-1/2', '√2/2', '-√2/2', '√3/2', '-√3/2', '1', '-1'],
  cos: ['1/2', '-1/2', '√2/2', '-√2/2', '√3/2', '-√3/2', '0', '-1'],
  tan: ['1', '-1', '√3', '-√3', '√3/3', '-√3/3'],
  csc: ['2', '-2', '√2', '-√2', '2√3/3', '-2√3/3', '1', '-1'],
  sec: ['2', '-2', '√2', '-√2', '2√3/3', '-2√3/3', '-1'],
  cot: ['1', '-1', '√3', '-√3', '√3/3', '-√3/3', '0'],
}

const BASE: Record<TrigFn, 'sin' | 'cos' | 'tan'> = { sin: 'sin', cos: 'cos', tan: 'tan', csc: 'sin', sec: 'cos', cot: 'tan' }
const RANGE_TEX: Record<AngleUnit, string> = { deg: '[0^{\\circ}, 360^{\\circ})', rad: '[0, 2\\pi)' }

function ex(t: string): TrigExact {
  const v = readExact(t)
  if (v === null || v === 'undefined') throw new Error(`cannot read ${t}`)
  return v
}

/** The uc.solve problem for this function, value and unit (exported for the hand-worked tests). */
export function solveProblem(o: { fn: TrigFn; value: TrigExact; unit: AngleUnit }): UcDrafted {
  const { fn, value, unit } = o
  const degs = solveAnswer(fn, value)
  if (!degs.length) throw new Error(`no special angle has ${fn} = ${exactText(value)}`)
  const base = BASE[fn]
  const reciprocal = base !== fn
  const zeroCot = fn === 'cot' && exactNum(value) === 0
  const baseValue: TrigExact = !reciprocal ? value : zeroCot ? exactInt(0) : exactDiv(exactInt(1), value)
  const baseFn: 'sin' | 'cos' | 'tan' = zeroCot ? 'cos' : base
  const eq = `\\${fn}\\theta = ${exactTex(value)}`
  const baseEq = `\\${baseFn}\\theta = ${exactTex(baseValue)}`
  const answerText = listText(degs, unit)
  const say = (d: Q) => angleSay({ deg: d, unit })
  const reveal: string[] = []
  if (reciprocal) reveal.push(zeroCot ? `${m(eq)} exactly where ${m('\\cos\\theta = 0')}: ${m('\\cot\\theta = \\frac{\\cos\\theta}{\\sin\\theta}')}.` : `${m(eq)} means ${m(baseEq)}.`)
  const place = placing(baseFn, baseValue, unit, '\\theta', RANGE_TEX[unit])
  const onAxis = place.onAxis
  reveal.push(...placingLines(place))

  const reversed = [...degs].reverse()
  const forms = new Set<string>([listText(reversed, unit)])
  if (unit === 'deg') {
    forms.add(degs.map((d) => `${qText(d)}°`).join(', '))
    forms.add(reversed.map((d) => `${qText(d)}°`).join(', '))
  } else {
    forms.add(answerText.replace(/π/g, 'pi'))
    forms.add(listText(reversed, unit).replace(/π/g, 'pi'))
  }
  if (degs.length === 2) forms.add(answerText.replace(', ', ' and '))
  forms.delete(answerText)

  const part: TrigPart = {
    id: 'solutions',
    kind: 'angles',
    label: 'Every solution',
    ask: `Which angles ${m('\\theta')} in ${m(RANGE_TEX[unit])} have ${m(eq)}? List every one, separated by commas.`,
    formatHint: unit === 'deg' ? LIST_DEG_HINT : LIST_RAD_HINT,
    nudge: onAxis
      ? `${reciprocal ? 'Turn it into sin, cos or tan first. ' : ''}The value puts the point on an axis: find where on the unit circle that coordinate has this value.`
      : `${reciprocal ? 'Turn it into sin, cos or tan first. ' : ''}Find the reference angle from the size of the value, then each quadrant where the function has its sign, and put the reference angle there.`,
    ruleCard: UC_RULE_IDS.solve,
    reveal,
    answerText,
    forms: [...forms],
    check: { kind: 'angles', unit, degs: degs.map(qText), fn, value: exactText(value) },
    wrongNote: 'Not every angle there solves the equation, or one is missing. Find the reference angle, then each quadrant where the function has this sign.',
    traps: solveSlips(fn, value, unit).map((s) => ({ id: s.id, text: s.values.map(exactText).join(', '), witness: s.witness })),
  }

  // The calculator's one angle, in the unit asked: sin⁻¹ and tan⁻¹ in (−90°, 90°), cos⁻¹ in [0°, 180°].
  const x = exactNum(baseValue)
  const rad = baseFn === 'sin' ? Math.asin(x) : baseFn === 'cos' ? Math.acos(x) : Math.atan(x)
  const principal = unit === 'deg' ? (rad * 180) / Math.PI : rad
  const principalText = unit === 'deg' ? `${Number(principal.toFixed(6))}°` : `${Number(principal.toFixed(6))}`.replace('-', '−')
  return {
    question: 'solve',
    prompt: `Solve ${m(eq)} for ${m('\\theta')} in ${m(RANGE_TEX[unit])}. Give every solution exactly, in ${unit === 'deg' ? 'degrees' : 'radians'}.`,
    figure: solveFigure(
      degs.map((d) => d.n / d.d),
      degs.map((d) => say(d)),
    ),
    stages: [part],
    promisable: part.traps,
    calc: ucSolveCalc({ fn, unit, valueKeys: tiExactKeys(value), valueNs: nspireExactKeys(value), zero: zeroCot, principal, principalText: principalText.replace('-', '−') }),
    calcExpr: `${baseFn === 'sin' ? 'asin' : baseFn === 'cos' ? 'acos' : 'atan'}(${exactText(baseValue).replace(/√(\d+)/g, 'sqrt($1)')})`,
    ruleCards: [UC_RULE_IDS.solve, UC_RULE_IDS.signs, UC_RULE_IDS.special, UC_RULE_IDS.reciprocal, UC_RULE_IDS.axes],
  }
}

export function drawSolve(rng: Rng): UcDrafted {
  const fn = rng.pick(['sin', 'sin', 'sin', 'cos', 'cos', 'cos', 'tan', 'tan', 'csc', 'csc', 'sec', 'sec', 'cot', 'cot'] as const)
  const value = ex(rng.pick(SOLVE_VALUES[fn]))
  const unit: AngleUnit = rng.chance(0.5) ? 'deg' : 'rad'
  return solveProblem({ fn, value, unit })
}
