/** eq.table: from the concentrations at the start and one measured at equilibrium to K, through a table with a row for the change. */
import { equationText, ownReaction, speciesIn, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, joinList } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { about, aboutSlip, clean, conc, concTex, distinct, lawCalc, lawLines, lawOf, lawSlips, mixtureOf, show } from './write'

const THOUSANDTH = { places: 3 } as const
const t3 = (x: number): string => fixed(x, 3)

const ways = {
  hi: ownReaction('eq.t.hi', 'H2(g) + I2(g)', 'HI(g)'),
  no2: ownReaction('eq.t.no2', 'N2O4(g)', 'NO2(g)'),
  pcl5: ownReaction('eq.t.pcl5', 'PCl5(g)', 'PCl3(g) + Cl2(g)'),
  so3: ownReaction('eq.t.so3', 'SO3(g)', 'SO2(g) + O2(g)'),
  nocl: ownReaction('eq.t.nocl', 'NOCl(g)', 'NO(g) + Cl2(g)'),
  hiBack: ownReaction('eq.t.hi.back', 'HI(g)', 'H2(g) + I2(g)'),
  nh3: ownReaction('eq.t.nh3', 'NH3(g)', 'N2(g) + H2(g)'),
  methanol: ownReaction('eq.t.methanol', 'CH3OH(g)', 'CO(g) + H2(g)'),
} as const
export const TABLE_REACTIONS: Readonly<Record<keyof typeof ways, ChemReaction>> = ways

export interface Run {
  /** Every reactant starts at this, mol/L. */
  start: number
  /** The product that was measured, and its concentration at equilibrium. */
  measured: string
  found: number
  /** The reactant the first two parts ask about. */
  asked: string
}

const ENDS = [
  (x: string, c: string) => `At equilibrium, the concentration of ${x} is $${c}$ mol/L.`,
  (x: string, c: string) => `Once the mixture is at equilibrium, a measurement gives $${c}$ mol/L of ${x}.`,
  (x: string, c: string) => `When the concentrations no longer change, there is $${c}$ mol/L of ${x}.`,
] as const

