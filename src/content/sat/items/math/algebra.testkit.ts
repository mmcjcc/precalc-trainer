/** Tests only: where the right answer stands among number choices, and the picture of an item. */
import { expect, it } from 'vitest'
import type { PlotSpec } from '@/shared/plot'
import { templateItem } from '../../build'
import type { MathTemplate } from '../../math/kit'
import { choiceValue } from '../../rich'
import type { SatItem, SatItemsDef, SatMcItem } from '../../types'

export const template = (def: SatItemsDef, id: string) => def.templates!.find((t) => t.id === id) as MathTemplate

/** The first `count` multiple-choice questions of a template. */
export function mcItems(def: SatItemsDef, id: string, count = 200): SatMcItem[] {
  const t = template(def, id)
  return Array.from({ length: count }, (_, i) => {
    const item = templateItem(def.skill, t, i + 1, t.levels[0]!, 'mc', 'practice')
    if (item.format !== 'mc') throw new Error('asked for mc')
    return item
  })
}

/** How often the right answer is the smallest, second, third and largest number, over 500 seeds. */
export function places(def: SatItemsDef, id: string): number[] {
  const out = [0, 0, 0, 0]
  for (const item of mcItems(def, id, 500)) out[item.choices.findIndex((c) => c.right)]! += 1
  return out
}

/** With number choices in order of size, no place holds the right answer more than 45 percent of the time. */
export function testPlaces(def: SatItemsDef, only?: string): void {
  for (const t of def.templates!) {
    if (only ? t.id !== only : mcItems(def, t.id, 5).some((i) => i.choices.some((c) => choiceValue(c.text) === null))) continue
    it(`${t.id}: the right answer has no favorite place`, () => {
      const seen = places(def, t.id)
      if (process.env.SAT_SHOW) console.log(t.id, seen.map((n) => `${n / 5}%`).join(' / '))
      expect(Math.max(...seen), seen.join(' / ')).toBeLessThanOrEqual(225)
    })
  }
}

/** No place is so rare that a choice can be dropped unread: each holds the right answer at least `least` percent of the time. */
export function testEveryPlace(def: SatItemsDef, id: string, least: number): void {
  it(`${id}: the right answer stands in every place at least ${least}% of the time`, () => {
    const seen = places(def, id)
    expect(Math.min(...seen), seen.join(' / ')).toBeGreaterThanOrEqual(5 * least)
  })
}

export function plotOf(item: SatItem): PlotSpec {
  const s = item.stimulus[0]
  if (s?.kind !== 'figure' || s.figure.kind !== 'plot') throw new Error('no plot')
  return s.figure.spec
}

/** A printed number: "−5" is -5, "7/2" is 3.5. */
export const read = (text: string): number => {
  const [top, bottom = 1] = text.replace(/[()]/g, '').replace(/−/g, '-').replace(/,/g, '').split('/').map(Number)
  return top! / bottom
}
