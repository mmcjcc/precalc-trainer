/** Four problem types added to older modules: the kit's standard tests, every case worked by hand, and each type solved again. */
import { describe, expect, it } from 'vitest'
import { getModule } from '@/content/registry'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, numbersIn, readNumbers, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { MORE_ANGLES, MORE_MODELS, MORE_TRIANGLES, MORE_ZEROS } from '.'
import { directionWords, SIGHTINGS, sightingDraft, TRIPS, tripDraft } from './bearings'
import { COOLING, coolingDraft, SCENES, WARMING } from './cooling'
import { BY_DEGREES, BY_DIAMETER, BY_RADIUS, degreesDraft, rpmDraft } from './speed'
import { ZEROS, zerosDraft } from './zeros'

lessonContract(MORE_ZEROS)
lessonContract(MORE_MODELS)
lessonContract(MORE_ANGLES)
lessonContract(MORE_TRIANGLES)

describe('gap.zeros, by hand', () => {
  it('x³ − 4x² + 6x − 4', () => {
    const draft = zerosDraft([[2, 1]], { re: 1, im: 1 })
    expect(readPlain(draft.display![0]!).replace(/\s/g, '')).toBe('f(x)=x^3-4x^2+6x-4')
    expectDraft(draft, { a: '2', b: 'x² − 2x + 2 = 0', c: '2, 1 + i, 1 − i' }, { a: { poly_zero_sign_reversed: '−2' }, c: { gap_stopped_at_rational: '2', cx_half_formula: '2, 2 + i, 2 − i', cx_conjugate_missing: '2, 1 + i' } })
    // 1 + 1 is a zero already, so this slip would write 2 twice.
    expect(draft.parts[2]!.traps.map((t) => t.id)).not.toContain('cx_discriminant_sign')
  })
  it('2x³ + x² − 10x − 5', () => {
    const draft = zerosDraft([[-1, 2]], { re: 0, root: 5 })
    expect(readPlain(draft.display![0]!).replace(/\s/g, '')).toBe('f(x)=2x^3+x^2-10x-5')
    expectDraft(draft, { a: '−1/2', b: 'x² − 5 = 0', c: '−1/2, √5, −√5' }, { a: { poly_zero_sign_reversed: '1/2' }, c: { gap_stopped_at_rational: '−1/2', dropped_pm: '−1/2, √5' } })
  })
  it('x⁴ − x³ + 2x² − 4x − 8', () => {
    const draft = zerosDraft([[2, 1], [-1, 1]], { re: 0, im: 2 })
    expect(readPlain(draft.display![0]!).replace(/\s/g, '')).toBe('f(x)=x^4-x^3+2x^2-4x-8')
    expectDraft(draft, { a: '2, −1', b: 'x² + 4 = 0', c: '2, −1, 2i, −2i' }, { a: { poly_zero_sign_reversed: '−2, 1' }, c: { gap_stopped_at_rational: '2, −1', cx_conjugate_missing: '2, −1, 2i' } })
  })
  it('x³ − 3x² − 5x + 39', () => {
    const draft = zerosDraft([[-3, 1]], { re: 3, im: 2 })
    expect(readPlain(draft.display![0]!).replace(/\s/g, '')).toBe('f(x)=x^3-3x^2-5x+39')
    expectDraft(
      draft,
      { a: '−3', b: 'x² − 6x + 13 = 0', c: '−3, 3 + 2i, 3 − 2i' },
      { a: { poly_zero_sign_reversed: '3' }, c: { gap_stopped_at_rational: '−3', cx_half_formula: '−3, 6 + 2i, 6 − 2i', cx_discriminant_sign: '−3, 5, 1', cx_conjugate_missing: '−3, 3 + 2i' } },
    )
  })
  it('zeros 4 and 1 ± √5: the sum of unlike terms', () => {
    expectDraft(zerosDraft([[4, 1]], { re: 1, root: 5 }), { a: '4', b: '2x² = 4x + 8', c: '4, 1 ± √5' }, { c: { cx_half_formula: '4, 2 + √5, 2 − √5', dropped_pm: '4, 1 + √5' } })
  })
  it('zeros −2 and ±4i: √16 in place of √(−16), as in x² = −16', () => {
    const draft = zerosDraft([[-2, 1]], { re: 0, im: 4 })
    expect(readPlain(draft.display![0]!).replace(/\s/g, '')).toBe('f(x)=x^3+2x^2+16x+32')
    expectDraft(draft, { a: '−2', b: 'x² + 16 = 0', c: '−2, 4i, −4i' }, { c: { gap_stopped_at_rational: '−2', cx_discriminant_sign: '−2, 4, −4', cx_conjugate_missing: '−2, 4i' } })
  })
  it('all three real zeros in the first part: the note says that a root is not rational', () => {
    const [a] = zerosDraft([[-1, 2]], { re: 0, root: 7 }).parts
    const grade = gradePart(a!, { a: '-1/2, √7, -√7' })
    expect(grade.verdict).toBe('wrong')
    expect(a!.wrongNote).toMatch(/square root/)
    expect(a!.wrongNote).toMatch(/rational/)
  })
  it('does not promise more than one rational zero', () => {
    expect(zerosDraft([[2, 1]], { re: 1, im: 1 }).prompt).toContain('At least one of its zeros is rational')
  })
  it('takes other honest ways to write the lists and the equation', () => {
    const { parts } = zerosDraft([[-3, 1]], { re: 3, im: 2 })
    for (const text of ['3 ± 2i, -3', '-3, 3+2i, 3-2i', 'x = -3, 3 + 2i, 3 - 2i']) expect(gradePart(parts[2]!, { c: text }).verdict, text).toBe('correct')
    for (const text of ['x^2 + 13 = 6x', '2x^2 - 12x + 26 = 0', '0 = x^2 - 6x + 13']) expect(gradePart(parts[1]!, { b: text }).verdict, text).toBe('correct')
    for (const text of ['x^2 + 6x + 13 = 0', 'x^2 - 6x - 13 = 0', 'x^3 - 3x^2 - 5x + 39 = 0']) expect(gradePart(parts[1]!, { b: text }).verdict, text).toBe('wrong')
    const plain = zerosDraft([[2, 1], [-1, 1]], { re: 0, im: 2 }).parts[1]!
    expect(gradePart(plain, { b: 'x^2 + 1 = 0' }).verdict).toBe('wrong')
    // No equals sign, or a decimal for a root: said, and not counted.
    expect(gradePart(parts[1]!, { b: 'x^2 - 6x + 13' }).verdict).toBe('invalid')
    expect(gradePart(zerosDraft([[-1, 2]], { re: 0, root: 5 }).parts[2]!, { c: '-0.5, 2.236, -2.236' }).verdict).toBe('invalid')
  })
})

