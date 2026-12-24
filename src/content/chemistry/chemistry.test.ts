/** The shared chemistry helpers against hand-worked values (chem-kit section 7, and cases of chapters 12 and 14). */
import { describe, expect, it } from 'vitest'
import { countSigFigs, evaluateSigFigTask, gradeSigFigAnswer, parseSigFigNumeral } from '@/engine'
import { MODULES } from '@/content/registry'
import { makeRng } from '@/content/rng'
import { countsOf, molarMassText, SUBSTANCES } from '@/content/modules/moles/facts'
import { equationDisplay, REACTIONS } from '@/content/modules/reactions/facts'
import type { SigFigTask } from '@/shared/types'
import { CONSTANTS, decimalProblem, measuredProblem, roundWords, termOf, type ChemConstant } from './constants'
import {
  equationText,
  isBalanced,
  moleRatio,
  nameOf,
  offElements,
  ownReaction,
  productsOf,
  reactantsOf,
  reaction,
  speciesIn,
  tableReactions,
} from './equations'
import { atomCounts, atomicMassList, atomicMassOf, fullMolarMassOf, molarMassHundredths, molarMassOf } from './masses'
import {
  answerText,
  chainTask,
  counted,
  foldSum,
  givenNumber,
  givenScientific,
  honestRoutes,
  kelvin,
  kelvinFull,
  ratioOf,
  rootTask,
  roundedTask,
  sumTask,
} from './measure'

const text = (task: SigFigTask) => evaluateSigFigTask(task).expected.text

describe('masses', () => {
  it.each([
    ['H2O', '18.02'],
    ['NH3', '17.04'],
    ['Fe2O3', '159.70'],
    ['Ca(OH)2', '74.10'],
    ['Al2(SO4)3', '342.14'],
    ['C3H8', '44.11'],
    ['Pb(NO3)2', '331.22'],
    ['AgNO3', '169.88'],
    // Worked by hand: 63.55 + 32.06 + 4(16.00) + 5(18.02) = 249.71
    ['CuSO4·5H2O', '249.71'],
    ['SO4^2-', '96.06'],
    ['NH4^+', '18.05'],
    ['O2', '32.00'],
    ['C', '12.01'],
  ])('%s weighs %s', (formula, mass) => {
    expect(molarMassOf(formula)).toBe(mass)
    expect(molarMassHundredths(formula)).toBe(BigInt(mass.replace('.', '')))
  })

  it('agrees with chapter 10 on all of its substances', () => {
    for (const s of SUBSTANCES) {
      expect(molarMassOf(s.key), s.key).toBe(molarMassText(s))
      expect([...atomCounts(s.key)].map(([symbol, n]) => ({ symbol, n })), s.key).toEqual(countsOf(s))
    }
  })

  it('counts atoms through groups, waters, states and Unicode subscripts', () => {
    expect([...atomCounts('Al2(SO4)3')]).toEqual([['Al', 2], ['S', 3], ['O', 12]])
    expect([...atomCounts('CuSO4·5H2O')]).toEqual([['Cu', 1], ['S', 1], ['O', 9], ['H', 10]])
    expect([...atomCounts('MgSO4*H2O')]).toEqual([['Mg', 1], ['S', 1], ['O', 5], ['H', 2]])
    expect([...atomCounts('Fe₂O₃(s)')]).toEqual([['Fe', 2], ['O', 3]])
  })

  it('refuses what cannot be read one way', () => {
    expect(() => molarMassOf('SO42-')).toThrow(/SO4\^2- or SO42\^-/)
    expect(() => molarMassOf('h2o')).toThrow(/does not read/)
    expect(() => molarMassOf('Xx')).toThrow(/does not read/)
    expect(() => molarMassOf('')).toThrow()
  })

  it('lists the atomic masses a prompt prints, each once', () => {
    expect(atomicMassList('Fe2O3', 'CO')).toBe('Fe 55.85, O 16.00, C 12.01')
    expect(atomicMassList('H2O')).toBe('H 1.01, O 16.00')
    expect(atomicMassOf('Cl')).toBe('35.45')
  })

  it('knows the unrounded molar mass', () => {
    expect(fullMolarMassOf('H2O')).toBe('18.015')
    expect(fullMolarMassOf('NaCl')).toBe('58.44')
  })
})

