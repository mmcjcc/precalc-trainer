/** sn.henry: a gas in water. What warming or cooling does to it, and what a new pressure does. */
import { formulaDisplay } from '@/engine'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { coin, cleanAnswer, numberPart } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { across, near } from './write'

export interface DissolvedGas {
  formula: string
  name: string
  /** Grams per liter of water at 1 atm, from 30 °C up to 10 °C. */
  range: readonly [number, number]
  /** Where she meets it. */
  places: readonly [string, string]
}
export const GASES: readonly DissolvedGas[] = [
  { formula: 'CO2', name: 'carbon dioxide', range: [1.26, 2.31], places: ['A sealed bottle of sparkling water holds dissolved carbon dioxide, CO₂.', 'Rivers and lakes take up carbon dioxide, CO₂, from the air.'] },
  { formula: 'O2', name: 'oxygen', range: [0.036, 0.054], places: ['The water of a fish tank holds dissolved oxygen, O₂, and fish need it to breathe.', 'A river takes up oxygen, O₂, from the air above it.'] },
  { formula: 'N2', name: 'nitrogen', range: [0.0169, 0.0232], places: ['A diver’s body is mostly water, and nitrogen, N₂, dissolves in water.', 'The air above a lake is mostly nitrogen, N₂, and some of it dissolves in the water.'] },
  { formula: 'CH4', name: 'methane', range: [0.0194, 0.0296], places: ['Water deep in the ground can hold dissolved methane, CH₄.', 'Methane, CH₄, bubbles up through a swamp, and some of it dissolves in the water.'] },
]
export const gasOf = (formula: string): DissolvedGas => GASES.find((g) => g.formula === formula)!

export interface Warming {
  from: number
  to: number
}
export interface HenryCase {
  s1: string
  p1: string
  /** The new pressure, or the solubility that is wanted. */
  given: string
  wanted: 'solubility' | 'pressure'
}

function warmingPart(g: DissolvedGas, { from, to }: Warming): Part {
  const warmer = to > from
  const F = formulaDisplay(g.formula)
  return makePart(
    {
      id: 'a',
      label: `When the water is ${warmer ? 'warmed' : 'cooled'}`,
      ask: `The water goes from ${from} °C to ${to} °C, and the pressure of ${F} above it stays the same. How does the solubility of ${F} change?`,
      kind: 'choice',
      layout: 'stack',
      choices: [
        { id: 'more', text: 'It gets more soluble' },
        { id: 'less', text: 'It gets less soluble' },
        { id: 'same', text: 'It stays equally soluble' },
      ],
      answer: warmer ? 'less' : 'more',
      nudge: 'Think of a soda in the sun and a soda in the refrigerator. Which one keeps its fizz?',
      ruleCard: 'sn-gas',
      reveal: [warmer ? `Warmer molecules of ${F} move faster and escape from the water more easily, so less of the gas stays dissolved.` : `Colder molecules of ${F} move more slowly and escape from the water less easily, so more of the gas stays dissolved.`],
      wrongNote: 'Temperature does change how much of a gas stays in the water. Picture its particles: do they escape more easily now, or less?',
    },
    [{ id: 'sn_gas_like_solid', answer: warmer ? 'more' : 'less', witness: `You let ${F} behave like sugar or salt, which dissolve better in warm water.` }],
  )
}

function pressurePart(g: DissolvedGas, c: HenryCase): Part {
  const F = formulaDisplay(g.formula)
  const before = `At one steady temperature, ${c.s1} g of ${F} dissolves in a liter of water when its pressure is ${c.p1} atm.`
  const base = {
    id: 'b',
    nudge: 'At one temperature, does more pressure push more gas into the water or less? By what factor?',
    ruleCard: 'sn-gas',
    wrongNote: 'Set up S₁/P₁ = S₂/P₂, put in the three numbers you know, and check that solubility and pressure move the same way.',
  }
  if (c.wanted === 'solubility') {
    const task = chainTask(c.s1, ['*', c.given], ['/', c.p1])
    return numberPart(
      {
        ...base,
        label: 'Solubility at the new pressure',
        ask: `${before} How many grams dissolve in a liter when the pressure is ${c.given} atm?`,
        unit: 'g/L',
        reveal: [`S₂ = S₁ × P₂/P₁ = ${c.s1} g/L × ${c.given} atm ÷ ${c.p1} atm = ${answerText(task)} g/L`],
      },
      task,
      [{ id: 'sn_henry_flipped', task: chainTask(c.s1, ['*', c.p1], ['/', c.given]), witness: `You turned the pressures over. The pressure went ${Number(c.given) > Number(c.p1) ? 'up' : 'down'}, and your solubility went the other way.` }],
    )
  }
  const task = chainTask(c.p1, ['*', c.given], ['/', c.s1])
  return numberPart(
    {
      ...base,
      label: 'Pressure that is needed',
      ask: `${before} What pressure makes ${c.given} g dissolve in a liter?`,
      unit: 'atm',
      reveal: [`P₂ = P₁ × S₂/S₁ = ${c.p1} atm × ${c.given} g/L ÷ ${c.s1} g/L = ${answerText(task)} atm`],
    },
    task,
    [{ id: 'sn_henry_flipped', task: chainTask(c.p1, ['*', c.s1], ['/', c.given]), witness: `You turned the solubilities over. You want ${Number(c.given) > Number(c.s1) ? 'more' : 'less'} gas in the water, and your pressure went the other way.` }],
  )
}

export function henryDraft(g: DissolvedGas, warming: Warming, c: HenryCase, place = g.places[0]): PartsDraft {
  return {
    title: 'Gases under pressure',
    prompt: place,
    parts: [warmingPart(g, warming), pressurePart(g, c)],
    params: { variant: c.wanted, gas: g.formula, warmer: warming.to > warming.from, ...c },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const wanted = planOf(seed, { solubility: 60, pressure: 40 })
  const g = rng.pick(GASES)
  const cold = rng.int(3, 14)
  const warm = rng.int(20, 34)
  const warming = coin(seed, 1, 0.5) ? { from: cold, to: warm } : { from: warm, to: cold }
  const k = across(rng, ...g.range)
  const p1 = givenNumber(rng, 3, 0.85, 5.9)
  const s1 = near(rng, k * Number(p1), 0.01)
  // The pressure changes clearly, up or down.
  const factor = across(rng, 1.4, 4.2) ** (rng.chance(0.65) ? 1 : -1)
  const p2 = Number(p1) * factor
  if (p2 < 0.6 || p2 > 9.8) return null
  const c: HenryCase = { s1, p1, wanted, given: wanted === 'solubility' ? near(rng, p2) : near(rng, Number(s1) * factor) }
  const task = wanted === 'solubility' ? chainTask(s1, ['*', c.given], ['/', p1]) : chainTask(p1, ['*', c.given], ['/', s1])
  return cleanAnswer(task) ? henryDraft(g, warming, c, rng.pick(g.places)) : null
}

export const HENRY: PartsTemplate = {
  id: 'sn.henry',
  title: 'Gases under pressure',
  description: 'Say what warming or cooling does to a dissolved gas, and find its solubility at a new pressure.',
  draw,
}
