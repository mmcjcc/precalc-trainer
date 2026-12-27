# SAT practice engine

Spec: `sat-engine.md` (three sittings). Item writers: read `src/content/sat/items/README.md`.

## Sitting A: the item contract (2026-12-24)

What is here, all under `src/content/sat/` unless a path says otherwise:

- `types.ts`, `define.ts`: the shapes. One picture kind, `figure`, holding `PartsFigure`; the text stimulus also has `lead`.
- `rich.ts`: the markup of question text, its plain form, and the number in a choice (for ordering).
- `build.ts`: draft to question, refs, the `sig` hash. `registry.ts`: finds the files, `loadSatItems`, `resolveSatItem`, `satPool`.
- `typed.ts`: typed answers. `checkItem.ts`, `testkit.ts`: the validator and the standard tests (tests only).
- `math/kit.ts`: numbers and formulas as text, and `mathTemplate`.
- `bankJson.ts`, `bankShip.ts`: authored reading rows to items; the build keeps only passed rows, without facts and review
  (a small plugin in `vite.config.ts`).
- `slips.ts`: the named mistakes of every `*.slips.ts` file go into the catalog and, by species, to the monsters
  (`components/monsters/species.ts`). 44 shared math mistakes, 37 shared reading ones.
- `skills.ts`: class lessons corrected, 11 reading skills in lists of their own, coverage and "Coming" gone.
- Items: `alg.linear-eq-1v` (6 templates) and `psda.percentages` (5) complete, against golden rows; the five old language types
  as practice-only templates; two bank files with two rows each that nobody has passed yet, so the app does not show them.

Fixed beside it: a review set says for itself whether it is timed and never writes the Test mode setting (an abandoned timed
set used to leave it on, an untimed one switched it off); Skip in a review leaves no trace of a problem she only opened; × in a
review goes Home. `SatNotice` is at the foot of Home for both SAT classes, the SAT review pages and the English lessons.

Left for sitting B: `migrateSat()` still has to repair a Test mode setting that an old set left on (`testModeBefore` is kept in
the saved shape for that and written by nothing).

### Decisions

- Refs carry the pool: `t/<id>.<version>/<seed36>/<level>/<m|t>/<t|p>`.
- `sig` covers the question, the ordered choices and the right answer, not the passage: a typo fixed in a passage does not void
  a saved answer.
- `registry.test.ts` runs 10 seeds of every template; the 200 seeds are in each file's own test, and a test makes sure every
  item file has one.
- Looks of released SAT monsters are pinned in `components/monsters/satLooks.test.ts`: raise `RELEASED_WAVE` at each release.

### Runs after the last edit

`V="node node_modules/vitest/vitest.mjs run"`, each with `--maxWorkers=2`:

- `npm run typecheck`: clean.
- `$V src/content/sat src/components/monsters/satLooks.test.ts src/components/monsters/MonsterArt.test.tsx src/content/modules/satrw
  src/pages/{Home,Monsters,StoreMonsters,ProblemResume,SetPage,Progress,AskAnything,Welcome}.test.tsx src/components/path`:
  27 files, 231 tests, all pass.
- `$V src/pages/Review.test.tsx src/pages/review src/content/sat/skills.test.ts src/content/reviews.test.ts src/content/courses
  src/session/buildSet.test.ts src/session/quests.test.ts src/components/rewards/StoreEdition.test.tsx
  src/pages/flows/DesktopProblem.test.tsx src/pages/flows/ProblemFrame.test.tsx src/pages/Module.test.tsx`: 12 files, 76 tests,
  all pass (Home.test.tsx was in this run too, its worker did not start on the busy machine, and it passed in the run above).
- `$V src/components/monsters`: every file that started passed except satLooks, whose looks were not pinned yet; satLooks and
  MonsterArt (worker did not start) passed in the first run above.
- `$V src/pages/flows/ProblemFrame.test.tsx src/App.test.tsx`: 2 files, all pass.
- The registry built alone with the app's own config: the two bank chunks are empty (nobody has passed their rows) and hold no
  facts; with `VITE_EDITION=store` there is no reading chunk.

Not done: the whole suite, and a look at the changed pages in a browser.

## Review of sitting A (2026-12-24)

Checked with scripts in `C:/work/math-briefs/check/sat/` (outside the repo). The checker's gaps were fixed after a failing test; the
typed-answer and plain-text faults were found by script, and their tests came with the fix:

- **Typed answers.** A second grader, written from the spec alone in BigInt, against `gradeTyped`: 8.9 million entries over 444
  right answers, with traps and with two accepted values. No verdict differed. Two readings the spec does not
  settle are the same in both graders, so the comparison says nothing about them: `00.66` does not fill the box, and `.0000`
  never stands for a tiny value. Fixed: the "stops too early" note could end in
  "undefined" for a value that does not fit the box; a trap with exactly the typed value now comes before one that only rounds
  to it.
- **Equal choices.** New `sameChoice.ts`: 0.5 and 1/2, 50% and 0.5, 2√3 and √12, 2x + 6 and 2(x + 3), y = 2x + 3 and
  2x - y = -3, x > 3 and 3 < x count as the same choice. `checkItem.ts` refuses them and `math/kit.ts` drops them (before, only
  equal text was caught, and equal numbers only in ascending choices). A question that asks for a form sets `forms: true`. No
  false alarm on the 10,756 pairs of choices in the golden rows.
- **Other gaps in the checker.** "$5 and then $7" (one formula to KaTeX); "the answer is B", "B is wrong", "the first choice";
  NaN in a picture's data; a formula KaTeX cannot read that differs from a good one only in how many digits it has; a slip named
  like a built-in property.
- **Plain text of TeX.** `\sqrt[3]{x}` came out as "√([)3]x" (the root questions need it), `3\frac{1}{2}` as "31/2", and "every
  day" equalled "everyday".
- **Refs.** Same ref, same question, 2,000 seeds of each template; malformed refs give null and never throw. Shuffled choices
  put the right answer on each letter 23% to 26% of the time. Number choices stand in order of size, so the letter depends on the
  template: 17 / 31 / 32 / 20% over all 74 number templates of the math set, but the two seed skills alone lean to B and C.
- **Side by side.** Two throwaway writers (items, slips, tests) and a bank file: every shared test passed with no shared file
  touched. Deleted again.
- **Monsters.** All 719 looks from before this branch are the same now, in the web and the store edition.
- **Timer leak.** Added a store-edition test: with Test mode on and off, a timed and an untimed SAT set leave it as it was, and
  Home shows the notice once.

### Runs after the last edit

`V="node node_modules/vitest/vitest.mjs run"`, each with `--maxWorkers=1`, one after another on a very busy machine:

- `npm run typecheck`: clean.
- `$V src/content/sat src/content/modules/satrw src/content/reviews.test.ts src/content/courses`: 17 files, 160 tests, all pass.
- `$V src/components/monsters src/session/buildSet.test.ts src/session/quests.test.ts src/pages/review`: 13 files, 90 tests, all
  pass.
- `$V src/pages/{Home,Review,Module,Monsters,StoreMonsters}.test.tsx src/components/rewards/StoreEdition.test.tsx`: 6 files, 39
  tests, all pass.
- `$V src/pages/flows/{ProblemFrame,DesktopProblem}.test.tsx src/pages/{ProblemResume,SetPage}.test.tsx src/App.test.tsx`: 5
  files, 38 tests, all pass.
- Then one comment in `sameChoice.ts` changed. After it: `npm run typecheck` clean, and `$V src/content/sat/{checkItem,rich,typed}.test.ts
  src/content/sat/math src/content/sat/items/math`: 6 files, 100 tests, all pass.

Not done: the whole suite, and a look at the changed pages in a browser.

## Rhetorical synthesis and quantitative evidence, writer (2026-12-24)

