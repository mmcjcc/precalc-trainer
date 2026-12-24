/** hc.name: two drawn chains; the family of the first and the names of both. */
import { makePart, planOf } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import type { Part, PartGrade, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { BOND_ORDER, BOND_WORD, type Chain, ENDINGS, type Family, inTheMiddle, nameOf, needsNumber, plainName, readName, STEMS } from './chains'
import { chainsFigure } from './figure'

type CustomPart = Extract<Part, { kind: 'custom' }>

export interface NameData {
  n: number
  family: Family
  at: number
  wrongNote: string
}

const CHECKER = 'hc.name'

const invalid = (message: string): PartGrade => ({ verdict: 'invalid', message })
const wrong = (message: string): PartGrade => ({ verdict: 'wrong', message })
const mistake = (id: PartTrap['id'], witness: string): PartGrade => ({ verdict: 'mistake', mistake: id, witness, message: witness })

const ENDING_SAYS: Record<Family, string> = {
  alkane: 'The ending -ane says that every bond between the carbons is single. Look at the bonds in the drawing again.',
  alkene: 'The ending -ene says that there is a double bond in the chain. Look at the bonds in the drawing again.',
  alkyne: 'The ending -yne says that there is a triple bond in the chain. Look at the bonds in the drawing again.',
}

/** The name is taken apart, so that each of its three pieces gets an answer of its own. */
export function gradeName(data: unknown, typed: string): PartGrade {
  const { n, family, at, wrongNote } = data as NameData
  const read = readName(typed)
  if (!read.ok) return invalid(read.note)
  const stemFits = read.n === n
  if (read.family !== family) return stemFits ? mistake('hc_ending_wrong', ENDING_SAYS[read.family]) : wrong(wrongNote)
  if (!stemFits) return mistake('hc_stem_off_by_one', `The stem ${STEMS[read.n]}- does not fit this chain. Count every C, the ones at the two ends too, and then check which stem stands for that number.`)
  if (family === 'alkane') return read.at === null ? RIGHT : invalid('There is no double or triple bond here, so the name needs no number. Type it without one.')
  if (read.at === null) return n > 3 ? invalid('The stem and the ending fit. This name also needs a number: from which carbon does the special bond start?') : RIGHT
  if (read.at === at) return RIGHT
  const far = read.at === n - at
  const second = read.at === at + 1
  if (far && second) return mistake('hc_numbered_from_far_end', 'That number comes from counting from the end farther from the bond, or from taking the second of the two carbons that share it.')
  if (far) return mistake('hc_numbered_from_far_end', 'You counted from the end that is farther from the bond.')
  if (second) return mistake('hc_second_carbon_number', 'Two carbons share the bond, and you gave the number of the second one.')
  // In the middle there is no nearer end to look for.
  return wrong(`The stem and the ending fit. Only the number does not: number the carbons from ${n - at === at ? 'one end' : 'the end nearer to the bond'}, and look at which carbon the bond starts.`)
}

const RIGHT: PartGrade = { verdict: 'correct', message: "That's right." }

registerChecker(CHECKER, { grade: gradeName, show: (_data, text) => text })

/** The names a slip leads to, as she would type them. */
function slipNames({ n, family, at }: Chain): string[] {
  const named = (m: number, f: Family, k: number) => nameOf({ n: m, family: f, at: k })
  const place = at || 1
  // Eight carbons and one more would be the nonene of the hints.
  const nextStem = family === 'alkane' ? n + 1 : n === 8 ? 7 : n + 1
  return [
    ...(family === 'alkane' ? [named(n, 'alkene', 1), named(n, 'alkyne', 1)] : [named(n, family === 'alkene' ? 'alkyne' : 'alkene', place), plainName(n, 'alkane')]),
    named(nextStem, family, Math.min(place, Math.floor(nextStem / 2))),
    ...(n - 1 >= 2 && nextStem !== n - 1 ? [named(n - 1, family, Math.min(place, Math.floor((n - 1) / 2)))] : []),
    ...(family === 'alkane' ? [] : [`${n - at}-${plainName(n, family)}`, `${at + 1}-${plainName(n, family)}`]),
  ]
}

function namePart(id: string, i: 1 | 2, c: Chain): CustomPart {
  const data: NameData = { n: c.n, family: c.family, at: c.at, wrongNote: 'Take it in two steps. First count the carbons for the stem. Then look for a double or triple bond for the ending.' }
  const traps: PartTrap[] = []
  for (const answer of slipNames(c)) {
    const grade = gradeName(data, answer)
    if (grade.verdict === 'mistake' && !traps.some((t) => t.answer === answer)) traps.push({ id: grade.mistake, answer, witness: grade.witness })
  }
  return {
    id,
    label: `Name of chain ${i}`,
    ask: `What is the name of chain ${i}?`,
    kind: 'custom',
    checker: CHECKER,
    data,
    answer: nameOf(c),
    input: 'text',
    hint: 'Type one word, with a number and a hyphen if the name needs them, like 3-nonene. Leave out cis and trans.',
    nudge: 'A name is built in this order: a number, if the chain needs one; a stem for how many carbons; an ending for the kind of bond.',
    ruleCard: 'hc-number',
    reveal: worked(c, i),
    wrongNote: data.wrongNote,
    traps,
  }
}

const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'] as const

function worked(c: Chain, i: 1 | 2): string[] {
  const bond = BOND_WORD[BOND_ORDER[c.family]]
  const first = `Chain ${i} has ${COUNT[c.n]} carbons, so the stem is ${STEMS[c.n]}-. ${c.family === 'alkane' ? 'All its bonds are single' : `One bond is ${bond}`}, so the ending is -${ENDINGS[c.family]}.`
  if (c.family === 'alkane') return [first, `A chain with single bonds only needs no number: ${nameOf(c)}.`]
  if (!needsNumber(c)) return [first, `In a chain this short the ${bond} bond can only start at the first carbon, so no number is needed: ${nameOf(c)}.`]
  if (inTheMiddle(c)) return [first, `The ${bond} bond is in the middle. It starts at carbon ${c.at} from either end: ${nameOf(c)}.`]
  const near = c.fromRight ? 'right' : 'left'
  return [first, `Counted from the ${near}, the ${bond} bond starts at carbon ${c.at}. From the ${c.fromRight ? 'left' : 'right'} it would be ${c.n - c.at}, and the smaller number wins: ${nameOf(c)}.`]
}

const FAMILIES = [
  { id: 'alkane', text: 'Alkane' },
  { id: 'alkene', text: 'Alkene' },
  { id: 'alkyne', text: 'Alkyne' },
] as const

const FAMILY_SAYS: Record<Family, string> = {
  alkane: 'In the family you chose every bond between the carbons is single. Go along the chain once more, bond by bond.',
  alkene: 'The family you chose has a double bond in the chain. Go along the chain once more, bond by bond.',
  alkyne: 'The family you chose has a triple bond in the chain. Go along the chain once more, bond by bond.',
}

function familyPart(c: Chain): Part {
  return makePart(
    {
      id: 'a',
      label: 'Family of chain 1',
      ask: 'Which family does chain 1 belong to?',
      kind: 'choice',
      answer: c.family,
      choices: [...FAMILIES],
      layout: 'row',
      nudge: 'Go along the chain from bond to bond. How many strokes does each bond have?',
      ruleCard: 'hc-stem',
      reveal: [c.family === 'alkane' ? 'Every bond in chain 1 is single, so the chain is an alkane.' : `One bond in chain 1 is a ${BOND_WORD[BOND_ORDER[c.family]]} bond, so the chain is an ${c.family}.`],
      wrongNote: 'Count the strokes between the carbons, from one end of the chain to the other.',
    },
    FAMILIES.map(({ id }) => ({ id: 'hc_ending_wrong', answer: id, witness: FAMILY_SAYS[id] })),
  )
}

const LEADS = [
  'Two straight-chain hydrocarbons are drawn here with every bond between their carbons.',
  'The drawing shows two hydrocarbons. Each is one straight chain, with every bond between the carbons drawn in.',
  'Here are two straight chains of carbon and hydrogen. The strokes are the bonds between the carbons.',
] as const

export function nameDraft(first: Chain, second: Chain, lead: string = LEADS[0]): PartsDraft {
  const chains: [Chain, Chain] = [first, second]
  const b = namePart('b', 1, first)
  const c = namePart('c', 2, second)
  return {
    title: 'Naming two chains',
    prompt: lead,
    figures: [chainsFigure(chains)],
    parts: [
      familyPart(first),
      needsNumber(first) ? { ...b, figureAfter: chainsFigure(chains, [true, false]) } : b,
      needsNumber(second) ? { ...c, figureAfter: chainsFigure(chains, [true, true]) } : c,
    ],
    cards: ['hc-stem'],
    params: { chain1: nameOf(first), chain2: nameOf(second), right1: first.fromRight === true, right2: second.fromRight === true },
  }
}

/** Every place of the bond in chains of two to eight carbons. */
const PLACES = [2, 3, 4, 5, 6, 7, 8].flatMap((n) => Array.from({ length: Math.floor(n / 2) }, (_, i) => ({ n, at: i + 1 })))

function chain(rng: Rng, family: Family, taken?: number): Chain {
  if (family === 'alkane') return { family, at: 0, n: rng.pick([2, 3, 4, 5, 6, 7, 8].filter((n) => n !== taken)) }
  const place = rng.pick(PLACES.filter((p) => p.n !== taken))
  const c: Chain = { family, ...place }
  return !inTheMiddle(c) && rng.chance(0.5) ? { ...c, fromRight: true } : c
}

function draw(rng: Rng, seed: number): PartsDraft {
  // Each chain by itself: 30 % alkanes, 40 % alkenes, 30 % alkynes.
  const plan = planOf(seed, { 'alkane alkene': 17, 'alkane alkyne': 13, 'alkene alkane': 20, 'alkene alkyne': 20, 'alkyne alkane': 13, 'alkyne alkene': 17 })
  const [one, two] = plan.split(' ') as [Family, Family]
  const first = chain(rng, one)
  return nameDraft(first, chain(rng, two, first.n), rng.pick(LEADS))
}

export const NAME: PartsTemplate = {
  id: 'hc.name',
  title: 'Structure to name',
  description: 'Name straight chains with single, double and triple bonds.',
  draw,
}
