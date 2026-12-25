/** co.change: how far one solution's freezing or boiling point moves, and where it ends up. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { answerText, chainTask, counted, givenNumber, sumTask } from '@/content/chemistry/measure'
import { across, carried, massAgrees, massesLine, massLine, massSlips } from '@/content/lessons/solutions/write'
import { cleanAnswer, molar, numberPart, sameAgain, type Slip } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { atomSlip, called, comesApart, noTie, other, SOLUTES, SPLITS, UNIT_LINE, WATER_K, WATER_POINTS, type Change, type Solute } from './write'

const KG = CONSTANTS.gramsPerKilogram
const EXACT = { freezing: { text: '0', exact: true }, boiling: { text: '100', exact: true } } as const

/** The molality as printed, or grams of the solute in grams of water. */
export type Amount = { m: string } | { grams: string; water: string }

const molalityTask = (s: Solute, grams: string, water: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)], ['/', water], ['*', KG])
type Steps = Parameters<typeof chainTask>[1][]
/** K × (what is counted) × m, with m still as its own calculation when it comes from grams. */
function deltaTask(s: Solute, amount: Amount, change: Change, count: number): SigFigTask {
  const last: Steps = 'm' in amount ? [['*', amount.m]] : [['*', amount.grams], ['/', molar(s.formula)], ['/', amount.water], ['*', KG]]
  return chainTask(WATER_K[change], ['*', counted(count)], ...last)
}
const pointTask = (change: Change, delta: SigFigTask, turned = false): SigFigTask => sumTask(EXACT[change], [(change === 'boiling') !== turned ? '+' : '-', delta])

const WORDS = {
  freezing: { label: 'New freezing point', begins: 'At what temperature does the solution begin to freeze?', letter: 'Kf', other: 'boiling' },
  boiling: { label: 'New boiling point', begins: 'At what temperature does the solution begin to boil?', letter: 'Kb', other: 'freezing' },
} as const

const FROM_MOLALITY: Record<Change, readonly ((s: Solute, m: string) => string)[]> = {
  freezing: [
    (s, m) => `A solution of ${called(s)}, in water has a molality of ${m} mol/kg. You cool it slowly until the first ice appears.`,
    (s, m) => `You stir ${called(s)}, into water until the molality is ${m} mol/kg, and put the solution in a freezer.`,
    (s, m) => `A bottle in the lab is labeled “${s.short} in water, ${m} mol/kg”. On a winter night it is left outside.`,
  ],
  boiling: [
    (s, m) => `A solution of ${called(s)}, in water has a molality of ${m} mol/kg. You heat it slowly until it boils.`,
    (s, m) => `You stir ${called(s)}, into water until the molality is ${m} mol/kg, and put the solution on a hot plate.`,
    (s, m) => `A bottle in the lab is labeled “${s.short} in water, ${m} mol/kg”. You pour some of it into a beaker and bring it to a boil.`,
  ],
}
const FROM_GRAMS: Record<Change, readonly ((s: Solute, grams: string, water: string) => string)[]> = {
  freezing: [
    (s, g, w) => `You dissolve ${g} g of ${called(s)}, in ${w} g of water and cool the solution slowly until the first ice appears.`,
    (s, g, w) => `A jar holds ${w} g of water with ${g} g of ${called(s)}, dissolved in it. It stands outside on a winter night.`,
  ],
  boiling: [
    (s, g, w) => `You dissolve ${g} g of ${called(s)}, in ${w} g of water and heat the solution slowly until it boils.`,
    (s, g, w) => `A pot on a hot plate holds ${w} g of water with ${g} g of ${called(s)}, dissolved in it.`,
  ],
}
/** For more solute than cold water can hold. */
const IN_HOT_WATER = {
  molality: (s: Solute, m: string) => `You stir ${called(s)}, into hot water until the molality is ${m} mol/kg, and go on heating until the solution boils.`,
  grams: (s: Solute, g: string, w: string) => `You stir ${g} g of ${called(s)}, into ${w} g of water on a hot plate and go on heating until the solution boils.`,
}

