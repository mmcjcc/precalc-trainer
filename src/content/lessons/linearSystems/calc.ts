/**
 * Calculator steps for systems (TI-84 Plus CE and TI-Nspire CX II): the crossing of two graphs, and a matrix in reduced
 * row-echelon form. The panel stays behind its button until she asks for it or finishes, because these steps show the answers.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'

const minus = (t: string): string => t.replace(/-/g, '−')
const upper = (t: string): string => minus(t).replace(/x/g, 'X').replace(/\^2/g, '²')

export interface Crossing {
  /** The two right sides, typed in x. */
  y1: string
  y2: string
  /** What the screen shows at the end. */
  sees: string
  /** The window that shows the crossing, when the standard one does not. */
  window?: { x: number; y: number }
  /** The lines do not cross, or lie on top of each other: there is nothing to look for with intersect. */
  noCrossing?: boolean
}

export function crossingCalc({ y1, y2, sees, window, noCrossing = false }: Crossing): CalcPanels {
  const ti: CalcStep[] = [
    { title: 'Enter both graphs', keys: `Y= → Y1 = ${upper(y1)} → Y2 = ${upper(y2)}`, why: 'Each equation is solved for y first.', caution: 'Use the (−) key for a negative number and − for subtracting.' },
    window
      ? { title: 'Graph them', keys: `WINDOW → Xmin = 0, Xmax = ${window.x}, Ymin = 0, Ymax = ${window.y} → GRAPH`, why: 'The numbers are too large for the standard window.' }
      : { title: 'Graph them', keys: 'ZOOM → 6:ZStandard', why: noCrossing ? sees : 'The graphs cross where both equations hold.' },
  ]
  const ns: CalcStep[] = [
    { title: 'Enter both graphs', keys: `ctrl doc → 2:Add Graphs → f1(x) = ${minus(y1)} → tab → f2(x) = ${minus(y2)}`, why: 'Each equation is solved for y first.' },
    ...(window ? [{ title: 'Set the window', keys: `menu → 4:Window/Zoom → 1:Window Settings → XMin 0, XMax ${window.x}, YMin 0, YMax ${window.y}`, why: 'The numbers are too large for the standard window.' }] : []),
  ]
  if (noCrossing) return { ti84: ti, nspire: [...ns, { title: 'Look at them', keys: 'menu → 4:Window/Zoom → 5:Zoom - Standard', why: sees }] }
  const caution = 'If a crossing is off the screen, make the window larger first. For a second crossing, do it again near the other one.'
  return {
    ti84: [...ti, { title: 'Find the crossing', keys: '2nd TRACE (CALC) → 5:intersect → ENTER → ENTER → move near the crossing → ENTER', why: sees, caution }],
    nspire: [...ns, { title: 'Find the crossing', keys: 'menu → 6:Analyze Graph → 4:Intersection → click left of the crossing → click right of it', why: sees, caution }],
  }
}

/** The whole system as one matrix, one row for each equation. */
export function matrixCalc(rows: readonly (readonly number[])[], sees: string): CalcPanels {
  const size = `${rows.length} × ${rows[0]!.length}`
  const entries = rows.map((r) => r.map((n) => minus(String(n))).join(', ')).join(' | ')
  const why = 'Each row holds the coefficients of one equation, then its right side. A missing letter counts as 0.'
  const last = `The last column holds the answers in order: ${sees}.`
  return {
    ti84: [
      { title: 'Enter the matrix', keys: `2nd x⁻¹ (MATRIX) → ▸▸ EDIT → 1:[A] → ${size} → ${entries} → 2nd MODE (QUIT)`, why },
      { title: 'Reduce it', keys: '2nd x⁻¹ (MATRIX) → ▸ MATH → B:rref( → 2nd x⁻¹ (MATRIX) → 1:[A] → ) → ENTER', why: last },
    ],
    nspire: [
      { title: 'Start the command', keys: 'menu → 7:Matrix & Vector → 5:Reduced Row-Echelon Form', why: 'It works on the matrix you type next.' },
      { title: 'Enter the matrix', keys: `menu → 7:Matrix & Vector → 1:Create → 1:Matrix → ${size} → ${entries} → enter`, why: `${why} ${last}` },
    ],
  }
}
