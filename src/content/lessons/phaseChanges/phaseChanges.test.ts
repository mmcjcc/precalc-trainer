/** Phase changes: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { figureTexts } from '@/content/parts/leaks'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { PHASE_CHANGES } from '.'
import { bendThrough, DIAGRAM, diagramDraft, phaseAt, type Diagram } from './diagram'
import { heatingDraft, type Curve, type Segment, type State } from './heating'
import { boilsAt, vaporDraft, type Letter, type Liquid } from './vapor'

lessonContract(PHASE_CHANGES)

const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps.map((t) => t.id)

describe('phc.vapor, by hand', () => {
  const liquids = (...rows: [Letter, number, number][]): Liquid[] => rows.map(([letter, boils, heat]) => ({ letter, boils, heat }))
  it('P 60, Q 80, R 100; Q at 50 kPa', () => {
    const list = liquids(['P', 60, 32], ['Q', 80, 36], ['R', 100, 41])
    expect(boilsAt(list[1]!, 50)).toBeCloseTo(60.8, 1)
    expectDraft(vaporDraft(list, 'Q', 50), { a: '80', b: '61', c: 'R' }, { a: { phc_boils_at_100: '100' }, b: { phc_boils_same: '80', phc_boils_at_100: '100' }, c: { phc_high_curve_strong: 'P' } })
  })
  it('P 40, Q 90; P at 60 kPa', () => {
    const list = liquids(['P', 40, 30], ['Q', 90, 38])
    expect(boilsAt(list[0]!, 60)).toBeCloseTo(26.4, 1)
    expectDraft(vaporDraft(list, 'P', 60), { a: '40', b: '26', c: 'Q' }, { a: { phc_boils_at_100: '100' }, b: { phc_boils_same: '40', phc_boils_at_100: '100' }, c: { phc_high_curve_strong: 'P' } })
  })
  it('P 110, Q 70, R 50; P at 40 kPa', () => {
    const list = liquids(['P', 110, 42], ['Q', 70, 34], ['R', 50, 31])
    expect(boilsAt(list[0]!, 40)).toBeCloseTo(84.8, 1)
    expectDraft(vaporDraft(list, 'P', 40), { a: '110', b: '85', c: 'P' }, { a: { phc_boils_at_100: '100' }, b: { phc_boils_same: '110', phc_boils_at_100: '100' }, c: { phc_high_curve_strong: 'R' } })
  })
  it('P 100, Q 60; P at 70 kPa', () => {
    const list = liquids(['P', 100, 41], ['Q', 60, 32])
    expect(boilsAt(list[0]!, 70)).toBeCloseTo(89.85, 1)
    const draft = vaporDraft(list, 'P', 70)
    expectDraft(draft, { a: '100', b: '90', c: 'P' }, { b: { phc_boils_same: '100' }, c: { phc_high_curve_strong: 'Q' } })
    expect(slipsOf(draft, 'a')).toEqual([])
  })
})

describe('phc.heating, by hand', () => {
  const curve = (melts: number, boils: number, cooling = false): Curve => ({ cooling, melts, boils, cold: melts - 40, hot: boils + 40, widths: [1, 2, 1, 3, 1], axis: 'heat' })
  const make = (c: Curve, state: State, during: Segment) => heatingDraft(c, state, during)
  it('−20 and 80 °C; all liquid; heat during B', () => {
    const draft = make(curve(-20, 80), 'liquid', 'B')
    expectDraft(draft, { a: '-20', b: '80', c: 'C', d: 'attractions' }, { b: { phc_plateau_swapped: '-20' }, c: { phc_segment_slope_plateau: 'B' }, d: { phc_heat_always_warms: 'speed', phc_bonds_break: 'bonds' } })
    expectDraft(draft, {}, { c: { phc_segment_slope_plateau: 'D' }, d: { phc_heat_always_warms: 'both' } })
  })
  it('10 and 150 °C; liquid and gas together; heat during C', () => {
    const draft = make(curve(10, 150), 'boiling', 'C')
    expectDraft(draft, { a: '10', b: '150', c: 'D', d: 'speed' }, { b: { phc_plateau_swapped: '10' }, c: { phc_segment_slope_plateau: 'C', phc_plateau_swapped: 'B' }, d: { phc_bonds_break: 'bonds', phc_segment_slope_plateau: 'attractions' } })
    expectDraft(draft, {}, { c: { phc_segment_slope_plateau: 'E' } })
  })
  it('40 and 120 °C; solid and liquid together; heat during D', () => {
    const draft = make(curve(40, 120), 'melting', 'D')
    expectDraft(draft, { a: '40', b: '120', c: 'B', d: 'attractions' }, { b: { phc_plateau_swapped: '40' }, c: { phc_segment_slope_plateau: 'A' }, d: { phc_heat_always_warms: 'speed', phc_bonds_break: 'bonds' } })
    expectDraft(draft, {}, { c: { phc_segment_slope_plateau: 'C' } })
  })
  it('cooling, −60 and 60 °C; all liquid; during D, freezing', () => {
    const draft = make(curve(-60, 60, true), 'liquid', 'D')
    expectDraft(draft, { a: '-60', b: '60', c: 'C', d: 'attractions' }, { b: { phc_plateau_swapped: '-60' }, c: { phc_segment_slope_plateau: 'B' }, d: { phc_heat_always_warms: 'speed' } })
    expectDraft(draft, {}, { c: { phc_segment_slope_plateau: 'D' } })
    expect(draft.parts[3]!.reveal[0]).toContain('$-60$')
    expectDraft(make(curve(-60, 60, true), 'gas', 'D'), { c: 'A' })
  })
})

describe('phc.heating: what is said about the heat', () => {
  const curve = (cooling: boolean): Curve => ({ cooling, melts: -20, boils: 80, cold: -60, hot: 120, widths: [1, 2, 1, 3, 1], axis: 'heat' })
  const last = (cooling: boolean, during: Segment) => heatingDraft(curve(cooling), 'liquid', during).parts[3]!
  it('the worked answer of a level stretch speaks of heat going in on one curve and of heat leaving on the other', () => {
    expect(last(false, 'B').reveal[0]).toBe('Segment B is level: the temperature stays at $-20$ °C. The heat goes into pulling particles away from each other, not into their motion.')
    expect(last(true, 'B').reveal[0]).toBe('Segment B is level: the temperature stays at $80$ °C. The heat that leaves comes from particles settling closer together, not from any loss of speed.')
  })
  it('the note about whole molecules speaks of a change of state only where there is one', () => {
    for (const cooling of [false, true]) {
      for (const s of ['A', 'B', 'C', 'D', 'E'] as const) {
        const note = last(cooling, s).traps.find((t) => t.id === 'phc_bonds_break')!.witness
        expect(/changes state/.test(note), `${cooling ? 'cooling' : 'heating'} ${s}: ${note}`).toBe(s === 'B' || s === 'D')
      }
    }
  })
})

describe('phc.diagram, by hand', () => {
  const first: Diagram = { corner: [-80, 0], square: [20, 1], squares: [12, 12], triple: [-20, 2], critical: [120, 10], melt: [0, 12], bend: { low: 3, high: 2 } }
  const second: Diagram = { corner: [-60, 0], square: [20, 0.2], squares: [12, 12], triple: [20, 0.4], critical: [150, 2], melt: [30, 1], bend: { low: 3, high: bendThrough({ triple: [20, 0.4], critical: [150, 2] }, [90, 1])! } }
  const marks = (wanted: 'triple' | 'critical') => ({ letters: ['P', 'Q', 'R', 'S'], wanted })
  const dots = (...at: XY[]) => at.map((p, i) => ({ name: 'KLN'[i]!, at: p }))

  it('from the liquid straight down to the gas; the triple point', () =>
    expectDraft(diagramDraft(first, dots([-60, 6], [40, 8], [80, 1]), 0, [[40, 8], [40, 1]], marks('triple')), { a: 'solid', b: 'vaporization', c: 'P' }, { b: { phc_change_reversed: 'condensation' }, c: { phc_triple_critical: 'Q' } }))
  it('at 1 atm from −60 to 0 °C; the critical point', () => {
    const draft = diagramDraft(first, dots([-60, 6], [40, 8], [80, 1]), 2, [[-60, 1], [0, 1]], marks('critical'))
    expectDraft(draft, { a: 'gas', b: 'sublimation', c: 'Q' }, { a: { phc_axes_swapped: 'solid' }, b: { phc_change_reversed: 'deposition', phc_skips_liquid: 'melting' }, c: { phc_triple_critical: 'P' } })
    expectDraft(draft, {}, { b: { phc_skips_liquid: 'vaporization' } })
  })
  it('at 2 atm from 60 to 0 °C; the normal boiling point', () =>
    expectDraft(diagramDraft(second, dots([-20, 1.4], [60, 2], [120, 0.4]), 1, [[60, 2], [0, 2]], 'boiling'), { a: 'liquid', b: 'freezing', c: '90' }, { b: { phc_change_reversed: 'melting' }, c: { phc_plateau_swapped: '30' } }))
  it('at 0.2 atm from 60 to −20 °C; the normal melting point', () => {
    const draft = diagramDraft(second, dots([-20, 1.4], [60, 2], [60, 0.2]), 2, [[60, 0.2], [-20, 0.2]], 'melting')
    expectDraft(draft, { a: 'gas', b: 'deposition', c: '30' }, { b: { phc_change_reversed: 'sublimation', phc_skips_liquid: 'freezing' }, c: { phc_plateau_swapped: '90' } })
    expectDraft(draft, {}, { b: { phc_skips_liquid: 'condensation' } })
  })
  it('knows no state past the critical point', () => {
    expect(phaseAt(first, [140, 11])).toBeNull()
    expect(phaseAt(first, [140, 5])).toBe('gas')
    // The edges of that region belong to it, the critical point included.
    expect([phaseAt(first, [120, 11]), phaseAt(first, [140, 10]), phaseAt(first, [120, 10])]).toEqual([null, null, null])
    expect([phaseAt(first, [100, 11]), phaseAt(first, [120, 9])]).toEqual(['liquid', 'gas'])
  })
  it('a melting curve that leans left leaves some liquid on the cold side of the triple point', () => {
    const left: Diagram = { ...first, melt: [-40, 12] }
    expect([phaseAt(left, [-24, 8]), phaseAt(left, [-50, 8]), phaseAt(left, [-24, 1])]).toEqual(['liquid', 'solid', 'gas'])
  })
})

// --- solved again from the words, the figure's own words included, with none of the lesson's code ------------------------

const num = (text: string): number => Number(text.replace('−', '-'))
const said = (p: PartsAnswer): string => figureTexts(p.figures![0]!)[0]!

/** Straight-line interpolation between listed points: x where the list reaches y. */
function reach(list: readonly XY[], y: number): number {
  const i = list.findIndex((q, k) => k > 0 && q[1] >= y && list[k - 1]![1] <= y)
  const [[x0, y0], [x1, y1]] = [list[i - 1]!, list[i]!]
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
}

