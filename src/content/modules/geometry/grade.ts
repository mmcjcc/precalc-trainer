/**
 * Grades one part of a geometry problem. A named mistake is whatever that slip produces for
 * THIS problem, compared exactly. A candidate equal to the right answer is never used, and when
 * two slips produce the same value the earlier one keeps it. An equal value that is not in
 * simplest radical form is not an attempt.
 */
import type { ErrorPatternId } from '@/shared/types'
import type { GeometryAnswer, GeometryStageId } from '@/content/types'
import { isRoundedFrom } from '@/content/parts/number'
import { approxQty, approxValue, mixedAsFraction, readGeoAnswer, sameGeoValue, splitPoint, type GeoQty, type GeoValue } from './answer'
import { formatLine, readLine, roundedLine, sameLine } from './lines'
import { isReason, reasonLabel, reasonMistake, reasonWitness } from './reasons'
import { cleanTyped } from './typed'

export const GEO_MISTAKE_IDS = [
  'geo_answered_x',
  'geo_parts_equal',
  'geo_part_equals_whole',
  'geo_half_for_whole',
  'geo_midpoint_subtracted',
  'geo_endpoint_averaged',
  'geo_distance_not_squared',
  'geo_distance_no_root',
  'geo_comp_supp_swapped',
  'geo_vertical_as_supplementary',
  'geo_linear_pair_equal',
  'geo_complement_reversed',
] as const

/** Unit 2 mistakes. A pick is named only when it is exactly one of these. */
export const GEO_UNIT2_MISTAKE_IDS = [
  'geo_converse_inverse_swapped',
  'geo_contrapositive_half',
  'geo_contrapositive_unswitched',
  'geo_false_converse',
  'geo_counterexample_hypothesis',
  'geo_affirm_conclusion',
  'geo_deny_hypothesis',
  'geo_syllogism_order',
  'geo_missed_detachment',
  'geo_midpoint_for_addition',
  'geo_addition_for_midpoint',
  'geo_substitution_for_transitive',
  'geo_equality_for_postulate',
  'geo_reflexive_for_symmetric',
  'geo_congruent_for_midpoint',
  'geo_linear_for_vertical',
  'geo_vertical_for_linear',
] as const

/** Unit 3 mistakes. A number is named only when it is exactly what that slip produces here. */
export const GEO_UNIT3_MISTAKE_IDS = [
  'geo_same_side_congruent',
  'geo_alt_int_corr_swapped',
  'geo_alt_ext_corr_swapped',
  'geo_parallel_only_when_not',
  'geo_congruent_as_same_side',
  'geo_perp_reciprocal_only',
  'geo_perp_sign_only',
  'geo_parallel_kept_intercept',
  'geo_vertical_as_zero',
  'geo_exterior_adjacent',
  'geo_interior_sum_n180',
  'geo_interior_not_divided',
  'geo_exterior_180_over_n',
  'geo_sides_from_interior_360',
  'geo_sides_from_exterior_180',
  'geo_exterior_sum_as_interior',
  'geo_lines_relation_swapped',
] as const

/** Unit 4 mistakes. A pick is named only when it is exactly what that slip produces here. */
export const GEO_UNIT4_MISTAKE_IDS = [
  'geo_ssa_as_congruence',
  'geo_aaa_as_congruence',
  'geo_sas_not_included',
  'geo_asa_aas_swapped',
  'geo_hl_no_right',
  'geo_vertices_out_of_order',
  'geo_cpctc_too_soon',
  'geo_shared_side_missed',
  'geo_base_angles_wrong_vertex',
  'geo_equilateral_angle_for_side',
  'geo_vertical_angles_missed',
] as const

/** Unit 5 mistakes (quadrilaterals). A number or pick is named only when it is exactly what that slip produces here. */
export const GEO_UNIT5_MISTAKE_IDS = [
  'geo_consecutive_angles_equal',
  'geo_opposite_angles_supplementary',
  'geo_diagonal_half_as_whole',
  'geo_diagonals_assumed_congruent',
  'geo_parallelogram_as_rhombus',
  'geo_rect_rhombus_swapped',
  'geo_median_not_halved',
  'geo_median_as_base',
  'geo_midsegment_doubled',
  'geo_kite_angles_wrong_pair',
  'geo_trapezoid_as_parallelogram',
  'geo_parallel_congruent_mixed',
  'geo_one_pair_half_test',
  'geo_consecutive_marks_as_opposite',
  'geo_one_diagonal_bisected',
  'geo_parallelogram_test_missed',
  'geo_square_not_rectangle',
  'geo_not_most_specific',
  'geo_converse_property',
  'geo_slope_inverted',
] as const

/** Unit 6 mistakes (similarity). A number or pick is named only when it is exactly what that slip produces here. */
export const GEO_UNIT6_MISTAKE_IDS = [
  'geo_matched_by_position',
  'geo_part_over_whole',
  'geo_scale_factor_inverted',
  'geo_perimeter_ratio_squared',
  'geo_cross_multiplied_wrong',
  'geo_geometric_as_arithmetic',
  'geo_bisector_ratio_swapped',
  'geo_ssa_as_similarity',
  'geo_corresponding_supplementary',
  'geo_shadows_crossed',
  'geo_shared_angle_missed',
  'geo_similarity_test_missed',
  'geo_sss_two_pairs',
  'geo_aa_one_angle',
  'geo_proportion_distribute',
  'geo_mean_not_rooted',
  'geo_angle_scaled',
  'geo_one_ratio_inverted',
] as const

