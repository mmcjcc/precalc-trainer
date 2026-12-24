/** Chemistry chapter 14, second part: PV = nRT and what grows out of it, mixtures, and how fast gases spread. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { DALTON } from './dalton'
import { GRAHAM } from './graham'
import { IDEAL } from './ideal'
import { MISTAKES } from './mistakes'
import { MOLAR_MASS_OF_GAS } from './molarMass'
import { STOICH } from './stoich'

export const IDEAL_GAS: LessonDef = {
  id: 'idealGas',
  subject: 'Chemistry',
  title: 'The ideal gas law and mixtures',
  blurb: 'PV = nRT for any one quantity, molar mass and density of a gas, reactions away from STP, partial pressures and how fast gases spread. Chapter 14.',
  order: 8.973,
  templates: [IDEAL, MOLAR_MASS_OF_GAS, STOICH, DALTON, GRAHAM],
  cards: CARDS,
  mistakes: MISTAKES,
  cardFor: { gas_celsius_used: 'ig-kelvin', gas_kelvin_subtracted: 'ig-kelvin', mo_stp_misapplied: 'ig-stp', mo_molar_mass_inverted: 'ig-molar-mass' },
}

export const idealGasModule = defineLesson(IDEAL_GAS)
