/**
 * Cross-layer contracts for Math & Science Trainer.
 *
 * Layers (imports flow downward only):
 *   shared  <-  engine  <-  notation  <-  content  <-  ui
 *
 * This file is TYPES + small constant tables only. No logic.
 * Every layer codes against these types; change them only additively and report it.
 */

import type { LessonId, LessonMistakeId } from './lessons'

// ---------------------------------------------------------------------------
// Basic vocabulary
// ---------------------------------------------------------------------------

export type RelOp = '=' | '<' | '<=' | '>' | '>='
/** `h` is the difference-quotient step; the parser accepts it only when the problem owns it (ctx.vars). */
export type VarName = 'x' | 'y' | 'n' | 'h'
export type ModuleId = LessonId | 'numberLine' | 'inequalities' | 'evenOdd' | 'inverses' | 'propertiesDrill' | 'sigFigs' | 'atoms' | 'diffQuotient' | 'graphFeatures' | 'domainRange' | 'composition' | 'functionOps' | 'transformations' | 'piecewiseRate' | 'electrons' | 'quantumNumbers' | 'periodic' | 'quadratics' | 'optimization' | 'polyDivision' | 'polyZeros' | 'rationalFns' | 'signCharts' | 'complexNums' | 'logForms' | 'logProperties' | 'expLogEquations' | 'expLogGraphs' | 'expModels' | 'angleMeasure' | 'rightTriangle' | 'unitCircle' | 'sinusoids' | 'otherTrigGraphs' | 'inverseTrig' | 'trigIdentities' | 'trigFormulas' | 'trigEquations' | 'obliqueTriangles' | 'geoSegments' | 'geoAngles' | 'geoLogic' | 'geoProof' | 'geoParallel' | 'geoPolygonAngles' | 'geoCongruence' | 'geoIsosceles' | 'geoTriangleProofs' | 'geoParallelograms' | 'geoSpecialQuads' | 'geoTrapezoids' | 'geoRatios' | 'geoSimilarTriangles' | 'geoProportionalParts' | 'geoRightSimilar' | 'geoPythagorean' | 'geoSpecialRight' | 'geoTrigRatios' | 'geoElevDepress' | 'geoTangentChords' | 'geoCircleAngles' | 'geoCircleMeasures' | 'ionicNames' | 'molecularAcids' | 'ionicBonding' | 'covalentBonding' | 'reactions' | 'moles' | 'chemFormulas' | 'factoring' | 'geoPolygonArea' | 'geoCircleArea' | 'geoAreaRatios' | 'geoPrismsPyramids' | 'geoCoordinate' | 'geoTransform' | 'geoQuadProofs' | 'geoSimilarProofs'
export type CalcId = 'ti84' | 'nspire'

/** Fine-grained property tags. Canonical steps carry one; the engine's move detector reports one. */
export type PropertyTag =
  | 'add_both'
  | 'sub_both'
  | 'mul_both'
  | 'div_both'
  | 'mul_div_neg_flip'
  | 'clear_denominator'
  | 'reciprocal_multiply'
  | 'distribute'
  | 'combine_like'
  | 'commutative'
  | 'associative'
  | 'factor'
  | 'rewrite_fraction'
  | 'simplify'
  | 'cube_both'
  | 'square_both'
  | 'cube_root_both'
  | 'root_both_pm'
  | 'swap_sides'
  | 'swap_xy'
  | 'rename_inverse'

/** Coarse chips the student picks from ("which property justified this step?"). */
export type ChipId =
  | 'add_sub'
  | 'mul_div'
  | 'distribute'
  | 'combine_like'
  | 'commutative'
  | 'associative'
  | 'factor'
  | 'power_both'
  | 'root_both'
  | 'rewrite_fraction'
  | 'swap_sides'
  | 'swap_xy'
  | 'simplify'
  | 'rename_inverse'

export const CHIP_OF_TAG: Record<PropertyTag, ChipId> = {
  add_both: 'add_sub',
  sub_both: 'add_sub',
  mul_both: 'mul_div',
  div_both: 'mul_div',
  mul_div_neg_flip: 'mul_div',
  clear_denominator: 'mul_div',
  reciprocal_multiply: 'mul_div',
  distribute: 'distribute',
  combine_like: 'combine_like',
  commutative: 'commutative',
  associative: 'associative',
  factor: 'factor',
  rewrite_fraction: 'rewrite_fraction',
  simplify: 'simplify',
  cube_both: 'power_both',
  square_both: 'power_both',
  cube_root_both: 'root_both',
  root_both_pm: 'root_both',
  swap_sides: 'swap_sides',
  swap_xy: 'swap_xy',
  rename_inverse: 'rename_inverse',
}

export const CHIP_LABEL: Record<ChipId, string> = {
  add_sub: 'add/subtract both sides',
  mul_div: 'multiply/divide both sides (flip if negative!)',
  distribute: 'distribute',
  combine_like: 'combine like terms',
  commutative: 'commutative reorder',
  associative: 'associative regroup',
  factor: 'factor',
  power_both: 'cube/square both sides',
  root_both: 'take root (± if even!)',
  rewrite_fraction: 'rewrite fraction',
  swap_sides: 'swap sides',
  swap_xy: 'swap x and y',
  simplify: 'simplify arithmetic',
  rename_inverse: 'rename to f⁻¹(x)',
}

/** Chips that describe a same-side rewrite (graded as a family unless the classifier is confident). */
export const REWRITE_CHIPS: readonly ChipId[] = [
  'distribute',
  'combine_like',
  'commutative',
  'associative',
  'factor',
  'rewrite_fraction',
  'simplify',
]

export const ALL_CHIPS: readonly ChipId[] = [
  'add_sub',
  'mul_div',
  'distribute',
  'combine_like',
  'commutative',
  'associative',
  'factor',
  'power_both',
  'root_both',
  'rewrite_fraction',
  'swap_sides',
  'swap_xy',
  'simplify',
  'rename_inverse',
]

// ---------------------------------------------------------------------------
// Error patterns (the coaching library)
// ---------------------------------------------------------------------------

