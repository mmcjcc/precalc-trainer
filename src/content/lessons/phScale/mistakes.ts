import type { LessonMistake } from '@/content/parts/types'

/** The Mole Muddler's family: the number is there, but it counts something else. */
const species = 'mole'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  ph_ln_for_log: { title: 'LOG, not LN', lesson: 'pH and pOH are made with the log of base ten, because one step of the scale is a factor of ten. The LN key uses the base e, and so does the key that undoes it.', example: 'pH = −ln [H⁺] ✗ → pH = −log [H⁺]', species, card: 'ph-define' },
  ph_sign_dropped: { title: 'Keep the minus sign', lesson: 'The minus sign is part of the rule in both directions. If it is lost on the way to a pH or pOH, the number comes out negative or on the far side of the scale. If it is lost on the way back, the concentration comes out huge.', example: '[H⁺] = ten to the pH ✗ → ten to the minus pH', species, card: 'ph-define' },
  ph_h_oh_swapped: { title: 'Which of the two ions?', lesson: 'The pH belongs to H⁺, and the pOH belongs to OH⁻. When one goes up, the other goes down. Before you write an answer, say which ion it is about.', example: 'pOH = −log [H⁺] ✗ → pOH = −log [OH⁻]', species, card: 'ph-water' },
  ph_times_kw: { title: 'The product is Kw', lesson: 'The two concentrations multiplied together make Kw. So to get one of them, divide Kw by the other.', example: '[OH⁻] = Kw × [H⁺] ✗ → Kw ÷ [H⁺]', species, card: 'ph-water' },
  ph_poh_as_ph: { title: 'A base needs one more step', lesson: 'From [OH⁻] the log gives you the pOH. The pH is what is missing to the sum of the two.', example: 'pH = −log [OH⁻] ✗ → that is the pOH, so subtract it from the sum', species, card: 'ph-base' },
  ph_one_hydroxide: { title: 'Count the OH⁻ in the formula', lesson: 'The hydroxide of a group two metal brings two OH⁻ with every unit. So there are twice as many moles of OH⁻ in the water as there were moles of the base.', example: 'M(OH)₂: [OH⁻] = molarity ✗ → twice the molarity', species, card: 'ph-base' },
  ph_linear_scale: { title: 'A step is a factor, not one more', lesson: 'The pH counts powers of ten. So a difference in pH is an exponent, and you have to turn it back into a power of ten before you can say how many times as large something is.', example: 'd steps apart, so d times as large ✗ → ten to the d times as large', species, card: 'ph-scale' },
  ph_factor_ten_each: { title: 'Multiply again at every step', lesson: 'One step is a factor of ten, and the next step is another factor of ten on top of it. Repeated multiplying makes a power, so the numbers grow much faster than by adding.', example: 'd steps: ten times d ✗ → ten to the d', species, card: 'ph-scale' },
  ph_scale_backwards: { title: 'The scale runs backwards', lesson: 'Because of the minus sign, the pH goes down when there is more H⁺. Low numbers are acidic, and high numbers are basic.', example: 'higher pH, so more acidic ✗ → higher pH, so more basic', species, card: 'ph-scale' },
  ph_exponent_only: { title: 'The number in front counts too', lesson: 'The power of ten gives you only the neighborhood. The number in front of it moves the pH down by a part of a step, and the digits behind the decimal point of a pH turn back into that number.', example: 'the pH is just the exponent ✗ → it lies a bit below it', species, card: 'ph-define' },
}
