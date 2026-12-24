import { defineSatItems } from '../../define'
import { dec, gcd, isWhole, mathTemplate, range, rat, ratDiv, ratMul, ratToNumber, say, sayDec, toRat, type MathBuild, type Num } from '../../math/kit'
import { drawnAs, finish, hasPlaces, showDecimal, typedDecimal } from './data.helpers'

const WORK: readonly (readonly [does: (p: number, q: number) => string, howMany: string])[] = [
  [(p, q) => `A printer prints ${p} pages in ${q} minutes`, 'pages does it print'],
  [(p, q) => `A machine fills ${p} bottles in ${q} minutes`, 'bottles does it fill'],
  [(p, q) => `A pump moves ${p} gallons of water in ${q} minutes`, 'gallons does it move'],
  [(p, q) => `A 3D printer uses ${p} grams of plastic in ${q} minutes`, 'grams does it use'],
  [(p, q) => `A conveyor belt moves ${p} boxes in ${q} minutes`, 'boxes does it move'],
]

const rate = mathTemplate({
  id: 'st.ra-rate',
  version: 1,
  title: 'A rate with minutes and hours',
  level: 1,
  whole: true,
  space: { u: [2, 3, 4, 5, 6, 8, 9, 12, 15], q: [3, 4, 5, 6, 8, 10, 12, 15, 20], H: range(2, 8), c: range(0, 4) },
  first: { u: 9, q: 6, H: 2, c: 0 },
  build: ({ u, q, H, c }) => {
    if (H === q) return null
    const p = u * q
    const [does, howMany] = WORK[c]!
    return {
      question: `${does(p, q)}. At this rate, how many ${howMany} in ${H} hours?`,
      answer: u * 60 * H,
      pool: [
        { value: u * H, slip: 'st_unit_missed', why: `That multiplies the amount for one minute by ${H}, but the ${H} counts hours. ${H} hours is ${60 * H} minutes.` },
        { value: p * 60 * H, slip: 'rate_no_division', why: `${p} takes ${q} minutes, not one minute. Divide by ${q} first.` },
        { value: 60 * u, slip: 'st_stopped_early', why: `That is the amount for one hour. Multiply by ${H}.` },
        { value: u * 100 * H, slip: 'st_unit_missed', why: `An hour has 60 minutes, not 100: ${H} hours is ${60 * H} minutes.` },
        { value: p * H, slip: 'st_unit_missed', why: `${p} is the amount for ${q} minutes, not for a whole hour.` },
      ],
      solution: [`One minute: $${p} \\div ${q} = ${u}$.`, `${H} hours = ${60 * H} minutes.`, `$${u} \\cdot ${60 * H} = ${u * 60 * H}$.`],
    }
  },
})

/** 5{,}280 inside a formula */
const manyDigits = (n: number) => say(n, { commas: true }).replace(/,/g, '{,}')

/** The question, how many small units are in the large one, how many of the new time unit in the old one, and the first as a fact. */
const CONVERT: readonly (readonly [ask: (v: string) => string, L: number, T: number, fact: string])[] = [
  [(v) => `A hose delivers water at ${v} liters per minute. What is this rate in milliliters per second? (1 liter = 1,000 milliliters)`, 1000, 60, '1 liter is 1,000 milliliters'],
  [(v) => `A train travels at ${v} kilometers per hour. What is this speed in meters per minute? (1 kilometer = 1,000 meters)`, 1000, 60, '1 kilometer is 1,000 meters'],
  [(v) => `A cart rolls at ${v} meters per minute. What is this speed in centimeters per second? (1 meter = 100 centimeters)`, 100, 60, '1 meter is 100 centimeters'],
  [(v) => `A faucet runs at ${v} gallons per hour. What is this rate in ounces per minute? (1 gallon = 128 ounces)`, 128, 60, '1 gallon is 128 ounces'],
  [(v) => `A rope is pulled in at ${v} yards per minute. What is this speed in feet per second? (1 yard = 3 feet)`, 3, 60, '1 yard is 3 feet'],
  [(v) => `A truck travels at ${v} miles per hour. What is this speed in feet per second? (1 mile = 5,280 feet; 1 hour = 3,600 seconds)`, 5280, 3600, '1 mile is 5,280 feet'],
]