function opening(s: Solute, change: Change, amount: Amount, m: string, wording: number): string {
  const hot = change === 'boiling' && Number(m) > s.cold
  if ('m' in amount) return hot ? IN_HOT_WATER.molality(s, m) : FROM_MOLALITY[change][wording]!(s, m)
  // The pot of the second wording already stands on a hot plate.
  return hot && wording % 2 === 0 ? IN_HOT_WATER.grams(s, amount.grams, amount.water) : FROM_GRAMS[change][wording % 2]!(s, amount.grams, amount.water)
}

function countPart(s: Solute): Part {
  const atoms = atomSlip(s)
  return makePart(
    {
      id: 'a',
      label: 'Particles from one unit',
      ask: `When one unit of ${s.short} dissolves, how many particles does it turn into? (This is i.)`,
      kind: 'exact',
      answer: String(s.i),
      hint: 'Type a whole number.',
      nudge: 'Is it a molecule or a salt? If it is a salt, which ions does it come apart into, and how many of each?',
      ruleCard: 'co-count',
      reveal: [`${comesApart(s)}, so i = ${s.i}.`],
      wrongNote: s.molecule ? 'Think about whether anything in this formula comes apart in water.' : 'Write out the ions of the salt, and count every one of them.',
    },
    [
      !s.molecule && { id: 'co_particles_left_out', answer: '1', witness: `You counted ${s.short} as one particle. In water its ions go their own ways.` },
      atoms && { ...atoms, answer: String(s.atoms) },
    ],
  )
}

function molalityPart(s: Solute, grams: string, water: string): Part {
  const task = molalityTask(s, grams, water)
  const M = molar(s.formula)
  const kilograms = answerText(chainTask(water, ['/', KG]))
  return numberPart(
    {
      id: 'a',
      label: 'Molality',
      ask: 'What is the molality of the solution?',
      unit: 'mol/kg',
      nudge: 'Molality is moles of solute for each kilogram of water. Which two numbers do you have to change first?',
      ruleCard: 'co-shift',
      reveal: [massLine({ formula: s.formula, name: s.name, top: s.hot }), `${grams} g ÷ ${M} g/mol ÷ ${kilograms} kg = ${answerText(task)} mol/kg`],
      wrongNote: 'Turn the grams of solute into moles and the grams of water into kilograms. Then divide.',
    },
    task,
    [
      { id: 'sn_grams_not_kg', task: chainTask(grams, ['/', M], ['/', water]), witness: 'You divided by the grams of water as they are. That gives moles per gram.' },
      { id: 'sn_grams_for_moles', task: chainTask(grams, ['/', water], ['*', KG]), witness: 'You divided the grams of solute by the kilograms of water. The solute has to be in moles.' },
      ...massSlips(grams, { formula: s.formula, name: s.name, top: s.hot }, ['/', water], ['*', KG]),
    ],
  )
}

