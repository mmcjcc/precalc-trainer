import type { RuleCard } from '@/content/types'

/** The examples use 0.77 mol/L and pH 7.7, which no problem of the lesson asks for. */
export const CARDS: RuleCard[] = [
  { id: 'ph-define', title: 'What pH and pOH are', body: 'pH = −log [H⁺] and pOH = −log [OH⁻], with the log of base ten. The square brackets mean mol/L. To go back, raise ten to the minus pH or to the minus pOH. On a calculator, LOG and its second function do the two jobs. For the minus signs use the (−) key, not the subtraction key.', example: '[H⁺] = 0.77 mol/L: pH = −log 0.77 ≈ 0.11. And back: at pH 7.7, [H⁺] is ten to the −7.7, in mol/L' },
  { id: 'ph-water', title: 'The two ions keep each other in balance', body: 'In water at 25 °C, [H⁺] × [OH⁻] = Kw, whatever is dissolved in it. When one of the two goes up, the other goes down. The same rule for the logs is pH + pOH = 14.00.', example: 'pH 7.7: pOH = 14.00 − 7.7 = 6.3' },
  { id: 'ph-base', title: 'From a strong acid or base to the pH', body: 'Something strong splits completely. An acid of this lesson supplies one H⁺ with each molecule. A hydroxide supplies as many OH⁻ as its formula shows, so multiply the molarity by that number. From [H⁺] you get the pH at once. From [OH⁻] you get the pOH first, and then the pH.', example: 'M(OH)₂ with a molarity of c: [OH⁻] = 2c, then pOH, then pH' },
  { id: 'ph-scale', title: 'One step is a factor of ten', body: 'When the pH goes down by one, [H⁺] becomes ten times as large. So d steps are ten to the d. Low pH means acidic, high pH means basic, and pure water sits between them at 25 °C.', example: 'from pH 7.7 down to pH 6.7, [H⁺] becomes ten times as large' },
]
