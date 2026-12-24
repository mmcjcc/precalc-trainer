# pre10-sequences: sequences, series and the binomial theorem

Two lesson folders on the parts kit: `src/content/lessons/sequences/` and `src/content/lessons/binomialThm/`. Spec:
`C:/work/math-briefs/specs/pre10-sequences.md`. Checked by a second reader; what that check found is fixed (see "After the check").

## What she gets

**Sequences and series**

- **Terms** (`sq.terms`): the first four terms and a later one, from a formula (quadratic, quotient or alternating signs) or from a
  recursive rule with one or two terms behind it. Some problems are a quotient of factorials, with numbers or with n.
- **Arithmetic sequences** (`sq.arithmetic`): the common difference, the first term when it is not given, a formula, a later term.
- **Geometric sequences** (`sq.geometric`): the same with the common ratio. When two signs are possible, the problem says which.
- **Partial sums** (`sq.sums`): a sum in sigma notation, arithmetic or geometric, or a story (theater rows, stacked logs, saving a
  little more each week). She finds how many terms there are, the first and last one where needed, and then the sum.
- **Infinite geometric series** (`sq.infinite`): written out, in sigma notation, or as a repeating decimal. Series without a sum are
  mixed in, and nothing says so before she answers.

**The binomial theorem**

- **Expand a power** (`bn.expand`): the row of Pascal's triangle, then the whole expansion, with one letter or two.
- **One term** (`bn.term`): the power r, the number nCr, then the coefficient. She is given a power of x or the place of the term.

Fifteen rule cards, worked answers with the problem's own numbers, and TI-84 and Nspire steps.

## Slips

35 new named mistakes (26 `sq_`, 9 `bn_`), all of the spec's table under the spec's ids, plus the two it reuses. They also catch the
same slip in more places than the table lists:

- `sq_start_zero`, `sq_alternating_sign`, `sq_sign_parity`, `sq_recursive_order` and `sq_first_term_skipped` also on the later term.
- `sq_first_term_skipped` a second time for a rule with two given terms, when both were left out.
- `sq_sum_from_one` also on the first and last term. `sq_n_not_minus_one` also on the total of a story.
- `sq_ratio_sign_lost` also on the later term of a geometric sequence. `sq_ratio_inverted` also on the ratio of a repeating decimal.
- `sq_sum_upside` also on decimals with a digit in front.
- `bn_inner_not_raised` in three forms: neither inner number raised and the signs right, neither raised and the minus kept on every term,
  and only the number in front of x not raised.

One part has no named slip: the first and last term of a sum that starts at k = 1. The spec lists none for it.

## Decisions

- **About as many infinite series without a sum as with one** (weights 34 to 36; the spec says 42 % without). At 42 %, answering
  "yes" every time was right too often for the test that looks for answers worth guessing.
- **Five parts may repeat an answer more often than the kit's 10 %.** Each has a limit and a reason in the test file: the row in
  `bn.expand` (50 %; only three rows exist), r (35 %) and nCr (20 %) in `bn.term`, the ratio in `sq.geometric` (20 %; eleven
  ratios), and part b of `sq.infinite` (62 %; the ratio of a repeating decimal is 1/10 or 1/100).
- **In `bn.term`, r runs from 2 to n − 2.** With r = n − 1 the number from the triangle is n, which the problem prints.
- **No power with a common factor inside**, such as (2x + 2)⁴. A book takes the 2 out first.
- **No sum with first term 0 when the rule is linear, and none such as 4 · 4ᵏ**, which is one power.
- **First terms of geometric sequences are mostly whole numbers.** In the first printout over half of them were fractions.
- **nCr is written ₇C₄**, as on the calculator, not as a tall bracket.
- One card more than the spec lists: `bn-choose` (what nCr is and why r! is divided out).
- Changed after reading the printed problems: "every other row has 2 more seats" could mean every second row, so it now says "each
  row after that"; repeating decimals speak of digits or blocks, whichever fits, and add the front digit in a line of its own; the
  message for a wrong sign below the fraction says which of the two slips it was.

## After the check

- **The calculator panel no longer answers "does it have a sum?".** Only series with a sum had one. Now every written-out and sigma series has the
  same three steps, word for word: list the partial sums, compare two totals far along, and, only if they settle, the formula in words.
- **PROB is three presses to the right of MATH** on the TI-84 Plus CE (nCr and !). One press to the left is FRAC there.
- **Worked sums show the way**: the power, the top and the bottom for a partial sum, and the bottom for an infinite one and for a decimal.
- **"Converge" and "diverge"** are on the card, in the catalog entry and in the worked answer. The question still says "have a sum".
- **A term by its place is drawn again when the next term has a number of the same size.** There r = k gave the right number, or the right one
  without its sign.
- The note for a lost minus sign between two given terms speaks of those two terms, not of neighbors she cannot see.

## Outside the folders

- `src/shared/mathText.ts`, with three cases in `mathText.test.ts`: `\sum` with its limits is read as "the sum from k = 1 to 20 of".
  This is the text for screen readers and the tutor. The spec asks for it in the older `texPlain`, which these lessons do not use.
  No other file in `src` or `server/src` uses `\sum`.
- `src/components/monsters/species.ts`: the `family` sentence of `patch` now also names sequences and series, and that of `power`
  the binomial expansion, as the spec asks.

The kit was not touched.

## Tests

All of these ran after the last source edit, with `node node_modules/vitest/vitest.mjs run … --maxWorkers=2`.

| Run | Result |
|---|---|
| `npm run typecheck` | no errors |
| the two lesson folders and `src/shared/mathText.test.ts` | 3 files, 159 tests passed |
| `SWEEP=1` on the two lesson folders, `--testTimeout=400000` (2,000 seeds a template) | 2 files, 114 tests passed, 347 s |
| `src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters src/content/courses.test.ts` | 10 files, 82 tests passed; `MonsterArt.test.tsx` did not start in this run |
| `src/components/monsters/MonsterArt.test.tsx` by itself | 3 tests passed |

The whole suite was not run.

## Open

- **Not seen on a screen.** Sigma signs, long worked lines and the five-term expansions are unchecked on a phone.
- **Test time.** The two folders took 66 s in one run, a little over the aim of about a minute, and 177 s (with `mathText.test.ts`) in a later one.
- **Printed problems.** Thirty of each type were written out. All of `sq.terms`, `sq.sums` and `sq.infinite` were read, and most, not all, of
  the other four types. After the last wording changes, the prompts of `sq.geometric` and `sq.sums` were read again; other changed
  lines were not. After the check, samples of `sq.infinite`, `sq.sums`, `bn.expand` and `bn.term` were read again.