export type ErrorPatternId =
  // final-answer / notation matchers (notation layer)
  | 'backwards_interval'
  | 'dropped_union'
  | 'bracket_point'
  | 'set_interval_mismatch'
  | 'wrong_side'
  | 'endpoint_type'
  | 'infinity_bracket'
  | 'empty_interval'
  // inequality direction matchers (engine)
  | 'no_sign_flip'
  | 'flip_on_positive'
  | 'flip_on_add'
  | 'swap_sides_no_reverse'
  | 'nonconstant_multiplier_inequality'
  // algebra step matchers (engine)
  | 'cbrt_sign_dropped'
  | 'dropped_pm'
  | 'minus_teleport'
  | 'partial_distribute'
  | 'negative_not_distributed'
  | 'const_into_radical'
  | 'op_on_one_term'
  | 'reciprocal_coeff'
  | 'term_across_sign'
  | 'power_over_sum'
  | 'split_denominator'
  | 'cancel_term'
  | 'add_denominators'
  | 'sqrt_square_abs'
  | 'divide_by_variable'
  | 'squaring_caveat'
  | 'combine_unlike'
  | 'neg_power_sign'
  | 'substitution_error'
  | 'reciprocal_as_inverse'
  | 'swap_misname'
  // difference quotient (engine/diffQuotient.ts; precalculus Unit 1 Day 5)
  | 'dq_fx_plus_h'
  | 'dq_fx_plus_fh'
  | 'dq_partial_sub'
  | 'dq_partial_cancel'
  | 'dq_forgot_divide'
  | 'dq_set_h_zero'
  // significant figures (engine/sigfigs; chemistry module)
  | 'sf_leading_zeros'
  | 'sf_trailing_zeros_decimal'
  | 'sf_placeholder_zeros'
  | 'sf_captive_zero'
  | 'sf_addsub_rule_on_muldiv'
  | 'sf_muldiv_rule_on_addsub'
  | 'sf_most_precise'
  | 'sf_unrounded'
  | 'sf_truncated'
  | 'sf_places_not_figures'
  | 'sf_dropped_zero'
  | 'sf_extra_zeros'
  | 'sf_ambiguous_zeros'
  | 'sf_lost_placeholders'
  | 'sf_exact_limited'
  | 'sf_rounded_early'
  | 'sf_sci_changed_figures'
  | 'sf_sci_exponent'
  | 'sf_sci_form'
  // atomic structure (engine/atoms; chemistry module)
  | 'at_neutrons_as_mass_number'
  | 'at_swapped_a_z'
  | 'at_electrons_ignored_charge'
  | 'at_charge_sign_flipped'
  | 'at_protons_changed_for_ion'
  | 'at_element_from_electrons'
  | 'at_mass_protons_electrons'
  | 'at_mass_neutrons_only'
  | 'at_symbol_case'
  | 'at_unweighted_average'
  | 'at_percent_not_decimal'
  | 'at_mass_numbers_used'
  | 'at_isotope_left_out'
  | 'at_assumed_even_split'
  | 'at_abundance_swapped'
  | 'at_abundance_sum'
  // electrons and light (content/modules/electrons; chemistry ch. 5). Light mistakes are graded in the
  // module. Electron-configuration mistakes are one id per EconfigMistakeKind, graded by engine/econfig.
  | 'lt_no_conversion'
  | 'lt_conversion_backwards'
  | 'lt_multiplied'
  | 'lt_inverted'
  | 'lt_energy_divided'
  | 'lt_energy_no_c'
  | 'lt_wrong_unit'
  | 'lt_order_reversed'
  | 'ec_electron_count'
  | 'ec_subshell_overfilled'
  | 'ec_subshell_nonexistent'
  | 'ec_filling_order'
  | 'ec_exception_missed'
  | 'ec_exception_misapplied'
  | 'ec_ion_charge_ignored'
  | 'ec_ion_wrong_direction'
  | 'ec_ion_removed_from_3d'
  | 'ec_ion_wrong_number'
  | 'ec_core_wrong'
  | 'ec_core_not_earlier'
  | 'ec_valence_total_electrons'
  | 'ec_valence_last_subshell'
  | 'ec_hund_broken'
  | 'ec_pauli_broken'
  | 'ec_unpaired_from_wrong_diagram'
  // reading a graph (content/modules/graphFeatures; precalculus)
  | 'gf_union_between_points'
  | 'gf_y_for_intervals'
  | 'gf_brackets_at_turns'
  | 'gf_swapped_inc_dec'
  | 'gf_global_on_ray'
  | 'gf_global_not_local'
  | 'gf_not_turning_point'
  | 'gf_swapped_coordinates'
  // domain, range, composition (engine/functions; content registers the ids). One per FunctionMistakeKind.
  | 'fn_domain_forgot_denominator'
  | 'fn_domain_root_strict'
  | 'fn_domain_root_denominator_zero'
  | 'fn_domain_odd_root_restricted'
  | 'fn_domain_no_flip'
  | 'fn_domain_gave_range'
  | 'fn_domain_denominator_nonneg'
  | 'fn_range_gave_domain'
  | 'fn_range_reflection_ignored'
  | 'fn_range_included_asymptote'
  | 'fn_compose_product'
  | 'fn_compose_reversed'
  | 'fn_compose_sum'
  | 'fn_compose_no_parens'
  | 'fn_compose_partial_sub'
  | 'fn_value_product'
  | 'fn_value_reversed'
  | 'fn_composite_domain_simplified'
  | 'fn_composite_domain_inner_only'
  // transformations, piecewise, average rate (engine/transformations; content registers the ids).
  // One per TransformMistakeKind: tr_ for the transformation kinds, pw_ for piecewise, rate_ kept as named.
  | 'tr_h_shift_reversed'
  | 'tr_v_shift_reversed'
  | 'tr_h_factor_inverted'
  | 'tr_v_factor_inverted'
  | 'tr_reflection_wrong_axis'
  | 'tr_unfactored_shift'
  | 'tr_missing_reflection'
  | 'tr_missing_step'
  | 'tr_extra_step'
  | 'tr_shift_wrong_axis'
  | 'tr_h_factor_outside'
  | 'tr_h_order'
  | 'tr_v_order'
  | 'tr_factors_swapped'
  | 'tr_v_factor_inside'
  | 'tr_v_shift_inside'
  | 'pw_piecewise_boundary'
  | 'pw_piecewise_wrong_piece'
  | 'pw_piecewise_value_where_undefined'
  | 'pw_piecewise_undefined_where_defined'
  // More piecewise practice (content/modules/piecewiseRate). One id per slip the module computes
  // for the problem in front of her. A candidate equal to the right answer is never used.
  | 'pw_domain_gap'
  | 'pw_domain_closed'
  | 'pw_range_from_x'
  | 'pw_range_unrestricted'
  | 'pw_k_wrong_piece'
  | 'pw_k_sign'
  | 'pw_k_other_boundary'
  | 'pw_write_boundary'
  | 'pw_write_slope'
  | 'pw_write_intercept'
  | 'pw_write_overlap'
  | 'rate_sign_flipped'
  | 'rate_no_division'
  | 'rate_inverted'
  | 'rate_divided_by_b'
  // polynomials (engine/polynomials; precalculus Unit 2: completing the square, synthetic division, zeros,
  // rational roots). One per PolyMistakeKind, prefix poly_; content/modules/polynomials/patterns.ts maps them.
  | 'poly_cs_no_factor_a'
  | 'poly_cs_unbalanced'
  | 'poly_cs_constant_not_scaled'
  | 'poly_cs_half_or_square'
  | 'poly_cs_h_sign'
  | 'poly_cs_vertex_swapped'
  | 'poly_sd_wrong_sign_c'
  | 'poly_sd_missing_placeholder'
  | 'poly_sd_subtracted'
  | 'poly_sd_first_coefficient'
  | 'poly_sd_quotient_degree'
  | 'poly_sd_remainder_last_quotient'
  | 'poly_zero_sign_reversed'
  | 'poly_zero_nonmonic_factor'
  | 'poly_multiplicity_ignored'
  | 'poly_multiplicity_wrong_zero'
  | 'poly_cross_touch_swapped'
  | 'poly_end_sign_ignored'
  | 'poly_end_parity_swapped'
  | 'poly_lead_coefficient_omitted'
  | 'poly_rrt_inverted'
  | 'poly_rrt_no_plus_minus'
  | 'poly_rrt_integers_only'
  | 'poly_rrt_wrong_coefficients'
  // factoring polynomials (content/modules/factoring; precalculus Unit 2 review). Each is named from her product
  // multiplied out (or its factors) for this problem's numbers; see docs/progress/factoring.md.
  | 'fa_gcf_not_greatest'
  | 'fa_gcf_dropped_one'
  | 'fa_sum_of_squares'
  | 'fa_diff_as_square'
  | 'fa_square_sign'
  | 'fa_cube_middle_sign'
  | 'fa_cube_middle_doubled'
  | 'fa_cube_last_negative'
  | 'fa_cube_binomial_cubed'
  | 'fa_cube_root_coefficient'
  | 'fa_tri_signs_swapped'
  | 'fa_tri_wrong_pair'
  | 'fa_group_sign'
  | 'fa_stopped_early'
  // operations with functions (content/modules/functionOps; precalculus Unit 1). One id per slip the
  // module computes for the problem in front of her. A candidate equal to the right answer is never used.
  | 'op_wrong_function'
  | 'op_sign_flipped'
  | 'op_difference_reversed'
  | 'op_quotient_flipped'
  | 'op_order_reversed'
  | 'op_product_for_composition'
  | 'op_composition_for_product'
  | 'op_undefined_missed'
  | 'op_minus_not_distributed'
  | 'op_inner_not_squared'
  // rational functions (content/modules/rationalFns; precalculus Unit 2). One id per slip the module
  // computes for the function in front of her. A candidate equal to the right answer is never used.
  | 'rf_hole_as_asymptote'
  | 'rf_asymptote_from_numerator'
  | 'rf_hole_left_out'
  | 'rf_hole_y_unreduced'
  | 'rf_degree_rule'
  | 'rf_ratio_not_leading'
  | 'rf_slant_remainder'
  | 'rf_intercept_at_hole'
  | 'rf_intercept_swapped'
  | 'rf_extraneous_kept'
  | 'rf_valid_dropped'
  // polynomial and rational inequalities (content/modules/signCharts; precalculus Unit 2). One id per slip
  // the module computes for the inequality in front of her. A candidate equal to the right answer is never used.
  | 'sc_denominator_included'
  | 'sc_endpoints_wrong'
  | 'sc_even_sign_flip'
  | 'sc_signs_reversed'
  | 'sc_not_one_side'
  | 'sc_multiplied_by_denominator'
  | 'sc_critical_missing'
  | 'sc_wrong_intervals'
  // complex numbers (content/modules/complexNums; precalculus Unit 2). One id per slip the module
  // computes for the problem in front of her. A candidate equal to the right answer is never used.
  | 'cx_i_squared_positive'
  | 'cx_foil_dropped'
  | 'cx_conjugate_wrong'
  | 'cx_not_simplified'
  | 'cx_power_cycle'
  | 'cx_sqrt_product'
  | 'cx_sqrt_negative_sign'
  | 'cx_discriminant_sign'
  | 'cx_conjugate_missing'
  | 'cx_half_formula'
  // honors geometry (content/modules/geometry). One id per slip the module computes for the figure in
  // front of her. A candidate equal to the right answer is never used.
  | 'geo_answered_x'
  | 'geo_parts_equal'
  | 'geo_part_equals_whole'
  | 'geo_half_for_whole'
  | 'geo_midpoint_subtracted'
  | 'geo_endpoint_averaged'
  | 'geo_distance_not_squared'
  | 'geo_distance_no_root'
  | 'geo_comp_supp_swapped'
  | 'geo_vertical_as_supplementary'
  | 'geo_linear_pair_equal'
  | 'geo_complement_reversed'
  // honors geometry Unit 2 (content/modules/geometry). Detected from the choice she picked, not from a
  // nearby value. A wrong choice that is none of these stays a plain wrong answer.
  | 'geo_converse_inverse_swapped'
  | 'geo_contrapositive_half'
  | 'geo_contrapositive_unswitched'
  | 'geo_false_converse'
  | 'geo_counterexample_hypothesis'
  | 'geo_affirm_conclusion'
  | 'geo_deny_hypothesis'
  | 'geo_syllogism_order'
  | 'geo_missed_detachment'
  | 'geo_midpoint_for_addition'
  | 'geo_addition_for_midpoint'
  | 'geo_substitution_for_transitive'
  | 'geo_equality_for_postulate'
  | 'geo_reflexive_for_symmetric'
  | 'geo_congruent_for_midpoint'
  | 'geo_linear_for_vertical'
  | 'geo_vertical_for_linear'
  // periodic table (content/modules/periodic; chemistry chapter 6). One id per slip the module
  // computes for the problem in front of her. A candidate equal to the right answer is never used.
  | 'pt_trend_reversed'
  | 'pt_radius_like_ionization'
  | 'pt_group_number_valence'
  | 'pt_hydrogen_metal'
  | 'pt_helium_p_block'
  | 'pt_cation_larger'
  | 'pt_anion_smaller'
  | 'pt_isoelectronic_electron_count'
  | 'pt_period_as_valence'
  | 'pt_f_as_d_block'
  | 'pt_helium_octet'
  | 'pt_valence_is_atomic_number'
  | 'pt_valence_is_period'
  | 'pt_alkaline_called_alkali'
  | 'pt_alkali_called_alkaline'
  | 'pt_metalloid_called_metal'
  | 'pt_metal_called_metalloid'
  | 'pt_why_shells_across_period'
  | 'pt_why_shielding_same_shell'
  | 'pt_why_protons_down_group'
  // quantum numbers and orbitals (content/modules/quantumNumbers; chemistry chapter 5).
  // One id per slip the module computes for the problem in front of her.
  | 'qn_l_equals_n'
  | 'qn_ml_out_of_range'
  | 'qn_ms_integer'
  | 'qn_n_zero'
  | 'qn_shell_orbitals_as_electrons'
  | 'qn_shell_electrons_as_orbitals'
  | 'qn_sublevel_electrons_as_orbitals'
  | 'qn_ml_missing_zero'
  | 'qn_ml_nonnegative'
  | 'qn_ml_as_l'
  | 'qn_ml_as_n'
  | 'qn_dxy_dx2y2_swapped'
  | 'qn_p_axis_mixed'
  | 'qn_same_spin'
  | 'qn_same_four'
  // honors geometry Unit 3 (content/modules/geometry). Each id is the value that slip produces
  // on this problem: a wrong angle name, a wrong equation, or the number the wrong relationship gives.
  | 'geo_same_side_congruent'
  | 'geo_alt_int_corr_swapped'
  | 'geo_alt_ext_corr_swapped'
  | 'geo_parallel_only_when_not'
  | 'geo_congruent_as_same_side'
  | 'geo_perp_reciprocal_only'
  | 'geo_perp_sign_only'
  | 'geo_parallel_kept_intercept'
  | 'geo_vertical_as_zero'
  | 'geo_exterior_adjacent'
  | 'geo_interior_sum_n180'
  | 'geo_interior_not_divided'
  | 'geo_exterior_180_over_n'
  | 'geo_sides_from_interior_360'
  | 'geo_sides_from_exterior_180'
  | 'geo_exterior_sum_as_interior'
  | 'geo_lines_relation_swapped'
  // exponentials and logarithms (engine/logs; precalculus). Each id fires only when the slip produces her
  // line or answer for the problem in front of her. log_check_answers is the caveat of a legal step that
  // widens the domain (like squaring_caveat), not a mistake.
  | 'log_sum_split'
  | 'log_product_as_product'
  | 'log_quotient_as_quotient'
  | 'log_power_as_power'
  | 'log_coefficient_as_power'
  | 'log_coefficient_inside'
  | 'log_change_base_inverted'
  | 'log_identity_misused'
  | 'log_power_abs'
  | 'log_exp_sum_split'
  | 'log_exp_power_added'
  | 'log_exp_negative_exponent'
  | 'log_exp_coefficient_base'
  | 'log_convert_swapped'
  | 'log_convert_multiplied'
  | 'log_convert_dropped'
  | 'log_one_side'
  | 'log_extraneous_kept'
  | 'log_valid_rejected'
  | 'log_value_sign'
  | 'log_value_divided'
  | 'log_ln_confused'
  | 'log_check_answers'
  // precalculus Unit 3, second half (content/modules/expLogGraphs, expModels). Each id is the answer that slip
  // gives on THIS problem, computed by the template. The prefix is exp_ for the graphs and inverses too: every
  // log_ id belongs to the logs core (engine/logs/types.ts reads LogMistakeId as "every log_ id").
  // Graphs of a·b^(x − h) + k and a·log_b(x − h) + k:
  | 'exp_asymptote_unshifted'
  | 'exp_shift_sign'
  | 'exp_sign_of_a'
  | 'exp_endpoint_closed'
  | 'exp_domain_range_swapped'
  | 'exp_asymptote_axis'
  | 'exp_intercept_shift'
  | 'exp_base_direction'
  // Inverses of exponential and log functions:
  | 'exp_inverse_shift'
  | 'exp_inverse_base_swapped'
  | 'exp_inverse_reciprocal'
  // Interest, half-life, and continuous growth word problems:
  | 'exp_rate_percent'
  | 'exp_wrong_period'
  | 'exp_simple_interest'
  | 'exp_continuous_swapped'
  | 'exp_exponent_missing'
  | 'exp_halflife_inverted'
  | 'exp_halflife_base'
  | 'exp_halflife_decayed'
  | 'exp_growth_no_log'
  | 'exp_growth_log_diff'
  | 'exp_growth_swapped'
  // chemical nomenclature (engine/nomenclature; chemistry chapter 7). Each id fires only when her answer is
  // exactly what that slip produces for the compound or ion in front of her; never on a right answer.
  | 'nm_charges_unbalanced'
  | 'nm_not_lowest_ratio'
  | 'nm_parentheses_missing'
  | 'nm_crisscross_reversed'
  | 'nm_numeral_as_subscript'
  | 'nm_unit_ion_reduced'
  | 'nm_polyatomic_formula_wrong'
  | 'nm_anion_first'
  | 'nm_prefix_on_ionic'
  | 'nm_numeral_missing'
  | 'nm_numeral_wrong'
  | 'nm_numeral_on_fixed'
  | 'nm_ide_for_polyatomic'
  | 'nm_ate_ite_swapped'
  | 'nm_per_hypo_wrong'
  | 'nm_element_name_for_anion'
  | 'nm_hydrogen_prefix_wrong'
  | 'nm_prefix_missing'
  | 'nm_mono_on_first'
  | 'nm_molecular_reduced'
  | 'nm_stock_on_molecular'
  | 'nm_hydro_on_oxyacid'
  | 'nm_hydro_missing'
  | 'nm_ic_ous_swapped'
  | 'nm_acid_root'
  | 'nm_acid_named_as_salt'
  | 'nm_acid_anion_ending'
  | 'nm_hydrate_count_wrong'
  | 'nm_ion_charge_wrong'
  | 'nm_class_ammonium_molecular'
  | 'nm_class_hydrate_ignored'
  | 'nm_class_acid_ignored'
  // ionic and metallic bonding (content/modules/ionicBonding; chemistry chapter 8). Each id fires only
  // when her answer is exactly what that slip produces for the element, ion or pair in front of her.
  | 'ib_valence_dblock'
  | 'ib_gain_lose'
  | 'ib_charge_sign'
  | 'ib_dots_neutral'
  | 'ib_dots_all'
  | 'ib_transfer_count'
  | 'ib_props_electrons'
  | 'ib_props_molecules'
  | 'ib_props_weak'
  | 'mb_fixed_electrons'
  | 'mb_ionic_confusion'
  // covalent bonding (content/modules/covalentBonding; chemistry chapter 9). Each id fires only
  // when her answer is exactly what that slip produces for the molecule, pair or counts in front of her.
  | 'cb_transfer_share'
  | 'cb_h_octet'
  | 'cb_pairs_swapped'
  | 'cb_pairs_for_electrons'
  | 'cb_electron_groups_shape'
  | 'cb_angle_wrong_shape'
  | 'cb_en_negative'
  | 'cb_bands_flipped'
  | 'cb_polar_because_bonds'
  | 'cb_hbond_any_h'
  // the mole, percent composition and formulas (content/modules/moles and chemFormulas; chemistry
  // chapter 10). Each id fires only when her answer is exactly what that slip produces for the
  // substance and the numbers in front of her (compared at her own significant figures).
  | 'mo_particle_kind'
  | 'mo_avogadro_inverted'
  | 'mo_molecules_for_atoms'
  | 'mo_stopped_at_moles'
  | 'mo_molar_mass_inverted'
  | 'mo_atomic_mass_for_molar'
  | 'mo_subscripts_ignored'
  | 'mo_paren_first_only'
  | 'mo_diatomic_single'
  | 'mo_hydrate_water_left_out'
  | 'mo_hydrate_water_once'
  | 'mo_molar_volume_inverted'
  | 'mo_stp_misapplied'
  | 'mo_percent_by_count'
  | 'mo_percent_one_atom'
  | 'mo_percent_part_over_part'
  | 'mo_mass_ratio_as_mole_ratio'
  | 'mo_ratio_rounded'
  | 'mo_empirical_as_molecular'
  // chemical reactions (content/modules/reactions; chemistry chapter 11). Each id fires only when her
  // answer is exactly what that slip gives for this term, equation or pairing (or, for the two balance
  // ids, when her coefficients have exactly that property).
  | 'rx_coef_first_only'
  | 'rx_paren_first_only'
  | 'rx_add_not_multiply'
  | 'rx_not_lowest'
  | 'rx_element_unbalanced'
  | 'rx_combo_decomp_swapped'
  | 'rx_single_double_swapped'
  | 'rx_activity_backwards'
  | 'rx_diatomic_single'
  | 'rx_not_swapped'
  | 'rx_combustion_products'
  // honors geometry Unit 4 (content/modules/geometry). Each id is the exact pick or number
  // that slip produces on this problem: a method that does not apply, or the wrong vertex.
  | 'geo_ssa_as_congruence'
  | 'geo_aaa_as_congruence'
  | 'geo_sas_not_included'
  | 'geo_asa_aas_swapped'
  | 'geo_hl_no_right'
  | 'geo_vertices_out_of_order'
  | 'geo_cpctc_too_soon'
  | 'geo_shared_side_missed'
  | 'geo_base_angles_wrong_vertex'
  | 'geo_equilateral_angle_for_side'
  | 'geo_vertical_angles_missed'
  // honors geometry Unit 5, quadrilaterals (content/modules/geometry). Each id is the exact number or pick
  // that slip produces on this problem: a parallelogram property used the wrong way, a special
  // quadrilateral's property used on another, a midsegment or median off by the factor of 2, or a name.
  | 'geo_consecutive_angles_equal'
  | 'geo_opposite_angles_supplementary'
  | 'geo_diagonal_half_as_whole'
  | 'geo_diagonals_assumed_congruent'
  | 'geo_parallelogram_as_rhombus'
  | 'geo_rect_rhombus_swapped'
  | 'geo_median_not_halved'
  | 'geo_median_as_base'
  | 'geo_midsegment_doubled'
  | 'geo_kite_angles_wrong_pair'
  | 'geo_trapezoid_as_parallelogram'
  | 'geo_parallel_congruent_mixed'
  | 'geo_one_pair_half_test'
  | 'geo_consecutive_marks_as_opposite'
  | 'geo_one_diagonal_bisected'
  | 'geo_parallelogram_test_missed'
  | 'geo_square_not_rectangle'
  | 'geo_not_most_specific'
  | 'geo_converse_property'
  | 'geo_slope_inverted'
  // honors geometry Unit 6, similarity (content/modules/geometry). Each id is the exact number or pick that slip
  // produces on this problem: a proportion set up or solved the wrong way, parts matched by where they are drawn
  // instead of by the letters, a ratio upside down, or a similarity test used where it does not apply.
  | 'geo_matched_by_position'
  | 'geo_part_over_whole'
  | 'geo_scale_factor_inverted'
  | 'geo_perimeter_ratio_squared'
  | 'geo_cross_multiplied_wrong'
  | 'geo_geometric_as_arithmetic'
  | 'geo_bisector_ratio_swapped'
  | 'geo_ssa_as_similarity'
  | 'geo_corresponding_supplementary'
  | 'geo_shadows_crossed'
  | 'geo_shared_angle_missed'
  | 'geo_similarity_test_missed'
  | 'geo_sss_two_pairs'
  | 'geo_aa_one_angle'
  | 'geo_proportion_distribute'
  | 'geo_mean_not_rooted'
  | 'geo_angle_scaled'
  | 'geo_one_ratio_inverted'
  // honors geometry Unit 7, right triangles (content/modules/geometry). Each id is the exact number or pick that slip
  // produces on this problem: a geometric mean in a right triangle paired with the wrong lengths, the converse of the
  // Pythagorean Theorem read from the wrong side or the wrong way, a radical squared without its coefficient, or the
  // whole of a length where the right triangle inside a figure has half of it.
  | 'geo_leg_far_segment'
  | 'geo_altitude_leg_mixed'
  | 'geo_converse_wrong_side'
  | 'geo_triangle_inequality_skipped'
  | 'geo_acute_obtuse_swapped'
  | 'geo_coefficient_not_squared'
  | 'geo_half_not_taken'
  // honors geometry Unit 7, second half (the tangent, sine and cosine ratios; elevation and depression). The ratio
  // slips themselves reuse the precalculus trig_ ids. This one is the two-observation picture: the two ground
  // distances added where they should be subtracted, or the reverse.
  | 'geo_distances_combined'
  // honors geometry Unit 8, circles (content/modules/geometry). Each id is the exact number, point, or pick that slip
  // produces on THIS problem: an inscribed angle left as the whole arc or an arc left as the angle, the half-sum used
  // where the half-difference belongs (or the reverse), a major arc named as the minor, an arc added instead of taken
  // from the full circle, opposite angles of an inscribed quadrilateral not made supplementary, a triangle in a
  // semicircle whose third angle is not found from the right angle, a semicircle read as a quarter, a tangent checked
  // for a right angle at the wrong vertex, a tangent-secant product without the square, a secant product using the
  // inside part, the parts of crossing chords multiplied the wrong way, a diameter used as a radius, a radius left as
  // its square, the center's signs read backwards, or the sides around a circle paired with the wrong neighbors.
  | 'geo_inscribed_not_halved'
  | 'geo_arc_not_doubled'
  | 'geo_half_sum_difference_swapped'
  | 'geo_major_minor_swapped'
  | 'geo_arcs_not_from_full'
  | 'geo_cyclic_not_supplementary'
  | 'geo_semicircle_right_missed'
  | 'geo_semicircle_as_quarter'
  | 'geo_tangent_right_vertex'
  | 'geo_tangent_not_squared'
  | 'geo_secant_part_not_whole'
  | 'geo_chord_parts_crossed'
  | 'geo_diameter_for_radius'
  | 'geo_radius_unsquared'
  | 'geo_center_signs_flipped'
  | 'geo_circumscribed_adjacent'
  // honors geometry Unit 9, areas of polygons (content/modules/geometry). Each id is the exact number that slip
  // produces on THIS problem: a slanted side used as the height, the half left off a triangle, trapezoid, rhombus
  // or kite, a half taken on a rectangle or parallelogram, the bases of a trapezoid multiplied, the perimeter given
  // for the area or the area given for the perimeter, or the apothem swapped with the radius.
  | 'geo_slant_as_height'
  | 'geo_area_not_halved'
  | 'geo_half_applied'
  | 'geo_bases_multiplied'
  | 'geo_perimeter_for_area'
  | 'geo_area_for_perimeter'
  | 'geo_apothem_for_radius'
  // honors geometry Unit 9, the circle half (content/modules/geometry/unit9Circles.ts). Each id is the exact number
  // that slip produces on THIS problem: the circumference and the area swapped, the diameter and the radius swapped,
  // the radius left unsquared, the π left off, the whole circle given for an arc or a sector, the arc length and the
  // sector's area swapped, the arc's degree measure given as its length, and the triangle not taken away from the
  // sector (or added to it) for a segment of a circle.
  | 'geo_circumference_for_area'
  | 'geo_area_for_circumference'
  | 'geo_circle_diameter_as_radius'
  | 'geo_circle_radius_as_diameter'
  | 'geo_circle_radius_not_squared'
  | 'geo_pi_left_off'
  | 'geo_sector_fraction_left_off'
  | 'geo_arc_sector_swapped'
  | 'geo_arc_measure_for_length'
  | 'geo_segment_triangle_not_subtracted'
  | 'geo_segment_triangle_added'
  // honors geometry Unit 9, the last module (content/modules/geometry/unit9Ratios.ts): ratios of areas, shaded regions
  // and geometric probability. Each id is the exact value that slip gives on THIS problem: the ratio of the bases
  // squared for triangles that only share a height, a scale factor given as the ratio of the areas or the reverse, a
  // ratio turned around, a part compared with the other part where the whole was asked (or the reverse), the outer
  // area given for the shaded one, the two areas added, the radius used as the side of an inscribed square or
  // triangle, and the probability of the other region.
  | 'geo_area_ratio_squared'
  | 'geo_area_ratio_not_squared'
  | 'geo_scale_from_areas_not_rooted'
  | 'geo_area_ratio_reversed'
  | 'geo_part_to_part_for_whole'
  | 'geo_region_not_subtracted'
  | 'geo_region_added'
  | 'geo_inscribed_side_from_radius'
  | 'geo_probability_complement'
  // honors geometry Unit 12, transformations in the coordinate plane (content/modules/geometry/unit12Transform.ts).
  // Each id is the exact point or number that slip gives on THIS problem: reflecting across the other axis,
  // wrong signs across y = x or y = −x, reflecting across x = a or y = b from the origin, reversing a
  // translation's direction or swapping its x and y shifts, rotating in the opposite direction, changing signs
  // without swapping on a 90° or 270° rotation, changing only one sign on a 180° rotation, scaling only one
  // coordinate in a dilation, dilating from the origin instead of another center, inverting the scale factor,
  // or applying a composition in the wrong order.
  | 'geo_reflect_other_axis'
  | 'geo_reflect_diag_signs'
  | 'geo_reflect_from_origin'
  | 'geo_translate_reversed'
  | 'geo_translate_swapped'
  | 'geo_rotate_wrong_direction'
  | 'geo_rotate_no_swap'
  | 'geo_rotate_one_sign'
  | 'geo_dilation_one_coord'
  | 'geo_dilation_from_origin'
  | 'geo_dilation_scale_inverted'
  | 'geo_compose_wrong_order'
  // honors geometry Unit 10, first half (content/modules/geometry/unit10Solids.ts): lateral area, total area and volume
  // of right prisms and regular pyramids. Each id is the exact value that slip gives on THIS problem: the third left
  // off a pyramid's volume, a third put on a prism's volume, the slant height used as the height, the height used as
  // the slant height, the bases left off a total area, one base on a prism, two bases on a pyramid, and a lateral
  // edge used as the slant height.
  | 'geo_pyramid_volume_not_third'
  | 'geo_prism_volume_third'
  | 'geo_slant_for_height'
  | 'geo_height_for_slant'
  | 'geo_bases_left_off'
  | 'geo_prism_one_base'
  | 'geo_pyramid_two_bases'
  | 'geo_lateral_edge_for_slant'
  | 'geo_cube_edges_for_faces'
  // honors geometry Unit 11, coordinate geometry (content/modules/geometry/unit11Coordinate.ts). Each id is the
  // exact point, number, or choice that slip gives on THIS problem: partition ratio used as m/n instead of m/(m+n),
  // partition measured from the wrong endpoint, centroid divided by two instead of three, vector components reversed,
  // magnitude left without its square root or found by adding components, perpendicular vectors tested with the
  // positive reciprocal instead of the negative reciprocal, a quadrilateral named less specifically than it is,
  // or a quadrilateral classified from only one pair of opposite sides.
  | 'geo_partition_part_ratio'
  | 'geo_partition_wrong_end'
  | 'geo_centroid_div_two'
  | 'geo_vector_reversed'
  | 'geo_magnitude_no_root'
  | 'geo_magnitude_added'
  | 'geo_vector_perp_sign'
  | 'geo_coord_quad_less_specific'
  | 'geo_coord_quad_one_pair'
  // Geometry Units 5 and 6, the later two-column proofs.
  | 'geo_pf_theorem_for_converse'
  | 'geo_pf_converse_for_theorem'
  | 'geo_pf_property_for_test'
  | 'geo_pf_test_for_property'
  | 'geo_pf_congruent_for_similar'
  | 'geo_pf_similar_too_soon'
  | 'geo_pf_cross_skipped'
  // precalculus Unit 4, trigonometric functions (engine/trig; content/modules/angleMeasure, unitCircle). Each id is
  // the exact value, angle or quadrant that slip gives on THIS problem, computed by the core; never a right answer.
  | 'trig_conversion_inverted'
  | 'trig_pi_dropped'
  | 'trig_pi_kept'
  | 'trig_coterminal_half_turn'
  | 'trig_coterminal_short'
  | 'trig_negative_direction'
  | 'trig_reference_from_y_axis'
  | 'trig_reference_wrong_way'
  | 'trig_reference_is_coterminal'
  | 'trig_sign_quadrant'
  | 'trig_sin_cos_swapped'
  | 'trig_tan_inverted'
  | 'trig_reciprocal_mixed'
  | 'trig_reciprocal_missing'
  | 'trig_zero_for_undefined'
  | 'trig_undefined_for_zero'
  | 'trig_r_left_out'
  | 'trig_r_not_rooted'
  | 'trig_arc_degrees'
  | 'trig_sector_no_half'
  | 'trig_sector_r_not_squared'
  | 'trig_arc_sector_swapped'
  // precalculus Unit 4, second half (engine/trig; content/modules/rightTriangle, unitCircle uc.given and uc.solve):
  // right-triangle ratios, the special triangles, sides and angles on the calculator, one value and the quadrant, every
  // angle in one turn. Same rule: the value, rounding or list that slip gives on THIS problem; never a right answer.
  | 'trig_opposite_adjacent_swapped'
  | 'trig_hypotenuse_as_leg'
  | 'trig_pythag_added'
  | 'trig_pythag_subtracted'
  | 'trig_side_not_rooted'
  | 'trig_special_root3_two_swapped'
  | 'trig_special_45_two'
  | 'trig_special_wrong_way'
  | 'trig_special_legs_swapped'
  | 'trig_depression_from_vertical'
  | 'trig_radian_mode'
  | 'trig_ratio_for_angle'
  | 'trig_coordinate_sign'
  | 'trig_r_negative'
  | 'trig_solve_reference_only'
  | 'trig_solve_one_answer'
  | 'trig_solve_out_of_range'
  | 'trig_solve_wrong_sign_quadrant'
  // precalculus Unit 5, graphs of the trig functions (engine/trig: wave, shift, xset, points, principal, expr;
  // content/modules/sinusoids, otherTrigGraphs, inverseTrig). Same rule: the value, set, equation or angle that slip
  // gives on THIS problem; never a right answer.
  | 'trig_amplitude_negative'
  | 'trig_amplitude_with_d'
  | 'trig_amplitude_as_span'
  | 'trig_period_as_b'
  | 'trig_period_times_b'
  | 'trig_period_base_mixed'
  | 'trig_shift_not_divided'
  | 'trig_shift_wrong_way'
  | 'trig_midline_zero'
  | 'trig_range_ignores_d'
  | 'trig_sec_range_as_sinusoid'
  | 'trig_reflection_missed'
  | 'trig_asymptotes_zeros_swapped'
  | 'trig_sec_asymptotes_at_sin_zeros'
  | 'trig_period_half'
  | 'trig_period_quarter'
  | 'trig_b_as_period'
  | 'trig_midline_at_extreme'
  | 'trig_cofunction_graph'
  | 'trig_vertical_shift_sign'
  | 'trig_amplitude_as_diameter'
  | 'trig_model_start_point'
  | 'trig_degree_mode'
  | 'trig_model_later_time'
  | 'trig_inverse_other_angle'
  | 'trig_inverse_not_principal'
  | 'trig_arccos_range_as_arcsin'
  | 'trig_inverse_as_reciprocal'
  | 'trig_inverse_cancel_outside'
  | 'trig_inverse_outside_domain'
  | 'trig_inverse_sign_dropped'
  // precalculus Unit 6, analytic trigonometry (engine/trig: identity; content/modules/trigIdentities).
  | 'trig_pythag_sign'
  | 'trig_pythag_no_square'
  | 'trig_reciprocal_wrong_pair'
  | 'trig_quotient_inverted'
  | 'trig_cancel_across_sum'
  | 'trig_square_dropped'
  | 'trig_identity_sign_lost'
  | 'trig_split_denominator'
  // precalculus Unit 6 part 2: sum and difference, double and half angles, trig equations
  // (content/modules/trigFormulas, content/modules/trigEquations). term_across_sign is the linear sign slip.
  | 'ta_formula_mix'
  | 'ta_cos_sign'
  | 'ta_bad_split'
  | 'ta_quadrant_sign'
  | 'ta_double_linear'
  | 'ta_double_mix'
  | 'ta_half_sign'
  | 'ta_half_swap'
  | 'te_one_quadrant'
  | 'te_deg_rad'
  | 'te_lost_solution'
  | 'te_no_solution'
  // precalculus Unit 7, oblique triangles: the laws of sines and cosines, the ambiguous case, area
  // (content/modules/obliqueTriangles). trig_radian_mode and the right-triangle trig_ ids are reused there.
  | 'ot_sines_wrong_pair'
  | 'ot_third_angle_skipped'
  | 'ot_cosines_term_dropped'
  | 'ot_square_root_skipped'
  | 'ot_cos_sign_obtuse'
  | 'ot_cosines_order'
  | 'ot_cosines_wrong_side'
  | 'ot_sine_acute_taken'
  | 'ot_ssa_second_missed'
  | 'ot_ssa_two_claimed'
  | 'ot_area_half_dropped'
  | 'ot_area_cosine'
  | 'ot_heron_perimeter'
  | 'ot_sines_no_pair'
  | 'ot_cosines_for_pair'
  | 'ot_right_missed'
  | 'ot_right_assumed'
  // precalculus Unit 2, optimization with quadratics (engine/optim; content/modules/optimization). Each id is the
  // equation or number that slip gives on THIS problem, computed by the template; never a right answer.
  | 'opt_wall_fenced'
  | 'opt_wall_wrong_side'
  | 'opt_pen_ends_short'
  | 'opt_pen_long_short'
  | 'opt_coefficients_swapped'
  | 'opt_revenue_wrong_way'
  | 'opt_revenue_whole_price'
  | 'opt_revenue_steps'
  | 'opt_primary_secondary_swapped'
  | 'opt_area_as_fence'
  | 'opt_area_one_pen'
  | 'opt_area_wrong_count'
  | 'opt_binomial_square'
  | 'opt_term_dropped'
  | 'opt_solve_divide'
  | 'opt_opens_wrong_way'
  | 'opt_vertex_ab_swapped'
  | 'opt_vertex_sign'
  | 'opt_vertex_no_two'
  | 'opt_max_as_dimension'
  | 'opt_dimensions_swapped'
  | 'opt_other_from_primary'
  | 'opt_x_as_max'
  // the parts-kit lessons (shared/lessons.ts): "<prefix>_<name>", each lesson's own list in content/lessons/<id>
  | LessonMistakeId
  // behavioral (ui)
  | 'abandoned'