Written: 18 fact cards (`rw.rs.cards.ts`, template `rw.rs.card`) and 13 scenarios (`rw.coe-data.scenarios.ts`, template
`rw.coe-data.claim`), with their tests, one new slip (`rw_half_goal`) and `review/rw.rs.frames.json` and
`review/rw.coe-data.frames.json`. With the two rows already in `bank/rw.coe-data.1.json` there are 15 data items, not 14:
the template serves practice level 2 as well, so it needs a scenario of its own there. Every record says "unread".

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/rw/rw.rs.test.ts src/content/sat/items/rw/rw.coe-data.test.ts --reporter=verbose --maxWorkers=2`:
  18 passed, 2 failed. The two are "every sentence in use has passed its review"; they stay red until readers pass the records.
- `... run src/content/sat/registry.test.ts src/components/monsters/satLooks.test.ts`: 16 passed.
- `... run src/content/sat/items/rw/bank`: 26 passed.
- `npm run typecheck`: exit 0.

## Sentence boundaries, forms and transitions, writer (2026-12-24)

Written: 89 boundary, 68 form and 72 transition sentences in `rw.boundaries.frames.ts`, `rw.form.frames.ts` and
`rw.trans.frames.ts`, one record each in `review/rw.*.frames.json`, 10 + 7 + 2 templates, and `language.test.ts` for the
checks of section 6 step 1. The three class lessons read the practice sentences of the same files (`frameProblem.ts`,
version 2: a saved problem of version 1 is replaced by a new one). `legacy.ts` is gone. Every record says "unread".

- `rw.trans.pick` stays practice only: `registry.test.ts` uses it as its example of a practice-only template.
- Variety in the lessons over the seeds: join 25 sentences, inside 20, agree 20, pronoun 10, pick 40 (it was 40 or more
  each, most of it the same sentence with other nouns).
- Facts come from the summaries of web searches; the pages were not opened. The records name the sources.

### Runs after the last edit

`V="node node_modules/vitest/vitest.mjs run"`, each with `--maxWorkers=2`, one after another:

- `$V src/content/sat/items/rw/{language,rw.boundaries,rw.form,rw.trans}.test.ts`: 29 passed, 3 failed. The three are "every
  sentence in use has passed its review"; they stay red until readers pass the records.
- `$V src/content/modules/satrw src/content/sat/registry.test.ts src/content/sat/skills.test.ts src/pages/flows/SatRwFlow.test.tsx
  src/study/starterDecks.test.ts src/components/monsters/satLooks.test.ts`: 6 files, 46 tests, all pass.
- `$V src/content/modules/generators.test.ts src/content/courses.test.ts src/content/reviews.test.ts src/components/monsters
  src/session/buildSet.test.ts src/pages/review`: 90 passed, 1 failed (`collection.test.ts`, while that file was being changed by
  someone else). Run again alone a few minutes later: 7 of 7 pass.
- `npm run typecheck`: clean.

A guesser who has seen every practice question and reads only the choices gets 0.43 on the test sentences of boundaries, 0.43
of forms and 0.43 of transitions (limit 0.45). Not done: the whole suite, and a look in a browser.

## Algebra, writer (2026-12-24)

Written: `alg.linear-functions` (5 templates), `alg.linear-eq-2v` (5), `alg.systems-linear` (6), `alg.linear-inequalities` (6), each
with its test and golden rows; `algebra.helpers.ts` (exact arithmetic, commas in TeX, the plane, the shaded half-plane) and
`algebra.testkit.ts` (tests only: the count of the right answer's place). No new slip. Repaired: `st.le1-meet` in
`alg.linear-eq-1v` (more wrong values, and the oven sentence that the question set has had since its check).

- The port was compared with the Python functions on 600 random parameter sets of each template (settings, refusals, answer, slip
  and value of every wrong choice): no difference. `st.lf-meaning` was compared on settings only, because its sentences were
  rewritten. `st.lf-twopoints` refuses an answer that is a fraction, which the reference redraws too.
- Right answer's place over 500 seeds: at most 43 percent for the 13 number templates of the four skills and for `st.le1-meet` (it was 80). `testPlaces` holds
  them at 45. The other four of `alg.linear-eq-1v` were above 45 and are repaired: see “Fixes after the check” below.
- Wording was changed in the port and in the golden rows together. **Running `golden/cut.mjs` again for these four skills
  brings the old wording back and the golden tests fail**: the question set in `specs/` still has the old wording.
- The planes have a gridline and a number at every 1, because `PlotSpec` has one `step` for both. The figure team should number
  every second line; check 17 numbers at 320 px.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/alg. src/content/sat/registry.test.ts --maxWorkers=2
  --reporter=default`: the five algebra files 109 of 109 pass; `registry.test.ts` 12 of 13, the failure is
  `geometry.testkit.ts` (another writer) importing `@/components/GeoFigure`.
- `npm run typecheck`: exit 2, three errors, none in an algebra file (`geometry.helpers.ts`, `psda.inference.items.ts`,
  `psda.two-var-data.items.ts`, all being written by others). It stops at the first project, so the node and server projects were
  not checked.

Not done: the whole suite, and a look at the plots in a browser (this folder only has the stand-in, which prints the description).

### Fixes after the check, Algebra and Advanced Math (2026-12-24)

All eleven findings of the checker were real and are fixed, each after a failing test (23 red, then green).

- **Two right answers.** The museum of `st.in-budget` now “charges one fee of $13 for a whole group”.
- **Given away.** `st.in-solve` uses all four symbols, and about one item in three has a positive x-coefficient, where the symbol
  stays (its wrong choice is `flip_on_positive`). Wrong values were added so that the right answer stands in every place, in
  percent smallest / second / third / largest over seeds 1 to 500:
  `st.le1-solve` 18 / 34 / 33 / 15, `st.le1-story` 24 / 30 / 32 / 14, `st.le1-expr` 14 / 21 / 31 / 33, `st.le1-always` 20 / 29 / 25 / 27,
  `st.in-budget` 24 / 32 / 33 / 11, `st.ne-disc` 17 / 28 / 26 / 28, `st.nf-min` 27 / 30 / 32 / 11. `testPlaces` now holds the whole of
  `alg.linear-eq-1v` at 45, and the tests hold the seven at 8 percent or more in each place (`st.nf-min` 6).
- **Values added, for the checker to work out too:**
  - `st.le1-solve`: −x; (d + ab)/(a − c); (d − ab) − (a − c) when a − c > 1.
  - `st.le1-expr`: u + n; mu − n; m(u + n); m(r + q) + n, with u the value of px and r the right side.
  - `st.le1-story`: T/R, (T + F)/R and T/(F + R) rounded down when they are not whole; (T − 2F)/R rounded down when positive.
    F = R is no longer drawn: “only the $24 repeats” said nothing when both amounts were $24.
  - `st.le1-always`: c, the x-coefficient on the right.
  - `st.in-budget`: (T − 2F)/R rounded down when positive.
  - `st.ne-disc`: b² when a > 1. `st.nf-min`: −(ag)² when a > 1.
- **Explanations.** `st.ee-factor`: when the choice with p and q exchanged has a partner that makes both ends right, it names the partner
  and the middle term that comes out. `st.sy-sum`: “Subtracting the equations and dividing leads to x − y …” with the item's divisor.
  `st.in-point`: the swapped point says which inequality is false, with its numbers.
- **Last step.** In `st.ne-disc`, `st.ne-tangent` and `st.nf-min` the calculator tip stands before the answer.
- **Wording.** No article before an amount in the print shop; the plumber is now a party room with a price for each guest, the plant a
  container that fills with sand, the cyclist a sailboat. `st.in-corner` prints 1,020 with its comma everywhere.
- Golden rows changed with it, wording and order of steps only: `le1-meet` 1, `in-point` 4, `sy-sum` 4, `ne-disc` and `ne-tangent` 8,
  `nf-min` 4. The warning about `golden/cut.mjs` now holds for `alg.linear-eq-1v` as well.

Beyond the 200 seeds of the tests, the fifteen changed templates were run on seeds 501 to 3500 through `checkSatItem`: no problem in a
question. The places above hold there within 4 points.

Seen and left: `st.le1-nosol` has its answer smallest 2 percent of the time and `st.nf-double` 4 percent (nobody reported them; no place is over 45). In `st.in-solve` three
of the four choices have the same symbol, so the odd one out is never right.