/** Unit 7 mistakes (right triangles). A number or pick is named only when it is exactly what that slip produces here. */
export const GEO_UNIT7_MISTAKE_IDS = [
  'geo_leg_far_segment',
  'geo_altitude_leg_mixed',
  'geo_converse_wrong_side',
  'geo_triangle_inequality_skipped',
  'geo_acute_obtuse_swapped',
  'geo_coefficient_not_squared',
  'geo_half_not_taken',
] as const

/** Unit 7, second half: the two ground distances of a two-observation problem combined the wrong way. */
export const GEO_UNIT7B_MISTAKE_IDS = ['geo_distances_combined'] as const

/** Unit 8 mistakes (circles). A number, point, or pick is named only when it is exactly what that slip produces here. */
export const GEO_UNIT8_MISTAKE_IDS = [
  'geo_inscribed_not_halved',
  'geo_arc_not_doubled',
  'geo_half_sum_difference_swapped',
  'geo_major_minor_swapped',
  'geo_arcs_not_from_full',
  'geo_cyclic_not_supplementary',
  'geo_semicircle_right_missed',
  'geo_semicircle_as_quarter',
  'geo_tangent_right_vertex',
  'geo_tangent_not_squared',
  'geo_secant_part_not_whole',
  'geo_chord_parts_crossed',
  'geo_diameter_for_radius',
  'geo_radius_unsquared',
  'geo_center_signs_flipped',
  'geo_circumscribed_adjacent',
] as const

/** Unit 9 mistakes (areas of polygons). A number is named only when it is exactly what that slip produces here. */
export const GEO_UNIT9_MISTAKE_IDS = [
  'geo_slant_as_height',
  'geo_area_not_halved',
  'geo_half_applied',
  'geo_bases_multiplied',
  'geo_perimeter_for_area',
  'geo_area_for_perimeter',
  'geo_apothem_for_radius',
  // The circle half of Unit 9 (circumference, area, arcs, sectors, segments).
  'geo_circumference_for_area',
  'geo_area_for_circumference',
  'geo_circle_diameter_as_radius',
  'geo_circle_radius_as_diameter',
  'geo_circle_radius_not_squared',
  'geo_pi_left_off',
  'geo_sector_fraction_left_off',
  'geo_arc_sector_swapped',
  'geo_arc_measure_for_length',
  'geo_segment_triangle_not_subtracted',
  'geo_segment_triangle_added',
] as const

/** Unit 9, the last module: ratios of areas, shaded regions and geometric probability. Each is exactly that slip's value here. */
export const GEO_UNIT9B_MISTAKE_IDS = [
  'geo_area_ratio_squared',
  'geo_area_ratio_not_squared',
  'geo_scale_from_areas_not_rooted',
  'geo_area_ratio_reversed',
  'geo_part_to_part_for_whole',
  'geo_region_not_subtracted',
  'geo_region_added',
  'geo_inscribed_side_from_radius',
  'geo_probability_complement',
] as const

/** Unit 12 mistakes: transformations in the coordinate plane. Each is exactly that slip's point or number here. */
export const GEO_UNIT12_MISTAKE_IDS = [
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
] as const

/** Unit 11 mistakes: coordinate geometry (partitions, centroids, vectors, figures, classifying quadrilaterals). */
export const GEO_UNIT11_MISTAKE_IDS = [
  'geo_partition_part_ratio',
  'geo_partition_wrong_end',
  'geo_centroid_div_two',
  'geo_vector_reversed',
  'geo_magnitude_no_root',
  'geo_magnitude_added',
  'geo_vector_perp_sign',
  'geo_coord_quad_less_specific',
  'geo_coord_quad_one_pair',
] as const

/**
 * Mistakes of the precalculus right-triangle core (engine/trig) that Unit 7 names too: the special triangles' factors
 * swapped or used the wrong way, the squares added where one side is the hypotenuse (or subtracted for two legs), the
 * square root not taken, and (second half) a ratio upside down, sine and cosine swapped, the hypotenuse used as a
 * leg, the calculator left in RADIAN mode, the ratio given as the angle, and an angle of depression measured from
 * the vertical. Their catalog entries and monsters are the trig ones; geometry grades them like its own.
 */
export const GEO_BORROWED_TRIG_IDS = [
  'trig_pythag_added',
  'trig_pythag_subtracted',
  'trig_side_not_rooted',
  'trig_special_root3_two_swapped',
  'trig_special_45_two',
  'trig_special_wrong_way',
  'trig_special_legs_swapped',
  'trig_opposite_adjacent_swapped',
  'trig_sin_cos_swapped',
  'trig_hypotenuse_as_leg',
  'trig_radian_mode',
  'trig_ratio_for_angle',
  'trig_depression_from_vertical',
] as const

/** Unit 10, first half: lateral area, total area and volume of right prisms and regular pyramids. Each is exactly that slip's value here. */
export const GEO_UNIT10_MISTAKE_IDS = [
  'geo_pyramid_volume_not_third',
  'geo_prism_volume_third',
  'geo_slant_for_height',
  'geo_height_for_slant',
  'geo_bases_left_off',
  'geo_prism_one_base',
  'geo_pyramid_two_bases',
  'geo_lateral_edge_for_slant',
  'geo_cube_edges_for_faces',
] as const

