/** Chemistry Chapter 20: entropy and free energy. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { DELTA_S } from './deltaS'
import { ENTROPY_WAY } from './entropy'
import { EQUILIBRIUM } from './equilibrium'
import { GIBBS } from './gibbs'
import { MISTAKES } from './mistakes'
import { TEMPERATURE } from './temperature'

export const FREE_ENERGY: LessonDef = {
  id: 'freeEnergy',
  subject: 'Chemistry',
  title: 'Entropy and free energy',
  blurb: 'Which way disorder goes, ΔS° from a table, ΔG = ΔH − TΔS with its units, and the temperature where a reaction changes its mind. Chapter 20.',
  order: 8.986,
  templates: [ENTROPY_WAY, DELTA_S, GIBBS, TEMPERATURE, EQUILIBRIUM],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const freeEnergyModule = defineLesson(FREE_ENERGY)
