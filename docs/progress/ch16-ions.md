# Chemistry chapter 16, second half: colligative properties and net ionic equations

Two lessons on the parts kit: `src/content/lessons/colligative/` (order 8.976, prefix `co`) and `src/content/lessons/netIonic/` (order 8.977,
prefix `ni`). Molar masses, rounding and balancing come from `src/content/chemistry`, the wording helpers from the lessons `stoichiometry` and
`solutions`. Three small things changed in the kit, see “After the check”.

## What she gets

The shares are counted over 300 problems of each type.

| problem type | asks |
|---|---|
| `co.rank` Comparing solutions | how many particles one unit of each of three solutes gives; then which solution has the highest boiling point (33 %), the lowest freezing point (32 %), the highest freezing point (22 %) or the lowest vapor pressure (13 %) |
| `co.change` How far does it move? | the particles from one unit (60 %) or the molality from grams (40 %); then the size of the change; then the new freezing point (50 %) or boiling point (50 %) with its sign |
| `co.molarMass` Molar mass of an unknown | from the change to the molality, the moles, the molar mass. Water freezing (54 %), water boiling (23 %), benzene freezing (22 %) |
| `ni.soluble` Soluble or insoluble? | two compounds, one after the other; then the rule that settles the second one |
| `ni.equation` Mixing two solutions | what falls out; which two ions only watch; the coefficients of the net ionic equation. A precipitate (70 %), nothing at all (19 %), or an acid and a base (10 %) |
| `ni.mass` Reactions in solution | moles from milliliters and molarity; then grams of precipitate (43 %), the molarity in a titration (33 %) or the milliliters of the other solution (23 %) |

Eight cards: `co-count`, `co-shift`, `co-mass`, `co-vapor`, `ni-rules`, `ni-three`, `ni-charge`, `ni-ml`.

## Named slips

- `colligative`: a salt counted as one particle; solutions ranked by molality alone; the other end of the row picked; the constant for boiling used
  for freezing (or the reverse); the new point moved the wrong way; the change given as the new point; the change multiplied by K instead of divided; a
  molality taken for the moles.
- `netIonic`: the exception in a rule missed; everything taken to dissolve; the wrong product called a solid; the ions that react called spectators; both ions
  of one starting salt called spectators.
- Used again: `aq_molecule_splits`, `aq_polyatomic_split`, `sn_ml_not_l`, `sn_grams_not_kg`, `sn_molarity_inverted`, `sn_dilution_flipped`,
  `sto_ratio_left_out`, `sto_ratio_flipped`, `mo_stopped_at_moles`, `mo_molar_mass_inverted`, `nm_charges_unbalanced`, `nm_crisscross_reversed`,
  `nm_not_lowest_ratio`, `rx_not_lowest`.
- The `co_` ones belong to the species `mole`, the `ni_` ones to `bonding`. Their `family` lines got one clause each (`src/components/monsters/species.ts`).

## Decisions

- **Ids.** The spec's new `sn_` and `aq_` ids are `co_` and `ni_` here: the registry gives each lesson its own prefix, and the kit's tests insist on it.
- **mol/kg and mol/L are printed, not m and M**, as in the lesson before. Under the constants stands what °C/m means.
- **Both water constants are always printed**, so choosing the right one is part of the question. That is why the mix-up has a name in `co.molarMass` too.
- **No short cut in `co.rank`.** Going by the molality alone, or by the particles alone, gets the right answer in 24 % and 48 % of the problems.
- **Every solute has a cap for cold and for hot water**, below what water can hold.
- **Benzene's constant (5.12 °C/m) lives in the lesson**, because `chemistry/constants.ts` has none.
- **The ionic equation with everything in it stands in the worked answer of part c.** After part b it would give c away. The spectators are struck through and also named in words.
- **Exactly one of the four rules fits.** Potassium sulfate is settled by two rules, so no such salt is asked about.
- **The last question of `ni.soluble` has no named slip**, as in the spec. The note says what the right rule must do.
- **Left out of every mixture**: borderline salts (such as PbCl₂, CaSO₄, Ca(OH)₂, Ag₂SO₄), salts that fall apart in water (such as AgOH, Al₂S₃),
  ammonium with a hydroxide, two solids at once, and magnesium with ammonium and phosphate, which form a different solid.
- **An excess of hydroxide never meets Al(OH)₃, Zn(OH)₂ or Pb(OH)₂** in the grams problems. It would dissolve them again.
- **Acids**: HCl, HNO₃ and HI. H₂SO₄ only comes up in titrations, with the balanced equation printed.
- **Every printed step follows from the printed number before it** in `ni.mass`, and not only the last answer.
- **Two charges of the same size.** For Cu²⁺ and S²⁻, the answer 2, 2, 1 has the name `nm_not_lowest_ratio`.
- **A slip whose next digit is a 5** is named, but the kit keeps it apart from the `traps`, in `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was. Only an exact half has no name, since it can honestly be written two ways. (Until 2026-12-24 none of these slips had one.)

## After the check

A second person tested the lessons and found eight things. All eight were reproduced by a test that failed, and fixed.

- **Kit, `parts/number.ts`:** a number with its unit °C is read (“1.51°C”, “1.51 C”, “1.51 degrees C”). This also helps the other lessons with °C.
- **Kit, `parts/grade.ts`:** on a measured part without `signed`, the right size with a minus sign gets a note about the sign and costs no attempt. Any other
  number with a minus is judged as the number itself.
- **Kit, `parts/grade.ts`:** a number that rounds to the answer but has too many digits is told so, also when it was worked out from rounded values. Before,
  she was sent back to a method that was right.
- **`co.change`, `co.molarMass`, `ni.mass`:** no answer lies exactly halfway between two numbers when it is worked out from the printed values (`noTie`).
- **`co.rank` a:** the note first asks whether each one is a salt or a molecule.
- **`ni.soluble`:** a hydroxide is no longer called a salt, also not in the first rule (“Compounds with Na⁺ …”), the cards and the notes.
- **`ni.equation`:** for Al(OH)₃, Zn(OH)₂ and Pb(OH)₂ the hydroxide goes into the metal salt, never the other way around.
- **`ni.mass`:** a titration takes at most 49 mL, because a buret holds 50.

## Tests

`<vitest>` is `node node_modules/vitest/vitest.mjs run`, always with `--maxWorkers=2`.

- `npm run typecheck`: exit 0.
- `<vitest> src/content/lessons/colligative src/content/lessons/netIonic` with `SWEEP=1`: 99 of 99 passed, 241 s.
- `<vitest> src/content/parts src/content/chemistry src/content/lessons src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 2420 of 2420 passed
  in 34 files. The kit changes break no other lesson that was here at the time.

The spec's hand cases are tests, and all six types are solved again from the printed words, with a solubility table, charges and atomic masses typed separately.
Thirty problems of each type were printed and read.

## Open

- **Nobody has seen these lessons on a screen.** No server and no browser was started. Worth a look: the struck-through ions, and the long rules as choices on a phone.
- **Test time.** `colligative` takes about 40 s and `netIonic` about 50 s when little else runs. Nearly all of it is the kit's gate on 300 seeds.
- **`ni.mass` draws 5.7 times for each problem** on average (5.8 after the check), because its numbers have to come out clean at every step. The kit allows 25.
- **"KCl = 2" beside "NaCl: 2".** The kit writes an equals sign after a label of three letters or fewer.
