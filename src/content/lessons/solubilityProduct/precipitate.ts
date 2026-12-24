/** ks.precipitate: two solutions are mixed; each ion after the dilution, Q, and whether a solid forms. */
import { makePart, planOf, type PartBase } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { about, allClear, clean, clearPart, conc, KSP, kspGiven, kspTex, onEdge, POWER_HINT, productOf, show, SOLIDS, TWO, twoTex, type Solid } from './solids'

/** The solutions that bring the two ions, one wanted ion to a formula unit. */
export const BROUGHT_BY: Readonly<Record<string, readonly [readonly string[], readonly string[]]>> = {
  AgCl: [['AgNO3'], ['NaCl', 'KCl']],
  AgBr: [['AgNO3'], ['NaBr', 'KBr']],
  BaSO4: [['BaCl2', 'Ba(NO3)2'], ['Na2SO4', 'K2SO4']],
  SrSO4: [['Sr(NO3)2'], ['Na2SO4', 'K2SO4']],
  PbSO4: [['Pb(NO3)2'], ['Na2SO4', 'K2SO4']],
  CaCO3: [['CaCl2', 'Ca(NO3)2'], ['Na2CO3', 'K2CO3']],
  CaF2: [['CaCl2', 'Ca(NO3)2'], ['NaF', 'KF']],
  PbI2: [['Pb(NO3)2'], ['KI', 'NaI']],
  PbCl2: [['Pb(NO3)2'], ['NaCl', 'KCl']],
  'Mg(OH)2': [['MgCl2', 'Mg(NO3)2'], ['NaOH', 'KOH']],
  Ag2CrO4: [['AgNO3'], ['K2CrO4', 'Na2CrO4']],
}

export interface Poured {
  formula: string
  /** mL. */
  volume: number
  /** mol/L in its bottle. */
  strength: number
}

const TELLINGS = [
  (a: string, b: string, x: string) => `You mix ${a} with ${b}. The volumes add. If a solid forms, it is ${x}.`,
  (a: string, b: string, x: string) => `Two solutions go into one beaker: ${a} and ${b}. The volumes add, and you want to know whether solid ${x} forms.`,
  (a: string, b: string, x: string) => `A beaker holds ${a}. You pour in ${b}, and the volumes add. The only solid that could form is ${x}.`,
] as const