/** Units 5 and 6, the later two-column proofs. A pick is named only when it is exactly what that slip picks on this row. */
export const GEO_LATER_PROOF_MISTAKE_IDS = [
  'geo_pf_theorem_for_converse',
  'geo_pf_converse_for_theorem',
  'geo_pf_property_for_test',
  'geo_pf_test_for_property',
  'geo_pf_congruent_for_similar',
  'geo_pf_similar_too_soon',
  'geo_pf_cross_skipped',
] as const

export const GEO_UNIT1_MISTAKE_IDS = GEO_MISTAKE_IDS

export type GeoMistakeId =
  | (typeof GEO_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT2_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT3_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT4_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT5_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT6_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT7_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT7B_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT8_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT9_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT9B_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT12_MISTAKE_IDS)[number]
  | (typeof GEO_UNIT11_MISTAKE_IDS)[number]
  | (typeof GEO_BORROWED_TRIG_IDS)[number]
  | (typeof GEO_UNIT10_MISTAKE_IDS)[number]
  | (typeof GEO_LATER_PROOF_MISTAKE_IDS)[number]

export type GeoGrade =
  | { verdict: 'correct'; message: string }
  | { verdict: 'mistake'; mistake: GeoMistakeId; witness: string }
  | { verdict: 'wrong'; message: string }
  | { verdict: 'invalid'; message: string }

const METHOD = [/postulate/i, /congruent/i, /add to 90/i, /add to 180/i, /midpoint formula/i, /distance formula/i]