describe('gap.zeros, on 400 seeds', () => {
  const problems = sweep(MORE_ZEROS, ZEROS, 400).seen

  it('no card of a slip prints the answer: the pair that is left, or every rational zero', () => {
    for (const { seed, draft } of problems) {
      const [a, , c] = draft.parts
      const cardOf = (id: string) => readPlain(`${ERROR_PATTERNS[id as keyof typeof ERROR_PATTERNS].lesson} ${ERROR_PATTERNS[id as keyof typeof ERROR_PATTERNS].example ?? ''}`)
      for (const trap of c!.traps) {
        const text = cardOf(trap.id)
        for (const zero of (c!.answer as readonly string[]).filter((z) => z.includes('i') && /\d/.test(z) && !/^-?\d*i$/.test(z))) {
          const plain = readPlain(zero)
          expect(text.includes(plain) || text.includes(plain.replace(/ [+-] /, ' ± ')), `seed ${seed}, ${trap.id}: ${plain}`).toBe(false)
        }
      }
      for (const trap of a!.traps) {
        const printed = numbersIn(cardOf(trap.id)).map((n) => n.value)
        const zeros = (a!.answer as readonly string[]).map((z) => readNumbers(z)[0]!)
        expect(zeros.every((z) => printed.includes(z)), `seed ${seed}, ${trap.id}: ${zeros}`).toBe(false)
      }
    }
  })

  it('names the dropped minus on ±bi too, unless that number is a zero already', () => {
    let named = 0
    for (const { draft } of problems) {
      if (!String(draft.params!.variant).startsWith('imaginary')) continue
      const size = Math.sqrt(readNumbers(String(draft.params!.left)).at(-1)!)
      const zero = (draft.parts[0]!.answer as readonly string[]).some((z) => Math.abs(readNumbers(z)[0]!) === size)
      const traps = draft.parts[2]!.traps.map((t) => t.id)
      expect(traps.includes('cx_discriminant_sign'), `${draft.params!.rational} | ${draft.params!.left}`).toBe(!zero)
      if (!zero) named++
    }
    expect(named).toBeGreaterThan(30)
  })
})

