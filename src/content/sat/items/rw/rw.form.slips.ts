/** One mistake of the form questions that the shared list does not have: the reverse of rw_nonfinite. */
import { defineSatSlips } from '../../define'

export default defineSatSlips({
  wave: 1,
  slips: [
    {
      id: 'rw_extra_verb',
      species: 'clause',
      title: 'The main verb is already there',
      lesson: 'Find the main verb first. When the sentence has one, a part that only adds how or why takes a describing form, often one that ends in -ing.',
      example: 'The cook, tasted the soup, added salt. ✗ → The cook, tasting the soup, added salt.',
    },
  ],
})
