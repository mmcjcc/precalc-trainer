# ch21-titration: Chapter 21, weak acids with Ka, and neutralization, titration and buffers

Two chemistry modules on the parts kit, `acidStrength` (prefix `ka`) and `titration` (prefix `tn`), built from `chem-ch21-titration.md`. Status: built, checked by a second person, and every finding of that check fixed (2026-12-24).

## What she gets

`acidStrength`

- `ka.fromPh`: a weak acid HA with its molarity and pH. [H⁺], Ka, the percent ionized.
- `ka.toPh`: a weak acid (75 %) or ammonia (25 %) with its Ka or Kb and a molarity. The ion, then the pH.
- `ka.compare`: two weak acids of the same molarity. The stronger acid, the solution with the lower or higher pH, the stronger or weaker conjugate base.

`titration`

- `tn.neutralize`: the salt of a complete neutralization, the balanced equation, the moles of base. Never one to one (26 pairs).
- `tn.solve`: two buret readings to the moles of the standard, the moles of the unknown, its molarity. One to one 35 %, a ratio of two 50 %, a ratio of three 15 %; the unknown is a base in about 30 %.
- `tn.curve`: a computed titration curve with two points, P and Q. The equivalence point, its pH, strong or weak, the pH halfway there, every indicator that would work. Weak 57 %.
- `tn.salt`: the two parents of a salt, acidic, basic or neutral, and which substance makes the solution a buffer.

Twelve rule cards: `ka-define`, `ka-percent`, `ka-small`, `ka-ph`, `ka-compare`, `tn-neutral`, `tn-steps`, `tn-ratio`, `tn-salt`, `tn-buffer`, `tn-curve`, `tn-indicator`. Their examples (HBrO, 0.77, 17.70 mL) are in no problem.

## Slips

Thirty-two new ones, all in the Mole's family. The slips with logarithms are the ones of `phScale` and open its cards.

- `acidStrength` (12): `ka_not_squared`, `ka_acid_left_out`, `ka_fraction_not_percent`, `ka_percent_from_ka`, `ka_percent_no_whole`, `ka_no_square_root`, `ka_treated_as_strong`, `ka_divided_by_molarity`, `ka_compare_backwards`, `ka_strong_strong_pair`, `ka_log_of_k`, `ka_step_too_many`.
- `titration` (20): `tn_final_reading`, `tn_milliliters`, `tn_wrong_volume`, `tn_ratio_ignored`, `tn_ratio_flipped`, `tn_proton_left`, `tn_water_count`, `tn_salt_parent`, `tn_salt_always_neutral`, `tn_salt_backwards`, `tn_buffer_strong`, `tn_buffer_wrong_partner`, `tn_seven_always`, `tn_half_for_full`, `tn_acid_volume`, `tn_half_the_ph`, `tn_curve_strength`, `tn_indicator_at_seven`, `tn_indicator_outside`, `tn_start_for_half`.
- The formula of the salt also takes the slips of the nomenclature engine, except those whose text would show the answer.

## Decisions

`acidStrength`

- Whole-number pH values, and [H⁺] of exactly 1.0 × 10⁻³, are drawn again: a power of ten alone would be the answer.
- Ka and the percent have no slack. The value from her rounded [H⁺] counts as right by name, because an absolute slack made tiny slips swallow other small numbers.
- Benzoic acid is not in `ka.toPh`, and stays at 0.027 M or less in `ka.compare`: more does not dissolve. Carbonic acid stays at 0.05 M or less.
- `ka.fromPh` has no 0.010 M: there [H⁺] × 100 and [H⁺]/C are one number, and two slips could not be told apart.
- At 1.0 M, −log Ka and −log(Ka·C) are the same number. The note says so.
- The exact solution of the quadratic counts as right too.

`titration`

