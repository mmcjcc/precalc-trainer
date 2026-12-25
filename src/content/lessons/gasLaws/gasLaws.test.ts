/** Chapter 14, first part: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { GAS_LAWS } from '.'
import { combinedDraft, type Sample } from './combined'
import { lawDraft, type Asked, type Known } from './law'

lessonContract(GAS_LAWS, {
  cardNumbers: { numbers: [273], reason: 'K = °C + 273 is the rule itself' },
})

describe('gas.law, by hand', () => {
  const draft = (known: Known, asked: Asked) => lawDraft('by hand', known, asked, 'Worked by hand.')
  it('Boyle: 2.50 L at 1.20 atm squeezed to 3.75 atm', () =>
    expectDraft(draft({ what: 'P', before: '1.20', after: '3.75', unit: 'atm' }, { what: 'V', before: '2.50', unit: 'L' }), { a: 'inverse', b: '0.800' }, { a: { gas_law_flipped: 'direct' }, b: { gas_law_flipped: '7.81' } }))
  it('Charles: 4.10 L at 26 °C cooled to −50 °C', () =>
    expectDraft(draft({ what: 'T', before: '26', after: '-50', unit: '°C' }, { what: 'V', before: '4.10', unit: 'L' }), { a: 'direct', b: '223', c: '3.06' }, { a: { gas_law_flipped: 'inverse' }, b: { gas_kelvin_subtracted: '-323' }, c: { gas_law_flipped: '5.50' } }))
  it('Gay-Lussac: 1.85 atm at 21 °C heated until 2.40 atm', () =>
    expectDraft(draft({ what: 'P', before: '1.85', after: '2.40', unit: 'atm' }, { what: 'T', before: '21', unit: '°C' }), { a: 'direct', b: '108' }, { a: { gas_law_flipped: 'inverse' }, b: { gas_kelvin_given: '381', gas_celsius_used: '27.2' } }))
  it('Avogadro: 6.30 L holds 0.250 mol and 0.140 mol more is added', () =>
    expectDraft(draft({ what: 'n', before: '0.250', after: '0.390', unit: 'mol', added: '0.140' }, { what: 'V', before: '6.30', unit: 'L' }), { a: 'direct', b: '9.83' }, { a: { gas_law_flipped: 'inverse' }, b: { gas_law_flipped: '4.04' } }))
  it('Charles: 755 mL at 38 °C warmed to 122 °C', () =>
    expectDraft(draft({ what: 'T', before: '38', after: '122', unit: '°C' }, { what: 'V', before: '755', unit: 'mL' }), { b: '395', c: '959' }, { b: { gas_kelvin_subtracted: '-151' }, c: { gas_celsius_used: '2420', gas_law_flipped: '594' } }))
  it('takes 273.15 as right too, and has no name for Celsius below zero', () => {
    const [, b, c] = draft({ what: 'T', before: '26', after: '-50', unit: '°C' }, { what: 'V', before: '4.10', unit: 'L' }).parts
    expect(gradePart(b!, { b: '223.15' }).verdict).toBe('correct')
    expect(c!.traps.map((t) => t.id)).toEqual(['gas_law_flipped'])
  })
})

describe('gas.combined, by hand', () => {
  const draft = (s: Sample) => combinedDraft(s, 'Worked by hand.')
  const atm = (text: string) => ({ text, unit: 'atm' as const })
  it('1.10 atm, 5.20 L, 24 °C to 0.640 atm and 98 °C', () => {
    const d = draft({ p1: atm('1.10'), v1: '5.20', volume: 'L', t1: '24', p2: atm('0.640'), t2: '98' })
    expectDraft(d, { a: '297', b: '11.2' }, { b: { gas_celsius_used: '36.5', gas_law_flipped: '7.15', gas_left_one_out: '8.94' } })
    // 5.20 × 0.640 ÷ 1.10 × 371 ÷ 297 = 3.779: the pressure ratio upside down
    expectDraft(d, {}, { b: { gas_law_flipped: '3.78' } })
    // Without the pressures it is 6.4956: a 5 after the third digit, and still 6.50 for everybody.
    expect(gradePart(d.parts[1]!, { b: '6.50' })).toMatchObject({ verdict: 'mistake', mistake: 'gas_left_one_out' })
  })
  it('2.30 atm, 1.45 L, 15 °C to 0.910 L and 142 °C', () => {
    const d = draft({ p1: atm('2.30'), v1: '1.45', volume: 'L', t1: '15', v2: '0.910', t2: '142' })
    expectDraft(d, { a: '288', b: '5.28' }, { b: { gas_celsius_used: '34.7', gas_law_flipped: '2.54', gas_left_one_out: '3.66' } })
    expectDraft(d, {}, { b: { gas_left_one_out: '3.31' } })
    // 2.30 × 0.910 ÷ 1.45 × 415 ÷ 288 = 2.080: the volume ratio upside down
    expectDraft(d, {}, { b: { gas_law_flipped: '2.08' } })
  })
  it('0.950 atm, 9.60 L, 31 °C to 1.62 atm and 7.62 L', () => {
    const d = draft({ p1: atm('0.950'), v1: '9.60', volume: 'L', t1: '31', p2: atm('1.62'), v2: '7.62' })
    expectDraft(d, { a: '304', b: '411', c: '138' }, { b: { gas_left_one_out: '518' }, c: { gas_kelvin_given: '411' } })
    expectDraft(d, {}, { b: { gas_left_one_out: '241' } })
    // 304 × 1.62 ÷ 0.950 × 9.60 ÷ 7.62 = 653.1: the volume ratio upside down
    expectDraft(d, {}, { b: { gas_law_flipped: '653' } })
  })
  it('745 mmHg, 325 mL, 22 °C to 1.42 atm and −41 °C', () => {
    const d = draft({ p1: { text: '745', unit: 'mmHg' }, v1: '325', volume: 'mL', t1: '22', p2: atm('1.42'), t2: '-41' })
    expectDraft(d, { a: '295', b: '176' }, { b: { gas_law_flipped: '285', gas_left_one_out: '224' } })
    // 745 mmHg is 0.98026 atm: 325 × 1.42 ÷ 0.98026 × 232 ÷ 295 = 370.2
    expectDraft(d, {}, { b: { gas_law_flipped: '370' } })
    expect(d.givens).toEqual(['1 atm = 760 mmHg (exact)'])
    expect(d.parts[1]!.nudge).toContain('mmHg')
  })
  it('3.35 L, 238 to 178 kPa, 29 to 172 °C: the volume that follows the pressure', () => {
    const kPa = (text: string) => ({ text, unit: 'kPa' as const })
    // 3.35 × 238 ÷ 178 × 445 ÷ 302 = 6.600; with 178 ÷ 238 it is 3.692
    const [, b] = draft({ p1: kPa('238'), v1: '3.35', volume: 'L', t1: '29', p2: kPa('178'), t2: '172' }).parts
    expect(gradePart(b!, { b: '6.60' }).verdict).toBe('correct')
    const grade = gradePart(b!, { b: '3.69' })
    expect(grade).toMatchObject({ verdict: 'mistake', mistake: 'gas_law_flipped' })
    expect(grade.message).toContain('follow the pressure')
  })
  it('a pressure asked in another unit than the one given: 1.10 atm at 24 °C in 5.20 L, squeezed to 3.10 L at 98 °C, in kPa', () =>
    // 1.10 × 101.3 × 5.20 ÷ 3.10 × 371 ÷ 297 = 233.5 kPa, worked by hand; without the temperatures 186.9
    expectDraft(draft({ p1: atm('1.10'), unit: 'kPa', v1: '5.20', volume: 'L', t1: '24', v2: '3.10', t2: '98' }), { b: '233' }, { b: { gas_left_one_out: '187' } }))
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

const PER_ATM: Record<string, number> = { atm: 1, kPa: 101.3, mmHg: 760 }
const LITERS: Record<string, number> = { L: 1, mL: 0.001 }

/** Every quantity of the prompt in the order it is told: what it is, and its size in atm, L, K or mol. */
interface Seen {
  what: 'P' | 'V' | 'T' | 'n'
  size: number
}
function told(text: string): Seen[] {
  return [...text.matchAll(/([−-]?\d+(?:\.\d+)?) (atm|kPa|mmHg|mL|L|°C|mol)(?![A-Za-z])/g)].map((m) => {
    const x = Number(m[1]!.replace('−', '-'))
    const unit = m[2]!
    if (unit === '°C') return { what: 'T', size: x + 273 }
    if (unit === 'mol') return { what: 'n', size: x }
    return PER_ATM[unit] ? { what: 'P', size: x / PER_ATM[unit] } : { what: 'V', size: x * LITERS[unit]! }
  })
}

