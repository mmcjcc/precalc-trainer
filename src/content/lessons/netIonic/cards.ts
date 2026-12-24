import type { RuleCard } from '@/content/types'
import { RULES } from './solubility'

/** The examples use strontium and lithium salts, which no problem draws. */
export const CARDS: RuleCard[] = [
  { id: 'ni-rules', title: 'Solubility rules', body: `Go from the top. The first rule that fits decides. ${RULES.map((r) => `• ${r.text}`).join(' ')}`, example: 'Sr(NO₃)₂ dissolves (nitrate), SrSO₄ stays solid (Sr²⁺ is on the list of exceptions)' },
  { id: 'ni-three', title: 'Three equations for one reaction', body: 'First write the equation with whole formulas. Then write everything that is dissolved and comes apart as separate ions. A solid, a liquid and a gas always stay whole. Last, strike out what is the same on both sides: those are the spectator ions. What is left is the net ionic equation. Two ions that make water are treated the same way, because water is a liquid.', example: 'Sr²⁺ + SO₄²⁻ → SrSO₄(s), while Li⁺ and NO₃⁻ only watch' },
  { id: 'ni-charge', title: 'Balance the charge too', body: 'In a net ionic equation the atoms have to match, and so does the total charge on each side. A compound has no charge left over, so take just enough of each ion for plus and minus to cancel. Use the lowest whole numbers. The small numbers in the formula of the product tell you the same thing.', example: 'Sr²⁺ + 2F⁻ → SrF₂(s)' },
  { id: 'ni-ml', title: 'From milliliters to moles and on', body: 'Molarity times milliliters, divided by 1000, gives the moles you start with. The coefficients of the balanced equation turn them into moles of the other substance. From there, multiply by the molar mass for grams, or divide by the molarity for liters. If the molarity is what you want, divide the moles by the liters.', example: 'mol = M × mL ÷ 1000, then × (want ÷ have), then on' },
]