/** More than `times` times too large or too small. Past 50 she sees that it is wrong without working it out. */
const isFar = (v: Num, answer: Num, times = 50) => Math.abs(Math.log(ratToNumber(toRat(v)) / ratToNumber(toRat(answer)))) > Math.log(times)

/**
 * At most two far values stay, so one of the three wrong choices is always near. Never offered: an amount multiplied by the
 * time, and a value thousands of times too small, such as 0.01 feet per second for a truck.
 */
function sensible(built: MathBuild): MathBuild {
  const answer = built.answer as Num
  const pool = built.pool.filter((w) => w.slip !== 'st_wrong_operation' && !isFar(w.value as Num, answer, 4000))
  const far = pool.filter((w) => isFar(w.value as Num, answer))
  // The last far one is the time alone (v ÷ 60).
  return { ...built, pool: far.length > 2 ? pool.filter((w) => w !== far[far.length - 1]) : pool }
}

const units = drawnAs({
  id: 'st.ra-units',
  version: 1,
  title: 'Change both units of a rate',
  level: 2,
  show: showDecimal(3, 2),
  space: {
    c: range(0, 5),
    v: [...[3, 6, 9, 12, 15, 18, 20, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 54, 60, 66, 72, 75, 84, 90].map((v) => rat(v)), rat(3, 2), rat(9, 2), rat(15, 2)],
  },
  first: { c: 4, v: rat(66) },
  build: ({ c, v }) => {
    const [ask, L, T, fact] = CONVERT[c]!
    const small = ratMul(v, rat(L))
    const a = ratDiv(small, rat(T))
    if (!hasPlaces(a, 1) || (a.n === 1 && a.d === 1)) return null
    const [manyL, manyT] = [say(L, { commas: true }), say(T, { commas: true })]
    return {
      question: ask(sayDec(v)),
      answer: a,
      pool: [
        { value: small, slip: 'st_unit_missed', why: `The amount is changed, the time is not. Divide by ${manyT} as well.` },
        { value: ratDiv(ratMul(v, rat(T)), rat(L)), slip: 'st_ratio_inverted', why: `${fact}, so multiply by ${manyL} and divide by ${manyT}.` },
        { value: ratMul(small, rat(T)), slip: 'st_wrong_operation', why: `Less happens in a shorter time. Divide by ${manyT}.` },
        { value: ratDiv(v, rat(T)), slip: 'st_unit_missed', why: `The time is changed, the amount is not. Multiply by ${manyL} as well.` },
        { value: v, slip: 'st_unit_missed', why: 'That is the number in the old units. Both the amount and the time change.' },
        { value: ratDiv(small, rat(T / 10)), slip: 'st_unit_missed', why: `That divides by ${say(T / 10)}. Divide by ${manyT}.` },
        ...(T === 60 ? [{ value: ratDiv(small, rat(100)), slip: 'st_unit_missed', why: 'Time does not go by hundreds. Divide by 60, not by 100.' }] : []),
      ],
      solution: [
        `Change the amount: $${dec(v)} \\cdot ${manyDigits(L)} = ${dec(small)}$.`,
        `Change the time: $\\div ${manyDigits(T)}$.`,
        `$${dec(small)} \\div ${manyDigits(T)} = ${dec(a)}$.`,
      ],
    }
  },
}, sensible)

const MIX: readonly (readonly [ratio: (a: number, b: number) => string, whole: (N: number) => string, ask: string])[] = [
  [(a, b) => `A paint mix uses blue and white paint in the ratio ${a} to ${b}`, (N) => `A painter makes ${N} cups of the mix`, 'cups of blue paint are in it'],
  [(a, b) => `In a school band, the ratio of brass players to woodwind players is ${a} to ${b}`, (N) => `There are ${N} brass and woodwind players in all`, 'of them play brass'],
  [(a, b) => `A trail mix has nuts and raisins in the ratio ${a} to ${b} by weight`, (N) => `A bag weighs ${N} ounces`, 'ounces of nuts are in it'],
  [(a, b) => `A concrete mix has cement and sand in the ratio ${a} to ${b}`, (N) => `A worker prepares ${N} pounds`, 'pounds of cement are needed'],
]