/** P V / (n T) is the same before and after; what is never told did not change. */
function solve(p: PartsAnswer): Record<string, number | string> {
  const seen = told(p.prompt)
  const of = (what: Seen['what']) => seen.filter((s) => s.what === what).map((s) => s.size)
  const before: Record<string, number> = {}
  const after: Record<string, number> = {}
  let unknown = ''
  for (const what of ['P', 'V', 'T', 'n'] as const) {
    const sizes = of(what)
    before[what] = sizes[0] ?? 1
    if (sizes.length === 1) unknown = what
    after[what] = sizes[1] ?? before[what]
  }
  if (/ mol (?:of \w+ is blown in|more is let in)/.test(p.prompt)) after.n = before.n! + after.n!
  const power = { P: 1, V: 1, T: -1, n: -1 }[unknown]!
  const change = ['P', 'V', 'T', 'n'].filter((w) => w !== unknown).reduce((x, w) => x * (after[w]! / before[w]!) ** (w === 'P' || w === 'V' ? 1 : -1), 1)
  const now = before[unknown]! * (power === 1 ? 1 / change : change)
  after[unknown] = now
  const out: Record<string, number | string> = {}
  for (const part of p.parts) {
    if (part.kind === 'choice') out[part.id] = after.P! !== before.P! && after.V! !== before.V! ? 'inverse' : 'direct'
    else if (part.unit === 'K') out[part.id] = /old temperature/.test(part.ask!) ? before.T! : after.T!
    else if (part.unit === '°C') out[part.id] = now - 273
    else out[part.id] = now * (PER_ATM[part.unit!] ?? 1 / (LITERS[part.unit!] ?? 1))
  }
  return out
}
solveAgain(GAS_LAWS, 'gas.law', solve)
solveAgain(GAS_LAWS, 'gas.combined', solve)