export interface ErrorPatternInfo {
  id: ErrorPatternId
  title: string
  /** One or two sentences, in the voice of her study decks. */
  lesson: string
  /** A mini example: wrong → right. */
  example: string
}

// ---------------------------------------------------------------------------
// Exact solution sets (used by notation parsers, number line, inequality answers)
// ---------------------------------------------------------------------------

/** Normalized rational: d > 0, gcd(|n|, d) = 1. */
export interface Rational {
  n: number
  d: number
}
export type Endpoint = Rational | '-inf' | 'inf'

export interface Piece {
  lo: Endpoint
  hi: Endpoint
  loClosed: boolean
  hiClosed: boolean
}

/**
 * A subset of the reals: disjoint, sorted pieces plus isolated points that lie in no piece.
 * Always produced/consumed in NORMALIZED form (see notation/sets/solutionSet.ts):
 *  - pieces sorted by lo, non-overlapping, touching pieces merged, [a,a] converted to a point,
 *  - a point sitting on an open endpoint closes that endpoint instead,
 *  - points sorted, none inside a piece.
 */
export interface SolutionSet {
  pieces: Piece[]
  points: Rational[]
}

// ---------------------------------------------------------------------------
// Engine results (engine/index.ts is the public entry point)
// ---------------------------------------------------------------------------

