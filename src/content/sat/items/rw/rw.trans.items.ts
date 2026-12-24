/** Transitions: the word that shows how two ideas connect. The passages and their tags are in rw.trans.frames.ts. */
import { defineSatItems } from '../../define'
import type { SatLevel, SatTemplate } from '../../types'
import { frameDraft, pickByKey, TRANSITIONS_QUESTION } from './language'
import { TRANSITION_FRAMES, transitionQuestion } from './rw.trans.frames'

function template(kind: 'pick' | 'link', title: string, levels: SatLevel[], version: number, practiceOnly?: true): SatTemplate {
  const mine = TRANSITION_FRAMES.filter((f) => f.kind === kind)
  return {
    id: `rw.trans.${kind}`,
    version,
    title,
    levels,
    formats: ['mc'],
    ...(practiceOnly && { practiceOnly }),
    // By key, so that a list that grows later leaves saved questions alone.
    make: (rng, level, _format, pool) => frameDraft(transitionQuestion(pickByKey(mine.filter((f) => f.pool === pool && f.level === level), rng), rng), TRANSITIONS_QUESTION),
  }
}

export default defineSatItems({
  skill: 'rw.trans',
  templates: [
    template('pick', 'The transition between two sentences', [1, 2], 3, true),
    template('link', 'The transition in a longer text', [1, 2, 3], 2),
  ],
})
