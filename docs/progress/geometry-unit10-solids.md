# Honors geometry Unit 10 (first half) — prisms and pyramids

Content stage that opens Unit 10 (surface area and volume of right prisms and regular pyramids), on branch
`geometry-unit10` (working copy `C:\work\geo9`). Uncommitted, for review.

## Why

A right prism and a regular pyramid are the first solids whose area and volume she computes exactly. The lateral
area uses the perimeter (and, for a pyramid, the slant height). The total area adds the bases: two for a prism, one
for a pyramid. The volume is the base area times the height, and a pyramid takes a third of that. The slant height,
the height and the apothem form a right triangle, and a lateral edge, the slant height and half a base edge form
another. Every answer is exact: a whole number, a fraction in lowest terms, a simplest radical, or two unlike terms.

## What she gets

A new unit after Unit 9: `g10`, label "Unit 10", title "Surface area and volume", holding one module,
`geoPrismsPyramids` "Prisms and pyramids" (order 35). Blurb: "Lateral area, total area and volume of right prisms
and regular pyramids."

Question kinds `solidArea` and `solidVolume`. A prism is `solidVolume` when a part asks the volume or the height,
and `solidArea` otherwise. A pyramid is `solidVolume` when a part asks the volume or the given is the volume, and
`solidArea` otherwise.

| template | title | asks |
|---|---|---|
| `sv.prism` | Prisms | a right prism (rectangle, square, right triangle with Pythagorean legs, equilateral triangle, regular hexagon, or a cube): the lateral area, the total area and the volume, all three or one of them; or the height from the volume and the base; or a cube's edge from its total area |
| `sv.pyramid` | Regular pyramids | square, regular hexagonal, or equilateral triangular base; the base edge and one of the height, the slant height, or (square only) a lateral edge. Two to four parts, in the order slant height, height, lateral area, total area, volume |
| `sv.reverse` | Working backwards | a prism's height from its volume; a square pyramid's height from its volume; a square pyramid's slant height from its lateral area |

Units are cm, m, in, ft. An ask says "square inches" and "cubic inches" when the unit is inches, and keeps cm², m²,
ft² (and the cubic forms) otherwise. A sum such as `90 + 18√3` uses the existing sum stage. Its hint is
`SUM_HINT10` (`Two terms, like 43 + 7√11.`), new, and not the circle module's π hint. A single quantity uses
`EXACT_HINT9`. Those example numbers, plus 0, 1, 90 and 180, are in `RESERVED10` and are refused as answers.

The screen is the shared geometry flow, unchanged. The prompt grammar is the comment at the top of
`unit10Solids.ts`. The solve test parses that grammar and does not call a generator helper.

Prisms are drawn in an oblique projection with the base at its true size in the picture plane (a regular hexagon stays
regular; a right angle of the base stays a right angle) and depth a unit vector, so a true height is drawn at its true
length. Pyramids are drawn in the standard textbook oblique (cabinet) view: the base lies flat, mapping base point
(x, z) to page (x + k·z·cos θ, k·z·sin θ) with k = 1/2 and θ ∈ {30°, 40°, 45°, 150°, 140°, 135°} (receding up-right
or up-left), and the apex sits straight above the base center at its true height so the altitude is vertical. The
pyramid base is turned a quarter turn so edge 0's apothem runs horizontally along x (true length on the page), keeping
the right-angle mark at the center a true square and the slant height a–m at true length. Visible edges are solid and
hidden edges are dashed, using the parallel-projection back-face test for pyramids (the bottom base is never visible
from above, so a base edge is solid iff its lateral face is visible, and a lateral edge is solid iff either adjacent
face is visible). The pyramid's altitude and apothem are always dashed, and the right-angle mark at the center stays.
A label shows only a length the prompt gives. The variant, the numbers, which quantity is asked, the pose, the unit and
the opener all come from `makeRng(mixSeed(seed, k))`; the variant is fixed per seed through `modeOf`. A generated seed
gets 160 attempts.

## Named mistakes

Eight new ids, in `GEO_UNIT10_MISTAKE_IDS` (grade.ts, after the Unit 9 ratio list, in `GeoMistakeId` and
`isGeoMistake`), at the end of the geo region of `ErrorPatternId`, in the catalog after the probability entry, and
at the end of The Mismeasurer's `variants` (its `family` sentence extended). Each is the exact value that slip
gives on that solid.

