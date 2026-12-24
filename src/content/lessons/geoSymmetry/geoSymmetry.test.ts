/** The symmetry lesson: the kit's standard tests, every case worked by hand, and each type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readNumbers, readPlain, readTuples, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer } from '@/content/parts/types'
import { SYMMETRY } from '.'
import { acrossDraft, crossingDraft, parallelDraft, pointsDraft, threeDraft, type Scene } from './double'
import { fromTurnDraft, namedDraft, regularDraft, vertexDraft, type Named } from './figure'
import { glideDraft } from './glide'

lessonContract(SYMMETRY, {
  repeats: {
    // The limit also holds for the four choices of the other problems (it is 60 % for those by default); typed counts are held to 20 % below.
    'gsy.figure/a': { max: 0.45, reason: 'only eleven regular polygons have a smallest turn of clean whole degrees' },
    // 360° is right for three of the eight named figures, and six regular polygons share the rest.
    'gsy.figure/b': { max: 0.5, reason: 'only six regular polygons have a name she knows and a turn of whole degrees' },
  },
})

describe('gsy.figure, by hand', () => {
  it.each([
    ['rectangle', 'two', '180', { gsy_diagonals_counted: 'four' }, { gsy_half_turn_missed: '360' }],
    ['parallelogram', 'none', '180', { gsy_diagonals_counted: 'two' }, { gsy_half_turn_missed: '360' }],
    ['trapezoid', 'one', '360', { gsy_lines_of_special: 'two' }, { gsy_half_turn_assumed: '180' }],
    ['rhombus', 'two', '180', { gsy_lines_of_special: 'four' }, { gsy_half_turn_missed: '360' }],
    ['kite', 'one', '360', { gsy_lines_of_special: 'two' }, { gsy_half_turn_assumed: '180' }],
    ['isosceles', 'one', '360', { gsy_lines_of_special: 'three' }, { gsy_half_turn_assumed: '180' }],
    ['equilateral', 'three', '120', { gsy_lines_missed: 'one' }, { gsy_half_turn_assumed: '180' }],
    ['square', 'four', '90', { gsy_lines_missed: 'two' }, { gsy_half_turn_assumed: '180' }],
  ] as const)('%s', (figure, a, b, linesSlips, turnSlips) => expectDraft(namedDraft(figure, 'ABCD'), { a, b }, { a: linesSlips, b: turnSlips }))

  it('regular nonagon', () => expectDraft(regularDraft(9, 'A tile'), { a: '9', b: '40' }, { a: { gsy_lines_doubled: '18' }, b: { gsy_half_turn_step: '20', gsy_interior_for_turn: '140' } }))
  it('regular hexagon: only one kind of line', () => expectDraft(regularDraft(6, 'A tile'), { a: '6', b: '60' }, { a: { gsy_lines_missed: '3', gsy_lines_doubled: '12' }, b: { gsy_interior_for_turn: '120' } }))
  it('smallest turn 24°', () => expectDraft(fromTurnDraft(24), { a: '15' }, { a: { gsy_half_turn_step: '15/2', gsy_lines_doubled: '30' } }))
  it('smallest turn 45°: half of the lines can come from two thoughts, and the note names both', () => {
    const p = fromTurnDraft(45)
    expectDraft(p, { a: '8' }, { a: { gsy_lines_halved: '4', gsy_lines_doubled: '16' } })
    expect(p.parts[0]!.traps[0]!.witness).toMatch(/half a turn.*one kind of line/)
  })
  it('an equilateral triangle: one step too few and the other direction end together', () => {
    const p = vertexDraft('ABC', 'A', 2, 'counterclockwise', 0)
    expectDraft(p, { a: 'C' }, { a: { gsy_turned_other_way: 'B' } })
    expect(p.parts[0]!.traps[0]!.witness).toMatch(/direction or the count/)
  })

  it.each([
    ['ABCDE', 'A', 2, 'counterclockwise', 'C', 'D', 'B'],
    ['ABCDEF', 'B', 4, 'counterclockwise', 'F', 'D', 'E'],
    ['ABCDEFGH', 'A', 3, 'counterclockwise', 'D', 'F', 'C'],
    ['ABCD', 'A', 1, 'clockwise', 'D', 'B', undefined],
  ] as const)('%s, %s turned %i steps %s', (names, start, steps, way, image, other, short) =>
    expectDraft(vertexDraft(names, start, steps, way, 0), { a: image }, { a: { gsy_turned_other_way: other, ...(short ? { gsy_start_counted: short } : {}) } }))
})

const scene: Scene = { thing: 'A flag', lines: ['m', 'n'], third: 'p', tilt: 90, choices: ['translation', 'rotation', 'reflection', 'glide'].map((id) => ({ id, text: id })) }

describe('gsy.double, by hand', () => {
  it('P(1, 3) across x = 2, then x = 5', () =>
    expectDraft(pointsDraft('P', [1, 3], { of: 'x', at: 2 }, { of: 'x', at: 5 }), { a: '(3, 3)', b: '(7, 3)' }, { a: { geo_reflect_from_origin: '(-1, 3)', geo_reflect_other_axis: '(1, 1)' }, b: { geo_compose_wrong_order: '(-5, 3)', gsy_double_missed: '(4, 3)', gsy_started_over: '(9, 3)', geo_reflect_from_origin: '(-3, 3)' } }))
  it('P(2, 0) across y = −1, then y = 3', () => {
    const p = pointsDraft('P', [2, 0], { of: 'y', at: -1 }, { of: 'y', at: 3 })
    expectDraft(p, { a: '(2, -2)', b: '(2, 8)' }, { a: { geo_reflect_other_axis: '(-4, 0)' }, b: { geo_compose_wrong_order: '(2, -8)', gsy_double_missed: '(2, 4)' } })
    // Changing the sign of 0 gives P itself, which says nothing.
    expect(p.parts[0]!.traps.map((t) => t.id)).not.toContain('geo_reflect_from_origin')
  })
  it('parallel lines 7 apart', () => expectDraft(parallelDraft(7, 'cm', scene), { a: 'translation', b: '14' }, { a: { gsy_motion_swapped: 'rotation', gsy_flip_left: 'reflection' }, b: { gsy_double_missed: '7' } }))
  it('lines crossing at 35°', () => expectDraft(crossingDraft(35, scene), { a: 'rotation', b: '70' }, { a: { gsy_motion_swapped: 'translation', gsy_flip_left: 'glide' }, b: { gsy_double_missed: '35' } }))
  // A point at 0 goes to 0, then across 5 to 10, then across 5 + 8 = 13 to 16.
  it('three parallel lines, 5 and 8 apart', () => expectDraft(threeDraft(5, 8, 'cm', scene), { a: 'reflection', b: '16' }, { a: { gsy_third_line_left_out: 'translation', gsy_flip_left: 'rotation', gsy_slide_across: 'glide' }, b: { gsy_third_line_left_out: '10', gsy_started_over: '26', gsy_double_missed: '8' } }))
  it('two parallel lines 7 apart and one across both', () => expectDraft(acrossDraft(7, 'ft', scene), { a: 'glide', b: '14' }, { a: { gsy_third_line_left_out: 'translation', gsy_flip_left: 'rotation', gsy_slide_left_out: 'reflection' }, b: { gsy_double_missed: '7' } }))
})

describe('gsy.glide, by hand', () => {
  it('(−3, 2) by (x + 4, y), then the x-axis', () => {
    const p = glideDraft([{ name: 'P', at: [-3, 2] }], { of: 'y', at: 0 }, 4)
    expectDraft(p, { a: '(1, -2)' }, { a: { gsy_glide_one_step: '(1, 2)', geo_reflect_other_axis: '(-1, 2)', geo_translate_reversed: '(-7, -2)' } })
    expectDraft(p, {}, { a: { gsy_glide_one_step: '(-3, -2)' } })
  })
  it('(2, 4) by (x − 5, y), then y = 1', () => {
    const p = glideDraft([{ name: 'P', at: [2, 4] }], { of: 'y', at: 1 }, -5)
    expectDraft(p, { a: '(-3, -2)' }, { a: { gsy_glide_one_step: '(-3, 4)', geo_reflect_from_origin: '(-3, -4)', geo_translate_reversed: '(7, -2)' } })
    expectDraft(p, {}, { a: { gsy_glide_one_step: '(2, -2)' } })
  })
  it('(5, −1) by (x, y + 3), then x = 2', () => {
    const p = glideDraft([{ name: 'P', at: [5, -1] }], { of: 'x', at: 2 }, 3)
    expectDraft(p, { a: '(-1, 2)' }, { a: { gsy_glide_one_step: '(5, 2)', geo_reflect_from_origin: '(-5, 2)', geo_translate_reversed: '(-1, -4)' } })
    expectDraft(p, {}, { a: { gsy_glide_one_step: '(-1, -1)' } })
  })
  it('(4, 5) by (x, y − 6), then the y-axis', () => {
    const p = glideDraft([{ name: 'P', at: [4, 5] }], { of: 'x', at: 0 }, -6)
    expectDraft(p, { a: '(-4, -1)' }, { a: { gsy_glide_one_step: '(4, -1)', geo_reflect_other_axis: '(4, 1)', geo_translate_reversed: '(-4, 11)' } })
    expectDraft(p, {}, { a: { gsy_glide_one_step: '(-4, 5)' } })
  })
})

type Choice = Extract<Part, { kind: 'choice' }>
const drafts = (id: string, seeds: number): { seed: number; answer: PartsAnswer }[] => {
  const t = SYMMETRY.templates.find((x) => x.id === id)!
  return Array.from({ length: seeds }, (_, i) => ({ seed: i + 1, answer: drawLesson(t, SYMMETRY, i + 1).drawn!.answer }))
}

describe('what she sees', () => {
  it('gives over 110 different figure problems in 300 seeds', () => {
    const seen = new Set(drafts('gsy.figure', 300).map(({ answer }) => JSON.stringify([answer.prompt, answer.parts.map((p) => p.ask)])))
    expect(seen.size).toBeGreaterThan(110)
  })
  it('asks for no typed number of lines too often', () => {
    const typed = drafts('gsy.figure', 300).map(({ answer }) => answer.parts[0]!).flatMap((p) => (p.kind === 'exact' ? [p.answer] : []))
    for (const count of new Set(typed)) expect(typed.filter((x) => x === count).length / typed.length, `${count} lines`).toBeLessThan(0.2)
  })
  it('never offers the vertex the turn starts from, and offers the way back as often as the way there', () => {
    for (const { seed, answer } of drafts('gsy.figure', 60)) {
      const start = /does \$([A-Z])\$ land/.exec(answer.parts[0]!.ask ?? '')?.[1]
      if (!start) continue
      const part = answer.parts[0] as Choice
      expect(part.choices.map((c) => c.id), `seed ${seed}`).not.toContain(start)
      expect(part.choices.map((c) => c.id), `seed ${seed}`).toEqual([...part.choices.map((c) => c.id)].sort())
      expect(part.traps.map((t) => t.id), `seed ${seed}`).toContain('gsy_turned_other_way')
    }
  })
  it('offers three vertices or more on every polygon but the triangle, and gives each thought a vertex of its own', () => {
    for (const { seed, answer } of drafts('gsy.figure', 150)) {
      const names = /\$([A-Z]+)\$ is lettered/.exec(answer.prompt)?.[1]
      if (!names || names.length === 3) continue
      const part = answer.parts[0] as Choice
      expect(part.choices.length, `seed ${seed}`).toBeGreaterThanOrEqual(3)
      const steps = Number(/turned \$(\d+)/.exec(answer.prompt)![1]) / (360 / names.length)
      if (steps > 1) expect(part.traps.map((t) => t.id), `seed ${seed}`).toEqual(['gsy_turned_other_way', 'gsy_start_counted'])
    }
  })
  it('gives each way of going wrong with two reflections a point of its own', () => {
    for (const { seed, answer } of drafts('gsy.double', 100)) {
      if (!/^\$[A-Z]\(/.test(answer.prompt)) continue
      const ids = answer.parts[1]!.traps.map((t) => t.id)
      for (const id of ['geo_compose_wrong_order', 'gsy_double_missed', 'gsy_started_over']) expect(ids, `seed ${seed}`).toContain(id)
    }
  })
  it('makes each of the four motions the right one now and then', () => {
    const right = drafts('gsy.double', 150).map(({ answer }) => answer.parts[0]!).flatMap((p) => (p.kind === 'choice' ? [p.answer] : []))
    for (const id of ['translation', 'rotation', 'reflection', 'glide']) expect(right.filter((x) => x === id).length / right.length, id).toBeGreaterThan(0.05)
    for (const id of new Set(right)) expect(right.filter((x) => x === id).length / right.length, id).toBeLessThan(0.5)
  })
  it('writes its notes as plain text: no dollar sign reaches her', () => {
    for (const { answer } of drafts('gsy.double', 100)) for (const t of answer.parts.flatMap((p) => p.traps)) expect(t.witness).not.toContain('$')
  })
  it('says horizontal, vertical and rotational symmetry', () => {
    expect(JSON.stringify([SYMMETRY.cards, SYMMETRY.mistakes])).not.toMatch(/upright|\blevel\b/i)
    for (const id of ['gsy.double', 'gsy.glide']) for (const { answer } of drafts(id, 40)) expect(JSON.stringify(answer)).not.toMatch(/upright|\blevel\b/i)
    expect(namedDraft('kite', 'ABCD').parts[1]!.ask).toMatch(/rotational symmetry/)
  })
  it('takes a second image with its name, and a count with the word lines', () => {
    const second = pointsDraft('J', [1, 3], { of: 'x', at: 2 }, { of: 'x', at: 5 }).parts[1]!
    for (const typed of ['J″(7, 3)', "J''(7,3)", 'J″ = (7, 3)']) expect(gradePart(second, entriesFor(second, typed)).verdict, typed).toBe('correct')
    const count = regularDraft(12, 'A tile').parts[0]!
    for (const typed of ['12 lines', '12']) expect(gradePart(count, entriesFor(count, typed)).verdict, typed).toBe('correct')
    expect(gradePart(count, entriesFor(count, '6 lines')).verdict).toBe('mistake')
  })
  it('takes an angle with its degree sign and a point without parentheses', () => {
    const turn = crossingDraft(35, scene).parts[1]!
    expect(gradePart(turn, entriesFor(turn, '70°')).verdict).toBe('correct')
    const point = glideDraft([{ name: 'P', at: [-3, 2] }], { of: 'y', at: 0 }, 4).parts[0]!
    expect(gradePart(point, entriesFor(point, '1, -2')).verdict).toBe('correct')
  })
})

// --- solved again from the printed words, on real coordinates ----------------------------------------------------------

type XY = [number, number]
const DEG = Math.PI / 180
const near = (p: XY, q: XY): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6

/** Mirror image in the line through q in direction `deg`, by turning the plane so that the line is horizontal. */
function mirror([x, y]: XY, deg: number, [qx, qy]: XY = [0, 0]): XY {
  const [c, s] = [Math.cos(2 * deg * DEG), Math.sin(2 * deg * DEG)]
  return [qx + c * (x - qx) + s * (y - qy), qy + s * (x - qx) - c * (y - qy)]
}
const turned = ([x, y]: XY, deg: number, [qx, qy]: XY = [0, 0]): XY => {
  const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)]
  return [qx + c * (x - qx) - s * (y - qy), qy + s * (x - qx) + c * (y - qy)]
}
const centroid = (v: readonly XY[]): XY => [v.reduce((s, p) => s + p[0], 0) / v.length, v.reduce((s, p) => s + p[1], 0) / v.length]
/** Every symmetry of a figure moves its vertices among themselves, so it keeps their average in place. */
const lands = (v: readonly XY[], move: (p: XY) => XY): boolean => v.every((p) => v.some((q) => near(move(p), q)))