const STAGE_IDS: readonly GeometryStageId[] = ['x', 'result', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

/** Unit 2 part ids in order: 0 is `a`, 1 is `b`, and so on through `h`. */
export function stageIdAt(index: number): GeometryStageId {
  const id = STAGE_IDS[index + 2]
  if (!id) throw new Error(`no Unit 2 stage at index ${index}`)
  return id
}

/** The words she would point at. Choice and reason answers are ids; this is the sentence or the reason name. */
export function stageDisplay(stage: GeometryAnswer['stages'][number]): string {
  if (stage.kind === 'choice') return stage.choices?.find((choice) => choice.id === stage.answerText)?.text ?? stage.answerText
  if (stage.kind === 'reason') return reasonLabel(stage.answerText)
  return stage.answerText
}

export function gradeGeoStage(answer: GeometryAnswer, stageId: GeometryStageId, text: string): GeoGrade {
  const stage = answer.stages.find((s) => s.id === stageId)
  if (!stage) return { verdict: 'invalid', message: 'That part is not part of this problem.' }
  if (stage.kind === 'choice') return gradeChoice(stage, text)
  if (stage.kind === 'reason') return gradeReason(stage, text, answer.question === 'laterProof')
  if (stage.kind === 'line') return gradeLine(stage, text)
  const typed = cleanTyped(text, stage, answer.prompt)
  if (!typed.ok) return { verdict: 'invalid', message: typed.message }
  if (stage.round !== undefined) return gradeRounded(stage, typed.text)
  const opts = {
    ...(stage.allowUndefined ? { allowUndefined: true as const } : {}),
    ...(stage.ratio ? { ratio: true as const } : {}),
    ...(stage.sum ? { sum: true as const } : {}),
  }
  const read = readGeoAnswer(typed.text, opts)
  if (!read.ok) return { verdict: 'invalid', message: read.message }
  if (read.value.kind === 'point' && stage.kind !== 'point') return { verdict: 'invalid', message: 'This part asks for one number, not a point.' }
  if (read.value.kind !== 'point' && stage.kind === 'point') return { verdict: 'invalid', message: 'This part asks for a point. Write it as (x, y).' }
  if (read.degrees && stage.unit !== 'deg') {
    return { verdict: 'invalid', message: 'This part is not an angle measure, so leave off the degree sign.' }
  }
  if (!read.simplest) {
    return { verdict: 'invalid', message: read.note ?? 'Write that in simplest radical form.' }
  }
  // A plain fraction left unreduced (6/10 for 3/5) is a note, not a correct answer and not the upside-down mistake.
  // The reader reduces it before we see it, so this looks at the typed text. The note must not say the reduced value.
  if (stage.lowest && read.value.kind === 'qty' && read.value.q.rad === 1) {
    const bare = typed.text.replace(/\s*\/\s*/g, '/').trim()
    const frac = /^(-?\d+)\/(-?\d+)$/.exec(bare)
    if (frac && frac[2] !== '0' && gcdAbs(Number(frac[1]), Number(frac[2])) > 1) {
      return { verdict: 'invalid', message: `${bare} is not in lowest terms. Divide the top and the bottom by the same number.` }
    }
  }
  const right = readGeoAnswer(stage.answerText, opts)
  if (!right.ok || !right.simplest) return { verdict: 'invalid', message: 'This problem has no answer to check.' }
  // A lowest-terms ratio is a fraction. 0.6 is the same value as 3/5, and still not the form this part asks for.
  if (stage.lowest && read.decimal && sameGeoValue(read.value, right.value)) {
    return { verdict: 'invalid', message: 'That looks like a calculator decimal. Give the exact value, as an integer or a fraction.' }
  }
  if (sameGeoValue(read.value, right.value)) {
    if (stage.lowest && mixedAsFraction(typed.text) !== typed.text) return { verdict: 'invalid', message: 'Write it as one fraction, not as a mixed number.' }
    return { verdict: 'correct', message: `Correct: ${stage.answerText}.` }
  }
  for (const trap of stage.traps) {
    const got = readGeoAnswer(trap.text, opts)
    if (!got.ok || !got.simplest) continue
    if (!sameGeoValue(read.value, got.value)) continue
    if (!isGeoMistake(trap.id)) continue
    return { verdict: 'mistake', mistake: trap.id, witness: trap.witness }
  }
  // A calculator decimal for the exact answer: right idea, wrong form. Not an attempt.
  if (read.decimal && roundsTo(read.value, typed.text, right.value)) {
    const plain = termsOf(read.value).every((t) => t.rad === 1 && !t.pi)
    const terms = plain ? termsOf(right.value) : []
    const form = terms.some((t) => t.pi) ? 'in terms of π' : terms.some((t) => t.rad > 1) ? 'in simplest radical form' : 'as an integer or a fraction'
    return { verdict: 'invalid', message: `That looks like a calculator decimal. Give the exact value, ${form}.` }
  }
  return { verdict: 'wrong', message: `That is not ${stage.label}.` }
}

/** The terms of a number or a sum; a point gives the terms of both coordinates. */
function termsOf(v: GeoValue): GeoQty[] {
  return v.kind === 'qty' ? [v.q] : v.kind === 'sum' ? v.terms : v.kind === 'point' ? [v.x, v.y] : []
}

/**
 * Her decimal is the exact value rounded (or cut off) at the place where she stopped, never merely a number near it:
 * 63.5 is no rounding of 63. A root or π was often rounded on the way (3.14 for π), so there half a percent is allowed.
 * In a point every coordinate has to be exact or rounded; in "7.1π" and "4.2π - 8" the numbers of the terms.
 */
function roundsTo(hers: GeoValue, text: string, right: GeoValue): boolean {
  if (hers.kind === 'point' && right.kind === 'point') {
    const [x, y] = [hers.x, hers.y].map((q) => ({ kind: 'qty' as const, q })) as [GeoValue, GeoValue]
    const parts = splitPoint(text)
    if (parts === null || parts === 'bad') return false
    const fits = (v: GeoValue, part: string, q: GeoQty) => sameGeoValue(v, { kind: 'qty', q }) || roundsTo(v, part, { kind: 'qty', q })
    return fits(x, parts[0], right.x) && fits(y, parts[1], right.y)
  }
  if (right.kind !== 'qty' && right.kind !== 'sum') return false
  const places = [...text.matchAll(/\.(\d+)/g)].map((m) => m[1]!.length)
  const near = (value: number, exact: typeof right) => places.some((p) => isRoundedFrom({ value, places: p }, exact))
  const [a, b] = [termsOf(hers), termsOf(right)]
  if (a.some((t) => t.pi || t.rad > 1)) {
    return a.length === b.length && a.every((t, i) => t.rad === b[i]!.rad && t.pi === b[i]!.pi && ((t.n === b[i]!.n && t.d === b[i]!.d) || near(t.n / t.d, { kind: 'qty', q: { n: b[i]!.n, d: b[i]!.d, rad: 1 } })))
  }
  const [value, want] = [approxValue(hers), approxValue(right)]
  if (value === null || want === null || places.length === 0) return false
  return near(value, right) || (b.some((t) => t.pi || t.rad > 1) && Math.abs(value - want) <= 0.005 * Math.max(1, Math.abs(want)))
}

function gradeLine(stage: GeometryAnswer['stages'][number], text: string): GeoGrade {
  const read = readLine(text)
  if (!read.ok) return { verdict: 'invalid', message: read.message }
  const right = readLine(stage.answerText)
  if (!right.ok) return { verdict: 'invalid', message: 'This problem has no answer to check.' }
  if (sameLine(read.line, right.line)) return { verdict: 'correct', message: `Correct: ${formatLine(right.line)}.` }
  for (const trap of stage.traps) {
    const got = readLine(trap.text)
    if (!got.ok || !sameLine(read.line, got.line) || !isGeoMistake(trap.id)) continue
    return { verdict: 'mistake', mistake: trap.id, witness: trap.witness }
  }
  if (roundedLine(text, read.line, right.line)) {
    return { verdict: 'invalid', message: 'That looks like a calculator decimal. Write the exact numbers, as integers or fractions.' }
  }
  return { verdict: 'wrong', message: `That is not ${stage.label}.` }
}

function gradeChoice(stage: GeometryAnswer['stages'][number], text: string): GeoGrade {
  const picked = text.trim()
  if (!picked) return { verdict: 'invalid', message: 'Pick one of the choices before you check.' }
  const choice = stage.choices?.find((item) => item.id === picked)
  if (!choice) return { verdict: 'invalid', message: 'Pick one of the choices on this part.' }
  if (picked === stage.answerText) return { verdict: 'correct', message: 'Correct.' }
  if (choice.trap && isGeoMistake(choice.trap)) {
    return { verdict: 'mistake', mistake: choice.trap, witness: choice.witness ?? 'That choice is a different move from the one this part asks for.' }
  }
  return { verdict: 'wrong', message: 'That choice does not answer this part.' }
}

/** `ownSlips`: name a slip from this row's own list alone. A later proof leaves out the ones that would be untrue there. */
function gradeReason(stage: GeometryAnswer['stages'][number], text: string, ownSlips: boolean): GeoGrade {
  const picked = text.trim()
  if (!picked) return { verdict: 'invalid', message: 'Pick a reason from the list before you check.' }
  if (!isReason(picked)) return { verdict: 'invalid', message: 'Pick a reason from the list.' }
  // `accept` lists other names books give this same step (substitution for transitive, say).
  if (picked === stage.answerText || stage.accept?.includes(picked)) return { verdict: 'correct', message: 'Correct.' }
  const mistake = ownSlips ? (stage.traps.find((trap) => trap.text === picked)?.id ?? null) : reasonMistake(stage.answerText, picked)
  if (mistake && isGeoMistake(mistake)) {
    const listed = stage.traps.find((trap) => trap.id === mistake && trap.text === picked)
    return { verdict: 'mistake', mistake, witness: listed?.witness ?? reasonWitness(mistake, picked) }
  }
  return { verdict: 'wrong', message: 'That reason does not justify this line.' }
}

const approx = (q: GeoQty) => approxQty(q)

const PLACE_WORDS: Record<0 | 1 | 2, string> = { 0: 'whole number', 1: 'tenth', 2: 'hundredth' }

/** How to name the place she was asked to round to. An angle says "degree", not "whole number". */
function placePhrase(unit: 'deg' | undefined, places: 0 | 1 | 2): string {
  if (unit === 'deg') return places === 0 ? 'degree' : places === 1 ? 'tenth of a degree' : 'hundredth of a degree'
  return PLACE_WORDS[places]
}

function gcdAbs(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) [x, y] = [y, x % y]
  return x || 1
}

