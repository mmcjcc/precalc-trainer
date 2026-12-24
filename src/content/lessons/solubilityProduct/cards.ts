import type { RuleCard } from '@/content/types'

/** Rules in words and letters. SrF₂ and CuI are the example solids, and no problem draws them. */
export const CARDS: RuleCard[] = [
  { id: 'ks-ksp', title: 'The form of Ksp', body: 'A solid with a ions of M and b ions of X in its formula gives [M] = a·s and [X] = b·s when s mol/L of it dissolve. Ksp is [M] to the power a, times [X] to the power b. Put the coefficient in with the concentration first, and then raise all of it to the power.', example: 'CuI: Ksp = [Cu⁺][I⁻]; SrF₂: Ksp = [Sr²⁺][F⁻]²' },
  { id: 'ks-solubility', title: 'From Ksp back to s', body: 'Call the solubility s, write each ion concentration with s, and put them into the form of Ksp. That leaves a number times a power of s. Divide by the number first, and take the root that fits the power last.', example: 'SrF₂: Ksp = (s)(2s)² = 4s³' },
  { id: 'ks-common', title: 'An ion that is there already', body: 'An ion that is already in the water crowds the solid out, whichever compound brought it. Its concentration is the given one, because the solid adds almost nothing to it. Put it into Ksp with its exponent, and solve for the other ion.', example: 'CuI beside I⁻: s = Ksp/[I⁻]' },
  { id: 'ks-dilution', title: 'Mixing dilutes both sides', body: 'After mixing, each ion is spread through all of the liquid. Multiply its concentration by its own volume and divide by the total volume.', example: 'new concentration = M × own volume/total volume' },
  { id: 'ks-precipitate', title: 'Q against Ksp', body: 'Q has the form of Ksp, with the concentrations right after mixing. When Q is above Ksp, a solid forms until Q has come down to Ksp. When Q is below Ksp, everything stays dissolved.' },
]
