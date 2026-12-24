/** Medians, altitudes and centers: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { lessonOf } from '@/content/parts/define'
import { expectDraft, lessonContract, readPlain, readTuples, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { TRIANGLE_SEGMENTS } from '.'
import { CENTERS, centersDraft, PLACES, type CenterProblem } from './centers'
import { algebraDraft, pieceDraft, wholeDraft, type Median } from './centroid'
import { circumDraft, incenterDraft, onBisectorDraft, type Circum, type Incenter, type OnBisector } from './equidistant'
import { lineDraft, type LineProblem } from './lines'
import { altitudeDraft, bisectorDraft, KINDS, medianDraft, nameDraft, perpBisectorDraft, type Kind, type Shape, type Telling } from './segments'
import { ABC, lin } from './write'

lessonContract(TRIANGLE_SEGMENTS)

const TELL: Telling = { names: ABC, order: [0, 1, 2, 3], opening: 0, look: 0, tall: 0.8 }

describe('gts.segments, by hand', () => {
  it('median', () =>
    expectDraft(medianDraft(TELL, lin(3, 5), lin(5, -7), lin(9, 12)), { a: '6', b: '46' }, { a: { gts_right_angle_assumed: '26/3' }, b: { geo_half_for_whole: '23', geo_answered_x: '6' } }))

  it('altitude, either piece', () => {
    const slips = { a: { gts_halves_assumed: '6' }, b: { geo_answered_x: '11' } }
    expectDraft(altitudeDraft(TELL, lin(5, 35), lin(2, 3), lin(4, -9), 'right'), { a: '11', b: '35' }, slips)
    expectDraft(altitudeDraft(TELL, lin(5, 35), lin(2, 3), lin(4, -9), 'left'), { a: '11', b: '25' }, slips)
  })

  it('angle bisector', () =>
    expectDraft(bisectorDraft(TELL, lin(3, 8), lin(5, -14), lin(2, 1), lin(3, -6)), { a: '11', b: '82' }, { a: { gts_halves_assumed: '7' }, b: { geo_half_for_whole: '41', geo_answered_x: '11' } }))

  it('perpendicular bisector', () =>
    expectDraft(perpBisectorDraft(TELL, lin(4, -5), lin(6, 8)), { a: '9', b: '62' }, { a: { geo_part_equals_whole: '-13/2', partial_distribute: '13/2' }, b: { geo_half_for_whole: '31', geo_answered_x: '9' } }))

  const SHAPES: Record<Kind, Shape> = {
    median: { bd: 50, dc: 50, apex: { x: 30, y: 80 } },
    altitude: { bd: 35, dc: 65, apex: { x: 0, y: 80 } },
    angleBisector: { bd: 35, dc: 65, apex: { x: -20, y: 60 }, half: 40 },
    perpBisector: { bd: 50, dc: 50, apex: { x: 25, y: 80 } },
  }
  it.each([
    ['median', { altitude: 'gts_right_angle_assumed', perpBisector: 'gts_right_angle_assumed' }],
    ['altitude', { median: 'gts_halves_assumed', perpBisector: 'gts_halves_assumed' }],
    ['angleBisector', { median: 'gts_halves_assumed', altitude: 'gts_right_angle_assumed' }],
    ['perpBisector', { altitude: 'gts_vertex_missed', median: 'gts_vertex_missed' }],
  ] as const)('naming the %s', (kind, slips) => {
    const draft = nameDraft(ABC, kind, SHAPES[kind], KINDS, 0)
    for (const [pick, slip] of Object.entries(slips)) expectDraft(draft, { a: kind }, { a: { [slip]: pick } })
  })
})

describe('gts.equidistant, by hand', () => {
  const PERP: OnBisector = { point: 'P', ends: ['A', 'B'], lengths: [lin(4, 3), lin(7, -15)], asked: 0, opening: 0, look: 0, wide: 0.6 }
  it('perpendicular bisector', () => expectDraft(onBisectorDraft(PERP), { a: '6', b: '27' }, { b: { geo_answered_x: '6' } }))
  it('angle bisector', () =>
    expectDraft(onBisectorDraft({ ...PERP, ends: ['D', 'E'], angle: { vertex: 'A', sides: ['B', 'C'] }, lengths: [lin(5, -4), lin(3, 10)], asked: 1, wide: 30 }), { a: '7', b: '31' }, { b: { geo_answered_x: '7' } }))

  const O: Circum = { side: ['A', 'B'], far: 'C', center: 'O', mid: 'M', ab: 30, known: { to: 'mid', length: 20 }, opening: 0, look: 0, turn: 25 }
  it('circumcenter, to a vertex', () =>
    expectDraft(circumDraft(O), { a: '25' }, { a: { gts_distance_swapped: '20', geo_half_not_taken: '10√13', trig_pythag_subtracted: '5√7', trig_side_not_rooted: '625' } }))
  it.each(['near', 'far'] as const)('circumcenter, to a side, from the %s vertex', (to) =>
    expectDraft(circumDraft({ ...O, ab: 14, known: { to, length: 25 } }), { a: '24' }, { a: { gts_distance_swapped: '25', geo_half_not_taken: '√429', trig_pythag_added: '√674', trig_side_not_rooted: '576' } }))

  const I: Incenter = { vertices: ['A', 'B', 'C'], center: 'I', feet: ['D', 'E'], ad: 12, known: { to: 'vertex', length: 13 }, opening: 0, look: 0, share: 0.5 }
  it('incenter, to a side', () => expectDraft(incenterDraft(I), { a: '5' }, { a: { gts_distance_swapped: '13', trig_pythag_added: '√313', trig_side_not_rooted: '25' } }))
  it.each(['near', 'far'] as const)('incenter, to a vertex, from the %s foot', (to) =>
    expectDraft(incenterDraft({ ...I, known: { to, length: 9 } }), { a: '15' }, { a: { gts_distance_swapped: '9', trig_pythag_subtracted: '3√7', trig_side_not_rooted: '225' } }))
})

describe('gts.centroid, by hand', () => {
  const M: Median = { names: { ...ABC, foot: 'M' }, center: 'G', opening: 0, look: 0, lean: 70 }
  it('from the whole median', () => {
    expectDraft(wholeDraft(M, 42), { a: '28; 14' }, { a: { gts_centroid_halves: '21; 21', gts_centroid_reversed: '14; 28' } })
    expectDraft(wholeDraft(M, 42), {}, { a: { gts_centroid_halves: '28; 21', gts_centroid_reversed: '14; 14' } })
    expectDraft(wholeDraft(M, 42), {}, { a: { gts_centroid_halves: '21; 14', gts_centroid_reversed: '28; 28' } })
  })
  it('from the long piece', () =>
    expectDraft(pieceDraft(M, 'long', 32), { a: '16', b: '48' }, { a: { gts_centroid_halves: '32', gts_centroid_reversed: '64', gts_centroid_piece: '32/3' }, b: { geo_part_equals_whole: '32', gts_centroid_halves: '64', gts_centroid_reversed: '96' } }))
  it('from the short piece', () =>
    expectDraft(pieceDraft(M, 'short', 13), { a: '26', b: '39' }, { a: { gts_centroid_halves: '13', gts_centroid_reversed: '13/2' }, b: { geo_part_equals_whole: '26', gts_centroid_reversed: '39/2' } }))
  it('one piece given for the whole median', () => {
    expectDraft(pieceDraft(M, 'long', 32), {}, { b: { geo_part_equals_whole: '16' } })
    expectDraft(pieceDraft(M, 'short', 13), {}, { b: { geo_part_equals_whole: '13' } })
  })
  it('with x', () =>
    expectDraft(algebraDraft(M, lin(5, 7), lin(3, -2)), { a: '11', b: '93' }, { a: { gts_centroid_halves: '-9/2', gts_centroid_reversed: '-16/7', partial_distribute: '9' }, b: { geo_part_equals_whole: '62', geo_answered_x: '11' } }))
})

describe('gts.centers, by hand', () => {
  const C = (center: CenterProblem['center'], angles: CenterProblem['angles'], job?: number): CenterProblem => ({ center, angles, ...(job === undefined ? {} : { job }), P: 'P', centers: CENTERS, places: PLACES })
  it.each([
    [C('incenter', [40, 60, 80]), 'incenter', 'inside', { gts_distance_swapped: 'circumcenter' }, {}],
    [C('circumcenter', [25, 40, 115]), 'circumcenter', 'outside', { gts_distance_swapped: 'incenter' }, { gts_always_inside: 'inside' }],
    [C('orthocenter', [90, 35, 55]), 'orthocenter', 'vertex', { gts_median_altitude_swapped: 'centroid' }, { gts_right_swapped: 'midpoint', gts_always_inside: 'inside' }],
    [C('centroid', [30, 45, 105]), 'centroid', 'inside', { gts_median_altitude_swapped: 'orthocenter' }, {}],
    [C('circumcenter', [90, 28, 62], 0), 'circumcenter', 'midpoint', { gts_distance_swapped: 'incenter' }, { gts_right_swapped: 'vertex' }],
  ] as const)('case %#', (o, a, b, slipsA, slipsB) => expectDraft(centersDraft(o), { a, b }, { a: slipsA, b: slipsB }))
})

describe('gts.lines, by hand', () => {
  const names = { apex: 'A', left: 'B', right: 'C', mid: 'M' }
  const L = (o: Omit<LineProblem, 'names'>) => lineDraft({ ...o, names })
  it('median', () =>
    expectDraft(L({ kind: 'median', a: [1, 8], b: [-3, -2], c: [7, 4] }), { a: '(2, 1)', b: 'y = -7x + 15' }, { a: { geo_midpoint_subtracted: '(-5, -3)' }, b: { gts_right_angle_assumed: 'y = -(5/3)x + 29/3', geo_slope_inverted: 'y = -(1/7)x + 57/7' } }))
  it('altitude', () =>
    expectDraft(
      L({ kind: 'altitude', a: [2, 9], b: [-4, -1], c: [5, 2] }),
      { a: '1/3', b: 'y = -3x + 15' },
      {
        a: { geo_slope_inverted: '3', gts_slope_order: '-1/3' },
        b: { geo_perp_reciprocal_only: 'y = 3x + 3', geo_perp_sign_only: 'y = -(1/3)x + 29/3', geo_lines_relation_swapped: 'y = (1/3)x + 25/3', gts_line_wrong_point: 'y = -3x + 2', gts_halves_assumed: 'y = (17/3)x - 7/3' },
      },
    ))
  it('perpendicular bisector', () =>
    expectDraft(
      L({ kind: 'perpBisector', a: [3, 9], b: [-2, 1], c: [6, 5] }),
      { a: '(2, 3)', b: '1/2', c: 'y = -2x + 7' },
      { a: { geo_midpoint_subtracted: '(-4, -2)' }, c: { geo_perp_reciprocal_only: 'y = 2x - 1', geo_perp_sign_only: 'y = -(1/2)x + 4', geo_lines_relation_swapped: 'y = (1/2)x + 2', gts_line_wrong_point: 'y = -2x + 15' } },
    ))
  it('altitude to a horizontal side', () =>
    expectDraft(
      L({ kind: 'altitude', a: [-3, 6], b: [-5, -2], c: [3, -2] }),
      { a: '0', b: 'x = -3' },
      { a: { geo_slope_inverted: 'undefined' }, b: { gts_line_wrong_point: 'x = -1', geo_lines_relation_swapped: 'y = 6', gts_halves_assumed: 'y = -4x - 6' } },
    ))
  it('altitude to a vertical side', () =>
    expectDraft(
      L({ kind: 'altitude', a: [-6, 4], b: [2, -5], c: [2, 3] }),
      { a: 'undefined', b: 'y = 4' },
      { a: { geo_vertical_as_zero: '0' }, b: { gts_line_wrong_point: 'y = -1', geo_lines_relation_swapped: 'x = -6' } },
    ))
})

// --- what a checker found ----------------------------------------------------------------------------------------------

/** Milliseconds: with SWEEP=1 these draw many problems. */
const LONG = 300_000
const drawnOnce = new Map<string, ReturnType<typeof sweep>['seen']>()
const drawnSeeds = (id: string) => {
  const seen = drawnOnce.get(id) ?? sweep(lessonOf(id)!, TRIANGLE_SEGMENTS.templates.find((t) => t.id === id)!, process.env.SWEEP ? 400 : 60).seen
  drawnOnce.set(id, seen)
  return seen
}

