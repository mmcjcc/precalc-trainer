/** vc.react: a metal in a solution of another ion, or a halogen in a solution of a halide. Its E°, and whether it goes. */
import { makePart, planOf, rounded } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { apart, COUPLES, equationOf, HALOGENS, METALS, pairsOf, potentials, read, show, tableOf, type Couple } from './couples'
import { slipOf, VOLTS_HINT } from './potential'

const HALIDE: Record<string, string> = { chlorine: 'chloride', bromine: 'bromide', iodine: 'iodide' }

/**
 * `giver` would hand electrons to `taker`. `rows` is the table as printed: their two rows and two more. Part c offers the
 * left side of the two highest rows, the right side of the lowest, and the right side of one of the two highest (`beside`):
 * always the same one would point at the answer.
 */
export function reactDraft(giver: Couple, taker: Couple, rows: readonly Couple[], order: readonly number[] = [0, 1, 2, 3], beside: 'top' | 'second' = 'top'): PartsDraft {
  const metal = giver.kind === 'metal'
  const e = potentials(giver, taker)
  const goes = e.right > 0
  const byPotential = [...rows].sort((a, b) => b.e - a.e)
  const [top, second] = [byPotential[0]!, byPotential[1]!]
  const low = byPotential[byPotential.length - 1]!
  const partner = beside === 'top' ? top : second
  const offered = [top.ox, second.ox, partner.red, low.red].map((f) => ({ id: f, text: show(f) }))
  const holds = 'You picked a species from the right side of a row. It has its electrons already, so it can only give some away.'
  return {
    title: 'Does it go by itself?',
    prompt: metal
      ? `A strip of ${giver.name} is dipped into a solution of ${show(taker.ox)} ions. Could the ${giver.name} hand its electrons to the ${show(taker.ox)} ions, as in this equation?`
      : `Some ${taker.name}, ${show(taker.ox)}, is added to a solution of ${HALIDE[giver.name]} ions, ${show(giver.red)}. Could the ${show(giver.red)} ions hand their electrons to the ${taker.name}, as in this equation?`,
    display: [equationOf(giver, taker)],
    figures: [tableOf(rows)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'E° of the reaction',
          ask: 'What is E° for the reaction just as the equation is written, in volts?',
          ...rounded(e.right / 100, { places: 2 }),
          exact: true,
          unit: 'V',
          hint: VOLTS_HINT,
          nudge: 'In this equation, which element takes electrons? Its row does the job of the cathode.',
          ruleCard: 'vc-sign',
          reveal: [metal ? `Here the ${taker.name} ions take the electrons, and the ${giver.name} metal gives them up.` : `Here the ${taker.name} takes the electrons, and the ${HALIDE[giver.name]} ions give them up.`, `E° = ${read(taker.e)} − ${read(giver.e, true)} = ${read(e.right)} V`],
          wrongNote: 'Find the two rows that belong to this equation, and use the values just as they are.',
        },
        [
          { id: 'vc_anode_minus_cathode', ...slipOf(e.backwards), witness: 'You subtracted in the wrong order. That is E° for the same reaction running backward.' },
          { id: 'vc_added', ...slipOf(e.added), witness: 'You added the two values from the table.' },
          { id: 'vc_potential_multiplied', ...slipOf(e.multiplied), witness: 'You multiplied the potentials by the coefficients in the equation before you subtracted.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'By itself?',
          ask: 'Does this reaction happen by itself?',
          kind: 'choice',
          answer: goes ? 'yes' : 'no',
          choices: [
            { id: 'yes', text: 'Yes' },
            { id: 'no', text: 'No' },
          ],
          layout: 'row',
          nudge: 'Look at the sign of the E° you just found.',
          ruleCard: 'vc-sign',
          reveal: [`E° is ${goes ? 'positive, so the electrons move on their own' : 'negative, so the electrons do not move on their own'}. ${metal ? (goes ? `The ${giver.name} slowly dissolves, and ${taker.name} settles on it.` : `The ${giver.name} strip just stays as it is.`) : goes ? `The ${HALIDE[giver.name]} ions turn into ${giver.name}.` : `The ${HALIDE[giver.name]} ions stay as they are.`}`],
          wrongNote: 'The sign of E° decides this.',
        },
        [{ id: 'vc_sign_backwards', answer: goes ? 'no' : 'yes', witness: `Your E° is ${goes ? 'positive' : 'negative'}, and you took that as a sign that the reaction ${goes ? 'does not happen by itself' : 'happens by itself'}.` }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Strongest oxidizing agent',
          ask: 'Now use the whole table. Which of these is the strongest oxidizing agent?',
          kind: 'choice',
          answer: top.ox,
          choices: order.map((i) => offered[i]!),
          layout: 'grid',
          printed: 'All four species stand in the table, and she has to choose between them.',
          nudge: 'An oxidizing agent takes electrons. On which side of a row do you find the species that does that?',
          ruleCard: 'vc-table',
          reveal: [`The species on the left of a row take electrons. The highest E° in the table is ${read(top.e)} V, and ${show(top.ox)} stands on the left of that row.`],
          wrongNote: 'Look at the left side of each row, and compare the values of E°.',
        },
        [
          { id: 'vc_metal_as_oxidizer', answer: low.red, witness: holds },
          { id: 'vc_metal_as_oxidizer', answer: partner.red, witness: holds },
          { id: 'vc_metal_as_oxidizer', answer: second.ox, witness: 'You picked a species that does take electrons, but its row does not have the highest E° in the table.' },
        ],
      ),
    ],
    params: { giver: giver.red, taker: taker.ox, variant: `${metal ? 'metal' : 'halogen'} ${goes ? 'yes' : 'no'}` },
  }
}

