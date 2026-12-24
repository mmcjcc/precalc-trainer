import type { RuleCard } from '@/content/types'

/** Letters only: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  { id: 'pf-form', title: 'The form of a decomposition', body: 'Factor the denominator completely. A linear factor that appears once gets one fraction with a constant on top. A repeated linear factor gets one fraction for each of its powers. A quadratic factor that cannot be factored gets a numerator with an x-term and a constant.', example: 'x − r: A/(x − r); (x − r)²: A/(x − r) + B/(x − r)²; x² + c: (Bx + C)/(x² + c)' },
  { id: 'pf-constants', title: 'Finding the constants', body: 'Multiply both sides by the whole denominator, so that no fraction is left. Then choose an x that makes a factor zero: most of the letters disappear. If letters are still missing, compare the coefficients of the same power of x on both sides.', example: 'N(x) = A(x − s) + B(x − r): x = r gives N(r) = A(r − s)' },
]
