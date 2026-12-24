import type { RuleCard } from '@/content/types'

/** Letters and words only: a number on a card could be some problem's answer. */
export const EQUATION_CARDS: RuleCard[] = [
  { id: 'tm-multiple', title: 'Equations in kx', body: 'Isolate the trig function first, and treat kx as one angle. While x covers one turn, kx covers k turns. So list the angles in all k turns: find the ones in the first turn, then keep adding a full turn. Only at the end divide each of them by k.', example: 'sin kx = c: kx = θ, θ + one turn, … then x = kx/k' },
  { id: 'tm-half', title: 'Equations in half of x', body: 'Isolate the trig function first, and treat half of x as one angle. While x covers one turn, half of x covers only half a turn. So keep only the angles in that first half turn. At the end, double each of them to get x.', example: 'half of x = θ: x is twice θ' },
  { id: 'tm-identity', title: 'One function of one angle', body: 'If an equation mixes two functions, use an identity until only one function of one angle is left. Move everything to one side, then factor as you would factor a quadratic in one letter.\n• sin²x + cos²x = one\n• one + tan²x = sec²x', example: 'cos²x next to sin x: write cos²x as one − sin²x' },
  { id: 'tm-double', title: 'Open the double angle first', body: 'An equation cannot be factored while it mixes the angle x with twice that angle. Open the double angle first. Cosine of the double angle has three forms: choose the one that uses only the other function in the equation.\n• sine of twice x = twice sin x cos x\n• cosine of twice x = cos²x − sin²x = one − twice sin²x = twice cos²x − one', example: 'next to sin x, use the form that has only sin²x' },
  { id: 'tm-never-divide', title: 'Never divide a factor away', body: 'A common factor is a source of solutions: every angle that makes it zero solves the equation. Factor it out and set it equal to zero. If you divide by it, those angles are gone.', example: 'sin x · cos x = c · cos x: factor out cos x, do not divide by it' },
]

export const FORMULA_CARDS: RuleCard[] = [
  { id: 'tm-given', title: 'A + B from two given ratios', body: 'Draw a right triangle for each angle and find its missing side. Give each missing ratio the sign it has in that angle’s quadrant. Then use the formula.\n• sin(A ± B) = sin A cos B ± cos A sin B, with the same sign\n• cos(A ± B) = cos A cos B ∓ sin A sin B, with the opposite sign', example: 'Quadrant II: sine is positive, cosine and tangent are negative' },
  { id: 'tm-tan-sum', title: 'Tangent of A + B and A − B', body: 'The two tangents are added on top, and one minus their product goes below. For a difference both signs change: subtract on top, and add the product below.', example: 'tan(A + B) = (tan A + tan B)/(one − tan A tan B)' },
]
