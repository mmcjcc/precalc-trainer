/**
 * Precalculus Unit 6 ("Analytic trigonometry"), Part 1: Fundamental trig identities.
 *
 * Templates:
 *  - `ti.express` (PARTS): write one trig function of θ in terms of another in a given quadrant.
 *  - `ti.simplify` (STEP BY STEP): simplify a trig expression in x to a single trig function or a constant.
 *  - `ti.verify` (STEP BY STEP): verify an identity by transforming the left side into the right side.
 */
import type {
  CanonicalStep,
  DifficultyKnobs,
  ModuleDef,
  ProblemInstance,
  ProgressInfo,
  RuleCard,
  TemplateDef,
  TrigFigureSpec,
  TrigIdentitiesAnswer,
  TrigPart,
} from '@/content/types'
import { problemId as makeProblemId, registerModule } from '@/content/registry'
import { makeRng as makeSeededRng, mulberry32 as makeRng, mixSeed, type Rng } from '@/content/rng'
import type { TrigPartGrade } from '../trig/parts'
import {
  gradeTiExpressExpr,
  isSimplifiedTrig,
  readTrigIdentityExpr,
  sameTrigExpr,
  trigIdentitySlips,
  trigIdentityToLatex,
  verifyTrigStep,
  type ExpressPairSpec,
  type ExpressPartGrade,
  type TrigFn,
  type Quadrant,
  type TrigSlipCandidate,
} from '@/engine/trig'
import type { CalcPanels, GraphSpec } from '@/shared/types'

import { drawTrigItem, NoItem, type TrigItem } from './items'

export type { TrigIdentitiesAnswer }

const GEN_VERSION = 1

const EMPTY_GRAPH: GraphSpec = {
  kind: 'none',
}

const EMPTY_CALC: CalcPanels = {
  ti84: [],
  nspire: [],
}

const NO_FIGURE: TrigFigureSpec = {
  kind: 'none',
  deg: 0,
  label: '',
  ariaLabel: '',
}

// ---------------------------------------------------------------------------
// Rule cards
// ---------------------------------------------------------------------------

export const TI_RULE_CARDS: RuleCard[] = [
  {
    id: 'ti-fundamental',
    title: 'The eight fundamental identities',
    body:
      'The eight fundamental identities tie the six trig functions together for every angle where both sides are defined.\n' +
      '• Reciprocal identities: csc x = 1/sin x, sec x = 1/cos x, cot x = 1/tan x\n' +
      '• Quotient identities: tan x = sin x/cos x, cot x = cos x/sin x\n' +
      '• Pythagorean identities: sin²x + cos²x = 1, 1 + tan²x = sec²x, 1 + cot²x = csc²x',
    example: 'tan x cos x = (sin x/cos x) cos x = sin x',
  },
  {
    id: 'ti-express',
    title: 'Writing one trig function in terms of another',
    body:
      'Pick the Pythagorean identity (and, when needed, the reciprocal or quotient identities) that links the two functions. Solve for the squared function, take the square root, and use the given quadrant to choose + or − (All Students Take Calculus: all positive in Quadrant I, sin/csc in II, tan/cot in III, cos/sec in IV).',
    example: 'sin²θ + cos²θ = 1 → sin θ = −√(1 − cos²θ) in Quadrant III',
  },
  {
    id: 'ti-simplify',
    title: 'How to simplify a trig expression',
    body:
      'To simplify a trig expression to a single trig function or a constant, use the fundamental identities (reciprocal identities, quotient identities, and Pythagorean identities) together with algebra: rewrite in terms of sin x and cos x, combine fractions over a common denominator, factor, or replace a Pythagorean pair.',
    example: 'cos x + sin x tan x = cos x + sin²x/cos x = (cos²x + sin²x)/cos x = 1/cos x = sec x',
  },
  {
    id: 'ti-verify',
    title: 'How to verify the identity',
    body:
      'To verify the identity, work ONE side until it becomes the other; never move terms across the equals sign (an identity is not an equation you already know to be true — you are proving it). Start with the more complicated side and apply reciprocal identities, quotient identities, Pythagorean identities, and algebra one line at a time until your line matches the right side.',
    example: 'sec x − cos x = 1/cos x − cos x = (1 − cos²x)/cos x = sin²x/cos x = sin x tan x',
  },
]

