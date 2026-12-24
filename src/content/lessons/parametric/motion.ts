/** pa.motion: a thrown ball, across and up. Feet and seconds, with gravity as 16t². */
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, roundTo } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { motionCalc } from './calc'
import { tracedCurve } from './plane'

export interface Scene {
  id: string
  /** Two sentences around the numbers. */
  tells: (v: number, deg: number, h: number) => string
  speed: readonly [number, number]
  height: readonly [number, number]
}

const at = (v: number, deg: number): string => `at $${v}$ feet per second, at an angle of $${deg}^\\circ$ above the horizontal`

export const SCENES: readonly Scene[] = [
  { id: 'baseball', tells: (v, deg, h) => `You throw a baseball ${at(v, deg)}. It leaves your hand $${h}$ feet above level ground.`, speed: [50, 90], height: [4, 7] },
  { id: 'football', tells: (v, deg, h) => `A quarterback throws a football ${at(v, deg)}. It leaves the hand $${h}$ feet above a level field.`, speed: [50, 90], height: [5, 8] },
  { id: 'softball', tells: (v, deg, h) => `A batter hits a softball ${at(v, deg)}. The bat meets the ball $${h}$ feet above level ground.`, speed: [60, 130], height: [2, 4] },
  { id: 'machine', tells: (v, deg, h) => `A machine shoots a tennis ball into the air ${at(v, deg)}. The ball leaves it $${h}$ feet above level ground.`, speed: [50, 130], height: [2, 6] },
]

const TENTH = { places: 1 } as const
const HUNDREDTH = { places: 2 } as const
const WHOLE = { places: 0 } as const

const radians = (deg: number): number => (deg * Math.PI) / 180

function flight(v: number, deg: number, h: number, seconds: number) {
  const [across, up] = [v * Math.cos(radians(deg)), v * Math.sin(radians(deg))]
  const heightAt = (speed: number, t: number): number => h + speed * t - 16 * t * t
  const landing = (speed: number): number => (speed + Math.sqrt(speed * speed + 64 * h)) / 32
  const down = landing(up)
  return { across, up, heightAt, landing, down, height: heightAt(up, seconds), range: across * down }
}

