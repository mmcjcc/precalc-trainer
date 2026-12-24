# Honors geometry, Units 1 to 3: the numbers come from the seed

Built on branch `geo-refresh` (working copy `C:\work\chem9`) from the spec `geo-foundations-refresh.md`. Uncommitted,
for review. No new module, template, screen, or mistake id.

## Why

Units 1 to 3 were built before the "generate from the seed" rule. They drew from short fixed lists, so a student who
practised saw the same problems again within minutes (9 different midpoint problems, 14 angle-pair problems, 19
true-or-false problems). Five templates also had worked answers that never reached the answer.

## What she gets

Different problems counted by prompt, printed lines, figure labels, and grid points. A tilted figure does not count as a
new problem.

| template | before, in 300 seeds | now, in 60 | now, in 300 |
|---|---|---|---|
| `gs.addition` / `ga.addition` | 24 / 25 | 60 / 60 | 300 / 300 |
| `gs.midpoint` / `ga.bisector` | 9 / 9 | 60 / 60 | 299 / 299 |
| `gs.coord` | 32 | 60 | 300 |
| `ga.pairs` | 33 | 60 | 299 |
| `ga.words` | 28 | 51 | 152 |
| `gl.related` / `gl.truth` / `gl.laws` | 30 / 19 / 30 | 50 / 49 / 49 | 175 / 168 / 153 |
| `gp.reason` / `gp.algebraic` / `gp.twocolumn` | 24 / 88 / 36 | 60 / 60 / 60 | 299 / 288 / 300 |
| `gl3.pairs` | 14 | 52 | 220 |
| `gl3.solve` / `gl3.converse` | 50 / 69 | 60 / 60 | 300 / 300 |
| `gl3.slopes` | 72 | 60 | 298 |
| `gpa.polygon` | 42 | 55 | 173 |

- **New kind of `gpa.polygon` problem**: a convex quadrilateral, pentagon, or hexagon with an expression in x at every
  vertex. Either all the interior angles, or one exterior angle at each vertex (pentagon and hexagon). She finds x, then
  the largest angle, asked by its letter. The figure has the true angles.
- **Units 2 and 3 vary what a book varies**: point letters, angle numbers, the names of the two lines (m and n, p and q,
  r and s), four orders of numbering the eight angles, and the tilt of the transversal. The logic bank has 33 statements
  (20 before) and 26 two-premise chains (6 before). A statement is asked in any form, about any points.
- **Worked answers** now show the formula or the equation with this problem's numbers and end in the answer:
  `gpa.polygon`, `gl3.slopes`, `gl3.converse` (find x), and the second part of `gc.solve` and `gi.solve`.

A generator that chooses numbers uses `draw.ts`: the variant is fixed per seed with its share (`shareOf`), the numbers are
redrawn until nothing refuses them (`redraw`), and each expression px + q is fitted through a true value
(`fitThrough`: p from 1 to 9, q from −40 to 60, never 0). The hand-worked cases use `hand...` builders that take a spec,
so no test depends on what seed 1 happens to be.

**Old links and saved work.** The 18 templates whose numbers changed went from version 1 to 2 (`geoTemplate` in
`index.ts`). The version is part of the problem id, so an attempt saved on an old problem is put aside and the same link
opens a fresh, valid problem with a short message (`src/problem/useAttempt.ts`, unchanged). `gpa.triangle`, `gc.solve`,
and `gi.solve` keep version 1: their numbers did not change.

## Named mistakes

No new ids, and every existing slip keeps its formula. Two additions the spec lists:

| id | where it is new | value on the problem |
|---|---|---|
| `geo_interior_sum_n180`, `geo_exterior_sum_as_interior`, `geo_answered_x` | polygon angles in x | x from n · 180; x from the interior sum; x given as the measure |
| `geo_lines_relation_swapped` | the equation of a perpendicular line | the line through the point with the slope she was given |

## Decisions for review

- **`ga.words` reaches 152 different problems in 300, not 200.** Only 231 sentences with a multiple up to 5 and a
  difference from 3 to 40 have a whole-number angle. "Twice its complement" has seven in all, so at the spec's 25% each
  of those seven would come up about once in 28 problems. Its share is 10%, and the two kinds with a difference and a
  multiple got the rest (35% each; "more than its complement" 20%). The other total may now give a fraction as the slip.
- **Angle numbers stay 1 to 7 in Unit 2.** The rule cards tell their own story about angle 8.
- **`gl3.solve` starts x at 9.** The figure prints 1 to 8, and an x on the figure is refused.
- **Interior angles in x are 45° to 165°, tighter for more sides** (the spec allows 25° to 165°). Sharper corners have no
  room for an expression inside them. In a hexagon two expressions may share a coefficient, as in the spec's own
  pentagon; at least three coefficients differ.
- **Figures.** Reading the drawn problems showed labels that read as a neighboring angle's. An angle addition or bisector
  figure now gives a narrow angle a larger arc so its label fits between its sides, and the whole angle's arc is the
  small one by the vertex. Two separate supplementary angles are drawn with segments, since a ray from the first ran on
  through the second. The coordinate figures of `gs.coord` always show both axes. A draw with a label on a line, on
  another label, or in the wrong angle is refused.
