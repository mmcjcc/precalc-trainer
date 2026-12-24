/** Partial fractions: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { FRACTIONS } from '.'
import { DECOMPOSE, decomposeDraft } from './decompose'

lessonContract(FRACTIONS)

const flat = (t: string): string => readPlain(t).replace(/\s+/g, '')
const formOf = (draft: PartsDraft): Extract<Part, { kind: 'choice' }> => draft.parts[0] as Extract<Part, { kind: 'choice' }>

/** The choice whose text reads like this, so a hand case names the form and not the id. */
function choose(draft: PartsDraft, text: string): string {
  const hit = formOf(draft).choices.find((c) => flat(c.text) === text.replace(/\s+/g, ''))
  if (!hit) throw new Error(`no choice reads ${text}: ${formOf(draft).choices.map((c) => flat(c.text)).join(' | ')}`)
  return hit.id
}

describe('pf.decompose, by hand', () => {
  it('(5x + 1)/((x − 1)(x + 2))', () => {
    const d = decomposeDraft({ kind: 'distinct', roots: [1, -2] }, [2, 3])
    expect(flat(d.display![0]!)).toBe('(5x+1)/((x-1)(x+2))')
    expectDraft(d, { a: choose(d, 'A/(x-1)+B/(x+2)'), b: '2; 3' }, { a: { pf_root_sign: choose(d, 'A/(x+1)+B/(x-2)') }, b: { pf_constants_swapped: '3; 2', pf_root_sign: '-4; 11' } })
  })
  it('(x + 7)/(x² − x − 6)', () => {
    const d = decomposeDraft({ kind: 'distinct', roots: [3, -2] }, [2, -1], 'expanded')
    expect(flat(d.display![0]!)).toBe('(x+7)/(x^2-x-6)')
    expectDraft(d, { a: choose(d, 'A/(x-3)+B/(x+2)'), b: '2; -1' }, { b: { pf_constants_swapped: '-1; 2', pf_root_sign: '-4; -9' } })
  })
  it('(3x + 5)/(x + 1)²', () => {
    const d = decomposeDraft({ kind: 'repeated', root: -1 }, [3, 2])
    expect(flat(d.display![0]!)).toBe('(3x+5)/((x+1)^2)')
    expectDraft(d, { a: choose(d, 'A/(x+1)+B/((x+1)^2)'), b: '3; 2' }, { a: { pf_repeated_missing: choose(d, 'A/(x+1)+B/(x+1)') }, b: { pf_constants_swapped: '2; 3', pf_repeated_constant: '3; 5' } })
  })
  it('(3x² + 2x + 2)/(x(x + 1)²)', () => {
    const d = decomposeDraft({ kind: 'repeated', root: -1, other: 0 }, [2, 1, -3])
    expect(flat(d.display![0]!)).toBe('(3x^2+2x+2)/(x(x+1)^2)')
    expectDraft(d, { a: choose(d, 'A/x+B/(x+1)+C/((x+1)^2)'), b: '2; 1; -3' }, { a: { pf_repeated_missing: choose(d, 'A/x+B/(x+1)+C/(x+1)') }, b: { pf_constants_swapped: '2; -3; 1' } })
  })
  it('(3x² + 2x − 1)/((x − 1)(x² + 1))', () => {
    const d = decomposeDraft({ kind: 'quadratic', root: 1, c: 1 }, [2, 1, 3])
    expect(flat(d.display![0]!)).toBe('(3x^2+2x-1)/((x-1)(x^2+1))')
    expectDraft(d, { a: choose(d, 'A/(x-1)+(Bx+C)/(x^2+1)'), b: '2; 1; 3' }, { a: { pf_linear_top_missing: choose(d, 'A/(x-1)+B/(x^2+1)') }, b: { pf_constants_swapped: '2; 3; 1' } })
  })
  it('one factor with the wrong sign has the same name as both', () => {
    const d = decomposeDraft({ kind: 'distinct', roots: [3, -2] }, [2, -1], 'expanded')
    for (const typed of ['A/(x+3)+B/(x-2)', 'A/(x+3)+B/(x+2)', 'A/(x-3)+B/(x-2)']) expectDraft(d, {}, { a: { pf_root_sign: choose(d, typed) } })
    // The card about finding constants belongs to the next part.
    expect(FRACTIONS.mistakes.pf_root_sign!.card).toBeUndefined()
  })
  it('B and C exchanged over a quadratic: both stand over the same factor', () => {
    const swap = (d: PartsDraft): string => d.parts[1]!.traps.find((t) => t.id === 'pf_constants_swapped')!.witness
    expect(swap(decomposeDraft({ kind: 'quadratic', root: 1, c: 1 }, [2, 1, 3]))).toMatch(/multiplied by x/)
    expect(swap(decomposeDraft({ kind: 'distinct', roots: [1, -2] }, [2, 3]))).toMatch(/factor/)
  })
  it('takes a fraction for a constant that is one, and never the letters themselves', () => {
    const part = decomposeDraft({ kind: 'distinct', roots: [1, -2] }, [2, 3]).parts[1]!
    expect(gradePart(part, { 'b.A': '4/2', 'b.B': '3' }).verdict).not.toBe('mistake')
    expect(gradePart(part, { 'b.A': '2', 'b.B': 'B' }).verdict).toBe('invalid')
  })
})

// --- solved again from the printed fraction ----------------------------------------------------------------------------

type Fn = (x: number) => number

