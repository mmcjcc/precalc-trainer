/** Composite and similar solids: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson, lessonOf } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
// Its mistakes are used here too, and a test loads only what it asks for.
import '../geoRoundSolids'
import { SIMILAR_SOLIDS } from '.'
import { ballDraft, capsuleDraft, COMPOSITE, drilledDraft, scoopDraft, siloAreaDraft, siloVolumeDraft } from './composite'
import { checkDraft, cutDraft, FACTORS, fromAreasDraft, fromVolumesDraft, otherDraft, pairDraft } from './similar'

lessonContract(SIMILAR_SOLIDS)

const cm = { unit: 'cm' } as const
const SEEDS = process.env.SWEEP ? 1500 : 200

describe('gss.composite, by hand', () => {
  const silo = { ...cm, thing: 'grain silo', say: 0, r: 3, h: 10, up: 4 }
  it('a cone on a cylinder', () =>
    expectDraft(
      siloVolumeDraft(silo),
      { a: '90π', b: '12π', c: '102π' },
      { a: { geo_circle_radius_not_squared: '30π' }, b: { grs_cone_not_third: '36π', geo_circle_radius_not_squared: '4π', geo_pi_left_off: '12' }, c: { grs_cone_not_third: '126π', geo_circle_diameter_as_radius: '408π' } },
    ))
  it('the same solid, one question', () => expectDraft(siloVolumeDraft({ ...silo, direct: true }), { a: '102π' }, { a: { grs_cone_not_third: '126π' } }))
  it('its outside without the floor', () => {
    expectDraft(
      siloAreaDraft(silo),
      { a: '60π', b: '15π', c: '75π' },
      { b: { grs_height_for_slant: '12π', grs_cone_lateral_doubled: '30π', grs_lengths_added: '21π' }, c: { gss_joined_face_counted: '84π', grs_height_for_slant: '72π', grs_cone_lateral_doubled: '90π' } },
    )
    expectDraft(siloAreaDraft(silo), {}, { c: { gss_joined_face_counted: '93π' } })
    expectDraft(siloAreaDraft(silo), {}, { c: { gss_joined_face_counted: '102π' } })
  })
  it('a hemisphere on a cone', () =>
    expectDraft(
      scoopDraft({ ...cm, thing: 'wooden decoration', r: 4, h: 9 }),
      { a: '48π', b: '128π/3', c: '272π/3' },
      { a: { grs_cone_not_third: '144π' }, b: { grs_hemisphere_not_halved: '256π/3', grs_sphere_third_left_off: '128π', grs_sphere_not_cubed: '32π/3' }, c: { grs_hemisphere_not_halved: '400π/3', grs_cone_not_third: '560π/3' } },
    ))
  it('a cylinder with round ends', () =>
    expectDraft(
      capsuleDraft({ ...cm, thing: 'gas tank', r: 3, l: 8 }),
      { a: '72π', b: '36π', c: '108π' },
      { b: { gss_ends_counted_twice: '72π', gss_piece_missed: '18π' }, c: { gss_ends_counted_twice: '144π', gss_piece_missed: '90π' } },
    ))
  it('a block with a hole', () =>
    expectDraft(
      drilledDraft({ ...cm, thing: 'wooden block', r: 3, l: 12, w: 12, t: 10 }),
      { a: '1440', b: '90π', c: '1440 - 90π' },
      { b: { geo_circle_radius_not_squared: '30π', geo_circle_diameter_as_radius: '360π' }, c: { gss_hole_added: '1440 + 90π', gss_hole_ignored: '1440', gss_unlike_terms: '1350π', gss_hole_too_wide: '1440 - 360π' } },
    ))
  it('the numbers of the block and the hole subtracted without the π', () => {
    const draft = drilledDraft({ ...cm, thing: 'concrete block', r: 4, l: 20, w: 15, t: 10, direct: true })
    expectDraft(draft, { a: '3000 - 160π' }, { a: { gss_unlike_terms: '2840' } })
    const part = draft.parts[0]!
    expect(part.traps.filter((t) => t.id === 'geo_pi_left_off')).toEqual([])
    expect(part.traps.every((t) => !t.witness.includes('In terms of π'))).toBe(true)
    // The line under the box does not say that there are two terms, or which sign stands between them.
    expect(part.hint).not.toMatch(/two terms|−|-/)
  })
  it('an area for the volume of the block', () => {
    const block = drilledDraft({ ...cm, thing: 'wooden block', r: 3, l: 12, w: 11, t: 10 })
    expectDraft(block, { a: '1320' }, { a: { grs_area_volume_swapped: '132' } })
    expectDraft(block, {}, { a: { grs_area_volume_swapped: '724' } })
  })
  it('two balls in a can, with the steps', () => {
    // Can: 81π · 36 = 2916π. The balls: 2 · 972π = 1944π. The space left is as large as one ball.
    const draft = ballDraft({ ...cm, thing: 'can', r: 9, balls: 2 })
    expectDraft(draft, { a: '2916π', b: '1944π', c: '972π' }, { a: { gss_ball_height: '1458π' }, c: { gss_inside_for_empty: '1944π', gss_hole_ignored: '2916π', gss_hole_added: '4860π' } })
    expect(draft.parts[1]!.reveal.join(' ')).not.toMatch(/972/)
    expect(draft.parts[2]!.traps.find((t) => t.answer === '1944π')!.witness).toBe('Two mistakes lead to this number. You gave the volume of the balls, not of the space around them. Or you took only one ball away.')
    expect(draft.parts[0]!.traps.find((t) => t.answer === '1458π')!.witness).not.toMatch(/each ball/)
  })
  it('the ball itself for the space around it', () => expectDraft(ballDraft({ ...cm, thing: 'can', r: 6, balls: 1, direct: true }), { a: '144π' }, { a: { gss_inside_for_empty: '288π' } }))
  it('two balls come with their steps too, and things have a size that they can have', () => {
    let stepwise = 0
    const cmOf: Record<string, number> = { cm: 1, m: 100, in: 2.54, ft: 30.48 }
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { draft, answer } = drawLesson(COMPOSITE, lessonOf(COMPOSITE.id)!, seed).drawn!
      const { params: p = {}, prompt } = draft
      if (p.balls === 2 && answer.parts.length === 3) stepwise++
      const r = Number(p.r) * cmOf[String(p.unit)]!
      if (p.variant === 'drilled') expect(Number(p.l) * cmOf[String(p.unit)]!, prompt).toBeLessThan(65)
      if (/rocket|candle|ice cream|wooden toy|steel/.test(prompt)) expect(r, prompt).toBeLessThanOrEqual(8)
      if (/silo|tower/.test(prompt)) expect(r, prompt).toBeGreaterThanOrEqual(150)
      if (/tank/.test(prompt)) expect(r, prompt).toBeGreaterThanOrEqual(60)
    }
    expect(stepwise).toBeGreaterThan(SEEDS / 100)
  })
  it('no radius for which the wrong formula gives the right number', () => {
    // Volume and lateral area of a cylinder agree for 2; volume and curved area of a ball, and of half a ball, for 3.
    const cylinder = ['silo', 'capsule', 'drilled', 'ball']
    const ball = ['scoop', 'capsule', 'ball']
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { params: p = {}, prompt } = drawLesson(COMPOSITE, lessonOf(COMPOSITE.id)!, seed).drawn!.draft
      if (p.ask === 'area') continue
      if (cylinder.includes(String(p.variant))) expect(p.r, prompt).not.toBe(2)
      if (ball.includes(String(p.variant))) expect(p.r, prompt).not.toBe(3)
    }
  })
  it('a ball that just fits', () =>
    expectDraft(
      ballDraft({ ...cm, thing: 'can', r: 6, balls: 1 }),
      { a: '432π', b: '288π', c: '144π' },
      { a: { gss_ball_height: '216π' }, b: { grs_sphere_third_left_off: '864π', grs_sphere_not_cubed: '48π' }, c: { gss_hole_added: '720π', gss_hole_ignored: '432π' } },
    ))
  it('three balls in a can', () =>
    // Can: 9π · 18 = 162π. One ball: 36π, three of them 108π.
    expectDraft(ballDraft({ ...cm, thing: 'can', r: 3, balls: 3 }), { a: '162π', b: '108π', c: '54π' }, { a: { gss_ball_height: '81π' }, b: { gss_piece_missed: '36π' }, c: { gss_hole_added: '270π', gss_piece_missed: '126π' } }))
  it('takes the exact answer in either order, and not rounded', () => {
    const left = drilledDraft({ ...cm, thing: 'wooden block', r: 3, l: 12, w: 12, t: 10, direct: true }).parts[0]!
    for (const text of ['1440 - 90π', '1440-90pi', '-90π + 1440', '1,440 − 90π cm³', '1440 - 90 π']) expect(gradePart(left, { a: text }).verdict, text).toBe('correct')
    expect(gradePart(left, { a: '1157.26' }).verdict).toBe('invalid')
  })
})

describe('gss.similar, by hand', () => {
  const cones = { ...cm, kind: 'cone', say: 0 } as const
  it('radii 6 and 9', () => {
    const p = { ...cones, measure: 'radius', a: 2, b: 3, g: 3 } as const
    expectDraft(
      pairDraft(p, ['lengths', 'areas', 'volumes']),
      { a: '2:3', b: '4:9', c: '8:27' },
      { a: { geo_area_ratio_reversed: '3:2', gss_added_same_amount: '3' }, b: { geo_area_ratio_not_squared: '2:3', geo_area_ratio_reversed: '9:4' }, c: { gss_volume_ratio_not_cubed: '2:3', gss_volume_ratio_squared: '4:9' } },
    )
    expectDraft(pairDraft(p, ['lengths', 'areas']), {}, { b: { gss_area_ratio_cubed: '8:27' } })
    expectDraft(pairDraft({ ...p, down: true }, ['lengths', 'areas', 'volumes']), { a: '3:2', b: '9:4', c: '27:8' })
  })
  it('areas 50π and 72π', () => {
    const draft = fromAreasDraft({ ...cones, a: 5, b: 6, k: 2 })
    expect(draft.prompt).toContain('50\\pi')
    expect(draft.prompt).toContain('72\\pi')
    expectDraft(draft, { a: '5:6', b: '125:216' }, { a: { geo_scale_from_areas_not_rooted: '25:36' }, b: { gss_volume_ratio_squared: '25:36', gss_volume_ratio_not_cubed: '5:6', geo_scale_from_areas_not_rooted: '15625:46656' } })
  })
  it('volumes 54 and 128', () => {
    const draft = fromVolumesDraft({ ...cones, kind: 'pyramid', a: 3, b: 4, k: 2 })
    expect(draft.prompt).toContain('$54$')
    expect(draft.prompt).toContain('$128$')
    expectDraft(draft, { a: '3:4', b: '9:16' }, { a: { gss_volume_ratio_not_rooted: '27:64' }, b: { geo_area_ratio_not_squared: '3:4', gss_area_ratio_cubed: '27:64' } })
    // √(27/64) = 3√3/8.
    expectDraft(draft, {}, { a: { gss_volume_ratio_not_rooted: '(3√3)/8' } })
  })
  it('heights 4 and 10, the small volume 24', () => {
    const p = { ...cones, measure: 'height', a: 2, b: 5, g: 2, what: 'volume', m: 3 } as const
    expectDraft(otherDraft(p), { a: '375' }, { a: { gss_volume_ratio_not_cubed: '60', gss_volume_ratio_squared: '150', geo_area_ratio_reversed: '192/125', gss_added_same_amount: '30' } })
    expectDraft(otherDraft({ ...p, down: true }), { a: '24' }, { a: { gss_volume_ratio_not_cubed: '150', gss_volume_ratio_squared: '60' } })
  })
  it('heights 4 and 6, the small area 40', () =>
    expectDraft(otherDraft({ ...cones, measure: 'height', a: 2, b: 3, g: 2, what: 'area', m: 10 }), { a: '90' }, { a: { geo_area_ratio_not_squared: '60', gss_area_ratio_cubed: '135', geo_area_ratio_reversed: '160/9', gss_added_same_amount: '42' } }))
  it('a cone 9 high, cut at 6 from the point', () => {
    const p = { kind: 'cone', a: 2, b: 3, g: 3, unit: 'cm', say: 0 } as const
    expectDraft(cutDraft(p, ['whole', 'below']), { a: '8:27', b: '8:19' }, { a: { gss_volume_ratio_squared: '4:9', gss_volume_ratio_not_cubed: '2:3' }, b: { gss_whole_for_piece: '8:27', gss_piece_not_similar: '8:1', geo_area_ratio_reversed: '19:8' } })
    expectDraft(cutDraft(p, ['whole', 'below']), {}, { b: { gss_piece_not_similar: '2:1' } })
    expectDraft(cutDraft(p, ['whole']), { a: '8:27' }, { a: { geo_part_to_part_for_whole: '8:19' } })
    expectDraft(cutDraft(p, ['below']), { a: '8:19' }, { a: { gss_whole_for_piece: '8:27' } })
  })
  it('the small cone to the piece below, asked alone: heights 10 and 25', () => {
    const draft = cutDraft({ kind: 'cone', a: 2, b: 5, g: 5, unit: 'cm', say: 0 }, ['below'])
    expectDraft(draft, { a: '8:117' }, { a: { gss_whole_for_piece: '8:125', gss_piece_not_similar: '2:3', gss_volume_ratio_squared: '4:21' } })
    expectDraft(draft, {}, { a: { gss_whole_for_piece: '2:5' } })
    expectDraft(draft, {}, { a: { gss_whole_for_piece: '4:25', gss_piece_not_similar: '8:27' } })
  })
  it('no card for the piece below sends her to part and whole, or to the cube of a ratio that is no scale factor', () => {
    for (const [a, b] of FACTORS) {
      const part = cutDraft({ kind: 'cone', a, b, g: 2, unit: 'cm', say: 0 }, ['below']).parts[0]!
      expect(part.traps.filter((t) => ['geo_part_to_part_for_whole', 'gss_volume_ratio_not_cubed'].includes(t.id)), `${a}:${b}`).toEqual([])
    }
  })
  it('a cut at half the height: 1:1 is not always a cube', () => {
    const part = cutDraft({ kind: 'cone', a: 1, b: 2, g: 2, unit: 'ft', say: 0 }, ['below']).parts[0]!
    const equal = part.traps.filter((t) => t.answer === '1:1')
    expect(equal.map((t) => t.id)).toEqual(['gss_piece_not_similar'])
    expect(equal[0]!.witness).toMatch(/^You treated the two pieces as equal\./)
  })
  it('cylinders that are similar', () => expectDraft(checkDraft({ kind: 'cylinder', first: [4, 10], second: [6, 15], unit: 'cm' }), { a: '2:3', b: '2:3', c: 'yes' }, { c: { gss_added_same_amount: 'no' } }))
  it('cylinders with equal differences', () => expectDraft(checkDraft({ kind: 'cylinder', first: [4, 10], second: [6, 12], unit: 'cm' }), { a: '2:3', b: '5:6', c: 'no' }, { c: { gss_added_same_amount: 'yes' } }))
  it('cylinders with nothing in common', () => expectDraft(checkDraft({ kind: 'cylinder', first: [4, 10], second: [6, 20], unit: 'cm' }), { a: '2:3', b: '1:2', c: 'no' }, { c: { gss_same_kind_similar: 'yes' } }))
  it('knows the scale factors in lowest terms', () => expect(FACTORS.map(([a, b]) => `${a}:${b}`)).toEqual(['1:2', '1:3', '1:4', '1:5', '1:6', '2:3', '2:5', '3:4', '3:5', '4:5', '5:6']))

  const ratio = cutDraft({ kind: 'cone', a: 2, b: 3, g: 3, unit: 'cm', say: 0 }, ['whole']).parts[0]!
  it.each(['8/27', '8:27', '8 : 27', '8 to 27', '16/54'])('reads %s', (text) => expect(gradePart(ratio, { a: text }).verdict).toBe('correct'))
})

// --- solved again from the words ----------------------------------------------------------------------------------------

/** The numbers of a sentence, with π worked out, by the words around them: `after` holds "#" where the number stands. */
function find(text: string, pattern: string): number | undefined {
  const m = new RegExp(pattern.replace('#', '([\\d,]+)(π?)')).exec(text)
  return m ? Number(m[1]!.replace(/,/g, '')) * (m[2] ? Math.PI : 1) : undefined
}