// ---------------------------------------------------------------------------
// 1. ti.express (PARTS)
// ---------------------------------------------------------------------------

interface ExpressTemplatePair {
  targetFn: TrigFn
  givenFn: TrigFn
  quadrants: readonly Quadrant[]
  identityText: 'sin²θ + cos²θ = 1' | '1 + tan²θ = sec²θ' | '1 + cot²θ = csc²θ'
  identityLatex: string
  positiveExpr: string
  negativeExpr: string
  positiveLatex: string
  negativeLatex: string
  wrongSignRadicand: string
  noSquareRadicand: string
  solveLineLatex: string
}

const EXPRESS_PAIRS: readonly ExpressTemplatePair[] = [
  {
    targetFn: 'sin',
    givenFn: 'cos',
    quadrants: [1, 2, 3, 4],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: '√(1 − cos²θ)',
    negativeExpr: '−√(1 − cos²θ)',
    positiveLatex: '\\sqrt{1 - \\cos^{2}\\theta}',
    negativeLatex: '-\\sqrt{1 - \\cos^{2}\\theta}',
    wrongSignRadicand: '√(1 + cos²θ)',
    noSquareRadicand: '√(1 − cos θ)',
    solveLineLatex: '\\sin^{2}\\theta = 1 - \\cos^{2}\\theta',
  },
  {
    targetFn: 'cos',
    givenFn: 'sin',
    quadrants: [1, 2, 3, 4],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: '√(1 − sin²θ)',
    negativeExpr: '−√(1 − sin²θ)',
    positiveLatex: '\\sqrt{1 - \\sin^{2}\\theta}',
    negativeLatex: '-\\sqrt{1 - \\sin^{2}\\theta}',
    wrongSignRadicand: '√(1 + sin²θ)',
    noSquareRadicand: '√(1 − sin θ)',
    solveLineLatex: '\\cos^{2}\\theta = 1 - \\sin^{2}\\theta',
  },
  {
    targetFn: 'sec',
    givenFn: 'tan',
    quadrants: [1, 2, 3, 4],
    identityText: '1 + tan²θ = sec²θ',
    identityLatex: '1 + \\tan^{2}\\theta = \\sec^{2}\\theta',
    positiveExpr: '√(1 + tan²θ)',
    negativeExpr: '−√(1 + tan²θ)',
    positiveLatex: '\\sqrt{1 + \\tan^{2}\\theta}',
    negativeLatex: '-\\sqrt{1 + \\tan^{2}\\theta}',
    wrongSignRadicand: '√(1 − tan²θ)',
    noSquareRadicand: '√(1 + tan θ)',
    solveLineLatex: '\\sec^{2}\\theta = 1 + \\tan^{2}\\theta',
  },
  {
    targetFn: 'tan',
    givenFn: 'sec',
    quadrants: [1, 2, 3, 4],
    identityText: '1 + tan²θ = sec²θ',
    identityLatex: '1 + \\tan^{2}\\theta = \\sec^{2}\\theta',
    positiveExpr: '√(sec²θ − 1)',
    negativeExpr: '−√(sec²θ − 1)',
    positiveLatex: '\\sqrt{\\sec^{2}\\theta - 1}',
    negativeLatex: '-\\sqrt{\\sec^{2}\\theta - 1}',
    wrongSignRadicand: '√(sec²θ + 1)',
    noSquareRadicand: '√(sec θ − 1)',
    solveLineLatex: '\\tan^{2}\\theta = \\sec^{2}\\theta - 1',
  },
  {
    targetFn: 'csc',
    givenFn: 'cot',
    quadrants: [1, 2, 3, 4],
    identityText: '1 + cot²θ = csc²θ',
    identityLatex: '1 + \\cot^{2}\\theta = \\csc^{2}\\theta',
    positiveExpr: '√(1 + cot²θ)',
    negativeExpr: '−√(1 + cot²θ)',
    positiveLatex: '\\sqrt{1 + \\cot^{2}\\theta}',
    negativeLatex: '-\\sqrt{1 + \\cot^{2}\\theta}',
    wrongSignRadicand: '√(1 − cot²θ)',
    noSquareRadicand: '√(1 + cot θ)',
    solveLineLatex: '\\csc^{2}\\theta = 1 + \\cot^{2}\\theta',
  },
  {
    targetFn: 'cot',
    givenFn: 'csc',
    quadrants: [1, 2, 3, 4],
    identityText: '1 + cot²θ = csc²θ',
    identityLatex: '1 + \\cot^{2}\\theta = \\csc^{2}\\theta',
    positiveExpr: '√(csc²θ − 1)',
    negativeExpr: '−√(csc²θ − 1)',
    positiveLatex: '\\sqrt{\\csc^{2}\\theta - 1}',
    negativeLatex: '-\\sqrt{\\csc^{2}\\theta - 1}',
    wrongSignRadicand: '√(csc²θ + 1)',
    noSquareRadicand: '√(csc θ − 1)',
    solveLineLatex: '\\cot^{2}\\theta = \\csc^{2}\\theta - 1',
  },
  {
    targetFn: 'sec',
    givenFn: 'sin',
    quadrants: [1, 2, 3, 4],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: '1 / √(1 − sin²θ)',
    negativeExpr: '−1 / √(1 − sin²θ)',
    positiveLatex: '\\frac{1}{\\sqrt{1 - \\sin^{2}\\theta}}',
    negativeLatex: '-\\frac{1}{\\sqrt{1 - \\sin^{2}\\theta}}',
    wrongSignRadicand: '1 / √(1 + sin²θ)',
    noSquareRadicand: '1 / √(1 − sin θ)',
    solveLineLatex: '\\sec\\theta = \\frac{1}{\\cos\\theta},\\quad \\cos^{2}\\theta = 1 - \\sin^{2}\\theta',
  },
  {
    targetFn: 'csc',
    givenFn: 'cos',
    quadrants: [1, 2, 3, 4],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: '1 / √(1 − cos²θ)',
    negativeExpr: '−1 / √(1 − cos²θ)',
    positiveLatex: '\\frac{1}{\\sqrt{1 - \\cos^{2}\\theta}}',
    negativeLatex: '-\\frac{1}{\\sqrt{1 - \\cos^{2}\\theta}}',
    wrongSignRadicand: '1 / √(1 + cos²θ)',
    noSquareRadicand: '1 / √(1 − cos θ)',
    solveLineLatex: '\\csc\\theta = \\frac{1}{\\sin\\theta},\\quad \\sin^{2}\\theta = 1 - \\cos^{2}\\theta',
  },
  {
    targetFn: 'tan',
    givenFn: 'sin',
    quadrants: [1, 2],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: 'sin θ / √(1 − sin²θ)',
    negativeExpr: '−sin θ / √(1 − sin²θ)',
    positiveLatex: '\\frac{\\sin\\theta}{\\sqrt{1 - \\sin^{2}\\theta}}',
    negativeLatex: '-\\frac{\\sin\\theta}{\\sqrt{1 - \\sin^{2}\\theta}}',
    wrongSignRadicand: 'sin θ / √(1 + sin²θ)',
    noSquareRadicand: 'sin θ / √(1 − sin θ)',
    solveLineLatex: '\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta},\\quad \\cos^{2}\\theta = 1 - \\sin^{2}\\theta',
  },
  {
    targetFn: 'cot',
    givenFn: 'cos',
    quadrants: [1, 4],
    identityText: 'sin²θ + cos²θ = 1',
    identityLatex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1',
    positiveExpr: 'cos θ / √(1 − cos²θ)',
    negativeExpr: '−cos θ / √(1 − cos²θ)',
    positiveLatex: '\\frac{\\cos\\theta}{\\sqrt{1 - \\cos^{2}\\theta}}',
    negativeLatex: '-\\frac{\\cos\\theta}{\\sqrt{1 - \\cos^{2}\\theta}}',
    wrongSignRadicand: 'cos θ / √(1 + cos²θ)',
    noSquareRadicand: 'cos θ / √(1 − cos θ)',
    solveLineLatex: '\\cot\\theta = \\frac{\\cos\\theta}{\\sin\\theta},\\quad \\sin^{2}\\theta = 1 - \\cos^{2}\\theta',
  },
]

