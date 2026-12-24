/** aq.ions: does a solute split into ions in water, into how many, and how many moles of particles does that make? */
import { formulaDisplay, ionDisplay, nameOfFormula, readCompoundFormula } from '@/engine'
import { atomCounts, atomicMassList } from '@/content/chemistry/masses'
import { answerText, chainTask, counted, givenNumber } from '@/content/chemistry/measure'
import { cleanAnswer, molar, numberPart } from '@/content/lessons/stoichiometry/write'
import { across, massAgrees, massSum, near, oneOfEach } from '@/content/lessons/solutions/write'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

// ---------------------------------------------------------------------------
// Solutes
// ---------------------------------------------------------------------------

export interface Ion {
  /** "SO₄²⁻" */
  text: string
  count: number
}
export type SoluteKind = 'salt' | 'acid' | 'base' | 'weak' | 'molecule'
export interface Solute {
  formula: string
  name: string
  kind: SoluteKind
  /** What it comes apart into; empty for the ones that stay whole. */
  ions: readonly Ion[]
  polyatomic: boolean
}

/** The ions of a salt or a base, read off its formula by the naming engine. */
function ionic(formula: string, kind: 'salt' | 'base' = 'salt'): Solute {
  const read = readCompoundFormula(formula)
  if (!read.ok || read.compound.kind !== 'ionic') throw new Error(`aqueous: ${formula} is not an ionic compound`)
  const { cation, cationCount, anion, anionCount } = read.compound
  return {
    formula,
    name: nameOfFormula(formula),
    kind,
    ions: [
      { text: ionDisplay(cation), count: cationCount },
      { text: ionDisplay(anion), count: anionCount },
    ],
    polyatomic: cation.kind === 'polyatomic' || anion.kind === 'polyatomic',
  }
}

/** Soluble ones only: nitrates, chlorides, and salts of sodium, potassium and ammonium, with a few sulfates. */
export const SALTS: readonly Solute[] = [
  'NaCl', 'KBr', 'KNO3', 'NH4Cl', 'NaNO3', 'MgSO4', 'CuSO4', 'ZnSO4', 'AgNO3',
  'CaCl2', 'MgCl2', 'CuCl2', 'ZnCl2', 'AlCl3', 'FeCl3', 'MgBr2',
  'Na2SO4', 'K2SO4', '(NH4)2SO4', 'Na2CO3', 'K2CO3', 'Na3PO4', 'K3PO4', '(NH4)3PO4',
  'Mg(NO3)2', 'Ca(NO3)2', 'Cu(NO3)2', 'Zn(NO3)2', 'Al(NO3)3', 'Fe(NO3)3', 'Al2(SO4)3', 'Fe2(SO4)3',
].map((f) => ionic(f))

const STRONG: readonly Solute[] = [
  { formula: 'HCl', name: 'hydrochloric acid', kind: 'acid', ions: [{ text: 'H⁺', count: 1 }, { text: 'Cl⁻', count: 1 }], polyatomic: false },
  { formula: 'HNO3', name: 'nitric acid', kind: 'acid', ions: [{ text: 'H⁺', count: 1 }, { text: 'NO₃⁻', count: 1 }], polyatomic: true },
  ionic('NaOH', 'base'),
  ionic('KOH', 'base'),
]

const whole = (formula: string, name: string, kind: SoluteKind): Solute => ({ formula, name, kind, ions: [], polyatomic: false })
const WEAK: readonly Solute[] = [whole('CH3COOH', 'acetic acid', 'weak'), whole('NH3', 'ammonia', 'weak'), whole('HF', 'hydrofluoric acid', 'weak')]
const MOLECULES: readonly Solute[] = [whole('C6H12O6', 'glucose', 'molecule'), whole('C12H22O11', 'sucrose', 'molecule'), whole('C2H5OH', 'ethanol', 'molecule'), whole('CH3OH', 'methanol', 'molecule')]

