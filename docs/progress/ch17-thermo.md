# Chemistry chapter 17: thermochemistry

Two lessons on the parts kit: `src/content/lessons/heatFlow/` (order 8.978, prefix `th`) and `src/content/lessons/enthalpy/` (order 8.979,
prefix `he`). Atomic masses, constants and measured answers come from `src/content/chemistry`; `numberPart`, `massNear` and `coin` come from the
`stoichiometry` lesson. The kit got one small option (see "After the check").

## What she gets

The shares are counted over 300 problems of each type.

| problem type | asks |
|---|---|
| `th.specific` Heat and temperature | absorbed or released first; then q (33 %), the final temperature (26 %), the mass (23 %) or the specific heat (17 %) |
| `th.calorimeter` The coffee cup | a hot metal in water (50 %): heat of the water, ΔT of the metal, its specific heat. Or a solid that dissolves (50 %): q of the solution, moles, ΔH in kJ/mol with its sign |
| `th.phase` Energy through a phase change | two or three steps up or down the heating curve, a q with a sign for each step, then the total. The curve is drawn |
| `he.equation` Heat in the equation | what the sign of ΔH says; then the heat for some grams (63 %) or the grams for some heat (37 %) |
| `he.hess` Hess's law | what each of two (57 %) or three equations contributes, or what has to be done to it; then ΔH of the target |
| `he.formation` Heats of formation | the sum for each side, then ΔH (77 %); or a missing heat of formation from ΔH (23 %) |

Eight cards: five in `heatFlow`, three in `enthalpy`.

## Named slips

- `heatFlow`: the sign turned; a temperature used where its change belongs; the change given as the final temperature; joules for kilojoules; a
  fraction upside down; the ΔT of the water used for the metal, or the other way round; the solid left out of the mass; grams used with a heat per
  mole; fusion and vaporization swapped; a step of the path left out; the specific heat of another state.
- `enthalpy`: the coefficient ignored; the word and the side of the heat not going together; an equation turned around without its sign; an equation
  multiplied without its ΔH; reactants minus products; products plus reactants; the other state of water.
- Used again: `th_sign_flipped`, `th_per_gram`, `mo_stopped_at_moles`, `mo_molar_mass_inverted`, `mo_diatomic_single`, `sto_ratio_flipped`.
- All new ones belong to the species `units`. Its `family` line got one clause (`src/components/monsters/species.ts`).

## Decisions

- **The registry's prefixes.** The slips of the second lesson are `he_...`, as `src/shared/lessons.ts` has it, also where the spec writes `th_...`.
- **One list of heats of formation**, `enthalpy/facts.ts`, with the values of the spec. ΔH of every equation is worked out from it in whole tenths, so no
  two problems disagree and no ΔH is typed by hand. Chapter 20 should import it.
- **The multipliers of Hess's law are worked out too.** A set is only a target and the equations that lead to it. The code finds ±½, ±1, ±3/2 or ±2, and a
  test adds every set up again, substance by substance.
- **ΔH from a table is asked to the tenth** (`decimal`, one place), not as a rounding task: −787 for −787.0 is taken as right with a note.
- **"Use it as printed" is not a giveaway.** An equation that goes in as printed gets the question what to do with it. The same question comes about as
  often for an equation that does change, so the question alone tells nothing.
