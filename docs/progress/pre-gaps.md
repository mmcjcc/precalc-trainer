# pre-gaps: four problem types the precalculus units were missing, and six wider ones

One lesson folder, `src/content/lessons/precalcGaps/`, adds a problem type to each of four existing modules. Six existing problem types now build far more problems from
the seed. Built from `pre-gaps.md` (spec).

## What she gets

| Problem type | Module | What she does |
|---|---|---|
| `gap.zeros` All the zeros | `polyZeros` | a cubic or a quartic: the rational zeros, the quadratic that is left, its two zeros. They are a ± bi, ±bi, ±√m or a ± √m |
| `gap.cooling` Cooling and warming | `expModels` | the surroundings and two readings: the rate k, a later temperature, the time to reach another one. Ten scenes, three of them warm up |
| `gap.speed` Angular and linear speed | `angleMeasure` | rpm or degrees per second to radians, then the speed of the rim, then miles per hour. The radius or the diameter is given |
| `gap.bearings` Bearings | `obliqueTriangles` | a trip with one turn (law of cosines), or one point sighted from two places (law of sines) |

Pictures: the graph after the last zero, the temperature curve after the last part, the wheel, the trip with its north lines, the sighting triangle. TI-84 and TI-Nspire
steps for each type.

## Wider problem types

| Type | Before | Now |
|---|---|---|
| `dq.radical` | 10 problems | √x, √(x + c), √(ax + c), k√x: 66 problems, 54 of them in a hundred seeds |
| `dq.rational` | 47 | also k/(2x + c) and k/(3x + c): 82 in a hundred seeds |
| `evenOdd.special` | 16 fixed items | 16 families with their numbers from the seed: 75 in a hundred seeds |
| `lp.condense` | 37 | each log has its own coefficient (2 to 5, 1/2, 1/3) and letter, three bases, two or three terms: 97 in a hundred seeds |
| `ti.simplify`, `ti.verify` | 28 fixed items each | built back from the simple side: 140 and 156 different ones in 300 seeds |

## Mistakes it names

- New: `gap_stopped_at_rational` (phantom), `gap_surroundings_ignored`, `gap_surroundings_not_added`, `gap_warming_sign` (interest), `gap_rev_not_converted`,
  `gap_rev_half_turn`, `gap_minutes_not_hours`, `gap_bearing_as_angle` (spin).
- Reused: `cx_conjugate_missing`, `cx_discriminant_sign`, `cx_half_formula`, `dropped_pm`, `poly_zero_sign_reversed`, `geo_circle_diameter_as_radius`, `trig_arc_degrees`,
  `trig_radian_mode`, `ot_cos_sign_obtuse`, `ot_cosines_term_dropped`, `ot_square_root_skipped`, `ot_sines_wrong_pair`, `ot_third_angle_skipped`.

## Decisions

- **Names.** The folder has one prefix, so `pz.all`, `em.cooling`, `am.speed`, `ot.words` are `gap.zeros`, `gap.cooling`, `gap.speed`, `gap.bearings`, and the new mistakes
  start with `gap_`. The cards keep the spec's ids.
- **The graph of `gap.zeros` waits for the last part.** It would show how many real zeros there are. The hint is the same for real and complex pairs for the same reason.
- **Numbers that the lesson of a reused mistake prints are left out of `gap.zeros`**: −1, 1 or 3 as the only rational zero, two of them together, and the pairs 2 ± 3i and 4 ± 3i.
- **All three real zeros typed as "rational" get the general note**, which says that this part wants whole numbers and fractions only. A slip of its own would be the
  answer of the last part, and the kit refuses that.
- **The worked temperature shows its difference with three places.** The draw keeps the temperature 0.002 away from a rounding edge, so the sum on the page always rounds
  to the answer. The digits of k before "…" are cut off, not rounded.
- **`ot_cos_sign_obtuse` is named only when the angle at the turn is obtuse**, as its lesson says. For an acute angle the same number means she used the change of bearing, and
  that is what the note says.
