import type { LessonMistake } from '@/content/parts/types'

/** The Mole Muddler's family. */
const species = 'mole'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  sn_per_100_kept: { title: 'The curve is for 100 g of water', lesson: 'A solubility curve or table always speaks about 100 g of water. If you have more water, more dissolves, and if you have less, less dissolves. Scale what you read.', example: 'S grams, whatever the water ✗ → S × (W ÷ 100) grams', species, card: 'sn-curve' },
  sn_left_in_solution: { title: 'Crystals are what falls out', lesson: 'At the lower temperature the water still holds what the curve allows there. The crystals are the rest: what was dissolved before, minus what can stay dissolved now.', example: 'crystals = S₂ × (W ÷ 100) ✗ → crystals = (S₁ − S₂) × (W ÷ 100)', species, card: 'sn-curve' },
  sn_saturation_backwards: { title: 'Above the curve, below the curve', lesson: 'Compare what is dissolved with the most the water can hold at that temperature. Less than the most is unsaturated: there is room left. More than the most is supersaturated.', example: 'more than the curve is unsaturated ✗ → more than the curve is supersaturated', species, card: 'sn-curve' },
  sn_gas_like_solid: { title: 'A gas is not a solid', lesson: 'Heat helps most solids into water, but it helps gases out of it. Think of a soda left in the sun: it goes flat.', example: 'warm water holds more gas ✗ → warm water holds less gas', species, card: 'sn-gas' },
  sn_henry_flipped: { title: 'More pressure, more gas', lesson: 'Solubility and pressure rise and fall together, so S over P stays the same. Before you compute, say which way the answer has to go, and check it at the end.', example: 'S₂ = S₁ × P₁/P₂ ✗ → S₂ = S₁ × P₂/P₁', species, card: 'sn-gas' },
  sn_ml_not_l: { title: 'Molarity is per liter', lesson: 'The L in mol/L is a whole liter. Milliliters become liters when you divide by 1000. Leave that out, and the answer is off by a factor of 1000.', example: 'mol ÷ mL ✗ → mol ÷ (mL ÷ 1000)', species, card: 'sn-molarity' },
  sn_grams_for_moles: { title: 'Grams are not moles', lesson: 'Molarity and molality both count moles. A mass has to go through the molar mass before it can stand on top of the fraction.', example: 'g ÷ L ✗ → (g ÷ molar mass) ÷ L', species },
  sn_molarity_inverted: { title: 'Moles on top', lesson: 'Read the unit: mol/L is moles divided by liters. Solved for the volume, it is moles divided by molarity. Check that the units cancel to the one you want.', example: 'M = L ÷ mol ✗ → M = mol ÷ L', species, card: 'sn-molarity' },
  sn_volume_left_out: { title: 'A concentration is not an amount', lesson: 'Molarity says how many moles are in one liter, and molality how many go with one kilogram of solvent. How many you need depends on how much you make.', example: 'g = M × molar mass ✗ → g = M × L × molar mass', species },
  sn_dilution_flipped: { title: 'Which way does it go?', lesson: 'Water makes a solution weaker, never stronger. The strong stock takes up the small volume, and the weak solution takes up the large one.', example: 'V₁ = V₂ × M₁/M₂ ✗ → V₁ = V₂ × M₂/M₁', species, card: 'sn-dilution' },
  sn_total_as_added: { title: 'The total is not the water', lesson: 'The second volume in a dilution is the whole solution, stock and water together. The water is only the difference between the two volumes.', example: 'water = V₂ ✗ → water = V₂ − V₁', species, card: 'sn-dilution' },
  sn_solution_for_solvent: { title: 'Solvent only', lesson: 'Molality divides by the kilograms of solvent. The solute does not belong in that mass, even though it is in the same beaker.', example: 'mol ÷ kg of solution ✗ → mol ÷ kg of solvent', species, card: 'sn-molality' },
  sn_grams_not_kg: { title: 'Molality is per kilogram', lesson: 'The unit is moles for each kilogram of solvent. Divide the grams of solvent by 1000 before they go into the formula.', example: 'mol ÷ g of solvent ✗ → mol ÷ (g ÷ 1000)', species, card: 'sn-molality' },
}
