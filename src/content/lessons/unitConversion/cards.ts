import type { RuleCard } from '@/content/types'

/** Letters and words, besides the numbers that are the rule itself: the powers of the prefixes, 273, 32 and 1.8. */
export const CARDS: RuleCard[] = [
  {
    id: 'ms-prefixes',
    title: 'What the prefixes stand for',
    body: 'A prefix is a power of ten beside the base unit (m, g, L or s): mega, M = 10⁶; kilo, k = 10³; deci, d = 10⁻¹; centi, c = 10⁻²; milli, m = 10⁻³; micro, µ = 10⁻⁶; nano, n = 10⁻⁹. Put the power in place of the prefix and you are in the base unit. From one prefix to another, go through the base unit.',
    example: 'a kg = a × 10³ g; b µm = b × 10⁻⁶ m',
  },
  {
    id: 'ms-factors',
    title: 'A conversion factor equals one',
    body: 'The top and the bottom of a conversion factor are the same amount in two units, so multiplying by it changes the unit and not the size. Put the unit you want to lose on the opposite side of the fraction, so that it cancels. A rate has two units, and each one needs its own factor. On a TI-84, type a power of ten with 2nd and the comma key (EE).',
    example: 'x km/h × (m in a km) ÷ (s in an h) = y m/s',
  },
  {
    id: 'ms-powers',
    title: 'Squares and cubes',
    body: 'A square unit holds the length twice and a cubic unit holds it three times. So the factor for the length is squared or cubed together with its unit.',
    example: 'with f of the small unit in the large one: f² of the small squares fill a large square, and f³ of the small cubes fill a large cube',
  },
  {
    id: 'ms-density',
    title: 'Density',
    body: 'Density is mass divided by volume: how much mass sits in one unit of space. An object under water lifts the level by its own volume, so take the level after minus the level before. A block has the volume length × width × height. An object that is less dense than water floats, and one that is denser sinks.',
    example: 'D = m ÷ V, so m = D × V and V = m ÷ D',
  },
  {
    id: 'ms-temperature',
    title: 'Three scales',
    body: 'Kelvin starts at the lowest temperature there is, so a reading in kelvins is 273 more than in degrees Celsius. Fahrenheit has smaller degrees and a shifted zero. The shifts belong to readings only: a change of one kelvin is the same as a change of one degree Celsius, and that is a change of 1.8 degrees Fahrenheit.',
    example: 'K = °C + 273 and °F = 1.8 × °C + 32',
  },
  {
    id: 'ms-accuracy',
    title: 'Accuracy, precision and percent error',
    body: 'Accuracy is how close you come to the accepted value. Precision is how close your trials are to each other. You can have one, both or none of them. Percent error compares the difference with the accepted value, and a negative one means that you came out too low.',
    example: 'percent error = (measured − accepted) ÷ accepted × 100',
  },
]
