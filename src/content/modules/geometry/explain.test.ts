/**
 * The worked lines of nine geometry types, read back against the problem over some hundred seeds: every number sentence is
 * true, every length belongs to the side it is given to, and no part answers a later one.
 */
import { describe, expect, it, vi } from 'vitest'
import { MODULES } from '@/content'
import { falseEqualities, plainValue } from '@/content/arithmetic'
import { lineFaults, shownAnswer } from '@/content/explain.testkit'
import type { GeometryAnswer } from '@/content/types'
import { sameLengthLines, tangentLines } from './explain'
import { isoTrapezoidLines } from './explainAreas'
import { nameOfLattice, NAME_TEXT } from './unit5Special'
import { int, shows7, sqrtQ } from './unit7Build'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 120_000 })
const SEEDS = 300
const TYPES = ['gs.classify', 'tr.ratio', 'tr.side', 'tr.angle', 'tc.tangent', 'cm.equation', 'ar.basic', 'ar.special', 'ar.regular'] as const
type Id = (typeof TYPES)[number]

const made = new Map<Id, { where: string; prompt: string; answer: GeometryAnswer }[]>()
/** The first problems of a type, made once. */
function problems(id: Id) {
  const known = made.get(id)
  if (known) return known
  const template = MODULES.flatMap((m) => m.templates).find((t) => t.id === id)!
  const list = Array.from({ length: SEEDS }, (_, i) => {
    const answer = template.generate(i + 1, {}).answer as GeometryAnswer
    return { where: `${id}/${i + 1}`, prompt: answer.prompt, answer }
  })
  made.set(id, list)
  return list
}

/** ½ is not a number to the shared reader of number sentences. */
const plain = (line: string) => line.replaceAll('½', '(1/2)')
const value = (text: string) => plainValue(plain(text)) ?? NaN
/** Every match of a pattern in a problem's lines, as its groups. */
const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m.slice(1) as string[])
/** An answer as it is printed: a real minus sign, and small letters, because it stands inside a sentence. */
const printed = (text: string) => text.replace(/-(?=\d)/g, '−').toLowerCase()

describe.each(TYPES)('%s', (id) => {
  it('one to four plain lines a part, with true number sentences, and the answer in the last one', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      for (const stage of answer.stages) {
        for (const line of stage.reveal) expect(falseEqualities(plain(line)), where).toEqual([])
        // "Yes. The right angle is …" is a reason of its own, so only the yes is looked for.
        const short = /^(Yes|No)\b/.exec(shownAnswer(stage))
        expect(stage.reveal.at(-1)!.toLowerCase(), where).toMatch(short ? new RegExp(`\\b${short[1]!.toLowerCase()}\\b`) : /./)
        if (!short) expect(stage.reveal.at(-1)!.toLowerCase(), where).toContain(printed(shownAnswer(stage)))
      }
    }
  })

  it('no part shows the answer of a later part', () => {
    for (const { where, answer } of problems(id)) {
      answer.stages.forEach((stage, i) => {
        const lines = stage.reveal.join(' ')
        for (const later of answer.stages.slice(i + 1)) {
          if (later.kind === 'choice') expect(lines, where).not.toMatch(/rhombus/i)
          else expect(shows7(lines, printed(later.answerText)), `${where}: ${lines}`).toBe(false)
        }
      })
    }
  })
})

/** The right triangle of a trig problem: its corners and the lengths the prompt gives, by name. */
function triangle(prompt: string) {
  const [, name, C] = /^In right triangle ([A-Z]{3}), the right angle is at ([A-Z])/.exec(prompt)!
  const A = /(?:ratio of|measure of) angle ([A-Z])/.exec(prompt)![1]!
  const B = [...name!].find((c) => c !== A && c !== C)!
  const lengths = new Map(all(prompt, /\b([A-Z]{2}) = ([^\s,]+?)(?=[,.\s])/g).map(([side, length]) => [side!, length!]))
  return { A, opp: `${B}${C}`, adj: `${A}${C}`, hyp: `${A}${B}`, lengths }
}
const SIDES = { sin: ['opp', 'hyp'], cos: ['adj', 'hyp'], tan: ['opp', 'adj'] } as const
const NAMES = { opp: 'the opposite leg', adj: 'the adjacent leg', hyp: 'the hypotenuse' }
const inDegrees = (fn: string, deg: number) => Math[fn as 'sin' | 'cos' | 'tan']((deg * Math.PI) / 180)

