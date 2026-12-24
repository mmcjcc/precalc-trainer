/** co.molarMass: from the change in a freezing or boiling point back to the molar mass of an unknown solute. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { across, carried } from '@/content/lessons/solutions/write'
import { cleanAnswer, numberPart, sameAgain, type Slip } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { BENZENE_K, noTie, other, UNIT_LINE, WATER_K, type Change } from './write'

const KG = CONSTANTS.gramsPerKilogram
export type Solvent = 'water' | 'benzene'

export interface Measured {
  grams: string
  solvent: Solvent
  /** Grams of solvent. */
  mass: string
  change: Change
  /** How far the point moved, in °C. */
  dT: string
}

const constantOf = (d: Measured) => (d.solvent === 'benzene' ? BENZENE_K : WATER_K[d.change])
const molalityTask = (d: Measured): SigFigTask => chainTask(d.dT, ['/', constantOf(d)])
const molesTask = (d: Measured): SigFigTask => chainTask(d.dT, ['/', constantOf(d)], ['*', d.mass], ['/', KG])
/** g ÷ (ΔT ÷ K × kg), as one chain. */
const massTask = (d: Measured): SigFigTask => chainTask(d.grams, ['*', constantOf(d)], ['/', d.dT], ['/', d.mass], ['*', KG])

const moved = (d: Measured): string => (d.change === 'freezing' ? `freezes ${d.dT} °C lower than pure ${d.solvent}` : `boils ${d.dT} °C higher than pure ${d.solvent}`)
const PROMPTS: readonly ((d: Measured) => string)[] = [
  (d) => `You dissolve ${d.grams} g of an unknown compound in ${d.mass} g of ${d.solvent}. The solution ${moved(d)}. The compound is a nonelectrolyte: its molecules stay whole.`,
  (d) => `A lab has made a new compound and wants to know its molar mass. A test with ${d.grams} g of it in ${d.mass} g of ${d.solvent} gives a solution that ${moved(d)}. The molecules of the compound do not come apart.`,
  (d) => `An unlabeled jar holds a white powder. You stir ${d.grams} g of it into ${d.mass} g of ${d.solvent} until it has all dissolved, and the solution ${moved(d)}. It does not conduct a current, so the powder is made of molecules that stay whole.`,
]