Runs after the last edit:

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/al src/content/sat/items/math/adv src/content/sat/registry.test.ts
  src/session/sat --maxWorkers=2 --reporter=default`: 14 files, 303 tests, all pass.
- `npm run typecheck`: exit 0.

Not done: the whole suite, and a look at the questions inside the app.

## Problem-Solving and Data Analysis, writer (2026-12-24)

Written: `psda.ratios-rates` (6 templates), `psda.one-var-data` (7), `psda.two-var-data` (7), `psda.probability` (4),
`psda.inference` (5) and `psda.claims` (4), each with its test and golden rows; `data.helpers.ts`, and `data.checks.ts` (tests
only). No new slip. `kit.ts`, `shared.slips.ts` and `psda.percentages` are as they were.
Later changes to these skills, to the percentages and to geometry are under “Data Analysis and Geometry, fixes after the check”.

New hard templates, not in the reference: **`st.tv-from-point`** (a prediction from one data point, its distance from the line and
the slope) and **`st.sm-least`** (the least plausible number that do NOT have the trait, from a sample count and its margin). Each
has a case worked by hand in its test, and is solved again from the printed question by another way.

### Wrong values added (the checker works these out too)

They keep the right answer out of a favourite place; all stand at the end of their pools. Places over 500 seeds: at most 41 percent.

- `ra-rate` p · H. `ra-units` the value itself. `ra-part` N − b. `ra-area` l + w in yards; 9 · L · W. `ra-density` a³ · d;
  2(ab + bc + ca) · d. `ra-map` a²k²D.
- `ov-missing` (sum of the four) − 4 · mean, when above 0. `ov-box` Q3 − median. `ov-freq` (sum of the four values) ÷ n.
- `tv-predict` m(u − 1) + b; 10m + b. `tv-residual` gap ÷ m. `tv-rate` k · rise.
- `pr-missing` b (the count that is given); b + p − (q − p). `pr-not` (a + b)/N.
- `sm-estimate` k + f; k% of N. `sm-count` N(p + 10m)/100, when at most 100%; N(100 − p + m)/100.

### Rules and designs that differ from the reference

- `tv-predict` refuses drinks sold with a slope that is not whole (half a drink). `tv-model` lets the exponential tables come up
  about as often as the linear ones; the reference gives nearly only linear ones.
- `cl-general`, `cl-experiment` and `cl-observe` have a new setting `d`, the design of the study, and `cl-design` has `v` and `w`,
  its wording. The four choices keep their texts and the design decides which is right, so three kinds of choice are each right in
  24 to 47 percent of the questions (all four, about a quarter each, in `cl-design`). Design 0 is the reference. Settings: 18 groups
  and 5 measures, 18 treatments, 18 patterns (they were 12, 3, 12, 12).

### Wording changed, in the port and in the golden rows (never a number)

- `ra-rate` “That multiplies the amount for one minute by 2, but the 2 counts hours.” `ra-units` “1 yard is 3 feet, so …” for “There
  are 3 of the small unit in the large one, so …”.
- `ov-dots` “3 dots up to 3, 5 up to 4”. `ov-freq` “… and 5 occurs 9 times”. `ov-hist` “Value 15 is at least 110 but …”.
- `tv-residual` “That adds the two values. “How much greater” asks for their difference.” `tv-model` “Check both: are the differences
  or the ratios equal, …”; “each value is 2 times the one before”.
- `pr-table`, `pr-cond`, `pr-not`: the last step starts with “Probability:”.
- `cl-experiment` “in the region who volunteered”, “for the first group. What is the strongest conclusion the study can support?”;
  choices “… caused …, on average, for all adults in the region”, “for adults like those in the study”, “but the study does not show
  a cause”, “for everyone in the study who used it”. `cl-observe` “, on average” in both cause choices. `cl-design` asks for the
  strongest conclusion, because with a random sample the narrower one is supported as well.

**Running `golden/cut.mjs` again for these six skills brings the old wording back and the golden tests fail**: the question set in
`specs/` still has it.

### Checks

- All 372 reference rows of the six skills (the cut files keep four a template), with a temporary test that is deleted again: 28 of
  31 templates agree. The three others: `tv-predict` refuses one row of drinks (the rule above); `ov-dots` has two wrong values that
  are both 3.5 when the mean is rounded, and `pr-table` 7/20 beside 2/5, and there the test tool compares with the wrong one of the two.
- `st.sm-least` over all 15,210 settings in Python with fractions: the answer is a positive whole number every time.
- Twenty questions of each template read as a student.

## Advanced Math, writer (2026-12-24)

Written: `adv.equivalent-expressions` (6 templates), `adv.nonlinear-equations` (8), `adv.nonlinear-functions` (9), each with its
test and golden rows; `advanced.helpers.ts` (factors, sums, the parabola plot) and `advanced.checks.ts` (tests only: solves a
question again from its printed text, counts the right answer's place). No new slip.

- The port was compared with the Python functions on 600 random parameter sets of each template: the settings, refusals,
  questions, answers and wrong values are the same. The only differences are the wording changes below.
- Wrong values added to the reference, for the checker to work out too:
  - `st.ne-factor`: r - s, the distance between the solutions (`st_other_question`).
  - `st.ne-disc`: b^2/(2a) (`st_quadratic_parts`).
  - `st.ne-radical`: the value under the root at the solution (`st_other_question`); the x that makes that value 0
    (`st_part_left_out`).
  - `st.nf-eval`: a(2p) - bp + c, squaring as doubling (`st_power_covers`); ap^2, the first term alone (`st_part_left_out`).
  - `st.nf-double`: A(b + 1)^k (`st_growth_factor`).
  - `st.nf-vertex-point`: (q - k)h^2 + k, not divided by w^2 (`st_stopped_early`).
  - `st.nf-min`: -2ag^2, only one factor halved (`st_quadratic_parts`).
- Right answer's place over 500 seeds: at most 41.2 percent in one place for the 11 number templates (`st.nf-eval`). The tests hold them at 45.
- The spec's "Calculator route" line is an extra step in `st.ne-disc`, `st.ne-tangent` and `st.nf-min`, right before the last one,
  also in the golden rows.
- Wording was changed in the port and in the golden rows together, never a number. **Running `golden/cut.mjs` again for these
  three skills brings the old wording back and the golden tests fail.** Changed: `ee-expand`, `ee-combine`, `ee-identity`,
  `ne-linquad`, `ne-radical`, `ne-abs`, `ne-literal`, `ne-tangent`, `nf-expmodel`, `nf-expmeaning`, `nf-double`, `nf-vertex-point`,
  `nf-parabola`, `nf-min`; in the port only, for cases with no golden row: `ee-factor`, `ee-root`, `ee-combine` with c = 1, "an 8%".
- The parabola plot has a gridline and a number at every 1 (17 on the x-axis): `PlotSpec` has one `step` for both.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/adv. src/content/sat/registry.test.ts
  src/components/monsters/satLooks.test.ts --maxWorkers=2 --reporter=default`: 5 files, 105 tests, all pass (89 of them in the
  three `adv.` files).
- `npm run typecheck`: exit 0.

Not done: the whole suite, and a look at the plot, the table and the formulas in a browser.

## Geometry and Trigonometry, writer (2026-12-24)

Four skills, 23 templates, ported from the tested Python: `geo.area-volume` (6), `geo.lines-angles-triangles` (6),
`geo.right-triangles-trig` (5) and `geo.circles` (6), each with its test and four golden rows a template (92 rows).

Beside them: `geometry.helpers.ts` (choices with π or √3 in order of size, a stricter draw, the figures), `geometry.testkit.ts`
(tests only), `geo.right-triangles-trig.slips.ts` (one new slip, `st_special_triangle`, species `spin`) and
`src/components/GeoFigure.sat.test.tsx`: it measures the drawn labels, and stands there because the registry test forbids item files
to import a component.

### Wrong values added (the checker works these out too)

- `av-path` 2w((L + 2w) + (W + 2w)). `av-rect` kw + w. `av-cylinder` 2r(r + h)π. `av-silo` (r²h + r³/3)π. `av-cube` s⁴.
  `av-similar` 3Vq/p; Vq⁴/p⁴; Vq³ when p > 1.
- `la-parallel`, with v = ax + b: v/a − b; v/a. `la-similar` DE(AD + DB); DE(AB/AD)², to one decimal place. `la-isosceles`
  180 − a/2; 180 − base/2; 2a when a < 90. `la-perimeter` P · DE; P(DE − AB); 3 · DE. `la-area` the whole triangle + ADE.
- `rt-side` the given leg; half of the hypotenuse. `rt-cofunction` (45 − b)/a; (90 + b + d)/(a + c). `rt-equilateral` s²/4 without √3;
  3s. `rt-similar`, with p the leg asked for in the small triangle, h its hypotenuse, q its other leg and m the scale: p + hm − h;
  hm − qm.
- `ci-complete` |k|; r/2. `ci-arc` C/2π to the nearest whole number; with θ/360 = top/bottom, C/bottom when top > 1 and bottom when
  top = 1. `ci-sector` (r² − v)π, where vπ is the answer.
- Nothing added: `la-exterior`, `rt-ratio`, `ci-tangent` (45 percent or less as they are), `ci-read`, `ci-radians` (text choices).

Over 5,000 seeds no place holds more than 42.3 percent (`la-exterior`, first); the test asks for 45 or less over 500.

### Sets that are no longer drawn (`build` still takes them, so the golden rows hold)

- `la-parallel` and `rt-cofunction`: only sets with two or more whole wrong values below x, or the first choice would mostly be right.
  In `rt-cofunction` d follows from the other four.
- `la-similar`: DE between 0.4 and 2 times AD, and AD to DB between 1 to 3 and 3 to 1 (286 of 775 sets), or the figure cannot be read.
- `av-similar`: no volume of 1, which read “1 cubic inches”.
- `rt-cofunction` falls back on a = 5, b = 30, c = 2, d = 18, x = 6: the spec's worked example breaks the rule above. A test now makes
  a question from the fallback of every template.

### Wording changed, in the port and in the golden rows (never a number)

- `av-similar` (3 rows): “√9 = 3” for “√(9) = 3” and “3³ = 27” for “(3)³ = 27”.
- `la-area` (2 rows): “3 is the scale for lengths.” for “3/1 is …”.
- `rt-cofunction` (4 rows): “The sine of an angle equals the cosine of its complement, so …” for “sin of an angle equals cos of its
  complement, so …”.
- `ci-radians`: the upside-down choice has a thin space, “36/(35 π)”, only in the port.

**Running `golden/cut.mjs` again for these skills brings the old wording back and the golden tests fail.**

### Open

- `av-cylinder` and `av-silo` have no figure: they wait for `ellipses` in `GeoFigureSpec`.
- `ci-sector` past 180° shades the sector but does not print the angle in the picture (`GeoFigure` marks the smaller side). The question
  and the description give it.

### Checks after the last edit of the source

- `npm run typecheck`: exit 0, no errors (third of three runs).
- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/geo. src/components/GeoFigure.sat.test.tsx
  src/content/sat/registry.test.ts src/components/monsters/satLooks.test.ts --maxWorkers=2`: 7 files, 186 tests, all passed.
- Six figures of each of the nine templates that have one, 54 in all, looked at in a picture from headless Edge. That moved the side
  length of `rt-equilateral` off its tick mark and set the limit of 2 in `la-similar`.
- Twenty questions of each template read as a student.

Not done: the whole suite, and a look at the questions and figures inside the app.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/psda. src/content/sat/registry.test.ts --reporter=verbose
  --maxWorkers=2`: 8 files, 177 tests, all pass.