- `tn.neutralize` a has its own checker, `tn.salt`, around the engine's `gradeIonicFormula`. An acetate may stand first or last: KCH₃COO and CH₃COOK.
- `tn.solve`, one to one: there are two parts, not three. The moles of the unknown are the same number as the moles of the standard, and the worked answer of the first part would have shown them. The number of parts is told only after part a on every seed.
- `tn.solve`: only numbers where rounding on the way ends at the same three figures. Barium hydroxide stays at 0.2 M or less, and calcium hydroxide is only in the test of the hand-worked case (0.0300 M is more than water holds). The buret never passes 50 mL.
- `tn.curve`: the acid is called "an acid, HA" in every problem. The spec's "a weak acid HA" would answer part c. The alt text changes only after part a.
- `tn.curve`: the pH halfway there comes before the indicator, because the ranges in the choices show numbers next to it.
- `tn.curve`, indicator: one question for both kinds of acid, "choose every one that would". Every list has one or two indicators that fit a strong acid but not a weak one (methyl red, bromocresol purple, bromothymol blue), one or two that fit both, and one or two that never fit. The kind of acid and the kind of list are drawn together, so that the acid is strong in about 43 % of the problems with any list. A test tries nine rules that see only the list; none is right in 65 %.
- An indicator is right only if both ends of its range lie within 0.6 % of the volume at the equivalence point, and wrong only if one end is more than 7.5 % off. A test checks this on the curve. So phenol red and methyl orange are not offered.
- `tn.curve`, the pH halfway there: right within 0.25, for a strong acid within 0.21. Half of the pH at Q and the pH at the start are named slips and always lie outside. For that, Ka is 2.0 × 10⁻⁶ to 1.0 × 10⁻⁵ (pH 9 at Q) or 2.8 to 4.4 × 10⁻⁴ (pH 8 at Q), not the range of the spec, and the base for a strong acid is 0.150 M at most.
- `tn.neutralize` a: the salt typed together with the water gets a note and is not an attempt.
- `tn.salt`: no hypochlorites, because a problem that adds ammonia or an acid to bleach is a bad example. No KClO₄, which hardly dissolves, and Ba(NO₃)₂ stays at 0.30 M or less.
- `tn.salt` d: a weak acid that is stronger than the one behind the salt is never offered, because it would make the buffer after all. The lists for neutral salts are drawn like the ones for the others, and in one basic salt of five "None of these" is right, so that the list alone does not settle it.
- "Buret" is spelled the American way.
- Exceptions for repeated answers: the coefficients (few sets exist), the parents of a salt (each is strong in two of three), pH 7 and pH 1.4 on the curves of strong acids.

## Shared files

- `src/content/parts/grade.test.ts`: one more table. A slip far smaller than the asked place (0.013 where 1.3 is right) must not take any other small number, like 0.0002, with it. The rule itself, in `matchesSlip` in `src/content/parts/number.ts`, came with the lessons on pH.
- `src/engine/nomenclature/formulaSlips.ts`: "one Na⁺ makes 1+", not "make", in the note on the criss-cross. One new test in `grade.formulas.test.ts`.

## Tests

2026-12-24, after the last edit, all with `--maxWorkers=2`:

- `src/content/lessons/titration src/content/lessons/acidStrength`: 124 of 124 passed, 51 s in all (44 s and 25 s of tests).
- The same with `SWEEP=1` (2000 seeds a template): 124 of 124 passed.
- `src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters src/engine/nomenclature src/content/parts/grade.test.ts`: 1684 of 1684 passed.
- `src/content/modules/nomenclature src/content/modules/reactions`: passed after the change to the engine's note.
- `npm run typecheck`: exit 0.

Not run: the whole suite.

## Open

- Neither lesson has been looked at on a phone screen. The titration curve is the one to look at: at most 21 steps on the bottom axis, and P read to about a quarter of a pH unit.
- Two indicators that fit every acid here, thymol blue and phenolphthalein, are right whenever they are on the list. Which others belong to them depends on the curve.
