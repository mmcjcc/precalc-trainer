/** The coordinate-proof lesson: the kit's standard tests, every case worked by hand, and each type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { drawLesson } from '@/content/parts/define'
import { entriesFor, expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { COORD_PROOFS } from '.'
import { isoscelesDraft, parallelogramDraft, rectangleDraft, squareDraft, trapezoidDraft, type Look as PlaceLook } from './place'
import { bisectDraft, hypotenuseDraft, midsegmentDraft, rectangleDraft as proveRectangle, sidesDraft, squareDraft as proveSquare, type Look as ProveLook } from './prove'
import { idOf } from './write'

const same = <T>(items: readonly T[]): T[] => [...items]
const drawn = { across: 8, up: 4, shift: 2 }
const four: PlaceLook & ProveLook = { names: ['A', 'B', 'C', 'D'], middles: ['M', 'N'], drawn, misses: ['b', 'whole'], forms: ['no root', 'sum'], level: 'end', shuffle: same }
const three = { ...four, names: ['A', 'B', 'C'] }

/** Choices are called by their value, so a worked case is written with the value itself. */
const at = (values: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, idOf(v)]))

lessonContract(COORD_PROOFS)

describe('gcp.place, by hand', () => {
  it('rectangle (0, 0), (6a, 0), ?, (0, 4b)', () => {
    const p = rectangleDraft(6, 4, 2, 'right', four)
    expectDraft(p, at({ a: '(6a, 4b)', b: '4b' }), { a: at({ gcp_coordinates_switched: '(4b, 6a)', gcp_one_length_twice: '(6a, 6a)' }), b: at({ gcp_length_not_subtracted: '6a' }) })
    expectDraft(p, {}, { a: at({ gcp_one_length_twice: '(4b, 4b)' }), b: at({ gcp_length_not_subtracted: '6a + 4b' }) })
    expectDraft(rectangleDraft(6, 4, 1, 'top', four), at({ a: '(6a, 0)', b: '6a' }), { a: at({ gcp_coordinates_switched: '(0, 6a)' }), b: at({ gcp_length_not_subtracted: '24ab' }) })
    expectDraft(rectangleDraft(6, 4, 3, 'top', four), at({ a: '(0, 4b)' }), { a: at({ gcp_coordinates_switched: '(4b, 0)' }) })
  })
  it('parallelogram (0, 0), (8a, 0), ?, (2b, 2c)', () => expectDraft(parallelogramDraft(8, 2, 2, 1, 2, 1, false, four), at({ a: '(8a + 2b, 2c)' }), { a: at({ gcp_too_special: '(8a, 2c)', gcp_leaned_wrong_way: '(8a - 2b, 2c)', gcp_coordinates_switched: '(2c, 8a + 2b)' }) }))
  it('parallelogram (0, 0), (8a, 0), (8a + 2b, 2c), ?', () => expectDraft(parallelogramDraft(8, 2, 2, 1, 3, 1, false, four), at({ a: '(2b, 2c)' }), { a: at({ gcp_too_special: '(0, 2c)', gcp_leaned_wrong_way: '(-2b, 2c)', gcp_coordinates_switched: '(2c, 2b)' }) }))
  it('a parallelogram that leans left', () => {
    const p = parallelogramDraft(8, 2, 4, -1, 2, -1, true, four)
    // The top runs from −2b to 8a − 2b.
    expectDraft(p, at({ a: '(8a - 2b, 4c)', b: '8a' }), { a: at({ gcp_leaned_wrong_way: '(8a + 2b, 4c)', gcp_coordinates_switched: '(4c, 8a + 2b)' }), b: at({ gcp_length_not_subtracted: '8a - 4b' }) })
    expectDraft(p, {}, { b: at({ gcp_length_not_subtracted: '8a - 2b' }) })
  })
  it('square (0, 0), (6a, 0), ?, (0, 6a)', () => {
    expectDraft(squareDraft(6, 2, four), at({ a: '(6a, 6a)' }), { a: at({ gcp_extra_letter: '(6a, 6b)' }) })
    expectDraft(squareDraft(6, 3, four), at({ a: '(0, 6a)' }), { a: at({ gcp_extra_letter: '(0, 6b)', gcp_coordinates_switched: '(6a, 0)' }) })
  })
  it('isosceles triangle, base (0, 0) to (8a, 0), height 6b', () => expectDraft(isoscelesDraft(8, 6, 'middle', three), at({ a: '(4a, 6b)' }), { a: at({ gcp_half_left_off: '(8a, 6b)', gcp_too_special: '(0, 6b)', gcp_coordinates_switched: '(6b, 4a)' }) }))
  it('isosceles trapezoid (0, 0), (10a, 0), ?, (2b, 2c)', () => {
    const p = trapezoidDraft(10, 2, 2, 2, 1, true, four)
    expectDraft(p, at({ a: '(10a - 2b, 2c)', b: '10a - 4b' }), { a: at({ gcp_leaned_wrong_way: '(10a + 2b, 2c)', gcp_too_special: '(10a, 2c)' }), b: at({ gcp_length_not_subtracted: '10a - 2b' }) })
    expectDraft(p, {}, { b: at({ gcp_length_not_subtracted: '10a' }) })
    expectDraft(trapezoidDraft(10, 2, 2, 3, 1, false, four), at({ a: '(2b, 2c)' }), { a: at({ gcp_leaned_wrong_way: '(-2b, 2c)' }) })
  })
})