describe('a term that keeps its sign', () => {
  const each = (draft: Parameters<typeof expectDraft>[0], values: readonly string[]) => {
    for (const v of values) expectDraft(draft, {}, { a: { term_across_sign: v } })
  }
  it('either way around, a number or a term with x', () => {
    // 5x + 23 = 6x + 18
    each(medianDraft(TELL, lin(5, 23), lin(6, 18), lin(9, 12)), ['41', '-41', '5/11', '-5/11'])
    each(bisectorDraft(TELL, lin(5, 23), lin(6, 18), lin(2, 1), lin(3, -6)), ['41', '-41', '5/11', '-5/11'])
    // 2(4x − 5) = 6x + 8
    each(perpBisectorDraft(TELL, lin(4, -5), lin(6, 8)), ['-1', '1', '9/7', '-9/7'])
    // 4x + 3 = 7x − 15
    each(onBisectorDraft({ point: 'P', ends: ['A', 'B'], lengths: [lin(4, 3), lin(7, -15)], asked: 0, opening: 0, look: 0, wide: 0.6 }), ['4', '-4', '18/11', '-18/11'])
    // 5x + 7 = 2(3x − 2)
    each(algebraDraft({ names: { ...ABC, foot: 'M' }, center: 'G', opening: 0, look: 0, lean: 70 }, lin(5, 7), lin(3, -2)), ['-3', '3', '1', '-1'])
  })
  it('one number beside a right angle', () => each(altitudeDraft(TELL, lin(5, 35), lin(2, 3), lin(4, -9), 'left'), ['25']))
})

