/** ni.mass: from milliliters of a solution to the grams of a precipitate, the molarity in a titration, or the milliliters of another solution. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { equationText, moleRatio, ownReaction, reactantsOf, speciesIn, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { atomicMassList } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { noTie } from '@/content/lessons/colligative/write'
import { carried, choose, massAgrees, massSum, near } from '@/content/lessons/solutions/write'
import { cleanAnswer, molar, numberPart, ratioWords, show, type Slip } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { GONE_AGAIN, MIXES, saltNamed, turned, type Mix, type Salt } from './solubility'

const ML = CONSTANTS.milliliters

// ---------------------------------------------------------------------------
// Reactions
// ---------------------------------------------------------------------------

const known = new Map<string, ChemReaction>()
function balanced(left: string, right: string): ChemReaction {
  const id = `ni ${left} -> ${right}`
  const had = known.get(id) ?? ownReaction(id, left, right)
  known.set(id, had)
  return had
}
export function precipitation(m: Mix): ChemReaction {
  const solid = m.solid!
  const other = m.products.find((s) => s !== solid)!
  return balanced(`${m.one.formula}(aq) + ${m.two.formula}(aq)`, `${solid.formula}(s) + ${other.formula}(aq)`)
}

const ACID_NAMES: Record<string, string> = { HCl: 'hydrochloric acid', HNO3: 'nitric acid', H2SO4: 'sulfuric acid' }
/** The salt that stays in the water. Barium with sulfate would fall out, so those two never meet here. */
const NEUTRAL: readonly (readonly [acid: string, base: string, salt: string])[] = [
  ['HCl', 'NaOH', 'NaCl'], ['HCl', 'KOH', 'KCl'], ['HNO3', 'NaOH', 'NaNO3'], ['HNO3', 'KOH', 'KNO3'],
  ['H2SO4', 'NaOH', 'Na2SO4'], ['H2SO4', 'KOH', 'K2SO4'], ['HCl', 'Ba(OH)2', 'BaCl2'], ['HNO3', 'Ba(OH)2', 'Ba(NO3)2'],
]
export function neutralization(acid: string, base: string): ChemReaction {
  const row = NEUTRAL.find(([a, b]) => a === acid && b === base)
  if (!row) throw new Error(`netIonic: ${acid} and ${base} are not in the table`)
  return balanced(`${acid}(aq) + ${base}(aq)`, `${row[2]}(aq) + H2O(l)`)
}

const nameOf = (s: ChemSpecies): string => ACID_NAMES[s.formula] ?? saltNamed(s.formula).name
const called = (s: ChemSpecies): string => `${nameOf(s)}, ${show(s)}`

/** The strongest solution drawn where water at room temperature holds less than one mole in a liter. */
const TOP: Record<string, number> = { 'Ba(OH)2': 0.19, 'Ba(NO3)2': 0.32, K2SO4: 0.55, Na3PO4: 0.6 }
const topOf = (s: ChemSpecies): number => TOP[s.formula] ?? 0.95

// ---------------------------------------------------------------------------
// Part a, the same everywhere
// ---------------------------------------------------------------------------

const molesIn = (M: string, mL: string): SigFigTask => chainTask(M, ['*', mL], ['/', ML])
const liters = (mL: string): string => answerText(chainTask(mL, ['/', ML]))

