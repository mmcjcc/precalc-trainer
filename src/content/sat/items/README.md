# Writing SAT items

You add files here and touch nothing else: the registry, the mistake catalog, the monsters and the tests find them by name.

| You write | Path |
|---|---|
| Templates (math, generated language) | `math/<skill id>.items.ts` or `rw/<skill id>.items.ts`, and `<skill id>.test.ts` beside it |
| Authored reading items | `rw/bank/<skill id>.<batch>.json` (its test exists already) |
| A mistake no list has yet | `math/<skill id>.slips.ts` or `rw/<skill id>.slips.ts` |

Skill ids are in `../types.ts`. A second writer on one skill uses `<skill id>.2.items.ts`, `<skill id>.2.test.ts`, `<skill id>.2.slips.ts`.

## Run one file's tests (seconds)

```sh
export PATH="$HOME/bin:$PATH"; cd C:/work/fact2
node node_modules/vitest/vitest.mjs run src/content/sat/items/math/alg.linear-eq-1v.test.ts
node node_modules/vitest/vitest.mjs run src/content/sat/items/rw/bank -t rw.wic.1        # one bank file
SAT_SHOW=2 node node_modules/vitest/vitest.mjs run <file> --reporter=default             # prints two questions of each kind: read them
```

A failure names the template, the seed, the question and what to change. Finish with `npm run typecheck`.

## A math template

One template, one level. `build` is a pure function of the parameters; the kit (`../math/kit.ts`) draws them, redraws when `build` returns null, drops wrong values equal to the answer, varies the place of the right answer, orders the choices and makes the typed form.

```ts
import { defineSatItems } from '../../define'
import { coef, lin, mathTemplate, range, rat, say } from '../../math/kit'

const expression = mathTemplate({
  id: 'st.le1-expr', version: 1, title: 'The value of an expression', level: 2,          // formats: ['mc'] when the answer is text
  space: { p: range(2, 8), q: [-11, -8, 3, 4, 5], u: range(3, 23), m: range(2, 5), n: [-9, -4, 1, 3, 5] },
  first: { p: 7, q: 4, u: 14, m: 5, n: 3 },                                              // parameters that surely work
  // whole: true uses whole-number choices only; show: 'decimal' prints 33.75 and not 135/4; or show: (v) => money(v)
  build: ({ p, q, u, m, n }) => {
    const r = u + q
    if (r <= 0) return null
    return {
      question: `If $${lin(p, q)} = ${r}$, what is the value of $${lin(m * p, n)}$?`,
      answer: m * u + n,                                                                 // exact: a whole number or rat(7, 2)
      pool: [                                                                            // 3 to 6, each with its slip
        { value: rat(u, p), slip: 'st_other_question', why: `That is $x$. The question asks for $${lin(m * p, n)}$.` },
        { value: m * u, slip: 'st_stopped_early', why: `That is $${coef(m * p, 'x')}$. The ${say(n)} still has to be included.` },
        { value: m * r + n, slip: 'op_on_one_term', why: `Multiplying by ${m} has to reach the ${say(q)} as well.` },
      ],
      solution: [`Isolate the $x$-term: $${coef(p, 'x')} = ${u}$.`, `Multiply by ${m}: $${coef(m * p, 'x')} = ${m * u}$.`, `Include ${say(n)}: ${say(m * u + n)}.`],
    }
  },
})
export default defineSatItems({ skill: 'alg.linear-eq-1v', templates: [expression] })
```

Text answers: `answer` and every `value` are strings, and the choices are shuffled. Two choices may not be equal in value either: 0.5 and 1/2, `2x + 6` and `2(x + 3)`, `x > 3` and `3 < x` are refused. Only a question that asks for a form ("Which form shows the zeros as constants?") sets `forms: true` beside `answer`. A picture or given equation goes in `stimulus`: `[{ kind: 'equation', tex: ['y = 2x + 1'] }]` or `[{ kind: 'figure', figure: { kind: 'plot', spec: { ... } }, toScale: true }]` with a spec from `src/shared/plot.ts` (`plot`, `chart`, `table`) or a `geo` figure. Every picture needs an `ariaLabel` (a table a `caption`) that says what is seen, never the answer.

The test file: the standard tests, the golden rows of the math question set, and a few items you solved by hand.

```ts
import { testGolden, testSatItems } from '../../testkit'
import golden from './golden/alg.linear-eq-1v.json'      // made by: node src/content/sat/items/math/golden/cut.mjs alg.linear-eq-1v
import def from './alg.linear-eq-1v.items'

testSatItems(def)
testGolden(def, golden)
```

