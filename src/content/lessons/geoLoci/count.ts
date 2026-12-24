/**
 * glo.count: how many points fit two rules at once.
 *
 * The words always hold: the distance p of P from line ℓ and the two distances d (from ℓ) and r (from P); or the distance
 * between A and B and the two distances from them. Every count is a choice in words that names what is counted.
 */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { UNITS, type Unit } from './scene'

type Count = 'none' | 'one' | 'two' | 'three' | 'four'
const COUNTS: readonly Count[] = ['none', 'one', 'two', 'three', 'four']
const WORD = ['No points', 'One point', 'Two points', 'Three points', 'Four points']

/** How often a circle of radius r meets a line at this distance from its center. */
const meets = (distance: number, r: number): 0 | 1 | 2 => (distance < r ? 2 : distance === r ? 1 : 0)
const choices = (most: number, where: string): PartChoice[] => COUNTS.slice(0, most + 1).map((id, i) => ({ id, text: `${WORD[i]} ${where}` }))

export interface CountLook {
  /** Which story, or null for the plain rule. */
  story: number | null
}

/** "less than", "equal to", "greater than", in the worked line. */
function comparison(distance: number, r: number, unit: string, line: string): string {
  if (distance < r) return `$${distance} < ${r}$, so the ${line} line goes through the circle: in at one point and out at another.`
  if (distance === r) return `That is exactly the radius, $${r}$ ${unit}, so the ${line} line only touches the circle.`
  return `$${distance} > ${r}$, so the ${line} line misses the circle.`
}

function linePart(id: 'a' | 'b', line: 'nearer' | 'farther', distance: number, work: string, r: number, d: number, unit: Unit, P: string): Part {
  const n = meets(distance, r)
  const slips: PartTrap[] =
    n === 2
      ? [
          { id: 'glo_crossing_as_one', answer: 'one', witness: `One point would mean that the distance from ${P} to this line is exactly the radius. Compare the two numbers again.` },
          { id: 'glo_miss_misread', answer: 'none', witness: `No points would mean that this line is farther from ${P} than the radius. Compare the two numbers again.` },
        ]
      : n === 1
        ? [
            { id: 'glo_tangent_as_two', answer: 'two', witness: `Two points would mean that this line is nearer to ${P} than the radius. Compare the two numbers again.` },
            { id: 'glo_miss_misread', answer: 'none', witness: `No points would mean that this line is farther from ${P} than the radius. Compare the two numbers again.` },
          ]
        : [
            { id: 'glo_always_cross', answer: 'two', witness: `Two points would mean that this line is nearer to ${P} than the radius. Work out its distance from ${P} again.` },
            { id: 'glo_miss_misread', answer: 'one', witness: `One point would mean that the distance from ${P} to this line is exactly the radius. Compare the two numbers again.` },
          ]
  return makePart(
    {
      id,
      label: `On the ${line} line`,
      ask: id === 'a' ? `The points $${d}$ ${unit} from $ℓ$ make two lines, and the points $${r}$ ${unit} from $${P}$ make a circle. Start with the line that is nearer to $${P}$. At how many points does it meet the circle?` : `Now take the line that is farther from $${P}$. At how many points does it meet the circle?`,
      kind: 'choice',
      answer: COUNTS[n]!,
      choices: choices(2, `on the ${line} line`),
      nudge: line === 'nearer' ? `This line lies between ℓ and ${P}. How far is it from ${P}? Compare that with the radius of the circle.` : `This line lies on the other side of ℓ. How far is it from ${P}? Compare that with the radius of the circle.`,
      ruleCard: 'glo-two-rules',
      reveal: [`This line is $${work} = ${distance}$ ${unit} from $${P}$.`, comparison(distance, r, unit, line)],
      wrongNote: `Work out how far this line is from ${P}, and compare that with the radius.`,
    },
    slips,
  )
}

const LINE_STORIES = [
  (p: number, d: number, r: number, u: string, P: string) => `A straight fence $ℓ$ runs across a flat field. A water tap $${P}$ is $${p}$ ${u} from the fence. A tree has to stand exactly $${d}$ ${u} from the fence and exactly $${r}$ ${u} from the tap.`,
  (p: number, d: number, r: number, u: string, P: string) => `A straight road $ℓ$ crosses a flat plain, and a tower $${P}$ stands $${p}$ ${u} from it. An old map says that a chest is buried exactly $${d}$ ${u} from the road and exactly $${r}$ ${u} from the tower.`,
]

