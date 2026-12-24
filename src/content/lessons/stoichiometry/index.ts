/** Chemistry chapter 12, first part: mole ratios, grams to grams, and gas volumes at STP. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { GAS } from './gas'
import { MASS_MASS } from './massMass'
import { MISTAKES } from './mistakes'
import { RATIO } from './ratio'

export const STOICHIOMETRY: LessonDef = {
  id: 'stoichiometry',
  subject: 'Chemistry',
  title: 'Stoichiometry: mole ratios, mass and gas volume',
  blurb: 'Read mole ratios off a balanced equation, then go from grams of one substance to grams or liters of another. Chapter 12.',
  order: 8.96,
  templates: [RATIO, MASS_MASS, GAS],
  cards: CARDS,
  mistakes: MISTAKES,
  cardFor: { mo_stp_misapplied: 'sto-gas', mo_molar_volume_inverted: 'sto-gas' },
}

export const stoichiometryModule = defineLesson(STOICHIOMETRY)
