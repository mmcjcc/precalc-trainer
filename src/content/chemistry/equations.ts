/**
 * Balanced equations for chemistry lessons: a thin, typed door to chapter 11's reaction table, its balancer and its display.
 *
 *   const r = reaction('c.fe2o3')                    4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)
 *   const fe = speciesIn(r, 'Fe')                    coefficient 4, state s
 *   chainTask(moles, ...moleRatio(r, 'Fe', 'Fe2O3')) moles × 2 ÷ 4
 *
 * No coefficient is ever typed. A lesson with reactions of its own writes them unbalanced with `ownReaction`; the chapter 11
 * table is never added to, because its counts are pinned by that module's tests.
 */
import { formulaDisplay, ionByFormula } from '@/engine'
import { formulaPartsText } from '@/engine/nomenclature/formula'
import { balanceReaction, coefficientsOf } from '@/content/modules/reactions/balance'
import { REACTIONS, reactionOf, speciesName, type RxReaction, type RxSpecies, type RxState, type RxType } from '@/content/modules/reactions/facts'
import { SUBSTANCES } from '@/content/modules/moles/facts'
import { atomCounts, readFormulaText } from './masses'
import { counted, type Step } from './measure'

export { RX_RESERVED_FORMULAS as RESERVED_FORMULAS } from '@/content/modules/reactions/facts'

export interface ChemSpecies {
  /** App text, without its state: 'Fe2O3', 'NH4^+'. */
  formula: string
  state?: RxState
  side: 'reactant' | 'product'
  /** From the balancer, lowest whole numbers. */
  coefficient: number
}

export interface ChemReaction {
  id: string
  /** Absent on a lesson's own reactions. */
  type?: RxType
  /** Reactants first, then products, in the order the equation is written. */
  species: readonly ChemSpecies[]
}

function assemble(id: string, reactants: readonly Omit<ChemSpecies, 'side' | 'coefficient'>[], products: typeof reactants, coefficients: readonly number[], type?: RxType): ChemReaction {
  const species = [...reactants, ...products].map(
    ({ formula, state }, i): ChemSpecies => ({
      formula,
      ...(state ? { state } : {}),
      side: i < reactants.length ? 'reactant' : 'product',
      coefficient: coefficients[i]!,
    }),
  )
  return { id, ...(type ? { type } : {}), species }
}

// ---------------------------------------------------------------------------
// Reactions
// ---------------------------------------------------------------------------

function fromTable(r: RxReaction): ChemReaction {
  return assemble(r.id, r.reactants, r.products, coefficientsOf(r), r.type)
}

/** A reaction of the chapter 11 table, balanced: reaction('b.c3h8'). Throws for an unknown id. */
export function reaction(id: string): ChemReaction {
  return fromTable(reactionOf(id))
}

let table: readonly ChemReaction[] | undefined

/** Every reaction of the chapter 11 table, balanced, for a lesson to filter into its pool. */
export function tableReactions(): readonly ChemReaction[] {
  return (table ??= REACTIONS.map(fromTable))
}

/** The state is optional here: acid and base equations are usually written without one. */
function readSide(id: string, text: string): { formula: string; state?: RxState }[] {
  return text.split(' + ').map((piece) => {
    const m = /^(.*?)(?:\((s|l|g|aq)\))?$/.exec(piece.trim())!
    const formula = readFormulaText(m[1]!).text
    if (formula === '') throw new Error(`chemistry: ${id} has an empty species`)
    return m[2] ? { formula, state: m[2] as RxState } : { formula }
  })
}

/** Technetium: the reader knows it and no ionic equation of a school course holds it (`isBalanced` would catch one that did). */
const STAND_IN = 'Tc'

/**
 * The formula spelled so that chapter 11's balancer sees everything that must balance. That balancer was written for plain
 * compounds: it does not count the water of a hydrate, so the water goes in as a group, and it cannot read a charge.
 *
 * Atoms alone do not settle an ionic equation (Cu + Ag⁺ → Cu²⁺ + Ag balances its atoms in many ways), so the charge goes in
 * as atoms of a stand-in element no lesson uses. A count cannot be negative, so each species gets 9 for every real atom less
 * its charge: once the real atoms match, the stand-ins match exactly when the charge does.
 */
function forBalancer(formula: string, withCharge: boolean): string {
  const { parts, waters, charge } = readFormulaText(formula)
  const plain = `${formulaPartsText(parts)}${waters === 0 ? '' : waters === 1 ? '(H2O)' : `(H2O)${waters}`}`
  if (!withCharge) return plain
  const standIns = 9 * [...atomCounts(formula).values()].reduce((sum, n) => sum + n, 0) - charge
  return standIns === 0 ? plain : `${plain}${STAND_IN}${standIns === 1 ? '' : standIns}`
}

/**
 * A lesson's own reaction, written UNBALANCED: ownReaction('eq.nh3', 'N2(g) + H2(g)', 'NH3(g)'). Ions are written with a
 * caret ('NH4^+'), species are joined by ' + ' with its spaces. Throws unless exactly one set of lowest whole numbers
 * balances the atoms and the charge.
 */