A generated language question is a plain `SatTemplate` (`../types.ts`). It takes its sentence from the `pool` it is given and names it in `family`; no sentence is in both pools. Its review records go in `rw/review/<skill id>.frames.json`, checked by `testSatFrames` in the test file.

## A bank entry

```json
{
  "id": "rw-wic-0002", "v": 1, "section": "rw", "domain": "craft", "skill": "rw.wic", "difficulty": 2, "format": "mc", "pool": "practice",
  "topic": "literature", "topicKey": "essay-teacher-praise", "truth": "fiction",
  "stimulus": { "kind": "text", "lead": "This is from a short story written for this app.",
    "text": "Mr. Adeyemi was sparing with praise. He read Tobi's essay to the end, set it down, squared its edges against the desk, and said that the third paragraph would do. Tobi carried the sentence home as carefully as if it were made of glass.",
    "underline": "sparing" },
  "question": "What does the word \"sparing\" mean in this text?",
  "choices": [
    { "text": "Restrained", "right": true },
    { "text": "Merciful", "slip": "rw_wrong_sense", "why": "To spare someone can mean to show mercy, but here the word describes how much praise he gives." },
    { "text": "Dishonest", "slip": "rw_word_off_topic", "why": "He says very little, but nothing suggests that he does not mean it." },
    { "text": "Impatient", "slip": "rw_word_off_topic", "why": "He reads the essay to the end and squares its edges, which is the reverse of hurrying." }
  ],
  "solution": ["After the whole essay, he says only that one paragraph \"would do\".", "Someone who gives little of something is restrained with it."],
  "facts": []
}
```

The file is a list of such rows. Other stimuli: `pair`, `notes`, `table`, `bar`, `line` (examples in `rw/bank/` and `sat-rw.md` section 8). The app shows a row only when its `review` says `"status": "passed"` with `v` equal to the row's `v`; the checker adds that, never the writer. Facts and reviews stay out of the app.

## Rich text (everything she reads in a `.ts` file)

`$x^2$` math (TeX) · `{u}..{/u}` underline · `{i}..{/i}` italics · `{blank}` the gap · `{$}` a dollar sign: `{$}12.50`, or `money(rat(25, 2))`. Nothing else in braces. In prose a negative number is `say(-5)`, which gives −5; numbers in formulas go inside `$...$`. In JSON it is simpler: `______` (six) is the gap, `*title*` italics, `$` a dollar sign, and no math.

## A new mistake

First look in `math/shared.slips.ts` or `rw/shared.slips.ts` and in `src/engine/matchers/catalog.ts` (`partial_distribute`, `term_across_sign`, `geo_...`). If nothing fits:

```ts
import { defineSatSlips } from '../../define'
export default defineSatSlips({ wave: 1, slips: [
  { id: 'st_sum_for_mean', species: 'crunch', title: 'The total is not the mean', lesson: 'Divide the total by how many values there are.', example: 'mean of 2 and 4 is 6 ✗ → 6 ÷ 2 = 3' },
] })
```

`st_` in math, `rw_` in reading. `species` is a monster that exists (`SatSpeciesId` in `../types.ts`); reading is always `clause`. `wave: 1` until the first release is out. Then write the app's catalog again and commit it: `UPDATE_CATALOG=1 node node_modules/vitest/vitest.mjs run src/content/catalog.test.ts` (docs/progress/content-on-demand.md).

## Ten likely mistakes

1. A `$` for money in a `.ts` file: it opens math ("$5 and then $7" is one formula). Write `{$}` or `money()`. A word inside a formula is `\\text{area}`.
2. A computed decimal (`0.1 * 3`) as `answer` or `value`. Use whole numbers or `rat(3, 10)`.
3. A hyphen for a minus sign in prose. Use `say()` or −.
4. One backslash in TeX: in a TypeScript string it is `\\frac`, `\\cdot`.
5. `+ ${b}` with a negative b ("x + -3"). Use `lin`, `quad`, `terms` or `paren`.
6. "Choice B", "the answer is C" or "the first choice" in a why or a step. Letters and places change; quote the choice.
7. A why about the right answer. It is about this choice: what she did to get it, in 220 characters at most.
8. `Math.random`, a counter or a date in a template. Only the `rng` and the parameters you are given.
9. A changed question under the same version. Once released, raise `version` (`v` in a bank row).
10. Importing from `@/content` or `@/engine`: it loads the whole app, and a test takes minutes. Import from `../../define`, `../../math/kit`, `../../testkit`, `@/notation/rational` and `@/shared/...`.
