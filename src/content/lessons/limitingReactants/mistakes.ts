import type { LessonMistake } from '@/content/parts/types'

/** The Arrow Juggler's family, after the slips of the stoichiometry lesson. */
const species = 'reactions'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  lr_limit_by_grams: { title: 'Fewer grams does not mean limiting', lesson: 'A gram of a light substance holds many more particles than a gram of a heavy one. Turn both amounts into moles, and then use the coefficients to see which one runs out.', example: 'g A < g B, so A runs out ✗ → compare what A and B could make', species, card: 'lr-limit' },
  lr_limit_by_moles: { title: 'Fewer moles does not mean limiting', lesson: 'The equation may use several moles of one reactant for each mole of the other. Divide each amount by its coefficient, or ask what each could make, before you compare.', example: 'mol A < mol B, so A runs out ✗ → compare mol A ÷ a with mol B ÷ b', species, card: 'lr-limit' },
  lr_limit_larger: { title: 'The smaller amount of product decides', lesson: 'The reaction stops as soon as one reactant is gone. So the reactant that could make LESS product is the limiting one, and some of the other is left over.', example: 'A could make more than B, so A is limiting ✗ → B is limiting', species, card: 'lr-limit' },
  lr_excess_used: { title: 'The leftover reactant does not set the yield', lesson: 'Part of that reactant never reacts, because its partner is gone. Work out the product from the limiting reactant.', example: 'B is left over: product from all of B ✗ → product from A', species, card: 'lr-limit' },
  lr_yields_added: { title: 'One product, not two batches', lesson: 'Both reactants go into the same product. What each could make is a limit, not a share, so the smaller limit is the answer and nothing is added.', example: 'from A plus from B ✗ → the smaller of the two', species, card: 'lr-limit' },
  lr_used_not_left: { title: 'Used up is not left over', lesson: 'The mole ratio gives how much of the reactant took part. Take that away from what there was at the start.', example: 'left = used ✗ → left = start − used', species, card: 'lr-left' },
  lr_subtract_limiting: { title: 'Subtract the same substance', lesson: 'What is left of a reactant is what there was of it, minus what was used of it. The amount of another substance has no place in that subtraction.', example: 'start of B − start of A ✗ → start of B − used of B', species, card: 'lr-left' },
  lr_yield_inverted: { title: 'Percent yield, right way up', lesson: 'The theoretical yield is the whole, so it goes below. What was collected goes on top. A percent yield above 100% is a sign that the two have traded places.', example: 'theoretical ÷ actual ✗ → actual ÷ theoretical', species, card: 'lr-yield' },
  lr_yield_of_reactant: { title: 'Compare product with product', lesson: 'A percent yield is about one substance: the mass that was collected and the mass that could have formed. The mass of a reactant is a different substance.', example: 'g product ÷ g reactant ✗ → g product ÷ theoretical g product', species, card: 'lr-yield' },
  lr_theory_not_actual: { title: 'What could form is not what you collect', lesson: 'The theoretical yield is the most that could form. What is collected is only a percent of it, so there is one more step after the theoretical yield.', example: 'actual = theoretical ✗ → actual = theoretical × percent ÷ 100', species, card: 'lr-yield' },
}
