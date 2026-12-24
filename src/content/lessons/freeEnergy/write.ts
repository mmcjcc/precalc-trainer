/** How the problems of this lesson write their numbers, and small choices that belong to a seed. */
import { planOf } from '@/content/parts/build'
import { fixed, pretty, toFigs } from '@/content/parts/format'
import type { PartTrap } from '@/content/parts/types'
import { mixSeed } from '@/content/rng'

export const TENTH = { places: 1 } as const

/** Drops the binary dust of a product of decimals. */
export const clean = (x: number): number => Number(x.toPrecision(12))

/** "+179.2", "−91.8": a change is always printed with its sign. */
export const withSign = (x: number): string => `${x > 0 ? '+' : ''}${pretty(fixed(x, 1))}`
export const heatLine = (h: number): string => `ΔH = ${withSign(h)} kJ`
export const entropyLine = (s: number): string => `ΔS = ${withSign(s)} J/K`

/** ΔS in kJ/K, with all of its digits: 0.1601. */
export const inKilo = (s: number): string => fixed(clean(s / 1000), 4)

/**
 * A slip on a rounded part. It can be of any size, so its text is what she would write down: three figures for a small one
 * (1.12 where whole numbers are asked), no decimals for thousands of joules. Her entry matches the text or the full value.
 */
export function slipOf(value: number, places: number): { answer: string; value: number } {
  const v = clean(value)
  const size = Math.abs(v)
  return { answer: size < (places === 0 ? 100 : 1) ? toFigs(v, 3) : fixed(v, size >= 1000 ? 0 : places), value: v }
}

/** A slip on a part that asks for tenths. One below 1 is written twice: −0.854, and −0.9 as she would round it for the box. */
export function tenthSlips(id: PartTrap['id'], value: number, witness: string): PartTrap[] {
  const full = slipOf(value, 1)
  const asked = fixed(full.value, 1)
  return [{ id, ...full, witness }, ...(Math.abs(full.value) < 1 && Number(asked) !== 0 ? [{ id, answer: asked, witness }] : [])]
}

/** An energy left in joules. `ways` holds what other roundings on the way lead to; each is also written with four and three figures. */
export function inJoules(ways: readonly number[], witness: string): PartTrap[] {
  const texts = new Set(ways.flatMap((j) => [fixed(clean(j), 0), ...[4, 3].map((figs) => fixed(Number(j.toPrecision(figs)), 0))]))
  return [{ id: 'gb_no_kj', ...slipOf(ways[0]!, 1), witness }, ...[...texts].map((answer): PartTrap => ({ id: 'gb_no_kj', answer, witness }))]
}

/** A further choice of a seed beside its variant, by weight; the same on every try, like `planOf`. */
export function choose<K extends string>(seed: number, question: number, weights: Readonly<Record<K, number>>): K {
  return planOf(mixSeed(seed, 0x2000 + question), weights)
}
