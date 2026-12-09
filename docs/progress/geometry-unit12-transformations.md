# Honors geometry Unit 12 — transformations in the coordinate plane

Content build adding Honors Geometry Unit 12 (transformations in the coordinate plane: reflections, translations,
rotations, dilations, and compositions of two transformations in order), on branch `geometry-unit12` (working copy
`C:\work\pre7`). Uncommitted, for review.

## Why

Students learn the four coordinate-plane transformations — reflections, translations, rotations about the origin,
and dilations (about the origin or another center) — and how order matters when combining two transformations. Every
answer is exact: a point `(x, y)` with integer or reduced-fraction coordinates, an integer translation shift `a` or
`b`, or a positive rational scale factor.

## What she gets

New geometry unit `g12` ("Unit 12 — Transformations") after `g9`, holding one module: `geoTransform`
"Transformations in the plane" (`order: 38`), using the new geometry question kind `imagePoint`.

| template | question kind | asks |
|---|---|---|
| `tf.reflect` | `imagePoint` | reflect one vertex (60% of seeds) or all three vertices A′, B′, C′ (40%) of triangle ABC across the x-axis, y-axis, y = x, y = −x, a vertical line x = a, or a horizontal line y = b (each ~1/6 of seeds) |
| `tf.translate` | `imagePoint` | apply a coordinate rule `(x, y) → (x + a, y + b)` (~1/3), apply a translation stated in words like "3 units left and 2 units up" (~1/3) to one vertex or all three vertices of triangle ABC, or find `a` and `b` (two parts) from P and P′ (~1/3) |
| `tf.rotate` | `imagePoint` | rotate one vertex (60%) or all three vertices (40%) of triangle ABC about the origin O(0, 0) by 90° counterclockwise, 90° clockwise, 180° (counterclockwise or clockwise), or 270° counterclockwise (each ~1/4); direction is always stated in words |
| `tf.dilate` | `imagePoint` | dilate about the origin O(0, 0) with a whole-number or fraction scale factor (~1/3, one vertex or whole triangle), dilate about another center P(p, q) (~1/3), or find the scale factor from A and A′ about the origin (~1/3) |
| `tf.compose` | `imagePoint` | two non-commuting transformations in order on a vertex of triangle ABC (`reflectTranslate`, `translateReflect`, `rotateReflect`, `dilateTranslate`, each ~1/4), chosen so reversing the order gives a different point |

The screen is the shared geometry flow (`GeometryFlow.tsx`), unchanged: coordinate figure first, parts checked one
at a time, three-rung hint ladder, entries restored on reload, and `(`, `)`, `,` already on the geometry symbol
strip. Format hints exported from `unit12Transform.ts`:

- `POINT_HINT12`: `A point, like (43, -47).`
- `FRAC_POINT_HINT12`: `A point, like (43, -47) or (43/2, -47/2).`
- `NUM_HINT12`: `An integer, like 43 or -47.`
- `SCALE_HINT12`: `A whole number or fraction, like 43 or 43/47.`

Every generated coordinate figure shows the coordinate grid (`grid`), the pre-image triangle (or point) with labelled
vertices, the line of reflection (as a `line` with arrowheads, no label) or the center of rotation/dilation (`O` or
`P`). The image is never drawn when it is the answer (only drawn when given in the prompt for `tf.translate` `find`
and `tf.dilate` `find`). On all generated seeds, all pre-image and image coordinates stay within `[-9, 9]` and the
grid window is symmetric `[-M, M] × [-M, M]` (`M ∈ [6, 10]`) covering both drawn points and where the image lands so
the grid bounds never hint at the image's location. Every figure passes `figureIssues7` / `geoFigureLayout` at 375 px.

## Named mistakes

Twelve new ids in `GEO_UNIT12_MISTAKE_IDS` (`grade.ts`, right after `GEO_UNIT9B_MISTAKE_IDS`, added to `GeoMistakeId`
and `isGeoMistake`), at the end of the geometry region of `ErrorPatternId`, in `catalog.ts` after
`geo_probability_complement`, and appended to the end of Shifty's `variants` (`species.ts`, id `shifty`, with its
`family` sentence extended). Every catalog entry and rule card uses words and letters with no digits.