export function tableDraft(r: ChemReaction, { start, measured, found, asked }: Run, telling = 0): PartsDraft {
  const p = speciesIn(r, measured)
  const x = speciesIn(r, asked)
  const reactants = r.species.filter((s) => s.side === 'reactant')
  const products = r.species.filter((s) => s.side === 'product')
  const used = clean((found * x.coefficient) / p.coefficient)
  const left = clean(start - used)
  // How far the whole equation ran, so every substance changes by its coefficient times this.
  const run = found / p.coefficient
  const end = mixtureOf(r, r.species.map((s) => clean(s.side === 'product' ? s.coefficient * run : start - s.coefficient * run)))
  const withStart = end.map((a) => (a.s.side === 'reactant' ? { ...a, c: start } : a))
  const alike = end.map((a) => (a.s.side === 'product' ? { ...a, c: found } : a))
  const k = lawOf(end)
  const others = end.filter((a) => a.s !== p && a.s !== x)

  const changeOf = (s: ChemSpecies) => clean(s.coefficient * run)
  const endOf = (s: ChemSpecies) => end.find((a) => a.s === s)!.c
  const table = (stage: 0 | 1 | 2 | 3): PartsFigure => {
    const row = (name: string, cell: (s: ChemSpecies) => string) => [name, ...r.species.map(cell)]
    return {
      kind: 'table',
      spec: {
        caption: 'Concentrations in mol/L',
        head: ['', ...r.species.map(conc)],
        rows: [
          row('Start', (s) => (s.side === 'reactant' ? t3(start) : '0')),
          row('Change', (s) => ((s === x && stage > 0) || stage === 3 ? `${s.side === 'reactant' ? '−' : '+'}${t3(changeOf(s))}` : '?')),
          row('Equilibrium', (s) => (s === p || (s === x && stage > 1) || stage === 3 ? t3(endOf(s)) : '?')),
        ],
        rowHeads: true,
      },
    }
  }

  const begin = reactants.length === 1
    ? `${show(x)} is put into an empty container, at a concentration of $${t3(start)}$ mol/L.`
    : `${joinList(reactants.map(show))} are mixed in an empty container, and each one starts at $${t3(start)}$ mol/L.`
  return {
    title: 'From a starting mixture to K',
    prompt: `${begin} ${ENDS[telling % ENDS.length]!(show(p), t3(found))}`,
    display: [equationText(r, { arrow: '⇌' })],
    figures: [table(0)],
    parts: [
      makePart(
        {
          id: 'a',
          label: `How much ${show(x)} reacted`,
          ask: `By how much did ${conc(x)} go down? Give three decimal places, like the numbers in the table.`,
          ...rounded(used, THOUSANDTH),
          // The row for the change writes it with a minus sign, so that is right too.
          alt: [-used],
          unit: 'mol/L',
          hint: 'Type a decimal number like 0.430.',
          nudge: `All of the ${show(p)} was made by the reaction. What do the coefficients say about how much ${show(x)} that took?`,
          ruleCard: 'eq-table',
          reveal: [
            `In the equation, ${show(x)} has the coefficient $${x.coefficient}$ and ${show(p)} has $${p.coefficient}$.`,
            `$${t3(found)} \\times \\frac{${x.coefficient}}{${p.coefficient}} = ${t3(used)}$ mol/L of ${show(x)} reacted.`,
          ],
          wrongNote: 'Fill in the row for the change first, starting from the product that was measured. Its changes stand in the ratio of the coefficients.',
          figureAfter: table(1),
          ...(x.coefficient === p.coefficient ? { printed: 'Equal coefficients make both changes the same number.' } : {}),
        },
        [
          { id: 'eq_change_ratio_ignored', ...roundedSlip(found, THOUSANDTH), given: true, witness: `You took the change of ${show(x)} to be the same as the change of ${show(p)}. The coefficients say otherwise.` },
          { id: 'eq_change_ratio_flipped', ...roundedSlip(clean((found * p.coefficient) / x.coefficient), THOUSANDTH), witness: `You used the coefficients of ${show(x)} and ${show(p)} upside down.` },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: `${conc(x)} at equilibrium`,
          ask: `How much ${show(x)} is left at equilibrium? Give three decimal places.`,
          ...rounded(left, THOUSANDTH),
          unit: 'mol/L',
          hint: 'Type a decimal number like 0.430.',
          nudge: 'Read the column from the top: what was there, and what the reaction did to it.',
          ruleCard: 'eq-table',
          reveal: [`$${t3(start)} - ${t3(used)} = ${t3(left)}$ mol/L`],
          wrongNote: 'Go down the column of this substance: the start, then the change.',
          figureAfter: table(2),
        },
        [
          { id: 'eq_change_as_left', ...roundedSlip(used, THOUSANDTH), witness: `That is how much ${show(x)} reacted. The question is how much is still there.` },
          start > found && { id: 'eq_change_ratio_ignored', ...roundedSlip(clean(start - found), THOUSANDTH), witness: `You subtracted the concentration of ${show(p)} from the start. What was used up is the number you found in the part before.` },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'K',
          ask: 'Find $K$, to three significant figures.',
          kind: 'decimal',
          figs: 3,
          ...about(k),
          hint: 'Type a number like 43.7. K is written without a unit.',
          nudge: 'K takes the concentrations of one row only. Which row, and is it complete?',
          ruleCard: 'eq-expression',
          reveal: [
            ...others.map(({ s, c }) =>
              s.side === 'product'
                ? `The coefficients also give the other product: $${concTex(s)} = ${t3(found)} \\times \\frac{${s.coefficient}}{${p.coefficient}} = ${t3(c)}$ mol/L.`
                : `As much ${show(s)} reacted as ${show(x)}: $${concTex(s)} = ${t3(start)} - ${t3(changeOf(s))} = ${t3(c)}$ mol/L.`,
            ),
            ...lawLines(end, 'K'),
          ],
          wrongNote: 'Finish the row for equilibrium before you start on K. Then put each number of that row in its place, with its exponent.',
          figureAfter: table(3),
        },
        [
          { id: 'eq_start_in_k', ...aboutSlip(lawOf(withStart)), witness: `You used the ${t3(start)} mol/L from the start for ${joinList(reactants.map(show))}. By now some of it has reacted.` },
          ...lawSlips(end, 'K'),
          products.length > 1 && { id: 'eq_change_ratio_ignored', ...aboutSlip(lawOf(alike)), witness: `You gave ${joinList(products.map(show))} the same concentration. The coefficients say that they are not made in equal amounts.` },
        ],
      ),
    ],
    calc: lawCalc(end, 'K'),
    params: { reaction: r.id, start, measured, found, asked, variant: reactants.length > 1 ? 'two reactants' : p.coefficient > x.coefficient ? 'the product changes faster' : 'the reactant changes faster' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/**
 * Which reaction, and which product is measured. With equal coefficients the first answer would be the number just printed, so
 * those pairs (PCl₅ and Cl₂) are only worked by hand in the tests.
 */
const PAIRS = {
  'hi HI': 24,
  'no2 NO2': 18,
  'so3 O2': 14,
  'nocl Cl2': 12,
  'hiBack H2': 12,
  'nh3 N2': 6,
  'nh3 H2': 6,
  'methanol H2': 8,
} as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [way, measured] = planOf(seed, PAIRS).split(' ') as [keyof typeof ways, string]
  const r = ways[way]
  const p = speciesIn(r, measured)
  const reactants = r.species.filter((s) => s.side === 'reactant')
  const asked = rng.pick(reactants)
  for (let i = 0; i < 100; i++) {
    const start = rng.int(4, 20) / 10
    // How far the equation runs, in hundredths of a mol/L.
    const run = rng.int(2, 100) / 100
    const used = clean(asked.coefficient * run)
    if (used < 0.1 * start - 1e-9 || used > 0.8 * start + 1e-9) continue
    const end = mixtureOf(r, r.species.map((s) => clean(s.side === 'product' ? s.coefficient * run : start - s.coefficient * run)))
    const k = lawOf(end)
    if (k < 0.001 || k > 999 || !distinct(k, lawSlips(end, 'K'))) continue
    return tableDraft(r, { start, measured, found: clean(p.coefficient * run), asked: asked.formula }, rng.int(0, ENDS.length - 1))
  }
  return null
}

export const TABLE: PartsTemplate = {
  id: 'eq.table',
  title: 'From a starting mixture to K',
  description: 'Fill in a table with a start, a change and an equilibrium from one measured number, and find K from its last row.',
  draw,
}
