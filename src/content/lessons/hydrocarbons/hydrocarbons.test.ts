/** Hydrocarbons and functional groups: the kit's standard tests, the cases worked by hand, and each template solved again from what is printed. */
import { describe, expect, it } from 'vitest'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { gradePart } from '@/content/parts/grade'
import { HYDROCARBONS } from '.'
import { bondsOf, type Chain, groupsOf, nameOf, plainName, readName } from './chains'
import { formulaDraft, type Named } from './formula'
import { formulaOf, groupsDraft, type Molecule } from './groups'
import { nameDraft } from './name'

lessonContract(HYDROCARBONS, { cardNumbers: { numbers: [3, 4, 6], reason: 'The place of the bond in 3-nonene, the reserved nine-carbon chain, and the two wrong numbers for it. A name is made of three pieces, so a number alone is no answer.' } })

const ane = (n: number): Named => ({ n, family: 'alkane' })
const ene = (n: number): Named => ({ n, family: 'alkene' })
const yne = (n: number): Named => ({ n, family: 'alkyne' })
const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps

describe('hc.formula, by hand', () => {
  it('propane, hexene, butyne', () =>
    expectDraft(
      formulaDraft([ane(3), ene(6), yne(4)]),
      { a: '3; 8', b: '6; 12', c: '4; 6' },
      {
        a: { hc_family_formula: '3; 6', hc_stem_off_by_one: '4; 10', hc_neighbors_forgotten: '3; 12' },
        b: { hc_family_formula: '6; 14', hc_stem_off_by_one: '7; 14', hc_neighbors_forgotten: '6; 24' },
        c: { hc_family_formula: '4; 8', hc_stem_off_by_one: '5; 8' },
      },
    ))
  it('octane; a triple bond that costs nothing; one carbon alone', () => {
    const draft = formulaDraft([ane(8), yne(7), ene(2)])
    expectDraft(draft, { a: '8; 18', b: '7; 12', c: '2; 4' }, { a: { hc_family_formula: '8; 16', hc_stem_off_by_one: '9; 20' }, b: { hc_family_formula: '7; 16', hc_stem_off_by_one: '6; 10' }, c: { hc_family_formula: '2; 6' } })
    const methane = formulaDraft([ane(1), yne(2), ene(5)])
    expectDraft(methane, { a: '1; 4', b: '2; 2', c: '5; 10' }, { a: { hc_stem_off_by_one: '2; 6' } })
    // CH₂ is no molecule of any family, and decane has no next stem to mix it up with.
    expect(slipsOf(methane, 'a').map((t) => t.answer)).toEqual(['2; 6'])
    expect(slipsOf(formulaDraft([ane(10), yne(2), ene(5)]), 'a').map((t) => t.answer)).toEqual(['10; 20', '10; 18', '9; 20', '10; 40'])
  })
  it('says which numbers are left out, and only when one is', () => {
    expect(formulaDraft([ane(3), ene(6), yne(4)]).givens).toEqual([expect.stringContaining('The names hexene and butyne leave out')])
    expect(formulaDraft([ane(9), ene(3), yne(2)]).givens).toBeUndefined()
  })
})

const BUTANE: Chain = { n: 4, family: 'alkane', at: 0 }
const PENTENE: Chain = { n: 5, family: 'alkene', at: 2, fromRight: true }
const PROPENE: Chain = { n: 3, family: 'alkene', at: 1, fromRight: true }
const HEXYNE: Chain = { n: 6, family: 'alkyne', at: 1, fromRight: true }
const drawn = (c: Chain) => groupsOf(c).map((g, i) => g + ['', '–', '=', '≡'][bondsOf(c)[i] ?? 0]).join('')

