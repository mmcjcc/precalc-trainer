import type { LessonMistake } from '@/content/parts/types'

/** The Unit Smuggler's family: heat that lost its sign, its coefficient or its state. */
const species = 'units'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  he_coefficient_ignored: { title: 'The coefficient counts', lesson: 'The numbers in front of the formulas say how many moles a heat belongs to. ΔH of a reaction is shared by all the moles of its coefficient, and a heat of formation is for a single mole.', example: 'n mol of A in a A → …: n × ΔH ✗ → n ÷ a × ΔH', species },
  he_side_mixed_up: { title: 'Which side does the heat stand on?', lesson: 'Exothermic means that heat comes out, like a product. Endothermic means that heat goes in, like a reactant. The word and the side always go together.', example: 'gives heat out: heat + A → B ✗ → A → B + heat', species, card: 'he-equation' },
  he_not_reversed: { title: 'Turn the equation, turn the sign', lesson: 'If a reaction gives heat out in one direction, it takes the same heat in when it runs the other way. Whenever you turn an equation around, the sign of its ΔH turns with it.', example: 'A → B: x, B → A: x ✗ → B → A: −x', species, card: 'he-hess' },
  he_not_scaled: { title: 'More moles, more heat', lesson: 'When all the coefficients of an equation are multiplied by a number, its ΔH is multiplied by the same number. That holds for a fraction as well.', example: 'A → B: x, n A → n B: x ✗ → n A → n B: n · x', species, card: 'he-hess' },
  he_reactants_minus_products: { title: 'Products first', lesson: 'ΔH is what there is at the end minus what there was at the start. So the sum for the products comes first, and the sum for the reactants is subtracted from it.', example: 'ΔH = reactants − products ✗ → ΔH = products − reactants', species, card: 'he-formation' },
  he_products_plus_reactants: { title: 'A difference, not a sum', lesson: 'Going from reactants to products, the reactants are taken apart. That turns the sign of their heats of formation, so their sum is subtracted.', example: 'ΔH = products + reactants ✗ → ΔH = products − reactants', species, card: 'he-formation' },
  he_wrong_water: { title: 'Liquid or gas?', lesson: 'Water has a heat of formation as a liquid and another one as a gas. The difference is the heat it takes to evaporate it. The state in parentheses after the formula tells you which one to take.', example: 'H₂O(g) with the value of H₂O(l) ✗ → the value of the state in the equation', species, card: 'he-formation' },
}
