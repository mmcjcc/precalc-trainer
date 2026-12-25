import { calcPanels } from '@/content/calc'
import { makeRng, type Rng } from '@/content/rng'
import type { DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { checkParity, evalExpr } from '@/engine/parity'

export type BankFamily = 'abs' | 'root' | 'rational'

export type BankItem = {
  family: BankFamily
  /** f(x) in app syntax. */
  f: string
  /** f(−x) with every x replaced by (−x), unsimplified. */
  fNegX: string
  /** f(−x) simplified. */
  fNegXSimpl: string
  /** −f(x) simplified (the unsimplified form is always `-(f)`). */
  negF: string
  /** Friendly check values (CG-08), all positive; the generator draws one. */
  ks: readonly number[]
}

/** "+3", "-3" or "". */
const plus = (c: number): string => (c === 0 ? '' : c > 0 ? `+${c}` : `${c}`)
/** "+3x", "-x" or "" (`x` may be the bracket (-x)). */
const plusX = (k: number, x = 'x'): string => (k === 0 ? '' : `${k > 0 ? '+' : '-'}${Math.abs(k) === 1 ? '' : Math.abs(k)}${x}`)
/** "3x", "-x"; "3(-x)" with x = '(-x)'. */
const lead = (k: number, x = 'x'): string => plusX(k, x).replace(/^\+/, '')

/** A value the plug-in table can show without a calculator: halves, thirds, quarters and fifths at the most. */
function friendly(v: number | 'undef'): boolean {
  return v !== 'undef' && [1, 2, 3, 4, 5].some((d) => Math.abs(v * d - Math.round(v * d)) < 1e-9)
}

/**
 * Check values out of `ks` whose f(k) is a friendly number and not 0 (0 = −0 says nothing about even or odd). f(−k) exists
 * too, unless `lopsided`: then it must NOT exist, so that plugging in answers the domain question.
 */
function checkValues(f: string, ks: readonly number[], lopsided = false): number[] {
  return ks.filter((k) => {
    const [here, there] = [evalExpr(f, { x: k }), evalExpr(f, { x: -k })]
    return friendly(here) && here !== 0 && (there === 'undef') === lopsided
  })
}

/**
 * The hint for simplifying f(−x) when f is |ax + c|: there is no power in it, and "the bars drop the minus" would turn
 * |−2x + 3| into |2x + 3|. Null for every other f.
 */
export function insideBarsNudge(f: string): string | null {
  const m = /^abs\((\d*)\*?x[+-]\d+\)$/.exec(f.replace(/\s/g, ''))
  if (!m) return null
  const first = m[1] === '' || m[1] === '1' ? 'Take the parentheses off (−x) inside the bars.' : `Multiply ${m[1]} by (−x) inside the bars.`
  return `${first} The bars drop a minus only when it stands in front of everything inside them.`
}

type Draw = (rng: Rng) => BankItem

const small = [1, 2, 3] as const
/** c for which some whole number k makes c − k² a square, so that √(c − x²) has a check value. */
const CIRCLES = [2, 5, 8, 10, 13, 17, 18, 20, 25] as const

const DRAWS: readonly Draw[] = [
  // --- even
  (rng) => {
    const c = rng.int(-6, 6)
    const f = `abs(x)${plus(c)}`
    return { family: 'abs', f, fNegX: `abs(-x)${plus(c)}`, fNegXSimpl: f, negF: `-abs(x)${plus(-c)}`, ks: checkValues(f, [2, 3, 4, 5]) }
  },
  (rng) => {
    const c = rng.pick([0, 0, -3, -2, -1, 1, 2, 3])
    const f = `x*cbrt(x)${plus(c)}`
    return { family: 'root', f, fNegX: `(-x)*cbrt(-x)${plus(c)}`, fNegXSimpl: f, negF: `-x*cbrt(x)${plus(-c)}`, ks: [8] }
  },
  (rng) => {
    const f = `sqrt(${rng.pick(CIRCLES)}-x^2)`
    return { family: 'root', f, fNegX: f.replace('x', '(-x)'), fNegXSimpl: f, negF: `-${f}`, ks: checkValues(f, [1, 2, 3, 4]) }
  },
  (rng) => {
    const [n, c] = [rng.int(1, 5), rng.int(1, 9)]
    const f = `${n}/(x^2-${c})`
    return { family: 'rational', f, fNegX: `${n}/((-x)^2-${c})`, fNegXSimpl: f, negF: `-${f}`, ks: checkValues(f, small) }
  },
  (rng) => {
    const [a, b] = [rng.int(1, 5), rng.int(1, 9)]
    const f = `(x^2+${a})/(x^2-${b})`
    return { family: 'rational', f, fNegX: `((-x)^2+${a})/((-x)^2-${b})`, fNegXSimpl: f, negF: `-${f}`, ks: checkValues(f, small) }
  },
  // --- odd
  (rng) => {
    const k = rng.int(-5, 5)
    const f = `x*abs(x)${plusX(k)}`
    const minus = `-x*abs(x)${plusX(-k)}`
    return { family: 'abs', f, fNegX: `(-x)*abs(-x)${plusX(k, '(-x)')}`, fNegXSimpl: minus, negF: minus, ks: checkValues(f, [1, 2, 3, 4]) }
  },
  (rng) => {
    const m = rng.int(1, 5)
    const f = `${m === 1 ? '' : m}cbrt(x)`
    return { family: 'root', f, fNegX: f.replace('x', '-x'), fNegXSimpl: `-${f}`, negF: `-${f}`, ks: [8] }
  },
  (rng) => {
    const root = `sqrt(${rng.pick(CIRCLES)}-x^2)`
    return { family: 'root', f: `x*${root}`, fNegX: `(-x)*${root.replace('x', '(-x)')}`, fNegXSimpl: `-x*${root}`, negF: `-x*${root}`, ks: checkValues(root, [1, 2, 3, 4]) }
  },
  (rng) => {
    const f = `${rng.int(1, 5)}/x`
    return { family: 'rational', f, fNegX: f.replace('x', '(-x)'), fNegXSimpl: `-${f}`, negF: `-${f}`, ks: small }
  },
  (rng) => {
    const [n, c] = [rng.int(1, 4), rng.int(1, 9)]
    const f = `${lead(n)}/(x^2-${c})`
    return { family: 'rational', f, fNegX: `${lead(n, '(-x)')}/((-x)^2-${c})`, fNegXSimpl: `-${f}`, negF: `-${f}`, ks: checkValues(f, small) }
  },
  (rng) => {
    const [c, p] = [rng.intExcept(-6, 6, [0]), rng.pick(['', '^3'])]
    const f = `(x^2${plus(c)})/x${p}`
    return { family: 'rational', f, fNegX: `((-x)^2${plus(c)})/(-x)${p}`, fNegXSimpl: `-${f}`, negF: `-${f}`, ks: checkValues(f, small) }
  },
  // --- neither, the values differ
  (rng) => {
    const k = rng.intExcept(-5, 5, [0])
    const f = `abs(x)${plusX(k)}`
    return { family: 'abs', f, fNegX: `abs(-x)${plusX(k, '(-x)')}`, fNegXSimpl: `abs(x)${plusX(-k)}`, negF: `-abs(x)${plusX(-k)}`, ks: checkValues(f, [1, 2, 3]) }
  },
  (rng) => {
    const [a, c] = [rng.int(1, 4), rng.intExcept(-6, 6, [0])]
    const f = `abs(${lead(a)}${plus(c)})`
    // |−2x + 3| stays; |−2x − 3| is |2x + 3|.
    const minus = c > 0 ? `abs(${c}-${lead(a)})` : `abs(${lead(a)}${plus(-c)})`
    return { family: 'abs', f, fNegX: `abs(${lead(a, '(-x)')}${plus(c)})`, fNegXSimpl: minus, negF: `-${f}`, ks: checkValues(f, [1, 2, 3]) }
  },
  (rng) => {
    const c = rng.intExcept(-5, 5, [0])
    return { family: 'root', f: `cbrt(x)${plus(c)}`, fNegX: `cbrt(-x)${plus(c)}`, fNegXSimpl: `-cbrt(x)${plus(c)}`, negF: `-cbrt(x)${plus(-c)}`, ks: checkValues(`cbrt(x)${plus(c)}`, [8]) }
  },
  // --- neither, because the domain is lopsided
  (rng) => {
    const b = rng.intExcept(-5, 4, [0])
    const f = `sqrt(x${plus(b)})`
    return { family: 'root', f, fNegX: `sqrt((-x)${plus(b)})`, fNegXSimpl: b > 0 ? `sqrt(${b}-x)` : `sqrt(-x${b})`, negF: `-${f}`, ks: checkValues(f, [1, 2, 3, 4, 5, 6, 7, 8], true) }
  },
  (rng) => {
    const [n, b] = [rng.int(1, 5), rng.int(1, 5)]
    const f = `${n}/(x+${b})`
    return { family: 'rational', f, fNegX: `${n}/((-x)+${b})`, fNegXSimpl: `${n}/(${b}-x)`, negF: `-${f}`, ks: checkValues(f, [b], true) }
  },
]

/** One function from the seed. A draw with no friendly check value is drawn again. */
export function drawSpecial(rng: Rng): BankItem {
  for (;;) {
    const item = rng.pick(DRAWS)(rng)
    if (item.ks.length) return item
  }
}

/** −f(x) lines the student can match: the raw negation first, then the simplified form. */
export function negFLines(f: string, simplified: string): string[] {
  const raw = `-(${f})`
  return raw === simplified ? [raw] : [raw, simplified]
}

export const evenOddBankTemplate: TemplateDef = {
  id: 'evenOdd.special',
  title: 'Roots, absolute values, fractions',
  description: 'The same test for absolute values, roots and simple fractions. Look at the domain first: it must reach equally far on both sides of 0.',
  version: 3,
  knobs: [],
  generate(seed, knobs: DifficultyKnobs = {}): ProblemInstance {
    const rng = makeRng(seed)
    const item = drawSpecial(rng)
    const k = rng.pick(item.ks)
    const checked = checkParity(item.f, [k])
    const fk = evalExpr(item.f, { x: k })
    const domainHint =
      item.family === 'root' && item.f.startsWith('sqrt(x')
        ? ' Ask first: is f(−x) even defined where f(x) is?'
        : ''
    return {
      id: `evenOdd/evenOdd.special@3/${(seed >>> 0).toString(36)}`,
      moduleId: 'evenOdd',
      templateId: 'evenOdd.special',
      skill: 'evenOdd.special',
      genVersion: 3,
      seed,
      knobs,
      kind: 'evenOdd',
      title: 'Even, odd, or neither?',
      instructions:
        'Write f(−x) and −f(x). Ask first: is the domain symmetric about 0? Then compare the values at a number and its opposite.',
      statementText: `y = ${item.f}`,
      vars: ['x'],
      start: `y = ${item.f}`,
      canonical: [
        {
          text: `y = ${item.fNegX}`,
          tag: 'simplify',
          nudge: 'Replace every x with (−x). Keep the parentheses.' + domainHint,
          ruleCard: 'f-neg-x',
          stage: 'f(-x) written',
        },
        {
          text: `y = ${item.fNegXSimpl}`,
          tag: 'simplify',
          nudge: insideBarsNudge(item.f) ?? 'Simplify. Even powers and |·| drop the minus; odd roots and odd powers keep it.',
          ruleCard: 'simplify-neg',
          stage: 'f(-x) simplified',
        },
      ],
      answer: {
        type: 'parity',
        f: item.f,
        verdict: checked.verdict,
        reason: checked.reason,
        fNegX: [item.fNegX, item.fNegXSimpl],
        negF: negFLines(item.f, item.negF),
        k,
      },
      graph: {
        kind: 'function',
        f: item.f,
        extra: [
          { expr: item.fNegXSimpl, label: 'f(-x)', style: 'dashed', color: 'gold' },
          { expr: item.negF, label: '-f(x)', style: 'dotted', color: 'coral' },
        ],
        xDomain: [-8, 8],
      },
      calc: calcPanels({ family: 'even-odd', expr: item.f, checkValue: k }),
      check: { k, fk: typeof fk === 'number' ? fk : 0 },
      params: { f: item.f, family: item.family, verdict: checked.verdict, reason: checked.reason, k },
    }
  },
}
