# Cylinders, cones and spheres (`geoRoundSolids`, prefix `grs`) and composite and similar solids (`geoSimilarSolids`, prefix `gss`)

Spec: `geo-round-solids.md`. Two lessons of the parts kit, in `src/content/lessons/geoRoundSolids/` and `src/content/lessons/geoSimilarSolids/`.
The second one borrows the writing, the drawing pieces and the card texts of the first.

## What she gets

- `grs.cylinder`: lateral area, total area and volume from the radius or the diameter; back from the lateral area, the total area or the volume.
- `grs.cone`: the slant height or the height first, then areas and volume; back from the volume or the lateral area. Three in ten of the
  cones that give the height have a slant height with a root.
- `grs.sphere`: area and volume, back from either, and half of a sphere with its flat face.
- `gss.composite`: a cone on a cylinder (volume, or the outside without the bottom), a hemisphere on a cone, a cylinder with round ends, a
  drilled block (an answer like 1440 − 90π), and one, two or three balls that just fit in a can.
- `gss.similar`: ratios of lengths, areas and volumes; back from two areas or two volumes; the other solid's area or volume; a cone or a
  pyramid cut parallel to its base; and "similar or not?" with cylinders and cones.

Every answer is exact. All types but the backward spheres, the two "back from" types and "similar or not?" have a figure in the true
proportions. Nineteen cards, letters only.

## Slips

- `grs_`: `cone_not_third`, `cylinder_third`, `bases_left_off`, `cylinder_one_base`, `cone_two_bases`, `height_for_slant`, `slant_for_height`,
  `cone_lateral_doubled`, `area_volume_swapped`, `sphere_four_left_off`, `sphere_third_left_off`, `sphere_not_cubed`, `cube_root_as_square`,
  `hemisphere_not_halved`, `hemisphere_face_left_off`, `radius_not_rooted`, `lengths_added`, `diameter_for_leg`.
- `gss_`: `ends_counted_twice`, `piece_missed`, `joined_face_counted`, `hole_added`, `hole_ignored`, `unlike_terms`, `ball_height`,
  `volume_ratio_not_cubed`, `volume_ratio_squared`, `area_ratio_cubed`, `volume_ratio_not_rooted`, `added_same_amount`, `same_kind_similar`,
  `piece_not_similar`, `whole_for_piece`, `inside_for_empty`, `hole_too_wide`.
- Not in the spec, added because they were likely wrong answers without a name: `grs_radius_not_rooted`, `grs_lengths_added` (radius + height as
  the slant height), `gss_piece_missed` (one end, one ball), `gss_unlike_terms` (1440 − 90π made into 1350π), `gss_ball_height`,
  `gss_area_ratio_cubed`, `gss_same_kind_similar`, `gss_piece_not_similar`. The spec's `geo_rnd_...` ids became `grs_...` and `gss_...`, as the kit asks.
- After the check: `grs_diameter_for_leg` and `gss_hole_too_wide` stand where the shared entry about the diameter says "too big" and this slip makes the
  answer too small. `gss_whole_for_piece` answers the question about the piece below a cut; the shared "part of the whole" entry advises the opposite.
  `gss_inside_for_empty` is the volume of the balls given for the space around them.

## Decisions

- Two slips that meet in one value (with radius 4, half of r² is the diameter): `solidPart` in `geoRoundSolids/write.ts` takes the place of `makePart` and
  tells both stories, "Two mistakes lead to this number. You ... Or you ...". The card is the one of the first slip.
- Things have a range of sizes in centimeters and of shapes (`Thing`, `thingsFor`). A pile of sand or gravel is at most three quarters as high as its
  radius. Composite solids always have a thing: without one of that size the numbers are drawn again. Drilled blocks come in cm and inches only.
- The space around two balls is as large as one ball. With two balls the worked line for the balls goes to both at once, and
  the slip "one ball" is not offered in the steps, because it would be the last answer.
- Cylinder, back from the lateral area: no slip with the diameter, because the problem gives the radius.
- The parts kit takes the place of the spec's recipe (its `geoTemplate`, wiring and count tests). Ids and prefixes follow `src/shared/lessons.ts`.
- No ellipse was added to `GeoFigure`. The kit's `drawing` figure draws the solids, so no shared figure code changed. `GeometryFlow` did not
  change either: the kit has the π and √ keys on every exact part.
- `trig_side_not_rooted` is used for the slant height only. Its lesson speaks of right triangles, so a radius that stays squared has its own slip.
- A slip that gives a LATER part's answer is not offered, because its note would tell her. So that these slips are met too, some problems ask
  only one or two of the questions: the volume of a sphere given for its area, small piece to the piece below for small to whole.
- One composite problem in four asks only the last question. She has to find the pieces herself; the worked answer has every step.
- Two or three balls in a can are new. One ball alone has only a handful of different problems.
- Ratios are asked in both directions, and the question says which. A cut always compares the small solid first.
- "Similar or not?" has no figure, because a true figure would show the answer. The worked line for a ratio there stops at "divide the top and
  the bottom by 2": when the solids are similar, the finished line would be the next answer.
- In "find the other one" the given area or volume is one that a solid with that length can have. Spheres are left out: their size settles the area.
- With the diameter given, "twice the radius" on the side of a cone has two stories, so its note says only what the value is.
- Solids more than 1 : 4 apart are drawn closer in size, and the problem says "The figure is not drawn to scale."
- `grs.cone`, part d repeats an answer in up to 25 % of its problems (the reason stands in the test): only cones with whole sides have four parts.

## Checked by hand

Every case of the spec's section 7 is a test, answers and slips. Each of the five types is also solved again from its printed words: the
composite volumes by adding up slices, the first lesson by formulas of the test's own. More than thirty problems of each type were read as printed text,
and 24 laid-out figures of each type were looked at, redrawn from their shapes and labels by a small script. That was before the second check; the figure code
has not changed since, only the things and sizes the problems draw. Nobody has seen the lessons in a browser.

## Runs

After the last edit, `V="node node_modules/vitest/vitest.mjs run --maxWorkers=2"`:

| command | result |
|---|---|
| `npm run typecheck` | no errors |
| `$V src/content/lessons/geoRoundSolids src/content/lessons/geoSimilarSolids src/content/lessons/lessons.test.ts` | 3 files, 153 tests passed, 27 s |
| `SWEEP=1 $V src/content/lessons/geoSimilarSolids src/content/lessons/geoRoundSolids` (2000 seeds a type) | 2 files, 121 tests passed, 89 s |
| `$V src/pages/flows/PartsFlow.lessons.test.tsx -t "grs\.\|gss\.\|there are some\|written out"` | 7 passed, 92 skipped (other lessons) |
| `$V src/components/monsters` | 9 files, 44 tests passed |

The whole suite was not run.
