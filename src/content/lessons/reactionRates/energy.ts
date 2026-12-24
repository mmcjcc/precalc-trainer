/** kr.energy: activation energies and ΔH read off an energy diagram, and what a catalyst does to them. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { diagramOf } from './hill'

export interface Hill {
  /** Heights in kJ: the reactants, the top and the products. */
  reactants: number
  peak: number
  products: number
}

const figureOf = (h: Hill): PartsFigure => ({
  kind: 'drawing',
  spec: {
    drawing: diagramOf(h),
    ariaLabel: `An energy diagram. Potential energy in kilojoules goes up the side, reaction progress goes along the bottom. The curve starts level at ${h.reactants}, where the reactants are, climbs to a top at ${h.peak}, and comes down to ${h.products}, where the products are. A dashed line leads from each of the three heights to the axis.`,
  },
})

export function energyDraft(hill: Hill, drop: number): PartsDraft {
  const { reactants: R, peak: P, products: Q } = hill
  const top = 'You gave the height of the top itself. A barrier is a climb, so it also matters where the climb begins.'
  const hint = 'Type a whole number of kilojoules, like 43.'
  return {
    title: 'Reading an energy diagram',
    prompt: `The diagram shows the energy of a reaction on its way from reactants to products. All heights are in kilojoules. A catalyst would lower the top of the hill by $${drop}$ kJ.`,
    figures: [figureOf(hill)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Activation energy, forward',
          ask: 'Without the catalyst, what is the activation energy of the forward reaction?',
          kind: 'exact',
          answer: String(P - R),
          unit: 'kJ',
          hint,
          nudge: 'Stand where the reactants are. How far do you have to climb to get over the hill?',
          ruleCard: 'kr-hill',
          reveal: [`$${P} - ${R} = ${P - R}$`],
          wrongNote: 'Two heights matter here: the one where the forward reaction starts, and the top.',
        },
        [{ id: 'kr_peak_as_barrier', answer: String(P), given: true, witness: top }],
      ),
      makePart(
        {
          id: 'b',
          label: 'ΔH of the forward reaction',
          ask: 'What is ΔH of the forward reaction? Give it with its sign.',
          kind: 'exact',
          answer: String(Q - R),
          unit: 'kJ',
          hint: 'Type a whole number, with a minus sign if it needs one, like −43.',
          nudge: 'Forget the hill for a moment. Compare only the two ends, and ask whether the reaction finishes higher or lower than it started.',
          ruleCard: 'kr-hill',
          reveal: [`$${Q} - ${R} = ${Q - R}$`, `The products are ${Q < R ? 'lower than the reactants: energy is given off' : 'higher than the reactants: energy is taken in'}.`],
          wrongNote: 'ΔH uses the heights of the reactants and the products. The top of the hill plays no part in it.',
        },
        [{ id: 'kr_dh_backwards', answer: String(R - Q), witness: 'You took the reactants minus the products. ΔH is the other way round: where the reaction ends, minus where it starts.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Activation energy, reverse',
          ask: 'Without the catalyst, what is the activation energy of the reverse reaction?',
          kind: 'exact',
          answer: String(P - Q),
          unit: 'kJ',
          hint,
          nudge: 'The reverse reaction walks over the same hill from the other side. Where does it start?',
          ruleCard: 'kr-hill',
          reveal: [`$${P} - ${Q} = ${P - Q}$`],
          wrongNote: 'The top is the same in both directions. The starting height is not.',
        },
        [
          { id: 'kr_barriers_swapped', answer: String(P - R), witness: 'That is the climb for the forward reaction. The reverse reaction starts where the products are.' },
          { id: 'kr_peak_as_barrier', answer: String(P), given: true, witness: top },
        ],
      ),
      makePart(
        {
          id: 'd',
          label: 'Forward activation energy with the catalyst',
          ask: 'With the catalyst, what is the activation energy of the forward reaction?',
          kind: 'exact',
          answer: String(P - drop - R),
          unit: 'kJ',
          hint,
          nudge: 'The catalyst lowers the top and leaves both ends where they are. How long is the climb now?',
          ruleCard: 'kr-catalyst',
          reveal: [`The new top is at $${P} - ${drop} = ${P - drop}$.`, `$${P - drop} - ${R} = ${P - drop - R}$`],
          wrongNote: 'Find the height of the new top first. Then measure the climb from the reactants.',
        },
        [
          { id: 'kr_drop_as_barrier', answer: String(drop), given: true, witness: 'That is how far the top came down. The activation energy is the climb that is still left.' },
          { id: 'kr_peak_as_barrier', answer: String(P - drop), witness: 'You gave the height of the new top itself. The climb begins where the reactants are, not at zero.' },
        ],
      ),
    ],
    params: { R, P, Q, drop, variant: Q < R ? 'exothermic' : 'endothermic' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** 10 to 120 in fives, two heights at least 20 apart, the higher one first. */
const ENDS: readonly XY[] = Array.from({ length: 23 }, (_, i) => 10 + 5 * i).flatMap((high, _i, all) => all.filter((low) => high - low >= 20).map((low): XY => [high, low]))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [high, low] = rng.pick(ENDS)
  const down = planOf(seed, { exothermic: 50, endothermic: 50 }) === 'exothermic'
  const peak = 5 * rng.int((high + 25) / 5, 44)
  const drop = 5 * rng.int(3, 12)
  if (peak - drop < high + 10) return null
  // An answer, or a slip, that the picture or the prompt prints would be turned away later anyway.
  const start = down ? high : low
  const printed = [high, low, peak, drop]
  if ([peak - high, peak - low, peak - drop - start, high - low, peak - drop].some((x) => printed.includes(x))) return null
  const draft = energyDraft({ reactants: down ? high : low, peak, products: down ? low : high }, drop)
  // Every part keeps its slips: a problem where two of them meet is drawn again.
  return draft.parts.every((p) => p.traps.length === (p.id === 'a' || p.id === 'b' ? 1 : 2)) ? draft : null
}

export const ENERGY: PartsTemplate = {
  id: 'kr.energy',
  title: 'Reading an energy diagram',
  description: 'Read activation energies and ΔH off an energy diagram, in both directions, and see what a catalyst changes.',
  draw,
}
