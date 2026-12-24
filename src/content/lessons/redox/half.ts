/** ox.half: two unbalanced changes in acid. Which is which, and then one of them balanced step by step. */
import { elementBySymbol } from '@/engine/chem/elements'
import { capitalized } from '@/engine/nomenclature/text'
import { makePart, planOf } from '@/content/parts/build'
import { plural } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { atomsIn, chargeOf, halfOf, halfText, OXIDATIONS, REDUCTIONS, show, type Change, type Half } from './halves'
import { numberText, oxidationNumber } from './oxidation'

export interface HalfAsked {
  /** In the order shown. */
  changes: readonly [Change, Change]
  /** Which of the two is asked for in part a. */
  find: 'reduction' | 'oxidation'
  /** Which one the other parts balance: 0 or 1. */
  balance: 0 | 1
}

export const arrow = (c: Change): string => `${show(c.from)} → ${show(c.to)}`

const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

/** "iron goes from +2 to +3": by name, because "I goes from −1 to 0" is hard to read. */
const path = (c: Change): string => `${elementBySymbol(c.element)!.name} goes from ${numberText(oxidationNumber(c.from, c.element))} to ${numberText(oxidationNumber(c.to, c.element))}`

/** How part c comes out: oxygen, hydrogen, charge. It says how many electrons, not on which side. */
function steps(h: Half): string[] {
  const water = Math.abs(h.water)
  const acid = Math.abs(h.acid)
  const charge = [h.left * chargeOf(h.from) + Math.max(h.acid, 0), h.right * chargeOf(h.to) + Math.max(-h.acid, 0)] as const
  const holds = (element: string) => atomsIn(h.from, element) + atomsIn(h.to, element) > 0
  const atoms =
    water > 0
      ? `One side is ${water} O short, so it gets ${water} H₂O. That brings in ${2 * water} H, so the other side gets ${acid} H⁺.`
      : acid > 0
        ? `${holds('O') ? 'The O is already balanced' : 'There is no O here'}, so no H₂O is needed. One side is ${acid} H short, so it gets ${acid} H⁺.`
        : `${holds('O') ? 'The O is already balanced and there is no H' : 'There is no O and no H here'}, so no H₂O and no H⁺ are needed.`
  const n = Math.abs(h.electrons)
  return [atoms, `The charges are now ${signed(charge[0])} and ${signed(charge[1])}, so it takes ${n} e⁻ to make them equal.`]
}

