/** Chemistry Chapter 24: radiation, decay equations, half-lives, fission and fusion. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { AGE } from './age'
import { CARDS } from './cards'
import { DECAY } from './decay'
import { HALF_LIFE } from './halfLife'
import { MISTAKES } from './mistakes'
import { RADIATION } from './radiation'
import { REACTION } from './reaction'

export const NUCLEAR: LessonDef = {
  id: 'nuclear',
  subject: 'Chemistry',
  title: 'Nuclear chemistry',
  blurb: 'Alpha, beta and gamma, balancing nuclear equations, half-life, fission and fusion. Chapter 24.',
  order: 8.994,
  templates: [RADIATION, DECAY, HALF_LIFE, AGE, REACTION],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const nuclearModule = defineLesson(NUCLEAR)
