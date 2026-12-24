# Inequalities in triangles (`geoTriangleInequalities`, prefix `gti`)

Spec: `geo-triangle-inequalities.md`. Built with the parts kit in `src/content/lessons/geoTriangleInequalities/`.

## What she gets

- `gti.sides`: the limits of a third side, how many whole lengths it can have, the perimeter of an isosceles triangle from two
  lengths, and which of four sets of lengths closes up.
- `gti.order`: the sides from two angles, the angles from three sides (lists asked in both directions), the longest or shortest side
  when the angles are in x, and the longest of the five segments in two triangles that share a side.
- `gti.hinge`: two triangles with two pairs of equal sides. Compare the third sides or the angles between, or find the limits of x.
- `gti.indirect`: the first line of an indirect proof, what follows from it, and what that contradicts. Six families.

Nine cards, letters only.

## Slips

Twenty-four new ones, `gti_...` where the spec says `geo_ineq_...`. The spec's `lower_is_side` is `gti_side_as_limit` (it serves both
limits) and `negation_too_strong` is `gti_not_exact_opposite`. Not in the spec, but likely wrong answers that had no name:
`gti_next_whole` (6 for "more than 5"), `gti_third_side_missing`, `gti_angles_only_added`, `gti_limit_for_angle`,
`gti_hinge_other_part`, `gti_not_from_assumption`, `gti_sign_changed`.

Reused: `term_across_sign`, `geo_interior_sum_n180`, `geo_congruent_as_same_side`.

## Decisions

- **Hinge, "="**: with the spec's variants the "=" choice could never be right. One problem in five now needs one more step first (the
  angle between from the other two angles, or the third side from the perimeter), and about half of those end in a tie.
- **Hinge figures**: both triangles are drawn alike and the words say that they are not to scale, so the picture does not answer.
  After the right answer a true one takes its place. The problems in x keep the first figure.
- **Hinge, limits for x**: the answer is the textbook one (what the Hinge Theorem and the angle limits give). The two printed third
  sides would narrow it further, so the question asks where "what you know about the two triangles" puts x, and no note says that a
  number works.
- **Pictures in `gti.order`**: the spec asked for true angles, but then the longest side can be picked by eye. A single triangle is
  now drawn in a middling shape that says it is not to scale, and the true one comes after the last part, as in `gti.hinge`.
- **Indirect proof, a borderline case**: AC ≤ 28 for the goal AC < 28 is not a case of the goal, so it is `gti_not_exact_opposite`;
  x > 7 for the goal x ≥ 7 is one, and stays `gti_assumed_goal`.
- **Two thoughts, one choice**: after a perimeter, "more" can be the theorem backwards or the perimeter taken for the third side. When
  the answer is "less" it is named `gti_hinge_reversed`, and the note speaks to both. With two given angles the slip keeps
  `gti_hinge_other_part`, again with a note for both.
- **Counting whole lengths**: the two sides are never 2 apart, where "all below the sum" and "with both limits" are one number.
- **Indirect proof, statements to prove**: every family but the angle sum is also asked the other way around (prove that the lines
  are parallel, that the angles are equal). Otherwise "is not" would always be the statement to prove.
- **Indirect proof, sixth family**: a limit of the third side, which clashes with the Triangle Inequality. Without it "what the problem
  gives" was right in four problems of five. Now it is about half. Part c offers the given, the angle sum, the Triangle Inequality and
  the assumption; the spec's "definition of a midpoint" is out.
- **Indirect proof, angle sum**: the four first lines are all about the same angle (right, not right, acute, not acute). The spec's
  "m∠A ≤ 90" stood out as the only one about the other angle.
- **Denying the given** is a wrong first line, as in the spec, although it says the same as the right one once you do the algebra. The
  note explains that a given fact is not what you question.
- **Shared side**: the shared side is itself the longest in about one problem of five, so it is not a choice that is always wrong.
- **Two parallel lines** are a drawing and not a `GeoFigure`: that figure cannot carry a line's name.
- Some values never come up (a lower limit of 3 or 7 in `gti.hinge`, x = 7 or 24 in `gti.order`): an example in the mistake catalog
  prints them, and the kit would refuse the problem.
- `gti_hinge_reversed` is not offered on part a when DF < AC: there it equals the answer of part b.

## Outside the lesson folder

Nothing but this file.

## After the check

A second person solved the lesson from its words and found eleven faults. All are fixed, and each that a test can hold has one
(`the notes are true`, `every story of gti.sides can appear`, `takes a length with the unit of its story`, the figures).

## Runs

`V="node node_modules/vitest/vitest.mjs run --maxWorkers=2"`. All of these came after the last edit of the lesson and its tests:

- `$V src/content/lessons/geoTriangleInequalities`: 74 passed, 32 s.
- `SWEEP=1 $V src/content/lessons/geoTriangleInequalities`: 74 passed, 231 s.
- `$V src/content/lessons/lessons.test.ts src/engine/matchers src/components/monsters`: 11 files, 80 passed.
- `$V src/pages/flows/PartsFlow.lessons.test.tsx -t "gti\.|there are some"`: 5 passed, the other lessons skipped.
- `npm run typecheck`: clean.

Every problem of all four types is also solved again from its printed words, with plain math: lengths by listing, sides by the laws of
sines and cosines, and the opposites by trying each sentence in many cases.

Not done: the whole suite, and a look in the browser. The figures were read as pictures drawn by a script from the app's own SVG.
