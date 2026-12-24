import { describe, expect, it, vi } from 'vitest'
import type { ErrorPatternId } from '@/shared/types'
import { makeRng } from '../rng'
import { fixed, frac, piTimes, poly, pretty, radical, toFigs } from './format'
import { entriesOf, gradePart, showAnswer } from './grade'
import type { Part, PartGrade } from './types'

/**
 * The two worst bugs, hunted with random numbers: a right answer refused, and a wrong one accepted. What is right here is
 * worked out by plain arithmetic, not by the reader being tested.
 */

// Hundreds of random problems in one test: a busy computer needs longer than one ordinary test may take.
vi.setConfig({ testTimeout: 120_000 })

const base = { id: 'a', label: 'Answer', hint: '', nudge: '', ruleCard: 'any.card', reveal: [], wrongNote: 'Look again.', traps: [] }
const part = (p: object) => ({ ...base, ...p }) as unknown as Part
const grade = (p: Part, text: string): PartGrade => gradePart(p, entriesOf(p, text))

describe('exact numbers', () => {
  const rng = makeRng(11)
  const draw = (): { text: string; size: number } => {
    const n = rng.intExcept(-30, 30, [0])
    const d = rng.int(1, 12)
    const m = rng.pick([2, 3, 5, 6, 7, 10, 8, 12])
    switch (rng.int(0, 2)) {
      case 0:
        return { text: frac(n, d), size: n / d }
      case 1:
        return { text: radical(n, m, d), size: (n / d) * Math.sqrt(m) }
      default:
        return { text: piTimes(n, d), size: (n / d) * Math.PI }
    }
  }
  it('every spelling of the answer is right, and any other number is not', () => {
    const drawn = Array.from({ length: 160 }, draw)
    for (const a of drawn) {
      const p = part({ kind: 'exact', answer: a.text })
      for (const typed of [a.text, showAnswer(p), pretty(a.text), a.text.replace(/√(\d+)/, 'sqrt($1)').replace('π', 'pi'), ` x = ${a.text} `, a.text.replace('-', '−')])
        expect(grade(p, typed).verdict, `${typed} for ${a.text}`).toBe('correct')
      for (const b of drawn) {
        if (Math.abs(a.size - b.size) < 1e-9) continue
        expect(grade(p, b.text).verdict, `${b.text} for ${a.text}`).toBe('wrong')
      }
      // Its own sign flipped, and one more.
      expect(grade(p, a.text.startsWith('-') ? a.text.slice(1) : `-${a.text}`).verdict, `−(${a.text})`).toBe('wrong')
    }
  })
})

describe('rounded numbers', () => {
  it('right at the asked place, and never a unit away without slack', () => {
    const rng = makeRng(12)
    for (let k = 0; k < 400; k++) {
      const places = rng.int(0, 4)
      const value = (rng.next() - 0.5) * 10 ** rng.int(0, 5)
      const unit = 10 ** -places
      const edge = Math.abs((Math.abs(value) / unit) % 1 - 0.5)
      if (edge < 0.01) continue
      const p = part({ kind: 'decimal', answer: fixed(value, places), value, places })
      expect(grade(p, fixed(value, places)).verdict, `${value} to ${places}`).toBe('correct')
      expect(grade(p, fixed(value, places + 2)).verdict, `${value}, more places`).toBe('correct')
      expect(grade(p, String(value)).verdict, `${value} in full`).toBe('correct')
      for (const off of [-3, -2, -1, 1, 2, 3]) expect(grade(p, fixed(value + off * unit, places)).verdict, `${value} to ${places}, off by ${off}`).not.toBe('correct')
      const slack = { ...p, slack: 1 } as Part
      expect(grade(slack, fixed(value + unit, places)).verdict).toBe('correct')
      expect(grade(slack, fixed(value + 2 * unit, places)).verdict).not.toBe('correct')
    }
  })
  it('the same to so many figures, at any size', () => {
    const rng = makeRng(13)
    for (let k = 0; k < 400; k++) {
      const figs = rng.int(2, 4)
      const value = rng.sign() * (1 + 8.9 * rng.next()) * 10 ** rng.int(-14, 14)
      const p = part({ kind: 'decimal', answer: toFigs(value, figs), value, figs })
      const unit = 10 ** (Math.floor(Math.log10(Math.abs(value))) - figs + 1)
      if (Math.abs((Math.abs(value) / unit) % 1 - 0.5) < 0.01) continue
      expect(grade(p, toFigs(value, figs)).verdict, `${value} to ${figs}`).toBe('correct')
      expect(grade(p, value.toExponential(figs + 2)).verdict).toBe('correct')
      expect(grade(p, (value + 3 * unit).toExponential(figs + 1)).verdict, `${value} off by three`).not.toBe('correct')
      expect(grade(p, toFigs(value * 10, figs)).verdict).toBe('wrong')
      expect(grade(p, toFigs(-value, figs)).verdict).toBe('wrong')
    }
  })
  it('a slip is found at every length she might round it to, unless that is the right answer too', () => {
    const rng = makeRng(14)
    for (let k = 0; k < 300; k++) {
      const value = 10 + 80 * rng.next()
      const wrong = value * rng.pick([2, 0.5, 1.4])
      const p = part({ kind: 'decimal', answer: fixed(value, 2), value, places: 2, traps: [{ id: 'x' as ErrorPatternId, answer: fixed(wrong, 2), value: wrong, witness: 'w' }] })
      for (const places of [0, 1, 2, 3, 5]) if ((places > 0 || wrong > 11) && Math.abs((wrong * 10 ** places) % 1 - 0.5) > 0.01) expect(grade(p, fixed(wrong, places)).verdict, `${wrong} at ${places}`).toBe('mistake')
    }
  })
})

