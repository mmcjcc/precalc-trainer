/**
 * The named mistakes of the SAT items: every `items/<section>/*.slips.ts` file, put into the mistake catalog
 * (ERROR_PATTERNS) as soon as this module loads, and handed to the monsters (components/monsters/species.ts) by species.
 * A new file is found by itself; nothing here changes. Imports only the types and the catalog, so there is no cycle.
 */
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import type { ErrorPatternId, ErrorPatternInfo } from '@/shared/types'
import type { SatSlip, SatSlipsDef } from './types'

const math = import.meta.glob<SatSlipsDef>('./items/math/*.slips.ts', { eager: true, import: 'default' })
// The store edition is math only, so its build leaves the reading mistakes out.
const reading = import.meta.env.VITE_EDITION === 'store' ? {} : import.meta.glob<SatSlipsDef>('./items/rw/*.slips.ts', { eager: true, import: 'default' })

export interface PlacedSlip extends SatSlip {
  wave: number
  file: string
}

/** By release, then file, then place in the file: files written side by side never change one another's order. */
export const SAT_SLIPS: readonly PlacedSlip[] = Object.entries({ ...math, ...reading })
  .flatMap(([file, def]) => def.slips.map((slip, place) => ({ ...slip, wave: def.wave, file, place })))
  .sort((a, b) => a.wave - b.wave || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || a.place - b.place)
  .map(({ place: _place, ...slip }) => slip)

/** Ids given twice, or already used by a class lesson: the test fails on them, the first one stays. */
export const SAT_SLIP_CLASHES: readonly string[] = (() => {
  const catalog = ERROR_PATTERNS as Record<string, ErrorPatternInfo>
  const clashes: string[] = []
  const mine = new Map<string, string>()
  for (const { id, title, lesson, example, file } of SAT_SLIPS) {
    const known = catalog[id]
    if (mine.has(id)) clashes.push(`${id} is in ${mine.get(id)} and again in ${file}: keep one (a mistake two skills share goes in shared.slips.ts)`)
    else if (known && known.title !== title) clashes.push(`${id} (${file}) is already in the catalog as "${known.title}": reuse it without listing it, or take another id`)
    if (!known) catalog[id] = { id: id as ErrorPatternId, title, lesson, example }
    if (!mine.has(id)) mine.set(id, file)
  }
  return clashes
})()

/** The mistakes a species gets from the SAT items, after its own (species.ts). */
export function satVariants(speciesId: string): string[] {
  return [...new Set(SAT_SLIPS.filter((s) => s.species === speciesId).map((s) => s.id))]
}