export const SOLUTES: readonly Solute[] = [...SALTS, ...STRONG, ...WEAK, ...MOLECULES]
export function soluteOf(formula: string): Solute {
  const s = SOLUTES.find((x) => x.formula === formula)
  if (!s) throw new Error(`aqueous: ${formula} is not in the table`)
  return s
}

const particles = (s: Solute): number => s.ions.reduce((sum, i) => sum + i.count, 0)
const atomsIn = (s: Solute): number => [...atomCounts(s.formula).values()].reduce((a, b) => a + b, 0)

// ---------------------------------------------------------------------------
// The parts
// ---------------------------------------------------------------------------

const KINDS = [
  { id: 'strong', text: 'Strong electrolyte' },
  { id: 'weak', text: 'Weak electrolyte' },
  { id: 'non', text: 'Nonelectrolyte' },
]

function whyKind(s: Solute, F: string): string {
  if (s.kind === 'salt') return `${F} is made of ions already. Water pulls them apart completely, so this is a strong electrolyte.`
  if (s.kind === 'acid') return `${F} is one of the few strong acids: in water practically every molecule comes apart into ions. That makes it a strong electrolyte.`
  if (s.kind === 'base') return `${F} is a strong base: in water it comes apart into ions completely. That makes it a strong electrolyte.`
  if (s.kind === 'weak') return `${F} is a weak ${s.formula === 'NH3' ? 'base' : 'acid'}: only a few of its molecules make ions, and the rest stay whole. That makes it a weak electrolyte.`
  return `${F} is made of molecules without any ions, and it is neither an acid nor a base. The molecules drift apart but stay whole, so this is a nonelectrolyte.`
}

function kindPart(s: Solute): Part {
  const F = formulaDisplay(s.formula)
  const alcohol = s.formula.endsWith('OH')
  return makePart(
    {
      id: 'a',
      label: 'Which kind of solute?',
      ask: `What is ${s.name} when it is in water?`,
      kind: 'choice',
      layout: 'stack',
      choices: KINDS,
      answer: s.kind === 'weak' ? 'weak' : s.kind === 'molecule' ? 'non' : 'strong',
      nudge: 'Look at the formula first. Is it a salt, an acid, a base, or none of these? Then think of what is left of it once it has dissolved.',
      ruleCard: 'aq-electrolytes',
      reveal: [whyKind(s, F)],
      wrongNote: 'Decide what sort of compound the formula shows, and look that sort up on the rule card.',
    },
    s.kind === 'molecule'
      ? [
          { id: 'aq_molecule_splits', answer: 'strong', witness: `You let ${F} come apart into ions completely. ${alcohol ? 'If you took its OH for a hydroxide ion: there is no metal in front of it.' : 'There are no ions in its formula to begin with.'}` },
          { id: 'aq_molecule_splits', answer: 'weak', witness: `You let some of the ${F} come apart into ions. ${alcohol ? 'If you took its OH for the sign of a base: there is no metal in front of it.' : 'Look for an ion in its formula, or for a sign that it is an acid or a base.'}` },
        ]
      : s.kind === 'weak'
        ? [{ id: 'aq_strong_for_weak', answer: 'strong', witness: `You let every molecule of ${F} come apart. Look for ${s.formula === 'NH3' ? 'ammonia among the strong bases' : `${s.name} among the strong acids`}: it is not there.` }]
        : [{ id: 'aq_salt_stays_whole', answer: 'non', witness: `You let ${F} stay in one piece in the water, the way a sugar does.` }],
  )
}