describe('gcp.prove, by hand', () => {
  it('parallelogram A(0, 0), B(8a, 0), C(8a + 2b, 2c), D(2b, 2c): the diagonals', () => {
    const p = bisectDraft(8, 2, 2, 1, four)
    expectDraft(p, at({ a: '(4a + b, c)', b: '(4a + b, c)', c: 'bisect' }), {
      a: at({ gcp_half_one_term: '(4a + 2b, c)', gcp_sign_lost: '(4a - b, c)' }),
      b: at({ geo_midpoint_subtracted: '(4a - b, c)', gcp_half_left_off: '(8a + 2b, 2c)' }),
      c: { gcp_shown_too_much: 'congruent' },
    })
    expectDraft(p, {}, { b: at({ geo_midpoint_subtracted: '(8a - 2b, 2c)' }) })
    expectDraft(bisectDraft(8, 2, 2, 1, { ...four, misses: ['a', 'whole'] }), {}, { a: at({ gcp_half_one_term: '(8a + b, c)' }) })
  })
  it('one that leans left, C(8a − 4b, 4c), D(−4b, 4c): a lost minus sign is not called subtracting', () => {
    const p = bisectDraft(8, 4, 4, -1, { ...four, misses: ['twice', 'twice'] })
    expectDraft(p, at({ a: '(4a - 2b, 2c)', b: '(4a - 2b, 2c)' }), {
      a: at({ gcp_sign_lost: '(4a + 2b, 2c)', gcp_halved_twice: '(2a - b, c)' }),
      b: at({ gcp_sign_lost: '(4a + 2b, 2c)', gcp_halved_twice: '(2a - b, c)' }),
    })
  })
  it('its sides, with B(9a, 0), C(9a − 4b, 3c), D(−4b, 3c)', () => {
    const p = sidesDraft(9, 4, 3, -1, { ...four, level: 'sum' })
    expectDraft(p, at({ a: '\\sqrt{16b^2 + 9c^2}', b: '\\sqrt{16b^2 + 9c^2}', c: '9a', d: 'sides' }), {
      a: at({ geo_distance_no_root: '16b^2 + 9c^2', gcp_numbers_traded: '\\sqrt{9b^2 + 16c^2}' }),
      b: at({ geo_distance_not_squared: '4b + 3c' }),
      c: at({ gcp_length_not_subtracted: '9a - 8b', gcp_numbers_traded: '4a' }),
      d: { gcp_shown_too_much: 'bisect' },
    })
    // (−4b)² taken as −16b².
    expectDraft(sidesDraft(9, 4, 3, -1, { ...four, forms: ['number not squared', 'subtracted'] }), {}, { a: at({ gcp_coefficient_not_squared: '\\sqrt{4b^2 + 3c^2}' }), b: at({ gcp_squares_subtracted: '\\sqrt{9c^2 - 16b^2}' }) })
    expectDraft(sidesDraft(9, 4, 3, 1, { ...four, forms: ['subtracted', 'sum'] }), {}, { a: at({ gcp_squares_subtracted: '\\sqrt{16b^2 - 9c^2}' }) })
  })
  it('triangle A(0, 0), B(8a, 0), C(2b, 4c)', () => {
    const p = midsegmentDraft(8, 2, 4, 1, { ...three, misses: ['whole', 'whole'] })
    expectDraft(p, at({ a: '(b, 2c)', b: '(4a + b, 2c)', c: '4a', d: 'base/base' }), {
      a: at({ gcp_half_left_off: '(2b, 4c)' }),
      b: at({ gcp_half_left_off: '(8a + 2b, 4c)', geo_midpoint_subtracted: '(4a - b, 2c)' }),
      c: at({ gcp_length_not_subtracted: '4a + b', gcp_half_left_off: '8a' }),
      d: { gcp_shown_too_much: 'base/side' },
    })
    expectDraft(midsegmentDraft(8, 2, 4, 1, { ...three, misses: ['up', 'b'] }), {}, { a: at({ gcp_half_one_term: '(b, 4c)' }), b: at({ gcp_half_one_term: '(4a + 2b, 2c)' }) })
  })
  it('rectangle (0, 0), (2a, 0), (2a, 2b), (0, 2b)', () =>
    expectDraft(proveRectangle(2, 2, four), at({ a: '\\sqrt{4a^2 + 4b^2}', b: '\\sqrt{4a^2 + 4b^2}', c: 'congruent' }), {
      a: at({ geo_distance_no_root: '4a^2 + 4b^2' }),
      b: at({ geo_distance_not_squared: '2a + 2b' }),
      c: { gcp_shown_too_much: 'perpendicular' },
    }))
  it('rectangle with sides 4a and 6b: from (4a, 0) to (0, 6b) the change across is −4a', () =>
    expectDraft(proveRectangle(4, 6, { ...four, forms: ['subtracted', 'subtracted'] }), at({ b: '\\sqrt{16a^2 + 36b^2}' }), {
      a: at({ gcp_squares_subtracted: '\\sqrt{16a^2 - 36b^2}' }),
      b: at({ gcp_squares_subtracted: '\\sqrt{36b^2 - 16a^2}', gcp_numbers_traded: '\\sqrt{36a^2 + 16b^2}' }),
    }))
  it('right triangle (0, 0), (6a, 0), (0, 4b)', () => {
    for (const last of ['words', 'lengths'] as const) {
      expectDraft(hypotenuseDraft(6, 4, last, { ...three, misses: ['whole', 'whole'] }), at({ a: '(3a, 2b)', b: '\\sqrt{9a^2 + 4b^2}', c: '\\sqrt{9a^2 + 4b^2}', d: 'vertices' }), {
        a: at({ gcp_half_left_off: '(6a, 4b)', gcp_numbers_traded: '(2a, 3b)' }),
        c: at({ geo_distance_not_squared: '3a + 2b' }),
        d: { gcp_shown_too_much: 'legs' },
      })
    }
  })
  it('square (0, 0), (4a, 0), (4a, 4a), (0, 4a)', () => {
    expectDraft(proveSquare(4, 'rising', four), at({ a: '1', b: '-1', c: 'perpendicular' }), { a: at({ gcp_slope_sign: '-1', gcp_slope_not_divided: '4a' }), b: at({ gcp_slope_sign: '1' }), c: { gcp_shown_too_much: 'congruent' } })
    expectDraft(proveSquare(4, 'falling', four), at({ a: '-1', b: '1' }))
  })
})

