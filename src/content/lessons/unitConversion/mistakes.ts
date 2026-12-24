import type { LessonMistake } from '@/content/parts/types'

/** The Unit Smuggler's family: numbers that cross the border with the wrong unit. */
const species = 'units'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  ms_factor_inverted: { title: 'The factor is upside down', lesson: 'A conversion factor can be written both ways up. Choose the way that puts the unit you want to lose on the opposite side, so that it cancels.', example: 'x cm × (cm in a m) ✗ → x cm ÷ (cm in a m)', species, card: 'ms-factors' },
  ms_stopped_at_base: { title: 'One more step to go', lesson: 'Changing units can take several steps. Write the unit after every step, and stop only when it is the one the question asks for.', example: 'km to cm: the answer is in m ✗ → from m on to cm', species },
  ms_one_unit_only: { title: 'Every unit needs its factor', lesson: 'A rate has a unit on top and a unit on the bottom, and an amount for each day may come with weeks. Every unit that changes needs a factor of its own.', example: 'x km/h = y m/h ✗ → y m/h, then on to m/s', species },
  ms_unit_not_powered: { title: 'Areas and volumes need the factor more than once', lesson: 'A square has two sides and a cube has three edges, and every one of them changes units. So the factor for a length is squared for an area and cubed for a volume.', example: 'f cm in a m: f cm³ in a m³ ✗ → f³ cm³ in a m³', species, card: 'ms-powers' },
  ms_density_inverted: { title: 'Mass over volume', lesson: 'The unit of density shows what to do: grams for each unit of volume. Write the units into your calculation, and see whether the ones you want are left.', example: 'D = V ÷ m ✗ → D = m ÷ V', species },
  ms_total_volume: { title: 'Count only the rise', lesson: 'The final water level holds the water and the object together. The object is only what the level gained.', example: 'V = level after ✗ → V = level after − level before', species },
  ms_sides_added: { title: 'A volume is a product', lesson: 'Adding three edges gives a length. A volume counts little cubes: a row, times the rows in a layer, times the layers.', example: 'l + w + h ✗ → l × w × h', species },
  ms_kelvin_backwards: { title: 'Kelvin is always the larger number', lesson: 'Zero kelvins is the lowest temperature there is, far below zero degrees Celsius. So a reading gets larger on the way to kelvins and smaller on the way back.', example: 'K = °C − 273 ✗ → K = °C + 273', species },
  ms_fahrenheit_order: { title: 'Size first, shift last', lesson: 'Going to Fahrenheit, multiply the reading and then add the shift. Going back, undo that in the opposite order: take the shift away, then divide.', example: '1.8 × (t + 32) ✗ → 1.8 × t + 32', species },
  ms_change_shifted: { title: 'A change has no shift', lesson: 'The shift between two scales moves every reading by the same amount, so it drops out when you subtract two readings. Only the size of a degree matters for a change.', example: 'change in K = change in °C + 273 ✗ → change in K = change in °C', species },
  ms_error_over_measured: { title: 'Compare with the accepted value', lesson: 'Percent error tells how far you are off as a part of the value it should have been. So the accepted value goes on the bottom.', example: '(m − a) ÷ m ✗ → (m − a) ÷ a', species },
  ms_error_sign: { title: 'Measured minus accepted', lesson: 'The order of the subtraction gives the sign its meaning: a measurement that is too low has a negative error, and one that is too high has a positive one.', example: '(a − m) ÷ a ✗ → (m − a) ÷ a', species },
  ms_accuracy_precision: { title: 'Two different kinds of close', lesson: 'Accurate means close to the accepted value. Precise means close to each other. Trials can agree well and all be wrong, or scatter widely around the right value.', example: 'trials that agree: accurate ✗ → precise', species },
}