solveAgain(PHASE_CHANGES, 'phc.vapor', (p) => {
  const curves = Object.fromEntries(
    [...said(p).matchAll(/Curve (\w), in kPa at °C: ([^.]*)\./g)].map((m) => {
      const points: XY[] = [...m[2]!.matchAll(/(\d+) at (\d+)/g)].map((q): XY => [Number(q[2]), Number(q[1])])
      const top = /reaches the top of the graph at (\d+)/.exec(m[2]!)
      return [m[1]!, top && Number(top[1]) > points[points.length - 1]![0] ? [...points, [Number(top[1]), 120] as XY] : points]
    }),
  )
  const asked = /liquid (\w) off the graph/.exec(p.parts[0]!.ask!)![1]!
  const kPa = Number(/air pressure is (\d+) kPa/.exec(readPlain(p.parts[1]!.ask!))![1])
  // The strongest hold is the smallest pressure, wherever one looks.
  const cool = Object.entries(curves).sort((a, b) => a[1].find((q) => q[0] === 30)![1] - b[1].find((q) => q[0] === 30)![1])
  return { a: String(reach(curves[asked]!, 101.3)), b: String(reach(curves[asked]!, kPa)), c: cool[0]![0] }
})

solveAgain(PHASE_CHANGES, 'phc.heating', (p) => {
  const words = said(p)
  const level = [...words.matchAll(/([A-E]) is level at (−?\d+) °C/g)].map((m) => ({ segment: m[1]!, t: num(m[2]!) })).sort((a, b) => a.t - b.t)
  const falls = /A goes down/.test(words)
  const order = falls ? 'EDCBA' : 'ABCDE'
  const state = /is the substance (.*)\?/.exec(p.parts[2]!.ask!)![1]!
  const during = /segment ([A-E])/.exec(p.parts[3]!.ask!)![1]!
  const d = p.parts[3]!
  const wanted = level.some((l) => l.segment === during) ? /ttractions between the particles/ : falls ? /temperature falls/ : /temperature rises/
  return {
    a: level[0]!.t,
    b: level[1]!.t,
    c: order[['all solid', 'solid and liquid together', 'all liquid', 'liquid and gas together', 'all gas'].indexOf(state)]!,
    d: d.kind === 'choice' ? d.choices.find((c) => wanted.test(c.text))!.id : '',
  }
})