// --- what every problem of the lesson has to keep --------------------------------------------------------------------

/** Drawn once: a test that looks at more seeds draws only the ones that are missing. */
const kept = new Map<string, { seed: number; answer: PartsAnswer }[]>()
const drafts = (id: string, seeds: number): { seed: number; answer: PartsAnswer }[] => {
  const t = COORD_PROOFS.templates.find((x) => x.id === id)!
  const have = kept.get(id) ?? []
  kept.set(id, have)
  while (have.length < seeds) have.push({ seed: have.length + 1, answer: drawLesson(t, COORD_PROOFS, have.length + 1).drawn!.answer })
  return have.slice(0, seeds)
}
type Choice = Extract<Part, { kind: 'choice' }>

describe('the choices', () => {
  it.each(['gcp.place', 'gcp.prove'])('%s: four each, one of them right, and every coordinate choice has a note or is a printed vertex', (id) => {
    for (const { seed, answer } of drafts(id, 40)) {
      for (const part of answer.parts as Choice[]) {
        expect(part.choices, `seed ${seed}`).toHaveLength(4)
        expect(part.choices.filter((c) => gradePart(part, entriesFor(part, c.id)).verdict === 'correct'), `seed ${seed}`).toHaveLength(1)
        // The right one may not stand in the prompt or on the picture, also not right behind a letter: C(8a, 2c).
        const own = readPlain(part.choices.find((c) => c.id === part.answer)!.text)
        const point = /\(.*,.*\)/.exec(own)?.[0]
        if (point) expect(readPlain(answer.prompt) + JSON.stringify(answer.figures).replace(/−/g, '-'), `seed ${seed}: ${point}`).not.toContain(point)
      }
    }
  })
  it('no conclusion about a four-sided figure is always right or never right', () => {
    const last = drafts('gcp.prove', 90).map(({ answer }) => answer.parts.at(-1) as Choice).filter((p) => p.choices.some((c) => c.id === 'bisect'))
    for (const id of ['bisect', 'congruent', 'perpendicular', 'sides']) {
      const right = last.filter((p) => p.answer === id).length / last.length
      expect(right, id).toBeGreaterThan(0.1)
      expect(right, id).toBeLessThan(0.45)
    }
  })
})

