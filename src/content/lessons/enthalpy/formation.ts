/** he.formation: ΔH from a table of heats of formation, or a missing heat of formation from ΔH. */
import { productsOf, reactantsOf, type ChemSpecies } from '@/content/chemistry/equations'
import { coin } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import { makeRng, type Rng } from '@/content/rng'
import { EQUATIONS, line, type Thermo } from './equations'
import { isElement, tenths } from './facts'
import { inside, say, TENTH_HINT, tenthsAnswer, tenthsSlip, withState } from './write'

type Side = 'product' | 'reactant'
const sideOf = (e: Thermo, side: Side): ChemSpecies[] => (side === 'product' ? productsOf(e.r) : reactantsOf(e.r))
const counts = (s: ChemSpecies): boolean => !isElement(s.formula, s.state)
const total = (side: readonly ChemSpecies[], value: (s: ChemSpecies) => number = (s) => s.coefficient * tenths(s.formula, s.state)): number => side.reduce((sum, s) => sum + value(s), 0)

/** One compound with the coefficient 1: its "sum" already stands in the table, so there is nothing to ask. */
const isTrivial = (side: readonly ChemSpecies[]): boolean => {
  const own = side.filter(counts)
  return own.length === 1 && own[0]!.coefficient === 1
}

/** An equation with only elements on one side would make adding the two sums right. */
export const POOL: readonly Thermo[] = EQUATIONS.filter((e) => (['product', 'reactant'] as const).every((side) => sideOf(e, side).some(counts)))

const isWater = (s: ChemSpecies): boolean => s.formula === 'H2O'
/** Heat of formation with the other state of water in place of the one in the equation. */
const otherWater = (s: ChemSpecies): number => s.coefficient * (isWater(s) ? tenths('H2O', s.state === 'l' ? 'g' : 'l') : tenths(s.formula, s.state))
const once = (s: ChemSpecies): number => tenths(s.formula, s.state)

export interface Shown {
  /** Elements stand in the table with their 0; otherwise she has to know it. */
  elements: boolean
  /** Both states of water are listed. */
  bothWaters: boolean
}

function tableOf(e: Thermo, shown: Shown, hidden?: ChemSpecies): PartsFigure {
  const rows = e.r.species
    .filter((s) => counts(s) || shown.elements)
    .flatMap((s) => {
      const own = [withState(s), s === hidden ? '?' : say(once(s))]
      if (!isWater(s) || !shown.bothWaters) return [own]
      const other = { formula: 'H2O', state: s.state === 'l' ? ('g' as const) : ('l' as const) }
      const pair = [own, [withState(other), say(tenths('H2O', other.state))]]
      // Always the liquid first, so the order does not tell which one is needed.
      return s.state === 'l' ? pair : pair.reverse()
    })
  return { kind: 'table', spec: { caption: 'Heats of formation, ΔHf°', head: ['Substance', 'kJ/mol'], rows, rowHeads: true } }
}

/** "−393.5 + 2 × (−285.8)", with the elements left out. */
const sumLine = (side: readonly ChemSpecies[]): string =>
  side
    .filter(counts)
    .map((s, i) => (s.coefficient === 1 ? (i === 0 ? say(once(s)) : inside(once(s))) : `${s.coefficient} × ${inside(once(s))}`))
    .join(' + ')
const elementsLine = (side: readonly ChemSpecies[]): string[] => {
  const free = side.filter((s) => !counts(s)).map(withState)
  return free.length === 0 ? [] : [`${free.join(' and ')} ${free.length === 1 ? 'is an element in its usual form and counts' : 'are elements in their usual form and count'} zero.`]
}