describe('hc.name, by hand', () => {
  it('draws the four chains of the hand-worked cases', () => {
    expect([BUTANE, PENTENE, PROPENE, HEXYNE].map(drawn)).toEqual(['CH₃–CH₂–CH₂–CH₃', 'CH₃–CH₂–CH=CH–CH₃', 'CH₃–CH=CH₂', 'CH₃–CH₂–CH₂–CH₂–C≡CH'])
    expect(drawn({ n: 2, family: 'alkyne', at: 1 })).toBe('HC≡CH')
    expect(drawn({ n: 4, family: 'alkyne', at: 1 })).toBe('HC≡C–CH₂–CH₃')
  })
  it('butane and 2-pentene', () => {
    const draft = nameDraft(BUTANE, PENTENE)
    expectDraft(
      draft,
      { a: 'alkane', b: 'butane', c: '2-pentene' },
      { a: { hc_ending_wrong: 'alkene' }, b: { hc_stem_off_by_one: 'pentane', hc_ending_wrong: '1-butene' }, c: { hc_numbered_from_far_end: '3-pentene', hc_ending_wrong: '2-pentyne', hc_stem_off_by_one: '2-hexene' } },
    )
    // From the far end the bond is 3, and so is its second carbon: the note has to fit both thoughts.
    expect(slipsOf(draft, 'c').find((t) => t.answer === '3-pentene')!.witness).toMatch(/farther from the bond, or/)
  })
  it('propene and 1-hexyne', () =>
    expectDraft(
      nameDraft(PROPENE, HEXYNE),
      { a: 'alkene', b: 'propene', c: '1-hexyne' },
      { a: { hc_ending_wrong: 'alkyne' }, b: { hc_ending_wrong: 'propyne', hc_numbered_from_far_end: '2-propene' }, c: { hc_numbered_from_far_end: '5-hexyne', hc_ending_wrong: '1-hexene', hc_second_carbon_number: '2-hexyne', hc_stem_off_by_one: '1-heptyne' } },
    ))
  it('2-butene has no far end', () => {
    const draft = nameDraft({ n: 4, family: 'alkene', at: 2 }, BUTANE)
    expectDraft(draft, { b: '2-butene' }, { b: { hc_second_carbon_number: '3-butene' } })
    expect(slipsOf(draft, 'b').map((t) => t.id)).not.toContain('hc_numbered_from_far_end')
  })
})

describe('sentences a checker stopped at', () => {
  it('calls the chain an alkane, not its bond', () => {
    expect(nameDraft(BUTANE, PENTENE).parts[0]!.reveal).toEqual(['Every bond in chain 1 is single, so the chain is an alkane.'])
    expect(nameDraft(PENTENE, BUTANE).parts[0]!.reveal).toEqual(['One bond in chain 1 is a double bond, so the chain is an alkene.'])
  })
  it('does not call the stems Greek: non- is Latin', () => expect(JSON.stringify([HYDROCARBONS.cards, HYDROCARBONS.mistakes])).not.toMatch(/Greek|Latin/))
})

