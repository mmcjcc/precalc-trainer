/**
 * Calculator steps for limits (TI-84 Plus CE and TI-Nspire CX II): a table that is asked for x-values closer and closer
 * to the point, or further and further out. The panel stays behind its button until she asks for it or finishes.
 */
import { convertExpr } from '@/content/calc/format'
import type { CalcPanels, CalcStep } from '@/shared/types'
import { fixed } from '@/content/parts/format'

const keyed = (n: number | string): string => String(n).replace(/^-/, '(−)')
const plain = (n: number | string): string => String(n).replace(/^-/, '−')

/** The function on each calculator, as it is typed. */
function entry(expr: string): { ti: CalcStep; ns: CalcStep } {
  return {
    ti: { title: 'Type the function', keys: `Y= → Y1 = ${convertExpr('ti84', expr).replace(/\(-\)/g, '(−)').replace(/(?<!\()-(?!\))/g, '−')}`, why: 'Keep the parentheses around the whole top and the whole bottom.' },
    ns: { title: 'Store the function', keys: `f(x):=${convertExpr('nspire', expr).replace(/-/g, '−').replace(/\*/g, '·')} → enter`, why: 'The := sign is ctrl and the key with the vertical bar and the colon.' },
  }
}

const askTable = (xs: readonly (number | string)[]): string => `2nd WINDOW (TBLSET) → Indpnt: Ask → 2nd GRAPH (TABLE) → type ${xs.map(keyed).join(', ')}, each with ENTER`
const values = (xs: readonly (number | string)[]): string => `${xs.map((x) => `f(${plain(x)})`).join(', ')}, each with enter`

const NEAR = 'Watch what the values do as x gets closer. That is the limit, if they settle.'
const TI_ERROR = 'ERROR in the table means that the function has no value there. A result like 1E−13 is a rounding zero.'
const NS_ERROR = 'undef means that the function has no value there. A result like 1E−13 is a rounding zero.'

/** x-values that close in on a from each side. */
const closing = (a: number): [string[], string[]] => [[a - 0.1, a - 0.01, a - 0.001], [a + 0.1, a + 0.01, a + 0.001]].map((xs) => xs.map((x, i) => fixed(x, i + 1))) as [string[], string[]]

/** A limit at a point. */
export function nearCalc(expr: string, a: number, first: 'left' | 'limit' = 'limit'): CalcPanels {
  const { ti, ns } = entry(expr)
  const [left, right] = closing(a)
  const title = first === 'left' ? 'Close in on the asymptote' : 'Close in on the point'
  return {
    ti84: [
      ti,
      { title, keys: askTable([...left, ...right]), why: NEAR, caution: TI_ERROR },
      { title: 'Look at the graph', keys: 'ZOOM → 4:ZDecimal', why: 'In this window every whole number has its own column of dots, so a missing point shows as a gap if its height is on the screen.', caution: 'In most other windows the graph is drawn right over a hole. The table is the safer test.' },
    ],
    nspire: [ns, { title, keys: values([...left, ...right]), why: NEAR, caution: NS_ERROR }],
  }
}

const FAR = 'Watch whether the values settle on a number or keep growing.'

/** Limits far out, and at an asymptote when there is one. */
export function farCalc(expr: string, a: number | null): CalcPanels {
  const { ti, ns } = entry(expr)
  const far = a === null ? [100, 1000, -100, -1000] : [10, 100, 1000]
  const steps = (nspire: boolean): CalcStep[] => {
    const table = nspire ? values : askTable
    return [{ title: 'Go far out', keys: table(far), why: FAR }, ...(a === null ? [] : [{ title: 'Close in on the asymptote', keys: table(closing(a).flat()), why: 'The size grows without end. Read off the sign on each side.', caution: nspire ? NS_ERROR : TI_ERROR }])]
  }
  return { ti84: [ti, ...steps(false)], nspire: [ns, ...steps(true)] }
}

/** Two values of a function. */
export function valuesCalc(expr: string, from: number, to: number): CalcPanels {
  const { ti, ns } = entry(expr)
  const why = 'Compare the two signs.'
  return {
    ti84: [{ title: ti.title, keys: ti.keys }, { title: 'Read off both values', keys: askTable([from, to]), why }],
    nspire: [{ title: ns.title, keys: ns.keys, why: ns.why! }, { title: 'Read off both values', keys: values([from, to]), why }],
  }
}
