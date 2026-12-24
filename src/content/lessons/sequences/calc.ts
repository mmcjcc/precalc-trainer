/**
 * Calculator steps for sequences and sums (TI-84 Plus CE and TI-Nspire CX II). The panel stays behind its button until she
 * asks for it or finishes, because these steps show the answers.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'

/** A typed formula in n or k with the TI-84's own signs: X for the letter, (−) for a negative, − for subtracting. */
function ti(text: string): string {
  return text
    .replace(/(^|[(*/^]\s*)-/g, '$1(−)')
    .replace(/-/g, '−')
    .replace(/ \* /g, '×')
    .replace(/\b[nk]\b|(?<=\d|\))[nk](?![a-z])/g, 'X')
    .replace(/\^2(?!\d)/g, '²')
}

const ns = (text: string): string => text.replace(/-/g, '−').replace(/ \* /g, '·').replace(/\^2(?!\d)/g, '²')

const FRAC: CalcStep = { title: 'See a decimal as a fraction', keys: 'MATH → 1:▸Frac → ENTER', why: 'It turns the last result into a fraction.' }

/** The terms from one number to another, as a list. */
export function listCalc(formula: string, letter: 'n' | 'k', from: number, to: number, fractions = false): CalcPanels {
  const why = 'It lists the terms one after the other.'
  const caution = /\(-1\)/.test(formula) ? 'Keep the parentheses around −1, or the sign will not change from term to term.' : undefined
  return {
    ti84: [{ title: 'List the terms', keys: `2nd STAT (LIST) → ► OPS → 5:seq( ${ti(formula)} , X , ${from} , ${to} , 1 ) → ENTER`, why, ...(caution ? { caution } : {}) }, ...(fractions ? [FRAC] : [])],
    nspire: [{ title: 'List the terms', keys: `seq(${ns(formula)},${letter},${from},${to}) → enter`, why, ...(caution ? { caution } : {}) }],
  }
}

/** A formula of hers as a table, to hold against the terms she knows, and then one far term. */
export function termCalc(formula: string, n: number, fractions: boolean): CalcPanels {
  return {
    ti84: [
      { title: 'Check your formula in a table', keys: `Y= → Y1 = ${ti(formula)} → 2nd WINDOW (TBLSET) → TblStart = 1, ΔTbl = 1 → 2nd GRAPH (TABLE)`, why: 'The table should show the terms that the problem gives.' },
      { title: 'Go straight to one term', keys: `2nd MODE (QUIT) → VARS → ► Y-VARS → 1:Function → 1:Y1 → ( ${n} ) → ENTER`, why: 'It puts the number of the term into the formula.' },
      ...(fractions ? [FRAC] : []),
    ],
    nspire: [
      { title: 'Store your formula', keys: `f(n):=${ns(formula)} → enter`, why: 'The := sign is ctrl and the key with the vertical bar and the colon.' },
      { title: 'Check it, then go straight to one term', keys: `f(1) → enter, then f(${n}) → enter`, why: 'The first one should be the first term of the sequence.' },
    ],
  }
}

/** A rule that makes each term from the one before: the last answer goes back in. */
export function repeatCalc(first: string, p: number, rest: string): CalcPanels {
  const sign = (t: string): string => t.replace(/-/g, '−')
  const why = 'Each press of ENTER uses the last answer once more, so it gives the next term.'
  return {
    ti84: [
      { title: 'Start with the first term', keys: `${ti(first)} → ENTER`, why: 'The calculator keeps it as Ans.' },
      { title: 'Use the rule again and again', keys: `${p < 0 ? `(−)${-p}` : p} × 2nd (−) (ANS) ${sign(rest)} → ENTER → ENTER → ENTER`, why },
    ],
    nspire: [
      { title: 'Start with the first term', keys: `${sign(first)} → enter`, why: 'The calculator keeps it as Ans.' },
      { title: 'Use the rule again and again', keys: `${p < 0 ? `(−)${-p}` : p} × ctrl (−) (ans) ${sign(rest)} → enter → enter → enter`, why },
    ],
  }
}

