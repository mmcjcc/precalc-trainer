# pre9-conics: conic sections

One lesson on the parts kit, Precalculus Unit 9: `src/content/lessons/conics/` (module `conics`, order 5.99988). Built from `pre9-conics.md` (spec).

## What she gets

| Problem type | What she does |
|---|---|
| `cn.parabola` Vertex, focus and directrix | vertex, way it opens, p with its sign, focus, equation of the directrix. p is a fraction in about 20 % |
| `cn.ellipse` Features of an ellipse | center, vertices, foci, eccentricity. In about 20 % the equation is 25x² + 9y² = 900 and has to be divided first |
| `cn.hyperbola` Features of a hyperbola | center, vertices, foci, slope of the rising asymptote. The larger number stands under the negative square in half of them |
| `cn.standard` From general form | names the curve, completes the squares, reads the center and the numbers underneath (circle: the radius; parabola: the vertex and the number in front) |
| `cn.write` Write the equation | from foci and vertices, from the two axes, or from a focus and a directrix |

The curve is drawn after the vertices (parabola: after the way it opens); then foci, directrix and dashed asymptotes are added as she finds them. `cn.write` shows the
given points first and the curve at the end. TI-84 and TI-Nspire steps for each type, with the two halves of the curve and the Conics app.

## Mistakes it names

- Twenty-two new `cn_…` (the shifty monster), the twenty of the spec and two more:
  - `cn_opens_sign_missed`: passed over the minus sign in front of a parabola's bracket (way it opens, p, focus).
  - `cn_front_not_divided`: read the number off while 2 or 3 still stood in front of the square.
- Reused: `geo_center_signs_flipped`, `geo_midpoint_subtracted`, `geo_radius_unsquared`, `poly_cs_constant_not_scaled`, `poly_cs_unbalanced`, `term_across_sign`.
- Some spec mistakes are also named where the spec does not list them, for the same slip: `cn_vertex_order` on every center whose equation shows y first,
  `cn_axis_swapped` for the ends of the short axis, `cn_denominator_unrooted` for c² taken as c, `cn_coefficients_as_sizes` for 25x² + 9y² = 900,
  `cn_a_not_squared` for b² and for the equation, `cn_square_wrong_letter` on the way a parabola opens, `cn_focus_wrong_axis` on the directrix.

## Decisions

- **The course list (`courses.ts`) puts conics after parametric and polar**; the spec had it first, with order 5.99982. The registry wins, so the order is 5.99988.
- **`cn.write` from center and axis lengths has no center part.** The center is printed in the problem, so the parts are a², b², equation.
- **a² = 4 with b² = 12 is only a hand-worked case.** There c² would be 16 and c = 4 = a², so the slip "used a² for a" gives the right foci. Other radical pairs are drawn,
  and (8, 6) was added to the whole-number ones.
- **`cn.standard` keeps the number of parts to itself** until the curve is named, and lists the same cards for every kind: both would give the kind away.
- About 30 % of the hyperbolas in `cn.standard` have a negative number on the right, circles may have a common number in front, and parabolas may have 2 or 3 in front.
- One more rule card than the spec: `cn-divide` (divide until one stands on the right, or nothing stands in front of the square).
- Circles of radius 3 and 5 are rare in `cn.standard`: the reused catalog entries print those numbers, and the kit turns such draws down.
- Exceptions to the "10 % of answers" rule, each with its reason in the test file: p; center and eccentricity of the ellipse; center and slope of the hyperbola; a² and b²
  in `cn.write`.

## Outside the folder

- `src/components/monsters/species.ts`: the family sentence of `shifty` now names conic sections. The kit is unchanged.

## Tests

`conics.test.ts`: the kit's contract, every hand-worked case of the spec with its slips, other honest ways to write a right answer, and each type solved again from its
printed words with plain math (points of the curve are checked against the focus and directrix, or against the two distances to the foci). Thirty problems of each type were
printed. All their equations, and one example of every kind of sentence, were read; about seven of each type were read in full.

After the last code edit (2026-12-24, on a laptop shared with other work):

- `vitest run src/content/lessons/conics src/content/lessons/lessons.test.ts src/pages/flows/PartsFlow.lessons.test.tsx src/components/monsters --maxWorkers=2`:
  11 files, 159 of 159 passed, 267 s.
- `SWEEP=1` on the lesson: 81 of 81 passed, 594 s.
- `npm run typecheck`: no error in this lesson. The app's check stopped on one error in `logProperties/build.ts`, which someone else was editing at that moment; run on their
  own, `tsconfig.node.json` and `server/tsconfig.json` pass.

## After the second reader

Fixed, each with a test in the block "a second look":

- The TI-Nspire steps set a window that holds the curve, and no longer name a TI-84 key. The Nspire's standard window stops at about 6.67 up and down, so it gets its own
  window from a reach of 6.3 on, the TI-84 from 9.5 on.
- `cn.standard`, hyperbola with a negative right side: the worked answer says that both signs turn around and shows each term divided by the real number.
- `cn.standard`, circle with a number in front: the unrooted radius has its own note, and the undivided right side is now named (`cn_front_not_divided`).
- `cn.write`: subtracting in the midpoint formula is named for both coordinates and either way round. The wrong positive square is named with the numbers kept in place too.
  A dropped minus sign in the parabola's equation is named (`cn_opens_sign_missed`).
- When h or k is zero, the note on flipped signs speaks of one sign, and the worked line no longer says "x is zero at x = 0".

**Open, for the lead: the lesson's own tests take longer than the minute asked for**, about 95 to 160 s here. The second reader timed it: the time goes to the kit's text
checks, which run once in the draw and again in the contract test. The pictures cost next to nothing. Either accept it or save the repeated check in the kit.

Not looked at: the pictures in a browser or on a phone. The kit's layout check passes on every seed.
