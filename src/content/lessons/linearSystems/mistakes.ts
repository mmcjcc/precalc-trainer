import type { LessonMistake } from '@/content/parts/types'

/** The Scale Tipper's family: something done to one part of an equation and not to the rest. */
const species = 'balance'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  sy_rhs_not_multiplied: { title: 'Multiply the right side too', lesson: 'When you multiply an equation, every term on both sides is multiplied. A right side left behind makes a different line.', example: 'k(ax + by) = c ✗ → k(ax + by) = kc', species },
  sy_rhs_sign: { title: 'The right sides follow the left sides', lesson: 'If you subtract the left sides, subtract the right sides in the same order. If you add the left sides, add the right sides.', example: 'L − M = c + d ✗ → L − M = c − d', species },
  sy_one_term_sign: { title: 'Subtract the whole equation', lesson: 'Taking away a multiple of an equation takes away every one of its terms. Write the new line term by term, all with the same operation.', example: '(by + cz) − k(dy + ez) = (b − kd)y + (c + ke)z ✗ → (b − kd)y + (c − ke)z', species },
  sy_coordinates_swapped: { title: 'Which letter is which?', lesson: 'Each number belongs to one letter, and a point lists the letters in alphabetical order. Say what each letter stands for before you write the answer.', example: '(y, x) ✗ → (x, y)', species },
  sy_none_as_infinite: { title: 'When a false statement is left over', lesson: 'When every letter cancels, read what is left. A false statement can never be made true, so there is no solution. Only a statement that is always true gives infinitely many solutions.', example: '0 = c with c ≠ 0: always true ✗ → never true', species, card: 'sy-count' },
  sy_infinite_as_none: { title: 'When a true statement is left over', lesson: 'When every letter cancels and a true statement is left, both equations describe one line. That gives infinitely many solutions. Only a false statement gives no solution.', example: '0 = 0: never true ✗ → always true', species, card: 'sy-count' },
  sy_one_point_only: { title: 'Every root gives a point', lesson: 'A quadratic can have two roots, and each of them leads to a point where the graphs meet. Follow both to the end.', example: 'x = r or x = s: stop after r ✗ → a point for r and a point for s', species, card: 'sy-points' },
  sy_pairs_mixed: { title: 'Keep each pair together', lesson: 'Each value belongs with the one it was worked out from. Write the pair down as soon as you have both numbers.', example: 'r gives p, s gives q: (r, q), (s, p) ✗ → (r, p), (s, q)', species, card: 'sy-points' },
  sy_extra_points: { title: 'Go back to the line, not the circle', lesson: 'For one x the circle has two heights, but only one of them is on the line. Put x into the line to get the height that both graphs share.', example: 'x into the circle: ±y ✗ → x into the line: one y', species, card: 'sy-points' },
  sy_values_swapped: { title: 'Each value goes with its own letter', lesson: 'The number in front of a letter belongs to the thing that letter counts. Check what the letter stands for, then give it its own price, value or percent.', example: 'px + qy written as qx + py ✗', species, card: 'sy-words' },
  sy_percent_not_amount: { title: 'A percent is not an amount', lesson: 'The left side adds up amounts, so the right side has to be an amount too: the strength you want times the whole volume or mass.', example: 'px + qy = r ✗ → px + qy = r · (total)', species, card: 'sy-mixture' },
  sy_current_same_way: { title: 'Against the current, speeds subtract', lesson: 'A current or a wind helps in one direction and slows you down in the other. It is added one way and subtracted the other way.', example: 'against it: t(b + c) ✗ → t(b − c)', species, card: 'sy-current' },
  sy_fixed_cost_as_rate: { title: 'A fixed cost is paid once', lesson: 'The fixed cost does not depend on how many items you make. Only the cost for each item is multiplied by the number of items.', example: '(F + c)x ✗ → F + cx', species, card: 'sy-break-even' },
}
