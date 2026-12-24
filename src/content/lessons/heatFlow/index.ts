/** Chemistry chapter 17, first part: which way heat flows, calorimeters, and the energy of melting and boiling. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CALORIMETER } from './calorimeter'
import { CARDS } from './cards'
import { MISTAKES } from './mistakes'
import { PHASE } from './phase'
import { SPECIFIC } from './specific'

export const HEAT_FLOW: LessonDef = {
  id: 'heatFlow',
  subject: 'Chemistry',
  title: 'Heat, calorimetry and phase changes',
  blurb: 'Which way heat flows, q = mcΔT for any unknown, what a coffee-cup calorimeter tells, and the energy of melting and boiling. Chapter 17.',
  order: 8.978,
  templates: [SPECIFIC, CALORIMETER, PHASE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const heatFlowModule = defineLesson(HEAT_FLOW)
