
## Builder B: the screen and the wiring

### How the screen stores her entries (what `gradePart` and `entryText` are given)

- One string under the part's id for every kind with one box, exactly as she typed it: exact, decimal, reading, point,
  expression, equation, interval, values, complex, formula, custom. A word button puts the `AnswerWord` itself in the box.
- `measured`: the engine's composed text under the part's id (`composeSigFigText`: "1.51 x 10^24"; no power box = "12.40").
- `choice`: the choice's id. `multi`: ids joined with "," in the order shown. `order`: ids joined with "," in her order
  (a partial order is stored while she is still placing cards).
- `boxes`: "<part id>.<box id>", one string per box.
- `fraction`: "<part id>.<species id>": "t2", "b" (placed, blank exponent), "o" (left out); absent or "" = not placed yet.

### For the other builders

- `src/shared/mathText.ts` reads a "math" string as words (`mathWords`) or pieces (`mathPieces`). `src/problem/parts.ts` writes an
  answer with its unit or dollar sign (`answerWords`, `entryWords`).
- `ErrorPatternId` now has a template member (`vec_${string}`). A type guard written `x is Choice & { trap: ErrorPatternId }`
  then fails with "union type that is too complex" (TS2590). Write `x is Choice & { trap: string }`: the property keeps its type.
- The measured input has its own power-of-ten box, so its hint should point at that box rather than at typing "e".

### Adding a lesson: what is left to do outside its folder

