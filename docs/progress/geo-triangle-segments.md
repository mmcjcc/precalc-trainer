# Medians, altitudes and centers (`geoTriangleSegments`, prefix `gts`)

Spec: `geo-triangle-segments.md`. Built with the parts kit in `src/content/lessons/geoTriangleSegments/`.

## What she gets

- `gts.segments`: a median, an altitude, an angle bisector or a perpendicular bisector, with facts in x. One fact is the one the
  definition uses, another only tempts. She finds x, then a length or an angle. One problem in five shows only marks and asks for the name.
- `gts.equidistant`: a point on a perpendicular bisector or an angle bisector (x, then the distance); the circumcenter and the
  incenter with a right triangle inside.
- `gts.centroid`: both pieces from the whole median, the rest from one piece, or both pieces in x.
- `gts.centers`: which center, and where it is, from the three angles and the lines that meet or a small story. No figure: it would
  answer part b.
- `gts.lines`: the line of a median or an altitude, or a perpendicular bisector, on the grid, by way of the midpoint and the slope.

Thirteen cards, letters only.

## Slips

Twelve new ones: `gts_halves_assumed`, `gts_right_angle_assumed`, `gts_vertex_missed`, `gts_distance_swapped`,
`gts_median_altitude_swapped`, `gts_centroid_halves`, `gts_centroid_reversed`, `gts_centroid_piece`, `gts_always_inside`,
`gts_right_swapped`, `gts_line_wrong_point`, `gts_slope_order`. The spec's `geo_ctr_...` became `gts_...`, as the kit asks.
`gts_slope_order` is not in the spec: the slope with the wrong sign was a likely first slip without a name.

Reused beyond the spec's list: `term_across_sign`, `partial_distribute`, and `geo_vertical_as_zero` for a vertical side.

## Decisions

- The whole-median problem is one part with two boxes. Mixing up the pieces gives, for each, the other one's answer, and the kit
  refuses a slip that equals a later answer.
- Half of the circumcenter and incenter problems give one of the equal distances and ask for another, so the center's property is needed.
- The figure of a problem in x has no tick marks, arcs or squares: they would give the equation away.
- When she names an angle bisector from its marks, the two angles carry their measure. Two equal arcs side by side looked like one long arc.
- The label of a whole side is not drawn on the circumcenter figure (it stood on another segment); the prompt has the length.
  Where labels in x do not fit beside a centroid's median they are left out too, in about a third of those problems.
- "Line l" is not named: a figure cannot carry a line's name here.
- x comes from the seed alone and not from the try. Drawn again with every try, 10 was the answer in 12 % of the problems.

## After the check

- Centroid, part b: giving either piece as the whole median is `geo_part_equals_whole`. "Not the middle" stays only for twice the long piece.
- `gts.lines`: the last figure always has the line. Where the midpoint's letter has no room beside the line, tick marks on the two halves take
  its place. An altitude outside the triangle is explained in the worked answer, and the side goes on to it as a dashed line.
- Sign slips come from one helper, `signSlips` in `write.ts`: the number that kept its sign and the term with x that did, each with
  both signs. All five kinds of equations in x use it. Beside a 90 alone there is one value only.
- Letters: a letter that is another point on the part's card is no vertex (G and M for the centroid, M for the circumcenter, D and E for the
  incenter), and no foot, midpoint or center is called A, B or C.
- Every circumcenter and incenter figure shows a given length. The far vertex of a circumcenter figure may move along the circle to make
  room; a shape in which nothing fits (about one in ten) is drawn again.
- With two equal legs, subtracting the squares gives 0 and is no slip.

## Outside the lesson folder

`src/engine/matchers/catalog.ts`: one clause in the lesson of `geo_half_not_taken` (the perpendicular from the center of a circle
cuts a chord in half), as the spec asks.

## Runs

`V="node node_modules/vitest/vitest.mjs run --maxWorkers=2"`

After the last edit:

- `$V src/content/lessons/geoTriangleSegments`: 85 passed, 62 s on a busy laptop.
- `SWEEP=1 $V src/content/lessons/geoTriangleSegments`: 85 passed, 276 s.
- `$V src/pages/flows/PartsFlow.lessons.test.tsx -t "gts\.|there are some|written out"`: every `gts` test passed. The one over all lessons
  ("written out") stopped at `grs.sphere`, a lesson someone else was writing at that moment; a little earlier, without it, all 7 passed.
- `npm run typecheck`: clean.

Before it (after this run only the number of positions tried for a figure changed):

- `$V src/content/lessons/lessons.test.ts src/engine/matchers src/components/monsters`: 11 files, 78 passed.

By the builder, with the changed catalog text: `$V src/content/modules/geometry/geometry.unit7 ...unit8 ...unit9`, 236 passed.

Not done: the whole suite, and a look in the browser. The figures were read as pictures drawn by a script from the app's own SVG.
