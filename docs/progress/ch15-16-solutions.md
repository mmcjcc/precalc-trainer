# Chemistry chapters 15 and 16: water, solubility and concentration

Two lessons on the parts kit: `src/content/lessons/aqueous/` (order 8.974, prefix `aq`) and `src/content/lessons/solutions/` (order 8.975,
prefix `sn`). Molar masses, rounding and measured answers come from `src/content/chemistry`; `numberPart` and `cleanAnswer` come from the
`stoichiometry` lesson. Nothing was added to the kit.

## What she gets

The shares are counted over 300 problems of each type.

| problem type | asks |
|---|---|
| `aq.ions` Splitting into ions | strong, weak or nonelectrolyte first. A salt (46 %): how many of each ion, then the moles of ions. Molecules (37 %): the moles of dissolved particles from grams. A weak acid or base (16 %): the first question only |
| `aq.mixtures` Mixtures and solvents | solution, colloid or suspension from two or three observations; then water or hexane for a new solute; then why |
| `sn.curve` Reading solubility | off a graph (57 %) or a table: the most that dissolves in her amount of water; unsaturated, saturated or supersaturated; grams of crystals after cooling |
| `sn.henry` Gases under pressure | warmer or colder water first, then the new solubility (57 %) or the pressure that is needed |
| `sn.percent` Percent solutions | by mass (50 %) or by volume; then the solute in another bottle; in three quarters of the mass problems the water in it too |
| `sn.molarity` Molarity | moles, then the molarity (43 %), the grams to weigh out (33 %), or the volume to pour (23 %) |
| `sn.dilution` Diluting a stock solution | the stock needed (43 %), the new molarity (33 %) or the final volume (23 %); then the water that goes in |
| `sn.molality` Molality | moles, then the molality (63 %) or the grams (37 %) |

Ten cards, the ten of the spec: four in `aqueous`, six in `solutions`.

## Named slips

- `aqueous`: a molecule split into ions or atoms; a weak acid or base taken for a strong one; a salt kept in one piece; a polyatomic ion
  taken apart; colloid and suspension mixed up; a mixture that scatters light called a solution; a solute put into the liquid unlike it.
- `solutions`: the number for 100 g of water kept; what stays dissolved given as the crystals; the saturation words the wrong way round; a gas
  treated like a solid; Henry's law upside down; mL not turned into L; grams used as moles; molarity upside down; the volume (or the
  water) left out; a dilution upside down; the total volume given as the water; the whole solution used in a molality; grams of water not turned into kilograms.
- Used again: `mo_percent_part_over_part`, `at_percent_not_decimal`, `mo_molar_mass_inverted`, `mo_stopped_at_moles`, `mo_subscripts_ignored`.
- The new `aq_` ones belong to the species `bonding`, the `sn_` ones to `mole`. Their `family` lines got one clause each (`src/components/monsters/species.ts`).

## Decisions

- **The prompt does not betray the kind of solute.** "0.150 mol" for salts and "63.1 g" for sugars would answer the first question. The amount and
  the atomic masses stand in the later questions, and how many questions follow is not shown before the first answer.
- **Four reasons in `aq.mixtures` c, not three.** Ions and polar molecules are separate choices, so "water" in b does not settle c. Size is not a choice; the wrong-answer note deals with it.
- **The mixture never gives away the solvent.** Salt water is not followed by sodium chloride, nor sugar syrup by glucose.
- **mol/L and mol/kg are printed, not M and m.** M already stands for the molar mass in this course, and m for a mass.
- **Two slips, one word.** With 50 g of water, comparing with the 100 g number can lead to the same wrong word as mixing up the words. The note then names both.
- **How close is close enough on a curve.** A graph allows 2 g for 100 g of water, scaled to her water. In a table nothing is estimated, so there only
  rounding is allowed: 0.5 g on the answer (the spec says 1 g for 100 g of water, which let real arithmetic errors through).
- **A misreading is never graded right.** `temperaturesFor` and `coolingsFor` leave out every draw where a number copied off the figure, another salt
  of the same figure, or the same salt 10 °C away lies within the tolerance. On a graph, potassium chlorate (3, 5, 7 g at 0, 10, 20 °C) is therefore only
  drawn beside the others and never asked about. In a table it is.
- **Saturated on a graph.** The hint says in grams, for this amount of water, how far off her limit may come out. The note for a full solution called
  something else names both causes: the number for 100 g of water, or a reading that was a little off.
- **The electrolyte card names no solute that a problem asks about**: HBr, HClO₄, LiOH and Ca(OH)₂. A test holds it to that.
- **An alcohol's OH.** Someone who calls ethanol an electrolyte may have taken its OH for hydroxide. The note says there is no metal in front of it.
- **Realistic amounts.** Gas solubilities are near the real ones, and every solute has a cap well below what water can hold. No sentence tells her to pour water into a strong acid.
- **A slip whose next digit is a 5** is named, but the kit keeps it apart from the `traps`, in `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was. Only an exact half has no name, since it can honestly be written two ways. (Until 2026-12-24 none of these slips had one.) Two slip values of the spec
  are of this kind: 8.70 (8.6957) in percent, and 0.770 (0.7695, an exact half) in molarity. All right answers agree with the spec.
- **Below 1 % the note changes.** Multiplying by 0.920 itself does not give more solute than solution, so the note does not claim it.
- **The water in a percent problem** is asked in 38 % of all of them (the spec says 50 %). It is only asked by mass, where it is asked three times out of four.

## Tests

`<vitest>` is `node node_modules/vitest/vitest.mjs run`, always with `--maxWorkers=2`. No server and no browser was started, so nobody has
looked at the curves on a screen yet. All of this ran after the last edit under `src` in these two lessons:

- `npm run typecheck`: exit 0.
- `<vitest> src/content/lessons/aqueous`: 33 of 33 passed, 56 s.
- `<vitest> src/content/lessons/solutions`: 84 of 84 passed, 100 s with other work on the laptop, 71 s in a quieter run just before.
- both with `SWEEP=1`: 117 of 117 passed, 418 s.
- `<vitest> src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 91 of 91 passed in 10 files.

The spec's 33 hand cases are tests, and all eight types are solved again from the printed words. There, an earlier answer typed again in the next question
must have its name (`sn.molarity`, `sn.dilution`, and the grams in `sn.molality`), and in `sn.curve` every number copied off the figure, every other salt
and every neighboring temperature must be graded wrong.

## Open

- **Test time.** `solutions` is over the one-minute target. It has six types, and nearly all of the time is the kit's gate on 300 seeds each. Getting
  below a minute means fewer seeds or a faster gate, both in the kit.
- **Slips whose next digit is a 5.** The kit (`measuredPart` in `parts/grade.ts`) leaves them without a name even when more digits follow and only one
  rounding is possible: 1165.29 for `mo_molar_mass_inverted` is one. Roughly 5 to 15 % of the slip values lose their name that way. It would be a change for all lessons.
  Since 2026-12-24 the kit names them through `moreTraps`: only an exact half goes without a name, and the `traps` the lessons draw by are as before.