/** What a picker makes of a choice who never sees the problem: the numbers in it, and what it looks like. */
const seen = (text: string): { size: number; root: boolean; plus: boolean } => {
  const value = readPlain(text).split(/ = | is /)[1]!
  // A letter alone counts as 1, and the exponents do not count.
  const numbers = [...value.replace(/\^2/g, '').matchAll(/(\d*)([abc])/g)].map(([, n]) => (n ? Number(n) : 1))
  return { size: numbers.reduce((x, y) => x + y, 0), root: value.includes('√'), plus: !/[-−]/.test(value) }
}
type Rule = (choices: { size: number; root: boolean; plus: boolean }[]) => { size: number; root: boolean; plus: boolean }[]
const smallest: Rule = (c) => c.filter((x) => x.size === Math.min(...c.map((y) => y.size)))
const largest: Rule = (c) => c.filter((x) => x.size === Math.max(...c.map((y) => y.size)))
const only = (test: (x: ReturnType<Rule>[number]) => boolean): Rule => (c) => (c.some(test) ? c.filter(test) : c)
const RULES: Record<string, Rule> = {
  smallest,
  largest,
  'smallest without a minus': (c) => smallest(only((x) => x.plus)(c)),
  'largest without a minus': (c) => largest(only((x) => x.plus)(c)),
  'root with a plus': only((x) => x.root && x.plus),
  'root with a plus and large numbers': (c) => largest(only((x) => x.root && x.plus)(c)),
  'root with a plus and small numbers': (c) => smallest(only((x) => x.root && x.plus)(c)),
}

/** Enough problems for a share to mean something. */
const MANY = process.env.SWEEP ? 400 : 120