| id | what she did (examples) |
|---|---|
| `geo_pyramid_volume_not_third` | the third left off a pyramid's volume (base 10, height 12: `1200` for `400`); going back, the height divided by three (`4/3` for `4`) |
| `geo_prism_volume_third` | a third put on a prism's volume (legs 3 and 4, height 10: `20` for `60`); going back, the height multiplied by three (`15` for `5`) |
| `geo_slant_for_height` | the slant height used as the height in the volume (one third of 100 times 13: `1300/3` for `400`) |
| `geo_height_for_slant` | the height used as the slant height in the lateral area (half of 40 times 12: `240` for `260`) |
| `geo_bases_left_off` | the total area with the bases left off (the lateral area `70` given for `94`); on a cube's edge, the square root of the total over four faces |
| `geo_prism_one_base` | a prism's total with only one base (`82` for `94`); on a cube's edge, the square root of the total over five faces |
| `geo_pyramid_two_bases` | a pyramid's total with two bases (`132` for `96`) |
| `geo_lateral_edge_for_slant` | a lateral edge used as the slant height (half of 24 times 5: `60` for `48`) |

Reused, not redefined: `geo_area_not_halved` (a pyramid's lateral area without the half, and a triangular base whose
half was left off, so the prism volume is doubled), `geo_half_applied` (a half put on a prism's lateral area or
volume), `geo_perimeter_for_area`, `geo_apothem_for_radius`, and the Unit 7 Pythagorean slips
`trig_pythag_added`, `trig_pythag_subtracted`, `trig_side_not_rooted`.

`UNIT10_RULE_FOR` maps the eight new ids onto the prism or pyramid card that slip breaks. It does not map the three
Pythagorean ids. The flow opens `GEO_RULE_FOR` before the part's own card, and those three already open a
Pythagorean card on Unit 7. Putting the slant card in the shared map would make Unit 7 look up a card that module
does not have. A Unit 10 part sets its own card to the slant-height card, which is what shows when the shared map
has no entry. Reused area ids keep the cards they already open.

Rule cards and catalog lessons use letters and words, no digits.

## Design decisions for review

- **A lateral edge is not labeled on the picture edge.** Oblique projection shortens a pyramid's lateral edge, so
  the number sits on a parallel copy of the true length (`x0`–`x1`), in the direction of a visible lateral edge.
  The shape test requires every true-length labeled segment's drawn length to equal the parsed label, and checks
  receding base-edge labels by undoing the exported cabinet map (`PYR_OBLIQUE_K`, `PYR_OBLIQUE_THETAS`).
- **A given pyramid height goes on the altitude when it fits.** The altitude stays vertical and dashed, with the
  right-angle mark at the center. If the label clears all edges and marks at 375 px it sits directly on `a`–`o`;
  otherwise it moves to a vertical true-length copy just outside the solid (`y0`–`y1`). A given slant height is
  labeled on `a`–`m` when that segment has room, otherwise on a parallel copy (`z0`–`z1`). A given base edge sits on a
  visible base edge (not `b0`–`b1`), preferring one parallel to x (true length on a square; a visible receding edge on
  a hexagon or equilateral triangle). A prism's height is a lateral edge, drawn at its true length, so that number
  stays on a visible lateral edge.
- **The altitude–apothem right angle stays true.** The pyramid base is turned a quarter turn so edge 0's apothem runs
  horizontally along x toward the receding side; the vertical altitude meets it at a true square on the page, and `a`–`m`
  has true length on a visible lateral face. The altitude, apothem and right-angle mark are never dropped to make a
  label fit. If a label cannot sit cleanly, the pose changes.
- **Edge-given pyramids are square only.** A hexagonal or equilateral pyramid rolled as "lateral edge" is drawn
  from the slant height instead, so every length stays a whole number or a simplest radical.
- **The equilateral base is included** on both prisms and pyramids, though the brief marked the pyramid's
  equilateral base optional.
- **A cube's edge, worked backwards, stays on `sv.prism`**, not on `sv.reverse`. The slips reuse
  `geo_bases_left_off` (square root of the total over four), `geo_prism_one_base` (over five),
  `geo_perimeter_for_area` (the total over twelve) and `trig_side_not_rooted` (the area of one face, the total over
  six). If either square root is not an exact quantity the seed is refused. No trap ships the integer 1 in its
  place.
- **A triangular prism's volume** uses `geo_area_not_halved` for "left the half off the base" (twice the volume),
  not a new id.
- **The hexagonal pyramid in the hand list is two problems.** Its total area and its volume are both `162√3`, and
  one problem may not ask both. One asks the slant height, the lateral area and the total area; the other asks the
  volume (no third: `486√3`).
