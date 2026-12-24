/** Acids and bases: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart, showEntry, trapEntries } from '@/content/parts/grade'
import { shows } from '@/content/parts/leaks'
import { entriesFor, expectDraft, lessonContract, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsDraft } from '@/content/parts/types'
import { ACIDS_BASES } from '.'
import { CARDS } from './cards'
import { CONJUGATE, conjugateDraft } from './conjugate'
import { MISTAKES } from './mistakes'
import { EXCHANGES, ROLES, rolesDraft } from './roles'
import { ACIDS, BASES, FACTS } from './species'
import { LEWIS, soluteOf, SOLUTES, STRENGTH, strengthDraft, type LewisQuestion } from './strength'

lessonContract(ACIDS_BASES)

const partOf = (draft: PartsDraft, id: string): Part => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => partOf(draft, id).traps.map((t) => `${t.id} ${t.answer}`)
const verdict = (draft: PartsDraft, id: string, typed: string) => gradePart(partOf(draft, id), entriesFor(partOf(draft, id), typed)).verdict

// --- conjugates ---------------------------------------------------------------------------------------------------------

/** Every pair a problem can ask about, written by hand: the acid, then its conjugate base. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['HF', 'F^-'], ['HCN', 'CN^-'], ['HNO2', 'NO2^-'], ['HClO', 'ClO^-'], ['H2CO3', 'HCO3^-'], ['HCO3^-', 'CO3^2-'], ['H2SO4', 'HSO4^-'], ['HSO4^-', 'SO4^2-'], ['H2SO3', 'HSO3^-'], ['HSO3^-', 'SO3^2-'],
  ['H3PO4', 'H2PO4^-'], ['H2PO4^-', 'HPO4^2-'], ['HPO4^2-', 'PO4^3-'], ['H2S', 'HS^-'], ['HS^-', 'S^2-'], ['NH4^+', 'NH3'], ['H3O^+', 'H2O'], ['H2O', 'OH^-'],
]
const baseByHand = (acid: string) => PAIRS.find(([a]) => a === acid)![1]
const acidByHand = (base: string) => PAIRS.find(([, b]) => b === base)![0]

/** "HSO₄⁻" as it is typed. */
const DOWN = '₀₁₂₃₄₅₆₇₈₉'
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const typed = (shown: string): string => shown.replace(/[₀-₉]/g, (c) => String(DOWN.indexOf(c))).replace(/([⁰¹²³⁴-⁹]*)([⁺⁻])/, (_m, n: string, s: string) => `^${[...n].map((c) => UP.indexOf(c)).join('')}${s === '⁺' ? '+' : '-'}`)
/** The formulas of a sentence, in order. Only a formula has two capitals, or a small number or charge. */
const formulasIn = (text: string): string[] => (text.match(/[A-Z(][A-Za-z()₀-₉]*[⁰¹²³⁴-⁹]*[⁺⁻]?/gu) ?? []).filter((w) => /[₀-₉⁺⁻]|^[A-Z][a-z]?[A-Z]/.test(w)).map(typed)

describe('ab.conjugate, by hand', () => {
  it('HSO₄⁻ and NH₃', () => {
    const draft = conjugateDraft('HSO4^-', 'NH3')
    expectDraft(draft, { a: 'SO4^2-', b: 'NH4^+' }, { a: { ab_conjugate_wrong_way: 'H2SO4', ab_conjugate_charge_kept: 'SO4^-' }, b: { ab_conjugate_wrong_way: 'NH2^-', ab_conjugate_charge_kept: 'NH4', ab_conjugate_charge_backwards: 'NH4^-' } })
  })
  it('H₃PO₄ and CO₃²⁻', () =>
    expectDraft(
      conjugateDraft('H3PO4', 'CO3^2-'),
      { a: 'H2PO4^-', b: 'HCO3^-' },
      { a: { ab_conjugate_wrong_way: 'H4PO4^+', ab_conjugate_charge_kept: 'H2PO4', ab_conjugate_all_protons: 'PO4^3-', ab_conjugate_charge_backwards: 'H2PO4^+' }, b: { ab_conjugate_charge_kept: 'HCO3^2-', ab_conjugate_all_protons: 'H2CO3', ab_conjugate_charge_backwards: 'HCO3^3-' } },
    ))
  it('H₂O, whose base may be written either way', () => {
    const draft = conjugateDraft('H2O', 'F^-')
    expectDraft(draft, { a: 'OH^-', b: 'HF' }, { a: { ab_conjugate_wrong_way: 'H3O^+' }, b: { ab_conjugate_charge_kept: 'HF^-' } })
    expectDraft(draft, { a: 'HO^-' })
    expect(slipsOf(draft, 'b')).toEqual(['ab_conjugate_charge_kept HF^-', 'ab_conjugate_charge_backwards HF^2-'])
  })
  it('hypochlorous acid and hypochlorite in the spelling of many textbooks', () => {
    const [acid, base] = [conjugateDraft('HClO', 'NH3'), conjugateDraft('HF', 'ClO^-')]
    for (const text of ['ClO-', 'OCl-', 'OCl^-']) expect(verdict(acid, 'a', text), text).toBe('correct')
    for (const text of ['HClO', 'HOCl']) expect(verdict(base, 'b', text), text).toBe('correct')
    expect(gradePart(partOf(base, 'b'), { b: 'HOCl^-' })).toMatchObject({ mistake: 'ab_conjugate_charge_kept' })
  })
  it('a neutral answer reads a typed charge, and takes no charge as right', () => {
    const draft = conjugateDraft('NH4^+', 'HSO4^-')
    expectDraft(draft, { a: 'NH3', b: 'H2SO4' }, { a: { ab_conjugate_charge_kept: 'NH3^+' }, b: { ab_conjugate_charge_kept: 'H2SO4^-', ab_conjugate_wrong_way: 'SO4^2-' } })
    expect(slipsOf(draft, 'a')).toEqual(['ab_conjugate_charge_kept NH3^+', 'ab_conjugate_charge_backwards NH3^2+'])
  })
  it('reads the ways a student writes an ion', () => {
    const draft = conjugateDraft('HSO4^-', 'OH^-')
    for (const text of ['SO42-', 'SO4 2-', 'SO₄²⁻', 'SO4^(2-)', 'SO4^-2', ' SO4^2-(aq)']) expect(verdict(draft, 'a', text), text).toBe('correct')
    for (const text of ['H2O', 'h2o', 'HOH']) expect(verdict(draft, 'b', text), text).toBe(text === 'H2O' ? 'correct' : 'invalid')
    const part = partOf(draft, 'a')
    const says = (text: string) => gradePart(part, { a: text })
    // Atoms right and no charge: a reminder, not a wrong answer.
    expect(says('SO4').verdict).toBe('invalid')
    expect(says('SO4^3-').message).toContain('The atoms are right')
    expect(says('HSO4^-').message).toContain('started from')
    expect(says('Cl^-').message).toBe(part.wrongNote)
    expect(showEntry(part, 'so4')).toBe('so4')
    expect(showEntry(part, 'SO42-')).toBe('SO₄²⁻')
  })
  it('every acid and every base the problems use, against a table written by hand', () => {
    for (const a of ACIDS) expectDraft(conjugateDraft(a, a === 'NH4^+' ? 'F^-' : 'NH3'), { a: baseByHand(a) })
    for (const b of BASES) expectDraft(conjugateDraft(b === 'F^-' ? 'HCN' : 'HF', b), { b: acidByHand(b) })
  })
  it('names every species where she meets it, with its own formula', () => {
    for (const f of new Set<string>([...ACIDS, ...BASES])) expect(formulasIn(FACTS[f]!.met), f).toEqual([f])
  })
})

// The kit reads the answer of a `custom` part as plain text only, so its formulas are looked for here.
it('ab.conjugate: no formula she reads early is an answer she still has to give', () => {
  const found = sweep(ACIDS_BASES, CONJUGATE, 120).seen.flatMap(({ seed, answer }) => {
    const asFormula = answer.parts.map((p) => ({ ...p, kind: 'formula', ion: true }) as Part)
    const early = [answer.prompt, ...answer.parts.flatMap((p) => [p.label, p.ask ?? '', p.hint, p.nudge]), ...CARDS.filter((c) => answer.ruleCards.includes(c.id)).flatMap((c) => [c.title, c.body, c.example ?? ''])]
    const afterA = [...answer.parts[0]!.reveal, answer.parts[0]!.wrongNote, ...answer.parts[0]!.traps.map((t) => t.witness)]
    const mistakes = answer.parts.flatMap((p) => p.traps).flatMap((t) => [MISTAKES[t.id]!.title, MISTAKES[t.id]!.lesson, MISTAKES[t.id]!.example])
    return [...[...early, ...mistakes].flatMap((text) => asFormula.filter((p) => shows(text, p)).map((p) => `seed ${seed}, ${p.id}: ${text}`)), ...afterA.filter((text) => shows(text, asFormula[1]!)).map((text) => `seed ${seed}, b: ${text}`), ...answer.parts.flatMap((p, i) => [p.wrongNote, ...p.traps.map((t) => t.witness)].filter((text) => shows(text, asFormula[i]!)).map((text) => `seed ${seed}, ${p.id}: ${text}`))]
  })
  expect(found.slice(0, 5)).toEqual([])
})

solveAgain(ACIDS_BASES, 'ab.conjugate', (p) => {
  const [x, y] = formulasIn(p.prompt)
  expect(p.parts.map((q) => formulasIn(q.label)[0])).toEqual([x, y])
  return { a: baseByHand(x!), b: acidByHand(y!) }
})

// --- roles ----------------------------------------------------------------------------------------------------------------

/** Atoms and charge of a typed species, counted without the lesson or the engine. */
function count(species: string): Record<string, number> {
  const [body, charge = ''] = species.split('^')
  const out: Record<string, number> = { charge: charge === '' ? 0 : Number(charge.slice(0, -1) || '1') * (charge.endsWith('+') ? 1 : -1) }
  for (const [, symbol, n] of body!.matchAll(/([A-Z][a-z]?)(\d*)/g)) out[symbol!] = (out[symbol!] ?? 0) + Number(n || '1')
  return out
}
const total = (list: readonly string[]): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const s of list) for (const [k, n] of Object.entries(count(s))) out[k] = (out[k] ?? 0) + n
  return out
}