export function precipitateDraft(solid: Solid, cation: Poured, anion: Poured, telling = 0): PartsDraft {
  const all = cation.volume + anion.volume
  const name = show(solid.formula)
  const mixed = (p: Poured) => clean((p.strength * p.volume) / all)
  const [c, a] = [mixed(cation), mixed(anion)]
  const q = productOf(solid, c, a)
  const forms = q > solid.ksp
  const pour = (p: Poured) => `$${p.volume}$ mL of $${twoTex(p.strength)}$ mol/L ${show(p.formula)}`
  const same = Number(q.toPrecision(2)) === q ? '=' : '\\approx'
  const exponent = (n: number) => (n === 1 ? '' : '^2')
  const sq = solid.m === 2 ? { ion: solid.cation, value: productOf(solid, 2 * c, a) } : { ion: solid.anion, value: productOf(solid, c, 2 * a) }
  const three = solid.m + solid.x === 3

  const dilution = (id: 'a' | 'b', ion: string, count: number, own: Poured, other: Poured): Part => {
    const base: PartBase = {
      id,
      label: `${conc(ion)} after mixing`,
      ask: id === 'a' ? `Right after mixing, before any solid can form, what is ${conc(ion)}? Round to two significant figures.` : `And what is ${conc(ion)} at that moment? Round to two significant figures.`,
      kind: 'decimal',
      ...TWO,
      ...about(mixed(own)),
      unit: 'mol/L',
      hint: POWER_HINT,
      nudge: `The ${show(ion)} from one solution is now spread through all of the liquid. How much liquid is that?`,
      ruleCard: 'ks-dilution',
      reveal: [`The mixture has a volume of $${cation.volume} + ${anion.volume} = ${all}$ mL.`, `$${twoTex(own.strength)} \\times \\frac{${own.volume}}{${all}} = ${twoTex(mixed(own))}$ mol/L of ${show(ion)}`],
      wrongNote: 'Mixing dilutes both solutions. Compare the volume this ion came in with the volume it is in now.',
    }
    return clearPart(base, [
      { id: 'ks_no_dilution', ...about(own.strength), given: true, witness: `That is the concentration of the ${show(own.formula)} solution before it was mixed. The ${show(ion)} now has more liquid to spread through.` },
      { id: 'ks_wrong_volume', ...about((own.strength * other.volume) / all), witness: `You used the volume of the ${show(other.formula)} solution on top. The ${show(ion)} came in the other one.` },
      { id: 'ks_wrong_volume', ...about((own.strength * own.volume) / other.volume), witness: `You divided by the volume of the ${show(other.formula)} solution alone. The ${show(ion)} is spread through both.` },
      count === 2 && { id: 'ks_known_ion_doubled', ...about(2 * mixed(own)), witness: `You doubled it because of the two in ${name}. But this ${show(ion)} came from ${show(own.formula)}, and each of those gives one.` },
    ])
  }

  return {
    title: 'Will a solid form?',
    prompt: TELLINGS[telling % TELLINGS.length]!(pour(cation), pour(anion), name),
    givens: [kspGiven(solid)],
    parts: [
      dilution('a', solid.cation, solid.m, cation, anion),
      dilution('b', solid.anion, solid.x, anion, cation),
      clearPart(
        {
          id: 'c',
          label: 'Q',
          ask: `Find $Q$ for ${name} in this mixture, to two significant figures.`,
          kind: 'decimal',
          ...TWO,
          ...about(q),
          hint: `${POWER_HINT} Q is written without a unit.`,
          nudge: 'Q has the form of Ksp, with the concentrations you just found.',
          ruleCard: 'ks-precipitate',
          reveal: [`$Q = ${kspTex(solid)} = (${twoTex(c)})${exponent(solid.m)}(${twoTex(a)})${exponent(solid.x)} ${same} ${twoTex(q)}$`],
          wrongNote: `Write the form of $${KSP}$ for ${name} first. Which exponent does each ion have?`,
        },
        [
          three && { id: 'ks_no_powers', ...about(c * a), witness: `You multiplied the two concentrations as they stand. One of the ions comes two to a formula unit of ${name}, and Q has to show that.` },
          three && { id: 'ks_known_ion_doubled', ...about(sq.value), witness: `You doubled ${conc(sq.ion)} before you squared it. The concentration in the mixture is all of the ${show(sq.ion)} there is.` },
          three && { id: 'ks_charge_as_exponent', ...about(c ** solid.x * a ** solid.m), witness: `You put the exponent on ${conc(solid.m === 2 ? solid.anion : solid.cation)}. Look at which ion comes two to a formula unit.` },
          {
            id: 'ks_ions_added',
            ...about(c + a),
            // A sum that rounds to its larger part cannot be told from that part alone.
            witness: twoTex(clean(c + a)) === twoTex(Math.max(c, a)) ? 'That is only the size of the larger concentration. Q is a product, so the other one has to be a factor in it as well.' : 'You added the two concentrations. Q multiplies them, just as Ksp does.',
          },
        ],
      ),
      makePart(
        {
          id: 'd',
          label: 'Does a solid form?',
          ask: `Does solid ${name} form?`,
          kind: 'choice',
          answer: forms ? 'yes' : 'no',
          choices: [
            { id: 'yes', text: 'Yes' },
            { id: 'no', text: 'No' },
          ],
          layout: 'row',
          nudge: 'Ksp says how large the product of the concentrations can be in a solution that holds as much as it can. Is there more than that here, or less?',
          ruleCard: 'ks-precipitate',
          reveal: [`$Q = ${twoTex(q)}$ is ${forms ? 'greater' : 'less'} than $${KSP} = ${twoTex(solid.ksp)}$. ${forms ? `The mixture holds more than it can keep dissolved, so ${name} forms.` : `The mixture could hold even more of these ions, so no ${name} forms.`}`],
          wrongNote: 'Compare Q with Ksp. Watch the powers of ten.',
        },
        [{ id: 'ks_compare_backwards', answer: forms ? 'no' : 'yes', witness: 'Compare Q with Ksp again. The more negative a power of ten, the smaller the number.' }],
      ),
    ],
    params: { solid: solid.formula, cation: `${cation.formula} ${cation.volume} ${cation.strength}`, anion: `${anion.formula} ${anion.volume} ${anion.strength}`, q, variant: three ? 'three ions' : 'two ions' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Pairs of volumes in fifties whose shares are halves, thirds and quarters. */
const VOLUMES: readonly (readonly [number, number])[] = Array.from({ length: 8 }, (_, i) => 50 * (i + 1)).flatMap((v, _i, list) =>
  list.filter((w) => [2, 3, 4].some((d) => Number.isInteger((v * d) / (v + w)))).map((w) => [v, w] as const),
)
const DIGITS = [1.2, 1.5, 1.6, 1.8, 2, 2.4, 3, 3.2, 3.6, 4, 4.5, 4.8, 5, 6, 7.5, 8, 9]
const twoFigures = (x: number): boolean => clean(Number(x.toPrecision(2))) === x

function draw(rng: Rng, seed: number): PartsDraft | null {
  const forms = planOf(seed, { yes: 50, no: 50 }) === 'yes'
  const solid = rng.pick(SOLIDS)
  const [from, to] = BROUGHT_BY[solid.formula]!
  // About where Q would equal Ksp, so that few draws are far away from it.
  const middle = Math.log10(solid.ksp) / (solid.m + solid.x)
  const strength = () => Number(`${rng.pick(DIGITS)}e${Math.round(middle + (forms ? 0.8 : -0.4)) + rng.int(-1, 1)}`)
  for (let i = 0; i < 300; i++) {
    const [v, w] = rng.pick(VOLUMES)
    const [m, n] = [strength(), strength()]
    const [c, a] = [clean((m * v) / (v + w)), clean((n * w) / (v + w))]
    const q = productOf(solid, c, a)
    const apart = q / solid.ksp
    if (forms ? apart < 3 || apart > 1e4 : apart > 1 / 3 || apart < 1e-4) continue
    if (Math.max(m, n) > 0.5 || !twoFigures(c) || !twoFigures(a) || c === a || [m, n].some((x) => x === c || x === a) || onEdge(q)) continue
    // The kit tries 0.001 on every box as a blind guess.
    if ([c, a, q].includes(0.001)) continue
    const draft = precipitateDraft(solid, { formula: rng.pick(from), volume: v, strength: m }, { formula: rng.pick(to), volume: w, strength: n }, rng.int(0, TELLINGS.length - 1))
    if (allClear(draft.parts)) return draft
  }
  return null
}

export const PRECIPITATE: PartsTemplate = {
  id: 'ks.precipitate',
  title: 'Will a solid form?',
  description: 'Mix two solutions, find both ion concentrations after the dilution, and compare Q with Ksp.',
  draw,
}
