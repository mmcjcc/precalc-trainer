import type { LessonMistake } from '@/content/parts/types'

/** The Power Grabber's family: powers that reach too little, or the wrong thing. */
const species = 'power'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  bn_row_off: { title: 'Row n belongs to the power n', lesson: 'The row for the nth power starts with one and then n itself, and it has n + 1 numbers. If the second number is not n, you are one row too high or too low.', example: 'nth power: row n − 1 ✗ → row n', species, card: 'bn-row' },
  bn_coefficients_missing: { title: 'Every term has its number from the row', lesson: 'The powers alone are not enough. Each term is also multiplied by its number from Pascal’s triangle, because it can be made in that many ways.', example: 'pⁿ⁻ʳqʳ ✗ → nCr · pⁿ⁻ʳqʳ', species, card: 'bn-theorem' },
  bn_inner_not_raised: { title: 'Raise the number with its letter', lesson: 'The power belongs to the whole part of the binomial. In (ax)ⁿ the number a is raised as well, not only the x.', example: '(ax)ⁿ = axⁿ ✗ → aⁿxⁿ', species, card: 'bn-theorem' },
  bn_signs_lost: { title: 'The minus sign is part of the second part', lesson: 'In p − q the second part is −q. An odd power of it is negative and an even power is positive, so the signs take turns.', example: '(p − q)ⁿ: all plus signs ✗ → signs that alternate', species, card: 'bn-theorem' },
  bn_r_is_power: { title: 'r is the power on the second part', lesson: 'The power on the first part and the power on the second part add up to n. If x has the power m, the second part has what is left.', example: 'xᵐ: r = m ✗ → r = n − m', species, card: 'bn-term' },
  bn_term_number_as_r: { title: 'The first term has r = 0', lesson: 'Counting terms starts at one, but the power on the second part starts at zero. So r is one less than the number of the term.', example: 'kth term: r = k ✗ → r = k − 1', species, card: 'bn-term' },
  bn_wrong_r: { title: 'Use the r you found', lesson: 'The number nCr and both powers all use the same r. Check that the powers add up to n and that x has the power you were asked for.', example: 'nCr · pʳ · qⁿ⁻ʳ ✗ → nCr · pⁿ⁻ʳ · qʳ', species, card: 'bn-term' },
  bn_power_dropped: { title: 'nCr is only part of the coefficient', lesson: 'The numbers inside the binomial are raised to their powers, and they belong to the coefficient as well.', example: 'nCr ✗ → nCr · aⁿ⁻ʳ · bʳ', species, card: 'bn-theorem' },
  bn_permutation: { title: 'The order does not matter here', lesson: 'Dividing only by (n − r)! counts every arrangement as a new one. Divide by r! as well.', example: 'n!/(n − r)! ✗ → n!/(r!(n − r)!)', species, card: 'bn-choose' },
}