function sumPart(id: string, e: Thermo, side: Side, shown: Shown): Part {
  const species = sideOf(e, side)
  const value = total(species)
  return makePart(
    {
      id,
      label: `Sum for the ${side}s`,
      ask: `Add up the heats of formation of the ${side}s, for the moles in the equation.`,
      ...tenthsAnswer(value),
      unit: 'kJ',
      hint: TENTH_HINT,
      nudge: `The table is for one mole of each substance. How many moles does the equation show?${gapHint(species, shown)}`,
      ruleCard: 'he-formation',
      reveal: [...elementsLine(species), `${sumLine(species)} = ${say(value)} kJ`],
      wrongNote: `Take only the ${side}s. Multiply each value by its coefficient, look at the state, and keep the signs.`,
    },
    [
      tenthsSlip('he_coefficient_ignored', total(species, once), 'You took every value once. The numbers in front of the formulas say how many moles there are.'),
      shown.bothWaters && species.some(isWater) && tenthsSlip('he_wrong_water', total(species, otherWater), 'You took the value for the other state of water. Look at the letter in parentheses in the equation.'),
      tenthsSlip('th_sign_flipped', -value, 'The size is right, but a sign got lost on the way.'),
    ],
  )
}

/** A substance that the table leaves out is an element: it helps to know that a gap is no mistake. */
const gapHint = (side: readonly ChemSpecies[], shown: Shown): string => (!shown.elements && side.some((s) => !counts(s)) ? ' A substance that is not in the table is an element in its usual form.' : '')

const LETTERS = 'abc'

export function formationDraft(e: Thermo, shown: Shown): PartsDraft {
  const [products, reactants] = [sideOf(e, 'product'), sideOf(e, 'reactant')]
  const [P, R] = [total(products), total(reactants)]
  const sides = (['product', 'reactant'] as const).filter((side) => !isTrivial(sideOf(e, side)))
  const pair = (value: (s: ChemSpecies) => number): number => total(products, value) - total(reactants, value)
  return {
    title: 'Heats of formation',
    prompt: 'Find ΔH for this reaction from the heats of formation in the table.',
    display: [line(e)],
    figures: [tableOf(e, shown)],
    parts: [
      ...sides.map((side, i) => sumPart(LETTERS[i]!, e, side, shown)),
      makePart(
        {
          id: LETTERS[sides.length]!,
          label: 'ΔH of the reaction',
          ask: 'What is ΔH for the reaction? Give it with its sign.',
          ...tenthsAnswer(P - R),
          unit: 'kJ',
          hint: TENTH_HINT,
          nudge: `ΔH compares the end with the start. Which side of the equation is the end?${gapHint(e.r.species, shown)}`,
          ruleCard: 'he-formation',
          reveal: [
            ...sides.length === 2 ? [] : [`Products: ${isTrivial(products) ? say(P) : `${sumLine(products)} = ${say(P)}`} kJ. Reactants: ${isTrivial(reactants) ? say(R) : `${sumLine(reactants)} = ${say(R)}`} kJ.`],
            `ΔH = ${say(P)} kJ − ${inside(R, 'kJ')} = ${say(P - R)} kJ`,
          ],
          wrongNote: 'You need the whole sum for each side, and the difference between the two. Mind the signs.',
        },
        [
          tenthsSlip('he_reactants_minus_products', R - P, 'You subtracted the products from the reactants.'),
          tenthsSlip('he_products_plus_reactants', P + R, 'You added the two sums.'),
          tenthsSlip('he_coefficient_ignored', pair(once), 'You took every value once. The numbers in front of the formulas say how many moles there are.'),
          shown.bothWaters && e.r.species.some(isWater) && tenthsSlip('he_wrong_water', pair(otherWater), 'You took the value for the other state of water. Look at the letter in parentheses in the equation.'),
        ],
      ),
    ],
    params: { variant: 'reaction', equation: e.r.id, ...shown },
  }
}

/** The compound whose value can be asked: the only one on its side, with something to add up on the other. */
export function askable(e: Thermo): ChemSpecies[] {
  return (['product', 'reactant'] as const).flatMap((side) => {
    const own = sideOf(e, side).filter(counts)
    return own.length === 1 && !isTrivial(sideOf(e, side === 'product' ? 'reactant' : 'product')) ? own : []
  })
}

