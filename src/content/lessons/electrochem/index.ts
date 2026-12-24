/** Chemistry Chapter 23: electrodes, electrons and ions in a cell, cell potentials, and electrolysis. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CELL } from './cell'
import { ELECTROLYSIS } from './electrolysis'
import { MISTAKES } from './mistakes'
import { POTENTIAL } from './potential'
import { REACT } from './react'

export const ELECTROCHEM: LessonDef = {
  id: 'electrochem',
  subject: 'Chemistry',
  title: 'Cells and cell potentials',
  blurb: 'Anode and cathode, which way the electrons run, E°cell from a table, whether a reaction goes by itself, and electrolysis. Chapter 23.',
  order: 8.992,
  templates: [CELL, POTENTIAL, REACT, ELECTROLYSIS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const electrochemModule = defineLesson(ELECTROCHEM)