- `npm run typecheck`: exit 0, no errors (only the claims golden file and these notes were edited after it).

Not done: the whole suite, and a look at the plots, charts and tables in a browser. A person should still read the questions of
`psda.claims` and `psda.inference`: they turn on wording.

## Data Analysis and Geometry, fixes after the check (2026-12-24)

All thirteen findings of the checker were real and are fixed in the item files; each has a test that failed first (55 failures before
the fixes). `kit.ts`, `Explain.tsx` and the shared slips are untouched.

- **Every question of the eleven skills goes through `finish`** (`data.helpers.ts`), the last line of each item file: thousands commas
  from 1,000 up in the question, the choices, the whys and the steps, and a typed answer in the form the solution ends with (47.6, not
  238/5; 2/5 stays 2/5; 101/200 is too long for the box, so it is 0.505). `testWritten` in `data.checks.ts` holds both. A new item file
  of these skills needs `.map(finish)` too.
- **`drawnAs`** (`data.helpers.ts`): `build` takes every golden set, the draw is stricter. It limits margins of error to the one the sample
  size gives (`sm-interval`, `sm-size`), values that start at 0 or 1 for pets, goals and siblings (`ov-dots`, `ov-freq`), fish of 10 to
  60 centimeters (`ov-hist`), answers the box can take exactly (`pr-table`, `ra-density`) and unit rates (below).
- **Percentages**, wrong values added. `pc-part` N/n; n. `pc-reverse` P(200 − p)/100; P/(1 − p/100)². `pc-change` p/100 when p < 100;
  100A/B. `pc-twice` 100 − q; (100 + p)(100 + q)/100. Over 3,000 seeds no place holds more than 38.7 percent (`pc-change`, second or
  third); in all number-choice templates of the eleven skills the most is 41.3 (`la-exterior`, first).
- **`because`** is set wherever the last step did not explain the right choice alone: the four `cl-` templates, `tv-model`, `tv-equation`,
  `ov-outlier`, `sm-size`.
- **`ov-hist`**: the median is also in the middle bar and in the tallest one. Of 500 questions: middle bar 199, tallest 163, the bar beside
  the tallest on the side of the middle 201. `KEPT` holds the shares. All four other bars are wrong choices, three are shown.
- **`ov-outlier`** has a setting `d`: an end value moves outward, or past the middle (both change), or both ends move by as much (neither
  changes): 197, 174 and 129 of 500.
- **`tv-slope`**: the swapped sentence has its unit, and there is a fourth wrong one (“the actual value goes up by exactly …”).
- **`ra-units`**: new wrong values (÷ 6 or ÷ 360, ÷ 100); at most two values more than 50 times off are kept, so one near value is
  always there. The amount multiplied by the time is never drawn.
- Wording, in the port and in the golden rows: `ov-sd`, two whys of `ov-hist`, `tv-slope`, `cl-observe` (“those who slept longer tended
  to …”). `la-parallel` says “add 8 to both sides” for a negative constant.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/math/psda. src/content/sat/items/math/geo.
  src/content/sat/registry.test.ts src/components/GeoFigure.sat.test.tsx --maxWorkers=2`: 13 files, 467 tests, all passed.
- `npm run typecheck`: exit 0, no errors.
- Before the last edit (more sample sizes in `sm-size`), a throwaway test with 3,000 seeds of every template and format, deleted again:
  the places above.

Not done: the whole suite, and a look at the questions inside the app. The new texts of `ov-outlier` and the reasons in `psda.claims`
have been read by their writer only.

## Reading and Writing, editor (2026-12-24)

Every item on the failed list (blind read, fact check, choices only) was rewritten in place; none was dropped, no new id was made, and
every one is now version 2, so its review has to be done again.

- Bank files: 66 rows. wic 0009, 0010, 0012, 0013, 0016-0018, 0021, 0022, 0024, 0025; tsp 0001, 0002, 0004-0013; ctc 0001-0011;
  cid 0001-0007, 0010-0016; coe-text 0003-0006, 0008, 0011, 0013-0015; inf 0001, 0003-0005, 0008, 0009, 0012, 0014; coeq 0002.
  Mostly new choices of one shape and length, so that the right one no longer stands out. New passages or sentences: wic 0021, tsp 0010
  and 0011, ctc 0002 and 0003 (Text 1), cid 0013 and 0014, inf 0004.
- Table and graph studies: coeq 0003-0007 and 0009-0015. Where it could be done, the swapped twin of the right choice now has company:
  a true reading about something else and its own swapped twin.
- Sentences: bnd-flood-plate, new-trams, hidden-letter, mendel, savage, italic-type, planting-rule; frm-hall-niches, finger-feathers,
  kelp, heron, craft-center, sea-clock; trn-indigo-vat, shaded-lamps, cork-walls.
- Notes cards: rw-rs-0001, 0011, 0017.
- The review records of these frames, studies and cards have `v: 2`, new facts where the words changed, and still `unread`.

Facts for the new wording (Aldus without commentaries, the Savage studio, the garden rule, Harrison's third clock) were read in search
summaries only; the pages were not opened. Eight-word phrases of tsp-0010, bnd-savage and bnd-italic-type were searched and not found.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/rw src/content/modules/satrw src/content/sat/registry.test.ts
  --maxWorkers=2`: 9 files, 103 tests, 98 pass, 5 fail. The five are "every sentence in use has passed its review" in boundaries, form,
  trans, rs and coe-data: red until readers pass the records. The bank lint and the choices-only guesser test pass (transitions 0.43,
  limit 0.45, and it moves with small changes to the word sets).
- `npm run typecheck`: exit 0.

Not done: the whole suite, a second blind read, a fact check of the changed items, and a look in the browser.

## Sitting B: practice, end to end (2026-12-24)

**The release gate is open in this tree.** It is one check (`content/sat/gate.ts`): every math skill has an item file. The writers'
last math file arrived during this sitting, so the new practice shows in any build made from here. It counts files, not reviews: the
math items have to be reviewed before a release. Until 19 of 19 are there it shows nothing new.

What is here, under `src/`:

- `content/sat/gate.ts`: `satOpen()`, and `mistakeIsLive()` for the Monsters page. The reading monsters wait until every reading
  skill has something to practise. Six of the eleven have only rows nobody has passed (wic, tsp, ctc, cid, coe-text, inf), so they
  are hidden now and come by themselves. For that `bankShip.ts` answers `<bank file>.json?passed` with a number.
  `VITE_SAT_PREVIEW=1` on the dev server opens the gate and loads drafts; it is `false` in a build.
- `session/sat/`: `plan`, `stats`, `assemble` (which questions, and where the right answers stand), `run` (the open run, its clock,
  two windows, the finishing steps), `migrate`.
- `store/satResults.ts` and the slice `satResults` (`pct.satResults`), with `recordSatAnswers` and `addSatResult`.
- `pages/sat/`: `SatHub` (on Home), `SatRun`, `SatSkill`, `SatResult`. `components/sat/`: what they are made of.
- Grapher: a row of plain numbers shows its value ("= 42").
- Edits in shared files: Home, Welcome, Review, Progress, Settings, App, main, courses, quests, rewards, juice, collection, navItems,
  appChrome, scratchStorage (80 pads), backup, compaction, `buildReview` (its two pickers moved to `plan.ts`).

### Decisions

- With the gate closed the old sets, their Home section and the reading tab are as they were. When it opens, the hub replaces them,
  `/review/sat*` leads to `/sat`, and `migrateSat()` turns old sets into "Earlier practice set" lines. The Test mode repair runs
  either way. The tests of the old sets are pinned to the closed gate.
- Right answers: the place of each is drawn by itself, whatever came before, and seeds are tried until the answer stands there. (A plan
  with every place equally often could be counted out, since practice shows the right letter after each question.) If a template
  cannot reach the place, another question of the same level goes first, else that place is owed and comes up later. Four in a row
  is refused; only a skill with no other question left could break that.
- The practice clock stands while she reads an explanation. The calculator button opens `/graph`, so that time counts as time away.
- The formulas are drawn with small SVGs of their own, the flat ones too (the spec says `GeoFigure`).
- An answer in the log is saved as checked in the run first. Finishing writes the result, the events, the set's end and only then
  removes the run; each step can be repeated.

### For whoever merges this with the app-safety branch (C:/work/geo9)

1. `store/storage.ts`: add `satResults: true` to `IS_LIST`. **Without it the slice counts as unreadable.** Keep `STORAGE_KEYS.satResults`.
2. `joinTabs`: `satResults: mergeSatResults(stored, mine)`; after a reset or a replace in the other tab take that tab's list.
   `addSatResult` already merges with the stored list itself, so two windows keep both results (tested). **Events do not merge on this
   branch**: with two windows open since before the work, the later one still writes its log over the other's, and that XP is gone.
   Only the app-safety branch cures that, for homework too, so **do not release this branch without that merge**.
3. `store/index.ts`: `satResults` in `normalizeSlices` (`normalizeSatResults`), `partialize`, `resetProgress`, both import modes
   (`satResultsAfter` in backup.ts), and a word for it in `UNREADABLE` ("your SAT results").