/** Lines of symmetry and smallest turn, found by trying every quarter of a degree. */
function symmetry(v: readonly XY[]): { lines: number; turn: number } {
  const center = centroid(v)
  let lines = 0
  for (let q = 0; q < 720; q++) if (lands(v, (p) => mirror(p, q / 4, center))) lines++
  let turn = 1
  while (!lands(v, (p) => turned(p, turn, center))) turn++
  return { lines, turn }
}
const regular = (n: number): XY[] => Array.from({ length: n }, (_, i) => turned([1, 0], (360 * i) / n))

/** One example of each figure the words can mean, with nothing special about it. */
const EXAMPLE: Record<Named, { words: RegExp; v: XY[] }> = {
  rectangle: { words: /^Rectangle \w+ is not a square/, v: [[0, 0], [5, 0], [5, 3], [0, 3]] },
  rhombus: { words: /^Rhombus \w+ is not a square/, v: [[4, 0], [0, 1.5], [-4, 0], [0, -1.5]] },
  parallelogram: { words: /^Parallelogram \w+ has no right angle/, v: [[0, 0], [5, 0], [6.3, 2], [1.3, 2]] },
  trapezoid: { words: /^In isosceles trapezoid/, v: [[0, 0], [6, 0], [4.5, 2], [1.5, 2]] },
  kite: { words: /^Kite \w+ is not a rhombus/, v: [[0, 0], [2, 1.5], [6, 0], [2, -1.5]] },
  isosceles: { words: /^Isosceles triangle \w+ is not equilateral/, v: [[0, 0], [2, 0], [1, 5]] },
  equilateral: { words: /^Triangle \w+ is equilateral/, v: regular(3) },
  square: { words: /^Figure \w+ is a square/, v: regular(4) },
}
const COUNT = ['none', 'one', 'two', 'three', 'four']
const SIDES: Record<string, number> = { pentagon: 5, hexagon: 6, octagon: 8, nonagon: 9, decagon: 10, dodecagon: 12 }