export interface ParseError {
  message: string
  /** 0-based character index into the ORIGINAL student text. */
  position: number
  length?: number
}

export type Verdict =
  | 'equivalent'
  | 'equivalent_by_rename'
  | 'extraneous_superset'
  | 'lost_subset'
  | 'not_equivalent'
  | 'undecidable'
  | 'parse_error'

export interface DetectedMove {
  tag: PropertyTag
  chip: ChipId
  /** true → the chip must match exactly; false → any chip in REWRITE_CHIPS is accepted. */
  exact: boolean
  /** Constant multiplier / added amount when the move used a constant (display only). */
  constant?: number
  /** Human sentence, e.g. "multiplied both sides by −1/14 (negative → flip)". */
  detail: string
}

export type Truth = boolean | 'undef'

export interface Counterexample {
  point: Partial<Record<VarName, number>>
  /** "x = 0"  /  "x = 2, y = 0.5" */
  pointDisplay: string
  oldTruth: Truth
  newTruth: Truth
  oldValues?: { L: number | 'undef'; R: number | 'undef' }
  newValues?: { L: number | 'undef'; R: number | 'undef' }
  /** Full sentence for the student, e.g. "At x = 0 your old line is TRUE but your new line is FALSE." */
  message: string
}

export interface PatternHit {
  id: ErrorPatternId
  title: string
  lesson: string
  example: string
  /** Optional concrete witness text for this instance, e.g. "you divided by −14 and kept ≤". */
  witness?: string
}