/** Reads a diagram from its words and says what is where, with straight lines between the listed points. */
function readDiagram(words: string) {
  const pairs = (text: string): XY[] => [...text.matchAll(/\((−?[\d.]+) °C, ([\d.]+) atm\)/g)].map((m): XY => [num(m[1]!), Number(m[2])])
  const sentence = (start: string) => words.slice(words.indexOf(start)).split(/\. (?=[A-Z])|\.$/)[0]!
  const [triple] = pairs(sentence('Three curves meet')) as [XY]
  const low = [...pairs(sentence('The first comes')), triple]
  const steep = [triple, ...pairs(sentence('The second goes'))]
  const high = [triple, ...pairs(sentence('The third goes'))]
  const critical = high[high.length - 1]!
  const flip = (l: XY[]): XY[] => l.map(([x, y]) => [y, x])
  const heightOf = (l: XY[], t: number) => reach(flip(l), t)
  const phase = ([t, p]: XY): string => {
    if (p < triple[1]) return t < triple[0] && (t <= low[0]![0] || p > heightOf(low, t)) ? 'solid' : 'gas'
    if (t < reach(steep, p)) return 'solid'
    if (t >= critical[0] && p >= critical[1]) return 'neither liquid nor gas'
    return t <= triple[0] || (t < critical[0] && p > heightOf(high, t)) ? 'liquid' : 'gas'
  }
  return { triple, critical, steep, high, phase, pairs, sentence }
}

