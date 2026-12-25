/**
 * The worked lines of a quantum-number part, read back: every range, count and difference has to be the one of the problem
 * on the screen, and the first part of an allowed-set question must not answer the second.
 */
import { describe, expect, it, vi } from 'vitest'
import { generateProblem } from '@/content'
import { lineFaults, shownAnswer } from '@/content/explain.testkit'
import type { QuantumAnswer } from '@/content/types'
import { answerLeaks, breaks, loose, parsePair } from './facts'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 90_000 })
const SEEDS = 400
const TYPES = ['qn.meaning', 'qn.allowed', 'qn.count', 'qn.name', 'qn.shapes', 'qn.pauli'] as const

const int = (s: string) => Number(s.replace('−', '-'))
const problems = (id: string) =>
  Array.from({ length: SEEDS }, (_, seed) => {
    const answer = generateProblem('quantumNumbers', id, seed + 1).answer as QuantumAnswer
    return { where: `${id}/${seed + 1}`, answer }
  })

/** "l can only be 0", "l can be 0 or 1", "ml goes from −2 to 2" with numbers in them. */
const RANGE = /\b(l|ml) (?:can only be (−?\d+)|can be (−?\d+) or (−?\d+)(?! or)|goes from (−?\d+) to (−?\d+))/g
function ranges(text: string): { of: string; lo: number; hi: number }[] {
  return [...text.matchAll(RANGE)].map((m) => {
    const ends = [m[2] ?? m[3] ?? m[5]!, m[2] ?? m[4] ?? m[6]!]
    return { of: m[1]!, lo: int(ends[0]!), hi: int(ends[1]!) }
  })
}

describe.each(TYPES)('%s', (id) => {
  it('one to four plain lines a part, the last one with the answer', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      for (const stage of answer.stages) {
        const last = loose(stage.reveal[stage.reveal.length - 1]!)
        expect(last, where).toContain(loose(shownAnswer(stage)))
      }
    }
  })

  it('every range and every number is the one of the problem', () => {
    let read = 0
    for (const { where, answer } of problems(id)) {
      for (const { check, reveal } of answer.stages) {
        const text = reveal.join('\n')
        const n = 'n' in check ? check.n : undefined
        const l = 'l' in check ? check.l : undefined
        for (const r of ranges(text)) {
          read++
          if (r.of === 'l') expect([r.lo, r.hi], `${where}\n${text}`).toEqual([0, n! - 1])
          else expect([r.lo, r.hi], `${where}\n${text}`).toEqual([0 - (l ?? 0), l ?? 0])
        }
        for (const m of text.matchAll(/(?:With|here|Here) (n|l|ml) = (−?\d+)/g)) {
          read++
          expect(int(m[2]!), `${where}\n${text}`).toBe((check as unknown as Record<string, number>)[m[1]!])
        }
        for (const m of text.matchAll(/(\d)([spdf])\b/g)) {
          const letter = 'spdf'.indexOf(m[2]!)
          read++
          expect(int(m[1]!), `${where}\n${text}`).toBe(n ?? 1)
          if (check.kind === 'name' || check.kind === 'read-l' || check.kind === 'read-n' || check.kind === 'read-ml' || check.kind === 'nl-electrons') expect(letter <= l!, `${where}\n${text}`).toBe(true)
        }
      }
    }
    if (id === 'qn.allowed' || id === 'qn.count' || id === 'qn.name') expect(read).toBeGreaterThan(SEEDS)
  })
})

it('a count is orbitals first, then two electrons in each', () => {
  let seen = 0
  for (const { where, answer } of problems('qn.count')) {
    const [stage] = answer.stages
    const { check, reveal } = stage!
    const text = `${where}\n${reveal.join('\n')}`
    const orbitals = 'l' in check ? 2 * check.l + 1 : 'n' in check ? check.n ** 2 : 1
    const doubled = /(\d+) × 2 = (\d+) electrons/.exec(text)
    if (check.kind === 'sub-electrons' || check.kind === 'nl-electrons' || check.kind === 'shell-electrons') {
      seen++
      expect(doubled && [Number(doubled[1]), Number(doubled[2])], text).toEqual([orbitals, 2 * orbitals])
    }
    const sum = /(\d+(?: \+ \d+)+) = (\d+)/.exec(text)
    if (sum) {
      const terms = sum[1]!.split(' + ').map(Number)
      expect(terms, text).toEqual(terms.map((_, l) => 2 * l + 1))
      expect(Number(sum[2]), text).toBe(orbitals)
      if ('n' in check) expect(terms.length, text).toBe(check.n)
    }
  }
  expect(seen).toBeGreaterThan(50)
})

it('the first part of an allowed set answers only its own question', () => {
  const openings = new Set<string>()
  for (const { where, answer } of problems('qn.allowed')) {
    const [decision, second] = answer.stages
    const check = decision!.check
    if (check.kind !== 'allowed') throw new Error(where)
    const text = decision!.reveal.join('\n')
    expect(answerLeaks(text, shownAnswer(second!)), `${where}\n${text}`).toBe(false)
    expect(text, where).not.toMatch(/\b\d[spdf]\b|sublevel|out of range/)
    const why = breaks(check.n, check.l, check.ml, check.ms2)
    if (!why) continue
    // The same words whichever number is out, so the lines do not point at one.
    openings.add(text.replace(/= [+−]?\d(?:\/2)?/g, '= #'))
    const said = second!.reveal.join('\n')
    const wrong = { n: `n = ${check.n}`, l: `l = ${check.l}`, ml: `ml = ${String(check.ml).replace('-', '−')}`, ms: 'ms = ' }[why]
    expect(said, where).toContain(`here ${wrong}`)
  }
  expect(openings.size).toBe(1)
})

it('each pair differs in the number its line names, and the last pair in none', () => {
  let seen = 0
  for (const { where, answer } of problems('qn.pauli')) {
    const [stage] = answer.stages
    if (stage!.check.kind !== 'pair') continue
    seen++
    const lines = stage!.reveal
    expect(lines.map((line) => line.split(': ')[0]).sort(), where).toEqual(stage!.choices!.map((c) => c.text).sort())
    lines.forEach((line, i) => {
      const [a, b] = parsePair(line.split(': ')[0]!)!
      const differs = /: (n|l|ml|ms) differs, (\S+) and (\S+)\.$/.exec(line)
      if (i === lines.length - 1) return expect({ ...a }, line).toEqual({ ...b })
      const values = { n: [a.n, b.n], l: [a.l, b.l], ml: [a.ml, b.ml], ms: [a.ms2, b.ms2] }[differs![1] as 'n' | 'l' | 'ml' | 'ms']
      const said = differs!.slice(2).map((s) => (differs![1] === 'ms' ? (s.startsWith('+') ? 1 : -1) : int(s)))
      expect(said, line).toEqual(values)
      expect(values[0], line).not.toBe(values[1])
    })
  }
  expect(seen).toBeGreaterThan(100)
})
