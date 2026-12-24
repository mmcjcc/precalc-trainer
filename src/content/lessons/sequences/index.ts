/** Precalculus Unit 10: sequences, partial sums and infinite geometric series. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { ARITHMETIC } from './arithmetic'
import { CARDS } from './cards'
import { GEOMETRIC } from './geometric'
import { INFINITE } from './infinite'
import { MISTAKES } from './mistakes'
import { SUMS } from './sums'
import { TERMS } from './terms'

export const SEQUENCES: LessonDef = {
  id: 'sequences',
  title: 'Sequences and series',
  blurb: 'Terms from a formula or a rule, arithmetic and geometric sequences, sigma notation, partial sums, and infinite geometric series.',
  order: 5.9999,
  templates: [TERMS, ARITHMETIC, GEOMETRIC, SUMS, INFINITE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const sequencesModule = defineLesson(SEQUENCES)
