# geo-coordinate-proofs-symmetry: coordinate proofs, and symmetry and compositions

Two geometry lessons on the parts kit, built from `geo-coordinate-proofs-symmetry.md` (spec):

- `src/content/lessons/geoCoordProofs/` (prefix `gcp`, the spec says `cp`)
- `src/content/lessons/geoSymmetry/` (prefix `gsy`)

## What she gets

| Problem type | What she does |
|---|---|
| `gcp.place` Placing a figure | picks the coordinates of the missing vertex of a rectangle, square, parallelogram, isosceles trapezoid or isosceles triangle, then often the length of a side |
| `gcp.prove` Coordinate proofs | works out midpoints, lengths or slopes in letters, then picks what they prove about every figure of that kind |
| `gsy.figure` Lines of symmetry and turns | lines of symmetry and smallest turn of named figures and regular polygons, the polygon that belongs to a turn, the vertex a turn leads to |
| `gsy.double` Reflections in a row | reflects a point in two parallel lines of the grid (40 %), or names the one motion that several reflections make and its size: two parallel lines 20 %, two crossing lines 22 %, three parallel lines 9 %, two parallel lines and one across both 9 % |
| `gsy.glide` Glide reflections | slides one or two points along a line and reflects them in it (x-axis, y-axis, y = b, x = a in equal parts) |

Every algebraic answer is a choice of four. Numbers, angles and points are typed. No calculator steps: nothing here needs one.

## Mistakes it names

- From the spec: `gcp_too_special`, `gcp_extra_letter`, `gcp_leaned_wrong_way`, `gcp_coordinates_switched`, `gcp_half_left_off`, `gcp_shown_too_much`; `gsy_diagonals_counted`,
  `gsy_lines_doubled`, `gsy_half_turn_step`, `gsy_interior_for_turn`, `gsy_half_turn_assumed`, `gsy_half_turn_missed`, `gsy_turned_other_way`, `gsy_double_missed`,
  `gsy_motion_swapped`, `gsy_glide_one_step`.
- Added while building: `gcp_length_not_subtracted`, `gcp_half_one_term`, `gcp_coefficient_not_squared`, `gcp_squares_subtracted`, `gcp_slope_not_divided`, `gcp_slope_sign`;
  `gsy_lines_of_special`, `gsy_lines_missed`, `gsy_start_counted`, `gsy_flip_left`, `gsy_started_over`.
- Added after the check: `gcp_one_length_twice`, `gcp_numbers_traded`, `gcp_sign_lost`, `gcp_halved_twice`; `gsy_lines_halved`, `gsy_third_line_left_out`, `gsy_slide_across`,
  `gsy_slide_left_out`.
- Reused: `geo_midpoint_subtracted`, `geo_distance_no_root`, `geo_distance_not_squared`, `geo_compose_wrong_order`, `geo_reflect_from_origin`, `geo_reflect_other_axis`,
  `geo_translate_reversed`.

## Decisions

- **The choices of a computing part in a proof are two pairs**: this problem's numbers and their look-alike (the numbers of a and b traded, or the other sign in front of b),
  each worked correctly and with one slip. In four of ten midpoint problems the slip is "halved twice", so the right numbers are the larger ones there. A test plays seven fixed
  rules ("smallest numbers", "root with a plus and the larger numbers" ...) on the choices alone: each of them wins less than 62 % of the time.
- **Which slip stands beside the right answer comes from the seed**, so one part no longer shows all the slips of the spec at once. All of them still come up.
- **Midpoint problems lean left and right equally often**, with the larger number in front of a, so the sign in front of b is no hint.
- **The letters of the triangle are in any order.** In the order of the alphabet the first two would always name the third side.
- **Two cards instead of one.** The computing parts open the three formulas. What each kind of result can show is on `gcp-shown`, in words that no conclusion uses.
- **A lost minus sign and subtracting give the same midpoint in a figure that leans left.** The note there speaks of the wrong sign, which is true of both.
- **The midpoint slip is (4a − b, c), not the spec's (4a − b, −c).** A lone negative second coordinate would show that the choice is wrong.
- **Parallelograms and triangles may lean to the left**, and a second parallelogram proof (its opposite sides are congruent) was added. Without it "opposite sides are congruent" would
  never have been right.
- **In `gcp.place` the length of a side is not asked** for a square, an isosceles triangle or a parallelogram that leans right: there the printed coordinates show it.
- **"Only a full turn" is offered as 360°**, so that all four choices have the same shape.
- **Turns half a step past the half turn are left out for the pentagon and the nonagon**: one step too few and the other direction end at one vertex there. The triangle keeps its
  240° turn, and its note speaks of both thoughts.
- **Three reflections** were added to `gsy.double` (not in the spec), so that each of the four motions is right now and then. For three parallel lines the second part follows a point
  of the first line; for the glide reflection it asks for the slide.
- **Numbers are drawn again when two ways of going wrong with two reflections lead to one point**, so that every note is true of the student who typed it.
- **Line names in the pictures of two and three lines** are written beside a short piece of the line. The kit's figure check refuses names on lines (an old rule of Unit 5).
- A sign change that leaves the point where it was (the point has a 0 there) is not named as a slip.
- Exceptions to the limits on repeated answers, with reasons in the test file: parts a and b of `gsy.figure`. A test of its own holds typed counts of lines under 20 %.

## Outside the folders

`src/content/parts/read.ts` and `number.ts`: a point may be typed with the name of a second image, J″(3, 4) or J″ = (3, 4), as the label prints it. Tested in `read.test.ts`.

## Tests

`geoCoordProofs.test.ts` and `geoSymmetry.test.ts`: the kit's contract, the hand-worked cases of the spec with their slips, checks of the choices, and each type solved again from its
printed words with plain math. For the symmetry lesson that means real points: every fold and turn of an example figure is tried, and a lopsided flag is followed through both reflections.

Two problems of each variant were read in full after the check. No one has looked at the lessons on a screen yet, the new pictures with three lines included.

After the last code edit (2026-12-24, on a laptop shared with other work):

- `vitest run` on the two lessons, `src/content/parts`, `src/content/lessons/lessons.test.ts`, `src/pages/flows/PartsFlow.lessons.test.tsx` and `src/components/monsters`
  (`--maxWorkers=2`): 1992 of 1992 passed, 385 s. The coordinate proofs alone take about a minute on a busy laptop.
- `SWEEP=1`: the coordinate proofs 49 of 49. All tests of the symmetry lesson passed in the sweep before, and it has not changed since.
- `npm run typecheck`: no errors.
