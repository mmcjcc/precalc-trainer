import type { RuleCard } from '@/content/types'

/**
 * Letters and words only: a number on a card could be some problem's answer. geoSimilarSolids opens some of the same cards
 * under its own ids.
 */
export const CARD_TEXTS = {
  cylinderLateral: {
    title: 'Cylinder: lateral area',
    body: 'Cut the curved side from top to bottom and unroll it. It is a rectangle: one side is the height of the cylinder, and the other is the distance around the base, which is π times the diameter. Going back from the lateral area, divide by the distance around the base to get the height.',
    example: 'radius r, height h: the lateral area is π times twice r, times h',
  },
  cylinderTotal: {
    title: 'Cylinder: total area',
    body: 'The total area is the curved side plus two circles, the bottom and the top. Going back from the total area, take both circles away first. What is left is the side.',
    example: 'lateral area L, radius r: the total area is L plus two times πr²',
  },
  cylinderVolume: {
    title: 'Cylinder: volume',
    body: 'The volume is the area of the base times the height. The base is a circle, so its area takes the radius squared. Going back from the volume, divide by what you know. If r² is left, take the square root.',
    example: 'radius r, height h: the volume is πr² times h',
  },
  coneSlant: {
    title: 'Cone: slant height',
    body: 'The radius, the height and the slant height of a cone make a right triangle. The right angle is at the center of the base, so the slant height is the hypotenuse, the longest of the three.',
    example: 'radius r, height h, slant height s: s² = r² + h²',
  },
  coneAreas: {
    title: 'Cone: lateral and total area',
    body: 'The lateral area of a cone is π times the radius times the slant height. The slant height runs along the side; the height runs through the inside and is not used here. For the total area, add the one circle at the bottom.',
    example: 'radius r, slant height s: the lateral area is πrs, and the total area is πrs + πr²',
  },
  coneVolume: {
    title: 'Cone: volume',
    body: 'A cone fills one third of the cylinder with the same base and the same height. The volume takes the height, straight up from the center, not the slant height. Going back from the volume, multiply by three first and then divide by the area of the base.',
    example: 'radius r, height h: the volume is one third of πr²h',
  },
  sphere: {
    title: 'Sphere: area and volume',
    body: 'The area of a sphere is as large as four circles with the same radius. The volume is four thirds of π times the radius cubed. An area takes r², a volume takes r³. Going back, undo the number in front and the π, then take the square root for r² or the cube root for r³.',
    example: 'radius r: the area is four times πr², and the volume is four thirds of πr³',
  },
  hemisphere: {
    title: 'Hemisphere',
    body: 'A hemisphere is half a sphere. Its volume is half the volume of the sphere. Its total area is half the area of the sphere plus the flat face, which is a circle with the same radius.',
    example: 'radius r: the curved part is two times πr², and the flat face is one more πr²',
  },
} as const satisfies Record<string, Omit<RuleCard, 'id'>>

export const CARDS: RuleCard[] = [
  { id: 'grs-cylinder-lateral', ...CARD_TEXTS.cylinderLateral },
  { id: 'grs-cylinder-total', ...CARD_TEXTS.cylinderTotal },
  { id: 'grs-cylinder-volume', ...CARD_TEXTS.cylinderVolume },
  { id: 'grs-cone-slant', ...CARD_TEXTS.coneSlant },
  { id: 'grs-cone-areas', ...CARD_TEXTS.coneAreas },
  { id: 'grs-cone-volume', ...CARD_TEXTS.coneVolume },
  { id: 'grs-sphere', ...CARD_TEXTS.sphere },
  { id: 'grs-hemisphere', ...CARD_TEXTS.hemisphere },
]