solveAgain(SYMMETRY, 'gsy.figure', (p) => {
  const text = readPlain(p.prompt)
  const example = Object.values(EXAMPLE).find((e) => e.words.test(text))
  if (example) {
    const { lines, turn } = symmetry(example.v)
    return { a: COUNT[lines]!, b: `${turn}` }
  }
  const shape = /shape of a regular (\w+)/.exec(text)
  if (shape) {
    const { lines, turn } = symmetry(regular(SIDES[shape[1]!]!))
    return { a: lines, b: turn }
  }
  const smallest = /^The smallest turn .* is (\d+)°/.exec(text)
  if (smallest) {
    // Go around with this turn until the start comes back.
    let [n, at] = [0, turned([1, 0], Number(smallest[1]))]
    for (n = 1; !near(at, [1, 0]); n++) at = turned(at, Number(smallest[1]))
    return { a: n }
  }
  const [, names, size, way] = /^[A-Z][a-z ]+ ([A-Z]+) is lettered counterclockwise\. It is turned (\d+)° (clockwise|counterclockwise) about/.exec(text)!
  const start = /does ([A-Z]) land/.exec(readPlain(p.parts[0]!.ask!))![1]!
  const v = regular(names!.length)
  const image = turned(v[names!.indexOf(start)]!, way === 'clockwise' ? -Number(size) : Number(size))
  return { a: names![v.findIndex((q) => near(q, image))]! }
})