describe('what the choices of a computing part give away', () => {
  it.each(['Midpoint', 'Length'])('%s: no fixed rule finds the right one without the problem', (what) => {
    const parts = drafts('gcp.prove', MANY).flatMap(({ answer }) => answer.parts.slice(0, -1) as Choice[]).filter((p) => p.label.startsWith(what))
    expect(parts.length).toBeGreaterThan(30)
    for (const [name, rule] of Object.entries(RULES)) {
      // When the rule leaves several, she guesses among them.
      const won = parts.reduce((sum, part) => {
        const all = part.choices.map((c) => ({ ...seen(c.text), right: c.id === part.answer }))
        const left = rule(all) as typeof all
        return sum + left.filter((x) => x.right).length / left.length
      }, 0)
      expect(won / parts.length, name).toBeLessThan(0.62)
    }
  }, 120_000)
  it('a horizontal length in a proof: two choices with the letter a alone, and neither the larger nor the smaller one is always right', () => {
    const parts = drafts('gcp.prove', MANY).flatMap(({ answer }) => answer.parts.slice(0, -1) as Choice[]).filter((p) => p.ruleCard === 'gcp-length')
    const alone = parts.map((p) => p.choices.filter((c) => /^\d*a$/.test(c.id)).map((c) => ({ size: seen(c.text).size, right: c.id === p.answer })))
    for (const two of alone) expect(two).toHaveLength(2)
    const larger = alone.filter((two) => two.find((x) => x.right)!.size > two.find((x) => !x.right)!.size).length / alone.length
    expect(larger).toBeGreaterThan(0.3)
    expect(larger).toBeLessThan(0.7)
  }, 120_000)
})

describe('what she can read before the last part of a proof', () => {
  it('no card and no note of a computing part uses the words the conclusions are told apart by', () => {
    const cards = new Map(COORD_PROOFS.cards.map((c) => [c.id, `${c.title} ${c.body} ${c.example ?? ''}`]))
    const mistakes = COORD_PROOFS.mistakes as Record<string, { title: string; lesson: string; example: string }>
    for (const { seed, answer } of drafts('gcp.prove', 60)) {
      if (!(answer.parts.at(-1) as Choice).choices.some((c) => c.id === 'bisect')) continue
      const early = answer.parts.slice(0, -1).flatMap((p) => [p.nudge, p.hint, p.wrongNote, ...p.traps.flatMap((t) => [t.witness, ...Object.values(mistakes[t.id] ?? {})])])
      // Every card of the problem is listed as related from the first part on.
      for (const text of [...early, ...answer.ruleCards.map((id) => cards.get(id)!)]) expect(text, `seed ${seed}`).not.toMatch(/bisect|congruent|perpendicular|opposite/i)
    }
  })
  it('a square has one letter', () => {
    const worked = proveSquare(4, 'rising', four).parts.at(-1)!.reveal.join(' ')
    expect(worked).toContain('The letter $a$ may be any positive number')
  })
})

describe('notes that are true of her', () => {
  it('a rectangle corner with one length twice is not called a square', () => {
    const part = rectangleDraft(9, 5, 2, 'top', { ...four, names: ['E', 'F', 'G', 'H'] }).parts[0]!
    const note = (value: string) => part.traps.find((t) => t.answer === idOf(value))!.witness
    expect(note('(9a, 9a)')).toMatch(/9a is not the height of vertex H/)
    expect(note('(5b, 5b)')).toMatch(/vertex F is not 5b across/)
  })
  it('a switched corner that also leans the wrong way says both', () => {
    const switched = (lean: 1 | -1) => parallelogramDraft(9, 4, 6, -1, 2, lean, true, four).parts[0]!.traps.find((t) => t.id === 'gcp_coordinates_switched')!.witness
    expect(switched(1)).not.toMatch(/leans/)
    expect(switched(-1)).toMatch(/leans the other way/)
  })
  it('are plain text: no dollar sign reaches her', () => {
    for (const id of ['gcp.place', 'gcp.prove']) for (const { answer } of drafts(id, 60)) for (const t of answer.parts.flatMap((p) => p.traps)) expect(t.witness).not.toContain('$')
  })
  it('names no side level or upright', () => {
    for (const id of ['gcp.place', 'gcp.prove']) for (const { answer } of drafts(id, 40)) expect(JSON.stringify(answer)).not.toMatch(/upright|level (?:side|line)|is level,/i)
    expect(JSON.stringify([COORD_PROOFS.cards, COORD_PROOFS.mistakes])).not.toMatch(/upright|\blevel\b/i)
  })
})

