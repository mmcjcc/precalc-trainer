# Content repairs (branch content-repairs, 2026-12-24)

From the usability punch list: items 4, 6, 13, 15, 16 (the gaps it names first), 18, and the content table C1 to C15 and C18, without the SAT rows (C4, C16, C17).

## What changed

**False or misleading statements**

- **C1, two angles of elevation.** What is subtracted is the two distances h ÷ tan, never the tangents. Corrected in the hint, the slip note, the rule card and the mistake lesson. The worked answer now writes the equation with the problem's numbers, solves it and rounds. The single-triangle type (`el.story`) got its equation too. Checked by hand: 43 m, 67° and 50° give 103.71 m; "subtract the tangents" gives 50.06.
- **C14** 2² = (−2)² = 4. **C15** (−6)² − 4·1·13 = −16, x = (6 ± 4i)/2 = 3 ± 2i. **C6** the factor has its sign (x² + 2x + 17) and one zero is "one more zero".
- **C3** the class card names the six metalloids the grader uses and says aluminum is a metal. **C2** "loser" is gone from the notes, the cards and the lessons.
- **Found by the new check, not on the list:** 8 ÷ 2/5 = 20 in similar polygons (now 8 ÷ (2/5)); −3 + −1/(x + 4) in range; −2·4 − −4·2 in vectors; "x² + 5 is a sum of two squares" in factoring by grouping; 5/−2√14 where a fraction is read as words.

**Rule cards that teach the words (item 15, C7).** The cards for families, classes, blocks and related conditionals name every word on their list. The leak check changed with them (`src/content/vocabulary.ts`, used by `cardLeaks` in periodic and `ruleCardLeaks` in geometry Unit 2): a card may use the words only if it uses all of them, and may not name the element asked about (by name or symbol, in the same sentence or the next), or the configuration on screen, beside its answer. In Unit 2 the title, the body and the example are each held to this. Elements that can only be learned by being told (hydrogen, helium, aluminum and the six metalloids) are listed as exceptions. Numbers, rankings and whole sentences are checked as strictly as before. The tests plant leaks of each kind and expect them caught.

**Speaking to the student (item 4, C9, C12).** Module descriptions, chemistry prompts, nomenclature messages, the prism and pyramid notes and the parent's tutor card. Two notes that were wrong for the part they sat on (a cube's edge, a height from a volume) were rewritten. "The figure is there before you answer" is deleted.

**`ld.worksheet` is retired.** `retireTemplate` in `src/content/registry.ts`: a retired type is in no list (module page, sets, reviews, rings), and its id still builds, so a saved problem, a link and the history work. Progress shows its row by name under its class; "practice this" opens `ld.long`. Since 2026-12-26 it is version 2, with four other divisions.

**Graphs in words (item 13).** `src/components/graphWords.ts` describes piecewise graphs and pairs of graphs from the points they are drawn from. It says where each piece starts and stops and which dots are filled, not what a filled dot means. The tests answer the questions from the words alone.

**Unit reviews (item 18).** `unitReviews()` makes one for every unit in `courses.ts` with two or more modules. Unit 1 keeps its id, its topic ids and its way of drawing. The others are weighted by their number of types, so every type has a turn before any repeats.

**Calculator steps (item 16).** `lf.decimal`, all of `em.*` and `ee.*`, `eg.features`, `eg.inverse`, `te.linear`, `te.factor`. The keys are made from the expression the grader uses. The test reads them back as key presses and works them out. The Settings sentence no longer promises steps on every problem.

**Worked examples (item 16).** All 23 Unit 1 types that had none, `cs.form` (`src/problem/workedExampleUnit1.ts`), and `ld.long`. The example panel now shows the worked lines of every type; they were built and tested before but never drawn.

**Smaller:** C5, C8 (`0 ≤ x < 2π`), C10, C11, C13, C18. Worked explanations show powers raised (`src/components/powers.ts`).

## After the review

- **`cg.classify` opened another problem on 5.7 % of seeds** (170 of 3000, all squares). The cause was one capital letter: the new note began a sentence with "Square each change", the shared check (`containsAnswer`, which minds capitals) read it as the choice "Square" and refused the draw, so the seed moved on to a later one. The note now says "First square each change". The looser `showsChoice` was not the cause: with the note reworded and `showsChoice` tightened, all 3000 seeds match the release before this branch. Five of the moved seeds are pinned in `repairs.test.ts`.
- **`gl.related`, naming the sentence:** the hint shows the card with all three names whatever the answer is. The two contrapositive slips point to it as well, because the slip's card opened the same leak after a wrong pick. The contrapositive's own card stays on the part that asks for it by name.
- **Prisms:** a volume and a height from a volume have their own notes for "half" and "twice".
- **Piecewise graphs in words:** a piece that is one point is "a single filled dot at (5, 5)".
- **Leak checks:** `cardLeaks` catches symbols, neighbouring sentences and the ending of the configuration; `showsChoice` no longer skips "square of". The reviewer's plants are in the tests.
- **Typed code:** complex-number lines and notes write √ (2i√2), and e^(rt) is raised.
- Compared with the release before this branch: 40 seeds of every type (1000 of eight touched ones, 3000 of all four coordinate types). Same statements, answers and promised slips everywhere, except `ld.worksheet` (retired) and the statements reworded on purpose in `te.factor` and `cb.dots`.

