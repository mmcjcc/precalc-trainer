# geo-loci-constructions: loci and constructions

One geometry lesson on the parts kit, built from `geo-loci-constructions.md` (spec): `src/content/lessons/geoLoci/` (prefix `glo`, the spec says `lo`).

## What she gets

| Problem type | What she does |
|---|---|
| `glo.describe` What set of points? | picks the set that fits a rule about distances (from a point, a line, two points, two parallel lines or planes, the sides of an angle), then works out one length or angle of it |
| `glo.count` Points that fit two rules | counts where a circle meets two parallel lines (nearer line, farther line, in all), or where two circles meet |
| `glo.coordinate` Sets of points on the grid | types the two lines at a distance from a line (30 %), the line midway between two lines (25 %), or the two points of a line at a distance from a point (45 %) |
| `glo.construct` Constructions, step by step | names a finished construction (25 %), picks the next step (35 %), says how far to open the compass (15 %), or says why a construction works (25 %) |

About 30 % of the first two types are short stories. No calculator steps: nothing here needs one.

## Mistakes it names

- From the spec: `glo_one_line`, `glo_single_point`, `glo_flat_in_space`, `glo_one_side_only`, `glo_full_gap`, `glo_tangent_as_two`, `glo_crossing_as_one`, `glo_always_cross`,
  `glo_inside_missed`, `glo_from_axis`, `glo_radius_straight_up`, `glo_opening_changed`, `glo_construction_swapped`, `glo_wrong_congruence`.
- Added, so that every wrong choice and the likeliest typed slips have a note: `glo_inside_mixed`, `glo_always_circle`, `glo_points_for_sides`, `glo_miss_misread`, `glo_line_letter`,
  `glo_sum_not_halved`, `glo_wrong_center`, `glo_wrong_pair`.
- Added after the independent check: `glo_side_ignored` (took both sides where the rule names one), `glo_room_ignored` (left the segment or line the rule keeps to),
  `glo_circles_misread` (two circles, compared wrongly), `glo_which_distance` (measured from two things where the rule measures from one point).
- Reused: `geo_midpoint_subtracted`, `geo_distance_not_squared`, `geo_vertices_out_of_order`.

## Decisions

- **The same four sets are offered for a whole family of rules.** The words (in a plane or in space, exactly or at most, on a segment, on one side of the line) decide which is right.
  "At most", "on a segment" and "on one side" were added to the spec for that reason; without them some choices would never be right.
- **`glo.construct` pictures use short dashed compass arcs**, not the full dashed circles of the spec, so they look like a page made with a real compass. They are the kit's own `drawing`s.
- **The next step is a small grid of choices**: this center or that one, with this opening or that one. A step that is already done, as in the spec, could be ruled out by reading alone.
  Copying a triangle was added, so that "each with its own opening" is sometimes right.
- **The step choices use the same words in every construction**: "Keep the opening", "Change the opening", "Change the opening to DE". An equilateral triangle was added. Its four choices
  read like those of a perpendicular at a point of a line, but there keeping the opening is right. Three steps are dealt twice, so no phrase is right more than two times in three.
- **A circle is sometimes the right set.** The rule "as far from the midpoint M as A is" (and the same for a point midway between two parallel lines) was added, because the
  circle was offered as a wrong choice in every such problem and was never right.
- **Triangles in a proof are named in another letter order than the printed angles.** Otherwise she could copy the letters.
- **In a wide angle the length stands near C and the arc is smaller**, so the degrees and the length do not run together.
- **"Which construction?" always offers a construction beside the one it is mixed up with**, twice over.
- **Before she answers, a next-step picture shows only the arcs drawn so far.** The finished construction appears afterward.
- **Proofs from lengths (SSS) and at the crossing (SAS) come up about equally often**, or guessing SSS would pay.
- **No inches.** "3 in from ℓ" is hard to read.
- **Circles that miss each other or a line miss it by 4 units at most**, so the numbers have to be compared.
- **Vertical lines on the grid are at least 4 units apart.** Closer together, a line's label can land beside its neighbor.
- **A wrong count gets a note about what that count would mean**, because the same count can come from more than one mistake.

## Outside the folder

This build changed nothing else. The lesson was already listed in `src/shared/lessons.ts` and in Unit 8 of `src/content/courses.ts`.

## Tests

`geoLoci.test.ts`: the kit's contract, the hand-worked cases of the spec with their slips, checks of the choices, answers in a student's own writing (`16 cm`, `1 = x`, `4, 1`), and each type
solved again from its printed words without the lesson's formulas. Sets are tested on sample points in space, counts come from the equations of the circles, grid answers from trying the whole
numbers, and constructions are carried out with a compass made of numbers.

An independent checker's 15 findings are fixed. Each has a test in "what a checker found" or in the hand-worked cases, and those tests were seen failing first, except the one on the circle choices. Sample problems of every type
were read again afterward, and the changed pictures were drawn and looked at. No one has seen the lesson on a screen yet.

After the last code edit (2026-12-24, on a laptop shared with other work):

- `vitest run src/content/lessons/geoLoci/geoLoci.test.ts --maxWorkers=2`: 82 of 82 passed; the tests took 30 s, the whole run 36 s.
- `SWEEP=1` on the same file (2000 seeds a type): 82 of 82 passed, 169 s.
- `npm run typecheck`: no errors.
- `vitest run src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters --maxWorkers=2`: 11 files, 177 of 177 passed. After this run only
  one `export` and the lesson's own test changed.
