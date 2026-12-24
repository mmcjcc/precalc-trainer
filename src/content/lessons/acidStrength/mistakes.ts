import type { LessonMistake } from '@/content/parts/types'

/** The Mole Muddler's family: the number is there, but it counts something else. */
const species = 'mole'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  ka_not_squared: { title: 'Two pieces on top', lesson: 'Every molecule of HA that splits makes an H⁺ and an A⁻. Both stand on top in Ka, so the concentration appears there twice, multiplied by itself.', example: 'Ka = x/C ✗ → Ka = x²/C', species, card: 'ka-define' },
  ka_acid_left_out: { title: 'The whole acid goes below', lesson: 'Ka compares the pieces with the acid that is still whole. The product of the two pieces is only the top of the fraction.', example: 'Ka = [H⁺][A⁻] ✗ → Ka = [H⁺][A⁻]/[HA]', species, card: 'ka-define' },
  ka_fraction_not_percent: { title: 'From a share to a percent', lesson: 'Dividing gives you the share of the acid that has split, as a decimal. A percent counts out of one hundred, so there is one more step.', example: 'percent ionized = x/C ✗ → x/C × 100', species, card: 'ka-percent' },
  ka_percent_from_ka: { title: 'Ka is not the part that split', lesson: 'Ka is a constant of the acid. How much has split in your solution is told by [H⁺], so that is the number to compare with the molarity.', example: 'Ka/C × 100 ✗ → [H⁺]/C × 100', species, card: 'ka-percent' },
  ka_percent_no_whole: { title: 'A percent of what?', lesson: 'A percent compares a part with the whole. The part is the acid that has split, and the whole is all the acid that was dissolved.', example: '[H⁺] × 100 ✗ → [H⁺]/C × 100', species, card: 'ka-percent' },
  ka_no_square_root: { title: 'One step before the end', lesson: 'K times C is x squared, because the two pieces were multiplied together. The concentration itself is the square root of it.', example: 'x = Ka × C ✗ → x = √(Ka × C)', species, card: 'ka-small' },
  ka_treated_as_strong: { title: 'Weak means only a little splits', lesson: 'Only something strong splits completely, so that its ion has the full molarity. Something weak keeps most of its molecules whole, and its K tells you how few of them split.', example: 'HA is weak: [H⁺] = C ✗ → [H⁺] = √(Ka × C)', species, card: 'ka-small' },
  ka_divided_by_molarity: { title: 'Times C, not divided by it', lesson: 'In K = x²/C the molarity stands below. To get x² alone, multiply both sides by C.', example: 'x = √(Ka/C) ✗ → x = √(Ka × C)', species, card: 'ka-small' },
  ka_compare_backwards: { title: 'Which Ka is larger?', lesson: 'With minus signs in the exponents it is easy to turn them around. The exponent closer to zero belongs to the larger number, and the larger Ka belongs to the stronger acid.', example: 'smaller Ka, so stronger acid ✗ → larger Ka, so stronger acid', species, card: 'ka-compare' },
  ka_strong_strong_pair: { title: 'Strong acid, weak partner', lesson: 'An acid is strong because it lets go of its proton easily. What is left then has little pull on a proton, so it is a poor base. The two strengths of a pair go opposite ways.', example: 'stronger acid, so stronger conjugate base ✗ → weaker conjugate base', species, card: 'ka-compare' },
  ka_log_of_k: { title: 'K is not a concentration', lesson: 'The log of [H⁺] gives the pH. K is a constant that belongs to the acid or the base, and it stays the same in every solution. First find the concentration of the ion from K and the molarity.', example: 'pH = −log Ka ✗ → pH = −log [H⁺]', species, card: 'ka-ph' },
  ka_step_too_many: { title: 'Already at the pH', lesson: 'The log of [H⁺] gives the pH, and the log of [OH⁻] gives the pOH. Only from the pOH is there one more step, because the two add up to a fixed sum. Look first at which ion you started from.', example: 'from [H⁺]: the sum − pH ✗ → pH = −log [H⁺], and that is all', species, card: 'ka-ph' },
}