/** The volume of a round solid from its slices, which is exact for these: Simpson's rule on r(x)² from 0 to `h`. */
function slices(h: number, squared: (x: number) => number): number {
  const n = 40
  let sum = 0
  for (let i = 0; i <= n; i++) sum += squared((h * i) / n) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2)
  return (Math.PI * sum * h) / n / 3
}

solveAgain(SIMILAR_SOLIDS, 'gss.composite', (p) => {
  const text = readPlain(p.prompt)
  const across = find(text, 'diameter of #')
  const r = find(text, 'radius of #') ?? across! / 2
  const straight = (h: number) => slices(h, () => r * r)
  const pointed = (h: number) => slices(h, (x) => (r * (1 - x / h)) ** 2)
  const half = slices(r, (x) => r * r - x * x)
  const values: Record<string, number> = {}
  if (/each end/.test(text)) {
    const l = find(text, 'is # \\S+ long') ?? find(text, 'a length of #')!
    Object.assign(values, { 'Cylinder in the middle': straight(l), 'The two ends': 2 * half, 'Whole solid': straight(l) + 2 * half })
  } else if (/round hole/.test(text)) {
    const [, l, w, t] = /measures (\d+) \S+ by (\d+) \S+ and the block is (\d+)/.exec(text.replace(/,/g, ''))!.map(Number)
    Object.assign(values, { Block: l! * w! * t!, Hole: straight(t!), 'What is left': l! * w! * t! - straight(t!) })
  } else if (/the lid/.test(text)) {
    const n = /three balls/i.test(text) ? 3 : /two balls/i.test(text) ? 2 : 1
    const can = straight(2 * r * n)
    for (const name of ['Can', 'Gift box', 'Jar']) values[name] = can
    Object.assign(values, { Ball: 2 * half, 'All the balls': 2 * half * n, 'Empty space': can - 2 * half * n })
  } else if (/hemisphere/.test(text)) {
    const h = find(text, 'the cone is #') ?? find(text, 'on its point and is #') ?? find(text, 'a height of #')!
    const whole = pointed(h) + half
    Object.assign(values, { Cone: pointed(h), Hemisphere: half, 'Whole solid': whole, 'All the ice cream': whole })
  } else {
    const h = find(text, 'The cylinder is #') ?? find(text, 'height of the cylinder is #')!
    const up = find(text, 'the cone is #') ?? find(text, 'height of the cone is #')!
    // A cone unrolls to a sector with the slant height as its radius: half of slant times rim.
    const [side, roof] = [2 * r * Math.PI * h, (Math.hypot(r, up) * 2 * Math.PI * r) / 2]
    Object.assign(values, { Cylinder: straight(h), Cone: pointed(up), 'Whole solid': straight(h) + pointed(up), 'Side of the cylinder': side, 'Side of the cone': roof, 'Outside area': side + roof })
  }
  return Object.fromEntries(p.parts.map((part) => [part.id, values[part.label]]))
})

