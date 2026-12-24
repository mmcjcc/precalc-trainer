import '@/content/modules/satrw/boundaries'
import { defineSatItems } from '../../define'
import { legacyTemplate } from './legacy'

const question = 'Which choice makes the text correct in standard written English?'

export default defineSatItems({
  skill: 'rw.boundaries',
  templates: [
    legacyTemplate({ id: 'rw.boundaries.join', moduleId: 'rwBoundaries', templateId: 'rb.join', title: 'Between two sentences', question }),
    legacyTemplate({ id: 'rw.boundaries.inside', moduleId: 'rwBoundaries', templateId: 'rb.inside', title: 'Commas inside a sentence', question }),
  ],
})
