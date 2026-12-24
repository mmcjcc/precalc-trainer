import type { LessonMistake } from '@/content/parts/types'

/** The Arrow Juggler's family: what goes wrong between the two sides of an equation. */
const species = 'reactions'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  sto_ratio_flipped: { title: 'The mole ratio, right way up', lesson: 'The coefficient of the substance you want goes on top, and the coefficient of the one you have goes below. Then the moles you have cancel, and the moles you want are left.', example: 'A → B: mol A × a/b ✗ → mol A × b/a', species, card: 'sto-way-up' },
  sto_ratio_left_out: { title: 'Substances rarely trade one for one', lesson: 'Moles of one substance turn into moles of another only through the coefficients. Skip them, and every pair is treated as equal.', example: 'mol B = mol A ✗ → mol B = mol A × b/a', species, card: 'sto-recipe' },
  sto_grams_in_ratio: { title: 'Only moles cross the arrow', lesson: 'Coefficients count particles, not grams. Turn the grams into moles before you use them, and turn the moles back into grams afterwards.', example: 'g A × b/a ✗ → g A ÷ M_A × b/a × M_B', species, card: 'sto-road' },
  sto_coefficient_in_mass: { title: 'A coefficient is used once', lesson: 'The molar mass is the mass of one mole of the formula, whatever number stands in front of it. The coefficient has done its work in the mole ratio.', example: '× b/a × (b · M_B) ✗ → × b/a × M_B', species, card: 'sto-road' },
  sto_gas_weighed: { title: 'Liters do not go by the molar mass', lesson: 'The molar mass turns grams into moles and back. A gas that is measured in liters at STP has not been weighed, so the molar volume does that job for it.', example: 'mol A = V_A ÷ M_A ✗ → mol A = V_A ÷ 22.4 L/mol', species, card: 'sto-gas' },
}
