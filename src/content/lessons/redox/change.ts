/** ox.change: who loses electrons and who gains them in a whole equation, and whether a second equation is redox at all. */
import { joinAnd } from '@/engine/nomenclature/text'
import { equationText, ownReaction, reaction, reactantsOf, productsOf, tableReactions, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { atomCounts } from '@/content/chemistry/masses'
import { makePart, planOf } from '@/content/parts/build'
import { plural } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { atomsIn, show } from './halves'
import { numberWords, oxidationNumber } from './oxidation'

const isElement = (s: ChemSpecies) => atomCounts(s.formula).size === 1

/** Single replacements and combinations of two elements from the chapter 11 table, burning methane, and a few of our own. */
export const REDOX_ROWS: readonly ChemReaction[] = [
  ...tableReactions().filter((r) => r.type === 'single' || (r.type === 'combination' && reactantsOf(r).every(isElement))),
  reaction('b.ch4'),
  ownReaction('ox.zn.cucl2', 'Zn(s) + CuCl2(aq)', 'ZnCl2(aq) + Cu(s)'),
  ownReaction('ox.fe2o3.co', 'Fe2O3(s) + CO(g)', 'Fe(s) + CO2(g)'),
  ownReaction('ox.cuo.h2', 'CuO(s) + H2(g)', 'Cu(s) + H2O(g)'),
  ownReaction('ox.mno2.hcl', 'MnO2(s) + HCl(aq)', 'MnCl2(aq) + Cl2(g) + H2O(l)'),
  ownReaction('ox.al.fe2o3', 'Al(s) + Fe2O3(s)', 'Al2O3(s) + Fe(s)'),
]
/** Two compounds that trade partners: no number changes. */
export const SWAP_ROWS: readonly ChemReaction[] = tableReactions().filter((r) => r.type === 'double')

export interface Moved {
  element: string
  /** The number before and after, for an atom that changes. */
  from: number
  to: number
  /** How many atoms change in the equation as written. */
  atoms: number
  /** How many atoms of the element there are, changed or not. */
  all: number
  /** Where the ones that keep their number end up. */
  kept: ChemSpecies[]
  /** The reactant it sits in. */
  source: ChemSpecies
}

/** The elements whose number changes. */
export function movedIn(r: ChemReaction): Moved[] {
  const elements = [...new Set(r.species.flatMap((s) => [...atomCounts(s.formula).keys()]))]
  return elements.flatMap((element) => {
    const holding = (list: ChemSpecies[]) => list.filter((s) => atomsIn(s.formula, element) > 0)
    const before = holding(reactantsOf(r))
    const after = holding(productsOf(r))
    const from = oxidationNumber(before[0]!.formula, element)
    if (before.some((s) => oxidationNumber(s.formula, element) !== from)) throw new Error(`redox: ${element} starts with two numbers in ${r.id}`)
    const changed = after.filter((s) => oxidationNumber(s.formula, element) !== from)
    const numbers = [...new Set(changed.map((s) => oxidationNumber(s.formula, element)))]
    if (numbers.length === 0) return []
    if (numbers.length > 1) throw new Error(`redox: ${element} ends with two new numbers in ${r.id}`)
    const count = (list: ChemSpecies[]) => list.reduce((sum, s) => sum + s.coefficient * atomsIn(s.formula, element), 0)
    return [{ element, from, to: numbers[0]!, atoms: count(changed), all: count(after), kept: after.filter((s) => !changed.includes(s)), source: before[0]! }]
  })
}

export function changeDraft(r: ChemReaction, second: ChemReaction, elements?: readonly string[], agents: readonly string[] = reactantsOf(r).map((s) => s.formula)): PartsDraft {
  const moved = movedIn(r)
  const oxidized = moved.find((m) => m.to > m.from)!
  const reduced = moved.find((m) => m.to < m.from)!
  const each = (m: Moved) => Math.abs(m.to - m.from)
  const electrons = each(oxidized) * oxidized.atoms
  const shownElements = elements ?? [...new Set(r.species.flatMap((s) => [...atomCounts(s.formula).keys()]))]
  const isRedox = movedIn(second).length > 0
  const path = (m: Moved) => `${m.element} goes from ${numberWords(m.from)} to ${numberWords(m.to)}.`
  const count = (m: Moved, verb: string) => `${plural(m.atoms, `${m.element} atom`)} ${m.atoms === 1 ? `${verb}s` : `each ${verb}`} ${plural(each(m), 'electron')}: $${m.atoms} \\times ${each(m)} = ${electrons}$.`
  const perAtom = (m: Moved, verb: string) => ({ id: 'ox_electrons_per_atom' as const, answer: `${each(m)}`, witness: `That is what one ${m.element} atom ${verb}. The question is about every atom that changes in the equation.` })
  // In MnO₂ + 4HCl only half of the Cl changes, and in a metal with water only half of the H.
  const partly = moved.filter((m) => m.atoms < m.all)
  const keeps = (m: Moved, verb: string) => (m.atoms === m.all ? [] : [`The equation has ${m.all} ${m.element} atoms, but ${m.all - m.atoms} of them stay at ${numberWords(m.from)} in ${joinAnd(m.kept.map((s) => show(s.formula)))}, so they ${verb} nothing and do not count.`])
  const everyAtom = (m: Moved) => ({ id: 'ox_unchanged_atoms_counted' as const, answer: `${each(m) * m.all}`, witness: `You counted every ${m.element} atom in the equation. Some of them have the same oxidation number on both sides.` })
  const secondText = equationText(second)
  return {
    title: 'Who loses, who gains',
    prompt: 'This equation is balanced, and electrons move from one element to another.',
    display: [equationText(r)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Element oxidized',
          ask: 'Which element is oxidized?',
          kind: 'choice',
          answer: oxidized.element,
          choices: shownElements.map((e) => ({ id: e, text: e })),
          layout: 'grid',
          nudge: 'Write the oxidation number of every element on both sides. Which way does a number move when an atom loses electrons?',
          ruleCard: 'ox-words',
          reveal: [`${path(oxidized)} The number goes up, so ${oxidized.element} loses electrons.`],
          wrongNote: 'Compare the oxidation number of that element on the two sides of the arrow. It has to change, and in the right direction.',
        },
        [{ id: 'ox_oxidized_reduced_swapped', answer: reduced.element, witness: 'You mixed up two words. Look at which way this number moves, and whether electrons were lost or gained.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Element reduced',
          ask: 'Which element is reduced?',
          kind: 'choice',
          answer: reduced.element,
          choices: shownElements.map((e) => ({ id: e, text: e })),
          layout: 'grid',
          nudge: 'The electrons that one element loses have to go somewhere. Which element takes them?',
          ruleCard: 'ox-words',
          reveal: [`${path(reduced)} The number goes down, so ${reduced.element} gains electrons.`],
          wrongNote: 'Compare the oxidation number of that element on the two sides of the arrow. It has to change, and in the right direction.',
        },
        [{ id: 'ox_oxidized_reduced_swapped', answer: oxidized.element, witness: `The number of ${oxidized.element} does change, but it goes up: ${oxidized.element} loses electrons.` }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Oxidizing agent',
          ask: 'Which reactant is the oxidizing agent?',
          kind: 'choice',
          answer: reduced.source.formula,
          choices: agents.map((f) => ({ id: f, text: show(f) })),
          layout: 'row',
          printed: 'Both reactants stand in the equation, and she has to choose between them.',
          nudge: 'An agent does something to the other substance. Which reactant takes electrons away from the other one?',
          ruleCard: 'ox-agents',
          reveal: [`${show(reduced.source.formula)} holds the ${reduced.element} that takes the electrons, so it oxidizes the ${oxidized.element}.`],
          wrongNote: 'Look for the reactant that takes the electrons.',
        },
        [{ id: 'ox_agent_swapped', answer: oxidized.source.formula, witness: `${show(oxidized.source.formula)} is the substance that gives electrons away. It is oxidized, so it is the reducing agent.` }],
      ),
      makePart(
        {
          id: 'd',
          label: 'Electrons transferred',
          ask: 'How many electrons move in the equation as it is written?',
          kind: 'exact',
          answer: `${electrons}`,
          hint: 'Type a whole number, like 43.',
          nudge: 'First find how many electrons one atom loses. Then count how many atoms of that element really change, with coefficients and subscripts; some may keep the number they had.',
          ruleCard: 'ox-count',
          reveal: [...keeps(oxidized, 'lose'), count(oxidized, 'lose'), ...keeps(reduced, 'gain'), `Check with the other side: ${count(reduced, 'gain')}`],
          wrongNote: 'Take the change of one atom and multiply it by the number of atoms that change. The electrons lost and the electrons gained have to come out the same.',
        },
        [perAtom(oxidized, 'loses'), perAtom(reduced, 'gains'), ...partly.map(everyAtom)],
      ),
      makePart(
        {
          id: 'e',
          label: 'Is it redox?',
          ask: `Now look at a different equation: ${secondText}. Is this one a redox reaction?`,
          kind: 'choice',
          answer: isRedox ? 'yes' : 'no',
          choices: [
            { id: 'yes', text: 'Yes' },
            { id: 'no', text: 'No' },
          ],
          layout: 'row',
          nudge: 'New substances form in every reaction. What has to change for a reaction to be redox?',
          ruleCard: 'ox-words',
          reveal: [
            isRedox
              ? `Yes. ${movedIn(second).map(path).join(' ')}`
              : 'No. The two compounds only trade partners, and every element has the same oxidation number on both sides.',
          ],
          wrongNote: 'Work out the oxidation numbers on both sides and compare them, one element at a time.',
        },
        [!isRedox && { id: 'ox_double_is_redox', answer: 'yes', witness: 'You called this redox. New substances do form, but follow the electrons: does any oxidation number change?' }],
      ),
    ],
    cards: ['ox-numbers'],
    params: { reaction: r.id, second: second.id, variant: isRedox ? 'then a redox reaction' : 'then a swap' },
  }
}

function draw(rng: Rng, seed: number): PartsDraft {
  const other = planOf(seed, { swap: 50, redox: 50 })
  const r = rng.pick(REDOX_ROWS)
  const second = rng.pick(other === 'swap' ? SWAP_ROWS : REDOX_ROWS.filter((x) => x !== r))
  const elements = rng.shuffle([...new Set(r.species.flatMap((s) => [...atomCounts(s.formula).keys()]))])
  // Not in the order of the equation: the free element usually stands first there, and it is seldom the oxidizing agent.
  return changeDraft(r, second, elements, rng.shuffle(reactantsOf(r).map((s) => s.formula)))
}

export const CHANGE: PartsTemplate = {
  id: 'ox.change',
  title: 'Who loses, who gains',
  description: 'Find what is oxidized, what is reduced, the oxidizing agent and the number of electrons that move.',
  draw,
}