const QUADRANT_ROMAN: Record<Quadrant, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' }

function signOfFnInQuadrant(fn: TrigFn, q: Quadrant): '+' | '−' {
  if (q === 1) return '+'
  if (q === 2) return fn === 'sin' || fn === 'csc' ? '+' : '−'
  if (q === 3) return fn === 'tan' || fn === 'cot' ? '+' : '−'
  return fn === 'cos' || fn === 'sec' ? '+' : '−'
}

export function buildExpressSpec(targetFn: TrigFn, givenFn: TrigFn, quadrant: Quadrant): ExpressPairSpec {
  const pair = EXPRESS_PAIRS.find((p) => p.targetFn === targetFn && p.givenFn === givenFn)
  if (!pair) throw new Error(`Unsupported express pair: ${targetFn} in terms of ${givenFn}`)
  const signText = signOfFnInQuadrant(targetFn, quadrant)
  const answerText = signText === '+' ? pair.positiveExpr : pair.negativeExpr
  const answerLatex = signText === '+' ? pair.positiveLatex : pair.negativeLatex
  return {
    targetFn,
    givenFn,
    quadrant,
    identityText: pair.identityText,
    signText,
    answerText,
    answerLatex,
  }
}

function toTrigPartGrade(g: ExpressPartGrade): TrigPartGrade {
  if (g.verdict === 'correct') return { verdict: 'correct', message: 'Right.' }
  if (g.verdict === 'mistake') return { verdict: 'mistake', mistake: g.id, witness: g.witness }
  return g
}

