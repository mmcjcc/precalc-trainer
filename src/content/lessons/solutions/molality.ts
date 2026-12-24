/** sn.molality: moles per kilogram of solvent, asked for the molality or for the grams of solute. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { cleanAnswer, molar, numberPart } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { molesPart } from './molarity'
import { across, called, carried, ETHYLENE_GLYCOL, massAgrees, massesLine, massLine, massSlips, near, show, SOLUTES, subscriptSlip, type Solute } from './write'

const KG = CONSTANTS.gramsPerKilogram
const POOL: readonly Solute[] = [...SOLUTES, ETHYLENE_GLYCOL, ETHYLENE_GLYCOL]

const molesOf = (s: Solute, grams: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)])
const molalityOf = (s: Solute, grams: string, water: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)], ['/', water], ['*', KG])
const molesFor = (m: string, water: string): SigFigTask => chainTask(m, ['*', water], ['/', KG])
const gramsFor = (s: Solute, m: string, water: string): SigFigTask => chainTask(m, ['*', water], ['/', KG], ['*', molar(s.formula)])
const kilograms = (water: string): string => answerText(chainTask(water, ['/', KG]))

export function molalityDraft(s: Solute, grams: string, water: string, wording = 0): PartsDraft {
  const M = molar(s.formula)
  const task = molalityOf(s, grams, water)
  return {
    title: 'Molality',
    prompt: [`${grams} g of ${called(s)}, is dissolved in ${water} g of water.`, `You stir ${grams} g of ${called(s)}, into ${water} g of water until it has all dissolved.`, `A beaker holds ${water} g of water. Then ${grams} g of ${called(s)}, goes in and dissolves.`][wording]!,
    givens: [massesLine(s)],
    parts: [
      molesPart(s, grams, 'sn-molality'),
      numberPart(
        {
          id: 'b',
          label: 'Molality',
          ask: 'What is the molality of the solution?',
          unit: 'mol/kg',
          nudge: 'Molality is moles for each kilogram of something. Of what?',
          ruleCard: 'sn-molality',
          reveal: [`${water} g of water ÷ 1000 = ${kilograms(water)} kg`, `${answerText(molesOf(s, grams))} mol ÷ ${kilograms(water)} kg = ${answerText(task)} mol/kg`],
          wrongNote: 'You need the moles from the part before, and the kilograms of water.',
        },
        task,
        [
          { id: 'sn_solution_for_solvent', value: Number(grams) / Number(M) / ((Number(water) + Number(grams)) / 1000), witness: 'You divided by the mass of the whole solution. The solute got into the kilograms.' },
          { id: 'sn_grams_not_kg', task: chainTask(grams, ['/', M], ['/', water]), witness: 'You divided by the grams of water as they are. That gives moles per gram.' },
          { id: 'sn_grams_for_moles', task: chainTask(grams, ['/', water], ['*', KG]), witness: 'You divided the grams of solute by the kilograms of water. The solute has to be in moles.' },
          ...massSlips(grams, s, ['/', water], ['*', KG]),
        ],
      ),
    ],
    params: { variant: 'molality', solute: s.formula, grams, water },
  }
}

export function soluteDraft(s: Solute, m: string, water: string, wording = 0): PartsDraft {
  const F = show(s)
  const M = molar(s.formula)
  const moles = molesFor(m, water)
  const task = gramsFor(s, m, water)
  return {
    title: 'Molality',
    prompt: [`You want a solution of ${called(s)}, with a molality of ${m} mol/kg. You have ${water} g of water for it.`, `A class needs a ${m} mol/kg solution of ${called(s)}, and starts with ${water} g of water.`, `A beaker holds ${water} g of water. Enough ${called(s)}, goes in to make the molality ${m} mol/kg.`][wording]!,
    givens: [massesLine(s)],
    parts: [
      numberPart(
        {
          id: 'a',
          label: `Moles of ${F}`,
          ask: `How many moles of ${F} does it take?`,
          unit: 'mol',
          nudge: 'The molality tells you the moles for one whole kilogram of water. How much of a kilogram is there?',
          ruleCard: 'sn-molality',
          reveal: [`${water} g of water ÷ 1000 = ${kilograms(water)} kg`, `${m} mol/kg × ${kilograms(water)} kg = ${answerText(moles)} mol`],
          wrongNote: 'Turn the grams of water into kilograms, and multiply the molality by them.',
        },
        moles,
        [
          { id: 'sn_grams_not_kg', task: chainTask(m, ['*', water]), witness: 'You multiplied by the grams of water as they are. A molality counts whole kilograms.' },
        ],
      ),
      numberPart(
        {
          id: 'b',
          label: `Grams of ${F}`,
          ask: `How many grams of ${F} is that?`,
          unit: 'g',
          nudge: 'You have the moles. What does one mole weigh?',
          ruleCard: 'sn-molality',
          reveal: [massLine(s), `${answerText(moles)} mol × ${M} g/mol = ${answerText(task)} g`],
          wrongNote: 'Add up the molar mass, and go from the moles of the part before to grams.',
        },
        task,
        [
          { id: 'mo_stopped_at_moles', task: moles, witness: 'That is the number of moles again. A scale shows grams.' },
          { id: 'sn_volume_left_out', task: chainTask(m, ['*', M]), witness: 'You multiplied the molality by the molar mass. That is the mass for a whole kilogram of water.' },
          { id: 'sn_grams_not_kg', task: chainTask(m, ['*', water], ['*', M]), witness: 'You used the grams of water as they are, so your mass is a thousand times too big for this beaker.' },
          { id: 'mo_molar_mass_inverted', task: chainTask(m, ['*', water], ['/', KG], ['/', M]), witness: 'You divided the moles by the molar mass.' },
          ...subscriptSlip(s, (mass) => chainTask(m, ['*', water], ['/', KG], ['*', mass])),
        ],
      ),
    ],
    params: { variant: 'grams', solute: s.formula, m, water },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { molality: 65, grams: 35 })
  const s = rng.pick(POOL)
  const water = givenNumber(rng, 3, 125, 875)
  const m = across(rng, 0.105, s.top)
  const wording = rng.int(0, 2)
  if (variant === 'grams') {
    const wanted = near(rng, m)
    const moles = molesFor(wanted, water)
    const steps = carried(moles).map((n) => chainTask(n, ['*', molar(s.formula)]))
    return cleanAnswer(moles) && massAgrees(gramsFor(s, wanted, water), s.formula, steps) ? soluteDraft(s, wanted, water, wording) : null
  }
  const x = (m * Number(water) * Number(molar(s.formula))) / 1000
  if (x < 1.05 || x > 950) return null
  const grams = near(rng, x)
  // With very little solute, the solution weighs almost what the water does, and the slip would not show.
  if (Number(grams) < 0.012 * Number(water)) return null
  const steps = carried(molesOf(s, grams)).map((n) => chainTask(n, ['/', water], ['*', KG]))
  return massAgrees(molesOf(s, grams), s.formula) && massAgrees(molalityOf(s, grams, water), s.formula, steps) ? molalityDraft(s, grams, water, wording) : null
}

export const MOLALITY: PartsTemplate = {
  id: 'sn.molality',
  title: 'Molality',
  description: 'Find the moles of solute for each kilogram of water, or the grams of solute for a molality you want.',
  draw,
}