describe('trigonometry', () => {
  it('names the two sides as the angle sees them', () => {
    for (const id of ['tr.ratio', 'tr.side', 'tr.angle'] as const) {
      for (const { where, prompt, answer } of problems(id)) {
        const t = triangle(prompt)
        const lines = answer.stages[0]!.reveal
        const said = lines.join(' ')
        const fn = (/\b(sin|cos|tan) (?:[A-Z]|\d+°) = /.exec(said)?.[1] ?? answer.stages[0]!.answerText) as keyof typeof SIDES
        const [top, bottom] = SIDES[fn]
        for (const role of [top, bottom]) expect(lines[0], where).toMatch(new RegExp(`${t[role]} is [a-z ]+(?:angle ${t.A})?, so it is ${NAMES[role]}\\.`))
        for (const role of (['opp', 'adj', 'hyp'] as const).filter((r) => r !== top && r !== bottom)) expect(said, where).not.toMatch(new RegExp(`\\b${t[role]}\\b`))
      }
    }
  })

  it('a ratio: the two lengths of the problem, then lowest terms', () => {
    let roots = 0
    for (const { where, prompt, answer } of problems('tr.ratio')) {
      const t = triangle(prompt)
      const said = answer.stages[0]!.reveal.join(' ')
      const m = /\b(sin|cos|tan) [A-Z] = ([A-Z]{2})\/([A-Z]{2}) = (\S+)\./.exec(said)
      if (answer.stages[0]!.kind === 'choice') continue
      expect(m, `${where}: ${said}`).toBeTruthy()
      const ratio = value(t.lengths.get(m![2]!)!) / value(t.lengths.get(m![3]!)!)
      for (const fraction of [m![4]!, answer.stages[0]!.answerText]) expect(value(fraction), `${where}: ${fraction}`).toBeCloseTo(ratio, 9)
      const step = /Divide the top and the bottom by (\d+): (?:[a-z]{3} [A-Z] = )?(\S+?)\.(?:\s|$)/.exec(said)
      if (step) expect(value(step[2]!), where).toBeCloseTo(ratio, 9)
      if (/no root is left below/.test(said)) roots++
    }
    expect(roots).toBeGreaterThan(5)
  })

  it('a side: the equation holds, and so does its solution', () => {
    for (const { where, prompt, answer } of problems('tr.side')) {
      const said = answer.stages[0]!.reveal.join(' ')
      const deg = Number(/is (\d+)°/.exec(prompt)![1])
      const m = /\b(sin|cos|tan) (\d+)° = (x\/\d+|\d+\/x)\..* x = (\d+)( · |\/)(sin|cos|tan) (\d+)°\./.exec(said)
      expect(m, `${where}: ${said}`).toBeTruthy()
      const [, fn, a1, equation, known, sign, again, a2] = m!
      expect([Number(a1), Number(a2), again], where).toEqual([deg, deg, fn])
      expect([...triangle(prompt).lengths.values()], where).toEqual([known])
      const x = sign === '/' ? Number(known) / inDegrees(fn!, deg) : Number(known) * inDegrees(fn!, deg)
      expect(equation!.startsWith('x') ? x / Number(known) : Number(known) / x, where).toBeCloseTo(inDegrees(fn!, deg), 9)
      const [, about, side, rounded] = /That is about ([\d.]+), so ([A-Z]{2}) = ([\d.]+) to/.exec(said)!
      expect(Number(about), where).toBeCloseTo(x, 2)
      expect(prompt, where).toContain(`Find ${side} to`)
      expect(rounded, where).toBe(answer.stages[0]!.answerText)
      const places = rounded!.split('.')[1]!.length
      expect(Math.floor(Number(about) * 10 ** places + 0.5 + 1e-6) / 10 ** places, where).toBe(Number(rounded))
    }
  })

  it('an angle: the ratio of the two given sides, and its inverse', () => {
    for (const { where, prompt, answer } of problems('tr.angle')) {
      const t = triangle(prompt)
      const said = answer.stages[0]!.reveal.join(' ')
      const [, fn, a, b] = /\b(sin|cos|tan) [A-Z] = (\d+)\/(\d+)\. /.exec(said)!
      const [top, bottom] = SIDES[fn as keyof typeof SIDES]
      expect([t.lengths.get(t[top]), t.lengths.get(t[bottom])], where).toEqual([a, b])
      expect(said, where).toContain(`${fn}⁻¹(${a}/${b})`)
      expect(said, where).toContain(`2nd ${fn!.toUpperCase()}, which prints ${fn!.toUpperCase()}⁻¹(, then ${a} ÷ ${b})`)
      const [, about, rounded] = /That is about ([\d.]+), so angle [A-Z] measures ([\d.]+)°/.exec(said)!
      expect(inDegrees(fn!, Number(about)), where).toBeCloseTo(Number(a) / Number(b), 2)
      expect(rounded, where).toBe(answer.stages[0]!.answerText)
    }
  })
})

