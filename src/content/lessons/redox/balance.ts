/** ox.balance: a whole ionic equation, balanced by its two half-reactions. */
import { gcd } from '@/content/parts/format'
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { ACID_PAIRS, atomsIn, balanced, BASE_OXIDATIONS, BASE_REDUCTION, chargeOf, equationOf, halfOf, halfText, joined, multipliers, show, type Change, type Half, type Term } from './halves'

const numbers = (terms: readonly Term[]): string => terms.map((t) => t.n).join('; ')
const sameSpecies = (a: readonly Term[], b: readonly Term[]) => a.map((t) => `${t.side}${t.formula}`).join() === b.map((t) => `${t.side}${t.formula}`).join()

/** The slips on "how many electrons" in one half: one atom's share, and the printed charges alone. */
function electronSlips(h: Half, electrons: number, taken: readonly number[] = []) {
  const atoms = h.left * atomsIn(h.from, h.element)
  // The charges as they are printed, and with the coefficients of the main species.
  const charges = [chargeOf(h.to) - chargeOf(h.from), h.right * chargeOf(h.to) - h.left * chargeOf(h.from)].map(Math.abs)
  return [
    atoms > 1 && !taken.includes(electrons / atoms) && { id: 'ox_electrons_from_atom_only' as const, answer: `${electrons / atoms}`, witness: `Those are the electrons of one ${h.element} atom. This half-reaction has more than one.` },
    ...charges.map((n) => !taken.includes(n) && { id: 'ox_charges_compared' as const, answer: `${n}`, witness: `You compared only the charges of ${show(h.from)} and ${show(h.to)}. Balance the atoms first, because what you add for them can carry charge too.` }),
  ]
}

/** What happens to H⁺ and H₂O when the two halves are added: what cancels, and in base what the OH⁻ makes. */
function cancelling(red: Half, oxi: Half, r: number, o: number, base: boolean): string[] {
  // Each half has its H⁺ and its H₂O on one side only: + is H⁺ on the left, and H₂O on the right.
  const sides = (own: number[]) => own.reduce(([plus, minus], n) => (n > 0 ? [plus! + n, minus!] : [plus!, minus! - n]), [0, 0]) as [number, number]
  const [acidLeft, acidRight] = sides([r * red.acid, o * oxi.acid])
  const [waterRight, waterLeft] = sides([r * red.water, o * oxi.water])
  const cancel = (start: string, species: string, left: number, right: number): string[] => {
    if (left === 0 || right === 0) return []
    const net = Math.abs(left - right)
    return [`${start} ${left} ${species} on the left and ${right} on the right. After cancelling, ${net === 0 ? `no ${species} is left` : `${net} ${species} ${net === 1 ? 'stays' : 'stay'} on the ${left > right ? 'left' : 'right'}`}.`]
  }
  const lines = [...cancel('The halves bring', 'H⁺', acidLeft, acidRight), ...cancel('The halves bring', 'H₂O', waterLeft, waterRight)]
  if (!base) return lines
  // In every row in base the H⁺ that is left over stands on the left.
  const acid = acidLeft - acidRight
  const water = waterRight - waterLeft
  return [
    ...lines,
    `There are ${acid} H⁺ on the left. Add ${acid} OH⁻ to both sides: that makes ${acid} H₂O on the left, and ${acid} OH⁻ stay on the right.`,
    ...cancel('Now there are', 'H₂O', acid + Math.max(-water, 0), Math.max(water, 0)),
  ]
}