// --- the same problems once more (they are drawn only once): what every one of them has to keep ---------------------

const each = (id: string, check: (p: PartsAnswer) => void) =>
  solveAgain(GAS_LAWS, id, (p) => {
    check(p)
    return solve(p)
  })

describe('says nothing about the direction of what is asked, which with the printed numbers would answer the first part', () => {
  const DIRECTIONS: Record<string, RegExp> = {
    'New volume': /shrink|stretch|swell|expand|squeez|push|pull|moves (?:in|out|up|down)|slides (?:in|out)|bigger|smaller/i,
    'New pressure': /drop|rise|fall|higher|lower|harder/i,
    'New temperature': /warm|heat|cool|cold|\bhot|oven|freez|\bsun/i,
    'New amount of gas': /blown in|let in\b(?! or)|let out|leak|more|less|\badd/i,
  }
  each('gas.law', (p) => expect(p.prompt).not.toMatch(DIRECTIONS[p.parts.at(-1)!.label]!))
})

describe('names every ratio that is turned over, and changes both things enough to matter', () => {
  each('gas.combined', (p) => {
    const seen = told(p.prompt)
    const ratio = (what: Seen['what']) => {
      const [before, after] = seen.filter((s) => s.what === what)
      return after ? after.size / before!.size : 1
    }
    for (const what of ['P', 'V'] as const) if (ratio(what) !== 1) expect(Math.abs(ratio(what) - 1), `${what} hardly changes: ${p.prompt}`).toBeGreaterThanOrEqual(0.1)
    const right = solve(p).b as number
    const part = p.parts[1]!
    // More pressure or volume makes the gas hotter; for a new pressure or volume the ratio goes the other way.
    for (const what of ['P', 'V'] as const) {
      if (ratio(what) === 1) continue
      const turned = part.unit === 'K' ? right / ratio(what) ** 2 : right * ratio(what) ** 2
      const digits = turned.toExponential(6)
      // An exact half: two ways to round it, so the kit gives it no name.
      if (/^5000/.test(digits.slice(4))) continue
      const typed = String(Number(part.unit === 'K' ? turned.toFixed(0) : turned.toPrecision(3)))
      if (part.unit === 'K' && Math.abs((turned % 1) - 0.5) < 1e-6) continue
      expect({ prompt: p.prompt, typed, verdict: gradePart(part, { b: typed }).verdict }).toEqual({ prompt: p.prompt, typed, verdict: 'mistake' })
    }
  })
})

// --- what the spec promises about the draws --------------------------------------------------------------------------

describe('the draws', () => {
  const drawn = (id: string, seeds: number) => {
    const t = GAS_LAWS.templates.find((x) => x.id === id)!
    return Array.from({ length: seeds }, (_, i) => drawLesson(t, GAS_LAWS, i + 1).drawn!)
  }
  const temperatures = (p: PartsAnswer) => told(p.prompt).filter((s) => s.what === 'T').map((s) => s.size)

  it('two temperatures are at least 40 degrees apart and never end in a 0 on the kelvin scale', () => {
    for (const id of ['gas.law', 'gas.combined'])
      for (const { answer } of drawn(id, 60)) {
        const T = temperatures(answer)
        for (const k of T) expect(k % 10).not.toBe(0)
        if (T.length === 2) expect(Math.abs(T[0]! - T[1]!)).toBeGreaterThanOrEqual(40)
      }
  })

  it('the table says what the prompt says', () => {
    for (const id of ['gas.law', 'gas.combined'])
      for (const { answer } of drawn(id, 60)) {
        const [figure] = answer.figures!
        if (figure?.kind !== 'table') throw new Error('expected a table')
        const cells = figure.spec.rows.flatMap((r) => r.slice(1)).filter((c) => !c.startsWith('?'))
        for (const cell of cells) expect(answer.prompt).toContain(cell.replace(' added', ''))
        expect(figure.spec.rows.flat().filter((c) => c.startsWith('?'))).toHaveLength(1)
      }
  })

  it('never names the relation or a law before she has chosen', () => {
    for (const { answer } of drawn('gas.law', 60)) expect(`${answer.prompt} ${answer.parts.map((p) => `${p.label} ${p.ask}`).join(' ')}`).not.toMatch(/direct|inverse|proportion|constant|Boyle|Charles|Lussac|Avogadro/i)
  })
})
