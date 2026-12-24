import type { RuleCard } from '@/content/types'

/** Rules in words and letters. The example reaction, hydrogen with bromine, is never drawn. */
export const CARDS: RuleCard[] = [
  { id: 'eq-expression', title: 'The expression for K', body: 'Products go on top and reactants on the bottom. Each concentration is raised to its coefficient in the equation, and they are multiplied together. Pure solids and pure liquids stay out: their concentration cannot change.', example: 'H₂(g) + Br₂(g) ⇌ 2HBr(g): K = [HBr]²/([H₂][Br₂])' },
  { id: 'eq-size', title: 'What the size of K says', body: 'K far above one: at equilibrium there are mostly products. K far below one: mostly reactants. K says nothing about how fast the reaction gets there.' },
  { id: 'eq-table', title: 'Start, change, equilibrium', body: 'The changes follow the coefficients. The amounts at the start do not. Fill in the row for the change first, beginning with the substance you know most about, and then work down each column. Only the last row belongs in K.', example: 'aA ⇌ bB: change of A = change of B × a/b' },
  { id: 'eq-quotient', title: 'Q tells you the direction', body: 'Q has the same form as K, with the amounts that are there now. When Q is below K, the reaction runs to the right and makes more products. When Q is above K, it runs to the left and makes more reactants. It stops when Q has reached K.' },
  { id: 'eq-shift', title: 'A disturbed equilibrium', body: 'The mixture undoes a part of what you did. It uses up some of a gas you added, and it makes some more of a gas you took out. In less room it moves toward the side with fewer gas particles, in more room toward the side with more. More of a pure solid gives it nothing to undo, and a catalyst helps both directions alike.' },
  { id: 'eq-heat', title: 'Heat as a part of the equation', body: 'When ΔH is positive, the reaction takes heat in: write heat with the reactants. When ΔH is negative, it gives heat off: write heat with the products. Then treat heat like any other substance. Warming adds some, cooling takes some away.' },
  { id: 'eq-k-temperature', title: 'What changes K', body: 'Only a change of temperature changes K. Amounts, volume and catalysts leave it as it is. If the change of temperature favors the products, K grows. If it favors the reactants, K shrinks.' },
]