export function motionDraft(scene: Scene, v: number, deg: number, h: number, seconds: number): PartsDraft {
  const { across, up, heightAt, landing, down, height, range } = flight(v, deg, h, seconds)
  const [cos, sin] = [`${v}\\cos ${deg}^\\circ`, `${v}\\sin ${deg}^\\circ`]
  const when = `$${seconds}$ ${seconds === 1 ? 'second' : 'seconds'}`
  // What a speed or a time rounded before its last use leads to.
  const roughUp = roundTo(up, 1)
  const [roughAcross, roughDown] = [roundTo(across, 1), roundTo(down, 2)]
  return {
    title: 'A thrown ball',
    prompt: scene.tells(v, deg, h),
    givens: ['After $t$ seconds, the distance across is the speed across times $t$. The height is the starting height, plus the upward speed times $t$, minus $16t^2$ for gravity.'],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Speed across',
          ask: 'How fast does the ball move across, along the ground? Round to the nearest tenth.',
          ...rounded(across, TENTH),
          unit: 'ft/s',
          nudge: 'The speed is the slanted side of a right triangle. Which side of it lies next to the angle?',
          ruleCard: 'pa-motion',
          reveal: [`$${cos} \\approx ${fixed(across, 1)}$, so the ball moves across at about ${fixed(across, 1)} feet per second.`],
          wrongNote: 'Check which trig function goes with the side along the ground, and which mode your calculator is in.',
        },
        [
          { id: 'trig_sin_cos_swapped', ...roundedSlip(up, TENTH), witness: 'You used the sine. That gives the speed at which the ball starts to climb.' },
          { id: 'trig_radian_mode', ...roundedSlip(v * Math.cos(deg), TENTH), witness: 'That number comes from a calculator in RADIAN mode. The angle is in degrees.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Height',
          ask: `How high is the ball after ${when}? Round to the nearest tenth of a foot.`,
          ...rounded(height, TENTH),
          early: [heightAt(roughUp, seconds)],
          unit: 'ft',
          nudge: 'Three things make up the height: where the ball starts, how far it climbs, and what gravity takes away.',
          ruleCard: 'pa-motion',
          reveal: [`$y = ${h} + (${sin})t - 16t^2$`, `At $t = ${seconds}$: $${h} + (${sin})(${seconds}) - 16(${seconds})^2 \\approx ${fixed(height, 1)}$.`],
          wrongNote: 'Begin with the starting height, add the upward speed times the time, and take away what gravity takes.',
        },
        [
          { id: 'trig_sin_cos_swapped', ...roundedSlip(heightAt(across, seconds), TENTH), witness: 'You used the cosine for the climb. The cosine belongs to the speed across.' },
          { id: 'pa_height_dropped', ...roundedSlip(height - h, TENTH), witness: 'You started the ball on the ground. It was already above the ground when it set off.' },
          { id: 'pa_gravity_doubled', ...roundedSlip(height - 16 * seconds * seconds, TENTH), witness: 'You took away twice as much for gravity as you should.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Landing time',
          ask: 'After how many seconds does the ball hit the ground? Round to the nearest hundredth.',
          ...rounded(down, HUNDREDTH),
          early: [landing(roughUp)],
          unit: 's',
          nudge: 'What is the height of the ball at the moment it lands? That gives you an equation for t.',
          ruleCard: 'pa-landing',
          // The speed as a number first: with "90 sin 25°" in it twice the formula is wider than a phone.
          reveal: [`$0 = ${h} + (${sin})t - 16t^2$, and $${sin} \\approx ${fixed(up, 3)}$.`, `$t \\approx \\dfrac{${fixed(up, 3)} + \\sqrt{${fixed(up, 3)}^2 + 4(16)(${h})}}{2(16)} \\approx ${fixed(down, 2)}$`],
          wrongNote: 'Set the whole height equal to zero, solve the quadratic equation, and keep the positive answer.',
        },
        [{ id: 'pa_height_dropped', ...roundedSlip(up / 16, HUNDREDTH), witness: 'You left out the starting height. That is when the ball comes back down to the height it left from.' }],
      ),
      makePart(
        {
          id: 'd',
          label: 'Distance',
          ask: 'How far away, along the ground, does the ball land? Use your unrounded time and speed, then round to the nearest foot.',
          ...rounded(range, WHOLE),
          early: [roughAcross * roughDown, across * roughDown, roughAcross * down],
          unit: 'ft',
          nudge: 'You know how fast it moves across and how long it is in the air.',
          ruleCard: 'pa-motion',
          reveal: [`Speed across times time: $(${cos})(${down.toFixed(4)}\\ldots) \\approx ${fixed(range, 0)}$ feet.`],
          wrongNote: 'Multiply the speed across by the time in the air, and keep every digit until the end.',
          figureAfter: tracedCurve((t) => across * t, (t) => heightAt(up, t), [0, down], 'The path of the ball: it climbs, turns over and comes down to the ground. Arrows show the way it flies.', [[0, h], [range, 0]], {
            ...pathWindow(range, h + (up * up) / 64),
            square: false,
            axes: { x: 'Distance across (ft)', y: 'Height (ft)' },
          }),
        },
        [{ id: 'pa_range_speed', ...roundedSlip(v * down, WHOLE), witness: 'You used the full speed the ball set off with. Part of it goes into the climb.' }],
      ),
    ],
    calc: motionCalc(v, deg, h, seconds, across, height, down, range),
    params: { v, deg, h, seconds, variant: scene.id },
  }
}

/** Both axes start at zero, and end at a round number past the path. */
function pathWindow(range: number, top: number): { x: [number, number]; y: [number, number] } {
  const past = (n: number, by: number): number => by * Math.ceil((n * 1.06) / by)
  return { x: [0, past(range, 20)], y: [0, past(top, 10)] }
}

const ANGLES = [25, 30, 35, 40, 50, 55, 60, 65]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { baseball: 25, football: 25, softball: 25, machine: 25 })
  const scene = SCENES.find((s) => s.id === plan)!
  const [v, deg, h] = [10 * rng.int(scene.speed[0] / 10, scene.speed[1] / 10), rng.pick(ANGLES), rng.int(...scene.height)]
  const { down } = flight(v, deg, h, 1)
  // A whole second at which the ball is clearly still in the air.
  const latest = Math.floor(down - 0.2)
  if (latest < 1) return null
  const seconds = rng.int(1, latest)
  const { across, height, range } = flight(v, deg, h, seconds)
  // Two honest calculators must round alike.
  if (edgeDistance(across, 1) < 0.02 || edgeDistance(height, 1) < 0.02 || edgeDistance(down, 2) < 0.02 || edgeDistance(range, 0) < 0.02) return null
  return motionDraft(scene, v, deg, h, seconds)
}

export const MOTION: PartsTemplate = {
  id: 'pa.motion',
  title: 'A thrown ball',
  description: 'Split the speed into across and up, then find the height, the landing time and the distance.',
  draw,
}