describe('a typed name', () => {
  const [, butene, pentene] = nameDraft(BUTANE, PENTENE).parts
  const [, propene] = nameDraft(PROPENE, HEXYNE).parts
  const says = (part: typeof pentene, text: string) => gradePart(part!, { [part!.id]: text }).verdict
  it.each(['2-pentene', '2-Pentene', 'pent-2-ene', '2 pentene', '2pentene', 'Pent – 2 – ene', 'pentene-2', '2‑pentene'])('%s is 2-pentene', (text) => expect(says(pentene, text)).toBe('correct'))
  it.each(['propene', '1-propene', 'prop-1-ene', 'Propene '])('%s is propene', (text) => expect(says(propene, text)).toBe('correct'))
  it.each(['butane', 'n-butane', 'Butane.'])('%s is butane', (text) => expect(says(butene, text)).toBe('correct'))
  it.each(['pentene', 'cis-2-pentene', '(E)-2-pentene', 'trans-pent-2-ene', '2', 'pent', 'pentin', 'alkene', 'penten-2', '2,3-pentene', 'propylene', 'pe2ntene', 'pantene'])('%s is no attempt', (text) =>
    expect(says(pentene, text)).toBe('invalid'),
  )
  it('no number belongs on a chain of single bonds', () => {
    expect(says(butene, '2-butane')).toBe('invalid')
    expect(says(butene, '2-butene')).toBe('mistake')
  })
  it('says what fits when only the number is off, and nothing when two things are', () => {
    const grade = gradePart(pentene!, { c: '4-pentene' })
    expect(grade).toMatchObject({ verdict: 'wrong' })
    expect(grade.verdict === 'wrong' && grade.message).toMatch(/^The stem and the ending fit/)
    expect(gradePart(pentene!, { c: '2-hexyne' })).toMatchObject({ verdict: 'wrong', message: pentene!.wrongNote })
  })
  it('speaks of a nearer end only when one end is nearer', () => {
    const says = (c: Chain, text: string) => {
      const grade = gradePart(nameDraft(c, BUTANE).parts[1]!, { b: text })
      return grade.verdict === 'wrong' || grade.verdict === 'mistake' ? grade.message : grade.verdict
    }
    for (const family of ['alkene', 'alkyne'] as const)
      for (const n of [4, 5, 6, 7, 8])
        for (let at = 1; at <= n / 2; at++)
          for (let typed = 1; typed <= n; typed++) {
            const note = says({ n, family, at }, `${typed}-${plainName(n, family)}`)
            if (typed === at) expect(note).toBe('correct')
            else if (2 * at === n) expect(note, `${typed} for ${at} of ${n}`).not.toMatch(/nearer|farther/)
          }
    expect(says({ n: 4, family: 'alkene', at: 2 }, '1-butene')).toMatch(/^The stem and the ending fit.*from one end/)
    expect(says({ n: 8, family: 'alkene', at: 2 }, '5-octene')).toMatch(/^The stem and the ending fit.*nearer/)
    expect(HYDROCARBONS.cards.find((c) => c.id === 'hc-number')!.body).toContain('in the middle')
  })
  it('reads back every name it writes', () => {
    for (const family of ['alkane', 'alkene', 'alkyne'] as const)
      for (let n = 2; n <= 10; n++)
        for (let at = 1; at <= Math.floor(n / 2); at++) {
          const read = readName(nameOf({ n, family, at }))
          expect(read, nameOf({ n, family, at })).toEqual({ ok: true, n, family, at: family === 'alkane' || n < 4 ? null : at })
          expect(readName(plainName(n, family))).toMatchObject({ n, family })
        }
  })
})

const m = (group: Molecule['group'], left: number, right?: number): Molecule => ({ group, left, ...(right ? { right } : {}) })

describe('hc.groups, by hand', () => {
  it('ethanol and ethanoic acid', () => {
    const draft = groupsDraft(m('alcohol', 2), m('acid', 1))
    expect(draft.prompt).toContain('1. CH₃CH₂OH\n2. CH₃COOH')
    expectDraft(draft, { a: 'alcohol', b: 'acid' }, { a: { hc_alcohol_acid: 'acid', hc_alcohol_ether: 'ether' }, b: { hc_alcohol_acid: 'alcohol', hc_acid_ester: 'ester', hc_second_oxygen_missed: 'ketone' } })
  })
  it('CH₃COCH₃ and CH₃COOCH₂CH₃', () => {
    const draft = groupsDraft(m('ketone', 1, 1), m('ester', 1, 2))
    expect(draft.prompt).toContain('1. CH₃COCH₃\n2. CH₃COOCH₂CH₃')
    expectDraft(draft, { a: 'ketone', b: 'ester' }, { a: { hc_aldehyde_ketone: 'aldehyde', hc_carbonyl_misread: 'ether' }, b: { hc_ether_ester: 'ether', hc_acid_ester: 'acid', hc_second_oxygen_missed: 'aldehyde' } })
  })
  it('CH₃CH₂CHO and CH₃OCH₃', () => {
    const draft = groupsDraft(m('aldehyde', 2), m('ether', 1, 1))
    expect(draft.prompt).toContain('1. CH₃CH₂CHO\n2. CH₃OCH₃')
    expectDraft(draft, { a: 'aldehyde', b: 'ether' }, { a: { hc_aldehyde_ketone: 'ketone', hc_carbonyl_misread: 'alcohol' }, b: { hc_ether_ester: 'ester', hc_carbonyl_misread: 'ketone' } })
  })
  it('an amine and a halogen compound', () => {
    const draft = groupsDraft(m('amine', 3), { group: 'halogen', left: 1, halogen: 'Br' })
    expect([formulaOf(m('amine', 3)), formulaOf({ group: 'halogen', left: 1, halogen: 'Br' })]).toEqual(['CH₃CH₂CH₂NH₂', 'CH₃Br'])
    expect(draft.parts.map((p) => p.answer)).toEqual(['amine', 'halogen'])
  })
})

