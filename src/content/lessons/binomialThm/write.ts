/** How this lesson writes a binomial, and its calculator steps (TI-84 Plus CE and TI-Nspire CX II). */
import { inBrackets, signed, term, tex } from '@/content/parts/format'
import type { CalcPanels, CalcStep } from '@/shared/types'

/** (ax + b)ⁿ, or (ax + by)ⁿ. */
export interface Power {
  a: number
  b: number
  n: number
  /** The second part has a y in it. */
  y?: boolean
}

export function choose(n: number, r: number): number {
  let out = 1
  for (let i = 1; i <= r; i++) out = (out * (n - r + i)) / i
  return out
}

/** The row of Pascal's triangle for the nth power. */
export const row = (n: number): number[] => Array.from({ length: n + 1 }, (_, r) => choose(n, r))

/** (2x − 3)^5 in KaTeX. */
export const powerTex = ({ a, b, n, y }: Power): string => `(${tex(`${term(a, 'x')}${signed(b, y ? 'y' : '')}`)})^{${n}}`

/** ₇C₄. Written small, so that its numbers read as part of its name. */
export const chooseTex = (n: number | string, r: number | string): string => `{}_{${n}}C_{${r}}`

/** A number to a power, as part of a product: "2^{3}", "(-3)^{2}". */
export const raised = (base: number, power: number): string => `${base < 0 ? `(${base})` : base}^{${power}}`

const ti = (n: number): string => (n < 0 ? `((−)${-n})` : `${n}`)
const ns = (n: number): string => inBrackets(n).replace('-', '−')

const TI_CHOOSE = 'MATH → ►►► PROB → 3:nCr'

/** The whole row at once, and a table that compares the power with her expansion. */
export function rowCalc({ n, y, ...rest }: Power): CalcPanels {
  const why = `It lists the numbers from ${n}C0 to ${n}C${n}.`
  const same = tex(`(${term(rest.a, 'x')}${signed(rest.b)})^${n}`).replace(/[{}]/g, '').replace(/\\left|\\right/g, '').replace(/-/g, '−')
  const check: CalcStep[] = y ? [] : [{ title: 'Check your expansion', keys: `Y= → Y1 = ${same.replace(/x/g, 'X')} → Y2 = your expansion → 2nd GRAPH (TABLE)`, why: 'When the expansion is right, the two columns agree in every row.' }]
  const checkNs: CalcStep[] = y ? [] : [{ title: 'Check your expansion', keys: `ctrl doc → 2:Add Graphs → f1(x) = ${same} → tab → f2(x) = your expansion → ctrl T`, why: 'When the expansion is right, the two columns agree in every row.' }]
  return {
    ti84: [{ title: 'The numbers of the row', keys: `2nd STAT (LIST) → ► OPS → 5:seq( ${n} ${TI_CHOOSE} X , X , 0 , ${n} , 1 ) → ENTER`, why }, ...check],
    nspire: [{ title: 'The numbers of the row', keys: `seq(nCr(${n},k),k,0,${n}) → enter`, why }, ...checkNs],
  }
}

/** One coefficient in one line. */
export function termCalc({ a, b, n }: Power, r: number): CalcPanels {
  const why = 'The three factors are the number from Pascal’s triangle and the two inner numbers, each raised to its own power.'
  const caution = b < 0 ? 'Put the negative number in parentheses, or its sign is not raised with it.' : undefined
  const factors = (write: (x: number) => string, times: string): string => [...(a === 1 ? [] : [`${a}^${n - r}`]), ...(b === 1 ? [] : [`${write(b)}^${r}`])].map((f) => `${times}${f}`).join('')
  return {
    ti84: [{ title: 'The coefficient', keys: `${n} ${TI_CHOOSE} ${r}${factors(ti, ' × ')} → ENTER`, why, ...(caution ? { caution } : {}) }],
    nspire: [{ title: 'The coefficient', keys: `nCr(${n},${r})${factors(ns, '·')} → enter`, why: `${why} nCr is under menu → 5:Probability → 3:Combinations.`, ...(caution ? { caution } : {}) }],
  }
}
