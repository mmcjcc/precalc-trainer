/**
 * Rule cards for honors geometry Unit 11, module geoCoordinate: dividing a segment, centroids, vectors,
 * figures on the coordinate plane, and classifying quadrilaterals from their vertices. One card per idea,
 * in our own words. No digits and no radical signs anywhere on a card, so no card can show a generated answer.
 */
import type { RuleCard } from '@/content/types'
import type { GeoMistakeId } from './grade'

export const COORDINATE_RULE_IDS = {
  partition: 'geo11-partition',
  centroid: 'geo11-centroid',
  vectorForm: 'geo11-vector-form',
  vectorMag: 'geo11-vector-mag',
  vectorRel: 'geo11-vector-rel',
  planePerim: 'geo11-plane-perim',
  planeArea: 'geo11-plane-area',
  quadClassify: 'geo11-quad-classify',
} as const

/** The nine new mistakes this module adds, in the order of GEO_UNIT11_MISTAKE_IDS. */
export const COORDINATE_MISTAKE_IDS = [
  'geo_partition_part_ratio',
  'geo_partition_wrong_end',
  'geo_centroid_div_two',
  'geo_vector_reversed',
  'geo_magnitude_no_root',
  'geo_magnitude_added',
  'geo_vector_perp_sign',
  'geo_coord_quad_less_specific',
  'geo_coord_quad_one_pair',
] as const satisfies readonly GeoMistakeId[]

export const UNIT11_COORDINATE_RULE_FOR: Partial<Record<GeoMistakeId, string>> = {
  geo_partition_part_ratio: COORDINATE_RULE_IDS.partition,
  geo_partition_wrong_end: COORDINATE_RULE_IDS.partition,
  geo_centroid_div_two: COORDINATE_RULE_IDS.centroid,
  geo_vector_reversed: COORDINATE_RULE_IDS.vectorForm,
  geo_magnitude_no_root: COORDINATE_RULE_IDS.vectorMag,
  geo_magnitude_added: COORDINATE_RULE_IDS.vectorMag,
  geo_vector_perp_sign: COORDINATE_RULE_IDS.vectorRel,
  geo_coord_quad_less_specific: COORDINATE_RULE_IDS.quadClassify,
  geo_coord_quad_one_pair: COORDINATE_RULE_IDS.quadClassify,
}

const PARTITION: RuleCard = {
  id: COORDINATE_RULE_IDS.partition,
  title: 'Dividing a segment in a given ratio',
  body: 'A point P on segment AB with AP to PB equal to m to n splits the segment into m plus n equal shares, with m shares from A to P. Multiply each change from A to B by m over the sum m plus n, then add that step to A.',
  example: 'from A to B in ratio m to n → A plus (m over m plus n) times (B minus A)',
}

const CENTROID: RuleCard = {
  id: COORDINATE_RULE_IDS.centroid,
  title: 'Centroid of a triangle',
  body: 'The centroid of a triangle is the point where its three medians meet. Its x-coordinate is the average of the three vertices’ x-coordinates, and its y-coordinate is the average of the three vertices’ y-coordinates: add all three and divide by three.',
  example: 'vertices A, B, and C → sum of x-coordinates over three, sum of y-coordinates over three',
}

const VECTOR_FORM: RuleCard = {
  id: COORDINATE_RULE_IDS.vectorForm,
  title: 'Vector components and operations',
  body: 'The component form of the vector from starting point A to ending point B subtracts A from B: ending coordinate minus starting coordinate for both x and y. To add two vectors, add their matching components. To scale a vector by a number k, multiply both components by k.',
  example: 'from A to B → terminal minus initial; sum adds matching components; scalar multiplies both',
}

const VECTOR_MAG: RuleCard = {
  id: COORDINATE_RULE_IDS.vectorMag,
  title: 'Magnitude of a vector',
  body: 'The magnitude of a vector ⟨a, b⟩ is its length: square each component, add the two squares, and take the square root of that sum. Simplify the radical when a perfect-square factor can be pulled out.',
  example: 'vector ⟨a, b⟩ → the radical of the sum of the second powers of a and b',
}

const VECTOR_REL: RuleCard = {
  id: COORDINATE_RULE_IDS.vectorRel,
  title: 'Parallel and perpendicular vectors',
  body: 'Two nonzero vectors are parallel when one is a nonzero scalar multiple of the other, which matches having the same slope. They are perpendicular when their slopes are negative reciprocals (or one is horizontal and the other vertical), which matches their dot product a·c plus b·d being zero. Otherwise they are neither.',
  example: 'check proportional components for same direction, or zero dot product for a right angle → classify the pair',
}

const PLANE_PERIM: RuleCard = {
  id: COORDINATE_RULE_IDS.planePerim,
  title: 'Perimeter on the coordinate plane',
  body: 'To find the perimeter of a polygon from its vertices, find the exact length of every side using the distance formula (or counting grid units on horizontal and vertical sides), simplify each radical, and combine like terms. Unlike radicals stay written as a sum.',
  example: 'side lengths j, k, and m → add all side lengths and combine like terms',
}

const PLANE_AREA: RuleCard = {
  id: COORDINATE_RULE_IDS.planeArea,
  title: 'Area on the coordinate plane',
  body: 'When a side lies on a horizontal or vertical grid line, read its length as the base and the perpendicular grid distance to the opposite vertex or side as the height. Take half of base times height for a triangle, base times height for a parallelogram, and half the height times the sum of the two bases for a trapezoid. For a tilted figure, multiply perpendicular side lengths or subtract right triangles from a bounding box.',
  example: 'base b and grid altitude h → use the figure’s area formula',
}

const QUAD_CLASSIFY: RuleCard = {
  id: COORDINATE_RULE_IDS.quadClassify,
  title: 'Classifying a quadrilateral from vertices',
  body: 'Compute the slopes of both pairs of opposite sides first: neither pair parallel rules out the special parallel-sided families; exactly one pair parallel gives a trapezoid; both pairs parallel gives a parallelogram. When both pairs are parallel, check whether adjacent slopes multiply to negative one (right angles) and whether adjacent sides have equal length to choose the most specific name among parallelogram, rectangle, rhombus, and square.',
  example: 'check both pairs of opposite slopes, then adjacent slopes and side lengths → choose the most specific name',
}

export const COORDINATE_RULES: RuleCard[] = [
  PARTITION,
  CENTROID,
  VECTOR_FORM,
  VECTOR_MAG,
  VECTOR_REL,
  PLANE_PERIM,
  PLANE_AREA,
  QUAD_CLASSIFY,
]