// --- what a problem may say before it is answered ----------------------------------------------------------------

const def = { cards: HYDROCARBONS.cards, mistakes: HYDROCARBONS.mistakes }
const template = (id: string) => HYDROCARBONS.templates.find((t) => t.id === id)!

describe('hc.name, looked at from outside', () => {
  const seen = sweep(def, template('hc.name'), 150).seen
  it('puts the bond near either end about as often', () => {
    const right = seen.filter(({ draft }) => draft.params!.right2).length
    expect(right).toBeGreaterThan(25)
    expect(right).toBeLessThan(75)
  })
  it('no text about chain 1 has a name of chain 2 in it', () => {
    for (const { seed, draft } of seen) {
      const [a, b] = draft.parts
      const before = [draft.prompt, ...[a, b].flatMap((p) => [...p!.reveal, p!.nudge, p!.hint, ...p!.traps.map((t) => t.witness)])].join(' ')
      expect(before.includes(String(draft.params!.chain2)), `seed ${seed}`).toBe(false)
    }
  })
  it('numbers the carbons only after the name is found', () => {
    for (const { draft } of seen) {
      const spec = draft.figures![0]!.spec as { ariaLabel: string }
      expect(spec.ariaLabel).not.toContain('numbered')
      expect(draft.prompt + spec.ariaLabel).not.toMatch(/alk[aey]ne/i)
    }
  })
})

describe('hc.groups, looked at from outside', () => {
  it('no note after a wrong button names a family', () => {
    for (const { seed, draft } of sweep(def, template('hc.groups'), 60).seen)
      for (const p of draft.parts) for (const t of p.traps) expect(t.witness, `seed ${seed}`).not.toMatch(/alcohol|ether|aldehyde|ketone|acid|ester|amine/i)
  })
})

// --- solved again from what is printed --------------------------------------------------------------------------------

/** A textbook's list of the ten alkanes; the other names are read from it. */
const TEN = ['methane', 'ethane', 'propane', 'butane', 'pentane', 'hexane', 'heptane', 'octane', 'nonane', 'decane']
const EXTRA_BONDS: Record<string, number> = { ane: 0, ene: 1, yne: 2 }

/** The numbered lines of the prompt. */
const numbered = (p: PartsAnswer): string[] => p.prompt.split('\n').flatMap((line) => /^\d\. (.*)$/.exec(line)?.[1] ?? [])

solveAgain(HYDROCARBONS, 'hc.formula', (p) => {
  const names = numbered(p)
  expect(names).toHaveLength(3)
  const [a, b, c] = names.map((name, i) => {
    expect(readPlain(p.parts[i]!.ask!)).toMatch(new RegExp(` ${name}[?]$`))
    const carbons = TEN.indexOf(name.replace(/.ne$/, 'ane')) + 1
    // Four bonds from every carbon; each carbon-carbon bond uses up two of them, and hydrogen gets the rest.
    const between = carbons - 1 + EXTRA_BONDS[name.slice(-3)]!
    return [carbons, 4 * carbons - 2 * between]
  })
  return { a: a!, b: b!, c: c! }
})

