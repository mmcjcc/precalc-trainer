# Writing a lesson

A lesson is one folder here. It describes its problems; the parts kit (`src/content/parts`) does the reading, grading, hints, screen,
tutor, worked example, catalog, monsters and standard tests. `vectors/` is the model: read `dot.ts` and `vectors.test.ts` first.

## The folder

| File | What it holds |
|---|---|
| `index.ts` | the `LessonDef`, ending in `defineLesson(MY_LESSON)` |
| `<template>.ts` | one file per problem type: a pure `xxxDraft(numbers)`, a `draw(rng, seed)` that picks the numbers, the exported `PartsTemplate` |
| `cards.ts` | rule cards |
| `mistakes.ts` | the NEW mistakes, in an order that never changes (only add to the end) |
| `write.ts`, `calc.ts` | only if several templates share formatting, figures or calculator steps |
| `<id>.test.ts` | the contract, the hand-worked cases, one `solveAgain` per template |

Outside the folder the reviewer adds two lines, once: `{ id, prefix }` at the END of `LESSONS` in `src/shared/lessons.ts`, and the id in one unit of
`src/content/courses.ts` (where `order` places it). Then `UPDATE_CATALOG=1 node node_modules/vitest/vitest.mjs run src/content/catalog.test.ts`
writes the app's list of lessons again; commit it, and run it again after every merge (Git Bash; for PowerShell see docs/progress/content-on-demand.md). Template ids are `<prefix>.<name>`, mistake ids `<prefix>_<name>`.

**Adding problem types to an existing module:** list the folder with `extends: ['polyZeros']`, import that module at the top of `index.ts`
(`import '@/content/modules/polyZeros'`), and end with `extendModule({ id, module: 'polyZeros', templates, cards, mistakes, blurb })`. Call it once for each
module. The parts may open the module's own cards. `courses.ts` is not touched. The module's own test may pin its template list; that is about
the module without your folder, so it stays as it is.

## A template

```ts
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'

/** Pure, with the numbers as arguments: hand-worked cases call this. */
export function speedDraft(miles: number, hours: number): PartsDraft {
  const speed = miles / hours
  return {
    title: 'Average speed',
    prompt: `A truck goes $${miles}$ miles in $${hours}$ hours.`,          // math text: KaTeX between dollar signs
    parts: [
      makePart(
        {
          id: 'a',                                                          // a, b, c ... in order
          label: 'Average speed',                                           // plain text: heading, box name, button
          ask: 'Find the average speed. Round to the nearest tenth.',
          ...rounded(speed, { places: 1 }),                                 // kind, answer, value, places
          unit: 'mi/h',
          nudge: 'Miles per hour: which number is divided by which?',        // hint 1: the idea, no numbers
          ruleCard: 'sp-rate',                                               // hint 2
          reveal: [`$${miles} \\div ${hours} \\approx ${fixed(speed, 1)}$`], // hint 3 and the worked answer
          wrongNote: 'Look at which number is on top.',                      // after a wrong answer no slip explains
        },
        [{ id: 'sp_upside_down', ...roundedSlip(hours / miles, { places: 1 }), witness: 'You divided the hours by the miles.' }],
      ),
    ],
    params: { miles, hours, variant: 'truck' },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { truck: 70, plane: 30 })   // the variant comes from the SEED, the numbers from rng
  ...
}
```

`draw` returns null for numbers it does not want; the kit tries up to 200 random streams for a seed and keeps the first draw that passes the gate.

### Kinds of parts

