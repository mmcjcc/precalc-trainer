import type { RuleCard } from '@/content/types'

/** Letters only: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  { id: 'vec-component', title: 'From one point to another', body: 'The vector from P to Q is Q minus P: subtract the starting point from the ending point, coordinate by coordinate.', example: 'From P(a, b) to Q(c, d): ⟨c − a, d − b⟩' },
  { id: 'vec-magnitude', title: 'The length of a vector', body: 'The components are the legs of a right triangle and the vector is the hypotenuse. Square both components, add, and take the square root.', example: '|⟨a, b⟩| = √(a² + b²)' },
  { id: 'vec-unit', title: 'The unit vector', body: 'Divide a vector by its own length. The direction stays the same, and the length becomes one.', example: 'v/|v| = ⟨a/|v|, b/|v|⟩' },
  { id: 'vec-combine', title: 'Multiples and sums', body: 'A number in front of a vector multiplies both components. Add and subtract vectors component by component. A minus sign in front of a vector reaches both of its components.', example: 'm⟨a, b⟩ − n⟨c, d⟩ = ⟨ma − nc, mb − nd⟩' },
  { id: 'vec-direction', title: 'The direction angle', body: 'The tangent of the direction angle is the second component over the first. The inverse tangent knows only directions to the right, so plot the vector and fix the quadrant: pointing left, add a half turn; pointing down and to the right, add a full turn.', example: 'tan θ = b/a for ⟨a, b⟩' },
  { id: 'vec-components-from-angle', title: 'Components from size and angle', body: 'The first component goes with the cosine of the direction angle and the second with the sine. Their signs come from the quadrant.', example: 'v = ⟨|v| cos θ, |v| sin θ⟩' },
  { id: 'vec-resultant', title: 'Adding forces and velocities', body: 'Break every force or velocity into its two components and add those. Then find the size and the direction of the total. Sizes add up directly only when everything points the same way.', example: 'r = ⟨a + c, b + d⟩ for ⟨a, b⟩ and ⟨c, d⟩' },
  { id: 'vec-bearing', title: 'Bearings and wind', body: 'A bearing starts at north and turns clockwise, so sine gives east and cosine gives north. A wind is named for where it comes from, and it pushes the other way.', example: 'east = s sin β, north = s cos β, tan β = east/north' },
  { id: 'vec-dot', title: 'The dot product', body: 'Multiply matching components and add the two products, with their signs. The answer is a number, not a vector.', example: '⟨a, b⟩ · ⟨c, d⟩ = ac + bd' },
  { id: 'vec-angle', title: 'The angle between two vectors', body: 'The dot product divided by both magnitudes is the cosine of the angle. A negative dot product means the angle is wider than a right angle.', example: 'cos θ = (u · v)/(|u||v|)' },
  { id: 'vec-orthogonal', title: 'Perpendicular or parallel', body: 'Two vectors are perpendicular (orthogonal) exactly when the dot product is zero. They are parallel exactly when the components are in the same ratio.', example: 'perpendicular: ac + bd = 0; parallel: a/c = b/d' },
  { id: 'vec-projection', title: 'The projection of u onto v', body: 'The projection of u onto v is the shadow of u on the line of v. Divide the dot product by the square of the length of v, then multiply v by that number. What is left of u is perpendicular to v.', example: '((u · v)/|v|²)v' },
  { id: 'vec-work', title: 'Work', body: 'Only the part of a force along the motion does work. That part is the force times the cosine of the angle between the force and the motion.', example: 'W = F d cos θ' },
]