export interface StepResult {
  /** Accepted into the worked column? */
  ok: boolean
  verdict: Verdict
  /** Accepted-with-caveat (squaring both sides may add solutions; must check at the end). */
  caveat?: 'extraneous_check'
  detected?: DetectedMove
  /** Chips graded correct for this step (empty when nothing was detected). */
  acceptableChips: ChipId[]
  pattern?: PatternHit
  counterexample?: Counterexample
  parseError?: ParseError
  /** true when this step was the (single) x↔y swap of an inverse problem. */
  swapped?: boolean
  /** Restriction the student must acknowledge after an even-power step, e.g. "x >= 0". */
  restriction?: string
  /** Normalized text + LaTeX of the accepted line (what the UI stores/displays). */
  normalized?: { text: string; latex: string }
}

export interface StepContext {
  /** Variables the problem owns; any other letter is a parse error. */
  vars: VarName[]
  seed: number
  /** Inverse module and the swap has not happened yet. */
  allowSwap?: boolean
  /** Stored friendly check value k (added to the sample set). */
  checkValue?: number
  /** Canonical lines (calculator syntax) to anchor chip grading and hints. */
  canonical?: string[]
  /** What the path calls the step to each of those lines: always a right name for that step. */
  canonicalTags?: PropertyTag[]
  /** Which module we are in (matchers may specialize). */
  moduleId?: ModuleId
}