solveAgain(PHASE_CHANGES, 'phc.diagram', (p) => {
  const d = readDiagram(said(p))
  const point = (words: string, name: string) => d.pairs(new RegExp(`${name} (\\([^)]*\\))`).exec(words.slice(words.indexOf('Marked points')))![1]!)[0]!
  const dot = /at point (\w)\?/.exec(p.parts[0]!.ask!)![1]!
  const [tail, tip] = d.pairs(d.sentence('An arrow goes')) as [XY, XY]
  const names: Record<string, string> = { 'solid liquid': 'melting', 'liquid solid': 'freezing', 'liquid gas': 'vaporization', 'gas liquid': 'condensation', 'solid gas': 'sublimation', 'gas solid': 'deposition' }
  const c = p.parts[2]!
  const special = () => {
    const words = figureTexts(c.figure!)[0]!
    const target = /exist together/.test(c.ask!) ? d.triple : d.critical
    return ['P', 'Q', 'R', 'S'].find((n) => point(words, n).join() === target.join())!
  }
  return { a: d.phase(point(said(p), dot)), b: names[`${d.phase(tail)} ${d.phase(tip)}`]!, c: c.kind === 'choice' ? special() : String(reach(/melting/.test(c.ask!) ? d.steep : d.high, 1)) }
})

// --- the drawn arrow against the drawn curves, in grid squares -----------------------------------------------------------

