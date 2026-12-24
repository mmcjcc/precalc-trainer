/**
 * What the generators say has to be true. Every worked line, hint, note and rule card is read for plain-number
 * equalities, and each is worked out: this is the test that would have caught "−2² = 4" and "−6² − 4·1·13 = −16".
 * The same sweep refuses signs that run together ("x^2 − −2x", "+ −7"), text about one student or one worksheet, and
 * a sentence that ends twice.
 */
import { describe, expect, it } from 'vitest'
import { MODULES } from '@/content'
import { ERROR_PATTERNS } from '@/engine'
import { LESSONS } from '@/shared/lessons'
import { mathWords } from '@/shared/mathText'
import { falseEqualities, plainValue } from './arithmetic'

const HEAVY = 600_000
const SEEDS = 10

describe('reading a number sentence', () => {
  it.each([
    ['−6² − 4·1·13', -88],
    ['(−6)² − 4·1·13', -16],
    ['8 ÷ 2/5', 0.8],
    ['8 ÷ (2/5)', 20],
    ['2(3)^2 + √16', 22],
    ['−3/2', -1.5],
    ['−33 1/3', -100 / 3],
  ])('%s is %d', (text, value) => {
    expect(plainValue(text)).toBeCloseTo(value, 9)
  })

  it('finds a planted false line and leaves a true one, or one with a letter in it, alone', () => {
    expect(falseEqualities('The discriminant is -6² − 4·1·13 = -16 = −16.')).toHaveLength(1)
    expect(falseEqualities('Two opposite numbers square to the same thing (2² = −2² = 4), and that is why.')).not.toEqual([])
    expect(falseEqualities('so BA = 12 ÷ 3/5 = 20. Then 3x + 8 = 20')).toHaveLength(1)
    for (const fine of ['The discriminant is (−6)² − 4·1·13 = −16.', 'f(2) = 4 and g(2) = −1, so (f/g)(2) = 4 / (−1) = −4.', 'Shift right 2: 2x − 4 = 2(x − 2).', '52.92 ÷ 26.98 = 1.96', 'A = 37 = 17 protons + 20 neutrons', 'A = (287)(143.5) = 41,184.5 square feet']) {
      expect(falseEqualities(fine), fine).toEqual([])
    }
  })
})

/** The fields a student reads. `text` and `answerText` hold typed answers and slips, which may well be false. */
const READ = new Set(['reveal', 'nudge', 'witness', 'why', 'body', 'example', 'lesson', 'note', 'rightNote', 'wrongNote', 'hint', 'formatHint', 'ask', 'prompt', 'instructions', 'title', 'label', 'description', 'blurb', 'caution', 'keys'])
/** An example line shows the slip first, marked ✗: that half is false on purpose. */
const honest = (key: string, text: string) => (key === 'example' && text.includes('✗') ? '' : text)

function read(value: unknown, key: string, seen: (key: string, text: string) => void): void {
  if (typeof value === 'string') {
    if (READ.has(key)) seen(key, value)
  } else if (Array.isArray(value)) {
    for (const item of value) read(item, key, seen)
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) if (k !== 'params' && k !== 'graph' && k !== 'sketch') read(v, k, seen)
  }
}

const RUN_TOGETHER = /[+−-] ?[−-](?=\d)|\+−(?! )/
/** Text about one student instead of to the reader (△SHE is a triangle), and phrases that say nothing. */
const NOT_TO_YOU = /\b(?:[Ss]he|[Hh]er|[Hh]ers|[Hh]erself)\b|\b[Tt]he student\b(?! tickets?\b)|\btop of the worksheet\b|\b[Tt]he textbook\b|\blosers?\b|\bThe figure is there\b/
/** "That gives 10..": a full stop after a decimal point, or two full stops. */
const TWO_STOPS = /[^.]\.\.(?!\.)/

/** The lessons of the parts kit write their math as TeX; their own tests work every line out again (parts/worked.ts). */
const KIT = new Set<string>(LESSONS.map((l) => l.id))

describe('every generated sentence', () => {
  it(`says only true equalities, with its signs apart, over ${SEEDS} seeds of every type`, { timeout: HEAVY }, () => {
    const bad: string[] = []
    const check = (where: string, kit = false) => (key: string, raw: string) => {
      const text = kit ? mathWords(raw) : raw
      const said = honest(key, text)
      const wrong = kit ? [] : falseEqualities(said)
      if (wrong.length) bad.push(`${where} ${key}: ${wrong[0]}`)
      if (['reveal', 'why', 'nudge'].includes(key) && RUN_TOGETHER.test(said)) bad.push(`${where} ${key}: signs run together: ${text}`)
      if (NOT_TO_YOU.test(text)) bad.push(`${where} ${key}: not said to the reader: ${text}`)
      if (TWO_STOPS.test(text)) bad.push(`${where} ${key}: two full stops: ${text}`)
    }
    for (const mod of MODULES) {
      if (mod.id.startsWith('rw')) continue
      const kit = KIT.has(mod.id)
      read({ blurb: mod.blurb, cards: mod.ruleCards }, 'module', check(mod.id, kit))
      for (const t of mod.templates) {
        read({ title: t.title, description: t.description }, 'template', check(t.id, kit))
        for (let seed = 1; seed <= SEEDS; seed++) read(t.generate(seed, {}), '', check(`${t.id}/${seed}`, kit))
      }
    }
    for (const [id, pattern] of Object.entries(ERROR_PATTERNS)) if (!id.startsWith('rw_')) read(pattern, '', check(id))
    expect(bad.slice(0, 20)).toEqual([])
  })
})
