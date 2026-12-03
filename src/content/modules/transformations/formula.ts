/**
 * The two worksheet templates of this module, and the draft they share.
 *
 * tr.formula: describe the transformations from f to g when both are given as formulas with the parent written
 * out ("f(x) = cbrt(x), g(x) = 3cbrt(x + 2)"), the way a class worksheet states them. tr.describe shows g in
 * f-notation and sets one reading trap at a time; this template shows the formula itself and builds up to four
 * changes at once.
 *
 * tr.steps (steps.ts): the same worksheet the other way round. The steps are given in words, up to four at once,
 * and she writes g(x).
 *
 * Eight shapes, an eighth of the seeds each (shape = seed mod 8):
 *   f-up            a·f(x) + k                 a stretch or compression and a shift up or down
 *   f-flip          −f(x) + k                  a reflection and a shift up or down
 *   f-shift         f(x − h), or f(x) + k      one shift: joined to x inside the parent, or added after it
 *   f-inside        f(bx)                      a number multiplying x inside the parent
 *   f-stretch-side  a·f(x − h)                 a stretch or compression and a sideways shift
 *   f-three         ±a·f(x − h) + k            three changes (four with the reflection, a quarter of the time)
 *   f-flip-four     −f(b(x − h)) + k           four changes with a reflection
 *   f-four          a·f(b(x − h)) + k          four changes
 *
 * tr.formula asks about the graphs, and for these parents some formulas have two honest readings: |2x| is 2|x|,
 * and −x^3 is (−x)^3. Its grader takes any list that draws g's graph (`sameGraph`), so no shape has to avoid a
 * parent. A draft is refused only when the whole scaling cancels ((1/4)(2x)^2 is x^2), because then g would be
 * a plain shift of f that does not look like one.
 */
