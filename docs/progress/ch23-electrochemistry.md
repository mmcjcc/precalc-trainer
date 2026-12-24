# ch23-electrochemistry: Chapter 23, cells and cell potentials

One chemistry module on the parts kit, `electrochem`, built from `chem-ch23-electrochemistry.md`. Status: built, checked by a second person, corrected and tested.

## What she gets

- `vc.cell`: a picture of a working cell (two beakers, strips, wire with a meter, salt bridge) and the two rows of the potential table. The anode, the way the electrons run, the strip that gains (or loses) mass, and the metal whose side the negative (or positive) ions of the bridge drift to.
- `vc.potential`: two half-cells and their rows. The cathode, E°cell, and the electrons in the balanced equation.
- `vc.react`: a metal in a solution of another metal's ion (75 %) or a halogen in a halide solution (25 %), the balanced equation, and a table of four rows. E° of the reaction as written, whether it happens by itself (half yes, half no), and the strongest oxidizing agent of the table.
- `vc.electrolysis`: an everyday set-up and a melted salt. Voltaic or electrolytic, what forms at the cathode, what forms at the anode, and where oxidation (or reduction) happens in any cell. Twelve set-ups, ten salts.

Eight rule cards: `vc-electrodes`, `vc-jobs`, `vc-flow`, `vc-potential`, `vc-count`, `vc-sign`, `vc-table`, `vc-electrolysis`. Their examples use Mn, Co and melted SrCl₂, which no problem uses.

## Slips

Fourteen, all in The Electron Hoarder's family.

- The spec's thirteen: `vc_anode_cathode_swapped`, `vc_electrons_to_anode`, `vc_anode_gains`, `vc_bridge_backwards`, `vc_added`, `vc_anode_minus_cathode`, `vc_potential_multiplied`, `vc_electrons_one_half`, `vc_sign_backwards`, `vc_metal_as_oxidizer`, `vc_cell_type_swapped`, `vc_products_swapped`, `vc_ion_not_element`.
- One more, `vc_electrons_both_counted`: the electrons lost and the electrons gained added together (Zn with Cu: four). When the two charges match, the electron count had no named slip at all without it.

Every wrong button of every choice has a named reason.

## Decisions

- The picture is a `drawing` of the lesson's own (`cellFigure.ts`), not a new component and figure kind: the kit has had that kind since the spec was written. A test checks all 106 pairs of metals for labels on lines or on each other.
- `vc.cell` c asks half the time which strip loses mass. In the spec it always asked which one gains, so the answer was always "the one that was not the answer to a".
- `vc.react` prints the balanced equation, so that "the reaction as written" is clear when E° is negative. With coefficients in view, `vc_potential_multiplied` is a natural slip there too, so it is named there as well.
- `vc.react` c offers the left side of the two highest rows, the right side of the lowest, and the right side of one of the two highest (either one, evenly). So the last step is always a comparison of two values of E°, and no choice stands out by its partner.
- `vc.react`: the two rows the reaction does not need are planned. Gold ions and halogens are widely known to be strong, so one of them alone among the choices would be the answer without the table. A table has none of them, two that must be compared, or iodine under silver, where the halogen is wrong. In 400 problems a lone one was the answer 18 times. All four rows are at least 0.10 V apart.
- `vc.cell` d asks by metal ("The zinc side"), not "Anode side": the card says which ions drift toward the anode, and she has to say which side that is here.
- No card says "oxidation happens at the anode". The sheet with a hint card lists the problem's other cards too, and `vc.electrolysis` d asks exactly that. `vc-electrodes` says where electrons are given up and taken; `vc-jobs` says what the two words mean and what each electrode does.
- Lead salts are named lead(II), as in the naming chapter. A test holds every salt name to the app's naming engine.
- `vc.react` c is marked `printed`: the species stand in the table, which is where she has to look.
- `vc.electrolysis` d finishes a sentence ("In any cell, oxidation happens at …") with "its anode" or "its cathode". With plain "Anode" and "Cathode" the questions of b and c, which name one electrode each, count as giving it away.
- `vc.electrolysis`: chlorine is drawn in about half of the salts, not in six of ten.
- `vc.potential`: pairs are drawn by the number of electrons (2, 3 or 6), about 38, 18 and 44 %. One exception in the contract for this part: only three answers are possible.
- The rows of the table come in random order, so she compares the values and not the places.
- `vc-count` is a card the spec did not have: part c of `vc.potential` had no rule to open.
- The kit's keypad has a minus key, so the `signed` option of the spec is not needed.

## Shared files

- `src/content/parts/types.ts`, `number.ts`: a `decimal` part can say `exact: true` when its value ends at the place asked. A miss of 0.01 V is then a wrong answer with the part's own note; before, it was told to "keep full precision", which was not the reason. Parts without it are graded as before. Tests in `grade.test.ts`.

## Tests

After the last edit of the lesson (2026-12-24), all with `--maxWorkers=2`:

- `node node_modules/vitest/vitest.mjs run src/content/lessons/electrochem`: 69 of 69 passed, 52 s of test time, 60 s in all on a busy laptop.
- `SWEEP=1` with the same command (2000 seeds a template): 69 of 69 passed, 266 s of test time.
- `node node_modules/vitest/vitest.mjs run src/content/parts src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 21 files, 1661 tests passed.
- `npm run typecheck`: exit 0.

Every hand-worked case of the spec is a test, with its slips. The order of the potentials is held to the activity series of chapter 11, and every equation to the app's balancer. Thirty problems of every type were printed. About a third were read whole, the others line by line for wording and numbers; that led to clearer wording in `vc.electrolysis` d, `vc.potential` c and the worked line of `vc.react` a ("the bromide ions give them up", not "bromine").

Not run: the whole suite. Not looked at: the lesson on a phone screen. The picture of the cell was drawn once outside the app and looked at.
