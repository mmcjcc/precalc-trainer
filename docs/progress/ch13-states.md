# ch13-states: Chapter 13, states of matter

Two chemistry modules on the parts kit, built from `chem-ch13-states.md`. Status: built, checked by a second reader, corrected and tested.

## What she gets

**Particles, pressure and solids** (`statesOfMatter`, order 8.97)

- `sm.kinetic`: two gas samples. Which has the greater average kinetic energy per particle, whose particles are faster, and the kelvin temperature at which a third gas has half, twice or three times its average.
- `sm.pressure`: one conversion among atm, mmHg and kPa; then either mmHg to kPa (or back) by way of atmospheres, or an open-tube manometer in words. Graded for significant figures.
- `sm.solids`: three clues (or, in about 16 %, a named substance). Which of the four kinds it is, and what holds the crystal together.

**Phase changes, heating curves and phase diagrams** (`phaseChanges`, order 8.971)

- `phc.vapor`: vapor pressure curves of two or three liquids. Normal boiling point, boiling point at a lower air pressure, strongest attractions.
- `phc.heating`: a heating curve, or a cooling curve in about 28 %. Melting (freezing) point, boiling point, which segment holds a given state, what the heat does during a segment.
- `phc.diagram`: a phase diagram. The state at a dot, the change along an arrow, then the triple point, the critical point, or the normal melting or boiling point.

Every figure lists its coordinates in words for a screen reader and never names a state or a change.

## Slips

All belong to The Pair Poacher.

- `statesOfMatter` (12): `sm_celsius_scaled`, `sm_mass_sets_energy`, `sm_same_speed`, `sm_heavier_faster`, `sm_pressure_inverted`, `sm_pressure_mixed`, `sm_stopped_at_atm`, `sm_manometer_sign`, `sm_manometer_h_only`, `sm_network_molecular`, `sm_ionic_metallic`, `sm_units_ignored`.
- `phaseChanges` (11): `phc_boils_at_100`, `phc_boils_same`, `phc_high_curve_strong`, `phc_plateau_swapped`, `phc_segment_slope_plateau`, `phc_heat_always_warms`, `phc_bonds_break`, `phc_change_reversed`, `phc_skips_liquid`, `phc_axes_swapped`, `phc_triple_critical`.

## Decisions

- The spec gives both lessons the prefix `sm`. The registry gives `phaseChanges` its own, `phc`, and the registry wins.
- `sm_units_ignored` is not in the spec: she picked the larger number although one temperature is in kelvins and the other in °C.
- Same-gas pairs were added to `sm.kinetic` (one temperature and two temperatures), so that "neither is faster" is sometimes right.
- In `sm.kinetic` with one temperature, the °C sample has more grams, so each wrong button stands for one mistake.
- The third gas is one that stays a gas at the temperatures drawn (He, H₂, N₂, O₂, CO). 273.15 is accepted beside 273.
- A second inverted slip in the two-step conversions: the first fraction right, the second upside down.
- Slips whose first dropped digit is a 5 are put back in `write.ts`, unless they are exact halves (the kit keeps them apart from the `traps`, in `moreTraps`).
- Three clues always leave exactly one kind. Mostly no clue settles it alone; in some problems one does. Nothing is said about silicon carbide conducting, because the usual samples are semiconductors.
- A liquid that boils at 100 °C is never drawn: "every liquid boils at 100" would be right there. That slip is also left out when 100 is too close to the right reading.
- The boiling point asked for comes from the seed plan. Drawn freely, 105 came up more often than one time in ten.
- 0 °C is 273.15 K in the vapor pressure curves. With 273 the readings change by less than 0.02 °C.
- The same four sentences about the heat stand on every heating curve, so the list says nothing about the segment. The segment in part d is never the answer to part c.
- The arrow of a phase diagram is separate from the three dots. It crosses one curve, ends at least half a square from every curve, and passes at least half a square from the triple and the critical point. For sublimation and deposition both ends are below the triple point. Dots keep 0.95 of a square. Nothing is asked from the critical point on, up and to the right, its edges included.
- The four points P to S of the third part stand in a figure of their own.
- Ice is never called soft (it is hard), so it has one set of three clues. "Hard, but a hammer blow shatters it" no longer rules out molecular solids, because it is true of ice.
- "Melting" as the change is never drawn with the normal melting point, because the question of part c would name it.
- The kit cannot link rule cards of another module, so the cards of `ionicBonding` are not linked. The card on the four solids says what is needed.

## Shared files

- `src/components/monsters/species.ts`: the family line of The Pair Poacher names the new slips.

## Corrected after the check (2026-12-24)

- Arrows above the critical point were called vaporization or condensation, and some arrows ran through the triple point. A test now measures every arrow against the drawn curves, without the lesson's own code.
- A dot at the critical pressure and hotter than the critical point was called a gas. Such dots are no longer drawn.
- "More gas means more particles" was false when the heavier sample had fewer particles. The note and the catalog text now speak of grams.
- The worked answer for a level stretch of a cooling curve has an ending of its own.
- The note on bonds inside molecules has its own wording for sloped segments, where no state changes.
- Ice and its clues, see Decisions.

## Tests

After the last edit (2026-12-24):

- `npm run typecheck`: clean.
- `vitest run src/content/lessons/statesOfMatter src/content/lessons/phaseChanges --maxWorkers=2` (with `LOOK=1`, six more tests that print problems): 99 passed.
- The same with `SWEEP=1` (2000 seeds a template): 93 passed.
- The arrow test over 3000 seeds, once: passed. It ordinarily runs over 300.
- `vitest run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters courses --maxWorkers=2`: 83 of 84 passed. The one failure is `kr.mechanism` of `reactionRates`, a lesson still being written.

Time: the ordinary run of the two lessons took 98 s with both files side by side (128 s of test time) while other work ran on the laptop; the target is a minute. Nearly all of it is the kit's gate, and the heating curve costs most, because its four sentences are looked for in every text on the screen. Remembering the result of `flat()` in `src/content/parts/leaks.ts` would probably help every lesson. That is the lead's decision; the kit was not touched for it.

Not run: the whole suite, and the lessons in a browser.