export function ownReaction(id: string, left: string, right: string): ChemReaction {
  const reactants = readSide(id, left)
  const products = readSide(id, right)
  const ionic = [...reactants, ...products].some((s) => readFormulaText(s.formula).charge !== 0)
  const plain = (side: typeof reactants): RxSpecies[] => side.map((s) => ({ formula: forBalancer(s.formula, ionic), state: s.state ?? 'aq' }))
  // The balancer never looks at the type; its row shape asks for one.
  const result = balanceReaction({ id, type: 'combination', reactants: plain(reactants), products: plain(products) })
  if (!result.ok) throw new Error(`chemistry: ${id} does not balance (${result.reason})`)
  const r = assemble(id, reactants, products, result.coefficients)
  // Counted again here with the water and the charge themselves, so the respelling above is never taken on trust.
  if (!isBalanced(r)) throw new Error(`chemistry: ${id} does not balance (its coefficients do not check)`)
  return r
}

// ---------------------------------------------------------------------------
// Checking coefficients
// ---------------------------------------------------------------------------

const signOf = (s: ChemSpecies) => (s.side === 'reactant' ? 1 : -1)

/** The elements whose atoms do not match on the two sides, for her coefficients (or the reaction's own). */
export function offElements(r: ChemReaction, coefficients: readonly number[] = r.species.map((s) => s.coefficient)): string[] {
  const net = new Map<string, number>()
  r.species.forEach((s, i) => {
    for (const [symbol, n] of atomCounts(s.formula)) net.set(symbol, (net.get(symbol) ?? 0) + signOf(s) * n * (coefficients[i] ?? 0))
  })
  return [...net].filter(([, n]) => n !== 0).map(([symbol]) => symbol)
}

/** Whether atoms and charge both match on the two sides. */
export function isBalanced(r: ChemReaction, coefficients: readonly number[] = r.species.map((s) => s.coefficient)): boolean {
  const charge = r.species.reduce((sum, s, i) => sum + signOf(s) * readFormulaText(s.formula).charge * (coefficients[i] ?? 0), 0)
  return charge === 0 && offElements(r, coefficients).length === 0
}

// ---------------------------------------------------------------------------
// Species
// ---------------------------------------------------------------------------

export function reactantsOf(r: ChemReaction): ChemSpecies[] {
  return r.species.filter((s) => s.side === 'reactant')
}

export function productsOf(r: ChemReaction): ChemSpecies[] {
  return r.species.filter((s) => s.side === 'product')
}

/** The species with this formula. Throws when it is not in the reaction, or stands on both sides and no side is named. */
export function speciesIn(r: ChemReaction, formula: string, side?: ChemSpecies['side']): ChemSpecies {
  const { text } = readFormulaText(formula)
  const found = r.species.filter((s) => s.formula === text && (!side || s.side === side))
  if (found.length !== 1) throw new Error(`chemistry: ${formula} is ${found.length === 0 ? 'not' : 'more than once'} in ${r.id}`)
  return found[0]!
}

/**
 * The mole ratio as two steps of a chain, from the substance she has to the substance she wants:
 * chainTask('0.450', ...moleRatio(r, 'N2', 'NH3')) is 0.450 × 2 ÷ 1. Coefficients are counted, so they never limit figures.
 */
export function moleRatio(r: ChemReaction, have: string | ChemSpecies, want: string | ChemSpecies): [Step<'*'>, Step<'/'>] {
  const of = (s: string | ChemSpecies) => counted((typeof s === 'string' ? speciesIn(r, s) : s).coefficient)
  return [
    ['*', of(want)],
    ['/', of(have)],
  ]
}

/**
 * The name a sentence uses, in lower case: 'iron(III) oxide', 'oxygen gas', 'propane', 'ammonium ion'. A compound in water is
 * named as chapter 11 names it there: HCl(aq) is hydrochloric acid. Throws when the app has no name for the formula.
 */
export function nameOf(s: Pick<ChemSpecies, 'formula' | 'state'>): string {
  if (s.formula.includes('^')) {
    const ion = ionByFormula(s.formula)
    if (!ion) throw new Error(`chemistry: no name for the ion ${s.formula}`)
    return `${ion.name} ion`
  }
  // The nomenclature engine names inorganic compounds only; chapter 10's table names glucose, octane and the like.
  const known = SUBSTANCES.find((row) => row.key === s.formula && row.kind === 'molecular')
  if (known) return known.name
  return speciesName({ formula: s.formula, state: s.state ?? 's' })
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

export interface EquationOptions {
  /** 'skeleton' leaves every coefficient out, for a part that asks her to balance it. */
  form?: 'balanced' | 'skeleton'
  /** Default true. */
  states?: boolean
  /** '⇌' for a reaction that runs both ways. */
  arrow?: '→' | '⇌'
}

/** The equation in plain text: '4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)'. */
export function equationText(r: ChemReaction, options: EquationOptions = {}): string {
  const { form = 'balanced', states = true, arrow = '→' } = options
  const side = (list: readonly ChemSpecies[]) =>
    list
      .map((s) => {
        const lead = form === 'skeleton' || s.coefficient === 1 ? '' : String(s.coefficient)
        return `${lead}${formulaDisplay(s.formula)}${states && s.state ? `(${s.state})` : ''}`
      })
      .join(' + ')
  return `${side(reactantsOf(r))} ${arrow} ${side(productsOf(r))}`
}
