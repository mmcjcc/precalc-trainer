/**
 * The names of the SAT items' own mistakes and their species, from the generated catalog: what the Monsters and the
 * release gate need before any question is there. The texts are in the `*.slips.ts` files and load with the questions
 * (slips.ts, registry.ts).
 */
import { SAT_MISTAKES } from '../catalog.generated'

// The store edition is math only: without the reading mistakes, as in slips.ts.
const mine = SAT_MISTAKES.filter((m) => !(import.meta.env.VITE_EDITION === 'store' && m.section === 'rw'))

/** In the order of their release: a monster's looks depend on it. */
export const SAT_MISTAKE_IDS: readonly string[] = mine.map((m) => m.id)

/** The mistakes a species gets from the SAT items, after its own (components/monsters/species.ts). */
export function satVariants(speciesId: string): string[] {
  return mine.filter((m) => m.species === speciesId).map((m) => m.id)
}