/** A sum in sigma notation, from one number to another. */
export function sigmaCalc(formula: string, letter: 'n' | 'k', from: number, to: number, fractions = false): CalcPanels {
  const why = 'It adds up every term from the first to the last.'
  return {
    ti84: [
      { title: 'Add the terms', keys: `ALPHA WINDOW (F2) → 2:Σ( → X = ${from} below, ${to} above, ${ti(formula)} behind it → ENTER`, why, caution: 'Every term is added, the first and the last one too.' },
      { title: 'The same without the template', keys: `2nd STAT (LIST) → ►► MATH → 5:sum( 2nd STAT (LIST) → ► OPS → 5:seq( ${ti(formula)} , X , ${from} , ${to} , 1 ) ) → ENTER`, why },
      ...(fractions ? [FRAC] : []),
    ],
    nspire: [{ title: 'Add the terms', keys: `sum(seq(${ns(formula)},${letter},${from},${to})) → enter`, why }],
  }
}

/**
 * An infinite series that may or may not have a sum. The steps are the same for both, word for word: she is asked which it
 * is, so neither the panel nor anything in it may depend on the answer.
 */
export function partialSumsCalc(formula: string, from: number): CalcPanels {
  const list = 'Each number adds one more term of the series to the total before it. Watch whether the totals settle down.'
  const far = 'When the two totals agree, or differ only in their last digits, the partial sums settle on one number. When they do not agree, there is no such number.'
  const exact = { title: 'Only if the totals settle: the exact sum', why: 'The formula gives a number for every ratio, but that number means something only when the totals settle.' }
  const tiSeq = (to: number): string => `2nd STAT (LIST) → ► OPS → 5:seq( ${ti(formula)} , X , ${from} , ${to} , 1 )`
  const nsSeq = (to: number): string => `seq(${ns(formula)},k,${from},${to})`
  return {
    ti84: [
      { title: 'List the partial sums', keys: `2nd STAT (LIST) → ► OPS → 6:cumSum( ${tiSeq(10)} ) → ENTER`, why: list },
      { title: 'Compare two totals much further along', keys: `2nd STAT (LIST) → ►► MATH → 5:sum( ${tiSeq(100)} ) → ENTER, then the same with 200 in place of 100`, why: far },
      { ...exact, keys: '( first term ) ÷ ( 1 − ratio ) → MATH → 1:▸Frac → ENTER' },
    ],
    nspire: [
      { title: 'List the partial sums', keys: `cumulativeSum(${nsSeq(10)}) → ctrl enter`, why: list },
      { title: 'Compare two totals much further along', keys: `sum(${nsSeq(100)}) → ctrl enter, then the same with 200 in place of 100`, why: far },
      { ...exact, keys: '(first term)/(1−ratio) → enter' },
    ],
  }
}

/** Factorials, typed as one quotient. */
export function factorialCalc(top: number, bottom: readonly number[]): CalcPanels {
  const why = 'The parentheses keep the whole bottom together.'
  return {
    ti84: [{ title: 'Type the factorials', keys: `${top} → MATH → ►►► PROB → 4:! → ÷ ( ${bottom.map((b) => `${b} → MATH → ►►► PROB → 4:!`).join(' × ')} ) → ENTER`, why }],
    nspire: [{ title: 'Type the factorials', keys: `${top}!/(${bottom.map((b) => `${b}!`).join('·')}) → enter`, why: `The ! is under menu → 5:Probability → 1:Factorial. ${why}` }],
  }
}

/** One quotient on the home screen, shown as a fraction. */
export function quotientCalc(top: string, bottom: string, before = ''): CalcPanels {
  const why = 'The parentheses keep the whole bottom together.'
  return {
    ti84: [{ title: 'Work out the sum', keys: `${before ? `${ti(before)} + ` : ''}( ${ti(top)} ) ÷ ( ${ti(bottom)} ) → MATH → 1:▸Frac → ENTER`, why }],
    nspire: [{ title: 'Work out the sum', keys: `${before ? `${ns(before)}+` : ''}(${ns(top)})/(${ns(bottom)}) → enter`, why }],
  }
}
