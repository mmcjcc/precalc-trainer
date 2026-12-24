/**
 * The calculator steps of Unit 3 and of the trig equations, read back key by key and worked out: whoever types them
 * gets this problem's answer. The reader below knows only the keys, not the app syntax they were made from.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { ProblemInstance } from '@/content/types'
import { nspireText, tiKeys } from './calc'

const HEAVY = 240_000

/** The value of a line of TI-84 home-screen keys, in Classic mode (► does nothing there). */
function pressTi(keys: string, mem: { x?: number; k?: number } = {}): number {
  let js = keys
    .replace(/2nd ÷ \(e\)/g, ' E ')
    .replace(/ALPHA \( \(K\)/g, ' K ')
    .replace(/X,T,θ,n/g, ' X ')
    .replace(/►/g, ' ')
    // (−) 2 ^ X is −(2^X) on the calculator. JavaScript refuses -2 ** x, so the sign becomes a factor.
    .replace(/(÷ )?\(−\)/g, (_m, divide?: string) => (divide ? '÷ -' : ' -1*'))
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/(LN|LOG|SIN|COS|TAN)\(/g, ' $1(')
    .replace(/√(\d+)/g, ' Math.sqrt($1)')
    .replace(/\)²/g, ')**2')
  // The calculator multiplies where two values stand side by side.
  js = js.replace(/([\dEKX)])\s+(?=[(EKXLSCTM])/g, '$1*').replace(/([\d)])\(/g, '$1*(')
  if (/[^\d\s.()+\-*/A-Za-z]/.test(js)) throw new Error(`a key the reader does not know: ${keys}`)
  const run = new Function('LN', 'LOG', 'SIN', 'COS', 'TAN', 'E', 'K', 'X', `return ${js}`) as (...a: unknown[]) => number
  return run(Math.log, Math.log10, Math.sin, Math.cos, Math.tan, Math.E, mem.k, mem.x)
}

/** The keys up to the first ENTER, without the store. */
const typed = (keys: string) => keys.split(' → ')[0]!

function all(p: ProblemInstance): string {
  return [...p.calc.ti84, ...p.calc.nspire].flatMap((s) => [s.title, s.keys, s.why ?? '', s.caution ?? '']).join('\n')
}

describe('app syntax as keys', () => {
  it.each([
    ['ln(270/180)/3', 'LN( 270 ÷ 180 ) ÷ 3'],
    ['5000*(1 + 0.05/12)^(12*3)', '5000 × ( 1 + 0.05 ÷ 12 ) ^ ( 12 × 3 )'],
    ['e^(2x) - 5e^x + 6', '2nd ÷ (e) ^ ( 2 X,T,θ,n ) ► − 5 × 2nd ÷ (e) ^ X,T,θ,n ► + 6'],
    ['log_2(x) + log_2(x - 6)', '( LOG( X,T,θ,n ) ÷ LOG( 2 ) ) + ( LOG( X,T,θ,n − 6 ) ÷ LOG( 2 ) )'],
    ['-3/2', '(−) 3 ÷ 2'],
  ])('%s', (expr, keys) => {
    expect(tiKeys(expr)).toBe(keys)
  })

  it('the TI-Nspire takes the base after a comma', () => {
    expect(nspireText('log_2(x - 6)*3')).toBe('log(x−6,2)·3')
    expect(nspireText('log(20)')).toBe('log(20,10)')
  })
})

