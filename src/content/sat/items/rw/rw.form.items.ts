/** Form, structure and sense: verbs, pronouns, owners, opening phrases and lists. The sentences are in rw.form.frames.ts. */
import { defineSatItems } from '../../define'
import type { SatLevel } from '../../types'
import { languageTemplate } from './language'
import { FORM_FRAMES as frames } from './rw.form.frames'

const template = (id: string, title: string, levels: SatLevel[], version = 1) => languageTemplate({ id: `rw.form.${id}`, version, title, levels, frames })

export default defineSatItems({
  skill: 'rw.form',
  templates: [
    template('agree', 'The verb and its subject', [1, 2, 3], 2),
    template('pronoun', 'The pronoun and its noun', [1, 2], 2),
    template('modifier', 'What an opening phrase describes', [2, 3]),
    template('tense', 'The time of the verb', [2, 3]),
    template('finite', 'The main verb', [2, 3]),
    template('possess', 'Plurals and owners', [2, 3]),
    template('parallel', 'Lists that keep one form', [2, 3]),
  ],
})
