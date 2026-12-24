import type { RuleCard } from '@/content/types'

/** Letters only: a number on a card could be some problem's answer. The 16 of gravity is part of the rule. */
export const CARDS: RuleCard[] = [
  { id: 'pa-eliminate', title: 'Eliminating the parameter', body: 'Solve the simpler equation for t, then put what you get in place of t in the other one. To undo a square root, square both sides.', example: 'x = t + a gives t = x − a, so y = f(t) becomes y = f(x − a)' },
  { id: 'pa-trig', title: 'When x and y come from cos t and sin t', body: 'Solve one equation for cos t and the other for sin t. Then square both and add, because the squares of the cosine and the sine of the same t always add up to one.', example: 'cos² t + sin² t = 1' },
  { id: 'pa-restriction', title: 'The curve covers only what t reaches', body: 'An equation in x and y can describe more than the curve you started with. Go back to the equation for x and ask which values it gives while t runs through everything it is allowed to be.', example: 'x = t + a with t from p to q covers p + a ≤ x ≤ q + a' },
  { id: 'pa-motion', title: 'Across and up, one at a time', body: 'A throw has a speed across and an upward speed. The speed across is v cos θ and never changes. The upward speed starts at v sin θ, and gravity takes 16t² feet off the height in t seconds.', example: 'x = (v cos θ)t and y = h + (v sin θ)t − 16t²' },
  { id: 'pa-landing', title: 'When it lands', body: 'The ball is down when its height y is zero. That is a quadratic equation in t. Use the quadratic formula and keep the positive time.', example: 'h + (v sin θ)t − 16t² = 0' },
]