All are explained in `parts/types.ts`. The ones used most: `exact` (whole number, fraction, radical, π; `angle` + `oneTurn` for angles; `words` for ∞ and "does not
exist"), `decimal` (rounded), `measured` (significant figures), `point` (`as: 'point' | 'vector' | 'polar'`), `expression`, `equation`, `values`
(solutions, any order), `boxes` (matrix, x and y, coefficients), `choice`, `multi`.

- `expression` and `equation` find their own places to compare at: near zero, far out, and on both sides of every zero under a root or an absolute value.
  Give a `sample` (a range for a letter) only when the letter means something in a part of the line alone, like a time or a length. Then
  nothing outside it is looked at, so it must reach past every corner: with `sample: { x: [1, 9] }`, |x - 12| and 12 - x are the same formula.
- `form: 'simplified'` is also asked of your own answer: (2x + 6)/(2x - 4) as `answer` is a fault of the lesson.
- `interval` takes whole numbers, fractions and decimals as endpoints, no √ and no π. She may use any letter.
- `params.variant` does more than count: the worked example is looked for among problems of the SAME variant. Give one name to problems that are solved
  the same way, and two to problems that are not.

### Helpers

- `parts/build`: `makePart(base, slips)` (fills in the hint, leaves out slips these numbers cannot show), `planOf`, `rounded`, `roundedSlip`, `roundedPoint`,
  `roundedPointSlip`, `edgeDistance`.
- `parts/format`: one TYPED text per value (`frac`, `radical`, `piTimes`, `poly`, `sum`, `term`, `signed`, `vector`, `fixed`, `sci`, `inBrackets`), then `tex(text)` for
  KaTeX and `pretty(text)` for plain sentences. Also `plural`, `thousands`, `thousandsTex`, `placesPhrase`, `HINTS`, `VECTOR_HINT`, `DEGREES_HINT` ...
- `parts/grade`: `measuredPart(base, task, slips)` and `agreeing(task, others)` for significant figures.
- `@/content/chemistry`: molar masses, constants, given numbers with chosen figures, balanced equations.
- `@/engine/plot`: `sampleFunction`, `sampleParametric`, `samplePolar`, `conicCurve`, `halfPlane`. `#/dev/figures` (dev server) shows 51 figures to copy from.
- Calculator steps: `tiMode`, `nspireMode` from `@/content/modules/trig/calc`; `vectors/calc.ts` for the style.

### Figures

`figures` on the draft, `figure` on a part (opens with it), `figureAfter` (replaces the first figure once the part is right). Kinds: `plot`, `chart`, `table`, `geo`,
and `drawing` for anything else: write a function that returns shapes and labels (`Drawing` in `@/engine/plot`), nothing in the UI. Labels are plain
Unicode (√3, x², V₁), never KaTeX. `ariaLabel` says what is drawn, never an answer or the method.

## Slips and cards

- A slip is `{ id, answer, witness }`: the exact entry it leads to on THESE numbers, and what she did, without the right answer. On a rounded part
  spread `roundedSlip(value)`, so an entry with more or fewer digits still matches. A condition is written `n < 0 && { ... }`.
- List slips in order of importance: when two give the same number, the first one stays.
- Reuse an existing id from `src/engine/matchers/catalog.ts` before adding one. A reused slip opens the part's card, or the one `cardFor` names. An id that
  another LESSON declares can be reused too; then the test file imports that lesson (`import '../vectors'`).
- Two traps may share an id (tan⁻¹ gives −60, and 300 is the same mistake).
- A slip that lands on a number the prompt prints is refused as an accident. When copying that number IS the slip, say `given: true`.
- Cards and catalog entries are written in LETTERS, or with the reserved numbers (43, 47, 43/2, 3√11, 0.43, 43.7, 43π). The gate compares every answer with every
  card: a "2" on a card means no problem with that card can have the answer 2. It reads formulas in plain sentences too, and in words, notes and cards
  also the same value in percent or in the other unit for an angle.
- `answer` and `value` of a slip are one number: `value` rounds to `answer`. `roundedSlip` sees to it.
- `species` in `mistakes.ts` is an existing species id (`src/components/monsters/species.ts`); there will be no new species.

## What `lessonContract` checks (300 seeds a template, 2000 with `SWEEP=1`)

- Every seed finds a problem, in few tries, and no variant is always turned away.
- The right answer grades right; every slip grades as itself; no slip gives a later part's answer.
- No answer can be read in the title, instructions, prompt, figures, hints, notes, cards, catalog entries or earlier worked lines,
  or in the unit, box labels or choices of an earlier part. Nothing sits on a rounding edge.
- At least 40 different problems in 60 seeds; no typed answer over 10 %, no choice (or position of it) over 60 %.
- Every declared mistake is promised somewhere; KaTeX draws; English is clean; figures fit a 375 px phone.
- American English: labeled, canceled, center, color, neighbor, meter, liter, vapor, gray, practice, percent, oxidize, sulfur. ( ) are PARENTHESES;
  brackets are [ ] or a vector's ⟨ ⟩. American words too: store, trash, apartment, sidewalk, fall, soccer, math; prices in dollars.

A rule that cannot hold gets an exception WITH A REASON: `lessonContract(L, { repeats: { 'vec.project/b': { max: 0.35, reason: '...' } } })`; also `fewer`, `cardNumbers`,
`unpromised`. An answer that must stand in the prompt (the median of a printed list) gets `printed: 'why'` on its part. A prompt that says 3/8 or 3 ÷ 8 and asks for the same
number in the same form needs it too; one that asks to convert (150° to radians, 37.5 % to a decimal) does not.

Then write yourself:

- `expectDraft(xxxDraft(3, 4), { a: '5' }, { a: { geo_magnitude_added: '7' } })` for EVERY hand-worked case of the spec.
- `solveAgain(L, 'vec.dot', (p) => ({ a: ..., b: ... }))`: solve each problem from `p.prompt` alone (`readNumbers`, `readTuples`, `readNamed`, `readPlain`) with plain
  `Math`, by another route if there is one, and without importing the lesson's formulas. Return full values, arrays, or a choice's id.

Playing every template on the real screen (slip, fix, reload, finish) is done for all lessons by `src/pages/flows/PartsFlow.lessons.test.tsx`.

## Running it

```sh
export PATH="$HOME/bin:$PATH"
node node_modules/vitest/vitest.mjs run src/content/lessons/<id>                          # while you work
LOOK=1 node node_modules/vitest/vitest.mjs run src/content/lessons/<id> --reporter=default > look.txt   # READ this: problems, slips, variants, refusals
node node_modules/vitest/vitest.mjs run src/content/lessons/<id> -t "vec.dot"             # one template
SWEEP=1 node node_modules/vitest/vitest.mjs run src/content/lessons/<id>                  # once, before you hand over
node node_modules/vitest/vitest.mjs run src/content/lessons src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters   # the wiring
npm run typecheck
```

A lesson's test imports only its lesson and the kit, never `@/content`: that would load every module.

## Mistakes already made for you

- **The variant drawn from `rng`.** Numbers that are turned down draw the variant again, and the picky variant vanished: a 75 % type came up in 32 % of the
  problems. Use `planOf(seed, ...)`. `LOOK=1` prints the shares.
- **A card or catalog example that names only one of the choices** ("perpendicular: ac + bd = 0") gives a perpendicular/parallel choice away, so that
  variant is never drawn. Name all the options or none.
- **Rounded parts that build on each other.** She will type her rounded answer back in. Draw again unless the full and the rounded values lead to the
  same next answer (`fair` in `resultant.ts`), or give the part `slack` or `early`.
- **An answer that equals something in the prompt** (a projection onto v that is v itself) can never be drawn. Leave the case out of `draw`.
- **Drawing numbers and turning most of them down.** List the ones that fit and `rng.pick` from the list (`vectorsToProject` in `project.ts`): fewer
  tries, and the shares stay the ones you planned.
- **Conditions written twice.** Do not filter slips by hand: `makePart` drops the ones that give the right answer or repeat an earlier slip.
- **"a ${n}"** in a sentence: 8, 11 and 18 need "an". Write "a force of 80 lb", or use `article(n)`.
- **When the number of parts is a hint** ("how many triangles?"), set `countAfter: 'a'` on EVERY seed of the template.
- **More digits than a spec's table.** A hand-worked case is graded directly and does not have to be a problem `draw` can reach.

## What the checkers found, lesson after lesson

A second person solves every lesson from its words. These came back in nearly all of the first twenty-five; look for them before you hand over.

- **A note that is untrue of the student who typed that value.** Take each slip's value and ask which OTHER thought gives it: one atom's mass instead of
  two is not "the coefficient used twice"; a wrong sign in the middle of a formula is not "a lost quadrant sign"; an arithmetic miss of 0.02 is not
  "rounding". If two thoughts meet in one value, say what the value IS ("that is the difference of the angles"), or leave the slip out for those numbers.
- **The slip a student makes first has no name.** Write down the three likeliest wrong answers of every part before you read the spec's list, also as she
  would round them, and also for the forms with a minus sign, a zero or a one.
- **Something she can read settles a later part**: the "Related rule" under the second hint, the title and lesson of a mistake (they open after part b and
  may answer part c), a card that names the very species, salts or numbers the problems draw, a word of the prompt that repeats a choice, a tool or panel that
  is only there in one case, a choice that is always right or never right when it appears.
- **`slack` that lets a slip pass as right.** With a reading or a tolerance, every slip has to lie outside it on every seed, or the numbers are drawn again.
- **Right answers in a student's own writing are refused**: the unit typed behind the number, a comma in 1,250 as the story prints it, 2π beside 0, a list
  without commas, `r=4cos(θ)` without spaces, "6 electrons". A form you ask for ("multiply it out") is checked, and the unfinished form gets a note, not a cross.
- **Calculator steps nobody has followed.** Menus and key names come from `src/content/calc`; a TI-Nspire has no TI-84 keys; the window shows the whole curve
  and every crossing.
- **A picture or a story that cannot be**: 60 mL from a 50 mL buret, an arrow through the triple point, a hydroxide called a salt, "stir until you cannot see
  it" for a colored solution, a trinomial written as (x + 4)x.
- **English that a teacher would not say**: "even" for balanced, "one turn up", "right" for correct where it can mean a direction, a sentence that thirty
  problems repeat word for word, a box label with a comma in a list of boxes. Worked answers go step by step: no jump from the formula to the result.
- **A test run over one minute.** The contract's 300 seeds are enough for the ordinary run; your own sweeps take 20 to 40, the rest waits for `SWEEP=1`.