export function molarMassDraft(d: Measured, wording = 0): PartsDraft {
  const K = constantOf(d).text
  const letter = d.change === 'freezing' ? 'Kf' : 'Kb'
  const [molality, moles, mass] = [molalityTask(d), molesTask(d), massTask(d)]
  const kilograms = answerText(chainTask(d.mass, ['/', KG]))
  const again = 'That is the molality again. It counts the moles for a whole kilogram of solvent.'
  const slips: Slip[] = [{ id: 'co_k_multiplied', task: chainTask(d.dT, ['*', constantOf(d)]), witness: `You multiplied the change by ${letter}. That goes from a molality to a change, not back.` }]
  if (d.solvent === 'water') slips.push({ id: 'co_kf_for_kb', task: chainTask(d.dT, ['/', WATER_K[other(d.change)]]), witness: `You used the constant for ${other(d.change)}. Here the ${d.change} point has moved.` })
  return {
    title: 'Molar mass of an unknown',
    prompt: PROMPTS[wording]!(d),
    givens: d.solvent === 'benzene' ? [BENZENE_K.line, UNIT_LINE] : [WATER_K.freezing.line, WATER_K.boiling.line, UNIT_LINE],
    parts: [
      numberPart(
        {
          id: 'a',
          label: 'Molality',
          ask: 'What is the molality of the solution?',
          unit: 'mol/kg',
          nudge: 'You know how far the temperature moved, and how many degrees each mol/kg is worth. How many mol/kg does that make?',
          ruleCard: 'co-mass',
          reveal: [`${d.dT} °C ÷ ${K} °C/m = ${answerText(molality)} mol/kg`],
          wrongNote: 'The molecules stay whole, so ΔT = K × m. Solve that for m.',
        },
        molality,
        slips,
      ),
      numberPart(
        {
          id: 'b',
          label: 'Moles of the compound',
          ask: `How many moles of the compound are in the ${d.mass} g of ${d.solvent}?`,
          unit: 'mol',
          nudge: 'The molality tells you the moles for one whole kilogram. How much of a kilogram do you have?',
          ruleCard: 'co-mass',
          reveal: [`${answerText(molality)} mol/kg × ${kilograms} kg = ${answerText(moles)} mol`],
          wrongNote: `Turn the grams of ${d.solvent} into kilograms, and multiply the molality by them.`,
        },
        moles,
        [
          ...sameAgain(molality).map((same) => ({ id: 'co_molality_as_moles' as const, ...same, witness: again })),
          { id: 'sn_grams_not_kg', task: chainTask(d.dT, ['/', constantOf(d)], ['*', d.mass]), witness: `You multiplied by the grams of ${d.solvent} as they are. A molality counts whole kilograms.` },
        ],
      ),
      numberPart(
        {
          id: 'c',
          label: 'Molar mass',
          ask: 'What is the molar mass of the compound?',
          unit: 'g/mol',
          nudge: 'Read the unit: it is grams for each mole. You know the grams, and you know how many moles they are.',
          ruleCard: 'co-mass',
          reveal: [`${d.grams} g ÷ ${answerText(moles)} mol = ${answerText(mass)} g/mol`],
          wrongNote: 'Divide the grams you put in by the moles from the part before.',
        },
        mass,
        [
          { id: 'co_molality_as_moles', task: chainTask(d.grams, ['*', constantOf(d)], ['/', d.dT]), witness: 'You divided the grams by the molality. That would be right only for a whole kilogram of solvent.' },
          { id: 'mo_molar_mass_inverted', task: chainTask(d.dT, ['*', d.mass], ['/', KG], ['/', constantOf(d)], ['/', d.grams]), witness: 'You divided the moles by the grams. That is moles for each gram.' },
        ],
      ),
    ],
    params: { variant: `${d.solvent}, ${d.change}`, grams: d.grams, mass: d.mass, dT: d.dT },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'benzene freezing': 25, 'water freezing': 55, 'water boiling': 20 })
  const [solvent, change] = plan.split(' ') as [Solvent, Change]
  const mass = givenNumber(rng, 3, solvent === 'benzene' ? 35 : 75, solvent === 'benzene' ? 145 : 465)
  const K = solvent === 'benzene' ? 5.12 : WATER_K[change].value
  // The data come from a molar mass, the way a real measurement does.
  const M = across(rng, 46, 350)
  const m = across(rng, change === 'boiling' ? 0.205 : 0.08, solvent === 'benzene' ? 0.9 : 1.8)
  const x = (m * M * Number(mass)) / 1000
  if (x < 1.05 || x > 0.6 * Number(mass)) return null
  const grams = givenNumber(rng, 3, x * 0.97, x * 1.03)
  const dT = ((Number(grams) / M / Number(mass)) * 1000 * K).toPrecision(3)
  if (/0$/.test(dT)) return null
  const d: Measured = { grams, solvent, mass, change, dT }
  const [molality, moles, molarMass] = [molalityTask(d), molesTask(d), massTask(d)]
  if (![molality, moles, molarMass].every(cleanAnswer)) return null
  // Each answer again, from the ones before it as printed and with one digit more.
  const toMoles = carried(molality).map((v) => chainTask(v, ['*', mass], ['/', KG]))
  const toMass = [...carried(molality).map((v) => chainTask(grams, ['/', v], ['/', mass], ['*', KG])), ...carried(moles).map((v) => chainTask(grams, ['/', v]))]
  const fair = (task: SigFigTask, roads: SigFigTask[]): boolean => agreeing(task, roads) && noTie(task, roads)
  return fair(moles, toMoles) && fair(molarMass, toMass) ? molarMassDraft(d, rng.int(0, 2)) : null
}

export const MOLAR_MASS: PartsTemplate = {
  id: 'co.molarMass',
  title: 'Molar mass from a freezing point',
  description: 'Work back from how far a freezing or boiling point moved to the molality, the moles and the molar mass of an unknown compound.',
  draw,
}
