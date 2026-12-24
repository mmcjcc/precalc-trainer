# ch18-kinetics: Chapter 18, reaction rates

One chemistry module on the parts kit, `reactionRates`, built from `chem-ch18-kinetics.md`. Status: built, checked by a second person, corrected and committed.

## What she gets

- `kr.rate`: two concentration readings. The average rate at which one substance is used up, then the rate of a second one from the coefficients. Nine real reactions; the second substance is a product in 70 % and the other reactant in 30 %.
- `kr.energy`: an energy diagram with its three heights at the axis. Activation energy forward, ΔH with its sign, activation energy in reverse, activation energy forward with a catalyst.
- `kr.factors`: one reaction run twice with one difference (temperature, concentration, size of the pieces, volume of a gas, a catalyst). Faster or slower, the main reason, and whether the activation energy is different.
- `kr.rateLaw`: a table of three trials. The two orders, k, the unit of k, and the rate at two new concentrations.
- `kr.mechanism`: a slow and a fast step. The intermediate, the catalyst if there is one, and the rate law. About a third are real mechanisms, the rest the same patterns in letters drawn afresh.

Eight rule cards: `kr-rate`, `kr-ratio`, `kr-hill`, `kr-catalyst`, `kr-collide`, `kr-order`, `kr-k`, `kr-steps`.

## Slips

Twenty-four, all in The Arrow Juggler's family.

- The spec's twenty: `kr_rate_negative`, `kr_rate_no_time`, `kr_rate_not_change`, `kr_rate_ratio_flipped`, `kr_rate_ratio_ignored`, `kr_peak_as_barrier`, `kr_barriers_swapped`, `kr_dh_backwards`, `kr_drop_as_barrier`, `kr_direction`, `kr_collisions_for_energy`, `kr_catalyst_adds_energy`, `kr_barrier_changes`, `kr_factor_as_order`, `kr_order_from_coefficients`, `kr_k_no_powers`, `kr_k_inverted`, `kr_rate_no_powers`, `kr_intermediate_catalyst`, `kr_law_from_overall`.
- Four new ones, so that the wrong buttons have a name: `kr_barrier_for_hits` (`kr.factors` b, the barrier picked where the hits change), `kr_catalyst_same_barrier` (`kr.factors` c, "No" for a catalyst), `kr_energy_for_collisions` (crowding or crushing said to make hits harder) and `kr_k_units` (the unit of another overall order, or of the rate itself).

## Decisions

- `kr.factors` b has six reasons in three pairs (more or less frequent collisions, more or less energetic collisions, a lower or higher barrier) in place of the spec's five. With a catalyst a larger share of the collisions really does have enough energy, so the spec's wording would have marked a true sentence wrong. The pairs also have one shape.
- `kr.factors` compares two runs of one reaction, so that "faster" always has something to be compared with.
- `kr.energy` is a drawing of its own (`hill.ts`), not a line chart: the chart places labels itself, and these numbers have to stand at their heights. `kr_peak_as_barrier` is also named on part d, for the height of the new top.
- `kr.rate`: 0.0010 is never an answer, because the kit tries 0.001 as a blind guess. The last reading over the time is always more than two units away from the rate. Hand-worked case 4 (0.0022 beside 0.0020) is closer than that, so the kit names no slip there; the test says so.
- `kr.rateLaw` d takes no slack. k comes out exactly, so nothing rounded is carried into d.
- `kr.rate` b takes no slack either: part a always comes out exactly. A ratio cut to 0.66, 0.67 or 0.33, or a step rounded in between, gets the kit's note about rounding too early. A problem is drawn only when both slips of part b can be told from the answer.
- The barrier slip of `kr.factors` b has a note, a catalog entry and a card that leave part c open. `kr_barrier_changes` is named on part c only.
- `kr_k_no_powers` is recognised for whichever trial she used.
- Trials are numbered 1, 2, 3, so k = 1, 2 or 3 is never drawn (the kit takes the trial numbers for printed answers).
- The kit's own keypad has a minus key, so the `signed` option the spec asks for is not needed.
- Two exceptions in the contract: `kr.factors` c (No in about 70 %) and `kr.rateLaw` a (seven pairs of orders).

## Shared files

- `parts/read.ts`, `pages/flows/parts/PartInput.tsx`, a comment in `parts/types.ts`: a `topOnly` fraction (a rate law) is written with its k, "rate = k[A]²[B]". It read "rate = [A]²[B]", which is wrong. Only this lesson uses `topOnly`. Tests added in `read.test.ts` and `PartsFlow.test.tsx`.
- `pages/flows/parts/testScreen.ts` (test helper): it looked for a button "Top" where a rate law says "In it".

## What the checker found

- `kr.rate` b took the rate of part a as right in a few ammonia problems (slack), and took neighbors of exact answers: fixed.
- "The same rate" had no name in about 2 % of the problems: fixed. The test asks for both slips on part b in raw draws, 300 or with `SWEEP=1` 3000.
- A barrier slip on `kr.factors` b answered part c: fixed, with a test on every text such a slip opens.
- "No" for a catalyst was filed under "A catalyst does not push": fixed.
- The test time: not solved, see below.

## Tests

After the last edit of the lesson (2026-12-24):

- `vitest run src/content/lessons/reactionRates --maxWorkers=2`: 73 of 73 passed.
- `SWEEP=1`, the same folder (2000 seeds a template): 73 of 73 passed, 388 s of test time.
- `src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow src/components/monsters src/content/parts/read.test.ts`: all 15 files passed, in two runs, because the busy laptop did not start every worker the first time.
- `npm run typecheck`: exit 0.

Time: the ordinary run takes 69 s of test time, 79 s in all, with other work on the laptop. The lesson's own sweeps now look at raw draws and cost about 2 s; the rest is the contract. `kr.rateLaw` costs most (25 s). An earlier profile put about 70 % of that in the kit's search for answers that can be read somewhere (`leakIssue`). It reads the catalog entry of a slip again for every trap with the same id. Reading it once, in `surfacesOf` of `parts/check.ts`, would help every lesson; that is the lead's decision, so the kit was not changed for it.

Not run: the whole suite. Not looked at: the lesson in a browser, the energy diagram above all.
