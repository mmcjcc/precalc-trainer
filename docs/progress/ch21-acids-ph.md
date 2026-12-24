# ch21-acids-ph: Chapter 21, acids and bases, and the pH scale

Two chemistry modules on the parts kit, `acidsBases` and `phScale`, built from `chem-ch21-acids-ph.md`. Status: built and checked by a second person, whose ten findings are fixed (2026-12-24).

## What she gets

`acidsBases`

- `ab.conjugate`: the conjugate base of one species and the conjugate acid of another, typed as formulas with their charges. The two always come from different families.
- `ab.roles`: a proton transfer with ⇌. The acid on the left, its conjugate base, and the base on the left. Water gives the proton in a quarter of the problems, takes it in a quarter, and is not the point in the rest.
- `ab.strength`: two bottles with a molarity. Strong or weak acid or base, twice; whole molecules or ions in one bottle; then a Lewis acid or base in a separate reaction (8 pairs).

`phScale`

- `ph.convert`: from one of [H⁺], [OH⁻], pH and pOH (a quarter each) to the other three, and acidic or basic.
- `ph.solution`: the molarity of a strong acid (45 %), a hydroxide with one OH⁻ (25 %) or with two (30 %). The concentration of the ion, the pH, acidic or basic.
- `ph.scale`: two whole pH values. The more acidic one, the factor between the two [H⁺], and the one with more OH⁻ or the higher pOH.

Eight rule cards: `ab-proton`, `ab-pairs`, `ab-strong`, `ab-lewis`, `ph-define`, `ph-water`, `ph-base`, `ph-scale`. Their examples (HBrO, 0.77 mol/L, pH 7.7) are in no problem.

## Slips

Twenty-four new ones, all in the Mole's family.

- `acidsBases` (14): `ab_conjugate_wrong_way`, `ab_conjugate_charge_kept`, `ab_conjugate_all_protons`, `ab_conjugate_charge_backwards`, `ab_roles_swapped`, `ab_pair_across`, `ab_pair_same_side`, `ab_reverse_reaction`, `ab_concentration_is_strength`, `ab_strength_by_feel`, `ab_acid_for_base`, `ab_dissolved_is_split`, `ab_lewis_swapped`, `ab_base_for_acid`.
- `phScale` (10): `ph_ln_for_log`, `ph_sign_dropped`, `ph_h_oh_swapped`, `ph_times_kw`, `ph_poh_as_ph`, `ph_one_hydroxide`, `ph_linear_scale`, `ph_factor_ten_each`, `ph_scale_backwards`, `ph_exponent_only`.
- Beyond the spec: `ab_conjugate_charge_backwards`, `ab_pair_same_side`, `ab_reverse_reaction`, `ab_strength_by_feel`, `ab_dissolved_is_split`, `ab_base_for_acid` (the OH of CH₃COOH read as a hydroxide), `ph_exponent_only`. Without them likely wrong answers had no name.

## Decisions

- `ab.conjugate` has its own checker, `ab.species`: some answers are neutral, and right atoms without a charge get a reminder instead of a plain cross.
- H₂SO₄ and H₃O⁺ are not in `ab.roles`: as acids they react nearly completely, and ⇌ would be wrong.
- In `ab.strength` weak substances have a smallest molarity and strong ones a largest. Very dilute HF is about half split, so "mostly whole" would not be true. Calcium hydroxide stays below what dissolves.
- The Lewis choices carry names ("Boron trifluoride, BF₃"), because the formula alone stands in the question.
- The card on strong acids gives a rule to remember the six by, and says that it is a memory aid. The names are the answers, so they stand once, in the worked answer after part b. Each worked answer applies the rule to its own formula.
- `ab.roles` never mixes families that oxidize each other: hypochlorite with ammonia, sulfide, sulfite, nitrite or cyanide; nitrite with sulfide or sulfite; sulfide with sulfite.
- HOCl and OCl⁻ are right answers too.
- Dividing Kw the wrong way up gives the same number as a lost minus sign, so one slip with a note that is true of both.
- `ph.convert` and `ph.solution` refuse numbers where an honest rounded value carried on would be marked wrong. A pH or pOH that is one subtraction has no slack, although the spec gives it: rounding first never changes it, and a miss of 0.01 passed as right. The longer road, by way of a rounded concentration and Kw, can miss by a hundredth or two and gets a note that is not counted.
- `ph.solution` a has the same label, hint and title for acids and bases, so that nothing tells her which ion it is.
- `ph.scale` c asks for the higher pOH half of the time. With OH⁻ alone it was always "the other solution".
- No ± button: the math keypad of the decimal boxes has a minus key.
- Two exceptions in the contract: `ph.scale` b (one of five powers of ten, up to 32 % the same), and the numbers 14, 25, 0.77, 0.11, 7.7, 6.3 and 6.7 on the cards.

## Shared files

`src/content/parts/number.ts`, with tests in `src/content/parts/number.test.ts`:

- A slip smaller than the last place of the answer is compared at its own size. Before, 1.3 × 10⁻⁹ for 1.3 × 10⁻⁸ was called "multiplied by Kw", a number of 10⁻²¹.
- "M" and "molar" are read as mol/L. With the unit "times", "10000x" and "10000 times as large" are read too.
- A power that was left standing (10^4) gets a note that says so.

## Tests

After the last edit (2026-12-24), all with `--maxWorkers=2`:

- `src/content/parts src/content/chemistry src/content/lessons/phScale src/content/lessons/acidsBases`: 1910 of 1910 passed. The two lessons alone: 110 tests, 58 s.
- `SWEEP=1` for the two lessons (2000 seeds a template): 110 of 110 passed.
- The nine other chemistry lessons that ask for significant figures, because of the change in the kit: 578 of 578 passed.
- `src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters`: 182 of 182 passed.
- `npm run typecheck`: exit 0.

Not run: the whole suite. Not looked at: the lessons on a phone screen.

## Open

- Part c of `ab.roles` is always the other reactant, as in the spec.