describe('ab.roles, by hand', () => {
  it('NH₃ + H₂O ⇌ NH₄⁺ + OH⁻', () => {
    const draft = rolesDraft({ acid: 'H2O', base: 'NH3' }, { baseFirst: true, productsTurned: true })
    expect(draft.display).toEqual(['NH₃ + H₂O ⇌ NH₄⁺ + OH⁻'])
    expectDraft(draft, { a: 'H2O', b: 'OH^-', c: 'NH3' }, { a: { ab_roles_swapped: 'NH3', ab_reverse_reaction: 'NH4^+' }, b: { ab_pair_across: 'NH4^+', ab_pair_same_side: 'NH3' }, c: { ab_roles_swapped: 'H2O', ab_reverse_reaction: 'OH^-' } })
  })
  it('HF + H₂O ⇌ F⁻ + H₃O⁺', () => {
    const draft = rolesDraft({ acid: 'HF', base: 'H2O' })
    expect(draft.display).toEqual(['HF + H₂O ⇌ F⁻ + H₃O⁺'])
    expectDraft(draft, { a: 'HF', b: 'F^-', c: 'H2O' }, { b: { ab_pair_across: 'H3O^+' } })
  })
  it('HCO₃⁻ + OH⁻ ⇌ CO₃²⁻ + H₂O', () => {
    const draft = rolesDraft({ acid: 'HCO3^-', base: 'OH^-' })
    expect(draft.display).toEqual(['HCO₃⁻ + OH⁻ ⇌ CO₃²⁻ + H₂O'])
    expectDraft(draft, { a: 'HCO3^-', b: 'CO3^2-', c: 'OH^-' })
  })
  it('HSO₄⁻ + NH₃ ⇌ SO₄²⁻ + NH₄⁺', () => {
    const draft = rolesDraft({ acid: 'HSO4^-', base: 'NH3' })
    expect(draft.display).toEqual(['HSO₄⁻ + NH₃ ⇌ SO₄²⁻ + NH₄⁺'])
    expectDraft(draft, { a: 'HSO4^-', b: 'SO4^2-', c: 'NH3' })
  })
  it('every equation balances in atoms and charge, and has four different species', () => {
    const all = Object.values(EXCHANGES).flat()
    expect(all.length).toBeGreaterThan(80)
    for (const x of all) {
      const [left, right] = rolesDraft(x).display![0]!.split(' ⇌ ').map((side) => side.split(' + ').map(typed)) as [string[], string[]]
      expect(total(left), left.join(' + ')).toEqual({ ...total(right) })
      expect(new Set([...left, ...right]).size).toBe(4)
    }
  })
  it('nothing is mixed that does more than pass a proton on', () => {
    const met = Object.values(EXCHANGES).flat().map((x) => [x.acid, x.base])
    const both = (one: RegExp, two: RegExp) => met.filter((m) => m.some((f) => one.test(f)) && m.some((f) => two.test(f)))
    const [bleach, nitrite, sulfide, sulfite] = [/ClO/, /NO2/, /^H?2?S(?:\^|$)/, /SO3/]
    for (const [one, two] of [[bleach, /^N|CN/], [bleach, sulfide], [bleach, sulfite], [nitrite, sulfide], [nitrite, sulfite], [sulfide, sulfite]] as const) expect(both(one, two), `${one} and ${two}`).toEqual([])
    expect(both(bleach, /CO3|PO4|SO4|^H?F|H2O/).length).toBeGreaterThan(5)
    expect(both(sulfide, /./).length).toBeGreaterThan(5)
  })
  it('water stands on the left in half of the problems, and is the acid in half of those', () => {
    const { seen } = sweep(ACIDS_BASES, ROLES, 300)
    const share = (v: string) => seen.filter((s) => s.draft.params!.variant === v).length / seen.length
    expect(share('water gives')).toBeGreaterThan(0.18)
    expect(share('water takes')).toBeGreaterThan(0.18)
    expect(share('others')).toBeGreaterThan(0.4)
  })
})

