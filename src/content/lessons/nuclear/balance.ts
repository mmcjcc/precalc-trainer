/** Nuclear equations with a gap: how one is printed, the two sums that fill it, and the part that asks for its numbers. */
import { makePart, type PartBase } from '@/content/parts/build'
import type { Part, PartTrap } from '@/content/parts/types'
import type { ErrorPatternId } from '@/shared/types'
import { ALPHA, daughterOf, GAP, nameOf, PARTICLE, same, speciesTex, symbolOfZ, type Mode, type Species } from './facts'

export interface Term {
  species: Species
  /** The number in front. */
  count: number
}
export const one = (species: Species): Term => ({ species, count: 1 })

export type Side = 'left' | 'right'
export interface Equation {
  left: readonly Term[]
  right: readonly Term[]
}
/** Which species the box stands for. Its count is always 1. */
export interface Gap {
  side: Side
  index: number
}

export const missingOf = (eq: Equation, gap: Gap): Species => eq[gap.side][gap.index]!.species
export const matesOf = (eq: Equation, gap: Gap): Term[] => eq[gap.side].filter((_, i) => i !== gap.index)
export const acrossOf = (eq: Equation, gap: Gap): readonly Term[] => eq[gap.side === 'left' ? 'right' : 'left']

export const total = (terms: readonly Term[], row: 'a' | 'z'): number => terms.reduce((sum, t) => sum + t.count * t.species[row], 0)
export const massTotal = (eq: Equation): number => total(eq.left, 'a')
export const chargeTotal = (eq: Equation): number => total(eq.left, 'z')
export const isBalanced = (eq: Equation): boolean => total(eq.left, 'a') === total(eq.right, 'a') && total(eq.left, 'z') === total(eq.right, 'z')

export function equationTex(eq: Equation, gap: Gap): string {
  const side = (which: Side) => eq[which].map((t, i) => (gap.side === which && gap.index === i ? GAP : `${t.count > 1 ? `${t.count}\\,` : ''}${speciesTex(t.species)}`)).join(' + ')
  return `$${side('left')} \\to ${side('right')}$`
}

/** "$238 - 4 = 234$": what stands across the arrow, less what stands beside the box. */
function sumLine(eq: Equation, gap: Gap, row: 'a' | 'z'): string {
  const value = ({ species, count }: Term): string => {
    const v = species[row]
    const text = v < 0 ? `(${v})` : `${v}`
    return count > 1 ? `${count} \\cdot ${text}` : text
  }
  const across = acrossOf(eq, gap).map(value).join(' + ')
  const beside = matesOf(eq, gap).map((t) => ` - ${value(t)}`).join('')
  return `$${across}${beside} = ${missingOf(eq, gap)[row]}$`
}

export const workedLines = (eq: Equation, gap: Gap): string[] => [`Top numbers: ${sumLine(eq, gap, 'a')}`, `Bottom numbers: ${sumLine(eq, gap, 'z')}`]

/** What a slip makes of the two numbers; null is a number the slip leaves open. */
export interface NuclideSlip {
  id: ErrorPatternId
  a: number | null
  z: number | null
  witness: string
}

export const NUMBERS_ASK = 'What are the mass number and the atomic number of the missing piece?'

export function numbersPart(eq: Equation, gap: Gap, slips: readonly (NuclideSlip | false)[], words: Partial<Pick<PartBase, 'nudge' | 'wrongNote'>> = {}): Part {
  const { a, z } = missingOf(eq, gap)
  return makePart(
    {
      id: 'a',
      label: 'Its two numbers',
      ask: NUMBERS_ASK,
      kind: 'boxes',
      answer: `${a}; ${z}`,
      boxes: [
        { id: 'A', label: 'mass number' },
        { id: 'Z', label: 'atomic number' },
      ],
      layout: 'row',
      hint: 'Type a whole number in each box. A number below zero needs its minus sign.',
      nudge: 'Work on one row at a time. First make the top numbers add up to the same total on both sides, then the bottom numbers.',
      ruleCard: 'nu-balance',
      reveal: workedLines(eq, gap),
      wrongNote: 'Add up each row on both sides of the arrow.',
      ...words,
    },
    slips.map((s) => s && { id: s.id, answer: `${s.a ?? '*'}; ${s.z ?? '*'}`, witness: s.witness }),
  )
}

