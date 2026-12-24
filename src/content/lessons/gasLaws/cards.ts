import type { RuleCard } from '@/content/types'

/** In letters: a number on a card could be some problem's answer. Only 273, the rule itself, is printed. */
export const CARDS: RuleCard[] = [
  { id: 'gas-kelvin', title: 'Kelvin first', body: 'A gas law compares how much the particles are moving, and only the kelvin scale starts where all that motion is as low as it can go. So every temperature goes into kelvin before anything else happens: add 273 to the Celsius number. If the question asks for °C, take the 273 off again at the very end.', example: 'K = °C + 273' },
  { id: 'gas-together', title: 'Together, or against each other?', body: 'Pressure and volume pull against each other at a steady temperature: less room, more pressure. The other pairs rise and fall together: volume with temperature, pressure with temperature, volume with the amount of gas. Before you compute, say which way the answer has to move, and check it at the end.', example: 'P₁V₁ = P₂V₂, but V₁/T₁ = V₂/T₂, P₁/T₁ = P₂/T₂ and V₁/n₁ = V₂/n₂' },
  { id: 'gas-combined', title: 'One law holds them all', body: 'For a sealed sample of gas, pressure times volume over temperature stays the same whatever happens to it. Cover up whatever did not change, and the smaller laws appear. Both pressures need the same unit, both volumes need the same unit, and both temperatures are in kelvin.', example: 'P₁V₁/T₁ = P₂V₂/T₂' },
  { id: 'gas-keys', title: 'Key it in once', body: 'Type the whole fraction in one line, with the top in parentheses and the bottom in parentheses. Without the second pair, the calculator divides by the first number of the bottom and multiplies by the next one.', example: '(P₁ × V₁ × T₂) ÷ (T₁ × P₂), then ENTER' },
]