const part = mathTemplate({
  id: 'st.ra-part',
  version: 1,
  title: 'Share in a ratio',
  level: 1,
  whole: true,
  space: { a: range(2, 11), b: range(2, 11), k: range(3, 24), c: range(0, 3) },
  first: { a: 5, b: 7, k: 18, c: 2 },
  build: ({ a, b, k, c }) => {
    if (gcd(a, b) > 1) return null
    const N = (a + b) * k
    const [ratio, whole, ask] = MIX[c]!
    return {
      question: `${ratio(a, b)}. ${whole(N)}. How many ${ask}?`,
      answer: a * k,
      pool: [
        { value: b * k, slip: 'st_other_question', why: `That is the other part. The question asks for the ${a} in the ratio.` },
        { value: rat(a * N, b), slip: 'geo_part_to_part_for_whole', why: `${a} to ${b} compares the parts. The whole has $${a} + ${b} = ${a + b}$ shares.` },
        { value: k, slip: 'st_stopped_early', why: `That is one share. The question asks for ${a} of them.` },
        { value: rat(N, 2), slip: 'st_equal_parts', why: `The two parts are not equal: the ratio is ${a} to ${b}.` },
        { value: N - b, slip: 'st_added_not_multiplied', why: `That takes ${b} away from ${N}. The ${b} in the ratio is ${b} shares, not an amount.` },
      ],
      solution: [`Shares: $${a} + ${b} = ${a + b}$.`, `One share: $${N} \\div ${a + b} = ${k}$.`, `${a} shares: ${a * k}.`],
    }
  },
})

const SQUARE: readonly ((L: number, W: number) => string)[] = [
  (L, W) => `A rectangular floor is ${L} feet long and ${W} feet wide. Carpet is sold by the square yard. How many square yards of carpet cover the floor? (1 yard = 3 feet)`,
  (L, W) => `A rectangular lawn measures ${L} feet by ${W} feet. Sod is sold by the square yard. How many square yards of sod cover the lawn? (1 yard = 3 feet)`,
  (L, W) => `A stage is a rectangle ${L} feet by ${W} feet. A cover for it is priced by the square yard. What is the area of the stage, in square yards? (1 yard = 3 feet)`,
]

const area = mathTemplate({
  id: 'st.ra-area',
  version: 1,
  title: 'Square units',
  level: 2,
  whole: true,
  space: { l: range(3, 15), w: range(3, 15), c: range(0, 2) },
  first: { l: 9, w: 4, c: 0 },
  build: ({ l, w, c }) => {
    if (l <= w) return null
    const [L, W] = [3 * l, 3 * w]
    return {
      question: SQUARE[c]!(L, W),
      answer: l * w,
      pool: [
        { value: rat(L * W, 3), slip: 'st_unit_power', why: 'A square yard is 3 feet by 3 feet, which is 9 square feet.' },
        { value: L * W, slip: 'st_unit_missed', why: 'That is the area in square feet.' },
        { value: rat(2 * (L + W), 3), slip: 'geo_perimeter_for_area', why: 'That is the distance around, in yards. Covering needs the area.' },
        { value: rat(L * W, 27), slip: 'st_unit_power', why: 'Two sides change units, so divide by 3 twice, not three times.' },
        { value: l + w, slip: 'st_wrong_operation', why: `That adds the two sides, ${l} yards and ${w} yards. An area multiplies them.` },
        { value: L * W * 9, slip: 'st_wrong_operation', why: 'A square yard is larger than a square foot, so it takes fewer of them. Divide by 9.' },
      ],
      solution: [`In yards the sides are ${l} and ${w}.`, `$${l} \\cdot ${w} = ${l * w}$ square yards.`],
    }
  },
})

