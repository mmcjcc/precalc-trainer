/** Cylinders, cones and spheres: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson, lessonOf } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import { valueOf } from '@/content/parts/leaks'
import type { PartsAnswer } from '@/content/parts/types'
import { ROUND_SOLIDS } from '.'
import { coneDraft, heightFromVolumeDraft, radiusFromLateralDraft, TRIPLES } from './cone'
import { cylinderDraft, heightFromLateralDraft, heightFromTotalDraft, radiusFromVolumeDraft } from './cylinder'
import { fromAreaDraft, fromVolumeDraft, hemisphereDraft, SPHERE, sphereDraft } from './sphere'

lessonContract(ROUND_SOLIDS, {
  repeats: {
    'grs.cone/d': { max: 0.25, reason: 'only a cone with whole sides has a fourth part, and eleven right triangles with whole sides fit' },
  },
})

const cm = { unit: 'cm', say: 0 } as const
const SEEDS = process.env.SWEEP ? 1000 : 200

describe('grs.cylinder, by hand', () => {
  it('radius 5, height 8', () =>
    expectDraft(
      cylinderDraft({ ...cm, r: 5, h: 8 }, ['lateral', 'total', 'volume']),
      { a: '80π', b: '130π', c: '200π' },
      {
        a: { geo_circle_radius_as_diameter: '40π', geo_circle_diameter_as_radius: '160π', geo_pi_left_off: '80' },
        b: { grs_bases_left_off: '80π', grs_cylinder_one_base: '105π', geo_circle_radius_not_squared: '90π' },
        c: { geo_circle_radius_not_squared: '40π', geo_circle_diameter_as_radius: '800π', grs_cylinder_third: '200π/3', grs_area_volume_swapped: '80π' },
      },
    ))
  it('the volume given for an area that is asked without it', () =>
    expectDraft(cylinderDraft({ ...cm, r: 5, h: 8 }, ['lateral', 'total']), {}, { a: { grs_area_volume_swapped: '200π' }, b: { grs_area_volume_swapped: '200π' } }))
  it('diameter 14, height 3', () =>
    expectDraft(
      cylinderDraft({ ...cm, r: 7, h: 3, across: true }, ['lateral', 'total', 'volume']),
      { a: '42π', b: '140π', c: '147π' },
      { a: { geo_circle_diameter_as_radius: '84π' }, b: { geo_circle_diameter_as_radius: '476π' }, c: { geo_circle_diameter_as_radius: '588π' } },
    ))
  it('back from the volume', () =>
    expectDraft(
      radiusFromVolumeDraft({ ...cm, r: 6, h: 8 }),
      { a: '6', b: '168π' },
      { a: { grs_radius_not_rooted: '36', grs_cylinder_third: '6√3', geo_circle_diameter_as_radius: '12' } },
    ))
  it('half of the radius squared', () => expectDraft(radiusFromVolumeDraft({ ...cm, r: 6, h: 8 }), {}, { a: { grs_radius_not_rooted: '18' } }))
  it('with radius 4, half of the radius squared is also the diameter: the note tells both', () => {
    const part = radiusFromVolumeDraft({ ...cm, r: 4, h: 11 }).parts[0]!
    expectDraft(radiusFromVolumeDraft({ ...cm, r: 4, h: 11 }), { a: '4' }, { a: { geo_circle_diameter_as_radius: '8' } })
    const note = part.traps.find((t) => t.answer === '8')!.witness
    expect(note).toMatch(/^Two mistakes lead to this number\. You gave the distance all the way across\..* Or you have half of the radius squared\./)
    expect(radiusFromVolumeDraft({ ...cm, r: 6, h: 11 }).parts[0]!.traps.find((t) => t.answer === '12')!.witness).toMatch(/^You gave the distance all the way across/)
  })
  it('joins two stories of one number into sentences', () => {
    // Radius 3, height 6: 2πrh = 36π is the side alone, and also πrh + 2πr².
    const part = cylinderDraft({ ...cm, r: 3, h: 6 }, ['total']).parts[0]!
    expect(part.traps.find((t) => t.answer === '36π')!.witness).toMatch(/total area too\. Or for the side you used π times the radius\./)
    const drawn = Array.from({ length: SEEDS }, (_, i) => ROUND_SOLIDS.templates.flatMap((t) => drawLesson(t, lessonOf(t.id)!, i + 1).drawn!.answer.parts)).flat()
    const joined = drawn.flatMap((p) => p.traps.map((t) => t.witness)).filter((w) => w.startsWith('Two mistakes'))
    expect(joined.length).toBeGreaterThan(0)
    expect(joined.filter((w) => !/ (Or (you|in|for)|It is also|It also comes) /.test(w))).toEqual([])
  })
  it('back from the lateral area', () =>
    expectDraft(heightFromLateralDraft({ ...cm, r: 5, h: 6 }), { a: '6', b: '150π' }, { a: { geo_circle_radius_as_diameter: '12', grs_area_volume_swapped: '12/5' } }))
  it('back from the total area', () => expectDraft(heightFromTotalDraft({ ...cm, r: 4, h: 8 }), { a: '8' }, { a: { grs_bases_left_off: '12', grs_cylinder_one_base: '10' } }))
})

describe('grs.cone, by hand', () => {
  it('radius 5, height 12', () =>
    expectDraft(
      coneDraft({ ...cm, r: 5, h: 12 }, 'height', ['lateral', 'total', 'volume']),
      { a: '13', b: '65π', c: '90π', d: '100π' },
      {
        a: { trig_pythag_subtracted: '√119', trig_side_not_rooted: '169', grs_lengths_added: '17' },
        b: { grs_height_for_slant: '60π', grs_cone_lateral_doubled: '130π' },
        c: { grs_bases_left_off: '65π', grs_cone_two_bases: '115π' },
        d: { grs_cone_not_third: '300π', grs_slant_for_height: '325π/3', geo_circle_radius_not_squared: '20π', geo_circle_diameter_as_radius: '400π' },
      },
    ))
  it('diameter 16, slant height 17', () =>
    expectDraft(
      coneDraft({ ...cm, r: 8, h: 15, across: true }, 'slant', ['lateral', 'total', 'volume']),
      { a: '15', b: '136π', c: '200π', d: '320π' },
      { a: { trig_pythag_added: '√353', grs_diameter_for_leg: '√33', trig_side_not_rooted: '225', grs_lengths_added: '9' }, b: { geo_circle_diameter_as_radius: '272π' }, d: { grs_cone_not_third: '960π', grs_slant_for_height: '1088π/3' } },
    ))
  it('back from the volume', () =>
    expectDraft(heightFromVolumeDraft({ ...cm, r: 4, h: 9 }), { a: '9', b: '√97' }, { a: { grs_cone_not_third: '3', geo_circle_radius_not_squared: '36' }, b: { trig_side_not_rooted: '97', trig_pythag_subtracted: '√65' } }))
  it('back from the lateral area', () => expectDraft(radiusFromLateralDraft(5, 12, 'cm', cm), { a: '5', b: '85π' }, { a: { grs_cone_lateral_doubled: '5/2' }, b: { grs_cone_two_bases: '110π', grs_bases_left_off: '60π' } }))
  it('a slant height with a root', () =>
    expectDraft(coneDraft({ ...cm, r: 6, h: 4 }, 'height', ['lateral', 'volume']), { a: '2√13', b: '12π√13', c: '48π' }, { b: { grs_height_for_slant: '24π', grs_cone_lateral_doubled: '24π√13' }, c: { grs_slant_for_height: '24π√13' } }))
  it('knows the right triangles with whole sides', () => {
    expect(TRIPLES.map((t) => t.join('-')).sort()).toEqual(['10-24-26', '12-16-20', '12-5-13', '12-9-15', '3-4-5', '4-3-5', '5-12-13', '6-8-10', '7-24-25', '8-15-17', '8-6-10', '9-12-15'].sort())
  })
})

describe('grs.sphere, by hand', () => {
  it('radius 6', () => {
    expectDraft(sphereDraft({ ...cm, r: 6 }, ['area', 'volume']), { a: '144π', b: '288π' }, { b: { grs_sphere_third_left_off: '864π', grs_sphere_not_cubed: '48π', grs_area_volume_swapped: '144π', geo_circle_diameter_as_radius: '2304π' } })
    expectDraft(sphereDraft({ ...cm, r: 6 }, ['area']), { a: '144π' }, { a: { grs_sphere_four_left_off: '36π', grs_area_volume_swapped: '288π', geo_circle_diameter_as_radius: '576π' } })
  })
  it('diameter 8', () =>
    expectDraft(sphereDraft({ ...cm, r: 4, across: true }, ['area', 'volume']), { a: '64π', b: '256π/3' }, { a: { geo_circle_diameter_as_radius: '256π' }, b: { geo_circle_diameter_as_radius: '2048π/3' } }))
  it('has 150 different problems in 300 seeds, though only thirteen radii fit', () =>
    expect(new Set(Array.from({ length: 300 }, (_, i) => drawLesson(SPHERE, lessonOf(SPHERE.id)!, i + 1).drawn!.answer.prompt)).size).toBeGreaterThanOrEqual(150))
  it('says “an area”', () => expect(fromAreaDraft({ ...cm, r: 5 }).prompt).toMatch(/^A sphere has an area of /))
  it('back from the area', () => expectDraft(fromAreaDraft({ ...cm, r: 5 }), { a: '5', b: '500π/3' }, { a: { grs_radius_not_rooted: '25', grs_sphere_four_left_off: '10' } }))
  it('back from the volume', () => {
    const draft = fromVolumeDraft({ ...cm, r: 15 })
    expect(draft.prompt).toContain('4{,}500\\pi')
    expectDraft(draft, { a: '15', b: '900π' }, { a: { grs_cube_root_as_square: '15√15' } })
    expectDraft(draft, {}, { a: { grs_cube_root_as_square: '1125' } })
    expectDraft(draft, {}, { a: { grs_cube_root_as_square: '3375' } })
  })
  it('a hemisphere with radius 9', () => {
    expectDraft(hemisphereDraft({ ...cm, r: 9 }, ['area', 'volume']), { a: '243π', b: '486π' }, { a: { grs_hemisphere_face_left_off: '162π', grs_hemisphere_not_halved: '405π' }, b: { grs_hemisphere_not_halved: '972π' } })
    expectDraft(hemisphereDraft({ ...cm, r: 9 }, ['area']), {}, { a: { grs_hemisphere_not_halved: '324π', grs_area_volume_swapped: '486π' } })
  })
})

describe('notes and things', () => {
  const drawn = ROUND_SOLIDS.templates.flatMap((t) => Array.from({ length: SEEDS }, (_, i) => ({ at: `${t.id} ${i + 1}`, ...drawLesson(t, lessonOf(t.id)!, i + 1).drawn! })))
  it('“the answer comes out too big” is said only where it does', () =>
    expect(
      drawn.flatMap(({ at, answer }) =>
        answer.parts.flatMap((part) => part.traps.filter((t) => t.id === 'geo_circle_diameter_as_radius' && part.kind === 'exact' && !(valueOf(t.answer)! > valueOf(part.answer)!)).map(() => `${at} ${part.id}`)),
      ),
    ).toEqual([]))
  it('every thing can have the size that is printed', () => {
    // Centimeters: the largest radius or height that a person would believe.
    const largest: Record<string, number> = { candle: 35, 'soup can': 16, drum: 60, 'piece of chocolate': 8, 'wooden game piece': 13, 'paper party hat': 36, ball: 76, 'glass globe': 40, balloon: 50, paperweight: 11, 'wooden knob': 11, 'wooden footrest': 50, 'block of ice': 80, 'round column': 700 }
    const least: Record<string, number> = { 'hot-air balloon': 600, 'gas tank': 90, 'water tank': 90, 'storage tank': 90, 'pile of sand': 90, 'pile of gravel': 90, 'stone monument': 90, 'concrete base': 60, 'block of stone': 60 }
    const cmOf: Record<string, number> = { cm: 1, m: 100, in: 2.54, ft: 30.48 }
    const wrong: string[] = []
    let things = 0
    for (const { at, answer, draft } of drawn) {
      const text = readPlain(answer.prompt)
      const thing = /^An? (.+) has the shape of a/.exec(text)?.[1]
      if (!thing) continue
      things++
      const p = draft.params as { r: number; h?: number; s?: number; unit: string }
      const h = p.h ?? (p.s === undefined ? undefined : Math.sqrt(p.s ** 2 - p.r ** 2))
      const unit = cmOf[p.unit]!
      if (!(thing in largest) && !(thing in least)) wrong.push(`${at}: no size known for ${thing}`)
      if (Math.max(p.r, h ?? 0) * unit > (largest[thing] ?? Infinity) || p.r * unit < (thing in least ? least[thing]! : 0)) wrong.push(`${at}: ${text}`)
      if (/^pile/.test(thing) && h! >= 0.8 * p.r) wrong.push(`${at}: too steep: ${text}`)
    }
    expect(wrong).toEqual([])
    expect(things).toBeGreaterThan(drawn.length / 10)
  })
})

describe('answers as she writes them', () => {
  const part = cylinderDraft({ ...cm, r: 5, h: 8 }, ['volume']).parts[0]!
  it.each(['200π', '200 π', '200pi', '200π cm³', '200π cm^3', '200*π', 'π200', '200·π', 'V = 200π'])('%s', (text) => expect(gradePart(part, { a: text }).verdict).toBe('correct'))
  it('a rounded decimal is a note, not a cross', () => expect(gradePart(part, { a: '628.32' }).verdict).toBe('invalid'))
  const long = fromVolumeDraft({ ...cm, r: 10 }).parts[1]!
  it.each(['400π', '400π cm²', '400 pi square centimeters'])('%s', (text) => expect(gradePart(long, { b: text }).verdict).toBe('correct'))
  it('a comma in a long number', () => expect(gradePart(sphereDraft({ ...cm, r: 15 }, ['volume']).parts[0]!, { a: '4,500π' }).verdict).toBe('correct'))
})

// --- solved again from the words ----------------------------------------------------------------------------------------

/** "a radius of 5 cm", "The radius of a cone is 5 cm", "Its volume is 1,372π/3 cm³": the number behind a name. */
function named(text: string, name: string): number | undefined {
  const m = new RegExp(`(?<!slant )${name}(?: of a [a-z ]+)? (?:of|is) (\\d[\\d,]*)(π?)(?:/(\\d+))?`).exec(text)
  return m ? (Number(m[1]!.replace(/,/g, '')) * (m[2] ? Math.PI : 1)) / Number(m[3] ?? 1) : undefined
}