export function changeDraft(s: Solute, change: Change, amount: Amount, wording = 0): PartsDraft {
  const w = WORDS[change]
  const direct = 'm' in amount
  const delta = deltaTask(s, amount, change, s.i)
  const point = pointTask(change, delta)
  const m = direct ? amount.m : answerText(molalityTask(s, amount.grams, amount.water))
  const [K, D] = [WATER_K[change].text, answerText(delta)]
  const old = EXACT[change].text
  const slips: Slip[] = [
    { id: 'co_kf_for_kb', task: deltaTask(s, amount, other(change), s.i), witness: `You used the constant for ${w.other}. This solution is ${change}.` },
    { id: 'co_particles_left_out', task: deltaTask(s, amount, change, 1), witness: `You multiplied K by the molality of ${s.short} and left out how many particles each unit gives.` },
  ]
  if (s.polyatomic) slips.push({ id: 'aq_polyatomic_split', task: deltaTask(s, amount, change, s.atoms), witness: `You multiplied by the number of atoms in ${s.short}. The atoms inside a polyatomic ion stay together.` })
  return {
    title: change === 'freezing' ? 'Freezing point of a solution' : 'Boiling point of a solution',
    prompt: `${opening(s, change, amount, m, wording)} ${SPLITS}`,
    givens: [WATER_K.freezing.line, WATER_K.boiling.line, UNIT_LINE, WATER_POINTS, ...(direct ? [] : [massesLine({ formula: s.formula, name: s.name, top: s.hot })])],
    parts: [
      direct ? countPart(s) : molalityPart(s, amount.grams, amount.water),
      numberPart(
        {
          id: 'b',
          label: `Change in ${change} point`,
          ask: `${direct ? '' : `Each unit of ${s.short} gives ${s.i} ${s.i === 1 ? 'particle' : 'particles'} in water. `}By how many degrees does the ${change} point move? Give the size of the change, without a sign.`,
          unit: '°C',
          nudge: 'You need three things: the particles from one unit, a constant, and the molality. Two constants are printed. Which of them belongs to this change?',
          ruleCard: 'co-shift',
          reveal: [`ΔT = i × ${w.letter} × m = ${s.i} × ${K} × ${m} = ${D} °C`],
          wrongNote: 'Multiply the particles from one unit, the constant for this change, and the molality.',
        },
        delta,
        slips,
      ),
      numberPart(
        {
          id: 'c',
          label: w.label,
          ask: w.begins,
          unit: '°C',
          signed: true,
          nudge: 'Start from the temperature for pure water. Which way do dissolved particles push it?',
          ruleCard: 'co-shift',
          reveal: [`${old} °C ${change === 'freezing' ? '−' : '+'} ${D} °C = ${answerText(point).replace('-', '−')} °C`],
          wrongNote: 'Take the change you just found, and move the temperature for pure water by that much, the right way.',
        },
        point,
        [
          { id: 'co_point_wrong_way', task: pointTask(change, delta, true), witness: change === 'freezing' ? 'You put the new freezing point above the one of pure water. If you only meant the size of the change: a temperature needs its sign.' : 'You took the change away from the boiling point of pure water.' },
          // Below freezing, the change typed as it is is the slip above.
          ...(change === 'boiling' ? sameAgain(delta) : []).map((same): Slip => ({ id: 'co_change_as_point', ...same, witness: 'That is the size of the change again. It says how far the boiling point moves, not where it ends up.' })),
        ],
      ),
    ],
    params: { variant: `${change}, ${direct ? 'molality' : 'grams'}`, solute: s.formula, ...(direct ? { m: amount.m } : { grams: amount.grams, water: amount.water }) },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'freezing molality': 33, 'freezing grams': 22, 'boiling molality': 27, 'boiling grams': 18 })
  const [change, from] = plan.split(' ') as [Change, 'molality' | 'grams']
  const s = rng.pick(SOLUTES)
  // Under about 0.2 mol/kg a boiling point moves by less than a tenth of a degree.
  const x = across(rng, change === 'boiling' ? 0.205 : 0.105, change === 'boiling' ? s.hot : s.cold)
  const wording = rng.int(0, 2)
  let amount: Amount
  let printed: SigFigTask[] = []
  if (from === 'molality') amount = { m: givenNumber(rng, 3, x * 0.95, Math.min(2.95, x * 1.05)) }
  else {
    const water = givenNumber(rng, 3, 125, 875)
    const grams = (x * Number(water) * Number(molar(s.formula))) / 1000
    if (grams < 1.05 || grams > 700) return null
    amount = { grams: givenNumber(rng, 3, grams * 0.95, grams * 1.05), water }
    const m = molalityTask(s, amount.grams, water)
    printed = carried(m).map((v) => chainTask(WATER_K[change], ['*', counted(s.i)], ['*', v]))
    if (!massAgrees(m, s.formula) || !agreeing(deltaTask(s, amount, change, s.i), printed)) return null
  }
  const delta = deltaTask(s, amount, change, s.i)
  // From the molality as printed, and with one digit more.
  if (!cleanAnswer(delta) || !noTie(delta, printed)) return null
  const onward = pointTask(change, delta)
  return cleanAnswer(onward) && agreeing(onward, carried(delta).map((v) => sumTask(EXACT[change], [change === 'boiling' ? '+' : '-', v]))) ? changeDraft(s, change, amount, wording) : null
}

export const CHANGE: PartsTemplate = {
  id: 'co.change',
  title: 'How far does it move?',
  description: 'Find how much a solute lowers the freezing point or raises the boiling point of water, and the new temperature.',
  draw,
}