- **Miles per hour starts at 3**, so the slip of a speed per minute does not round to 0.0. Metric wheels have two parts, without miles.
- **Bearings run from 8° to 352°** and no path swings past north.
- **`dq.radical` leaves out √(4x) and √(4x ± 4)**, where a 2 comes out of the root, and `dq.rational` leaves out a number shared by a and c.
- **`evenOdd.special` check values are all positive now.** With k = −8 the plug-in table came out empty and the sentence read "f(−-8)". For √(c − x²) the c are those with a
  whole-number check value (2, 5, 8, 10, 13, 17, 18, 20, 25), and f(k) is never 0.
- **`lp.condense` uses x, y and n in any order.** The engine knows no other letters, so "three letters independently" is their order.
- **`log_2(4x²/6)` cannot come up any more**: the number is chosen without a factor of the base.
- **The fixed items of `ti.*` are gone.** Four builders replace them (product, two terms, a factor beside two terms, conjugates), and every step has its own hint.
  `verifyTrigStep` keeps every line, and a test works out every line at three angles without the engine.
- **A lone tan x, cot x, sec x or csc x is never the promised slip of `ti.*`.** The engine offers those as stand-ins for "some wrong function".
- **|ax + c| has its own hint** in `evenOdd.special`: the bars drop a minus only when it stands in front of everything inside them.
- Her own difference quotients k/(ax + c) are built by the same function as `dq.rational`.
- Old seeds keep their recorded results: the version is part of the problem id.

## Outside the folder

- `src/content/modules/diffQuotient/`: `radical.ts`, `rational.ts`, `own.ts` (its copy of the fraction path is now the template's), `diffQuotient.test.ts`.
- `src/content/modules/evenOdd/bank.ts`, `src/content/modules/generators.test.ts`, `src/problem/evenOdd.ts` and its test (the hint for |ax + c|).
- `src/notation/calcString.ts` and its test: the TI-84 line has a `*` before ³√ when a factor stands there, `4*³√(X)`. Every module's TI-84 line gets this.
- `src/content/modules/logProperties/build.ts`, `src/content/modules/explog.hand.test.ts`.
- `src/content/modules/trigIdentities/`: `items.ts` (new), `index.ts`, `trigIdentities.test.ts`.
- `polyZeros.test.ts`, `expModels.test.ts`, `angleMeasure.test.ts`, `obliqueTriangles.test.ts`: their pinned lists of problem types and cards now leave out what a lesson
  folder adds. The lessons README says these tests see the module without the folder; they do not, because they load all the content.

The kit was not changed.

## Tests

`precalcGaps.test.ts`: the kit's contract for each type, the spec's hand-worked cases with their slips, and each type solved again from its printed words with plain math.
The widened types: counts of different problems, paths worked out by hand, and the sweeps their modules already had.

All `vitest run --maxWorkers=2`, after the fixes that followed the second person's check:

- The lesson folder: 79 of 79 with `LOOK=1` (24 s of tests), 75 of 75 with `SWEEP=1` (109 s).
- `src/notation`, `src/content/calc`, `src/problem`, `src/engine/trig`, `src/engine/logs`, `generators.test.ts`, `explog.hand.test.ts`, `courses`, `reviews`, `lessons.test.ts`, and
  the modules `trigIdentities`, `diffQuotient`, `polyZeros`, `expModels`, `angleMeasure`, `obliqueTriangles`, `inverses`, `transformations`, `domainRange`: 1675 of 1675.
  `src/problem/parts.test.tsx` could not start its worker in that run; run alone, it passes.
- `Problem.test.tsx`, `GuidedMode`, the flows of trig identities, difference quotients, log lines and parts (every lesson), `src/components/monsters`: 142 of 142.
- `npm run typecheck`: clean.
- Fails, and not from this work: `UnitPath.test.tsx`, "every unit of every class renders". It adds a made-up `unit9`, and the course list has a real Unit 9 now.

## Still open

- `trigIdentitySlips` (`src/engine/trig/identity.ts`) still explains a bare tan x, cot x, sec x or csc x that a student types with a quotient or reciprocal slip, even
  on a line that is no such quotient. This is older than this work. The fallbacks should apply only when the line really is that quotient or reciprocal.
- The kit's leak check compares the whole stored list with the catalog texts, so it does not see a card that prints only the pair of non-real zeros.
  A test in `precalcGaps.test.ts` watches that for this lesson.

Not looked at: the pictures in a browser or on a phone. The kit's layout check passes on every seed.