export function halfDraft({ changes, find, balance }: HalfAsked): PartsDraft {
  const h = halfOf(changes[balance])
  const goesDown = (c: Change) => oxidationNumber(c.to, c.element) < oxidationNumber(c.from, c.element)
  const wanted = changes.findIndex((c) => goesDown(c) === (find === 'reduction'))
  const [count, countAfter] = [atomsIn(h.from, h.element), atomsIn(h.to, h.element)]
  const [water, acid, electrons] = [Math.abs(h.water), Math.abs(h.acid), Math.abs(h.electrons)]
  // From the charges as they are printed, and from the charges once the main element is balanced.
  const chargesOnly = [chargeOf(h.to) - chargeOf(h.from), h.right * chargeOf(h.to) - h.left * chargeOf(h.from)].map(Math.abs)
  const perAtom = electrons / (h.left * count)
  const side = h.electrons > 0 ? 'left' : 'right'
  const [from, to] = [show(h.from), show(h.to)]
  return {
    title: 'Complete a half-reaction',
    prompt: 'These two changes happen in acid. Neither one is balanced yet.',
    display: changes.map((c, i) => `Change ${i + 1}: ${arrow(c)}`),
    parts: [
      makePart(
        {
          id: 'a',
          label: find === 'reduction' ? 'The reduction' : 'The oxidation',
          ask: `Which change is the ${find}?`,
          kind: 'choice',
          answer: `change${wanted + 1}`,
          choices: [
            { id: 'change1', text: 'Change 1' },
            { id: 'change2', text: 'Change 2' },
          ],
          layout: 'row',
          printed: 'Both changes are listed, and she has to choose between them.',
          nudge: 'Find the oxidation number of the main element before and after the arrow. Is it losing electrons or gaining them?',
          ruleCard: 'ox-words',
          reveal: [`In change 1, ${path(changes[0])}. In change 2, ${path(changes[1])}.`, `The number goes ${find === 'reduction' ? 'down in a reduction' : 'up in an oxidation'}, so it is change ${wanted + 1}.`],
          wrongNote: 'Compare the oxidation numbers before and after the arrow.',
        },
        [{ id: 'ox_oxidized_reduced_swapped', answer: `change${2 - wanted}`, witness: 'You mixed up two words. Look at which way the oxidation number moves in this change, and whether electrons are lost or gained.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Main species',
          ask: `Now balance ${arrow(h)}. Start with the ${h.element} atoms: which coefficients do they need?`,
          kind: 'boxes',
          layout: 'inline',
          multiples: 'lowest',
          answer: `${h.left}; ${h.right}`,
          boxes: [
            { id: 'from', label: from, after: from },
            { id: 'to', label: to, before: '→', after: to },
          ],
          hint: 'Fill in both boxes with the lowest whole numbers. Where only one is needed, type a one.',
          nudge: `How many ${h.element} atoms are in each formula? The subscripts tell you.`,
          ruleCard: 'ox-half',
          reveal: [count === countAfter ? `${from} and ${to} hold the same number of ${h.element} atoms, so one of each is enough: ${h.left} and ${h.right}.` : `${from} holds ${plural(count, `${h.element} atom`)} and ${to} holds ${countAfter}, so the coefficients are ${h.left} and ${h.right}.`],
          wrongNote: `Count only the ${h.element} atoms for now. Oxygen and hydrogen come later.`,
        },
        [{ id: 'rx_element_unbalanced', answer: '1; 1', witness: `You took one of each, but the two formulas do not hold the same number of ${h.element} atoms.` }],
      ),
      makePart(
        {
          id: 'c',
          label: 'What else it needs',
          ask: 'How many H₂O, H⁺ and e⁻ does it take to balance the rest?',
          kind: 'boxes',
          layout: 'row',
          answer: `${water}; ${acid}; ${electrons}`,
          boxes: [
            { id: 'water', label: 'H₂O' },
            { id: 'acid', label: 'H⁺' },
            { id: 'electrons', label: 'e⁻' },
          ],
          hint: 'Fill in every box. Type a zero for anything that is not needed.',
          nudge: 'Go in order. First balance the oxygen with water, then the hydrogen with H⁺, and leave the charge for last.',
          ruleCard: 'ox-half',
          reveal: steps(h),
          wrongNote: 'Count O, then H, then add up the charge on each side.',
        },
        [
          water > 0 && { id: 'ox_hydrogen_equals_water', answer: `${water}; ${water}; *`, witness: 'You took one H⁺ for each H₂O. Count how many H atoms one water molecule holds.' },
          perAtom !== electrons && { id: 'ox_electrons_from_atom_only', answer: `*; *; ${perAtom}`, witness: `Those are the electrons for one ${h.element} atom. The change you are balancing has more than one.` },
          ...chargesOnly.map((n) => n !== electrons && { id: 'ox_charges_compared' as const, answer: `*; *; ${n}`, witness: `You compared only the charges of ${from} and ${to}. The charge of the H⁺ counts too.` }),
        ],
      ),
      makePart(
        {
          id: 'd',
          label: 'Side of the electrons',
          ask: 'Which side of the arrow do the electrons go on?',
          kind: 'choice',
          answer: side,
          choices: [
            { id: 'left', text: `Left, with ${from}` },
            { id: 'right', text: `Right, with ${to}` },
          ],
          layout: 'stack',
          nudge: 'Electrons that are gained go in. Electrons that are lost come out. Which is happening here?',
          ruleCard: 'ox-half',
          reveal: [`${capitalized(path(h))}, so electrons are ${side === 'left' ? 'gained and go in' : 'lost and come out'}.`, halfText(h)],
          wrongNote: 'Add up the charge on both sides again, this time with the electrons.',
        },
        [{ id: 'ox_electrons_wrong_side', answer: side === 'left' ? 'right' : 'left', witness: 'With the electrons there, the charges on the two sides move further apart. Check what the main element does with electrons.' }],
      ),
    ],
    cards: ['ox-numbers'],
    params: { change1: arrow(changes[0]), change2: arrow(changes[1]), variant: h.electrons > 0 ? 'balance the reduction' : 'balance the oxidation' },
  }
}

/** Changes in which something other than 1 and 1, or 0, 0 and 2, comes out are drawn more often. */
const weighted = (list: readonly Change[], weights: Record<string, number>): Change[] => list.flatMap((c) => Array.from({ length: weights[c.from] ?? 1 }, () => c))
const ASKED = {
  reduction: weighted(REDUCTIONS, { 'Cr2O7^2-': 2 }),
  oxidation: weighted(OXIDATIONS, { 'I^-': 3, 'C2O4^2-': 3, SO2: 2, H2S: 2, H2O2: 2 }),
}

function draw(rng: Rng, seed: number): PartsDraft {
  const [type, find] = planOf(seed, { 'reduction reduction': 28, 'reduction oxidation': 27, 'oxidation reduction': 22, 'oxidation oxidation': 23 }).split(' ') as ['reduction' | 'oxidation', 'reduction' | 'oxidation']
  const asked = rng.pick(ASKED[type])
  const other = rng.pick(type === 'reduction' ? OXIDATIONS : REDUCTIONS)
  return rng.chance(0.5) ? halfDraft({ changes: [asked, other], find, balance: 0 }) : halfDraft({ changes: [other, asked], find, balance: 1 })
}

export const HALF: PartsTemplate = {
  id: 'ox.half',
  title: 'Complete a half-reaction',
  description: 'Tell the reduction from the oxidation, then balance one of them with H₂O, H⁺ and electrons.',
  draw,
}