import { makeRng, type Rng } from '@/content/rng'
import type { DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { describeAsInputs, describeTransform, gradeDescription, makeTransform, sameGraph, type ParentName, type TransformSpec } from '@/engine'
import { buildTransform } from './build'
import type { TransformDraft } from './draft'
import { TR_RULE_IDS } from './rules'

const VERSION = 1

export const WORKSHEET_SHAPES = ['f-up', 'f-flip', 'f-shift', 'f-inside', 'f-stretch-side', 'f-three', 'f-flip-four', 'f-four'] as const
export type WorksheetShape = (typeof WORKSHEET_SHAPES)[number]

/** The five parents of a first transformations worksheet. */
export const PARENTS5: readonly ParentName[] = ['square', 'cube', 'sqrt', 'cbrt', 'abs']
const OUTSIDE: readonly (number | string)[] = [2, 3, 4, '1/2', '1/3', '1/4']
const INSIDE: readonly (number | string)[] = [2, 3, '1/2', '1/3']

/** Hint rung 1 of tr.formula. Never states the answer. */
export const FORMULA_NUDGE: Record<WorksheetShape, string> = {
  'f-up': 'Find the parent inside the formula of g. One number multiplies it, and another is added or subtracted after it. Each is its own step, and neither one touches x.',
  'f-flip': 'Find the parent inside the formula of g. There is a minus sign in front of it, and a number after it. Each is its own step.',
  'f-shift': 'Find where the new number sits. Is it joined to x inside the parent, or is it added or subtracted after the parent? Inside changes the inputs. Outside changes the outputs.',
  'f-inside': 'A number multiplies x inside the parent, before the parent acts. That changes the x-values of the graph, not its heights.',
  'f-stretch-side': 'Two things changed. One number multiplies the parent from the outside. The other is joined to x inside it. Decide for each whether it changes the heights or moves the graph sideways.',
  'f-three': 'Read g from the inside out: what is joined to x inside the parent, what is in front of the parent, and what is added or subtracted after it. Each one is its own step.',
  'f-flip-four': 'There are four changes. Inside the parent, a number multiplies x and another is joined to x. Outside, there is a minus sign in front and a number after. Take them one at a time.',
  'f-four': 'There are four changes. Inside the parent, a number multiplies x and another is joined to x. Outside, a number is in front and another comes after. Take them one at a time.',
}

const CARD: Record<WorksheetShape, string> = {
  'f-up': TR_RULE_IDS.vScale,
  'f-flip': TR_RULE_IDS.reflect,
  'f-shift': TR_RULE_IDS.shift,
  'f-inside': TR_RULE_IDS.hScale,
  'f-stretch-side': TR_RULE_IDS.shift,
  'f-three': TR_RULE_IDS.shift,
  'f-flip-four': TR_RULE_IDS.hScale,
  'f-four': TR_RULE_IDS.hScale,
}

export function worksheetCards(shape: WorksheetShape): { ruleCard: string; ruleCards: string[] } {
  const ruleCard = CARD[shape]
  // The point card is about mapping a point, which these questions never ask.
  const rest = Object.values(TR_RULE_IDS).filter((id) => id !== ruleCard && id !== TR_RULE_IDS.point)
  return { ruleCard, ruleCards: [ruleCard, ...rest] }
}

function neg(mag: number | string): number | string {
  return typeof mag === 'number' ? -mag : `-${mag}`
}

function attempt(rng: Rng, shape: WorksheetShape, parents: readonly ParentName[]): TransformDraft | null {
  const parent = rng.pick(parents)
  const shift = () => rng.intExcept(-6, 6, [0])
  let a: number | string = 1
  let b: number | string = 1
  let h = 0
  let k = 0
  let flip = false
  switch (shape) {
    case 'f-up':
      a = rng.pick(OUTSIDE)
      k = shift()
      break
    case 'f-flip':
      flip = true
      k = shift()
      break
    case 'f-shift':
      if (rng.chance(0.65)) h = shift()
      else k = shift()
      break
    case 'f-inside':
      b = rng.pick(INSIDE)
      break
    case 'f-stretch-side':
      a = rng.pick(OUTSIDE)
      h = shift()
      break
    case 'f-three':
      a = rng.pick(OUTSIDE)
      h = shift()
      k = shift()
      flip = rng.chance(0.25)
      break
    case 'f-flip-four':
      flip = true
      b = rng.pick(INSIDE)
      h = shift()
      k = shift()
      break
    case 'f-four':
      a = rng.pick(OUTSIDE)
      b = rng.pick(INSIDE)
      h = shift()
      k = shift()
      break
  }
  let spec: TransformSpec
  try {
    spec = makeTransform(parent, { a: flip ? neg(a) : a, b, h, k })
    // (1/4)(2x)^2 is x^2: the scaling cancels, and g is a plain shift of f that does not look like one.
    if ((a !== 1 || b !== 1) && sameGraph(spec, makeTransform(parent, { a: flip ? -1 : 1, h, k }))) return null
  } catch {
    return null
  }
  if (describeTransform(spec).length === 0) return null
  if (gradeDescription(spec, describeAsInputs(spec)).verdict !== 'correct') return null
  return { spec, form: 'factored', trap: shape }
}

/** A worksheet draft for this seed, from these parents. Throws if sixty draws all fail: that is a template bug. */
export function draftWorksheet(seed: number, parents: readonly ParentName[]): TransformDraft {
  const rng = makeRng(seed >>> 0)
  const shape = WORKSHEET_SHAPES[(seed >>> 0) % WORKSHEET_SHAPES.length]!
  for (let n = 0; n < 60; n++) {
    const draft = attempt(rng, shape, parents)
    if (draft) return draft
  }
  throw new Error(`transformations worksheet/${shape}: no draft for seed ${seed}`)
}

function generate(seed: number, knobs: DifficultyKnobs = {}): ProblemInstance {
  // The reciprocal stays with tr.describe: written out, 1/(2x) reads as a vertical change as easily as a horizontal one.
  const draft = draftWorksheet(seed, PARENTS5)
  const shape = draft.trap as WorksheetShape
  return buildTransform({
    question: 'describe',
    shown: 'formula',
    templateId: 'tr.formula',
    version: VERSION,
    seed,
    knobs,
    title: 'Describe g from its formula',
    instructions: 'Both formulas are written out. List every transformation that takes the graph of f to the graph of g. Add a card for each one. Order does not matter.',
    draft,
    nudge: FORMULA_NUDGE[shape],
    ...worksheetCards(shape),
  })
}

export const formulaTemplate: TemplateDef = {
  id: 'tr.formula',
  title: 'Describe g from its formula',
  description: 'Both f and g are written out, as on a worksheet: read the shifts, stretches and reflections off the formula of g, up to four at once.',
  version: VERSION,
  knobs: [],
  generate,
}