4. `recordSatAnswers`: write its events with `logged(s, ...evs)` instead of `[...s.events, ...evs]`.
5. `compaction.ts`: keep `&& e.moduleId !== 'sat'` in `inMasteryWindow`.
6. `main.tsx`: `migrateSat()` stays before `bootStore()`.
7. The lazy pages (`SatRun`, `SatSkill`, `SatResult`, and `SatHub` in Home) go through `lazyRetry`, and `loadSatItems()` through its
   import retry.
8. The open run is no slice: `pct.sat.run`, written by `session/sat/run.ts` with its own two-window check. No schema bump.

`store/satResults.test.ts` reads the slice back from storage: it fails when step 1 is forgotten.

### Left

- For C: tests (blueprints, `canRun`, second module, limits, grid, break), calculator panel, Progress section, `'english'` for the
  clause species in the store. `isRun` accepts practice runs only.
- To delete once released: `satReviews`, the SAT counts, the weighted branch of `buildReviewSet`, the domain summary, the SAT timer,
  `SatPrepSection`, `SatPracticeSetCard`, `SatDomainCard`, and their pinned tests.
- Nobody has looked at these screens in a browser yet: 375 x 667, 768 x 1024, 1440 x 900, large text, keyboard only.

### Runs after the last edit

`V="node node_modules/vitest/vitest.mjs run"`, each with `--maxWorkers=2 --reporter=default`, one at a time, gate open:

- `npm run typecheck`: clean (fourth and last allowed run). **After it** `assemble.ts` (`seedModule`, `find`), `assemble.test.ts` and
  one line of `SatRwFlow.test.tsx` changed; those are not typechecked.
- `$V src/session src/pages/sat src/store src/grapher src/content/courses.test.ts
  src/content/sat/{gate,bankJson,registry,skills}.test.ts`: 40 files, 782 tests, all pass.
- `$V src/components/{monsters,path,rewards,scratch,quests,juice} src/content/reviews.test.ts src/App.test.tsx
  src/pages/{Home,HomeToday,Progress,Review,Welcome,Monsters,StoreMonsters,MenuLayout,Grapher,AskAnything,SetPage,Module,ProblemResume}.test.tsx
  src/pages/review src/pages/flows/{DesktopProblem,ProblemFrame,SatRwFlow}.test.tsx`: 45 files, 325 tests, one failure:
  `SatRwFlow.test.tsx` looked for the old reading tab. It is pinned to the closed gate now.
- `$V src/session/sat src/pages/sat src/pages/flows/SatRwFlow.test.tsx` (after that): 8 files, 89 tests, all pass.
- Right answers, questions with choices: made-up templates with 81% at A, 1,000 runs: 1760 / 1751 / 1726 / 1763. Quick 10 math,
  1,000 runs: 1894 / 1912 / 1935 / 1891. Both sections, 200 runs: 448 / 470 / 470 / 460. Linear equations alone, 200 runs:
  266 / 385 / 387 / 362 (four of its six templates can never put the right answer at A). Never more than three in a row.
- `gate.ts` built alone with the app's config: only a number per bank file; nothing of reading with `VITE_EDITION=store`.

Failing earlier in the writers' own files, not touched: `every sentence in use has passed its review` (boundaries, form, trans, rs,
coe-data) and the transitions guesser in `items/rw/language.test.ts`. Not run again since. Not done: the whole suite, a full build.

### Fixes after the check of sitting B (2026-12-24)

Every finding was real. Each has a test that failed before the fix, except the text-size one, which was measured.

- **Ending a run from the dialog** reads the saved run again in every case, and keeps the result if anything was checked.
- **A finished run whose result does not fit on the device** stays under `pct.sat.run`. The next Start tries to save it again
  (`settleRun`), and if it still does not fit asks: "Your last set is not saved yet" (`resultWaiting`). If the run itself could not
  be saved as finished either, it is held in memory and tried again.
- **Two windows**: see point 2 above. "End it" in a window that missed the other's changes shows "open in another window".
- **Old answers**: a slot has `checkedAt`. At the end, answers checked more than 60 days ago are not handed to the log again. A mark
  "logged" would be wrong when storage was full: the run is saved then, the log is not.
- **Day streak**: answers from an earlier day never move it back. A last day in the future (a clock that ran ahead) still resets.
- **`set_done`** (a play in the running game, set quests) needs three counted questions and a third of them right. Questions updated under
  her are left out of the count.
- **Letters**: see Decisions. The guesser who picks the least used letter now gets 0.25 to 0.27 overall and 0.21 to 0.29 on the last
  question, over all 28 skills with practice questions (250 runs each, before the Quick 10 change below; the kept test ran after it).
- **Skill page**: it builds the run to count it, and hands its seed to Start. A source with nothing new left is not tried again, so
  building a `rw.coe-data` run went from about 900 ms to 20 ms.
- **Quick 10 in reading** had nine questions in about half the runs with today's reviewed items, because one skill ran dry. Another
  skill fills in now. (Found on the way.)
- **Check, then Next**: Next ignores the first 400 ms, and Enter held down on the button. The end of a run happens once, so one ad.
- **200% text at 375 px**: rows wrap, and circles, gaps, bar and bottom buttons are in px. Measured in headless Edge on the real
  pages (389 snapshots, every skill, drafts too): no page wider than the screen and no choice scrolls sideways, bar 100 px (two rows, was 264),
  bottom row 85 (was 129). Looks the same at 100%.

Runs after the last edit of code:

- `npm run typecheck`: clean (one run).
- `node node_modules/vitest/vitest.mjs run src/session/sat src/pages/sat src/store src/session/quests.test.ts
  src/content/sat/gate.test.ts src/pages/flows/SatRwFlow.test.tsx src/pages/{Home,Progress,Dash}.test.tsx --maxWorkers=2
  --reporter=default`: 27 files, 314 tests, all pass.
- Not done: the whole suite, a build, a real phone.

## Reading and Writing, review records (2026-12-24)

Two batches and a third round (5 words in context, 5 notes cards, 14 transitions, 3 studies rewritten). Every item has its record.

| | Passed | Waiting | Retired | Written |
|---|---|---|---|---|
| Rows of the bank, batch 1 | 101 | 0 | 1 | 102 |
| Rows of the bank, batch 2 | 110 | 1 | 1 | 112 |
| Rows of the bank, round 3 | 5 | 0 | 0 | 5 |
| Sentences, studies and cards, batch 1 | 260 | 0 | 0 | 260 |
| Studies and cards, batch 2 | 17 | 0 | 0 | 17 |
| Cards and transitions, round 3 | 19 | 0 | 0 | 19 |
| **All** | **512** | **1** | **2** | **515** |

`passed` means: a clean reader, who had not seen the key, found the right answer in the version that stands there now and could defend no
other choice (two such readers for a hard item), and the facts are confirmed. A script compared the readers' printouts with the files, word
for word, and their letters with the key: all letters equal it. Reads of older versions were not counted. In batch 2 the second reader of
words in context saved nine answers to disk only after the key was shown. Seven of those rows had too few other readers; round 3 read them
again, and its reading stands in the record in place of the late one. (`rw-wic-0048`, medium, had a clean first reader; for 0041 see below.)

### Waiting

- `rw-wic-0041` (hard, practice): its present version has one clean reader, from round 3. The reading of batch 2 is one of the late ones and does
  not count. One more blind reader settles it (`waitsFor` in the record). The app does not show it.
- `RS_CARDS_WAITING` and `SCENARIOS_WAITING` are empty and stay for later entries: the generators draw every card and study of their lists
  without looking at the record, so a new or rewritten one goes there until it has passed; a test then asks for it to be moved up, and the
  counts in that test rise by one. Transitions have no such list: a new passage stands in `TRANSITION_FRAMES`, and is drawn, from the start.

### Retired

