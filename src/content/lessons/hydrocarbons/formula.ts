/** hc.formula: three names, one of each family; the carbon and hydrogen atoms in each. */
import { makePart } from '@/content/parts/build'
import { plural } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ENDINGS, type Family, hydrogens, needsNumber, plainName, STEMS } from './chains'

export type Named = Readonly<{ n: number; family: Family }>

/** What a hydrogen count says about a chain of n carbons, when it is not the one the ending asks for. */
const SAYS: Record<Family, (h: number) => string> = {
  alkane: (h) => `With ${h} hydrogens there is room for single bonds only.`,
  alkene: (h) => `${h} hydrogens make two for every carbon: that is the count for a chain with one double bond.`,
  alkyne: (h) => `With ${h} hydrogens the chain would have a triple bond.`,
}

const others = (family: Family): Family[] => (['alkane', 'alkene', 'alkyne'] as const).filter((f) => f !== family)

function slipsFor({ n, family }: Named): PartTrap[] {
  const boxes = (c: number, h: number) => `${c}; ${h}`
  const stem = STEMS[n]!
  const smallest = family === 'alkane' ? 1 : 2
  // One carbon alone has no neighbor, so the other families' counts mean nothing there.
  const wrongFamily = n === 1 ? [] : others(family)
  return [
    ...wrongFamily.map((f): PartTrap => ({ id: 'hc_family_formula', answer: boxes(n, hydrogens(n, f)), witness: `${SAYS[f](hydrogens(n, f))} What does the ending -${ENDINGS[family]} say?` })),
    ...[n + 1, n - 1].filter((m) => m >= smallest && m <= 10).map((m): PartTrap => ({
      id: 'hc_stem_off_by_one',
      answer: boxes(m, hydrogens(m, family)),
      witness: `Your two numbers fit each other, but ${stem}- does not stand for ${plural(m, 'carbon')}.`,
    })),
    ...(n > 1 ? [{ id: 'hc_neighbors_forgotten' as const, answer: boxes(n, 4 * n), witness: 'You gave every carbon four hydrogens. Then no bond is left to join it to the next carbon.' }] : []),
  ]
}

const capital = (text: string): string => text[0]!.toUpperCase() + text.slice(1)

function worked({ n, family }: Named): string[] {
  const stem = capital(STEMS[n]!)
  const formula = `$\\mathrm{C${n === 1 ? '' : `_{${n}}`}H_{${hydrogens(n, family)}}}$`
  const full = hydrogens(n, 'alkane')
  if (n === 1) return ['Meth- stands for a single carbon. It has no carbon beside it, so all four of its bonds hold hydrogen.', `The formula is ${formula}.`]
  const chain = `$2 \\cdot ${n} + 2 = ${full}$`
  if (family === 'alkane') return [`${stem}- stands for $${n}$ carbons, and -ane for single bonds only.`, `Two hydrogens for each carbon and one more at each end: ${chain}. The formula is ${formula}.`]
  const [bond, cost] = family === 'alkene' ? ['double', 2] : ['triple', 4]
  return [
    `${stem}- stands for $${n}$ carbons, and -${ENDINGS[family]} for one ${bond} bond.`,
    `With single bonds only there would be ${chain} hydrogens. The ${bond} bond costs ${bond === 'double' ? 'two' : 'four'} of them: $${full} - ${cost} = ${full - Number(cost)}$. The formula is ${formula}.`,
  ]
}

function atomsPart(id: string, m: Named): Part {
  const name = plainName(m.n, m.family)
  return makePart(
    {
      id,
      label: `Atoms in ${name}`,
      ask: `How many atoms of each kind are in one molecule of ${name}?`,
      kind: 'boxes',
      layout: 'row',
      boxes: [
        { id: 'C', label: 'C atoms' },
        { id: 'H', label: 'H atoms' },
      ],
      answer: `${m.n}; ${hydrogens(m.n, m.family)}`,
      hint: 'Type a whole number in each box.',
      nudge: 'The front of the name counts the carbons. Every carbon makes four bonds: how many of them are not needed to join the carbons the way the ending says?',
      ruleCard: 'hc-hydrogen',
      reveal: worked(m),
      wrongNote: 'Take the name apart. The stem counts the carbons, and the ending names the kind of bond. Then count the hydrogens again.',
    },
    slipsFor(m),
  )
}

const LEADS = [
  'Here are the names of three hydrocarbons. Each one is a straight chain.',
  'A label on a bottle gives only a name, but the name tells you every atom. These three are straight-chain hydrocarbons.',
  'Three straight-chain hydrocarbons, and all you have are their names.',
  'Fuels and plastics are made from small molecules like these three straight-chain hydrocarbons.',
] as const

export function formulaDraft(names: readonly [Named, Named, Named], lead: string = LEADS[0]): PartsDraft {
  const list = names.map((m, i) => `${i + 1}. ${plainName(m.n, m.family)}`).join('\n')
  const left = names.filter(needsNumber)
  const full = left.map((m) => plainName(m.n, m.family)).join(' and ')
  const note = left.length === 1 ? `The name ${full} leaves out the number for the place of the bond. It does not change the count.` : `The names ${full} leave out the number for the place of the bond. It does not change the count.`
  return {
    title: 'From the name to the atoms',
    prompt: `${lead}\n${list}`,
    ...(left.length > 0 ? { givens: [note] } : {}),
    parts: names.map((m, i) => atomsPart(String.fromCharCode(97 + i), m)),
    cards: ['hc-stem'],
    params: Object.fromEntries(names.map((m, i) => [`name${i + 1}`, plainName(m.n, m.family)])),
  }
}

function draw(rng: Rng): PartsDraft {
  const taken: number[] = []
  const count = (family: Family): number => {
    const all = family === 'alkane' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7, 8]
    const n = rng.pick(all.filter((k) => !taken.includes(k)))
    taken.push(n)
    return n
  }
  const named = rng.shuffle<Family>(['alkane', 'alkene', 'alkyne']).map((family) => ({ family, n: count(family) }))
  return formulaDraft([named[0]!, named[1]!, named[2]!], rng.pick(LEADS))
}

export const FORMULA: PartsTemplate = {
  id: 'hc.formula',
  title: 'Name to formula',
  description: 'Count the carbon and hydrogen atoms from the stem and the ending of a name.',
  draw,
}
