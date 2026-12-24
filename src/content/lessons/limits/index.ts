/** Precalculus Unit 11: limits and continuity. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { ALGEBRA } from './algebra'
import { CARDS } from './cards'
import { CONTINUITY } from './continuity'
import { GRAPH } from './graph'
import { INFINITE } from './infinite'
import { MISTAKES } from './mistakes'

export const LIMITS: LessonDef = {
  id: 'limits',
  title: 'Limits and continuity',
  blurb: 'Read limits from a graph, work them out when substitution gives zero over zero, handle infinity, and say where and why a function breaks.',
  order: 5.99994,
  templates: [GRAPH, ALGEBRA, INFINITE, CONTINUITY],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const limitsModule = defineLesson(LIMITS)
