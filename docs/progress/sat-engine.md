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
