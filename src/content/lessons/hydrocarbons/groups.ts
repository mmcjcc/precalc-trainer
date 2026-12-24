/** hc.groups: two molecules as condensed formulas; the family each one belongs to. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

export type Group = 'alcohol' | 'ether' | 'aldehyde' | 'ketone' | 'acid' | 'ester' | 'amine' | 'halogen'

export interface Molecule {
  group: Group
  /** Carbons in the chain before the group, and in the one after it (ether, ketone and ester only). */
  left: number
  right?: number
  halogen?: 'F' | 'Cl' | 'Br' | 'I'
}

const CHOICES: readonly { id: Group; text: string }[] = [
  { id: 'alcohol', text: 'Alcohol' },
  { id: 'ether', text: 'Ether' },
  { id: 'aldehyde', text: 'Aldehyde' },
  { id: 'ketone', text: 'Ketone' },
  { id: 'acid', text: 'Carboxylic acid' },
  { id: 'ester', text: 'Ester' },
  { id: 'amine', text: 'Amine' },
  { id: 'halogen', text: 'Halogen compound' },
]

const before = (n: number): string => `CH₃${'CH₂'.repeat(n - 1)}`
const after = (n: number): string => `${'CH₂'.repeat(n - 1)}CH₃`

export function formulaOf({ group, left, right = 1, halogen = 'Cl' }: Molecule): string {
  const L = before(left)
  switch (group) {
    case 'alcohol':
      return `${L}OH`
    case 'ether':
      return `${L}O${after(right)}`
    case 'aldehyde':
      return `${L}CHO`
    case 'ketone':
      return `${L}CO${after(right)}`
    case 'acid':
      return `${L}COOH`
    case 'ester':
      return `${L}COO${after(right)}`
    case 'amine':
      return `${L}NH₂`
    case 'halogen':
      return `${L}${halogen}`
  }
}

function worked(m: Molecule): string[] {
  const F = formulaOf(m)
  const NAMES = { F: 'fluorine', Cl: 'chlorine', Br: 'bromine', I: 'iodine' } as const
  switch (m.group) {
    case 'alcohol':
      return [`${F} ends in OH. The carbon that holds the OH has no other oxygen on it.`, 'An OH on a carbon without a C=O makes an alcohol.']
    case 'ether':
      return [`In ${F} the O stands between two carbons. Both of them already have four single bonds, so there is no C=O.`, 'One oxygen with a carbon on each side makes an ether.']
    case 'aldehyde':
      return [`${F} ends in CHO: that carbon holds a hydrogen and, with two bonds, an oxygen.`, 'A C=O at the end of the chain, with a hydrogen on it, makes an aldehyde.']
    case 'ketone':
      return [`In ${F} the CO is a carbon that holds its oxygen with two bonds. The chain goes on from the carbon, on both sides.`, 'A C=O between two carbons makes a ketone.']
    case 'acid':
      return [`${F} ends in COOH: one carbon with a C=O and with an OH.`, 'The two together make a carboxylic acid.']
    case 'ester':
      return [`In ${F} the COO is a carbon with a C=O and with a second oxygen, and after that oxygen another carbon follows.`, 'That makes an ester.']
    case 'amine':
      return [`${F} has no oxygen. It ends in NH₂, a nitrogen on a carbon.`, 'A nitrogen on a carbon chain makes an amine.']
    case 'halogen':
      return [`In ${F} an atom of ${NAMES[m.halogen ?? 'Cl']} sits where a hydrogen of the chain could be.`, 'That element is a halogen, so this is a halogen compound.']
  }
}