export function unknownDraft(e: Thermo, x: ChemSpecies, shown: Shown): PartsDraft {
  const other: Side = x.side === 'product' ? 'reactant' : 'product'
  const known = total(sideOf(e, other))
  // n · X = products − ΔH for a reactant, and n · X = reactants + ΔH for a product.
  const sign = x.side === 'product' ? 1 : -1
  const n = x.coefficient
  const all = known + sign * e.dH
  const X = withState(x)
  const free = sideOf(e, x.side).filter((s) => !counts(s))
  return {
    title: 'Heats of formation',
    prompt: `ΔH of this reaction has been measured, but one heat of formation is missing from the table. Find the heat of formation of ${X}.`,
    display: [line(e), `ΔH = ${say(e.dH)} kJ`],
    figures: [tableOf(e, shown, x)],
    parts: [
      sumPart('a', e, other, shown),
      makePart(
        {
          id: 'b',
          label: `Heat of formation of ${X}`,
          ask: `What is the heat of formation of ${X}, for one mole?`,
          ...tenthsAnswer(all / n),
          unit: 'kJ/mol',
          hint: TENTH_HINT,
          nudge: 'Write down products minus reactants equals ΔH. Put in what you know, and see what is left.',
          ruleCard: 'he-formation',
          reveal: [
            ...elementsLine(free),
            x.side === 'reactant'
              ? `${n === 1 ? 'Value' : `${n} × the value`} for ${X} = products − ΔH = ${say(known)} kJ − ${inside(e.dH, 'kJ')} = ${say(all)} kJ`
              : `${n === 1 ? 'Value' : `${n} × the value`} for ${X} = reactants + ΔH = ${say(known)} kJ + ${inside(e.dH, 'kJ')} = ${say(all)} kJ`,
            ...(n === 1 ? [] : [`${say(all)} kJ ÷ ${n} mol = ${say(all / n)} kJ/mol`]),
          ],
          wrongNote: 'Start from ΔH = products − reactants, and solve it for the missing value.',
        },
        [
          tenthsSlip('th_sign_flipped', -all / n, 'The size is right, but the sign is turned. Put your value back into products minus reactants and check.'),
          tenthsSlip('he_reactants_minus_products', (known - sign * e.dH) / n, x.side === 'reactant' ? 'You added ΔH to the sum for the products. Solve products minus reactants equals ΔH for the reactants.' : 'You subtracted ΔH from the sum for the reactants. Solve products minus reactants equals ΔH for the products.'),
          // For a missing reactant this is the right number with its sign turned, and that slip above keeps the name.
          tenthsSlip('he_products_plus_reactants', (e.dH - known) / n, `You took the sum for the ${other}s away from ΔH. That would fit if ΔH were products plus reactants.`),
          n > 1 && tenthsSlip('he_coefficient_ignored', all, `That is the value for all the moles of ${X} in the equation. The question asks about one mole.`),
        ],
      ),
    ],
    params: { variant: 'unknown', equation: e.r.id, x: x.formula, ...shown },
  }
}

// --- drawing ---------------------------------------------------------------------------------------------------

/**
 * The equations in turn, by seed. ΔH belongs to the equation, so there are only as many answers as equations; picked at random, one of
 * them would come up in every eighth problem of a run just by chance.
 */
const TURNS = makeRng(17).shuffle(POOL)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const shown: Shown = { elements: coin(seed, 1, 0.5), bothWaters: coin(seed, 2, 0.6) }
  if (planOf(seed, { reaction: 80, unknown: 20 }) === 'unknown') {
    const e = rng.pick(POOL.filter((x) => askable(x).length > 0))
    return unknownDraft(e, rng.pick(askable(e)), shown)
  }
  return formationDraft(TURNS[seed % TURNS.length]!, shown)
}

export const FORMATION_HEATS: PartsTemplate = {
  id: 'he.formation',
  title: 'Heats of formation',
  description: 'Add up heats of formation for each side of an equation, and find ΔH as products minus reactants.',
  draw,
}
