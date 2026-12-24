# ch19-equilibrium: Chapter 19, equilibrium and solubility

Two chemistry modules on the parts kit, `equilibrium` and `solubilityProduct`, built from `chem-ch19-equilibrium.md`. Status: built, checked by a second person, and all ten of the checker's findings fixed (2026-12-24). Not yet looked at in a browser.

## What she gets

`equilibrium`, "Chemical equilibrium":

- `eq.expression`: she builds K from an equation (each substance on top, on the bottom or left out, with its exponent), then says which side a given K favors. Somewhat over half have a pure solid or liquid.
- `eq.constant`: K from a table of concentrations at equilibrium, or (about a quarter) a missing concentration from K. Then what the size of K says.
- `eq.table`: a starting amount and one measured product. How much reacted, what is left, and K. The table fills in as she goes.
- `eq.quotient`: Q of a mixture, and which way the reaction runs.
- `eq.shift`: one change (heat, amount, volume, catalyst, more solid). Which way the equilibrium shifts, and what happens to K.

`solubilityProduct`, "Solubility equilibrium":

- `ks.ksp`: Ksp from a measured solubility: the two exponents, the doubled ion where there is one, and Ksp.
- `ks.solubility`: the solubility in pure water, the solubility beside a common ion, and another compound that would hold the solid back too.
- `ks.precipitate`: two solutions are mixed. Each ion after the dilution, Q, and whether a solid forms.

Twelve rule cards: `eq-expression`, `eq-size`, `eq-table`, `eq-quotient`, `eq-shift`, `eq-heat`, `eq-k-temperature`, `ks-ksp`, `ks-solubility`, `ks-common`, `ks-dilution`, `ks-precipitate`.

## Slips

Thirty-seven, all in The Arrow Juggler's family.

- `equilibrium`, 21: the spec's sixteen, and `eq_coefficient_twice` (coefficient and exponent both used), `eq_shift_missed` ("No shift" when there is one), `eq_gas_miscounted` (a solid counted among the gases), `eq_k_stuck` (K kept after a change of temperature), `eq_k_against_shift` (K moved the wrong way).
- `solubilityProduct`, 16: the spec's ten, and `ks_charge_as_exponent`, `ks_ion_halved`, `ks_four_outside_root`, `ks_known_ion_doubled`, `ks_no_shared_ion`, `ks_wrong_volume`.

The new ones are there so that every wrong button and each likely wrong number has a name.

## Decisions

- The size of K follows real chemistry: the direction in which an equation is printed goes with the K it gets. About half of the equations in `eq.expression` are therefore reversed, not the spec's 40 %.
- `eq.expression` has three more reactions with solids or a liquid (coke and CO₂, sodium hydrogen carbonate, mercury(II) oxide).
- `eq.table` asks for parts a and b to three decimal places, like its table, and takes no slack. The breakdown of PCl₅ is only a hand-worked test: with 1:1 coefficients the first answer is a number the problem prints. The breakdowns of NH₃ and CH₃OH were added.
- The rule about K and temperature has its own card, so nothing she can open in part a of `eq.shift` answers part b. Notes and lessons there avoid the words of the choices of part b.
- `eq.shift` b asks how K compares "with what it was before", not "at the new equilibrium": a catalyst makes no new one.
- `ks.*` says "solid", never "salt", because magnesium hydroxide is among them.
- `ks.ksp` asks for the exponents first, as two boxes.
- `ks.solubility` c does not use NaNO₃, KNO₃ and LiNO₃ as the wrong choices, as the spec has it: they would never be right. The three compounds come from sixteen fixed sets (`SETS`). Each set serves solids with different right answers, and none of its compounds is right in more than half of its problems. Someone who knows only the three names, and even the whole table by heart, is right 48 % of the time at most (guessing: 33 %). Tested on the table and on the problems.
- For this reason lead(II) sulfate and calcium carbonate are not drawn in this template (they are in the other two), and Pb(NO₃)₂ is not a choice: no balanced set exists for them. The nine solids do not come up equally often, from 6 % (silver chromate) to 15 % (magnesium hydroxide).
- Ca²⁺ stands as a wrong choice beside Mg(OH)₂ and BaSO₄, and Ba²⁺ beside CaF₂. There is too little of the other ion for a second solid; the test works this out.
- `eq.table` a also takes the change with a minus sign, because the table on the same screen writes it so.
- `eq.expression` b and `eq.shift` b have their own words for a K with no bottom or with a bare one on top.
- `ks.precipitate` c: when the sum of the two concentrations rounds to the larger one, the note says what the number is, not that she added.
- `ks.*` draws a problem only when all of its slips can be told apart after rounding (`clearPart` and `allClear` in `solids.ts`), so a note is never about another slip that rounds alike.
- Mixtures in `ks.precipitate` have concentrations that come out exactly to two figures. Q is at least three times Ksp or at most a third of it, and Yes and No come equally often.
- Two exceptions in the contract: `ks.ksp` a (only three pairs of exponents) and `ks.solubility` a (one value for each of ten solids). The number 4 is allowed on the solubility cards, because the rule itself holds it: 4s³.

## Shared files

`src/content/parts/number.ts`, with six new tables in `grade.test.ts`:

- `matchesSlip`: a slip that keeps fewer than two figures at the answer's last place is compared at its own first two. Before, 0.00012 for 0.0012 was called "you took the square root" (8.4 × 10⁻⁵), and so was every other tiny number.
- `judgeDecimal`: where significant figures are asked, her number is rounded to that many of its own figures. Before, 9.5 × 10⁻⁶ passed for 1.0 × 10⁻⁵.

## Tests

After the last edit (2026-12-24):

- `SWEEP=1 vitest run src/content/lessons/equilibrium src/content/lessons/solubilityProduct`: 139 of 139 passed.
- The same without SWEEP, together with `lessons.test.ts` and the fifteen other lessons that have rounded answers (for the change in the kit): 1175 of 1175 passed. The two lessons took 54 s and 37 s.
- `vitest run src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 142 of 142 passed.
- `npm run typecheck`: exit 0.
- All of `src/content/parts`: 1742 of 1742 passed. The kit has not changed since.

Not run: the whole suite. Not looked at: the lessons in a browser.
