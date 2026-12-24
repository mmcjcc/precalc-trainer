# Content on demand

The app starts with the names of its lessons, not the lessons. Problems, rule cards and the texts of mistakes come when a
screen needs them, or quietly while Home is on the screen.

## How it works

1. **The catalog.** `src/content/catalog.generated.ts` has every module and lesson (titles, problem types, order, how many
   rule cards), the types that are no longer offered (`retireTemplate`), every lesson's mistakes (id, title, species) and the
   SAT mistakes (id, species).
   `src/engine/matchers/titles.generated.ts` has the titles of all other mistakes. A test writes both.
2. **The start.** `content/index.ts` -> `boot.ts` -> `catalog.ts` puts an *outline* of each module in the registry.
   `getModule`, `getTemplate` and `MODULES` work as always, for names. Making a problem from an outline throws
   `ContentNotLoaded` (`outline.ts`), so a forgotten gate fails loudly.
3. **The packs.** `content/packs.ts`: `modules/packs/{math,geometry,chemistry,readingWriting}.ts`, and every folder of
   `content/lessons` by itself. Loading one runs its `registerModule` / `defineLesson`, which replaces the outline. A module
   that a lesson extends loads together with that lesson; so does a lesson whose mistakes another one names. "Is it loaded?"
   is asked for each module (`contentLoaded`), never for a pack: the flows import some modules by themselves.
4. **Loading.** `session/loadContent.ts` keeps one promise for each part and each list of parts, tries twice, and keeps a
   failure for a second so that React can show it. Then the usual screen appears ("Could not load this page",
   `app-safety.md`), and the reload repairs it.
5. **The gates.** `components/ContentGate.tsx`. `ProblemGate` stands around everything that makes a problem and also waits for
   the lesson of the problem she has open: the app makes that one again to ask about leaving it. When only that lesson cannot
   be had (offline, or a reload did not help), the new problem opens all the same and the question names the open one by its type
   (`goesWithout`, `loadContent.ts`). `ProblemRoute` in `App.tsx` starts the lesson's files beside the page's own. Inside a gate, read
   the module with `getModule()`. The rule cards of a module page have a line with "Try again" in the list, and a list she opened
   is open again after the reload (`pages/module/cardsOpen.ts`).
6. **Ahead of time.** `pages/prefetch.ts`, one file after another while the browser is idle, from Home and from every other page
   (`components/PageRoutes.tsx`): the lesson on the screen with the worked example and the tutor's context, the small pages, the problem
   page, her open problem's lesson, the class on the screen (its lessons and its problem screens), the other classes in her log, Monsters. Not with "save data" on. A page fetched this way (`fetchPage`)
   opens without "Loading…".
