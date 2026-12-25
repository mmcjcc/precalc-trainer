# Chemistry chapter 12: stoichiometry

Two lessons on the parts kit, in unit `ch12`: `src/content/lessons/stoichiometry/` (order 8.96, prefix `sto`) and
`src/content/lessons/limitingReactants/` (order 8.961, prefix `lr`). Reactions come from chapter 11's table, balanced by its balancer;
molar masses, 22.4 L/mol and the rounding come from `src/content/chemistry`. Nothing new was added to either.

## What she gets

| problem type | asks |
|---|---|
| `sto.ratio` Mole ratios | 65 %: the ratio of two substances off a balanced equation; 35 %: balance it first. Then two runs of the reaction: moles to moles, twice |
| `sto.massMass` Grams to grams | half guided (moles of what she has, moles across, grams), half straight through, two runs, the second from a product back to a reactant |
| `sto.gas` Gas volumes at STP | 55 %: liters to liters, then a mass; 45 %: choose the road ("divide by the molar mass, use the mole ratio, multiply by 22.4 L/mol"), then go it |
| `lr.limiting` Limiting reactant | what each of two reactants could make alone, which one runs out first, grams of product. A table of the two (there is, needed, could make) appears once she has said which |
| `lr.excess` What is left over | which runs out first, how much of the other is used up, how much of it is left |
| `lr.yield` Percent yield | the theoretical yield, then the percent (70 %) or the grams collected from a stated percent (30 %) |

Limiting problems start from grams in 70 % and moles in 30 %. One reactant is 55 to 85 % of what it would take. Which of the two it is
is a fair coin, and in 65 % it is the one with the BIGGER number on the page: comparing the two numbers does not work. Where it has the
smaller number, it has the smaller coefficient too (always in moles, in half of those seeds in grams), so "the bigger coefficient runs out"
is right about 65 % of the time as well (it was 75 to 80 % in moles).

## Named slips

- Minted in `stoichiometry`: ratio turned over, ratio left out, grams put into the ratio, coefficient used again on the molar mass;
  a gas measured in liters given a molar mass (the third wrong road of `sto.gas`).
- Minted in `limitingReactants`: limiting picked by grams, by moles, or as the one that makes more; product from the reactant left over;
  the two yields added; used given as left; the wrong substance subtracted; percent yield upside down; yield compared with the reactant;
  the theoretical yield given as the mass collected.
- Used again: `rx_element_unbalanced`, `rx_not_lowest`, `mo_molar_mass_inverted`, `mo_atomic_mass_for_molar`, `mo_stopped_at_moles`,
  `mo_molar_volume_inverted`, `mo_diatomic_single`, `mo_stp_misapplied`, `at_percent_not_decimal`, and the significant-figure slips.
- All new ones belong to The Arrow Juggler, whose family line got one clause (`src/components/monsters/species.ts`).

## Decisions

- **Two slips, one number.** One chlorine atom for Cl₂ and the coefficient of 2NaCl used twice both halve the answer. Nobody can tell which she
  did, so the note names both ("That number comes from ..., or from ..."); `numberPart` in `write.ts` writes it for any two slips that
  meet. The single atom is listed before the coefficient, so it gives the mistake its name.
- **An earlier answer typed again always has its name**: the used amount as the leftover (`lr.excess` c), the theoretical yield as the mass
  collected (`lr.yield` b). A draw where it would fall on a 5 (12.5 cut to two figures) is drawn again.
- **Percent yield weighs the fuel, never the oxygen**, when something burns: with too little oxygen the printed equation would not hold. The
  two limiting types still let O₂ run out before a fuel, as the spec's pool has it and as textbooks do.
- **The 22.4 question.** "Which substance may use 22.4 L/mol?" with formulas as choices can be answered without the problem (O₂ is a gas). She
  chooses between four roads of the same shape instead; only the two substances and their units decide.
- **Which reactant.** The choices read "N₂ runs out first" and "H₂ runs out first", not substance names.
- **Each lesson has its own cards.** `limitingReactants` repeats the road and the calculator card as `lr-road` and `lr-keys`, because a lesson opens only its own.
- **"The other reactant" is not named** in the question about the leftover: its name would answer the part before it.
- **A slip whose next digit is a 5** is named, but the kit keeps it apart from the `traps`, in `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was. Only an exact half has no name, since it can honestly be written two ways. (Until 2026-12-24 none of these slips had one.) Six slip values
  of the spec's hand cases are of this kind (36.77, an exact half, and 28.0 in the first lesson; 34.1, 62.5, 8.11 and 118 in the second).
  The right answers all agree with the spec.
- **No answer is a whole number padded with zeros** (1120 for three figures), and every answer is the same whether she carries the rounded moles,
  one digit more, or everything, and with the printed or the unrounded atomic masses.
- **Grams of a gas** are asked, as the spec's own nitrogen case does; water, SO₃ and butene are never measured in liters.
- **Amounts stay lab-sized**: at most 400 g given (500 g for the second reactant and a theoretical yield). The spec's 5 moles would have allowed 1.5 kg.
- **A pair one to one** comes up in at most 30 % of straight-through draws and never in a guided one, where the first step would print the second's answer.
- `solve.testkit.ts` is a small chemist for the tests only: it reads the printed text, has its own atomic masses and balances the equation itself.

## Tests

`<vitest>` is `node node_modules/vitest/vitest.mjs run`, always with `--maxWorkers=2`. No server and no browser was started.
After the last edit under `src`:

- `npm run typecheck`: exit 0.
- `<vitest> src/content/lessons/stoichiometry src/content/lessons/limitingReactants`: 95 of 95 passed, 137 s for both together with other work running on the laptop.
- the same with `SWEEP=1` (2000 seeds a type): 95 of 95 passed, 679 s.
- `<vitest> src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 10 files, 73 of 73 passed (four files whose workers timed out at the start were run again on their own).

**Test time.** Still over the one-minute target. The lessons' own sweeps are gone: what the spec promises about the draws is checked inside
`solveAgain`, on the 300 problems the contract has drawn already. What is left is the kit's gate on 300 seeds a type (reading numerals in
`leaks.ts` and `sigfigs/parse.ts` is the largest share). Getting below a minute means fewer seeds or a faster gate, both in the kit.

The spec's 24 hand cases are tests, and every type is solved again from the printed words. There, on every problem, one atom's mass for a
two-atom element must be named, and so must an earlier answer typed again.