solveAgain(ACIDS_BASES, 'ab.roles', (p) => {
  const [left, right] = p.display![0]!.split(' ⇌ ').map((side) => side.split(' + ').map(typed)) as [string[], string[]]
  // Partners hold the same atoms but for one H: try both ways to pair the two sides.
  const others = (s: string) => JSON.stringify(Object.entries(count(s)).filter(([k]) => k !== 'H' && k !== 'charge').sort())
  const partner = (s: string) => right.find((r) => others(r) === others(s))!
  const acid = left.find((s) => count(partner(s)).H === count(s).H! - 1 || (count(s).H === 1 && count(partner(s)).H === undefined))!
  return { a: acid, b: partner(acid), c: left.find((s) => s !== acid)! }
})

// --- strength -------------------------------------------------------------------------------------------------------------

const LEWIS_NH3: LewisQuestion = { pair: LEWIS[0]!, asks: 'base', acidFirst: false, buttonsTurned: false }

describe('ab.strength, by hand', () => {
  it('12 M CH₃COOH and 0.0010 M HNO₃', () =>
    expectDraft(
      strengthDraft({ formula: 'CH3COOH', molarity: '12' }, { formula: 'HNO3', molarity: '0.0010' }, 'X', LEWIS_NH3),
      { a: 'weakAcid', b: 'strongAcid', c: 'whole', d: 'NH3' },
      { a: { ab_concentration_is_strength: 'strongAcid' }, b: { ab_concentration_is_strength: 'weakAcid' }, c: { ab_dissolved_is_split: 'ions' }, d: { ab_lewis_swapped: 'BF3' } },
    ))
  it('0.10 M NH₃ and 0.0050 M Ba(OH)₂', () =>
    expectDraft(
      strengthDraft({ formula: 'NH3', molarity: '0.10' }, { formula: 'Ba(OH)2', molarity: '0.0050' }, 'Y', { ...LEWIS_NH3, asks: 'acid' }),
      { a: 'weakBase', b: 'strongBase', c: 'ions', d: 'BF3' },
      { a: { ab_acid_for_base: 'weakAcid', ab_strength_by_feel: 'strongBase' }, b: { ab_acid_for_base: 'strongAcid', ab_concentration_is_strength: 'weakBase' }, c: { ab_dissolved_is_split: 'whole' }, d: { ab_lewis_swapped: 'NH3' } },
    ))
  it('the OH of CH₃COOH read as a hydroxide has a name, on both buttons', () => {
    const draft = strengthDraft({ formula: 'HNO3', molarity: '0.30' }, { formula: 'CH3COOH', molarity: '0.30' }, 'X', LEWIS_NH3)
    expect(slipsOf(draft, 'b')).toEqual(['ab_strength_by_feel strongAcid', 'ab_base_for_acid strongBase', 'ab_base_for_acid weakBase'])
    expect(slipsOf(draft, 'a')).toEqual(['ab_strength_by_feel weakAcid'])
  })
  it('the rule on the card picks out the six, and they are named once, after both bottles are settled', () => {
    for (const s of SOLUTES.filter((x) => x.kind.endsWith('Acid'))) {
      const n = count(s.formula)
      const byRule = n.O === undefined ? ['HCl', 'HBr', 'HI'].includes(s.formula) : n.O - n.H! >= 2
      expect(byRule, s.formula).toBe(s.kind === 'strongAcid')
      const line = partOf(strengthDraft({ formula: s.formula, molarity: '0.30' }, { formula: 'NH3', molarity: '0.30' }, 'X', LEWIS_NH3), 'a').reveal.join(' ')
      // The numbers of atoms in the worked line are those of the formula.
      if (/It has \d/.test(line)) expect(line).toContain(`It has ${n.O} O and ${n.H} H`)
      else expect(line).toMatch(/hydrogen halide/)
      expect(line).toMatch(s.kind === 'strongAcid' ? /makes it a strong one/ : /makes it a weak one/)
    }
    const draft = strengthDraft({ formula: 'NH3', molarity: '0.30' }, { formula: 'HF', molarity: '0.30' }, 'Y', LEWIS_NH3)
    expect(partOf(draft, 'b').reveal.join(' ')).toContain('HCl, HBr, HI, HNO₃, H₂SO₄ and HClO₄')
    expect(CARDS.map((c) => c.body).join(' ')).toContain('Of the acids you meet in this course, six are strong')
    expect(LEWIS.map((p) => p.acid)).not.toContain('B(OH)3')
  })
  it('the molarity is only blamed where it points the wrong way', () => {
    const draft = strengthDraft({ formula: 'HF', molarity: '0.30' }, { formula: 'HCl', molarity: '6.0' }, 'X', LEWIS_NH3)
    expect([...slipsOf(draft, 'a'), ...slipsOf(draft, 'b')]).toEqual(['ab_strength_by_feel strongAcid', 'ab_strength_by_feel weakAcid'])
  })
  it('a weak acid or base keeps at least four fifths of its molecules whole at the lowest molarity a problem gives it', () => {
    const K: Record<string, number> = { CH3COOH: 1.8e-5, HF: 6.8e-4, HNO2: 4.5e-4, HCN: 6.2e-10, H2CO3: 4.3e-7, H3PO4: 7.5e-3, NH3: 1.8e-5 }
    const weak = SOLUTES.filter((s) => s.kind.startsWith('weak'))
    expect(weak.map((s) => s.formula).sort()).toEqual(Object.keys(K).sort())
    for (const s of weak) {
      const [k, c] = [K[s.formula]!, s.range[0]]
      const split = (-k + Math.sqrt(k * k + 4 * k * c)) / 2 / c
      expect(split, s.formula).toBeLessThan(0.2)
    }
  })
  it('the molarity points the wrong way in about 60 % of the problems, and half ask about ions', () => {
    const { seen } = sweep(ACIDS_BASES, STRENGTH, 300)
    const share = (is: (d: PartsDraft) => boolean) => seen.filter((s) => is(s.draft)).length / seen.length
    expect(Math.abs(share((d) => d.params!.misled === true) - 0.6)).toBeLessThan(0.09)
    expect(Math.abs(share((d) => String(d.params!.variant).endsWith('ions')) - 0.5)).toBeLessThan(0.09)
  })
  it('the Lewis equations balance', () => {
    const wide = (f: string) => f.replace(/\((\w+)\)(\d)/, (_m, g: string, n: string) => g.repeat(Number(n)))
    for (const { base, acid, product } of LEWIS) expect(total([base, acid].map(wide)), product).toEqual(total([wide(product)]))
  })
})

