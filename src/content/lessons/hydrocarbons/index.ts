/** Chemistry Chapter 25: straight-chain hydrocarbons and the functional groups. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { FORMULA } from './formula'
import { GROUPS } from './groups'
import { MISTAKES } from './mistakes'
import { NAME } from './name'

export const HYDROCARBONS: LessonDef = {
  id: 'hydrocarbons',
  subject: 'Chemistry',
  title: 'Hydrocarbons and functional groups',
  blurb: 'Straight-chain names and formulas for one to ten carbons, and the functional group that names a molecule’s family.',
  // The last chemistry module, after nuclear (8.994).
  order: 8.996,
  templates: [FORMULA, NAME, GROUPS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const hydrocarbonsModule = defineLesson(HYDROCARBONS)