/** For each family, the wrong ones a named slip leads to. No sentence names a family. */
const SLIPS: Partial<Record<Group, Partial<Record<Group, Pick<PartTrap, 'id' | 'witness'>>>>> = {
  alcohol: {
    acid: { id: 'hc_alcohol_acid', witness: 'You saw the OH. The group you chose has two oxygens on one carbon: count the oxygens in this formula.' },
    ether: { id: 'hc_alcohol_ether', witness: 'You found an oxygen with single bonds only. Look at both of its neighbors again.' },
    aldehyde: { id: 'hc_carbonyl_misread', witness: 'The group you chose has a C=O. Here the carbon next to the oxygen already has four single bonds, so there is no place for a double one.' },
  },
  ether: {
    ester: { id: 'hc_ether_ester', witness: 'You saw an oxygen between two carbons. The group you chose has two oxygens: count the ones in this formula.' },
    alcohol: { id: 'hc_alcohol_ether', witness: 'You found an oxygen with single bonds only. Look at both of its neighbors again.' },
    ketone: { id: 'hc_carbonyl_misread', witness: 'The group you chose has a C=O. Here the carbon next to the oxygen already has four single bonds, so there is no place for a double one.' },
  },
  aldehyde: {
    ketone: { id: 'hc_aldehyde_ketone', witness: 'You found the C=O. Now look at both sides of its carbon: what does it hold there?' },
    alcohol: { id: 'hc_carbonyl_misread', witness: 'There is an H and an O at the end, but they are not joined to each other. In CHO each of them sits on the carbon.' },
  },
  ketone: {
    aldehyde: { id: 'hc_aldehyde_ketone', witness: 'You found the C=O. Now look at both sides of its carbon: what does it hold there?' },
    ether: { id: 'hc_carbonyl_misread', witness: 'In the group you chose the oxygen is a link of the chain. Here the C in front of the O has no hydrogens written on it. What does that say about its bonds?' },
  },
  acid: {
    alcohol: { id: 'hc_alcohol_acid', witness: 'You saw the OH at the end. Look at the carbon that holds it: what else is on that carbon?' },
    ester: { id: 'hc_acid_ester', witness: 'You found a C=O with a second oxygen beside it. Now read on: what comes after that second oxygen?' },
    aldehyde: { id: 'hc_second_oxygen_missed', witness: 'You found the C=O. Count the oxygens on that carbon.' },
    ketone: { id: 'hc_second_oxygen_missed', witness: 'You found the C=O. Count the oxygens on that carbon.' },
  },
  ester: {
    ether: { id: 'hc_ether_ester', witness: 'You saw an oxygen between two carbons. Look at the carbon in front of it: what else is on that carbon?' },
    acid: { id: 'hc_acid_ester', witness: 'You found a C=O with a second oxygen beside it. Now read on: what comes after that second oxygen?' },
    aldehyde: { id: 'hc_second_oxygen_missed', witness: 'You found the C=O. Count the oxygens on that carbon.' },
    ketone: { id: 'hc_second_oxygen_missed', witness: 'You found the C=O. Count the oxygens on that carbon.' },
  },
}

function groupPart(id: string, i: 1 | 2, m: Molecule): Part {
  const slips = SLIPS[m.group] ?? {}
  return makePart(
    {
      id,
      label: `Family of molecule ${i}`,
      ask: `Which family does ${formulaOf(m)} belong to?`,
      kind: 'choice',
      answer: m.group,
      choices: [...CHOICES],
      layout: 'grid',
      nudge: 'Look for the atoms that are not part of a plain carbon chain. If there is an oxygen: is there a C=O, and what sits beside it?',
      ruleCard: 'hc-groups',
      reveal: worked(m),
      wrongNote: 'Find every atom that is not C or H first. Then read what stands on each side of it.',
    },
    CHOICES.flatMap(({ id: chosen }) => (slips[chosen] ? [{ ...slips[chosen], answer: chosen }] : [])),
  )
}

const LEADS = [
  'Here are two molecules, each written as a condensed formula.',
  'Two bottles, and on each one a condensed formula.',
  'These two condensed formulas stand next to each other in a list of chemicals.',
  'A condensed formula leaves out the bonds. Here are two of them.',
] as const

export function groupsDraft(first: Molecule, second: Molecule, lead: string = LEADS[0]): PartsDraft {
  return {
    title: 'Which family?',
    prompt: `${lead}\n1. ${formulaOf(first)}\n2. ${formulaOf(second)}`,
    parts: [groupPart('a', 1, first), groupPart('b', 2, second)],
    params: { first: formulaOf(first), second: formulaOf(second), group1: first.group, group2: second.group },
  }
}

const TWO_SIDED: readonly Group[] = ['ether', 'ketone', 'ester']

function molecule(rng: Rng, group: Group): Molecule {
  const size = () => rng.pick([1, 2, 3, 4])
  return { group, left: size(), ...(TWO_SIDED.includes(group) ? { right: size() } : {}), ...(group === 'halogen' ? { halogen: rng.pick(['F', 'Cl', 'Br', 'I'] as const) } : {}) }
}

/** The families with an oxygen are the ones that are mixed up, so they come up more often. */
const WEIGHTS: Record<Group, number> = { alcohol: 14, ether: 14, aldehyde: 14, ketone: 14, acid: 14, ester: 14, amine: 8, halogen: 8 }

function draw(rng: Rng, seed: number): PartsDraft {
  const group = planOf(seed, WEIGHTS)
  // An amine beside a halogen compound would be a problem without a likely slip.
  const plain = (g: Group) => g === 'amine' || g === 'halogen'
  const others = CHOICES.flatMap(({ id }) => (id === group || (plain(id) && plain(group)) ? [] : Array.from({ length: WEIGHTS[id] / 2 }, () => id)))
  return groupsDraft(molecule(rng, group), molecule(rng, rng.pick(others)), rng.pick(LEADS))
}

export const GROUPS: PartsTemplate = {
  id: 'hc.groups',
  title: 'Which family?',
  description: 'Find the functional group in a condensed formula and name its family.',
  draw,
}
