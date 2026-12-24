import '@/content/modules/satrw/transitions'
import { defineSatItems } from '../../define'
import { legacyTemplate } from './legacy'

export default defineSatItems({
  skill: 'rw.trans',
  templates: [
    legacyTemplate({
      id: 'rw.trans.pick',
      moduleId: 'rwTransitions',
      templateId: 'rt.pick',
      title: 'The transition between two sentences',
      question: 'Which transition fits the way these ideas connect?',
    }),
  ],
})
