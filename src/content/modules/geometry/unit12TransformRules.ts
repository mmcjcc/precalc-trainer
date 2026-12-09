/**
 * Rule cards for honors geometry Unit 12, module geoTransform: reflections, translations, rotations, dilations, and
 * compositions on the coordinate plane. One card per idea, in our own words. No digits and no radical signs anywhere
 * on a card, so no card can show a generated answer.
 */
import type { RuleCard } from '@/content/types'
import type { GeoMistakeId } from './grade'

export const TRANSFORM_RULE_IDS = {
  reflectAxes: 'geo12-reflect-axes',
  reflectDiag: 'geo12-reflect-diag',
  reflectLine: 'geo12-reflect-line',
  translate: 'geo12-translate',
  rotate: 'geo12-rotate',
  dilateOrigin: 'geo12-dilate-origin',
  dilateCenter: 'geo12-dilate-center',
  compose: 'geo12-compose',
} as const

/** The twelve mistakes this module adds, in the order of GEO_UNIT12_MISTAKE_IDS. */
export const TRANSFORM_MISTAKE_IDS = [
  'geo_reflect_other_axis',
  'geo_reflect_diag_signs',
  'geo_reflect_from_origin',
  'geo_translate_reversed',
  'geo_translate_swapped',
  'geo_rotate_wrong_direction',
  'geo_rotate_no_swap',
  'geo_rotate_one_sign',
  'geo_dilation_one_coord',
  'geo_dilation_from_origin',
  'geo_dilation_scale_inverted',
  'geo_compose_wrong_order',
] as const satisfies readonly GeoMistakeId[]

export const UNIT12_TRANSFORM_RULE_FOR: Partial<Record<GeoMistakeId, string>> = {
  geo_reflect_other_axis: TRANSFORM_RULE_IDS.reflectAxes,
  geo_reflect_diag_signs: TRANSFORM_RULE_IDS.reflectDiag,
  geo_reflect_from_origin: TRANSFORM_RULE_IDS.reflectLine,
  geo_translate_reversed: TRANSFORM_RULE_IDS.translate,
  geo_translate_swapped: TRANSFORM_RULE_IDS.translate,
  geo_rotate_wrong_direction: TRANSFORM_RULE_IDS.rotate,
  geo_rotate_no_swap: TRANSFORM_RULE_IDS.rotate,
  geo_rotate_one_sign: TRANSFORM_RULE_IDS.rotate,
  geo_dilation_one_coord: TRANSFORM_RULE_IDS.dilateOrigin,
  geo_dilation_from_origin: TRANSFORM_RULE_IDS.dilateCenter,
  geo_dilation_scale_inverted: TRANSFORM_RULE_IDS.dilateOrigin,
  geo_compose_wrong_order: TRANSFORM_RULE_IDS.compose,
}

const REFLECT_AXES: RuleCard = {
  id: TRANSFORM_RULE_IDS.reflectAxes,
  title: 'Reflections across the axes',
  body: 'Reflecting a point across the x-axis keeps x and changes the sign of y. Reflecting across the y-axis keeps y and changes the sign of x. The coordinate along the mirror axis stays fixed, and the other coordinate flips sign.',
  example: 'point (j, k) across the x-axis → (j, −k); across the y-axis → (−j, k)',
}

const REFLECT_DIAG: RuleCard = {
  id: TRANSFORM_RULE_IDS.reflectDiag,
  title: 'Reflections across y = x and y = −x',
  body: 'Reflecting across the line y = x swaps the two coordinates and keeps their signs. Reflecting across the line y = −x swaps the two coordinates and changes both signs.',
  example: 'point (j, k) across y = x → (k, j); across y = −x → (−k, −j)',
}

const REFLECT_LINE: RuleCard = {
  id: TRANSFORM_RULE_IDS.reflectLine,
  title: 'Reflections across a vertical or horizontal line',
  body: 'To reflect a point across a vertical line x = a, keep y and place the image the same horizontal distance on the other side of the line: double a and subtract x. Across a horizontal line y = b, keep x and place the image the same vertical distance on the other side: double b and subtract y.',
  example: 'point (j, k) across x = a → (twice a minus j, k); across y = b → (j, twice b minus k)',
}

const TRANSLATE: RuleCard = {
  id: TRANSFORM_RULE_IDS.translate,
  title: 'Translations on the coordinate plane',
  body: 'A translation slides every point the same horizontal and vertical distance. Moving right adds to x and moving left subtracts from x; moving up adds to y and moving down subtracts from y. To find the rule from a point to its image, subtract the starting coordinates from the image coordinates.',
  example: 'point (j, k) moved a units right and b units up → (j + a, k + b)',
}

const ROTATE: RuleCard = {
  id: TRANSFORM_RULE_IDS.rotate,
  title: 'Rotations about the origin',
  body: 'A quarter turn counterclockwise about the origin swaps the coordinates and changes the sign of the new first coordinate. A quarter turn clockwise, or three quarters of a turn counterclockwise, swaps the coordinates and changes the sign of the new second coordinate. A half turn changes both signs without swapping the coordinates.',
  example: 'point (j, k) turned a quarter turn counterclockwise → (−k, j); a quarter turn clockwise → (k, −j); a half turn → (−j, −k)',
}

const DILATE_ORIGIN: RuleCard = {
  id: TRANSFORM_RULE_IDS.dilateOrigin,
  title: 'Dilations centered at the origin',
  body: 'A dilation centered at the origin with scale factor r multiplies both coordinates by r. To find the scale factor from a point and its image about the origin, divide an image coordinate by the matching starting coordinate.',
  example: 'point (j, k) dilated about the origin by scale factor r → (r·j, r·k)',
}

const DILATE_CENTER: RuleCard = {
  id: TRANSFORM_RULE_IDS.dilateCenter,
  title: 'Dilations about another center',
  body: 'To dilate a point about a center P other than the origin, find the horizontal and vertical steps from P to the point, multiply both steps by the scale factor r, and add those scaled steps back to P.',
  example: 'point (j, k) dilated about P(p, q) by scale factor r → (p + r(j − p), q + r(k − q))',
}

const COMPOSE: RuleCard = {
  id: TRANSFORM_RULE_IDS.compose,
  title: 'Compositions of transformations',
  body: 'A composition applies two transformations one after the other: find the intermediate point after the first transformation, then apply the second transformation to that intermediate point. Order matters, because reversing the two moves usually lands on a different point.',
  example: 'first move sends A to M, second move sends M to A″ → apply the first move before the second',
}

export const TRANSFORM_RULES: RuleCard[] = [
  REFLECT_AXES,
  REFLECT_DIAG,
  REFLECT_LINE,
  TRANSLATE,
  ROTATE,
  DILATE_ORIGIN,
  DILATE_CENTER,
  COMPOSE,
]
