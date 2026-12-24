/**
 * Calculator steps (TI-84 Plus CE and TI-Nspire CX II): the numerical derivative checks a slope, and the TI-84 draws the
 * tangent. They only check: a test that says "limit definition" wants the algebra.
 */
import { convertExpr } from '@/content/calc/format'
import type { CalcPanels, CalcStep } from '@/shared/types'

const keyed = (n: number): string => String(n).replace(/^-/, '(−)')
const plain = (n: number): string => String(n).replace(/^-/, '−')
const tiExpr = (expr: string, v = 'x'): string => convertExpr('ti84', expr, v).replace(/\(-\)/g, '(−)').replace(/(?<!\()-(?!\))/g, '−')
const nsExpr = (expr: string, v = 'x'): string => convertExpr('nspire', expr, v).replace(/-/g, '−').replace(/\*/g, '·')

const WHY = 'It works out the slope from two points that are very close together. A result like 42.999999 is a rounded whole number.'
const CAUTION = 'This only checks your answer. When a test says “limit definition”, it wants to see the algebra.'

function slopeSteps(expr: string, a: number): { ti: CalcStep; ns: CalcStep } {
  return {
    ti: { title: 'Check the slope', keys: `MATH → 8:nDeriv( → fill the boxes: X, then ${tiExpr(expr)}, then X = ${keyed(a)} → ENTER`, why: WHY, caution: CAUTION },
    ns: { title: 'Check the slope', keys: `menu → 4:Calculus → 1:Numerical Derivative at a Point → Variable x, Value ${plain(a)}, 1st Derivative → OK → ${nsExpr(expr)} → enter`, why: WHY, caution: CAUTION },
  }
}

export function slopeCalc(expr: string, a: number): CalcPanels {
  const { ti, ns } = slopeSteps(expr, a)
  return { ti84: [ti], nspire: [ns] }
}

/** The slope, and then the line on the graph. The point is always inside the standard window. */
export function tangentCalc(expr: string, a: number): CalcPanels {
  const { ti, ns } = slopeSteps(expr, a)
  return {
    ti84: [
      ti,
      { title: 'Draw the curve', keys: `Y= → Y1 = ${tiExpr(expr)} → ZOOM → 6:ZStandard`, why: 'The point of the problem is inside this window.' },
      { title: 'Draw the tangent', keys: `2nd PRGM (DRAW) → 5:Tangent( → ${keyed(a)} → ENTER`, why: 'It draws the line and writes its equation at the bottom of the screen. Compare it with yours.', caution: 'The numbers in that equation are rounded. 2nd PRGM (DRAW) → 1:ClrDraw takes the line away again.' },
    ],
    nspire: [
      ns,
      { title: 'See whether your line touches', keys: `On a Graphs page: f1(x) = ${nsExpr(expr)} → enter → tab → f2(x) = your line → enter`, why: 'A tangent touches the curve at the point and runs along it there. If it cuts through at an angle, look at the slope again.' },
    ],
  }
}

/** Average velocity from the two positions, and the velocity at one time. */
export function rateCalc(expr: string, a: number, b: number): CalcPanels {
  const y1 = 'VARS → Y-VARS → 1:Function → 1:Y1'
  return {
    ti84: [
      { title: 'Store the position', keys: `Y= → Y1 = ${tiExpr(expr, 't')}`, why: 'X stands for the time.' },
      { title: 'Average velocity', keys: `( Y1(${b}) − Y1(${a}) ) ÷ ( ${b} − ${a} ) → ENTER`, why: `Type each Y1 with ${y1}.`, caution: 'Keep both pairs of parentheses, around the whole top and the whole bottom.' },
      { title: 'Velocity at one time', keys: `MATH → 8:nDeriv( → fill the boxes: X, then Y1, then X = ${a} → ENTER`, why: WHY, caution: CAUTION },
    ],
    nspire: [
      { title: 'Store the position', keys: `s(x):=${nsExpr(expr, 't')} → enter`, why: 'The := sign is ctrl and the key with the vertical bar and the colon. Here x stands for the time.' },
      { title: 'Average velocity', keys: `(s(${b})−s(${a}))÷(${b}−${a}) → enter`, why: 'Keep both pairs of parentheses, around the whole top and the whole bottom.' },
      { title: 'Velocity at one time', keys: `menu → 4:Calculus → 1:Numerical Derivative at a Point → Variable x, Value ${a}, 1st Derivative → OK → s(x) → enter`, why: WHY, caution: CAUTION },
    ],
  }
}
