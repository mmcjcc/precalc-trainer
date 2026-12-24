# Honors geometry: later two-column proofs (Units 5 and 6)

Built from `C:/work/math-briefs/specs/geo-later-proofs.md` on branch `lessons-g1`. Checked by a second reader;
what that found is fixed (see "After the check").

## What she gets

| module | where | templates | proofs |
|---|---|---|---|
| `geoQuadProofs`, "Longer proofs and quadrilaterals" | end of Unit 5, order 20.5 | `gpf.triangles` | overlapping triangles by SAS, a shared base, two pairs of triangles, a perpendicular bisector, congruent triangles to parallel lines, an isosceles triangle by ASA |
| | | `gpf.quads` | a parallelogram's corners, a line through its center, two tests for a parallelogram, a rectangle's diagonals, a rhombus's diagonals |
| `geoSimilarProofs`, "Proofs with similar triangles" | end of Unit 6, order 23.5 | `gpf.similar` | a parallel to one side, a bow tie, the altitude of a right triangle, SAS similarity to parallel lines, a reversed triangle |

Four to eight rows, one part a row, on the proof screen from Unit 4. Each row shows its statement and asks for the
reason. In half the seeds one row asks for its statement instead: four choices, with the rows it
comes from described in words. The question never says what kind of statement to look for.
The letters, the shape of the figure, its turn and its reflection come from the seed. The figure marks only what is given.

The reason list has 22 more reasons, shown only in these proofs. Units 2 and 4 keep their shorter list.

## Named mistakes

Seven new ids, all with The Reason Thief:

| id | what she did |
|---|---|
| `geo_pf_theorem_for_converse` | used "parallel lines give congruent angles" to prove lines parallel |
| `geo_pf_converse_for_theorem` | used the converse where the theorem itself is needed (alternate interior angles, isosceles triangle) |
| `geo_pf_property_for_test` | used a fact about parallelograms to prove that a figure is one |
| `geo_pf_test_for_property` | used a test on a figure that is already a parallelogram |
| `geo_pf_congruent_for_similar` | used a congruence reason, or picked a congruence, for triangles that are only similar |
| `geo_pf_similar_too_soon` | gave the reason for proportional sides on the row that proves the triangles similar |
| `geo_pf_cross_skipped` | gave the proportion's reason for the products |

Reused where the pick is exactly that slip: letters out of order, CPCTC too soon, shared part called given, ASA and AAS
swapped, HL with no right angle, linear pair for vertical angles, the two midpoint slips, base angle matched with the vertex
angle, consecutive angles called congruent, diagonals assumed congruent, part over whole, one ratio inverted.

## Where things are

- `src/content/modules/geometry/laterProofSkeletons.ts`: the seventeen proofs as data, in fixed letters.
- `laterProof.ts`: letters, pose, the checks on the figure, the parts, the promised slip. The header has the prompt grammar.
- `laterProofRules.ts`: eight new cards, plus the cards of other units that the reused mistakes open.
- Tests: `geometry.laterProof.hand.test.ts` (the seventeen by hand), `geometry.laterProof.solve.test.ts` (proves every row
  again from the printed text and the figure's points), `geometry.laterProof.test.ts` (the sweep),
  `src/pages/flows/GeometryFlow.laterProof.test.tsx` (the screen).

## Decisions

- A later proof names a slip only from its own row's list (`gradeReason` in `grade.ts`). HL is a plain wrong pick on the
  three rows whose triangles do have a right angle.
- The products row accepts "Multiplication property of equality" as well as "Cross products": multiplying both sides by
  the two bottom lengths is the same step. The perpendicular-bisector row accepts "All right angles are congruent". The
  worked line says so in both cases.
- `sim-bowtie` row 2 names its angles with three letters (∠BAE ≅ ∠CDE), not one as in the spec. The parallel lines are
  drawn past A and D, so ∠A could be two angles.
- In `test-one-pair` the false choice is AD ≅ AC, a side and the diagonal that is drawn. The spec left this open.
- Three statement choices carry older units' slips where the wrong statement is exactly that slip (see the list above).
- In `overlap-sas` only the short pieces have ticks. Ticks on the whole sides would sit on the same segments; the Given list
  states them.
- The pose is settled by the seed before any redraw, so tilted figures are as common as upright ones.
- `geo_shared_side_missed` now says "a side or an angle" in its title, lesson, example and witness, as the spec asks.
- The Unit 9 to 12 tests on monster order needed no change, because the new ids went to a different monster.

## After the check

- The "similar too soon" note and lesson promised the ratios on a later row. In the SAS-similarity proof they are the Given
  row, so the note, the catalog title, lesson and example, and the card's example now hold for all five similarity proofs.
- Crude names are refused with M counted in: FUC, FUQ, CUN, CUM, BUM, WTF and ARSE joined the list in `laterProof.ts`.
- The question on a statement row no longer names the kind of statement ("about its angles", "matching parts", "pair of
  equal ratios"). The checker named three rows; ten more had the same wording or close to it, so all of those rows
  now ask "Which statement follows from that in one step?" or nearly so. The perpendicular-bisector row says "from that
  row alone", because rows 1 and 2 together give its goal by a theorem that some classes know. The solve test still finds
  exactly one choice that follows on every one of these rows.
- Four tests at the end of `geometry.laterProof.test.ts` cover these; each failed before its fix.

## Test results after the last edit

Commands are `node node_modules/vitest/vitest.mjs run <paths> --maxWorkers=2`.

- The four lesson files, `tutorContext.test.ts` and `WorkedExample.figures.test.tsx`: 6 files, 111 tests, all passed.
- `courses.test.ts`, `Home.test.tsx`, `components/monsters`, `generators.test.ts`, `workedExample.test.ts`, geometry
  `geometry.test.ts`, `geometry.review`, `geometry.unit2.proof`, `geometry.unit4*`, and the `GeometryFlow` tests: 35 files,
  673 tests, all passed.
- `npm run typecheck`: exit 0.

These tests have no SWEEP mode; the lesson's own sweep already draws 3000 spread seeds a template. The whole suite was not
run. Nobody has opened the lesson in a real browser: thirty figures of each type were drawn with the app's figure component
and looked at as pictures.
