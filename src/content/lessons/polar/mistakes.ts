import type { LessonMistake } from '@/content/parts/types'

/** The Spinner's family: angles, directions and the wrong way around the circle. */
const species = 'spin'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  po_negative_r_ignored: { title: 'A negative r walks backwards', lesson: 'The angle tells you which way to face. With a negative r you walk backwards from the pole, so the point lies on the opposite side.', example: 'r < 0: x = |r| cos θ ✗ → x = r cos θ', species, card: 'po-negative' },
  po_other_name_same_angle: { title: 'New sign, new angle', lesson: 'Changing the sign of r alone moves the point straight across the pole. To stay at the same point, turn the angle by half a turn as well.', example: '(r, θ) = (−r, θ) ✗ → (r, θ) = (−r, θ + π)', species, card: 'po-negative' },
  po_xy_swapped: { title: 'Cosine with x, sine with y', lesson: 'Across is x, and across goes with the cosine. Up is y, and up goes with the sine. It is the same rule as for points.', example: 'r cos θ = y ✗ → r cos θ = x', species },
  po_cos_as_x: { title: 'cos θ alone is not x', lesson: 'The cosine becomes x only together with r. When r is not beside it yet, multiply both sides of the equation by r.', example: 'cos θ = x ✗ → r cos θ = x', species, card: 'po-equation' },
  po_line_multiplied: { title: 'Divide to get r alone', lesson: 'The function stands beside r as a factor. Undo a multiplication with a division, so the function ends up underneath.', example: 'r cos θ = c: r = c cos θ ✗ → r = c/cos θ', species },
  po_axis_swapped: { title: 'Cosine lies along, sine stands up', lesson: 'The cosine is largest straight to the right, on the horizontal axis. The sine is largest straight up, on the vertical axis. The curve lies along the axis of its function.', example: 'cos θ: vertical axis ✗ → horizontal axis', species, card: 'po-symmetry' },
  po_loop_missed: { title: 'A small first number makes a loop', lesson: 'When the number in front of the function is the larger one, r turns negative for some angles. There the curve runs backwards through the pole and draws a loop inside itself.', example: 'a < |b|: no loop ✗ → an inner loop', species },
  po_max_first_number: { title: 'Add what the function can add', lesson: 'The first number is only the middle. The function still adds its whole size on one side of the pole, so the curve reaches as far as both numbers together.', example: 'largest |r| = a ✗ → a + |b|', species, card: 'po-limacon' },
  po_petals_not_doubled: { title: 'Even numbers give twice the petals', lesson: 'When the number beside θ is even, the petals with a negative r fall between the others. So there are twice as many petals as the number says.', example: 'n even: n petals ✗ → 2n petals', species, card: 'po-rose' },
  po_petals_doubled: { title: 'Odd numbers give each petal twice', lesson: 'When the number beside θ is odd, the petals with a negative r land exactly on the ones that are already drawn. So the number itself is the count.', example: 'n odd: 2n petals ✗ → n petals', species, card: 'po-rose' },
}