export function lineCircleDraft(p: number, d: number, r: number, unit: Unit, P: string, { story }: CountLook = { story: null }): PartsDraft {
  const near = meets(p - d, r)
  const far = meets(p + d, r)
  const total = near + far
  // A touch counted twice; only the nearer line; a crossing counted once; everything crosses.
  const twice = (n: number) => (n > 0 ? 2 : 0)
  const once = (n: number) => (n > 0 ? 1 : 0)
  const slips: PartTrap[] = [
    { id: 'glo_tangent_as_two', answer: COUNTS[twice(near) + twice(far)]!, witness: 'That is the count if every line that reaches the circle goes through it. One of them only touches it.' },
    ...(far > 0 ? [{ id: 'glo_one_line' as const, answer: COUNTS[near]!, witness: 'That is how many points there are on the nearer line alone. The points on the farther line fit as well.' }] : []),
    { id: 'glo_crossing_as_one', answer: COUNTS[once(near) + once(far)]!, witness: 'You counted one point for a line that goes through the circle. Such a line goes in and comes out again.' },
    { id: 'glo_always_cross', answer: 'four', witness: 'That is the count if both lines go through the circle. Go back to what you found for each line.' },
  ]
  return {
    title: 'Points that fit two rules',
    prompt:
      story === null
        ? `In a plane, point $${P}$ is $${p}$ ${unit} from line $ℓ$. You are looking for the points of the plane that are $${d}$ ${unit} from $ℓ$ and also $${r}$ ${unit} from $${P}$.`
        : LINE_STORIES[story % LINE_STORIES.length]!(p, d, r, unit, P),
    parts: [
      linePart('a', 'nearer', p - d, `${p} - ${d}`, r, d, unit, P),
      linePart('b', 'farther', p + d, `${p} + ${d}`, r, d, unit, P),
      makePart(
        {
          id: 'c',
          label: 'Points in all',
          ask: story === null ? 'How many points fit both rules?' : story % 2 === 0 ? 'At how many places can the tree stand?' : 'At how many places could the chest be?',
          kind: 'choice',
          answer: COUNTS[total]!,
          choices: choices(4, 'in all'),
          nudge: 'Put the two lines together. A point on either of them counts.',
          ruleCard: 'glo-two-rules',
          reveal: [`The nearer line has $${near}$ and the farther line has $${far}$: $${near} + ${far} = ${total}$.`],
          wrongNote: 'Add what you found on the nearer line and on the farther line.',
        },
        slips,
      ),
    ],
    params: { p, d, r, unit, total, variant: 'a line and a circle' },
  }
}

/** Each is a wish or a claim, never a measurement: the answer may be that there is no such place. */
const PAIR_STORIES = [
  (c: number, a: number, b: number, u: string, A: string, B: string) => `Two lighthouses $${A}$ and $${B}$ are $${c}$ ${u} apart. An old logbook says that a ship sank exactly $${a}$ ${u} from $${A}$ and exactly $${b}$ ${u} from $${B}$.`,
  (c: number, a: number, b: number, u: string, A: string, B: string) => `On a flat field, posts $${A}$ and $${B}$ are $${c}$ ${u} apart. A flag has to stand exactly $${a}$ ${u} from $${A}$ and exactly $${b}$ ${u} from $${B}$.`,
]

