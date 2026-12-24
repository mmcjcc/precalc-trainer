/** Chemistry Chapter 3: units, density and temperature. (Significant figures, the chapter's other half, are a module of their own.) */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONVERT } from './convert'
import { DENSITY } from './density'
import { ERROR } from './error'
import { MISTAKES } from './mistakes'
import { PREFIX } from './prefix'
import { TEMPERATURE } from './temperature'

export const UNIT_CONVERSION: LessonDef = {
  id: 'unitConversion',
  subject: 'Chemistry',
  title: 'Units, density and temperature',
  blurb: 'Metric prefixes, conversions with several steps, density, Celsius, Kelvin and Fahrenheit, accuracy and percent error. Chapter 3.',
  // After significant figures (6), where courses.ts lists it, and before atoms (7).
  order: 6.5,
  templates: [PREFIX, CONVERT, DENSITY, TEMPERATURE, ERROR],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const unitConversionModule = defineLesson(UNIT_CONVERSION)