describe('constants', () => {
  const all = Object.entries(CONSTANTS) as [string, ChemConstant][]

  it.each(all)('%s: text, value, figures and printed line agree', (_name, c) => {
    const parsed = parseSigFigNumeral(c.text)
    if (!parsed.ok) throw new Error(c.text)
    expect(c.value / Number(c.text.replace(' x 10^', 'e'))).toBeCloseTo(1, 12)
    if (c.figs !== null) expect(parsed.numeral.sigFigs).toBe(c.figs)
    // The number is really in the sentence, as text or as a power of ten.
    expect(c.line).toContain(c.text.split(' x ')[0])
    for (const other of c.others) {
      const o = parseSigFigNumeral(other)
      expect(o.ok).toBe(true)
      expect(other).not.toBe(c.text)
      expect(Math.abs(Number(other) / c.value - 1)).toBeLessThan(0.002)
    }
  })

  it('holds the values of the specs', () => {
    expect(all.map(([name, c]) => `${name} ${c.text}${c.figs === null ? ' exact' : ''}${c.others.length ? ` / ${c.others.join(' / ')}` : ''}`)).toEqual([
      'avogadro 6.022 x 10^23',
      'molarVolume 22.4',
      'kelvin 273 / 273.15',
      'roomKelvin 298 / 298.15',
      'mmHgPerAtm 760 exact',
      'kPaPerAtm 101.3',
      'gasAtm 0.08206 / 0.0821',
      'gasKPa 8.314 / 8.31',
      'gasJoule 8.314 / 8.31',
      'heatWater 4.18 / 4.184',
      'heatIce 2.06',
      'heatSteam 1.87',
      'fusionWater 6.01',
      'vaporizationWater 40.7',
      'freezingWater 1.86',
      'boilingWater 0.512',
      'waterProduct 1.0 x 10^-14',
      'phSum 14.00',
      'joulesPerKilojoule 1000 exact',
      'milliliters 1000 exact',
      'gramsPerKilogram 1000 exact',
      'secondsPerMinute 60 exact',
      'dozen 12 exact',
      'percent 100 exact',
    ])
  })

  it('an exact constant never limits an answer; a measured one does', () => {
    expect(termOf(CONSTANTS.mmHgPerAtm)).toEqual({ text: '760', exact: true, note: 'defined: 1 atm = 760 mmHg' })
    expect(termOf(CONSTANTS.kPaPerAtm)).toEqual({ text: '101.3' })
    // 684.2 ÷ 760 = 0.900263…: four figures from the reading, not two from the 760.
    expect(text(chainTask('684.2', ['/', CONSTANTS.mmHgPerAtm]))).toBe('0.9003')
  })
})

describe('the rounding rule for measured answers', () => {
  it.each([
    ['ordinary numbers stay', chainTask('2.50', ['*', '1.20'], ['/', '3.75']), ''],
    // 1.25 × 1.10 = 1.375
    ['a dropped 5', chainTask('1.25', ['*', '1.10']), /half|5/],
    // 1.234 ÷ 1.21 = 1.01983; 1.2 × 1.045 = 1.254: first dropped digit 5, not a tie
    ['a dropped 5 that is not a tie', chainTask('1.2', ['*', '1.045']), /dropped digit is 5/],
    // 29.0 × 30.01 = 870.29
    ['870.', chainTask('29.0', ['*', '30.01']), /placeholder/],
    // 34.5 × 51.9 = 1790.55: the last of its three figures is the 9
    ['1790 to three figures', chainTask('34.5', ['*', '51.9']), ''],
    // 41 × 49.1 = 2013.1, written 2.0 x 10^3
    ['2.0 x 10^3', chainTask('41', ['*', '49.1']), /placeholder/],
    ['too small', chainTask('0.0123', ['*', '0.0321']), /outside/],
    ['too large', chainTask('123', ['*', '321']), /outside/],
    ['zero', sumTask('12.5', ['-', '12.5']), /zero/],
    ['nothing measured', chainTask(counted(3), ['*', counted(2)]), /exact/],
  ])('%s', (_what, task, reason) => {
    if (reason === '') expect(measuredProblem(task)).toBe('')
    else expect(measuredProblem(task)).toMatch(reason)
  })

  it('counts of particles may be any size, and negative answers are judged by their size', () => {
    const particles = chainTask('2.51', ['*', CONSTANTS.avogadro])
    expect(text(particles)).toBe('1.51 x 10^24')
    expect(measuredProblem(particles)).toMatch(/outside/)
    expect(measuredProblem(particles, { particles: true })).toBe('')
    expect(measuredProblem(chainTask('-2.51', ['*', '4.18']))).toBe('')
  })
})

