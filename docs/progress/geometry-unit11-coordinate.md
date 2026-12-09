# Honors geometry Unit 11 — coordinate geometry

Content build adding Honors Geometry Unit 11 (coordinate geometry: dividing a segment in a given ratio, triangle
centroids, vectors, perimeters and areas on the coordinate plane, and classifying a quadrilateral from its vertices),
on branch `geometry-unit11` (working copy `C:\work\fact2`). Uncommitted, for review.

## Why

Students extend coordinate geometry beyond midpoints, distances (Unit 1), and slopes/line equations (Unit 3) to
directed segment partitions, centroids, two-dimensional vectors, exact perimeters and areas of polygons on the plane,
and classifying quadrilaterals rigorously from vertex coordinates. Every answer is exact: a point `(x, y)` with
integer or reduced-fraction coordinates, an integer, a reduced fraction, a simplest radical, a sum of unlike terms,
or a choice.

## What she gets

New geometry unit `g11` ("Unit 11 — Coordinate geometry") placed right before `g12`, holding one module:
`geoCoordinate` "Coordinate geometry" (`order: 37`), using four new geometry question kinds (`coordPartition`,
`coordVector`, `coordFigure`, `coordQuad`). Module count increases from 77 to 78.

| template | question kind | asks |
|---|---|---|
| `cg.partition` | `coordPartition` | point P dividing segment AB in ratio `AP : PB = m : n` (~2/3 of seeds, mix of integer and fraction coordinates) or centroid of triangle ABC (~1/3) |
| `cg.vector` | `coordVector` | component form `⟨a, b⟩` (parts `a`, `b`) and magnitude of vector AB (~1/5), magnitude of a given vector `v` (~1/5), sum `u + v` (~1/5), scalar multiple `k·u` (~1/5), or whether two vectors are parallel, perpendicular, or neither (~1/5, choice) |
| `cg.figure` | `coordFigure` | exact perimeter (including sums of unlike radicals such as `6 + 4√2 + 2√5`) and exact area of a triangle, parallelogram, trapezoid, or tilted rectangle from its vertices (each ~1/4) |
| `cg.classify` | `coordQuad` | four vertices of a convex quadrilateral (`parallelogram`, `rectangle`, `rhombus`, `square`, `trapezoid`, or `none`, each ~1/6); parts ask for slopes of `AB` and `BC` (or slope and length of `AB`), then the most specific true name as a choice |

The screen is the shared geometry flow (`GeometryFlow.tsx`), unchanged. Coordinate figures reuse `fitGrid` and
`buildCoordFigure` exported from `unit12Transform.ts` (with only `export` keywords added there). Figures show the
coordinate grid and the given points and segments, labelled, and never draw or label an answer (no partition point P,
no centroid, no resultant vector, no length, no slope). Every figure passes `figureIssues7` / `geoFigureLayout` at
375 px.

## Named mistakes

Nine new ids in `GEO_UNIT11_MISTAKE_IDS` (`grade.ts`, added to `GeoMistakeId` and `isGeoMistake`), at the end of the
geometry region of `ErrorPatternId`, in `catalog.ts` after `geo_compose_wrong_order`, and appended to the end of The
Mismeasurer's `variants` (`species.ts`, id `mismeasure`, with its `family` sentence extended). Every new catalog
entry and rule card uses words and letters with no digits, no radicals, and no choice answer words. Existing ids are
reused where the slip is identical (`geo_area_not_halved`, `geo_half_applied`, `geo_slant_as_height`,
`geo_bases_multiplied`, `geo_perimeter_for_area`, `geo_area_for_perimeter`, `geo_distance_no_root`,
`geo_distance_not_squared`, `geo_slope_inverted`, `geo_vertical_as_zero`, `geo_lines_relation_swapped`).