export function gradeTiPart(answer: TrigIdentitiesAnswer, stageId: string, raw: string): TrigPartGrade {
  const stage = answer.stages.find((s) => s.id === stageId)
  if (!stage) return { verdict: 'invalid', message: 'Unknown part.' }
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return { verdict: 'invalid', message: 'Choose or type an answer first.' }

  if (stage.kind === 'choice') {
    if (trimmed === stage.answerText) return { verdict: 'correct', message: 'Right.' }
    const trap = stage.traps.find((t) => t.text === trimmed)
    if (trap) return { verdict: 'mistake', mistake: trap.id, witness: trap.witness }
    return { verdict: 'wrong', message: stage.wrongNote }
  }

  if (answer.expressSpec) {
    return toTrigPartGrade(gradeTiExpressExpr(answer.expressSpec, trimmed))
  }
  return { verdict: 'wrong', message: stage.wrongNote }
}

function generateExpress(seed: number, knobs: DifficultyKnobs): ProblemInstance {
  const rng = makeRng(mixSeed(seed, 0x65787072))
  // Pick quadrant uniformly first so each quadrant is ~25% (within 15–35%)
  const quadrants: readonly Quadrant[] = [1, 2, 3, 4]
  const quadrant = quadrants[Math.floor(rng() * quadrants.length)]!
  const validPairs = EXPRESS_PAIRS.filter((p) => p.quadrants.includes(quadrant))
  const pair = validPairs[Math.floor(rng() * validPairs.length)]!
  const spec = buildExpressSpec(pair.targetFn, pair.givenFn, quadrant)
  const qRoman = QUADRANT_ROMAN[quadrant]

  const wrongIdText =
    pair.identityText === 'sin²θ + cos²θ = 1'
      ? 'sin²θ − cos²θ = 1'
      : pair.identityText === '1 + tan²θ = sec²θ'
        ? '1 − tan²θ = sec²θ'
        : '1 − cot²θ = csc²θ'

  const identityStage: TrigPart = {
    id: 'identity',
    kind: 'choice',
    label: 'Pythagorean identity',
    ask: `Which Pythagorean identity ties $\\${pair.targetFn}\\theta$ and $\\${pair.givenFn}\\theta$ together?`,
    formatHint: 'Pick one of the Pythagorean identities.',
    choices: [
      { value: 'sin²θ + cos²θ = 1', label: 'sin²θ + cos²θ = 1' },
      { value: '1 + tan²θ = sec²θ', label: '1 + tan²θ = sec²θ' },
      { value: '1 + cot²θ = csc²θ', label: '1 + cot²θ = csc²θ' },
      { value: wrongIdText, label: wrongIdText },
    ],
    nudge: 'Match the pair of functions to one of the three Pythagorean identities.',
    ruleCard: 'ti-express',
    reveal: [`The Pythagorean identity that connects this pair is $${pair.identityLatex}$.`],
    answerText: pair.identityText,
    forms: [pair.identityText],
    check: { kind: 'choice' },
    wrongNote: 'Pick the Pythagorean identity that uses these functions.',
    traps: [
      {
        id: 'trig_pythag_sign',
        text: wrongIdText,
        witness: `Check the sign in the Pythagorean identity: ${pair.identityText}.`,
      },
    ],
  }

  const wrongSign: '+' | '−' = spec.signText === '+' ? '−' : '+'
  const signStage: TrigPart = {
    id: 'sign',
    kind: 'choice',
    label: `Sign in Quadrant ${qRoman}`,
    ask: `What is the sign of $\\${pair.targetFn}\\theta$ in Quadrant ${qRoman}?`,
    formatHint: 'Choose Positive (+) or Negative (−).',
    choices: [
      { value: '+', label: 'Positive (+)' },
      { value: '−', label: 'Negative (−)' },
    ],
    nudge: 'Use All Students Take Calculus to check which functions are positive in each quadrant.',
    ruleCard: 'ti-express',
    reveal: [
      `In Quadrant ${qRoman}, $\\${pair.targetFn}\\theta$ is ${spec.signText === '+' ? 'positive ($+$)' : 'negative ($-$)'}.`,
    ],
    answerText: spec.signText,
    forms: [spec.signText],
    check: { kind: 'choice' },
    wrongNote: `Check whether ${pair.targetFn} θ is positive or negative in Quadrant ${qRoman}.`,
    traps: [
      {
        id: 'trig_identity_sign_lost',
        text: wrongSign,
        witness: `In Quadrant ${qRoman}, ${pair.targetFn} θ is ${spec.signText === '+' ? 'positive' : 'negative'}.`,
      },
    ],
  }

  const oppSignExpr = spec.signText === '+' ? pair.negativeExpr : pair.positiveExpr
  const signedWrongPythag = spec.signText === '+' ? pair.wrongSignRadicand : `−${pair.wrongSignRadicand}`
  const signedNoSquare = spec.signText === '+' ? pair.noSquareRadicand : `−${pair.noSquareRadicand}`

  const exprTraps = [
    {
      id: 'trig_identity_sign_lost' as const,
      text: oppSignExpr,
      witness: `In Quadrant ${qRoman}, ${pair.targetFn} θ is ${spec.signText === '+' ? 'positive' : 'negative'}.`,
    },
    {
      id: 'trig_pythag_sign' as const,
      text: signedWrongPythag,
      witness: `Check the sign inside the radical from ${pair.identityText}.`,
    },
    {
      id: 'trig_pythag_no_square' as const,
      text: signedNoSquare,
      witness: `Keep the square on ${pair.givenFn}²θ inside the radical.`,
    },
  ]

  const pickedTrap = exprTraps[Math.floor(rng() * exprTraps.length)]!

  const exprStage: TrigPart = {
    id: 'expr',
    kind: 'function',
    label: `${pair.targetFn} θ in terms of ${pair.givenFn} θ`,
    ask: `Write $\\${pair.targetFn}\\theta$ in terms of $\\${pair.givenFn}\\theta$ for $\\theta$ in Quadrant ${qRoman}.`,
    formatHint: `Write an exact expression in ${pair.givenFn} θ using √(...) for the square root.`,
    nudge: `Solve $${pair.identityLatex}$ for $\\${pair.targetFn}\\theta$ and attach the Quadrant ${qRoman} sign.`,
    ruleCard: 'ti-express',
    reveal: [
      `From $${pair.solveLineLatex}$, taking the square root in Quadrant ${qRoman} gives $\\${pair.targetFn}\\theta = ${spec.answerLatex}$.`,
    ],
    answerText: spec.answerText,
    forms: [spec.answerText, spec.answerText.replace(/\s+/g, '')],
    check: {
      kind: 'function',
      answer: spec.answerText,
      variable: 't',
      exactAt: [],
      samples: { lo: 0.2, hi: 1.3, n: 12 },
      bare: true,
    },
    wrongNote: `Solve ${pair.identityText} for ${pair.targetFn} θ and use the Quadrant ${qRoman} sign.`,
    traps: exprTraps,
  }

  const stages = [identityStage, signStage, exprStage]
  const reveal = stages.flatMap((s) => s.reveal)
  const statementText = `Write ${pair.targetFn} θ in terms of ${pair.givenFn} θ, if θ is in Quadrant ${qRoman}.`
  const prompt = `Write $\\${pair.targetFn}\\theta$ in terms of $\\${pair.givenFn}\\theta$, if $\\theta$ is in Quadrant ${qRoman}.`

  const answer: TrigIdentitiesAnswer = {
    type: 'trigIdentities',
    question: 'express',
    prompt,
    expr: `${pair.targetFn} θ`,
    path: [spec.answerText],
    answerText: spec.answerText,
    answerLatex: spec.answerLatex,
    formatHint: exprStage.formatHint,
    figure: NO_FIGURE,
    stages,
    expectedDisplay: `${pair.identityText}; ${spec.signText}; ${spec.answerText}`,
    nudge: exprStage.nudge,
    ruleCard: 'ti-express',
    ruleCards: ['ti-express', 'ti-fundamental'],
    reveal,
    trap: pickedTrap.id,
    trapStage: 'expr',
    trapAnswer: pickedTrap.text,
    expressSpec: spec,
  }

  // Self-verify promised trap at generation
  const checkTrap = gradeTiPart(answer, 'expr', pickedTrap.text)
  if (checkTrap.verdict !== 'mistake' || checkTrap.mistake !== pickedTrap.id) {
    throw new Error(`ti.express trap check failed for ${statementText}: expected ${pickedTrap.id}, got ${JSON.stringify(checkTrap)}`)
  }

  return {
    id: makeProblemId('trigIdentities', 'ti.express', GEN_VERSION, seed),
    moduleId: 'trigIdentities',
    templateId: 'ti.express',
    skill: 'ti.express',
    genVersion: GEN_VERSION,
    seed,
    knobs,
    kind: 'trigIdentities',
    title: 'Write one trig function in terms of another',
    instructions: 'Choose the Pythagorean identity and the sign in the given quadrant, then write the exact expression in θ.',
    statementText,
    vars: ['x'],
    start: null,
    canonical: [],
    answer,
    graph: EMPTY_GRAPH,
    calc: EMPTY_CALC,
    params: {
      targetFn: pair.targetFn,
      givenFn: pair.givenFn,
      quadrant,
    },
  }
}