// ---------------------------------------------------------------------------
// Graphing + calculator panel specs (produced by content, consumed by ui)
// ---------------------------------------------------------------------------

export type PlotStyle = 'solid' | 'dashed' | 'dotted'
export type PlotColor = 'navy' | 'coral' | 'gray' | 'gold'

export interface PlotCurve {
  /** Expression in app calculator syntax, in x. */
  expr: string
  label: string
  style: PlotStyle
  color: PlotColor
  /** Vertical lines this polyline must not cross (asymptotes). The curve is drawn as separate spans. */
  breaks?: number[]
}

/** One vertex of a sampled polyline (graph features). Existing graphs leave `samples` unset. */
export interface GraphSample {
  x: number
  y: number
}

/** A labelled point drawn on a sampled graph, e.g. a turning point "(-2.5, -5.5)". */
export interface GraphMarker {
  x: number
  y: number
  label: string
  /** Preferred side of the point. The plot may nudge the label so neighbours stay readable. */
  labelSide?: 'above' | 'below'
}

export interface GraphSpec {
  kind: 'function' | 'numberLine' | 'none'
  /** Main function f(x) in app syntax (kind = function). */
  f?: string
  /** Color of the main curve. Default navy. */
  fColor?: PlotColor
  /** Vertical lines the main curve must not cross (asymptotes). */
  fBreaks?: number[]
  /** Inverse f⁻¹(x) when one-to-one. */
  finv?: string
  /** Draw the reflection of f across y = x parametrically (not one-to-one case). */
  reflect?: boolean
  /** Show y = x dotted gray. */
  showIdentity?: boolean
  /** Extra curves, e.g. f(−x) and −f(x) for even/odd. */
  extra?: PlotCurve[]
  /** Solution set for kind = numberLine. */
  set?: SolutionSet
  /**
   * Solution of an inequality, drawn on the x-axis of a function graph (gold segments, closed and open dots).
   * Existing graphs leave this unset and draw nothing extra.
   */
  solutionMarks?: SolutionSet
  /** Suggested x-range (square window derived from it). */
  xDomain?: [number, number]
  /** Optional badge, e.g. "fails vertical line test". */
  badge?: string
  /**
   * Screen-reader name of a function graph instead of "Graph of <formula>". Matching problems set it ("Graph B")
   * so a candidate graph does not announce its formula. Existing graphs leave it unset.
   */
  ariaLabel?: string
  /**
   * Difference quotient: draw ONE secant line of f through (x0, f(x0)) and (x0 + h0, f(x0 + h0)),
   * labelled like the worksheet sketch (x, x + h, f(x), f(x + h), h).
   */
  secant?: { x0: number; h0: number }
  /**
   * Sampled polyline, for a curve that is not one expression (reading a graph). Plotted instead of
   * `f` when present. Existing graphs leave this unset.
   */
  samples?: GraphSample[]
  /** Labelled points on that polyline (the turning points). */
  markers?: GraphMarker[]
  /** Y window for a sampled graph. Expression graphs omit this and stay square (x domain for both). */
  yDomain?: [number, number]
  /**
   * Second sampled polyline (operations with functions: g beside f). Drawn in coral, with no turning-point
   * markers. Existing graphs leave this unset and stay a single navy curve.
   */
  gSamples?: GraphSample[]
  /** Letter drawn at the end of `samples` ("f"). Only used together with `gSamples`. */
  endLabel?: string
  /** Letter drawn at the end of `gSamples` ("g"). */
  gEndLabel?: string
  /**
   * Separate polylines that are not joined to each other (piecewise pieces). When set, these are drawn
   * instead of connecting `samples`. Existing graphs leave this unset.
   */
  runs?: GraphSample[][]
  /**
   * Endpoint dots on a piecewise graph, or an open dot at a hole on a function graph. `closed` is
   * filled; otherwise a hollow ring. Existing graphs leave this unset.
   */
  dots?: GraphDot[]
  /**
   * Dashed guide lines on a function graph (asymptotes): a vertical line at `x`, or the graph of
   * `expr`. Existing graphs leave this unset.
   */
  guides?: GraphGuide[]
  /**
   * A trig graph's ticks (Unit 5), drawn by components/TrigGraph with `runs` (or `samples`), `markers` and `guides`:
   * x ticks at every multiple of π/xPiOver, labelled the way a textbook writes them (π/4, π/2, 3π/4, π, 5π/4 …), or at
   * every multiple of `xStep` when the period has no π; y ticks every `yStep`, or at every multiple of π/yPiOver (the
   * angles of an inverse function). Existing graphs leave this unset and are drawn as before.
   */
  ticks?: GraphTicks
}

/** The ticks of a trig graph (GraphSpec.ticks): one of xPiOver and xStep, one of yStep and yPiOver. */
export interface GraphTicks {
  xPiOver?: number
  xStep?: number
  yStep?: number
  yPiOver?: number
}

/** One endpoint of a piecewise graph. Filled when the piece includes it, hollow when it does not. */
export interface GraphDot {
  x: number
  y: number
  closed: boolean
}

/**
 * A dashed guide on a function graph. Set `x` for a vertical line, or `expr` for a curve in x
 * (a horizontal or slant asymptote). Existing graphs leave `guides` unset.
 */
export interface GraphGuide {
  x?: number
  expr?: string
  label: string
}

/**
 * A geometry figure drawn to the problem's true sizes. Labels are what the problem states
 * (an expression or a given number), never the solved answer. Later units add fields; they do not
 * replace these.
 */