const facts = (p: PartsAnswer) => {
  const text = readPlain(p.prompt)
  const across = named(text, 'diameter')
  return { text, r: named(text, 'radius') ?? (across === undefined ? undefined : across / 2), h: named(text, 'height'), s: named(text, 'slant height'), lateral: named(text, 'lateral area'), total: named(text, 'total area'), area: named(text, 'area'), volume: named(text, 'volume') }
}

/** Finds the x between 0 and 100 where a growing quantity reaches the one that is given. */
function search(quantity: (x: number) => number, wanted: number): number {
  let [lo, hi] = [0, 100]
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2
    if (quantity(mid) < wanted) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** The value that belongs to each part, by its label. */
const answersFor = (p: PartsAnswer, values: Record<string, number>) => Object.fromEntries(p.parts.map((part) => [part.id, values[part.label]]))

solveAgain(ROUND_SOLIDS, 'grs.cylinder', (p) => {
  const f = facts(p)
  const side = (r: number, h: number) => Math.PI * (2 * r) * h
  const paint = (r: number, h: number) => side(r, h) + 2 * Math.PI * r ** 2
  const fill = (r: number, h: number) => Math.PI * r ** 2 * h
  const r = f.r ?? search((x) => fill(x, f.h!), f.volume!)
  const h = f.h ?? (f.total !== undefined ? search((x) => paint(r, x), f.total) : search((x) => side(r, x), f.lateral!))
  return answersFor(p, { Radius: r, Height: h, 'Lateral area': side(r, h), 'Total area': paint(r, h), Volume: fill(r, h) })
})

solveAgain(ROUND_SOLIDS, 'grs.cone', (p) => {
  const f = facts(p)
  const fill = (r: number, h: number) => (Math.PI * r ** 2 * h) / 3
  const r = f.r ?? search((x) => Math.PI * x * f.s!, f.lateral!)
  const s0 = f.s
  const h = f.h ?? (s0 !== undefined ? s0 * Math.sin(Math.acos(r / s0)) : search((x) => fill(r, x), f.volume!))
  const s = s0 ?? Math.hypot(r, h)
  return answersFor(p, { Radius: r, Height: h, 'Slant height': s, 'Lateral area': Math.PI * r * s, 'Total area': Math.PI * r * (s + r), Volume: fill(r, h) })
})

solveAgain(ROUND_SOLIDS, 'grs.sphere', (p) => {
  const f = facts(p)
  const half = /hemisphere/.test(f.text)
  const skin = (r: number) => Math.PI * (2 * r) ** 2
  const fill = (r: number) => (Math.PI * (2 * r) ** 3) / 6
  const r = f.r ?? (f.area !== undefined ? search(skin, f.area) : search(fill, f.volume!))
  return answersFor(p, { Radius: r, Area: skin(r), 'Total area': skin(r) / 2 + Math.PI * r * r, Volume: half ? fill(r) / 2 : fill(r) })
})
