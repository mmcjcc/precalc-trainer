# ch25-organic: Chapter 25, hydrocarbons and functional groups

One chemistry module on the parts kit, `hydrocarbons`, built from `chem-ch25-organic.md`. Status: built, checked by a second person, and all five findings fixed (2026-12-24). Not yet looked at on a phone.

## What she gets

- `hc.formula`: three names, one alkane, one alkene and one alkyne in any order, with three different numbers of carbons (one to ten for the alkane, two to eight for the others). The carbon and hydrogen atoms in each.
- `hc.name`: two drawn chains from two families, two to eight carbons. The family of chain 1, then the name of each. From four carbons on a double or triple bond has a number; in half of the chains that have a nearer end, that end is on the right. Once a name is right, the carbons of that chain get their numbers in the drawing.
- `hc.groups`: two condensed formulas from two families. Which of eight families each belongs to.

Four rule cards: `hc-stem`, `hc-hydrogen`, `hc-number`, `hc-groups`. Examples use nine-carbon chains with a double bond and pentyl groups, which no problem uses.

A typed name goes to the lesson's own checker, `hc.name`. 2-pentene, pent-2-ene, 2 pentene and pentene-2 are one name; 1-propene and n-butane are right too. Not an attempt, with a note of its own: a number missing or not needed, two numbers, cis or trans, an older common name, a family's name, a misspelled stem or ending.

## Slips

All thirteen are the lesson's own, in the naming family.

- From the spec: `hc_family_formula`, `hc_stem_off_by_one`, `hc_ending_wrong`, `hc_numbered_from_far_end`, `hc_alcohol_acid`, `hc_aldehyde_ketone`, `hc_ether_ester`.
- Added, because these likely wrong answers had no name: `hc_second_carbon_number` (2-hexyne for 1-hexyne), `hc_neighbors_forgotten` (four hydrogens on every carbon), `hc_acid_ester`, `hc_second_oxygen_missed` (aldehyde or ketone for COOH and COO), `hc_carbonyl_misread` (ether for a ketone, alcohol for an aldehyde, and the other way around), `hc_alcohol_ether`.

## Decisions

- The spec wants no figure, only a line of text that scrolls. The chains are drawings instead: eight carbons in text are wider than a phone, and she has to see both ends to know which is nearer. The screen-reader text names every group and bond.
- `hc_family_formula` covers every family's hydrogen rule used for another one, not only the neighboring one. `hc_stem_off_by_one` covers one carbon less too, and in a typed name any wrong stem. `hc_ending_wrong` covers every wrong ending, -ane included, and the wrong buttons of part a.
- When the far end and the second carbon give the same number (3-pentene for 2-pentene), the note names both thoughts.
- Right stem and ending with a wrong number that no slip explains: the note says that only the number is off. It speaks of a nearer end only when there is one (not for 2-butene, 3-hexene or 4-octyne).
- The card `hc-groups` tells what marks each of the eight families. The spec's sentence alone would leave a student who has forgotten them with nothing to go on.
- `hc.formula` prints "hexene", as the spec does, and says in small type that the number for the place of the bond is left out.
- A triple bond at the left end is written HC≡C, so that the bond touches the carbon.
- An amine never comes together with a halogen compound: neither has a likely slip, and a problem needs one.
- No template has variants. The worked example is looked for within a variant, and one named after the family would give part a away.
- One exception in the contract: cards and catalog entries may print 3, 4 and 6, the numbers in 3-nonene and its two wrong names.

## What the checker found, and what was done

- The Example panel was empty on every `hc.formula` and `hc.groups` problem: the digits of a numbered list counted as the problem's numbers. Fixed in the kit.
- The example of `hc.name` sometimes named one of her own chains. Fixed in the kit.
- "The end nearer to the bond" for a bond in the middle: the note has a second wording, and the card `hc-number` now covers that case.
- "Greek numbers": the language is left out, because non- is Latin.
- "One bond is a double bond: it is an alkene" now says that the chain is one.

## Shared files

- `src/problem/workedExample.ts`: list markers, "chain 1" and "Change 1" are no longer read as numbers of the problem; a typed name of a `custom` text part counts as hers in whichever part it stands; an example about none of the things her problem lists is preferred, after the variant. The same fault left the panel empty on every problem of `mt.classify`, `mt.change` and `ox.half`; these have an example now.
- `src/problem/parts.test.tsx`, `src/pages/flows/parts/testLesson.ts`: the tests for it. The check that all three types of this lesson give an example is in the first one, because a lesson's own test does not load `@/content`.

## Tests

After the last edit (2026-12-24), all with `--maxWorkers=2`:

- `node node_modules/vitest/vitest.mjs run src/content/lessons/hydrocarbons`: 79 of 79 passed, 14 s of test time, 19 s in all.
- `SWEEP=1` with the same command (2000 seeds a template): 79 of 79 passed, 57 s of test time.
- `src/problem/parts.test.tsx`, `src/problem/workedExample.test.ts`, `src/components/WorkedExample.figures.test.tsx`, `src/pages/flows/PartsFlow*`, `src/content/lessons/lessons.test.ts`, `src/components/monsters`: 18 files, 607 tests passed.
- `npm run typecheck`: exit 0.

The hand-worked cases of the spec are tests, with their slips. All three templates are solved again from what is printed: the formulas by counting four bonds on every carbon, the names by counting groups and strokes in the drawing, the families by counting atoms.

## Not done

- The whole test suite was not run, and the lesson was not looked at in the app or on a phone. Two sample drawings were looked at as pictures made outside the app.
- Thirty problems of every type were printed. The first few of each type were read whole with every slip; of the others the prompts of `hc.formula` and `hc.groups` and most worked lines were read.
- `vc.electrolysis` (electrochemistry) still has an empty Example panel on every problem, for a similar reason: "set-up 1" and "set-up 2" are its only numbers. It was left alone: once the panel fills, the example may use her own salt, so that lesson needs a look of its own.
