/** gap.zeros: every zero of a cubic or a quartic: the rational ones, the quadratic that is left, and its two zeros. */
import { convertExpr } from '@/content/calc/format'
import { makePart, planOf } from '@/content/parts/build'
import { frac, poly, pretty, radical, tex } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sampleFunction } from '@/engine/plot'
import { zerosCalc } from './calc'

/** A rational zero as [top, bottom] in lowest terms. */
export type Rational = readonly [number, number]

/** The zeros of the quadratic that is left: re ± im·i, or re ± √root. */
export type Pair = { re: number; im: number } | { re: number; root: number }

/** Coefficients from the highest power down. */
function times(p: readonly number[], q: readonly number[]): number[] {
  const out = Array.from({ length: p.length + q.length - 1 }, () => 0)
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j]! += a * b)))
  return out
}

const valueAt = (p: readonly number[], x: number): number => p.reduce((sum, c) => sum * x + c, 0)

/** "a ± (what follows)" as it is typed: "1 + i", "-2i", "3 - √5". */
const joined = (re: number, sign: 1 | -1, size: string): string => (re === 0 ? `${sign < 0 ? '-' : ''}${size}` : `${re} ${sign < 0 ? '-' : '+'} ${size}`)

const factorOf = ([n, d]: Rational): string => `(${tex(poly([d, -n]))})`

/** What f gives at a rational zero, in KaTeX: "2^3 - 4(2)^2 + 6(2) - 4 = 0". */
function substituted(f: readonly number[], [n, d]: Rational): string {
  const x = d === 1 ? `(${n})` : `\\left(${tex(frac(n, d))}\\right)`
  const terms = f.flatMap((c, i) => {
    const e = f.length - 1 - i
    if (c === 0) return []
    // A whole number that opens a term needs no brackets: 2^3, but 4(2)^2.
    const base = e === 0 ? '' : Math.abs(c) === 1 && d === 1 && n > 0 ? String(n) : x
    const size = e > 0 && Math.abs(c) === 1 ? '' : String(Math.abs(c))
    return [{ minus: c < 0, text: `${size}${base}${e > 1 ? `^${e}` : ''}` }]
  })
  return `${terms.map(({ minus, text }, i) => `${i === 0 ? (minus ? '-' : '') : minus ? ' - ' : ' + '}${text}`).join('')} = 0`
}

const quadraticOf = (pair: Pair): number[] => [1, -2 * pair.re, 'root' in pair ? pair.re ** 2 - pair.root : pair.re ** 2 + pair.im ** 2]
const polynomialOf = (rational: readonly Rational[], pair: Pair): number[] => rational.reduce<number[]>((p, [n, d]) => times(p, [d, -n]), quadraticOf(pair))