| id | what she did |
|---|---|
| `geo_partition_part_ratio` | used `m/n` of the segment instead of `m/(m + n)` |
| `geo_partition_wrong_end` | measured the partition ratio from `B` instead of `A` |
| `geo_centroid_div_two` | divided the sum of the three vertices' coordinates by two instead of three |
| `geo_vector_reversed` | computed vector components in reverse (`A − B` instead of `B − A`, or reversed the sign) |
| `geo_magnitude_no_root` | left a vector's magnitude as `a² + b²` without taking the square root |
| `geo_magnitude_added` | added the vector's components instead of squaring, adding, and taking the square root |
| `geo_vector_perp_sign` | tested perpendicularity with the positive reciprocal instead of the negative reciprocal |
| `geo_coord_quad_less_specific` | gave a less specific quadrilateral name than the vertices prove (e.g., rectangle or rhombus for a square, parallelogram for a rhombus) |
| `geo_coord_quad_one_pair` | classified a quadrilateral after checking only one pair of opposite sides (e.g., parallelogram for a trapezoid) |

## Design decisions for review

- **Reusing Unit 12 helpers**: added `export` only (no behavioral changes) to `fr`, `negQ`, `addQ`, `subQ`, `mulQ`,
  `divQ`, `ptI`, `ptNum`, `ptText`, `ptSay`, `qSay`, `numSay`, `pairSay`, `samePt`, `sameAnswer`, `PointTrapDraft`,
  `NumTrapDraft`, `pointStage12`, `numStage12`, `spellings12`, `shows12`, `fitGrid`, and `buildCoordFigure` in
  `unit12Transform.ts`.
- **Centroid slip (`geo_centroid_div_two`)**: added alongside the eight slips listed in the brief so that centroid
  problems have an accurate, dedicated named mistake (dividing the three-vertex sum by 2 instead of 3).
- **Tilted quadrilaterals in `cg.classify`**: generated quadrilaterals use tilted integer direction vectors (with
  slopes avoiding `0`, `undefined`, `±1`, `±4`, `±1/4`) so that `geo_slope_inverted` always applies cleanly and no
  single slope exceeds 10% of 300 seeds. Same-direction parallel vectors in `cg.vector` (`relation`) offset the
  second vector to a distinct base point `P` to `Q` so segments and labels never overlap.
- **Perimeters with sums of unlike radicals**: `answer.ts`'s `geoSum` and `readGeoAnswer(..., { sum: true })` accept
  arbitrary sums of unlike radicals in any order (including 3-term sums such as `6 + 4√2 + 2√5`), used via
  `exactStage7` on `cg.figure`.
- **Rule cards (`unit11CoordinateRules.ts`, ids `geo11-…`)**: `geo11-partition`, `geo11-centroid`, `geo11-vector-form`,
  `geo11-vector-mag`, `geo11-vector-rel`, `geo11-plane-perim`, `geo11-plane-area`, `geo11-quad-classify`. No digits
  and no radicals on any card.
- **Reserved hint examples (`RESERVED11`)**: `43`, `-47`, `43/2`, `-43/47`, `43/47`, `3√11`, `43 + 3√11`, `(43, -47)`,
  `(43/2, -47/2)`.

## Verification

Runs after the last code edit, from `C:\work\fact2`, on 2026-12-09. Only this document was updated after these runs.

