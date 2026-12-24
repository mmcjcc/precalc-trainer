/** Chemistry Chapter 18: how fast a reaction goes, and why. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { ENERGY } from './energy'
import { FACTORS } from './factors'
import { MECHANISM } from './mechanism'
import { MISTAKES } from './mistakes'
import { RATE } from './rate'
import { RATE_LAW } from './rateLaw'

export const REACTION_RATES: LessonDef = {
  id: 'reactionRates',
  subject: 'Chemistry',
  title: 'Reaction rates',
  blurb: 'How fast a reaction goes and why: average rates, energy diagrams, rate laws from trial data, and two-step mechanisms. Chapter 18.',
  order: 8.98,
  templates: [RATE, ENERGY, FACTORS, RATE_LAW, MECHANISM],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const reactionRatesModule = defineLesson(REACTION_RATES)
