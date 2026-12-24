/** dv.rate: average velocity over a stretch of time, the velocity formula, the velocity at one instant, and the time of rest. */
import { sampleFunction } from '@/engine/plot'
import { makePart, planOf } from '@/content/parts/build'
import { frac, sum, tex } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { rateCalc } from './calc'
import { derivativeOf, evaluated, fallingText, formulaHint, large, over, paren, type Poly, said, tidy, valueAt } from './write'

/** Something thrown or shot straight up, or something that rolls along a line. */
export interface Scene {
  /** What moves, for a sentence: "the ball". */
  what: string
  /** The story up to its formula. {s} is replaced by the formula. */
  story: string
  unit: 'ft' | 'm'
  /** Where it is when s is zero. */
  atZero: string
  thrown: boolean
  /** Shot or hit hard, so that it may start fast. */
  fast: boolean
  /** The heights that the words fit, when they name one: a shoulder is 4 or 5 feet above the ground. */
  starts: readonly number[]
}

const UP = 'A positive velocity means that it is going up, a negative one that it is coming down.'
const ALONG = 'Positions and velocities are positive to the right and negative to the left.'

const up = (what: string, thing: string, from: string, unit: 'ft' | 'm', ground: string, fast = true, starts: readonly number[] = []): Scene => ({
  what,
  story: `${thing} straight up from ${from}. After $t$ seconds its height in ${unit === 'ft' ? 'feet' : 'meters'} is $s(t) = {s}$.`,
  unit,
  atZero: ground,
  thrown: true,
  fast,
  starts,
})
const along = (what: string, thing: string, mark: string, unit: 'ft' | 'm'): Scene => ({
  what,
  story: `${thing}. After $t$ seconds its position is $s(t) = {s}$, in ${unit === 'ft' ? 'feet' : 'meters'} to the right of ${mark}.`,
  unit,
  atZero: mark,
  thrown: false,
  fast: false,
  starts: [],
})

const GROUND = 'on the ground'
/** From the ground, from the height of a hand, or from a high place. What is thrown by hand is slower than what is shot. */
export const LOW_FT: readonly Scene[] = [
  up('the ball', 'A soccer ball is kicked', 'the ground', 'ft', GROUND, false),
  up('the firework', 'A firework is shot', 'the ground', 'ft', GROUND),
  up('the arrow', 'A toy arrow is shot', 'the ground', 'ft', GROUND, false),
  up('the ball', 'A golf ball is hit', 'the ground', 'ft', GROUND),
]
export const HAND_FT: readonly Scene[] = [
  up('the ball', 'A softball is thrown', 'shoulder height', 'ft', GROUND, false, [4, 5]),
  up('the ball', 'A tennis ball is hit', 'shoulder height', 'ft', GROUND, true, [4, 5]),
  up('the shirt', 'A rolled-up T-shirt is shot', 'a low stage', 'ft', GROUND, false, [3, 4, 5, 6]),
]
export const HIGH_FT: readonly Scene[] = [
  up('the ball', 'A ball is thrown', 'the edge of a flat roof', 'ft', GROUND, false),
  up('the pebble', 'A pebble is thrown', 'the edge of a cliff above a lake', 'ft', 'at the surface of the lake', false),
  up('the ball', 'A rubber ball is shot', 'a balcony', 'ft', GROUND),
  up('the flare', 'A signal flare is shot', 'a high bridge over a river', 'ft', 'at the surface of the river'),
]
export const HAND_M: readonly Scene[] = [
  up('the ball', 'A volleyball is hit', 'waist height', 'm', GROUND, false, [1]),
  up('the ball', 'A volleyball is hit', 'just above a player’s head', 'm', GROUND, false, [2]),
  up('the ball', 'A ball is thrown', 'the top of a low wall', 'm', GROUND, false, [1, 2]),
]
export const HIGH_M: readonly Scene[] = [
  up('the pebble', 'A pebble is shot', 'a tree house', 'm', GROUND),
  up('the ball', 'A tennis ball is hit', 'a flat roof', 'm', GROUND),
]
export const CARTS: readonly Scene[] = [
  along('the cart', 'A cart rolls along a straight track', 'a mark on the track', 'm'),
  along('the toy car', 'A toy car drives back and forth along a hallway', 'a line of tape on the floor', 'ft'),
  along('the robot', 'A small robot moves along a straight wall', 'a door', 'ft'),
  along('the bead', 'A bead slides along a straight wire', 'a knot in the wire', 'm'),
]

const num = (v: number): string => String(tidy(v))

