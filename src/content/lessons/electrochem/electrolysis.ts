/** vc.electrolysis: cells that make current and cells that use it up, and what a melted salt turns into. */
import { formulaDisplay as show } from '@/engine'
import { capitalized } from '@/engine/nomenclature/text'
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

export interface SetUp {
  /** The start of a sentence without a full stop: "A battery runs a lamp". */
  text: string
  kind: 'voltaic' | 'electrolytic'
  /** Where the current comes from or what it does, without the name of either kind of cell. */
  why: string
}

export const SET_UPS: readonly SetUp[] = [
  { text: 'A battery runs a small lamp', kind: 'voltaic', why: 'The reaction in the battery makes the current that lights the lamp.' },
  { text: 'A coin cell keeps a watch going', kind: 'voltaic', why: 'The reaction in the coin cell makes the current that moves the watch.' },
  { text: 'A strip of zinc and a strip of copper stand in two beakers joined by a salt bridge, and a small bulb between them glows', kind: 'voltaic', why: 'The reaction of the two metals makes the current that lights the bulb.' },
  { text: 'A car battery turns the starter of an engine', kind: 'voltaic', why: 'The reaction in the battery makes the current that turns the starter.' },
  { text: 'A zinc nail and a copper coin are stuck in a lemon, and they run a tiny clock', kind: 'voltaic', why: 'The reaction of the metals in the lemon makes the current that runs the clock.' },
  { text: 'A spoon gets a coat of copper in a plating bath', kind: 'electrolytic', why: 'Current is sent through the bath to force copper onto the spoon.' },
  { text: 'A phone is charging overnight', kind: 'electrolytic', why: 'The charger pushes current into the battery and drives its reaction backward.' },
  { text: 'Water is split into hydrogen and oxygen between two wires', kind: 'electrolytic', why: 'Water does not come apart by itself. Current forces it to.' },
  { text: 'A factory makes aluminum metal from its melted oxide', kind: 'electrolytic', why: 'Aluminum oxide does not come apart by itself. A strong current forces it to.' },
  { text: 'A fork gets a thin coat of silver in a plating bath', kind: 'electrolytic', why: 'Current is sent through the bath to force silver onto the fork.' },
  { text: 'A car battery is recharged in a garage', kind: 'electrolytic', why: 'The charger pushes current into the battery and drives its reaction backward.' },
  { text: 'A steel faucet gets a shiny coat of chromium in a plating bath', kind: 'electrolytic', why: 'Current is sent through the bath to force chromium onto the steel.' },
]

export interface Salt {
  formula: string
  /** `inSalt` is the metal's part of the salt's name: "lead(II)" for a metal with more than one common charge. */
  metal: { name: string; inSalt: string; symbol: string; charge: 1 | 2 }
  halogen: { name: string; symbol: string; ion: string }
}

const METAL = { Na: ['sodium', 1], K: ['potassium', 1], Li: ['lithium', 1], Mg: ['magnesium', 2], Ca: ['calcium', 2], Zn: ['zinc', 2], Pb: ['lead', 2] } as const
const HALOGEN = { Cl: ['chlorine', 'chloride'], Br: ['bromine', 'bromide'], I: ['iodine', 'iodide'] } as const
const salt = (m: keyof typeof METAL, x: keyof typeof HALOGEN): Salt => ({
  formula: `${m}${x}${METAL[m][1] === 2 ? '2' : ''}`,
  metal: { name: METAL[m][0], inSalt: m === 'Pb' ? 'lead(II)' : METAL[m][0], symbol: m, charge: METAL[m][1] },
  halogen: { name: HALOGEN[x][0], symbol: x, ion: HALOGEN[x][1] },
})
export const SALTS: readonly Salt[] = [salt('Na', 'Cl'), salt('K', 'Cl'), salt('Mg', 'Cl'), salt('Ca', 'Cl'), salt('K', 'Br'), salt('Na', 'Br'), salt('Li', 'Cl'), salt('Pb', 'Br'), salt('Zn', 'Cl'), salt('K', 'I')]

