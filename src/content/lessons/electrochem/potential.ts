/** vc.potential: E° of a cell from two rows of the table, and the electrons in its balanced equation. */
import { capitalized } from '@/engine/nomenclature/text'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { joined, METALS, pairsOf, potentials, read, show, tableOf, type Couple } from './couples'

const TWO_PLACES = { places: 2 }
export const VOLTS_HINT = 'Type it with two decimal places, like 0.43. A value below zero needs its minus sign.'
/** A slip on a potential, given in hundredths of a volt. */
export const slipOf = (hundredths: number) => roundedSlip(hundredths / 100, TWO_PLACES)

export function potentialDraft(first: Couple, second: Couple, rows: readonly Couple[] = [first, second]): PartsDraft {
  const [anode, cathode] = first.e < second.e ? [first, second] : [second, first]
  const e = potentials(anode, cathode)
  const n = joined(anode, cathode)
  const each = (c: Couple) => (c.electrons === 1 ? 'one at a time' : c.electrons === 2 ? 'two at a time' : 'three at a time')
  return {
    title: 'E° of a cell',
    prompt: `A cell runs by itself under standard conditions. One half-cell is a strip of ${first.name} in a solution of ${show(first.ox)}. The other is a strip of ${second.name} in a solution of ${show(second.ox)}.`,
    figures: [tableOf(rows)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Cathode',
          ask: 'Which metal is the cathode?',
          kind: 'choice',
          answer: cathode.red,
          choices: [first, second].map((c) => ({ id: c.red, text: `${capitalized(c.name)}, ${c.red}` })),
          layout: 'row',
          printed: 'Both metals are named, and she has to choose between them.',
          nudge: 'The cathode is where ions take electrons. Which row of the table says that it does this more willingly?',
          ruleCard: 'vc-electrodes',
          reveal: [`E° is ${read(cathode.e)} V for ${cathode.name} and ${read(anode.e)} V for ${anode.name}.`, `The higher one takes the electrons, so ${cathode.name} is the cathode and ${anode.name} is the anode.`],
          wrongNote: 'Compare the two potentials in the table.',
        },
        [{ id: 'vc_anode_cathode_swapped', answer: anode.red, witness: 'You picked the metal with the lower reduction potential. That one gives its electrons away.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'E°cell',
          ask: 'What is E°cell, in volts?',
          ...rounded(e.right / 100, TWO_PLACES),
          exact: true,
          unit: 'V',
          hint: VOLTS_HINT,
          nudge: 'The potential of a cell is how far apart its two rows are. Which one do you start from?',
          ruleCard: 'vc-potential',
          reveal: [`E°cell = E°(cathode) − E°(anode) = ${read(cathode.e)} − ${read(anode.e, true)} = ${read(e.right)} V`],
          wrongNote: 'Take both values from the table just as they are, and watch the minus signs.',
        },
        [
          { id: 'vc_added', ...slipOf(e.added), witness: 'You added the two values from the table.' },
          { id: 'vc_anode_minus_cathode', ...slipOf(e.backwards), witness: 'You started with the anode and subtracted the cathode.' },
          { id: 'vc_potential_multiplied', ...slipOf(e.multiplied), witness: 'You multiplied the potentials by the coefficients of the balanced equation before you subtracted.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Electrons',
          ask: 'Balance the equation of the whole cell with the lowest whole numbers. How many electrons move in it?',
          kind: 'exact',
          answer: String(n.electrons),
          unit: 'electrons',
          hint: 'Type a whole number.',
          nudge: 'As many electrons are lost as are gained. What is the smallest number that suits both half-reactions?',
          ruleCard: 'vc-count',
          reveal:
            anode.electrons === cathode.electrons
              ? [`${show(anode.red)} gives up electrons ${each(anode)}, and ${show(cathode.ox)} takes them ${each(cathode)}. They match as they are, so ${n.electrons} electrons move.`]
              : [`${show(anode.red)} gives up electrons ${each(anode)}, and ${show(cathode.ox)} takes them ${each(cathode)}.`, `The smallest number that suits both is ${n.electrons}: ${n.giver} × ${anode.electrons} lost and ${n.taker} × ${cathode.electrons} gained.`],
          wrongNote: 'Look at the electrons in the two rows of the table.',
        },
        [
          ...[anode, cathode].map((c) => ({ id: 'vc_electrons_one_half' as const, answer: String(c.electrons), witness: 'You took the electrons of one half-reaction as it stands in the table. The other half does not move that many.' })),
          { id: 'vc_electrons_both_counted', answer: String(anode.electrons + cathode.electrons), witness: 'You added the electrons of the two half-reactions. But what one half loses is what the other half gains.' },
          { id: 'vc_electrons_both_counted', answer: String(2 * n.electrons), witness: 'You counted the electrons once as they are lost and again as they are gained.' },
        ],
      ),
    ],
    params: { first: first.red, second: second.red, variant: anode.electrons === cathode.electrons ? 'same charges' : 'different charges' },
  }
}

/** The pairs by the number of electrons, so that no single number is worth guessing. */
const PAIRS = pairsOf(METALS)
const moving = (n: number) => PAIRS.filter(([a, b]) => joined(a, b).electrons === n)
const BY_COUNT = { two: moving(2), three: moving(3), six: moving(6) }

function draw(rng: Rng, seed: number): PartsDraft {
  const pair = rng.pick(BY_COUNT[planOf(seed, { two: 38, three: 18, six: 44 })])
  return potentialDraft(...pair, rng.shuffle(pair))
}

export const POTENTIAL: PartsTemplate = {
  id: 'vc.potential',
  title: 'E° of a cell',
  description: 'Pick the cathode, work out E°cell from a table, and count the electrons that move.',
  draw,
}
