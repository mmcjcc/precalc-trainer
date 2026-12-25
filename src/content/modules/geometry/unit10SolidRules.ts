/**
 * Rule cards for honors geometry Unit 10, first half: lateral area, total area and volume of right prisms and
 * regular pyramids. One card per idea, in our own words. No digits and no radical signs anywhere on a card, so no
 * card can show a generated answer.
 *
 * The module also opens cards it shares with Unit 9 (a rectangle, a triangle, an equilateral triangle, a regular
 * polygon, and the half a triangle takes), because a base area and a half left off or put on still open those.
 */
import type { RuleCard } from '@/content/types'
import type { GeoMistakeId } from './grade'
import { AREA_RULES, UNIT9_RULE_IDS } from './unit9Rules'

export const SOLID_RULE_IDS = {
  prismLateral: 'geo10-prism-lateral',
  prismTotal: 'geo10-prism-total',
  prismVolume: 'geo10-prism-volume',
  pyramidLateral: 'geo10-pyramid-lateral',
  pyramidTotal: 'geo10-pyramid-total',
  pyramidVolume: 'geo10-pyramid-volume',
  slant: 'geo10-slant',
  lateralEdge: 'geo10-lateral-edge',
  // Shared with the polygon module.
  half: UNIT9_RULE_IDS.half,
  rect: UNIT9_RULE_IDS.rect,
  triangle: UNIT9_RULE_IDS.triangle,
  regular: UNIT9_RULE_IDS.regular,
  equilateral: UNIT9_RULE_IDS.equilateral,
} as const

/** The nine mistakes this module adds, in the order of GEO_UNIT10_MISTAKE_IDS. */
export const SOLID_MISTAKE_IDS = [
  'geo_pyramid_volume_not_third',
  'geo_prism_volume_third',
  'geo_slant_for_height',
  'geo_height_for_slant',
  'geo_bases_left_off',
  'geo_prism_one_base',
  'geo_pyramid_two_bases',
  'geo_lateral_edge_for_slant',
  'geo_cube_edges_for_faces',
] as const satisfies readonly GeoMistakeId[]

/**
 * The nine new mistakes. Each opens the card for the formula that slip breaks.
 *
 * The Pythagorean slips (squares added, squares subtracted, the root not taken) are not listed here. The flow opens
 * GEO_RULE_FOR before the part's own card, and those three already open a Pythagorean card on Unit 7. A Unit 10 part
 * sets its own card to the slant-height card, which is what shows when the shared map has no entry.
 * Reused area ids keep the cards they already open.
 */
export const UNIT10_RULE_FOR: Partial<Record<GeoMistakeId, string>> = {
  geo_pyramid_volume_not_third: SOLID_RULE_IDS.pyramidVolume,
  geo_prism_volume_third: SOLID_RULE_IDS.prismVolume,
  geo_slant_for_height: SOLID_RULE_IDS.pyramidVolume,
  geo_height_for_slant: SOLID_RULE_IDS.pyramidLateral,
  geo_bases_left_off: SOLID_RULE_IDS.prismTotal,
  geo_prism_one_base: SOLID_RULE_IDS.prismTotal,
  geo_pyramid_two_bases: SOLID_RULE_IDS.pyramidTotal,
  geo_lateral_edge_for_slant: SOLID_RULE_IDS.lateralEdge,
  geo_cube_edges_for_faces: SOLID_RULE_IDS.prismTotal,
}

const PRISM_LATERAL: RuleCard = {
  id: SOLID_RULE_IDS.prismLateral,
  title: 'Lateral area of a right prism',
  body: 'The lateral area of a right prism is the perimeter of one base times the height of the prism. That is the area of the sides only, not the bases. Do not take half: the sides stand straight up, so the product is the whole lateral area.',
  example: 'perimeter p and height h → the lateral area is p times h',
}

