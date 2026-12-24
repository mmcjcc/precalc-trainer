/** Tests only: what the test files of the data skills (psda.*) share beside the standard tests of testkit.ts. */
import { describe, expect, it } from 'vitest'
import type { ChartSpec, TableSpec } from '@/shared/plot'
import { templateItem } from '../../build'
import type { MathTemplate } from '../../math/kit'
import { choiceValue, richToPlain } from '../../rich'
import { ENTRY_CHARS } from '../../typed'
import type { SatItem, SatItemsDef, SatMcItem, SatTemplate, SatTypedItem } from '../../types'

export const templateOf = (def: SatItemsDef, id: string): MathTemplate => {
  const t = def.templates!.find((x) => x.id === id)
  if (!t) throw new Error(`${def.skill} has no template ${id}`)
  return t as MathTemplate
}

/** Seeds other than the ones the standard tests use. */
const seedAt = (k: number) => 7001 + 104_729 * k

export function itemsOf(def: SatItemsDef, id: string, count: number): SatMcItem[] {
  const t: SatTemplate = templateOf(def, id)
  return Array.from({ length: count }, (_, k) => {
    const item = templateItem(def.skill, t, seedAt(k), t.levels[0]!, 'mc', 'practice')
    if (item.format !== 'mc') throw new Error('asked for mc')
    return item
  })
}

export function typedItemsOf(def: SatItemsDef, id: string, count: number): SatTypedItem[] {
  const t: SatTemplate = templateOf(def, id)
  return Array.from({ length: count }, (_, k) => {
    const item = templateItem(def.skill, t, seedAt(k), t.levels[0]!, 'typed', 'practice')
    if (item.format !== 'typed') throw new Error('asked for typed')
    return item
  })
}

/**
 * How numbers are written: thousands commas from 1,000 up everywhere, and a typed answer in the form the solution ends with
 * (47.6 after "38 + 6 · 1.6 = 47.6", never 238/5), short enough for the box.
 */
export function testWritten(def: SatItemsDef, count = 300): void {
  describe(`${def.skill}: how the numbers are written`, () => {
    for (const { id, formats } of def.templates!) {
      const items: SatItem[] = []
      it(`${id}: commas from 1,000 up`, { timeout: 60_000 }, () => {
        if (formats.includes('mc')) items.push(...itemsOf(def, id, count))
        if (formats.includes('typed')) items.push(...typedItemsOf(def, id, count))
        const bare = new Set<string>()
        for (const item of items) {
          const more = item.format === 'mc' ? item.choices.flatMap((c) => [c.text, c.why]) : item.traps.map((t) => t.why)
          for (const text of [item.question, ...item.solution, ...more].map((t) => richToPlain(t))) if (/(?<![\d.])\d{4}/.test(text)) bare.add(text)
        }
        expect([...bare].slice(0, 5)).toEqual([])
      })
      if (!formats.includes('typed')) continue
      it(`${id}: a typed answer is shown as the solution ends`, { timeout: 60_000 }, () => {
        const odd = new Set<string>()
        for (const item of typedItemsOf(def, id, count)) {
          const shown = item.accept[0]!.replace('-', '−')
          const end = richToPlain(item.solution[item.solution.length - 1]!).replace(/,(?=\d{3})/g, '')
          const numbers: string[] = end.match(/−?\d+(?:\.\d+|\/\d+)?/g) ?? []
          if (shown.replace('−', '').length > ENTRY_CHARS) odd.add(`${shown} does not fit the box`)
          if (!numbers.some((n) => n === shown || n.replace(/^(−?)0\./, '$1.') === shown)) odd.add(`${shown} is not in "${end}"`)
        }
        expect([...odd].slice(0, 5)).toEqual([])
      })
    }
  })
}

/** Which of the four places the right answer has, by size, over `count` questions. Null when the choices are not numbers. */
export function placesOf(def: SatItemsDef, id: string, count = 500): number[] | null {
  const places = [0, 0, 0, 0]
  for (const item of itemsOf(def, id, count)) {
    if (item.choices.some((c) => choiceValue(c.text) === null)) return null
    places[item.choices.findIndex((c) => c.right)]! += 1
  }
  return places
}

/** Number choices stand in order of size, so the right answer must not have a favourite place. */
export function testPlaces(def: SatItemsDef): void {
  describe(`${def.skill}: where the right answer stands`, () => {
    for (const { id } of def.templates!) {
      it(`${id}: no place has more than 45% of 500 questions`, { timeout: 60_000 }, () => {
        const places = placesOf(def, id)
        if (!places) return
        if (process.env.SAT_SHOW) console.log(`${id} places ${places.map((n) => `${Math.round(n / 5)}%`).join(' / ')}`)
        expect(Math.max(...places), `${id}: ${places.join(' / ')}`).toBeLessThanOrEqual(225)
      })
    }
  })
}

/**
 * The right choice is found again by `solve`, which sees the printed question and the pictures and nothing else, and no other
 * choice agrees with it. `solve` gives the number, or says which choice text it wants.
 */
export function testSolved(def: SatItemsDef, id: string, solve: (plain: string, item: SatItem) => number | string, count = 200): void {
  it(`${id}: solved again from the printed question`, { timeout: 60_000 }, () => {
    for (const item of itemsOf(def, id, count)) {
      const plain = richToPlain(item.question)
      const found = solve(plain, item)
      for (const c of item.choices) {
        const text = richToPlain(c.text)
        const hit = typeof found === 'string' ? text === found : Math.abs(choiceValue(c.text)! - found) < 1e-9
        expect(hit, `${item.ref}: ${plain} [${text}] against ${found}`).toBe(c.right)
      }
    }
  })
}

/** The numbers of a sentence, thousands commas taken out. */
export const numbersIn = (plain: string): number[] => (plain.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number)

export function chartOf<K extends ChartSpec['kind']>(item: SatItem, kind: K, at = 0): Extract<ChartSpec, { kind: K }> {
  const s = item.stimulus[at]
  if (s?.kind !== 'figure' || s.figure.kind !== 'chart' || s.figure.spec.kind !== kind) throw new Error(`${item.ref}: no ${kind} chart`)
  return s.figure.spec as Extract<ChartSpec, { kind: K }>
}

export function tableOf(item: SatItem): TableSpec {
  const s = item.stimulus[0]
  if (s?.kind !== 'figure' || s.figure.kind !== 'table') throw new Error(`${item.ref}: no table`)
  return s.figure.spec
}
