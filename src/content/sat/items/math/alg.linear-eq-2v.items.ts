import { defineSatItems } from '../../define'
import { coef, gcd, isWhole, lin, mathTemplate, money, num, paren, point, range, rat, ratNeg, ratToNumber, say, terms, toRat } from '../../math/kit'
import { divided, over, plane, plus, spoken, times } from './algebra.helpers'
import { finish } from './data.helpers'

const slope = mathTemplate({
  id: 'st.l2-slope',
  version: 1,
  title: 'Slope from standard form',
  level: 1,
  space: { A: range(2, 9), B: [-9, -7, -5, -4, -3, -2, 2, 3, 4, 5, 7, 9], c: range(-6, 8) },
  first: { A: 5, B: -2, c: -5 },
  build: ({ A, B, c }) => {
    // c is the y-intercept.
    if (c === 0 || A === Math.abs(B)) return null
    const C = B * c
    return {
      question: `What is the slope of the line $${terms([A, 'x'], [B, 'y'])} = ${C}$?`,
      answer: rat(-A, B),
      because: `Solved for $y$ the line is $y = ${lin(rat(-A, B), c)}$, and the slope is the number in front of $x$.`,
      pool: [
        { value: rat(A, B), slip: 'st_sign_lost', why: `Move $${coef(A, 'x')}$ to the other side first. It becomes $${coef(-A, 'x')}$, so the sign changes.` },
        { value: rat(-B, A), slip: 'geo_slope_inverted', why: `Divide by the number with $y$, ${say(B)}: it goes on the bottom.` },
        { value: c, slip: 'st_rate_and_start', why: 'That is the $y$-intercept. The slope multiplies $x$.' },
      ],
      solution: [`Solve for $y$: $${coef(B, 'y')} = ${lin(-A, C)}$.`, `Divide by ${say(B)}: $y = ${lin(rat(-A, B), c)}$.`, `Slope: $${num(rat(-A, B))}$.`],
    }
  },
})

const perpendicular = mathTemplate({
  id: 'st.l2-perp',
  version: 1,
  title: 'Perpendicular through a point',
  level: 2,
  whole: true,
  space: { A: range(2, 5), B: [-5, -4, -3, -2, 2, 3, 4, 5], C: [-6, 1, 7, 12], t: [-2, -1, 1, 2], y0: range(-8, 9) },
  first: { A: 2, B: -5, C: 7, t: 1, y0: 5 },
  build: ({ A, B, C, t, y0 }) => {
    const x0 = A * Math.abs(B) * t
    if (gcd(A, B) !== 1 || Math.abs(x0) > 12) return null
    const [along, across] = [rat(-A, B), rat(B, A)]
    const answer = plus(y0, times(across, -x0))
    return {
      question: `Line $j$ has equation $${terms([A, 'x'], [B, 'y'])} = ${C}$. Line $k$ is perpendicular to line $j$ and passes through $${point(x0, y0)}$. What is the $y$-coordinate of the $y$-intercept of line $k$?`,
      answer,
      pool: [
        { value: plus(y0, times(along, -x0)), slip: 'st_parallel_for_perp', why: `That line has slope $${num(along)}$, the same as line $j$, so it is parallel to it.` },
        { value: plus(y0, times(along, x0)), slip: 'geo_perp_sign_only', why: `You changed the sign of the slope. Flip the fraction too: $${num(across)}$.` },
        { value: plus(y0, times(across, x0)), slip: 'geo_perp_reciprocal_only', why: `You flipped the fraction. Change its sign too: $${num(across)}$.` },
      ],
      solution: [`Slope of $j$: $${num(along)}$.`, `Perpendicular slope: $${num(across)}$.`, `$${y0} = ${num(across)} \\cdot ${paren(x0)} + b$, so $b = ${num(answer)}$.`],
    }
  },
})

const graph = mathTemplate({
  id: 'st.l2-graph',
  version: 1,
  title: 'The equation of a graphed line',
  level: 1,
  formats: ['mc'],
  space: {
    m: [-3, -2, rat(-3, 2), rat(-4, 3), rat(-3, 4), rat(-2, 3), rat(-1, 2), rat(1, 2), rat(2, 3), rat(3, 4), rat(4, 3), rat(3, 2), 2, 3],
    b: [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8],
  },
  first: { m: 3, b: 6 },
  build: ({ m, b }) => {
    const across = over(-b, m)
    if (!isWhole(across) || Math.abs(across.n) > 8) return null
    const xi = across.n
    const up = toRat(m).n > 0
    const goes = up ? 'rises' : 'falls'
    const eq = (slopeOf: Parameters<typeof lin>[0], start: number) => `$y = ${lin(slopeOf, start)}$`
    const [left, right] = xi < 0 ? [[xi, 0], [0, b]] as const : [[0, b], [xi, 0]] as const
    return {
      question: 'The graph of a line is shown in the $xy$-plane. Which equation represents the line?',
      stimulus: plane(`The coordinate plane with x and y from −8 to 8. One straight line passes through ${spoken(left)} and ${spoken(right)}.`, [
        { kind: 'line', through: [0, b], slope: ratToNumber(toRat(m)), color: 'navy' },
      ]),
      answer: eq(m, b),
      because: `The line crosses the $y$-axis at ${say(b)}, and its slope is ${say(m)}.`,
      pool: [
        { value: eq(over(1, m), b), slip: 'geo_slope_inverted', why: `Slope is rise over run: the line ${goes} ${Math.abs(b)} while it moves ${Math.abs(xi)} across.` },
        { value: eq(ratNeg(toRat(m)), b), slip: 'rate_sign_flipped', why: `The line ${goes} from left to right, so its slope is ${up ? 'positive' : 'negative'}.` },
        { value: eq(m, xi), slip: 'st_wrong_point', why: `${say(xi)} is where the line crosses the $x$-axis. The constant is where it crosses the $y$-axis.` },
      ],
      solution: [`It crosses the $y$-axis at ${say(b)}.`, `From $${point(0, b)}$ to $${point(xi, 0)}$ the slope is $${divided(-b, xi)}$.`, `${eq(m, b)}.`],
    }
  },
})