- **More materials than the spec.** Nickel, zinc, silver, tin, lead and gold in `heatFlow`, more solids that dissolve, and some more equations in `enthalpy`
  (all from the spec's list of substances): with fewer, one answer came up in more than 10 % of the problems. Gold is not dropped into the cup, because
  it has the same specific heat as lead.
- **Solids stay soluble.** Every solid has a cap of grams for each gram of water, well below its limit in cold water.
- **ΔH of dissolving comes out near the table value, not on it**, as in a real cup: −57.5 for KOH, for example.
- **Equations take turns in `he.formation`.** ΔH belongs to the equation, so picked at random one of them came up too often by chance.
- **A side with one compound and coefficient 1 has no question of its own**: its sum already stands in the table. Five equations have only the last question for that reason.
- **Fuels are never printed backwards** in `enthalpy`. An equation is turned around only where the reverse is a sensible reaction.
- **A substance missing from the table** is an element. Half of the tables leave the elements out; the nudge then says what a gap means.
- **−11.0 is not used as an answer of `he.equation`**, nor any other negative number with a last zero after the point.
- **The swapped heat on the way melt, water, boil** has no name in the first step: it is the answer to the boiling step. The note says there are two such heats.
- **A slip whose next digit is a 5** is named, but the kit keeps it apart from the `traps`, in `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was. Only an exact half has no name, since it can honestly be written two ways. (Until 2026-12-24 none of these slips had one.) Six slip values of the spec's own cases are
  of this kind: 4.255 and 0.8126 (`th.calorimeter`), 86.96 and 4.546 (`th.phase`), 0.6535 and 85.46 (`he.equation`).

## After the check

A second person tested the two lessons. All seven findings were real, and all are fixed; each one has a test that failed first.

- **Missing heat of formation**: products + ΔH (or reactants − ΔH) is now named `he_reactants_minus_products`, which is the slip that gives it. A student who
  really adds the two sums gets `he_products_plus_reactants` when a product is missing. When a reactant is missing, that number is the right one with its
  sign turned, and `th_sign_flipped` keeps the name.
- **`th.phase`**: a problem is only used when moles rounded to three or four figures lead to the same heat for melting and boiling.
- **Dissolving**: part a is "q of the liquid in the cup", part c is "ΔH of dissolving". The words "heat of solution" are gone, on the card too.
- **`he.equation`**: with H₂, O₂, N₂ or Cl₂ and a coefficient of 2, the note names both slips that give the number.
- **`th.specific`**: the first part asks which way the heat goes, not what happens to the heat of the sample.

Changed outside the two folders:

- `src/engine/sigfigs/grade.ts`: 10 for 10.0 is told as a missing last zero, also where a counted or defined number would give the same digits.
- `src/engine/sigfigs/mistakes.ts`: an exact number that is used twice is listed once. The practice problems of the module `sigFigs` that look for this mistake skip
  numbers where it only drops a zero, so a few of its seeds may give another problem than before.
- `src/content/parts/number.ts`, `types.ts`: a `decimal` part may say `exact: true`. A last digit that is off is then a wrong answer with "check your
  arithmetic once more", not a free note about rounding. `tenthsAnswer` sets it for all sums in `enthalpy`.
- `src/components/monsters/species.ts`: the clause about heat in the family line of `units`.

## Tests

`<vitest>` is `node node_modules/vitest/vitest.mjs run`, always with `--maxWorkers=2`. No server and no browser was started, so nobody has looked
at the heating curve or the tables on a screen yet. All runs below came after the last edit of the code they test.

- `npm run typecheck`: exit 0.
- `<vitest> src/content/lessons/heatFlow src/content/lessons/enthalpy`: 172 of 172 passed, 64 s for both together. (`LOOK=1` adds one printing test for each type.)
- the same with `SWEEP=1`, 2000 seeds for each type: 172 of 172 passed, 319 s.
- `<vitest> src/content/parts src/engine/sigfigs`: 1749 of 1749 passed.
- `<vitest> src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/content/modules/sigFigs src/engine/atoms src/components/monsters`: 183 of 183 passed.

The spec's hand cases are tests, apart from the six slip values above. All six types are solved again from the printed words: `he.hess` by
elimination, without knowing which multipliers the lesson uses, and `th.phase` as differences on the heating curve. Every equation and every table of
`he.formation` goes through the kit's gate in a test. Thirty problems of each type were printed and read.

## Open

- **Look at it on a phone**: the Hess table has long equations in its middle column.
- **Slips whose next digit is a 5** are not among a part's `traps`; since 2026-12-24 the kit names them through `moreTraps` (exact halves excepted).