describe('the number rule for stated rounding', () => {
  it('says how to round', () => {
    expect(roundWords({ figs: 2 })).toBe('to two significant figures')
    expect(roundWords({ figs: 1 })).toBe('to one significant figure')
    expect(roundWords({ places: 0 })).toBe('to the nearest whole number')
    expect(roundWords({ places: 1 })).toBe('to the nearest tenth')
    expect(roundWords({ places: 2 })).toBe('to the nearest hundredth')
  })

  it('refuses boundaries and slips that honest rounding could reach', () => {
    expect(decimalProblem(0.0799, { figs: 2 })).toBe('')
    expect(decimalProblem(-32.7662, { places: 1 })).toBe('')
    expect(decimalProblem(3.4950004, { places: 2 })).toMatch(/boundary/)
    expect(decimalProblem(-0.125, { figs: 2 })).toMatch(/boundary/)
    expect(decimalProblem(1.8446e-5, { figs: 2 }, { slips: [1.349e-2] })).toBe('')
    // The target is 3.49: with slack 0 a slip needs more than two hundredths, with slack 1 more than three.
    expect(decimalProblem(3.4871, { places: 2 }, { slips: [3.51] })).toMatch(/slip/)
    expect(decimalProblem(3.4871, { places: 2 }, { slips: [3.52] })).toBe('')
    expect(decimalProblem(3.4871, { places: 2 }, { slips: [3.52], slack: 1 })).toMatch(/slip/)
    expect(decimalProblem(3.4871, { places: 2 }, { slips: [3.45], slack: 1 })).toBe('')
    expect(decimalProblem(0, { figs: 2 })).toMatch(/zero/)
    expect(decimalProblem(0, { places: 1 })).toBe('')
    expect(decimalProblem(Number.NaN, { places: 1 })).toMatch(/not a number/)
    // Exactly a power of ten: one unit of three figures of 1000 is 10.
    expect(decimalProblem(1000, { figs: 3 }, { slips: [1020] })).toMatch(/slip/)
    expect(decimalProblem(1000, { figs: 3 }, { slips: [1021] })).toBe('')
  })
})

describe('folding a sum', () => {
  it.each([
    [['85.6', '-22.0'], '63.6'],
    [['19.50', '2.5'], '22.0'],
    [['22.0', '-85.6'], '-63.6'],
    [['273', '37'], '310.'],
    [['0.250', '0.140'], '0.390'],
    [['4.18'], '4.18'],
  ])('%j → %s', (texts, sum) => {
    expect(foldSum(texts)).toBe(sum)
    expect(parseSigFigNumeral(sum).ok).toBe(true)
  })

  it('throws rather than round halfway', () => {
    expect(() => foldSum(['19.53', '2.5'])).toThrow(/rounding it early/)
    // 100 without a point is good to the hundreds only; 100. is good to the ones.
    expect(() => foldSum(['100', '-25'])).toThrow(/rounding it early/)
    expect(foldSum(['100.', '-25'])).toBe('75')
    expect(() => foldSum([])).toThrow()
  })

  it('kelvin', () => {
    expect(kelvin('25')).toBe('298')
    expect(kelvin('37')).toBe('310.')
    expect(kelvin('20')).toBe('293')
    expect(kelvin('100')).toBe('373')
    expect(kelvin('0')).toBe('273')
    expect(kelvin('-50')).toBe('223')
    expect(countSigFigs(kelvin('37'))).toBe(3)
    expect(kelvinFull('25')).toBe('298.15')
    expect(kelvinFull('-50')).toBe('223.15')
    expect(() => kelvin('22.5')).toThrow(/whole number of degrees/)
    expect(() => kelvin('-273')).toThrow(/absolute zero/)
  })
})

