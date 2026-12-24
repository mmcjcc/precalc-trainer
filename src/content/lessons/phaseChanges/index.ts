/** Chemistry Chapter 13, second half: vapor pressure, heating curves and phase diagrams. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { DIAGRAM } from './diagram'
import { HEATING } from './heating'
import { MISTAKES } from './mistakes'
import { VAPOR } from './vapor'

export const PHASE_CHANGES: LessonDef = {
  id: 'phaseChanges',
  subject: 'Chemistry',
  title: 'Phase changes, heating curves and phase diagrams',
  blurb: 'Vapor pressure and boiling, reading a heating curve, and which phase a point on a phase diagram is in. Chapter 13.',
  order: 8.971,
  templates: [VAPOR, HEATING, DIAGRAM],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const phaseChangesModule = defineLesson(PHASE_CHANGES)