1. The reviewer appends `{ id, prefix }` to `LESSONS` in `src/shared/lessons.ts` (append only: the order fixes each monster's looks).
2. The reviewer puts the id in one unit of `src/content/courses.ts`, where its `order` places it. Until the folder exists, the
   module is not shown; a unit with nothing else in it is hidden (`shownUnits`).
3. Nothing else. `content/lessons/index.ts` finds the folder, and `defineLesson` registers the module, the catalog entries and the
   monsters. `content/lessons/lessons.test.ts` checks all of it by rule.

### The screen

- `pages/flows/PartsFlow.tsx`, with the inputs in `parts/PartInput.tsx`, the finished answers in `parts/PartShown.tsx` and the
  symbol keys in `parts/keys.ts`. `components/PartsStatement.tsx` and `MathText.tsx` are shared with the worked example.
- Keys follow the KIND of answer, never this problem's answer: a √ that appears only when the answer has one is a hint. Formulas
  get function keys by family (trig, logs), only when the part's answer or slips use one, or when a variable is θ.
- A word button (∞, does not exist) fills the box; Check is still a separate press.
- Boxes show their label in a row. Inside an equation the words before and after a box say what it is, so the label is only read
  out, unless the lesson gave none.
- Put in order: a tap numbers a card, another tap takes it back. Cards never move, so the keyboard keeps its place.
- A note on a right answer stays under the finished part. It is gone after a reload.
- "Graph it" appears once the problem is done, under the worked answer (`graphItFromParts`).

### The worked example and the tutor

- Every parts problem offers an example. The best sibling has other numbers, another figure and another answer. If none has all
  three (one fixed chart for the whole lesson, or only a few possible answers), one with other numbers will do. Her own numbers
  are never shown again.
- The tutor gets the problem, each part's question and choices, the figures' words and her answers as plain text.

### Changed for existing modules (nothing a student sees)

- Four type guards in `modules/geometry` (TS2590 above); types only.
- `species.ts` and `art.ts`: a species' variants are a new list when a lesson joins, and the looks are cached by that list.
- `SigFigNumeralInput` can take `signed` and `label`, `HintLadder` can take `worked`. Without them both are as before.
- `courses.test.ts`, `generators.test.ts`, `Home.test.tsx`, `species.test.ts`: the literal lists now cover what was there before the
  kit, and lessons are checked by rule.

### Tests (builder B)

After the last code edit, on a laptop at 100 % load from the other builders:

- `npm run typecheck`: exit 0, whole project.
- One vitest run of shared, lessonPatterns, content/lessons, courses, generators, monsters, WorkedExample figures, graphIt, problem/parts,
  tutorContext, workedExample, Home, App, Problem, PartsFlow (screen, touch, lesson), ProblemFrame, PinnedProblem, PhoneScreen, GraphIt,
  SigFigFlow, MoleFlow: 885 of 886 passed. The one failure was the 20 s time limit in `Problem.test.tsx`; that file passed when run again.
- PartsFlow and problem/parts once more against the finished grader: 127 of 127 passed.
- `src/problem/own.fuzz.test.ts` failed in every run (2 or 3 of 15 tests, not always the same ones): single strings took 53 to 272 ms against its 50 ms
  wall-clock budget. Nothing it runs was changed here, but it has NOT been seen green; run it once on a quiet machine.
- Not run: the whole suite, a build. Not looked at: the screen in a real browser (375 px, the 4 x 4 matrix, small graphs in a 2 x 2 grid).

## Builder D: the shared chemistry helpers (`src/content/chemistry/`)

Plain functions; importing them registers no lesson module (tested). Existing engines, tables and modules are unchanged.

- `masses.ts`: `molarMassOf('Ca(OH)2')` = `'74.10'` (text, exact, atomic masses to the hundredths), `molarMassHundredths`,
  `fullMolarMassOf` (unrounded weights), `atomicMassOf`, `atomicMassList('Fe2O3', 'CO')` = `'Fe 55.85, O 16.00, C 12.01'`,
  `atomCounts` (a Map; hydrate water included), `readFormulaText`. Ions need a caret: `SO4^2-`.
- `constants.ts`: `CONSTANTS.<name>` = `{ line, text, value, figs, unit, others }`. Print `line`; compute with `text` (or hand
  the constant itself to a task builder). `measuredProblem(task, { particles? })` and `decimalProblem(value, { places } or
  { figs }, { slack, slips })` return why numbers must be drawn again, or `''`. `roundWords({ figs: 2 })` for the prompt.
- `measure.ts`: `givenNumber(rng, figs, lo, hi)`, `givenScientific`, `foldSum`, `kelvin`, `kelvinFull`, `chainTask`, `sumTask`
  (one may sit inside the other), `counted(n)`, `ratioOf`, `rootTask`, `roundedTask`, `answerText(task, guard)`, `honestRoutes`.
- `equations.ts`: `reaction(id)`, `tableReactions()`, `ownReaction(id, left, right)` (unbalanced text in, balanced out),
  `speciesIn`, `moleRatio(r, have, want)`, `equationText(r, { form, states, arrow })`, `nameOf`, `offElements`, `isBalanced`,
  `RESERVED_FORMULAS`.

A grams-to-grams part:

    const task = chainTask(grams, ['/', molarMassOf('C3H8')], ...moleRatio(r, 'C3H8', 'H2O'), ['*', molarMassOf('H2O')])
    if (measuredProblem(task) || !agreeing(task, honestRoutes(task, { masses: ['C3H8', 'H2O'] }))) return null
    const part = measuredPart({ ... }, task, slips)

Decisions
- `foldSum` THROWS when folding would round early (19.53 + 2.5), instead of rounding. Draw both numbers to the same place, or
  grade the exact value with `roundedTask`. A whole number good to the ones is written `20.`; `kelvin('20')` handles that itself.
- `givenNumber` never returns a whole number with a placeholder zero (4170 to three figures): use `givenScientific` there.
- `honestRoutes` covers other constants, unrounded masses and 273.15. A rounded earlier answer carried forward is the
  lesson's to add: `chainTask(answerText(partA), ...)` and `chainTask(answerText(partA, 1), ...)`.
- Chapter 11's balancer ignores hydrate water and charges, and `coefficientsOf` caches by reaction id. `ownReaction` works
  around all three (water and charge are balanced, nothing is cached by id) and counts atoms and charge again at the end.
- R = 8.314 J/(mol·K) lists 8.31 as its other honest value, as the kPa row does; chem-kit-2 lists none.

Checks after the last code edit: `vitest run src/content/chemistry` = 2 files, 87 tests passed; `npm run typecheck` = no errors.

## Builder C: the pictures

`src/engine/plot/**` works out every drawing as plain numbers; `src/components/figures/**` only paints it. The layout is
in the engine layer, not beside the components, because the content gate (`parts/check.ts`) calls `layoutIssues`.

### What a lesson uses

- From `@/engine/plot`: `sampleFunction(f, window, { breaks, keep, from, to })`, `sampleParametric(x, y, [t0, t1], window)`,
  `samplePolar(r, window, [θ0, θ1])`, `sequencePoints(a, window)`, `conicCurve(conic, window)` and `conicPoints(conic)` (vertices,
  foci, asymptote slopes, directrix), `halfPlane(one or several inequalities, window)`, `polygonClip`, `niceStep`.
  A window is `{ x: [lo, hi], y: [lo, hi] }`, so a PlotSpec's own `x` and `y` serve. `keep` puts a point exactly on the
  curve; poles and jumps are found without `breaks`, which only makes the ends exact by name.
- `layoutIssues(spec, { small })`: every fault in words, at the width a 375 px phone gives (340 units). `small` is a graph
  in a choice button (160 units).
- `PartsFigureView` takes `figure` (one or a list) and `small`.
- `#/dev/figures` (development builds only) shows 51 examples from `components/figures/gallery.ts`; copy the nearest one.

### Decisions

- Tick numbers stand along the bottom and left edge of the grid, so no curve runs through them.
- Auto steps rule unit squares on every window up to −10 to 10; an explicit `step` that puts lines closer than 14 px is an
  issue at full size and is thinned in a small figure.
- On a plane with `square: false`, an axis name longer than three letters ("Temperature (°C)") makes it a graph of
  quantities: axes on the left and bottom edges, names written along them. Otherwise the axes cross at the origin.
- `grid: 'none'` has no numbers unless `step` or `xPi` is given. A polar grid names its rays in degrees, or in radians when
  `xPi` is given.
- `arrows` on a curve shows direction (the order of its points). `step: 0` on a chart axis draws it without numbers. Both
  are now said in comments in `shared/plot.ts`; no type changed.
- Labels are placed beside their thing first, then with a leader line. `drawingIssues` checks the finished drawing on its
  own, not through the placer.
- A chart is followed by its numbers as a table only a screen reader finds. A smooth curve and its marked points are given
  to a tenth of the axis step, never more exactly than the picture shows. A small chart has no table (it would become part of
  the choice button's name), so a choice's `ariaLabel` must be enough by itself.
- Point labels are plain text, not KaTeX: write √3, x², V₁.

### Checked

- `vitest run src/engine/plot src/components/figures --maxWorkers=2`: 4 files, 113 tests, all pass. It includes 450 random
  figures (vector sums, ellipses with five named points, a parabola and a line with written coordinates) with no issue, and
  every gallery figure at both sizes.
- `npm run typecheck`: no error in these files. At that moment it stopped at two errors in `src/content/parts/grade.property.test.ts`
  and `read.test.ts`, which were still being written.
- A production build (to a folder outside the project) holds no trace of the gallery.
- The gallery was looked at as rendered images at both sizes, in Edge with a stand-in style sheet, not inside the running app.

## Builder A, second half: the gate, `defineLesson` and the standard tests

Files, all in `src/content/parts/`: `leaks.ts` (can an answer be read off a text), `check.ts` (the gate), `define.ts`,
`testing.ts` (tests only), `kit.fixture.ts` (a small lesson written the way a real one is; copy its shape), and their tests.

### A lesson, start to finish

    // content/lessons/vectors/index.ts
    export const VECTORS: LessonDef = { id: 'vectors', ..., templates, cards, mistakes }
    export const vectorsModule = defineLesson(VECTORS)

    // content/lessons/vectors/vectors.test.ts
    lessonContract(VECTORS)
    it('case 1, by hand', () => expectDraft(draftFor(1, 2, 4, 6), { a: '⟨3, 4⟩', b: '5' }, { b: { geo_magnitude_no_root: '25' } }))

`draw` returns a `PartsDraft`, or null for numbers it does not want; the kit tries up to 200 random streams per seed. Put the
variant's name in `params.variant`: the contract then fails when the gate turns a whole variant away, which nobody would
notice otherwise. `SWEEP=1` runs the contract over 2000 seeds.

### What the gate refuses (`problemsOf(answer, def)`)

- The right answer does not grade right, or only with a note. A slip grades as anything but its own id, gives a later part's
  answer, or gives a number the prompt or a figure label prints. Table cells do not count here, and a `reading` part is exempt.
- An answer that can be read in the prompt, display, givens, figure words, any part's label, question, hint or nudge (all
  parts, because the tutor and the worked example see every question); in notes and slip messages from that part on; in
  earlier parts' worked lines; in any card or catalog entry the problem can open.
- Numbers are compared by value: 1/2 is found as 0.5, and 12.287 gives away 12.3. A number bound to something is not that
  number: 6√2, 3x, x², H₂O, 2/3, and 12/4 (not simplified). `−5` does not show 5.
- A choice leaks when a text names the right option and none of the others. Naming all of them is teaching.
- Rounding within a thousandth of a half; a slip within two units (three with slack) of the answer; a reserved number.
- English: "a 8", "1 meters", two signs in a row, two spaces, a coefficient of 1, "undefined" outside a sentence, NaN.
- Figures outside their window, `layoutIssues`, `figureIssues7`, tables whose rows do not fit their headings.

Bad luck with numbers means another draw. A fault in the LESSON (missing card, broken text, a slip nobody can make, a draw that
throws) is marked `lesson`: the app still draws again, but the contract fails, so the fault cannot hide behind the redraw.

### Decisions

- KaTeX is checked by the tests only (`checkTexWith`), and its failures never cause a redraw. The content layer loads before
  the first screen, and a formula that cannot be drawn is a fault in the lesson. Tests and app draw the same problems.
- Contract change, additive: `PartBase.printed?: string`, the reason an answer may stand in the prompt or a figure (the
  median of a printed list). Hints, notes and cards still may not show it.
- The promised slip is picked by id first, so a slip that several parts share does not come up more often.
- `cardForMistake(def, part, id)`: the lesson's `cardFor`, then the slip's own card, then the part's card.
- Cards and catalog entries may print the reserved numbers and 0, 1, 2, 10, 90, 100, 180, 360 and multiples of π; anything
  else (273) goes in `lessonContract(def, { cardNumbers: { numbers: [273], reason } })`. The gate still compares every
  answer with every card, so a "2" standing alone on a card means that no problem with that card has the answer 2.
- `lessonContract` options: `repeats` ("<template>/<part>"), `cardNumbers`, `fewer`, `unpromised`, each with a reason.
- For "solve it again from the words": `readNumbers`, `readNamed(text, 'θ')`, `readTuples`, `readValue`, `readPlain`, `sameText`.
- The import graph is tested: `define.ts` and `testing.ts` load no other module's generators. Most of the load time is the engine.

Checks after the last code edit: `vitest run` on leaks, check, define and testing `.test.ts` = 4 files, 252 tests passed; `npm run typecheck` = no errors.
`SWEEP=1` on `testing.test.ts` (2000 seeds of each fixture template) = 41 passed.

## Builder A, first half: reading, grading, writing (`src/content/parts/read.ts`, `grade.ts`, `checkers.ts`, `format.ts`, plus `expr.ts` and `number.ts`)

### What a lesson uses

- `gradePart(part, entries)`; `entryText`, `answerText`, `answerEntries`, `trapEntries`, `entriesOf(part, text)`, `showEntry`, `showAnswer` (all from `parts/grade`).
- `measuredPart(base, task, slips)` builds a whole `measured` part: the engine writes the answer and what each slip gives, and slips these
  numbers cannot tell apart are left out. `agreeing(task, others)` says whether other honest routes round to the same answer.
- `registerChecker(name, { grade, show? })` for a `custom` part.
- `parts/format`: one TYPED text per value (`frac`, `radical`, `piTimes`, `poly`, `sum`, `term`, `signed`, `shift`, `power`, `fixed`, `toFigs`, `sci`), then
  `pretty(text)` for sentences and `tex(text)` for KaTeX (no dollar signs). Also `thousands`, `plural`, `article`, `placesPhrase`, `HINTS`, `RESERVED`, `isReserved`.
- The chemistry specs' `integer` model is a `decimal` part with `places: 0` and a whole `value`: 200.5 is then plain wrong, a slip of 63.5 is found as 63.5 or 64.

### Contract additions (`types.ts`, all optional)

- `decimal.oneTurn`, `expression.at` (`{ x: 0 }`), `choice.accept`. The course specs and "Decisions after the spec reviews" ask for them.

### Decisions

- `expr.ts` is the kit's own formula reader. The engine's two readers cannot do it: one lowercases letters and knows only x, y, n, h; the other has two letters
  and no ln or e. The conventions are theirs (1/2x is x/2, sin 2x is sin(2x)), and a test compares it with the engine's evaluator on 13 formulas.
- Missing brackets (`x+1/x-2`, `1/2x` for 1/(2x), `2^n-1`, `e^2x`) are a note when the other reading is the right answer, never a wrong answer.
- `decimal`: "very close" (a note) means within two units of the last place AND within 5 % of the answer, and never applies when the answer is itself a whole
  number asked for as one (41 for 42 is wrong, not close). `3.50` for 3.49485 is wrong and `3.5` is a note, as chem-kit-2's table says.
- `equation`: a constant multiple is right at once; otherwise points that solve each equation are tried in the other, so y = 4/x is right for xy = 4 and x² = xy is not right for x = y.
- A percent sign where no percent was asked (25% for 1/4) is a note.
- `measured` shows the part's `wrongNote` in place of the engine's two last-resort sentences; every other engine message stays.
- A plain wrong `boxes` answer names the boxes to look at, except where only the ratio matters.

### Tests

After the last edit: `npm run typecheck` exit 0 (whole project), and `node node_modules/vitest/vitest.mjs run src/content/parts --maxWorkers=2`: 9 files, 1239 tests, all
passed (the folder's other builder's tests included). Every row of section 7 of `pre-kit.md`, and the grading rows of `chem-kit.md` and `chem-kit-2.md`, are in
`grade.test.ts`, including the rows added to `pre-kit.md` on the evening of 2026-12-23. The mass and rounding-helper rows of `chem-kit.md` belong to builder D.

## The integrator: the kit made whole, and the first lesson (`src/content/lessons/vectors/`)

`src/content/lessons/README.md` is the guide for the next builder. What changed in the kit, and why:

### Decisions of `parts-kit.md` that were still open, now in the code

- 1, copied numbers: `PartTrap.given`. 4, final zeros: `check.ts` and `chemistry/constants.ts` refuse only a last KEPT digit that is a 0 (870 as three
  figures); 1790 to three figures passes. 7, `step: 0`: the gate refused it on charts, now it passes. 9, `choice.accept`: a slip on an accepted
  choice, or an accepted id that is no choice, is a fault of the lesson; naming only accepted choices in a text is a leak.
- 10, new figures: `PartsFigure` kind `drawing`. A lesson returns shapes and labels (`Drawing` of `engine/plot`); painter, layout check and leak check exist.
- 11, `extendModule(def)` in `define.ts`, `extends` in `shared/lessons.ts`. Templates follow the module's own, cards are added, the blurb may be replaced; one
  folder may extend several modules, several folders one module. `lessonOf(templateId)` gives a template's cards and mistakes, whichever way it was
  registered. A parts template inside a step-by-step module is not called "step by step" (`stepByStepType`).
- 13, `countAfter`: heading, progress line, phone dots, idle nudge and the tutor's statement say nothing of the total until that part is right; the
  tutor is told only the open parts and that the number is a secret.

### New for lessons

- `parts/build.ts`: `makePart` (fills the hint, drops the slips these numbers cannot show), `planOf` (the variant comes from the seed), `rounded`, `roundedSlip`,
  `roundedPoint`, `roundedPointSlip`, `edgeDistance`. `format.ts`: `vector`, `inBrackets`, hints for vectors and degrees. `PartTrap.values` for rounded points.
- `parts/testing.ts`: `solveAgain` (solve again from the words, over the same seeds as the contract), `LOOK=1` writes the problems out, the contract takes
  extensions. `parts/importGraph.ts` + a rule in `lessons.test.ts`: a lesson loads no other module's problems.
- `pages/flows/PartsFlow.lessons.test.tsx` plays every template of every lesson on the real screen. `parts/testScreen.ts` has the screen helpers.

### Faults the first lesson found in the kit

- `280` for 278.4 (250 + 30, a named slip) was "right so far, rounded too far": final zeros looked like rounding. The exact value of a slip now wins.
- The 0 of "ac + bd = 0" counted as giving away an answer of 0. Now only a value does ("x = 0", "(3 - 3)/5 = 0").
- "Perpendicular (orthogonal)" was not recognised in "perpendicular, parallel or neither", so naming all three looked like naming one.
- The gate laid out each figure twice in the tests (kept by spec object now).

### Vectors: decisions

- `vec.project` never draws a projection equal to v (it stands in the prompt); the spec's hand case with it is graded directly.
- `vec.resultant` draws only numbers where the rounded components she was asked for lead to the same size and angle.
- An angle slip is listed twice when tan⁻¹ is negative: the raw value and the same direction in 0° to 360°.
- "Graph it" after a finished parts problem now says that coming back starts the problem fresh.

### Results after the last code edit (2026-12-24, laptop at 100 % CPU from other work)

- Typecheck clean. `src/content/parts` 1263 tests, lessons/engine/courses/monsters/grapher/session 676, problem and pages 387, flows 226,
  vectors 84, chemistry/plot/figures 201: all pass. The production build works and holds none of the test helpers.
- Vectors alone: 84 tests in 97 s (71 s of tests). With `SWEEP=1` (2000 seeds a template): all pass, 591 s.
- One failing file: `src/problem/own.fuzz.test.ts`, only on its 50 ms wall-clock budget. Run 1 missed two of 15 tests (66 ms; 52 ms), run 2 one (86 ms).
  Nothing under `content/own` was changed, but there is no run of the old commit to compare with: repeat it on a quiet machine.
- Not done: the whole suite, and a look at the screen in a real browser at 375 px.

## After the reviews: what two reviewers proved, and what was done

33 findings. Each was reproduced with a test first. The grading ones are in `src/content/parts/review.test.ts`, one block a finding (151 of its first 234 rows
failed on the old code); the others are at the end of `check.test.ts`, `leaks.test.ts`, `mathText.test.ts`, `problem/parts.test.tsx` and in `PartsFlow.test.tsx`.

### Right and wrong

- **Two formulas or curves were compared near zero only.** |x - 12| was 12 - x. A match must now also hold far out on both sides and next to every zero under a
  root or an absolute value (`fartherPoints`, `cornerPoints`); equations look for points on both branches and wherever the curve lies (`solutions`).
  A square with the same solutions, (y - 2x)² = 0, is right. When too few points are found the answer is a note ("solve it for one of the letters").
- **`simplified` let common factors through**: (x² + 4x + 3)/(x² - x - 2) for (x + 3)/(x - 2) is now a note (`stillCancels`). sin(x)/x and (1 - cos x)/sin x stay right.
- **Other readings** are now real rewrites (`otherReadings`, `widerBottom`): missing brackets on top or bottom, cos πx/6, -1^n, PV/nT. An entry that is
  right only in the narrow reading (nR/PT typed for (nR/P)T) is a note as well.
- A rounded base or rate (1.42^t for e^(0.35t)) is a note when it has three digits and is within 0.1 %; a wrong given number stays wrong.
- `1,200, 300` is two values; `1,200,300` is a note. A `;` inside a box no longer moves the other boxes. `(-32.8)`, `- 32.8`, `≈ 12.3`, `5π/6 rad`, `foot-pounds`, `mph`,
  `<2, 8> mph` are read. `150°` is never "in radians". Any letter in an interval; "all real numbers", "no solution".
- Messages: a number in front of a vector, a missing bracket, compass letters, a decimal comma, a range for a reading, a space inside a list, an
  expression without a value.

### Contract additions (all optional)

- `PartGrade` invalid: `box`, the id of the box to look at. The screen marks it (`aria-invalid`) and puts the focus there.
- `AttemptFinal.partsChecked` (`store/types.ts`): the answer checked last, so a reload does not make the same wrong answer a second attempt.
- `SigFigNumeralInput`: `describedBy`, `invalid`. `issuesOf(..., { around })` and `problemsOf(answer, def, around)`: the title and the instructions.
- `Compared` for equations has the value `unsure` (`ComparedEquations`). `takesAsRight(part, line)` in `grade.ts` is what the gate asks about a formula on the page.

### The gate

- Reads the title and the instructions; the unit, box labels and choices of a part, for the parts after it.
- Finds `\sqrt5`, 3 · √11, `\frac{5}{6}\pi`, ⅜, 2½, 3 ÷ 8, 3 : 8, 12cm, "x is 3 and y is -4", a choice in other capitals, and a formula in a plain sentence in any
  equal form. In words, notes and cards also 37.5 % for 0.375 and 150° for 5π/6; not in a prompt, which may ask to convert.
- Faults of the lesson: `value` and `answer` that are not one number, and a stored answer that is not in the form its own part asks for.

### The worked example and the words

- The example is the same `params.variant` and shares no typed answer with her problem, where a sibling like that exists (up to 120 tries).
- `mathWords`: 1/(3√26), (1/2)u, 90° + x, t < 3, tan⁻¹(east/north). A unit or a name she typed is not repeated behind her answer.

### Vectors

- `vec.project` picks u from the list of vectors that fit (1.5 tries a seed). The relation question and its worked line say "neither parallel nor perpendicular".

### Not changed, and why

- `NaN` typed for a formula such as H₂O gives "wrong": it reads as Na and N, a real formula. It is not a number that broke.
- An interval with √ or π as an endpoint cannot be graded: the shared set reader has no such numbers. `types.ts` and the lessons' README say so.
- A wrong circle far from the origin takes about 0.3 s to check on the laptop (it is searched for); near the origin 0.02 s.
- With vitest's short reporter `LOOK=1` prints nothing. The README's command now has `--reporter=default`.

### Results after the last code edit

2026-12-24, no code changed afterwards. `npm run typecheck` exit 0 (whole project). With `node node_modules/vitest/vitest.mjs run <paths> --maxWorkers=2`:

- `src/content/parts src/content/lessons src/shared src/problem/{parts,workedExample,tutorContext}` and `src/content/chemistry`: 19 files, 2061 tests, all pass.
- `SWEEP=1`, `src/content/lessons/vectors` (2000 seeds a template): 84 tests, all pass, 425 s.
- `src/pages/flows/{PartsFlow*,SigFig,Mole}`: 7 files, 179 tests; `src/pages/flows/{Atom,Electron}`, `src/store`: 15 files, 165 tests. All pass.
- One wider run (those screens with all of `src/components`) was stopped by its own 590 s limit before it finished; `src/components` was not run again.
- Not done: the whole suite, a production build, and a look in a real browser.
