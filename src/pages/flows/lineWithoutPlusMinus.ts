import type { StepContext } from '@/shared/types'
import { classifyStep, type SubmitOutcome } from '@/problem/stepEngine'

/**
 * `classifyStep` for problems where no line needs ±: an inequality, or the inverse of a one-to-one function.
 * "-2y+-6" is first read as −2y ± 6. When that is refused, it is read as adding a negative number.
 */
export function classifyLine(currentLine: string, typed: string, ctx: StepContext): SubmitOutcome {
  const outcome = classifyStep(currentLine, typed, ctx)
  if (outcome.kind !== 'rejected' || !/[\w)]\s*\+[-−]/.test(typed)) return outcome
  const added = classifyStep(currentLine, typed.replace(/\+(?=[-−])/g, '+ '), ctx)
  return added.kind === 'accepted' ? added : outcome
}