describe('roots and exact values', () => {
  it('Graham: the root of 44.01 ÷ 28.02 is 1.25', () => {
    const task = rootTask(ratioOf('44.01', '28.02'), 3)
    expect(text(task)).toBe('1.25')
    expect(gradeSigFigAnswer(task, '1.25').status).toBe('correct')
    expect(gradeSigFigAnswer(task, '1.253').status).toBe('wrong')
  })

  it('matches the square root everywhere, perfect squares and extremes included', () => {
    expect(text(rootTask(ratioOf('4', '1'), 3))).toBe('2.00')
    expect(text(rootTask(ratioOf('1', '4'), 3))).toBe('0.500')
    expect(text(rootTask(ratioOf('2', '1'), 10))).toBe('1.414213562')
    const rng = makeRng(5)
    for (let i = 0; i < 300; i++) {
      const a = givenNumber(rng, 4, 1, 400)
      const b = givenNumber(rng, 4, 1, 400)
      const task = rootTask(ratioOf(a, b), 3)
      if (task.kind !== 'round') throw new Error('kind')
      expect(Number(task.text) / Math.sqrt(Number(a) / Number(b)), `${a} / ${b}`).toBeCloseTo(1, 12)
    }
    expect(Number((rootTask(ratioOf('1', '1.0 x 10^24'), 3) as { text: string }).text)).toBe(1e-12)
    expect(() => rootTask(ratioOf('-1', '2'), 3)).toThrow(/positive/)
  })

  it('an exact value to a stated number of figures', () => {
    expect(text(roundedTask(ratioOf('2', '3'), 3))).toBe('0.667')
    expect(text(roundedTask(ratioOf('-200', '3'), 3))).toBe('-66.7')
  })
})

describe('given numbers', () => {
  it('have the figures asked for, a nonzero last digit, and stay in range', () => {
    const rng = makeRng(11)
    const cases: [number, number, number][] = [
      [3, 0.1, 9.99],
      [4, 0.05, 5],
      [3, 1, 999],
      [2, 0.0011, 0.0099],
      [1, 1, 9],
      [3, 85.1, 85.9],
    ]
    for (const [figs, lo, hi] of cases) {
      const seen = new Set<string>()
      for (let i = 0; i < 400; i++) {
        const n = givenNumber(rng, figs, lo, hi)
        seen.add(n)
        expect(countSigFigs(n), n).toBe(figs)
        expect(n).toMatch(/[1-9]$/)
        expect(Number(n)).toBeGreaterThanOrEqual(lo)
        expect(Number(n)).toBeLessThanOrEqual(hi)
      }
      expect(seen.size).toBeGreaterThan(5)
    }
  })

  it('is the same for the same seed, and throws when nothing fits', () => {
    expect(givenNumber(makeRng(3), 3, 1, 99)).toBe(givenNumber(makeRng(3), 3, 1, 99))
    expect(() => givenNumber(makeRng(3), 3, 1000, 9999)).toThrow(/nonzero last digit/)
    expect(() => givenNumber(makeRng(3), 3, 0, 9)).toThrow(/cannot draw/)
  })

  it('in scientific notation', () => {
    const rng = makeRng(8)
    for (let i = 0; i < 200; i++) {
      const n = givenScientific(rng, 3, 22, 24)
      expect(n).toMatch(/^[1-9]\.\d[1-9] x 10\^2[234]$/)
      expect(countSigFigs(n)).toBe(3)
    }
    expect(givenScientific(makeRng(1), 2, -5, -5)).toMatch(/^[1-9]\.[1-9] x 10\^-5$/)
    expect(givenScientific(makeRng(1), 1, 3, 3)).toMatch(/^[1-9] x 10\^3$/)
  })
})

