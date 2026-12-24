/**
 * Calculator steps for this folder's problems (TI-84 Plus CE and TI-Nspire CX II). The panel stays behind its button until
 * she asks for it or finishes, because these steps give the answers away. The trips and sightings use the steps of
 * `obliqueTriangles/calc.ts`.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'

const about = (v: number): string => Number(v.toFixed(4)).toString().replace(/^-/, '−')
const LAST = 'Round only now, at the very end.'

/** A number for the TI-84, whose (−) key makes a negative, and one for the Nspire. */
const ti = (n: number): string => (n < 0 ? `(−)${-n}` : String(n))
const ns = (n: number): string => (n < 0 ? `(−${-n})` : String(n))

// --- gap.zeros ------------------------------------------------------------------------------------------------

/** `quadratic` is what is left, [1, b, c]; `real` says whether its zeros are real. */
export function zerosCalc(tiF: string, nsF: string, [, b, c]: readonly number[], real: boolean): CalcPanels {
  const D = b! * b! - 4 * c!
  const why = 'It shows the two zeros as decimals. Compare them with your exact ones.'
  const plain = `√(${ns(b!)}²−4·${ns(c!)})`
  return {
    ti84: [
      { title: 'Enter Y1', keys: `Y= → Y1 = ${tiF}`, ...(tiF.trimStart().startsWith('-') ? { caution: 'Start with the (−) key at the bottom, not the subtraction key.' } : {}) },
      { title: 'Find the real zeros', keys: 'ZOOM → 6:ZStandard. Then 2nd TRACE (CALC) → 2:zero. Move left of a zero and press ENTER, move right of it and press ENTER, then ENTER once more for the guess.', why: 'A whole number or a simple fraction is a rational zero. Test it in the polynomial to be sure.', caution: 'The graph shows only the real zeros.' },
      ...(real ? [] : [{ title: 'Let the calculator use i', keys: 'MODE → ▼ to the REAL a+bi row → ► to a+bi → ENTER → 2nd MODE (QUIT)', why: 'In REAL mode the root of a negative number is an error.' }]),
      { title: 'The quadratic formula', keys: `( ${ti(-b!)} + 2nd x² (√) ${D < 0 ? `(−)${-D}` : D} ) ) ÷ 2 → ENTER, then the same with − in place of +`, why: `${D < 0 ? `(−)${-D}` : D} is what b² − 4ac gives. ${why}` },
    ],
    nspire: [
      { title: 'Graph f1', keys: `Scratchpad Graph → enter f1(x) = ${nsF}` },
      { title: 'Find the real zeros', keys: 'menu → Analyze Graph → Zero. Click left of a zero for the lower bound, then right of it for the upper bound.', why: 'A whole number or a simple fraction is a rational zero. Test it in the polynomial to be sure.', caution: 'The graph shows only the real zeros.' },
      ...(real ? [] : [{ title: 'Let the calculator use i', keys: 'doc → 7:Settings → 2:Document Settings → tab to Real or Complex → Rectangular → enter', why: 'In Real mode the root of a negative number is an error.' }]),
      { title: 'The quadratic formula', keys: `(${ns(-b!)}+${plain})/2 → ctrl enter, then the same with − in place of +`, why },
    ],
  }
}

// --- gap.cooling ------------------------------------------------------------------------------------------------

export interface CoolingNumbers {
  S: number
  T0: number
  t1: number
  T1: number
  t2: number
  T: number
}

/** k stored under a letter, then used twice with all of its digits. */
export function coolingCalc({ S, T0, t1, T1, t2, T }: CoolingNumbers, k: number, temp: number, time: number): CalcPanels {
  const whyK = `It shows about ${about(k)}. The arrow stores every digit under the letter K.`
  const whyT = `It shows about ${about(temp)}. ${LAST}`
  const whyTime = `It shows about ${about(time)}. ${LAST}`
  return {
    ti84: [
      { title: 'Find k and store it', keys: `(−) LN ( ${T1} − ${S} ) ÷ ( ${T0} − ${S} ) ) ÷ ${t1} STO▸ ALPHA ( (K) → ENTER`, why: whyK, caution: 'Put both differences in parentheses.' },
      { title: 'The temperature', keys: `${S} + ( ${T0} − ${S} ) × 2nd LN (eˣ) (−) ALPHA ( (K) × ${t2} ) → ENTER`, why: whyT },
      { title: 'The time', keys: `(−) LN ( ${T} − ${S} ) ÷ ( ${T0} − ${S} ) ) ÷ ALPHA ( (K) → ENTER`, why: whyTime },
    ],
    nspire: [
      { title: 'Find k and store it', keys: `−ln((${T1}−${S})/(${T0}−${S}))/${t1} → ctrl var (sto→) k → enter`, why: whyK },
      { title: 'The temperature', keys: `${S}+(${T0}−${S})·e^(−k·${t2}) → ctrl enter`, why: whyT },
      { title: 'The time', keys: `−ln((${T}−${S})/(${T0}−${S}))/k → ctrl enter`, why: whyTime },
    ],
  }
}

// --- gap.speed ------------------------------------------------------------------------------------------------

/** A chain of products and quotients, the way it is keyed on each calculator. */
export interface Chain {
  title: string
  /** "300 × 2 × π": × and ÷ between spaces. */
  keys: string
  value: number
}

export function speedCalc(chains: readonly Chain[]): CalcPanels {
  const step = (c: Chain, nspire: boolean): CalcStep => ({
    title: c.title,
    keys: `${nspire ? c.keys.replace(/ × /g, '·').replace(/ ÷ /g, '/') : c.keys.replace(/π/g, '2nd ^ (π)')} → ${nspire ? 'ctrl enter' : 'ENTER'}`,
    why: `It shows about ${about(c.value)}. Compare it with your own answer as a decimal.`,
  })
  return { ti84: chains.map((c) => step(c, false)), nspire: chains.map((c) => step(c, true)) }
}
