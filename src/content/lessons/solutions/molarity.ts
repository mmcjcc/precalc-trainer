/** sn.molarity: moles per liter, asked for the molarity, for the grams to weigh out, or for the volume to pour. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { cleanAnswer, molar, numberPart, type Slip } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { across, called, carried, massAgrees, massesLine, massLine, massSlips, near, show, SOLUTES, subscriptSlip, type Solute } from './write'

const ML = CONSTANTS.milliliters

// ---------------------------------------------------------------------------
// The calculations
// ---------------------------------------------------------------------------

const molesOf = (s: Solute, grams: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)])
const molarityOf = (s: Solute, grams: string, mL: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)], ['/', mL], ['*', ML])
const molesIn = (M: string, mL: string): SigFigTask => chainTask(M, ['*', mL], ['/', ML])
const gramsIn = (s: Solute, M: string, mL: string): SigFigTask => chainTask(M, ['*', mL], ['/', ML], ['*', molar(s.formula)])

// ---------------------------------------------------------------------------
// Molarity from grams and milliliters
// ---------------------------------------------------------------------------

export function molesPart(s: Solute, grams: string, ruleCard: string): Part {
  const F = show(s)
  const task = molesOf(s, grams)
  return numberPart(
    {
      id: 'a',
      label: `Moles of ${F}`,
      ask: `How many moles of ${F} is that?`,
      unit: 'mol',
      nudge: 'A concentration counts moles, and a scale gives grams. What takes you from one to the other?',
      ruleCard,
      reveal: [massLine(s), `${grams} g ÷ ${molar(s.formula)} g/mol = ${answerText(task)} mol`],
      wrongNote: `Add up the molar mass of ${F} from the atomic masses, and divide the grams by it.`,
    },
    task,
    massSlips(grams, s),
  )
}

export function findDraft(s: Solute, grams: string, mL: string, wording = 0): PartsDraft {
  const M = molar(s.formula)
  const task = molarityOf(s, grams, mL)
  const slips: Slip[] = [
    { id: 'sn_ml_not_l', task: chainTask(grams, ['/', M], ['/', mL]), witness: 'You divided by the milliliters as they are. That gives moles per milliliter.' },
    { id: 'sn_grams_for_moles', task: chainTask(grams, ['/', mL], ['*', ML]), witness: 'You divided the grams by the liters. That is grams per liter.' },
    { id: 'sn_molarity_inverted', task: chainTask(mL, ['/', ML], ['/', grams], ['*', M]), witness: 'You divided the liters by the moles. That is liters per mole.' },
    ...massSlips(grams, s, ['/', mL], ['*', ML]),
  ]
  return {
    title: 'Molarity',
    prompt: [`${grams} g of ${called(s)}, is dissolved in water to make ${mL} mL of solution.`, `You weigh out ${grams} g of ${called(s)}, put it into a flask, and add water until there are ${mL} mL of solution.`, `A bottle holds ${mL} mL of a solution in water. There are ${grams} g of ${called(s)}, in it.`][wording]!,
    givens: [massesLine(s)],
    parts: [
      molesPart(s, grams, 'sn-molarity'),
      numberPart(
        {
          id: 'b',
          label: 'Molarity',
          ask: 'What is the molarity of the solution?',
          unit: 'mol/L',
          nudge: 'Read the unit out loud. What is on top of it, what is below, and do you have both?',
          ruleCard: 'sn-molarity',
          reveal: [`${mL} mL ÷ 1000 = ${litersText(mL)} L`, `${answerText(molesOf(s, grams))} mol ÷ ${litersText(mL)} L = ${answerText(task)} mol/L`],
          wrongNote: 'You need two things: the moles from the part before, and the volume in liters.',
        },
        task,
        slips,
      ),
    ],
    params: { variant: 'molarity', solute: s.formula, grams, mL },
  }
}

const litersText = (mL: string): string => answerText(chainTask(mL, ['/', ML]))

// ---------------------------------------------------------------------------
// Grams to weigh out
// ---------------------------------------------------------------------------

export function gramsDraft(s: Solute, mL: string, M: string, wording = 0): PartsDraft {
  const F = show(s)
  const MM = molar(s.formula)
  const moles = molesIn(M, mL)
  const task = gramsIn(s, M, mL)
  return {
    title: 'Molarity',
    prompt: [`You need ${mL} mL of a ${M} mol/L solution of ${called(s)}, in water.`, `A class makes ${mL} mL of a solution of ${called(s)}. Its molarity has to be ${M} mol/L.`, `The label on a bottle will say “${F}, ${M} mol/L”. The bottle holds ${mL} mL.`][wording]!,
    givens: [massesLine(s)],
    parts: [
      numberPart(
        {
          id: 'a',
          label: `Moles of ${F}`,
          ask: `How many moles of ${F} go into it?`,
          unit: 'mol',
          nudge: 'The molarity tells you the moles in one whole liter. How much of a liter do you have here?',
          ruleCard: 'sn-molarity',
          reveal: [`${mL} mL ÷ 1000 = ${litersText(mL)} L`, `${M} mol/L × ${litersText(mL)} L = ${answerText(moles)} mol`],
          wrongNote: 'Turn the milliliters into liters, and multiply the molarity by them.',
        },
        moles,
        [
          { id: 'sn_ml_not_l', task: chainTask(M, ['*', mL]), witness: 'You multiplied by the milliliters as they are. A molarity counts whole liters.' },
          { id: 'sn_molarity_inverted', task: chainTask(M, ['/', mL], ['*', ML]), witness: 'You divided the molarity by the liters. Then a bigger bottle would need fewer moles.' },
          { id: 'sn_molarity_inverted', task: chainTask(mL, ['/', ML], ['/', M]), witness: 'You divided the liters by the molarity. The units do not come out as moles that way.' },
        ],
      ),
      numberPart(
        {
          id: 'b',
          label: `Grams of ${F}`,
          ask: `How many grams of ${F} do you weigh out for it?`,
          unit: 'g',
          nudge: 'You have the moles. What does one mole weigh?',
          ruleCard: 'sn-molarity',
          reveal: [massLine(s), `${answerText(moles)} mol × ${MM} g/mol = ${answerText(task)} g`],
          wrongNote: 'Add up the molar mass, and go from the moles of the part before to grams.',
        },
        task,
        [
          { id: 'mo_stopped_at_moles', task: moles, witness: 'That is the number of moles again. A scale shows grams.' },
          { id: 'sn_volume_left_out', task: chainTask(M, ['*', MM]), witness: 'You multiplied the molarity by the molar mass. That is the mass for a whole liter.' },
          { id: 'sn_ml_not_l', task: chainTask(M, ['*', mL], ['*', MM]), witness: 'You used the milliliters as they are, so your mass is a thousand times too big for this bottle.' },
          { id: 'mo_molar_mass_inverted', task: chainTask(M, ['*', mL], ['/', ML], ['/', MM]), witness: 'You divided the moles by the molar mass.' },
          ...subscriptSlip(s, (mass) => chainTask(M, ['*', mL], ['/', ML], ['*', mass])),
        ],
      ),
    ],
    params: { variant: 'grams', solute: s.formula, mL, M },
  }
}

// ---------------------------------------------------------------------------
// Volume to pour
// ---------------------------------------------------------------------------

const litersFor = (moles: string, M: string): SigFigTask => chainTask(moles, ['/', M])
const mLFor = (moles: string, M: string): SigFigTask => chainTask(moles, ['/', M], ['*', ML])

export function volumeDraft(s: Solute, moles: string, M: string, wording = 0): PartsDraft {
  const F = show(s)
  const liters = litersFor(moles, M)
  const task = mLFor(moles, M)
  return {
    title: 'Molarity',
    prompt: [`A reaction needs ${moles} mol of ${called(s)}. On the shelf is a solution of it with a molarity of ${M} mol/L.`, `You have a big bottle of ${M} mol/L ${s.name} solution, ${F}(aq), and you need ${moles} mol of ${F} out of it.`, `The label on a bottle says “${F}, ${M} mol/L”. You want to pour out just enough to get ${moles} mol of ${F}.`][wording]!,
    parts: [
      numberPart(
        {
          id: 'a',
          label: 'Liters to pour',
          ask: `How many liters of the solution hold that much ${F}?`,
          unit: 'L',
          nudge: 'Every liter brings the same number of moles along. How many liters does it take?',
          ruleCard: 'sn-molarity',
          reveal: [`${moles} mol ÷ ${M} mol/L = ${answerText(liters)} L`],
          wrongNote: 'Write moles and mol/L as fractions, and combine them so that only liters are left.',
        },
        liters,
        [
          { id: 'sn_molarity_inverted', task: chainTask(moles, ['*', M]), witness: 'You multiplied the moles by the molarity. The moles do not cancel that way.' },
          { id: 'sn_molarity_inverted', task: chainTask(M, ['/', moles]), witness: 'You divided the molarity by the moles. That leaves one over liters.' },
        ],
      ),
      numberPart(
        {
          id: 'b',
          label: 'Milliliters to pour',
          ask: 'A graduated cylinder is marked in milliliters. How many of them do you measure out?',
          unit: 'mL',
          nudge: 'Is a milliliter smaller or bigger than a liter? So do you need more of them, or fewer?',
          ruleCard: 'sn-molarity',
          reveal: [`${answerText(liters)} L × 1000 mL/L = ${answerText(task)} mL`],
          wrongNote: 'Take the liters from the part before and turn them into milliliters.',
        },
        task,
        [
          { id: 'sn_ml_not_l', task: liters, witness: 'That is still the number of liters.' },
          { id: 'sn_ml_not_l', task: chainTask(moles, ['/', M], ['/', ML]), witness: 'You divided the liters by 1000. A milliliter is the smaller one, so there have to be more of them.' },
        ],
      ),
    ],
    params: { variant: 'volume', solute: s.formula, moles, M },
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { molarity: 45, grams: 35, volume: 20 })
  const s = rng.pick(SOLUTES)
  const mL = givenNumber(rng, 3, 125, 975)
  const M = across(rng, 0.105, s.top)
  const wording = rng.int(0, 2)
  if (variant === 'molarity') {
    const x = (M * Number(mL) * Number(molar(s.formula))) / 1000
    if (x < 1.05) return null
    const grams = near(rng, x)
    const task = molarityOf(s, grams, mL)
    const steps = carried(molesOf(s, grams)).map((n) => chainTask(n, ['/', mL], ['*', ML]))
    return massAgrees(molesOf(s, grams), s.formula) && massAgrees(task, s.formula, steps) ? findDraft(s, grams, mL, wording) : null
  }
  const strength = near(rng, M)
  if (variant === 'grams') {
    const moles = molesIn(strength, mL)
    const steps = carried(moles).map((n) => chainTask(n, ['*', molar(s.formula)]))
    return cleanAnswer(moles) && massAgrees(gramsIn(s, strength, mL), s.formula, steps) ? gramsDraft(s, mL, strength, wording) : null
  }
  const moles = near(rng, (Number(strength) * Number(mL)) / 1000)
  const liters = litersFor(moles, strength)
  const ok = cleanAnswer(liters) && cleanAnswer(mLFor(moles, strength)) && agreeing(mLFor(moles, strength), carried(liters).map((v) => chainTask(v, ['*', ML])))
  return ok ? volumeDraft(s, moles, strength, wording) : null
}

export const MOLARITY: PartsTemplate = {
  id: 'sn.molarity',
  title: 'Molarity',
  description: 'Find the molarity of a solution, the grams to weigh out for one, or the volume to pour.',
  draw,
}
