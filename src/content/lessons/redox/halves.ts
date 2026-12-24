/** Half-reactions: main element, oxygen with water, hydrogen with H⁺, charge with electrons; and two of them joined. */
import { formulaDisplay } from '@/engine'
import { atomCounts, readFormulaText } from '@/content/chemistry/masses'
import { gcd, lcm } from '@/content/parts/format'

export interface Change {
  from: string
  to: string
  /** The element whose number changes. */
  element: string
}

/** A balanced half-reaction, for the lowest whole-number coefficients. */
export interface Half extends Change {
  /** Coefficients of the two main species. */
  left: number
  right: number
  /** Water on the right; negative when it goes in on the left. */
  water: number
  /** H⁺ on the left; negative when it comes out on the right. */
  acid: number
  /** Electrons on the left; negative when they come out on the right. */
  electrons: number
}

export const chargeOf = (formula: string): number => readFormulaText(formula).charge
export const atomsIn = (formula: string, symbol: string): number => atomCounts(formula).get(symbol) ?? 0
export const show = formulaDisplay

const change = (from: string, to: string, element: string): Change => ({ from, to, element })

export const REDUCTIONS: readonly Change[] = [
  change('MnO4^-', 'Mn^2+', 'Mn'),
  change('Cr2O7^2-', 'Cr^3+', 'Cr'),
  change('NO3^-', 'NO', 'N'),
  change('NO3^-', 'NO2', 'N'),
  change('MnO2', 'Mn^2+', 'Mn'),
  change('ClO3^-', 'Cl^-', 'Cl'),
  change('BrO3^-', 'Br^-', 'Br'),
  change('PbO2', 'Pb^2+', 'Pb'),
]
export const OXIDATIONS: readonly Change[] = [
  change('Fe^2+', 'Fe^3+', 'Fe'),
  change('Sn^2+', 'Sn^4+', 'Sn'),
  change('I^-', 'I2', 'I'),
  change('Cu', 'Cu^2+', 'Cu'),
  change('Zn', 'Zn^2+', 'Zn'),
  change('Ag', 'Ag^+', 'Ag'),
  change('C2O4^2-', 'CO2', 'C'),
  change('SO2', 'SO4^2-', 'S'),
  change('H2S', 'S', 'S'),
  change('H2O2', 'O2', 'O'),
]
export const BASE_REDUCTION = change('MnO4^-', 'MnO2', 'Mn')
export const BASE_OXIDATIONS: readonly Change[] = [change('I^-', 'I2', 'I'), change('SO3^2-', 'SO4^2-', 'S'), change('NO2^-', 'NO3^-', 'N'), change('CN^-', 'CNO^-', 'C')]

export function halfOf(c: Change): Half {
  const [a, b] = [atomsIn(c.from, c.element), atomsIn(c.to, c.element)]
  const atoms = lcm(a, b)
  const [left, right] = [atoms / a, atoms / b]
  // In the half that frees O₂ the oxygen is the main element, and it is balanced already.
  const water = left * atomsIn(c.from, 'O') - right * atomsIn(c.to, 'O')
  const acid = 2 * water + right * atomsIn(c.to, 'H') - left * atomsIn(c.from, 'H')
  const electrons = left * chargeOf(c.from) + acid - right * chargeOf(c.to)
  return { ...c, left, right, water, acid, electrons }
}

const term = (n: number, species: string): string => `${n === 1 ? '' : n}${species}`

/** "MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O" */
export function halfText(h: Half): string {
  const side = (main: string, sign: 1 | -1) =>
    [main, ...([[-h.water, 'H₂O'], [h.acid, 'H⁺'], [h.electrons, 'e⁻']] as const).flatMap(([n, s]) => (n * sign > 0 ? [term(n * sign, s)] : []))].join(' + ')
  return `${side(term(h.left, show(h.from)), 1)} → ${side(term(h.right, show(h.to)), -1)}`
}

export interface Term {
  formula: string
  side: 'left' | 'right'
  n: number
}

/** `r` times the reduction half and `o` times the oxidation half, added, with H⁺ (or OH⁻) and H₂O cancelled. */
export function joined(reduction: Half, oxidation: Half, r: number, o: number, base: boolean, reducerFirst = false): Term[] {
  const acid = r * reduction.acid + o * oxidation.acid
  const water = r * reduction.water + o * oxidation.water - (base ? acid : 0)
  const mains = [
    { half: reduction, times: r },
    { half: oxidation, times: o },
  ]
  if (reducerFirst) mains.reverse()
  // In base every H⁺ becomes a water, and as many OH⁻ stand on the other side.
  const [ion, ionLeft] = base ? ['OH^-', -acid] : ['H^+', acid]
  const extra = (n: number, formula: string, side: Term['side']): Term[] => (n > 0 ? [{ formula, side, n }] : [])
  return [
    ...mains.map(({ half, times }): Term => ({ formula: half.from, side: 'left', n: times * half.left })),
    ...extra(ionLeft, ion, 'left'),
    ...extra(-water, 'H2O', 'left'),
    ...mains.map(({ half, times }): Term => ({ formula: half.to, side: 'right', n: times * half.right })),
    ...extra(-ionLeft, ion, 'right'),
    ...extra(water, 'H2O', 'right'),
  ]
}

/** How often each half is taken so that the electrons match. */
export function multipliers(reduction: Half, oxidation: Half): [number, number] {
  const total = lcm(reduction.electrons, -oxidation.electrons)
  return [total / reduction.electrons, total / -oxidation.electrons]
}

/** The balanced equation in lowest whole numbers. */
export function balanced(reduction: Half, oxidation: Half, base: boolean, reducerFirst = false): Term[] {
  const terms = joined(reduction, oxidation, ...multipliers(reduction, oxidation), base, reducerFirst)
  const factor = terms.reduce((g, t) => gcd(g, t.n), 0)
  return terms.map((t) => ({ ...t, n: t.n / factor }))
}

const sideText = (terms: readonly Term[], side: Term['side'], skeleton: boolean) =>
  terms
    .filter((t) => t.side === side)
    .map((t) => term(skeleton ? 1 : t.n, show(t.formula)))
    .join(' + ')
export const equationOf = (terms: readonly Term[], skeleton = false): string => `${sideText(terms, 'left', skeleton)} → ${sideText(terms, 'right', skeleton)}`

/** An equation that keeps its H⁺ and its H₂O. Without them two different sets of coefficients can balance it. */
export const keepsBoth = (terms: readonly Term[]): boolean => terms.length === 6

const halogen = (c: Change) => /^(?:Cl|Br|I)$/.test(c.element)

/**
 * The pairs for ox.balance in acid. H₂O₂ is left out: with it the balance is not unique. Ag does not go with ClO₃⁻ or BrO₃⁻:
 * Ag⁺ and the Cl⁻ or Br⁻ that form would not stay in solution together.
 */
export const ACID_PAIRS: readonly (readonly [Change, Change])[] = REDUCTIONS.flatMap((r) =>
  OXIDATIONS.filter((o) => o.from !== 'H2O2' && !(halogen(r) && halogen(o)) && !(o.element === 'Ag' && (r.to === 'NO2' || halogen(r))))
    .filter((o) => keepsBoth(balanced(halfOf(r), halfOf(o), false)))
    .map((o) => [r, o] as const),
)
