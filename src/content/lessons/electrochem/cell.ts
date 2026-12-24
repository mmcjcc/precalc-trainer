/** vc.cell: a working cell in a picture. Its anode, the electrons, the strip that grows or shrinks, and the ions in the bridge. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { cellFigure } from './cellFigure'
import { METALS, pairsOf, read, show, tableOf, type Couple } from './couples'

export interface CellAsked {
  /** What part c asks about the strips. */
  mass: 'gains' | 'loses'
  /** Which ions of the bridge part d asks about. */
  ions: 'negative' | 'positive'
}

export function cellDraft(left: Couple, right: Couple, { mass, ions }: CellAsked, rows: readonly Couple[] = [left, right]): PartsDraft {
  const [anode, cathode] = left.e < right.e ? [left, right] : [right, left]
  const strips = [left, right].map((c) => ({ id: c.red, text: `The ${c.name} strip` }))
  const changing = mass === 'gains' ? cathode : anode
  const still = mass === 'gains' ? anode : cathode
  const side = ions === 'negative' ? 'anode' : 'cathode'
  return {
    title: 'Label a working cell',
    prompt: `The cell in the picture is running by itself. On the left, a strip of ${left.name} stands in a solution of ${show(left.ox)}. On the right, a strip of ${right.name} stands in a solution of ${show(right.ox)}.`,
    figures: [cellFigure(left, right), tableOf(rows)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Anode',
          ask: 'Which strip is the anode?',
          kind: 'choice',
          answer: anode.red,
          choices: strips,
          layout: 'stack',
          printed: 'Both metals are named, and she has to choose between them.',
          nudge: 'Compare the two values of E°. Which metal is less eager to hold on to electrons?',
          ruleCard: 'vc-electrodes',
          reveal: [`E° is ${read(anode.e)} V for ${anode.name} and ${read(cathode.e)} V for ${cathode.name}.`, `The lower one, ${anode.name}, gives up electrons. That is oxidation, so it is the anode, and ${cathode.name} is the cathode.`],
          wrongNote: 'Compare the two potentials in the table.',
        },
        [{ id: 'vc_anode_cathode_swapped', answer: cathode.red, witness: 'You picked the metal with the higher reduction potential. Its ions are the ones that pull electrons in.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Electrons in the wire',
          ask: 'Which way do the electrons move through the wire?',
          kind: 'choice',
          answer: anode === left ? 'right' : 'left',
          choices: [
            { id: 'right', text: `From ${left.name} to ${right.name}` },
            { id: 'left', text: `From ${right.name} to ${left.name}` },
          ],
          layout: 'stack',
          nudge: 'Where are electrons set free, and where are they needed?',
          ruleCard: 'vc-flow',
          reveal: [`The atoms of ${anode.name} set electrons free, and the ${show(cathode.ox)} ions take them. So the electrons run from ${anode.name} to ${cathode.name}.`],
          wrongNote: 'Start at the strip that sets electrons free.',
        },
        [{ id: 'vc_electrons_to_anode', answer: anode === left ? 'left' : 'right', witness: 'You sent the electrons to the anode. That is the strip where they are set free.' }],
      ),
      makePart(
        {
          id: 'c',
          label: mass === 'gains' ? 'The strip that gains mass' : 'The strip that loses mass',
          ask: `While the cell runs, one strip gets heavier and the other gets lighter. Which one ${mass} mass?`,
          kind: 'choice',
          answer: changing.red,
          choices: strips,
          layout: 'stack',
          nudge: 'At one strip, atoms turn into ions and leave. At the other, ions turn into atoms. Which is which here?',
          ruleCard: 'vc-electrodes',
          reveal: [
            `At the anode, ${show(anode.red)} atoms become ${show(anode.ox)} ions and leave the strip. At the cathode, ${show(cathode.ox)} ions become ${show(cathode.red)} atoms and settle on the strip.`,
            `So the ${cathode.name} strip gains mass and the ${anode.name} strip loses mass.`,
          ],
          wrongNote: 'Ask at which strip solid metal is being made.',
        },
        [{ id: 'vc_anode_gains', answer: still.red, witness: mass === 'gains' ? 'You said that the anode gets heavier. Think about where its atoms go when they lose electrons.' : 'You said that the cathode gets lighter. Think about what happens to the ions that take electrons there.' }],
      ),
      makePart(
        {
          id: 'd',
          label: 'Ions in the salt bridge',
          ask: `Toward which side do the ${ions} ions in the salt bridge drift?`,
          kind: 'choice',
          answer: side,
          choices: [
            { id: left === anode ? 'anode' : 'cathode', text: `The ${left.name} side` },
            { id: right === anode ? 'anode' : 'cathode', text: `The ${right.name} side` },
          ],
          layout: 'stack',
          nudge: 'One solution keeps getting new positive ions, and the other keeps losing them. The bridge evens this out.',
          ruleCard: 'vc-flow',
          reveal: [
            `The ${anode.name} solution gets more ${show(anode.ox)} all the time, and the ${cathode.name} solution loses ${show(cathode.ox)}.`,
            ions === 'negative' ? `Negative ions drift to where positive charge builds up: the ${anode.name} side, which is the anode side.` : `Positive ions drift to where positive charge goes missing: the ${cathode.name} side, which is the cathode side.`,
          ],
          wrongNote: 'Ask which solution has too much positive charge.',
        },
        [
          {
            id: 'vc_bridge_backwards',
            answer: side === 'anode' ? 'cathode' : 'anode',
            witness: ions === 'negative' ? 'You sent the negative ions to the side where positive ions are being used up. That would leave the charge there even more out of balance.' : 'You sent the positive ions to the side where positive ions are already piling up. That would leave the charge there even more out of balance.',
          },
        ],
      ),
    ],
    params: { left: left.red, right: right.red, mass, variant: `${ions} ions` },
  }
}

const PAIRS = pairsOf(METALS)

function draw(rng: Rng, seed: number): PartsDraft {
  const ions = planOf(seed, { negative: 50, positive: 50 })
  const pair = rng.pick(PAIRS)
  return cellDraft(...pair, { ions, mass: rng.chance(0.5) ? 'gains' : 'loses' }, rng.shuffle(pair))
}

export const CELL: PartsTemplate = {
  id: 'vc.cell',
  title: 'Label a working cell',
  description: 'Find the anode, follow the electrons through the wire and the ions through the salt bridge.',
  draw,
}