export function zerosDraft(rational: readonly Rational[], pair: Pair): PartsDraft {
  const real = 'root' in pair
  const { re } = pair
  const quadratic = quadraticOf(pair)
  const f = polynomialOf(rational, pair)
  const [fText, left] = [poly(f), poly(quadratic)]

  const found = rational.map(([n, d]) => frac(n, d))
  const reversed = rational.map(([n, d]) => frac(-n, d))
  // The part after ±: the square root, or the multiple of i.
  const part = real ? radical(1, pair.root) : pair.im === 1 ? 'i' : `${pair.im}i`
  const two = (middle: number, after = part): string[] => [joined(middle, 1, after), joined(middle, -1, after)]
  const all = [...found, ...two(re)]
  const list = (items: readonly string[]): string => items.join(', ')

  const [b, c] = [quadratic[1]!, quadratic[2]!]
  const D = b * b - 4 * c
  const solved =
    b === 0
      ? `$x^2 = ${-c}$, so $x = \\pm ${tex(part)}$.`
      : `$x = \\dfrac{${-b} \\pm \\sqrt{${b < 0 ? `(${b})` : b}^2 - 4(${c})}}{2} = \\dfrac{${-b} \\pm \\sqrt{${D}}}{2} = ${re} \\pm ${tex(part)}$`

  return {
    title: 'Every zero of a polynomial',
    prompt: 'Find every zero of this polynomial. At least one of its zeros is rational. The others may be irrational or not real.',
    display: [`$f(x) = ${tex(fText)}$`],
    parts: [
      makePart(
        {
          id: 'a',
          kind: 'values',
          label: 'Rational zeros',
          ask: 'Find every rational zero of $f$.',
          answer: found,
          what: 'rational zeros',
          hint: 'Type every one you find, with commas between them. Fractions like 43/2 are fine.',
          nudge: 'Any rational zero is a factor of the constant term over a factor of the leading coefficient. List those numbers, with both signs, and test them.',
          ruleCard: 'pz-all',
          reveal: rational.map((r) => `$f\\left(${tex(frac(...r))}\\right) = ${substituted(f, r)}$`),
          wrongNote: 'Put each number in place of x in f. It is a zero only if everything adds up to zero. And this part asks only for rational zeros: whole numbers and fractions, nothing with a square root.',
        },
        [
          {
            id: 'poly_zero_sign_reversed',
            answer: list(reversed),
            witness: rational.length > 1 ? 'Each number has the wrong sign. You read them off the factors, and a zero has the opposite sign.' : 'That number has the wrong sign. You read it off the factor, and the zero has the opposite sign.',
          },
        ],
      ),
      makePart({
        id: 'b',
        kind: 'equation',
        label: 'What is left',
        ask: 'Divide $f(x)$ by the factor of every rational zero. What is left is a quadratic. Set it equal to $0$ and write that equation.',
        answer: `${left} = 0`,
        vars: ['x'],
        hint: 'Type a whole equation in x, with = 0 at the end.',
        nudge: 'Each rational zero gives a factor. Divide by it with synthetic or long division, and the remainder has to come out as zero.',
        ruleCard: 'pz-all',
        reveal: [`$${tex(fText)} = ${rational.map((r) => factorOf(r)).join('')}(${tex(left)})$`],
        wrongNote: 'Multiply your quadratic by the factors you divided out. You should get f back. Check for a missing power of x in f: it needs a 0 in the division.',
      }),
      makePart(
        {
          id: 'c',
          ...(real ? { kind: 'values' as const, what: 'zeros' } : { kind: 'complex' as const }),
          label: 'Every zero',
          ask: 'Now list every zero of $f$, the rational ones too.',
          answer: all,
          hint: 'Type them with commas between them. A root looks like 3√11, and a complex number like 43 − 47i.',
          nudge: 'The zeros of f are the rational ones and the solutions of the quadratic that is left. Use the quadratic formula, or square roots when there is no x term.',
          ruleCard: 'pz-all',
          reveal: [solved, `Together with ${found.length > 1 ? 'the rational zeros' : 'the rational zero'}: $${all.map((z) => tex(z)).join(',\\ ')}$.`],
          wrongNote: 'Solve the quadratic that is left, then put the rational zeros on the list as well. Counted with repeats, there are as many zeros as the degree of f.',
          figureAfter: graphOf(f, [...rational.map(([n, d]) => n / d), ...(real ? [re + Math.sqrt(pair.root), re - Math.sqrt(pair.root)] : [])]),
        },
        [
          { id: 'gap_stopped_at_rational', answer: list(found), witness: 'You listed only the rational zeros. The quadratic that is left has two more.' },
          re !== 0 && { id: 'cx_half_formula', answer: list([...found, ...two(2 * re)]), witness: 'You divided only the square root by 2. The 2 on the bottom of the quadratic formula divides the first number as well.' },
          !real && !rational.some(([n, d]) => n === d * (re + pair.im) || n === d * (re - pair.im)) && { id: 'cx_discriminant_sign', answer: list([...found, String(re + pair.im), String(re - pair.im)]), witness: 'You dropped the minus sign under the square root. A negative number there means that the two zeros are not real.' },
          !real && { id: 'cx_conjugate_missing', answer: list([...found, two(re)[0]!]), witness: 'You listed one non-real zero of the quadratic. It has a partner.' },
          real && { id: 'dropped_pm', answer: list([...found, two(re)[0]!]), witness: 'You kept only the plus sign in front of the square root. The minus sign gives a zero too.' },
        ],
      ),
    ],
    calc: zerosCalc(convertExpr('ti84', fText), convertExpr('nspire', fText), quadratic, real),
    graphIt: fText,
    params: { rational: found.join(' '), left, variant: `${real ? (re === 0 ? 'roots' : 'shifted roots') : re === 0 ? 'imaginary' : 'pair'}, degree ${f.length - 1}` },
  }
}

