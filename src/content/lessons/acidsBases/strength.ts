/** ab.strength: strong or weak against concentrated or dilute, what is really in the water, and Lewis acids and bases. */
import { makePart, planOf } from '@/content/parts/build'
import { toFigs } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { show } from './species'

type Kind = 'strongAcid' | 'weakAcid' | 'strongBase' | 'weakBase'
type Level = 'dilute' | 'middle' | 'concentrated'

interface Solute {
  formula: string
  name: string
  kind: Kind
  /**
   * The molarities a problem may give it. A weak acid keeps above the point where a good part of its molecules would split
   * (0.0010 M HF is half split), and a strong one below the point where it no longer splits completely. A hydroxide stays
   * under what water can dissolve, and carbonic acid under what a bottle of soda can hold.
   */
  range: readonly [number, number]
}

export const SOLUTES: readonly Solute[] = [
  { formula: 'HCl', name: 'hydrochloric acid', kind: 'strongAcid', range: [0.001, 12] },
  { formula: 'HBr', name: 'hydrobromic acid', kind: 'strongAcid', range: [0.001, 8] },
  { formula: 'HI', name: 'hydroiodic acid', kind: 'strongAcid', range: [0.001, 6] },
  { formula: 'HNO3', name: 'nitric acid', kind: 'strongAcid', range: [0.001, 6] },
  { formula: 'H2SO4', name: 'sulfuric acid', kind: 'strongAcid', range: [0.001, 6] },
  { formula: 'HClO4', name: 'perchloric acid', kind: 'strongAcid', range: [0.001, 8] },
  { formula: 'LiOH', name: 'lithium hydroxide', kind: 'strongBase', range: [0.001, 4.5] },
  { formula: 'NaOH', name: 'sodium hydroxide', kind: 'strongBase', range: [0.001, 12] },
  { formula: 'KOH', name: 'potassium hydroxide', kind: 'strongBase', range: [0.001, 12] },
  { formula: 'Ca(OH)2', name: 'calcium hydroxide', kind: 'strongBase', range: [0.001, 0.02] },
  { formula: 'Sr(OH)2', name: 'strontium hydroxide', kind: 'strongBase', range: [0.001, 0.05] },
  { formula: 'Ba(OH)2', name: 'barium hydroxide', kind: 'strongBase', range: [0.001, 0.1] },
  { formula: 'CH3COOH', name: 'acetic acid', kind: 'weakAcid', range: [0.001, 15] },
  { formula: 'HF', name: 'hydrofluoric acid', kind: 'weakAcid', range: [0.1, 20] },
  { formula: 'HNO2', name: 'nitrous acid', kind: 'weakAcid', range: [0.1, 0.5] },
  { formula: 'HCN', name: 'hydrocyanic acid', kind: 'weakAcid', range: [0.001, 0.95] },
  { formula: 'H2CO3', name: 'carbonic acid', kind: 'weakAcid', range: [0.001, 0.03] },
  { formula: 'H3PO4', name: 'phosphoric acid', kind: 'weakAcid', range: [0.2, 14] },
  { formula: 'NH3', name: 'ammonia', kind: 'weakBase', range: [0.001, 14] },
]
const LEVELS: Record<Level, readonly [number, number]> = { dilute: [0.001, 0.0099], middle: [0.015, 0.95], concentrated: [3, 20] }
const levelOf = (molarity: number): Level => (molarity < 0.0101 ? 'dilute' : molarity >= 2.9 ? 'concentrated' : 'middle')

export interface Bottle {
  formula: string
  /** As it is printed: "0.0010". */
  molarity: string
}
export interface LewisPair {
  base: string
  acid: string
  product: string
  /** The atom that brings the pair. */
  atom: string
}
export const LEWIS: readonly LewisPair[] = [
  { base: 'NH3', acid: 'BF3', product: 'H3NBF3', atom: 'N' },
  { base: 'F^-', acid: 'BF3', product: 'BF4^-', atom: 'F' },
  { base: 'H2O', acid: 'H^+', product: 'H3O^+', atom: 'O' },
  { base: 'NH3', acid: 'H^+', product: 'NH4^+', atom: 'N' },
  { base: 'Cl^-', acid: 'AlCl3', product: 'AlCl4^-', atom: 'Cl' },
  { base: 'NH3', acid: 'AlCl3', product: 'H3NAlCl3', atom: 'N' },
  { base: 'Cl^-', acid: 'FeCl3', product: 'FeCl4^-', atom: 'Cl' },
  { base: 'H2O', acid: 'BF3', product: 'H2OBF3', atom: 'O' },
]
/** On the buttons each one has its name too. */
const NAMES: Record<string, string> = {
  NH3: 'Ammonia', 'F^-': 'Fluoride ion', H2O: 'Water', 'Cl^-': 'Chloride ion',
  BF3: 'Boron trifluoride', 'H^+': 'Hydrogen ion', AlCl3: 'Aluminum chloride', FeCl3: 'Iron(III) chloride',
}
export interface LewisQuestion {
  pair: LewisPair
  asks: 'base' | 'acid'
  /** The acid is written first in the equation; the buttons keep the order of the equation or turn it. */
  acidFirst: boolean
  buttonsTurned: boolean
}

