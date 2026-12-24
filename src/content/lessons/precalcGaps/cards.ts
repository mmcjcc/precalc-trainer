import type { RuleCard } from '@/content/types'

// Letters only: a number on a card could be some problem's answer.

export const ZERO_CARDS: RuleCard[] = [
  { id: 'pz-all', title: 'Finding every zero', body: 'Test the possible rational zeros. Divide the polynomial by the factor of each one that works, until a quadratic is left. Then solve that quadratic, with the quadratic formula if it does not factor. A polynomial of degree n has n zeros, counted with repeats.', example: 'f(x) = (x − r)(x² + bx + c): the zeros are r and both solutions of x² + bx + c = 0' },
  { id: 'pz-pairs', title: 'Non-real zeros come in pairs', body: 'When every coefficient is real, a non-real zero always brings its conjugate with it. So non-real zeros come two at a time.', example: 'a + bi is a zero, so a − bi is a zero' },
]

export const COOLING_CARDS: RuleCard[] = [
  { id: 'em-cooling', title: 'Cooling and warming', body: 'It is the difference from the surroundings that decays, not the temperature itself. Subtract S from the temperatures first, work with the differences, and add S back at the very end. Something cold has a negative difference, and it decays in the same way.', example: '(T − S)/(T₀ − S) = e^(−kt), so k = −ln((T − S)/(T₀ − S))/t' },
]

export const SPEED_CARDS: RuleCard[] = [
  { id: 'am-speed', title: 'Angular and linear speed', body: 'Angular speed ω says how many radians the wheel turns through in each unit of time. One revolution is 2π radians. The linear speed of a point on the wheel is its distance from the center times the angular speed in radians.', example: 'ω = n · 2π for n revolutions, and v = rω' },
  { id: 'am-units', title: 'Changing the units of a speed', body: 'Write each change of units as a fraction whose top and bottom are the same amount, such as an hour over the minutes in it. Turn each fraction so that the unit you want to lose cancels.', example: '(feet per minute) · (minutes per hour) · (miles per foot) = miles per hour' },
]

export const BEARING_CARDS: RuleCard[] = [
  { id: 'ot-bearing', title: 'The angle where a trip turns', body: 'A bearing starts at north and turns clockwise. Draw a north line at both ends of the first leg. Going straight on would keep the bearing, and the way back points a half turn the other way. So the angle of the triangle at the turn is a half turn minus the change of bearing.', example: 'angle at the turn = 180° − (change of bearing)' },
  { id: 'ot-sighting', title: 'Two observers, one distant point', body: 'The known side joins the observers, and the angle across from it is the one at the distant point. Find that angle first. Then use the law of sines, each side with the angle across from it.', example: 'C = 180° − A − B, and b = c · sin B / sin C' },
]
