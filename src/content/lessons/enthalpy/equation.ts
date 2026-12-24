/** he.equation: exothermic or endothermic, and the heat that goes with some grams, or the grams that go with some heat. */
import type { ChemSpecies } from '@/content/chemistry/equations'
import { answerText, chainTask, counted, givenNumber, honestRoutes } from '@/content/chemistry/measure'
import { measuredProblem } from '@/content/chemistry/constants'
import { coin, massNear, molar, molarMassLine, massesLine, numberPart, show, singleMass, singleWay, singleWitness, type Slip } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import { pretty } from '@/content/parts/format'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { EQUATIONS, kJ, line, type Thermo } from './equations'
import { say } from './write'

const SIGNED_HINT = 'Type the number with its sign and the right significant figures. A positive number needs no sign, and a power of ten goes in its own box.'

export const KINDS = [
  { id: 'exo-products', text: 'Exothermic: heat could be written with the products' },
  { id: 'exo-reactants', text: 'Exothermic: heat could be written with the reactants' },
  { id: 'endo-products', text: 'Endothermic: heat could be written with the products' },
  { id: 'endo-reactants', text: 'Endothermic: heat could be written with the reactants' },
]

function kindPart(e: Thermo): Part {
  const exo = e.dH < 0
  const mixed = (answer: string) => ({ id: 'he_side_mixed_up' as const, answer, witness: 'The word and the side do not go together. Ask whether the heat comes out of the reaction or goes into it.' })
  return makePart(
    {
      id: 'a',
      label: 'Kind of reaction',
      ask: 'What does the sign of ΔH tell you about this reaction?',
      kind: 'choice',
      answer: exo ? 'exo-products' : 'endo-reactants',
      choices: KINDS,
      nudge: 'A sign tells you which way the heat goes. Is the heat something the reaction needs, or something it gives?',
      ruleCard: 'he-equation',
      reveal: [exo ? 'ΔH is negative, so the reaction gives heat out. It is exothermic, and the heat comes out along with the products.' : 'ΔH is positive, so the reaction takes heat in. It is endothermic, and the heat goes in along with the reactants.'],
      wrongNote: 'Look at the sign of ΔH first.',
    },
    [
      { id: 'th_sign_flipped', answer: exo ? 'endo-reactants' : 'exo-products', witness: 'You read the sign the other way round. Think of the sign as seen from the reaction: does it gain the heat or lose it?' },
      mixed(exo ? 'exo-reactants' : 'endo-products'),
      mixed(exo ? 'endo-products' : 'exo-reactants'),
    ],
  )
}

const molesOf = (s: ChemSpecies, grams: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)])
const heatTask = (e: Thermo, s: ChemSpecies, grams: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)], ['/', counted(s.coefficient)], ['*', kJ(e.dH)])
const gramsTask = (e: Thermo, s: ChemSpecies, q: string): SigFigTask => chainTask(q, ['/', kJ(Math.abs(e.dH))], ['*', counted(s.coefficient)], ['*', molar(s.formula)])

const problemOf = (e: Thermo): Pick<PartsDraft, 'title' | 'display'> => ({ title: 'Heat in the equation', display: [line(e), `ΔH = ${say(e.dH)} kJ`] })
const told = (task: SigFigTask): string => pretty(answerText(task))

export function heatDraft(e: Thermo, s: ChemSpecies, grams: string): PartsDraft {
  const F = show(s)
  const M = molar(s.formula)
  const H = kJ(e.dH)
  const task = heatTask(e, s, grams)
  const single = singleMass(s)
  const slips: Slip[] = [
    { id: 'th_sign_flipped', task: heatTask({ ...e, dH: -e.dH }, s, grams), witness: 'The size is right, but the sign is turned. How much reacts does not change which way the heat goes.' },
    { id: 'he_coefficient_ignored', task: chainTask(grams, ['/', M], ['*', H]), witness: `You multiplied the moles by ΔH as if it belonged to 1 mol of ${F}. Look at the number in front of ${F}.`, way: `multiplying the moles by ΔH as if it belonged to 1 mol of ${F}` },
    { id: 'sto_ratio_flipped', task: chainTask(grams, ['/', M], ['*', counted(s.coefficient)], ['*', H]), witness: `You multiplied by the coefficient of ${F}. ΔH is shared by all those moles.` },
    { id: 'mo_stopped_at_moles', task: molesOf(s, grams), witness: `That is the number of moles of ${F}. The heat is still to come.` },
    { id: 'th_per_gram', task: chainTask(grams, ['/', counted(s.coefficient)], ['*', H]), witness: `You used the grams of ${F} as if they were moles.` },
    { id: 'mo_molar_mass_inverted', task: chainTask(grams, ['*', M], ['/', counted(s.coefficient)], ['*', H]), witness: `You multiplied the grams of ${F} by its molar mass on the way to moles.` },
    ...(single ? [{ id: 'mo_diatomic_single', task: chainTask(grams, ['/', single], ['/', counted(s.coefficient)], ['*', H]), witness: singleWitness(s), way: singleWay(s) } as const] : []),
  ]
  return {
    ...problemOf(e),
    prompt: s.side === 'product' ? `This reaction runs until ${grams} g of ${F} has formed.` : `In this reaction, ${grams} g of ${F} reacts completely.`,
    givens: [massesLine(s)],
    parts: [
      kindPart(e),
      numberPart(
        {
          id: 'b',
          label: `Heat for ${grams} g of ${F}`,
          ask: `What is ΔH for the ${grams} g of ${F}, in kJ? Give it with its sign.`,
          unit: 'kJ',
          signed: true,
          hint: SIGNED_HINT,
          nudge: 'ΔH in the equation is for the moles in front of the formulas. How many moles do you have, and how many does the equation show?',
          ruleCard: 'he-equation',
          reveal: [molarMassLine(s), `${grams} g ÷ ${M} g/mol × (${say(e.dH)} kJ ÷ ${s.coefficient} mol ${F}) = ${told(task)} kJ`],
          wrongNote: `Turn the grams of ${F} into moles. Then use ΔH together with the coefficient of ${F}, and look at the sign.`,
        },
        task,
        slips,
      ),
    ],
    params: { variant: 'heat', equation: e.r.id, substance: s.formula, grams },
  }
}