function countPart(s: Solute): Part {
  const F = formulaDisplay(s.formula)
  const [cation, anion] = s.ions as [Ion, Ion]
  return makePart(
    {
      id: 'b',
      label: 'Ions from one formula unit',
      ask: `How many of each ion does one ${s.kind === 'acid' ? 'molecule' : 'formula unit'} of ${F} give?`,
      kind: 'boxes',
      layout: 'row',
      boxes: [
        { id: 'cation', label: cation.text },
        { id: 'anion', label: anion.text },
      ],
      answer: `${cation.count}; ${anion.count}`,
      hint: 'Type a whole number in each box.',
      nudge: 'A subscript behind an ion counts that ion. A subscript inside a polyatomic ion belongs to the ion itself.',
      ruleCard: 'aq-count',
      reveal: [`${F} → ${s.ions.map((i) => `${i.count === 1 ? '' : i.count}${i.text}`).join(' + ')}. The charges add up to zero.`],
      wrongNote: 'Check it with the charges: all the positive ones together have to cancel all the negative ones.',
    },
    s.polyatomic ? atomsForIons(s) : [],
  )
}

/** The atoms counted in place of a polyatomic ion: SO₄²⁻ in Al₂(SO₄)₃ as 12, its oxygen atoms, or as 15. */
function atomsForIons(s: Solute) {
  const out: { id: 'aq_polyatomic_split'; answer: string; witness: string }[] = []
  s.ions.forEach((ion, i) => {
    const small = ion.text.replace(/[⁰-⁹⁺⁻²³¹]/g, '')
    const atoms = [...small.matchAll(/[A-Z][a-z]?([₀-₉]*)/g)].map((m) => (m[1] ? '₀₁₂₃₄₅₆₇₈₉'.indexOf(m[1]) : 1))
    if (atoms.length < 2) return
    const boxes = (n: number) => (i === 0 ? `${n}; *` : `*; ${n}`)
    const witness = `In the box for ${ion.text} you counted atoms inside the ion, not whole ions.`
    for (const n of [Math.max(...atoms), atoms.reduce((a, b) => a + b, 0)]) if (n > 1) out.push({ id: 'aq_polyatomic_split', answer: boxes(n * ion.count), witness })
  })
  return out
}

function ionMolesPart(s: Solute, moles: string): Part {
  const F = formulaDisplay(s.formula)
  const n = particles(s)
  const task = chainTask(moles, ['*', counted(n)])
  return numberPart(
    {
      id: 'c',
      label: 'Moles of ions',
      ask: `${moles} mol of ${F} dissolves. How many moles of ions are in the water, all kinds together?`,
      unit: 'mol',
      nudge: 'You know how many ions one formula unit sets free. A mole of formula units sets free that many moles.',
      ruleCard: 'aq-count',
      reveal: [`${moles} mol × (${s.ions.map((i) => i.count).join(' + ')}) = ${answerText(task)} mol of ions`],
      wrongNote: 'Add up the ions of both kinds from one formula unit, and multiply the moles by that sum.',
    },
    task,
    [
      { id: 'aq_salt_stays_whole', value: Number(moles), witness: `You counted each ${F} as a single particle. It comes apart in the water.` },
      ...(s.polyatomic ? [{ id: 'aq_polyatomic_split' as const, task: chainTask(moles, ['*', counted(atomsIn(s))]), witness: `You counted every atom in ${F}. The atoms inside a polyatomic ion stay together.` }] : []),
    ],
    [moles],
  )
}

function moleculesPart(s: Solute, grams: string): Part {
  const F = formulaDisplay(s.formula)
  const M = molar(s.formula)
  const task = chainTask(grams, ['/', M])
  return numberPart(
    {
      id: 'b',
      label: 'Moles of dissolved particles',
      ask: `${grams} g of ${s.name} dissolves. How many moles of dissolved particles are in the water? Atomic masses in g/mol: ${atomicMassList(s.formula)}.`,
      unit: 'mol',
      nudge: 'Find the moles first. Then ask what one of these units turns into when it dissolves.',
      ruleCard: 'aq-electrolytes',
      reveal: [`Molar mass of ${F}: ${massSum(s.formula)}.`, `${grams} g ÷ ${M} g/mol = ${answerText(task)} mol of molecules, and each molecule stays one particle.`],
      wrongNote: `Add up the molar mass of ${F}, turn the grams into moles, and think about what is floating in the water.`,
    },
    task,
    [
      { id: 'aq_molecule_splits', task: chainTask(grams, ['/', M], ['*', counted(atomsIn(s))]), witness: `You multiplied by the number of atoms in ${F}, as if each molecule fell into its atoms.` },
      { id: 'mo_molar_mass_inverted', task: chainTask(grams, ['*', M]), witness: 'You multiplied the grams by the molar mass.' },
      { id: 'mo_subscripts_ignored', task: chainTask(grams, ['/', oneOfEach(s.formula)]), witness: `You counted one atom of each element for the molar mass. The small numbers in ${F} never came in.` },
    ],
  )
}