// ---------------------------------------------------------------------------
// 2 and 3. ti.simplify and ti.verify (STEP BY STEP)
// ---------------------------------------------------------------------------

const STEP_VERSION = 2
/** Lines in all, the start included. */
const MAX_LINES = 6

type CheckedItem = TrigItem & { slip: TrigSlipCandidate }

/** An item whose every line the step checker keeps, with a wrong next line it names; null when this draw has none. */
function checkedItem(kind: 'simplify' | 'verify', seed: number, rng: Rng): CheckedItem | null {
  const drawn = drawTrigItem(kind, rng)
  const { expr, target } = drawn
  const ctx = { kind, variable: 'x' as const, start: expr, target, seed }
  // A line that comes out as the one above it (nothing to cancel, say) is not a step.
  const steps = drawn.steps.filter((s, i) => !sameTrigExpr(i === 0 ? expr : drawn.steps[i - 1]!.text, s.text, 'x'))
  if (steps.length < 2 || steps.length > MAX_LINES - 1) return null
  let prev = expr
  for (const [i, s] of steps.entries()) {
    const r = verifyTrigStep(prev, s.text, ctx)
    // Finished on the last line, and not a line sooner.
    if (!r.ok || r.done !== (i === steps.length - 1)) return null
    prev = s.text
  }
  // A lone tan, cot, sec or csc is the engine's fallback for "some wrong function". It is not what its slip gives on this line.
  const slips = trigIdentitySlips(expr, ctx).filter((s) => !/^(?:tan|cot|sec|csc) x$/.test(s.text))
  const from = slips.length ? rng.int(0, slips.length - 1) : 0
  const slip = [...slips.slice(from), ...slips.slice(0, from)].find((s) => {
    const r = verifyTrigStep(expr, s.text, ctx)
    return !r.ok && r.pattern?.id === s.mistake
  })
  return slip ? { ...drawn, steps, slip } : null
}