/** The graph with its real zeros marked: shown once every zero has been found. */
function graphOf(f: readonly number[], zeros: readonly number[]): PartsFigure {
  const [lo, hi] = [Math.min(...zeros, 0), Math.max(...zeros, 0)]
  const x: [number, number] = [Math.floor(lo - 0.6), Math.ceil(hi + 0.6)]
  // As high as the curve gets between the marked zeros and a little past them, so that the turns are in the picture.
  const near = Array.from({ length: 101 }, (_, i) => valueAt(f, lo - 0.4 + ((hi - lo + 0.8) * i) / 100))
  const reach = (v: number): number => {
    const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, Math.abs(v)))))
    return Math.sign(v) * step * Math.ceil((Math.abs(v) * 1.1) / step)
  }
  const y: [number, number] = [reach(Math.min(-2, ...near)), reach(Math.max(2, ...near))]
  return {
    kind: 'plot',
    spec: {
      x,
      y,
      square: false,
      items: [{ kind: 'curve', pieces: sampleFunction((v) => valueAt(f, v), { x, y }) }, ...zeros.map((z) => ({ kind: 'point', at: [z, 0], color: 'coral' }) as const)],
      ariaLabel: `The graph of f. It meets the x-axis at its real zeros and nowhere else: ${zeros.map((z) => pretty(String(Number(z.toFixed(2))))).join(', ')}.`,
    },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const WHOLE: readonly Rational[] = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((n) => [n, 1] as const)
const FRACTIONS: readonly Rational[] = [[1, 2], [3, 2], [5, 2], [1, 3], [2, 3], [4, 3]].flatMap(([n, d]) => [[n!, d!] as const, [-n!, d!] as const])
/** The zeros that the lesson of `poly_zero_sign_reversed` prints. */
const PRINTED: readonly number[] = [-1, 1, 3]
/** Square roots she writes without simplifying much: √8 is 2√2. */
const ROOTS = [2, 3, 5, 6, 7, 8, 10, 12, 13] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'pair 3': 31.5, 'pair 4': 13.5, 'imaginary 3': 10.5, 'imaginary 4': 4.5, 'roots 3': 17.5, 'roots 4': 7.5, 'shifted 3': 10.5, 'shifted 4': 4.5 })
  const [kind, degree] = plan.split(' ') as ['pair' | 'imaginary' | 'roots' | 'shifted', '3' | '4']
  const re = kind === 'pair' || kind === 'shifted' ? rng.pick([-4, -3, -2, -1, 1, 2, 3, 4]) : 0
  const pair: Pair = kind === 'pair' || kind === 'imaginary' ? { re, im: rng.int(1, 5) } : { re, root: rng.pick(ROOTS) }
  // The catalog's examples for three slips of the last part print 2 ± 3i, and one of them 4 ± 3i.
  if ('im' in pair && pair.im === 3 && (re === 2 || re === 4)) return null
  // The catalog's example for the sign slip prints three of the whole numbers, so they can be neither the only zero nor both.
  const first = rng.pick(rng.next() < 0.4 ? FRACTIONS : degree === '4' ? WHOLE : WHOLE.filter(([n]) => !PRINTED.includes(n)))
  const rational = degree === '3' ? [first] : [first, rng.pick(WHOLE)]
  if (rational.length === 2 && rational.every(([n, d]) => d === 1 && PRINTED.includes(n))) return null
  if (rational.length === 2 && Math.abs(rational[0]![0] * rational[1]![1]) === Math.abs(rational[1]![0] * rational[0]![1])) return null
  rational.sort((a, b) => a[0] / a[1] - b[0] / b[1])
  return polynomialOf(rational, pair).every((c) => Math.abs(c) <= 60) ? zerosDraft(rational, pair) : null
}

export const ZEROS: PartsTemplate = {
  id: 'gap.zeros',
  title: 'Every zero, real and complex',
  description: 'Find the rational zeros of a cubic or a quartic, divide them out, and solve the quadratic that is left for the other zeros.',
  draw,
}