// --- solved again from the printed words -----------------------------------------------------------------------------

type Num = Record<'a' | 'b' | 'c', number>
/** Any three positive numbers will do; two sets keep a formula from being right by luck. */
const LETTERS: readonly Num[] = [{ a: 1.7, b: 0.31, c: 0.83 }, { a: 2.3, b: 0.47, c: 1.9 }]

/** The value of "8a + 2b", "√(36a^2 + 16b^2)", "24ab" or "1" for these letters. */
function valueAt(text: string, v: Num): number {
  const s = text.replace(/\s/g, '')
  const root = /^√\((.*)\)$/.exec(s)
  if (root) return Math.sqrt(valueAt(root[1]!, v))
  let total = 0
  for (const [, sign, n, letters] of s.matchAll(/([+-]?)(\d*)((?:[abc](?:\^2)?)*)/g)) {
    if (!n && !letters) continue
    const size = [...letters!.matchAll(/([abc])(\^2)?/g)].reduce((x, [, l, sq]) => x * v[l as keyof Num] ** (sq ? 2 : 1), n ? Number(n) : 1)
    total += sign === '-' ? -size : size
  }
  return total
}

type XY = [number, number]
const vertices = (prompt: string, v: Num): Map<string, XY> =>
  new Map([...readPlain(prompt).matchAll(/([A-Z])\(([^(),]+), ([^(),]+)\)/g)].map((m) => [m[1]!, [valueAt(m[2]!, v), valueAt(m[3]!, v)]]))
const close = (x: number, y: number) => Math.abs(x - y) < 1e-9
const dist = (p: XY, q: XY) => Math.hypot(q[0] - p[0], q[1] - p[1])

/** The one choice whose value fits, for both sets of letters. */
function pick(part: Part, fits: (text: string, v: Num, i: number) => boolean): string {
  const hits = (part as Choice).choices.filter((c) => LETTERS.every((v, i) => fits(readPlain(c.text), v, i)))
  if (hits.length !== 1) throw new Error(`${hits.length} choices fit: ${part.ask}`)
  return hits[0]!.id
}
const pickPoint = (part: Part, want: (v: Num) => XY): string =>
  pick(part, (text, v) => {
    const m = /\(([^(),]+), ([^(),]+)\)/.exec(text)!
    const [x, y] = want(v)
    return close(valueAt(m[1]!, v), x) && close(valueAt(m[2]!, v), y)
  })
const pickValue = (part: Part, want: (v: Num) => number): string => pick(part, (text, v) => close(valueAt(text.split(/ = | is /)[1]!, v), want(v)))

solveAgain(COORD_PROOFS, 'gcp.place', (p) => {
  const text = readPlain(p.prompt)
  const [, kind, name] = /^(Rectangle|Square|Parallelogram|Triangle|Isosceles trapezoid) ([A-Z]+) /.exec(text)!
  const missing = [...name!].find((x) => !vertices(p.prompt, LETTERS[0]!).has(x))!
  const i = name!.indexOf(missing)
  const whole = (v: Num): Map<string, XY> => {
    const known = vertices(p.prompt, v)
    const at = (k: number): XY => known.get(name![(i + k) % 4]!)!
    let own: XY
    if (kind === 'Triangle') {
      const [l, r] = [known.get(name![0]!)!, known.get(name![1]!)!]
      own = [(l[0] + r[0]) / 2, valueAt(/height from [A-Z] is (\S+?)\./.exec(text)![1]!, v)]
    } else if (kind === 'Isosceles trapezoid') {
      // The mirror image of its neighbor along the top, in the vertical line through the middle of the bottom.
      const middle = (known.get(name![0]!)![0] + known.get(name![1]!)![0]) / 2
      const other = known.get(name![i === 2 ? 3 : 2]!)!
      own = [2 * middle - other[0], other[1]]
    } else {
      // Rectangles and squares are parallelograms: the diagonals share their midpoint.
      const [n1, n2, across] = [at(1), at(3), at(2)]
      own = [n1[0] + n2[0] - across[0], n1[1] + n2[1] - across[1]]
    }
    return known.set(missing, own)
  }
  const out: Record<string, string> = { a: pickPoint(p.parts[0]!, (v) => whole(v).get(missing)!) }
  const b = p.parts[1]
  if (b) {
    const [s, t] = [.../side ([A-Z]{2})/.exec(readPlain(b.ask!))![1]!] as [string, string]
    out.b = pickValue(b, (v) => dist(whole(v).get(s)!, whole(v).get(t)!))
  }
  return out
})