/** The graph of position against time, once everything is found. */
function graph(p: Poly, a: number, b: number, rest: number, end: number, scene: Scene): PartsFigure {
  const s = (t: number): number => valueAt(p, t)
  const x: [number, number] = [0, end]
  const heights = Array.from({ length: 41 }, (_, i) => s((i * end) / 40))
  const [lo, hi] = [Math.min(0, ...heights), Math.max(0, ...heights)]
  const room = Math.max(1, 0.12 * (hi - lo))
  const y: [number, number] = [lo < 0 ? Math.floor(lo - room) : 0, Math.ceil(hi + room)]
  return {
    kind: 'plot',
    spec: {
      x,
      y,
      square: false,
      axes: { x: 't', y: 's' },
      items: [
        { kind: 'curve', pieces: sampleFunction(s, { x, y }, { steps: 64 }) },
        { kind: 'segment', from: [a, s(a)], to: [b, s(b)], dashed: true, color: 'gray' },
        { kind: 'line', through: [a, s(a)], slope: 2 * p[0]! * a + p[1]!, color: 'coral' },
        { kind: 'point', at: [b, s(b)], color: 'gray' },
        { kind: 'point', at: [a, s(a)], color: 'coral' },
        { kind: 'point', at: [rest, s(rest)], color: 'gold' },
      ],
      ariaLabel: `Position against time for ${scene.what}. A dashed line joins the two points of the average velocity, a coral line touches the curve at the first of them, and a gold dot marks the moment of rest.`,
    },
  }
}

