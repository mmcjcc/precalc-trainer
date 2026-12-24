import type { RuleCard } from '@/content/types'

/** In letters: a number on a card could be some problem's answer. The equation is a A + b B → p P. */
export const CARDS: RuleCard[] = [
  { id: 'lr-road', title: 'Only moles cross the arrow', body: 'Turn grams into moles with the molar mass. Go across with the mole ratio: the coefficient of the substance you want on top, the coefficient of the one you have below. Turn moles back into grams with the molar mass of the new substance.', example: 'g P = g A ÷ M_A × p/a × M_P' },
  { id: 'lr-limit', title: 'Finding the limit', body: 'Ask how much product each reactant could make alone, with plenty of the other. The smaller answer is what forms, and the reactant it comes from is the limiting one. Comparing the grams, or the moles without the coefficients, does not decide it.', example: 'compare mol A × p/a with mol B × p/b' },
  { id: 'lr-left', title: 'What is left over', body: 'The limiting reactant is used up completely. The mole ratio tells how much of the other reactant went with it. Take that away from what there was at the start.', example: 'left of B = start of B − used of B' },
  { id: 'lr-yield', title: 'Percent yield', body: 'The theoretical yield is worked out from the limiting reactant. The actual yield is weighed. Some product usually gets lost on the way, sticks to the glass or never forms, so the actual yield is the smaller one. More than 100% means that the division is upside down or that the product is not pure.', example: 'percent yield = actual ÷ theoretical × 100' },
  { id: 'lr-keys', title: 'Key it in once', body: 'Type the whole chain in one line and round only at the end. If you work in steps instead, use the last answer again rather than typing a rounded number: press 2nd and then (−) on a TI-84, or ctrl and then (−) on a TI-Nspire.', example: 'm_A ÷ M_A × p ÷ a × M_P, then ENTER' },
]
