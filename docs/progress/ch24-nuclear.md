# ch24-nuclear: Chapter 24, nuclear chemistry

One chemistry module on the parts kit, `nuclear`, built from `chem-ch24-nuclear.md`. Status: built, checked by a second person, and all fourteen findings of that check fixed (see below).

## What she gets

- `nu.radiation`: two clues about alpha, beta or gamma radiation (six topics; both may be about the same kind). Which kind each one describes, and the order in which the three are stopped, from the easiest or from the hardest.
- `nu.decay`: a decay equation with a box for the new nuclide, the nuclide before, or the small particle. The two numbers of the missing piece, its symbol (or which particle it is), and the name of the change. 35 nuclides.
- `nu.halflife`: an isotope, a start and a time. How many half-lives, how much is left in three significant figures, and what fraction. After the second part a table shows the amounts step by step.
- `nu.age`: what is left, as a fraction, a percent or two masses. How many half-lives, then the age or the time (70 %), or the half-life of an unknown isotope (30 %).
- `nu.reaction`: the equation of a fission, a fusion, an artificial transmutation or a decay, with a gap. The missing numbers, the symbol, a count, and the kind of reaction.

Eight rule cards (no problem opens `nu-stop`; it stands on the module page): `nu-balance`, `nu-particles`, `nu-rays`, `nu-stop`, `nu-half`, `nu-count`, `nu-neutrons`, `nu-kinds`. The worked example uses bismuth-212 and thallium-208, which no problem uses. The cards spell their numbers out in words.

A typed symbol goes to the lesson's own checker, `nu.symbol`: Th, Th-234, 234Th, n or neutron, p or proton, and α or alpha are read. A name in place of a symbol, a wrong capital, and N for the neutron get their own reply.

## Slips

Seventeen of the lesson's own, in the atom family.

- From the spec: `nu_beta_backwards`, `nu_element_kept`, `nu_alpha_mass_only`, `nu_alpha_wrong_way`, `nu_particle_mixed`, `nu_linear_decay`, `nu_one_halving`, `nu_denominator_as_count`, `nu_neutron_in_forgotten`, `nu_fission_fusion_swapped`.
- Added, because these likely wrong answers had no name: `nu_mass_changed`, `nu_particle_left_out`, `nu_neutron_no_charge`, `nu_stop_order`, `nu_miscounted_halvings`, `nu_count_upside_down`, `nu_reaction_kind`.
- Used from other chapters: `at_swapped_a_z`, `at_neutrons_as_mass_number`, `exp_halflife_inverted`, `exp_halflife_decayed`.

Every wrong button of every choice has a named reason.

## Decisions

- `nu.decay` c asks for the name of the change: alpha decay, beta decay, positron emission or electron capture. Gamma is not offered, because it could never be right there.
- `nu.decay` b, when the particle is missing, is a choice of three: helium nucleus, electron, positron.
- Nothing before the last part of `nu.decay` or `nu.reaction` names the kind: not the prompt, the hints, the notes or the titles of the slips. A test holds it.
- `nu.radiation`: the worked line of a clue repeats what the clue said and does not name the radiation (a clue about stopping is the exception, see below). When both clues are about one kind, the name would give away the second part.
- `nu.halflife` c asks for the fraction itself (1/8), not for "1 over".
- `nu.halflife` b is exact in three figures; the starts are chosen for it. An amount such as 340 is printed without a point behind it.
- `nu.reaction`, fission in two forms: with the number of neutrons unknown, the mass number of the second nuclide is printed and only its atomic number is asked (27 %); with the count printed, both numbers are asked (18 %).
- `nu.reaction` c asks for the neutrons that come out, the total mass number of one side, or the neutrons inside the missing nuclide. For a decay it is always the last, because the total would already be printed.
- `nu.reaction` d asks which name fits best. The four choices have one shape (Nuclear fission, Nuclear fusion, Artificial transmutation, Radioactive decay). "Particle bombardment" was also true of a fission.
- A transmutation makes another element, so the spec's U-238 + n → U-239 is out, like every plain neutron capture. U-238 with deuterium (Np-238), Cl-35 and Fe-56 with a neutron are in instead.
- Li-6 with a neutron is left out: a light nucleus split by a neutron reads as fission. The fusion of H-1 with H-2 is out too: its total, 3, always stands in the first worked line.
- `nu.age` leaves out U-238, since two of its half-lives are longer than the age of the Earth. K-40 comes with two or three half-lives. Its age is asked in billions of years; the years written out in full get a note and are no attempt (`billions.ts`).
- A half-life is asked only of an unknown isotope, in minutes, hours or days. The half-life of a named one could be looked up, and nobody watches a sample for a hundred years.
- A carbon-14 age is accepted as printed (17,190) and rounded to three figures (17,200).
- Where two thoughts give one value (an eighth after four half-lives), the note names both.
- Exceptions in the contract for answers that come back often: `nu.halflife` a and c and `nu.age` a (only a few counts are possible), and `nu.reaction` b and c (hydrogen in the fusions, and small counts of neutrons).

- Hydrogen-3 is called tritium in the word problems: the 3 in its name was the answer to "how many half-lives", or next to it.
- Amounts are in mg or µg only. Nobody has hundreds of grams of radium.

## After the check

- `nu.radiation`: nothing before part c gives the stopping order any more. The worked line of a clue about stopping speaks of that one kind, and names it; so when such a clue comes first, the second is about another kind. A wrong pick on such a clue gets a question about mass and charge. Part c opens `nu-rays` (how heavy and how charged each kind is) instead of `nu-stop`, because every card of a problem is on offer from the first part on. The two clues never come from topics that say the same thing (charge and plates; made of, nucleus and mass).
- The lessons of `nu_beta_backwards`, `nu_miscounted_halvings`, `nu_alpha_wrong_way` and `nu_mass_changed` hold in both directions, for a missing parent as well as a missing daughter.
- `nu.age` and `nu.halflife` draw every isotope with every count. Slips that land on the printed half-life are kept, and their notes say so. The one exception is six half-lives of 6.0 hours, where the answer would be printed.
- New slip in `nu.age` b: the half-life times the part that is left.
- With four half-lives, the note on a quarter fits a student who stopped after two halvings too. With three, the note on half of the time does the same.
- A positron's two numbers in each other's boxes no longer open the lesson that calls the mass number the bigger one.
- p typed for hydrogen-2 or hydrogen-3 is told that p is a single proton.
- Story fixes: potassium-40 ("every now and then, one of them changes like this"), a bison instead of a cave bear.

## Shared files

None changed.

## Tests

After the last edit of the lesson (2026-12-24), all with `--maxWorkers=2`:

- `node node_modules/vitest/vitest.mjs run src/content/lessons/nuclear`: 144 of 144 passed, 40 s of test time, 47 s in all.
- `SWEEP=1` with the same command (2000 seeds a template): 144 of 144 passed, 256 s of test time.
- `node node_modules/vitest/vitest.mjs run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 11 files, 180 tests passed.
- `npm run typecheck`: exit 0.

The hand-worked cases of the spec are tests, with their slips. All five templates are solved again from the printed words and equations, with a periodic table and arithmetic of the test's own. The hand-written tests were also run against the lesson as it was before the fixes, and 14 of them failed there. The one that every fusion can be drawn still passed; it was made stricter afterwards and not run on the old lesson again.

## Not done

- The whole test suite was not run, and the lesson was not looked at in the app or on a phone. The box for an age in billions of years is a part with its own checker, so its keypad shows a few keys more than a plain number box.
