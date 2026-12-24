/** ks.ksp: from a measured solubility to Ksp, by way of the exponents and the ion that comes two to a formula unit. */
import { readFormulaText } from '@/content/chemistry/masses'
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { about, allClear, clean, clearPart, conc, concTex, fullTex, KSP, kspTex, onEdge, POWER_HINT, productOf, show, SOLIDS, two, TWO, twoTex, type Solid } from './solids'

const TELLINGS = [
  (x: Solid, s: string) => `In a lab, a class measured how much ${x.name}, ${show(x.formula)}, dissolves in pure water. The solubility came out as $${s}$ mol/L.`,
  (x: Solid, s: string) => `A class stirred solid ${x.name}, ${show(x.formula)}, into pure water until no more of it dissolved. In each liter, $${s}$ mol of it had dissolved.`,
  (x: Solid, s: string) => `Pure water stood over solid ${x.name}, ${show(x.formula)}, for several days. Then a class measured its solubility: $${s}$ mol/L.`,
] as const

const charge = (ion: string): number => Math.abs(readFormulaText(ion).charge)

export function kspDraft(solid: Solid, s: number, telling = 0): PartsDraft {
  const { m, x, cation, anion } = solid
  const three = m + x === 3
  const [paired, single] = m === 2 ? [cation, anion] : [anion, cation]
  const [cat, an] = [clean(m * s), clean(x * s)]
  const ksp = productOf(solid, cat, an)
  const [ca, aa] = [conc(cation), conc(anion)]
  const name = show(solid.formula)
  const parts: Part[] = [
    clearPart(
      {
        id: 'a',
        label: 'Exponents in Ksp',
        ask: `$${KSP}$ is a product of the two ion concentrations, each with an exponent. Which exponent belongs on each one?`,
        kind: 'boxes',
        answer: `${m}; ${x}`,
        boxes: [
          { id: 'cation', label: `Exponent on ${ca}` },
          { id: 'anion', label: `Exponent on ${aa}` },
        ],
        layout: 'row',
        hint: 'Type a whole number in each box.',
        nudge: 'Write down what happens when one formula unit of the solid dissolves. Which ions come out, and how many of each?',
        ruleCard: 'ks-ksp',
        reveal: [`One ${name} gives ${m === 2 ? 'two' : 'one'} ${show(cation)} and ${x === 2 ? 'two' : 'one'} ${show(anion)}.`, `$${KSP} = ${kspTex(solid)}$`],
        wrongNote: 'Take the formula apart into its ions. The exponent of an ion is the number of them in one formula unit.',
      },
      [
        { id: 'ks_no_powers', answer: '1; 1', witness: `You left both exponents at one. Look at how many ions of each kind one ${name} gives.` },
        { id: 'ks_charge_as_exponent', answer: `${charge(cation)}; ${charge(anion)}`, witness: `Those are the sizes of the charges on ${show(cation)} and ${show(anion)}. The exponents count ions, not charge.` },
      ],
    ),
  ]
  if (three) {
    parts.push(
      clearPart(
        {
          id: 'b',
          label: conc(paired),
          ask: `What is ${conc(paired)} in this solution? Round to two significant figures.`,
          kind: 'decimal',
          ...TWO,
          ...about(2 * s),
          unit: 'mol/L',
          hint: POWER_HINT,
          nudge: `Every formula unit that dissolves sets ions free. How many ${show(paired)} does each one give?`,
          ruleCard: 'ks-ksp',
          reveal: [`Each ${name} gives two ${show(paired)}.`, `$2 \\times ${twoTex(s)} = ${fullTex(2 * s)}$ mol/L${Number((2 * s).toPrecision(2)) === clean(2 * s) ? '' : `, which rounds to $${twoTex(2 * s)}$ mol/L`}`],
          wrongNote: 'Start from the solubility of the solid, and count the ions of this kind in its formula.',
        },
        [
          { id: 'ks_ion_ratio_missing', ...about(s), given: true, witness: `That is the solubility of the solid itself. One ${name} gives more than one ${show(paired)}.` },
          { id: 'ks_ion_halved', ...about(s / 2), witness: `You divided the solubility by two. That would mean less ${show(paired)} than dissolved solid.` },
        ],
      ),
    )
  }
  const pair = m === 2 ? `(${fullTex(cat)})^{2}(${twoTex(s)})` : `(${twoTex(s)})(${fullTex(an)})^{2}`
  parts.push(
    clearPart(
      {
        id: three ? 'c' : 'b',
        label: 'Ksp',
        ask: `Find $${KSP}$ from this solubility, to two significant figures.`,
        kind: 'decimal',
        ...TWO,
        ...about(ksp),
        hint: `${POWER_HINT} Ksp is written without a unit.`,
        nudge: 'You have the form with its exponents. What is the concentration of each ion?',
        ruleCard: 'ks-ksp',
        reveal: three
          ? [`$${concTex(single)} = ${twoTex(s)}$ mol/L and $${concTex(paired)} = ${fullTex(2 * s)}$ mol/L`, `$${KSP} = ${pair} ${equal(ksp)} ${twoTex(ksp)}$`]
          : [`Both ions have the concentration $${twoTex(s)}$ mol/L.`, `$${KSP} = (${twoTex(s)})(${twoTex(s)}) ${equal(ksp)} ${twoTex(ksp)}$`],
        wrongNote: 'Put the concentration of each ion into the form from the first part. The exponent works on the whole concentration.',
      },
      [
        three && { id: 'ks_ion_ratio_missing', ...about(s ** 3), witness: `You used the solubility for both ions. One ${name} gives two ${show(paired)}, so ${conc(paired)} is not equal to the solubility.` },
        three && { id: 'ks_no_powers', ...about(2 * s * s), witness: `You multiplied the two concentrations, but the exponent on ${conc(paired)} never came in.` },
        three && { id: 'ks_coefficient_outside', ...about(2 * s ** 3), witness: 'You used the two of the doubled ion only once. It is a part of the concentration, so the exponent works on it as well.' },
        { id: 'ks_ions_added', ...about(cat + an), witness: 'You added the two ion concentrations. A solubility product multiplies them.' },
      ],
    ),
  )
  return {
    title: 'Ksp from solubility',
    prompt: TELLINGS[telling % TELLINGS.length]!(solid, twoTex(s)),
    parts,
    // Two parts or three would tell her whether an ion comes twice.
    countAfter: 'a',
    params: { solid: solid.formula, s, variant: three ? 'three ions' : 'two ions' },
  }
}

