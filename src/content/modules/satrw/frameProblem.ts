/**
 * A class problem from a sentence of the SAT frame files (content/sat/items/rw/*.frames.ts). The three SAT reading lessons
 * and the SAT practice read the same sentences, so a repair reaches both. Only practice sentences are used here: one that
 * may stand in a full test is never shown in a lesson.
 */
import type { DifficultyKnobs, ProblemInstance, RuleCardId, SatRwAnswer } from '@/content/types'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import type { LanguageFrame } from '@/content/sat/items/rw/language'
// The frames name mistakes that only the SAT files list; this puts them into the catalog.
import '@/content/sat/slips'
import { buildSatRwOptions, type RawSatRwCandidate } from './grade'

/** 2: the sentences come from the frame files. A saved problem of version 1 is replaced by a new one (useAttempt). */
export const SATRW_GEN_VERSION = 2

export interface FrameProblemSpec {
  moduleId: string
  templateId: string
  title: string
  prompt: string
  ruleCard: RuleCardId
  /** Keeps the order of the choices different from one template to the next. */
  salt: number
  /** The hint before she has chosen, by question type. */
  nudges: Readonly<Record<string, string>>
}

/** The lessons show plain text: the italics of the frames go. */
const plain = (text: string) => text.replace(/\*/g, '')

/** The sentence a seed stands for: seeds in a row go through all of them. */
export function frameOfSeed<F>(frames: readonly F[], seed: number): F {
  const s = (seed | 0) === 0 ? 1 : Math.abs(seed | 0)
  return frames[(s - 1) % frames.length]!
}

export function frameProblem(spec: FrameProblemSpec, frame: LanguageFrame, seed: number, knobs: DifficultyKnobs): ProblemInstance {
  const wrong = frame.wrong.map((w): RawSatRwCandidate => ({ text: plain(w.text), correct: false, mistake: w.slip as ErrorPatternId, nudge: plain(w.why) }))
  const { options, correctId, correctText } = buildSatRwOptions(seed, spec.salt, [{ text: plain(frame.right), correct: true }, wrong[0]!, wrong[1]!, wrong[2]!])
  const nudge = spec.nudges[frame.kind]
  if (!nudge) throw new Error(`${spec.templateId}: no hint for the question type "${frame.kind}"`)
  const reveal = frame.solution.map(plain)
  const answer: SatRwAnswer = {
    type: 'satrw',
    prompt: spec.prompt,
    options,
    correctId,
    correctText,
    nudge,
    ruleCard: spec.ruleCard,
    ruleCards: [spec.ruleCard],
    reveal,
    correctMessage: `Right! ${reveal[reveal.length - 1]!}`,
  }
  return {
    id: `${spec.moduleId}/${spec.templateId}@${SATRW_GEN_VERSION}/${(seed >>> 0).toString(36)}`,
    moduleId: spec.moduleId as ModuleId,
    templateId: spec.templateId,
    skill: spec.templateId,
    genVersion: SATRW_GEN_VERSION,
    seed,
    knobs,
    kind: 'satrw',
    title: spec.title,
    instructions: spec.prompt,
    statementText: plain(frame.text),
    vars: [],
    start: null,
    canonical: [],
    answer,
    graph: { kind: 'none' },
    calc: { ti84: [], nspire: [] },
    params: { sentence: frame.key },
  }
}
