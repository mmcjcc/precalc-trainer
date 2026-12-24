/** Specific heats and the solids that are dissolved, for this lesson's problems. Water, ice and steam are in chemistry/constants. */
import { CONSTANTS } from '@/content/chemistry/constants'
import type { Num } from '@/content/chemistry/measure'

export interface Stuff {
  name: string
  sort: 'metal' | 'liquid'
  /** Specific heat in J/(g·°C). */
  c: string
}

const metal = (name: string, c: string): Stuff => ({ name, sort: 'metal', c })
const liquid = (name: string, c: string): Stuff => ({ name, sort: 'liquid', c })

export const WATER = liquid('water', CONSTANTS.heatWater.text)
/** All to three figures, from one standard table at 25 °C, so no two rows disagree. Pinned by a test. */
export const STUFF: readonly Stuff[] = [
  WATER,
  liquid('ethanol', '2.44'),
  metal('magnesium', '1.02'),
  metal('aluminum', '0.897'),
  metal('iron', '0.449'),
  metal('nickel', '0.444'),
  metal('zinc', '0.388'),
  metal('copper', '0.385'),
  metal('silver', '0.235'),
  metal('tin', '0.227'),
  metal('lead', '0.129'),
  metal('gold', '0.129'),
]
export const METALS: readonly Stuff[] = STUFF.filter((s) => s.sort === 'metal')
export const stuffOf = (name: string): Stuff => STUFF.find((s) => s.name === name)!

/** Ethanol boils at 78 °C, so it is never drawn hotter than this. */
export const hottest = (s: Stuff): number => (s.name === 'ethanol' ? 70 : 99)

/** As one number of a calculation: water's is a constant of the app, with the 4.184 of other books beside it. */
export const heatOf = (s: Stuff): Num => (s === WATER ? CONSTANTS.heatWater : s.c)
export const heatLine = (s: Stuff): string => (s === WATER ? CONSTANTS.heatWater.line : `Specific heat of ${s.name} = ${s.c} J/(g·°C)`)

export interface Solid {
  formula: string
  /** ΔH of dissolving in kJ/mol: positive when dissolving takes heat out of the water. */
  heat: number
  /** Grams per gram of water that are drawn at most, safely below what cold water can hold. */
  most: number
}
export const SOLIDS: readonly Solid[] = [
  { formula: 'NH4NO3', heat: 25.7, most: 0.4 },
  { formula: 'KCl', heat: 17.2, most: 0.28 },
  { formula: 'KNO3', heat: 34.9, most: 0.19 },
  { formula: 'NaNO3', heat: 20.5, most: 0.45 },
  { formula: 'NH4Cl', heat: 14.8, most: 0.27 },
  { formula: 'CaCl2', heat: -82, most: 0.3 },
  { formula: 'NaOH', heat: -44.5, most: 0.2 },
  { formula: 'KOH', heat: -57.6, most: 0.25 },
]
export const solidOf = (formula: string): Solid => SOLIDS.find((s) => s.formula === formula)!
