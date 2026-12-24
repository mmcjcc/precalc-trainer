import type { LessonMistake } from '@/content/parts/types'

/** The Coefficient Cruncher's family: polynomial procedures. */
const species = 'crunch'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  pf_repeated_missing: { title: 'A repeated factor needs every power', lesson: 'A squared factor gives two fractions: one over the factor and one over its square. Two fractions over the same plain factor would add up to a single one, so the square could never appear.', example: 'over (x − r)²: A/(x − r) + B/(x − r) ✗ → A/(x − r) + B/(x − r)²', species, card: 'pf-form' },
  pf_linear_top_missing: { title: 'A quadratic denominator needs a linear numerator', lesson: 'Over a quadratic that cannot be factored, the numerator may still have an x-term. Write Bx + C there, not a single letter.', example: 'over x² + c: B ✗ → Bx + C', species, card: 'pf-form' },
  pf_constants_swapped: { title: 'Each constant has its own place', lesson: 'Before you solve, look at where each letter stands: over which factor, and whether it is multiplied by x. In Bx + C, the letter B goes with x and C stands alone. The letter you find by making a factor zero is the one that stands over that factor.', example: 'A/(x − r) + (Bx + C)/(x² + c): x = r gives A', species, card: 'pf-constants' },
  pf_root_sign: { title: 'The factor x − r belongs to the root r', lesson: 'The factor x − r is zero when x is r. So r is the number you put in, and x − r, with the opposite sign, is the factor in the denominator.', example: 'x − r = 0: x = −r ✗ → x = r', species },
  pf_repeated_constant: { title: 'The last constant comes from the root', lesson: 'Over a squared factor, the numerator is A(x − r) + B. Put in x = r to make the first part vanish and leave B alone. The constant term of the numerator mixes A and B.', example: 'N(x) = A(x − r) + B: B = N(0) ✗ → B = N(r)', species, card: 'pf-constants' },
}
