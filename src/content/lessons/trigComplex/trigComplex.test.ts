/** Complex numbers in trig form: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
// Two of its mistakes belong to the vectors lesson.
import '../vectors'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsTemplate } from '@/content/parts/types'
import { makeRng, mixSeed } from '@/content/rng'
import { TRIG_COMPLEX } from '.'
import { fromTrigDraft, toTrigDraft } from './convert'
import { POWER, powerDraft } from './power'
import { PRODUCT, productDraft } from './product'
import { rootsDraft } from './roots'

lessonContract(TRIG_COMPLEX, {
  repeats: {
    'zt.convert/a': { max: 0.16, reason: 'whole numbers with no fraction ask for an even modulus up to 12 beside a 30° or 60° angle' },
    'zt.product/a': { max: 0.14, reason: 'whole quotients are 2 to 12, and the small products land on the same numbers' },
    'zt.power/a': { max: 0.35, reason: 'the bases have a modulus of k√2 or 2k with k up to 4, so that the powers stay small enough to write' },
    'zt.power/c': { max: 0.16, reason: 'powers up to 1024, and 64 is a power of three of the moduli' },
    'zt.power/d': { max: 0.25, reason: 'multiples of 30° and 45°, and the exponent brings many angles to the same few: a cube at 60° and a fourth power at 45° both land on 180°' },
    'zt.roots/a': { max: 0.45, reason: 'the root of the modulus is 2 to 5, so that the modulus of w is a power she can recognize' },
    'zt.roots/b': { max: 0.5, reason: 'a whole turn over 2, 3, 4, 5 or 6 roots, and cube roots are the most common' },
    'zt.roots/c': { max: 0.15, reason: 'a real or imaginary w leaves only a few first angles, 45° for four different roots' },
  },
})

describe('zt.convert, by hand', () => {
  it('−1 + √3 i', () =>
    expectDraft(toTrigDraft([-1, 1], [1, 3], 'deg'), { a: '2', b: '120' }, { a: { trig_r_not_rooted: '4' }, b: { vec_angle_calculator: '−60', trig_tan_inverted: '150' } }))
  it('3 − 3i', () => expectDraft(toTrigDraft([3, 1], [-3, 1], 'deg'), { a: '3√2', b: '315' }, { a: { trig_r_not_rooted: '18' }, b: { vec_angle_wrong_half: '135' } }))
  it('−2√3 − 2i, radians', () =>
    expectDraft(toTrigDraft([-2, 3], [-2, 1], 'rad'), { a: '4', b: '7π/6' }, { a: { trig_r_not_rooted: '16' }, b: { vec_angle_calculator: 'π/6', trig_tan_inverted: '4π/3' } }))
  it('−6', () => expectDraft(toTrigDraft([-6, 1], [0, 1], 'deg'), { a: '6', b: '180' }, { a: { trig_r_not_rooted: '36' } }))
  it('6(cos 150° + i sin 150°)', () =>
    expectDraft(fromTrigDraft([6, 1], 150, 'deg'), { a: '−3√3 + 3i' }, { a: { trig_sin_cos_swapped: '3 − 3√3 i', trig_sign_quadrant: '3√3 + 3i', zt_r_one_part: '−3√3 + (1/2)i' } }))
  it('4√2(cos 5π/4 + i sin 5π/4)', () => {
    const draft = fromTrigDraft([4, 2], 225, 'rad')
    expectDraft(draft, { a: '−4 − 4i' }, { a: { trig_sign_quadrant: '4 + 4i', zt_r_one_part: '−4 − (√2/2)i' } })
    // The two parts are equal, so swapping them changes nothing and is not listed.
    expect(draft.parts[0]!.traps.map((t) => t.id)).not.toContain('trig_sin_cos_swapped')
  })
  it('knows tan⁻¹ plus a whole turn as the same slip', () => {
    expectDraft(toTrigDraft([-1, 1], [1, 3], 'deg'), {}, { b: { vec_angle_calculator: '300' } })
    expectDraft(toTrigDraft([-1, 1], [1, 3], 'rad'), { b: '2π/3' }, { b: { vec_angle_calculator: '5π/3' } })
  })
})

describe('zt.product, by hand', () => {
  it('3 at 40° times 5 at 65°', () => {
    const draft = productDraft('product', { r: 3, deg: 40 }, { r: 5, deg: 65 }, 'deg')
    expectDraft(draft, { a: '15', b: '105' }, { a: { zt_moduli_added: '8' }, b: { zt_angles_multiplied: '2600' } })
    expect(draft.parts).toHaveLength(2)
  })
  it('12 at 200° over 3 at 80°', () =>
    expectDraft(
      productDraft('quotient', { r: 12, deg: 200 }, { r: 3, deg: 80 }, 'deg'),
      { a: '4', b: '120', c: '−2 + 2√3 i' },
      { a: { zt_moduli_added: '9' }, b: { zt_quotient_angles_added: '280', zt_quotient_reversed: '240' }, c: { trig_sin_cos_swapped: '2√3 − 2i', zt_r_one_part: '−2 + (√3/2)i' } },
    ))
  it('2 at 250° times 6 at 170°', () =>
    expectDraft(
      productDraft('product', { r: 2, deg: 250 }, { r: 6, deg: 170 }, 'deg'),
      { a: '12', b: '60', c: '6 + 6√3 i' },
      { a: { zt_moduli_added: '8' }, b: { zt_angles_multiplied: '42500' }, c: { trig_sin_cos_swapped: '6√3 + 6i', zt_r_one_part: '6 + (√3/2)i' } },
    ))
  it('8 at π/3 over 2 at 5π/6', () =>
    expectDraft(
      productDraft('quotient', { r: 8, deg: 60 }, { r: 2, deg: 150 }, 'rad'),
      { a: '4', b: '3π/2', c: '−4i' },
      { a: { zt_moduli_added: '6' }, b: { zt_quotient_angles_added: '7π/6', zt_quotient_reversed: 'π/2' }, c: { trig_sin_cos_swapped: '−4', zt_r_one_part: '−i' } },
    ))
  it('knows an angle slip in and out of one turn, and takes a coterminal answer as a note', () => {
    const quotient = productDraft('quotient', { r: 12, deg: 200 }, { r: 3, deg: 80 }, 'deg')
    expectDraft(quotient, {}, { b: { zt_quotient_reversed: '−120' } })
    const product = productDraft('product', { r: 2, deg: 250 }, { r: 6, deg: 170 }, 'deg')
    expectDraft(product, {}, { b: { zt_angles_multiplied: '20' } })
    expect(gradePart(product.parts[1]!, { b: '420' }).verdict).toBe('invalid')
    expect(gradePart(product.parts[1]!, { b: 'π/3' }).verdict).toBe('invalid')
  })
})

describe('zt.power, by hand', () => {
  it('(1 + i)⁶', () =>
    expectDraft(
      powerDraft([1, 1], [1, 1], 6, 'deg'),
      { a: '√2', b: '45', c: '8', d: '270', e: '−8i' },
      { a: { trig_r_not_rooted: '2' }, c: { zt_power_modulus_times: '6√2' }, d: { zt_power_angle_unchanged: '45' }, e: { zt_power_each_part: '1 + i' } },
    ))
  it('(√3 + i)⁴', () =>
    expectDraft(
      powerDraft([1, 3], [1, 1], 4, 'deg'),
      { a: '2', b: '30', c: '16', d: '120', e: '−8 + 8√3 i' },
      { a: { trig_r_not_rooted: '4' }, c: { zt_power_modulus_times: '8' }, d: { zt_power_angle_unchanged: '30' }, e: { zt_power_each_part: '9 + i' } },
    ))
  it('(1 − √3 i)⁵', () =>
    expectDraft(
      powerDraft([1, 1], [-1, 3], 5, 'deg'),
      { a: '2', b: '300', c: '32', d: '60', e: '16 + 16√3 i' },
      { a: { trig_r_not_rooted: '4' }, c: { zt_power_modulus_times: '10' }, d: { zt_power_angle_unchanged: '300' }, e: { zt_power_each_part: '1 − 9√3 i' } },
    ))
  it('(−2 + 2i)³', () =>
    expectDraft(
      powerDraft([-2, 1], [2, 1], 3, 'deg'),
      { a: '2√2', b: '135', c: '16√2', d: '45', e: '16 + 16i' },
      { a: { trig_r_not_rooted: '8' }, c: { zt_power_modulus_times: '6√2' }, d: { zt_power_angle_unchanged: '135' }, e: { zt_power_each_part: '−8 + 8i' } },
    ))
})

describe('zt.roots, by hand', () => {
  it('cube roots of 8i', () =>
    expectDraft(
      rootsDraft(3, 2, 90, 'number'),
      { a: '2', b: '120', c: '30', d: '30, 150, 270' },
      { a: { zt_root_modulus_divided: '8/3' }, b: { zt_root_spacing_half: '60' }, c: { zt_root_angle_unchanged: '90' }, d: { zt_root_one_only: '30', zt_root_spacing_half: '30, 90, 150' } },
    ))
  it('fourth roots of −16', () => {
    const draft = rootsDraft(4, 2, 180, 'number')
    expectDraft(
      draft,
      { a: '2', b: '90', c: '45', d: '45, 135, 225, 315' },
      { a: { zt_root_modulus_divided: '4' }, c: { zt_root_angle_unchanged: '180' }, d: { zt_root_one_only: '45', zt_root_spacing_half: '45, 90, 135, 180' } },
    )
    // Half the step is the first angle here, so naming the slip would tell her the next answer.
    expect(draft.parts[1]!.traps).toEqual([])
  })
  it('square roots of 9 at 240°', () =>
    expectDraft(
      rootsDraft(2, 3, 240, 'trig'),
      { a: '3', b: '180', c: '120', d: '120, 300' },
      { a: { zt_root_modulus_divided: '9/2' }, b: { zt_root_spacing_half: '90' }, c: { zt_root_angle_unchanged: '240' }, d: { zt_root_one_only: '120', zt_root_spacing_half: '120, 210' } },
    ))
  it('fifth roots of 32 at 100°', () =>
    expectDraft(
      rootsDraft(5, 2, 100, 'trig'),
      { a: '2', b: '72', c: '20', d: '20, 92, 164, 236, 308' },
      { a: { zt_root_modulus_divided: '32/5' }, b: { zt_root_spacing_half: '36' }, c: { zt_root_angle_unchanged: '100' }, d: { zt_root_one_only: '20', zt_root_spacing_half: '20, 56, 92, 128, 164' } },
    ))
  it('takes the angles in any order, and says when some are still missing', () => {
    const last = rootsDraft(3, 2, 90, 'number').parts[3]!
    expect(gradePart(last, { d: '270, 30, 150' }).verdict).toBe('correct')
    expect(gradePart(last, { d: '30, 150' })).toMatchObject({ verdict: 'wrong', message: expect.stringContaining('more') as string })
  })
})

describe('how she may type it', () => {
  it('reads every usual spelling of a + bi', () => {
    const part = powerDraft([1, 3], [1, 1], 4, 'deg').parts[4]!
    for (const text of ['-8 + 8√3 i', '-8+8√3i', '-8+8i√3', '8√3 i - 8', '-8 + 8sqrt(3)i', '-8 + 8*sqrt(3)*i']) expect({ text, is: gradePart(part, { e: text }).verdict }).toEqual({ text, is: 'correct' })
  })
  it('turns the whole trig form in one box back without counting it', () => {
    const [size, angle] = toTrigDraft([-1, 1], [1, 3], 'deg').parts
    for (const text of ['2 cis 120', '2cis(120)', '2(cos 120 + i sin 120)']) {
      expect(gradePart(size!, { a: text }).verdict, text).toBe('invalid')
      expect(gradePart(angle!, { b: text }).verdict, text).toBe('invalid')
    }
  })
})

describe('what it says to her', () => {
  const last = rootsDraft(3, 3, 90, 'number').parts[3]!
  const said = (part: typeof last, text: string) => gradePart(part, { [part.id]: text })
  it('counts nothing when only the commas are missing from the angles of the roots', () => {
    for (const text of ['30° 150° 270°', '30°\n150°\n270°', '30 150 270']) expect(said(last, text), text).toMatchObject({ verdict: 'invalid', message: expect.stringContaining('comma') as string })
  })
  it('takes the negative angles of a calculator for the roots as a note', () => {
    const negative: [typeof last, string][] = [
      [last, '30, 150, -90'],
      [rootsDraft(2, 3, 240, 'trig').parts[3]!, '120, -60'],
      [rootsDraft(4, 2, 180, 'number').parts[3]!, '45,135,-135,-45'],
    ]
    for (const [part, text] of negative) expect(said(part, text), text).toMatchObject({ verdict: 'invalid', message: expect.stringContaining('range') as string })
  })
  it('sends nobody to a tangent when the point lies on an axis', () => {
    for (const [a, b] of [[0, 2], [0, -3], [-6, 0]] as const) {
      const part = toTrigDraft([a, 1], [b, 1], 'deg').parts[1]!
      expect(part.wrongNote).toMatch(/no tangent/)
      expect(part.wrongNote).not.toMatch(/goes on top/)
    }
    expect(toTrigDraft([3, 1], [-3, 1], 'deg').parts[1]!.wrongNote).toMatch(/goes on top/)
  })
  it('says of half steps only what is true for every number of roots', () => {
    const witness = said(rootsDraft(2, 4, 270, 'number').parts[3]!, '135, 225')
    expect(witness).toMatchObject({ verdict: 'mistake', mistake: 'zt_root_spacing_half' })
    expect(JSON.stringify(witness)).not.toMatch(/halfway/)
  })
  it('knows that a quarter of 16 is also its square root', () => {
    const typed = (n: number, root: number, text: string) => JSON.stringify(said(rootsDraft(n, root, 100, 'trig').parts[0]!, text))
    expect(typed(4, 2, '4')).toMatch(/zt_root_modulus_divided.*square root/)
    expect(typed(4, 3, '81/4')).not.toMatch(/square root/)
    expect(typed(5, 2, '32/5')).not.toMatch(/square root/)
  })
})

describe('the numbers it draws', () => {
  /** Straight from the template, without the gate: these are for the generator to keep. */
  const draws = (t: PartsTemplate, n: number) =>
    Array.from({ length: n }, (_, i) => t.draw(makeRng(mixSeed(i + 1, 0)), i + 1)).filter((d) => d !== null)
  const products = draws(PRODUCT, 2000).map((d) => ({ d, p: d.params as { r1: number; a1: number; r2: number; a2: number; unit: string; variant: string } }))

  it('a quotient has a modulus that is not printed, and neither is the difference of the moduli', () => {
    const quotients = products.filter(({ p }) => p.variant.startsWith('quotient'))
    expect(quotients.length).toBeGreaterThan(800)
    expect(quotients.filter(({ p }) => p.r1 / p.r2 === p.r2 || p.r1 - p.r2 === p.r2).map(({ p }) => `${p.r1} over ${p.r2}`)).toEqual([])
  })
  it('multiplying the arguments of a product never lands on their difference', () => {
    const degrees = products.filter(({ p }) => p.variant.startsWith('product') && p.unit === 'deg')
    expect(degrees.length).toBeGreaterThan(400)
    const clash = degrees.filter(({ p }) => [p.a1 - p.a2, p.a2 - p.a1].some((d) => (p.a1 * p.a2 - d) % 360 === 0))
    expect(clash.map(({ p }) => `${p.a1} and ${p.a2}`)).toEqual([])
  })
  it('does not say how many parts there are before the argument is found', () => {
    // Three parts when the angle has exact values, two when it has not.
    expect(products.filter(({ d }) => d.countAfter !== 'b')).toHaveLength(0)
  })
  it('ten powers in a row rarely hold the same problem twice', () => {
    const asked = draws(POWER, 3000).map(({ params }) => `${params!.a}, ${params!.b}, ${params!.n}`)
    const often = [...new Set(asked)].map((x) => asked.filter((y) => y === x).length / asked.length)
    expect(often.length).toBeGreaterThan(100)
    // 45 pairs in ten problems, each the same with this chance.
    expect(45 * often.reduce((sum, p) => sum + p * p, 0)).toBeLessThan(0.55)
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

type Z = readonly [number, number]
const DEG = 180 / Math.PI
const full = (deg: number): number => ((deg % 360) + 360) % 360
const times = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const modulus = (z: Z): number => Math.sqrt(z[0] * z[0] + z[1] * z[1])
/** From its place in the plane, rounded to a hundredth of a degree so that noise does not turn 0° into 360°. */
const argument = (z: Z): number => full(Math.round(Math.atan2(z[1], z[0]) * DEG * 100) / 100)

/** "3√2", "5π/6" or "150°" as a number. */
function value(text: string): number {
  const m = /^(\d*)(?:√(\d+))?(π)?(?:\/(\d+))?°?$/.exec(text.trim())
  if (!m) throw new Error(`not a number: ${text}`)
  return ((Number(m[1] || 1) * Math.sqrt(Number(m[2] ?? 1)) * (m[3] ? Math.PI : 1)) / Number(m[4] ?? 1))
}

/** "-2√3 + 2i", "-6" or "8i" as a point. */
function rectangular(text: string): Z {
  let [re, im] = [0, 0]
  for (const m of text.replace(/\s/g, '').matchAll(/([+-]?)([\d√]*)(i?)/g)) {
    if (!m[2] && !m[3]) continue
    const size = (m[1] === '-' ? -1 : 1) * (m[2] ? value(m[2]) : 1)
    if (m[3]) im += size
    else re += size
  }
  return [re, im]
}

/** "6(cos 150° + i sin 150°)" as a point. */
function polar(text: string): Z {
  const m = /([\d√]+) ?\( ?cos ([^ ]+) \+ i ?sin ([^ )]+) ?\)/.exec(text)
  if (!m || m[2] !== m[3]) throw new Error(`no trig form in ${text}`)
  const angle = /°/.test(m[2]!) ? value(m[2]!) / DEG : value(m[2]!)
  return [value(m[1]!) * Math.cos(angle), value(m[1]!) * Math.sin(angle)]
}

/** An argument in the unit the question asks for. */
const asked = (words: string, deg: number): number => (/degrees/.test(words) ? deg : deg / DEG)
/** A number as the entry of an a + bi box is compared: by its two parts, each an exact multiple of 1, √2 or √3. */
function written([x, y]: Z): string {
  const part = (v: number): string => {
    const at = Math.abs(v)
    for (const r of [1, 2, 3]) {
      const n = Math.round(at / Math.sqrt(r))
      if (n > 0 && Math.abs(at - n * Math.sqrt(r)) < 1e-7) return r === 1 ? `${n}` : `${n}*sqrt(${r})`
    }
    return '0'
  }
  return `${x < 0 ? '-' : ''}${part(x)} ${y < 0 ? '-' : '+'} ${part(y)}*i`
}

const outside = { product: [] as boolean[], power: [] as boolean[] }
const inDegrees: boolean[] = []

const wordsOf = (p: PartsAnswer): string => readPlain([p.prompt, ...(p.display ?? []), ...p.parts.map((x) => x.ask ?? '')].join(' | '))

solveAgain(TRIG_COMPLEX, 'zt.convert', (p) => {
  const words = readPlain(p.prompt)
  inDegrees.push(/degrees|°/.test(words))
  if (/standard form/.test(words)) return { a: written(polar(words)) }
  const z = rectangular(/z = (.*?) in trig/.exec(words)![1]!)
  return { a: modulus(z), b: asked(words, argument(z)) }
})

solveAgain(TRIG_COMPLEX, 'zt.product', (p) => {
  const [z, w] = p.display!.map((line) => polar(readPlain(line))) as [Z, Z]
  const [first, second] = p.display!.map((line) => value(/cos ([^ ]+)/.exec(readPlain(line))![1]!) * (/°/.test(line) || /circ/.test(line) ? 1 : DEG)) as [number, number]
  const raw = /product/.test(p.prompt) ? first + second : first - second
  outside.product.push(raw < -1e-6 || raw > 360 - 1e-6)
  // Dividing by w is multiplying by its conjugate over its squared modulus.
  const square = w[0] ** 2 + w[1] ** 2
  const result = /product/.test(p.prompt) ? times(z, w) : times(z, [w[0] / square, -w[1] / square])
  return { a: modulus(result), b: asked(wordsOf(p), argument(result)), c: p.parts.length > 2 ? written(result) : undefined }
})

solveAgain(TRIG_COMPLEX, 'zt.power', (p) => {
  const words = readPlain(p.prompt)
  const [, text, n] = /z = (.*?)\. Use .* z\^(\d)/.exec(words)!
  const z = rectangular(text!)
  outside.power.push(Number(n) * argument(z) >= 360)
  // No theorem: multiply it out.
  const result = Array.from({ length: Number(n) - 1 }).reduce<Z>((done) => times(done, z), z)
  return { a: modulus(z), b: asked(wordsOf(p), argument(z)), c: modulus(result), d: asked(wordsOf(p), argument(result)), e: written(result) }
})

solveAgain(TRIG_COMPLEX, 'zt.roots', (p) => {
  const words = readPlain(p.prompt)
  const n = 2 + ['square', 'cube', 'fourth', 'fifth', 'sixth'].findIndex((name) => words.includes(`${name} roots`))
  const text = /w = (.*?)\. Work/.exec(words)![1]!
  const w = /cos/.test(text) ? polar(text) : rectangular(text)
  // Try every whole degree: which directions, raised to the nth power, land on w?
  const size = Math.round(modulus(w) ** (1 / n) * 1e6) / 1e6
  const hits = Array.from({ length: 360 }, (_, d) => d).filter((d) => {
    const root: Z = [size * Math.cos(d / DEG), size * Math.sin(d / DEG)]
    const power = Array.from({ length: n - 1 }).reduce<Z>((done) => times(done, root), root)
    return modulus([power[0] - w[0], power[1] - w[1]]) < 1e-6 * modulus(w)
  })
  return { a: size, b: hits[1]! - hits[0]!, c: hits[0]!, d: hits }
})

it('keeps the shares the lesson plans: units, and angles that leave the one turn', () => {
  // Counted while the problems above were solved again, so this one needs the whole file to run.
  const share = (counts: readonly boolean[]): number => counts.filter(Boolean).length / counts.length
  expect(share(outside.product)).toBeGreaterThanOrEqual(0.4)
  expect(share(outside.power)).toBeGreaterThanOrEqual(0.6)
  expect(share(inDegrees)).toBeGreaterThan(0.5)
  expect(share(inDegrees)).toBeLessThan(0.7)
})