/** A rational n/d rounded to `places` decimal places, halves away from zero (as textbooks and the TI-84 do), exactly. */
export function roundRational(n: number, d: number, places: number): number {
  const f = 10 ** places
  const sign = n < 0 ? -1 : 1
  return (sign * Math.floor((2 * Math.abs(n) * f + d) / (2 * d))) / f
}

/** How many digits she typed after the decimal point. */
function placesTyped(text: string): number {
  const m = /\.(\d+)/.exec(text)
  return m ? m[1]!.length : 0
}

const nearly = (a: number, b: number) => Math.abs(a - b) < 1e-9

/**
 * Unit 7's word problems: the answer is a decimal rounded as the problem asks. A correctly rounded decimal is right;
 * more places are right when they round to it; a slip is named when her number is (or rounds to) the slip's rounded
 * value; the exact radical, or a decimal rounded to fewer places, is a note that asks for the rounding.
 */
function gradeRounded(stage: GeometryAnswer['stages'][number], text: string): GeoGrade {
  const places = stage.round ?? 1
  const place = placePhrase(stage.unit, places)
  const read = readGeoAnswer(text)
  if (!read.ok) return { verdict: 'invalid', message: read.message }
  if (read.value.kind !== 'qty') return { verdict: 'invalid', message: stage.unit === 'deg' ? 'This part asks for one number, not a point.' : 'This part asks for one length, not a point.' }
  // A degree sign belongs on an angle and nowhere else. RADIAN mode can print a negative, so that match happens
  // before a negative number is turned away.
  if (read.degrees && stage.unit !== 'deg') return { verdict: 'invalid', message: 'This part is not an angle measure, so leave off the degree sign.' }
  const q = read.value.q
  if (q.pi) {
    return { verdict: 'invalid', message: `This problem asks for a decimal rounded to the nearest ${place}. Use the π key of a calculator, then round.` }
  }
  if (q.rad > 1) {
    return { verdict: 'invalid', message: `This problem asks for a decimal rounded to the nearest ${place}. Use a calculator for the square root, then round.` }
  }
  const target = Number(stage.answerText)
  const typed = placesTyped(text)
  const v = q.n / q.d
  const exactRead = stage.exact ? readGeoAnswer(stage.exact) : null
  const exactValue = exactRead?.ok && exactRead.value.kind === 'qty' ? approx(exactRead.value.q) : null
  // More places are right when they round to the answer, or when they are the true length correctly rounded at her
  // own place (29.950 for 29.94997, which rounds to 29.9 at the tenth).
  const ownPlaceRight = exactValue !== null && typed > places && Math.abs(v - exactValue) <= 0.5 * 10 ** -typed + 1e-12
  const matches = (want: number) => nearly(v, want) || (typed > places && nearly(roundRational(q.n, q.d, places), want))
  const namedTrap = (): GeoGrade | null => {
    for (const trap of stage.traps) {
      const t = Number(trap.text)
      if (!Number.isFinite(t) || !isGeoMistake(trap.id)) continue
      if (matches(t)) return { verdict: 'mistake', mistake: trap.id, witness: trap.witness }
    }
    return null
  }
  // Fewer places is a note even when that shorter rounding equals the asked number (7.0 for 7.00). The exact
  // whole number, typed as itself, is still right. It comes before the slips: 25 is 25.4 rounded too far, even where
  // RADIAN mode happens to give 25.0.
  if (typed < places && exactValue !== null && q.n > 0 && !nearly(v, exactValue)) {
    const f = 10 ** typed
    const shorter = Math.round(exactValue * f) / f
    if (nearly(v, shorter)) {
      if (nearly(v, target)) return { verdict: 'invalid', message: `Round to the nearest ${place}, and keep the last digit even when it is 0.` }
      return { verdict: 'invalid', message: `That is rounded too far. Round to the nearest ${place}.` }
    }
  }
  if (q.n > 0 && (matches(target) || ownPlaceRight)) {
    return { verdict: 'correct', message: `Correct: ${stage.answerText}.` }
  }
  const named = namedTrap()
  if (named) return named
  if (q.n <= 0) {
    return { verdict: 'wrong', message: stage.unit === 'deg' ? 'An angle here is more than zero.' : 'A length is always more than zero.' }
  }
  return { verdict: 'wrong', message: `That is not ${stage.label}.` }
}

