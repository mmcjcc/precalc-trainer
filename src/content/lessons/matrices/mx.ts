/** Exact matrix arithmetic. A matrix is a list of rows; every entry is a fraction in lowest terms. */
import { q, qAdd, qDiv, qMul, qNeg, qSub, Q0, Q1, type Q } from '@/engine/trig/rational'

export type Mx = readonly (readonly Q[])[]

/** A matrix of whole numbers, as a problem prints it. */
export type Whole = readonly (readonly number[])[]

export const mxOf = (rows: Whole): Mx => rows.map((r) => r.map((n) => q(n)))

const entrywise = (A: Mx, B: Mx, f: (a: Q, b: Q) => Q): Mx => A.map((row, i) => row.map((a, j) => f(a, B[i]![j]!)))

export const mxAdd = (A: Mx, B: Mx): Mx => entrywise(A, B, qAdd)
/** Matching entries multiplied: what a student does who treats × like +. */
export const mxEntrywise = (A: Mx, B: Mx): Mx => entrywise(A, B, qMul)
export const mxScale = (k: Q, A: Mx): Mx => A.map((row) => row.map((a) => qMul(k, a)))
export const mxTurn = (A: Mx): Mx => A[0]!.map((_, j) => A.map((row) => row[j]!))

export function mxMul(A: Mx, B: Mx): Mx {
  if (A[0]!.length !== B.length) throw new Error('mxMul: the inner sizes do not match')
  return A.map((row) => B[0]!.map((_, j) => row.reduce((sum, a, k) => qAdd(sum, qMul(a, B[k]![j]!)), Q0)))
}

export const mxSame = (A: Mx, B: Mx): boolean => A.length === B.length && A.every((row, i) => row.length === B[i]!.length && row.every((a, j) => a.n === B[i]![j]!.n && a.d === B[i]![j]!.d))

/** What is left when one row and one column are crossed out. */
export const mxWithout = (A: Mx, row: number, column: number): Mx => A.filter((_, i) => i !== row).map((r) => r.filter((_, j) => j !== column))

/** Along the first row, for any size. */
export function mxDet(A: Mx): Q {
  if (A.length === 1) return A[0]![0]!
  return A[0]!.reduce((sum, a, j) => {
    const term = qMul(a, mxDet(mxWithout(A, 0, j)))
    return j % 2 === 0 ? qAdd(sum, term) : qSub(sum, term)
  }, Q0)
}

/** The main diagonal swapped and the other one negated: the inverse of a 2 × 2 matrix before the division. */
export function mxSwapped(A: Mx): Mx {
  const [[a, b], [c, d]] = A as [[Q, Q], [Q, Q]]
  return [[d, qNeg(b)], [qNeg(c), a]]
}

/** The inverse of a 2 × 2 matrix, or null. */
export function mxInv(A: Mx): Mx | null {
  const D = mxDet(A)
  return D.n === 0 ? null : mxScale(qDiv(Q1, D), mxSwapped(A))
}

/** Reduced row-echelon form, as the calculator's rref( gives it. */
export function mxRref(A: Mx): Mx {
  const rows = A.map((r) => [...r])
  let top = 0
  for (let j = 0; j < rows[0]!.length && top < rows.length; j++) {
    const at = rows.findIndex((r, i) => i >= top && r[j]!.n !== 0)
    if (at < 0) continue
    const [pivot] = rows.splice(at, 1)
    const unit = pivot!.map((v) => qDiv(v, pivot![j]!))
    rows.splice(top, 0, unit)
    rows.forEach((r, i) => {
      if (i !== top) rows[i] = r.map((v, k) => qSub(v, qMul(r[j]!, unit[k]!)))
    })
    top++
  }
  return rows
}
