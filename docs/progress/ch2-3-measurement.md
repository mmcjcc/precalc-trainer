# ch2-3-measurement: Chapter 2 and the rest of Chapter 3

Two chemistry modules on the parts kit, built from `chem-ch2-3-measurement.md`. Status: built, checked by a second reader, its nine findings fixed, committed on `lessons-c2`.

## What she gets

**Classifying matter and changes** (`matter`, Chapter 2, now the first module of the chemistry class)

- `mt.classify`: three samples. Pure substance or mixture; element, compound, homogeneous or heterogeneous mixture; then either a way to pull the third sample apart (60 %) or the four classes again (40 %). 24 samples, six of each class, and ten separations, two for each of five methods.
- `mt.change`: two changes (physical or chemical) and one property (extensive physical, intensive physical, chemical). 18 changes, 15 properties.

**Units, density and temperature** (`unitConversion`, Chapter 3, after significant figures)

- `ms.prefix`: one conversion to or from the base unit, then one from prefix to prefix.
- `ms.convert`: two out of rates, areas and volumes, densities, and counts (tablets a day for some weeks).
- `ms.density`: volume from the water level or three edges, then density (and float or sink) or mass; or a mass or volume from a known density.
- `ms.temperature`: Celsius, Kelvin, Fahrenheit, and in some problems a change of temperature.
- `ms.error`: accurate, precise, both or neither for three trials in a table, then a percent error with its sign.

Answers that come from measured numbers are graded for significant figures by the sig-fig engine. Temperatures are whole numbers.

## Slips

- `matter` (7, The Particle Pickpocket): `mt_compound_as_mixture`, `mt_uniform_is_pure`, `mt_element_compound`, `mt_filter_dissolved`, `mt_dissolving_chemical`, `mt_new_substance_missed`, `mt_intensive_extensive`.
- `unitConversion` (13, The Unit Smuggler): `ms_factor_inverted`, `ms_stopped_at_base`, `ms_one_unit_only`, `ms_unit_not_powered`, `ms_density_inverted`, `ms_total_volume`, `ms_sides_added`, `ms_kelvin_backwards`, `ms_fahrenheit_order`, `ms_change_shifted`, `ms_error_over_measured`, `ms_error_sign`, `ms_accuracy_precision`.

## Decisions

- `unitConversion` has order 6.5, not the 5.9998 of the spec: `courses.ts` lists significant figures first, and the registry wins.
- Separations always offer four of the five methods. A method that would also do the job is never offered (distillation beside evaporation or filtration), and which one is missing does not tell the answer.
- Ten separations instead of five, and a fourth card (`mt-separate`): the spec had no card on the methods.
- Properties: each kind has some that begin with "how" and some that begin with "the". With "how easily ..." for the chemical ones only, the wording gave the answer away.
- Conclusions under a finished part name two classes ("a compound, not an element"), so that they say nothing about a part that is still open.
- Density: every density problem asks float or sink. The objects are held under the water and have neutral names, and the density is at least 5 % away from water's.
- Problems whose answer changes when the volume is rounded first are not drawn. Hand case 4 (12.4 g, 0.917) is such a problem (0.919 from the rounded 13.5), so it is checked by hand only.
- The kit keeps a slip whose first dropped digit is a 5 apart, in `moreTraps`. Only an exact half can be rounded two ways, so `write.ts` puts the others back among the `traps` (hand cases `ms.density` 4 and `ms.error` 1 need it).
- Extra slips: one of two prefix steps upside down; weeks counted as days, or hours as minutes, in a count.
- Prefix answers are written with a power of ten from 10 000 up, the others from a million up, and all below 0.001. Any form is accepted.

## What the checker found, and what changed

1. 385 for 3850 was called a rounding mistake ("placeholder zeros"). In a calculation the kit now says "off by a power of ten"; rounding tasks keep the old note.
2. From milli to micro and from kilo to mega, the base-unit value was called "factors upside down". `ms_stopped_at_base` now comes first; its note is true either way.
3. In `mt.change` the first change could settle the second. Two changes of state, rusting with tarnishing, and two fizzing changes are never paired. The slip note names only what happened in that part.
4. "Distilled water" no longer stands beside a distillation, nor "filtered clear" beside a filtration.
5. A change of temperature has its own hint, and its note says that the answer takes no minus sign.
6. The kelvin parts say under the box, and in the note after a wrong answer, that the shift is 273. 508.15 is still wrong there: taking it as right would also have told a student with 509 that she was "very close".
7. The worked line speaks of "a change of one degree Celsius", not of "one degree Celsius".
8. 32 added first is named as a decimal (480.6) and as a whole number (481).
9. The candy colors are now washed off into water, so there is a liquid with something dissolved in it.

Each has a test ("notes that have to be true", "one part does not settle another", and one in `parts/grade.test.ts`) that failed before the fix.

## Shared files

- `src/content/parts/grade.ts` (and `grade.test.ts`): finding 1, for every lesson with measured answers. The older chemistry modules use the engine directly and still show the old note.
- `src/components/monsters/species.ts`: the family lines of The Unit Smuggler and The Particle Pickpocket name the new slips.
- Tests that pinned the first chemistry unit or module: `Home.test.tsx` (Chapter 3 has two modules; weak spots start at `matter`), `WelcomeFamily.test.tsx` and `buildSet.test.ts` (Chapter 2 comes first), `atoms.test.ts` (order without the lessons).

## Tests

After the last edit of the code (2026-12-24, on a busy laptop):

- `vitest run src/content/lessons/matter src/content/lessons/unitConversion --maxWorkers=2`: 2 files, 107 tests passed (67 s).
- The same with `SWEEP=1` (2000 seeds a template): 107 passed (385 s).
- `vitest run src/content/parts src/content/modules/atoms Home WelcomeFamily buildSet lessons.test courses.test src/components/monsters PartsFlow.lessons`: 1665 of 1666 passed. One conic test in `review.test.ts` timed out, and `define.test.ts` could not start because two runs wrote the same cache file. Run again alone, both files passed (264 tests).
- `npm run typecheck`: clean.

Not run: the whole suite, the other flow tests, and the lessons in a browser.
