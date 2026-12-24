# pre6-equations: harder trig equations, and A + B from two triangles

One lesson folder on the parts kit: `src/content/lessons/trigMore/`. Spec: `C:/work/math-briefs/specs/pre6-equations.md`.
It adds two problem types to the module `trigEquations` and one to `trigFormulas`, through `extendModule`.
Built, checked by a second reader, and corrected. Not yet seen on a screen.

## What she gets

- **Equations in 2x, 3x or half of x** (`tm.multiple`), such as 2√3 sin 2x − 3 = 0: the value of the function, the interval the
  inside angle runs through, every inside angle in it, then every x. A graph with a dot at each solution appears at the end.
- **Equations that need an identity** (`tm.identity`): a square next to the other function, cos 2x next to sin x or cos x, sec²x
  next to tan x, or sin 2x. She picks the rewritten equation, finds the values, then lists every angle. With sin 2x she factors
  and goes straight to the angles.
- **A + B from two given ratios** (`tm.given`): one ratio and the quadrant of each angle. She finds the two missing ratios (or both
  tangents), then sin, cos or tan of A + B or A − B as an exact fraction.
- Seven rule cards, seven new named mistakes, worked answers with the problem's own numbers. TI-84 and Nspire steps for the two
  equation types.

## Slips

All of the spec's table. The new ones carry this folder's prefix: `tm_turn_not_stretched`, `tm_k_not_divided`, `tm_k_wrong_way`,
`tm_tan_sign`, `tm_sum_split`, `tm_double_two_lost`, `tm_end_counted`. The reused ones keep their own ids. Beyond the spec:

- `term_across_sign` on two of the rewritten equations: right identity, wrong sign after moving a term.
- `tm_double_two_lost`: sin 2x written as sin x cos x, on equations with sin 2x next to sin x.
- `tm_end_counted`: 2π on the list, beside 0 or in its place, wherever 0 is a solution.
- `te_no_solution` on the values, when she also lists a value that sine or cosine never has.
- `te_lost_solution` on the values, when zero is one of them and she divided it away.

## Decisions

- **Ids start with `tm`**, as the registry has it, not with `te` and `ta` as in the spec.
- **The four rewritten equations are a two by two set**: right or wrong identity, right or wrong sign. The right one shares each
  feature with another choice.
- **The interval choices read [0, 4π)**, without the 2x in the middle, which would give the answer away.
- **"One full turn, starting at zero and stopping just before 2π" is in words on every identity problem**, so that it does not
  announce that 0 is a solution.
- **The values question always says "that sin x can really have"**, so that it does not announce an impossible value.
- **`tm.given` has no calculator steps**: the answers are exact fractions from triangles.
- **`tm.multiple` part a may repeat an answer in up to 20 % of the problems** (the kit allows 10 %). Sine and cosine have only six
  special values besides 0 and ±1.
- Changed after reading the printed problems: hints and replies held TeX, which the screen prints as raw dollar signs (now
  plain text, with a test); the givens read "in Quadrant IV with cos A = 12/13"; a positive fraction after + or ÷ has no brackets;
  the reply about a lost sign explains turning a whole equation's signs around.

## After the second reader

- **A wrong sign in the middle of the cosine formula is `ta_cos_sign`, always.** It used to be called a lost quadrant sign when
  both slips gave the same number, although she had just entered that ratio with its sign.
- **Where one number has two causes, the note names both.** For sine, `ta_quadrant_sign` stays (the spec's case 1 asks for it), but
  its note points to the sign in the middle and to the sign of each ratio. For tangent it points to the tangent's sign and to both
  signs in the formula. If only the sign of the result is wrong, the note says that the size is right and a sign got lost.
- **The note on a wrong list of angles says where the interval ends**, on every problem, so that it does not announce that 0 is a
  solution.
- **The TI-84 window for `tm.identity` runs from −8 to 8.** The highest crossing is at 5, and ZTrig stops at 4. The Nspire's window was
  tall enough. `tm.multiple` keeps ZTrig: its crossings are on the x-axis.
- **Next to sin x, the wrong form of sin 2x is sin x cos x**, not 2 sin x. The four choices then all look finished; before, two of
  them had like terms left. Next to cos x the slip is still `ta_double_linear`.

## Outside the folder

Nothing was changed.

## Tests

Run after the last edit of the source, one at a time, with `--maxWorkers=2`:

| Command | Result |
|---|---|
| `vitest run src/content/lessons/trigMore` | 1 file, 59 tests passed, 84 s (tests 75 s) |
| `SWEEP=1 vitest run src/content/lessons/trigMore --testTimeout=600000` | 1 file, 59 tests passed, 348 s |
| `vitest run src/content/lessons/lessons.test.ts src/components/monsters src/content/courses.test.ts src/content/modules/generators.test.ts src/content/modules/trigEquations src/content/modules/trigFormulas` | 15 files, 85 tests passed |
| `vitest run src/pages/flows/PartsFlow.lessons.test.tsx -t "tm\."` | 3 passed, 25 of other lessons skipped |
| `npm run typecheck` | exit 0, no errors |

All twelve hand cases of the spec are in the test file with their named mistakes. Every problem type is also solved again from its
printed words with plain `Math`: equations by scanning the full turn for solutions, rewritten equations compared as functions, and
A and B found as real angles from the ratio and the quadrant. The notes about signs are tested on all 128 combinations of quadrants,
given ratios and A + B or A − B for one pair of triangles.

## Open

- **Not seen on a screen.** The four long equations as choices, the six-angle lists and the graph are unchecked on a phone.
- **Test time is around the aim of a minute, and depends on what else the laptop does.** The same tests took 46 s in one run and 75 s
  in another (52 s and 84 s with loading). Nearly all of it is the kit's 300-seed draw, most of that its search for answers that can
  be read too early (`shows` in `parts/leaks.ts`). Making it faster means changing the kit, which was left for the lead to decide.
- **sec²x = 2 tan x is never drawn** (case 4 of the spec, a double value of 1). The rewritten equation ends in "+ 1", and the kit
  refuses a problem that shows the next answer. It is tested by hand; the double value −1 is drawn.
- **For sine, a wrong sign in the middle gets the general note on some problems**: those where no lost quadrant sign gives that number.
  There is no named mistake for it. The general note tells her to compare her line with the formula, signs included.
