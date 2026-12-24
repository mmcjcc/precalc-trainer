/** gb.deltaS: the entropy change of a reaction from a table of S°, and what its sign says. */
import { equationText, productsOf, reactantsOf, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, inBrackets } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sumCalc } from './calc'
import { change, ENTROPY, isElement, keyOf, rowName, ROWS, TABLE, tenths, total, type Share } from './table'
import { choose, TENTH } from './write'

const LIQUID = 'H2O(l)'
const VAPOR = 'H2O(g)'
const otherWater = (key: string): string | null => (key === LIQUID ? VAPOR : key === VAPOR ? LIQUID : null)

/** The rows of S° that this problem prints: what the reaction needs, and `spare`, all in the order of the table. */
export function entropyTable(r: ChemReaction, spare?: string): PartsFigure {
  const keys = new Set([...r.species.map(keyOf), ...(spare ? [spare] : [])])
  return {
    kind: 'table',
    spec: {
      caption: 'Standard entropies at 25 °C',
      head: ['Substance', 'S°, J/(mol·K)'],
      rows: Object.keys(TABLE).filter((k) => keys.has(k)).map((k) => [rowName(k), fixed(TABLE[k]!.s, 1)]),
      rowHeads: true,
    },
  }
}

const slip = (id: PartTrap['id'], value: number, witness: string): PartTrap => ({ id, ...roundedSlip(tenths(value), TENTH), witness })

function slipsOf(r: ChemReaction, spare?: string): PartTrap[] {
  const ONCE: Share = (s) => TABLE[keyOf(s)]!.s
  const reactants = reactantsOf(r)
  const swapped: Share = (s) => s.coefficient * TABLE[otherWater(keyOf(s)) ?? keyOf(s)]!.s
  const water = r.species.find((s) => otherWater(keyOf(s)) === spare && spare !== undefined)
  return [
    slip('gb_start_minus_end', -change(r, ENTROPY), 'You took the sum for the products away from the sum for the reactants, or a sign turned around on the way.'),
    slip('gb_coefficients_ignored', change(r, ONCE), 'You used each S° one time only. The numbers in front of the formulas never came in.'),
    slip('gb_element_zero', change(r, (s) => (isElement(s) ? 0 : ENTROPY(s))), 'The free elements are missing from your sum, as if their S° were zero.'),
    ...(reactants.length > 1
      ? [slip('gb_minus_first_only', total(productsOf(r), ENTROPY) - ENTROPY(reactants[0]!) + total(reactants.slice(1), ENTROPY), 'You subtracted the first reactant, but the one after it was added.')]
      : []),
    ...(water ? [slip('gb_wrong_state', change(r, swapped), 'You used the S° of water in its other state. Look at the letter behind H₂O in the equation.')] : []),
  ]
}

const termTex = (s: ChemSpecies): string => `${s.coefficient === 1 ? '' : `${s.coefficient} \\times `}${fixed(TABLE[keyOf(s)]!.s, 1)}`
/** "2 × 192.8 = 385.6", or just the number when there is nothing to work out. */
function sumTex(side: readonly ChemSpecies[]): string {
  const terms = side.map(termTex).join(' + ')
  const alone = side.length === 1 && side[0]!.coefficient === 1
  return alone ? terms : `${terms} = ${fixed(total(side, ENTROPY), 1)}`
}

const TELLINGS = [
  'Use the table to find the entropy change of this reaction. The table has one row that the reaction does not need.',
  'How does the entropy change when this reaction runs as written? The table holds what you need, and one row more.',
  'Work out the standard entropy change for the amounts in this equation. One of the rows in the table is not part of it.',
] as const