export const soluteOf = (formula: string): Solute => SOLUTES.find((s) => s.formula === formula)!
const isStrong = (k: Kind): boolean => k === 'strongAcid' || k === 'strongBase'
const isAcid = (k: Kind): boolean => k === 'strongAcid' || k === 'weakAcid'

/** The molarity points to the wrong strength: a concentrated weak one, a dilute strong one. */
const misleads = (kind: Kind, level: Level): boolean => (isStrong(kind) ? level === 'dilute' : level === 'concentrated')

const KINDS: readonly { id: Kind; text: string }[] = [
  { id: 'strongAcid', text: 'Strong acid' },
  { id: 'weakAcid', text: 'Weak acid' },
  { id: 'strongBase', text: 'Strong base' },
  { id: 'weakBase', text: 'Weak base' },
]

/** What the rule on the card finds in the formula of an acid. */
const RULE: Readonly<Record<string, string>> = {
  HCl: 'It is a hydrogen halide, and its halogen is not the smallest one',
  HBr: 'It is a hydrogen halide, and its halogen is not the smallest one',
  HI: 'It is a hydrogen halide, and its halogen is not the smallest one',
  HNO3: 'It has 3 O and 1 H, so two more O than H',
  H2SO4: 'It has 4 O and 2 H, so two more O than H',
  HClO4: 'It has 4 O and 1 H, so three more O than H',
  CH3COOH: 'It has 2 O and 4 H, so it does not have two more O than H',
  HF: 'It is a hydrogen halide, but its halogen is the smallest one',
  HNO2: 'It has 2 O and 1 H, so only one more O than H',
  HCN: 'It is not a hydrogen halide, and it has no O',
  H2CO3: 'It has 3 O and 2 H, so only one more O than H',
  H3PO4: 'It has 4 O and 3 H, so only one more O than H',
}
/** Printed once, when both bottles are settled and one of them holds an acid. */
const SHORT_LIST = 'The six strong acids to know by heart: HCl, HBr, HI, HNO₃, H₂SO₄ and HClO₄.'

/** Why it is what it is, without the two words side by side: the other bottle may hold the same sort. What it does in the water is part c. */
function because(s: Solute): string {
  const F = show(s.formula)
  if (s.kind === 'strongBase') return `${F} brings OH⁻, which takes H⁺, so it is a base. It is the hydroxide of a group ${/^(?:Li|Na|K)/.test(s.formula) ? 1 : 2} metal, so it is a strong one, at any molarity.`
  if (s.kind === 'weakBase') return `${F} takes H⁺ from water, so it is a base. It is not a metal hydroxide, so it is a weak one, at any molarity.`
  return `${F} gives H⁺ away, so it is an acid. ${RULE[s.formula]!}. That makes it a ${isStrong(s.kind) ? 'strong' : 'weak'} one, at any molarity.`
}

