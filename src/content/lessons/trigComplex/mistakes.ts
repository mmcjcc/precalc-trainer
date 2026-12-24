import type { LessonMistake } from '@/content/parts/types'

/** The Imaginary Friend: everything about complex numbers. */
const species = 'imag'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  zt_r_one_part: { title: 'The modulus multiplies both parts', lesson: 'The modulus stands in front of the whole bracket, so it multiplies the sine as well as the cosine.', example: 'r(cos θ + i sin θ) = r cos θ + (sin θ)i ✗ → r cos θ + (r sin θ)i', species },
  zt_moduli_added: { title: 'Moduli multiply or divide', lesson: 'The product of two numbers is as far from zero as the product of the two distances, and a quotient as far as their quotient. Only the angles are added or subtracted.', example: '|zw| = r + s ✗ → rs; |z/w| = r − s ✗ → r/s', species },
  zt_angles_multiplied: { title: 'Angles add in a product', lesson: 'Multiplying by a number turns by its angle. Two turns, one after the other, add up.', example: 'argument of zw: α · β ✗ → α + β', species },
  zt_quotient_angles_added: { title: 'Dividing turns back', lesson: 'Multiplying adds the angles. Dividing undoes that, so it takes the angle of the bottom away.', example: 'argument of z/w: α + β ✗ → α − β', species },
  zt_quotient_reversed: { title: 'Top angle first', lesson: 'In a quotient, start with the angle of the top number and subtract the angle of the bottom one, in the order you read the division.', example: 'argument of z/w: β − α ✗ → α − β', species },
  zt_power_modulus_times: { title: 'The modulus is raised to the power', lesson: 'Multiplying n equal numbers multiplies their moduli n times over. That is a power, not n times the modulus.', example: '|zⁿ| = nr ✗ → rⁿ', species },
  zt_power_angle_unchanged: { title: 'The angle grows with the power', lesson: 'Every factor turns by the same angle again, so n factors turn by n times the angle.', example: 'argument of zⁿ: θ ✗ → nθ', species },
  zt_power_each_part: { title: 'A power does not split over a sum', lesson: 'The power of a sum has cross terms, so you cannot raise the two parts one by one. Go to trig form, take the power there, and come back.', example: '(a + bi)ⁿ = aⁿ + bⁿi ✗ → rⁿ(cos nθ + i sin nθ)', species },
  zt_root_modulus_divided: { title: 'The modulus takes a root', lesson: 'The modulus of w is the modulus of the root multiplied by itself n times. Undo that with an nth root, not with a division.', example: 'modulus of a root: |w|/n ✗ → the nth root of |w|', species },
  zt_root_angle_unchanged: { title: 'The angle is shared out', lesson: 'Raising a root to the nth power multiplies its angle by n and must land on the angle of w. So divide the angle of w by n.', example: 'first argument: θ ✗ → θ/n', species },
  zt_root_spacing_half: { title: 'The roots go all the way around', lesson: 'The n roots share a whole turn, not a half turn. They are the corners of a regular polygon around zero.', example: 'step: half a turn/n ✗ → a whole turn/n', species, card: 'zt-circle' },
  zt_root_one_only: { title: 'There are n roots', lesson: 'Every complex number except zero has exactly n different nth roots. After the first, keep adding the same step until you have all n.', example: 'θ/n alone ✗ → θ/n, θ/n + 360°/n, …', species, card: 'zt-roots' },
}
