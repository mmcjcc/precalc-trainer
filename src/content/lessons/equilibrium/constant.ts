/** eq.constant: K from the concentrations at equilibrium, or one of those concentrations from K; then what the size of K says. */
import { equationText, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartBase } from '@/content/parts/build'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { choose, facing, GASES, type Favored } from './rows'
import { about, clean, conc, concTex, distinct, lawCalc, lawLines, lawOf, lawSlips, lawTex, mixtureOf, show, solveFor, three, type Mixture } from './write'

/** One row of concentrations; the one to find is a question mark. */
export function mixtureTable(mix: Mixture, when: string, missing?: ChemSpecies): PartsFigure {
  return {
    kind: 'table',
    spec: {
      caption: 'Concentrations in mol/L',
      head: ['', ...mix.map((a) => conc(a.s))],
      rows: [[when, ...mix.map((a) => (a.s === missing ? '?' : three(a.c)))]],
      rowHeads: true,
    },
  }
}

const MEASURED = [
  'The concentrations in this mixture of gases were measured at equilibrium.',
  'A mixture of these gases has come to equilibrium in a closed container. The table shows what was measured.',
  'These gases stood in a sealed flask until their concentrations no longer changed. Then each one was measured.',
] as const
const ONE_MISSING = [
  (k: string, x: string) => `These gases are at equilibrium, at a temperature where $K = ${k}$. The concentration of ${x} was not measured.`,
  (k: string, x: string) => `At a certain temperature this reaction has $K = ${k}$. The table shows a mixture at equilibrium, but the value for ${x} is missing.`,
] as const

/** The worked lines for the missing concentration: the fraction for K, solved for it, with the numbers. */
function missingLines(mix: Mixture, missing: ChemSpecies, k: number): string[] {
  const others = mix.filter((a) => a.s !== missing)
  const onSide = (side: ChemSpecies['side']) => others.filter((a) => a.s.side === side)
  const letters = (list: Mixture) => list.map((a) => `${concTex(a.s)}${a.s.coefficient === 1 ? '' : `^{${a.s.coefficient}}`}`).join('')
  const numbers = (list: Mixture) => list.map((a) => `(${three(a.c)})${a.s.coefficient === 1 ? '' : `^{${a.s.coefficient}}`}`).join('')
  const [tops, bottoms] = missing.side === 'product' ? [onSide('reactant'), onSide('product')] : [onSide('product'), onSide('reactant')]
  const kTop = missing.side === 'product'
  const fraction = (write: (list: Mixture) => string, own: string) => {
    const top = `${kTop ? own : ''}${write(tops)}`
    const bottom = `${kTop ? '' : own}${write(bottoms)}`
    return bottom === '' ? top : `\\frac{${top}}{${bottom}}`
  }
  const x = solveFor(mix, missing, k)
  return [
    `$K = ${lawTex(mix.map((a) => a.s))}$`,
    `Solved for ${conc(missing)}: $${concTex(missing)} = ${fraction(letters, 'K')}$`,
    `$${concTex(missing)} = ${fraction(numbers, `(${tex(three(k))})`)} = ${three(x)}$`,
  ]
}