## Decisions

- Classes other than Precalculus name themselves in the review title ("Geometry Unit 1 review"), because every class has a Unit 1.
- Unit 1's topics now come in Home's order; the old list had its own.
- The exact Unit 3 types (`lf.value`, `lf.convert`, `lp.*`) and matching a graph by eye (`eg.match`) have no calculator steps: they are meant to be done without one.
- For trig equations the calculator checks the list of angles. It does not find it: the inverse key gives one angle.
- Exponents are raised with superscript characters, so a sentence stays one piece of text. An exponent with no such character, such as (1/2), stays as typed.
- Francium stays in the ionic-bonding lessons: sodium is an answer there.

## New checks

- `src/content/arithmetic.test.ts`: every plain-number equality in every worked line, hint, note and card is worked out, over 10 seeds of every type outside SAT Reading & Writing. It also refuses signs that run together, a sentence that ends twice, and text about "she" or "the student".
- `src/content/repairs.test.ts`, `src/content/modules/explog/calc.test.ts`, `src/components/graphWords.test.ts`, `src/content/reviews.test.ts`, and additions to the periodic, geometry and worked-example tests.

## Not done

- C4, C16, C17: the SAT team's modules.
- No browser check: how the longer graph descriptions sound in a screen reader, and how the example panel looks with its worked lines on a phone, still need one pass by hand.
- Calculator steps for chemistry and for geometry's trig ratios; worked examples for `eg.match`, `ga.words`, `gl3.pairs` and `gc.which`.
- The example lines in ionic bonding still use francium and radium.

- Typed `sqrt(…)` still shows in worked lines for domain and range, composition and transformations, as before this branch.
- The mistake lesson for "half" (`geo_half_applied`), shared by all area units, still speaks of a rectangle when the part is a prism.
- In the cube's edge, the slip T ÷ 12 has the note about the perimeter; halving instead of taking the root is the likelier slip.

## Test results

The table is from before the review; the run after it is in the line below the table.

All runs: `node node_modules/vitest/vitest.mjs run <paths> --maxWorkers=2`, in groups, 2026-12-24. No application source changed after the first of them started; four test files did, and were run again.

| Group | Result |
| --- | --- |
| nomenclature, sigfigs and functions engines; nomenclature, factoring, covalentBonding, inverses, domainRange | 36 files, 1187 tests pass |
| trig*, expModels, expLog*, explog*, polyDivision, periodic | 37 files, 407 pass |
| geometry Units 2, 6, 7b, 10, 11, hand and general | 217 tests, 2 failed in Unit 11: its own leak check took "Square each change" for the figure's name. Check corrected, file passes |
| the other geometry units, their screens, ionic bonding | 47 files, 649 pass |
| screens: PiecewiseRate, DesktopProblem, trig equations, polynomial division, Unit 3, SigFig, Nomenclature, CovalentBonding, geometry 7b and 10 to 12 | 166 tests, 1 failed: it used `cs.form` as a type without an example. Now `eg.match`, file passes |
| the other precalculus and chemistry screens, geometry general and Unit 2, SetPage, Module, Problem* | 309 tests, 1 failed: ElectronFlow expected 10^-9, the page now shows 10⁻⁹. Updated, file passes |
| path, graphWords, powers, Home, Review, Progress | 8 files, 63 pass |
| generators, complexNums, polyZeros, quadratics, electrons, matchers, session, rewards, courses, tutor | 27 files, 241 pass |
| arithmetic, repairs, explog/calc, trig/text, reviews, src/problem, WorkedExample.figures | 438 tests, 5 failed: one in the key reader of `calc.test.ts` (corrected, file passes) and four 50 ms time limits in `own.fuzz.test.ts`, below |
| last run: ElectronFlow, Catch, arithmetic, repairs, workedExample, own.fuzz | 6 files, 300 pass |

After the review fixes: geometry Units 2, 10 and 11 and every geometry screen, periodic, complexNums, piecewiseRate, expModels, explog, graphWords, powers, WorkedExample, src/problem, arithmetic, repairs, generators and the matching screens: 74 files, 1132 of 1135 tests pass. The three others were the 50 ms limits below, with the laptop at 100 %; that file passed when run alone (15 tests).

`own.fuzz.test.ts` has a 50 ms limit per typed problem. It failed on time twice (four tests, then two) while other work had the laptop at full load, and passed in the last run. Two of the slow types, `logProperties` and `diffQuotient`, are not touched by this branch.

`npm run typecheck`: no errors, after the review fixes (fourth and last of the four allowed). The whole suite was not run, as instructed.

**Not from this work:** `tsconfig.app.json`, `tsconfig.node.json`, `server/tsconfig.json` and `vite.config.ts` were changed in this worktree at 04:05 by someone else (caches for the typecheck and for Vitest). They were left as found; the runs after 04:05 used them. Decide about them separately before committing.