/** What the picture of a phase diagram shows, measured in grid squares from its corner. */
function drawnDiagram(draft: PartsDraft) {
  const figure = draft.figures![0]!
  if (figure.kind !== 'plot') throw new Error('not a plot')
  const { x, y, step, items } = figure.spec
  const square = step as { x: number; y: number }
  const grid = ([t, p]: XY): XY => [(t - x[0]) / square.x, (p - y[0]) / square.y]
  const curves = items.flatMap((i) => (i.kind === 'curve' ? [i.pieces[0]!.map(grid)] : []))
  const arrow = items.flatMap((i) => (i.kind === 'vector' ? [[grid(i.from!), grid(i.to)] as const] : []))[0]!
  const dots = items.flatMap((i) => (i.kind === 'point' ? [grid(i.at)] : []))
  const [low, , high] = curves as [XY[], XY[], XY[]]
  return { curves, arrow, dots, triple: low[low.length - 1]!, critical: high[high.length - 1]! }
}
/** How often a curve crosses an arrow along a gridline. */
function crossings(curve: readonly XY[], [a, b]: readonly [XY, XY]): number {
  const across = Math.abs(a[1] - b[1]) < 1e-9
  const [u, v] = across ? [0, 1] : [1, 0]
  const [from, to] = [Math.min(a[u]!, b[u]!), Math.max(a[u]!, b[u]!)]
  return curve.slice(1).filter((q, i) => {
    const p = curve[i]!
    if (p[v]! < a[v]! === q[v]! < a[v]!) return false
    const at = p[u]! + ((q[u]! - p[u]!) * (a[v]! - p[v]!)) / (q[v]! - p[v]!)
    return at > from && at < to
  }).length
}
/** From a point to an arrow along a gridline. */
const away = ([x, y]: XY, [a, b]: readonly [XY, XY]): number =>
  Math.hypot(Math.max(Math.min(a[0], b[0]) - x, 0, x - Math.max(a[0], b[0])), Math.max(Math.min(a[1], b[1]) - y, 0, y - Math.max(a[1], b[1])))

it('every arrow crosses the one curve its change belongs to, away from both special points, and no dot is past the critical point', () => {
  const CURVE: Record<string, number> = { sublimation: 0, deposition: 0, melting: 1, freezing: 1, vaporization: 2, condensation: 2 }
  const faults: string[] = []
  const seen: Record<string, number> = {}
  for (let seed = 1; seed <= 300; seed++) {
    const rng = makeRng(seed)
    let draft: PartsDraft | null = null
    for (let k = 0; k < 40 && !draft; k++) draft = DIAGRAM.draw(rng, seed)
    const change = String(draft!.params!.change)
    seen[change] = (seen[change] ?? 0) + 1
    const { curves, arrow, dots, triple, critical } = drawnDiagram(draft!)
    const fault = (text: string) => faults.push(`seed ${seed}, ${change}: ${text}`)
    const over = curves.map((c) => crossings(c, arrow))
    if (over.join() !== [0, 1, 2].map((i) => (i === CURVE[change] ? 1 : 0)).join()) fault(`crosses the curves ${over.join(', ')} times`)
    if (away(triple, arrow) < 0.5) fault('runs through the triple point')
    if (away(critical, arrow) < 0.5) fault('runs through the critical point')
    if (CURVE[change] === 0 && Math.max(arrow[0][1], arrow[1][1]) > triple[1] - 0.5) fault('reaches the pressure of the triple point')
    if (dots.some(([x, y]) => x > critical[0] - 0.5 && y > critical[1] - 0.5)) fault('a dot past the critical point')
  }
  expect(faults.slice(0, 20), `${faults.length} faults`).toEqual([])
  expect(Object.values(seen).every((n) => n > 25) && Object.keys(seen).length === 6, JSON.stringify(seen)).toBe(true)
})

// --- the figures -------------------------------------------------------------------------------------------------------

it('the words of a figure never name a state, a change or what a segment means, and every level stretch can be read off exactly', () => {
  for (const t of PHASE_CHANGES.templates) {
    for (const { seed, draft, answer } of sweep(PHASE_CHANGES, t, 30).seen) {
      const words = [...answer.figures!, ...answer.parts.flatMap((p) => (p.figure ? [p.figure] : []))].flatMap(figureTexts).join(' ')
      expect(words, `${t.id}, seed ${seed}`).not.toMatch(/solid|\bgas|melt|boil|freez|vaporiz|condens|sublim|deposit|triple|critical/i)
      // On a gridline, or halfway between two.
      if (t.id === 'phc.heating') for (const key of ['melts', 'boils'] as const) expect(Math.abs(Number(draft.params![key]) % 10), `seed ${seed}`).toBe(0)
    }
  }
}, 120_000)
