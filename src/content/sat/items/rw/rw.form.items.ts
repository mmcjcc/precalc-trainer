import '@/content/modules/satrw/formSense'
import { defineSatItems } from '../../define'
import { legacyTemplate } from './legacy'

const question = 'Which choice makes the text correct in standard written English?'

export default defineSatItems({
  skill: 'rw.form',
  templates: [
    legacyTemplate({ id: 'rw.form.agree', moduleId: 'rwFormSense', templateId: 'rf.agree', title: 'The verb and its subject', question }),
    legacyTemplate({ id: 'rw.form.pronoun', moduleId: 'rwFormSense', templateId: 'rf.pronoun', title: 'The pronoun and its noun', question }),
  ],
})
