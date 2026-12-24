/**
 * The modules that offer "Check my own problem", in the order of the quests. Only the ids: the first screen asks for
 * them, and the constructors (index.ts) bring every solver with them. own.modules.test.ts keeps the two the same.
 */
import type { ModuleId } from '@/shared/types'

export const OWN_MODULES: readonly ModuleId[] = ['inequalities', 'inverses', 'expLogEquations', 'logProperties', 'quadratics', 'diffQuotient']

export function hasOwnProblems(moduleId: string | undefined): boolean {
  return (OWN_MODULES as readonly (string | undefined)[]).includes(moduleId)
}