describe('tasks', () => {
  it('builds chains, sums and one level of brackets', () => {
    expect(chainTask('12.5', ['/', '18.02'], ['*', counted(2)])).toEqual({
      kind: 'muldiv',
      terms: [{ text: '12.5' }, { text: '18.02' }, { text: '2', exact: true, note: 'counted' }],
      ops: ['/', '*'],
    })
    expect(sumTask('1.20', ['+', '0.35'], ['-', '0.1']).kind).toBe('addsub')
    // 28.0 − 1.67 × 3 = 22.99 → tenths
    expect(evaluateSigFigTask(sumTask('28.0', ['-', chainTask('1.67', ['*', counted(3)])])).expression).toBe('28.0 − 1.67 × 3')
    expect(text(sumTask('28.0', ['-', chainTask('1.67', ['*', counted(3)])]))).toBe('23.0')
    // The two forms differ: (12.11 + 1.3) ÷ 2.0
    expect(text(chainTask(sumTask('12.11', ['+', '1.3']), ['/', '2.0']))).toBe('6.7')
    expect(() => chainTask('8.0', ['/', chainTask('4.0', ['*', '2.0'])])).toThrow(/one chain/)
    expect(() => chainTask(rootTask(ratioOf('4', '1'), 3), ['*', '2.0'])).toThrow(/cannot sit inside/)
  })

  it('gas laws of chapter 14', () => {
    const R = CONSTANTS.gasAtm
    expect(text(chainTask('2.50', ['*', '1.20'], ['/', '3.75']))).toBe('0.800')
    expect(text(chainTask('4.10', ['*', kelvin('-50')], ['/', kelvin('26')]))).toBe('3.06')
    expect(text(chainTask('755', ['*', kelvin('122')], ['/', kelvin('38')]))).toBe('959')
    expect(text(chainTask('1.10', ['*', '5.20'], ['*', kelvin('98')], ['/', kelvin('24')], ['/', '0.640']))).toBe('11.2')
    expect(text(chainTask('1.25', ['*', '3.40'], ['/', R], ['/', kelvin('26')]))).toBe('0.173')
    expect(text(chainTask('684', ['/', CONSTANTS.mmHgPerAtm], ['*', '2.75'], ['/', R], ['/', kelvin('19')]))).toBe('0.103')
    // Back to °C: 2.40 × 294 ÷ 1.85 − 273
    expect(text(sumTask(chainTask('2.40', ['*', kelvin('21')], ['/', '1.85']), ['-', CONSTANTS.kelvin]))).toBe('108')
  })

  it('an answer carried forward, rounded or with one figure more', () => {
    const moles = chainTask('8.80', ['/', molarMassOf('CO2')])
    expect(answerText(moles)).toBe('0.200')
    expect(answerText(moles, 1)).toBe('0.2000')
    expect(answerText(chainTask('2.50', ['/', '3.75']), 1)).toBe('0.6667')
    expect(answerText(sumTask('9.96', ['+', '0.1']), 1)).toBe('10.06')
    expect(answerText(counted3())).toBe('1.25')
    function counted3() {
      return rootTask(ratioOf('44.01', '28.02'), 3)
    }
  })
})

describe('the other honest routes', () => {
  const task = chainTask('1.25', ['*', '3.40'], ['/', CONSTANTS.gasAtm], ['/', kelvin('26')])

  it('one at a time, then together, keeping the figures of the printed numbers', () => {
    const routes = honestRoutes(task, { constants: [CONSTANTS.gasAtm], celsius: ['26'] })
    expect(routes.map((r) => evaluateSigFigTask(r).expression)).toEqual(['1.25 × 3.40 ÷ 0.0821 ÷ 299', '1.25 × 3.40 ÷ 0.08206 ÷ 299.15', '1.25 × 3.40 ÷ 0.0821 ÷ 299.15'])
    expect(routes.map(text)).toEqual(['0.173', '0.173', '0.173'])
  })

  it('the unrounded atomic weights, inside brackets too', () => {
    const mass = chainTask('0.200', ['*', molarMassOf('C3H8')])
    expect(honestRoutes(mass, { masses: ['C3H8'] }).map((r) => evaluateSigFigTask(r).expression)).toEqual([`0.200 × ${fullMolarMassOf('C3H8')}`])
    const left = sumTask('9.00', ['-', mass as never])
    expect(evaluateSigFigTask(honestRoutes(left, { masses: ['C3H8'] })[0]!).expression).toBe(`9.00 − 0.200 × ${fullMolarMassOf('C3H8')}`)
  })

  it('does not offer a molar mass that is the same both ways, and refuses a source that is not there', () => {
    expect(honestRoutes(chainTask('0.200', ['*', molarMassOf('NaCl')]), { masses: ['NaCl'] })).toEqual([])
    expect(() => honestRoutes(task, { masses: ['H2O'] })).toThrow(/not a measured number/)
    expect(() => honestRoutes(task, { constants: [CONSTANTS.gasJoule] })).toThrow(/not a measured number/)
  })

  it('still evaluates when the other value is the only measured number', () => {
    const only = chainTask(counted(3), ['*', molarMassOf('H2O')])
    expect(honestRoutes(only, { masses: ['H2O'] }).map(text)).toEqual(['54.045'])
  })
})

