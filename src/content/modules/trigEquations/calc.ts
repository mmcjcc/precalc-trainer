/**
 * Calculator check for a trig equation. The answers are exact angles found by hand (the calculator's own inverse key
 * gives one angle, not the list), so the calculator is used for what it is good at: showing how many solutions one
 * full turn has, and matching each exact angle with a decimal.
 */
import type { CalcPanels } from '@/shared/types'
import { nspireMode, tiMode } from '../trig/calc'

type Fn = 'sin' | 'cos' | 'tan'

/** One side of the equation: a·fn(x)² + b·fn(x) + c·√root. */
export interface TrigSide {
  a?: number
  b?: number
  c?: number
  /** Square-free number under the root in the constant; 1 for none. */
  root?: number
}

/** Terms joined with their signs: [2, "SIN( X )"], [−1, ""] → "2 SIN( X ) − 1". */
function join(terms: readonly (readonly [number, string])[], minusFirst: string, times: string): string {
  const parts = terms.filter(([n]) => n !== 0)
  if (parts.length === 0) return '0'
  return parts
    .map(([n, body], i) => {
      const size = Math.abs(n)
      const text = body === '' ? String(size) : size === 1 ? body : `${size}${times}${body}`
      if (i === 0) return n < 0 ? `${minusFirst}${text}` : text
      return `${n < 0 ? '−' : '+'} ${text}`
    })
    .join(' ')
}

export function tiSide(fn: Fn, s: TrigSide): string {
  const f = `${fn.toUpperCase()}( X,T,θ,n )`
  const root = s.root ?? 1
  return join([[s.a ?? 0, `( ${f} )²`], [s.b ?? 0, f], [s.c ?? 0, root === 1 ? '' : `√${root}`]], '(−) ', ' ')
}

export function nspireSide(fn: Fn, s: TrigSide): string {
  const root = s.root ?? 1
  return join([[s.a ?? 0, `(${fn}(x))^2`], [s.b ?? 0, `${fn}(x)`], [s.c ?? 0, root === 1 ? '' : `√(${root})`]], '−', '·')
}

function valueAt(s: TrigSide, u: number): number {
  return (s.a ?? 0) * u * u + (s.b ?? 0) * u + (s.c ?? 0) * Math.sqrt(s.root ?? 1)
}

/** The y window: everything both sides reach, for sine and cosine; a fixed slice for tangent, which has no limit. */
function yWindow(fn: Fn, left: TrigSide, right: TrigSide): [number, number] {
  if (fn === 'tan') return [-6, 6]
  const ys = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].flatMap((u) => [valueAt(left, u), valueAt(right, u)])
  return [Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...ys)) + 1]
}

const minus = (n: number) => String(n).replace('-', '−')

export function trigEquationCalc(fn: Fn, left: TrigSide, right: TrigSide): CalcPanels {
  const [ylo, yhi] = yWindow(fn, left, right)
  const touch = 'Each X is one solution, as a decimal. Your list needs as many angles as there are crossings from 0 up to, but not including, 2π. Where the curve only touches the line, move the guess close to that point.'
  // The √ template of MathPrint is left with ►, the √( of Classic with a parenthesis: say both.
  const usesRoot = [left, right].some((s) => (s.c ?? 0) !== 0 && (s.root ?? 1) !== 1)
  const rootNote = usesRoot ? ' √ is 2nd x². After the number under it press ► (in Classic mode, close the parenthesis).' : ''
  const tan = fn === 'tan' ? { caution: 'The steep parts of a tangent graph are its asymptotes, not solutions.' } : {}
  return {
    ti84: [
      tiMode('rad'),
      { title: 'Enter both sides', keys: `Y= → Y1 = ${tiSide(fn, left)} → ENTER → Y2 = ${tiSide(fn, right)}`, why: `The solutions are where the two graphs meet.${rootNote}` },
      { title: 'Show one full turn', keys: `WINDOW → Xmin = 0, Xmax = 2π, Ymin = ${minus(ylo)}, Ymax = ${minus(yhi)} → GRAPH`, why: 'The window runs from 0 to 2π, the interval the problem asks about. π is 2nd ^.' },
      { title: 'Find each meeting point', keys: '2nd TRACE (CALC) → 5:intersect → ENTER, ENTER, then move the guess near the crossing → ENTER', why: touch, ...tan },
      { title: 'Match your exact angles', keys: 'Type an angle from your list (π is 2nd ^) → ENTER', why: 'Its decimal is one of the X values when the angle is right.' },
    ],
    nspire: [
      nspireMode('rad'),
      { title: 'Enter both sides', keys: `menu → Graph → f1(x) = ${nspireSide(fn, left)}, then f2(x) = ${nspireSide(fn, right)}`, why: 'The solutions are where the two graphs meet.' },
      { title: 'Show one full turn', keys: `menu → Window/Zoom → Window Settings → Xmin = 0, Xmax = 2π, Ymin = ${minus(ylo)}, Ymax = ${minus(yhi)}`, why: 'The window runs from 0 to 2π, the interval the problem asks about.' },
      { title: 'Find each meeting point', keys: 'menu → Analyze Graph → Intersection → a lower bound left of the crossing, an upper bound right of it', why: touch, ...tan },
    ],
  }
}
