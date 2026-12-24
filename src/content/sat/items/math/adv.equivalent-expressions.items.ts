import { defineSatItems } from '../../define'
import { coef, gcd, lin, mathTemplate, num, paren, quad, range, rat, say, terms } from '../../math/kit'
import { factor } from './advanced.helpers'
import { finish } from './data.helpers'

const upTo = (n: number) => range(-n, n).filter((v) => v !== 0)
const ROOT_LETTERS = 'where $x > 0$ and $y > 0$'

const expand = mathTemplate({
  id: 'st.ee-expand',
  version: 1,
  title: 'Multiply two binomials',
  level: 1,
  formats: ['mc'],
  space: { a: range(1, 6), b: upTo(9), c: range(1, 5), d: upTo(9) },
  first: { a: 1, b: -9, c: 3, d: -5 },
  build: ({ a, b, c, d }) => {
    const m = a * d + b * c
    if (m === 0 || (a === 1 && c === 1) || a * d === b * c || b + d === m) return null
    const [outer, inner, middle] = [coef(a * d, 'x'), coef(b * c, 'x'), coef(m, 'x')]
    const right = `$${quad(a * c, m, b * d)}$`
    return {
      question: `Which expression is equivalent to $${factor(a, b)}${factor(c, d)}$?`,
      answer: right,
      because: `The first terms make $${coef(a * c, 'x^2')}$, the middle products $${outer}$ and $${inner}$ make $${middle}$, and the last terms make ${say(b * d)}.`,
      pool: [
        { value: `$${quad(a * c, 0, b * d)}$`, slip: 'st_product_terms', why: `Two middle products are missing: $${outer}$ and $${inner}$.` },
        { value: `$${quad(a * c, a * d - b * c, b * d)}$`, slip: 'st_sign_lost', why: `The middle products are $${outer}$ and $${inner}$. Add them with their signs: $${middle}$.` },
        { value: `$${quad(a * c, b + d, b * d)}$`, slip: 'st_product_terms', why: `The $x$-terms bring their coefficients along: $${a} \\cdot ${paren(d)} + ${c} \\cdot ${paren(b)} = ${m}$.` },
      ],
      solution: [`First terms: $${coef(a * c, 'x^2')}$. Last terms: ${say(b * d)}.`, `Middle: $${outer}$ and $${inner}$ make $${middle}$.`, `Together: ${right}.`],
    }
  },
})

const subtract = mathTemplate({
  id: 'st.ee-subtract',
  version: 1,
  title: 'Subtract two polynomials',
  level: 1,
  formats: ['mc'],
  space: { a: range(4, 12), b: upTo(9), c: upTo(9), d: range(2, 8), e: upTo(9), f: upTo(9) },
  first: { a: 8, b: 8, c: -3, d: 6, e: -3, f: 5 },
  build: ({ a, b, c, d, e, f }) => {
    if (a === d || Math.abs(b) === Math.abs(e) || Math.abs(c) === Math.abs(f)) return null
    const right = `$${quad(a - d, b - e, c - f)}$`
    return {
      question: `Which expression is equivalent to $(${quad(a, b, c)}) - (${quad(d, e, f)})$?`,
      answer: right,
      pool: [
        { value: `$${quad(a - d, b + e, c + f)}$`, slip: 'op_minus_not_distributed', why: `The minus reaches every term in the second parentheses, $${coef(e, 'x')}$ and ${say(f)} included.` },
        { value: `$${quad(a + d, b + e, c + f)}$`, slip: 'st_wrong_operation', why: 'That is the sum of the two polynomials. The question subtracts.' },
        { value: `$${quad(a - d, b - e, c + f)}$`, slip: 'st_sign_lost', why: `The constant changes sign too: $${c} - ${paren(f)} = ${c - f}$.` },
      ],
      solution: [
        `Change every sign in the second: $${terms([a, 'x^2'], [b, 'x'], [c, ''], [-d, 'x^2'], [-e, 'x'], [-f, ''])}$.`,
        `Combine like terms: ${right}.`,
      ],
    }
  },
})