function molesPart(s: ChemSpecies, M: string, mL: string, ask: string): Part {
  const task = molesIn(M, mL)
  return numberPart(
    {
      id: 'a',
      label: `Moles of ${show(s)}`,
      ask,
      unit: 'mol',
      nudge: 'The molarity tells you the moles in one whole liter. How much of a liter do you have here?',
      ruleCard: 'ni-ml',
      reveal: [`${mL} mL ÷ 1000 = ${liters(mL)} L`, `${M} mol/L × ${liters(mL)} L = ${answerText(task)} mol of ${show(s)}`],
      wrongNote: 'Turn the milliliters into liters, and multiply the molarity by them.',
    },
    task,
    [
      { id: 'sn_ml_not_l', task: chainTask(M, ['*', mL]), witness: 'You multiplied by the milliliters as they are. A molarity counts whole liters.' },
      { id: 'sn_molarity_inverted', task: chainTask(M, ['/', mL], ['*', ML]), witness: 'You divided the molarity by the liters. Then more of the solution would hold fewer moles.' },
      { id: 'sn_molarity_inverted', task: chainTask(mL, ['/', ML], ['/', M]), witness: 'You divided the liters by the molarity. The units do not come out as moles that way.' },
    ],
  )
}

type Way = Parameters<typeof chainTask>[1][]

/** The road from the moles of `have` on, with the mole ratio right, turned over, and left out. */
function ratioSlips(r: ChemReaction, have: ChemSpecies, want: ChemSpecies, M: string, mL: string, end: Way): { task: SigFigTask; slips: Slip[] } {
  const from = (ratio: Way): SigFigTask => chainTask(M, ['*', mL], ['/', ML], ...ratio, ...end)
  const [A, B] = [show(have), show(want)]
  return {
    task: from(moleRatio(r, have, want)),
    slips: [
      { id: 'sto_ratio_left_out', task: from([['*', { text: '1', exact: true }]]), witness: `You kept the moles of ${A} for ${B}, as if the two trade one for one. The coefficients never came in.` },
      { id: 'sto_ratio_flipped', task: from(moleRatio(r, want, have)), witness: `You turned the mole ratio over: the coefficient of ${A} went on top and the coefficient of ${B} went below.` },
    ],
  }
}

const molesOf = (r: ChemReaction, have: ChemSpecies, want: ChemSpecies, M: string, mL: string): SigFigTask => chainTask(M, ['*', mL], ['/', ML], ...moleRatio(r, have, want))
const ratioLine = (r: ChemReaction, have: ChemSpecies, want: ChemSpecies, M: string, mL: string): string => `${answerText(molesIn(M, mL))} mol ${show(have)} × ${ratioWords(have, want)} = ${answerText(molesOf(r, have, want, M, mL))} mol ${show(want)}`

// ---------------------------------------------------------------------------
// The three questions
// ---------------------------------------------------------------------------

/** Grams of the solid from one solution, with more than enough of the other. */
export function gramsDraft(r: ChemReaction, limiting: string, M: string, mL: string, wording = 0): PartsDraft {
  const have = speciesIn(r, limiting, 'reactant')
  const other = reactantsOf(r).find((s) => s !== have)!
  const solid = r.species.find((s) => s.state === 's')!
  const MM = molar(solid.formula)
  const { task, slips } = ratioSlips(r, have, solid, M, mL, [['*', MM]])
  return {
    title: 'Grams of precipitate',
    prompt: [
      `You mix ${mL} mL of a ${M} mol/L solution of ${called(have)}, with more than enough of a solution of ${called(other)}. A solid falls out.`,
      `A beaker holds ${mL} mL of ${M} mol/L ${nameOf(have)}. You pour in a solution of ${nameOf(other)} until no more solid forms, and then filter the solid off and dry it.`,
    ][wording]!,
    display: [equationText(r)],
    givens: [`Atomic masses in g/mol: ${atomicMassList(solid.formula)}`],
    parts: [
      molesPart(have, M, mL, `How many moles of ${show(have)} are in the ${mL} mL?`),
      numberPart(
        {
          id: 'b',
          label: `Grams of ${show(solid)}`,
          ask: `How many grams of ${show(solid)} form?`,
          unit: 'g',
          nudge: `You have the moles of ${show(have)}. How many moles of the solid do they make, and what does one mole of it weigh?`,
          ruleCard: 'ni-ml',
          reveal: [ratioLine(r, have, solid, M, mL), `Molar mass of ${show(solid)}: ${massSum(solid.formula)}.`, `${answerText(molesOf(r, have, solid, M, mL))} mol × ${MM} g/mol = ${answerText(task)} g`],
          wrongNote: `Go in two steps: moles of ${show(have)} to moles of ${show(solid)} with the equation, then moles to grams.`,
        },
        task,
        [
          ...slips,
          { id: 'mo_stopped_at_moles', task: molesOf(r, have, solid, M, mL), witness: `That is the moles of ${show(solid)}. A scale shows grams.` },
          { id: 'mo_molar_mass_inverted', task: chainTask(M, ['*', mL], ['/', ML], ...moleRatio(r, have, solid), ['/', MM]), witness: `You divided the moles of ${show(solid)} by its molar mass.` },
          { id: 'sn_ml_not_l', task: chainTask(M, ['*', mL], ...moleRatio(r, have, solid), ['*', MM]), witness: 'You used the milliliters as they are, so your mass is a thousand times too big.' },
        ],
      ),
    ],
    params: { variant: 'grams', reaction: r.id, M, mL },
  }
}