describe('the keys give the answer', () => {
  it('lf.decimal: both ways of typing the logarithm, over 300 seeds; the exact types have no steps', { timeout: HEAVY }, () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = generateProblem('logForms', 'lf.decimal', seed)
      if (p.answer.type !== 'logForms') throw new Error('not logForms')
      for (const step of p.calc.ti84) {
        expect(pressTi(typed(step.keys)).toFixed(p.answer.places), `${p.statementText}: ${step.keys}`).toBe(Number(p.answer.answerText).toFixed(p.answer.places))
      }
      expect(all(p), p.id).not.toMatch(/NaN|undefined/)
    }
    expect(generateProblem('logForms', 'lf.value', 1).calc.ti84).toEqual([])
    expect(generateProblem('logForms', 'lf.convert', 1).calc.ti84).toEqual([])
  })

  it.each(['em.interest', 'em.halflife', 'em.growth'])('%s: one line for every rounded part, over 300 seeds', { timeout: HEAVY }, (template) => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = generateProblem('expModels', template, seed)
      if (p.answer.type !== 'expModels') throw new Error('not expModels')
      const parts = p.answer.stages.filter((s) => s.kind === 'decimal')
      expect(p.calc.ti84, p.id).toHaveLength(parts.length)
      let k: number | undefined
      parts.forEach((part, i) => {
        const step = p.calc.ti84[i]!
        const v = pressTi(typed(step.keys), { k })
        if (/STO►/.test(step.keys)) k = v
        // Within half of the last place: a value like 1263.5 rounds up, whichever side the floating point lands on.
        const off = Math.abs(v - Number(part.answerText.replace(/,/g, '')))
        expect(off, `${p.id} ${part.label}: ${step.keys} gives ${v}`).toBeLessThanOrEqual(0.5 * 10 ** -part.places! + 1e-7)
        expect(step.title, p.id).toContain(part.label)
      })
      expect(all(p), p.id).not.toMatch(/NaN|undefined|\bnull\b/)
    }
  })

  it.each(['ee.exponential', 'ee.logarithmic', 'ee.quadratic'])('%s: the stored solution makes the two sides equal, over 160 seeds', { timeout: HEAVY }, (template) => {
    for (let seed = 1; seed <= 160; seed++) {
      const p = generateProblem('expLogEquations', template, seed)
      const [store, sides] = p.calc.ti84
      const x = pressTi(typed(store!.keys))
      const lines = sides!.keys.split(', then ').map(typed)
      const values = lines.map((line) => pressTi(line, { x }))
      const right = values[1] ?? Number(p.statementText.split('=')[1])
      expect(Math.abs(values[0]! - right) / Math.max(1, Math.abs(right)), `${p.statementText}, x = ${x}: ${sides!.keys}`).toBeLessThan(1e-9)
      if (template === 'ee.logarithmic') expect(sides!.caution, p.id).toMatch(/ERR:DOMAIN/)
      expect(all(p), p.id).not.toMatch(/NaN|undefined/)
    }
  })

  it('eg.features and eg.inverse: Y1 is the function, Y2 undoes it, and the intercept is on the screen, over 200 seeds', { timeout: HEAVY }, () => {
    for (const template of ['eg.features', 'eg.inverse']) {
      for (let seed = 1; seed <= 200; seed++) {
        const p = generateProblem('expLogGraphs', template, seed)
        if (p.answer.type !== 'expLogGraphs') throw new Error('not expLogGraphs')
        const { family, a, h, k } = p.answer
        const [n, d] = p.answer.base === 'e' ? [Math.E, 1] : p.answer.base.split('/').map(Number)
        const b = n! / (d ?? 1)
        const f = (x: number) => (family === 'exponential' ? a * b ** (x - h) + k : (a * Math.log(x - h)) / Math.log(b) + k)
        const [y1, y2] = [...p.calc.ti84[0]!.keys.matchAll(/Y[12] = (.+?)(?= → ENTER)/g)].map((m) => m[1]!)
        for (const x of [h + 0.5, h + 1, h + 2.5]) {
          const y = pressTi(y1!, { x })
          expect(y, `${p.statementText}: ${y1}`).toBeCloseTo(f(x), 6)
          if (template === 'eg.inverse') expect(pressTi(y2!, { x: y }), `${p.statementText}: ${y2}`).toBeCloseTo(x, 6)
        }
        if (template === 'eg.features') {
          const [, lo, hi] = /Xmin = (−?\d+), Xmax = (−?\d+)/.exec(p.calc.ti84[1]!.keys)!.map((s) => Number(s.replace('−', '-')))
          const x0 = family === 'exponential' ? 0 : h + b ** (-k / a)
          expect(x0, p.id).toBeGreaterThan(lo!)
          expect(x0, p.id).toBeLessThan(hi!)
        }
        expect(all(p), p.id).not.toMatch(/NaN|undefined/)
      }
    }
    expect(generateProblem('expLogGraphs', 'eg.match', 1).calc.ti84).toEqual([])
  })

  it.each(['te.linear', 'te.factor'])('%s: the two graphs meet at the listed angles and nowhere else, over every row', { timeout: HEAVY }, (template) => {
    for (let seed = 0; seed < 90; seed++) {
      const p = generateProblem('trigEquations', template, seed)
      if (p.answer.type !== 'trigEquations') throw new Error('not trigEquations')
      expect(p.calc.ti84[0]!.title).toBe('Set the angle mode to RADIAN')
      const m = /Y1 = (.+) → ENTER → Y2 = (.+)$/.exec(p.calc.ti84[1]!.keys)!
      const gap = (x: number) => pressTi(m[1]!, { x }) - pressTi(m[2]!, { x })
      const list = p.answer.stages.find((s) => s.id === 'solutions' || s.id === 'all')!
      if (list.check.kind !== 'angles') throw new Error('no list of angles')
      const degs = list.check.degs.map((d) => {
        const [n, q] = d.split('/')
        return Number(n) / Number(q ?? 1)
      })
      for (let deg = 0; deg < 360; deg += 15) {
        if (p.statementText.includes('tan') && deg % 180 === 90) continue
        const zero = Math.abs(gap((deg * Math.PI) / 180)) < 1e-9
        expect(zero, `${p.statementText} at ${deg}°`).toBe(degs.some((d) => Math.abs(d - deg) < 1e-6))
      }
      expect(/√ is 2nd x²/.test(p.calc.ti84[1]!.why!), p.statementText).toBe(m[0].includes('√'))
      expect(all(p), p.id).not.toMatch(/NaN|undefined/)
    }
  })
})
