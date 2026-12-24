# ch20-free-energy: Chapter 20, entropy and free energy

One chemistry module on the parts kit, `freeEnergy` (prefix `gb`), built from `chem-ch20-free-energy.md`. Status: built, checked by a second person, and all twelve findings fixed (2026-12-24). Not yet looked at on a phone screen.

## What she gets

- `gb.entropy`: two changes, one a reaction and one an everyday or laboratory change, each printed as an equation or told in a sentence. Which way the entropy goes in the first, what the best clue is in the second, and which way it goes there.
- `gb.deltaS`: ΔS° of a reaction from a table with one row too many, then what the sign says. At least four in five have a coefficient above one.
- `gb.gibbs`: the temperature in kelvins, ΔG = ΔH − TΔS in kilojoules, and whether the reaction is spontaneous there. 28 real reactions, both ways round, or values alone.
- `gb.temperature`: when a reaction can run by itself, from its two signs alone; the temperature where ΔG of a second reaction is zero; and what holds below it.
- `gb.equilibrium`: ΔG° from K, or K from ΔG°, at 25 °C, and which side is favored.

Six rule cards: `gb-entropy`, `gb-delta-s`, `gb-gibbs`, `gb-signs`, `gb-flip`, `gb-k`. Calculator steps for the TI-84 and the TI-Nspire on the number parts.

## Slips

Twenty-two of its own.

- The spec's fourteen: `gb_entropy_backwards`, `gb_start_minus_end`, `gb_coefficients_ignored`, `gb_element_zero`, `gb_no_kj`, `gb_celsius`, `gb_plus`, `gb_sign_verdict`, `gb_high_low_swapped`, `gb_enthalpy_only`, `gb_cross_inverted`, `gb_gave_celsius`, `gb_sign_dropped`, `gb_log_for_ln`.
- Added so that wrong buttons and likely wrong numbers have a name: `gb_minus_first_only` (only the first reactant subtracted), `gb_wrong_state` (water's other row), `gb_sign_backwards`, `gb_new_substance`, `gb_entropy_only`, `gb_pull_together`, `gb_melt_or_dissolve`, `gb_stopped_at_ln` (gave ln K for K).
- Used again from earlier lessons: `ms_kelvin_backwards` (unitConversion) and `eq_size_backwards` (equilibrium, chapter 19).

`gb_no_kj` also names a ΔG left in joules, and `gb_gave_celsius` also a 273 added at the end.

## Decisions

- `gb.entropy` asks for the clue before the direction of change 2. The worked line of the direction would give the clue away.
- `gb.entropy` prints a reaction only in the direction in which it is really carried out. `gb.deltaS`, `gb.gibbs` and `gb.temperature` use both directions.
- Every reaction has a highest temperature, so no liquid water stands in an equation at 1100 °C. Three gases also have a lowest one: N₂O₄ 25 °C, SO₃ 50 °C, water vapor 100 °C.
- `gb.temperature` asks when reaction 1 "can run by itself". The word "spontaneous" there would have answered a later part.
- ΔS keeps all of its digits in kJ/K (−0.1466), so every line of the worked answers comes out as printed.
- K is asked to two figures with one unit of the second figure as slack, as in the spec. Values of K within about 12 % of a power of ten are drawn again: 0.0010 is what anybody would guess, and the rule card has a 1000 on it.
- 298.15 K is accepted beside 298 K, and 273.15 beside 273.
- The spec's ± button was not needed: the keypad has a minus key.
- One exception in the contract: `gb.gibbs` a, because the temperatures come from a short list (up to 25 % the same).

## After the check

- `gb.temperature` b: ΔH/ΔS and ΔS/ΔH without the change of units both round to 1 for many problems. Such an entry gets one note that is true of both (the units never matched). The four reactions near 980 K stay in.
- `gb.temperature`: when both signs of reaction 1 are equal, reaction 2 has the other pair, so part a no longer states the answer of part c. Over all seeds part c stays near half and half.
- `gb.gibbs` a and `gb.deltaS` a: a miss of 1 K or 0.1 J/K is a counted mistake in the adding, not "keep full precision".
- `gb.entropy`: the note after a wrong direction names what is different in that change (space, energy, freedom, gas particles). Melting, dissolving and the like also come as equations, and nine reactions are told in words, so an arrow tells nothing about the clue.
- `gb.equilibrium` and `gb.gibbs`: notes about a lost minus name only signs that are there. Joules have their name also after ln K was rounded, and with three or four figures. −0.9 is recognized beside −0.854. 273.15 counts like 273.

## Shared files

`src/content/parts/types.ts`, `number.ts`, `grade.test.ts`: a `decimal` part can say `exact: true` when its value is exact at the place asked (a sum of tenths, °C + 273). Then a near miss is a wrong answer with a word about the arithmetic. Nothing changes for parts without it.

The lesson needs the chapter 19 lesson for `eq_size_backwards`, and that lesson's change to `matchesSlip`; both are committed.

## Tests

After the last edit (2026-12-24):

- `npm run typecheck`: exit 0.
- `SWEEP=1 vitest run src/content/lessons/freeEnergy --maxWorkers=2`: 84 of 84 passed, 236 s.
- Without `SWEEP`: 84 of 84 passed, 53 s of tests, 64 s with the start-up; 41 s in a quieter moment. Nearly all of it is the contract's 300 seeds a template; the lesson's own sweeps take about 3 s.
- `vitest run src/content/parts src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters --maxWorkers=2`: 23 files, 1928 of 1928 passed.

No browser was used.
