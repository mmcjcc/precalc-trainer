/** The table of standard reduction potentials, and what follows from two of its rows. */
import { formulaDisplay } from '@/engine'
import { fixed, lcm, pretty } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'

export interface Couple {
  /** The element: "zinc". */
  name: string
  kind: 'metal' | 'halogen' | 'hydrogen'
  /** What stands left and right of the arrow, in app text: 'Zn^2+' and 'Zn', 'Cl2' and 'Cl^-'. */
  ox: string
  red: string
  oxCount: number
  redCount: number
  electrons: number
  /** The potential in hundredths of a volt, so that sums and differences are exact. */
  e: number
}

const metal = (name: string, red: string, electrons: number, e: number): Couple => ({ name, kind: 'metal', ox: `${red}^${electrons === 1 ? '' : electrons}+`, red, oxCount: 1, redCount: 1, electrons, e })
const halogen = (name: string, symbol: string, e: number): Couple => ({ name, kind: 'halogen', ox: `${symbol}2`, red: `${symbol}^-`, oxCount: 1, redCount: 2, electrons: 2, e })

export const COUPLES: readonly Couple[] = [
  metal('magnesium', 'Mg', 2, -237),
  metal('aluminum', 'Al', 3, -166),
  metal('zinc', 'Zn', 2, -76),
  metal('chromium', 'Cr', 3, -74),
  metal('iron', 'Fe', 2, -44),
  metal('nickel', 'Ni', 2, -25),
  metal('tin', 'Sn', 2, -14),
  metal('lead', 'Pb', 2, -13),
  { name: 'hydrogen', kind: 'hydrogen', ox: 'H^+', red: 'H2', oxCount: 2, redCount: 1, electrons: 2, e: 0 },
  metal('copper', 'Cu', 2, 34),
  halogen('iodine', 'I', 54),
  metal('silver', 'Ag', 1, 80),
  halogen('bromine', 'Br', 107),
  halogen('chlorine', 'Cl', 136),
  metal('gold', 'Au', 3, 150),
]
export const METALS = COUPLES.filter((c) => c.kind === 'metal')
export const HALOGENS = COUPLES.filter((c) => c.kind === 'halogen')

/** Two rows closer than this are left out: another table may list them the other way round. */
export const apart = (a: Couple, b: Couple): boolean => Math.abs(a.e - b.e) >= 10

/** Every ordered pair of a list that is far enough apart. */
export const pairsOf = (list: readonly Couple[]): [Couple, Couple][] => list.flatMap((a) => list.filter((b) => b !== a && apart(a, b)).map((b): [Couple, Couple] => [a, b]))

export const show = formulaDisplay

/** Volts as they are typed: "-0.76". */
export const volts = (hundredths: number): string => fixed(hundredths / 100, 2)
/** Volts to read, "−0.76"; `inside` puts brackets round a negative one that follows another sign. */
export const read = (hundredths: number, inside = false): string => (inside && hundredths < 0 ? `(${pretty(volts(hundredths))})` : pretty(volts(hundredths)))
/** As the table prints it: "+0.34". */
const listed = (hundredths: number): string => `${hundredths > 0 ? '+' : ''}${read(hundredths)}`

const times = (n: number, text: string): string => `${n === 1 ? '' : n}${text}`

/** "Zn²⁺ + 2e⁻ → Zn" */
export const halfText = (c: Couple): string => `${times(c.oxCount, show(c.ox))} + ${times(c.electrons, 'e⁻')} → ${times(c.redCount, show(c.red))}`

export const TABLE_HEAD = ['Reduction', 'E° (V)']
export const tableOf = (rows: readonly Couple[]): PartsFigure => ({
  kind: 'table',
  spec: { caption: 'Standard reduction potentials', head: TABLE_HEAD, rows: rows.map((c) => [halfText(c), listed(c.e)]) },
})

/** Electrons that move in the balanced equation, and how often each half is taken for it. */
export function joined(giver: Couple, taker: Couple): { electrons: number; giver: number; taker: number } {
  const electrons = lcm(giver.electrons, taker.electrons)
  return { electrons, giver: electrons / giver.electrons, taker: electrons / taker.electrons }
}

/** The balanced equation in which `giver` hands electrons to `taker`: "Fe + 2Ag⁺ → Fe²⁺ + 2Ag". */
export function equationOf(giver: Couple, taker: Couple): string {
  const n = joined(giver, taker)
  const term = (count: number, formula: string) => times(count, show(formula))
  const gives = [term(n.giver * giver.redCount, giver.red), term(n.giver * giver.oxCount, giver.ox)]
  const takes = [term(n.taker * taker.oxCount, taker.ox), term(n.taker * taker.redCount, taker.red)]
  // The substance that is added comes first: the metal strip, or the halogen.
  const [first, second] = giver.kind === 'halogen' ? [takes, gives] : [gives, takes]
  return `${first[0]} + ${second[0]} → ${first[1]} + ${second[1]}`
}

/** The cell potential, and what the three slips make of the same two rows, in hundredths of a volt. */
export function potentials(giver: Couple, taker: Couple) {
  const n = joined(giver, taker)
  return { right: taker.e - giver.e, added: taker.e + giver.e, backwards: giver.e - taker.e, multiplied: n.taker * taker.e - n.giver * giver.e }
}