export function twoCirclesDraft(c: number, a: number, b: number, unit: Unit | 'km', [A, B]: readonly [string, string], { story }: CountLook = { story: null }): PartsDraft {
  const [long, short] = [Math.max(a, b), Math.min(a, b)]
  const [sum, gap] = [a + b, long - short]
  const n = c > sum || c < gap ? 0 : c === sum || c === gap ? 1 : 2
  const inside = c <= gap
  const slips: PartTrap[] =
    n === 2
      ? [
          { id: 'glo_crossing_as_one', answer: 'one', witness: 'One point would mean that the circles only touch. Compare the distance between the centers with the sum of the radii again, and with their difference.' },
          { id: 'glo_circles_misread', answer: 'none', witness: 'No points would mean that the circles are too far apart, or that one of them lies inside the other. Check both.' },
        ]
      : inside
        ? [
            { id: 'glo_inside_missed', answer: 'two', witness: `The circles are near enough to each other, that is true. But the larger one may also reach past the smaller one. Compare ${c} ${unit} with the difference of the radii too.` },
            { id: 'glo_circles_misread', answer: n === 1 ? 'none' : 'one', witness: n === 1 ? 'The smaller circle does lie inside the larger one. But check whether there is any room left between the two.' : 'One point would mean that the circles just touch. Compare the distance between the centers with the difference of the radii again.' },
          ]
        : [
            { id: n === 1 ? 'glo_tangent_as_two' : 'glo_always_cross', answer: 'two', witness: 'Two points would mean that the circles cross. Compare the distance between the centers with the sum of the radii again.' },
            { id: 'glo_circles_misread', answer: n === 1 ? 'none' : 'one', witness: n === 1 ? 'No points would mean that the circles cannot reach each other. Add the two radii again.' : 'One point would mean that the circles just touch. Add the two radii again.' },
          ]
  const sums = `$${a} + ${b} = ${sum}$`
  const gaps = `$${long} - ${short} = ${gap}$`
  const reveal = {
    2: [`The radii are $${a}$ ${unit} and $${b}$ ${unit}: ${sums} and ${gaps}.`, `$${gap} < ${c} < ${sum}$, so the circles cross. Crossing circles share a point on each side of $${A}${B}$.`],
    1: inside ? [`The difference of the radii is ${gaps}, and that is exactly the distance between the centers.`, 'So the smaller circle lies inside the larger one and touches it once.'] : [`The sum of the radii is ${sums}, and that is exactly the distance between the centers.`, `So the circles just reach each other. They touch once, on segment $${A}${B}$.`],
    0: inside ? [`The difference of the radii is ${gaps}, and $${c} < ${gap}$.`, 'So the smaller circle lies inside the larger one, with room to spare. They never meet.'] : [`The sum of the radii is ${sums}, and $${c} > ${sum}$.`, 'So the circles are too far apart to reach each other.'],
  }[n as 0 | 1 | 2]
  return {
    title: 'Points that fit two rules',
    prompt: story === null ? `Points $${A}$ and $${B}$ are $${c}$ ${unit} apart in a plane. You are looking for the points of the plane that are $${a}$ ${unit} from $${A}$ and also $${b}$ ${unit} from $${B}$.` : PAIR_STORIES[story % PAIR_STORIES.length]!(c, a, b, unit, A, B),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Points that fit',
          ask: story === null ? 'How many points fit both rules?' : story % 2 === 0 ? 'At how many places could the wreck be?' : 'At how many places can the flag stand?',
          kind: 'choice',
          answer: COUNTS[n]!,
          choices: choices(2, 'in all'),
          nudge: `Sketch a circle around ${A} and a circle around ${B}. How does the distance between the centers compare with the two radii together, and with their difference?`,
          ruleCard: 'glo-circles',
          reveal,
          wrongNote: 'Compare the distance between the centers with the sum of the radii, and with their difference.',
        },
        slips,
      ),
    ],
    params: { c, a, b, unit, inside, total: n, variant: 'two circles' },
  }
}

// --- the draw ----------------------------------------------------------------------------------------------------

type Numbers = readonly [number, number, number]
const upTo = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** Distance of P, distance from the line, radius: every clean set, by its number of points. */
const LINES: Record<number, Numbers[]> = { 0: [], 1: [], 2: [], 3: [], 4: [] }
for (const p of upTo(3, 15)) {
  for (const d of upTo(2, p - 1)) {
    for (const r of upTo(2, 18)) {
      // A circle that is far too small says nothing, so a miss is always a near one.
      if (r >= p - d - 4) LINES[meets(p - d, r) + meets(p + d, r)]!.push([p, d, r])
    }
  }
}
type Case = 'cross' | 'touch outside' | 'apart' | 'touch inside' | 'inside'
const CIRCLES: Record<Case, Numbers[]> = { cross: [], 'touch outside': [], apart: [], 'touch inside': [], inside: [] }
for (const c of upTo(4, 20)) {
  for (const a of upTo(2, 20)) {
    for (const b of upTo(2, 20)) {
      const [sum, gap] = [a + b, Math.abs(a - b)]
      // Misses are near ones, so that the numbers have to be compared.
      if (a === b || c > sum + 4 || c < gap - 4) continue
      CIRCLES[c > sum ? 'apart' : c === sum ? 'touch outside' : c > gap ? 'cross' : c === gap ? 'touch inside' : 'inside'].push([c, a, b])
    }
  }
}

const PLANS = { 'line 4': 12, 'line 3': 12, 'line 2': 7, 'line 1': 13, 'line 0': 11, cross: 19, 'touch outside': 9, apart: 8, 'touch inside': 5, inside: 4 }

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, PLANS)
  const story = rng.chance(0.3) ? rng.int(0, 1) : null
  if (plan.startsWith('line')) {
    const [p, d, r] = rng.pick(LINES[Number(plan.slice(5))]!)
    return lineCircleDraft(p, d, r, story === null ? rng.pick(UNITS) : rng.pick(['m', 'ft']), rng.pick(['P', 'Q', 'T']), { story })
  }
  const [c, a, b] = rng.pick(CIRCLES[plan as Case])
  const names = rng.pick([['A', 'B'], ['C', 'D'], ['J', 'K'], ['P', 'Q'], ['R', 'S']] as const)
  return twoCirclesDraft(c, a, b, story === null ? rng.pick(UNITS) : story === 0 ? 'km' : rng.pick(['m', 'ft']), names, { story })
}

export const COUNT: PartsTemplate = {
  id: 'glo.count',
  title: 'Points that fit two rules',
  description: 'Work out where two sets of points cross, touch or miss each other, and count the points that belong to both.',
  draw,
}