export function balanceDraft(reducing: Change, oxidizing: Change, options: { base?: boolean; reducerFirst?: boolean } = {}): PartsDraft {
  const { base = false, reducerFirst = false } = options
  const [red, oxi] = [halfOf(reducing), halfOf(oxidizing)]
  const terms = balanced(red, oxi, base, reducerFirst)
  const [gained, lost] = [red.electrons, -oxi.electrons]
  const [r, o] = multipliers(red, oxi)
  const left = terms.filter((t) => t.side === 'left').length

  // Joined without matching the electrons. It shows only when H⁺ (or OH⁻) and H₂O stay where the equation has them.
  const unequal = joined(red, oxi, 1, 1, base, reducerFirst)
  // Every atom balanced, whatever the charge does: possible when the other half brings in no H⁺ and no H₂O.
  const atomsOnly = oxi.acid === 0 && oxi.water === 0 ? [2, 3, 4, 5, 6].filter((k) => k * r !== o).map((k) => joined(red, oxi, 1, k, base, reducerFirst)) : []
  const lowest = (list: readonly Term[]) => list.reduce((g, t) => gcd(g, t.n), 0) === 1
  const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

  return {
    title: 'Balance by half-reactions',
    prompt: `Balance this equation with half-reactions. It happens in ${base ? 'base' : 'acid'}.`,
    display: [equationOf(terms, true)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Electrons gained',
          ask: `Take the reduction first, and write it for a single ${show(red.from)} that turns into ${show(red.to)}. How many electrons does it gain?`,
          kind: 'exact',
          answer: `${gained}`,
          hint: 'Type a whole number, like 43.',
          nudge: `Balance the ${red.element}, then the oxygen with H₂O and the hydrogen with H⁺. How far apart are the charges of the two sides then?`,
          ruleCard: 'ox-half',
          reveal: [halfText(red), ...(base ? ['Balancing with H⁺ first is fine in base too. The number of electrons stays the same.'] : [])],
          wrongNote: 'Balance every atom before you look at the charge, and then add up the charge on each side.',
        },
        electronSlips(red, gained, [lost]),
      ),
      makePart(
        {
          id: 'b',
          label: 'Electrons lost',
          ask: `Now the oxidation, where ${show(oxi.from)} turns into ${show(oxi.to)}. Write it with the lowest whole numbers. How many electrons does it lose?`,
          kind: 'exact',
          answer: `${lost}`,
          hint: 'Type a whole number, like 43.',
          nudge: `Balance the ${oxi.element} first. Check that every atom is balanced, and only then compare the charges.`,
          ruleCard: 'ox-half',
          reveal: [halfText(oxi)],
          wrongNote: 'Balance every atom before you look at the charge, and then add up the charge on each side.',
        },
        electronSlips(oxi, lost),
      ),
      makePart(
        {
          id: 'c',
          label: 'Coefficients',
          ask: 'Join the two half-reactions and fill in every coefficient.',
          kind: 'boxes',
          layout: 'inline',
          multiples: 'lowest',
          answer: numbers(terms),
          boxes: terms.map((t, i) => ({ id: `s${i + 1}`, label: show(t.formula), ...(i === 0 ? {} : { before: i === left ? '→' : '+' }), after: show(t.formula) })),
          hint: 'Fill in every box with the lowest whole numbers. Where only one is needed, type a one.',
          nudge: 'The electrons that are lost have to be the same ones that are gained. How often do you need each half-reaction for that?',
          ruleCard: base ? 'ox-base' : 'ox-join',
          reveal: [
            r === o ? `Both halves already move the same number of electrons, so take each of them once and add.` : `Take the reduction ${times(r)} and the oxidation ${times(o)}, so that ${r * gained} electrons are gained and ${r * gained} are lost.`,
            ...cancelling(red, oxi, r, o, base),
            `The electrons cancel, which leaves: ${equationOf(terms)}`,
          ],
          wrongNote: 'Count each element on both sides first, and then add up the charge on both sides.',
        },
        [
          r !== o && sameSpecies(unequal, terms) && { id: 'ox_electrons_unequal', answer: numbers(unequal), witness: `You added the two half-reactions as they were. One moves ${gained} electron${gained === 1 ? '' : 's'} and the other ${lost}, so they do not match yet.` },
          ...atomsOnly.filter((list) => sameSpecies(list, terms) && lowest(list)).map((list) => ({ id: 'ox_atoms_only' as const, answer: numbers(list), witness: 'Every element is balanced, but the charge is not. Add up the charge on each side with your numbers.' })),
        ],
      ),
    ],
    params: { reduction: `${red.from} to ${red.to}`, oxidation: `${oxi.from} to ${oxi.to}`, reducerFirst, variant: base ? 'base' : 'acid' },
  }
}

/** Most oxidations here lose two electrons, so the ones that lose one are drawn twice as often. */
const DRAWN = ACID_PAIRS.flatMap((pair) => (halfOf(pair[1]).electrons === -1 ? [pair, pair] : [pair]))

function draw(rng: Rng, seed: number): PartsDraft {
  const medium = planOf(seed, { acid: 90, base: 10 })
  const reducerFirst = rng.chance(0.5)
  if (medium === 'base') return balanceDraft(BASE_REDUCTION, rng.pick(BASE_OXIDATIONS), { base: true, reducerFirst })
  const [reduction, oxidation] = rng.pick(DRAWN)
  return balanceDraft(reduction, oxidation, { reducerFirst })
}

export const BALANCE: PartsTemplate = {
  id: 'ox.balance',
  title: 'Balance by half-reactions',
  description: 'Balance an ionic equation in acid or base by matching the electrons of its two halves.',
  draw,
}