it('the letters of a problem mean on the card what they mean in the problem', () => {
  for (const { seed, answer } of drawnSeeds('gts.centroid')) {
    expect(/triangle ([A-Z]{3})/.exec(answer.prompt)![1], `seed ${seed}`).not.toMatch(/[GM]/)
  }
  for (const { seed, draft, answer } of drawnSeeds('gts.equidistant')) {
    const vertices = /triangle ([A-Z]{3})/.exec(answer.prompt)?.[1]
    if (draft.params!.variant === 'circum') expect(vertices, `seed ${seed}`).not.toMatch(/[OM]/)
    if (draft.params!.variant === 'incenter') expect(vertices, `seed ${seed}`).not.toMatch(/[IDE]/)
  }
}, LONG)

describe('the figure at the end of gts.lines', () => {
  it('always has the line', () => {
    for (const { seed, answer } of drawnSeeds('gts.lines')) {
      const after = answer.parts.at(-1)!.figureAfter
      expect(after?.kind === 'geo' && after.spec.lines?.length, `seed ${seed}`).toBe(1)
    }
  }, LONG)
  it('an altitude that misses its side is explained, and the side goes on to meet it', () => {
    const names = { apex: 'A', left: 'B', right: 'C', mid: 'M' }
    const last = (a: XY, b: XY, c: XY) => lineDraft({ kind: 'altitude', names, a, b, c }).parts.at(-1)!
    const beyond = last([-9, -3], [-6, 7], [-2, 7])
    expect(beyond.reveal[0]).toMatch(/angle at \$B\$ is obtuse.*beyond \$B\$/)
    const spec = beyond.figureAfter?.kind === 'geo' ? beyond.figureAfter.spec : null
    const dashed = spec!.segments!.filter((s) => s.dashed)
    expect(dashed.map((s) => s.from)).toEqual(['B'])
    expect(spec!.points.find((q) => q.id === dashed[0]!.to)).toMatchObject({ x: -9, y: 7 })
    // A right angle at C, and a foot inside the side.
    for (const part of [last([5, 6], [-1, 2], [5, 2]), last([2, 6], [-1, 2], [5, 2])]) {
      expect(part.reveal.join()).not.toMatch(/obtuse|beyond/)
      expect(part.figureAfter?.kind === 'geo' && part.figureAfter.spec.segments!.some((s) => s.dashed)).toBe(false)
    }
  })
})

