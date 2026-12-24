import { registerModule } from '@/content/registry'
import type { DifficultyKnobs, ModuleDef, ProblemInstance, ProgressInfo, RuleCard, RuleCardId } from '@/content/types'
import { CONVENTIONS_QUESTION } from '@/content/sat/items/rw/language'
import { FORM_FRAMES } from '@/content/sat/items/rw/rw.form.frames'
import type { ModuleId } from '@/shared/types'
import { frameOfSeed, frameProblem, SATRW_GEN_VERSION, type FrameProblemSpec } from './frameProblem'

const R_AGREE = 'rc.rw.agree' as RuleCardId
const R_PRONOUN = 'rc.rw.pronoun' as RuleCardId

const RULE_CARDS: RuleCard[] = [
  {
    id: R_AGREE,
    title: 'The main verb: number and time',
    body: 'A verb agrees with its subject, not with a noun that happens to stand closer to it. Take out the words between them ("of the flower pictures") and see what is left. In a sentence that opens with a place, the subject comes after the verb. Every sentence needs one main verb: an -ing word alone, or "to" and a verb, cannot be it. The time of the verb follows the dates and the other verbs around it.',
  },
  {
    id: R_PRONOUN,
    title: 'Pronouns and owners',
    body: 'Find the noun that a pronoun stands for. One thing takes "it" and "its", and more than one takes "they" and "their". "It\'s" means "it is" and "they\'re" means "they are"; neither shows belonging. For nouns, one owner takes \'s ("the weaver\'s designs"), several owners take s\' ("the doctors\' notebooks"), and a plain plural has no apostrophe.',
  },
]

const practice = (kinds: readonly string[]) => FORM_FRAMES.filter((f) => f.pool === 'practice' && kinds.includes(f.kind))

const AGREE: FrameProblemSpec = {
  moduleId: 'rwFormSense',
  templateId: 'rf.agree',
  title: 'The main verb: number and time',
  prompt: CONVENTIONS_QUESTION,
  ruleCard: R_AGREE,
  salt: 0x72a1,
  nudges: {
    agree: 'Ask who or what does this. Is that one thing or more than one?',
    finite: 'Take out the parts between commas. Does what is left already have a main verb?',
    tense: 'Look for a date or another verb that tells you the time.',
  },
}
const AGREE_FRAMES = practice(Object.keys(AGREE.nudges))

const PRONOUN: FrameProblemSpec = {
  moduleId: 'rwFormSense',
  templateId: 'rf.pronoun',
  title: 'Pronouns and owners',
  prompt: CONVENTIONS_QUESTION,
  ruleCard: R_PRONOUN,
  salt: 0x72a2,
  nudges: {
    pronoun: 'Ask whose it is. Is that noun singular or plural?',
    possess: 'Ask what belongs to whom, and how many owners there are.',
  },
}
const PRONOUN_FRAMES = practice(Object.keys(PRONOUN.nudges))

const generateAgree = (seed: number, knobs: DifficultyKnobs): ProblemInstance => frameProblem(AGREE, frameOfSeed(AGREE_FRAMES, seed), seed, knobs)
const generatePronoun = (seed: number, knobs: DifficultyKnobs): ProblemInstance => frameProblem(PRONOUN, frameOfSeed(PRONOUN_FRAMES, seed), seed, knobs)

function progress(): ProgressInfo {
  return { stage: 0, total: 1, label: 'Choose the form that fits its subject, its noun, and its time', anchorIndex: -1, path: 'none' }
}

export const rwFormSenseModule: ModuleDef = {
  id: 'rwFormSense' as ModuleId,
  subject: 'English',
  title: 'Form, structure, and sense: agreement',
  blurb: 'Match verbs to their real subjects and times, and match pronouns and apostrophes to the nouns they belong to.',
  order: 51,
  templates: [
    {
      id: 'rf.agree',
      title: AGREE.title,
      description: 'Match the main verb to its real subject and not to a closer noun, and keep it in the time that the text sets.',
      version: SATRW_GEN_VERSION,
      knobs: [],
      generate: generateAgree,
    },
    {
      id: 'rf.pronoun',
      title: PRONOUN.title,
      description: 'Choose its or their by the noun behind it, and place apostrophes by the number of owners.',
      version: SATRW_GEN_VERSION,
      knobs: [],
      generate: generatePronoun,
    },
  ],
  ruleCards: RULE_CARDS,
  progress,
  nextStep: () => null,
}

registerModule(rwFormSenseModule)