export interface GeoFigureSpec {
  /** Math coordinates, y up. */
  points: GeoPoint[]
  segments?: GeoSegment[]
  /** Infinite lines through two points, arrowheads at both ends. */
  lines?: GeoLine[]
  rays?: GeoRay[]
  angles?: GeoAngleMark[]
  /** Full circles, drawn under the segments. The center's dot and letter come from its point. */
  circles?: GeoCircleSpec[]
  /** Shaded regions (Unit 9), drawn under everything else. Existing figures leave this unset. */
  regions?: GeoRegionSpec[]
  /** Integer lattice and axes. Omit on a figure that is not on the coordinate plane. */
  grid?: GeoGrid
  /** Words for role="img" and for the tutor. Describes the picture, not the method. */
  ariaLabel: string
}

/**
 * A shaded part of a circle: the sector between two radii, or the segment between a chord and its arc. The arc
 * runs counterclockwise (as the figure is seen, y up) from `from` to `to`; both points are on the circle.
 */
export interface GeoArcRegionSpec {
  kind: 'sector' | 'segment'
  /** Point id of the circle's center. */
  center: string
  from: string
  to: string
}

/**
 * A shaded region bounded by several closed outlines, filled by the even-odd rule: an outline inside another cuts
 * a hole (a square with its inscribed circle taken out, the ring between two circles), and outlines that only
 * touch are shaded together.
 */
export interface GeoCompoundRegionSpec {
  kind: 'compound'
  loops: GeoLoopSpec[]
}

/**
 * One closed outline of a compound region: a polygon through points in order, a full circle (its radius in the
 * figure's own units), or a sector or segment of a circle with its arc counterclockwise from `from` to `to`.
 */
export type GeoLoopSpec =
  | { shape: 'polygon'; points: string[] }
  | { shape: 'circle'; center: string; r: number }
  | { shape: 'sector' | 'segment'; center: string; from: string; to: string }

export type GeoRegionSpec = GeoArcRegionSpec | GeoCompoundRegionSpec

export interface GeoCircleSpec {
  /** Point id of the center. */
  center: string
  /** Radius in math units (the figure's own coordinates, not pixels). */
  r: number
  dashed?: boolean
}

export interface GeoPoint {
  id: string
  x: number
  y: number
  /** Defaults to above the dot. */
  labelSide?: 'above' | 'below' | 'left' | 'right' | 'above-left' | 'above-right' | 'below-left' | 'below-right'
  /** Defaults to `id`. */
  label?: string
}

export interface GeoSegment {
  from: string
  to: string
  /** Expression or given number, e.g. "2x + 3". */
  label?: string
  /** Matching tick counts mean congruent segments. */
  ticks?: 1 | 2 | 3
  /** Which side of the segment the length label sits on. Defaults to the side above the line. */
  labelSide?: 'above' | 'below'
  /**
   * Drawn dashed. An angle of depression needs the horizontal through the observer, which is not a side of the
   * triangle. Off unless set, so every other segment stays solid.
   */
  dashed?: boolean
}

export interface GeoLine {
  through: [string, string]
  /**
   * Matching chevrons on a pair of lines, drawn along the line (not the endpoint arrowheads).
   * 1 is a single arrow mark; 2 is a double arrow mark.
   */
  arrows?: 1 | 2
  /** The line's name, e.g. "m" or "t", drawn near one end of the line, clear of the other labels. */
  label?: string
}

export interface GeoRay {
  from: string
  through: string
}

export interface GeoAngleMark {
  vertex: string
  /** One side: the ray from the vertex through this point. */
  from: string
  /** The other side. */
  to: string
  /** "(3x + 5)°" or "1". What the problem states, not the solved measure. */
  label?: string
  /** Matching arc counts mean congruent angles. Ignored when `right` is set. */
  marks?: 1 | 2 | 3
  /**
   * Arc radius in SVG units. Set when several arcs share a vertex and are not congruent,
   * so a larger arc is not read as a second congruence mark.
   */
  radius?: number
  /** A right-angle square. Only when the angle really is 90°. */
  right?: boolean
  /**
   * Draw the arc. Defaults to true. False draws only the label inside the angle, the way a textbook
   * numbers the eight angles at two crossings (four arcs at one vertex would join into a circle).
   */
  arc?: boolean
}

