/** Four problem types that four older precalculus modules were missing (Units 2, 3, 4 and 7). */
import '@/content/modules/angleMeasure'
import '@/content/modules/expModels'
import '@/content/modules/obliqueTriangles'
import '@/content/modules/polyZeros'
import { extendModule } from '@/content/parts/define'
import type { ModuleExtension } from '@/content/parts/types'
import { BEARINGS } from './bearings'
import { BEARING_CARDS, COOLING_CARDS, SPEED_CARDS, ZERO_CARDS } from './cards'
import { COOLING } from './cooling'
import { BEARING_MISTAKES, COOLING_MISTAKES, SPEED_MISTAKES, ZERO_MISTAKES } from './mistakes'
import { SPEED } from './speed'
import { ZEROS } from './zeros'

const id = 'precalcGaps'

export const MORE_ZEROS: ModuleExtension = {
  id,
  module: 'polyZeros',
  templates: [ZEROS],
  cards: ZERO_CARDS,
  mistakes: ZERO_MISTAKES,
  cardFor: { cx_conjugate_missing: 'pz-pairs', cx_discriminant_sign: 'pz-pairs' },
  blurb: 'Read zeros and multiplicities off a factored polynomial, say where the ends of its graph go, build a polynomial from its zeros, list and test possible rational zeros, and find every zero, complex ones too.',
}

export const MORE_MODELS: ModuleExtension = {
  id,
  module: 'expModels',
  templates: [COOLING],
  cards: COOLING_CARDS,
  mistakes: COOLING_MISTAKES,
  blurb: 'Compound and continuous interest, half-life and carbon-14 dating, continuous growth, and cooling toward room temperature, as word problems.',
}

export const MORE_ANGLES: ModuleExtension = {
  id,
  module: 'angleMeasure',
  templates: [SPEED],
  cards: SPEED_CARDS,
  mistakes: SPEED_MISTAKES,
  blurb: 'Degrees and radians, coterminal angles, quadrants and reference angles, arc length and sector area, and the speed of a turning wheel.',
}

export const MORE_TRIANGLES: ModuleExtension = {
  id,
  module: 'obliqueTriangles',
  templates: [BEARINGS],
  cards: BEARING_CARDS,
  mistakes: BEARING_MISTAKES,
  blurb: 'Triangles with no right angle: the law of sines and its ambiguous case, the law of cosines, area from two sides and an angle or from three sides, which law to start with, and bearing problems.',
}

extendModule(MORE_ZEROS)
extendModule(MORE_MODELS)
extendModule(MORE_ANGLES)
extendModule(MORE_TRIANGLES)
