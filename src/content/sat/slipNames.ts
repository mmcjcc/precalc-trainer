/**
 * The names of the SAT items' own mistakes and their species, from the generated catalog: what the Monsters and the
 * release gate need before any question is there. The texts are in the `*.slips.ts` files and load with the questions
 * (slips.ts, registry.ts).
 */
import { SAT_MISTAKES } from '../catalog.generated'

/** In the order of their release: a monster's looks depend on it. */
export const SAT_MISTAKE_IDS: readonly string[] = SAT_MISTAKES.map((m) => m.id)

/** The mistakes a species gets from the SAT items, after its own (components/monsters/species.ts). */
export function satVariants(speciesId: string): string[] {
  return SAT_MISTAKES.filter((m) => m.species === speciesId).map((m) => m.id)
}
