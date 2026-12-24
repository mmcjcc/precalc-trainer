/** Words and parts that the three problem types of this lesson share. */
import type { ChemSpecies } from '@/content/chemistry/equations'
import { formulaDisplay } from '@/engine'
import { roundedSlip, rounded } from '@/content/parts/build'
import { pretty } from '@/content/parts/format'
import type { ErrorPatternId } from '@/shared/types'
import type { PartTrap } from '@/content/parts/types'
import { kJ } from './equations'

/** Sums of tabulated heats are asked to the tenth, like the numbers they are made of. The example is a reserved number. */
export const TENTH_HINT = 'Type the number with its sign, to the tenth, like −43.7. A positive number needs no sign.'

/** Tenths of a kilojoule as she reads them: "−566.0". */
export const say = (t: number): string => pretty(kJ(t))
/** The same inside a calculation, with its unit: "(−566.0 kJ)", "180.6 kJ". */
export const inside = (t: number, unit = ''): string => {
  const shown = `${say(t)}${unit && ` ${unit}`}`
  return t < 0 ? `(${shown})` : shown
}

/** The answer of a part asked to the tenth, from whole tenths: a sum in which nothing is ever rounded. */
export const tenthsAnswer = (t: number) => ({ ...rounded(t / 10, { places: 1 }), exactSum: true })
export const tenthsSlip = (id: ErrorPatternId, t: number, witness: string): PartTrap => ({ id, ...roundedSlip(t / 10, { places: 1 }), witness })

/** "H₂O(l)" */
export const withState = (s: Pick<ChemSpecies, 'formula' | 'state'>): string => `${formulaDisplay(s.formula)}(${s.state})`
/** "2H₂O(l)", and no 1 in front. */
export const withCoefficient = (s: ChemSpecies): string => `${s.coefficient === 1 ? '' : s.coefficient}${withState(s)}`
