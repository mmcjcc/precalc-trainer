/**
 * The constructions of the lesson, each with its names, its picture at the stage a problem needs, and its words. Every
 * picture is drawn from true circles: the arcs meet where a compass would make them meet.
 */
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { apart, arcAt, directionOf, pickTriples, polar, SINGLES, PAIRS, type Item, type Scene } from './scene'

/** Three given names, two for the crossings, one where two arcs meet, a second three for a copy. Nothing twice. */
export interface Names {
  given: readonly [string, string, string]
  pair: readonly [string, string]
  meet: string
  copy: readonly [string, string, string]
}
export const NAMES: Names = { given: ['A', 'B', 'C'], pair: ['D', 'E'], meet: 'F', copy: ['Q', 'R', 'S'] }
export function pickNames(rng: Rng): Names {
  const [given, copy] = pickTriples(rng) as [[string, string, string], [string, string, string]]
  // Not in alphabetical order: the right name of the copy would look right.
  return { given, copy: rng.shuffle(copy) as [string, string, string], pair: [...rng.pick(PAIRS)] as [string, string], meet: rng.pick(SINGLES) }
}

/** Sizes that may differ from problem to problem without changing what is true. */
export interface Size {
  /** An angle in degrees, from 50 to 75. */
  angle: number
  /** 0, 1 or 2: how wide the compass is open where that is free. */
  wide: number
}
export const SIZE: Size = { angle: 60, wide: 1 }

/** `now`: what has been drawn when the question is asked. `done`: the finished construction. */
export interface Picture {
  now: Scene
  done: Scene
}

const line = (from: XY, to: XY, more: Partial<Extract<Item, { is: 'line' }>> = {}): Item => ({ is: 'line', from, to, ...more })
const result = (from: XY, to: XY, ends?: 'one' | 'both'): Item => line(from, to, { look: 'result', ...(ends ? { ends } : {}) })
const dot = (name: string, at: XY) => ({ name, at })

export function bisectorPicture({ given: [A, B, C], pair: [D, E], meet }: Names, { angle, wide }: Size): Picture & { at: Record<'A' | 'B' | 'C' | 'D' | 'E' | 'F', XY> } {
  const theta = angle + 10
  const O: XY = [0, 0]
  const [d, e] = [polar(O, 2.2, theta), polar(O, 2.2, 0)]
  const reach = 2 + 0.25 * wide
  const f = polar(O, 2.2 * Math.cos((theta / 2) * (Math.PI / 180)) + Math.sqrt(reach ** 2 - (2.2 * Math.sin((theta / 2) * (Math.PI / 180))) ** 2), theta / 2)
  const [a, c] = [polar(O, 4.1, theta), polar(O, 3.2, 0)]
  const sides = [line(O, polar(O, 4.9, theta), { ends: 'one' }), line(O, polar(O, 4.9, 0), { ends: 'one' })]
  const first: Item = { is: 'arc', center: O, r: 2.2, from: -10, to: theta + 10 }
  const dots = [dot(A, a), dot(B, O), dot(C, c), dot(D, d), dot(E, e)]
  return {
    now: { dots, items: [...sides, first] },
    done: { dots: [...dots, dot(meet, f)], items: [...sides, first, arcAt(d, f, 16), arcAt(e, f, 16), result(O, polar(O, apart(O, f) + 1, theta / 2), 'one')] },
    at: { A: a, B: O, C: c, D: d, E: e, F: f },
  }
}

/** Segment AB, arcs from its ends that meet at two points, and the line through them. `crossing`: where the first arc meets the segment. */
export function perpendicularBisectorPicture({ given: [A, B], pair: [C, D] }: Names, { wide }: Size, crossing?: string): Picture & { at: Record<'A' | 'B' | 'C' | 'D' | 'M', XY> } {
  const [a, b]: XY[] = [[-2.6, 0], [2.6, 0]] as const
  const r = 3.2 + 0.3 * wide
  const h = Math.sqrt(r * r - 2.6 * 2.6)
  const [c, d]: XY[] = [[0, h], [0, -h]] as const
  const segment = line(a!, b!)
  const bend = directionOf(a!, c!) + 14
  const ends = [dot(A, a!), dot(B, b!)]
  return {
    now: { dots: [...ends, ...(crossing ? [dot(crossing, [-2.6 + r, 0])] : [])], items: [segment, { is: 'arc', center: a!, r, from: -bend, to: bend }] },
    done: { dots: [...ends, dot(C, c!), dot(D, d!)], items: [segment, arcAt(a!, c!), arcAt(a!, d!), arcAt(b!, c!), arcAt(b!, d!), result([0, h + 0.8], [0, -h - 0.8], 'both')] },
    at: { A: a!, B: b!, C: c!, D: d!, M: [0, 0] },
  }
}

