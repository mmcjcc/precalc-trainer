/** ox.number: the oxidation number of one element in each of three species. */
import { joinAnd } from '@/engine/nomenclature/text'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { elementBySymbol } from '@/engine/chem/elements'
import { atomsIn, chargeOf, show } from './halves'
import { knownNumbers, numberText, oxidationNumber, typedNumber } from './oxidation'

type Kind = 'free' | 'ion' | 'compound' | 'poly' | 'exception'
type Species = readonly [formula: string, element: string]

export const POOL: Record<Kind, readonly Species[]> = {
  free: [['O2', 'O'], ['S8', 'S'], ['Fe', 'Fe'], ['P4', 'P'], ['Cl2', 'Cl'], ['Cu', 'Cu'], ['Na', 'Na']],
  ion: [['Fe^3+', 'Fe'], ['Fe^2+', 'Fe'], ['Cu^2+', 'Cu'], ['Al^3+', 'Al'], ['Mg^2+', 'Mg'], ['S^2-', 'S'], ['Cl^-', 'Cl'], ['Pb^4+', 'Pb']],
  compound: [
    ['H2SO4', 'S'], ['HNO3', 'N'], ['KMnO4', 'Mn'], ['K2Cr2O7', 'Cr'], ['NaClO3', 'Cl'], ['CaCO3', 'C'], ['SO2', 'S'], ['SO3', 'S'], ['N2O5', 'N'], ['NO2', 'N'], ['NH3', 'N'], ['CH4', 'C'],
    ['CO2', 'C'], ['Ca3(PO4)2', 'P'], ['MnO2', 'Mn'], ['PbO2', 'Pb'], ['H2S', 'S'], ['Al2O3', 'Al'],
  ],
  poly: [
    ['NO3^-', 'N'], ['NO2^-', 'N'], ['SO4^2-', 'S'], ['SO3^2-', 'S'], ['PO4^3-', 'P'], ['CO3^2-', 'C'], ['NH4^+', 'N'], ['ClO^-', 'Cl'], ['ClO2^-', 'Cl'], ['ClO3^-', 'Cl'], ['ClO4^-', 'Cl'],
    ['MnO4^-', 'Mn'], ['CrO4^2-', 'Cr'], ['Cr2O7^2-', 'Cr'], ['C2O4^2-', 'C'],
  ],
  exception: [['H2O2', 'O'], ['NaH', 'H']],
}

/** A metal on its own is printed with its state, Fe(s): "Fe in Fe" reads like a slip of the pen. */
const shownAs = (formula: string): string => (elementBySymbol(formula) ? `${show(formula)}(s)` : show(formula))

const kindOf = (formula: string): Kind => (Object.keys(POOL) as Kind[]).find((k) => POOL[k].some(([f]) => f === formula)) ?? (chargeOf(formula) === 0 ? 'compound' : 'poly')

const NUDGE: Record<Kind, string> = {
  free: 'Is this element combined with any other element here? If not, has it lost or gained anything?',
  ion: 'There is only one atom here. What does the charge written on it tell you?',
  compound: 'Which of the other atoms always have the same number? Start with those, and then use what all the numbers have to add up to.',
  poly: 'Start with the atom whose number you know. What do all the numbers have to add up to when the particle has a charge?',
  exception: 'This is one of the two exceptions. Start with the other atom in the formula, because its number is certain, and let the total do the rest.',
}

/** "$2(+1) + S + 4(-2) = 0$": every atom of the formula, the unknown one as a letter. */
function sumLine(formula: string, element: string): string {
  const known = [...knownNumbers(formula)].filter(([s]) => s !== element)
  const own = atomsIn(formula, element)
  const terms = known.map(([s, n]) => (atomsIn(formula, s) === 1 ? `(${typedNumber(n)})` : `${atomsIn(formula, s)}(${typedNumber(n)})`))
  return [`${own === 1 ? '' : own}\\mathrm{${element}}`, ...terms].join(' + ')
}

function worked(formula: string, element: string, kind: Kind): string[] {
  const value = oxidationNumber(formula, element)
  if (kind === 'free') return [`${shownAs(formula)} is a free element. No other element is pulling on its electrons, so nothing is lost or gained, and the number is 0.`]
  const charge = chargeOf(formula)
  if (kind === 'ion') return [`${show(formula)} is a single atom with a charge, and its oxidation number is that charge: ${numberText(value)}.`]
  const known = [...knownNumbers(formula)].filter(([s]) => s !== element)
  const own = atomsIn(formula, element)
  const facts = joinAnd(known.map(([s, n]) => `${atomsIn(formula, s) === 1 ? '' : 'each '}${s} is ${numberText(n)}`))
  const total = own === 1 ? '' : `the ${own} ${element} atoms share ${numberText(value * own)}, and `
  return [
    `${facts.charAt(0).toUpperCase()}${facts.slice(1)}. ${charge === 0 ? 'In a compound the numbers add up to zero' : 'In an ion the numbers add up to its charge'}:`,
    `$${sumLine(formula, element)} = ${typedNumber(charge)}$, so ${total}${own === 1 ? element : `each ${element}`} is ${numberText(value)}.`,
  ]
}