/** The molarity of one of the two, from a titration with the other. */
export function titrationDraft(r: ChemReaction, unknown: string, sample: string, M: string, mL: string, wording = 0): PartsDraft {
  const want = speciesIn(r, unknown, 'reactant')
  const have = reactantsOf(r).find((s) => s !== want)!
  const { task, slips } = ratioSlips(r, have, want, M, mL, [['/', sample], ['*', ML]])
  const ratio = moleRatio(r, have, want)
  return {
    title: 'Titration',
    prompt: [
      `A flask holds ${sample} mL of ${called(want)}, but nobody knows its molarity. It takes exactly ${mL} mL of ${M} mol/L ${called(have)}, to neutralize it.`,
      `You want to know the molarity of a solution of ${called(want)}. You measure ${sample} mL of it into a flask and add ${M} mol/L ${called(have)}, from a buret. The indicator changes color after ${mL} mL.`,
    ][wording]!,
    display: [equationText(r)],
    parts: [
      molesPart(have, M, mL, `How many moles of ${show(have)} are in the ${mL} mL?`),
      numberPart(
        {
          id: 'b',
          label: `Molarity of ${show(want)}`,
          ask: `What is the molarity of the ${show(want)} solution?`,
          unit: 'mol/L',
          nudge: `How many moles of ${show(want)} did that take care of? And in how many liters were they?`,
          ruleCard: 'ni-ml',
          reveal: [ratioLine(r, have, want, M, mL), `${sample} mL ÷ 1000 = ${liters(sample)} L`, `${answerText(molesOf(r, have, want, M, mL))} mol ÷ ${liters(sample)} L = ${answerText(task)} mol/L`],
          wrongNote: `Use the equation to get the moles of ${show(want)}. Then divide by the liters that were in the flask.`,
        },
        task,
        [
          ...slips,
          { id: 'sn_dilution_flipped', task: chainTask(M, ['*', sample], ['/', mL], ...ratio), witness: 'You put the two volumes the wrong way up. The moles belong in the volume that was in the flask.' },
          { id: 'mo_stopped_at_moles', task: molesOf(r, have, want, M, mL), witness: `That is the moles of ${show(want)} in the flask, not yet the moles in each liter.` },
          { id: 'sn_ml_not_l', task: chainTask(M, ['*', mL], ['/', ML], ...ratio, ['/', sample]), witness: 'You divided the moles by the milliliters as they are. That gives moles per milliliter.' },
        ],
      ),
    ],
    params: { variant: 'titration', reaction: r.id, unknown, sample, M, mL },
  }
}

