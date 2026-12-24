/** ks.solubility: how much dissolves in pure water, how much beside an ion that is there already, and what else would do that. */
import type { CalcPanels } from '@/shared/types'
import { planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { about, allClear, clean, clearPart, conc, concTex, KSP, kspGiven, kspTex, onEdge, POWER_HINT, pure, show, solidOf, TWO, two, twoTex, type Solid } from './solids'

/** Soluble compounds, with the ions they give. */
const IONS: Readonly<Record<string, readonly [string, string]>> = {
  NaCl: ['Na', 'Cl'], KCl: ['K', 'Cl'], MgCl2: ['Mg', 'Cl'], CaCl2: ['Ca', 'Cl'], BaCl2: ['Ba', 'Cl'],
  NaBr: ['Na', 'Br'], KBr: ['K', 'Br'], NaI: ['Na', 'I'], KI: ['K', 'I'], NaF: ['Na', 'F'], KF: ['K', 'F'],
  Na2SO4: ['Na', 'SO4'], K2SO4: ['K', 'SO4'], NaOH: ['Na', 'OH'], KOH: ['K', 'OH'], K2CrO4: ['K', 'CrO4'], Na2CrO4: ['Na', 'CrO4'],
  AgNO3: ['Ag', 'NO3'], 'Ba(NO3)2': ['Ba', 'NO3'], 'Sr(NO3)2': ['Sr', 'NO3'], 'Ca(NO3)2': ['Ca', 'NO3'], 'Mg(NO3)2': ['Mg', 'NO3'],
}

/** Dissolved in the second beaker: one of the shared ion to a formula unit. */
export const SOURCES: Readonly<Record<string, readonly string[]>> = {
  AgCl: ['NaCl', 'KCl'],
  AgBr: ['NaBr', 'KBr'],
  BaSO4: ['Na2SO4', 'K2SO4'],
  SrSO4: ['Na2SO4', 'K2SO4'],
  CaF2: ['NaF', 'KF'],
  PbI2: ['NaI', 'KI'],
  PbCl2: ['NaCl', 'KCl'],
  'Mg(OH)2': ['NaOH', 'KOH'],
  Ag2CrO4: ['AgNO3'],
}

export interface ChoiceSet {
  show: readonly [string, string, string]
  /** The solids it is shown for, and how often. Exactly one of the three shares an ion with each, and it is not the same one for all. */
  for: Readonly<Record<string, number>>
}
/**
 * The compounds of the last part. Whoever knows only the three names must not know the right one, so every set serves solids
 * with different answers, and no answer is right in more than half of its problems. The other two compounds make no solid with
 * the ions of this one either: they really do not hold it back.
 *
 * PbSO₄ and CaCO₃ are not here. The only compounds that leave them alone and could stand beside a right one are those like
 * KNO₃, which are never right. Pb(NO₃)₂ is not among the choices, because in a set that has it for a lead compound, no other
 * answer is possible.
 */
export const SETS: readonly ChoiceSet[] = [
  { show: ['KCl', 'Ba(NO3)2', 'Ca(NO3)2'], for: { PbCl2: 2, AgCl: 1, BaSO4: 3, CaF2: 1 } },
  { show: ['KCl', 'Sr(NO3)2', 'Mg(NO3)2'], for: { PbCl2: 3, AgCl: 1, SrSO4: 3, 'Mg(OH)2': 1 } },
  { show: ['CaCl2', 'Ba(NO3)2', 'Mg(NO3)2'], for: { PbCl2: 2, AgCl: 1, BaSO4: 2, 'Mg(OH)2': 1 } },
  { show: ['MgCl2', 'Sr(NO3)2', 'Mg(NO3)2'], for: { PbCl2: 2, AgCl: 1, SrSO4: 3 } },
  { show: ['KBr', 'Ba(NO3)2', 'Ca(NO3)2'], for: { AgBr: 3, BaSO4: 2, CaF2: 2 } },
  { show: ['KBr', 'Sr(NO3)2', 'Mg(NO3)2'], for: { AgBr: 3, SrSO4: 3, 'Mg(OH)2': 1 } },
  { show: ['KI', 'Ba(NO3)2', 'Ca(NO3)2'], for: { PbI2: 3, BaSO4: 2, CaF2: 2 } },
  { show: ['KI', 'Sr(NO3)2', 'Mg(NO3)2'], for: { PbI2: 4, SrSO4: 3, 'Mg(OH)2': 1 } },
  { show: ['KI', 'Ba(NO3)2', 'Mg(NO3)2'], for: { PbI2: 2, BaSO4: 1, 'Mg(OH)2': 1 } },
  { show: ['AgNO3', 'KF', 'Ba(NO3)2'], for: { AgCl: 2, AgBr: 1, CaF2: 3 } },
  { show: ['AgNO3', 'Ba(NO3)2', 'Ca(NO3)2'], for: { AgCl: 1, AgBr: 2, CaF2: 3 } },
  { show: ['KCl', 'KF', 'Ba(NO3)2'], for: { AgCl: 2, CaF2: 2 } },
  { show: ['K2CrO4', 'Ca(NO3)2', 'Mg(NO3)2'], for: { Ag2CrO4: 6, 'Mg(OH)2': 6 } },
  { show: ['CaCl2', 'BaCl2', 'KI'], for: { BaSO4: 2, CaF2: 2 } },
  { show: ['KBr', 'KOH', 'Ba(NO3)2'], for: { BaSO4: 2, 'Mg(OH)2': 2 } },
  { show: ['KCl', 'MgCl2', 'K2SO4'], for: { BaSO4: 1, SrSO4: 1, 'Mg(OH)2': 2 } },
]
/** Half of the problems have the sodium compounds instead. */
const withSodium = (f: string): string => f.replace(/^K(?=[A-Z2])/, 'Na')

/** How often each solid comes up: as often as the sets need it. */
export const SHARES: Readonly<Record<string, number>> = Object.fromEntries(
  Object.keys(SOURCES).map((f) => [f, SETS.reduce((sum, set) => sum + (set.for[f] ?? 0), 0)]),
)

/** The one of the three that shares an ion with the solid, then the other two. */
export function helperFirst(solid: Solid, three: readonly string[]): [string, string, string] {
  const own = [solid.cation, solid.anion].map((ion) => ion.split('^')[0]!)
  const helps = three.filter((f) => IONS[f]!.some((ion) => own.includes(ion)))
  if (helps.length !== 1) throw new Error(`${solid.formula}: ${helps.length} of ${three.join(', ')} share an ion with it`)
  return [helps[0]!, ...three.filter((f) => f !== helps[0])] as [string, string, string]
}

/** The ion that is there already, and how many of it Ksp counts. */
const sharedOf = (solid: Solid) => (solid.m === 2 ? { ion: solid.cation, other: solid.anion, n: 2 } : { ion: solid.anion, other: solid.cation, n: solid.x })

export interface Beakers {
  source: string
  /** mol/L of the source, and so of the shared ion. */
  strength: number
  /** The compounds of the last part, in the order shown; the first of `triple` is the one that helps. */
  triple: readonly [string, string, string]
  shown: readonly string[]
}

const TELLINGS = [
  (x: string, f: string, sol: string) => `One beaker holds pure water, and another holds ${sol}. Solid ${x}, ${f}, is stirred into both until no more of it dissolves.`,
  (x: string, f: string, sol: string) => `You stir solid ${x}, ${f}, into two beakers until no more of it dissolves. The first beaker holds pure water. The second holds ${sol}.`,
  (x: string, f: string, sol: string) => `Solid ${x}, ${f}, sits at the bottom of two beakers, and as much of it as possible has dissolved. One beaker holds pure water, the other ${sol}.`,
] as const

function rootCalc(solid: Solid, s: number): CalcPanels {
  const three = solid.m + solid.x === 3
  const [digits, exponent] = solid.ksp.toExponential(1).split('e-') as [string, string]
  const shows = `It shows the solubility, about ${two(s).replace(' x 10^-', 'ᴇ−')}.`
  const ti = `${digits} 2nd , (EE) (−) ${exponent}`
  const ns = `${digits} EE (−) ${exponent}`
  return three
    ? {
        ti84: [{ title: 'Take the cube root', keys: `MATH → 4:³√( → ${ti} ÷ 4 ) → ENTER`, why: shows, caution: 'Divide by the 4 inside the parentheses, before the root is taken.' }],
        nspire: [{ title: 'Take the cube root', keys: `( ${ns} ÷ 4 ) ^ ( 1 ÷ 3 ) → ctrl enter`, why: `The power one third is the cube root. ${shows}`, caution: 'Keep both pairs of parentheses.' }],
      }
    : {
        ti84: [{ title: 'Take the square root', keys: `2nd x² (√) ${ti} ) → ENTER`, why: shows }],
        nspire: [{ title: 'Take the square root', keys: `ctrl x² (√) ${ns} → ctrl enter`, why: shows }],
      }
}

export function solubilityDraft(solid: Solid, { source, strength, triple, shown }: Beakers, telling = 0): PartsDraft {
  const three = solid.m + solid.x === 3
  const name = show(solid.formula)
  const { ion, other, n } = sharedOf(solid)
  const s = clean(pure(solid))
  const beside = clean(solid.ksp / strength ** n)
  const [helper, ...idle] = triple
  const text = show(source)
  const solution = `$${twoTex(strength)}$ mol/L ${text} solution`
  const [paired, single] = solid.m === 2 ? [solid.cation, solid.anion] : [solid.anion, solid.cation]
  const cube = (inside: string) => `\\sqrt[3]{${inside}}`
  const fromHelper = IONS[helper]!.find((i) => [solid.cation, solid.anion].some((full) => full.split('^')[0] === i))!
  const helperIon = [solid.cation, solid.anion].find((full) => full.split('^')[0] === fromHelper)!
  return {
    title: 'Two beakers, one solid',
    prompt: `${TELLINGS[telling % TELLINGS.length]!(solid.name, name, `a ${solution}`)} ${text} dissolves completely, so that beaker has ${show(ion)} in it from the start.`,
    givens: [kspGiven(solid)],
    parts: [
      clearPart(
        {
          id: 'a',
          label: 'Solubility in pure water',
          ask: `How much ${name} dissolves in pure water? Round to two significant figures.`,
          kind: 'decimal',
          ...TWO,
          ...about(s),
          unit: 'mol/L',
          hint: POWER_HINT,
          nudge: 'Call the solubility s. Write the concentration of each ion with s, and put both into the form of Ksp.',
          ruleCard: 'ks-solubility',
          reveal: three
            ? [`$${concTex(single)} = s$ and $${concTex(paired)} = 2s$, so $${KSP} = ${kspTex(solid)} = 4s^3$.`, `$s = ${cube(`\\frac{${twoTex(solid.ksp)}}{4}`)} \\approx ${twoTex(s)}$ mol/L`]
            : [`Both ions have the concentration $s$, so $${KSP} = ${kspTex(solid)} = s^2$.`, `$s = \\sqrt{${twoTex(solid.ksp)}} \\approx ${twoTex(s)}$ mol/L`],
          wrongNote: `Write $${KSP}$ with s in the place of each ion concentration first. Which power of s stands there, and with which number in front?`,
        },
        [
          three && { id: 'ks_square_root_always', ...about(Math.sqrt(solid.ksp)), witness: `You took the square root of Ksp. That works when a solid gives two ions. Count the ions that one ${name} gives.` },
          three && { id: 'ks_four_forgotten', ...about(Math.cbrt(solid.ksp)), witness: `You took the cube root of Ksp as it stands. But ${conc(paired)} is not s.` },
          three && { id: 'ks_coefficient_outside', ...about(Math.cbrt(solid.ksp / 2)), witness: `You divided Ksp by two before the root. The two of ${conc(paired)} is a part of the concentration, so the exponent works on it as well.` },
          three && { id: 'ks_four_outside_root', ...about(Math.cbrt(solid.ksp) / 4), witness: 'You took the cube root first and divided by four afterward. The division belongs inside the root.' },
          { id: 'ks_halved', ...about(solid.ksp / (solid.m + solid.x)), witness: 'You divided Ksp by the number of ions. Ksp is a product of concentrations, not a sum, so a division does not undo it.' },
        ],
      ),
      clearPart(
        {
          id: 'b',
          label: `Solubility in the ${text} solution`,
          ask: `How much ${name} dissolves in the ${text} solution? Count only the ${show(ion)} that comes from ${text}, because ${name} adds next to none. Round to two significant figures.`,
          kind: 'decimal',
          ...TWO,
          ...about(beside),
          unit: 'mol/L',
          hint: POWER_HINT,
          nudge: `${conc(ion)} is known in this beaker. Which concentration tells you how much ${name} has dissolved?`,
          ruleCard: 'ks-common',
          reveal: [
            `$${concTex(ion)} = ${twoTex(strength)}$ mol/L from the ${text}. Each ${name} that dissolves gives one ${show(other)}, so $${concTex(other)} = s$.`,
            `$s = \\frac{${KSP}}{${concTex(ion)}${n === 1 ? '' : '^2'}} = \\frac{${twoTex(solid.ksp)}}{${n === 1 ? twoTex(strength) : `(${twoTex(strength)})^2`}} ${Number(beside.toPrecision(2)) === beside ? '=' : '\\approx'} ${twoTex(beside)}$ mol/L`,
          ],
          wrongNote: `Put ${conc(ion)} into the form of Ksp, with its exponent, and solve for the other ion.`,
        },
        [
          { id: 'ks_common_ion_ignored', ...about(s), witness: `That is the solubility in pure water. In this beaker there is ${show(ion)} before any ${name} dissolves.` },
          n === 2 && { id: 'ks_no_powers', ...about(solid.ksp / strength), witness: `You divided by ${conc(ion)} once. Look at its exponent in Ksp.` },
          n === 2 && { id: 'ks_known_ion_doubled', ...about(solid.ksp / (2 * strength) ** 2), witness: `You doubled the ${show(ion)} of the ${text} solution. Its concentration is known already: one ${text} gives one ${show(ion)}.` },
        ],
      ),
      clearPart(
        {
          id: 'c',
          label: 'Another one that would do it',
          ask: `Which of these, dissolved in the water first, would also hold ${name} back?`,
          kind: 'choice',
          answer: helper,
          choices: shown.map((f) => ({ id: f, text: show(f) })),
          layout: 'row',
          nudge: `Take each one apart into its ions, and compare them with the ions of ${name}.`,
          ruleCard: 'ks-common',
          reveal: [`${show(helper)} gives ${show(helperIon)}, and that is an ion of ${name}. ${show(idle[0]!)} and ${show(idle[1]!)} share no ion with ${name}.`],
          wrongNote: `Look for an ion that ${name} gives as well.`,
        },
        idle.map((f) => ({ id: 'ks_no_shared_ion' as const, answer: f, witness: `${show(f)} gives neither ${show(solid.cation)} nor ${show(solid.anion)}, so it does not crowd ${name} out.` })),
      ),
    ],
    calc: rootCalc(solid, s),
    params: { solid: solid.formula, source, strength, variant: three ? 'three ions' : 'two ions' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const STRENGTHS = [0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]
/** Lead chloride dissolves well enough that only a strong solution holds it back cleanly. */
const STRONG = [0.5, 0.6, 0.7, 0.8, 0.9]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const solid = solidOf(planOf(mixSeed(seed, 0x50), SHARES))
  const { n } = sharedOf(solid)
  const strengths = (solid.formula === 'PbCl2' ? STRONG : STRENGTHS).filter((c) => pure(solid) < 0.05 * c && !onEdge(solid.ksp / c ** n))
  const set = rng.pick(SETS.flatMap((x) => Array.from({ length: x.for[solid.formula] ?? 0 }, () => x)))
  const sodium = rng.next() < 0.5
  const triple = helperFirst(solid, set.show.map((f) => (sodium ? withSodium(f) : f)))
  const source = rng.pick(SOURCES[solid.formula]!.filter((f) => f !== triple[0]))
  const draft = solubilityDraft(solid, { source, strength: rng.pick(strengths), triple, shown: rng.shuffle([...triple]) }, rng.int(0, TELLINGS.length - 1))
  return allClear(draft.parts) ? draft : null
}

export const SOLUBILITY: PartsTemplate = {
  id: 'ks.solubility',
  title: 'Solubility from Ksp',
  description: 'Find how much of a solid dissolves in pure water, and how much in a solution that shares an ion with it.',
  draw,
}