/** s(t) = p, with the average from a to b and the velocity at a. */
export function rateDraft(scene: Scene, p: Poly, a: number, b: number): PartsDraft {
  const s = (t: number): number => valueAt(p, t)
  const v = derivativeOf(p).map(tidy)
  const [g, v0, s0] = p as [number, number, number]
  const change = tidy(s(b) - s(a))
  const time = b - a
  // In tenths, so that a fraction can be reduced.
  const divided = (n: number, d: number): string => {
    const [top, bottom] = frac(Math.round(n * 10), 10 * d).split('/').map(Number) as [number, number?]
    const plain = top / (bottom ?? 1)
    return Math.abs(plain * 10 - Math.round(plain * 10)) < 1e-9 ? num(plain) : frac(Math.round(n * 10), 10 * d)
  }
  const average = divided(change, time)
  const now = tidy(v[0]! * a + v[1]!)
  const rest = tidy(-v[1]! / v[0]!)
  const restText = frac(Math.round(rest * 2), 2)
  const root = Math.sqrt(v0 * v0 - 4 * g * s0)
  // The later zero first. What rolls along a line can pass its mark twice.
  const zeros = [-1, 1].map((k) => (-v0 + k * root) / (2 * g)).sort((x, y) => y - x)
  const zero = zeros[0]!
  const wholeZeros = zeros.filter((t) => Number.isFinite(t) && Math.abs(t - Math.round(t)) < 1e-9 && t > 0.5)
  const perSecond = `${scene.unit}/s`
  const vText = fallingText(v)
  const quotient = tex(sum([[v[0]!, 't'], [g, 'h'], [v0, '']]))
  const end = scene.thrown ? Math.max(b, Math.ceil(zero * 2) / 2) : Math.max(b, Math.ceil(2 * rest)) + 1
  return {
    title: 'Average velocity and velocity at an instant',
    prompt: scene.story.replace('{s}', tex(fallingText(p))),
    givens: [scene.thrown ? UP : ALONG],
    parts: [
      makePart(
        {
          kind: 'exact',
          id: 'a',
          label: 'Average velocity',
          ask: `Find the average velocity from $t = ${a}$ to $t = ${b}$.`,
          answer: average,
          unit: perSecond,
          hint: 'Type a whole number, a decimal or a fraction like 43/2. Keep the sign.',
          nudge: 'How far did the position change, and how long did that take?',
          ruleCard: 'dv-average',
          reveal: [`$s(${a}) = ${evaluated(p, a, true)}$`, `$s(${b}) = ${evaluated(p, b, true)}$`, `$${over(`${num(s(b))} - ${paren(num(s(a)))}`, `${b} - ${a}`)} = ${over(num(change), String(time))} = ${average.includes('/') ? tex(average) : average}$`],
          wrongNote: 'Work out the two positions first, with parentheses around each time. Then divide the change by the time between them.',
        },
        [
          { id: 'rate_no_division', answer: num(change), witness: `That is how far the position changed in ${time} seconds. A velocity is the change for one second.` },
          { id: 'rate_sign_flipped', answer: divided(-change, time), witness: `The size is right, but the sign is turned around. Take the later position minus the earlier one, because the time on the bottom is later minus earlier too.` },
          { id: 'dv_positions_averaged', answer: divided(s(a) + s(b), 2), witness: `That is halfway between the two positions $s(${a})$ and $s(${b})$. It is a place, not a velocity.` },
          a > 0 && { id: 'rate_divided_by_b', answer: divided(change, b), witness: `You divided by $${b}$. The clock shows ${b} seconds at the end, but this stretch of time started at $t = ${a}$.` },
        ],
      ),
      makePart(
        {
          kind: 'expression',
          id: 'b',
          label: 'Velocity formula',
          ask: 'Find $v(t)$, the velocity at any time $t$.',
          answer: vText,
          vars: ['t'],
          hint: formulaHint('t'),
          nudge: 'Velocity at an instant is the derivative of position. Take the average velocity from $t$ to $t + h$ and let $h$ go to zero.',
          ruleCard: 'dv-instant',
          reveal: [`$${over('s(t + h) - s(t)', 'h')} = ${quotient}$`, `Let $h$ go to $0$: $v(t) = ${tex(vText)}$`],
          wrongNote: 'Work out $s(t + h) - s(t)$, divide it by $h$, and let $h$ go to $0$. Then check: is each power of $t$ one lower than in the position, and does every sign fit?',
        },
        [
          // Together they can leave nothing, or v₀ with its sign turned: then the value does not show a constant that was kept.
          s0 !== 0 && ![0, -v0].includes(tidy(v0 + s0)) && { id: 'dv_constant_kept', answer: fallingText([v[0]!, tidy(v[1]! + s0)]), witness: `The $${num(s0)}$ of the position is still in your velocity. It says where the motion starts, not how fast it goes, and it is subtracted from itself in $s(t + h) - s(t)$.` },
          { id: 'dv_power_not_lowered', answer: fallingText([v[0]!, 0, v0]), witness: 'You multiplied by the power and left the square on the $t$. Every term of the quotient has given up one factor, so the power goes down by one.' },
          { id: 'dv_power_not_in_front', answer: fallingText([g, v0]), witness: 'The power of $t$ went down by one, but it did not come to the front as a factor.' },
          { id: 'dv_linear_term', answer: fallingText([tidy(v[0]! + v0), 0]), witness: `The term $${tex(fallingText([v0, 0]))}$ kept its $t$. It is a change of the same size every second, so it leaves only its number.` },
          { id: 'dv_linear_term', answer: fallingText([v[0]!, 0]), witness: `The term $${tex(fallingText([v0, 0]))}$ left nothing behind. It is a change of the same size every second, so it has a part in the velocity.` },
        ],
      ),
      makePart(
        {
          kind: 'exact',
          id: 'c',
          label: 'Velocity at one instant',
          ask: `What is the velocity at the instant $t = ${a}$?`,
          answer: num(now),
          unit: perSecond,
          hint: 'Type a whole number, a decimal or a fraction like 43/2. Keep the sign.',
          nudge: 'One instant means one value of $t$. Which formula gives velocities?',
          ruleCard: 'dv-instant',
          reveal: [`$v(${a}) = ${evaluated(v, a, true)}$`],
          wrongNote: 'Put the time into the velocity formula you just found, and watch the signs.',
        },
        [
          { id: 'dv_average_for_instant', answer: average, given: true, witness: `That is the average velocity from $t = ${a}$ to $t = ${b}$ again. The question is about the single moment $t = ${a}$.` },
          { id: 'dv_value_for_slope', answer: num(s(a)), given: true, witness: `That is $s(${a})$, where ${scene.what} is at that moment. The question is how fast it is moving.` },
        ],
      ),
      {
        ...makePart(
          {
            kind: 'exact',
            id: 'd',
            label: scene.thrown ? 'Time of the highest point' : 'Time of rest',
            ask: scene.thrown ? `After how many seconds does ${scene.what} reach its highest point?` : `After how many seconds does ${scene.what} stop for an instant and turn around?`,
            answer: restText,
            unit: 's',
            hint: 'Type a whole number, a decimal or a fraction like 43/2.',
            nudge: scene.thrown ? 'It rises, stops for one instant, and falls. What is the velocity at that instant?' : 'It moves one way, stops for one instant, and comes back. What is the velocity at that instant?',
            ruleCard: 'dv-instant',
            reveal: [`At that instant the velocity is $0$: $${tex(vText)} = 0$`, `$t = ${over(num(Math.abs(v0)), num(Math.abs(v[0]!)))}${over(num(Math.abs(v0)), num(Math.abs(v[0]!))) === large(restText) ? '' : ` = ${large(restText)}`}$`],
            wrongNote: 'Set the velocity formula equal to zero and solve for $t$.',
          },
          [
            ...wholeZeros.map((t) => ({ id: 'dv_zero_position' as const, answer: num(Math.round(t)), witness: scene.thrown ? `At that time ${scene.what} is ${scene.atZero}: you solved $s(t) = 0$. It is still moving when it gets there.` : `At that time ${scene.what} is at ${scene.atZero}: you solved $s(t) = 0$. It passes that place without stopping.` })),
            { id: 'dv_height_for_time', answer: num(s(rest)), witness: `That is where ${scene.what} is at that moment, in ${scene.unit === 'ft' ? 'feet' : 'meters'}. The question asks for the time.` },
          ],
        ),
        figureAfter: graph(p, a, b, rest, end, scene),
      },
    ],
    calc: rateCalc(fallingText(p), a, b),
    params: { variant: scene.thrown ? (scene.unit === 'ft' ? 'thrown, feet' : 'thrown, meters') : 'cart', s: fallingText(p), a, b, start: said(num(s0)) },
  }
}

