/** eq.shift: one change to a mixture at equilibrium, the way it shifts, and what becomes of K. */
import { equationText, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { makePart, planOf } from '@/content/parts/build'
import { joinList } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { choose, GASES, SOLIDS } from './rows'
import { halves, inLaw, show } from './write'

export type Change =
  | { kind: 'heat' | 'cool' | 'squeeze' | 'expand' | 'catalyst' }
  /** A gas of the equation, or a pure solid of it. */
  | { kind: 'add' | 'remove'; formula: string }

type Shift = 'products' | 'reactants' | 'none'
const back = (s: Shift): Shift => (s === 'products' ? 'reactants' : s === 'reactants' ? 'products' : 'none')

/** What was done, in words that never use the words of a choice. */
const SAID: Readonly<Record<Change['kind'], readonly ((x: string) => string)[]>> = {
  heat: [() => 'The container is heated.', () => 'The temperature is raised.', () => 'The mixture is warmed up and then kept at its new temperature.'],
  cool: [() => 'The container is cooled.', () => 'The temperature is lowered.', () => 'The mixture is cooled down and then kept at its new temperature.'],
  squeeze: [() => 'A piston is pushed in until the volume of the container is cut in half.', () => 'The volume of the container is cut to a third.', () => 'The gases are squeezed into half of their volume.'],
  expand: [() => 'A piston is pulled out until the volume of the container has doubled.', () => 'The gases are given three times as much room.', () => 'The volume of the container is doubled.'],
  catalyst: [() => 'A catalyst is put in.', () => 'A pinch of a catalyst is added.', () => 'A catalyst for this reaction is brought into the container.'],
  add: [(x) => `Some more ${x} is added, and nothing else is touched.`, (x) => `Extra ${x} is let into the container.`, (x) => `More ${x} is put into the container.`],
  remove: [(x) => `Some of the ${x} is taken out, and nothing else is touched.`, (x) => `Part of the ${x} is drawn off.`, (x) => `Some ${x} is removed from the container.`],
}

/** A solid is not "let in". The words name no solid, because noticing that is her part. */
const ADD_SOLID: readonly ((x: string) => string)[] = [SAID.add[0]!, (x) => `Extra ${x} is put into the container.`, SAID.add[2]!]

/** Why K goes with the shift. With no gas on one side, K has no bottom, or a bare one on top. */
function whyK(r: ChemReaction, shift: Shift, k: string): string {
  const shape = halves(r.species)
  const toProducts = shift === 'products'
  if (shape === 'both') return `The shift toward the ${shift} makes the ${toProducts ? 'top' : 'bottom'} of the fraction larger and the ${toProducts ? 'bottom' : 'top'} smaller, so K is ${k}.`
  const gases = r.species.filter(inLaw).map(show)
  const did = `The shift toward the ${shift} ${toProducts === (shape === 'top') ? 'makes more' : 'uses up some'} ${joinList(gases)}.`
  if (shape === 'top') return `${did} Nothing else stands in K, so K is ${k}.`
  return `${did} In K, ${gases.length === 1 ? 'it stands' : 'they stand'} on the bottom, with only a one on top. The bottom gets ${toProducts ? 'smaller' : 'larger'}, so K is ${k}.`
}

const gasCount = (r: ChemReaction, side: ChemSpecies['side']) => r.species.filter((s) => s.side === side && s.state === 'g').reduce((n, s) => n + s.coefficient, 0)

export function shiftDraft(r: ChemReaction, heat: number, change: Change, telling = 0): PartsDraft {
  const { kind } = change
  const touched = 'formula' in change ? r.species.find((s) => s.formula === change.formula)! : undefined
  const solid = touched?.state === 's'
  const x = touched ? show(touched) : ''
  const [gasLeft, gasRight] = [gasCount(r, 'reactant'), gasCount(r, 'product')]
  // With the solids counted in as well, the two sides can look alike.
  const [allLeft, allRight] = (['reactant', 'product'] as const).map((side) => r.species.filter((s) => s.side === side).reduce((n, s) => n + s.coefficient, 0))
  const thermal = kind === 'heat' || kind === 'cool'
  const volume = kind === 'squeeze' || kind === 'expand'
  const away: Shift = touched?.side === 'reactant' ? 'products' : 'reactants'
  const shift: Shift =
    kind === 'catalyst' || solid
      ? 'none'
      : kind === 'add'
        ? away
        : kind === 'remove'
          ? back(away)
          : volume
            ? gasLeft === gasRight
              ? 'none'
              : gasLeft > gasRight === (kind === 'squeeze')
                ? 'products'
                : 'reactants'
            : heat > 0 === (kind === 'heat')
              ? 'products'
              : 'reactants'
  const k = !thermal ? 'same' : shift === 'products' ? 'larger' : 'smaller'

  const heatSide = heat > 0 ? 'reactants' : 'products'
  const why: string[] = solid
    ? [`${x} is a pure solid, and its concentration does not depend on how much of it lies there. The gases notice nothing: no shift.`]
    : touched
      ? kind === 'add'
        ? [`${x} is one of the ${touched.side}s. The reaction uses up some of what was added, so it shifts toward the ${shift}.`]
        : [`${x} is one of the ${touched.side}s. The reaction makes some of it again, so it shifts toward the ${shift}.`]
      : kind === 'catalyst'
        ? ['A catalyst helps the forward and the reverse reaction equally, so neither one gets ahead: no shift.']
        : volume
          ? [
              `Gas particles in the equation: $${gasLeft}$ on the left and $${gasRight}$ on the right.`,
              shift === 'none' ? 'Neither side has fewer of them, so there is no shift.' : `With ${kind === 'squeeze' ? 'less' : 'more'} room, the mixture moves toward the side with ${kind === 'squeeze' ? 'fewer' : 'more'} gas particles: the ${shift}.`,
            ]
          : [
              `ΔH is ${heat > 0 ? 'positive' : 'negative'}, so heat stands with the ${heatSide} in the equation.`,
              `${kind === 'heat' ? 'Heating is like adding it' : 'Cooling is like taking some of it away'}, so the equilibrium shifts toward the ${shift}.`,
            ]

  const missed = 'You said that nothing shifts. But this change does disturb the equilibrium, and the mixture answers it.'
  const wrongShift = (to: Shift): PartTrap | false => {
    if (to === shift) return false
    if (kind === 'catalyst') return { id: 'eq_catalyst_shifts', answer: to, witness: 'You let the catalyst move the equilibrium. Ask which of the two directions it helps.' }
    if (solid) return { id: 'eq_solid_shifts', answer: to, witness: `You treated ${x} like a gas. Look at the letter in parentheses behind it.` }
    if (volume && shift === 'none') return { id: 'eq_gas_miscounted', answer: to, witness: 'You let the volume move this equilibrium. Count the gas particles on each side once more, and only the gases.' }
    if (volume && to === 'none' && allLeft === allRight) return { id: 'eq_gas_miscounted', answer: to, witness: 'You said that nothing shifts. Count the particles on each side once more, and only those of a gas.' }
    if (to === 'none') return { id: 'eq_shift_missed', answer: to, witness: missed }
    if (thermal) return { id: 'eq_heat_side_backwards', answer: to, witness: 'You put the heat on the wrong side of the equation. The sign of ΔH says where it belongs.' }
    if (volume) return { id: 'eq_gas_side_backwards', answer: to, witness: `You sent it toward the side with ${kind === 'squeeze' ? 'more' : 'fewer'} gas particles, although the gases now have ${kind === 'squeeze' ? 'less' : 'more'} room.` }
    return { id: 'eq_shift_backwards', answer: to, witness: kind === 'add' ? `You let the reaction make even more ${x}, on top of what was added.` : `You let the reaction use up even more ${x}, after some was taken away.` }
  }

  return {
    title: 'Disturbing an equilibrium',
    prompt: `This reaction is at equilibrium in a closed container. ${(solid ? ADD_SOLID : SAID[kind])[telling % 3]!(x)}`,
    display: [`${equationText(r, { arrow: '⇌' })}`, `ΔH = ${heat > 0 ? '+' : '−'}${Math.abs(heat)} kJ`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The shift',
          ask: 'Which way does the equilibrium shift?',
          kind: 'choice',
          answer: shift,
          choices: [
            { id: 'products', text: 'Toward the products' },
            { id: 'reactants', text: 'Toward the reactants' },
            { id: 'none', text: 'No shift' },
          ],
          layout: 'stack',
          nudge: 'Ask what this change does to the mixture, and which direction would undo a part of it. Some changes leave nothing to undo.',
          ruleCard: thermal ? 'eq-heat' : 'eq-shift',
          reveal: why,
          wrongNote: 'Ask what this change does to the mixture, and which direction would undo a part of it.',
        },
        [wrongShift('products'), wrongShift('reactants'), wrongShift('none')],
      ),
      makePart(
        {
          id: 'b',
          label: 'The value of K',
          ask: 'Afterward, how does the value of $K$ compare with what it was before?',
          kind: 'choice',
          answer: k,
          choices: [
            { id: 'larger', text: 'Larger' },
            { id: 'smaller', text: 'Smaller' },
            { id: 'same', text: 'The same' },
          ],
          layout: 'row',
          nudge: 'K belongs to the reaction and to one condition of the container. Was that condition changed?',
          ruleCard: 'eq-k-temperature',
          reveal: thermal
            ? [`The temperature changed, so K changed. ${whyK(r, shift, k)}`]
            : ['The temperature did not change, so K is the same as before.'],
          wrongNote: 'K is fixed as long as one thing about the container stays put. Which one?',
        },
        thermal
          ? [
              { id: 'eq_k_against_shift', answer: k === 'larger' ? 'smaller' : 'larger', witness: 'K does change, but not that way. Go back to the shift you found, and ask what it does to each concentration that stands in K.' },
              { id: 'eq_k_stuck', answer: 'same', witness: 'You kept K fixed. That would be right for a change of an amount or a volume, but look at what was changed here.' },
            ]
          : (['larger', 'smaller'] as const).map((id): PartTrap => ({ id: 'eq_k_moves', answer: id, witness: 'You let K change. Ask whether the temperature was touched.' })),
      ),
    ],
    params: { reaction: r.id, heat, change: 'formula' in change ? `${kind} ${change.formula}` : kind, variant: solid ? 'solid' : touched ? 'amount' : thermal ? 'heat' : volume ? 'volume' : 'catalyst' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft {
  const plan = planOf(seed, { heat: 45, amount: 22, volume: 15, catalyst: 8, solid: 10 })
  const even = plan === 'volume' && choose(seed, 1, { even: 20, uneven: 80 }) === 'even'
  const rows = [...GASES, ...SOLIDS].filter((x) => {
    if (plan === 'solid') return x.forward.species.some((s) => s.state === 's')
    if (plan === 'volume') return (gasCount(x.forward, 'reactant') === gasCount(x.forward, 'product')) === even
    // With so little heat, a change of temperature hardly moves the equilibrium.
    return plan !== 'heat' || Math.abs(x.heat) >= 40
  })
  const row = rng.pick(rows)
  const turned = rng.next() < 0.4
  const [r, heat] = turned ? [row.back, -row.heat] : [row.forward, row.heat]
  const of = (state: 's' | 'g') => rng.pick(r.species.filter((s) => s.state === state)).formula
  const addOrRemove = rng.next() < 0.55 ? 'add' : 'remove'
  const change: Change =
    plan === 'heat'
      ? { kind: rng.pick(['heat', 'cool']) }
      : plan === 'volume'
        ? { kind: rng.pick(['squeeze', 'expand']) }
        : plan === 'catalyst'
          ? { kind: 'catalyst' }
          : plan === 'solid'
            ? { kind: 'add', formula: of('s') }
            : { kind: addOrRemove, formula: of('g') }
  return shiftDraft(r, heat, change, rng.int(0, 2))
}

export const SHIFT: PartsTemplate = {
  id: 'eq.shift',
  title: 'Disturbing an equilibrium',
  description: 'One thing changes in a mixture at equilibrium: say which way it shifts, and whether K changes.',
  draw,
}