- **The equilateral prism of edge 6 and height 5 does not ask the lateral area.** That area is 90, which the shared
  gate reserves. The hand problem asks the total area and the volume. A generated lateral answer of 90 is refused
  and retried. `SUM_HINT10`'s example numbers are reserved the same way.
- **Generated pyramid problems ask at most four parts.** A hand build may ask five (the square pyramid with a
  lateral edge asks the slant height, the height, both areas and the volume). Stage ids run from a through e.
- **One pose per generated attempt; a hand build walks a fixed list** (16 depth angles, 8 turns, 2 reflections for
  prisms; the 6 cabinet angles `30°, 40°, 45°, 150°, 140°, 135°` for pyramids) until every label is clean.

## Deviations

- `geometry.unit9c.test.ts`: the eleven circle ids are `variants.slice(-28, -17)`, because nine ratio ids and eight
  solid ids are appended after them.
- `geometry.unit9d.test.ts`: the nine ratio ids are `variants.slice(-17, -8)`.
- `Home.test.tsx`: the geometry Unit 1 button is `/Unit 1\b/`. `/Unit 1/` also matches "Unit 10". The precalc Unit 1
  button uses the same boundary. A first visit to Honors Geometry lands on Unit 10.
- `generators.test.ts`: `MODULES` length is 77 and lists `geoPrismsPyramids`.
- No change to `answer.ts`, `GeoFigure.tsx`, `unit7Build.ts`, `GeometryFlow.tsx`, or anything in `src/engine/`
  other than the eight catalog entries.

## Not done

- No new monster species (the list is at its ceiling); the eight ids are variants of The Mismeasurer.
- Cylinders, cones and spheres are not in this module.
- No dev server and no browser check. Figures are verified by `figureIssues7` at 375 px and by the solve test,
  which measures the drawing against the lengths parsed from the prompt.

## Verification

Runs after the last code edit, from `C:\work\geo9` in Git Bash, on 2026-12-09. Only this document was edited after
them. Scratch logs were deleted after the counts below were taken.

- `export PATH=$HOME/bin:$PATH` then `npm run typecheck` (app, node and server configs): exit 0.
- The files below, `node node_modules/vitest/vitest.mjs run <files> --maxWorkers=2 --testTimeout=240000`: exit 0.
  13 files passed (13); 361 tests passed (361); duration 815.32 s. jsdom printed `Not implemented: Window's
  scrollTo()` three times; that is not a failure.

```
src/content/modules/geometry/geometry.unit10.hand.test.ts
src/content/modules/geometry/geometry.unit10.test.ts
src/content/modules/geometry/geometry.unit10.solve.test.ts
src/pages/flows/GeometryFlow.unit10.test.tsx
src/content/modules/geometry/geometry.unit9c.test.ts
src/content/modules/geometry/geometry.unit9d.test.ts
src/content/modules/generators.test.ts
src/pages/Home.test.tsx
src/content/courses.test.ts
src/components/WorkedExample.figures.test.tsx
src/problem/tutorContext.test.ts
src/problem/workedExample.test.ts
src/components/monsters/species.test.ts
```

The whole suite was not run.

## Review (Claude, 2026-12-09)

Seventy-five generated problems (25 per template) were worked by hand. Every answer and every slip value was right.
Changes made in review:

- **Textbook numbers on pyramids.** Odd base edges and equilateral edges that are not multiples of 6 gave answers
  such as `√3237/6` and `(169√4631)/24`. A square or hexagonal base now takes an even edge (4 to 16) and an
  equilateral base an edge of 6, 12 or 18. A roll is refused unless the height and the slant height are whole
  multiples of a root no bigger than √50 and every area and volume asked stays under √50 (`tidyPyramid`,
  `MAX_RAD10`). An equilateral base rolled as "lateral edge" now takes the height, not the slant height, because few
  whole slant heights over that base leave a tidy height and the same problem kept repeating.
- **Slips match how the length is found.** The slant height from the lateral area and the height from the volume take
  no square root, so they no longer offer `trig_side_not_rooted`, `trig_pythag_added`, `trig_pythag_subtracted` or
  `geo_apothem_for_radius`. A slant height found from a lateral edge is a leg, so it offers `trig_pythag_added`
  (√(e² + (s/2)²)), not the subtraction slip, and opens the lateral-edge card with a nudge about that triangle. The
  slant height from the lateral area opens the pyramid lateral-area card and says to divide by half the perimeter.
