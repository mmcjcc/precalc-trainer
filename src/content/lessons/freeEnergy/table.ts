/** Standard entropies and heats of formation at 25 °C, and the reactions of chapter 20 made of these substances only. */
import { ownReaction, productsOf, reactantsOf, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { formulaDisplay } from '@/engine'

export interface Entry {
  /** J/(mol·K) */
  s: number
  /** kJ/mol. The same list as in the chapter 17 lessons: one substance never has two values in the app. */
  h: number
}

/** By formula and state, in the order a printed table has them: elements first. */
export const TABLE: Readonly<Record<string, Entry>> = {
  'H2(g)': { s: 130.7, h: 0 },
  'O2(g)': { s: 205.2, h: 0 },
  'N2(g)': { s: 191.6, h: 0 },
  'Cl2(g)': { s: 223.1, h: 0 },
  'C(s)': { s: 5.7, h: 0 },
  'Fe(s)': { s: 27.3, h: 0 },
  'Mg(s)': { s: 32.7, h: 0 },
  'Al(s)': { s: 28.3, h: 0 },
  'S(s)': { s: 32.1, h: 0 },
  'H2O(l)': { s: 69.9, h: -285.8 },
  'H2O(g)': { s: 188.8, h: -241.8 },
  'CO2(g)': { s: 213.7, h: -393.5 },
  'CO(g)': { s: 197.7, h: -110.5 },
  'NH3(g)': { s: 192.8, h: -45.9 },
  'NO(g)': { s: 210.8, h: 90.3 },
  'NO2(g)': { s: 240.1, h: 33.2 },
  'N2O4(g)': { s: 304.4, h: 11.1 },
  'HCl(g)': { s: 186.9, h: -92.3 },
  'CH4(g)': { s: 186.3, h: -74.8 },
  'C2H4(g)': { s: 219.3, h: 52.4 },
  'C2H6(g)': { s: 229.2, h: -84.0 },
  'C3H8(g)': { s: 270.3, h: -103.8 },
  'SO2(g)': { s: 248.2, h: -296.8 },
  'SO3(g)': { s: 256.8, h: -395.7 },
  'CaCO3(s)': { s: 91.7, h: -1207.6 },
  'CaO(s)': { s: 38.1, h: -634.9 },
  'MgO(s)': { s: 27.0, h: -601.6 },
  'Fe2O3(s)': { s: 87.4, h: -824.2 },
}

export const keyOf = (s: ChemSpecies): string => `${s.formula}(${s.state})`
/** The name in the first column of a table: "CO₂(g)", "C(s), graphite". */
export const rowName = (key: string): string => {
  const m = /^(.*)\((\w+)\)$/.exec(key)!
  return `${formulaDisplay(m[1]!)}(${m[2]})${key === 'C(s)' ? ', graphite' : ''}`
}
export const isElement = (s: ChemSpecies): boolean => TABLE[keyOf(s)]!.h === 0

/** The table holds tenths, so every sum of it is a whole number of tenths. */
export const tenths = (x: number): number => Math.round(x * 10) / 10

/** What one substance puts into a sum. */
export type Share = (s: ChemSpecies) => number
export const ENTROPY: Share = (s) => s.coefficient * TABLE[keyOf(s)]!.s
export const HEAT: Share = (s) => s.coefficient * TABLE[keyOf(s)]!.h

export const total = (side: readonly ChemSpecies[], share: Share): number => tenths(side.reduce((sum, s) => sum + share(s), 0))
/** Products minus reactants. */
export const change = (r: ChemReaction, share: Share): number => tenths(total(productsOf(r), share) - total(reactantsOf(r), share))

export const gasCount = (side: readonly ChemSpecies[]): number => side.reduce((n, s) => n + (s.state === 'g' ? s.coefficient : 0), 0)

export interface Row {
  id: string
  forward: ChemReaction
  /** The same reaction written the other way round. */
  back: ChemReaction
  /** Whether the reverse is something people really see or do; `gb.entropy` tells it as a change that happens. */
  bothWays: boolean
  /** Above this temperature a substance of it has melted or boiled, and the equation would no longer be true. °C */
  upTo: number
  /** Below this temperature a gas of it would be a liquid at 1 atm. °C */
  from: number
}

const row = (id: string, left: string, right: string, upTo: number, bothWays = false, from = 0): Row => ({
  id,
  forward: ownReaction(`gb.${id}`, left, right),
  back: ownReaction(`gb.${id}.back`, right, left),
  bothWays,
  upTo,
  from,
})

const ANY = 1100
/** Liquid water. */
const WET = 90
/** Water vapor. */
const VAPOR = 100

/** Written unbalanced, as chapter 11 does. */
export const ROWS: readonly Row[] = [
  row('nh3', 'N2(g) + H2(g)', 'NH3(g)', 700, true),
  row('water', 'H2(g) + O2(g)', 'H2O(l)', WET, true),
  row('steam', 'H2(g) + O2(g)', 'H2O(g)', ANY, false, VAPOR),
  row('co', 'CO(g) + O2(g)', 'CO2(g)', ANY),
  row('coke', 'C(s) + O2(g)', 'CO(g)', ANY),
  row('ch4', 'CH4(g) + O2(g)', 'CO2(g) + H2O(l)', WET),
  row('c2h4', 'C2H4(g) + O2(g)', 'CO2(g) + H2O(l)', WET),
  row('c2h6', 'C2H6(g) + O2(g)', 'CO2(g) + H2O(l)', WET),
  row('c3h8', 'C3H8(g) + O2(g)', 'CO2(g) + H2O(l)', WET),
  row('lime', 'CaCO3(s)', 'CaO(s) + CO2(g)', ANY, true),
  row('no2', 'NO2(g)', 'N2O4(g)', 100, true, 25),
  row('so3', 'SO2(g) + O2(g)', 'SO3(g)', 900, true, 50),
  row('so2', 'S(s) + O2(g)', 'SO2(g)', 100),
  row('mgo', 'Mg(s) + O2(g)', 'MgO(s)', 600),
  row('mgco2', 'Mg(s) + CO2(g)', 'MgO(s) + C(s)', 600),
  row('rust', 'Fe(s) + O2(g)', 'Fe2O3(s)', ANY),
  row('ethane', 'C2H4(g) + H2(g)', 'C2H6(g)', 900, true),
  row('hcl', 'H2(g) + Cl2(g)', 'HCl(g)', ANY),
  row('no', 'N2(g) + O2(g)', 'NO(g)', ANY),
  row('smog', 'NO(g) + O2(g)', 'NO2(g)', 400, true),
  row('watergas', 'C(s) + H2O(g)', 'CO(g) + H2(g)', ANY, false, VAPOR),
  row('shift', 'CO(g) + H2O(g)', 'CO2(g) + H2(g)', ANY, true, VAPOR),
  row('boudouard', 'C(s) + CO2(g)', 'CO(g)', ANY, true),
  row('ostwald', 'NH3(g) + O2(g)', 'NO(g) + H2O(g)', ANY, false, VAPOR),
  row('reform', 'CH4(g) + H2O(g)', 'CO(g) + H2(g)', ANY, true, VAPOR),
  row('converter', 'NO(g) + CO(g)', 'N2(g) + CO2(g)', ANY),
  row('ironco', 'Fe2O3(s) + CO(g)', 'Fe(s) + CO2(g)', ANY),
  row('ironh2', 'Fe2O3(s) + H2(g)', 'Fe(s) + H2O(g)', ANY, false, VAPOR),
]
export const rowOf = (id: string): Row => ROWS.find((r) => r.id === id)!
