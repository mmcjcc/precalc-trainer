import { registerModule } from '@/content/registry'
import type { DifficultyKnobs, ModuleDef, ProblemInstance, ProgressInfo, RuleCard, RuleCardId } from '@/content/types'
import { CONVENTIONS_QUESTION } from '@/content/sat/items/rw/language'
import { BOUNDARY_FRAMES } from '@/content/sat/items/rw/rw.boundaries.frames'
import type { ModuleId } from '@/shared/types'
import { frameOfSeed, frameProblem, SATRW_GEN_VERSION, type FrameProblemSpec } from './frameProblem'

const R_JOIN = 'rc.rw.join' as RuleCardId
const R_INSIDE = 'rc.rw.inside' as RuleCardId

const RULE_CARDS: RuleCard[] = [
  {
    id: R_JOIN,
    title: 'Joining the parts of a sentence',
    body: 'Two complete sentences can be joined with a period, with a semicolon, or with a comma and a joining word (for, and, nor, but, or, yet, so). A comma alone is a comma splice, and no mark at all is a run-on. "However" and "therefore" are not joining words: put a period or a semicolon on one side of them. A part that cannot stand alone (it opens with "because" or "although", or it has only an -ing word) never stands between two strong marks. A colon needs a complete sentence before it, and it announces a list or an explanation.',
  },
  {
    id: R_INSIDE,
    title: 'Marks inside a sentence: in pairs, or not at all',
    body: 'Extra information in the middle of a sentence closes with the mark that opened it: two commas, two dashes, or two parentheses. A name takes no commas when it tells which person is meant ("the scientist Marie Curie"), and it takes two when the words before it already fit one person only. Never put a single comma between a subject and its verb. When the items of a list have commas inside them, semicolons stand between the items.',
  },
]

const practice = (kinds: readonly string[]) => BOUNDARY_FRAMES.filter((f) => f.pool === 'practice' && kinds.includes(f.kind))

const JOIN: FrameProblemSpec = {
  moduleId: 'rwBoundaries',
  templateId: 'rb.join',
  title: 'Joining the parts of a sentence',
  prompt: CONVENTIONS_QUESTION,
  ruleCard: R_JOIN,
  salt: 0x71b1,
  nudges: {
    join: 'Read the words before the border and the words after it. Can each side stand alone as a sentence?',
    depend: 'Look for a word such as "because" or "although". Can the part that it opens stand alone?',
    tail: 'Find the subject and the main verb on each side of the border.',
    colon: 'Stop just before the border. Is the sentence complete there?',
    link: 'Find the two complete sentences, and ask which one of them turns against what came before.',
  },
}
const JOIN_FRAMES = practice(Object.keys(JOIN.nudges))

const INSIDE: FrameProblemSpec = {
  moduleId: 'rwBoundaries',
  templateId: 'rb.inside',
  title: 'Marks inside a sentence',
  prompt: CONVENTIONS_QUESTION,
  ruleCard: R_INSIDE,
  salt: 0x71b2,
  nudges: {
    inside: 'Which words are extra and could be taken out? Those need a mark on each side.',
    pair: 'Find the mark that opens the extra information, and look for its partner.',
    none: 'Find the subject and its verb. Does anything really come between them?',
    list: 'Count the items of the list, and look for the commas inside them.',
  },
}
const INSIDE_FRAMES = practice(Object.keys(INSIDE.nudges))

const generateJoin = (seed: number, knobs: DifficultyKnobs): ProblemInstance => frameProblem(JOIN, frameOfSeed(JOIN_FRAMES, seed), seed, knobs)
const generateInside = (seed: number, knobs: DifficultyKnobs): ProblemInstance => frameProblem(INSIDE, frameOfSeed(INSIDE_FRAMES, seed), seed, knobs)

function progress(): ProgressInfo {
  return { stage: 0, total: 1, label: 'Choose the marks that make the sentence correct', anchorIndex: -1, path: 'none' }
}

export const rwBoundariesModule: ModuleDef = {
  id: 'rwBoundaries' as ModuleId,
  subject: 'English',
  title: 'Boundaries: joining and punctuating clauses',
  blurb: 'Join complete sentences and the parts that lean on them, and set off extra information with marks in pairs.',
  order: 50,
  templates: [
    {
      id: 'rb.join',
      title: JOIN.title,
      description: 'Choose the period, semicolon, comma, or colon that belongs between two parts, and avoid comma splices, run-ons, and fragments.',
      version: SATRW_GEN_VERSION,
      knobs: [],
      generate: generateJoin,
    },
    {
      id: 'rb.inside',
      title: INSIDE.title,
      description: 'Close extra information with the mark that opened it, and keep single commas away from the subject and its verb.',
      version: SATRW_GEN_VERSION,
      knobs: [],
      generate: generateInside,
    },
  ],
  ruleCards: RULE_CARDS,
  progress,
  nextStep: () => null,
}

registerModule(rwBoundariesModule)
