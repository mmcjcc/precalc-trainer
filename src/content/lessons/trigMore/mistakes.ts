import type { LessonMistake } from '@/content/parts/types'

/** The Spinner's family: trig slips. */
const species = 'spin'

/** The new mistakes in equations. In this order they join the species, so only ever add to the end. */
export const EQUATION_MISTAKES: Record<string, LessonMistake> = {
  tm_turn_not_stretched: { title: 'The inside angle has its own interval', lesson: 'When x runs through one full turn, kx runs through k full turns, and half of x runs through half a turn. Find that interval first, then list every angle in it.', example: 'sin kx: the angles of one turn ✗ → the angles of all k turns', species },
  tm_k_not_divided: { title: 'That is the inside angle, not x', lesson: 'The angles you read off the unit circle are values of the whole inside, kx. The last step is to undo the k, for every angle in the list.', example: 'kx = θ: x = θ ✗ → x = θ/k', species },
  tm_k_wrong_way: { title: 'Half of x calls for doubling', lesson: 'If half of x is an angle, then x is twice that angle. Do the opposite of what is done to x inside the function.', example: 'half of x = θ: x is half of θ ✗ → x is twice θ', species, card: 'tm-half' },
  tm_double_two_lost: { title: 'Sine of a double angle has a two in front', lesson: 'Sine of twice the angle is twice the product of sine and cosine. The product alone is only half of it.', example: 'sine of twice x = sin x cos x ✗ → twice sin x cos x', species },
  tm_end_counted: { title: 'The interval stops just before 2π', lesson: 'One full turn starts at zero, which counts, and stops just before 2π, which does not. An angle outside that stretch is not on the list, even if it makes the equation true.', example: '2π on the list ✗ → only angles that come before 2π', species },
}

/** The new mistakes in the formulas for A + B and A − B. The same rule: only add to the end. */
export const FORMULA_MISTAKES: Record<string, LessonMistake> = {
  tm_tan_sign: { title: 'The two signs in the tangent formula are opposite', lesson: 'Tangent of a sum has a plus on top and a minus below. Tangent of a difference has a minus on top and a plus below. The two signs never match.', example: 'tan(A + B), below the line: one + tan A tan B ✗ → one − tan A tan B', species, card: 'tm-tan-sum' },
  tm_sum_split: { title: 'A trig function does not split over a sum', lesson: 'Sine, cosine and tangent of A + B are not the two separate values added up. Each has its own formula, which uses both ratios of both angles.', example: 'sin(A + B) = sin A + sin B ✗ → sin A cos B + cos A sin B', species },
}