function stepItem(kind: 'simplify' | 'verify', seed: number): CheckedItem {
  const salt = kind === 'simplify' ? 0x73696d70 : 0x76657269
  for (let n = 0; n < 200; n++) {
    try {
      const item = checkedItem(kind, seed, makeSeededRng(mixSeed(seed, salt + n * 97)))
      if (item) return item
    } catch (e) {
      if (!(e instanceof NoItem)) throw e
    }
  }
  throw new Error(`ti.${kind}: no item for seed ${seed}`)
}

function buildStepProblem(kind: 'simplify' | 'verify', templateId: 'ti.simplify' | 'ti.verify', seed: number, knobs: DifficultyKnobs): ProblemInstance {
  const item = stepItem(kind, seed)
  const answerText = item.target
  const answerLatex = trigIdentityToLatex(answerText, 'x')
  const ruleCardId = kind === 'verify' ? 'ti-verify' : 'ti-simplify'
  const canonical: CanonicalStep[] = item.steps.map((s, idx) => ({ text: s.text, tag: 'simplify', nudge: s.nudge, ruleCard: ruleCardId, stage: `line-${idx + 1}` }))
  const nudge = item.steps[0]!.nudge
  const chosenSlip = item.slip

  const statementText = kind === 'verify' ? `${item.expr} = ${answerText}` : item.expr
  const prompt =
    kind === 'verify'
      ? 'Verify the identity by transforming the left side into the right side, one step at a time.'
      : 'Simplify the trigonometric expression to a single trig function or a constant.'
  const reveal = [
    `Start with ${item.expr}`,
    ...item.steps.map((s) => `= ${s.text}  (${s.why})`),
  ]

  const answer: TrigIdentitiesAnswer = {
    type: 'trigIdentities',
    question: kind,
    prompt,
    expr: item.expr,
    target: answerText,
    path: canonical.map((c) => c.text),
    answerText,
    answerLatex,
    formatHint:
      kind === 'verify'
        ? `Rewrite the left side step by step until your line is ${answerText}.`
        : 'Type an equivalent trig expression in x, such as sin x, sec x, or 1.',
    figure: NO_FIGURE,
    stages: [],
    expectedDisplay: answerText,
    nudge,
    ruleCard: kind === 'verify' ? 'ti-verify' : 'ti-simplify',
    ruleCards: [kind === 'verify' ? 'ti-verify' : 'ti-simplify', 'ti-fundamental'],
    reveal,
    trap: chosenSlip.mistake,
    trapAnswer: chosenSlip.text,
  }

  return {
    id: makeProblemId('trigIdentities', templateId, STEP_VERSION, seed),
    moduleId: 'trigIdentities',
    templateId,
    skill: templateId,
    genVersion: STEP_VERSION,
    seed,
    knobs,
    kind: 'trigIdentities',
    title: kind === 'verify' ? 'Verify a trig identity' : 'Simplify a trig expression',
    instructions: prompt,
    statementText,
    vars: ['x'],
    start: item.expr,
    canonical,
    answer,
    graph: EMPTY_GRAPH,
    calc: EMPTY_CALC,
    params: {
      expr: item.expr,
      target: answerText,
    },
  }
}

