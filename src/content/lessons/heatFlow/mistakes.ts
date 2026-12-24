import type { LessonMistake } from '@/content/parts/types'

/** The Unit Smuggler's family: heat with its sign or its unit lost on the way. */
const species = 'units'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  th_sign_flipped: { title: 'Which way does the heat go?', lesson: 'The sign of q or ΔH tells the direction, seen from the sample or the reaction. Heat going in is positive, heat coming out is negative, and the surroundings have the opposite sign.', example: 'heat in: −q ✗ → +q. Heat out: +q ✗ → −q', species },
  th_temperature_for_change: { title: 'ΔT is a change', lesson: 'A temperature is where the sample is. ΔT is how far it moved: the final temperature minus the starting one. Only that difference belongs in the formula.', example: 'q = m · c · T₂ ✗ → q = m · c · (T₂ − T₁)', species },
  th_change_as_final: { title: 'From the change to the final temperature', lesson: 'Dividing q by m and c gives the temperature change. The sample did not start at zero, so the change still has to be put together with the starting temperature.', example: 'T₂ = ΔT ✗ → T₂ = T₁ + ΔT', species, card: 'th-mct' },
  th_joules_for_kj: { title: 'Joules or kilojoules?', lesson: 'The specific heat is written in joules, so m · c · ΔT comes out in joules. Tables and questions often use kilojoules. Divide joules by 1000 before you report or add them.', example: 'q in J written as kJ ✗ → q in J ÷ 1000 = q in kJ', species },
  th_heat_inverted: { title: 'Solve for the letter, then divide', lesson: 'When you solve q = m · c · ΔT for one letter, q goes on top and the other two go below. The unit is a good check: J/(g·°C) has the joules on top.', example: 'c = m · ΔT ÷ q ✗ → c = q ÷ (m · ΔT)', species, card: 'th-mct' },
  th_same_change: { title: 'Each part has its own ΔT', lesson: 'Metal and water end at the same temperature, but they start at different ones. So their temperature changes are different too, and each one goes with its own mass and its own specific heat.', example: 'ΔT of the metal = ΔT of the water ✗ → each: final − its own start', species, card: 'th-cup' },
  th_solute_mass_left_out: { title: 'The solid is in there too', lesson: 'Once the solid has dissolved, it warms or cools along with the water. The mass in the formula is the mass of the whole solution.', example: 'm = m_water ✗ → m = m_water + m_solid', species, card: 'th-dissolve' },
  th_per_gram: { title: 'Per mole means per mole', lesson: 'A heat in kJ/mol belongs to one mole. Turn the grams into moles with the molar mass first. Then divide by the moles to get kJ/mol, or multiply by them to get kJ.', example: 'ΔH = q ÷ grams ✗ → ΔH = q ÷ moles', species },
  th_fusion_vapor_swapped: { title: 'Fusion or vaporization?', lesson: 'Heat of fusion belongs to melting and freezing, at 0 °C for water. Heat of vaporization belongs to boiling and condensing, at 100 °C. The second is much larger, because the particles have to come apart completely.', example: 'melting: n × heat of vaporization ✗ → n × heat of fusion', species, card: 'th-curve' },
  th_phase_step_left_out: { title: 'Count every step of the path', lesson: 'Each slope and each flat stretch between start and end needs its own heat. The total is all of them added, in the same unit.', example: 'q = q₁ ✗ → q = q₁ + q₂ + …', species, card: 'th-curve' },
  th_wrong_phase_heat: { title: 'Ice, water and steam are three materials', lesson: 'Each state has a specific heat of its own. Ice and steam need only about half as much heat as liquid water for the same warming.', example: 'q = m · c_water · ΔT for ice ✗ → q = m · c_ice · ΔT', species, card: 'th-curve' },
}
