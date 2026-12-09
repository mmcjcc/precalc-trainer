/**
 * Hand-worked prisms and pyramids. Each number is worked here from the formulas, then held against the
 * generator. A parenthetical slip is the value that mistake produces on this solid.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import { gradeGeoStage } from './grade'
import { handPrism, handPyramid } from './unit10Solids'

function trap(stage: { traps: { id: string; text: string }[] }, id: string): string {
  const found = stage.traps.find((t) => t.id === id)
  expect(found, id).toBeTruthy()
  return found!.text
}

describe('hand-worked prisms', () => {
  it('a rectangular prism 3 by 4 with height 5 has lateral area 70, total area 94 and volume 60', () => {
    const a = handPrism({ base: 'rectangle', l: 3, w: 4, h: 5, ask: ['lateral', 'total', 'volume'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['70', '94', '60'])
    // One base only: 82. No bases: the lateral area, 70, given as the total.
    expect(trap(a.stages[1]!, 'geo_prism_one_base')).toBe('82')
    expect(trap(a.stages[1]!, 'geo_bases_left_off')).toBe('70')
    expect(gradeGeoStage(a, 'b', '82').verdict).toBe('mistake')
  })

  it('a right triangular prism with legs 3 and 4 and height 10 has lateral area 120, total area 132 and volume 60', () => {
    const a = handPrism({ base: 'right', l: 3, w: 4, c: 5, h: 10, ask: ['lateral', 'total', 'volume'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['120', '132', '60'])
    // The third that belongs on a pyramid: 20.
    expect(trap(a.stages[2]!, 'geo_prism_volume_third')).toBe('20')
    expect(gradeGeoStage(a, 'c', '20')).toMatchObject({ verdict: 'mistake', mistake: 'geo_prism_volume_third' })
  })

  it('a regular hexagonal prism of edge 4 and height 10 has lateral area 240, total area 240 + 48√3 and volume 240√3', () => {
    const a = handPrism({ base: 'hexagon', l: 4, h: 10, ask: ['lateral', 'total', 'volume'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['240', '240 + 48√3', '240√3'])
    expect(a.stages[1]!.sum).toBe(true)
  })

  it('an equilateral triangular prism of edge 6 and height 5 has total area 90 + 18√3 and volume 45√3', () => {
    // The lateral area is 90, which the shared gate reserves, so this problem does not ask it on its own.
    const a = handPrism({ base: 'equilateral', l: 6, h: 5, ask: ['total', 'volume'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['90 + 18√3', '45√3'])
    expect(trap(a.stages[0]!, 'geo_bases_left_off')).toBe('90')
  })

  it('a cube of edge 5 has lateral area 100, total area 150 and volume 125', () => {
    const a = handPrism({ base: 'cube', l: 5, ask: ['lateral', 'total', 'volume'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['100', '150', '125'])
  })

  it('a cube with total area 150 has edge 5', () => {
    const a = handPrism({ base: 'cube', l: 5, ask: ['edge'], reverse: true }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['5'])
    expect(a.prompt).toContain('150')
    expect(a.prompt).not.toContain('height')
  })

  it('a rectangular prism with base 6 by 4 and volume 120 has height 5', () => {
    const a = handPrism({ base: 'rectangle', l: 6, w: 4, h: 5, ask: ['height'], reverse: true }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['5'])
    expect(a.prompt).toContain('120')
    expect(trap(a.stages[0]!, 'geo_prism_volume_third')).toBe('15')
  })
})

describe('hand-worked pyramids', () => {
  it('a square pyramid with base edge 10 and height 12 has slant height 13, lateral area 260, total area 360 and volume 400', () => {
    const a = handPyramid({
      base: 'square',
      s: 10,
      given: 'height',
      n: 12,
      ask: ['slant', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['13', '260', '360', '400'])
    // No third: 1200. The slant height used as the height: 1300/3. The height used as the slant height: 240.
    expect(trap(a.stages[3]!, 'geo_pyramid_volume_not_third')).toBe('1200')
    expect(trap(a.stages[3]!, 'geo_slant_for_height')).toBe('1300/3')
    expect(trap(a.stages[1]!, 'geo_height_for_slant')).toBe('240')
    expect(gradeGeoStage(a, 'd', '1200')).toMatchObject({ verdict: 'mistake', mistake: 'geo_pyramid_volume_not_third' })
    expect(gradeGeoStage(a, 'd', '1300/3')).toMatchObject({ verdict: 'mistake', mistake: 'geo_slant_for_height' })
    expect(gradeGeoStage(a, 'b', '240')).toMatchObject({ verdict: 'mistake', mistake: 'geo_height_for_slant' })
  })

  it('a square pyramid with base edge 6 and slant height 5 has height 4, lateral area 60, total area 96 and volume 48', () => {
    const a = handPyramid({
      base: 'square',
      s: 6,
      given: 'slant',
      n: 5,
      ask: ['height', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['4', '60', '96', '48'])
    // Two bases: 132.
    expect(trap(a.stages[2]!, 'geo_pyramid_two_bases')).toBe('132')
    expect(gradeGeoStage(a, 'c', '132')).toMatchObject({ verdict: 'mistake', mistake: 'geo_pyramid_two_bases' })
  })

  it('a square pyramid with base edge 8 and height 3 has slant height 5, lateral area 80, total area 144 and volume 64', () => {
    const a = handPyramid({
      base: 'square',
      s: 8,
      given: 'height',
      n: 3,
      ask: ['slant', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['5', '80', '144', '64'])
  })

  it('a square pyramid with base edge 6 and lateral edge 5 has slant height 4, height √7, lateral area 48, total area 84 and volume 12√7', () => {
    const a = handPyramid({
      base: 'square',
      s: 6,
      given: 'edge',
      n: 5,
      ask: ['slant', 'height', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['4', '√7', '48', '84', '12√7'])
    // The lateral edge used as the slant height: 60.
    expect(trap(a.stages[2]!, 'geo_lateral_edge_for_slant')).toBe('60')
    expect(gradeGeoStage(a, 'c', '60')).toMatchObject({ verdict: 'mistake', mistake: 'geo_lateral_edge_for_slant' })
  })

  it('a regular hexagonal pyramid with base edge 6 and height 9: the areas, then the volume, because the two are equal', () => {
    // Total area and volume are both 162√3, so one problem cannot ask both.
    const areas = handPyramid({
      base: 'hexagon',
      s: 6,
      given: 'height',
      n: 9,
      ask: ['slant', 'lateral', 'total'],
    }).answer
    expect(areas.stages.map((s) => s.answerText)).toEqual(['6√3', '108√3', '162√3'])
    const volume = handPyramid({
      base: 'hexagon',
      s: 6,
      given: 'height',
      n: 9,
      ask: ['volume'],
    }).answer
    expect(volume.stages.map((s) => s.answerText)).toEqual(['162√3'])
    expect(trap(volume.stages[0]!, 'geo_pyramid_volume_not_third')).toBe('486√3')
  })

  it('a square pyramid with base edge 6 and volume 48 has height 4', () => {
    const built = handPyramid({ base: 'square', s: 6, given: 'volume', h: 4, ask: ['height'] })
    const a = built.answer
    expect(built.title).toBe('Working backwards')
    expect(a.stages.map((s) => s.answerText)).toEqual(['4'])
    expect(a.prompt).toContain('48')
    expect(trap(a.stages[0]!, 'geo_pyramid_volume_not_third')).toBe('4/3')
  })

  it('a square pyramid with base edge 10 and lateral area 260 has slant height 13', () => {
    const a = handPyramid({ base: 'square', s: 10, given: 'lateral', ell: 13, ask: ['slant'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['13'])
    expect(a.prompt).toContain('260')
    // 260 ÷ 40 without the half: 13/2. No square root is taken here, so no Pythagorean slip is named.
    expect(trap(a.stages[0]!, 'geo_area_not_halved')).toBe('13/2')
    expect(a.stages[0]!.traps.some((t) => t.id.startsWith('trig_') || t.id === 'geo_apothem_for_radius')).toBe(false)
  })

  it('a square pyramid with base edge 8 and volume 128 has height 6; the perimeter in place of the base gives 3V ÷ 32 = 12', () => {
    const a = handPyramid({ base: 'square', s: 8, given: 'volume', h: 6, ask: ['height'] }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['6'])
    expect(a.prompt).toContain('128')
    expect(trap(a.stages[0]!, 'geo_perimeter_for_area')).toBe('12')
    expect(a.stages[0]!.traps.some((t) => t.id.startsWith('trig_'))).toBe(false)
  })

  it('a square pyramid with base edge 6 and lateral edge 5: adding the squares for the slant height gives √34', () => {
    const a = handPyramid({ base: 'square', s: 6, given: 'edge', n: 5, ask: ['slant', 'height', 'lateral', 'total', 'volume'] })
      .answer
    // √(5² + 3²) = √34; the slant height is a leg here, so a subtraction slip is not offered.
    expect(trap(a.stages[0]!, 'trig_pythag_added')).toBe('√34')
    expect(a.stages[0]!.traps.some((t) => t.id === 'trig_pythag_subtracted')).toBe(false)
  })

  it('a right prism with legs 6 and 8 and volume 312 has height 13; the half left off the base gives 13/2', () => {
    const a = handPrism({ base: 'right', l: 6, w: 8, h: 13, ask: ['height'], reverse: true }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['13'])
    expect(trap(a.stages[0]!, 'geo_area_not_halved')).toBe('13/2')
  })
})

describe('worked reveals show the computation', () => {
  it('square pyramid with base 16 and height 10 shows the slant, lateral, total and volume work, with apex above the base', () => {
    const a = handPyramid({
      base: 'square',
      s: 16,
      given: 'height',
      n: 10,
      ask: ['slant', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['2√41', '64√41', '256 + 64√41', '2560/3'])
    expect(a.stages[0]!.reveal).toEqual(['Apothem a = 8.', 'Use ℓ² = h² + a² = 10² + 8² = 164, so ℓ = 2√41.'])
    expect(a.stages[1]!.reveal).toEqual(['L = ½ · p · ℓ = ½ · 64 · 2√41 = 64√41.'])
    expect(a.stages[2]!.reveal).toEqual(['B = 16² = 256.', 'T = L + B = 256 + 64√41.'])
    expect(a.stages[3]!.reveal).toEqual(['V = ⅓ · B · h = ⅓ · 256 · 10 = 2560/3.'])
    const apex = a.figure.points.find((p) => p.id === 'a')!
    const center = a.figure.points.find((p) => p.id === 'o')!
    const baseMaxY = Math.max(...a.figure.points.filter((p) => /^b\d+$/.test(p.id)).map((p) => p.y))
    expect(Math.abs(apex.x - center.x)).toBeLessThan(1e-4)
    expect(Math.abs(apex.y - center.y - 10)).toBeLessThan(1e-4)
    expect(apex.y).toBeGreaterThan(baseMaxY)
  })

  it('regular hexagonal pyramid with base 12 and height 10 writes the hexagon base area once and shows every step', () => {
    const a = handPyramid({
      base: 'hexagon',
      s: 12,
      given: 'height',
      n: 10,
      ask: ['slant', 'lateral', 'total', 'volume'],
    }).answer
    expect(a.stages.map((s) => s.answerText)).toEqual(['4√13', '144√13', '216√3 + 144√13', '720√3'])
    expect(a.stages[0]!.reveal).toEqual(['Apothem a = 6√3.', 'Use ℓ² = h² + a² = 10² + (6√3)² = 208, so ℓ = 4√13.'])
    expect(a.stages[1]!.reveal).toEqual(['L = ½ · p · ℓ = ½ · 72 · 4√13 = 144√13.'])
    expect(a.stages[2]!.reveal).toEqual(['B = (3√3/2) · 12² = 216√3.', 'T = L + B = 216√3 + 144√13.'])
    expect(a.stages[3]!.reveal).toEqual(['V = ⅓ · B · h = ⅓ · 216√3 · 10 = 720√3.'])
    const apex = a.figure.points.find((p) => p.id === 'a')!
    const center = a.figure.points.find((p) => p.id === 'o')!
    const baseMaxY = Math.max(...a.figure.points.filter((p) => /^b\d+$/.test(p.id)).map((p) => p.y))
    expect(Math.abs(apex.x - center.x)).toBeLessThan(1e-4)
    expect(Math.abs(apex.y - center.y - 10)).toBeLessThan(1e-4)
    expect(apex.y).toBeGreaterThan(baseMaxY)
  })

  it('reverse slant height from lateral area and cube edge from total area show the backward steps', () => {
    const pyr = handPyramid({ base: 'square', s: 14, given: 'lateral', ell: 15, ask: ['slant'] }).answer
    expect(pyr.stages[0]!.answerText).toBe('15')
    expect(pyr.stages[0]!.reveal).toEqual(['L = ½ · p · ℓ gives 420 = ½ · 56 · ℓ.', 'So ℓ = 420 ÷ 28 = 15.'])
    const cube = handPrism({ base: 'cube', l: 5, ask: ['edge'], reverse: true }).answer
    expect(cube.stages[0]!.reveal).toEqual(['T = 6s² gives 150 = 6s², so s² = 25 and s = 5.'])
  })
})

describe('generated pyramids use textbook numbers', () => {
  it('heights and slant heights are whole or whole multiples of small roots, and every radicand is at most 50', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const a = generateProblem('geoPrismsPyramids', 'sv.pyramid', seed).answer as GeometryAnswer
      for (const s of a.stages) {
        for (const m of s.answerText.matchAll(/√(\d+)/g)) expect(Number(m[1]), `seed ${seed}: ${s.answerText}`).toBeLessThanOrEqual(50)
        if (s.label === 'Height' || s.label === 'Slant height') expect(s.answerText, `seed ${seed}`).not.toContain('/')
      }
    }
  }, 240_000)
})