const PAIRS = { metal: pairsOf(METALS), halogen: pairsOf(HALOGENS) }
const GOLD = COUPLES.find((c) => c.red === 'Au')!
const SILVER = COUPLES.find((c) => c.red === 'Ag')!
const IODINE = COUPLES.find((c) => c.red === 'I^-')!
/** Metals and hydrogen that nobody knows by heart as strong. */
const MILD = COUPLES.filter((c) => c.kind !== 'halogen' && c !== GOLD)

/**
 * The two rows that the reaction does not need. Gold ions and halogens are known to be strong, so one of them alone in the
 * table would be the answer without a look at E°: a table has none of them, two that have to be compared, or iodine under
 * silver.
 */
function othersFor(rng: Rng, giver: Couple, taker: Couple): Couple[] {
  const table = [giver, taker]
  const add = (from: readonly Couple[]) => {
    const fits = from.filter((c) => table.every((t) => t !== c && apart(t, c)))
    if (fits.length > 0) table.push(rng.pick(fits))
  }
  if (giver.kind === 'halogen') add(COUPLES)
  else if (table.includes(GOLD)) add(HALOGENS)
  else {
    const roll = rng.next()
    if (roll < 0.3) {
      add(HALOGENS)
      add(HALOGENS)
    } else if (roll < 0.55) {
      add([IODINE])
      if (!table.includes(SILVER)) add([SILVER])
    }
  }
  while (table.length < 4) add(MILD)
  return table.slice(2)
}

function draw(rng: Rng, seed: number): PartsDraft {
  const [kind, goes] = planOf(seed, { 'metal yes': 37.5, 'metal no': 37.5, 'halogen yes': 12.5, 'halogen no': 12.5 }).split(' ') as ['metal' | 'halogen', 'yes' | 'no']
  const [giver, taker] = rng.pick(PAIRS[kind].filter(([g, t]) => t.e > g.e === (goes === 'yes')))
  const rows = rng.shuffle([giver, taker, ...othersFor(rng, giver, taker)])
  return reactDraft(giver, taker, rows, rng.shuffle([0, 1, 2, 3]), rng.pick(['top', 'second'] as const))
}

export const REACT: PartsTemplate = {
  id: 'vc.react',
  title: 'Does it go by itself?',
  description: 'Find E° for a reaction as it is written, read its sign, and use the table to compare oxidizing agents.',
  draw,
}