describe('equations', () => {
  it('every reaction of the table, balanced, reads exactly as chapter 11 prints it', () => {
    expect(tableReactions()).toHaveLength(REACTIONS.length)
    tableReactions().forEach((r, i) => {
      const row = REACTIONS[i]!
      expect(isBalanced(r), r.id).toBe(true)
      expect(equationText(r)).toBe(equationDisplay(row, r.species.map((s) => s.coefficient)))
      expect(equationText(r, { form: 'skeleton' })).toBe(equationDisplay(row))
      for (const s of r.species) expect(nameOf(s), s.formula).toMatch(/^[a-z]/)
    })
  })

  it('a reaction, balanced, with two of its species', () => {
    const r = reaction('b.c3h8')
    expect(equationText(r)).toBe('C₃H₈(g) + 5O₂(g) → 3CO₂(g) + 4H₂O(g)')
    expect(equationText(r, { states: false })).toBe('C₃H₈ + 5O₂ → 3CO₂ + 4H₂O')
    expect(reactantsOf(r).map((s) => s.formula)).toEqual(['C3H8', 'O2'])
    expect(productsOf(r).map((s) => s.coefficient)).toEqual([3, 4])
    expect(speciesIn(r, 'H2O')).toEqual({ formula: 'H2O', state: 'g', side: 'product', coefficient: 4 })
    expect(speciesIn(r, 'H₂O').coefficient).toBe(4)
    expect(() => speciesIn(r, 'CO')).toThrow(/not in b.c3h8/)
    expect(() => reaction('nope')).toThrow()
  })

  it('stoichiometry of chapter 12', () => {
    // 8.822 g C3H8 → 14.42 g H2O
    const burn = reaction('b.c3h8')
    expect(text(chainTask('8.822', ['/', molarMassOf('C3H8')], ...moleRatio(burn, 'C3H8', 'H2O'), ['*', molarMassOf('H2O')]))).toBe('14.42')
    // 4.28 g N2 → 6.84 L NH3
    const ammonia = reaction('c.nh3')
    expect(text(chainTask('4.28', ['/', molarMassOf('N2')], ...moleRatio(ammonia, 'N2', 'NH3'), ['*', CONSTANTS.molarVolume]))).toBe('6.84')
    // 22.34 g Fe → 31.94 g Fe2O3
    const rust = reaction('c.fe2o3')
    expect(text(chainTask('22.34', ['/', molarMassOf('Fe')], ...moleRatio(rust, 'Fe', 'Fe2O3'), ['*', molarMassOf('Fe2O3')]))).toBe('31.94')
    // 1.80 mol NH3 needs 2.70 mol H2, by species as well as by formula
    expect(text(chainTask('1.80', ...moleRatio(ammonia, productsOf(ammonia)[0]!, reactantsOf(ammonia)[1]!)))).toBe('2.70')
    // What is left over: 28.0 g N2 with 4.04 g H2 leaves 9.3 g
    const used = chainTask('4.04', ['/', molarMassOf('H2')], ...moleRatio(ammonia, 'H2', 'N2'), ['*', molarMassOf('N2')])
    expect(text(used)).toBe('18.7')
    expect(text(sumTask('28.0', ['-', used]))).toBe('9.3')
  })

  it("a lesson's own reactions, with hydrates, ions and either arrow", () => {
    expect(equationText(ownReaction('eq.hi', 'H2(g) + I2(g)', 'HI(g)'), { arrow: '⇌' })).toBe('H₂(g) + I₂(g) ⇌ 2HI(g)')
    expect(equationText(ownReaction('x', 'NH3 + H2O', 'NH4^+ + OH^-'), { arrow: '⇌' })).toBe('NH₃ + H₂O ⇌ NH₄⁺ + OH⁻')
    expect(equationText(ownReaction('x', 'H^+(aq) + Zn(s)', 'Zn^2+(aq) + H2(g)'))).toBe('2H⁺(aq) + Zn(s) → Zn²⁺(aq) + H₂(g)')
    // The atoms of these two balance in many ways; the charge settles them.
    expect(equationText(ownReaction('x', 'Cu(s) + Ag^+(aq)', 'Cu^2+(aq) + Ag(s)'))).toBe('Cu(s) + 2Ag⁺(aq) → Cu²⁺(aq) + 2Ag(s)')
    expect(equationText(ownReaction('x', 'MnO4^- + Fe^2+ + H^+', 'Mn^2+ + Fe^3+ + H2O'))).toBe('MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O')
    expect(equationText(ownReaction('x', 'CuSO4·5H2O(s)', 'CuSO4(s) + H2O(g)'))).toBe('CuSO₄·5H₂O(s) → CuSO₄(s) + 5H₂O(g)')
    // Chapter 11's balancer alone would give one water here.
    expect(equationText(ownReaction('x', 'Na2CO3·10H2O(s) + HCl(aq)', 'NaCl(aq) + H2O(l) + CO2(g)'))).toBe('Na₂CO₃·10H₂O(s) + 2HCl(aq) → 2NaCl(aq) + 11H₂O(l) + CO₂(g)')
    // Its id may be the table's: nothing is shared by id.
    expect(ownReaction('c.nh3', 'H2(g) + O2(g)', 'H2O(g)').species.map((s) => s.coefficient)).toEqual([2, 1, 2])
    expect(reaction('c.nh3').species.map((s) => s.coefficient)).toEqual([1, 3, 2])
  })

  it('refuses a reaction that cannot be balanced one way', () => {
    expect(() => ownReaction('bad', 'H2(g)', 'O2(g)')).toThrow(/bad does not balance/)
    expect(() => ownReaction('bad', 'NH3 + H2O', 'NH4^+ + OH^2-')).toThrow(/bad does not balance/)
    // Peroxide can break down and burn at once, in any proportion.
    expect(() => ownReaction('bad', 'H2O2(l) + H2(g)', 'H2O(l) + O2(g)')).toThrow(/many-solutions/)
    expect(() => ownReaction('bad', 'N2(g) + 3H2(g)', 'NH3(g)')).toThrow(/does not read/)
    expect(() => ownReaction('bad', '', 'NH3(g)')).toThrow()
  })

  it('says which elements are off', () => {
    const r = reaction('c.nh3')
    expect(offElements(r, [1, 1, 1])).toEqual(['N', 'H'])
    expect(offElements(r, [1, 1, 2])).toEqual(['H'])
    expect(isBalanced(r, [2, 6, 4])).toBe(true)
    expect(isBalanced(r, [1, 3, 1])).toBe(false)
  })

  it('names', () => {
    expect(nameOf({ formula: 'O2', state: 'g' })).toBe('oxygen gas')
    expect(nameOf({ formula: 'Fe2O3', state: 's' })).toBe('iron(III) oxide')
    expect(nameOf({ formula: 'HCl', state: 'aq' })).toBe('hydrochloric acid')
    expect(nameOf({ formula: 'HCl', state: 'g' })).toBe('hydrogen chloride')
    expect(nameOf({ formula: 'C2H4', state: 'g' })).toBe('ethene')
    expect(nameOf({ formula: 'C6H12O6', state: 'aq' })).toBe('glucose')
    expect(nameOf({ formula: 'N2O4', state: 'g' })).toBe('dinitrogen tetroxide')
    expect(nameOf({ formula: 'CuSO4·5H2O', state: 's' })).toBe('copper(II) sulfate pentahydrate')
    expect(nameOf({ formula: 'NH4^+' })).toBe('ammonium ion')
    expect(() => nameOf({ formula: 'C9H20' })).toThrow()
  })
})

it('loading these helpers registers no lesson module', () => {
  expect(MODULES).toEqual([])
})