const density = drawnAs({
  id: 'st.ra-density',
  version: 1,
  title: 'Mass from density',
  level: 2,
  show: showDecimal(2, 1),
  space: {
    a: range(2, 10),
    b: range(2, 8),
    c: range(2, 6),
    d: [rat(1, 2), rat(3, 5), rat(4, 5), rat(5, 2), rat(27, 10), rat(3, 2), rat(5, 4), rat(4), rat(8)],
    m: ['metal', 'wood', 'glass', 'clay', 'plastic'],
  },
  first: { a: 8, b: 5, c: 3, d: rat(27, 10), m: 'metal' },
  build: ({ a, b, c, d, m }) => {
    const size = d.n / d.d
    if (!(a > b && b > c) || (m === 'wood') !== size < 1 || (m === 'plastic') !== (size > 1 && size < 2) || (size >= 4 && m !== 'metal')) return null
    const V = a * b * c
    const mass = ratMul(rat(V), d)
    const grams = sayDec(d)
    return {
      question: `A solid block of ${m} is ${a} centimeters long, ${b} centimeters wide and ${c} centimeters tall. The density of the ${m} is ${grams} grams per cubic centimeter. What is the mass of the block, in grams?`,
      answer: mass,
      pool: [
        { value: ratDiv(rat(V), d), slip: 'st_wrong_operation', why: `Each cubic centimeter has a mass of ${grams} grams, so multiply by the number of them.` },
        { value: ratMul(rat(a * b), d), slip: 'st_part_left_out', why: `The volume uses all three sides: $${a} \\cdot ${b} \\cdot ${c} = ${V}$.` },
        { value: V, slip: 'st_stopped_early', why: 'That is the volume. Multiply by the density.' },
        { value: ratMul(rat(a ** 3), d), slip: 'st_equal_parts', why: `That is the mass of a cube with sides of ${a} centimeters. The three sides of this block are different.` },
        { value: ratMul(rat(2 * (a * b + b * c + a * c)), d), slip: 'st_shape_parts', why: 'That multiplies the area of the six faces by the density. Mass needs the volume.' },
      ],
      solution: [`Volume: $${a} \\cdot ${b} \\cdot ${c} = ${V}$ cubic centimeters.`, `Mass: $${V} \\cdot ${dec(d)} = ${dec(mass)}$ grams.`],
    }
  },
  // 168.75 has six characters, one too many for the answer box.
}, (built) => (isWhole(built.answer as Num) || typedDecimal(toRat(built.answer as Num)) ? built : null))

const map = mathTemplate({
  id: 'st.ra-map',
  version: 1,
  title: 'A map, an area and a density',
  level: 3,
  whole: true,
  space: { a: range(2, 8), b: range(2, 7), k: range(2, 10), D: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40] },
  first: { a: 8, b: 7, k: 7, D: 2 },
  build: ({ a, b, k, D }) => {
    if (a <= b) return null
    const real = a * b * k * k
    return {
      question: `On a map, 1 inch stands for ${k} miles. A rectangular county measures ${a} inches by ${b} inches on the map. The county has ${D} people per square mile. How many people live in the county?`,
      answer: real * D,
      pool: [
        { value: a * b * k * D, slip: 'st_unit_power', why: `Both sides are scaled by ${k}, so 1 square inch stands for ${k * k} square miles, not ${k}.` },
        { value: real, slip: 'st_stopped_early', why: `That is the area in square miles. Multiply by ${D} people for each one.` },
        { value: real * k * D, slip: 'st_unit_power', why: `Two sides change units, so use ${k} twice, not three times.` },
        { value: a * b * D, slip: 'st_unit_missed', why: 'That uses square inches on the map. Change to square miles first.' },
        { value: a * a * k * k * D, slip: 'st_equal_parts', why: `That uses ${a} inches for both sides. The other side is ${b} inches.` },
      ],
      solution: [
        `Real sides: ${a * k} miles and ${b * k} miles.`,
        `Area: $${a * k} \\cdot ${b * k} = ${real}$ square miles.`,
        `$${real} \\cdot ${D} = ${real * D}$ people.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'psda.ratios-rates', templates: [rate, part, units, area, density, map].map(finish) })