solveAgain(COORD_PROOFS, 'gcp.prove', (p) => {
  const text = readPlain(p.prompt)
  const name = /^(?:Rectangle|Square|Parallelogram|Triangle|Right triangle) ([A-Z]+) /.exec(text)![1]!
  const all = (v: Num): Map<string, XY> => {
    const out = vertices(p.prompt, v)
    for (const [, m, s, t] of text.matchAll(/([A-Z]) is the midpoint of (?:the hypotenuse )?([A-Z])([A-Z])/g)) out.set(m!, [(out.get(s!)![0] + out.get(t!)![0]) / 2, (out.get(s!)![1] + out.get(t!)![1]) / 2])
    return out
  }
  const out: Record<string, string> = {}
  for (const part of p.parts.slice(0, -1)) {
    const ask = readPlain(part.ask!)
    const [s, t] = [.../([A-Z]{2})(?=[.?])/.exec(ask)![1]!] as [string, string]
    const two = (v: Num): [XY, XY] => [all(v).get(s)!, all(v).get(t)!]
    if (/midpoint/.test(ask)) out[part.id] = pickPoint(part, (v) => { const [q, r] = two(v); return [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2] })
    else if (/slope/.test(ask)) out[part.id] = pickValue(part, (v) => { const [q, r] = two(v); return (r[1] - q[1]) / (r[0] - q[0]) })
    else out[part.id] = pickValue(part, (v) => dist(...two(v)))
  }
  // What follows from the kind of results above, for this kind of figure.
  const last = p.parts.at(-1)! as Choice
  const asked = p.parts.slice(0, -1).map((x) => readPlain(x.ask!)).join(' ')
  const say = (wanted: RegExp) => last.choices.find((c) => wanted.test(readPlain(c.text)))!.id
  if (/^(Triangle|Right)/.test(text)) {
    // A statement in letters is tried on the points themselves; one about legs or sides is not backed by the parts.
    if (/^Triangle/.test(text)) {
      const base = name.slice(0, 2)
      out[last.id] = say(new RegExp(`parallel to ${base} and half as long as ${base}`))
    } else {
      const m = /([A-Z]) is the midpoint/.exec(text)![1]!
      out[last.id] = last.choices.find((c) => {
        const t = readPlain(c.text)
        return /all three vertices/.test(t) || (t.match(new RegExp(m, 'g')) ?? []).length === 3
      })!.id
    }
  } else if (/midpoint/.test(asked)) out[last.id] = say(/diagonals bisect/)
  else if (/slope/.test(asked)) out[last.id] = say(/diagonals are perp/)
  else out[last.id] = say(/diagonal/.test(asked) ? /diagonals are congruent/ : /sides are congruent/)
  return out
})

it('never says more than one thing is proved: the wrong conclusions are false for some figure or need other work', () => {
  // The midpoint of a hypotenuse and two unlike legs: the distances to the legs differ.
  const made: PartsDraft = hypotenuseDraft(6, 4, 'words', three)
  expect(made.parts.at(-1)!.traps).toHaveLength(3)
})
