/** One mistake of the right-triangle questions that no list has yet. */
import { defineSatSlips } from '../../define'

export default defineSatSlips({
  wave: 1,
  slips: [
    {
      id: 'st_special_triangle',
      species: 'spin',
      title: 'A shortcut for one triangle only',
      lesson: 'A leg is half of the hypotenuse only in a 30-60-90 triangle. When no angle is given, use a² + b² = c².',
      example: 'hypotenuse 10, one leg 6: the other leg is 10 ÷ 2 = 5 ✗ → √(100 − 36) = 8',
    },
  ],
})