- **`gl3.pairs` had the same empty worked answer** ("Use that pair's name"), though the spec did not list it. It now says
  where the two angles sit and names the pair. The Unit 1 worked answers show x put into the expression, too.
- **The algebraic proofs turn the x side around first or last.** Every one needs that row, because it carries the named
  slip, so "which side holds the variable" is varied by when it moves.
- **What the old tests could not read** was added, not loosened: point letters and angle numbers in `unit2Check.ts`, both
  turning orders and subtraction inside the parentheses, the place of each numbered angle (from the figure in the solve
  test, from its description in the crosscheck test), the lines' names, the Unicode minus in prompt points, polygons up
  to 36 sides, and the first piece as the "one piece for the whole" slip when the whole is asked.

## Fixed after the check

- **`gl.laws` has no figure.** The drawing came from the chain alone, so it could contradict Premise 2 ("Angle 1 and angle 2
  are right angles", drawn as 60° and 51°) or point at the wrong choice when nothing follows. The chains have no scene now.
- **"If and only if" has its own texts in `gl.truth`.** The words "opening" and "ending" ruled out the right counterexample
  whenever only the converse was false. The part's hint after a miss, its note, and its worked answer now say that the
  sentence fails when one part holds and the other does not, with this statement's parts. The first part's hint says to
  check both directions. The counterexample card and the lesson of `geo_counterexample_hypothesis` each got one sentence
  saying the same.
- **"How many sides does it have?" draws one corner** (`cornerFigure`): two sides that run on dashed, the true angle, and
  the extended side for an exterior angle. The two tests that asked for the whole polygon now refuse it.
- **The notes on x in a polygon start from her x**: "x = 58 comes from making these angles add to 540°, the interior sum of
  a pentagon. These are exterior angles, one at each vertex."
- **The equation cards never print the answer.** The check compared "y = 4x − 15" on the card with "y = 4x - 15" in the
  answer. It now reads both minus signs alike, in the cards and the mistake lessons.
- **Two lines on the grid are at least 12 px apart** somewhere in the picture (of 360), or the draw is refused. That holds
  for parallel lines and for two nearly equal slopes.
- **The Unit 1 notes print slip values with the long minus.** The stored answers and slip values did not change.

Each has a test in `geometry.refresh.test.ts` ("after the check") that failed before the fix.

## Open

- `gc.solve` and `gi.solve` still open their first worked line with "The two corresponding parts give one equation". The
  spec kept Unit 4 to the second line.
- `gl.truth` and `gl.related` still show a small figure for the statement. It is one example of the setting, so the angles
  a counterexample describes are not the ones drawn. It was like this before the refresh.

## Verification

After the fixes, 2026-12-24, in `C:\work\chem9`, with other builds using the same laptop. All with
`node node_modules/vitest/vitest.mjs run --maxWorkers=2 ...`, in batches. There is no SWEEP setting in this repository.

- geometry Units 1 to 4 (`geometry.hand`, `.review`, `.test`, `.crosscheck`, `.unit2*`, `.unit3*`, `.unit4*`): 16 files,
  194 tests passed.
- `geometry.refresh`: 82 tests passed.
- `tutorContext`, `generators`, `courses`, `species`, `answer`, `lines`, `attemptResolves`, and the catalog tests: passed.
- `GeoFigure*`, `WorkedExample.figures`, `GeometryFlow*`: 22 files, 374 tests passed.
- `MathKeypadFlows`, `PhoneScreen`, `TabletLayout`, `workedExample`: 4 files, 252 tests passed.
- `npm run typecheck`: exit 0.
- 4,000 random 32-bit seeds for each of `gl.truth`, `gl.laws`, `gl3.slopes`, `gpa.polygon`, `gs.coord`, and `gs.addition`:
  none failed. (Before the fixes, 4,000 for each of the 18 templates.)
- The whole suite and `npm run build` were not run here, and the app itself was not opened in a browser. The new corner
  figures (5 to 36 sides) and five slope figures were looked at as screenshots of the rendered `GeoFigure`.

## Files

Added: `src/content/modules/geometry/draw.ts`, `src/content/modules/geometry/geometry.refresh.test.ts`, this note.

Changed in `src/content/modules/geometry/`: `make.ts`, `figures.ts`, `unit3Rules.ts` (the two polygon cards now give both
sums in letters), `unit2Rules.ts` (one sentence on the counterexample card), `bank.ts`, `logicMake.ts`, `proofMake.ts`,
`unit3Make.ts`, `unit4Make.ts` (second worked line only), `index.ts` (versions), `unit2Check.ts`, and the Unit 1, 2, and 3 tests.

Changed outside it: `src/engine/matchers/catalog.ts` (one sentence in the lesson of `geo_counterexample_hypothesis`),
and tests that pinned an old seed's numbers: `src/components/GeoFigure.test.tsx`,
`src/pages/flows/GeometryFlow.test.tsx`, `GeometryFlow.unit2.test.tsx`, `GeometryFlow.unit3.test.tsx`,
`MathKeypadFlows.test.tsx`, `PhoneScreen.test.tsx`, `TabletLayout.test.tsx`, `src/problem/tutorContext.test.ts`. One line at the top of
`docs/progress/geometry-unit1.md`, `-unit2.md`, and `-unit3.md` points here.