/** A perpendicular to ℓ through a point of ℓ. */
export function throughOnPicture({ given: [P], pair: [A, B], meet }: Names, { wide }: Size): Picture {
  const O: XY = [0, 0]
  const [a, b]: XY[] = [[-1.8, 0], [1.8, 0]] as const
  const r = 2.9 + 0.25 * wide
  const q: XY = [0, Math.sqrt(r * r - 1.8 * 1.8)]
  const base = line([-3.6, 0], [3.6, 0], { ends: 'both', name: 'ℓ' })
  const items = [base, arcAt(O, a!, 20), arcAt(O, b!, 20)]
  const dots = [dot(P, O), dot(A, a!), dot(B, b!)]
  return { now: { dots, items }, done: { dots: [...dots, dot(meet, q)], items: [...items, arcAt(a!, q), arcAt(b!, q), result([0, q[1] + 0.8], [0, -0.9], 'both')] } }
}

/** A triangle with three equal sides on ℓ: its base runs from the point on ℓ to the first crossing. It starts with the same arcs as the perpendicular. */
export function equilateralPicture(n: Names, s: Size): Picture {
  const { now } = throughOnPicture(n, s)
  const O: XY = [0, 0]
  const a: XY = [-1.8, 0]
  const q = polar(O, 1.8, 120)
  return { now, done: { dots: [...now.dots, dot(n.meet, q)], items: [...now.items, arcAt(O, q, 18), arcAt(a, q, 18), result(O, a), result(a, q), result(O, q)] } }
}

/** A perpendicular to ℓ through a point off ℓ. */
export function throughOffPicture({ given: [P], pair: [A, B], meet }: Names, { wide }: Size): Picture & { at: Record<'P' | 'A' | 'B' | 'Q' | 'M', XY> } {
  const p: XY = [0, 2]
  const half = 2.1
  const [a, b]: XY[] = [[-half, 0], [half, 0]] as const
  const r = 2.75 + 0.2 * wide
  const q: XY = [0, -Math.sqrt(r * r - half * half)]
  const base = line([-3.6, 0], [3.6, 0], { ends: 'both', name: 'ℓ' })
  const down = directionOf(p, a!) + 360
  const items: Item[] = [base, { is: 'arc', center: p, r: apart(p, a!), from: down - 9, to: 540 - down + 9 }]
  const dots = [dot(P, p), dot(A, a!), dot(B, b!)]
  return {
    now: { dots, items },
    done: { dots: [...dots, dot(meet, q)], items: [...items, arcAt(a!, q), arcAt(b!, q), result([0, 2.8], [0, q[1] - 0.8], 'both')] },
    at: { P: p, A: a!, B: b!, Q: q, M: [0, 0] },
  }
}

/** Angle ABC and its copy at the first of the `copy` names. `second`: the arc on the new ray has been drawn too. */
export function copyAnglePicture({ given: [A, B, C], pair: [D, E], copy: [Q, R, S] }: Names, { angle }: Size, second = false): Picture & { at: Record<'B' | 'D' | 'E' | 'Q' | 'R' | 'S', XY> } {
  const theta = angle - 10
  const [o, q]: XY[] = [[0, 0], [4.6, 0]] as const
  const r = 1.9
  const [d, e, r1, s] = [polar(o!, r, 0), polar(o!, r, theta), polar(q!, r, 0), polar(q!, r, theta)]
  const old: Item[] = [line(o!, polar(o!, 3.5, theta), { ends: 'one' }), line(o!, polar(o!, 3.5, 0), { ends: 'one' }), { is: 'arc', center: o!, r, from: -10, to: theta + 10 }]
  const ray = line(q!, polar(q!, 3.5, 0), { ends: 'one' })
  const swung: Item = { is: 'arc', center: q!, r, from: -10, to: theta + 22 }
  const dots = [dot(A, polar(o!, 2.8, theta)), dot(B, o!), dot(C, polar(o!, 2.7, 0)), dot(D, d), dot(E, e), dot(Q, q!)]
  return {
    now: { dots: second ? [...dots, dot(R, r1)] : dots, items: [...old, ray, ...(second ? [swung] : [])] },
    done: { dots: [...dots, dot(R, r1), dot(S, s)], items: [...old, ray, swung, arcAt(r1, s, 20), result(q!, polar(q!, 3.5, theta), 'one')] },
    at: { B: o!, D: d, E: e, Q: q!, R: r1, S: s },
  }
}