- `rw-inf-0005` (batch 1, medium, test pool): two readers could defend "she still missed her work at the bakery".
- `rw-cid-0033` (batch 2, hard, practice): the last sentence of the text compares the family with itself ("nobody in that house was ever
  better informed than we were"), and a reason leans on it. Repairing it changes the text.
- `rw-cid-0020` (batch 2, Agloe) was never released: the editor removed it, because the facts are disputed, and wrote `rw-cid-0036` in its
  place. The id must not be used again.

### Facts, copied phrases, corrections

- **Facts of batch 2.** A fact checker and the second readers went through them, mostly in search summaries. The settler looked up the open
  points: ant silk, the nutcracker's 20 centimeters, dried tablets in the rain, ants on stilts, fence telephones, Matzeliger, the size of
  books in Moon type; the page on Atkins's captions was opened. The records say what was opened. No source was found that tested smell in
  the nutcracker study; the text only draws the conclusion.
- **`rw-cid-0023`** (Florence Price): that singers went on performing her songs after 1953 is now backed by a page of the Los Angeles Public
  Library (lapl.org/node/47989), opened twice, and two more. "That no audience had yet heard" is true of the symphony only: the second
  violin concerto was played in 1964, so a later edit must not stretch those words.
- **Facts of round 3**: sloths, and the bridges of grass and of roots, were confirmed by the blind reader beside the author's sources. Sources
  differ on how long a root bridge takes (15 to 30 years); the card says "may take 15 years or more". Swallows do keep even gaps on a wire.
- **Facts of batch 1**: each record says how they were checked. `rw-cid-0003` says that canal water keeps the soil moist: two sources say
  so, and a study of 2004 (Crossley) thinks that it mattered less in practice.
- **Copied phrases** were searched for in samples only. Round 3 took 60 texts of both batches, spread over all kinds of the bank and the cards,
  one search each: no match. The search tool does not enforce quotation marks, so this says that no copy turned up, not that there is none.
  Before that, two phrases each from eight items of batch 1 and one each from seven of batch 2: no match. On 2026-12-25 the 24 new entries of
  round 3 and its three rewritten studies (coeq 0020, 0022, 0023), one phrase each: no match. **Not searched**: the other studies in
  `rw.coe-data.scenarios.ts` and the sentence frames.
- **Corrected after the last read, without a new version** (explanations only; the record says `corrected`). Batch 1: cid 0006, cid 0010,
  inf 0001, ctc 0007, coet 0010, `bird-feather-color`, `frm-galileo`, `ghazal-pantoum`, `river-town-directories`. Batch 2: one reason each in
  wic 0038, tsp 0020, cid 0022, rs 0021, rs 0023, rs 0027; one solution line in cid 0032. Round 3: one solution line in `two-choirs`, one
  reason in `grass-bridge-root-bridges`.

### For a later rewrite: guessers see through these

They passed on their readers; `choicesOnly` in the record. Guessers see the question and the choices and no text; chance is about 21 to 25
percent, and the protocol wants at most 45. They are well-read adults, so knowledge from outside helps them more than it helps a student.

- **Batch 2, first guessers**: words in context 12 of 24, structure 18 of 18, cross-text 11 of 15, central ideas 15 of 18, inferences 12 of
  19, textual evidence 16 of 18, numbers 14 of 16. The items found surely were rewritten.
- **Batch 2, last guesser** (the rewritten and the hard ones): 57 of 67 without the notes cards. Words in context 6 of 9, structure 9 of 9,
  cross-text 9 of 10, central ideas 12 of 12, inferences 4 of 8, textual evidence 9 of 9, numbers 8 of 10. The rewriting did not cure it:
  only words in context and inferences come near the limit.
- **Round 3**: words in context 3 of 5, the three rewritten studies (coeq 0020, 0022, 0023) 2 of 6 draws, none of them sure. Too few for a rate.
- **Passed and still found surely**, 16 rows: tsp 0018, 0019, 0027; ctc 0018, 0020-0022; cid 0025, 0026, 0029, 0030, 0036; inf 0032;
  coet 0021, 0030, 0031. From batch 1: `rw-cid-0006`.
  Of the hard ones that passed in round 3, 13 more: tsp 0021, 0032, 0034; ctc 0025, 0027; cid 0022, 0023, 0034, 0035; coet 0026-0028, 0033.
- **Why**: only one choice has a point, or only one answers the claim that the question quotes; shared details of the choices show what is
  tested; the subject is well known. What beats a guesser: a question that turns the known result around (inf 0018, 0033), a claim that runs
  against expectation, and choices that all compare both things. In the three rewritten studies the stretch from the first point to the last is
  always there and never right: let it be right in a later one.
- **Unchanged easy and medium structure items** (tsp 0017, 0023-0026, 0028-0031) were guessed too, though unsurely.
- **Notes cards** (rs, 15 of 15 in round 3): the goal is in the question. `sat-rw.md` section 6 leaves this skill out of the count.
- **Transitions.** Someone who knows how often each relation is right when it is offered gets 0.28, 0.28, 0.31 and 0.28 of the test pool (100
  draws a passage, first seeds 0, 5000, 10000, 20000; the test allows 0.42). The wrong families are drawn by weight for that
  (`WEIGHT` in `rw.trans.frames.ts`; fit it again when the list changes). **Not cured**: someone who remembers which relation was right for each exact
  set of four gets about 0.75 (the author's calculation), because each relation has its own fixed list of wrong families. Wider lists beside the old
  passages would help, and need a reader. "Additionally", "Thus", "Accordingly", "Instead" and "Still" are offered only when they are right.

### Small remarks left alone, because they touch words that were read

- `rw-coeq-0001`: two choices say "and 30 without it" of plants watered every third day; "and 30 with less" would be exact.
- `rw-coet-0004`: the passage says "The writer of this essay claims", as if someone else described the essay. `rw-coet-0015` and
  `rw-coet-0025` (both practice) share eight words of that frame.
- `frm-galileo`: "That same March" follows a winter, with no March named. `frm-storm-barns`: "the roofs off two farms" is loose.
- `rw-ctc-0014`: the feeder "had hung every winter", and the birds are seen at it "all through the fall".
- `rw-inf-0034`: "does not hold the ages of the brides and grooms who had been pupils" is empty-true for a strict logician; "leaves out the
  ages of many of the brides and grooms" would close the gap.
- `trn-platform-swallows`: "Students who counted them saw it every day" is loose; "who watched them saw the same thing" would be cleaner.
- `blue-and-green-airplanes`: the right sentence of the first goal leaves out the "on average" of the notes. `museum-ticket-price`: "the
  treasurer says that he celebrated too early" can for a moment be read as the treasurer speaking of himself.
- "Autumn" for "fall" stands in a few older texts, `trn-beech-leaves` among them.
- Near neighbors: crickets fall silent (coet 0031, test) and frogs (inf 0025, practice); recipe books (coet 0023 and cid 0035, practice);
  benches (coet 0020 and inf 0031, practice); slow music (coet 0024 and tsp 0029, practice).

### What the pools carry (passed, easy / medium / hard)

| Skill | Test | Plan for 4 tests | Practice | Plan |
|---|---|---|---|---|
| Words in context | 13 / 14 / 10 | 14 / 16 / 14 | 6 / 8 / 4 | 4 / 5 / 3 |
| Text structure and purpose | 5 / 6 / 6 | 6 / 7 / 7 | 6 / 7 / 4 | 4 / 5 / 3 |
| Cross-text connections | 3 / 3 / 3 | 3 / 4 / 4 | 6 / 7 / 4 | 4 / 5 / 3 |
| Central ideas and details | 5 / 6 / 6 | 6 / 7 / 7 | 6 / 7 / 3 | 4 / 5 / 3 |
| Evidence, textual | 5 / 6 / 6 | 6 / 7 / 7 | 6 / 7 / 4 | 4 / 5 / 3 |
| Evidence, quantitative | 4 / 4 / 4 | 5 / 6 / 5 | 4 / 5 / **2** | 4 / 5 / 3 |
| Inferences | 5 / 5 / 5 | 5 / 6 / 5 | 6 / 7 / 4 | 4 / 5 / 3 |
| Rhetorical synthesis | 8 / 9 / 5 | 8 / 9 / 8 | 4 / **4** / **2** | 4 / 5 / 3 |
| **Bank and cards** | **146** | 172 | **123** | 96 |
| Boundaries (sentences) | 11 / 19 / 12 | | 13 / 26 / 8 | |
| Form, structure and sense | 7 / 15 / 11 | | 10 / 19 / 6 | |
| Transitions | 13 / 19 / 7 | | 19 / 24 / 4 | |

The test pool carries **four full tests** without a repeated question. The app's own `drawModule` drew reading tests in a row, forty times, with
easier and harder second modules mixed (`sat_capacity.mjs`): four each time and never a fifth. The first three have every question at its
planned level. So has the fourth in 20 of the 40 runs; in the others 3, 4 or 9 of its questions come from another level of the same skill.

**Saved questions.** Cards, studies and transitions are drawn by their own key (`pickByKey`), so a longer list changes only the draws that a new
entry wins. For that the transition templates got a new version (`pick` 3, `link` 2): a transition saved before it no longer opens
(`slotItem` gives null, as for any changed question), and nor do the rewritten studies. The class lesson `rt.pick` still goes
through the practice list by position, and that list grew from 40 to 47 in the middle: until `SATRW_GEN_VERSION` is raised (and the catalog
written again), a saved problem of it can open as another question.

### Runs after the last edit

- `node node_modules/vitest/vitest.mjs run src/content/sat/items/rw src/content/modules/satrw src/content/sat/registry.test.ts
  src/content/sat/bankJson.test.ts src/content/sat/gate.test.ts --maxWorkers=1 --testTimeout=240000`: 11 files, 141 tests, all pass.
- `... run src/session/sat --maxWorkers=1 --testTimeout=240000`: 7 files, 138 tests, all pass.
- `npm run typecheck`: exit 0.

Not done: a second reader for `rw-wic-0041`, a reading of the whole bank for tone, a person's reading (a tenth of each batch and the hard items
of the first), the search for copied phrases in most items, the whole suite.

## Sitting C, the engine of the tests (2026-12-24)

No screen yet. New in `src/session/sat/`: `deal.ts` (which skill gives which levels), `drawTest.ts` (`canRun`, drawing a module),
`testRun.ts` (start, hand in, break, extra time), `clock.ts` (the clock apart from any screen). `plan.ts` has the blueprints.

### For the screens

Load the questions first (`fetchSatItems`). Everything below is pure: save what comes back (`saveNewRun`, then `useRun`'s `update`).

| Screen | Use |
|---|---|
| Hub, start dialog | `canRun('full' \| 'section', section, results)`: `exists` (false: show nothing, the store app has no reading), `ok`, `reason` (why not, in words), `questions`, `limitSecs`, `seen`, `seenText` ("You have met 14 of these 98 questions before ..."). The first call counts the pool, about half a second on a computer under load: call it after the first paint. |
| Start | `startTest(kind, section, results, { seed, now })`, null when it cannot; then `saveNewRun`. Ask first when a run is open, as `useStartRun` does (`checkedCount` counts the answers of a test). |
| Which screen | `testPhase(run, now)`: `question`, `time-up`, `between`, `break`, `break-over`, `finished`. |
| Question | `setAnswer`, `toggleStruck`, `toggleMarked`, `goTo(run, i)`, `nextQuestion` (null after the last of the module), `runPosition` ("9 of 22"), `timeLeft` (seconds), `WARN_SECS` in `plan.ts`. In extra time `timeLeft` is 0 and `module.overtime` is set. |
| Grid, "Hand it in?" | `moduleOverview(run)`: every question (answered, marked, current, unreadable) and `blank`, `marked`, `unreadable` (typed, but no number: counts as wrong). |
| Hand in | `handIn(run, results, Date.now())`. After the last module the run has `finishedAt`: save it, stop the clock (`close`), then `finishRun`. |
| Time up | `handIn`, or `takeExtraTime(run)`. |
| Between two modules | The one handed in is `run.modules[run.at.module - 1]`, the next `run.modules[run.at.module]`. `startNextModule(run, Date.now())`. **Do not show `route`** before the result. |
| Break | `breakLeft(run, now)`, `mendBreak(run, now)` once a second (save when another run comes back), `startNextModule`. |
| End it early | `finishRun(run)`: null when there is no answer and no module handed in (`leavesResult` says so before). |
| Result | Per module: `route`, `right` of `asked` (in time), `rightLate` (only with extra time), `blank` (at the time), `filled` (questions of another level than planned), `partial` (ended in it: leave it out of the headline). Fewer modules than planned: ended early. Per row: `ok` in time, `okLate` and `t` (answer in time) only with extra time, `a` the last answer. |

- **Clock.** Use `clock.ts` in place of the time sums in `useRun`: `startClock` after `wakeRun`, `tick` every second **and before every
  change and save** (else an answer tapped just after the limit still counts), `hide` and `show` with the page. It works for practice as well.
- No ad: `setEndBreak` stays with practice.
- `markChecked` and `logChecked` do nothing on a test.

### Rules, and where they differ from the spec

- **Pool.** A generated reading question counts as many as it has passages in the test pool (found by drawing, checked against the
  files). New questions first, then the next level of the same skill, then met ones, the oldest first. Another skill never stands in (the spec
  allowed two). `canRun` refuses only when a skill has fewer passages than a whole section asks.
- **"Seen"** is exact before the start, whichever second modules she gets. The rows of single questions are kept for 60 results only, which
  daily practice fills in weeks, and then the app would have called an old test new. So a result keeps the passages in `met` when its rows go,
  and also the ones she looked at and left in a test she ended. A reading test ended without one answer leaves a line without
  modules that holds only those passages; no list shows it (`isShown`).
- **The device's clock** has no say in a module: `performance.now()` counts. It has one in the break and in "time away". Set back during the break,
  the break starts over; set forward, it is over and the jump shows as time away.
- **Extra time.** The count and the second module use the answers in time. Skills, the missed list and the log use the last answer, or going on would
  cost her: a blank she then gets right would have counted as a wrong answer.
- Blanks are not logged as problems. A test's answers are logged once, at its end, also when it was open for more than 60 days.
- If a new version takes questions away in the middle of a test and the next module cannot be drawn, the test ends with what she handed in.

### Edits in practice files

- `assemble.ts`: `seeder` and `seedModule` exported; `Draft` has `test`, `family`, `group` (never set in practice); header comment.
- `run.ts`: `isRun` takes tests; `newRun` sets the mode by kind; `setAnswer`, `toggleStruck`, `toggleMarked`, `addWork`, `addAway` stand still
  when a test's module is shut; `resultOf`, `endedEarly`, `checkedCount`, `runPosition`, `finishRun` have a test branch.
- `stats.ts`: `metQuestions`; `seenBankItems` reads it; a row with `okLate` counts by it. `store/satResults.ts`: `met`, `filled`, `metKey`.
- `useRun.ts` and the pages: not touched.

## Sitting C, the calculator beside the question (2026-12-24)

- `components/grapher/GrapherView.tsx` (`height`, `stacked`, `tools?`) is everything the Graph page had below its header; the page keeps the
  header, its height and "Back to the problem". `ModeSwitch.tsx` is RADIAN / DEGREE. `GraphSheet.tsx`: in the panel the grapher's own sheets go on
  the body, because the panel has a layer of its own.
- `components/sat/CalculatorPanel.tsx`: `number`, `clock` (any element; shown on a phone only, where the panel covers the page's clock),
  `onClose`, `under?` (what stands in its place on a wide window, "Table": gives a tab back to it; without it a Close button).

**For the run's screens** (`SatRun` still opens `/graph`; nothing uses the panel yet):

- Mount it while open: `{calc && <CalculatorPanel … onClose={() => setCalc(false)} />}`. On a phone it covers the screen, wherever it stands.
  From 840 px put it in the left column, in place of the stimulus; with no stimulus make two columns. It takes its height by itself: down to
  `[data-sat-actions]`, or to that row on the keypad. Do not wrap it in a scrolling pane.
- Import it plainly: it fetches the grapher itself with `importWithRetry`, and a failure stays in the panel, not a `PageScreen`. Call
  `loadCalculator()` when a math run opens, so that it also opens without a connection (catch the rejection).
- Keys typed in it, and on a phone every key while it is open, do not reach the run's `keydown` listener.

Decisions: on a phone the angle mode stands beside "+ Add a row" (the head has no room). In the panel a value ("= 42") scrolls into view over the
keypad; on the Graph page it can still lie under it, as before. The line about test day shows on the first opening (`pct.sat.calcHint`, this device only).

Monsters: `'english'` is a `MonsterSubject`, the Clause Splicer has it, and the store edition does not show it. No look changed.

Runs after the last edit of code (`V="node node_modules/vitest/vitest.mjs run"`, `--maxWorkers=2`):

- `npm run typecheck`: exit 0.
- `$V src/components/sat/CalculatorPanel src/components/grapher src/grapher src/components/monsters
  src/components/{MathKeypad,BottomSheet,TabBar}.test.tsx src/pages/{Grapher,Monsters,StoreMonsters,Dash}.test.tsx src/pages/flows/GraphIt.test.tsx
  src/content/sat/gate.test.ts`: 28 files, 327 tests pass; `grapher/graphIt.test.ts` did not start (another run had Vitest's cache file open).
- `$V src/grapher/graphIt.test.ts src/problem/parts.test.tsx src/components/rewards/StoreEdition.test.tsx src/pages/sat/Sat.test.tsx`: 4 files, 321 tests, all pass.
- `GrapherPage.saved.test.tsx`: what the page saved was written down from the page before the split; phone and wide are the same after it.
- Looked at in headless Edge on a made-up page with the real panel: 320 x 568, 375 x 667, 667 x 375, 840 x 600, 1024 x 768, 1440 x 900, keypad up and
  down, 200% text at 375. Not looked at: the real run page, a real phone, the phone's own keyboard.

### Runs after the last edit of code

- `npm run typecheck`: exit 0.
- `node node_modules/vitest/vitest.mjs run src/session/sat src/store src/pages/sat --maxWorkers=2 --reporter=default`: 27 files, 401 tests, all pass.
- In it, 300 full tests from the app's own pool (29,400 questions, first and second modules in every combination): domain, skill, level and typed
  counts as planned, no question or passage twice, 0 questions a level off, the second module by the rule (counted by hand in the test), 32 and 35
  minutes, right answers 6455 / 6471 / 6632 / 6542, never more than three in a row. Every reading question went through `checkSatItem`
  (length of the passage too), the math ones of every tenth test. This test takes about two and a half minutes.
- Ten students, four tests in a row each: two without a repeat; from the third on as many known questions as `canRun` had said, none from the test before.
  In the one printed, 3 and 2 questions of the third and fourth test were a level off.
- Not done: the whole suite, a build, a browser, a phone.

## Sitting C, the screens of the tests (2026-12-24)

| File | Holds |
|---|---|
| `pages/sat/SatTest.tsx` | `TestScreen`: which screen of a test she sees (`testPhase`), handing in, ending, the way to the result |
| `components/sat/TestQuestion.tsx` | a question of a test: bar, clock, Back / Mark / Next, keys, the sheets |
| `components/sat/QuestionGrid.tsx` | all questions of the module, "Hand in module 1" |
| `components/sat/TestPauses.tsx` | time up, between two modules, the break, "End the test here?" |
| `components/sat/TestCard.tsx` | "Practice test" on the hub, and what she reads before the start (the notice too) |
| `components/sat/TestSummary.tsx` | on a result: each module, the route in words, extra time, pauses, questions met before; "Mistakes caught" |
| `components/sat/SatProgress.tsx` | "SAT practice" on Progress |
| `components/sat/useCalculator.tsx` | the calculator panel, in its place on a phone and on a wide window; practice uses it too |
| `components/sat/useNotTooSoon.ts` | a button that cannot be undone does nothing in its first 0.6 s |

### Decisions

- **`useRun` stands on `clock.ts` now**, for practice as well: the clock comes first with every change and save, so an answer tapped after the
  time is not taken, even when the page has not noticed yet (tested; the test fails without it).
- **Time up is a page, not a dialog**: the question goes away, and so does any open sheet or calculator. It may come under a finger on its way to
  an answer, hence the 0.6 s.
- **Left and right move to another question also while the focus is in the choices.** The browser's own rule would turn C into D when she presses
  an arrow after picking C. Up, down and A to D choose.
- The clock turns into "5 min left" for 12 seconds, hidden or not, and the same is read out once. In extra time it counts up, "+3:12".
- "Next" on the last question is called "All questions" and opens the grid.
- A test can be ended from "More", from between two modules and from the break, always with a question first that says that × is enough for a pause.
- On a result a module she ended in is out of the count; its answers stand below as "Answer 1, 2 ...", because the numbers they had are not kept.
  "Missed" leaves out what she got right in extra time, as "Redo what I missed" does.
- "This test has 2 of its 4 modules" is said the same way when she ended it and when the app could not draw the next one: the result cannot tell.
- Progress gives counts, never "up" or "down". Only the skills her answers call weak stand there.

### What the page tells during a test, and to whom

Nothing on the screen, in the title, in the attributes or in the log says what is right, how hard a question is, or which second module she got.
A student with the developer tools can still find: in storage (`pct.sat.run`) each question's skill and level and the module's `route`; in memory
(React's own data) the whole question with its key; and the questions with their keys in the app's files. Hiding that would need a server.

### Edits in practice files, for the later merge

- `useRun.ts`: the clock (above). `RunBar.tsx`: the clock is `RunClock`, handed in as `clock`; `onPosition`; `pressed` on a tool.
- `ItemView.tsx`: `id` (in place of a `key` on it) and `beside`; `stimulusWord`.
- `useStartRun.tsx`: starts tests too, `start` returns a promise, words for an open test. `ContinueCard.tsx`: `whereText` for a test.
- `words.ts`: `lastText` (was in SatHub), `limitText`; `totals` leaves out a `partial` module (practice has none).
- `SatRun.tsx`: tests go to `TestScreen`; `Elsewhere` moved out; the calculator is the panel, no longer `/graph`; `clockHidden`.
- `SatHub.tsx`: `TestCard`; `ResultLink` moved out. `SatSkill.tsx`: an import. `SatResult.tsx`: the test parts; a question is made only when its row is
  opened; a question never opened is left out of the seconds. `Progress.tsx`: one line. Home and App: nothing.
- `Sat.test.tsx`: Calculator opens the panel. `SatStore.test.tsx`: the store has the Math test alone.

### Looked at

A production build in headless Edge at 375 x 667, 320 x 568, 768 x 1024, 1440 x 900, and with 200% text at 375 and at 900: hub, dialog, all 98 questions of
one full test, grid, hand-in, between, break, time up, extra time, calculator, result with every question opened (375 only), Progress. No SAT page wider than the
screen, no control cut off or under 44 px (the sheets' own × is 41 to 43 px wide at 320 px and at 200% beside a long title). One test module by keyboard
alone, with a reload and the browser's Back in it. Starting took 0.3 to 0.5 s here.

**Not SAT**: Progress is wider than a phone (574 px at 375), from the "By problem type" tables, also without a result.

Not looked at: a real phone, a screen reader, the phone's own keyboard, Safari.

### Runs after the last edit of code

- `npm run typecheck`: exit 0 (second of four).
- `node node_modules/vitest/vitest.mjs run src/pages/sat src/components/sat src/session/sat/{run,testRun,stats}.test.ts
  src/pages/{Home,HomeToday,Progress,Review,MenuLayout,Safety}.test.tsx src/pages/flows/SatRwFlow.test.tsx
  src/components/rewards/StoreEdition.test.tsx src/App.test.tsx --maxWorkers=2 --reporter=default`: 17 files, 229 tests, all pass.
- Not run: the whole suite, the 300 drawn tests (`drawTest.test.ts`; no engine file was touched).

## Sitting C, fixes after the attack on the tests (2026-12-24)

All 20 findings were real. Eighteen have a test that failed before the fix. The two that are layout were measured in
headless Edge: the box behind the buttons (its test was written after the fix) and the focus ring (no test).

### Saving, time, streak

- **Two windows after a failed save** (`run.ts`): the copy in memory remembers what was saved beside it (`beside`). If something else is there
  now, another window saved since: `saveRun` says "elsewhere", and `loadRun` takes the saved run, unless the copy in memory has more saves of
  the same run and the other window did not finish it.
- **Ending a test** is decided in one place, `finishRun`, from the hub and from inside. A module handed in blank is a result (all blank), and both
  dialogs say so. A reading test without a result leaves the passages she looked at as `{ modules: [], met }` among the results. **Whoever lists
  `satResults` filters with `isShown`** (hub, Progress and the result page do). The next test then avoids those passages while there are enough
  others. When she ends such a test to start another, the dialog says how many she would know in the new one, if any.
- **Time away**: a save while the page is hidden carries the time it was hidden, so a tab closed in the background counts from then, as one pause.
  A laptop that slept between two modules is away on every kind of device.
- **Streak**: `SatModuleState.doneAt`. A module handed in on an earlier day goes into the log with that time (one never handed in: when she
  left it), everything else with the end of the test, so the finish is still one moment for sounds and today's goal. `recordSatAnswers` joins
  an earlier day to the streak (`mergeStreak`) in place of leaving it out: homework after midnight, before the test ends, does not lose the evening.

### On the screen

- Keys do nothing to a question behind any open dialog (`aria-modal`). A second tap on Next or Back within 350 ms is the same tap; the arrows are free.
- Phone, in a test: the bar stays at the top. On a window under 480 px high and over the keypad it does not (it would take the room of the
  question); there "5 min left" stands in the row of buttons.
- **Typed answers** (`useKeypadRoom.ts`, practice too): the row of buttons counts as covered space, so the box and the line under it come above it.
  Where that does not fit, the buttons go until the keypad closes; the keypad has its own Next or Check.
- A question changed by an update is "updated, does not count" in the grid, not blank, and the hand-in does not send her there (`gone`, `total`).
- Time up closes "End the test here?", and the heading has the focus. The "open in another window" page takes the focus too.
- Result: any number of questions may stand open; right in time and spoiled later has its own mark, words and both letters ("B, then A"); "not
  reached" in place of "0 s each"; hours and days for long pauses; "Redo 10 of the 80 I missed", on the hub as well.
- The ring of a choice is whole on a wide window.

### Edits in practice files, for the later merge

`run.ts` (the copy in memory, `addWork`, `finishRun`), `useRun.ts` (one save time), `useStartRun.tsx`, `Elsewhere.tsx` (focus), `ItemView.tsx` (4 classes),
`TypedBox.tsx` (a `data-keypad-region` around box and line, `useKeypadRoom`), `RunBar.tsx` (`sticky`, off in practice), `words.ts` (`minutesText`,
`redoText`), `SatRun.tsx` (the classes of the button row), `SatHub.tsx`, `SatResult.tsx`, `store/index.ts` (`isShown`, one line of `recordSatAnswers`).

### Looked at

A production build in headless Edge: typed box with the keypad up at 375 x 667, 320 x 568, 667 x 375 at 100% and 200%, 844 x 390 and 414 x 896 at
100%, 360 x 640 at 150%: box and line in sight every time. The warning while scrolled (375 x 667, 667 x 375), focus going back under the bar, two taps, grid with a
changed question, blank module, opening the next question (it does not move), result rows at 320 x 568 with 200% text, the ring at 1440 x 900.
Not looked at: the practice screen's typed box (the same hook), a real phone, a screen reader, the phone's own keyboard, Safari.

### Left as it is

- With 200% text on a small phone the bar has two rows: bar and buttons take 245 px of 568.
- She ends a test whose passages she only looked at while storage is full: they are remembered until the app closes.

### Runs after the last edit of code

`V="node node_modules/vitest/vitest.mjs run"`, each with `--maxWorkers=2 --reporter=default`, one at a time:

- `npm run typecheck`: exit 0 (second of four).
- `$V src/session src/store src/pages/sat src/components/sat`: 39 files, 532 tests, all pass (the 300 drawn tests are in it).
- `$V src/components/{grapher,monsters,juice,rewards} src/grapher src/components/{MathKeypad,BottomSheet}.test.tsx src/components/keypadKeys.test.ts
  src/content/sat/gate.test.ts src/pages/{Home,HomeToday,Progress,Review,Grapher,Monsters,StoreMonsters,Dash,MenuLayout,Safety}.test.tsx
  src/pages/flows/{SatRwFlow,GraphIt,PhoneComposer}.test.tsx src/App.test.tsx`: 44 files, 775 tests, all pass.
- Not run: the whole suite.