export interface GeoGrid {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

/** One calculator instruction (matches content/calc/types.ts, which is the implementation). */
export interface CalcStep {
  /** What this step accomplishes, e.g. "Enter Y1". */
  title: string
  /** Keystrokes as one readable line, e.g. "Y= → Y1 = ³√(7X+3)-1". */
  keys: string
  /** Why this step matters, e.g. "ZSquare makes the mirror look like a mirror". */
  why?: string
  /** A trap to avoid, shown in coral. */
  caution?: string
}

export type CalcPanels = Record<CalcId, CalcStep[]>

export const CALC_LABEL: Record<CalcId, string> = {
  ti84: 'TI-84 Plus CE',
  nspire: 'TI-Nspire CX II',
}

// ---------------------------------------------------------------------------
// Palette (mirrors src/index.css @theme tokens; keep in sync)
// ---------------------------------------------------------------------------

export const PALETTE = {
  navy: '#2F3C7E',
  coral: '#F96167',
  coral700: '#C62F37',
  gold: '#F9E795',
  goldText: '#7A5C00',
  success: '#0F7A3E',
  gray: '#6b7280',
} as const

// ---------------------------------------------------------------------------
// Significant figures (chemistry). Engine: src/engine/sigfigs (exported from '@/engine').
// Every number in these types is TEXT or a small integer: tasks and results are JSON-safe for the
// store and carry no floats. The engine does the arithmetic on BigInt internally.
// ---------------------------------------------------------------------------

/** What one typed character is doing inside a numeral. */
export type SigFigCharRole =
  | 'sign'
  | 'nonzero'
  | 'leading_zero'
  | 'captive_zero'
  /** Trailing zero in a numeral that HAS a decimal point: significant. */
  | 'trailing_zero_decimal'
  /** Trailing zero in a whole number written without a decimal point: placeholder only. */
  | 'trailing_zero_placeholder'
  | 'decimal_point'
  /** Every character of the power-of-ten part ("e3", " x 10^-4"), including its spaces. */
  | 'exponent'

export interface SigFigChar {
  ch: string
  /** 0-based index into `SigFigNumeral.text`; equals this entry's position in `chars`. */
  index: number
  role: SigFigCharRole
  significant: boolean
  /** true for the digits of the coefficient: the characters a student can tap. */
  digit: boolean
  /** Power of ten this digit stands for, power-of-ten part included (coefficient digits only). */
  place?: number
  /** One sentence: why this character is or is not significant. */
  rule: string
}

/** A numeral exactly as typed, analysed by the significant-figure conventions. */
export interface SigFigNumeral {
  /** The typed text, outer whitespace trimmed; zeros and a trailing "." preserved. */
  text: string
  /** Pretty text for display, e.g. "1.20 × 10³" or "−0.0045". */
  display: string
  negative: boolean
  /** Value is zero ("0", "0.00"): no digit is significant, sigFigs is 0. */
  isZero: boolean
  sigFigs: number
  /** The significant digits in reading order, e.g. "450" for 0.00450. */
  sigDigits: string
  /** Place (power of ten) of the first significant digit; for zero, same as lastSigPlace. */
  firstSigPlace: number
  /** Place of the last significant digit; for zero, the place of the last WRITTEN digit. */
  lastSigPlace: number
  hasDecimalPoint: boolean
  /** A power-of-ten part was typed. */
  scientific: boolean
  /** Scientific AND exactly one nonzero digit in front of the decimal point. */
  normalized: boolean
  /** The typed power of ten (0 when none). */
  exponent: number
  /** Coefficient digits as typed, without the point, e.g. "000450" for 0.00450. */
  digits: string
  /** How many of `digits` sit after the decimal point. */
  fractionDigits: number
  /** Exact value as a plain minimal decimal, e.g. "0.0045", "1200", "-3". Value only, no figures. */
  value: string
  /** One entry per character of `text`. */
  chars: SigFigChar[]
}

export type SigFigOp = '+' | '-' | '*' | '/'

/** One number of a calculation, as printed in the problem. */
export interface SigFigTerm {
  text: string
  /** Rule 6: counted or defined, unlimited figures, never limits the result. */
  exact?: boolean
  /** Why it is exact, for the explanation: "counted", "defined: 100 cm = 1 m". */
  note?: string
}

/** A parenthesised (or precedence-bound) sub-calculation inside a mixed task; one family of ops. */
export interface SigFigGroup {
  terms: SigFigTerm[]
  /** ops.length === terms.length - 1, evaluated left to right. */
  ops: SigFigOp[]
}

export type SigFigOperand = SigFigTerm | SigFigGroup

export type SigFigTask =
  /** How many significant figures does `text` have? Answer: a whole number, or tapped digits. */
  | { kind: 'count'; text: string }
  /** Round `text`: give exactly one of sigFigs (to N significant figures) or place (power of ten). */
  | { kind: 'round'; text: string; sigFigs?: number; place?: number }
  /** Chain of * and / evaluated left to right. */
  | { kind: 'muldiv'; terms: SigFigTerm[]; ops: SigFigOp[] }
  /** Chain of + and - evaluated left to right. */
  | { kind: 'addsub'; terms: SigFigTerm[]; ops: SigFigOp[] }
  /**
   * One level of mixing: the outer ops are one family (all + - or all * /) and every group uses
   * the OTHER family. (a + b) / c  is  operands [{terms:[a,b],ops:['+']}, c], ops ['/'].
   */
  | { kind: 'mixed'; operands: SigFigOperand[]; ops: SigFigOp[] }
  /** Rewrite `text` in the other notation without changing its figures. */
  | { kind: 'convert'; text: string; to: 'scientific' | 'standard' }

export type SigFigRule = 'count' | 'round' | 'muldiv' | 'addsub' | 'convert'

/** What limited the answer. */
export interface SigFigLimit {
  rule: SigFigRule
  /** Limiting term(s), as indices into the task's terms in reading order (groups flattened). */
  termIndices: number[]
  /** Figures the answer keeps (for addsub: the figures the rounded answer ends up with). */
  sigFigs: number
  /** Place (power of ten) of the last digit the answer keeps. */
  place: number
  /** "hundredths", "tens", "ones", … */
  placeName: string
  /** One sentence, e.g. "4.1 has the fewest significant figures (2)." */
  text: string
}

export interface SigFigExpected {
  /** Canonical answer, ASCII and parseable: "3.0", "12000", "2.0 x 10^3", "2000.". Count tasks: "3". */
  text: string
  /** The same, pretty: "2.0 × 10³". */
  display: string
  /** Other spellings that are equally right (the scientific or standard twin), ASCII. */
  alternates: string[]
  /** Correctly rounded value as a plain decimal ("2000"); value only. */
  value: string
  sigFigs: number
  place: number
}

/** The un-rounded result of one group of a mixed task, and the precision it is good to. */
export interface SigFigIntermediate {
  /** Index into `task.operands`. */
  operandIndex: number
  rule: 'muldiv' | 'addsub'
  /** "12.11 + 1.3" */
  expression: string
  /** Every digit, e.g. "13.41" (ends with "…" when it never terminates). */
  unrounded: string
  /** What it would be if rounded now, e.g. "13.4". Display only: never feed it forward. */
  roundedDisplay: string
  sigFigs: number
  place: number
  placeName: string
  limit: SigFigLimit
}

export interface SigFigEvaluation {
  task: SigFigTask
  /** "12.50 ÷ 4.1", "(12.11 + 1.3) ÷ 2.0"; for count/round/convert the numeral itself. */
  expression: string
  /** Exact un-rounded value as text (the calculator display); ends with "…" if it never terminates. */
  unrounded: string
  unroundedTerminates: boolean
  limit: SigFigLimit
  expected: SigFigExpected
  /** The discarded part was exactly one half: generators must reject such tasks (rule 10). */
  tie: boolean
  rounding: 'up' | 'down' | 'exact'
  intermediates: SigFigIntermediate[]
  /** Ordered, student-readable explanation (shown after a correct answer or as the rung-3 reveal). */
  steps: string[]
}

export interface SigFigRounding {
  /** The input value, plain decimal. */
  exact: string
  /** Rounded value, plain decimal, value only ("2000"). */
  value: string
  /** Canonical text that SHOWS the figures ("2.0 x 10^3"). */
  text: string
  display: string
  /** Other right spellings (ASCII). */
  alternates: string[]
  sigFigs: number
  place: number
  tie: boolean
  direction: 'up' | 'down' | 'exact'
  /** What chopping instead of rounding would give (canonical text). */
  truncatedText: string
  /** First discarded digit, 0-9. */
  firstDropped: number
}

export interface SigFigGrade {
  status: 'correct' | 'wrong' | 'parse_error'
  /** Always set: the sentence to show her. */
  message: string
  /** Named mistake (wrong only) with a witness about HER numbers. Absent: `message` is the plain coaching. */
  pattern?: PatternHit
  parseError?: ParseError
  /** Correct, but worth a gentle remark (e.g. coefficient not between 1 and 10). */
  note?: string
  /** What she typed, analysed (absent on parse_error). */
  parsed?: SigFigNumeral
}

export interface SigFigTapFeedback {
  /** Index into the numeral's `chars`. */
  index: number
  ch: string
  role: SigFigCharRole
  significant: boolean
  selected: boolean
  ok: boolean
  rule: string
  /** Named mistake this wrong tap belongs to (absent when ok, or for a missed nonzero digit). */
  patternId?: ErrorPatternId
}

export interface SigFigTapGrade {
  correct: boolean
  /** The right count. */
  sigFigs: number
  selectedCount: number
  /** One entry per tappable digit, in reading order. */
  digits: SigFigTapFeedback[]
  /** Distinct named mistakes among the wrong taps, in reading order. */
  patterns: PatternHit[]
  message: string
}

/** A way a generated task can be unsuitable (see validateSigFigTask). */
export interface SigFigTaskIssue {
  code: 'invalid' | 'tie' | 'zero_result' | 'intermediate_carry' | 'not_representable'
  message: string
}

/** What a named mistake WOULD have produced for a task (`text` is canonical and parseable). */
export interface SigFigMistakeCandidate {
  id: ErrorPatternId
  text: string
  witness: string
}

// ---------------------------------------------------------------------------
// Atomic structure (chemistry). Engine: src/engine/atoms (exported from '@/engine').
// Particle counts are small whole numbers; masses and abundances are TEXT and every graded
// calculation is exact (the significant-figures engine's BigInt arithmetic). JSON-safe.
// ---------------------------------------------------------------------------

/** One atom or monatomic ion: element (by symbol and atomic number), mass number and charge. */
export interface AtomParticle {
  /** Element symbol exactly as printed, e.g. "Cl". */
  symbol: string
  /** Atomic number Z = protons. */
  z: number
  /** Mass number A = protons + neutrons. */
  massNumber: number
  /** Net charge, e.g. -1 for Cl⁻, 2 for Mg²⁺, 0 for a neutral atom. */
  charge: number
}

export interface AtomParticleCounts {
  protons: number
  neutrons: number
  electrons: number
}

/** One isotope of an element in a table: label, mass number, isotopic mass (u, TEXT). */
export interface AtomIsotope {
  /** "chlorine-35" for a real element, "X-63" for a made-up one. */
  label: string
  massNumber: number
  /** Isotopic mass in u as TEXT, e.g. "34.969". */
  mass: string
}

export interface AtomIsotopeRow extends AtomIsotope {
  /** Natural abundance in PERCENT as TEXT, e.g. "75.76". */
  abundance: string
}

/**
 * What an atomic-structure problem asks. `particles`: count protons / neutrons / electrons of a
 * particle shown as a nuclear symbol, in hyphen notation, or as a named ion. `notation`: the counts
 * are given, write the particle. `avgmass`: weighted average of an isotope table, as a sig-fig
 * `mixed` task (each mass × abundance ÷ 100 with 100 exact, joined by +). `abundance`: two isotopes
 * and the average are given; find both percents to the stated place.
 */
export type AtomQuestion =
  | { kind: 'particles'; particle: AtomParticle; shown: 'symbol' | 'hyphen' | 'ion' }
  | { kind: 'notation'; particle: AtomParticle }
  | {
      kind: 'avgmass'
      /** Element name ("chlorine") or "element X" for a made-up element. */
      element: string
      /** Symbol used in labels ("Cl", or "X"). */
      symbol: string
      fictional: boolean
      isotopes: AtomIsotopeRow[]
      /** The weighted average as a sig-fig task; grade with `gradeAverageMass`, never by text. */
      task: SigFigTask
    }
  | {
      kind: 'abundance'
      element: string
      symbol: string
      fictional: boolean
      isotopes: [AtomIsotope, AtomIsotope]
      /** Average atomic mass in u, TEXT. */
      average: string
      /** Place (power of ten) each percent is asked to: -2 = hundredths of a percent. */
      place: number
    }

/** Answer boxes of the atomic-structure questions. */
export type AtomBox =
  | 'protons'
  | 'neutrons'
  | 'electrons'
  | 'symbol'
  | 'massNumber'
  | 'atomicNumber'
  | 'charge'
  | 'abundance1'
  | 'abundance2'

export interface AtomBoxGrade {
  box: AtomBox
  status: 'correct' | 'wrong' | 'parse_error'
  /** Sentence for this box ('' when correct and nothing to add). Equals `pattern.witness` when a pattern is set. */
  message: string
  /** Named mistake for this box, with a witness about HER numbers. */
  pattern?: PatternHit
  /** Position indexes the text typed in THIS box. */
  parseError?: ParseError
}

export interface AtomGrade {
  /** `parse_error` when any box is empty or unreadable: nothing else is graded (and nothing is recorded). */
  status: 'correct' | 'wrong' | 'parse_error'
  /** Always set: the headline sentence to show her. */
  message: string
  /** One per box, in the order of the question's boxes (a parse-error grade lists only the unreadable boxes). */
  boxes: AtomBoxGrade[]
  /** Distinct named mistakes across the boxes, in box order (log each id to the store). */
  patterns: PatternHit[]
  /** Correct, but worth a gentle remark. */
  note?: string
}

/** What a named average-atomic-mass mistake WOULD produce for a question (`text` at the answer's precision). */
export interface AtomMistakeCandidate {
  id: ErrorPatternId
  text: string
  /** Exact value of the mistaken calculation, plain decimal text (may end in "…"). */
  exact: string
  witness: string
}