const factorOf = mathTemplate({
  id: 'st.ee-factor',
  version: 1,
  title: 'Find a factor',
  level: 2,
  formats: ['mc'],
  space: { p: range(2, 5), q: upTo(7), r: range(1, 4), s: upTo(9) },
  first: { p: 2, q: -7, r: 4, s: -1 },
  build: ({ p, q, r, s }) => {
    if (gcd(p, q) > 1 || gcd(r, s) > 1) return null
    const m = p * s + q * r
    /** Is ux + v a factor? Put x = -v/u in, times u squared. */
    const divides = (u: number, v: number) => p * r * v * v - m * v * u + q * s * u * u === 0
    if (m === 0 || divides(p, -q) || divides(q, p) || divides(p, s)) return null
    const [square, middle] = [coef(p * r, 'x^2'), coef(m, 'x')]
    const inner = q * r === 1 ? 'x' : q * r === -1 ? '(-x)' : `${paren(q * r)}x`
    const product = `$${factor(p, q)}${factor(r, s)}$: middle $${coef(p * s, 'x')} + ${inner} = ${middle}$.`
    /** p and q exchanged: ux + w. When its x-term and its constant both fit, only the middle term can tell. */
    const [u, w] = [Math.abs(q), q > 0 ? p : -p]
    const fits = (p * r) % u === 0 && (q * s) % w === 0
    const [partner, wrongMiddle] = [[(p * r) / u, (q * s) / w] as const, (u * q * s) / w + (w * p * r) / u]
    const exchanged = fits
      ? `With $${lin(u, w)}$, the other factor would have to be $${lin(...partner)}$. The middle term is then $${wrongMiddle === 0 ? 0 : coef(wrongMiddle, 'x')}$, not $${middle}$.`
      : `The $x$-terms have to multiply to $${square}$ and the constants to ${say(q * s)}.`
    return {
      question: `Which of these is a factor of $${quad(p * r, m, q * s)}$?`,
      answer: `$${lin(p, q)}$`,
      because: product,
      pool: [
        { value: `$${lin(p, -q)}$`, slip: 'fa_tri_signs_swapped', why: `With that sign the middle term comes out wrong. It has to be $${middle}$.` },
        { value: `$${lin(u, w)}$`, slip: 'st_product_terms', why: exchanged },
        { value: `$${lin(p, s)}$`, slip: 'fa_tri_wrong_pair', why: `${say(q)} and ${say(s)} do multiply to ${say(q * s)}, but in those places the middle term is not $${middle}$.` },
      ],
      solution: [
        `Look for two binomials with $x$-terms making $${square}$ and constants making ${say(q * s)}.`,
        product,
        `So $${lin(p, q)}$ is a factor.`,
      ],
    }
  },
})

const roots = mathTemplate({
  id: 'st.ee-root',
  version: 1,
  title: 'Roots as exponents',
  level: 2,
  formats: ['mc'],
  space: { n: range(2, 5), a: range(1, 12), b: range(1, 12) },
  first: { n: 5, a: 8, b: 12 },
  build: ({ n, a, b }) => {
    if (a % n === 0 || a === b || b === n) return null
    /** letter^(top/bottom), lowest terms: y, x^3, x^{8/5}. */
    const power = (letter: string, top: number, bottom = 1) => {
      const e = rat(top, bottom)
      return e.d > 1 ? `${letter}^{${e.n}/${e.d}}` : e.n === 1 ? letter : `${letter}^{${e.n}}`
    }
    const product = (x: string, y: string) => `$${x}${`${x}${y}`.includes('/') ? ' \\cdot ' : ''}${y}$`
    const share = (v: number) => `${v} \\cdot \\frac{1}{${n}} = ${num(rat(v, n))}`
    return {
      question: `Which expression is equivalent to $\\sqrt${n === 2 ? '' : `[${n}]`}{${power('x', a)}${power('y', b)}}$, ${ROOT_LETTERS}?`,
      answer: product(power('x', a, n), power('y', b, n)),
      pool: [
        { value: product(power('x', n, a), power('y', n, b)), slip: 'st_ratio_inverted', why: `The root goes on the bottom of the exponent: $\\frac{${a}}{${n}}$, not $${a === 1 ? n : `\\frac{${n}}{${a}}`}$.` },
        { value: product(power('x', a * n), power('y', b * n)), slip: 'st_wrong_operation', why: `Raising to the power ${n} multiplies exponents. Taking the root divides them by ${n}.` },
        { value: product(power('x', a - n), power('y', b - n)), slip: 'st_wrong_operation', why: `Subtracting exponents belongs to dividing powers. A root divides the exponent by ${n}.` },
      ],
      solution: [`${n === 2 ? 'A square root' : `A root with index ${n}`} is the power $\\frac{1}{${n}}$.`, `Multiply exponents: $${share(a)}$ and $${share(b)}$.`],
    }
  },
})

