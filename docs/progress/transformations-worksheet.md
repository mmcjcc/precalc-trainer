# Transformations — the worksheet templates

Two templates added to the precalculus `transformations` module, from a class worksheet ("Transformations of
Functions Practice": describe the transformations from f to g, then write g from a list of transformations), on
branch `precalc-transform-formulas`.

## Why

The module already asked both questions, but one reading or writing trap at a time, and its describe question shows
g in f-notation (`g(x) = 2f(x) + 3`). The worksheet writes both functions out (`f(x) = ∛x`, `g(x) = 3∛(x + 2)`) and
stacks up to four changes (`g(x) = (1/4)√(2(x + 4)) + 2`). Reading the steps off a written-out formula, and writing
several steps into one formula, were not generated.

## What she gets

| template | question | what is new |
|---|---|---|
| `tr.formula` "Describe g from its formula" | the step cards of `tr.describe` | g is shown as its formula with the parent written out, never in f-notation; up to four steps |
| `tr.steps` "Write g from several steps" | the formula box of `tr.equation` | up to four steps given in words, all six parents |

Both draw from one draft (`draftWorksheet` in `formula.ts`), eight shapes, an eighth of the seeds each
(shape = seed mod 8): `f-up` (a·f(x) + k), `f-flip` (−f(x) + k), `f-shift` (one shift, joined to x inside the parent
or added after it), `f-inside` (f(bx)), `f-stretch-side` (a·f(x − h)), `f-three` (±a·f(x − h) + k), `f-flip-four`
(−f(b(x − h)) + k), `f-four` (a·f(b(x − h)) + k). Outside factors 2, 3, 4, 1/2, 1/3, 1/4; inside factors 2, 3, 1/2,
1/3; shifts 1 to 6 either way. `tr.formula` uses the five parents of the worksheet (x², x³, √x, ∛x, |x|);
`tr.steps` adds 1/x. The module order is `tr.describe`, `tr.formula`, `tr.point`, `tr.equation`, `tr.steps`, and
both new ids are in the SAT skill that lists the module's templates.

The reveal of `tr.formula` starts with g in f-notation (`In f-notation, g(x) = 3f(x + 2).`), the bridge between the
formula and the steps, then the steps with their reasons.

## Grading

- **A list that draws the same graph is correct on `tr.formula`** (`gradeDescription(…, { sameGraph: true })`). The
  question is about the graphs, and written out, some formulas have two honest readings: `|2x|` is `2|x|`, `(2x)²`
  is `4x²`, `−x³` is `(−x)³`. The grader builds the transformation her steps describe and compares it with g by the
  engine's exact `sameGraph`; the message then says how the formula reads as written. The f-notation templates are
  unchanged: there the formula is what is read. A draft whose whole scaling cancels (`(1/4)(2x)²`) is redrawn.
- **The word decides stretch or compress** (unchanged): "stretch horizontally by 1/2" for `|2x|` is the inverted
  factor, because the graph gets narrower.

## Named mistakes

Two new, both variants of Shifty (appended at the end of its list; the species count is unchanged):

| id | what she did |
|---|---|
| `tr_shift_wrong_axis` | a shift of the right size on the other axis: `√(x − 3)` told as "down 3" (right 3), or `x² + 3` told as "left 3" (up 3). One check, in place of a missing step plus an extra one. Description questions. |
| `tr_h_factor_outside` | the number of a horizontal stretch or compression written in front of the function: `3√(x + 1)` or `(1/3)√(x + 1)` for `√(3(x + 1))`. Equation questions. Not named where it is the same graph (`2|x − 1|` is `|2(x − 1)|`). |

Also fixed: a missing-step message no longer capitalizes a variable ("X is multiplied by 2" is now "x is multiplied
by 2").

Graph it (behind the "Show the graph" gate, as before) offers f and g for `tr.formula`, since g's formula is on
screen, and f alone for `tr.steps`, where g is the answer.

## Verification

- `npm run typecheck`: exit 0.
- Engine, module, screen, monster, catalog, SAT and registration tests: all pass, including the 300-seed sweeps of
  both new templates (determinism, the canonical answer grades correct, the formula is a·f(b(x − h)) + k by float
  cross-check, the words match the numbers), both worksheet pages graded as a student wrote them, and screen tests
  of the two new mistakes and the same-graph rule.
- Browser check at 375 px on the dev server: both templates.

## Files

Added: `src/content/modules/transformations/formula.ts`, `steps.ts`, this document.

Changed: `src/engine/transformations/describe.ts` (the shift on the other axis, `sameGraph`), `equation.ts`
(`h_factor_outside`), `types.ts`; `src/content/modules/transformations/build.ts`, `index.ts`, `patterns.ts`;
`src/content/types.ts` (`shown`), `src/content/sat/skills.ts`; `src/pages/flows/TransformationFlow.tsx`;
`src/grapher/graphIt.ts`; `src/shared/types.ts`, `src/engine/matchers/catalog.ts`,
`src/components/monsters/species.ts`; the tests beside them.