function kindPart(id: 'a' | 'b', name: 'X' | 'Y', { formula, molarity }: Bottle, listAcids = false): Part {
  const s = soluteOf(formula)
  const F = show(formula)
  const level = levelOf(Number(molarity))
  const other: Kind = isAcid(s.kind) ? (isStrong(s.kind) ? 'weakAcid' : 'strongAcid') : isStrong(s.kind) ? 'weakBase' : 'strongBase'
  const misled = misleads(s.kind, level)
  return makePart(
    {
      id,
      label: `Bottle ${name}`,
      ask: `Which words fit the ${s.name} in bottle ${name}?`,
      kind: 'choice',
      answer: s.kind,
      choices: [...KINDS],
      layout: 'grid',
      nudge: 'Ask two questions about the substance itself. Does it give H⁺ away or take it? And does it do that with nearly every molecule or unit, or with only a few?',
      ruleCard: 'ab-strong',
      reveal: [because(s), ...(listAcids ? [SHORT_LIST] : [])],
      wrongNote: 'First decide what it does with H⁺. Then decide how completely it does it, which you can tell from the formula and not from the molarity.',
    },
    [
      misled && {
        id: 'ab_concentration_is_strength',
        answer: other,
        witness: `You let the molarity decide. ${molarity} M tells how much ${F} is in each liter, and nothing about how much of it splits.`,
      },
      // The molarity gave no reason for it, so all that can be said is which list she took it from.
      !misled && { id: 'ab_strength_by_feel', answer: other, witness: `You have acid or base settled. How strong it is, though, depends on whether ${F} is one of the few that split completely.` },
      ...(formula === 'CH3COOH' ? (['strongBase', 'weakBase'] as const) : []).map((answer) => ({ id: 'ab_base_for_acid' as const, answer, witness: `You read the OH at the end of ${F} as a hydroxide ion. Here it is part of the molecule, and not an ion of its own.` })),
      !isAcid(s.kind) && {
        id: 'ab_acid_for_base',
        answer: isStrong(s.kind) ? 'strongAcid' : 'weakAcid',
        witness: s.kind === 'weakBase' ? 'You read the H in NH₃ as an H that can be given away. In water NH₃ does the opposite.' : `You read the H in ${F} as an H that can be given away. It belongs to OH⁻, and OH⁻ takes protons.`,
      },
    ],
  )
}

function insidePart(name: 'X' | 'Y', { formula }: Bottle): Part {
  const s = soluteOf(formula)
  const F = show(formula)
  const strong = isStrong(s.kind)
  return makePart(
    {
      id: 'c',
      label: `Inside bottle ${name}`,
      ask: `In what form is most of the ${s.name} in bottle ${name} now?`,
      kind: 'choice',
      answer: strong ? 'ions' : 'whole',
      choices: [
        { id: 'ions', text: 'Separate ions' },
        { id: 'whole', text: 'Whole molecules' },
      ],
      layout: 'row',
      nudge: 'Think of what the words strong and weak say about a substance once it is in water.',
      ruleCard: 'ab-strong',
      reveal: [strong ? `${F} is strong, so nearly all of it is split. The water holds separate ions.` : `${F} is weak. Everything is dissolved, but only a few of the molecules have made ions. Most are still whole.`],
      wrongNote: 'Use what you found out about this bottle: was it strong or weak?',
    },
    [
      {
        id: 'ab_dissolved_is_split',
        answer: strong ? 'whole' : 'ions',
        witness: strong ? `You left ${F} whole in the water. Dissolving is only half of the story here.` : `You took “dissolved” to mean “split into ions”. ${F} can dissolve and stay whole.`,
      },
    ],
  )
}

function lewisPart({ pair, asks, acidFirst, buttonsTurned }: LewisQuestion): Part {
  const [N, E, P] = [show(pair.base), show(pair.acid), show(pair.product)]
  const [right, wrong] = asks === 'base' ? [pair.base, pair.acid] : [pair.acid, pair.base]
  const left = acidFirst ? [pair.acid, pair.base] : [pair.base, pair.acid]
  const buttons = buttonsTurned ? [...left].reverse() : left
  return makePart(
    {
      id: 'd',
      label: `Lewis ${asks}`,
      ask: `One more reaction: ${left.map(show).join(' + ')} → ${P}. Which one is the Lewis ${asks}?`,
      kind: 'choice',
      answer: right,
      choices: buttons.map((f) => ({ id: f, text: `${NAMES[f]}, ${show(f)}` })),
      layout: 'stack',
      nudge: 'A new bond forms, and both of its electrons come from one side. Which of the two has a lone pair to share, and which one has room for it?',
      ruleCard: 'ab-lewis',
      reveal: [`The ${pair.atom} in ${N} has a lone pair, and ${E} has room for one. So ${N} gives the pair and is the Lewis base, and ${E} takes it and is the Lewis acid.`],
      wrongNote: 'Draw the two as electron dot pictures and look for the lone pair.',
    },
    [
      {
        id: 'ab_lewis_swapped',
        answer: wrong,
        witness: asks === 'base' ? 'You chose the one that takes the electron pair. Look for the lone pair that makes the new bond, and who brings it.' : 'You chose the one that gives the electron pair. An acid gives when you think in protons, but here you follow the electrons.',
      },
    ],
  )
}

