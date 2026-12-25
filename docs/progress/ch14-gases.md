# Chemistry chapter 14: gases

Two lessons on the parts kit, in unit `ch14`: `src/content/lessons/gasLaws/` (order 8.972, prefix `gas`) and
`src/content/lessons/idealGas/` (order 8.973, prefix `ig`). Molar masses, R, 760 mmHg, 22.4 L/mol and the rounding come from
`src/content/chemistry`; reactions and the road from grams to moles come from the `stoichiometry` lesson. Nothing was added to the kit.

## What she gets

| problem type | asks |
|---|---|
| `gas.law` Two at a time | direct or inverse first, then (where a new temperature is given) that temperature in kelvin, then the new value. Boyle 45 %, Charles 21 %, Gay-Lussac 17 %, Avogadro 17 %; in 30 % of the temperature laws the new temperature is asked, in °C. No story says which way the asked quantity goes. A before and after table |
| `gas.combined` Everything changes at once | old temperature in kelvin, then V 40 %, P 35 % or T 25 % (T also in °C). In 25 % the two pressures have different units |
| `ig.ideal` PV = nRT | which R fits and how it is used, then the temperature in kelvin or the moles from grams, then n 30 %, V 25 %, P 25 % or T 20 % |
| `ig.molarMass` Weighing a gas | 55 %: moles, molar mass and which of three gases it can be; 45 %: the density of a named gas |
| `ig.stoich` Gas from a reaction | grams of a solid or liquid to liters away from STP (70 %), and liters back to grams (30 %) |
| `ig.dalton` Partial pressures | the missing one of three (30 %), a gas over water and its moles (40 %), a share by moles or grams (30 %) |
| `ig.graham` Which gas spreads faster? | which one, how many times as fast, then the time of the slower one or the molar mass of an unknown gas |

## Named slips

- `gas_`: Celsius left in a gas law, 273 subtracted, the relation turned over (in `gas.combined` each ratio on its own: temperature, pressure, volume), one of the changes left out, kelvin given for °C.
- `ig_`: the wrong R, mmHg used with 0.08206, PV = nRT solved upside down, moles over grams for the molar mass, water vapor kept, water
  vapor added, partial pressures added, pressure split evenly, one gas compared with the other instead of with all, a share by grams, the
  square root left out, Graham's ratio turned over.
- Used again: `mo_stp_misapplied`, `mo_molar_mass_inverted`, `mo_diatomic_single`, `mo_subscripts_ignored`, `mo_atomic_mass_for_molar`, and the `sto_`
  slips for the mole ratio.
- All new ones belong to The Unit Smuggler, whose family line got one clause (`src/components/monsters/species.ts`; committed with chapter 12).

## Decisions

- **Ids.** A lesson can only declare slips with its own prefix, so the spec's `gas_` slips that only the second lesson uses are `ig_` here.
- **Kelvin parts** are asked to the nearest whole; the 273.15 answer is right too.
- **Both values of R and 760 mmHg are printed on every PV = nRT problem.** Printing one would answer the first part. `ig.stoich`, where all pressures are in atm,
  prints the two values of R only.
- **A pressure that is asked for has its unit in the prompt**, because "which R" comes before the question that names it.
- **"Times as long", "times as fast"**, never "times as slow".
- **Every gas is a gas.** Propane, chlorine, ammonia and sulfur dioxide are not drawn cold or under high pressure, where they would be liquid.
- **"By itself"** is said of the gas whenever another gas comes out of the reaction too, water vapor included.
- **Fluorine** is left out, as chapter 11 keeps it for its rule cards. Helium is never a density problem.
- **A slip whose next digit is a 5** is named, but the kit keeps it apart from the `traps`, in `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was. Only an exact half has no name, since it can honestly be written two ways. (Until 2026-12-24 none of these slips had one.) Eight slip values of the spec's hand cases
  are of this kind: 6.50 in the first lesson; 0.0626, 1.54, 5.21, 0.0675, 13.9, 0.429 and 6.16 in the second. The right answers all agree with the spec.
- **A slip next to a square root or a share from grams** is held by the kit to the decimal place of the answer, not to its figures: 9.83 s beside 214 s became
  "10." and was not known again. `knownSlips` draws again then (about 1 in 1000 seeds of `ig.graham`).
- **The main slip of a type always has its name**, so numbers on which it would be a tie are not drawn: the pressure split evenly in every share problem,
  grams put into the mole ratio and 22.4 L/mol in every `ig.stoich` problem.
- **Away from STP means visibly away**: RT/P differs from 22.4 L/mol by at least 2 % in `ig.stoich`, so 22.4 never leads to the right answer.
- **"Everything changes" means by a tenth or more**: in `gas.combined` no pressure or volume that is told moves by less than 10 %.
- **`gas.law` stories are neutral** about the quantity that is asked: the plunger "is moved", the temperature "is changed", a valve lets gas "in or out". Together
  with the printed numbers, "the balloon stretches" or "the gas is heated" answered the first part.
- **Avogadro with only the added amount** gets the note of a wrong answer, not a slip of its own.
- **One-to-one reactions** come up in 22 % of `ig.stoich`. There, grams put into the ratio give the printed grams, and that is named all the same.

## Tests

`<vitest>` is `node node_modules/vitest/vitest.mjs run`, always with `--maxWorkers=2`. No server and no browser was started.

After the last edit of the code:

- `npm run typecheck`: exit 0, no errors.
- `<vitest> src/content/lessons/gasLaws src/content/lessons/idealGas`: 115 of 115 passed, 99 s for the two together. `idealGas` alone is still over the one minute a
  lesson should take: five problem types, and most of the time is the kit's own check of 300 seeds a type.
- `SWEEP=1 <vitest>` on both folders (2000 seeds a type): 115 of 115 passed, 612 s.
- `<vitest> src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 83 of 83 passed in 10 files.

The spec's hand cases are tests, and every type is solved again from the printed words. Thirty problems of each type were printed and read. What that
changed: the unit of an asked pressure moved into the prompt, liquid propane went out, "a piston holds" became a cylinder with a locked piston, the balloons
that leak through their rubber became balloons with a tiny hole (rubber lets carbon dioxide through faster than its mass says), and `ig.stoich` tells its story three ways.

## After the check

A second person played the lessons and proved eight points. All eight are fixed, seven of them with a test that failed before (the eighth, two sentences of `ig.graham`,
got a test of its wording): the two slips that had no name on a third of the problems, 22.4 L/mol passing as right, the pressure and volume ratios turned over in
`gas.combined`, volumes that hardly changed there, the balloon question nobody answered in `ig.molarMass`, the `gas.law` stories that told both directions, and the
two sentences. The new tests look at all 300 problems that the standard tests have drawn already, so they cost no time.
