/** Tests only: what the four geometry test files share beside the standard tests of testkit.ts. */
import { describe, expect, it } from 'vitest'
import type { GeoFigureSpec } from '@/shared/types'
import { makeRng, type Rng } from '../../../rng'
import { templateItem } from '../../build'
import type { MathTemplate } from '../../math/kit'
import { choiceValue, richToPlain } from '../../rich'
import type { SatItem, SatItemsDef, SatMcItem } from '../../types'

export const templateOf = (def: SatItemsDef, id: string): MathTemplate => def.templates!.find((t) => t.id === id) as MathTemplate

/** Seeds other than the ones the standard tests use. */
const seedAt = (k: number) => 5003 + 104_729 * k

export function itemsOf(def: SatItemsDef, id: string, count: number): SatMcItem[] {
  const t = templateOf(def, id)
  return Array.from({ length: count }, (_, k) => {
    const item = templateItem(def.skill, t, seedAt(k), t.levels[0]!, 'mc', 'practice')
    if (item.format !== 'mc') throw new Error('asked for mc')
    return item
  })
}

/**
 * The numbers a template falls back on when 400 draws find none. The standard tests only ask whether `build` takes them; a
 * draw with stricter rules has to take them too, or that one question in thousands ends in an error.
 */
export function testFirst(def: SatItemsDef): void {
  describe(`${def.skill}: the numbers it falls back on`, () => {
    for (const { id, formats } of def.templates!) {
      for (const format of formats) {
        it(`${id}, ${format}`, () => {
          const t = templateOf(def, id)
          const rng = makeRng(1)
          const left = new Set(Object.keys(t.space))
          // Hands out the values of `first` for the parameters and is an ordinary generator for everything else.
          const pick = <T,>(from: readonly T[]): T => {
            // Two parameters can share one list, so a name is used once.
            const key = [...left].find((k) => (t.space[k] as readonly unknown[]) === from)
            if (key === undefined) return rng.pick(from)
            left.delete(key)
            return t.first[key] as T
          }
          const draft = t.make({ ...rng, pick } as Rng, t.levels[0]!, format, 'practice')
          // The first try has to work: a second one would draw other numbers and another question.
          expect(draft.question).toEqual(t.build(t.first)!.question)
        })
      }
    }
  })
}

/** Number choices stand in order of size: no place may hold the right answer in more than 45% of 500 questions. */
export function testPlaces(def: SatItemsDef, words: readonly string[] = []): void {
  describe(`${def.skill}: where the right answer stands`, () => {
    for (const { id } of def.templates!) {
      if (words.includes(id)) continue
      it(id, { timeout: 60_000 }, () => {
        const places = [0, 0, 0, 0]
        for (const item of itemsOf(def, id, 500)) {
          const sizes = item.choices.map((c) => choiceValue(c.text)!)
          expect(sizes, item.ref).toEqual([...sizes].sort((a, b) => a - b))
          places[item.choices.findIndex((c) => c.right)]! += 1
        }
        if (process.env.SAT_SHOW) console.log(`PLACES ${id} ${places.map((n) => (n / 5).toFixed(1)).join(' / ')}`)
        expect(Math.max(...places), `${id}: ${places.join(' / ')}`).toBeLessThanOrEqual(225)
      })
    }
  })
}

/** The numbers of a sentence, thousands commas taken out. */
export const numbersIn = (plain: string): number[] => (plain.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number)

/** `fits` sees the printed question, one choice and the picture, never the parameters: it must be true of the right choice alone. */
export function testSolved(def: SatItemsDef, id: string, fits: (choice: { value: number; text: string }, plain: string, item: SatItem) => boolean, count = 200): void {
  it(`${id}: solved again from the printed question`, { timeout: 60_000 }, () => {
    for (const item of itemsOf(def, id, count)) {
      const plain = richToPlain(item.question)
      for (const c of item.choices) {
        const text = richToPlain(c.text)
        expect(fits({ value: choiceValue(c.text) ?? NaN, text }, plain, item), `${item.ref}: ${plain} [${text}]`).toBe(c.right)
      }
    }
  })
}

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b))

// ---------------------------------------------------------------------------------------------------------------
// Figures
// ---------------------------------------------------------------------------------------------------------------

export function figureOf(item: SatItem): GeoFigureSpec {
  const s = item.stimulus[0]
  if (s?.kind !== 'figure' || s.figure.kind !== 'geo') throw new Error(`${item.ref}: no figure`)
  return s.figure.spec
}

export function pointOf(spec: GeoFigureSpec, id: string): { x: number; y: number } {
  const p = spec.points.find((q) => q.id === id)
  if (!p) throw new Error(`no point ${id}`)
  return p
}

export const lengthOf = (spec: GeoFigureSpec, a: string, b: string) => Math.hypot(pointOf(spec, a).x - pointOf(spec, b).x, pointOf(spec, a).y - pointOf(spec, b).y)

/** The angle at `v` between the directions to `a` and `b`, in degrees, measured in the drawing. */
export function angleAt(spec: GeoFigureSpec, a: string, v: string, b: string): number {
  const [p, q, r] = [a, v, b].map((id) => pointOf(spec, id)) as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }]
  const turn = Math.abs(Math.atan2(p.y - q.y, p.x - q.x) - Math.atan2(r.y - q.y, r.x - q.x)) * (180 / Math.PI)
  return Math.min(turn, 360 - turn)
}

/** The area inside the points, in order. */
export function areaOf(spec: GeoFigureSpec, ids: readonly string[]): number {
  const ps = ids.map((id) => pointOf(spec, id))
  return Math.abs(ps.reduce((sum, p, i) => sum + p.x * ps[(i + 1) % ps.length]!.y - ps[(i + 1) % ps.length]!.x * p.y, 0)) / 2
}

/** The description of a figure holds each number and letter it shows. What is drawn is measured in src/components/GeoFigure.sat.test.tsx. */
export function testFigures(def: SatItemsDef, id: string, count = 200): void {
  it(`${id}: the figure's words say all that it shows`, { timeout: 60_000 }, () => {
    const seen = new Map<string, string>()
    for (const item of itemsOf(def, id, count)) {
      const spec = figureOf(item)
      const shown = [...spec.points.flatMap((p) => p.label ?? []), ...(spec.segments ?? []).flatMap((s) => s.label ?? []), ...(spec.angles ?? []).flatMap((a) => a.label ?? [])]
      for (const text of shown) if (!spec.ariaLabel.includes(text)) seen.set(`${text} is not in the words`, item.ref)
    }
    expect([...seen.values()]).toEqual([])
  })
}