- **Perimeter for the base, working back from a pyramid's volume** is 3V ÷ p (it was V ÷ p, which is two slips).
- **A triangular prism's height from its volume** now also offers `geo_area_not_halved`: the half left off the base
  gives half the height.
- New tests in `geometry.unit10.hand.test.ts` for each of these, and a sweep of 200 pyramid seeds for the radicand
  limit.

## Figures and reveals (follow-up)

- **Textbook cabinet view for pyramids.** Rewrote `projectPyramid` and `pyramidFigure` in `unit10Solids.ts` (leaving
  `projectPrism` and `prismFigure` untouched) so the base lies flat under the cabinet oblique map
  `(x + k·z·cos θ, k·z·sin θ)` with exported `PYR_OBLIQUE_K = 0.5` and `PYR_OBLIQUE_THETAS = [30, 40, 45, 150, 140, 135]`
  (up-right and up-left), the apex sits directly above the base center at true height `h` and outside the drawn base
  polygon, edge 0's apothem runs horizontally at true length, `a`–`m` keeps true slant length, and hidden base and
  lateral edges are dashed by the parallel-projection back-face test. Height labels sit on `a`–`o` when clean and fall
  back to `y0`–`y1`; base-edge labels sit on a visible edge (preferring one parallel to x).
- **Worked reveals.** Replaced one-line restatements in `buildPrism` and `buildPyramid` with 1–2 short lines showing
  each computation using exact formatting helpers (`say`, `textOf`, `qSay`, `sqSay`). The base area `B = …` is written
  out once per problem where a base area is used, and earlier-stage reveals never leak a later part's answer (e.g.
  when `h = 3` on a pyramid makes `B = V`).
- **Tests.** Updated `geometry.unit10.test.ts` and `geometry.unit10.solve.test.ts` to verify the apex is directly above
  the base center at true height and outside the drawn base polygon, back-face visibility matches dashed/solid edges,
  and receding base-edge labels unproject to their stated length while all true-length labels keep exact page length.
  Added three hand tests in `geometry.unit10.hand.test.ts` pinning worked reveals (square base 16 / height 10, regular
  hexagon base 12 / height 10, and reverse slant height / cube edge).
- **Verification (follow-up).** Runs after the last code edit on 2026-12-09 (only this document was edited after them):
  - `npm run typecheck`: exit 0 (app, node, and server configs).
  - `npm test`: exit 0; 478 test files passed (478), 7,939 tests passed (7,939), 0 failed; duration 1460.75s (jsdom
    `Window's scrollTo()` and `HTMLCanvasElement's getContext()` notices only, not failures).
  - `npm run build`: exit 0 (`npm run typecheck` + `vite build`, 2,373 modules transformed, built in 25.00s).

## Files

Added:

- `src/content/modules/geometry/unit10Solids.ts`
- `src/content/modules/geometry/unit10SolidRules.ts`
- `src/content/modules/geometry/geometry.unit10.test.ts`
- `src/content/modules/geometry/geometry.unit10.solve.test.ts`
- `src/content/modules/geometry/geometry.unit10.hand.test.ts`
- `src/pages/flows/GeometryFlow.unit10.test.tsx`
- `docs/progress/geometry-unit10-solids.md`

Changed:

- `src/shared/types.ts` (`geoPrismsPyramids`, eight mistake ids)
- `src/content/types.ts` (`solidArea`, `solidVolume`)
- `src/content/modules/geometry/grade.ts` (`GEO_UNIT10_MISTAKE_IDS`)
- `src/content/modules/geometry/rules.ts` (spread `UNIT10_RULE_FOR`)
- `src/content/modules/geometry/index.ts` (register `geoPrismsPyramids`)
- `src/content/courses.ts`, `src/content/courses.test.ts` (unit `g10`)
- `src/engine/matchers/catalog.ts` (eight entries after `geo_probability_complement`)
- `src/components/monsters/species.ts` (eight ids at the end of `mismeasure`, its family sentence)
- `src/problem/tutorContext.ts`, `src/problem/tutorContext.test.ts`
- `src/problem/workedExample.ts` (`sv.prism`, `sv.pyramid`, `sv.reverse`)
- `src/components/WorkedExample.figures.test.tsx`
- `src/content/modules/generators.test.ts` (77 modules)
- `src/content/modules/geometry/geometry.unit9c.test.ts`, `geometry.unit9d.test.ts` (Mismeasurer slices)
- `src/pages/Home.test.tsx` (Unit 10, and `/Unit 1\b/` so it is not Unit 10)