export function deltaSDraft(r: ChemReaction, spare?: string, telling = 0): PartsDraft {
  const value = change(r, ENTROPY)
  const [p, q] = [productsOf(r), reactantsOf(r)].map((side) => fixed(total(side, ENTROPY), 1)) as [string, string]
  const up = value > 0
  const pairs = (side: readonly ChemSpecies[]) => side.map((s) => [s.coefficient, fixed(TABLE[keyOf(s)]!.s, 1)] as const)
  return {
    title: 'ΔS° from a table',
    prompt: TELLINGS[telling % TELLINGS.length]!,
    display: [equationText(r)],
    figures: [entropyTable(r, spare)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'ΔS°',
          ask: 'Find ΔS° for the reaction. Give one decimal place, as the table does.',
          ...rounded(value, TENTH),
          // Tenths added and subtracted: a miss of 0.1 is a mistake in the adding.
          unrounded: true,
          unit: 'J/K',
          hint: 'Type a decimal number like 43.7. Put a minus sign in front if it is negative.',
          nudge: 'Make one sum for each side of the arrow. What turns the entropy of one mole into the entropy of the amount in the equation?',
          ruleCard: 'gb-delta-s',
          reveal: [`Products: $${sumTex(productsOf(r))}$`, `Reactants: $${sumTex(reactantsOf(r))}$`, `$\\Delta S^\\circ = ${p} - ${inBrackets(q)} = ${fixed(value, 1)}$ J/K`],
          wrongNote: 'Check four things: that every S° is from the right row, that each one is multiplied by its coefficient, which sum is taken away from which, and the adding itself.',
        },
        slipsOf(r, spare),
      ),
      makePart(
        {
          id: 'b',
          label: 'What the sign says',
          ask: 'What does the sign of ΔS° say about the particles and their energy?',
          kind: 'choice',
          answer: up ? 'more' : 'less',
          choices: [
            { id: 'more', text: 'They became more spread out' },
            { id: 'less', text: 'They became less spread out' },
          ],
          layout: 'stack',
          nudge: 'ΔS° is the entropy at the end minus the entropy at the start. Which of the two is larger here?',
          ruleCard: 'gb-delta-s',
          reveal: [`$\\Delta S^\\circ = ${fixed(value, 1)}$ J/K is ${up ? 'positive' : 'negative'}, so the particles and their energy became ${up ? 'more' : 'less'} spread out.`],
          wrongNote: 'Read the sign as end minus start.',
        },
        [{ id: 'gb_sign_backwards', answer: up ? 'less' : 'more', witness: 'You read the sign the other way round. Think of end minus start: which one is larger when the difference has this sign?' }],
      ),
    ],
    calc: sumCalc(pairs(productsOf(r)), pairs(reactantsOf(r))),
    params: { reaction: r.id, spare: spare ?? '', variant: r.species.some((s) => s.coefficient > 1) ? 'with coefficients' : 'coefficients of one' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const elements = (key: string): string[] => key.replace(/\(\w\)$/, '').match(/[A-Z][a-z]?/g)!
/** Substances the reaction does not have but that look as if it could: they share an element with it. */
function sparesFor(r: ChemReaction): string[] {
  const own = new Set(r.species.map(keyOf))
  const inside = new Set([...own].flatMap(elements))
  return Object.keys(TABLE).filter((k) => !own.has(k) && elements(k).some((e) => inside.has(e)))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const wanted = planOf(seed, { many: 84, ones: 16 })
  const up = choose(seed, 1, { up: 50, down: 50 }) === 'up'
  const pool = ROWS.flatMap((x) => [x.forward, x.back]).filter((r) => {
    const ds = change(r, ENTROPY)
    return Math.abs(ds) >= 5 && ds > 0 === up && r.species.some((s) => s.coefficient > 1) === (wanted === 'many')
  })
  const r = rng.pick(pool)
  const water = r.species.map((s) => otherWater(keyOf(s))).find((k) => k !== null)
  const spares = sparesFor(r).filter((k) => k !== water)
  const spare = water && rng.next() < 0.6 ? water : rng.pick(spares)
  return deltaSDraft(r, spare, rng.int(0, TELLINGS.length - 1))
}

export const DELTA_S: PartsTemplate = {
  id: 'gb.deltaS',
  title: 'ΔS° from a table',
  description: 'Work out the entropy change of a reaction from the entropies of its substances, and say what its sign means.',
  draw,
}
