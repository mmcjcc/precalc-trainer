# pre8-systems: systems of equations and partial fractions

Two lesson folders on the parts kit: `src/content/lessons/linearSystems/` and `src/content/lessons/partialFractions/`.
Spec: `C:/work/math-briefs/specs/pre8-systems.md`. Checked by a second person; the findings are worked in (last section).

## What she gets

- **Two linear equations** (`sy.two`): says how many solutions there are, then gives the point, or the line of solutions as a
  formula for y, or is done when there is none. The prompt and the first part read the same for all three outcomes.
- **Three equations, three unknowns** (`sy.three`): eliminates x twice, typing the equation in y and z each time (any multiple
  counts), then gives (x, y, z).
- **Line, parabola, circle** (`sy.nonlinear`): types the equation in one letter that is left after substituting, then every point
  where the graphs meet. Circle and parabola meet in three or four points.
- **Two unknowns in a story** (`sy.words`): tickets and sales, coins and bills, mixtures, current and wind, break-even. Two
  equations, each asked for by the fact it stands for, then the two numbers in labeled boxes.
- **Partial fractions** (`pf.decompose`): picks the form out of four, then finds the constants in boxes A, B, C.
- Twelve rule cards, 18 new named mistakes, worked answers with the problem's own numbers, and TI-84 and Nspire steps (graph and
  intersect, `rref(`, or two tables that must agree).

## Slips

All of the spec's table, under the spec's ids. Beyond it, under the same ids:

- `sy.two`: `sy_rhs_not_multiplied` and `sy_rhs_sign` also when she eliminates x instead of y.
- `sy.three`: `sy_one_term_sign` for the y-term as well as the z-term; `sy_rhs_sign` in the first two parts.
- `sy.nonlinear`: `term_across_sign` on the reduced equation. For x² + y = n it is the y-term that keeps its sign, for y = x² + c the number.
- `sy.words`: `sy_percent_not_amount` also for the target typed as a whole percent (30).
- `pf.decompose`: `pf_root_sign` also on the form, when one or both of the denominators have the wrong sign.

## Decisions

- **The graph comes last.** The spec draws the lines right after `count`. On a grid that shows the solution before it is asked
  for, so the figure appears after the last part (after `count` only when there is no solution).
- **The four forms are a 2 × 2 design** (signs right or wrong, numerators or powers right or wrong), or the four sign combinations
  when a quadratic has to be factored. No feature of the right one stands out; a test checks that.
- **B + C = 0 is refused with three linear factors.** The form that stops factoring too early would then be true as well.
- **`power_over_sum` and `term_across_sign` have to be believable.** The numbers are chosen so that the slip still leaves an
  equation with real roots.
- **`divide_by_variable` is offered only where 0 is a root**, which happens in line problems and not with circle and parabola.
- Story equations are compared as far out as the story goes. Near zero alone, a total of 1850 hides the difference between
  two wrong equations.
- Two cards more than the spec lists: `sy-describe` and `sy-break-even`. `sy-describe` covers both the crossing point and the line of
  solutions, because the second part of `sy.two` must open the same card for both: the "Related rule" list is on screen while the
  first part is open, and different cards (or another order) told how many solutions there are.
- **The equations of `sy.nonlinear` and `sy.words` are graded by the lesson's own checker** (`asked.ts`, registered as
  `sy.equation`), the kit's way for what its kinds cannot do. It hands everything to the kit's equation grader and adds four things,
  none of which counts as an attempt or changes a named slip: a right equation whose terms are not collected yet; a true equation
  that is not the one asked for (0.40x + 0.75y = 0.45(x + y), or both trips set equal); an equation in only one of the two
  letters; and 1,789 read as one number (that one is graded). A factored equation, (x − 3)(x + 4) = 0, still counts as right.
  The gate looks for a readable answer less closely on such a part, so a test puts the kit's own equation parts in their place and
  runs the full gate on them.
- Some lines are printed as ax + by = c and some parabolas as x² + y = n or with ½x², so that the first step is not always the same.
- A first coefficient is usually positive, as in a book, by the same rule for every outcome.

## Outside the two folders

`src/components/monsters/species.ts`: the `family` sentences of `balance` and `crunch` now name systems of equations and partial
fractions, as the spec asks. Nothing else was changed; the kit was not touched.

## Tests, run after the last source edit

| Run | Result |
|---|---|
| `npm run typecheck` | exit 0 |
| `vitest run src/content/lessons/partialFractions src/content/lessons/linearSystems --maxWorkers=2` (with `LOOK=1`, which adds 5 printing tests) | 2 files, 95 tests passed, 172 s |
| the same with `SWEEP=1` (2,000 seeds a template) | 2 files, 90 tests passed, 799 s |
| `vitest run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters/species.test.ts src/content/courses.test.ts --maxWorkers=2` | 4 files, 48 tests passed, 179 s |

The whole suite was not run.

## Test time

`sy.three` takes a third to half of the ordinary run, and all of it is in the kit's gate: comparing equations and looking for a readable answer, twice for
each problem (once in the draw, once in the test). Profiled, 40 problems cost about 4 s of processor time. `sy.nonlinear` came
down by about half: most of its time went into following steep parabolas far outside the window, which `parabolaItem` in
`write.ts` no longer does. The laptop was at 100 % from other work in every run, so an idle time is still missing. If it is over a
minute there, the choice is fewer seeds for `sy.three` or a faster equation comparison in the kit. Neither is this lesson's to make.

## What the check found, and what became of it

- The rule cards of `sy.two` told the outcome: the same list now, in the same order.
- True equations marked wrong, and the unworked substitution taken as finished: see `asked.ts` above.
- The note of the constants part sent her to x = 0 or 1, where the fraction may not exist: any x that makes no denominator zero.
- B and C exchanged over a quadratic factor have a note of their own; the catalog entry covers Bx + C.
- The card `sy-points` read as if both signs count in the circle: reworded.
- "Exactly one" is worked by eliminating, like the hints, and does not show the value of x.
- A root 0 comes first: x(x + 4), A/x + ….
- No more "y = −1 = −1". The vertex of a parabola is in the picture only within twice the circle's radius.
- English and story details (contain, Melt the two together, A barge on the river).

## Open

- **Not seen on a screen.** No browser was used, so the look of the graphs and of the long equations on a phone is unchecked.