/**
 * The pairs of times that fit this motion. Never from t = 0: the velocity there is the number that stands in the formula.
 * The size of the average is not the velocity at a, or turning its sign around would answer the next question.
 */
const timesFor = (p: Poly, last: number, tellsNoRest: (n: number) => boolean): Array<[number, number]> => {
  const v = (t: number): number => tidy(2 * p[0]! * t + p[1]!)
  return [1, 2, 3, 4].flatMap((a) =>
    [2, 3, 4, 5].flatMap((time): Array<[number, number]> => {
      const b = a + time
      const change = tidy(valueAt(p, b) - valueAt(p, a))
      const fits = b <= last && change !== 0 && v(a) !== 0 && Math.abs(change) !== Math.abs(v(a)) && Math.abs(tidy(change / time)) !== Math.abs(v(a)) && [a, b, time].every(tellsNoRest)
      return fits ? [[a, b]] : []
    }),
  )
}

/**
 * How long it rises, in halves of a second: 16 ft/s or 4.9 m/s at the start for each. It comes from the seed, or the times
 * that pass the gate most easily would come up far too often. Ten halves never pass: the catalog prints a 5.
 */
const RISES = {
  feet: { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 11: 1 },
  // What rises for only 1.5 seconds is back before there is a second pair of times to ask about.
  meters: { 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 },
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { feet: 48, meters: 20, cart: 32 })
  let p: Poly
  let scene: Scene
  let last: number
  if (plan === 'cart') {
    scene = rng.pick(CARTS)
    p = [1, -rng.int(3, 16), rng.int(-9, 24)]
    last = 12
  } else {
    const from = rng.pick(plan === 'feet' ? (['low', 'hand', 'high', 'high'] as const) : (['hand', 'high'] as const))
    const feet = plan === 'feet'
    const half = Number(feet ? planOf(seed + 104729, RISES.feet) : planOf(seed + 104729, RISES.meters))
    const scenes = (from === 'low' ? LOW_FT : from === 'hand' ? (feet ? HAND_FT : HAND_M) : feet ? HIGH_FT : HIGH_M).filter((s) => s.fast || half <= 6)
    if (scenes.length === 0) return null
    scene = rng.pick(scenes)
    const s0 = from === 'low' ? 0 : from === 'hand' ? rng.pick(scene.starts) : feet ? 16 * rng.int(1, 12) : rng.int(4, 12)
    p = feet ? [-16, 16 * half, s0] : [-4.9, tidy(4.9 * half), s0]
    last = Math.floor((p[1]! + Math.sqrt(p[1]! ** 2 - 4 * p[0]! * s0)) / (-2 * p[0]!) + 1e-9)
  }
  const rest = -p[1]! / (2 * p[0]!)
  const fitting = timesFor(p, last, (n) => n !== rest)
  if (fitting.length === 0) return null
  // First the average, then a pair of times that gives it: some averages come from far more pairs than others.
  const sums = [...new Set(fitting.map(([a, b]) => a + b))]
  // An average of 16 ft/s or 4.9 m/s fits nearly every speed at the start, so the others go into the hat three times.
  const smallest = (total: number): boolean => scene.thrown && Math.abs(tidy(p[0]! * total + p[1]!)) === Math.abs(p[0]!)
  if (sums.every(smallest) && rng.chance(0.8)) return null
  const both = rng.pick(sums.flatMap((total) => (smallest(total) ? [total] : [total, total, total])))
  const [a, b] = rng.pick(fitting.filter(([x, y]) => x + y === both))
  return rateDraft(scene, p, a, b)
}

export const RATE: PartsTemplate = {
  id: 'dv.rate',
  title: 'Average velocity and velocity at an instant',
  description: 'Average velocity over a stretch of time, the velocity formula, the velocity at one instant, and the moment of rest.',
  draw,
}