const PRISM_TOTAL: RuleCard = {
  id: SOLID_RULE_IDS.prismTotal,
  title: 'Total area of a right prism',
  body: 'The total area of a prism is the lateral area plus the area of both bases. Leaving the bases out gives only the lateral area. Adding only one base leaves the other base off. A cube has six congruent square faces, so its total area is six times the area of one face; an edge is the square root of a sixth of that total.',
  example: 'lateral area L and base area B → the total area is L plus two times B',
}

const PRISM_VOLUME: RuleCard = {
  id: SOLID_RULE_IDS.prismVolume,
  title: 'Volume of a right prism',
  body: 'The volume of a right prism is the area of one base times the height. The third that a pyramid takes does not belong here: a prism fills the whole product. Going back from the volume, the height is the volume divided by the base area.',
  example: 'base area B and height h → the volume is B times h',
}

const PYRAMID_LATERAL: RuleCard = {
  id: SOLID_RULE_IDS.pyramidLateral,
  title: 'Lateral area of a regular pyramid',
  body: 'The lateral area of a regular pyramid is half the perimeter of the base times the slant height. The slant height is the height of a lateral face, from the midpoint of a base edge up to the apex. The height of the pyramid is shorter than that, and a lateral edge is longer. Leaving out the half doubles the lateral area.',
  example: 'perimeter p and slant height l → the lateral area is half of p times l',
}

const PYRAMID_TOTAL: RuleCard = {
  id: SOLID_RULE_IDS.pyramidTotal,
  title: 'Total area of a regular pyramid',
  body: 'The total area of a pyramid is the lateral area plus the area of its one base. A pyramid has one base, so adding two bases counts a base that is not there. Leaving the base out gives only the lateral area.',
  example: 'lateral area L and base area B → the total area is L plus B',
}

const PYRAMID_VOLUME: RuleCard = {
  id: SOLID_RULE_IDS.pyramidVolume,
  title: 'Volume of a regular pyramid',
  body: 'The volume of a pyramid is one third the area of the base times the height of the pyramid. The height is the perpendicular distance from the apex down to the base, not the slant height of a face. Leaving out the third makes the volume three times too big. Going back from the volume, multiply by three and then divide by the base area.',
  example: 'base area B and height h → the volume is one third of B times h',
}

const SLANT: RuleCard = {
  id: SOLID_RULE_IDS.slant,
  title: 'Slant height of a regular pyramid',
  body: 'In a regular pyramid the slant height, the height, and the apothem of the base form a right triangle. The slant height is the hypotenuse. The apothem reaches the middle of a side; the radius of the base reaches a vertex and is longer, so it is not the apothem. Add the squares of the two legs and take the square root. Subtracting the squares, or stopping before the root, does not give the length. When the slant height is known and the height is not, the height is a leg: subtract the square of the apothem from the square of the slant height, then take the square root.',
  example: 'height h and apothem a → the slant height is the square root of h squared plus a squared',
}

const LATERAL_EDGE: RuleCard = {
  id: SOLID_RULE_IDS.lateralEdge,
  title: 'A lateral edge of a regular pyramid',
  body: 'A lateral edge of a regular pyramid runs from the apex to a vertex of the base. It, the slant height, and half a base edge form a right triangle, with the lateral edge as the hypotenuse. The slant height is not that edge: the slant height meets the base at the middle of a side, and the edge is longer. Using the edge in place of the slant height makes the lateral area too big.',
  example: 'slant height l and base edge s → the lateral edge is the square root of l squared plus the square of half of s',
}

const shared = (id: string): RuleCard => {
  const card = AREA_RULES.find((c) => c.id === id)
  if (!card) throw new Error(`no shared card ${id}`)
  return card
}

export const SOLID_RULES: RuleCard[] = [
  PRISM_LATERAL,
  PRISM_TOTAL,
  PRISM_VOLUME,
  PYRAMID_LATERAL,
  PYRAMID_TOTAL,
  PYRAMID_VOLUME,
  SLANT,
  LATERAL_EDGE,
  shared(SOLID_RULE_IDS.half),
  shared(SOLID_RULE_IDS.rect),
  shared(SOLID_RULE_IDS.triangle),
  shared(SOLID_RULE_IDS.regular),
  shared(SOLID_RULE_IDS.equilateral),
]