describe('gap.cooling, on 400 seeds', () => {
  const problems = sweep(MORE_MODELS, COOLING, 400).seen

  it('the worked sum rounds to the answer, and the digits of k before the dots are digits of k', () => {
    for (const { seed, draft } of problems) {
      const { S, T0, t1, T1 } = draft.params as Record<string, number>
      const [, b, c] = draft.parts
      const line = readPlain(b!.reveal[0]!)
      const [, s, sign, rest, shown] = /≈ (\d+) ([+-]) ([\d.]+), about ([\d.]+) degrees/.exec(line)!
      expect((Number(s) + (sign === '-' ? -1 : 1) * Number(rest)).toFixed(1), `seed ${seed}: ${line}`).toBe(shown)
      const k = Math.log((T0! - S!) / (T1! - S!)) / t1!
      for (const text of [line, readPlain(c!.reveal[1]!)]) {
        const digits = /(0\.\d+)\.\.\./.exec(text)![1]!
        expect(k.toFixed(12).startsWith(digits), `seed ${seed}: ${k} shown as ${digits}`).toBe(true)
      }
    }
  })
})

describe('gap.cooling, by hand', () => {
  const [f, c] = [SCENES[0]!, SCENES[1]!]
  it('190° in a room at 70°', () =>
    expectDraft(coolingDraft(f, { S: 70, T0: 190, t1: 5, T1: 160, t2: 15, T: 100 }), { a: '0.0575', b: '120.6', c: '24.1' }, { a: { gap_surroundings_ignored: '0.0344' }, b: { gap_surroundings_not_added: '50.6' }, c: { gap_surroundings_ignored: '11.2' } }))
  it('90° in a room at 20°', () =>
    expectDraft(coolingDraft(c, { S: 20, T0: 90, t1: 10, T1: 62, t2: 20, T: 30 }), { a: '0.0511', b: '45.2', c: '38.1' }, { a: { gap_surroundings_ignored: '0.0373' }, b: { gap_surroundings_not_added: '25.2' }, c: { gap_surroundings_ignored: '21.5' } }))
  it('24° in a refrigerator at 4°', () =>
    expectDraft(coolingDraft(c, { S: 4, T0: 24, t1: 15, T1: 16, t2: 30, T: 6 }), { a: '0.0341', b: '11.2', c: '67.6' }, { a: { gap_surroundings_ignored: '0.0270' }, b: { gap_surroundings_not_added: '7.2' }, c: { gap_surroundings_ignored: '40.7' } }))
  it('38° in a room at 72°: warming', () => {
    const draft = coolingDraft(WARMING[0]!, { S: 72, T0: 38, t1: 10, T1: 50, t2: 30, T: 60 })
    expectDraft(draft, { a: '0.0435', b: '62.8', c: '23.9' }, { b: { gap_surroundings_not_added: '−9.2', gap_warming_sign: '81.2' } })
    expect(draft.parts[0]!.traps).toEqual([])
  })
  it('says that k was rounded too early instead of calling the answer wrong', () => {
    // 20 + 70e^(−0.051·20) is 45.24, 20 + 70e^(−0.05·20) is 45.75; with three places of 0.0575 the first case moves to 120.8.
    const part = coolingDraft(f, { S: 70, T0: 190, t1: 5, T1: 160, t2: 15, T: 100 }).parts[1]!
    expect(gradePart(part, { b: (70 + 120 * Math.exp(-0.058 * 15)).toFixed(1) }).verdict).toBe('invalid')
  })
})

describe('gap.speed, by hand', () => {
  const [wheel, blade, turntable] = [BY_RADIUS[1]!, BY_RADIUS[3]!, BY_DEGREES[0]!]
  it('radius 14 in, 300 rpm', () =>
    expectDraft(
      rpmDraft(wheel, 'radius', 14, 300),
      { a: '600π', b: '8400π', c: '25.0' },
      { a: { gap_rev_not_converted: '300', gap_rev_half_turn: '300π' }, b: { gap_rev_not_converted: '4200', gap_rev_half_turn: '4200π' }, c: { gap_minutes_not_hours: '0.4' } },
    ))
  it('diameter 26 in, 180 rpm', () =>
    expectDraft(
      rpmDraft(BY_DIAMETER[0]!, 'diameter', 26, 180),
      { a: '360π', b: '4680π', c: '13.9' },
      { a: { gap_rev_not_converted: '180', gap_rev_half_turn: '180π' }, b: { gap_rev_not_converted: '2340', gap_rev_half_turn: '2340π', geo_circle_diameter_as_radius: '9360π' }, c: { gap_minutes_not_hours: '0.2' } },
    ))
  it('radius 12 ft, 20 rpm', () =>
    expectDraft(
      rpmDraft(blade, 'radius', 12, 20),
      { a: '40π', b: '480π', c: '17.1' },
      { a: { gap_rev_not_converted: '20', gap_rev_half_turn: '20π' }, b: { gap_rev_not_converted: '240', gap_rev_half_turn: '240π' }, c: { gap_minutes_not_hours: '0.3' } },
    ))
  it('radius 8 cm, 45° per second', () => expectDraft(degreesDraft(turntable, 8, 45), { a: 'π/4', b: '2π' }, { a: { trig_arc_degrees: '45' }, b: { trig_arc_degrees: '360' } }))
  it('takes “600 pi” and turns a rounded angular speed back', () => {
    const part = rpmDraft(wheel, 'radius', 14, 300).parts[0]!
    expect(gradePart(part, { a: '600 pi' }).verdict).toBe('correct')
    expect(gradePart(part, { a: '1884.96' }).verdict).toBe('invalid')
  })
})

