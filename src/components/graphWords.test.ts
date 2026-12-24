/**
 * The words of a graph are enough to answer its question: the answers are worked out here from the words alone and
 * compared with the problem's own.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { describeRuns, describeTwo } from './graphWords'

const HEAVY = 120_000
type Pt = { x: number; y: number }

const n = (s: string) => Number(s.replace('−', '-'))
const points = (s: string): Pt[] => [...s.matchAll(/\((−?[\d.]+), (−?[\d.]+)\)/g)].map((m) => ({ x: n(m[1]!), y: n(m[2]!) }))
const between = (a: Pt, b: Pt, x: number) => a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)

/** f(x) read from the words by someone who knows that a filled dot counts and a hollow one does not. */
function readPiecewise(words: string, x: number): number | 'undefined' {
  const pieces = [...words.matchAll(/(?:Piece \d+: a|A) (straight line|curve) from (.+?) to ((?:a filled|a hollow) dot at \([^)]*\)|\([^)]*\), where [^,.]+)(?:, passing through (.+?))?\.(?= |$)/g)]
  for (const m of pieces) {
    const [left, right] = [m[2]!, m[3]!]
    const a = points(left)[0]!
    const b = points(right)[0]!
    if (x === a.x && left.startsWith('a filled')) return a.y
    if (x === b.x && right.startsWith('a filled')) return b.y
    if (x <= a.x || x >= b.x) continue
    if (m[1] === 'straight line') return between(a, b, x)
    const hit = points(m[4] ?? '').find((p) => p.x === x)
    if (hit) return hit.y
  }
  return 'undefined'
}

describe('a piecewise graph in words', () => {
  it('pw.graph: every value asked for can be read from the words, over 300 seeds', { timeout: HEAVY }, () => {
    const seen = { undefined: 0, value: 0, curve: 0 }
    for (let seed = 1; seed <= 300; seed++) {
      const a = generateProblem('piecewiseRate', 'pw.graph', seed).answer
      if (a.type !== 'piecewiseRate' || !a.sketch) throw new Error('not a piecewise graph')
      const [lo, hi] = a.sketch.yDomain!
      const words = describeRuns(a.sketch.runs!, a.sketch.dots ?? [], lo, hi)
      expect(words, `seed ${seed}`).toMatch(/^Graph of f in [23] pieces, from left to right\. Piece 1: /)
      // The meaning of a dot, and the value itself, stay with the student.
      expect(words, `seed ${seed}`).not.toMatch(/f\(|undefined|included|jump|continuous|defined/)
      if (words.includes('curve')) seen.curve++
      for (const ask of a.asks ?? []) {
        const got = readPiecewise(words, Number(ask.x))
        const [num, den] = ask.valueText.split('/')
        const want = ask.valueText === 'undefined' ? 'undefined' : Number(num) / Number(den ?? 1)
        seen[want === 'undefined' ? 'undefined' : 'value']++
        if (want === 'undefined') expect(got, `seed ${seed}: f(${ask.x}) from “${words}”`).toBe('undefined')
        else expect(got, `seed ${seed}: f(${ask.x}) from “${words}”`).toBeCloseTo(want as number, 1)
      }
    }
    expect(Math.min(seen.undefined, seen.value, seen.curve)).toBeGreaterThan(20)
  })

  it('pw.write: every piece is described with both of its ends', { timeout: HEAVY }, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const a = generateProblem('piecewiseRate', 'pw.write', seed).answer
      if (a.type !== 'piecewiseRate' || !a.sketch) throw new Error('not a piecewise graph')
      const [lo, hi] = a.sketch.yDomain!
      const words = describeRuns(a.sketch.runs!, a.sketch.dots ?? [], lo, hi)
      expect(words.match(/ from .+? to /g)?.length ?? 0, words).toBeGreaterThanOrEqual(a.sketch.runs!.length)
      expect(words, `seed ${seed}`).not.toMatch(/NaN|undefined|[<>≤≥=]/)
    }
  })

  it('says where a ray goes, and does not invent a dot for it', () => {
    const ray = [-6, -5, -4, -3, -2, -1, 0].map((x) => ({ x, y: x + 2 }))
    expect(describeRuns([ray], [{ x: 0, y: 2, closed: true }], -7, 7)).toBe('Graph of f. A straight line from (−6, −4), where it keeps going to the left to a filled dot at (0, 2).')
    const steep = [0, 1, 2, 3, 4].map((x) => ({ x, y: x * x }))
    expect(describeRuns([steep], [{ x: 0, y: 0, closed: false }], -7, 7)).toBe('Graph of f. A curve from a hollow dot at (0, 0) to (2, 4), where it runs off the top of the picture, passing through (1, 1) and (2, 4).')
  })
})

describe('a piece that is one point', () => {
  const wordsOf = (seed: number) => {
    const g = generateProblem('piecewiseRate', 'pw.domain', seed)
    if (g.answer.type !== 'piecewiseRate') throw new Error('not a piecewise problem')
    // Some seeds give the rule instead of a graph.
    if (!g.answer.sketch?.runs) return ''
    const [lo, hi] = g.answer.sketch.yDomain!
    return describeRuns(g.answer.sketch.runs, g.answer.sketch.dots ?? [], lo, hi)
  }

  it('pw.domain seeds 2 and 6: one dot, not a line from the dot to itself', () => {
    expect(wordsOf(2)).toContain('Piece 3: a single filled dot at (5, 5).')
    expect(wordsOf(6)).toMatch(/Piece \d: a single filled dot at \(5, −4\)\./)
  })

  it('pw.domain: no piece runs from a point to the same point, over 300 seeds', { timeout: HEAVY }, () => {
    let single = 0
    for (let seed = 1; seed <= 300; seed++) {
      const words = wordsOf(seed)
      if (words.includes('a single ')) single++
      for (const m of words.matchAll(/ from (?:a \w+ dot at )?(\([^)]*\))[^.]*? to (?:a \w+ dot at )?(\([^)]*\))/g)) expect(m[1], `seed ${seed}: ${words}`).not.toBe(m[2])
    }
    expect(single).toBeGreaterThan(10)
  })
})

describe('two graphs in words', () => {
  it('ops.graph: f(x) and g(x) at every whole x can be read from the words, over 300 seeds', { timeout: HEAVY }, () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = generateProblem('functionOps', 'ops.graph', seed)
      if (p.answer.type !== 'functionOps') throw new Error('not functionOps')
      const words = describeTwo(p.graph.samples!, p.graph.gSamples!, 'f', 'g')
      const [fWords, gWords] = [words.split('The coral graph')[0]!, words.split('The coral graph')[1]!]
      for (const [text, pts] of [[fWords, p.answer.fPts!], [gWords, p.answer.gPts!]] as const) {
        const said = points(text)
        // The ends are the ends of the domain, so an undefined value can be read too.
        expect([said[0]!.x, said[said.length - 1]!.x], `seed ${seed}`).toEqual([pts[0]!.x, pts[pts.length - 1]!.x])
        for (const q of pts) {
          const i = said.findIndex((s, k) => k + 1 < said.length && s.x <= q.x && q.x <= said[k + 1]!.x)
          expect(between(said[i]!, said[i + 1]!, q.x), `seed ${seed} at ${q.x}: ${text}`).toBeCloseTo(q.y, 6)
        }
      }
    }
  })
})