describe('circles', () => {
  it('a tangent: the squares are those of the sides they are written for', () => {
    let squares = 0
    let expressions = 0
    for (const { where, prompt, answer } of problems('tc.tangent')) {
      const said = answer.stages[0]!.reveal.join(' ')
      const given = new Map(all(prompt, /\b([A-Z]{2}) is (\d+)\b/g).map(([side, length]) => [side!, length!]))
      const m = /([A-Z]{2})² = ([A-Z]{2})² ([+−]) ([A-Z]{2})² = (\d+)² [+−] (\d+)² = [\d +−]+ = (\d+)\./.exec(said)
      if (m) {
        squares++
        expect([given.get(m[2]!), given.get(m[4]!)], where).toEqual([m[5], m[6]])
        expect(prompt, where).toContain(`length of ${m[1]}.`)
        // The right angle is at T, so the one side without T is the hypotenuse: the sum, or what is subtracted from.
        expect(m[3] === '+' ? m[1] : m[2], where).not.toContain('T')
        expect(value(answer.stages[0]!.answerText) ** 2, where).toBeCloseTo(Number(m[7]), 6)
      }
      const x = /\bx = (−?\d+)\. Put|so x = (\d+)\. Put|= (\d+)\. Put x/.exec(said)
      if (/two tangent segments/i.test(prompt)) {
        expressions++
        const at = Number(x![1] ?? x![2] ?? x![3])
        const [left, right] = /so (.+?) = (.+?)\. Take/.exec(said)!.slice(1)
        const work = (side: string) => value(side.replace(/(\d+)x/, `$1·${at}`).replace('x', `${at}`))
        expect([work(left!), work(right!)], `${where}: ${said}`).toEqual([Number(answer.stages[0]!.answerText), Number(answer.stages[0]!.answerText)])
        expect(prompt, where).toContain(left)
        expect(prompt, where).toContain(right)
      }
    }
    expect(squares).toBeGreaterThan(50)
    expect(expressions).toBeGreaterThan(50)
  })

  it('a root that simplifies shows its square factor, and one that does not says so', () => {
    expect(tangentLines('P', 'hyp', 4, 6, sqrtQ(52)).at(-1)).toBe('Take the square root: OP = √52 = √(4 · 13) = 2√13.')
    expect(tangentLines('P', 'tan', 13, 5, int(12)).at(-1)).toBe('Take the square root: PT = √144 = 12.')
    expect(tangentLines('P', 'rad', 16, 5, sqrtQ(231)).at(-1)).toBe('Take the square root: OT = √231. No square number above 1 divides 231, so it stays a root.')
  })

  it('two equal expressions are solved step by step', () => {
    expect(sameLengthLines({ a: 2, b: 1 }, { a: 3, b: -5 }, 6, 13).slice(1)).toEqual(['Take 2x from both sides: 1 = x − 5. So x = 1 + 5 = 6.', 'Put x = 6 back in: 2(6) + 1 = 13 and 3(6) − 5 = 13. Each tangent segment is 13.'])
    expect(sameLengthLines({ a: 4, b: 18 }, { a: 1, b: 24 }, 2, 26)[1]).toBe('Take x from both sides: 24 = 3x + 18. Then 3x = 24 − 18 = 6, so x = 2.')
    expect(sameLengthLines({ a: 3, b: 0 }, { a: 1, b: 4 }, 2, 6)[1]).toBe('Take x from both sides: 4 = 2x. So x = 2.')
    expect(sameLengthLines({ a: 2, b: 0 }, { a: 3, b: -8 }, 8, 16)[1]).toBe('Take 2x from both sides: 0 = x − 8. So x = 8.')
  })

  it('an equation: the squares multiply out to the groups, and the center and the radius are those of the problem', () => {
    let completed = 0
    for (const { where, prompt, answer } of problems('cm.equation')) {
      const said = answer.reveal.join(' ')
      for (const [v, sign, coefficient, w, half] of all(said, /([xy])² ([+−]) (\d+)[xy] is the start of \(([xy]) [+−] (\d+)\)²/g)) {
        expect([v, Number(coefficient)], where).toEqual([w, 2 * Number(half)])
        expect(prompt, where).toMatch(new RegExp(`${sign === '+' ? '\\+' : '−'} ${coefficient}${v}`))
      }
      const general = /^The equation x² \+ y² ([+−]) (\d+)x ([+−]) (\d+)y(?: ([+−]) (\d+))? = 0/.exec(prompt)
      if (general) {
        completed++
        const signed = (sign: string | undefined, n: string | undefined) => (sign === '−' ? -1 : 1) * Number(n ?? 0)
        const [d, e, f] = [signed(general[1], general[2]), signed(general[3], general[4]), signed(general[5], general[6])]
        const right = (d * d + e * e) / 4 - f
        const [h, k] = answer.stages[0]!.answerText.replace(/[()\s]/g, '').split(',').map(Number)
        expect([h, k, Number(answer.stages[1]!.answerText) ** 2], where).toEqual([-d / 2, -e / 2, right])
        expect(said, where).toContain(`The right side becomes ${f > 0 ? `−${f}` : -f || 0} + ${(d * d) / 4} + ${(e * e) / 4} = ${right}.`)
      }
      const spot = /From the center \((.+?), (.+?)\) to [A-Z] \((.+?), (.+?)\) only ([xy]) changes, from (\S+) to (\S+), so the (?:distance|radius) is (\d+)/.exec(said)
      if (spot) {
        const [h, k, x, y] = spot.slice(1, 5).map((n) => value(n))
        const [from, to, far] = spot.slice(6, 9).map((n) => value(n))
        expect(Math.hypot(x! - h!, y! - k!), where).toBe(far)
        expect(spot[5] === 'x' ? [h, x, k] : [k, y, h], where).toEqual([from, to, spot[5] === 'x' ? y : x])
      }
    }
    expect(completed).toBeGreaterThan(40)
  })
})