/** A line through P parallel to ℓ. The line through P meets ℓ at the second given name. `second`: the arc from P has been drawn too. */
export function parallelPicture({ given: [P, A], pair: [D, E], copy: [F, G] }: Names, { angle }: Size, second = false): Picture {
  const O: XY = [0, 0]
  const p = polar(O, 2.5, angle)
  const r = 1.4
  const [d, e, f, g] = [polar(O, r, 0), polar(O, r, angle), polar(p, r, angle), polar(p, r, 0)]
  const base: Item[] = [line([-1.8, 0], [4.6, 0], { ends: 'both', name: 'ℓ' }), line(polar(O, 0.8, angle + 180), polar(p, 2.3, angle), { ends: 'both' }), { is: 'arc', center: O, r, from: -12, to: angle + 12 }]
  const swung: Item = { is: 'arc', center: p, r, from: -14, to: angle + 12 }
  const dots = [dot(P, p), dot(A, O), dot(D, d), dot(E, e)]
  return {
    now: { dots: second ? [...dots, dot(F, f)] : dots, items: second ? [...base, swung] : base },
    done: { dots: [...dots, dot(F, f), dot(G, g)], items: [...base, swung, arcAt(f, g, 20), result([p[0] - 1.9, p[1]], [p[0] + 3.2, p[1]], 'both')] },
  }
}

/** The tangent at a point T of a circle with center O. */
export function tangentPicture({ given: [O, T], pair: [A, B], meet }: Names, { wide }: Size): Picture {
  const o: XY = [0, 0]
  const t: XY = [2.2, 0]
  const [a, b]: XY[] = [[0.9, 0], [3.5, 0]] as const
  const r = 2.1 + 0.2 * wide
  const q: XY = [2.2, Math.sqrt(r * r - 1.3 * 1.3)]
  const items: Item[] = [{ is: 'circle', center: o, r: 2.2 }, line(o, [4.9, 0], { ends: 'one' }), arcAt(t, a!, 22), arcAt(t, b!, 22)]
  const dots = [dot(O, o), dot(T, t), dot(A, a!), dot(B, b!)]
  return { now: { dots, items }, done: { dots: [...dots, dot(meet, q)], items: [...items, arcAt(a!, q), arcAt(b!, q), result([2.2, 2.6], [2.2, -2.2], 'both')] } }
}

/** Segment AB copied onto a ray. */
export function copySegmentPicture({ given: [A, B], copy: [Q, R] }: Names, { wide }: Size): Picture {
  const long = 2.8 + 0.5 * wide
  const [a, q]: XY[] = [[0.4, 1.7], [0, 0]] as const
  const end: XY = [long, 0]
  const items = [line(a!, [0.4 + long, 1.7]), line(q!, [5.6, 0], { ends: 'one' })]
  const dots = [dot(A, a!), dot(B, [0.4 + long, 1.7]), dot(Q, q!)]
  return { now: { dots, items }, done: { dots: [...dots, dot(R, end)], items: [...items, arcAt(q!, end, 14), result(q!, end)] } }
}

/** Triangle ABC copied: its longest side has been copied already. */
export function copyTrianglePicture({ given: [A, B, C], pair: [D, E], meet }: Names, { wide }: Size): Picture {
  const [a, b, d, e]: XY[] = [[0, 0], [3, 0], [4.4, 0], [7.4, 0]] as const
  const top: XY = [0.9 + 0.1 * wide, 2]
  const f: XY = [4.4 + top[0], top[1]]
  const old = [line(a!, b!), line(b!, top), line(a!, top), line(d!, e!)]
  const dots = [dot(A, a!), dot(B, b!), dot(C, top), dot(D, d!), dot(E, e!)]
  return { now: { dots, items: old }, done: { dots: [...dots, dot(meet, f)], items: [...old, arcAt(d!, f, 16), arcAt(e!, f, 16), result(d!, f), result(e!, f)] } }
}

/** The part of a scene that a proof needs: its points, and segments with tick marks. */
export const joined = (scene: Scene, dots: Scene['dots'], extra: readonly Item[]): Scene => ({ dots: [...scene.dots, ...dots], items: [...scene.items, ...extra] })
