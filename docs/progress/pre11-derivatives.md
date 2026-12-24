# pre11-derivatives: the slope of a curve

One lesson on the parts kit, Precalculus Unit 11: `src/content/lessons/derivativeIntro/` (order 5.99996). Built from `pre11-derivatives.md` (spec).

## What she gets

| Problem type | What she does |
|---|---|
| `dv.slope` The slope at a point | f(a + h), the difference quotient, and its limit. The picture shows the curve with a dashed secant to a second point; the tangent joins it at the end |
| `dv.function` The derivative from its definition | the quotient in x and h, f′(x), and f′ at one number |
| `dv.tangent` The tangent line | the height, the slope, and the equation of the line in any correct form |
| `dv.rate` Average velocity and velocity at an instant | average velocity, v(t), velocity at one instant, and the time of rest. Things thrown up in feet or meters, and carts on a line |

The curves are quadratics, cubics without an x² term, k over x, and roots. Eight rule cards, letters only. TI-84 and TI-Nspire steps: the numerical derivative as a check, `Tangent(`,
and the average velocity from Y1. Each says that a test asking for the limit definition wants the algebra.

## Mistakes it names

All new ones belong to the Slope Slider (`slope`).

- The ten `dv_` ids of the spec: `dv_reciprocal_sign`, `dv_radical_two_lost`, `dv_value_for_slope`, `dv_constant_kept`, `dv_power_not_lowered`, `dv_point_sign`,
  `dv_height_sign`, `dv_point_as_intercept`, `dv_average_for_instant`, `dv_zero_position`.
- Thirteen more: `dv_middle_terms`, `dv_start_not_subtracted`, `dv_secant_for_tangent`, `dv_power_not_in_front`, `dv_linear_term`, `dv_bottom_not_squared`, `dv_power_first`,
  `dv_point_swapped`, `dv_formula_as_slope`, `dv_positions_averaged`, `dv_height_for_time`, `dv_root_not_taken`, `dv_minus_dropped`.
- Reused: `dq_fx_plus_h`, `dq_fx_plus_fh`, `dq_partial_sub`, `dq_forgot_divide`, `dq_partial_cancel`, `power_over_sum`, `partial_distribute`, `neg_power_sign`,
  `lm_conjugate_upside` (from the limits lesson), `rate_no_division`, `rate_sign_flipped`, `rate_divided_by_b`.

## Decisions

- **More curves than the spec**: √(x + b) beside √x, and x³ + bx + c beside x³ + c. With √x alone the same few problems and answers came back too often.
- **`dv.function` always gives a cubic an x term.** Without one the worked quotient prints the derivative, 3x², as a term of its own.
- **The worked quotient of `dv.slope` stops at "divide every term by h".** The finished h + 7 would hand her the 7 of the next part.
- **Pictures wait where they would give an answer away.** `dv.tangent` shows the curve and the point after the height, and the tangent at the end. `dv.function` and `dv.rate` show
  theirs after the last part, because the graph of the motion shows the time of rest.
- **"Velocity", not "speed"**, in the title of `dv.rate`: the answers have signs, and a line under the story says what the signs mean.
- **`dv.rate` draws feet 48 %, meters 20 %, carts 32 %** (spec: 60, 15, 25). In feet every answer is a multiple of 16, and one of them came up in more than a tenth of the problems.
  For the same reason an average of 16 ft/s is drawn less often.
- The first time in `dv.rate` is never 0: the velocity there is the number that stands in the formula. Only what is shot or hit hard rises for more than three seconds.
- The time of rest has few possible answers (small whole numbers and halves). That is the one exception to the "10 % of answers" rule, with its reason in the test file.
- `dv.slope` and `dv.function` take any form of the quotient that has a value at h = 0. A quotient that is still zero over zero, and f(a + h) not multiplied out, get a note, not a cross.
- The catalog examples of the reused `dq_` and `rate_` ids print 1, 2, 3, 5 and 15, so those numbers are missing among some answers.
- **A note says only what is true of everyone who can have typed the value.** Where two slips meet in one number and neither note fits both, the general note comes (`telling` in
  `curves.ts`), or the numbers are not drawn (`unclear`, for f(a + h) in `dv.slope`). The slope of a polynomial with its sign turned gets the general note, not a story about another slip.
- The notes on wrong tangent lines name the point the line goes through and the two places where the sign can turn: in the formula, or when the parentheses are multiplied out.
- **The secant of a root goes to a far point** (√ = 1 to 3, 2 to 5, 3 to 8, 4 to 10, 5 to 13), and every picture of a root starts at its beginning. One unit away, the dashed line lay on the curve.
- `term_across_sign` is not used: its example prints 3 and 7.

## Outside the folder

- `src/components/monsters/species.ts`: the family sentence of `slope` now also names tangent lines and speed at an instant.

## Tests

`derivativeIntro.test.ts`: the kit's contract, all 17 hand-worked cases of the spec with their slips and more of our own, other ways to write a right answer, and each type solved again
without the lesson's code. A small parser reads the printed formula; the quotients come from its values at whole numbers and the slopes from points closer and closer together. A sample of
24 problems a type checks from outside that the slips have the value their notes name, that every wrong line goes through the point its note names, that the pictured lines have the right
slopes, and that nothing thrown is below the ground.

A second person then solved the lesson from its words. The fifteen findings (notes that were untrue of the student who typed the value, the secant of a root that could not be
seen, heights of a hand) are fixed; those that can be tested are in the block "a note is true of everyone who can have typed the value".

After the last code edit:

- The lesson alone: 93 of 93 passed, 59 to 76 s in all while other work held the laptop at about 80 %.
- `SWEEP=1` (2000 seeds a type): 93 of 93 passed, 342 s.
- `PartsFlow.lessons.test.tsx` for the four `dv.` types, `lessons.test.ts`, `src/components/monsters`, `courses.test.ts`: all passed.
- `npm run typecheck`: no errors.

Not looked at: the pictures (above all the wide windows of the roots) and the long lines in a browser or on a phone. Nobody has pressed the calculator steps on a real calculator.
