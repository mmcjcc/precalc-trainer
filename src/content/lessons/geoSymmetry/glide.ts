/**
 * gsy.glide: slide a point along a line, then reflect it in that line.
 *
 * What the words always hold: one or two points, the slide as a rule "(x, y) → (x + 4, y)", and the line.
 */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { across, grid, mirrorSlips, mirrorWords, onGrid, pointTex, POINTS, reflect, reflectWork, ruleTex, slide, typed, type Mirror, type XY } from './plane'

export interface NamedPoint {
  name: string
  at: XY
}

function imagePart(id: string, { name, at }: NamedPoint, m: Mirror, by: number): Part {
  const along = m.of === 'x' ? 'y' : 'x'
  const moved = slide(at, along, by)
  const image = reflect(moved, m)
  const step = (v: number): string => `${v} ${by < 0 ? '-' : '+'} ${Math.abs(by)}`
  const slidden = along === 'x' ? `(${step(at[0])},\\ ${at[1]})` : `(${at[0]},\\ ${step(at[1])})`
  return makePart(
    {
      id,
      label: `Image ${name}′`,
      ask: `Find the image $${name}'$ of $${name}$.`,
      kind: 'point',
      answer: image.map(String),
      as: 'point',
      hint: 'Type the two coordinates with a comma between them, like (43, −47).',
      nudge: 'Do it in two steps: write down where the slide takes the point, then flip that new point over the line.',
      ruleCard: 'gsy-glide',
      reveal: [`Slide: $${slidden} = ${pointTex(moved)}$.`, reflectWork(moved, m, `${name}'`)],
      wrongNote: 'Take the two steps one at a time, and check the sign of the slide and the side of the line.',
    },
    [
      { id: 'gsy_glide_one_step', answer: typed(moved), witness: 'You did the slide and stopped there. The reflection is still missing.' },
      { id: 'gsy_glide_one_step', answer: typed(reflect(at, m)), witness: 'You did the reflection only. The slide is still missing.' },
      ...mirrorSlips(moved, m),
      { id: 'geo_translate_reversed', answer: typed(reflect(slide(at, along, -by), m)), witness: 'You reflected correctly, but you slid the point the wrong way. Look at the sign in the rule.' },
    ],
  )
}

export function glideDraft(points: readonly NamedPoint[], m: Mirror, by: number): PartsDraft {
  const names = points.map((p) => p.name)
  const along = m.of === 'x' ? 'y' : 'x'
  const list = points.map((p) => `$${p.name}${pointTex(p.at)}$`).join(' and ')
  const [it, line] = [points.length > 1 ? 'both points are' : 'the point is', m.at === 0 ? 'axis' : 'line']
  return {
    title: 'A glide reflection',
    prompt: `A glide reflection moves ${list}. First ${it} translated by $${ruleTex(along, by)}$, and then ${points.length > 1 ? 'they are' : 'it is'} reflected across ${mirrorWords(m)}.`,
    figures: [grid(points, [m], `A grid with ${points.length > 1 ? `points ${names.join(' and ')}` : `point ${names[0]}`} and the ${line} of reflection.`)],
    parts: points.map((p, i) => imagePart('ab'[i]!, p, m, by)),
    cards: ['gsy-mirror'],
    params: { of: m.of, at: m.at, by, points: points.length, variant: m.at === 0 ? `${along}-axis` : `${m.of} = number` },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { xAxis: 25, yAxis: 25, horizontal: 25, vertical: 25 })
  const m: Mirror = { of: plan === 'xAxis' || plan === 'horizontal' ? 'y' : 'x', at: plan === 'xAxis' || plan === 'yAxis' ? 0 : rng.intExcept(-5, 5, [0]) }
  const along = m.of === 'x' ? 'y' : 'x'
  const by = rng.sign() * rng.int(2, 8)
  const [p, q] = rng.shuffle(POINTS)
  const at = (): XY => [rng.int(-8, 8), rng.int(-8, 8)]
  const points: NamedPoint[] = [{ name: p!, at: at() }, ...(rng.chance(0.4) ? [{ name: q!, at: at() }] : [])]
  // On the line a point has nothing to flip, and near each other two names cover each other.
  if (points.some((a) => across(a.at, m) === m.at || !onGrid(slide(a.at, along, by)) || !onGrid(reflect(a.at, m)))) return null
  if (points.length > 1 && Math.hypot(points[0]!.at[0] - points[1]!.at[0], points[0]!.at[1] - points[1]!.at[1]) < 3) return null
  return glideDraft(points, m, by)
}

export const GLIDE: PartsTemplate = {
  id: 'gsy.glide',
  title: 'Glide reflections',
  description: 'Slide a point along a line, then reflect it in that line.',
  draw,
}
