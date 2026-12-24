# pre8-matrices: matrices, determinants, inverses, systems

One lesson folder on the parts kit: `src/content/lessons/matrices/`. Spec: `C:/work/math-briefs/specs/pre8-matrices.md`.
Built, checked by a second reader, and corrected after that check (see "After the check").

## What she gets

- **Combine two matrices** (`mx.combine`): works out something like 2A − 3B entry by entry, or solves an equation such as
  kX + A = B for the matrix X.
- **Multiply two matrices** (`mx.multiply`): picks the size of AB, or "Not defined", then fills in the entries.
- **Determinants** (`mx.det`): a two by two, or a three by three through the three minors of the first row. Some come out as zero,
  and she says whether the matrix has an inverse.
- **The inverse** (`mx.inverse`): the determinant, whether there is an inverse, then the four entries, often fractions.
- **Systems** (`mx.solve`): half are Cramer's rule (D, then D_x and D_y, then the point). The other half are three equations written
  as an augmented matrix. She reads the reduced matrix: one solution, none, or infinitely many with x and y in terms of z.
- Thirteen rule cards, 25 new named mistakes, worked answers with the problem's own numbers, and TI-84 and Nspire steps.

## Slips

All of the spec's table, under the spec's ids. Beyond it:

- New: `mx_size_unchecked` (took the outer numbers although the inner ones do not match). Without it, an undefined product such as
  2 × 3 by 2 × 2 had no named slip.
- `mx_size_same_shape` also for "Not defined" on a product that is defined but has two different sizes.
- `term_across_sign` also in kX + A = B, and for each letter that is moved in a three-letter equation.
- `mx_det_reversed` and `mx_det_added` also on D in Cramer's rule, on the determinant before an inverse, and on the minors.
- `mx_scalar_one_row` uses the number in front of B when A has none. When both matrices have a number, it is also named when both
  numbers stop after the first row.
- `mx_row_by_row` also on 1 × 2 by 2 × 2.
- `mx_inverse_no_det` also when the determinant is −1. There it gives the same matrix as `mx_inverse_wrong_signs`; forgetting to
  divide, or losing the minus sign, is the likelier reason, and the note names both.
- With any other negative determinant, `mx_inverse_wrong_signs` and a lost minus sign give the same matrix, so the note there names
  both causes. The catalog entry covers both too.
- In the augmented matrix, `mx_missing_zero` and `term_across_sign` need only one wrong row, whatever stands in the others.
  The rest of that one row has to be right.

## Decisions

- **The size choices are two fixed lists.** Every size in a list is right for some problem, so none can be crossed out unread. A test
  checks it. For this the spec's plan got two more products: 2 × 2 by 2 × 3 and 1 × 2 by 2 × 2, 5 % each, taken from 2 × 2 by 2 × 2.
- **Nothing tells the outcome early.** Prompt, title, worked-example group and number of parts are the same for one, no and
  infinitely many solutions, and for a product that does or does not exist.
- **The reduced matrix is printed in the question.** The lesson is setting up and reading the matrix; the calculator reduces it.
- **Every three-letter system has a missing letter and a letter on the right side.** The question asks her to move the letters to
  the left, so there is one right matrix.
- **The three minors are asked for without their signs.** If she already puts the minus on the middle one, the reply says that
  signs come in the next step.
- **Titles and box labels are in words** ("row one column two", without a comma because a reply lists several of them). Digits there gave away small answers and made the kit refuse the
  matching slips.
- **Matrices wider than four columns together stand under each other**, for the phone.
- One card more than the spec lists: `mx-free` (a letter that can be anything).
- Changed after reading the printed problems: slip messages name the one number that was left out; no product with two equal rows in
  A or equal columns in B; x is never moved to the right side; no equation with only minus signs on the left; with determinant 1 the
  worked answer says that dividing changes nothing.

## Outside the folder

`src/components/monsters/species.ts`: the `family` sentence of `crunch` now also names matrix arithmetic, determinants and inverses,
as the spec asks. Nothing else was changed; the kit was not touched.

## After the check

Each of these has a test that failed before the change.

- A row with all signs turned, or with two numbers exchanged, was told she had copied one term with the wrong sign. It now gets the
  general note, which speaks of turned signs and of the order of the rows.
- The note about signs in the inverse was false when she had only lost the minus sign of a negative determinant.
- Two catalog examples ended without the division by the determinant.
- "2 × 3" and "1 × 2" were offered as sizes and never right.
- The hint of kX + A = B spoke of fractions, although X is always whole.
- The Nspire step for the inverse named a key it does not use.

## Tests

All after the last edit of the lesson's code.

| Run | Result |
|---|---|
| `vitest run src/content/lessons/matrices --maxWorkers=2` | 1 file, 85 tests passed; 65 s, 54 s of it in the tests (105 s and 91 s before the changes, on the same laptop) |
| `SWEEP=1 LOOK=1` with the same command (2,000 seeds a template) | 1 file, 90 tests passed; 423 s |
| `vitest run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters src/content/courses.test.ts --maxWorkers=2` | 11 files, 85 tests passed |
| `npm run typecheck` | exit 0 |

The whole suite was not run. Average draws for one problem, from the sweep: combine 1.07, multiply 1.02, det 1.30, inverse 1.03, solve 4.02.

## Open

- **Not seen on a screen.** The matrix boxes, the stacked matrices and the long equations are unchecked on a phone.
- **The catalog text of `sy_infinite_as_none`** belongs to linearSystems and says "both equations describe one line". Here there are
  three equations. The note under the answer is this lesson's own and fits. For linearSystems to change, for example: "When every
  letter cancels and a true statement is left, it puts no new condition on the letters. That gives infinitely many solutions. Only a
  false statement gives no solution."
- **Test time.** What is left is the kit's 300-seed contract test. Most of that is the search for answers that can be read too early
  (`leakIssue`, `shows`), which reads the same text again for every part. Keeping the results of `flat` and `severalOf` there would make
  every lesson faster. The numbers a template turns down itself cost almost nothing, `mx.solve` included.