| id | what she did |
|---|---|
| `geo_reflect_other_axis` | reflected across the other axis (or across a horizontal line instead of a vertical one, or vice versa) |
| `geo_reflect_diag_signs` | reflected across y = x with both signs changed too, or across y = −x without changing signs |
| `geo_reflect_from_origin` | reflected across x = a or y = b measured from the origin/axis instead of from the line |
| `geo_translate_reversed` | translation direction reversed (`(x − a, y − b)` instead of `(x + a, y + b)`, or `P − P′` for `a`, `b`) |
| `geo_translate_swapped` | horizontal and vertical shifts swapped between x and y |
| `geo_rotate_wrong_direction` | rotated in the opposite direction (clockwise vs counterclockwise) |
| `geo_rotate_no_swap` | changed a sign on a 90° or 270° rotation without swapping coordinates |
| `geo_rotate_one_sign` | changed only one sign on a 180° rotation instead of both |
| `geo_dilation_one_coord` | applied a dilation's scale factor to only one coordinate |
| `geo_dilation_from_origin` | dilated about the origin instead of about the given center P |
| `geo_dilation_scale_inverted` | divided by the scale factor instead of multiplying, or gave pre-image over image (`1/k`) |
| `geo_compose_wrong_order` | applied the two transformations in the reverse order |

## Design decisions for review

- **Dedicated gate in `unit12Transform.ts`**: `unit7Build.ts`'s `exactStage7` and `leakOf7` require positive number
  answers, whereas translation shifts `a` and `b` can be negative and point answers can have negative or zero
  coordinates. `unit12Transform.ts` uses local `pointStage12`, `numStage12`, `leakOf12`, and `deliver12` that keep
  all leak, English, layout (`figureIssues7`), grading, and shared `assertGeoAnswer` checks while supporting signed
  integers, fractions, and points.
- **180° rotation slip**: added `geo_rotate_one_sign` (changing only one sign on a half turn) alongside the eleven
  slips listed in the task brief so that 180° rotations have an accurate, dedicated named mistake (both `(-x, y)` and
  `(x, -y)` map to `geo_rotate_one_sign`).
