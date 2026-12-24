/** Precalculus Unit 6, finished: equations in a multiple of x or with an identity, and A ± B from two given ratios. */
import '@/content/modules/trigEquations'
import '@/content/modules/trigFormulas'
import { extendModule } from '@/content/parts/define'
import type { ModuleExtension } from '@/content/parts/types'
import { EQUATION_CARDS, FORMULA_CARDS } from './cards'
import { GIVEN } from './given'
import { IDENTITY } from './identity'
import { EQUATION_MISTAKES, FORMULA_MISTAKES } from './mistakes'
import { MULTIPLE } from './multiple'

export const EQUATIONS: ModuleExtension = {
  id: 'trigMore',
  module: 'trigEquations',
  templates: [MULTIPLE, IDENTITY],
  cards: EQUATION_CARDS,
  mistakes: EQUATION_MISTAKES,
  cardFor: { te_lost_solution: 'tm-never-divide', te_no_solution: 'te-factor' },
  blurb: 'Linear and quadratic equations in one trig function, equations in 2x, 3x or half of x, and equations that need an identity first, on one full turn.',
}

export const FORMULAS: ModuleExtension = {
  id: 'trigMore',
  module: 'trigFormulas',
  templates: [GIVEN],
  cards: FORMULA_CARDS,
  mistakes: FORMULA_MISTAKES,
  blurb: 'Exact values from the sum and difference formulas, the double-angle and half-angle formulas, and sums from two given ratios.',
}

// In this order the new mistakes join their species.
export const equationsModule = extendModule(EQUATIONS)
export const formulasModule = extendModule(FORMULAS)