const STRONG_ACIDS = ['HCl', 'HBr', 'HI', 'HNO3', 'H2SO4', 'HClO4']
solveAgain(ACIDS_BASES, 'ab.strength', (p) => {
  const shown = [...p.prompt.matchAll(/Bottle ([XY]) holds ([\d.]+) M [a-z ]+, ([^\s.]+)\./g)].map((m) => ({ bottle: m[1]!, molarity: Number(m[2]), formula: typed(m[3]!) }))
  expect(shown.map((s) => s.bottle)).toEqual(['X', 'Y'])
  const kind = (f: string) => (STRONG_ACIDS.includes(f) ? 'strongAcid' : /^(?:Li|Na|K|Ca|Sr|Ba)\(?OH/.test(f) ? 'strongBase' : f === 'NH3' ? 'weakBase' : 'weakAcid')
  for (const s of shown) expect(s.molarity).toBeLessThanOrEqual(soluteOf(s.formula).range[1])
  const asked = shown.find((s) => p.parts[2]!.label.endsWith(s.bottle))!
  const [, one, two, wanted] = /reaction: (\S+) \+ (\S+) → \S+\. Which one is the Lewis (base|acid)\?/.exec(p.parts[3]!.ask!)!
  const pair = [typed(one!), typed(two!)]
  // The ones with a lone pair on N, O or a halide ion. BF₃ and its like have theirs on F or Cl, but no room is left there to give.
  const giver = pair.find((f) => ['NH3', 'H2O', 'F^-', 'Cl^-'].includes(f))!
  return { a: kind(shown[0]!.formula), b: kind(shown[1]!.formula), c: kind(asked.formula).startsWith('strong') ? 'ions' : 'whole', d: wanted === 'base' ? giver : pair.find((f) => f !== giver)! }
})

it('every slip of every template grades as itself, in the words of her own entry', () => {
  for (const t of ACIDS_BASES.templates)
    for (const { seed, answer } of sweep(ACIDS_BASES, t, 40).seen)
      for (const part of answer.parts)
        for (const trap of part.traps) {
          const grade = gradePart(part, trapEntries(part, trap))
          expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `${t.id} ${seed} ${part.id} ${trap.answer}`).toBe(trap.id)
        }
})
