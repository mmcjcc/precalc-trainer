import type { LessonMistake } from '@/content/parts/types'

/** Shifty's family: a curve moved, stretched or cut off in the wrong place. */
const species = 'shifty'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  pa_solve_sign: { title: 'Undo the shift when you solve for t', lesson: 'To get t alone, do the opposite of what was done to it: a number that was added is subtracted from x, and one that was subtracted is added.', example: 'x = t + a: t = x + a ✗ → t = x − a', species },
  pa_interval_of_t: { title: 'That interval belongs to t', lesson: 'The interval in the problem says where the parameter runs. Put its ends into the equation for x to find where the curve runs.', example: 'x = t + a, p ≤ t ≤ q: p ≤ x ≤ q ✗ → p + a ≤ x ≤ q + a', species, card: 'pa-restriction' },
  pa_restriction_lost: { title: 'The curve may be only a piece', lesson: 'After you eliminate t, the new equation no longer knows which values t could take. Look back at the equation for x: it may never go past certain values.', example: 'all real x ✗ → only the x-values that t reaches', species, card: 'pa-restriction' },
  pa_root_for_square: { title: 'Undo a square root by squaring', lesson: 'When x is the square root of t, square both sides to get t alone. Taking another root goes further away from t.', example: 'x = √t: t = √x ✗ → t = x²', species },
  pa_radius_unsquared: { title: 'Square the whole fraction', lesson: 'The cosine is x/a, so its square is x² over a². The number underneath is squared together with the letter.', example: '(x/a)² = x²/a ✗ → x²/a²', species, card: 'pa-trig' },
  pa_radii_swapped: { title: 'Each number stays with its own letter', lesson: 'The number in the equation for x says how far the curve reaches to the left and right. The one in the equation for y says how far it reaches up and down.', example: 'x = a cos t, y = b sin t: x²/b² + y²/a² = 1 ✗ → x²/a² + y²/b² = 1', species },
  pa_center_ignored: { title: 'Start from the center', lesson: 'The number added to the cosine moves the whole circle sideways. Go one radius to the left and one radius to the right of the center, not of zero.', example: 'x = h + r cos t: −r ≤ x ≤ r ✗ → h − r ≤ x ≤ h + r', species, card: 'pa-restriction' },
  pa_height_dropped: { title: 'The throw starts above the ground', lesson: 'At time zero the ball is already at the height it was let go from. That height stays in the equation for y the whole way.', example: 'y = (v sin θ)t − 16t² ✗ → y = h + (v sin θ)t − 16t²', species },
  pa_gravity_doubled: { title: 'Half of g goes with t²', lesson: 'Gravity adds the speed gt, but the ball only picks that speed up little by little. The distance it takes off the height is half of g times t².', example: 'y = h + (v sin θ)t − gt² ✗ → y = h + (v sin θ)t − (g/2)t²', species },
  pa_range_speed: { title: 'Only the speed across carries it across', lesson: 'Part of the speed of a throw goes into the climb. The distance along the ground is the speed across times the time in the air.', example: 'vt ✗ → (v cos θ)t', species, card: 'pa-motion' },
}
