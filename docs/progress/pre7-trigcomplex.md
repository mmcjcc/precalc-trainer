# pre7-trigcomplex: complex numbers in trigonometric form

Lesson folder `src/content/lessons/trigComplex/`, module `trigComplex`, Precalculus Unit 7 after vectors, order 5.99965. Built on the parts kit from
`pre7-trigcomplex.md` (spec) and `pre-kit.md` section 0.

## What she gets

| Problem type | What she does |
|---|---|
| `zt.convert` To and from trig form | 60 %: a + bi is given (and drawn as a point); modulus, then argument. 40 %: r(cos θ + i sin θ) is given; the exact number in a + bi form |
| `zt.product` Multiply and divide | zw or z/w: modulus, argument, and when the angle has exact values also a + bi |
| `zt.power` De Moivre's theorem | modulus and argument of z, modulus and argument of zⁿ, then a + bi |
| `zt.roots` Every nth root | modulus of each root, the angle between neighbors, the smallest argument, all the arguments |

Angles are in degrees (60 %) or radians (40 %); roots are always in degrees. A coterminal answer or the other unit is a note, not a wrong answer. A whole trig form
(`2 cis 120`) typed into one box is turned back without counting; the line under the modulus box says that only the modulus goes there.

Pictures: the given point, then the arrow and its angle once the argument is right; both arrows of a product, then the result; for roots nothing at first, then the
circle, then the roots joined into their polygon. Calculator steps for the TI-84 (a+bi mode, `abs(`, `angle(`) and the TI-Nspire.

## Mistakes it names

- Twelve new ones (`zt_…`, all on the Imaginary Friend): modulus on one part only, moduli added or subtracted, angles multiplied, quotient angles added, quotient angles
  the wrong way round, n times r, angle left alone in a power, each part raised to the power, modulus divided by n, argument of w kept, roots spread over a half turn, one root only.
- Reused: `trig_r_not_rooted`, `trig_tan_inverted`, `trig_sin_cos_swapped`, `trig_sign_quadrant`, and from vectors `vec_angle_calculator`, `vec_angle_wrong_half`.
- Angle slips are recognised raw and inside one turn (−120 and 240).

## Decisions

- **Quotients reach r₁ = 40** (the spec says 15) with whole quotients 3 to 12. With 15 there are fifteen pairs, and two or three moduli make up most of the answers. A quotient of 2 is
  left out (r₁ − r₂ is then r₂, so copying a number would be named as subtracting), and so is a quotient equal to r₂ (copying it would be right).
- **Moduli beside 30° and 60° are even** (2 to 12), beside 45° k√2 or even, so no fraction appears.
- **An answer angle of 0° is never drawn** in a product or a power: the range printed in the question shows it.
- **Powers use k up to 4** (the spec says 1 or 2), still with |zⁿ| ≤ 1024: 3 + 3i cubed, 4√3 + 4i cubed. That makes 107 problems.
- **Powers are drawn modulus first**, each modulus as often as it has problems, then the landing point, then a base that leads there. Drawn straight from the list,
  −64 was 18 % of all answers. Now ten in a row hold about 0.5 repeated pairs.
- **The number of parts of a product or quotient is shown only after its argument is right**: the third part is there exactly when the angle is a special one.
- **Multiplying the arguments** never gives the direction of their difference either, so a student who subtracted is not told that she multiplied.
- **In a power the worked line for the argument of z leaves out the acute angle**: it is often the argument of the power.
- **Powers also know sine and cosine swapped and the modulus on one part only** in the last part, beside "each part raised". The spec's mistake table gives both for every
  `standard` part; its hand-worked power cases do not list them.
- For w on the negative real axis the slip "half a turn shared" is not named on the spacing part, as the spec says (it is the next answer).
- **Fourth roots of −16 and −81** are the only ones of a real or imaginary number with whole angles, so that form is 4 % of the problems and the trig form makes up for it.
- Radians: a product has no named slip on its argument, because multiplying two multiples of π is not something she would write as an angle (spec).
- Exceptions to the "10 % of answers" rule, each with its reason in the test file: modulus in convert, product, power (z and zⁿ) and roots; argument of zⁿ; spacing and
  smallest argument of the roots.
- Euler's form is left out, also from the cards.

## Outside the folder

- `src/components/monsters/species.ts`: the family sentence of `imag` now names the trigonometric form, powers and roots. Nothing else there.
- `src/content/parts/grade.ts`, `types.ts`: in a list of numbers a degree sign ends a number, so "30° 150° 270°" asks for commas and does not count (it was read as a
  product). A `values` part with `angle` may say `oneTurn`: a list that is right up to whole turns ("30, 150, −90") is a note.
- `src/content/parts/leaks.ts`: `flat` and `numbersIn` remember the last thousand or so texts. The results are the same; a problem is checked about three times faster.

## After the check

Ten findings, all fixed, each with a test (seen failing first, except for the repeated powers and the test time): degree signs without commas, negative angles for the roots, the tangent hint for a
point on an axis, the note on half steps, 4 as a quarter and as the square root of 16, printed moduli in quotients, products whose slip meets the difference of the
arguments, the part count, repeated powers, and the time of the test run.

The kit's gate still does not count a number that stands directly before "(cos": it takes it for a coefficient, as in 3(x + 1). The lesson keeps those numbers apart itself.

## Tests

`trigComplex.test.ts`: the kit's contract, all 18 hand-worked cases with every slip of the spec, typing variants, the notes she gets, the numbers the templates draw, and
each type solved again from its printed words: products and powers multiplied out, quotients by the conjugate, roots by trying every whole degree.

After the last code edit (laptop shared with many other test runs):

- `trigComplex.test.ts` alone: 68 of 68 passed in 48 s (77 to 104 s before).
- The same with `SWEEP=1` (2000 seeds a type): 68 of 68 passed, 254 s.
- With vectors, `lessons.test.ts`, the PartsFlow tests, monsters and the kit's `grade` and `leaks` tests: 19 files, 1327 of 1327 passed.
- All of `src/content/parts`: 11 files, 1584 of 1584 passed.
- `npm run typecheck`: exit 0.

Not looked at: the pictures on a real phone screen (the layout check passes on every seed).