describe('gap.bearings, by hand', () => {
  it('20 mi on 40°, then 30 mi on 110°', () =>
    expectDraft(tripDraft(TRIPS[0]!, 20, 40, 30, 110), { a: '110', b: '41.4' }, { a: { gap_bearing_as_angle: '70' }, b: { ot_cos_sign_obtuse: '29.8', ot_cosines_term_dropped: '36.1' } }))
  it('45 mi on 200°, then 60 mi on 280°', () =>
    expectDraft(tripDraft(TRIPS[0]!, 45, 200, 60, 280), { a: '100', b: '81.0' }, { a: { gap_bearing_as_angle: '80' }, b: { ot_cos_sign_obtuse: '68.5', ot_cosines_term_dropped: '75.0' } }))
  it('10 mi on 30°, then 10 mi on 150°: an acute angle at the turn', () => {
    // The triangle is equilateral; with 120° in place of 60° the distance is 10√3.
    expectDraft(tripDraft(TRIPS[0]!, 10, 30, 10, 150), { a: '60', b: '10.0' }, { a: { gap_bearing_as_angle: '120' }, b: { gap_bearing_as_angle: '17.3', ot_cosines_term_dropped: '14.1', ot_square_root_skipped: '100' } })
  })
  it('5 mi apart, 48° and 73°', () => expectDraft(sightingDraft(SIGHTINGS[0]!, 5, 48, 73), { a: '59', b: '5.6' }, { b: { ot_sines_wrong_pair: '4.5', ot_third_angle_skipped: '6.4' } }))
  it('12 mi apart, 35° and 64°', () => expectDraft(sightingDraft(SIGHTINGS[0]!, 12, 35, 64), { a: '81', b: '10.9' }, { b: { ot_sines_wrong_pair: '13.2', ot_third_angle_skipped: '18.8' } }))
  it('the same from B: 12·sin 35°/sin 81° is 7.0', () => expectDraft(sightingDraft(SIGHTINGS[0]!, 12, 35, 64, 'B'), { a: '81', b: '7.0' }, { b: { ot_sines_wrong_pair: '20.7', ot_third_angle_skipped: '7.7' } }))
  it('says a bearing in words', () => {
    expect([110, 200, 280, 45, 90, 330, 300, 350, 10, 140].map(directionWords)).toEqual([
      'a little south of east',
      'a little west of south',
      'a little north of west',
      'about halfway between north and east',
      'due east',
      'between north and west, nearer to north',
      'between north and west, nearer to west',
      'a little west of north',
      'a little east of north',
      'about halfway between south and east',
    ])
  })
})

