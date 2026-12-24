import type { RuleCard } from '@/content/types'

/** In letters: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  { id: 'he-equation', title: 'ΔH belongs to the equation as written', body: 'ΔH is the heat for exactly the moles that the coefficients show. A negative ΔH means the reaction gives heat out (exothermic), so heat could be written among the products. A positive ΔH means it takes heat in (endothermic), so heat could be written among the reactants. For another amount, find its moles, divide by its coefficient, and multiply by ΔH.', example: 'a A + b B → c C with ΔH: heat for n mol of A = n ÷ a × ΔH' },
  { id: 'he-hess', title: 'Hess’s law', body: 'Equations can be added, and their heats add up in the same way. When you turn an equation around, turn the sign of its ΔH. When you multiply an equation by a number, multiply its ΔH by the same number, a fraction included. Whatever is not in the target has to cancel. Then add the heats.', example: 'A → B has ΔH = x, so B → A has −x, and n A → n B has n · x' },
  { id: 'he-formation', title: 'From heats of formation', body: 'Add up the heats of formation of the products and of the reactants, each one times its coefficient. Then subtract: products minus reactants. An element in its usual form counts zero. Look at the state too: water has one value as a liquid and another as a gas.', example: 'ΔH = Σ n · ΔHf°(products) − Σ n · ΔHf°(reactants)' },
]
