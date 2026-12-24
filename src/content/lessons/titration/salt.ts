/** tn.salt: the two parents of a salt, whether its solution is acidic, basic or neutral, and what would make it a buffer. */
import { makePart, planOf } from '@/content/parts/build'
import { toFigs } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ionicFormula, nameOfFormula } from '@/engine'
import { capital, show } from './write'

interface Parent {
  ion: string
  formula: string
  name: string
  strong: boolean
}
/** Hypochlorite is left out on purpose: no problem should suggest adding ammonia or an acid to bleach. */
export const ANIONS: readonly Parent[] = [
  { ion: 'Cl^-', formula: 'HCl', name: 'hydrochloric acid', strong: true },
  { ion: 'Br^-', formula: 'HBr', name: 'hydrobromic acid', strong: true },
  { ion: 'I^-', formula: 'HI', name: 'hydroiodic acid', strong: true },
  { ion: 'NO3^-', formula: 'HNO3', name: 'nitric acid', strong: true },
  { ion: 'ClO4^-', formula: 'HClO4', name: 'perchloric acid', strong: true },
  { ion: 'F^-', formula: 'HF', name: 'hydrofluoric acid', strong: false },
  { ion: 'CN^-', formula: 'HCN', name: 'hydrocyanic acid', strong: false },
  { ion: 'NO2^-', formula: 'HNO2', name: 'nitrous acid', strong: false },
  { ion: 'CH3COO^-', formula: 'CH3COOH', name: 'acetic acid', strong: false },
]
export const CATIONS: readonly Parent[] = [
  { ion: 'Na^+', formula: 'NaOH', name: 'sodium hydroxide', strong: true },
  { ion: 'K^+', formula: 'KOH', name: 'potassium hydroxide', strong: true },
  { ion: 'Ca^2+', formula: 'Ca(OH)2', name: 'calcium hydroxide', strong: true },
  { ion: 'Ba^2+', formula: 'Ba(OH)2', name: 'barium hydroxide', strong: true },
  { ion: 'NH4^+', formula: 'NH3', name: 'ammonia', strong: false },
]
const ALL = [...ANIONS, ...CATIONS]
const parentOf = (key: string): Parent => {
  const found = ALL.find((p) => p.ion === key || p.formula === key)
  if (!found) throw new Error(`titration: ${key} is no parent of a salt here`)
  return found
}
const named = (p: Parent): string => `${capital(p.name)}, ${show(p.formula)}`

const RESULT = { acidic: 'Acidic', basic: 'Basic', neutral: 'Neutral' } as const
type Result = keyof typeof RESULT

const STORIES: readonly ((name: string, F: string, c: string) => string)[] = [
  (name, F, c) => `You dissolve ${name}, ${F}, in pure water until the solution is ${c} M.`,
  (name, F, c) => `A beaker holds a ${c} M solution of ${name}, ${F}.`,
  (name, F, c) => `For an experiment you need a ${c} M solution of ${name}, ${F}, in pure water.`,
  (name, F, c) => `The white crystals of ${name}, ${F}, dissolve in pure water. The solution is ${c} M.`,
]