it('stand last in their modules, whose blurbs name them', () => {
  for (const [def, phrase] of [
    [MORE_ZEROS, /every zero/],
    [MORE_MODELS, /cooling/],
    [MORE_ANGLES, /turning wheel/],
    [MORE_TRIANGLES, /bearing/],
  ] as const) {
    const module = getModule(def.module)
    expect(module.templates.at(-1)!.id).toBe(def.templates[0]!.id)
    expect(module.blurb).toMatch(phrase)
  }
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** The coefficients of "f(x) = 2x^3 + x^2 - 10x - 5", from the constant term up. */
function coefficients(line: string): number[] {
  const out = [0, 0, 0, 0, 0]
  const right = readPlain(line).split('=')[1]!.replace(/\s/g, '').replace(/−/g, '-')
  for (const m of right.matchAll(/([+-]?)(\d*)(x?)(?:\^(\d))?/g)) {
    if (!m[2] && !m[3]) continue
    out[m[3] ? Number(m[4] ?? 1) : 0]! += (m[1] === '-' ? -1 : 1) * (m[2] ? Number(m[2]) : 1)
  }
  while (out.at(-1) === 0) out.pop()
  return out
}

solveAgain(MORE_ZEROS, 'gap.zeros', (p) => {
  let f = coefficients(p.display![0]!)
  const at = (x: number) => f.reduceRight((sum, a) => sum * x + a, 0)
  // Every fraction p/q is tried; the ones that work are divided out from the constant term up.
  const rational: [number, number][] = []
  for (let q = 1; q <= 6; q++)
    for (let n = -60; n <= 60; n++) {
      let a = Math.abs(n)
      for (let b = q; b; ) [a, b] = [b, a % b]
      if (n !== 0 && a === 1 && Math.abs(at(n / q)) < 1e-9) rational.push([n, q])
    }
  for (const [n, q] of rational) {
    const out: number[] = []
    // f = (qx − n)·g, so g₀ = −f₀/n and gᵢ = (q·gᵢ₋₁ − fᵢ)/n.
    f.slice(0, -1).forEach((a, i) => out.push(((i ? q * out[i - 1]! : 0) - a) / n))
    f = out
  }
  const [c, b, a] = f as [number, number, number]
  const [mid, under] = [-b / (2 * a), (b * b - 4 * a * c) / (4 * a * a)]
  const root = Math.sqrt(Math.abs(under))
  const all = rational.map(([n, q]) => `${n}/${q}`)
  return {
    a: rational.map(([n, q]) => n / q),
    b: `${a}x^2 + (${b})x + (${c}) = 0`,
    c: under > 0 ? [...rational.map(([n, q]) => n / q), mid + root, mid - root] : [...all, `${mid} + ${root}i`, `${mid} - ${root}i`].join(', '),
  }
})

solveAgain(MORE_MODELS, 'gap.cooling', (p) => {
  const [T0, S, t1, T1] = readNumbers(p.prompt) as [number, number, number, number]
  const t2 = readNumbers(p.parts[1]!.ask!)[0]!
  const T = readNumbers(p.parts[2]!.ask!)[0]!
  // The share of the difference that is left after one minute, with no k and no e.
  const share = ((T1 - S) / (T0 - S)) ** (1 / t1)
  return { a: -Math.log(share), b: S + (T0 - S) * share ** t2, c: Math.log((T - S) / (T0 - S)) / Math.log(share) }
})

solveAgain(MORE_ANGLES, 'gap.speed', (p) => {
  const words = readPlain(p.prompt)
  const [size, rate] = readNumbers(p.prompt) as [number, number]
  const radius = /diameter/.test(words) ? size / 2 : size
  if (/per second/.test(words)) return { a: ((rate / 360) * 2 * Math.PI), b: (rate / 360) * 2 * Math.PI * radius }
  // The path in one minute is the circumference, as often as it turns.
  const path = rate * Math.PI * 2 * radius
  const feet = /inches/.test(words) ? path / 12 : path
  return { a: rate * 2 * Math.PI, b: path, ...(p.parts.length > 2 ? { c: (feet * 60) / 5280 } : {}) }
})

solveAgain(MORE_TRIANGLES, 'gap.bearings', (p) => {
  const n = readNumbers(p.prompt)
  const rad = Math.PI / 180
  if (/bearing/.test(p.prompt)) {
    // On a map: walk both legs, then measure the angle and the distance.
    const [a, b1, b, b2] = n as [number, number, number, number]
    const turn = [a * Math.sin(b1 * rad), a * Math.cos(b1 * rad)] as const
    const leg = [b * Math.sin(b2 * rad), b * Math.cos(b2 * rad)] as const
    const back = Math.atan2(-turn[1], -turn[0]) - Math.atan2(leg[1], leg[0])
    const angle = Math.acos(Math.cos(back)) / rad
    return { a: Math.round(angle * 1e6) / 1e6, b: Math.hypot(turn[0] + leg[0], turn[1] + leg[1]) }
  }
  // Two lines of sight that cross: y = x tan A and y = (d − x) tan B.
  const [d, A, B] = n as [number, number, number]
  const [s, t] = [Math.tan(A * rad), Math.tan(B * rad)]
  const x = (d * t) / (s + t)
  return { a: 180 - A - B, b: Math.hypot(/from A,/.test(p.parts[1]!.ask!) ? x : d - x, s * x) }
})

it('the stored answer of a part is what the worked cases type', () => {
  const part = zerosDraft([[2, 1]], { re: 1, im: 1 }).parts[2]!
  expect(gradePart(part, entriesFor(part, '2, 1 - i, 1 + i')).verdict).toBe('correct')
})
