import type { LessonMistake } from '@/content/parts/types'

/** The Unit Smuggler's family: Celsius carried into a gas law. */
const species = 'units'

/** In this order they join the species, so only ever add to the end. */
export const MISTAKES: Record<string, LessonMistake> = {
  gas_celsius_used: { title: 'A gas law needs kelvin', lesson: 'Zero on the Celsius scale is only where water freezes, so Celsius numbers cannot be compared as amounts of motion. Turn every temperature into kelvin before it goes into a gas law.', example: 'V₂ = V₁ × t₂/t₁ in °C ✗ → V₂ = V₁ × T₂/T₁ in K', species, card: 'gas-kelvin' },
  gas_kelvin_subtracted: { title: 'Which way between °C and K', lesson: 'Kelvin starts at absolute zero, far below the freezing point of water. So the kelvin number is always the bigger one: add on the way to kelvin, subtract on the way back.', example: 'K = °C − 273 ✗ → K = °C + 273', species, card: 'gas-kelvin' },
  gas_law_flipped: { title: 'Together or against each other', lesson: 'Pressure and volume trade off at a steady temperature. Every other pair rises and falls together. Decide which way the answer has to move, then set the ratio up so that it does.', example: 'P up, V₂ = V₁ × P₂/P₁ ✗ → V₂ = V₁ × P₁/P₂', species, card: 'gas-together' },
  gas_left_one_out: { title: 'Every change counts', lesson: 'When two things about a gas change, each one brings its own ratio. Leave a ratio out and you have worked as if that quantity had stayed the same.', example: 'P and T change, V₂ = V₁ × P₁/P₂ ✗ → V₂ = V₁ × P₁/P₂ × T₂/T₁', species, card: 'gas-combined' },
  gas_kelvin_given: { title: 'One last step back to °C', lesson: 'A gas law gives its temperature in kelvin. When the question asks for °C, there is one more step: subtract 273.', example: 'T₂ = T₁ × P₂/P₁ as °C ✗ → t₂ = T₂ − 273', species, card: 'gas-kelvin' },
}