export function gramsDraft(e: Thermo, s: ChemSpecies, q: string): PartsDraft {
  const F = show(s)
  const M = molar(s.formula)
  const H = kJ(Math.abs(e.dH))
  const task = gramsTask(e, s, q)
  const single = singleMass(s)
  const slips: Slip[] = [
    { id: 'he_coefficient_ignored', task: chainTask(q, ['/', H], ['*', M]), witness: `You took ΔH as the heat for 1 mol of ${F}. Look at the number in front of ${F}.`, way: `taking ΔH as the heat for 1 mol of ${F}` },
    { id: 'sto_ratio_flipped', task: chainTask(q, ['/', H], ['/', counted(s.coefficient)], ['*', M]), witness: `You divided by the coefficient of ${F}. Each time the reaction runs as written, it uses or makes all those moles.` },
    { id: 'mo_stopped_at_moles', task: chainTask(q, ['/', H], ['*', counted(s.coefficient)]), witness: `That is the number of moles of ${F}. The question asks for grams.` },
    { id: 'mo_molar_mass_inverted', task: chainTask(q, ['/', H], ['*', counted(s.coefficient)], ['/', M]), witness: `You divided the moles of ${F} by its molar mass.` },
    ...(single ? [{ id: 'mo_diatomic_single', task: chainTask(q, ['/', H], ['*', counted(s.coefficient)], ['*', single]), witness: singleWitness(s), way: singleWay(s) } as const] : []),
  ]
  return {
    ...problemOf(e),
    prompt: `In one run of this reaction, the heat that goes in or comes out is ${q} kJ.`,
    givens: [massesLine(s)],
    parts: [
      kindPart(e),
      numberPart(
        {
          id: 'b',
          label: `Grams of ${F}`,
          ask: `How many grams of ${F} ${s.side === 'product' ? 'formed' : 'reacted'} in that run?`,
          unit: 'g',
          nudge: 'How does this heat compare with the heat of the equation as written? The moles compare in the same way.',
          ruleCard: 'he-equation',
          reveal: [molarMassLine(s), `${q} kJ × (${s.coefficient} mol ${F} ÷ ${H} kJ) × ${M} g/mol = ${told(task)} g`],
          wrongNote: `Find the moles of ${F} from the heat, ΔH and the coefficient. Then turn the moles into grams.`,
        },
        task,
        slips,
      ),
    ],
    params: { variant: 'grams', equation: e.r.id, substance: s.formula, q },
  }
}

// --- drawing ---------------------------------------------------------------------------------------------------

/** The answer can be written in one way only. Negative answers with a last zero after the point, like −11.0, are not used. */
const clear = (task: SigFigTask): boolean => measuredProblem(task) === '' && !/^-.*\..*0$/.test(answerText(task))
const carried = (task: SigFigTask): string[] => [answerText(task), answerText(task, 1)]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { heat: 65, grams: 35 })
  const exo = coin(seed, 1, 0.52)
  const several = coin(seed, 2, 0.8)
  const fits = (s: ChemSpecies) => s.coefficient > 1 === several
  const pool = EQUATIONS.filter((e) => e.dH < 0 === exo && e.r.species.some(fits))
  for (let k = 0; k < 20; k++) {
    const e = rng.pick(pool)
    const s = rng.pick(e.r.species.filter(fits))
    const grams = massNear(rng, s, 3, 0.06, 4)
    const masses = [s.formula]
    if (variant === 'heat') {
      const [n, task] = [molesOf(s, grams), heatTask(e, s, grams)]
      if (!clear(task)) continue
      const again = carried(n).map((mol) => chainTask(mol, ['/', counted(s.coefficient)], ['*', kJ(e.dH)]))
      if (agreeing(task, [...honestRoutes(task, { masses }), ...again])) return heatDraft(e, s, grams)
      continue
    }
    const size = (Number(grams) / Number(molar(s.formula)) / s.coefficient) * (Math.abs(e.dH) / 10)
    if (size < 1.05 || size > 950) continue
    const q = givenNumber(rng, 3, size * 0.97, size * 1.03)
    const task = gramsTask(e, s, q)
    if (!clear(task)) continue
    const again = carried(chainTask(q, ['/', kJ(Math.abs(e.dH))], ['*', counted(s.coefficient)])).map((mol) => chainTask(mol, ['*', molar(s.formula)]))
    if (agreeing(task, [...honestRoutes(task, { masses }), ...again])) return gramsDraft(e, s, q)
  }
  return null
}

export const EQUATION: PartsTemplate = {
  id: 'he.equation',
  title: 'Heat in the equation',
  description: 'Read the sign of ΔH, then find the heat for some grams of a substance, or the grams for some heat.',
  draw,
}