/** `offered` are the three substances of the last part, by formula, in the order of the buttons: one strong and two weak ones. */
export function saltDraft(cation: string, anion: string, molarity: number, offered: readonly string[], story = 0): PartsDraft {
  const [base, acid] = [parentOf(cation), parentOf(anion)]
  if (!base.strong && !acid.strong) throw new Error('titration: a salt of two weak parents needs more than their strengths')
  const formula = ionicFormula(cation, anion)
  const F = show(formula)
  const result: Result = acid.strong ? (base.strong ? 'neutral' : 'acidic') : 'basic'
  const weak = acid.strong ? (base.strong ? null : base) : acid
  const partner = weak && offered.includes(weak.formula) ? weak.formula : 'none'
  const says = (p: Parent, list: string): string => (p.strong ? `It is on the list of ${list}.` : `It is not on the list of ${list}, so it is weak.`)
  const strengths = (kind: 'acid' | 'base') => [
    { id: `strong ${kind}`, text: `Strong ${kind}` },
    { id: `weak ${kind}`, text: `Weak ${kind}` },
  ]
  const word = (p: Parent, other = false): string => (p.strong !== other ? 'strong' : 'weak')
  const opposite: Record<'acidic' | 'basic', Result> = { acidic: 'basic', basic: 'acidic' }
  const offers = offered.map(parentOf)
  return {
    title: 'What a salt does to water',
    prompt: STORIES[story % STORIES.length]!(nameOfFormula(formula), F, toFigs(molarity, 2)),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Its acid',
          ask: `Think of ${F} as made from an acid and a base. What kind of acid does it come from?`,
          kind: 'choice',
          answer: `${word(acid)} acid`,
          choices: strengths('acid'),
          layout: 'row',
          nudge: 'The negative ion is what is left of the acid. Give it its H⁺ back, and see which acid you get.',
          ruleCard: 'tn-salt',
          reveal: [`${show(acid.ion)} with an H⁺ is ${show(acid.formula)}, ${acid.name}. ${says(acid, 'strong acids')}`],
          wrongNote: 'Find the acid behind the negative ion, and check whether it is on the list of strong acids.',
        },
        [{ id: 'tn_salt_parent', answer: `${word(acid, true)} acid`, witness: `The acid behind ${show(acid.ion)} is ${show(acid.formula)}. Check it against the list of strong acids once more.` }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Its base',
          ask: 'What kind of base does it come from?',
          kind: 'choice',
          answer: `${word(base)} base`,
          choices: strengths('base'),
          layout: 'row',
          nudge: 'The positive ion came with the base. Which base brings this ion into a neutralization?',
          ruleCard: 'tn-salt',
          reveal: [base.strong ? `${show(base.ion)} comes with ${show(base.formula)}, ${base.name}. ${says(base, 'strong bases')}` : `${show(base.ion)} is ${show(base.formula)}, ${base.name}, with an H⁺ added. ${capital(base.name)} is not on the list of strong bases, so it is weak.`],
          wrongNote: 'Find the base that brings the positive ion, and check whether it is on the list of strong bases.',
        },
        [{ id: 'tn_salt_parent', answer: `${word(base, true)} base`, witness: `The base behind ${show(base.ion)} is ${show(base.formula)}. Check it against the list of strong bases once more.` }],
      ),
      makePart(
        {
          id: 'c',
          label: 'The solution',
          ask: `Is the solution of ${F} acidic, basic or neutral?`,
          kind: 'choice',
          answer: result,
          choices: (Object.keys(RESULT) as Result[]).map((id) => ({ id, text: RESULT[id] })),
          layout: 'row',
          nudge: 'Compare the two parents. The ion of a weak parent reacts with water, and the ion of a strong one does not.',
          ruleCard: 'tn-salt',
          reveal: [
            result === 'neutral'
              ? `Both parents are strong, so neither ${show(base.ion)} nor ${show(acid.ion)} reacts with water. The solution is neutral.`
              : result === 'basic'
                ? `The acid ${show(acid.formula)} is weak and the base ${show(base.formula)} is strong. ${show(acid.ion)} takes some H⁺ from water and leaves OH⁻ behind, so the solution is basic.`
                : `The acid ${show(acid.formula)} is strong and the base ${show(base.formula)} is weak. ${show(base.ion)} gives some H⁺ to water, so the solution is acidic.`,
          ],
          wrongNote: 'Go back to the two parents you found. Is one of them stronger than the other?',
        },
        result === 'neutral'
          ? []
          : [
              { id: 'tn_salt_always_neutral', answer: 'neutral', witness: 'You let the two parents cancel each other out. That works only when neither of their ions reacts with water.' },
              { id: 'tn_salt_backwards', answer: opposite[result], witness: 'You let the weak parent name the solution. Work out what its ion does with water: does it take H⁺ or give it away?' },
            ],
      ),
      makePart(
        {
          id: 'd',
          label: 'Make it a buffer',
          ask: `Now you may dissolve one more substance in the same ${F} solution. Which one makes it a buffer?`,
          kind: 'choice',
          answer: partner,
          choices: [...offers.map((p) => ({ id: p.formula, text: named(p) })), { id: 'none', text: 'None of these' }],
          layout: 'stack',
          nudge: 'A buffer needs two partners that differ by one H⁺, and both of them weak. Does one of the ions in the solution have such a partner?',
          ruleCard: 'tn-buffer',
          reveal: [
            weak
              ? `${show(weak.ion)} is one half of a conjugate pair. The other half is ${show(weak.formula)}, which differs from it by one H⁺ and is weak.${partner === 'none' ? ` But ${show(weak.formula)} is not among the three.` : ''}`
              : `${show(acid.ion)} belongs to ${show(acid.formula)}, and ${show(base.ion)} to ${show(base.formula)}. Both are strong, so neither ion can be half of a buffer, whatever you add.`,
          ],
          wrongNote: 'Take each ion of the salt and ask whether it is half of a weak conjugate pair. Then look for the other half in the list.',
        },
        offers
          .filter((p) => p.formula !== partner)
          .map((p): PartTrap =>
            p.strong
              ? { id: 'tn_buffer_strong', answer: p.formula, witness: `${show(p.formula)} is strong. It splits completely, so it cannot be the weak half that a buffer needs.` }
              : { id: 'tn_buffer_wrong_partner', answer: p.formula, witness: `${show(p.formula)} is weak, so it could be half of a buffer. But its own partner, ${show(p.ion)}, is not in this solution.` },
          ),
      ),
    ],
    params: { cation, anion, molarity, variant: result },
  }
}