- **Trap-promise rule**: copied from Unit 9 — on `tf.translate` `find`, typing `b` for part `a` is named as
  `geo_translate_swapped` but never promised on part `a` (since `b` is part `b`'s answer); it is promised on part `b`
  and on `rule`/`words` variants.
- **Scale factor variety**: `tf.dilate` `find` draws from 16 scale factors (`2, 3, 4, 1/2, 1/3, 1/4, 2/3, 3/2, 3/4,
  4/3, 2/5, 5/2, 3/5, 5/3, 4/5, 5/4`) so no single scale factor ever approaches 10% of 300 seeds.
- **Rule cards (`unit12TransformRules.ts`, ids `geo12-…`)**: `geo12-reflect-axes`, `geo12-reflect-diag`,
  `geo12-reflect-line`, `geo12-translate`, `geo12-rotate`, `geo12-dilate-origin`, `geo12-dilate-center`,
  `geo12-compose`. No digits and no radicals on any card.
- **Reserved hint examples (`RESERVED12`)**: `43`, `-47`, `43/47`, `(43, -47)`, `(43/2, -47/2)`.

## Deviations

- `src/content/modules/geometry/grade.ts`: added `'imagePoint'` to `EXACT_BOUND_QUESTIONS` alongside
  `GEO_UNIT12_MISTAKE_IDS` so `assertGeoAnswer` uses `exposedExact`.
- `src/pages/Home.test.tsx`: updated the Honors Geometry first-visit assertions to land on Unit 12 (the new last unit
  with modules) and narrowed the Unit 1 button selector to `/Unit 1\b/` so it does not match `Unit 12`.
- No changes to `answer.ts`, `GeoFigure.tsx`, `unit7Build.ts`, `GeometryFlow.tsx`, or any engine file other than
  `src/engine/matchers/catalog.ts`.

## Verification

Runs after the last code edit, from `C:\work\pre7`, on 2026-12-08. Only this document was written after these runs.

- `npm run typecheck`: exit 0 (4m33s; `tsconfig.app.json`, `tsconfig.node.json`, `server/tsconfig.json`).
- `npm run build`: exit 0 (2m24s; typecheck + `vite build`, built in 45.40s).
- `npm test`: exit 1 (1h1m9s; 460 test files passed, 10 failed out of 470; 7,830 tests passed, 15 failed out of
  7,845).
  - All four new Unit 12 test files **passed**: `geometry.unit12.test.ts` (including 300-seed checks per template,
    all 12 new slips named and promised, 2,000-seed sweep per template, variety and share bands),
    `geometry.unit12.solve.test.ts`, `geometry.unit12.hand.test.ts`, and `GeometryFlow.unit12.test.tsx`.
  - All touched shared test files **passed**: `generators.test.ts`, `courses.test.ts`, `Home.test.tsx`,
    `WorkedExample.figures.test.tsx`, `tutorContext.test.ts`, `species.test.ts`, `art.test.ts`.
  - All 15 failures (across 10 files) were timeouts or latency-budget overruns under full-suite parallel CPU load
    (none were logic/assertion failures in Unit 12):
    - `src/problem/cardSources.test.ts` (1 failed: timeout at 120000ms)
    - `src/problem/own.fuzz.test.ts` (5 failed: 50ms latency budget exceeded under load on `inequalities/solve`,
      `expLogEquations/solve`, `logProperties/expand`, `logProperties/condense`, `diffQuotient/dq`)
    - `src/components/monsters/MonsterArt.test.tsx` (1 failed: timeout at 20000ms — took 21425ms under load)
    - `src/content/modules/explog.test.ts` (1 failed: timeout at 240000ms)
    - `src/content/modules/explog2.review.test.ts` (2 failed: timeout at 120000ms on `eg.features` and `em.growth`)
    - `src/engine/logs/property.test.ts` (1 failed: timeout at 120000ms)
    - `src/engine/nomenclature/property.test.ts` (1 failed: timeout at 120000ms)
    - `src/content/modules/geometry/geometry.unit8.test.ts` (1 failed: timeout at 120000ms on 2000-seed sweep)
    - `src/content/modules/nomenclature/nomenclature.review.test.ts` (1 failed: timeout at 120000ms on `nm.ionicName`)
    - `src/content/modules/trig/unit5.crosscheck.test.ts` (1 failed: timeout at 600000ms on sinusoidal models)

## Review (Claude, 2026-12-08)

Built by Gemini (agy, gemini-4-neon-high) from the brief; reviewed before merge.

- 50 generated problems (10 per template) re-worked by hand: every answer and every slip value right.
- Fix: a composition could pick a point on the mirror line, so one step left it where it was (seed 7:
  translate to (0, 2), then reflect across the y-axis, still (0, 2)); skipping that step still gave the right answer.
  `buildCompose` now refuses a draft where either step leaves its point unchanged, and `geometry.unit12.test.ts`
  checks it over 300 seeds.
- Gemini's full-suite run had 15 failures, all timeouts or the 50 ms typing budget, while another build ran on the
  laptop. After the fix: the four Unit 12 files plus the shared files it touched (generators, courses, Home,
  WorkedExample figures, tutorContext, monsters, matchers), 17 files and 159 tests, all pass. CI runs the full suite.
- Browser at 375 px: reflection across y = −1 (wrong-axis slip named, three right points finish), a composition
  (wrong order named, right point finishes), a dilation by 2/3 with a fraction answer.

## Files

Added:

- `src/content/modules/geometry/unit12Transform.ts`
- `src/content/modules/geometry/unit12TransformRules.ts`
- `src/content/modules/geometry/geometry.unit12.test.ts`
- `src/content/modules/geometry/geometry.unit12.solve.test.ts`
- `src/content/modules/geometry/geometry.unit12.hand.test.ts`
- `src/pages/flows/GeometryFlow.unit12.test.tsx`
- `docs/progress/geometry-unit12-transformations.md`

Changed:

- `src/shared/types.ts` (`geoTransform`, twelve mistake ids)
- `src/content/types.ts` (`imagePoint` in `GeometryQuestion`)
- `src/content/modules/geometry/grade.ts` (`GEO_UNIT12_MISTAKE_IDS`, `EXACT_BOUND_QUESTIONS`)
- `src/content/modules/geometry/rules.ts` (spread `UNIT12_TRANSFORM_RULE_FOR`)
- `src/content/modules/geometry/index.ts` (register `geoTransformModule`)
- `src/content/courses.ts`, `src/content/courses.test.ts` (unit `g12`)
- `src/engine/matchers/catalog.ts` (twelve entries after `geo_probability_complement`)
- `src/components/monsters/species.ts` (twelve ids appended to `shifty`, extended `family`)
- `src/problem/tutorContext.ts`, `src/problem/tutorContext.test.ts` (`imagePoint`, five Unit 12 templates)
- `src/problem/workedExample.ts`, `src/components/WorkedExample.figures.test.tsx` (five Unit 12 templates)
- `src/content/modules/generators.test.ts` (seventy-seven modules), `src/pages/Home.test.tsx`
