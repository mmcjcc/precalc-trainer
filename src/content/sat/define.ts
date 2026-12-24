/** What an item file and a slips file export (items/README.md). Both only return what they are given: the types do the work. */
import type { SatItemsDef, SatSlipsDef } from './types'

export function defineSatItems(def: SatItemsDef): SatItemsDef {
  return def
}

export function defineSatSlips(def: SatSlipsDef): SatSlipsDef {
  return def
}
