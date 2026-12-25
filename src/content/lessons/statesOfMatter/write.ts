/** A part whose answer comes from measured numbers, with its slips worked by the same rules. */
import { roundedTask } from '@/content/chemistry/measure'
import { ratOfNumber } from '@/content/parts/format'
import { gradePart, measuredPart, type MeasuredBase, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartTrap } from '@/content/parts/types'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import { canonicalForms } from '@/engine/sigfigs/round'
import type { SigFigTask } from '@/shared/types'

export interface Slip extends MeasuredSlip {
  /** The slip is copying a number the problem prints. */
  given?: true
}

type Measured = Extract<Part, { kind: 'measured' }>

/**
 * The kit keeps a slip whose first dropped digit is a 5 apart, in `moreTraps`. Only an exact half can be rounded two ways, so any other one
 * is put back here: 654 ÷ 760 = 0.86053 is 0.861 for everybody.
 */
function putBack(made: Measured, slip: Slip): PartTrap | null {
  const exactly = slip.task ? analyseSigFigTask(slip.task).exactValue : ratOfNumber(slip.value!)
  if (exactly.n === 0n) return null
  const { rounded } = analyseSigFigTask(roundedTask(exactly, analyseSigFigTask(made.task).evaluation.expected.sigFigs))
  if (rounded.firstDropped !== 5 || rounded.tie) return null
  const answer = canonicalForms(rounded.m, rounded.place).text
  if (gradePart(made, { [made.id]: answer }).verdict !== 'wrong') return null
  return { id: slip.id, answer, value: Number(exactly.n) / Number(exactly.d), witness: slip.witness }
}

export function measured(base: MeasuredBase, task: SigFigTask, slips: readonly Slip[]): Measured {
  // Without the kit's own list of slips with a 5 next: here they stand among the traps, and the draws count on them.
  const made = { ...measuredPart(base, task, slips), moreTraps: undefined }
  const traps = slips.flatMap((s) => {
    const trap = made.traps.find((t) => t.id === s.id && t.witness === s.witness) ?? putBack(made, s)
    return trap ? [s.given ? { ...trap, given: true as const } : trap] : []
  })
  return { ...made, traps }
}
