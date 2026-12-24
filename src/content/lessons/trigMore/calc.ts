/** Calculator steps for an equation in x: the two sides as graphs, and where they meet. */
import { nspireMode, tiMode } from '@/content/modules/trig/calc'
import type { CalcPanels } from '@/shared/types'

/**
 * `left` and `right` are typed the way a TI-84 shows them, with X; the Nspire uses x. `tall` is for graphs that cross as
 * high as 5: ZTrig stops at 4. The Nspire's own window goes past 6.
 */
export function crossingCalc(left: string, right: string, tall = false): CalcPanels {
  const small = (t: string): string => t.replace(/X/g, 'x')
  const why = 'Do this once for each crossing. The calculator shows decimals. The exact answers are multiples of π, so compare each of yours as a decimal.'
  const until = 'The interval stops just before 2π, so a crossing at 2π itself does not count.'
  return {
    ti84: [
      tiMode('rad'),
      { title: 'Enter both sides', keys: `Y= → Y1 = ${left} → Y2 = ${right}` },
      { title: 'Show one full turn', keys: `ZOOM → 7:ZTrig → WINDOW → Xmin = 0, Xmax = 2π${tall ? ', Ymin = −8, Ymax = 8' : ''} → GRAPH`, why: until },
      { title: 'Find each crossing', keys: '2nd TRACE (CALC) → 5:intersect → ENTER → ENTER → move near a crossing → ENTER', why },
    ],
    nspire: [
      nspireMode('rad'),
      { title: 'Enter both sides', keys: `ctrl doc → 2:Add Graphs → f1(x) = ${small(left)} → enter → tab → f2(x) = ${small(right)} → enter` },
      { title: 'Show one full turn', keys: 'menu → 4:Window/Zoom → 1:Window Settings → XMin = 0, XMax = 2π → enter', why: until },
      { title: 'Find each crossing', keys: 'menu → 6:Analyze Graph → 4:Intersection → click left of a crossing → click right of it', why },
    ],
  }
}