/** What x counts, what y counts, and one of the second kind. */
const ORDERS: readonly (readonly [string, string, string])[] = [
  ['notebooks', 'pens', 'pen'],
  ['adult tickets', 'child tickets', 'child ticket'],
  ['bags of soil', 'bags of gravel', 'bag of gravel'],
  ['large pizzas', 'small pizzas', 'small pizza'],
  ['sandwiches', 'drinks', 'drink'],
  ['oak boards', 'pine boards', 'pine board'],
]

const budget = mathTemplate({
  id: 'st.l2-budget',
  version: 1,
  title: 'One equation, one unknown left',
  level: 1,
  whole: true,
  space: { A: range(4, 15), B: range(2, 11), x0: range(2, 8), y0: range(2, 12), c: range(0, 5) },
  first: { A: 14, B: 2, x0: 5, y0: 7, c: 4 },
  build: ({ A, B, x0, y0, c }) => {
    if (A <= B) return null
    const C = A * x0 + B * y0
    const [a, b, one] = ORDERS[c]!
    return {
      question: `An order of $x$ ${a} and $y$ ${b} costs ${money(C)}, so $${A}x + ${B}y = ${C}$. The order has ${x0} ${a}. How many ${b} does it have?`,
      answer: y0,
      pool: [
        { value: rat(C, B), slip: 'st_part_left_out', why: `The ${x0} ${a} already use ${money(A * x0)} of the ${money(C)}.` },
        { value: B * y0, slip: 'st_stopped_early', why: `That is the money left for the ${b}. Divide it by ${B}.` },
        { value: x0 + y0, slip: 'st_other_question', why: `That is the number of items in the whole order. The question asks for the ${b} only.` },
        { value: x0, slip: 'st_other_question', why: `That is the number of ${a}, which the question already gives.` },
        { value: B, slip: 'st_other_question', why: `That is the price of one ${one} in dollars. The question asks how many ${b} there are.` },
        ...(y0 > x0 ? [{ value: y0 - x0, slip: 'st_wrong_operation', why: `The ${x0} ${a} are already out once their ${money(A * x0)} is taken away. Do not subtract them from the ${b} as well.` }] : []),
      ],
      solution: [`$${A} \\cdot ${x0} = ${A * x0}$.`, `$${C} - ${A * x0} = ${B * y0}$.`, `$${B * y0} \\div ${B} = ${y0}$.`],
    }
  },
})

const ratio = mathTemplate({
  id: 'st.l2-ratio',
  version: 1,
  title: 'Coefficients from the intercepts',
  level: 3,
  space: { m: [-12, -10, -9, -8, -6, -5, -4, -3, 3, 4, 5, 6, 8, 9, 10, 12], n: [-12, -10, -9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12] },
  first: { m: -4, n: -8 },
  build: ({ m, n }) => {
    if (Math.abs(m) === Math.abs(n)) return null
    const [ma, nb] = [coef(m, 'a'), coef(n, 'b')]
    return {
      question: `In the $xy$-plane, the line $ax + by = c$ crosses the $x$-axis at $${point(m, 0)}$ and the $y$-axis at $${point(0, n)}$, where $a$, $b$ and $c$ are nonzero constants. What is the value of $\\frac{a}{b}$?`,
      answer: rat(n, m),
      because: `The two intercepts give $${ma} = ${nb}$, so $\\frac{a}{b} = ${num(rat(n, m))}$.`,
      pool: [
        { value: rat(m, n), slip: 'st_ratio_inverted', why: `From $${ma} = c$ and $${nb} = c$, $\\frac{a}{b}$ is ${say(n)} over ${say(m)}. This is $\\frac{b}{a}$.` },
        { value: rat(-n, m), slip: 'st_other_question', why: 'That is the slope of the line, which is $-\\frac{a}{b}$. The question asks for $\\frac{a}{b}$.' },
        { value: rat(-m, n), slip: 'geo_slope_inverted', why: `That is run over rise with the sign of the slope. Work from $${ma} = c$ and $${nb} = c$.` },
      ],
      solution: [`At $${point(m, 0)}$: $${ma} = c$. At $${point(0, n)}$: $${nb} = c$.`, `So $${ma} = ${nb}$.`, `$\\frac{a}{b} = ${divided(n, m)}$.`],
    }
  },
})

export default defineSatItems({ skill: 'alg.linear-eq-2v', templates: [slope, graph, budget, perpendicular, ratio].map(finish) })