const combine = mathTemplate({
  id: 'st.ee-combine',
  version: 1,
  title: 'Subtract two rational expressions',
  level: 3,
  formats: ['mc'],
  space: { a: range(2, 9), b: upTo(7), c: range(1, 8), d: upTo(7) },
  first: { a: 3, b: 6, c: 4, d: -3 },
  build: ({ a, b, c, d }) => {
    if (a === c || Math.abs(b) === Math.abs(d) || a * d === b * c || a * d + b * c === 0 || a * b === c * d) return null
    const [left, right] = [lin(1, b), lin(1, d)]
    const bottom = `${factor(1, b)}${factor(1, d)}`
    const over = (constant: number) => `$\\frac{${lin(a - c, constant)}}{${bottom}}$`
    const added = a - c
    /** 4(x + 6), and only (x + 6) for 1(x + 6). */
    const taken = `${c === 1 ? '' : c}(${left})`
    return {
      question: `Which expression is equivalent to $\\frac{${a}}{${left}} - \\frac{${c}}{${right}}$, where $x \\ne ${-b}$ and $x \\ne ${-d}$?`,
      answer: over(a * d - b * c),
      pool: [
        { value: over(a * d + b * c), slip: 'op_minus_not_distributed', why: `The minus reaches both terms of $${taken}$: $${coef(-c, 'x')}$ and ${say(-b * c)}.` },
        { value: over(a * b - c * d), slip: 'st_product_terms', why: `$\\frac{${a}}{${left}}$ has to be multiplied by $${right}$, the factor it is missing.` },
        { value: `$${added < 0 ? '-' : ''}\\frac{${Math.abs(added)}}{${lin(2, b + d)}}$`, slip: 'add_denominators', why: 'Fractions need a common denominator. The tops and the bottoms do not combine on their own.' },
      ],
      solution: [
        `Common denominator: $${bottom}$.`,
        `Top: $${a}(${right}) - ${taken} = ${terms([a, 'x'], [a * d, ''], [-c, 'x'], [-b * c, ''])}$.`,
        `Collect the top: $${lin(a - c, a * d - b * c)}$. The common denominator stays under it.`,
      ],
    }
  },
})

const identity = mathTemplate({
  id: 'st.ee-identity',
  version: 1,
  title: 'True for all x',
  level: 3,
  space: { a: range(2, 7), q: [-7, -5, -4, -3, -2, 2, 3, 4, 5, 7], r: range(2, 7), b: upTo(9) },
  first: { a: 4, q: 2, r: 7, b: -1 },
  build: ({ a, q, r, b }) => {
    const [A, C, k] = [a * r, b * q, a * b + q * r]
    if (k === 0) return null
    return {
      question: `The equation $(ax ${q > 0 ? '+' : '-'} ${Math.abs(q)})(${r}x + b) = ${A}x^2 + kx ${C > 0 ? '+' : '-'} ${Math.abs(C)}$ is true for all values of $x$, where $a$, $b$ and $k$ are constants. What is the value of $k$?`,
      answer: k,
      because: `Two products make the $x$-term: $a \\cdot b = ${a * b}$ and $${paren(q)} \\cdot ${r} = ${q * r}$. Together they make ${say(k)}.`,
      pool: [
        { value: a * b, slip: 'st_product_terms', why: `The $x$-term has two parts, $a \\cdot b$ and $${paren(q)} \\cdot ${r}$. Add ${say(q * r)}.` },
        { value: a * q + r * b, slip: 'st_product_terms', why: 'Those products multiply terms inside the same parentheses. Take one term from each.' },
        { value: A + C, slip: 'st_product_terms', why: 'Adding the outer coefficients does not give the middle one. Expand the left side.' },
        { value: a * b - q * r, slip: 'st_sign_lost', why: `$${paren(q)} \\cdot ${r} = ${q * r}$. Keep its sign when you add.` },
      ],
      solution: [
        `$x^2$-terms: $${r}a = ${A}$, so $a = ${a}$.`,
        `Constants: $${q}b = ${C}$, so $b = ${b}$.`,
        `$x$-terms: $k = ab + ${paren(q)} \\cdot ${r} = ${a * b} + ${paren(q * r)} = ${k}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'adv.equivalent-expressions', templates: [expand, subtract, factorOf, roots, combine, identity].map(finish) })