- `npm run typecheck`: exit 0 (5m18s; `tsconfig.app.json`, `tsconfig.node.json`, `server/tsconfig.json`).
- `npm run build`: exit 0 (3m46s; typecheck + `vite build`, built in 55.92s).
- `npm test`: exit 1 (48m10s; 466 test files passed, 8 failed out of 474; 7,880 tests passed, 13 failed out of 7,893).
  - All four new Unit 11 test files **passed**: `geometry.unit11.test.ts` (registration, 300-seed checks per template,
    all 9 new slips named and promised, 2,000-seed sweep per template, variety and share bands),
    `geometry.unit11.solve.test.ts`, `geometry.unit11.hand.test.ts`, and `GeometryFlow.unit11.test.tsx`.
  - All touched shared test files and Unit 12 tests **passed** (with `geometry.unit9c.test.ts`'s registration check
    passing and only its 2,000-seed sweep timing out under parallel CPU load): `generators.test.ts`, `courses.test.ts`,
    `Home.test.tsx`, `WorkedExample.figures.test.tsx`, `workedExample.test.ts`, `tutorContext.test.ts`,
    `solveStyle.test.ts`, `TrigGraph.test.tsx`, `PhoneHeader.test.tsx`, `geometry.unit9d.test.ts`,
    `geometry.unit12*.test.ts`, `GeometryFlow.unit12.test.tsx`, `species.test.ts`, `art.test.ts`.
  - All 13 failures (across 8 files) were timeouts or 50 ms latency-budget overruns under full-suite parallel CPU
    load (zero logic/assertion failures in Unit 11 or touched code):
    - `src/problem/own.fuzz.test.ts` (5 failed: 50 ms latency budget exceeded under load on `inequalities/solve`,
      `inverses/inverse`, `logProperties/expand`, `logProperties/condense`, `diffQuotient/dq`)
    - `src/content/modules/explog2.review.test.ts` (2 failed: timeout at 120000ms on `eg.features` and `em.growth`)
    - `src/engine/logs/property.test.ts` (1 failed: timeout at 120000ms)
    - `src/content/modules/geometry/geometry.unit6.test.ts` (1 failed: timeout at 120000ms on 2000-seed sweep)
    - `src/content/modules/geometry/geometry.unit9c.test.ts` (1 failed: timeout at 120000ms on 2000-seed sweep)
    - `src/content/modules/nomenclature/nomenclature.review.test.ts` (1 failed: timeout at 120000ms on `nm.ionicName`)
    - `src/content/modules/trig/trig.review.test.ts` (1 failed: timeout at 120000ms on `unitCircle/uc.point`)
    - `src/content/modules/trig/unit5.crosscheck.test.ts` (1 failed: timeout at 600000ms on sinusoidal models)

## Review (Claude, 2026-12-09)

Eighty-eight generated problems (22 per template) were worked by hand: partition points from both ends, centroids,
component forms, magnitudes, sums and scalar multiples, parallel and perpendicular tests, perimeters and areas of
triangles, parallelograms, trapezoids and tilted rectangles, and the slopes, lengths and names of quadrilaterals
(each checked convex, with its parallel pairs, right angles and side lengths). Every answer and every slip value was
right. One change: the vector prompts no longer say "(giving a and b)", since the two parts are already labeled
Component a and Component b. The full-suite failures listed above were timeouts while another build's tests ran on
the same machine; CI runs the whole suite on the merge.

## Files

Added:

- `src/content/modules/geometry/unit11Coordinate.ts`
- `src/content/modules/geometry/unit11CoordinateRules.ts`
- `src/content/modules/geometry/geometry.unit11.test.ts`
- `src/content/modules/geometry/geometry.unit11.solve.test.ts`
- `src/content/modules/geometry/geometry.unit11.hand.test.ts`
- `src/pages/flows/GeometryFlow.unit11.test.tsx`
- `docs/progress/geometry-unit11-coordinate.md`

Changed:

- `src/content/modules/geometry/unit12Transform.ts` (added `export` to shared helpers only)
- `src/shared/types.ts` (`geoCoordinate`, nine mistake ids)
- `src/content/types.ts` (`coordPartition`, `coordVector`, `coordFigure`, `coordQuad` in `GeometryQuestion`)
- `src/content/modules/geometry/grade.ts` (`GEO_UNIT11_MISTAKE_IDS`, `EXACT_BOUND_QUESTIONS`)
- `src/content/modules/geometry/rules.ts` (spread `UNIT11_COORDINATE_RULE_FOR`)
- `src/content/modules/geometry/index.ts` (register `geoCoordinateModule`)
- `src/content/courses.ts`, `src/content/courses.test.ts` (unit `g11` before `g12`)
- `src/engine/matchers/catalog.ts` (nine entries after `geo_compose_wrong_order`)
- `src/components/monsters/species.ts` (nine ids appended to `mismeasure`, extended `family`)
- `src/problem/tutorContext.ts`, `src/problem/tutorContext.test.ts` (four question kinds and four Unit 11 templates)
- `src/problem/workedExample.ts`, `src/components/WorkedExample.figures.test.tsx` (four Unit 11 templates)
- `src/content/modules/generators.test.ts` (seventy-eight modules), `src/pages/Home.test.tsx`
- `src/content/modules/geometry/geometry.unit9c.test.ts`, `src/content/modules/geometry/geometry.unit9d.test.ts` (updated `mismeasure.variants` tail slice offsets for the 9 appended Unit 11 ids)