/** Every line named in the words, in order, as a direction and a point on it. */
function linesIn(text: string): { deg: number; on: XY }[] {
  return [...text.matchAll(/the line ([xy]) = (-?\d+)|the ([xy])-axis/g)].map(([, of, n, axis]) =>
    axis ? { deg: axis === 'x' ? 0 : 90, on: [0, 0] } : of === 'x' ? { deg: 90, on: [Number(n), 0] } : { deg: 0, on: [0, Number(n)] })
}
const tidy = ([x, y]: XY): XY => [Math.round(x * 1e9) / 1e9 + 0, Math.round(y * 1e9) / 1e9 + 0]

solveAgain(SYMMETRY, 'gsy.double', (p) => {
  const text = readPlain(p.prompt)
  if (!/^Lines/.test(text)) {
    const [first, second] = linesIn(text)
    const one = mirror(readTuples(p.prompt)[0] as XY, first!.deg, first!.on)
    return { a: tidy(one), b: tidy(mirror(one, second!.deg, second!.on)) }
  }
  const [size, further] = readNumbers(p.prompt) as [number, number?]
  // Follow the corners of a lopsided flag through all the reflections, and see what became of them.
  const flag: XY[] = [[0.3, 0.4], [0.3, 2.4], [1.7, 1.9]]
  const parallel = /parallel/.test(text)
  const flips: ((q: XY) => XY)[] = parallel ? [(q) => mirror(q, 0, [0, 0]), (q) => mirror(q, 0, [0, size])] : [(q) => mirror(q, 0), (q) => mirror(q, size)]
  if (/are parallel, in this order/.test(text)) flips.push((q) => mirror(q, 0, [0, size + further!]))
  else if (/perpendicular to both/.test(text)) flips.push((q) => mirror(q, 90, [0, 0]))
  const all = (q: XY): XY => flips.reduce((r, flip) => flip(r), q)
  const last = flag.map(all)
  const moves = last.map((q, i): XY => [q[0] - flag[i]![0], q[1] - flag[i]![1]])
  const way = (v: readonly XY[]): number => Math.sign((v[1]![0] - v[0]![0]) * (v[2]![1] - v[0]![1]) - (v[1]![1] - v[0]![1]) * (v[2]![0] - v[0]![0]))
  if (way(flag) !== way(last)) {
    // Done twice, a reflection takes every point home, and a glide reflection slides it twice as far.
    const [home, start] = [all(last[0]!), flag[0]!]
    const slid = Math.hypot(home[0] - start[0], home[1] - start[1]) / 2
    // The first line is y = 0: how far from it does one of its points end?
    return slid < 1e-9 ? { a: 'reflection', b: Math.round(Math.abs(all([1.3, 0])[1]) * 1e9) / 1e9 } : { a: 'glide', b: Math.round(slid * 1e9) / 1e9 }
  }
  if (moves.every((m) => near(m, moves[0]!))) return { a: 'translation', b: Math.round(Math.hypot(...moves[0]!) * 1e9) / 1e9 }
  const angle = Math.abs(Math.atan2(last[0]![1], last[0]![0]) - Math.atan2(flag[0]![1], flag[0]![0])) / DEG
  return { a: 'rotation', b: Math.round(Math.min(angle, 360 - angle) * 1e6) / 1e6 }
})

solveAgain(SYMMETRY, 'gsy.glide', (p) => {
  const text = readPlain(p.prompt)
  const rule = /\(x, y\) → \(x(?: ([+-]) (\d+))?, y(?: ([+-]) (\d+))?\)/.exec(text)!
  const by = (sign?: string, n?: string): number => (n ? Number(`${sign}${n}`) : 0)
  const [line] = linesIn(text)
  const points = [...text.split('.')[0]!.matchAll(/[A-Z]\((-?\d+), (-?\d+)\)/g)].map((m): XY => [Number(m[1]), Number(m[2])])
  const image = ([x, y]: XY): XY => tidy(mirror([x + by(rule[1], rule[2]), y + by(rule[3], rule[4])], line!.deg, line!.on))
  return Object.fromEntries(points.map((q, i) => ['ab'[i]!, image(q)]))
})