/** The amount is moles for a solute that comes apart, and grams for a molecule; a weak one is not asked how much. */
export function ionsDraft(s: Solute, amount: string, prompt = PROMPTS[0]!(s)): PartsDraft {
  const parts = [kindPart(s)]
  if (s.ions.length > 0) parts.push(countPart(s), ionMolesPart(s, amount))
  else if (s.kind === 'molecule') parts.push(moleculesPart(s, amount))
  return {
    title: 'Splitting into ions',
    prompt,
    parts,
    // One, two or three parts: how many there are would tell which kind it is.
    countAfter: 'a',
    params: { variant: s.ions.length > 0 ? 'ions' : s.kind, solute: s.formula, amount },
  }
}

const called = (s: Solute): string => `${s.name}, ${formulaDisplay(s.formula)},`
const PROMPTS: readonly ((s: Solute) => string)[] = [
  (s) => `Some ${called(s)} is stirred into a beaker of water until it has all dissolved.`,
  (s) => `A student makes a solution of ${called(s)} in water. Two wires and a small bulb will show whether the solution carries a current.`,
  (s) => `A bottle in the lab holds ${called(s)} dissolved in water.`,
  (s) => `You add ${called(s)} to water and stir until the mixture is the same all the way through.`,
]

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** The salts by what makes them worth asking: more than one of an ion, and a polyatomic ion. */
const several = (s: Solute): boolean => particles(s) > 2
const PILES = {
  manyPoly: SALTS.filter((s) => several(s) && s.polyatomic),
  manyPlain: SALTS.filter((s) => several(s) && !s.polyatomic),
  onePoly: SALTS.filter((s) => !several(s) && s.polyatomic),
  onePlain: SALTS.filter((s) => !several(s) && !s.polyatomic),
  strong: STRONG,
  weak: WEAK,
  molecule: MOLECULES,
} as const
/** Of the ionic half, 72 % have a coefficient above 1 and about 60 % a polyatomic ion. */
const SHARES = { manyPoly: 22, manyPlain: 14, onePoly: 5, onePlain: 4, strong: 5, weak: 15, molecule: 35 } as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const s = rng.pick(PILES[planOf(seed, SHARES)])
  const prompt = rng.pick(PROMPTS)(s)
  if (s.kind === 'weak') return ionsDraft(s, '', prompt)
  if (s.kind === 'molecule') {
    const M = Number(molar(s.formula))
    const grams = near(rng, across(rng, Math.max(2.5, 0.06 * M), Math.min(380, 2.4 * M)))
    return massAgrees(chainTask(grams, ['/', molar(s.formula)]), s.formula) ? ionsDraft(s, grams, prompt) : null
  }
  const [lo, hi] = rng.pick([[0.012, 0.099], [0.102, 0.98], [0.102, 0.98], [1.02, 2.4]] as const)
  const moles = givenNumber(rng, 3, lo, hi)
  return cleanAnswer(chainTask(moles, ['*', counted(particles(s))])) ? ionsDraft(s, moles, prompt) : null
}

export const IONS: PartsTemplate = {
  id: 'aq.ions',
  title: 'Splitting into ions',
  description: 'Decide whether a solute comes apart in water, count the ions of one formula unit, and find the moles of dissolved particles.',
  draw,
}