it('a problem about a center shows a given length in its figure, and no slip is a length of 0', () => {
  const bare: number[] = []
  const seen = drawnSeeds('gts.equidistant').filter((s) => ['circum', 'incenter'].includes(String(s.draft.params!.variant)))
  for (const { seed, answer } of seen) {
    expect(answer.parts[0]!.traps.map((t) => t.answer), `seed ${seed}`).not.toContain('0')
    const f = answer.figures?.[0]
    if (f?.kind !== 'geo' || !f.spec.segments!.some((s) => s.label)) bare.push(seed)
  }
  expect(bare).toEqual([])
}, LONG)

// --- solved again from the words -------------------------------------------------------------------------------------

type XY = [number, number]

/** Every "BD = 3x + 5", "m∠ADB = (9x + 12)°" and "AB = 30" of a prompt, as a function of x. */
function readFacts(prompt: string): Map<string, (x: number) => number> {
  const out = new Map<string, (x: number) => number>()
  for (const m of readPlain(prompt).matchAll(/([A-Z]{2,3}) = \(?(?:(\d*)x ?([+-]) ?)?(\d+)/g)) {
    const [, name, a, sign, b] = m
    out.set(name!, (x) => (sign ? (a ? Number(a) : 1) * x + (sign === '-' ? -1 : 1) * Number(b) : Number(b)))
  }
  return out
}

/** The one x from 1 to 200 that makes it true. */
function search(test: (x: number) => boolean): number {
  const found = Array.from({ length: 200 }, (_, i) => i + 1).filter(test)
  if (found.length !== 1) throw new Error(`${found.length} values of x fit`)
  return found[0]!
}

const spec = (p: PartsAnswer) => {
  const f = p.figures?.[0]
  if (f?.kind !== 'geo') throw new Error('no figure')
  return f.spec
}
const place = (p: PartsAnswer, id: string): XY => {
  const at = spec(p).points.find((q) => q.id === id)
  if (!at) throw new Error(`no point ${id}`)
  return [at.x, at.y]
}
const gap = (p: PartsAnswer, name: string): number => {
  const [a, b] = [place(p, name[0]!), place(p, name[1]!)]
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
/** Degrees at the middle letter. */
const angleOf = (p: PartsAnswer, name: string): number => {
  const [a, v, b] = [...name].map((c) => place(p, c)) as [XY, XY, XY]
  const turn = Math.abs(Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) * (180 / Math.PI)
  return Math.min(turn, 360 - turn)
}
/** What a part asks for: "Find BC." */
const asked = (p: PartsAnswer, i: number): string => /Find (?:m ?)?([A-Z]{2,3})/.exec(readPlain(p.parts[i]!.ask!))![1]!
const near = (a: number, b: number, what: string) => expect(Math.abs(a - b), `${what}: ${a} and ${b}`).toBeLessThan(1e-3 * Math.max(1, Math.abs(b)))

/** Every fact of the prompt measured on the figure: angles as they are, lengths against the first length. */
function drawnTrue(p: PartsAnswer, facts: Map<string, (x: number) => number>, x: number): void {
  const lengths = [...facts].filter(([name]) => name.length === 2)
  const [first, value] = lengths[0]!
  const scale = value(x) / gap(p, first)
  for (const [name, f] of facts) near(name.length === 3 ? angleOf(p, name) : gap(p, name) * scale, f(x), name)
}

describe('solved again', () => {
  solveAgain(TRIANGLE_SEGMENTS, 'gts.segments', (p) => {
    const words = readPlain(p.prompt)
    if (/marks in the figure/.test(words)) {
      const s = spec(p)
      const [ticks, square] = [(s.segments ?? []).filter((g) => g.ticks === 1).length === 2, (s.angles ?? []).some((a) => a.right)]
      const both = (s.angles ?? []).flatMap((a) => (a.label ? [[a.label, angleOf(p, a.from + a.vertex + a.to)] as const] : []))
      for (const [label, drawn] of both) near(parseInt(label), drawn, 'an angle as marked')
      const angles = both.length === 2 && both[0]![0] === both[1]![0]
      return { a: ticks && square ? 'perpBisector' : ticks ? 'median' : square ? 'altitude' : angles ? 'angleBisector' : 'none' }
    }
    const facts = readFacts(p.prompt)
    const [lengths, angles] = [[...facts].filter(([n]) => n.length === 2), [...facts].filter(([n]) => n.length === 3)]
    const same = (list: typeof lengths) => search((x) => list[0]![1](x) === list[1]![1](x))
    let x: number
    if (/perpendicular bisector/.test(words)) {
      const foot = /(?:meets it at|crosses that side at) ([A-Z])/.exec(words)![1]!
      const [piece, whole] = [lengths.find(([n]) => n.includes(foot))!, lengths.find(([n]) => !n.includes(foot))!]
      x = search((v) => whole[1](v) - piece[1](v) === piece[1](v))
    } else if (/median/.test(words)) x = same(lengths)
    else if (/altitude/.test(words)) x = search((v) => angles[0]![1](v) === 90)
    else x = same(angles)
    drawnTrue(p, facts, x)
    const want = asked(p, 1)
    const b = facts.get(want)?.(x) ?? (want.length === 3 ? angles : lengths).reduce((sum, [, f]) => sum + f(x), 0)
    return { a: x, b }
  })

  solveAgain(TRIANGLE_SEGMENTS, 'gts.equidistant', (p) => {
    const words = readPlain(p.prompt)
    const facts = readFacts(p.prompt)
    if (/passes through|is on the/.test(words)) {
      const [f, g] = [...facts.values()]
      const x = search((v) => f!(v) === g!(v))
      drawnTrue(p, facts, x)
      return { a: x, b: facts.get(asked(p, 1))!(x) }
    }
    drawnTrue(p, facts, 0)
    const want = asked(p, 0)
    const center = /(?:^|meet at )([A-Z])(?: is the (?:circum|in)center|\.)/.exec(words)![1]!
    const [known, across] = [[...facts].find(([n]) => n.includes(center))!, [...facts].find(([n]) => !n.includes(center))!]
    // The right angle is at the point the words call a midpoint, or at the foot on the side.
    const [side, v] = [across[1](0), known[1](0)]
    const incenter = /incenter|angle bisectors/.test(words)
    const leg = incenter ? side : side / 2
    const vertices = /(?:^| of (?:the sides of )?)([A-Z]{3})/.exec(words)![1]!
    const toVertex = (name: string) => [...name].some((c) => c !== center && vertices.includes(c))
    expect(toVertex(known[0])).not.toBe(toVertex(want))
    const answer = Math.sqrt(toVertex(want) ? v * v + leg * leg : v * v - leg * leg)
    near((gap(p, want) * v) / gap(p, known[0]), answer, want)
    return { a: answer }
  })

  solveAgain(TRIANGLE_SEGMENTS, 'gts.centroid', (p) => {
    const facts = readFacts(p.prompt)
    const words = readPlain(p.prompt)
    const center = (/^([A-Z]) is the centroid/.exec(words) ?? /meet at ([A-Z])/.exec(words) ?? /centroid ([A-Z])/.exec(words))![1]!
    const median = (/median ([A-Z]{2})/.exec(words) ?? /([A-Z]{2}) is a median/.exec(words) ?? /One of them is ([A-Z]{2})/.exec(words))![1]!
    const [long, short] = [median[0]! + center, center + median[1]!]
    const [m, n] = [facts.get(long), facts.get(short)]
    near(gap(p, long) / gap(p, short), 2, 'the pieces as drawn')
    if (facts.has(median)) {
      const am = facts.get(median)!(0)
      return { a: [am - am / 3, am / 3] }
    }
    if (m && n) {
      const x = search((v) => m(v) - n(v) === n(v))
      return { a: x, b: m(x) + n(x) }
    }
    return m ? { a: m(0) / 2, b: m(0) * 1.5 } : { a: n!(0) + n!(0), b: n!(0) * 3 }
  })

  solveAgain(TRIANGLE_SEGMENTS, 'gts.centers', (p) => {
    const words = readPlain(p.prompt)
    const angles = [...words.matchAll(/(\d+)°/g)].map((m) => Number(m[1]))
    expect(angles.reduce((s, v) => s + v, 0)).toBe(180)
    const center = /altitudes/.test(words)
      ? 'orthocenter'
      : /medians|balances|level/.test(words)
        ? 'centroid'
        : /angle bisectors|fences|largest round|streets|walls/.test(words)
          ? 'incenter'
          : /perpendicular bisectors|houses|towns|everyone|trees/.test(words)
            ? 'circumcenter'
            : 'unknown'
    // The triangle in coordinates, and the center worked out from them.
    const [A, B, C] = angles.map((d) => (d * Math.PI) / 180) as [number, number, number]
    const [a, b, c] = [Math.sin(A), Math.sin(B), Math.sin(C)]
    const pts: XY[] = [[0, 0], [c, 0], [b * Math.cos(A), b * Math.sin(A)]]
    const mix = (w: number[]): XY => {
      const total = w[0]! + w[1]! + w[2]!
      return [0, 1].map((i) => pts.reduce((s, q, k) => s + (w[k]! / total) * q[i]!, 0)) as XY
    }
    const weights = { centroid: [1, 1, 1], incenter: [a, b, c], circumcenter: [Math.sin(2 * A), Math.sin(2 * B), Math.sin(2 * C)], unknown: [], orthocenter: [a * a, b * b, c * c].map((_, i, s) => 1 / (s[0]! + s[1]! + s[2]! - 2 * s[i]!)) }[center]!
    const total = weights.reduce((s, v) => s + v, 0)
    const right = angles.indexOf(90)
    if (right >= 0 && (center === 'circumcenter' || center === 'orthocenter')) {
      const ends = pts.filter((_, i) => i !== right) as [XY, XY]
      // The middle of the hypotenuse is equally far from all three; the corner is where two altitudes (the legs) already meet.
      const M: XY = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2]
      near(Math.hypot(M[0] - pts[right]![0], M[1] - pts[right]![1]), Math.hypot(M[0] - ends[0][0], M[1] - ends[0][1]), 'middle of the hypotenuse')
      return { a: center, b: center === 'circumcenter' ? 'midpoint' : 'vertex' }
    }
    const at = mix(weights)
    if (center === 'circumcenter') near(Math.hypot(at[0], at[1]), Math.hypot(at[0] - pts[2]![0], at[1] - pts[2]![1]), 'distances to the vertices')
    if (center === 'orthocenter') expect(Math.abs((at[0] - pts[2]![0]) * c)).toBeLessThan(1e-9)
    return { a: center, b: weights.every((w) => w / total > 0) ? 'inside' : 'outside' }
  })

  solveAgain(TRIANGLE_SEGMENTS, 'gts.lines', (p) => {
    const words = readPlain(p.prompt)
    const corners = new Map([...words.matchAll(/([A-Z]) ?\((-?\d+), ?(-?\d+)\)/g)].map((m) => [m[1]!, [Number(m[2]), Number(m[3])] as XY]))
    expect(readTuples(p.prompt)).toEqual([...corners.values()])
    const goal = /(median|altitude) from ([A-Z]) to ([A-Z])([A-Z])/.exec(words) ?? /(perpendicular bisector) of ([A-Z])([A-Z])/.exec(words)
    const kind = goal![1]!
    const [q, r] = goal!.slice(-2).map((n) => corners.get(n)!) as [XY, XY]
    const mid: XY = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]
    const [run, rise] = [r[0] - q[0], r[1] - q[1]]
    const slope = run === 0 ? 'undefined' : rise / run
    /** (across)(y − y₀) = (up)(x − x₀) */
    const line = (from: XY, across: number, up: number) => `(${across})(y - (${from[1]})) = (${up})(x - (${from[0]}))`
    if (kind === 'median') {
      const from = corners.get(goal![2]!)!
      return { a: mid, b: line(from, mid[0] - from[0], mid[1] - from[1]) }
    }
    if (kind === 'altitude') return { a: slope, b: line(corners.get(goal![2]!)!, -rise, run) }
    return { a: mid, b: slope, c: line(mid, -rise, run) }
  })
})