/** A polynomial as it is printed, "3x^2+2x-1", or a product "(x-1)(x^2+1)", "x(x+1)^2", as a function of x. */
function reads(text: string): Fn {
  const js = text
    .replace(/\s+/g, '')
    .replace(/\^/g, '**')
    .replace(/(\d)(?=x|\()/g, '$1*')
    .replace(/\)(?=\()|\)(?=x)/g, ')*')
    .replace(/x(?=\()/g, 'x*')
    // JavaScript does not take a minus straight in front of a power.
    .replace(/(^|\()-/g, '$10-')
  return new Function('x', `return ${js}`) as Fn
}

/** Split "a/b" at the slash outside brackets, and drop the brackets of a whole side. */
function halves(text: string): [string, string] {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === '/' && depth === 0) return [unwrap(text.slice(0, i)), unwrap(text.slice(i + 1))]
  }
  throw new Error(`no fraction in ${text}`)
}
function unwrap(t: string): string {
  if (!t.startsWith('(') || !t.endsWith(')')) return t
  let depth = 0
  for (let i = 0; i < t.length - 1; i++) {
    depth += t[i] === '(' ? 1 : t[i] === ')' ? -1 : 0
    if (depth === 0) return t
  }
  return t.slice(1, -1)
}

/** Solve a small linear system by elimination with the largest pivot; null when the columns cannot tell the unknowns apart. */
function solve(rows: number[][]): number[] | null {
  const n = rows[0]!.length - 1
  const m = rows.map((r) => [...r])
  for (let c = 0; c < n; c++) {
    const best = m.slice(c).reduce((k, r, i) => (Math.abs(r[c]!) > Math.abs(m[k]![c]!) ? c + i : k), c)
    if (Math.abs(m[best]![c]!) < 1e-7) return null
    ;[m[c], m[best]] = [m[best]!, m[c]!]
    m.forEach((r, i) => {
      if (i === c) return
      const k = r[c]! / m[c]![c]!
      r.forEach((v, j) => (r[j] = v - k * m[c]![j]!))
    })
  }
  // Rows left over must hold too: that is what makes a wrong form fail.
  if (m.slice(n).some((r) => Math.abs(r[n]!) > 1e-6)) return null
  return m.slice(0, n).map((r, i) => r[n]! / r[i]!)
}

/**
 * The tops of a choice as columns: "A/(x-1)+(Bx+C)/(x^2+1)" is A with 1/(x − 1), B with x/(x² + 1), C with 1/(x² + 1). The
 * constants are found by asking for equality at many points, so the form that works is found by trying all four.
 */
function columns(form: string): Fn[] {
  const pieces: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i <= form.length; i++) {
    if (form[i] === '(') depth++
    else if (form[i] === ')') depth--
    else if (i === form.length || (form[i] === '+' && depth === 0)) {
      pieces.push(form.slice(from, i))
      from = i + 1
    }
  }
  return pieces.flatMap((piece) => {
    const [top, bottom] = halves(piece)
    const under = reads(bottom)
    return /x/.test(top) ? [(x: number) => x / under(x), (x: number) => 1 / under(x)] : [(x: number) => 1 / under(x)]
  })
}

function solvedForm(p: PartsAnswer): { id: string; constants: number[] } {
  const [top, bottom] = halves(flat(p.display![0]!)).map(reads) as [Fn, Fn]
  const points = [0.31, 1.27, -0.73, 2.45, -2.61, 5.17, -5.39, 8.3]
  const working = (p.parts[0] as Extract<Part, { kind: 'choice' }>).choices.flatMap((c) => {
    const cols = columns(flat(c.text))
    const constants = solve(points.map((x) => [...cols.map((f) => f(x)), top(x) / bottom(x)]))
    return constants ? [{ id: c.id, constants }] : []
  })
  // (Ax + B)/(x − 1) + (Cx + D)/(x + 2) has more letters than one fraction can fix, so it never comes out as a solution.
  expect(working.map((w) => w.id), flat(p.display![0]!)).toHaveLength(1)
  return working[0]!
}

solveAgain(FRACTIONS, 'pf.decompose', (p) => {
  const { id, constants } = solvedForm(p)
  return { a: id, b: constants.map((c) => Math.round(c * 1e6) / 1e6) }
})

let drawn: ReturnType<typeof sweep> | undefined
/** Some problems, drawn once for the two tests below. */
const some = (): ReturnType<typeof sweep> => (drawn ??= sweep(FRACTIONS, DECOMPOSE, 120))

it('the note never sends her to a value of x that divides by zero, and x stands in front of the other factors', () => {
  for (const { seed, answer } of some().seen) {
    expect(answer.parts[1]!.wrongNote, `seed ${seed}`).not.toMatch(/\b(?:zero or one|x = )/)
    expect(answer.parts[1]!.wrongNote).toMatch(/makes no denominator zero/)
    const written = [answer.display![0]!, ...answer.parts.flatMap((p) => p.reveal)].map(flat).join(' ')
    expect(written, `seed ${seed}`).not.toMatch(/\)x(?![\^\d])/)
  }
}, 600_000)

// --- the choices, looked at without the problem -------------------------------------------------------------------------

it('no feature of the right form stands out among the four choices', () => {
  const { seen } = some()
  const rank = { longest: 0, shortest: 0, first: 0 }
  for (const { answer } of seen) {
    const part = answer.parts[0] as Extract<Part, { kind: 'choice' }>
    const length = (id: string): number => flat(part.choices.find((c) => c.id === id)!.text).length
    const sizes = part.choices.map((c) => length(c.id))
    // The sign twin of the right form is as long as it is, so length alone never settles the choice.
    expect(sizes.filter((s) => s === length('right')).length).toBeGreaterThanOrEqual(2)
    if (length('right') === Math.max(...sizes)) rank.longest++
    if (length('right') === Math.min(...sizes)) rank.shortest++
    if (part.choices[0]!.id === 'right') rank.first++
  }
  expect(rank.first / seen.length).toBeLessThan(0.4)
}, 600_000)
