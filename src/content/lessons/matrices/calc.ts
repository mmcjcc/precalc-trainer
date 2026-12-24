/**
 * Calculator steps for matrices (TI-84 Plus CE and TI-Nspire CX II). The panel stays behind its button until she asks for it or
 * finishes, because these steps show the answers.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import type { Whole } from './mx'
import { sizeText } from './write'

const minus = (t: string): string => t.replace(/-/g, '−')

/** A matrix as the Nspire takes it on one line: "[1,−2;3,4]". */
export const oneLine = (A: Whole): string => minus(`[${A.map((r) => r.join(',')).join(';')}]`)

const SLOT = { A: '1', B: '2', C: '3' } as const
export type Slot = keyof typeof SLOT

const MENU = '2nd x⁻¹ (MATRIX)'

const enterStep = (slot: Slot, A: Whole, why?: string): CalcStep => ({
  title: `Enter matrix [${slot}]`,
  keys: `${MENU} → ▸▸ EDIT → ${SLOT[slot]}:[${slot}] → ${sizeText(A.length, A[0]!.length)} → ${A.map((r) => minus(r.join(', '))).join(' | ')} → 2nd MODE (QUIT)`,
  ...(why ? { why } : {}),
})

export interface MatrixCalc {
  /** What goes into [A], [B] and [C], and why a matrix that the problem does not print looks as it does. */
  store: readonly { slot: Slot; rows: Whole; why?: string }[]
  /** The lines typed on the home screen of the TI-84, and the same for the Nspire. */
  run: readonly { title: string; ti: string; ns: string; why: string; caution?: string }[]
}

export function matrixCalc({ store, run }: MatrixCalc): CalcPanels {
  const paste = `To type [A], press ${MENU} and choose it under NAMES.`
  return {
    ti84: [
      ...store.map(({ slot, rows, why }, i) => enterStep(slot, rows, why ?? (i === 0 ? 'Type each entry, then ENTER. Use the (−) key for a negative number.' : undefined))),
      ...run.map((r, i): CalcStep => ({ title: r.title, keys: `${r.ti} → ENTER`, why: i === 0 ? `${r.why} ${paste}` : r.why, ...(r.caution ? { caution: r.caution } : {}) })),
    ],
    nspire: run.map((r, i): CalcStep => ({
      title: r.title,
      keys: `${r.ns} → enter`,
      why: i === 0 ? `${r.why} In the square brackets a comma separates entries and a semicolon separates rows.` : r.why,
    })),
  }
}

/** Where the matrix commands are on the TI-84. */
export const tiMath = (command: string): string => `${MENU} → ▸ MATH → ${command}`