/**
 * True when a mistake's catalog example (written for another problem) contains this part's answer on
 * either side of the arrow. The flow leaves such an example out: "→ 15" beside her slip reads as the
 * answer, and "15 ✗" reads as if the answer were wrong.
 */
export function exampleShowsAnswer(example: string, answerText: string): boolean {
  const norm = (s: string) => s.replace(/−/g, '-').replace(/\s+/g, '')
  const ans = norm(answerText)
  if (!ans) return false
  const escaped = ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\d./√-])${escaped}(?![\\d/√])`).test(norm(example))
}

export function isGeoMistake(id: ErrorPatternId): id is GeoMistakeId {
  return (
    (GEO_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT2_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT3_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT4_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT5_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT6_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT7_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT7B_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT8_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT9_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT9B_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT12_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT11_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_BORROWED_TRIG_IDS as readonly string[]).includes(id) ||
    (GEO_UNIT10_MISTAKE_IDS as readonly string[]).includes(id) ||
    (GEO_LATER_PROOF_MISTAKE_IDS as readonly string[]).includes(id)
  )
}

/** The generator calls this for every seed. A bad problem throws instead of shipping. */
export function assertGeoAnswer(where: string, answer: GeometryAnswer): void {
  const pickCount = answer.stages.filter((stage) => stage.kind === 'choice' || stage.kind === 'reason').length
  if (pickCount === answer.stages.length && answer.stages.length > 0) {
    assertPickAnswer(where, answer)
    return
  }
  if (pickCount > 0) {
    assertMixedAnswer(where, answer)
    return
  }
  for (const n of answer.lengths) {
    if (!Number.isInteger(n) || n <= 0) throw new Error(`${where}: length ${n} is not a positive integer`)
  }
  for (const a of answer.angles) {
    if (!Number.isInteger(a) || a <= 0 || a >= 180) throw new Error(`${where}: angle ${a} is not strictly between 0 and 180`)
  }
  // A problem stated in words alone (a proportion to solve) has no figure to describe.
  if (answer.figure.points.length > 0 && !answer.figure.ariaLabel.trim()) throw new Error(`${where}: figure has no description`)
  for (const phrase of METHOD) {
    if (phrase.test(answer.prompt)) throw new Error(`${where}: prompt teaches the method (${phrase})`)
  }
  const blob = visibleBlob(answer)
  // Unit 7 gives sides like 6√2: the 6 there is a coefficient, not a length of 6, so a radical binds its number.
  const shownIn = EXACT_BOUND_QUESTIONS.has(answer.question) ? exposedExact : exposed
  for (const stage of answer.stages) {
    const g = gradeGeoStage(answer, stage.id, stage.answerText)
    if (g.verdict !== 'correct') throw new Error(`${where}: ${stage.id} answer ${stage.answerText} graded ${g.verdict}`)
    if (shownIn(blob, stage.answerText)) throw new Error(`${where}: ${stage.label} answer ${stage.answerText} is on the figure or in the prompt`)
  }
  const trapGrade = gradeGeoStage(answer, answer.trapStage, answer.trapAnswer)
  if (trapGrade.verdict !== 'mistake' || trapGrade.mistake !== answer.trap) {
    throw new Error(`${where}: trap ${answer.trap} graded ${trapGrade.verdict}${trapGrade.verdict === 'mistake' ? ` ${trapGrade.mistake}` : ''}`)
  }
  const stage = answer.stages.find((s) => s.id === answer.trapStage)
  if (!stage?.traps.some((t) => t.id === answer.trap && t.text === answer.trapAnswer)) {
    throw new Error(`${where}: promised trap ${answer.trap} is not a candidate`)
  }
  // A trap may repeat a given (copying AC = 41 when AB was asked). The correct answers may not.
  for (const line of answer.reveal) {
    if (answer.prompt.includes(line)) throw new Error(`${where}: the worked solution is in the prompt`)
  }
}

/**
 * A Unit 2 problem: every part's own answer grades correct, the promised trap is a real choice and grades
 * as that mistake, and a hint, nudge, or witness she can still act on does not contain the part's answer.
 */
function assertPickAnswer(where: string, answer: GeometryAnswer): void {
  if (answer.figure.points.length > 0 && !answer.figure.ariaLabel.trim()) throw new Error(`${where}: figure has no description`)
  if (answer.stages.length === 0) throw new Error(`${where}: no parts`)
  if (answer.stages.length > 8) throw new Error(`${where}: more than 8 parts`)
  const ids = new Set<string>()
  for (const stage of answer.stages) {
    if (ids.has(stage.id)) throw new Error(`${where}: repeated part ${stage.id}`)
    ids.add(stage.id)
    if (stage.kind !== 'choice' && stage.kind !== 'reason') throw new Error(`${where}: ${stage.id} is not a pick`)
    const display = stageDisplay(stage)
    if (!display.trim()) throw new Error(`${where}: ${stage.id} has no answer to show`)
    const graded = gradeGeoStage(answer, stage.id, stage.answerText)
    if (graded.verdict !== 'correct') throw new Error(`${where}: ${stage.id} answer graded ${graded.verdict}`)
    if (stage.kind === 'choice') {
      const choices = stage.choices ?? []
      if (choices.length < 2) throw new Error(`${where}: ${stage.id} has fewer than 2 choices`)
      const texts = new Set<string>()
      let correct = 0
      for (const choice of choices) {
        if (texts.has(choice.text)) throw new Error(`${where}: ${stage.id} repeats “${choice.text}”`)
        texts.add(choice.text)
        if (choice.id === stage.answerText) correct += 1
        if (choice.trap) {
          const g = gradeGeoStage(answer, stage.id, choice.id)
          if (g.verdict !== 'mistake' || g.mistake !== choice.trap) {
            throw new Error(`${where}: ${stage.id} choice ${choice.id} graded ${g.verdict}`)
          }
        }
      }
      if (correct !== 1) throw new Error(`${where}: ${stage.id} has ${correct} correct choices`)
    } else if (!isReason(stage.answerText)) {
      throw new Error(`${where}: ${stage.id} reason ${stage.answerText} is not in the bank`)
    }
    if (stage.accept) {
      if (stage.kind !== 'reason') throw new Error(`${where}: ${stage.id} lists other accepted answers on a part that is not a reason`)
      for (const other of stage.accept) {
        if (!isReason(other) || other === stage.answerText) throw new Error(`${where}: ${stage.id} accepts ${other}, which is not another reason in the bank`)
        if (stage.traps.some((trap) => trap.text === other)) throw new Error(`${where}: ${stage.id} accepts ${other} and also names it a mistake`)
      }
    }
    for (const trap of stage.traps) {
      const g = gradeGeoStage(answer, stage.id, trap.text)
      if (g.verdict !== 'mistake' || g.mistake !== trap.id) {
        throw new Error(`${where}: ${stage.id} trap ${trap.id} graded ${g.verdict}`)
      }
      if (containsAnswer(trap.witness, display)) throw new Error(`${where}: ${stage.id} witness contains the answer`)
    }
    const plain = gradeGeoStage(answer, stage.id, 'not-a-real-choice')
    if (plain.verdict !== 'invalid') throw new Error(`${where}: ${stage.id} garbage graded ${plain.verdict}`)
  }
  // Prompt, figure, printed lines, and every part's hint, nudge, and note stay on screen while a later
  // part is still open. None of them may contain any part's answer. A witness may not contain any part's
  // answer either: naming the right button while she can still change a row gives the row away.
  const shared = [answer.prompt, answer.figure.ariaLabel, ...(answer.lines ?? [])]
  for (const stage of answer.stages) shared.push(stage.hint, stage.nudge, stage.note ?? '')
  const sharedBlob = shared.join('\n')
  const displays = answer.stages.map((stage) => stageDisplay(stage))
  for (const stage of answer.stages) {
    const display = stageDisplay(stage)
    // The Given list is the problem. A row whose answer is the reason "Given" repeats it on purpose.
    const givenReason = stage.kind === 'reason' && stage.answerText === 'given'
    if (!givenReason && containsAnswer(sharedBlob, display)) throw new Error(`${where}: ${stage.id} answer is on screen before she finishes`)
    for (const line of stage.reveal) {
      if (line && answer.prompt.includes(line)) throw new Error(`${where}: ${stage.id} worked line is in the prompt`)
    }
    for (const trap of stage.traps) {
      for (const other of displays) {
        if (containsAnswer(trap.witness, other)) throw new Error(`${where}: ${stage.id} witness contains “${other}”`)
      }
    }
  }
  const trapGrade = gradeGeoStage(answer, answer.trapStage, answer.trapAnswer)
  if (trapGrade.verdict !== 'mistake' || trapGrade.mistake !== answer.trap) {
    throw new Error(`${where}: trap ${answer.trap} graded ${trapGrade.verdict}`)
  }
  const stage = answer.stages.find((item) => item.id === answer.trapStage)
  if (!stage?.traps.some((trap) => trap.id === answer.trap && trap.text === answer.trapAnswer)) {
    throw new Error(`${where}: promised trap ${answer.trap} is not a candidate`)
  }
  for (const line of answer.reveal) {
    if (line && answer.prompt.includes(line)) throw new Error(`${where}: the worked solution is in the prompt`)
  }
}

/**
 * A Unit 3 problem with a number (or a line) and a choice. Each part grades on its own,
 * and a hint, nudge, or witness she can still act on does not contain any part's answer.
 */
function assertMixedAnswer(where: string, answer: GeometryAnswer): void {
  if (answer.figure.points.length > 0 && !answer.figure.ariaLabel.trim()) throw new Error(`${where}: figure has no description`)
  if (answer.stages.length === 0) throw new Error(`${where}: no parts`)
  for (const phrase of METHOD) {
    if (phrase.test(answer.prompt)) throw new Error(`${where}: prompt teaches the method (${phrase})`)
  }
  for (const n of answer.lengths) {
    if (!Number.isInteger(n) || n <= 0) throw new Error(`${where}: length ${n} is not a positive integer`)
  }
  for (const a of answer.angles) {
    if (!Number.isInteger(a) || a <= 0 || a >= 180) throw new Error(`${where}: angle ${a} is not strictly between 0 and 180`)
  }
  const ids = new Set<string>()
  const displays = answer.stages.map((stage) => stageDisplay(stage))
  for (const stage of answer.stages) {
    if (ids.has(stage.id)) throw new Error(`${where}: repeated part ${stage.id}`)
    ids.add(stage.id)
    const graded = gradeGeoStage(answer, stage.id, stage.answerText)
    if (graded.verdict !== 'correct') throw new Error(`${where}: ${stage.id} answer graded ${graded.verdict}`)
    if (stage.kind === 'choice') {
      const choices = stage.choices ?? []
      if (choices.length < 2) throw new Error(`${where}: ${stage.id} has fewer than 2 choices`)
      const texts = new Set<string>()
      let correct = 0
      for (const choice of choices) {
        if (texts.has(choice.text)) throw new Error(`${where}: ${stage.id} repeats “${choice.text}”`)
        texts.add(choice.text)
        if (choice.id === stage.answerText) correct += 1
      }
      if (correct !== 1) throw new Error(`${where}: ${stage.id} has ${correct} correct choices`)
    }
    for (const trap of stage.traps) {
      const g = gradeGeoStage(answer, stage.id, trap.text)
      if (g.verdict !== 'mistake' || g.mistake !== trap.id) {
        throw new Error(`${where}: ${stage.id} trap ${trap.id} graded ${g.verdict}`)
      }
      for (const other of displays) {
        if (containsAnswer(trap.witness, other)) throw new Error(`${where}: ${stage.id} witness contains “${other}”`)
      }
    }
    const garbage = stage.kind === 'choice' ? '' : '???'
    const plain = gradeGeoStage(answer, stage.id, garbage)
    if (plain.verdict !== 'invalid') throw new Error(`${where}: ${stage.id} garbage graded ${plain.verdict}`)
  }
  const shared = [answer.prompt, answer.figure.ariaLabel, ...(answer.lines ?? [])]
  for (const stage of answer.stages) shared.push(stage.hint, stage.nudge, stage.note ?? '')
  const sharedBlob = shared.join('\n')
  for (const display of displays) {
    if (containsAnswer(sharedBlob, display)) throw new Error(`${where}: “${display}” is on screen before she finishes`)
  }
  const trapGrade = gradeGeoStage(answer, answer.trapStage, answer.trapAnswer)
  if (trapGrade.verdict !== 'mistake' || trapGrade.mistake !== answer.trap) {
    throw new Error(`${where}: trap ${answer.trap} graded ${trapGrade.verdict}`)
  }
  const stage = answer.stages.find((item) => item.id === answer.trapStage)
  if (!stage?.traps.some((trap) => trap.id === answer.trap && trap.text === answer.trapAnswer)) {
    throw new Error(`${where}: promised trap ${answer.trap} is not a candidate`)
  }
  for (const line of answer.reveal) {
    if (line && answer.prompt.includes(line)) throw new Error(`${where}: the worked solution is in the prompt`)
  }
}

/** True when `secret` shows up whole. Short tokens use a boundary so "x = 5" is not found inside "x = 50". */
export function containsAnswer(blob: string, secret: string): boolean {
  const trimmed = secret.trim()
  if (!trimmed || !blob) return false
  if (trimmed.length >= 12 || /[A-Za-z]{4}/.test(trimmed)) return blob.includes(trimmed)
  return exposed(blob, trimmed)
}

function visibleBlob(answer: GeometryAnswer): string {
  const bits = [answer.prompt, answer.figure.ariaLabel]
  for (const p of answer.figure.points) bits.push(p.label ?? '', p.id)
  for (const s of answer.figure.segments ?? []) if (s.label) bits.push(s.label)
  for (const a of answer.figure.angles ?? []) if (a.label) bits.push(a.label)
  for (const l of answer.figure.lines ?? []) if (l.label) bits.push(l.label)
  return bits.join(' \n ')
}

/** The Unit 7 question kinds, whose generators hold every text to `exposedExact`. Unit 8 reuses the same bound. */
const UNIT7_QUESTIONS: ReadonlySet<string> = new Set(['geometricMean', 'rightAltitude', 'pythagorean', 'pythagoreanConverse', 'pythagoreanWords', 'specialRight', 'trigRatio', 'trigSide', 'trigAngle', 'elevationStory', 'elevationTwo'])
const EXACT_BOUND_QUESTIONS: ReadonlySet<string> = new Set([
  ...UNIT7_QUESTIONS,
  'tangent',
  'circleArcs',
  'chords',
  'inscribed',
  'insideAngle',
  'outsideAngle',
  'segmentLengths',
  'circleEquation',
  'polygonArea',
  'specialArea',
  'regularArea',
  'circleArea',
  'arcSector',
  'circleSegment',
  'areaRatio',
  'shadedRegion',
  'geoProbability',
  'coordPartition',
  'coordVector',
  'coordFigure',
  'coordQuad',
  'imagePoint',
  'solidArea',
  'solidVolume',
])

/**
 * Like `exposed`, with a radical bound to the number it touches: in "6√2" neither 6 nor √2 is shown on its own, and a
 * decimal's digits are not a whole number ("6.5" does not show 6). "6√2" itself, "6" in "(6, 2)" or "x + 6", and an
 * answer ending a sentence ("is 6.") still count. π binds the same way: "6π" does not show a 6.
 */
export function exposedExact(blob: string, secret: string): boolean {
  const trimmed = secret.trim()
  if (!trimmed) return false
  const esc = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^0-9A-Za-z√π.])${esc}(?![0-9A-Za-z√π]|\\.\\d)`).test(blob)
}

/** True when `secret` shows up as its own number, not as a digit inside a longer one. */
export function exposed(blob: string, secret: string): boolean {
  const trimmed = secret.trim()
  if (!trimmed) return false
  const esc = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^0-9A-Za-z√])${esc}(?:$|[^0-9A-Za-z])`).test(blob)
}
