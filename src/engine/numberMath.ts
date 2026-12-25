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
  cotDependencies,
  create,
  cscDependencies,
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
  secDependencies,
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
    cotDependencies,
    cscDependencies,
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
    secDependencies,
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

/** The top of `v` (> 0) as a fraction in lowest terms with an odd bottom, or null: 1/3 gives 1, 0.4 gives 2, 0.3 null. */
function topOverOdd(v: number): number | null {
  let [p0, q0, p, q] = [1, 0, Math.floor(v), 1]
  let rest = v - p
  // Each step at least doubles q every second time, so this ends after a few dozen at the most.
  while (Math.abs(v - p / q) >= 1e-14 * v) {
    const next = 1 / rest
    const whole = Math.floor(next)
    rest = next - whole
    ;[p0, q0, p, q] = [p, q, whole * p + p0, whole * q + q0]
    if (!(q <= 1e5)) return null
  }
  return q % 2 === 1 ? p : null
}

/**
 * x^y for real numbers, with the rule of `predictable: true`: a negative number has a power for a whole exponent and for
 * a fraction with an odd bottom, (-8)^(1/3) = -2, and none for any other. math.js looks for that fraction with up to ten
 * million steps for a single number: n·log(10n² − 11) written as one log held the page for a minute. It also "finds" one,
 * with a bottom of millions, for some exponents that are no fraction at all.
 */
export function realPow(x: number, y: number): number {
  if (x < 0 && Number.isFinite(y) && !Number.isInteger(y)) {
    const top = topOverOdd(Math.abs(y))
    return top === null ? Number.NaN : (top % 2 === 0 ? 1 : -1) * Math.pow(-x, y)
  }
  if ((x < -1 && y === Infinity) || (x > -1 && x < 0 && y === -Infinity)) return Number.NaN
  if ((x * x < 1 && y === Infinity) || (x * x > 1 && y === -Infinity)) return 0
  return Math.pow(x, y)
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
    pow: two('pow', realPow),
    round: math.typed('round', { number: (x: number) => round(x), 'number, number': round }),
    mod: two('mod', (x, y) => (y === 0 ? x : x - y * floor(x / y))),
    dotMultiply: two('dotMultiply', (a, b) => a * b),
    dotDivide: two('dotDivide', (a, b) => a / b),
    dotPow: two('dotPow', realPow),
    ctranspose: math.typed('ctranspose', { number: (x: number) => x }),
  },
  { override: true },
)
