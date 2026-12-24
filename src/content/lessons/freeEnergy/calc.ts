/**
 * Calculator steps (TI-84 Plus CE and TI-Nspire CX II) for the lines of this lesson that go wrong on the keys: a sum in
 * parentheses, a negative number, ln and e to a power. The panel stays behind its button until she asks for it or finishes.
 */
import type { CalcPanels } from '@/shared/types'

const LAST = 'Round only the number on the screen, at the end.'
/** The key for a negative number is not the one that subtracts. */
const SIGN_KEY = 'Use the (−) key for a negative number and the − key to subtract.'

/** "(−)91.8" for the TI-84 and "−91.8" for the TI-Nspire. */
const ti = (typed: string): string => typed.replace(/^-/, '(−)')
const ns = (typed: string): string => typed.replace(/^-/, '−')

/** A typed number with its power of ten: "1.8 x 10^-5" is 1.8 2nd , (EE) (−)5. */
function power(typed: string): [string, string] {
  const m = /^([\d.]+) x 10\^(-?\d+)$/.exec(typed)
  if (!m) return [typed, typed]
  return [`${m[1]} 2nd , (EE) ${ti(m[2]!)}`, `${m[1]} EE ${ns(m[2]!)}`]
}

/** ΔS° in one line: both sums in parentheses, each term as [coefficient, S°]. */
export function sumCalc(products: readonly (readonly [number, string])[], reactants: readonly (readonly [number, string])[]): CalcPanels {
  const side = (list: readonly (readonly [number, string])[], times: string) => list.map(([n, s]) => (n === 1 ? s : `${n}${times}${s}`)).join(times === '·' ? '+' : ' + ')
  const title = 'Both sums in one line'
  const why = 'The first pair of parentheses holds the products, the second one the reactants.'
  const caution = 'Without the second pair, only the first reactant is subtracted and the others are added.'
  return {
    ti84: [{ title, keys: `( ${side(products, ' × ')} ) − ( ${side(reactants, ' × ')} ) → ENTER`, why, caution }],
    nspire: [{ title, keys: `(${side(products, '·')})−(${side(reactants, '·')}) → enter`, why, caution }],
  }
}

/** ΔG = ΔH − TΔS with ΔS in joules, divided by a thousand on the way. */
export function gibbsCalc(h: string, kelvins: number, s: string): CalcPanels {
  const title = 'ΔG in one line'
  const why = `Dividing by 1000 turns the joules of ΔS into kilojoules. ${LAST}`
  return {
    ti84: [{ title, keys: `${ti(h)} − ${kelvins} × ${ti(s)} ÷ 1000 → ENTER`, why, caution: SIGN_KEY }],
    nspire: [{ title, keys: `${ns(h)}−${kelvins}·${s.startsWith('-') ? `(${ns(s)})` : s}/1000 → ctrl enter`, why, caution: SIGN_KEY }],
  }
}

/** ΔG° in kJ from K. */
export function fromKCalc(k: string, r: string, kelvins: number): CalcPanels {
  const [tiK, nsK] = power(k)
  const title = 'ΔG° in one line'
  const why = `Dividing by 1000 turns joules into kilojoules. ${LAST}`
  const caution = 'LN opens its own parenthesis, so close it before you divide. LOG is another key and gives another number.'
  return {
    ti84: [{ title, keys: `(−)${r} × ${kelvins} × LN( ${tiK} ) ÷ 1000 → ENTER`, why, caution }],
    nspire: [{ title, keys: `−${r}·${kelvins}·ln(${nsK})/1000 → ctrl enter`, why, caution: 'Close the parenthesis of ln before you divide. log is another key and gives another number.' }],
  }
}

/** K from ΔG° in kJ, which goes in as joules. */
export function toKCalc(g: string, r: string, kelvins: number): CalcPanels {
  // −(−20.0 × 1000): the two signs are written as one, so that nothing has to be typed twice.
  const exponent = g.startsWith('-') ? g.slice(1) : `-${g}`
  const title = 'K in one line'
  const why = `eˣ undoes ln. ΔG° goes in with its sign turned around, times 1000 for joules. ${LAST}`
  const caution = 'Keep the whole exponent in parentheses, and R times T in a pair of its own.'
  return {
    ti84: [{ title, keys: `2nd LN (eˣ) ( ${ti(exponent)} × 1000 ÷ ( ${r} × ${kelvins} ) ) → ENTER`, why, caution }],
    nspire: [{ title, keys: `eˣ (${ns(exponent)}·1000/(${r}·${kelvins})) → ctrl enter`, why, caution }],
  }
}
