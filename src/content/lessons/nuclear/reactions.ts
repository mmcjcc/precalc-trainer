/** The nuclear reactions of nu.reaction: fission products worked out from the rules, and real reactions of the other kinds. */
import { one, type Equation, type Gap, type Term } from './balance'
import { ALPHA, NEUTRON, nuclide, nuclideOfZ, type Species } from './facts'

export type Kind = 'fission' | 'fusion' | 'bombardment' | 'decay'

const [H1, H2, H3, He3] = [nuclide('H', 1), nuclide('H', 2), nuclide('H', 3), nuclide('He', 3)]
export const PROTON = H1
const many = (species: Species, count: number): Term => ({ species, count })
const eq = (left: (Species | Term)[], right: (Species | Term)[]): Equation => {
  const terms = (list: (Species | Term)[]) => list.map((x) => ('species' in x ? x : one(x)))
  return { left: terms(left), right: terms(right) }
}

/** Light nuclei that join. All of them run in stars or in fusion experiments. */
export const FUSIONS: readonly Equation[] = [
  eq([H2, H3], [ALPHA, NEUTRON]),
  eq([H2, H2], [He3, NEUTRON]),
  eq([H2, H2], [H3, H1]),
  eq([H2, He3], [ALPHA, H1]),
  eq([He3, He3], [ALPHA, many(H1, 2)]),
]

/** The target first, then what it is hit with. Each one makes another element: that is what "transmutation" says. */
export const BOMBARDMENTS: readonly Equation[] = [
  eq([nuclide('N', 14), ALPHA], [nuclide('O', 17), H1]),
  eq([nuclide('Al', 27), ALPHA], [nuclide('P', 30), NEUTRON]),
  eq([nuclide('Be', 9), ALPHA], [nuclide('C', 12), NEUTRON]),
  eq([nuclide('Pu', 239), ALPHA], [nuclide('Cm', 242), NEUTRON]),
  eq([nuclide('O', 18), H1], [nuclide('F', 18), NEUTRON]),
  eq([nuclide('Cu', 63), H1], [nuclide('Zn', 63), NEUTRON]),
  eq([nuclide('N', 14), NEUTRON], [nuclide('C', 14), H1]),
  eq([nuclide('S', 32), NEUTRON], [nuclide('P', 32), H1]),
  eq([nuclide('Al', 27), NEUTRON], [nuclide('Na', 24), ALPHA]),
  eq([nuclide('Cl', 35), NEUTRON], [nuclide('S', 35), H1]),
  eq([nuclide('Fe', 56), NEUTRON], [nuclide('Mn', 56), H1]),
  eq([nuclide('U', 238), H2], [nuclide('Np', 238), many(NEUTRON, 2)]),
]

export interface Split {
  target: Species
  heavy: Species
  light: Species
  neutrons: number
}

export function splitEquation({ target, heavy, light, neutrons }: Split): Equation {
  return eq([NEUTRON, target], [heavy, light, many(NEUTRON, neutrons)])
}

const between = (x: number, lo: number, hi: number): boolean => x >= lo && x <= hi

/** Every way one of the two fuels may break here: fragments that exist, and two to four free neutrons. */
export const SPLITS: readonly Split[] = (['U-235', 'Pu-239'] as const).flatMap((text) => {
  const [symbol, a] = text.split('-') as [string, string]
  const target = nuclide(symbol, Number(a))
  const out: Split[] = []
  for (let z = 50; z <= 58; z++) {
    for (let mass = 132; mass <= 146; mass++) {
      for (const neutrons of [2, 3, 4]) {
        const [z2, a2] = [target.z - z, target.a + 1 - mass - neutrons]
        if (!between(a2, 88, 104) || !between(mass / z, 2.45, 2.65) || !between(a2 / z2, 2.35, 2.62)) continue
        // 43 is the example number of the hints, and zirconium-95 is kept back like every other example.
        if (z2 === 43 || (z2 === 40 && a2 === 95)) continue
        out.push({ target, heavy: nuclideOfZ(z, mass), light: nuclideOfZ(z2, a2), neutrons })
      }
    }
  }
  return out
})

/** The places of an equation that may be the gap: one of a kind, and not what is shot at the target. */
export function gapsOf(equation: Equation, kind: Exclude<Kind, 'decay'>): Gap[] {
  const gaps = (['left', 'right'] as const).flatMap((side) => equation[side].map((term, index) => ({ side, index, term })))
  return gaps
    .filter(({ side, index, term }) => term.count === 1 && !(kind === 'fission' && side === 'left') && !(kind === 'bombardment' && side === 'left' && index === 1))
    .map(({ side, index }) => ({ side, index }))
}