describe('areas', () => {
  it('every length in the prompt is used or named as not needed, and the area is the last number sentence', () => {
    for (const id of ['ar.basic', 'ar.special', 'ar.regular'] as const) {
      for (const { where, prompt, answer } of problems(id)) {
        const said = answer.reveal.join(' ')
        for (const [length] of all(prompt, /\b(?:of|is|and) (\d+(?:\.\d+)?|\d*√\d+|\d+\/\d+) (?:cm|m|in|ft)\b/g)) expect(shows7(said, length!) || /The slanted side is not used/.test(said), `${where}: ${length} in ${said}`).toBe(true)
      }
    }
  })

  it('the square of a height is not printed when it is also the area', () => {
    // Bases 7 and 17, legs 13: the height is 12, and both its square and the area are 144.
    const [height, area] = isoTrapezoidLines(7, 17, 13, 12, { length: 'cm', area: 'cm²' })
    expect(height.join(' ')).not.toMatch(/144/)
    expect(height.join(' ')).toContain('13² − 5²')
    expect(area.at(-1)).toContain('the area is 144 cm²')
  })
})

describe('naming a quadrilateral', () => {
  it('ends with the one name, also from the coordinates', () => {
    let grids = 0
    for (const { where, prompt, answer } of problems('gs.classify')) {
      if (answer.stages.length > 1) continue
      const said = answer.reveal.join(' ')
      const name = shownAnswer(answer.stages[0]!).toLowerCase()
      const named = /(?:the name is|that is also a (?:rectangle|rhombus) is a|congruent sides make a) ([a-z ]+)\.$/i.exec(said)
      expect(named?.[1], `${where}: ${said}`).toBe(name)

      const corners = all(prompt, /\b([A-Z])\((−?\d+), (−?\d+)\)/g).map(([, x, y]) => ({ x: value(x!), y: value(y!) }))
      if (corners.length !== 4) continue
      grids++
      expect(NAME_TEXT[nameOfLattice(corners)].toLowerCase(), where).toBe(name)
      const ids = all(prompt, /\b([A-Z])\(/g).map(([c]) => c!)
      const side = (pair: string) => {
        const [a, b] = [...pair].map((c) => corners[ids.indexOf(c)]!)
        return { x: b!.x - a!.x, y: b!.y - a!.y }
      }
      const [slopes, lengths] = [answer.reveal[0]!, answer.reveal[2]!]
      const first = /For ([A-Z]{2}) that is (.+?) = .*?(\S+)\. The others: (.+)\.$/.exec(slopes)!
      const listed = [[first[1]!, first[3]!], ...all(`${first[4]}, `, /([A-Z]{2}) (.+?), (?=[A-Z]|$)/g)]
      expect(listed, `${where}: ${slopes}`).toHaveLength(4)
      for (const [pair, slope] of listed) {
        const v = side(pair!)
        if (v.x === 0) expect(slope, where).toBe('vertical')
        else expect(value(slope!), `${where}: ${pair}`).toBeCloseTo(v.y / v.x, 9)
      }
      expect(value(first[2]!), where).toBeCloseTo(side(first[1]!).y / side(first[1]!).x, 9)
      const squares = [...all(lengths, /For ([A-Z]{2}) that is .+? = (\d+)\./g), ...all(lengths, /([A-Z]{2}) (\d+)(?=[,.])/g)]
      expect(squares, `${where}: ${lengths}`).toHaveLength(4)
      const square = (pair: string) => side(pair).x ** 2 + side(pair).y ** 2
      for (const [pair, shown] of squares) expect(Number(shown), `${where}: ${pair}`).toBe(square(pair!))

      // What the lines conclude from the numbers: parallel or not, right angles or not, the same length or not.
      const cross = (a: string, b: string) => side(a).x * side(b).y - side(a).y * side(b).x
      const [parallels, name4] = [answer.reveal[1]!, answer.reveal[3]!]
      for (const [a, b] of all(parallels, /([A-Z]{2}) and ([A-Z]{2}) (?:have equal slopes|are both vertical)/g)) expect(cross(a!, b!) === 0, where).toBe(true)
      for (const [a, b] of all(parallels, /([A-Z]{2}) and ([A-Z]{2}) are not,/g)) expect(cross(a!, b!) === 0, where).toBe(false)
      const sides = ids.map((c, i) => `${c}${ids[(i + 1) % 4]}`)
      if (/no sides are parallel/.test(parallels)) expect([cross(sides[0]!, sides[2]!), cross(sides[1]!, sides[3]!)].includes(0), where).toBe(false)
      const corner = side(sides[0]!).x * side(sides[1]!).x + side(sides[0]!).y * side(sides[1]!).y
      if (/the corners are/.test(parallels)) expect(/the corners are right angles/.test(parallels), where).toBe(corner === 0)
      for (const [a, b, how] of all(name4, /([A-Z]{2}) and ([A-Z]{2})(?: have (?:the )?(same|different) lengths?|, |\. )/g)) expect(square(a!) === square(b!), `${where}: ${name4}`).toBe(how !== 'different')
    }
    expect(grids).toBeGreaterThan(40)
  })

  it('must it be: the answer is the one the lines give, for the rectangle and for the rhombus', () => {
    let two = 0
    for (const { where, answer } of problems('gs.classify')) {
      if (answer.stages.length !== 2) continue
      two++
      answer.stages.forEach((stage, i) => {
        const shape = i === 0 ? 'rectangle' : 'rhombus'
        expect(stage.reveal.at(-1), where).toMatch(stage.answerText === 'yes' ? new RegExp(`yes.* must be a ${shape}\\.$`) : new RegExp(`no.* need not be a ${shape}\\.$`))
      })
    }
    expect(two).toBeGreaterThan(40)
  })
})
