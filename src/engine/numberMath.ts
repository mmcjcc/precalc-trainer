/**
 * The app's copy of math.js: its parser, and arithmetic with plain numbers. The whole library brings units, matrices,
 * complex and big numbers, four fifths of its weight, and the app takes a number or nothing from it (engine/math.ts).
 *
 * It must read what she types exactly as the whole library does (numberMath.test.ts compares the two). In five places the
 * library's own numbers-only edition does not, so those are written out here:
 *  - a negative base with an odd root in the exponent, (-8)^(1/3) = -2, which `predictable` promises;
 *  - `round`, which first forgives a rounding error (2.4999999999999996 is 2.5);
 *  - `mod` (the % sign), which does the same;
 *  - the elementwise signs. The parser reads them in "2./3" and "2.*x", and they mean plain / and * there;
 *  - the prime after a value (x'), which changes nothing.
 */
import {
  absDependencies,
  acosDependencies,
  addDependencies,
  asinDependencies,
  atanDependencies,
  bitAndDependencies,
  bitNotDependencies,
  bitOrDependencies,
  bitXorDependencies,
  cbrtDependencies,
  ceilDependencies,
  cosDependencies,
  create,
  divideDependencies,
  eDependencies,
  expDependencies,
  factorialDependencies,
  floorDependencies,
  InfinityDependencies,
  leftShiftDependencies,
  log10Dependencies,
  log2Dependencies,
  logDependencies,
  maxDependencies,
  minDependencies,
  modDependencies,
  multiplyDependencies,
  nthRootDependencies,
  parseDependencies,
  piDependencies,
  powDependencies,
  rightArithShiftDependencies,
  rightLogShiftDependencies,
  roundDependencies,
  signDependencies,
  sinDependencies,
  sqrtDependencies,
  subtractDependencies,
  tanDependencies,
  typedDependencies,
  unaryMinusDependencies,
  unaryPlusDependencies,
} from 'mathjs/number'

/** `predictable: true` keeps sqrt(-4) = NaN (not Complex) and (-8)^(1/3) = -2. */
export const math = create(
  {
    absDependencies,
    acosDependencies,
    addDependencies,
    asinDependencies,
    atanDependencies,
    bitAndDependencies,
    bitNotDependencies,
    bitOrDependencies,
    bitXorDependencies,
    cbrtDependencies,
    ceilDependencies,
    cosDependencies,
    divideDependencies,
    eDependencies,
    expDependencies,
    factorialDependencies,
    floorDependencies,
    InfinityDependencies,
    leftShiftDependencies,
    log10Dependencies,
    log2Dependencies,
    logDependencies,
    maxDependencies,
    minDependencies,
    modDependencies,
    multiplyDependencies,
    nthRootDependencies,
    parseDependencies,
    piDependencies,
    powDependencies,
    rightArithShiftDependencies,
    rightLogShiftDependencies,
    roundDependencies,
    signDependencies,
    sinDependencies,
    sqrtDependencies,
    subtractDependencies,
    tanDependencies,
    typedDependencies,
    unaryMinusDependencies,
    unaryPlusDependencies,
  },
  { predictable: true },
)

const LARGEST_DEN = 10_000_000
/** Nothing below it has a fraction next to it, and the walk to find that out is long. */
const SMALLEST = 1 / LARGEST_DEN

/** The fraction next to 0 < y < ∞ with a denominator up to ten million, as fraction.js finds it (a walk down the Farey tree). */
function nearestFraction(y: number): { n: bigint; d: bigint } {
  if (Number.isInteger(y)) return { n: BigInt(y), d: 1n }
  const z = y >= 1 ? 10 ** Math.floor(1 + Math.log10(y)) : 1
  const t = y / z
  let [a, b, c, d] = [0, 1, 1, 1]
  let best: [number, number] = [0, 1]
  while (b <= LARGEST_DEN && d <= LARGEST_DEN) {
    const m = (a + c) / (b + d)
    if (t === m) {
      best = b + d <= LARGEST_DEN ? [a + c, b + d] : d > b ? [c, d] : [a, b]
      break
    }
    if (t > m) {
      a += c
      b += d
    } else {
      c += a
      d += b
    }
    best = b > LARGEST_DEN ? [c, d] : [a, b]
  }
  let [n, den] = [BigInt(best[0]) * BigInt(z), BigInt(best[1])]
  let [p, q] = [n, den]
  while (q) [p, q] = [q, p % q]
  if (p > 1n) {
    n /= p
    den /= p
  }
  return { n, d: den }
}

/** x^y as the whole library has it with `predictable`: real for a negative x when y is a fraction with an odd denominator. */
function pow(x: number, y: number): number {
  if (x < 0 && Number.isFinite(y) && !Number.isInteger(y) && Math.abs(y) >= SMALLEST) {
    const { n, d } = nearestFraction(Math.abs(y))
    const v = (y < 0 ? -1 : 1) * (Number(n) / Number(d))
    if ((y === v || Math.abs((y - v) / y) < 1e-14) && d % 2n === 1n) return (n % 2n === 0n ? 1 : -1) * (-x) ** y
  }
  if ((x < -1 && y === Infinity) || (x > -1 && x < 0 && y === -Infinity)) return Number.NaN
  if ((x * x < 1 && y === Infinity) || (x * x > 1 && y === -Infinity)) return 0
  return x ** y
}

const REL_TOL = 1e-12
const ABS_TOL = 1e-15
/** Decimals to which `round` first cleans its number: those of REL_TOL. */
const CLEAN = 12

const roundTo = math.round as unknown as (x: number, places: number) => number

function round(x: number, places = 0): number {
  if (places >= CLEAN) return roundTo(x, places)
  const clean = roundTo(x, CLEAN)
  const close = Number.isFinite(x) && Math.abs(x - clean) <= Math.max(REL_TOL * Math.max(Math.abs(x), Math.abs(clean)), ABS_TOL)
  return roundTo(close ? clean : x, places)
}

const floor = math.floor as unknown as (x: number) => number

const two = (name: string, f: (a: number, b: number) => number) => math.typed(name, { 'number, number': f })

math.import(
  {
    pow: two('pow', pow),
    round: math.typed('round', { number: (x: number) => round(x), 'number, number': round }),
    mod: two('mod', (x, y) => (y === 0 ? x : x - y * floor(x / y))),
    dotMultiply: two('dotMultiply', (a, b) => a * b),
    dotDivide: two('dotDivide', (a, b) => a / b),
    dotPow: two('dotPow', pow),
    ctranspose: math.typed('ctranspose', { number: (x: number) => x }),
  },
  { override: true },
)
