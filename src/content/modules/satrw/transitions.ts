import { registerModule } from '@/content/registry'
import { makeRng, mixSeed } from '@/content/rng'
import type { DifficultyKnobs, ModuleDef, ProblemInstance, ProgressInfo, RuleCard, RuleCardId } from '@/content/types'
import { TRANSITIONS_QUESTION } from '@/content/sat/items/rw/language'
import { TRANSITION_FRAMES, transitionQuestion, type Relation } from '@/content/sat/items/rw/rw.trans.frames'
import type { ModuleId } from '@/shared/types'
import { frameOfSeed, frameProblem, SATRW_GEN_VERSION, type FrameProblemSpec } from './frameProblem'

const R_TRANSITIONS = 'rc.rw.transitions' as RuleCardId

const RULE_CARDS: RuleCard[] = [
  {
    id: R_TRANSITIONS,
    title: 'Choosing the transition between two ideas',
    body: 'Read the text without the transition and say in your own words what the new sentence does. It may turn against the one before (However, By contrast), admit a point and hold on to another (Even so), give a result (As a result, Therefore), give one case (For example), add a point (Moreover, In addition), show that two things are alike (Similarly), say the same thing again (In other words), back a point up (In fact), or place an event in time (Next, Meanwhile, Finally). Then pick the word that says so.',
  },
]

export type TransitionRelation = Relation

interface RelationSpec {
  id: TransitionRelation
  label: string
  words: readonly string[]
  whatItSignals: string
}

const RELATIONS: readonly RelationSpec[] = [
  { id: 'contrast', label: 'contrast', words: ['However,', 'Nevertheless,', 'By contrast,', 'On the other hand,', 'Instead,'], whatItSignals: 'an opposing or contrasting point' },
  { id: 'cause', label: 'cause→effect', words: ['Therefore,', 'Consequently,', 'As a result,', 'Thus,', 'Accordingly,'], whatItSignals: 'a direct result or consequence' },
  { id: 'example', label: 'example', words: ['For example,', 'For instance,', 'Specifically,', 'In particular,', 'To illustrate,'], whatItSignals: 'a specific example of a general claim' },
  { id: 'addition', label: 'addition', words: ['Furthermore,', 'Moreover,', 'In addition,', 'Additionally,'], whatItSignals: 'one more point on the same side' },
  { id: 'sequence', label: 'sequence', words: ['Subsequently,', 'Afterward,', 'Next,', 'Then,', 'Later,'], whatItSignals: 'the next step or event in time' },
  { id: 'similarity', label: 'similarity', words: ['Similarly,', 'Likewise,'], whatItSignals: 'that two things are alike' },
  { id: 'restatement', label: 'restatement', words: ['In other words,', 'That is,'], whatItSignals: 'the same idea said again more plainly' },
  { id: 'concession', label: 'concession', words: ['Still,', 'Even so,', 'That said,'], whatItSignals: 'a point that holds in spite of what was just admitted' },
  { id: 'sametime', label: 'same time', words: ['Meanwhile,'], whatItSignals: 'something that happens at the same time' },
  { id: 'emphasis', label: 'emphasis', words: ['In fact,', 'Indeed,'], whatItSignals: 'a stronger statement that backs up the one before' },
  { id: 'last', label: 'last step', words: ['Finally,'], whatItSignals: 'the last step or event of several' },
]

/** The word bank, for the starter study deck (src/study/starterDecks.ts): every taught word with what it signals. */
export function transitionGlossary(): readonly { relation: TransitionRelation; label: string; words: readonly string[]; signals: string }[] {
  return RELATIONS.map((r) => ({ relation: r.id, label: r.label, words: r.words, signals: r.whatItSignals }))
}

const HINT = 'Read the text without the transition. What does the new sentence do: turn against the one before, give a result, give a case, add a point, or move on in time?'

const PICK: FrameProblemSpec = {
  moduleId: 'rwTransitions',
  templateId: 'rt.pick',
  title: 'Choosing the transition',
  prompt: TRANSITIONS_QUESTION,
  ruleCard: R_TRANSITIONS,
  salt: 0x73c1,
  nudges: { pick: HINT, link: HINT },
}

/** The practice passages, one relation after another, so a set in a row meets different ones. */
const PASSAGES = (() => {
  const queues = RELATIONS.map((r) => TRANSITION_FRAMES.filter((f) => f.pool === 'practice' && f.relation === r.id))
  const out = []
  for (let i = 0; queues.some((q) => i < q.length); i++) for (const q of queues) if (i < q.length) out.push(q[i]!)
  return out
})()

const generatePick = (seed: number, knobs: DifficultyKnobs): ProblemInstance =>
  frameProblem(PICK, transitionQuestion(frameOfSeed(PASSAGES, seed), makeRng(mixSeed(seed, 0x73c2))), seed, knobs)

function progress(): ProgressInfo {
  return { stage: 0, total: 1, label: 'Say how the ideas connect, and choose the word that shows it', anchorIndex: -1, path: 'none' }
}

export const rwTransitionsModule: ModuleDef = {
  id: 'rwTransitions' as ModuleId,
  subject: 'English',
  title: 'Transitions: connecting ideas',
  blurb: 'Say how two ideas connect (contrast, result, example, addition, order in time, and more), and choose the word that shows it.',
  order: 49,
  templates: [
    {
      id: 'rt.pick',
      title: PICK.title,
      description: 'Decide whether a new sentence turns against, results from, illustrates, adds to, repeats, or follows the one before it.',
      version: SATRW_GEN_VERSION,
      knobs: [],
      generate: generatePick,
    },
  ],
  ruleCards: RULE_CARDS,
  progress,
  nextStep: () => null,
}

registerModule(rwTransitionsModule)
