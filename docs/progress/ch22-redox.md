# ch22-redox: Chapter 22, oxidation and reduction

One chemistry module on the parts kit, `redox`, built from `chem-ch22-redox.md`. Status: built, checked by a second person, corrected and committed (2026-12-24).

## What she gets

- `ox.number`: the oxidation number of one element in each of three species (free elements, single-atom ions, compounds, polyatomic ions, and the two exceptions H₂O₂ and NaH).
- `ox.change`: a balanced equation. The element oxidized, the element reduced, the oxidizing agent, the number of electrons that move, and then whether a second equation is redox. 32 redox equations, 12 swaps.
- `ox.half`: two unbalanced changes in acid. Which one is the reduction (or the oxidation), then one of them balanced: main element, H₂O, H⁺ and e⁻, and the side of the electrons.
- `ox.balance`: a whole ionic equation, 90 % in acid and 10 % in base. Electrons gained, electrons lost, every coefficient. 62 pairs in acid, 4 in base, either substance first. The worked answer shows how many H⁺ and H₂O cancel, and in base what the added OH⁻ make.

Seven rule cards: `ox-numbers`, `ox-words`, `ox-agents`, `ox-count`, `ox-half`, `ox-join`, `ox-base`. Their examples use V₂O₅, VO₂⁺, IO₃⁻, Ni, sodium peroxide and lithium hydride, which no problem uses. `ox-numbers` also opens from `ox.change` and `ox.half`, whose hints ask for oxidation numbers.

## Slips

Sixteen new ones, all in The Electron Hoarder's family.

- The spec's fourteen: `ox_ion_charge_ignored`, `ox_total_for_group`, `ox_sign_flipped`, `ox_element_not_zero`, `ox_peroxide_oxygen`, `ox_oxidized_reduced_swapped`, `ox_agent_swapped`, `ox_electrons_per_atom`, `ox_double_is_redox`, `ox_hydrogen_equals_water`, `ox_electrons_from_atom_only`, `ox_electrons_wrong_side`, `ox_atoms_only`, `ox_electrons_unequal`.
- One more, `ox_charges_compared`: electrons counted from the two printed charges alone (MnO₄⁻ to Mn²⁺ read as three). Without it, most wrong electron counts had no name.
- And `ox_unchanged_atoms_counted`: every atom of the element counted, although some keep their number (4 for MnO₂ + 4HCl, and for Na, K or Ca with water). The worked answer of these four rows says which atoms stay as they were.
- Reused: `rx_not_lowest` (by the kit), and `rx_element_unbalanced` for 1 and 1 on part b of `ox.half`, where a fixed value is enough.

## Decisions

- `balanceIonic` was not written: `ownReaction` in `src/content/chemistry` already balances atoms and charge. The lesson joins half-reactions, and the tests hold every pair to `ownReaction` (72 pairs, 67 good, the 5 refused ones by name, largest coefficient 16) and to a third solver in the test file.
- `ox.change` has 32 equations, not about 16: every single replacement and every combination of two elements of the chapter 11 table, methane, and five of its own.
- `ox.number`: free elements also include Cl₂, Cu and Na. A metal alone is printed with its state, Fe(s), because "Fe in Fe" reads badly. The three answers of a problem always differ, and there is at most one free element and one exception; otherwise the kit would find one answer in the worked line of another.
- The hint of `ox.number` does not say that a free element is zero (the spec had it): it would answer that part. The card says it.
- `ox.change`: the worked lines of a and b give the numbers in words ("plus two"), because the digit is often the answer to d. The reactants of part c are in random order; in the order of the equation the second one was right in 82 % of the problems.
- `ox.half` d says "Left, with MnO₄⁻", so that the choice does not hang on the words left and right alone.
- `ox.half` draws Cr₂O₇²⁻, I⁻, C₂O₄²⁻, SO₂, H₂S and H₂O₂ more often, so that not every answer is 1 and 1, or 0, 0 and 2. `ox.balance` draws Fe²⁺ and Ag twice as often, so that one electron comes up more.
- `ox.balance` a: a slip that would equal the answer to b is left out.
- Part c of `ox.half`: a slip in one box is recognised whatever the other boxes hold.
- Eight exceptions in the contract, each with its reason: `ox.number` a to c, `ox.change` d, `ox.half` b and c, `ox.balance` a and b. The spec did not list `ox.half` b.
- `ox.balance` never pairs Ag with ClO₃⁻ or BrO₃⁻: AgCl or AgBr would settle out of the solution the equation describes.
- The card on oxidation numbers no longer gives aluminum: Al₂O₃ is one of the problems, and the oxygens settle it. The card says instead that an ion keeps its charge inside a salt, which covers AlCl₃.
- A free Fe or Cu names both of its common charges as the slip.

## Shared files

None.

## Tests

After the last edit of the lesson (2026-12-24):

- `node node_modules/vitest/vitest.mjs run src/content/lessons/redox --maxWorkers=2`: 75 of 75 passed, 53 s of test time.
- `SWEEP=1` with the same command (2000 seeds a template): 75 of 75 passed, 258 s.
- `node node_modules/vitest/vitest.mjs run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters --maxWorkers=2`: 89 of 89 passed.
- `npm run typecheck`: exit 0.

Nearly all of the time is the 300 seeds a template in the kit's gate.

Not run: the whole suite. Not looked at: the lesson on a phone screen, above all the row of coefficient boxes in `ox.balance`.