const SALTS: Record<Result, readonly (readonly [string, string])[]> = {
  acidic: ANIONS.filter((a) => a.strong).map((a) => ['NH4^+', a.ion] as const),
  // Calcium and barium fluoride hardly dissolve.
  basic: ANIONS.filter((a) => !a.strong).flatMap((a) => ['Na^+', 'K^+', ...(a.ion === 'CH3COO^-' ? ['Ca^2+', 'Ba^2+'] : [])].map((c) => [c, a.ion] as const)),
  // Potassium perchlorate hardly dissolves either.
  neutral: ANIONS.filter((a) => a.strong).flatMap((a) => ['Na^+', 'K^+', 'Ca^2+', 'Ba^2+'].filter((c) => !(c === 'K^+' && a.ion === 'ClO4^-')).map((c) => [c, a.ion] as const)),
}
/** Water holds about a third of a mole of barium nitrate in a liter. */
const mostOf = (cation: string, anion: string): number => (cation === 'Ba^2+' && anion === 'NO3^-' ? 0.3 : 1)
const MOLARITIES = [0.1, 0.12, 0.15, 0.18, 0.2, 0.24, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.75, 0.8] as const

/**
 * Weak substances that would NOT make a buffer. An acid stronger than the salt's own weak acid is no such thing: it would
 * hand its H⁺ over and make the buffer after all. And nitrous acid is kept away from ammonium, which it attacks.
 */
const STRANGERS: Record<string, readonly string[]> = { 'CN^-': ['NH3'], 'NH4^+': ['HF', 'CH3COOH', 'HCN'] }

/** The two weak substances offered with a salt that has this weak ion. In one basic salt of five its own acid is missing. */
function weakPair(rng: Rng, ion: string): readonly string[] {
  if (ion !== 'NH4^+' && ion !== 'CN^-' && rng.chance(0.2)) return ['HCN', 'NH3']
  return [parentOf(ion).formula, rng.pick(STRANGERS[ion] ?? ['HCN', 'NH3'])]
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const result = planOf(seed, { acidic: 32, basic: 32, neutral: 36 })
  const [cation, anion] = rng.pick(SALTS[result])
  const [base, acid] = [parentOf(cation), parentOf(anion)]
  // The strong one is always a parent of the salt itself. An opposite strong one can make a buffer: HCl turns part of the F⁻ into HF.
  const strong = result === 'acidic' || (result === 'neutral' && rng.chance(0.5)) ? acid : base
  // With a neutral salt the list looks just like one for an acidic or a basic salt, so the list alone does not tell her which it is.
  const weak = weakPair(rng, result === 'acidic' ? cation : result === 'basic' ? anion : strong === acid ? 'NH4^+' : rng.pick(SALTS.basic)[1])
  if (result === 'neutral' && ((weak.includes('HF') && /^(?:Ca|Ba)/.test(cation)) || (weak.includes('HNO2') && anion === 'I^-'))) return null
  return saltDraft(cation, anion, rng.pick(MOLARITIES.filter((m) => m <= mostOf(cation, anion))), rng.shuffle([strong.formula, ...weak]), rng.int(0, STORIES.length - 1))
}

export const SALT: PartsTemplate = {
  id: 'tn.salt',
  title: 'Is the salt solution neutral?',
  description: 'Find the acid and the base behind a salt, decide what its solution is, and choose the partner that makes a buffer.',
  draw,
}