// ---------------------------------------------------------------------------
// Module progress, nextStep, and solved
// ---------------------------------------------------------------------------

function anchorOf(instance: ProblemInstance, currentLine: string | null): number {
  const start = instance.start ?? ''
  const line = (currentLine ?? start).trim()
  if (!line || sameTrigExpr(line, start, 'x')) return -1
  for (let i = instance.canonical.length - 1; i >= 0; i--) {
    if (sameTrigExpr(line, instance.canonical[i]!.text, 'x')) return i
  }
  return -2 // off-walk
}

function progress(instance: ProblemInstance, currentLine: string | null): ProgressInfo {
  const total = Math.max(1, instance.canonical.length)
  if (instance.answer.type === 'trigIdentities' && instance.answer.question === 'express') {
    return { stage: 0, total: 3, label: 'Fundamental identity', anchorIndex: -1, path: 'none' }
  }
  const idx = anchorOf(instance, currentLine)
  if (idx === -1) {
    return { stage: 0, total, label: 'Start', anchorIndex: -1, path: 'canonical' }
  }
  if (idx >= 0) {
    const done = idx === instance.canonical.length - 1
    return {
      stage: idx + 1,
      total,
      label: done ? 'Complete' : `Step ${idx + 1} of ${total}`,
      anchorIndex: idx,
      path: 'canonical',
    }
  }
  if (solved(instance, currentLine)) {
    return { stage: total, total, label: 'Complete', anchorIndex: total - 1, path: 'none' }
  }
  return { stage: 1, total, label: 'In progress', anchorIndex: -1, path: 'none' }
}