const equal = (x: number): string => (Number(x.toPrecision(2)) === x ? '=' : '\\approx')

// --- the draw ------------------------------------------------------------------------------------------------

/** Every two-figure solubility that gives a Ksp within a factor of 2 of the table, and the same one from a rounded ion. */
function measured(solid: Solid): number[] {
  const near = (solid.ksp / (solid.m ** solid.m * solid.x ** solid.x)) ** (1 / (solid.m + solid.x))
  const size = Math.floor(Math.log10(near))
  const out: number[] = []
  for (const e of [size - 1, size, size + 1]) {
    for (let d = 10; d <= 99; d++) {
      const s = Number(`${d}e${e - 1}`)
      const ksp = productOf(solid, solid.m * s, solid.x * s)
      const rounded = productOf(solid, Number((solid.m * s).toPrecision(2)), Number((solid.x * s).toPrecision(2)))
      if (ksp < solid.ksp / 2 || ksp > solid.ksp * 2 || onEdge(ksp) || two(ksp) !== two(rounded)) continue
      out.push(s)
    }
  }
  return out
}
const POOL: ReadonlyMap<Solid, readonly number[]> = new Map(SOLIDS.map((x) => [x, measured(x)]))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [m, x] = planOf(seed, { '1 1': 30, '1 2': 50, '2 1': 20 }).split(' ').map(Number)
  const solid = rng.pick(SOLIDS.filter((s) => s.m === m && s.x === x))
  const draft = kspDraft(solid, rng.pick(POOL.get(solid)!), rng.int(0, TELLINGS.length - 1))
  return allClear(draft.parts) ? draft : null
}

export const KSP_FROM_S: PartsTemplate = {
  id: 'ks.ksp',
  title: 'Ksp from solubility',
  description: 'Take a solid apart into its ions, find their concentrations from a measured solubility, and work out Ksp.',
  draw,
}