export const SWAPPED = 'You put the two numbers in each other’s boxes. The mass number counts everything in the nucleus, so it can never be the smaller one.'
export const BY_MASS_NUMBER = 'The atomic number of that element is the top number here. Is the top number the one that counts protons?'

/** The slips on a nuclide that is missing from the equation of a decay. */
export function decaySlips(parent: Species, mode: Mode, missing: 'daughter' | 'parent'): NuclideSlip[] {
  const { species: p, goesIn } = PARTICLE[mode]
  const daughter = daughterOf(parent, mode)
  const target = missing === 'daughter' ? daughter : parent
  const printed = missing === 'daughter' ? parent : daughter
  const other = { a: 2 * printed.a - target.a, z: 2 * printed.z - target.z }
  const swapped: NuclideSlip = { id: 'at_swapped_a_z', a: target.z, z: target.a, witness: SWAPPED }
  const kept: NuclideSlip = { id: 'nu_element_kept', ...printed, witness: 'Those are the numbers of the nuclide that is printed. With them, the bottom numbers do not add up.' }
  if (same(p, ALPHA)) {
    return [
      { id: 'nu_alpha_mass_only', a: target.a, z: printed.z, witness: 'The top numbers add up now, but the bottom numbers do not. The small particle has a bottom number too.' },
      {
        id: 'nu_alpha_wrong_way',
        ...other,
        witness:
          missing === 'daughter'
            ? 'You added the small particle to the printed nuclide. That particle came out of it, so what remains cannot be bigger.'
            : 'You took the small particle away from the printed nuclide. The missing one is the whole, from before the particle left.',
      },
      swapped,
      { ...kept, witness: 'Those are the numbers of the nuclide that is printed. With them, neither row adds up.' },
      { id: 'nu_alpha_mass_only', a: printed.a, z: target.z, witness: 'The bottom numbers add up now, but the top numbers do not. The small particle has a top number too.' },
      { id: 'at_swapped_a_z', a: printed.a + (target.z - printed.z), z: printed.z + (target.a - printed.a), witness: 'You used the small particle’s numbers crosswise. Its top number belongs to the mass, its bottom number to the protons.' },
    ]
  }
  const changed = 'You changed the mass number by one. Look at the top number of the small particle.'
  return [
    { id: 'nu_beta_backwards', a: target.a, z: other.z, witness: `The atomic number went the wrong way. The small particle’s bottom number is ${p.z < 0 ? 'negative' : 'positive'}${goesIn ? ', and it stands on the left' : ''}: add up each side again.` },
    kept,
    swapped,
    { id: 'nu_mass_changed', a: target.a - 1, z: null, witness: changed },
    { id: 'nu_mass_changed', a: target.a + 1, z: null, witness: changed },
  ]
}

/** The same slips on its symbol: the elements that those atomic numbers belong to. */
export function decaySymbolSlips(parent: Species, mode: Mode, missing: 'daughter' | 'parent'): (PartTrap | false)[] {
  const daughter = daughterOf(parent, mode)
  const [target, printed] = missing === 'daughter' ? [daughter, parent] : [parent, daughter]
  return [
    { id: 'nu_element_kept', answer: printed.symbol, witness: 'That element is already in the equation. When the atomic number changes, the element changes with it.' },
    symbolSlip(2 * printed.z - target.z, mode === 'alpha' ? 'nu_alpha_wrong_way' : 'nu_beta_backwards', 'That element is on the other side of the printed one in the periodic table. Look up the atomic number that you found.'),
    symbolSlip(target.a, 'at_swapped_a_z', BY_MASS_NUMBER),
  ]
}

export function symbolSlip(z: number, id: ErrorPatternId, witness: string): PartTrap | false {
  const symbol = z >= 1 ? symbolOfZ(z) : undefined
  return symbol !== undefined && { id, answer: symbol, witness }
}

export const symbolLine = (s: Species): string => {
  if (s.symbol === 'n') return 'One on top and zero at the bottom: a neutron, n.'
  return `Atomic number ${s.z} is ${nameOf(s).split('-')[0]}: ${s.symbol}.`
}
