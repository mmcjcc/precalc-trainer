/** One mistake of the synthesis questions that the shared list does not have. */
import { defineSatSlips } from '../../define'

export default defineSatSlips({
  wave: 1,
  slips: [
    {
      id: 'rw_half_goal',
      species: 'clause',
      title: 'Only part of what the student wants',
      lesson: 'A goal often asks for two things at once: a difference and what it is about, or a comparison and both subjects. Check off every part of it.',
      example: 'Goal: a difference in how two instruments are built. “They come from different countries” ✗ → “One has strings, and the other has metal tines”',
    },
  ],
})