function numberPart(id: string, formula: string, element: string): Part {
  const kind = kindOf(formula)
  const value = oxidationNumber(formula, element)
  const count = atomsIn(formula, element)
  const charge = chargeOf(formula)
  // What the unknown would be if the numbers of an ion added up to zero.
  const uncharged = value - charge / count
  const usual = elementBySymbol(element)?.commonCharges ?? []
  const shown = shownAs(formula)
  return makePart(
    {
      id,
      label: `${element} in ${shown}`,
      ask: `What is the oxidation number of ${element} in ${shown}?`,
      kind: 'exact',
      answer: typedNumber(value),
      hint: 'Type it with its sign, like +43 or −43.',
      nudge: NUDGE[kind],
      ruleCard: 'ox-numbers',
      reveal: worked(formula, element, kind),
      wrongNote:
        kind === 'free' ? 'Look at what else is in the formula. Has this atom given electrons to another element, or taken any from one?' : kind === 'ion' ? 'For a single atom, read the charge that is written on it, sign first.' : 'Write down the numbers you are sure of, one for every atom, and check what the whole formula has to add up to.',
    },
    [
      ...(kind === 'free' ? usual : []).map((n) => ({ id: 'ox_element_not_zero' as const, answer: typedNumber(n), witness: `You gave ${element} ${usual.length > 1 ? 'a' : 'the'} charge it has as an ion. In ${shown} it is not combined with another element.` })),
      kind === 'exception' && { id: 'ox_peroxide_oxygen', answer: typedNumber(element === 'O' ? -2 : 1), witness: `You gave ${element} the number it has in most compounds. ${shown} is one of the exceptions.` },
      kind !== 'free' && charge !== 0 && Number.isInteger(uncharged) && { id: 'ox_ion_charge_ignored', answer: typedNumber(uncharged || 0), witness: `You made the numbers in ${shown} add up to zero. It is an ion, so they have to add up to its charge.` },
      count > 1 && { id: 'ox_total_for_group', answer: typedNumber(value * count), witness: `That is what all the ${element} atoms in ${shown} have together. The oxidation number belongs to one atom.` },
      { id: 'ox_sign_flipped', answer: typedNumber(-value), witness: 'You turned the sign around. An atom that has given electrons away is positive, and one that has taken them is negative.' },
    ],
  )
}

export function numberDraft(species: readonly Species[]): PartsDraft {
  return {
    title: 'Assign oxidation numbers',
    prompt: `Find the oxidation number of one element in each of these: ${joinAnd(species.map(([f]) => shownAs(f)))}.`,
    parts: species.map(([formula, element], i) => numberPart('abc'[i]!, formula, element)),
    params: { species: species.map(([f]) => f).join(', ') },
  }
}

const KINDS: Record<Kind, number> = { free: 10, ion: 10, compound: 45, poly: 30, exception: 5 }

function draw(rng: Rng, seed: number): PartsDraft | null {
  // Each of the three has its own plan, so that the rare kinds keep their share when numbers are drawn again.
  const plan = [1, 2, 3].map((i) => planOf(mixSeed(seed, i), KINDS))
  // Every free element is at zero and both exceptions are at minus one, so a second one of those becomes a compound.
  const kinds = plan.map((k, i) => ((k === 'free' || k === 'exception') && plan.indexOf(k) < i ? 'compound' : k))
  // The slip "the ion adds up to zero" on a single-atom ion would give away a free element after it.
  if (kinds.includes('free') && kinds.includes('ion')) kinds.sort((a, b) => Number(b === 'free') - Number(a === 'free'))
  const species = kinds.map((k) => rng.pick(POOL[k]))
  // Three different numbers: the worked line of one part must not give the next one away.
  if (new Set(species.map(([f, e]) => oxidationNumber(f, e))).size < 3) return null
  return numberDraft(species)
}

export const NUMBER: PartsTemplate = {
  id: 'ox.number',
  title: 'Assign oxidation numbers',
  description: 'Find the oxidation number of an element in free elements, ions and compounds.',
  draw,
}