7. **Small pages** (Study, Progress, Settings, the tutor's log): `pages/lazyPages.ts`. `PageRoutes` stands in the place of `<Routes>` and
   gives every page its own "Loading…"; without that the old page stays until the new file is here, and a tap seems to do nothing.
8. **Mistake texts.** The course mistakes load with the problem screen (`engine/matchers/catalog.ts`), a lesson's with the
   lesson, the SAT ones with the SAT questions. Monsters needs all of them: `content/mistakeTexts.ts`. For a title anywhere
   else use `mistakeTitle(id)` (`engine/matchers/mistakeNames.ts`), not `ERROR_PATTERNS`.

9. **The problem screens.** Each `*Flow.tsx` is a file of its own. `problem/flowFiles.ts` says which kind of problem is worked on
   which screen, and which screens a module needs (`flowFilesOf`, from its outline). `ProblemGate` and `ProblemRoute` wait for the lesson
   and the screen together (`loadProblems`), so `pages/Problem.tsx` finds the screen there. A lesson of the parts kit, a geometry
   module and an SAT reading lesson need no line there; a new *kind* of problem gets one in `FLOW_OF` and one in `flows/now.sync.ts`.
10. **The tutor's context** (`problem/tutorContext.ts`, the graders of every class) loads when the Ask panel opens
    (`tutor/contextLater.ts`). A question sent before it is here waits, with the work she had when she sent it. What a screen makes while
    she works (`verdictFrom...`) is in `problem/tutorVerdict.ts`: a flow imports that file, never `tutorContext.ts`.
11. **The worked example** (`problem/workedExample.ts`) loads when she asks for it (`components/WorkedExampleLater.tsx`). Whether a type offers one is in
    `problem/exampleOffer.ts`. When it does not load, a line says so in its place; the page never reloads by itself then.

Home knows only that a saved problem's type exists and its link can be read (`problem/attemptListed.ts`). The problem page makes
it; one that turns out not to open is not offered again.

## Without a connection

Before this change every lesson and Study, Progress and Settings came with the first load. Now they are there once they have been
fetched, a few seconds after the first page on a good line. If the connection drops before that, only what has arrived opens, and the
error screen promises Home alone. **The price that stays:** a class she has never worked in and that is not on the screen is not
fetched ahead, so its first problem needs a connection. Nothing she did is touched by any of this.

## A type that is no longer offered

`retireTemplate` in the module, as before. The catalog lists it (`RETIRED_TYPES`), so that Home offers its open problem and a set with it before
the module is loaded; the module's own call then replaces the outline. Nothing else to do but run the command below.

## Tests

Tests have everything at once: `src/testing/twins.ts` puts `modules/index.ts` in the place of `boot.ts` and
`lazyPages.sync.ts` in the place of `lazyPages.ts`; `flows/now.sync.ts` has every problem screen, `WorkedExampleLater.sync.tsx` the example.
The real start is tested in `src/content/boot.test.ts` (packs, names, monsters'
looks) and `src/App.onDemand.test.tsx` (the screens). `src/content/packs.test.ts` follows the imports of each pack and fails when one brings
another class's module, or when a problem screen brings the tutor's context, the example or another screen. `src/problem/flowFiles.test.ts`
makes one problem of every type and compares its kind with what the module's outline says.

## For a lesson writer

Write the lesson as before; then run the command below and commit the two generated files with it. The tests see a new lesson at once, the
app only from the catalog. In `mistakes.ts` export the
mistakes, as `vectors/` does: Monsters reads that file without loading the lesson.

## When the catalog test fails

"The content catalog is out of date" means a title, a problem type, a mistake or an SAT slip changed. Run

```
UPDATE_CATALOG=1 node node_modules/vitest/vitest.mjs run src/content/catalog.test.ts
```

and commit the result (PowerShell: `$env:UPDATE_CATALOG = '1'` first, and remove it afterwards). It takes 20 to 60 seconds, or two minutes the
first time. After a merge conflict in a `*.generated.ts` file run the same command: it does not read the old file. The bytes are
the same on every machine.

"has one place for every module" means two modules have the same `order`, or two problem types the same id: change one.

## The size budget

`node scripts/size-budget.mjs [dist]` after a build; both pipelines run it and print its table. The first load may be 300 kB of
gzipped JavaScript. When it is over, something imported by Home, the store or the navigation pulls in a lesson or an engine. The
usual ways: `@/engine` (all engines and mathjs; import the one file), `ERROR_PATTERNS` for a title, a module's `index.ts` for a type or a
constant, `@/content/own` for its list of modules (`content/own/modules.ts` has it).

Measured with a production build on 2026-12-24, gzipped JavaScript in kB:

| | all at once | lessons on demand | small math library | screens on demand |
|---|---:|---:|---:|---:|
| First load | 1,548 | 246 | 246 | 252 |
| First problem, precalculus (inequality): more | 271 | 1,548 | 1,416 | 845 |
| ... geometry | 271 | 1,505 | 1,372 | 754 |
| ... chemistry (mole) | 271 | 1,540 | 1,407 | 664 |
| ... SAT reading lesson | 271 | 1,505 | 1,372 | 532 |

- **The small math library** (`engine/numberMath.ts`): `mathjs/number` with the functions the parser uses. It knows no units and no
  complex numbers, so `m`, `h` or `i` is a letter like any other. A few functions are written again there, because the small library
  answers differently from the whole one (`pow` with a negative base, `round`, `mod`). `numberMath.test.ts` compares the two on typed
  input; `node node_modules/vitest/vitest.mjs run --config vitest.sweep.config.mjs number-math` compares every problem type at ten seeds (7 minutes).
  A function that is new to the parser has to be added to the list in `numberMath.ts`.
- **Engine files without effects** (`vite.config.ts`): the build leaves out an engine file when nothing in it is used, although `@/engine`
  names it. 18 to 53 kB less for a first problem. So an engine file must not do its work by being imported alone; `math.ts` is the exception.
- **KaTeX's fonts** only as woff2 (`woff2Only` in `vite.config.ts`): 0.8 MB less in the build. No browser that runs the app asked for the others.
- `experimentalMinChunkSize` was tried twice and left out. With 12,000 now: 78 files instead of 93 for a first precalculus problem, but
  66 kB more, and 7 kB more in the first load.