export function strengthDraft(x: Bottle, y: Bottle, inside: 'X' | 'Y', lewis: LewisQuestion, story = 0): PartsDraft {
  const says = ([name, b]: readonly ['X' | 'Y', Bottle]) => `Bottle ${name} holds ${b.molarity} M ${soluteOf(b.formula).name}, ${show(b.formula)}.`
  const opening = ['Two bottles of solutions in water stand on the lab bench.', 'You get two bottles for an experiment, both with solutions in water.', 'Two labels in the storeroom have to be checked. Both bottles hold solutions in water.'][story % 3]!
  const bottles = [x, y].map((b) => {
    const s = soluteOf(b.formula)
    return misleads(s.kind, levelOf(Number(b.molarity)))
  })
  return {
    title: 'What is in the two bottles?',
    prompt: `${opening} ${says(['X', x])} ${says(['Y', y])}`,
    parts: [kindPart('a', 'X', x), kindPart('b', 'Y', y, [x, y].some((b) => isAcid(soluteOf(b.formula).kind))), insidePart(inside, inside === 'X' ? x : y), lewisPart(lewis)],
    params: { x: x.formula, y: y.formula, inside, misled: bottles.some(Boolean), variant: `${bottles.some(Boolean) ? 'misleading' : 'plain'}, ${isStrong(soluteOf((inside === 'X' ? x : y).formula).kind) ? 'ions' : 'whole'}` },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------

/** What this substance can hold at this level, or null. */
function molarityIn(rng: Rng, s: Solute, level: Level): string | null {
  const [low, high] = [Math.max(LEVELS[level][0], s.range[0]), Math.min(LEVELS[level][1], s.range[1])]
  if (low > high) return null
  // Two figures. Even over the powers of ten, so that 0.0012 comes up as often as 0.0080.
  const text = toFigs(low * (high / low) ** rng.next(), 2)
  // "10. M" is correct, but the point reads as the end of a sentence.
  return Number(text) >= low && Number(text) <= high && !text.endsWith('.') ? text : null
}

/** A bottle of this kind whose molarity misleads, or does not. */
function bottleOf(rng: Rng, kind: Kind, misled: boolean): Bottle | null {
  const s = rng.pick(SOLUTES.filter((c) => c.kind === kind && (!misled || (isStrong(kind) ? c.range[0] < LEVELS.dilute[1] : c.range[1] > LEVELS.concentrated[0]))))
  const levels = (['dilute', 'middle', 'concentrated'] as const).filter((l) => misleads(kind, l) === misled)
  const molarity = molarityIn(rng, s, rng.pick(levels))
  return molarity === null ? null : { formula: s.formula, molarity }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const isIons = planOf(mixSeed(seed, 1), { ions: 50, whole: 50 }) === 'ions'
  const misled = planOf(mixSeed(seed, 2), { first: 25, second: 20, both: 15, none: 40 })
  const kind = isIons ? planOf(mixSeed(seed, 3), { strongAcid: 58, strongBase: 42 }) : planOf(mixSeed(seed, 3), { weakAcid: 65, weakBase: 35 })
  // Ammonia is the only weak base, so it never stands beside another one.
  const other = planOf(mixSeed(seed, 4), { strongAcid: 25, weakAcid: 30, strongBase: 30, weakBase: kind === 'weakBase' ? 0 : 15 })
  const [one, two] = [bottleOf(rng, kind, misled === 'first' || misled === 'both'), bottleOf(rng, other, misled === 'second' || misled === 'both')]
  if (!one || !two || one.formula === two.formula) return null
  const inside = rng.chance(0.5) ? 'X' : 'Y'
  const [x, y] = inside === 'X' ? [one, two] : [two, one]
  // The Lewis question would call the ammonia in a bottle a base before she has decided.
  const ammonia = x.formula === 'NH3' || y.formula === 'NH3'
  const pair = rng.pick(LEWIS.filter((p) => !(ammonia && p.base === 'NH3')))
  return strengthDraft(x, y, inside, { pair, asks: rng.chance(0.5) ? 'base' : 'acid', acidFirst: rng.chance(0.5), buttonsTurned: rng.chance(0.5) }, rng.int(0, 2))
}

export const STRENGTH: PartsTemplate = {
  id: 'ab.strength',
  title: 'Strong, weak, concentrated, dilute',
  description: 'Tell strong from weak whatever the molarity says, picture what is in the water, and find a Lewis acid or base.',
  draw,
}
