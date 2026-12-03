/**
 * tr.steps: the worksheet of formula.ts the other way round. The parent and up to four steps are given in words
 * ("compress horizontally by a factor of 1/2, stretch vertically by a factor of 3, shift left 3, shift down 1"),
 * and she writes g(x). tr.equation sets one writing trap at a time; this template stacks the steps, with all six
 * parents. Any equivalent formula is correct (`gradeEquation`).
 */
import type { DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { PARENT_NAMES } from '@/engine'
import { buildTransform } from './build'
import { draftWorksheet, worksheetCards, type WorksheetShape } from './formula'

const VERSION = 1

/** Hint rung 1. Never states the answer. */
export const STEPS_NUDGE: Record<WorksheetShape, string> = {
  'f-up': 'Start from the formula of f. The stretch or compression multiplies the whole function, in front. The shift up or down is added or subtracted at the very end.',
  'f-flip': 'Start from the formula of f. The reflection is a minus sign in front of the whole function. The shift up or down is added or subtracted at the very end.',
  'f-shift': 'A shift left or right goes inside, joined to x, with the opposite sign. A shift up or down goes at the very end, with its own sign. Which kind is this one?',
  'f-inside': 'A horizontal stretch or compression changes the x-values, so its number goes inside, multiplying x. The number on x is 1 over the factor.',
  'f-stretch-side': 'One step changes the heights, so its number goes in front. The other moves the graph sideways, so it goes inside, joined to x, with the opposite sign.',
  'f-three': 'Build g in layers: first what is joined to x inside, then what goes in front of the function, then what is added or subtracted at the very end.',
  'f-flip-four': 'Build g in layers. Inside: x is multiplied by 1 over the horizontal factor, and the sideways shift is joined to x in its own parentheses. Outside: the minus sign goes in front, and the last shift goes at the very end.',
  'f-four': 'Build g in layers. Inside: x is multiplied by 1 over the horizontal factor, and the sideways shift is joined to x in its own parentheses. Outside: the vertical factor goes in front, and the last shift goes at the very end.',
}

function generate(seed: number, knobs: DifficultyKnobs = {}): ProblemInstance {
  const draft = draftWorksheet(seed, PARENT_NAMES)
  const shape = draft.trap as WorksheetShape
  return buildTransform({
    question: 'equation',
    templateId: 'tr.steps',
    version: VERSION,
    seed,
    knobs,
    title: 'Write g from several steps',
    instructions: 'The parent and the transformations are given in words, up to four at once. Type g(x) as a formula in x, with the parent written out. Do not leave it in f-notation.',
    draft,
    nudge: STEPS_NUDGE[shape],
    ...worksheetCards(shape),
  })
}

export const stepsTemplate: TemplateDef = {
  id: 'tr.steps',
  title: 'Write g from several steps',
  description: 'Up to four transformations are given in words, as on a worksheet: stack them into one formula, with each number in the right place.',
  version: VERSION,
  knobs: [],
  generate,
}