/** The two chains as they are drawn: the groups from left to right, and the strokes counted between them. */
function readDrawing(p: PartsAnswer): { groups: string[]; strokes: number[] }[] {
  const figure = p.figures![0]!
  if (figure.kind !== 'drawing') throw new Error('no drawing')
  const { shapes, labels } = figure.spec.drawing
  const half = figure.spec.drawing.height / 2
  return [0, 1].map((row) => {
    const here = (y: number) => Math.floor(y / half) === row
    const groups = labels.filter((l) => here(l.y) && /^H?CH?[₂₃]?$/.test(l.text)).sort((s, t) => s.x - t.x)
    const strokes = groups.slice(1).map((g, i) => shapes.filter((s) => s.shape === 'line' && here(s.from[1]) && s.from[0] > groups[i]!.x && s.to[0] < g.x).length)
    return { groups: groups.map((g) => g.text), strokes }
  })
}

solveAgain(HYDROCARBONS, 'hc.name', (p) => {
  const [one, two] = readDrawing(p).map(({ groups, strokes }) => {
    // The drawing has to be a real molecule: four bonds on every carbon.
    groups.forEach((g, i) => {
      const h = !g.includes('H') ? 0 : g.includes('₃') ? 3 : g.includes('₂') ? 2 : 1
      expect(h + (strokes[i - 1] ?? 0) + (strokes[i] ?? 0), groups.join(' ')).toBe(4)
    })
    const most = Math.max(...strokes)
    const family = ['', 'alkane', 'alkene', 'alkyne'][most]!
    const place = Math.min(strokes.indexOf(most), [...strokes].reverse().indexOf(most)) + 1
    const word = TEN[groups.length - 1]!.replace(/ane$/, family.slice(-3))
    return { family, name: most > 1 && groups.length > 3 ? `${place}-${word}` : word }
  })
  const words = (p.figures![0]!.spec as { ariaLabel: string }).ariaLabel
  const spoken = words.split('Chain ').slice(1).map((s) => ['single', 'double', 'triple'].map((w) => s.split(`${w} bond`).length - 1))
  expect(spoken).toEqual(readDrawing(p).map(({ strokes }) => [1, 2, 3].map((k) => strokes.filter((s) => s === k).length)))
  return { a: one!.family, b: one!.name, c: two!.name }
})

/** By counting atoms: how many oxygens, how many hydrogens are missing for a chain without a C=O, and what the formula ends in. */
function familyOf(formula: string): string {
  const count = (symbol: string) => [...formula.matchAll(new RegExp(`${symbol}(?![a-z])([₂₃]?)`, 'g'))].reduce((sum, x) => sum + ({ '₂': 2, '₃': 3 }[x[1]!] ?? 1), 0)
  const [C, H, O, N] = ['C', 'H', 'O', 'N'].map(count) as [number, number, number, number]
  const X = ['F', 'Cl', 'Br', 'I'].map(count).reduce((a, b) => a + b, 0)
  if (N + X + O === 0) return 'none'
  if (N > 0) return 'amine'
  if (X > 0) return 'halogen'
  const doubles = (2 * C + 2 - H) / 2
  const endsInH = /(?:OH|CHO)$/.test(formula)
  if (O === 2 && doubles === 1) return endsInH ? 'acid' : 'ester'
  if (O === 1 && doubles === 1) return endsInH ? 'aldehyde' : 'ketone'
  return O === 1 && doubles === 0 ? (endsInH ? 'alcohol' : 'ether') : 'none'
}

solveAgain(HYDROCARBONS, 'hc.groups', (p) => {
  const [first, second] = numbered(p) as [string, string]
  expect(p.parts.map((x) => / does (\S+) belong/.exec(x.ask!)![1])).toEqual([first, second])
  return { a: familyOf(first), b: familyOf(second) }
})
