import type { RuleCard } from '@/content/types'

/** Letters only: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  { id: 'zt-plane', title: 'A complex number is a point', body: 'In the complex plane the number a + bi is the point (a, b). The real part goes across and the imaginary part goes up. A real number lies on the horizontal axis, and a multiple of i lies on the vertical one.', example: 'a + bi is the point (a, b)' },
  { id: 'zt-modulus', title: 'The modulus', body: 'The modulus is the distance from zero to the point. The real part and the imaginary part are the legs of a right triangle, and the modulus is its hypotenuse. The i itself is not squared.', example: 'r = |a + bi| = √(a² + b²)' },
  { id: 'zt-argument', title: 'The argument', body: 'The argument is the angle from the positive real axis, counterclockwise, to the point. Its tangent is the imaginary part over the real part, but the inverse tangent knows only directions to the right. Plot the point and choose the angle in its quadrant.', example: 'tan θ = b/a, with θ in the quadrant of (a, b)' },
  { id: 'zt-form', title: 'Two ways to write one number', body: 'The cosine gives the real part and the sine gives the imaginary part. The modulus multiplies both of them.', example: 'a = r cos θ, b = r sin θ, so a + bi = r(cos θ + i sin θ)' },
  { id: 'zt-product', title: 'Multiplying in trig form', body: 'Multiply the moduli and add the arguments. If the angle passes a whole turn, take the whole turn off.', example: 'r(cos α + i sin α) · s(cos β + i sin β) = rs(cos(α + β) + i sin(α + β))' },
  { id: 'zt-quotient', title: 'Dividing in trig form', body: 'Divide the moduli, and subtract the argument of the bottom from the argument of the top. If the angle comes out negative, add a whole turn.', example: 'z/w has modulus r/s and argument α − β' },
  { id: 'zt-power', title: 'De Moivre’s theorem', body: 'A power is a product of equal factors. So raise the modulus to the power, multiply the argument by the exponent, and then take off whole turns.', example: '(r(cos θ + i sin θ))ⁿ = rⁿ(cos nθ + i sin nθ)' },
  { id: 'zt-roots', title: 'Finding every nth root', body: 'Undo De Moivre’s theorem: take the nth root of the modulus and divide the argument by n. That is the first root. The others follow at equal steps around a whole turn.', example: 'arguments: θ/n, then θ/n + 360°/n, and so on' },
  { id: 'zt-circle', title: 'The roots make a regular polygon', body: 'All n roots have the same modulus, so they lie on one circle around zero. They share the whole turn equally: for n larger than two they are the corners of a regular polygon.', example: 'n roots, each 360°/n from the next' },
]