function nextStep(instance: ProblemInstance, currentLine: string | null): CanonicalStep | null {
  if (instance.canonical.length === 0) return null
  const idx = anchorOf(instance, currentLine)
  if (idx === -1) return instance.canonical[0] ?? null
  if (idx >= 0) return instance.canonical[idx + 1] ?? null
  return null
}

function solved(instance: ProblemInstance, currentLine: string | null): boolean {
  if (!currentLine || instance.answer.type !== 'trigIdentities') return false
  const a = instance.answer
  if (a.question === 'express') return false
  const read = readTrigIdentityExpr(currentLine, { variable: 'x' })
  if (!read.ok) return false
  if (a.question === 'verify') {
    if (sameTrigExpr(currentLine, instance.start ?? a.expr, 'x')) return false
    return sameTrigExpr(read.node, a.answerText, 'x')
  }
  return isSimplifiedTrig(read.node, 'x')
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'ti.express',
    title: 'Write one trig function in terms of another',
    description: 'Use a Pythagorean identity and the sign in the given quadrant to write one trig function of θ in terms of another.',
    version: GEN_VERSION,
    knobs: [],
    generate: generateExpress,
  },
  {
    id: 'ti.simplify',
    title: 'Simplify a trig expression',
    description: 'Use reciprocal, quotient, and Pythagorean identities to simplify an expression in x to a single trig function or a constant.',
    version: STEP_VERSION,
    knobs: [],
    generate: (seed, knobs) => buildStepProblem('simplify', 'ti.simplify', seed, knobs),
  },
  {
    id: 'ti.verify',
    title: 'Verify a trig identity',
    description: 'Transform the left side of an identity into the right side one line at a time using fundamental trig identities.',
    version: STEP_VERSION,
    knobs: [],
    generate: (seed, knobs) => buildStepProblem('verify', 'ti.verify', seed, knobs),
  },
]

export const trigIdentitiesModule: ModuleDef = {
  id: 'trigIdentities',
  title: 'Fundamental trig identities',
  blurb: 'Reciprocal, quotient, and Pythagorean identities: write one trig function in terms of another, simplify trig expressions, and verify identities step by step.',
  order: 5.998,
  templates: TEMPLATES,
  ruleCards: TI_RULE_CARDS,
  progress,
  nextStep,
  solved,
}

registerModule(trigIdentitiesModule)