export function electrolysisDraft(setUp: SetUp, { formula, metal, halogen }: Salt, ask: 'oxidation' | 'reduction', order: readonly number[] = [0, 1, 2, 3]): PartsDraft {
  const metalIon = show(`${metal.symbol}^${metal.charge === 1 ? '' : metal.charge}+`)
  const halide = show(`${halogen.symbol}^-`)
  const element = show(`${halogen.symbol}2`)
  const offered = [
    { id: 'metal', text: `${capitalized(metal.name)}, ${metal.symbol}` },
    { id: 'halogen', text: `${capitalized(halogen.name)}, ${element}` },
    { id: 'metalIon', text: `${capitalized(metal.inSalt)} ions, ${metalIon}` },
    { id: 'halide', text: `${capitalized(halogen.ion)} ions, ${halide}` },
  ]
  const choices = order.map((i) => offered[i]!)
  const already = 'You named ions that are in the melt from the start. What forms is what they turn into at the electrode.'
  const place = ask === 'oxidation' ? 'anode' : 'cathode'
  return {
    title: 'Driving it backward',
    prompt: `Set-up 1: ${setUp.text}. Set-up 2: Two carbon rods joined to a power supply stand in melted ${metal.inSalt} ${halogen.ion}, ${show(formula)}.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Set-up 1',
          ask: 'Which kind of cell is at work in set-up 1?',
          kind: 'choice',
          answer: setUp.kind,
          choices: [
            { id: 'voltaic', text: 'Voltaic cell' },
            { id: 'electrolytic', text: 'Electrolytic cell' },
          ],
          layout: 'row',
          nudge: 'Is a reaction making the current here, or is current making a reaction happen?',
          ruleCard: 'vc-electrolysis',
          reveal: [setUp.why, `So it is ${setUp.kind === 'voltaic' ? 'a voltaic' : 'an electrolytic'} cell.`],
          wrongNote: 'Ask where the current comes from.',
        },
        [{ id: 'vc_cell_type_swapped', answer: setUp.kind === 'voltaic' ? 'electrolytic' : 'voltaic', witness: setUp.kind === 'voltaic' ? 'You said that this cell is being fed with current from outside. Look again at what the current does here.' : 'You said that this cell makes current. Look again at where its current comes from.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'At the cathode',
          ask: 'What forms at the cathode in set-up 2?',
          kind: 'choice',
          answer: 'metal',
          choices,
          layout: 'stack',
          nudge: 'The cathode hands out electrons. Which of the two ions in the melt is short of electrons?',
          ruleCard: 'vc-electrolysis',
          reveal: [`${metalIon} is drawn to the cathode and takes electrons there: ${metalIon} + ${metal.charge === 1 ? '' : metal.charge}e⁻ → ${metal.symbol}`],
          wrongNote: 'Think about which ion the cathode attracts, and what it turns into.',
        },
        [
          { id: 'vc_products_swapped', answer: 'halogen', witness: `To get ${halogen.name}, the ${halide} ions would have to lose electrons. The cathode hands electrons out.` },
          { id: 'vc_ion_not_element', answer: 'metalIon', witness: already },
          { id: 'vc_ion_not_element', answer: 'halide', witness: already },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'At the anode',
          ask: 'And what forms at the anode in set-up 2?',
          kind: 'choice',
          answer: 'halogen',
          choices,
          layout: 'stack',
          nudge: 'The anode collects electrons. Which of the two ions in the melt has some to give?',
          ruleCard: 'vc-electrolysis',
          reveal: [`${halide} is drawn to the anode and gives electrons up there: 2${halide} → ${element} + 2e⁻`],
          wrongNote: 'Think about which ion the anode attracts, and what it turns into.',
        },
        [
          { id: 'vc_products_swapped', answer: 'metal', witness: `To get ${metal.name}, the ${metalIon} ions would have to take electrons. The anode collects electrons.` },
          { id: 'vc_ion_not_element', answer: 'halide', witness: already },
          { id: 'vc_ion_not_element', answer: 'metalIon', witness: already },
        ],
      ),
      makePart(
        {
          id: 'd',
          label: ask === 'oxidation' ? 'Where oxidation happens' : 'Where reduction happens',
          ask: `Finish this sentence so that it is true for both kinds of cell: “In any cell, ${ask} happens at …”`,
          kind: 'choice',
          answer: place,
          choices: [
            { id: 'anode', text: 'its anode' },
            { id: 'cathode', text: 'its cathode' },
          ],
          layout: 'row',
          nudge: `Is ${ask} a loss or a gain of electrons? Then think of what each electrode did in set-up 2.`,
          ruleCard: 'vc-jobs',
          reveal: [`${ask === 'oxidation' ? 'Oxidation is losing electrons' : 'Reduction is gaining electrons'}, and that happens at the ${place}: in set-up 2 it is where ${ask === 'oxidation' ? `${halide} loses electrons` : `${metalIon} gains electrons`}. In a cell that makes current it is the same.`],
          wrongNote: 'Think of what happened to the ions in set-up 2.',
        },
        [{ id: 'vc_anode_cathode_swapped', answer: place === 'anode' ? 'cathode' : 'anode', witness: ask === 'oxidation' ? 'In set-up 2, ions gain electrons at that electrode. Is that what oxidation means?' : 'In set-up 2, ions lose electrons at that electrode. Is that what reduction means?' }],
      ),
    ],
    params: { setUp: setUp.text, salt: formula, variant: `${setUp.kind}, ${ask}` },
  }
}

const saltsWith = (symbol: string) => SALTS.filter((s) => s.halogen.symbol === symbol)

function draw(rng: Rng, seed: number): PartsDraft {
  const [kind, ask] = planOf(seed, { 'voltaic oxidation': 25, 'voltaic reduction': 25, 'electrolytic oxidation': 25, 'electrolytic reduction': 25 }).split(' ') as [SetUp['kind'], 'oxidation' | 'reduction']
  const setUp = rng.pick(SET_UPS.filter((s) => s.kind === kind))
  // Six of the ten salts are chlorides; drawn evenly, chlorine would be a safe guess.
  const roll = rng.next()
  return electrolysisDraft(setUp, rng.pick(saltsWith(roll < 0.48 ? 'Cl' : roll < 0.84 ? 'Br' : 'I')), ask, rng.shuffle([0, 1, 2, 3]))
}

export const ELECTROLYSIS: PartsTemplate = {
  id: 'vc.electrolysis',
  title: 'Driving it backward',
  description: 'Tell a cell that makes current from one that uses it up, and say what a melted salt turns into.',
  draw,
}