solveAgain(SIMILAR_SOLIDS, 'gss.similar', (p) => {
  const text = readPlain(p.prompt)
  const numbers = [...text.matchAll(/([\d,]*\d)(π?) (?:cm|m|ft|inches|square inches|cubic inches)/g)].map((m) => Number(m[1]!.replace(/,/g, '')) * (m[2] ? Math.PI : 1))
  if (/^The first/.test(text)) {
    const [r, h, R, H] = numbers as [number, number, number, number]
    const same = Math.abs(r / R - h / H) < 1e-9
    const choice = p.parts[2]!
    const wanted = choice.kind === 'choice' ? choice.choices.find((c) => /^Yes/.test(c.text) === same)! : undefined
    return { a: r / R, b: h / H, c: wanted?.id }
  }
  if (/plane parallel/.test(text)) {
    const [low, high] = [Math.min(...numbers), Math.max(...numbers)]
    // Volumes as slices of a solid whose width grows evenly from the point.
    const [small, whole] = [slices(low, (x) => x * x), slices(high, (x) => x * x)]
    return Object.fromEntries(p.parts.map((part) => [part.id, /whole/.test(part.label) ? small / whole : small / (whole - small)]))
  }
  const [x, y, given] = numbers as [number, number, number?]
  const back = /volumes? of/.test(text) || /^The volumes/.test(text) ? 3 : /areas/.test(text) ? 2 : 1
  if (given !== undefined) {
    const power = /The volume of/.test(text) ? 3 : 2
    const factor = /of the larger one is [\d,]+ \S*(?:\s(?:square|cubic))?[^.]*\.$/.test(text) && /The (?:volume|total area) of the larger/.test(text) ? x / y : y / x
    return { a: given * factor ** power }
  }
  const scale = (x / y) ** (1 / back)
  return Object.fromEntries(
    p.parts.map((part) => {
      const value = /areas/.test(part.label) ? scale ** 2 : /volumes/.test(part.label) ? scale ** 3 : scale
      return [part.id, /larger to smaller/.test(part.ask!) ? 1 / value : value]
    }),
  )
})
