# pre11-limits: limits and continuity

One lesson on the parts kit, Precalculus Unit 11: `src/content/lessons/limits/` (module `limits`, order 5.99994). Built from `pre11-limits.md` (spec).

## What she gets

| Problem type | What she does |
|---|---|
| `lm.graph` Limits from a graph | the limit from the left, the limit from the right, f(a) and the limit, off one graph. A jump, a hole with or without a dot, an asymptote |
| `lm.algebra` Limits by algebra | substitute and name the form, simplify, substitute again. Factoring, cubes, a root on top or on the bottom, fractions inside a fraction, (a + h)² − a² over h; also plain substitution and a nonzero number over zero |
| `lm.infinite` Limits with infinity | far to the right, then far to the left or both sides of an asymptote. Lower, equal and higher degree on top, squared factors |
| `lm.continuity` Is it continuous? | the value, the limit, the kind of break, and for a hole the value that repairs it; or two values of a polynomial and what they prove about a zero |

Pictures come once the work is done (in `lm.graph` the picture is the problem). TI-84 and TI-Nspire steps: a table that closes in on the point or goes far out.

## Mistakes it names

All new ones belong to the Hole Digger (`hole`).

- The 19 of the spec.
- Eleven more: `lm_form_guessed`, `lm_zero_bottom`, `lm_infinity_as_value`, `lm_filled_dot_missed`, `lm_ratio_unequal`, `lm_end_one_part`, `lm_end_sign`,
  `lm_called_continuous`, `lm_infinite_as_jump`, `lm_ivt_missed`, `lm_x_for_height`.
- Seven more after the check: `lm_number_refused`, `lm_printed_breaks`, `lm_zero_as_asymptote`, `lm_edge_of_picture`, `lm_condition_missed`, `lm_top_alone`,
  `lm_zero_over_zero_value`.
- Reused: `pw_piecewise_boundary`, `cancel_term`, `power_over_sum`, `rf_degree_rule`, `rf_ratio_not_leading`, `neg_power_sign`.

## Decisions

- **A lower or higher degree on top is `lm_ratio_unequal`**, not `rf_degree_rule` as in two cases of the spec: the catalog entry of `rf_degree_rule` prints y = 0, the answer.
  `rf_degree_rule` stays for "zero" when the degrees are equal.
- **`lm.algebra` also draws a nonzero number over zero** (about 9 %). Otherwise that choice would never be right. Zero over zero is still four problems in five.
- **A printed f(a) does not always mean a hole.** `lm.continuity` also draws a value that fits (continuous) and an asymptote with a value.
- **The number of parts stays hidden** until the form (`lm.algebra`) or the kind of break (`lm.continuity`) is answered: only zero over zero has a simplifying part, and only a
  hole has a repair.
- **Worked lines stop before a number that a later part asks for**: heights in `lm.graph`, f(a) of two formulas, the limit at a hole, equal ends.
- Where both sides of an asymptote run off the same way, the limit comes before f(a). "f(a) = ∞" could not be named before that without giving the limit away.
- In `lm.graph` a jump and an asymptote with opposite sides ask the limit before f(a) in half of the problems, as a hole does, so the order says nothing about the limit. Then the
  side whose height is also f(a) has no note of its own, and the worked line of the limit names no height.
- In `lm.continuity` a squared factor without a printed f(a) asks the limit first, and only the infinity the graph really runs to is named at f(a).
- An entry of the catalog that opens while f(a) or the kind of break is still asked does not state it. `rf_hole_as_asymptote` says "that x-value is a hole", so `lm_zero_as_asymptote` stands in.
- At an asymptote of `lm.graph` no hint or note sends her to the y-axis: there is no height to read there.
- The standard names stand once on the cards: approaches, one-sided limits, indeterminate form, end behavior, horizontal asymptote, Intermediate Value Theorem.
- f(a) at a jump is never 2, 4 or 5: the catalog example of `pw_piecewise_boundary` prints those numbers.
- "They prove that there is no zero" is never right. No two values can prove that, and it is the misconception the part is about.
- Where the two values have the same sign and there is no zero, the graph still turns toward zero in between, so nobody sees the answer at a glance.
- No calculator steps for `lm.graph` and for two-formula problems (jump and continuous alike, so their absence tells nothing).
- The words read out for a picture say that there are dots, not how high they are.
- Exceptions to the "10 % of answers" rule, each with its reason in the test file: "does not exist", ∞ and −∞ are the answer to about half of these questions by design.

## Outside the folder

- `src/components/monsters/species.ts`: the family sentence of `hole` now also names limits and kinds of breaks.
- `src/content/parts/number.ts`: the name before a number may hold a minus sign, so "f(-2) = -3" is read like "f(3) = 2". New rows in `grade.test.ts`.

## Tests

`limits.test.ts`: the kit's contract, all 22 hand-worked cases of the spec with their slips and more of our own, other ways to write a right answer (DNE, inf, 0.25, other forms of
the simplified fraction), and each type solved again without the lesson's code. The graph is followed point by point in the picture. The printed formulas are read by a small
parser and the limits come from numbers closer and closer to the point, or further and further out. Two tests work out a sample of the slips the same way.

A block of its own ("a note is true of the student who typed that value") holds one test for each thing the checker found.

After the last code edit:

- `vitest run` on `src/content/parts`, the lesson, `lessons.test.ts`, `PartsFlow.lessons.test.tsx`, `src/components/monsters` and `courses.test.ts`: 25 files, 1965 of 1965 passed.
- The lesson alone: 95 tests, about 45 s. With `SWEEP=1` (2000 seeds a type) 95 of 95 passed, 233 s. Tries for each seed: 1.13, 1.48, 1.65, 1.73.
- `npm run typecheck`: no errors.

Not looked at: the pictures and the long lines in a browser or on a phone. The kit's layout check passes on every seed.
