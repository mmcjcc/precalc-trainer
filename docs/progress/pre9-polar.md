# pre9-polar: parametric equations and polar coordinates

Two lessons on the parts kit, Precalculus Unit 9: `src/content/lessons/parametric/` (module `parametric`, order 5.99984) and `src/content/lessons/polar/` (module
`polar`, order 5.99986). Built from `pre9-polar.md` (spec).

## What she gets

| Problem type | What she does |
|---|---|
| `pa.eliminate` Eliminate the parameter | one equation in x and y, then the x-values the curve really covers. Lines and parabolas on a t-interval, square roots, ellipses, circles |
| `pa.motion` A thrown ball | speed across, height at a given second, landing time, distance. Four scenes: baseball, football, softball, a ball machine |
| `po.points` Polar and rectangular points | polar to rectangular (r negative in 40 %), rectangular to polar in two parts, or the angle that goes with −r |
| `po.equation` Polar and rectangular equations | circles through the pole, circles around it, straight and slanted lines, both ways; for r = a cos θ or a sin θ also the radius and the center |
| `po.graph` Name the polar graph | the name out of five, then the axis of symmetry and the largest \|r\|, or the number of petals |

Pictures come once the work is done: the traced curve with its direction, the path of the ball, the point on a polar grid, the curve on a polar grid. TI-84 and TI-Nspire
steps for each type.

## Mistakes it names

- Ten new `pa_…` (the shifty monster): sign slip solving for t, interval of t given, restriction lost, √x for x², numbers under x and y unsquared or swapped, center
  ignored, starting height dropped, gravity doubled, whole speed used for the distance.
- Ten new `po_…` (the spin monster): negative r ignored, same angle kept for −r, x and y swapped, x put for cos θ alone, multiplied by the function instead of divided, axis
  swapped, loop missed, first number taken as the largest \|r\|, petals not doubled for even n, petals doubled for odd n.
- Reused: `trig_sin_cos_swapped`, `trig_sign_quadrant`, `trig_r_not_rooted`, `trig_tan_inverted`, `trig_radian_mode`, `geo_center_signs_flipped`, `geo_radius_unsquared`,
  `geo_diameter_for_radius`, and from vectors `vec_angle_calculator`, `vec_angle_wrong_half`.

## Decisions

- **The curve waits for the last part** in `pa.eliminate` and `pa.motion` (the spec shows it one part earlier). The picture would show the x-values, or the distance.
- **`po.equation` asks for the radius before the center.** The center (3, 0) shows the radius.
- **`pa_interval_of_t` is also named for √(t − a)**, where she may give [a, ∞).
- An equation from a square root is compared only where x > 0, so solving it for x also counts as right.
- **A polar equation is graded as a formula in θ, solved for r.** "r sin θ = 3", "rsinθ=3" and "r(cosθ+3sinθ)=-3"
  are turned back without counting, with "not solved for r yet".
- **x and y crossed on a line with sec or csc** has its own note, because taking csc for one over cos leads to the same line. The id stays `po_xy_swapped`.
- **[0, 2π] for the x-values** of an ellipse or a circle is named `pa_interval_of_t`.
- **Hints of the rectangular equation differ by kind**: r beside the function (circle), square both sides (r = a), clear the fraction (sec, csc).
- **`po.graph` keeps the number of parts to itself** until the curve is named, and lists the same cards for every curve: both would give the kind away.
- Two more rule cards than the spec: `po-line` (lines in polar form) and `po-names` (how to tell the five curves apart).
- Distances from the pole are even beside multiples of π/6, and k√2 or even beside π/4, so no fraction appears.
- One-part equation problems show the finished curve too, after the answer.
- The course list (`courses.ts`) puts parametric and polar before conics; the spec had conics first. The registry was left as it is.
- Exceptions to the "10 % of answers" rule, each with its reason in the test file: x-values of `pa.eliminate`; angle in `po.points`; radius and center in `po.equation`;
  petals and largest \|r\| in `po.graph`. The petals exception (60 %) also covers the choice of an axis, because both are part b.

## Outside the folders

- `src/components/monsters/species.ts`: the family sentence of `shifty` now names a curve's parameter, that of `spin` names polar coordinates.
- `src/content/parts/grade.ts` (tests in `grade.test.ts`, one comment in `types.ts`): "rsinθ" and "r(...)" are no longer read as the name of a formula, and an equation
  not solved for the letter of the answer gets a note that says so; an interval may be typed with π or as |x| ≤ 6, and a trap of an interval part may have π in it.

## Tests

`parametric.test.ts` and `polar.test.ts`: the kit's contract, every hand-worked case of the spec with its slips, other ways to write a right answer, and each type solved
again from its printed words with plain math (polar curves are traced to name them, and their petals counted). Each of the checker's nine findings has a test.

After the last code edit:

- `vitest run` with `LOOK=1` on `src/content/parts`, the lessons polar, parametric, vectors and trigComplex, `lessons.test.ts`, `PartsFlow.lessons.test.tsx` and
  `src/components/monsters`: 25 files, 1968 of 1968 passed.
- `SWEEP=1` on both lessons: 95 of 95 passed, 238 s. The ordinary run of both takes about 72 s.
- `npm run typecheck`: two errors, both in `src/content/lessons/conics/conics.test.ts`, a lesson still being written; none in these files. The node and server projects
  are clean.

Not looked at: the pictures in a browser or on a phone. The kit's layout check passes on every seed.