describe('formulas', () => {
  it('a rearranged polynomial is right, and one changed number is not', () => {
    const rng = makeRng(15)
    for (let k = 0; k < 60; k++) {
      const c = [rng.intExcept(-6, 6, [0]), rng.int(-9, 9), rng.int(-9, 9)] as const
      const p = part({ kind: 'expression', answer: poly(c), vars: ['x'] })
      expect(grade(p, `${c[2]} + ${c[1]}x + ${c[0]}x²`).verdict).toBe('correct')
      expect(grade(p, `x(${c[0]}x + ${c[1]}) + ${c[2]}`).verdict).toBe('correct')
      const at = rng.int(0, 2)
      const off = c.map((n, i) => (i === at ? n + rng.sign() : n))
      expect(grade(p, poly(off)).verdict, `${poly(off)} for ${poly(c)}`).toBe('wrong')
    }
  })
  it('the same for equations of circles', () => {
    const rng = makeRng(16)
    for (let k = 0; k < 40; k++) {
      const [h, j, r] = [rng.int(-6, 6), rng.int(-6, 6), rng.int(1, 9)]
      const p = part({ kind: 'equation', answer: `(x - ${h})^2 + (y - ${j})^2 = ${r * r}`, vars: ['x', 'y'] })
      expect(grade(p, `x² + y² + ${-2 * h}x + ${-2 * j}y + ${h * h + j * j - r * r} = 0`).verdict, `${h} ${j} ${r}`).toBe('correct')
      expect(grade(p, `(x - ${h})^2 + (y - ${j})^2 = ${r * r + 1}`).verdict).toBe('wrong')
      expect(grade(p, `(x - ${h + 1})^2 + (y - ${j})^2 = ${r * r}`).verdict).toBe('wrong')
      if (r !== 1) expect(grade(p, `(x - ${h})^2 + (y - ${j})^2 = ${r}`).verdict).toBe('wrong')
    }
  })
})

describe('polar points', () => {
  it('every name of the point is right, and its reflections are not', () => {
    const rng = makeRng(17)
    for (let k = 0; k < 80; k++) {
      const r = rng.int(1, 9)
      const n = rng.int(-11, 23)
      const p = part({ kind: 'point', as: 'polar', answer: [String(r), piTimes(n, 12)] })
      for (const turns of [-2, -1, 0, 1, 2]) {
        const angle = piTimes(n + 12 * turns, 12)
        const size = turns % 2 === 0 ? r : -r
        expect(grade(p, `(${size}, ${angle})`).verdict, `(${size}, ${angle}) for (${r}, ${n}π/12)`).toBe('correct')
        expect(grade(p, `(${size}, ${15 * (n + 12 * turns)}°)`).verdict).toBe('correct')
        expect(grade(p, `(${-size}, ${angle})`).verdict).toBe('wrong')
        expect(grade(p, `(${size}, ${piTimes(n + 1 + 12 * turns, 12)})`).verdict).toBe('wrong')
      }
    }
  })
})
