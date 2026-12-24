import type { RuleCard } from '@/content/types'

/**
 * Letters only: a number on a card could be some problem's answer. In `po.graph` the cards can be opened before the curve
 * is named, so every text there names several curves or none.
 */
export const CARDS: RuleCard[] = [
  { id: 'po-point', title: 'From polar to rectangular', body: 'The cosine goes with x and the sine with y, and r multiplies both. Use r with its own sign.', example: 'x = r cos θ, y = r sin θ' },
  { id: 'po-back', title: 'From rectangular to polar', body: 'The distance r is the hypotenuse of a right triangle whose legs are x and y. The tangent of the angle is y over x, but the inverse tangent knows only directions to the right. Plot the point and choose the angle in its quadrant.', example: 'r = √(x² + y²), tan θ = y/x' },
  { id: 'po-negative', title: 'A negative r goes backwards', body: 'Face in the direction of the angle. A positive r walks forward from the pole, a negative r walks backwards. So the same point has another name with the opposite r and an angle half a turn away.', example: '(−r, θ) is the same point as (r, θ + π)' },
  { id: 'po-equation', title: 'Trading r and θ for x and y', body: 'Look for r², r cos θ and r sin θ, and trade each of them as a whole. If a number stands in front of a cosine or a sine and there is no r beside it, multiply both sides by r first.', example: 'r² = x² + y², r cos θ = x, r sin θ = y' },
  { id: 'po-line', title: 'Lines in polar form', body: 'Put r cos θ in place of x and r sin θ in place of y. Every term on the left then has an r. Take it out, and divide by everything that stands beside it. On the way back, sec θ is one over cos θ and csc θ is one over sin θ: multiply both sides by that cosine or sine, and it stands beside r again.', example: 'ax + by = c becomes r(a cos θ + b sin θ) = c' },
  { id: 'po-circle', title: 'Circles through the pole', body: 'A number times the cosine or the sine of θ draws a circle through the pole. The size of that number is the diameter, so the radius is half of it. The center lies on the horizontal axis for a cosine and on the vertical axis for a sine.', example: 'r = a cos θ and r = a sin θ both have the diameter |a|' },
  { id: 'po-names', title: 'Which curve is it?', body: 'One term with a plain θ is a circle. One term with a multiple of θ is a rose. Two terms make a limaçon, and there the sizes of the two numbers decide: equal gives a cardioid, a smaller first number gives an inner loop.', example: 'r = a cos θ, r = a cos nθ, r = a + b cos θ' },
  { id: 'po-limacon', title: 'A number plus a cosine or a sine', body: 'The cosine and the sine run from −1 to 1. So r runs between a − |b| and a + |b|, and the sizes of the two numbers tell you how near to the pole and how far from it the curve gets.', example: 'r = a ± b cos θ or r = a ± b sin θ' },
  { id: 'po-rose', title: 'Counting petals', body: 'The number n beside θ decides. When n is odd, the second half of the turn draws the first petals over again, so there are n of them. When n is even, it draws new ones, so there are twice as many.', example: 'r = a cos nθ or r = a sin nθ: n petals for odd n, 2n for even n' },
  { id: 'po-symmetry', title: 'Which axis is the mirror?', body: 'The cosine is the same for an angle and its opposite, which lie above and below the horizontal axis. The sine is the same for two angles that lie left and right of the vertical axis.', example: 'cos(−θ) = cos θ, sin(π − θ) = sin θ' },
]
