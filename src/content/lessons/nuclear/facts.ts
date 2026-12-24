/** Nuclides, small particles and half-lives of Chapter 24, and how each is written. The element table ends at uranium, so the four heavier ones are here. */
import { elementByZ, ELEMENTS } from '@/engine/chem/elements'

export const HEAVY = [
  { z: 93, symbol: 'Np', name: 'neptunium' },
  { z: 94, symbol: 'Pu', name: 'plutonium' },
  { z: 95, symbol: 'Am', name: 'americium' },
  { z: 96, symbol: 'Cm', name: 'curium' },
] as const

const ALL: readonly { z: number; symbol: string; name: string }[] = [...ELEMENTS, ...HEAVY]
const elementOf = (z: number) => elementByZ(z) ?? HEAVY.find((e) => e.z === z)

export const symbolOfZ = (z: number): string | undefined => elementOf(z)?.symbol
export const zOfSymbol = (symbol: string): number | undefined => ALL.find((e) => e.symbol === symbol)?.z
/** The element whose symbol this is when capitals do not count ("co" is cobalt), or whose name it is. */
export const elementIn = (text: string) => ALL.find((e) => e.symbol.toLowerCase() === text.toLowerCase() || e.name === text.toLowerCase())

/** A nucleus or a small particle: `a` stands on top, `z` below. */
export interface Species {
  a: number
  z: number
  symbol: string
}

export function nuclide(symbol: string, a: number): Species {
  const z = zOfSymbol(symbol)
  if (z === undefined) throw new Error(`nuclear: there is no element ${symbol}`)
  return { a, z, symbol }
}
export function nuclideOfZ(z: number, a: number): Species {
  const symbol = symbolOfZ(z)
  if (symbol === undefined) throw new Error(`nuclear: there is no element ${z}`)
  return { a, z, symbol }
}

export const NEUTRON: Species = { a: 1, z: 0, symbol: 'n' }
export const ELECTRON: Species = { a: 0, z: -1, symbol: 'e' }
export const POSITRON: Species = { a: 0, z: 1, symbol: 'e' }
export const ALPHA: Species = nuclide('He', 4)
export const same = (x: Species, y: Species): boolean => x.a === y.a && x.z === y.z

/** "carbon-14". */
export const nameOf = (s: Species): string => `${elementOf(s.z)!.name}-${s.a}`

/** KaTeX: the mass number over the atomic number, in front of the symbol. */
export function speciesTex(s: Species): string {
  const below = s.z > 0 && s.a === 0 ? `+${s.z}` : String(s.z)
  return `{}^{${s.a}}_{${below}}\\mathrm{${s.symbol}}`
}
export const GAP = '\\boxed{?}'

// --- radioactive decay --------------------------------------------------------------------------------------

export type Mode = 'alpha' | 'beta' | 'positron' | 'capture'
/** The small particle, and whether it stands on the left of the arrow. */
export const PARTICLE: Record<Mode, { species: Species; goesIn: boolean }> = {
  alpha: { species: ALPHA, goesIn: false },
  beta: { species: ELECTRON, goesIn: false },
  positron: { species: POSITRON, goesIn: false },
  capture: { species: ELECTRON, goesIn: true },
}

const all = (texts: string): Species[] => texts.split(' ').map((t) => nuclide(t.split('-')[0]!, Number(t.split('-')[1])))
/** Real nuclides, each with a decay it is known for. K-40 also has a beta decay: the equation shows which one is meant. */
export const DECAYS: Record<Mode, readonly Species[]> = {
  alpha: all('U-238 U-235 Ra-226 Rn-222 Po-210 Po-218 Th-232 Th-230 Am-241 Pu-239'),
  beta: all('H-3 C-14 Na-24 P-32 S-35 K-42 Fe-59 Co-60 Sr-90 I-131 Cs-137 Au-198 Pb-214 Bi-214 Ra-228 Th-234'),
  positron: all('C-11 N-13 O-15 F-18 Na-22'),
  capture: all('Be-7 K-40 Cr-51 Fe-55'),
}

export function daughterOf(parent: Species, mode: Mode): Species {
  const { species, goesIn } = PARTICLE[mode]
  const sign = goesIn ? 1 : -1
  return nuclideOfZ(parent.z + sign * species.z, parent.a + sign * species.a)
}

// --- half-lives ---------------------------------------------------------------------------------------------

export type TimeUnit = 'minutes' | 'hours' | 'days' | 'years' | 'billion years'
export type MassUnit = 'g' | 'mg' | 'µg'

export interface Isotope {
  nuclide: Species
  /** As it is printed: "8.0", "5730". */
  half: string
  unit: TimeUnit
  /** Amounts that a lab can really have: nobody keeps hundreds of grams of radium. */
  masses: readonly MassUnit[]
}

const isotope = (text: string, half: string, unit: TimeUnit, masses: readonly MassUnit[] = ['mg', 'µg']): Isotope => ({ nuclide: all(text)[0]!, half, unit, masses })
export const ISOTOPES = {
  C14: isotope('C-14', '5730', 'years'),
  I131: isotope('I-131', '8.0', 'days'),
  Co60: isotope('Co-60', '5.3', 'years'),
  Ra226: isotope('Ra-226', '1600', 'years'),
  Rn222: isotope('Rn-222', '3.8', 'days'),
  Tc99m: isotope('Tc-99', '6.0', 'hours', ['µg']),
  P32: isotope('P-32', '14.3', 'days'),
  Cs137: isotope('Cs-137', '30', 'years'),
  Sr90: isotope('Sr-90', '29', 'years'),
  H3: isotope('H-3', '12.3', 'years'),
  Na24: isotope('Na-24', '15', 'hours'),
  F18: isotope('F-18', '110', 'minutes', ['µg']),
  Au198: isotope('Au-198', '2.7', 'days'),
  K40: isotope('K-40', '1.25', 'billion years'),
} as const satisfies Record<string, Isotope>

/**
 * "technetium-99m": the m belongs to its name, and no nuclear symbol of it is ever printed. Hydrogen-3 goes by its own name:
 * the 3 would be the answer to "how many half-lives", or next to it.
 */
export const isotopeName = (i: Isotope): string => (i === ISOTOPES.Tc99m ? 'technetium-99m' : i === ISOTOPES.H3 ? 'tritium' : nameOf(i.nuclide))
/** A last sentence of the prompt for a name that does not say its element. */
export const aboutIsotope = (i: Isotope): string => (i === ISOTOPES.H3 ? ' Tritium is a radioactive form of hydrogen.' : '')
