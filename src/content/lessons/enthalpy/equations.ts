/** The equations of this lesson, each with the ΔH that follows from facts.ts, printed forwards or turned around. */
import { equationText, ownReaction, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { tenths } from './facts'

export interface Thermo {
  id: string
  r: ChemReaction
  /** ΔH of the equation as it is written here, in tenths of a kilojoule. */
  dH: number
  /** Turned around from the way the table below has it. */
  back: boolean
}

type Row = readonly [id: string, left: string, right: string, way: 'both' | 'one']

/**
 * Written unbalanced; the balancer sets the coefficients. 'one' marks a reaction nobody runs the other way (a fuel that burns), so it is
 * never printed turned around.
 */
const ROWS: readonly Row[] = [
  // From the elements.
  ['co2', 'C(s) + O2(g)', 'CO2(g)', 'both'],
  ['co', 'C(s) + O2(g)', 'CO(g)', 'both'],
  ['h2o', 'H2(g) + O2(g)', 'H2O(l)', 'both'],
  ['steam', 'H2(g) + O2(g)', 'H2O(g)', 'both'],
  ['no', 'N2(g) + O2(g)', 'NO(g)', 'both'],
  ['no2', 'N2(g) + O2(g)', 'NO2(g)', 'both'],
  ['nh3', 'N2(g) + H2(g)', 'NH3(g)', 'both'],
  ['hcl', 'H2(g) + Cl2(g)', 'HCl(g)', 'both'],
  ['so2', 'S(s) + O2(g)', 'SO2(g)', 'both'],
  ['so3', 'S(s) + O2(g)', 'SO3(g)', 'both'],
  ['fe2o3', 'Fe(s) + O2(g)', 'Fe2O3(s)', 'both'],
  ['al2o3', 'Al(s) + O2(g)', 'Al2O3(s)', 'both'],
  ['mgo', 'Mg(s) + O2(g)', 'MgO(s)', 'both'],
  ['cao', 'Ca(s) + O2(g)', 'CaO(s)', 'both'],
  ['caco3', 'Ca(s) + C(s) + O2(g)', 'CaCO3(s)', 'one'],
  ['ch4', 'C(s) + H2(g)', 'CH4(g)', 'both'],
  ['c2h2', 'C(s) + H2(g)', 'C2H2(g)', 'both'],
  ['c2h4', 'C(s) + H2(g)', 'C2H4(g)', 'both'],
  ['c2h6', 'C(s) + H2(g)', 'C2H6(g)', 'both'],
  ['c3h8', 'C(s) + H2(g)', 'C3H8(g)', 'both'],
  // Burning, with the water as a liquid and as a gas.
  ['b.ch4', 'CH4(g) + O2(g)', 'CO2(g) + H2O(l)', 'one'],
  ['b.c2h2', 'C2H2(g) + O2(g)', 'CO2(g) + H2O(l)', 'one'],
  ['b.c2h4', 'C2H4(g) + O2(g)', 'CO2(g) + H2O(l)', 'one'],
  ['b.c2h6', 'C2H6(g) + O2(g)', 'CO2(g) + H2O(l)', 'one'],
  ['b.c3h8', 'C3H8(g) + O2(g)', 'CO2(g) + H2O(l)', 'one'],
  ['b.ch4.g', 'CH4(g) + O2(g)', 'CO2(g) + H2O(g)', 'one'],
  ['b.c2h2.g', 'C2H2(g) + O2(g)', 'CO2(g) + H2O(g)', 'one'],
  ['b.c2h4.g', 'C2H4(g) + O2(g)', 'CO2(g) + H2O(g)', 'one'],
  ['b.c2h6.g', 'C2H6(g) + O2(g)', 'CO2(g) + H2O(g)', 'one'],
  ['b.c3h8.g', 'C3H8(g) + O2(g)', 'CO2(g) + H2O(g)', 'one'],
  // With oxygen.
  ['o.co', 'CO(g) + O2(g)', 'CO2(g)', 'both'],
  ['o.no', 'NO(g) + O2(g)', 'NO2(g)', 'both'],
  ['o.so2', 'SO2(g) + O2(g)', 'SO3(g)', 'both'],
  ['o.nh3', 'NH3(g) + O2(g)', 'NO(g) + H2O(g)', 'one'],
  ['o.nh3.n2', 'NH3(g) + O2(g)', 'N2(g) + H2O(g)', 'one'],
  ['o.hcl', 'HCl(g) + O2(g)', 'Cl2(g) + H2O(g)', 'one'],
  // Others.
  ['r.c2h4', 'C2H4(g) + H2(g)', 'C2H6(g)', 'both'],
  ['r.c2h2', 'C2H2(g) + H2(g)', 'C2H6(g)', 'one'],
  ['r.fe2o3.co', 'Fe2O3(s) + CO(g)', 'Fe(s) + CO2(g)', 'one'],
  ['r.fe2o3.c', 'Fe2O3(s) + C(s)', 'Fe(s) + CO2(g)', 'one'],
  ['r.fe2o3.c.co', 'Fe2O3(s) + C(s)', 'Fe(s) + CO(g)', 'one'],
  ['r.fe2o3.h2', 'Fe2O3(s) + H2(g)', 'Fe(s) + H2O(g)', 'one'],
  ['r.fe2o3.al', 'Fe2O3(s) + Al(s)', 'Fe(s) + Al2O3(s)', 'one'],
  ['r.caco3', 'CaCO3(s)', 'CaO(s) + CO2(g)', 'both'],
  ['r.ch4.steam', 'CH4(g) + H2O(g)', 'CO(g) + H2(g)', 'both'],
  ['r.shift', 'CO(g) + H2O(g)', 'CO2(g) + H2(g)', 'both'],
  ['r.c.steam', 'C(s) + H2O(g)', 'CO(g) + H2(g)', 'one'],
  ['r.c.co2', 'C(s) + CO2(g)', 'CO(g)', 'both'],
  ['r.mg.co2', 'Mg(s) + CO2(g)', 'MgO(s) + C(s)', 'one'],
  ['r.nh3.no', 'NH3(g) + NO(g)', 'N2(g) + H2O(g)', 'one'],
  ['r.co.no', 'CO(g) + NO(g)', 'CO2(g) + N2(g)', 'one'],
  ['r.co.no2', 'CO(g) + NO2(g)', 'CO2(g) + NO(g)', 'one'],
  ['r.so2.no2', 'SO2(g) + NO2(g)', 'SO3(g) + NO(g)', 'one'],
  ['r.no.h2', 'NO(g) + H2(g)', 'N2(g) + H2O(g)', 'one'],
  ['r.nh3.no2', 'NH3(g) + NO2(g)', 'N2(g) + H2O(g)', 'one'],
  ['r.ch4.no2', 'CH4(g) + NO2(g)', 'CO2(g) + N2(g) + H2O(g)', 'one'],
  ['r.ch4.co2', 'CH4(g) + CO2(g)', 'CO(g) + H2(g)', 'both'],
  ['r.c3h8.steam', 'C3H8(g) + H2O(g)', 'CO(g) + H2(g)', 'one'],
  ['r.c3h8', 'C3H8(g)', 'C2H4(g) + CH4(g)', 'one'],
  ['r.so2.co', 'SO2(g) + CO(g)', 'S(s) + CO2(g)', 'one'],
]

const heatOfReaction = (r: ChemReaction): number => r.species.reduce((sum, s) => sum + (s.side === 'product' ? 1 : -1) * s.coefficient * tenths(s.formula, s.state), 0)

const turned = (r: ChemReaction): ChemReaction => {
  const other = (s: ChemSpecies): ChemSpecies => ({ ...s, side: s.side === 'product' ? 'reactant' : 'product' })
  return { id: `${r.id}.back`, species: [...r.species.filter((s) => s.side === 'product'), ...r.species.filter((s) => s.side === 'reactant')].map(other) }
}

const FORWARD = new Map<string, Thermo>()
const BACK = new Map<string, Thermo>()
for (const [id, left, right, way] of ROWS) {
  const r = ownReaction(id, left, right)
  const dH = heatOfReaction(r)
  FORWARD.set(id, { id, r, dH, back: false })
  if (way === 'both') BACK.set(id, { id, r: turned(r), dH: -dH, back: true })
}

/** Every equation as it may be printed. */
export const EQUATIONS: readonly Thermo[] = [...FORWARD.values(), ...BACK.values()]
/** One equation, forwards or turned around. Throws for one that is never turned around. */
export function thermo(id: string, back = false): Thermo {
  const found = (back ? BACK : FORWARD).get(id)
  if (!found) throw new Error(`enthalpy: there is no equation ${id}${back ? ' turned around' : ''}`)
  return found
}
export const canTurn = (id: string): boolean => BACK.has(id)

/** Tenths of a kilojoule as a printed number, always with its tenth: -5660 is "-566.0". */
export const kJ = (t: number): string => `${t < 0 ? '-' : ''}${Math.floor(Math.abs(t) / 10)}.${Math.abs(t) % 10}`

export const line = (e: Thermo): string => equationText(e.r)
