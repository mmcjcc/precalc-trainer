/** The reactions of chapter 19 and small choices that belong to a seed. It registers nothing, so the other lesson may import it. */
import { ownReaction, type ChemReaction } from '@/content/chemistry/equations'
import { planOf } from '@/content/parts/build'
import { mixSeed } from '@/content/rng'

export type Favored = 'products' | 'reactants'

export interface Row {
  id: string
  /** As the table of the chapter writes it. */
  forward: ChemReaction
  /** The same reaction written the other way round. */
  back: ChemReaction
  /** kJ for `forward` as written. */
  heat: number
  /** What `forward` favors at the temperatures it is usually run at. K is drawn to agree, so that no problem tells a chemist something odd. */
  favors: Favored
  /** Powers of ten an extreme K of `forward` really reaches, smallest size first. Absent: its K is never extreme. */
  extreme?: readonly [number, number]
}

const row = (id: string, left: string, right: string, heat: number, favors: Favored, extreme?: readonly [number, number]): Row => ({
  id,
  forward: ownReaction(`eq.${id}`, left, right),
  back: ownReaction(`eq.${id}.back`, right, left),
  heat,
  favors,
  ...(extreme ? { extreme } : {}),
})

/** Gases only. */
export const GASES: readonly Row[] = [
  row('nh3', 'N2(g) + H2(g)', 'NH3(g)', -92, 'products', [4, 8]),
  row('hi', 'H2(g) + I2(g)', 'HI(g)', -10, 'products'),
  row('no2', 'N2O4(g)', 'NO2(g)', 57, 'reactants', [4, 8]),
  row('so3', 'SO2(g) + O2(g)', 'SO3(g)', -198, 'products', [4, 12]),
  row('pcl5', 'PCl5(g)', 'PCl3(g) + Cl2(g)', 88, 'reactants', [4, 9]),
  row('no', 'N2(g) + O2(g)', 'NO(g)', 181, 'reactants', [4, 12]),
  row('methanol', 'CO(g) + H2(g)', 'CH3OH(g)', -91, 'products', [4, 7]),
  row('co2', 'CO(g) + H2O(g)', 'CO2(g) + H2(g)', -41, 'products', [4, 5]),
  row('nocl', 'NOCl(g)', 'NO(g) + Cl2(g)', 76, 'reactants', [4, 8]),
]

/** With a pure solid. */
export const SOLIDS: readonly Row[] = [
  row('steam', 'H2O(g) + C(s)', 'CO(g) + H2(g)', 131, 'reactants', [4, 12]),
  row('lime', 'CaCO3(s)', 'CaO(s) + CO2(g)', 179, 'reactants', [4, 12]),
  row('iron', 'Fe3O4(s) + H2(g)', 'Fe(s) + H2O(g)', 151, 'reactants', [4, 12]),
  row('nh4hs', 'NH4HS(s)', 'NH3(g) + H2S(g)', 91, 'reactants', [4, 6]),
]

/** More of them, for writing K only: with four, one expression would come up too often. One has a pure liquid. */
export const MORE_SOLIDS: readonly Row[] = [
  row('coke', 'C(s) + CO2(g)', 'CO(g)', 172, 'reactants', [4, 12]),
  row('soda', 'NaHCO3(s)', 'Na2CO3(s) + H2O(g) + CO2(g)', 136, 'reactants', [4, 10]),
  row('mercury', 'HgO(s)', 'Hg(l) + O2(g)', 182, 'reactants', [8, 12]),
]

export const rowOf = (id: string): Row => [...GASES, ...SOLIDS, ...MORE_SOLIDS].find((r) => r.id === id)!

/** The equation written the way in which it favors this side. */
export const facing = (r: Row, favors: Favored): ChemReaction => (r.favors === favors ? r.forward : r.back)

/** A further choice of a seed beside its variant, by weight; the same on every try, like `planOf`. */
export function choose<K extends string>(seed: number, question: number, weights: Readonly<Record<K, number>>): K {
  return planOf(mixSeed(seed, 0x1900 + question), weights)
}