/** How much of the second solution uses the first one up. */
export function volumeDraft(r: ChemReaction, first: string, M1: string, mL: string, M2: string, wording = 0): PartsDraft {
  const have = speciesIn(r, first, 'reactant')
  const want = reactantsOf(r).find((s) => s !== have)!
  const { task, slips } = ratioSlips(r, have, want, M1, mL, [['/', M2], ['*', ML]])
  const ratio = moleRatio(r, have, want)
  const l = answerText(chainTask(M1, ['*', mL], ['/', ML], ...ratio, ['/', M2]))
  return {
    title: 'How much of the second solution?',
    prompt: [
      `A beaker holds ${mL} mL of ${M1} mol/L ${called(have)}. On the shelf is ${M2} mol/L ${called(want)}. You want to add just enough of it to use up all of the ${show(have)}.`,
      `You have ${mL} mL of ${M1} mol/L ${called(have)}. It has to react completely with ${M2} mol/L ${called(want)}, and nothing should be left over.`,
    ][wording]!,
    display: [equationText(r)],
    parts: [
      molesPart(have, M1, mL, `How many moles of ${show(have)} are in the ${mL} mL?`),
      numberPart(
        {
          id: 'b',
          label: `Milliliters of the ${show(want)} solution`,
          ask: `How many milliliters of the ${show(want)} solution do you need?`,
          unit: 'mL',
          nudge: `How many moles of ${show(want)} go with the moles you just found? And how much of its solution holds that many?`,
          ruleCard: 'ni-ml',
          reveal: [ratioLine(r, have, want, M1, mL), `${answerText(molesOf(r, have, want, M1, mL))} mol ÷ ${M2} mol/L = ${l} L, which is ${answerText(task)} mL`],
          wrongNote: `Use the equation to get the moles of ${show(want)}. Divide them by its molarity, and turn the liters into milliliters.`,
        },
        task,
        [
          ...slips,
          { id: 'sn_ml_not_l', task: chainTask(M1, ['*', mL], ['/', ML], ...ratio, ['/', M2]), witness: 'That is the number of liters. The question asks for milliliters.' },
          { id: 'sn_molarity_inverted', task: chainTask(M1, ['*', mL], ...ratio, ['*', M2]), witness: `You multiplied the moles of ${show(want)} by its molarity. The moles do not cancel that way.` },
          { id: 'sn_dilution_flipped', task: chainTask(M2, ['*', mL], ['/', M1], ...ratio), witness: 'You put the two molarities the wrong way up. A weaker solution is needed in a larger volume, not in a smaller one.' },
        ],
      ),
    ],
    params: { variant: 'volume', reaction: r.id, first, M1, mL, M2 },
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

interface Road {
  r: ChemReaction
  have: ChemSpecies
  want: ChemSpecies
}
const twoWays = (r: ChemReaction): Road[] => {
  const [a, b] = reactantsOf(r) as [ChemSpecies, ChemSpecies]
  return [{ r, have: a, want: b }, { r, have: b, want: a }]
}
const NEUTRAL_ROADS: readonly Road[] = NEUTRAL.flatMap(([a, b]) => twoWays(neutralization(a, b)))
const unequal = (w: Road): boolean => w.have.coefficient !== w.want.coefficient

const SOLID_MIXES = MIXES.filter((m): m is Mix & { solid: Salt } => m.solid !== null)
/** Any pair of bottles that gives this solid, each solid as often as the next. */
function pickSolid(rng: Rng): ChemReaction {
  const formula = rng.pick([...new Set(SOLID_MIXES.map((m) => m.solid.formula))])
  const m = rng.pick(SOLID_MIXES.filter((x) => x.solid.formula === formula))
  return precipitation(rng.chance(0.5) ? turned(m) : m)
}

/** Where an excess of hydroxide would take the solid back into solution, the metal salt has to be the one left over. */
export const mayBeInExcess = (other: string, solid: string): boolean => !(GONE_AGAIN.includes(solid) && other.includes('OH'))

const molarityFor = (rng: Rng, s: ChemSpecies): string => givenNumber(rng, 3, 0.105, topOf(s))
const volume = (rng: Rng, lo = 12.1, hi = 95): string => givenNumber(rng, 3, lo, hi)

/** The moles of the second substance come out as printed from the moles as printed, so no line of the worked answer looks wrong. */
const follows = (onward: SigFigTask, moles: SigFigTask, ratio: ReturnType<typeof moleRatio>): boolean => agreeing(onward, carried(moles).map((v) => chainTask(v, ...ratio)))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { grams: 45, titration: 35, volume: 20 })
  const wantsUnequal = choose(seed, 1, { yes: 72, no: 28 }) === 'yes'
  const wording = rng.int(0, 1)
  if (variant === 'grams') {
    const r = pickSolid(rng)
    const [first, second] = twoWays(r) as [Road, Road]
    const solid = r.species.find((s) => s.state === 's')!
    const roads = [first, second].filter((w) => (w.have.coefficient !== solid.coefficient) === wantsUnequal && mayBeInExcess(w.want.formula, solid.formula)).map((w) => w.have)
    if (roads.length === 0) return null
    const have = rng.pick(roads)
    const [M, mL] = [molarityFor(rng, have), volume(rng)]
    const moles = molesIn(M, mL)
    const onward = molesOf(r, have, solid, M, mL)
    const MM = molar(solid.formula)
    const task = chainTask(M, ['*', mL], ['/', ML], ...moleRatio(r, have, solid), ['*', MM])
    const steps = [...carried(moles).map((v) => chainTask(v, ...moleRatio(r, have, solid), ['*', MM])), ...carried(onward).map((v) => chainTask(v, ['*', MM]))]
    return cleanAnswer(moles) && cleanAnswer(onward) && follows(onward, moles, moleRatio(r, have, solid)) && massAgrees(task, solid.formula, steps) && noTie(task, steps) ? gramsDraft(r, have.formula, M, mL, wording) : null
  }
  const neutral = variant === 'titration' || choose(seed, 2, { acid: 40, solid: 60 }) === 'acid'
  const road = neutral ? rng.pick(NEUTRAL_ROADS.filter((w) => unequal(w) === wantsUnequal)) : rng.pick(twoWays(pickSolid(rng)))
  if (unequal(road) !== wantsUnequal) return null
  const { r, have, want } = road
  // A buret holds 50 mL.
  const [M, mL] = [molarityFor(rng, have), variant === 'titration' ? volume(rng, 12.1, 49) : volume(rng)]
  const moles = molesIn(M, mL)
  const ratio = moleRatio(r, have, want)
  const onward = molesOf(r, have, want, M, mL)
  const millimoles = (Number(M) * Number(mL) * want.coefficient) / have.coefficient
  // The size of the last number is chosen first, and the second given number is made to fit it.
  const end = variant === 'titration' ? volume(rng, 12.1, 50) : molarityFor(rng, want)
  const size = millimoles / Number(end)
  if (variant === 'titration' ? size < 0.105 || size > topOf(want) : size < 12.1 || size > 95) return null
  const by = near(rng, Number(end))
  const steps = [...carried(moles).map((v) => chainTask(v, ...ratio, ['/', by], ['*', ML])), ...carried(onward).map((v) => chainTask(v, ['/', by], ['*', ML]))]
  const task = chainTask(M, ['*', mL], ['/', ML], ...ratio, ['/', by], ['*', ML])
  if (![moles, onward, task].every(cleanAnswer) || !follows(onward, moles, ratio) || !agreeing(task, steps) || !noTie(task, steps)) return null
  return variant === 'titration' ? titrationDraft(r, want.formula, by, M, mL, wording) : volumeDraft(r, have.formula, M, mL, by, wording)
}

export const MASS: PartsTemplate = {
  id: 'ni.mass',
  title: 'Reactions in solution',
  description: 'Go from milliliters and molarity to moles, then to grams of a precipitate, the molarity in a titration, or the volume of a second solution.',
  draw,
}
