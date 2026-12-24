import type { RuleCard } from '@/content/types'
import { CARD_TEXTS } from '../geoRoundSolids/cards'

/** Letters and words only: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  {
    id: 'gss-joined',
    title: 'Joined solids',
    body: 'Split the solid into pieces you know: cylinders, cones, hemispheres. For the volume, add the volumes of the pieces. For the outside area, add only what you could paint. The faces where two pieces touch are inside and do not count.',
    example: 'a cone on a cylinder: the volume is cylinder + cone, and the outside is the two curved sides, plus the bottom if it is asked for',
  },
  {
    id: 'gss-hole',
    title: 'Holes and empty space',
    body: 'Find the volume of the outer solid as if it were full. For a rectangular block, that is its length times its width times its thickness. Then subtract the volume of the hole, or of the solid that sits inside. A plain number and a number times π are not like terms, so such an answer keeps two terms.',
    example: 'outer volume m, hole nπ: what is left is m − nπ',
  },
  {
    id: 'gss-similar',
    title: 'Similar solids',
    body: 'All matching lengths have the same ratio, the scale factor. Areas have that ratio squared, and volumes have it cubed. Going back, reduce the ratio of the areas and take square roots, or reduce the ratio of the volumes and take cube roots. Then go on from the lengths.',
    example: 'lengths j to k: areas j² to k², volumes j³ to k³',
  },
  {
    id: 'gss-cut',
    title: 'Cutting the top off',
    body: 'A plane parallel to the base cuts off a small solid that is similar to the whole one. Its scale factor is the small height to the whole height, both measured from the point on top. The piece below is what remains of the whole volume when the small one is taken away.',
    example: 'small to whole j³ to k³: the piece below is k³ − j³ of the same parts',
  },
  {
    id: 'gss-check',
    title: 'Are they similar?',
    body: 'Divide, do not subtract. Work out the ratio of the radii and the ratio of the heights, in the same order. The solids are similar when the two ratios are equal, and only then.',
    example: 'radii r and R, heights h and H: similar when r to R equals h to H',
  },
  { id: 'gss-cylinder-lateral', ...CARD_TEXTS.cylinderLateral },
  { id: 'gss-cylinder-volume', ...CARD_TEXTS.cylinderVolume },
  { id: 'gss-cone-areas', ...CARD_TEXTS.coneAreas },
  { id: 'gss-cone-volume', ...CARD_TEXTS.coneVolume },
  { id: 'gss-sphere', ...CARD_TEXTS.sphere },
  { id: 'gss-hemisphere', ...CARD_TEXTS.hemisphere },
]