export function constantDraft(r: ChemReaction, amounts: readonly number[], missing?: { formula: string; k: number }, telling = 0): PartsDraft {
  const mix = mixtureOf(r, amounts)
  const gone = missing && r.species.find((s) => s.formula === missing.formula)!
  const k = missing ? missing.k : lawOf(mix)
  const favored: Favored = k > 1 ? 'products' : 'reactants'
  const first: PartBase = gone
    ? {
        id: 'a',
        label: `${conc(gone)} at equilibrium`,
        ask: `Find ${conc(gone)}, to three significant figures.`,
        kind: 'decimal',
        figs: 3,
        ...about(solveFor(mix, gone, k)),
        unit: 'mol/L',
        hint: 'Type a decimal number like 0.430.',
        nudge: 'Write the expression for K first. Every number in it is known except one.',
        ruleCard: 'eq-expression',
        reveal: missingLines(mix, gone, k),
        wrongNote: 'Put K and the known concentrations into the expression, each with its exponent, and then get the missing one alone.',
      }
    : {
        id: 'a',
        label: 'K',
        ask: 'Find $K$, to three significant figures.',
        kind: 'decimal',
        figs: 3,
        ...about(k),
        hint: 'Type a number like 43.7. K is written without a unit.',
        nudge: 'Write the expression for K with letters first. Only then put the numbers in.',
        ruleCard: 'eq-expression',
        reveal: lawLines(mix, 'K'),
        wrongNote: 'Check three things: which side of the equation is on top, which numbers are exponents, and whether the whole bottom of the fraction was divided.',
      }
  return {
    title: gone ? 'One concentration is missing' : 'The value of K',
    prompt: gone ? ONE_MISSING[telling % ONE_MISSING.length]!(tex(three(k)), show(gone)) : MEASURED[telling % MEASURED.length]!,
    display: [equationText(r, { arrow: '⇌' })],
    figures: [mixtureTable(mix, 'At equilibrium', gone)],
    parts: [
      makePart(first, lawSlips(mix, 'K', gone && { s: gone, k })),
      makePart(
        {
          id: 'b',
          label: 'What the size of K says',
          ask: 'Judging by the size of $K$, which side of the equation does the equilibrium favor?',
          kind: 'choice',
          answer: favored,
          choices: [
            { id: 'products', text: 'Products' },
            { id: 'reactants', text: 'Reactants' },
          ],
          layout: 'row',
          nudge: 'K is a fraction. Which of its two halves is the larger number here?',
          ruleCard: 'eq-size',
          reveal: [`$K = ${tex(three(k))}$ is ${k > 1 ? 'greater' : 'less'} than one, so the equilibrium favors the ${favored}.`],
          wrongNote: 'Compare K with one, and think of the fraction it stands for.',
        },
        [{ id: 'eq_size_backwards', answer: k > 1 ? 'reactants' : 'products', witness: 'You read the size of K the other way round. Think of which substances stand on top in the fraction.' }],
      ),
    ],
    calc: gone ? undefined : lawCalc(mix, 'K'),
    params: { reaction: r.id, amounts: amounts.join(', '), k, ...(missing ? { missing: missing.formula } : {}), variant: gone ? 'a missing concentration' : 'K itself' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Concentrations from 0.100 to 1.50, most of them whole tenths. */
export const amount = (rng: Rng): number => (rng.next() < 0.6 ? rng.int(1, 15) / 10 : rng.int(5, 50) / 50)

const total = (mix: Mixture, side: ChemSpecies['side']) => mix.filter((a) => a.s.side === side).reduce((sum, a) => sum + a.c, 0)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kind = planOf(seed, { K: 75, missing: 25 })
  const favors = choose(seed, 1, { products: 50, reactants: 50 })
  // Sums are cheap here; the kit's own tries each check a whole problem.
  for (let i = 0; i < 400; i++) {
    const r = facing(rng.pick(GASES), favors)
    const mix = mixtureOf(r, r.species.map(() => amount(rng)))
    const k = lawOf(mix)
    if (favors === 'products' ? k < 10 || k > 5000 : k < 1e-4 || k > 0.1) continue
    // The mixture itself has to look the way its K says.
    if (favors === 'products' ? total(mix, 'product') <= total(mix, 'reactant') : total(mix, 'product') >= total(mix, 'reactant')) continue
    const amounts = mix.map((a) => a.c)
    if (kind === 'K' && !distinct(k, lawSlips(mix, 'K'))) continue
    if (kind === 'K') return constantDraft(r, amounts, undefined, rng.int(0, 2))
    // K is printed with three figures, so it has to be exact with three: then the missing number comes out clean.
    if (clean(Number(k.toPrecision(3))) !== k) continue
    const gone = rng.pick(r.species.filter((s) => s.coefficient === 1))
    if (amounts.filter((c) => c === mix.find((a) => a.s === gone)!.c).length > 1) continue
    if (!distinct(mix.find((a) => a.s === gone)!.c, lawSlips(mix, 'K', { s: gone, k }))) continue
    return constantDraft(r, amounts, { formula: gone.formula, k }, rng.int(0, 1))
  }
  return null
}

export const CONSTANT: PartsTemplate = {
  id: 'eq.constant',
  title: 'The value of K',
  description: 'Work out K from the concentrations at equilibrium, or a missing concentration from K, and say which side is favored.',
  draw,
}
