/** th.calorimeter: a hot metal dropped into water, or a solid that dissolves in it, in a foam cup. */
import { formulaDisplay, nameOfFormula } from '@/engine'
import { CONSTANTS } from '@/content/chemistry/constants'
import { atomicMassList } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, honestRoutes, sumTask, type Step } from '@/content/chemistry/measure'
import { massSum } from '@/content/lessons/solutions/write'
import { coin, molar, numberPart } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { METALS, SOLIDS, type Solid } from './facts'
import { carried, change, clear, degrees, inside, negative, say, SIGNED_HINT, size, steady, told } from './write'

const KJ = CONSTANTS.joulesPerKilojoule
const C = CONSTANTS.heatWater
/** Water's 4.184 of other books beside the 4.18 used here. */
const MORE = 4.184 / 4.18

// --- hot metal in water -----------------------------------------------------------------------------------------

/** Grams of metal and its temperature, grams of water and its temperature, and the temperature both end at. */
export interface HotMetal {
  metal: string
  hot: string
  water: string
  cold: string
  end: string
}

const gained = (h: HotMetal): SigFigTask => chainTask(h.water, ['*', C], ['*', change(h.cold, h.end)])
const metalHeat = (h: HotMetal): SigFigTask => chainTask(h.water, ['*', C], ['*', change(h.cold, h.end)], ['/', h.metal], ['/', change(h.end, h.hot)])
/** A temperature change is a difference: one number, good to the tenth. */
const dropTask = (h: HotMetal): SigFigTask => sumTask(h.hot, ['-', h.end])

export function metalDraft(h: HotMetal, wording = 0): PartsDraft {
  const [up, down] = [change(h.cold, h.end), change(h.end, h.hot)]
  const [q, drop, c] = [gained(h), dropTask(h), metalHeat(h)]
  const known = METALS.filter((s) => s.c === answerText(c)).map((s) => s.name)
  return {
    title: 'The coffee cup',
    prompt: [
      `${h.metal} g of a metal is heated to ${h.hot} °C and dropped into a foam cup with ${h.water} g of water at ${h.cold} °C. Metal and water both end up at ${h.end} °C.`,
      `A foam cup holds ${h.water} g of water at ${h.cold} °C. You put in ${h.metal} g of a metal that comes straight out of a hot bath at ${h.hot} °C. After some stirring, both are at ${h.end} °C.`,
      `You want to know what a piece of metal is made of. It has a mass of ${h.metal} g. You heat it to ${h.hot} °C and lower it into ${h.water} g of water at ${h.cold} °C in a foam cup. The temperature settles at ${h.end} °C.`,
    ][wording]!,
    givens: [C.line, 'The foam cup itself takes up almost no heat, so leave it out.'],
    parts: [
      numberPart(
        {
          id: 'a',
          label: 'Heat gained by the water',
          ask: 'How many joules of heat does the water gain?',
          unit: 'J',
          nudge: 'Look only at the water for now: its own mass, its own specific heat, its own temperature change.',
          ruleCard: 'th-mct',
          reveal: [`ΔT of the water = ${h.end} °C − ${h.cold} °C = ${up} °C`, `q = ${h.water} g × ${C.text} J/(g·°C) × ${up} °C = ${told(q)} J`],
          wrongNote: 'Use the mass of the water and the two temperatures of the water.',
        },
        q,
        [
          { id: 'th_temperature_for_change', task: chainTask(h.water, ['*', C], ['*', h.end]), witness: `You multiplied by the final temperature, ${h.end} °C. The water did not start at zero.` },
          { id: 'th_same_change', task: chainTask(h.water, ['*', C], ['*', down]), witness: 'You used the temperature change of the metal for the water.' },
        ],
      ),
      numberPart(
        {
          id: 'b',
          label: 'Temperature change of the metal',
          ask: 'By how many degrees does the temperature of the metal change? Give the size of the change, without a sign.',
          unit: '°C',
          nudge: 'Where did the metal start, and where does it end?',
          ruleCard: 'th-cup',
          reveal: [`The metal goes from ${h.hot} °C to ${h.end} °C: ${h.hot} °C − ${h.end} °C = ${told(drop)} °C`],
          wrongNote: 'Take the two temperatures of the metal, and subtract the smaller from the larger.',
        },
        drop,
        [
          { id: 'th_same_change', task: sumTask(h.end, ['-', h.cold]), witness: 'That is the temperature change of the water. The metal started somewhere else.' },
          { id: 'th_temperature_for_change', value: Number(h.end), witness: 'That is the temperature both end at. The question asks how far the metal moved to get there.' },
        ],
        [h.end],
      ),
      numberPart(
        {
          id: 'c',
          label: 'Specific heat of the metal',
          ask: 'What is the specific heat of the metal?',
          unit: 'J/(g·°C)',
          nudge: 'The heat the water gained came out of the metal. How much is that for each gram and each degree of the metal?',
          ruleCard: 'th-cup',
          reveal: [
            `The metal lost the ${told(q)} J that the water gained.`,
            `c = ${told(q)} J ÷ (${h.metal} g × ${down} °C) = ${told(c)} J/(g·°C)`,
            ...(known.length > 0 ? [`In a table of specific heats, that is ${known.join(' or ')}.`] : []),
          ],
          wrongNote: 'Take the heat from the first part, and divide it by the mass and the temperature change of the metal.',
        },
        c,
        [
          { id: 'th_same_change', task: chainTask(h.water, ['*', C], ['/', h.metal]), witness: 'You divided by the temperature change of the water. The metal has one of its own.' },
          { id: 'th_heat_inverted', task: chainTask(h.metal, ['*', down], ['/', h.water], ['/', C], ['/', up]), witness: 'You divided the mass and the temperature change by the heat. That is grams times degrees for each joule.' },
          { id: 'th_temperature_for_change', task: chainTask(h.water, ['*', C], ['*', up], ['/', h.metal], ['/', h.end]), witness: `You divided by the final temperature, ${h.end} °C, in place of the temperature change of the metal.` },
        ],
      ),
    ],
    params: { variant: 'metal', ...h },
  }
}

/** One metal for each specific heat: lead and gold share theirs, and 0.129 would be the answer twice as often as any other. */
const DROPPED = METALS.filter((m, i) => METALS.findIndex((x) => x.c === m.c) === i)

function drawMetal(rng: Rng): PartsDraft | null {
  const metal = rng.pick(DROPPED)
  for (let k = 0; k < 150; k++) {
    const hot = degrees(rng, 90, 99.9)
    const cold = degrees(rng, 18, 26)
    const water = givenNumber(rng, 3, 32, 95)
    // Enough metal to warm the water by 10 to 24 degrees.
    const aim = 10.3 + rng.next() * 13
    const m = (Number(water) * Number(C.text) * aim) / (Number(metal.c) * (Number(hot) - Number(cold) - aim))
    if (m < 40 || m > 480) continue
    const grams = givenNumber(rng, 3, m * 0.97, m * 1.03)
    const [M, W] = [Number(grams) * Number(metal.c), Number(water) * Number(C.text)]
    const h: HotMetal = { metal: grams, hot, water, cold, end: ((M * Number(hot) + W * Number(cold)) / (M + W)).toFixed(1) }
    const [rise, fall] = [Number(h.end) - Number(cold), Number(hot) - Number(h.end)]
    const [heat, found] = [W * rise, (W * rise) / (Number(grams) * fall)]
    if (!steady(heat, heat * MORE) || !steady(found, found * MORE, Number(metal.c), Number(heat.toPrecision(3)) / (Number(grams) * fall))) continue
    const [q, c] = [gained(h), metalHeat(h)]
    if (Number(change(cold, h.end)) < 10 || answerText(c) !== metal.c || !clear(q) || !clear(c) || !clear(dropTask(h))) continue
    const down = change(h.end, hot)
    const again = carried(q).map((n) => chainTask(n, ['/', grams], ['/', down]))
    if (!agreeing(q, honestRoutes(q, { constants: [C] })) || !agreeing(c, [...honestRoutes(c, { constants: [C] }), ...again])) continue
    return metalDraft(h, rng.int(0, 2))
  }
  return null
}

// --- a solid that dissolves -------------------------------------------------------------------------------------

type Way = Step<'*' | '/'>[]
const solution = (solid: string, water: string) => sumTask(water, ['+', solid])
const solutionHeat = (solid: string, water: string, dT: string, ...rest: Way): SigFigTask => chainTask(solution(solid, water), ['*', C], ['*', dT], ['/', KJ], ...rest)
const molesOf = (s: Solid, grams: string): SigFigTask => chainTask(grams, ['/', molar(s.formula)])

export function dissolveDraft(s: Solid, grams: string, water: string, from: string, to: string, wording = 0): PartsDraft {
  const F = formulaDisplay(s.formula)
  const M = molar(s.formula)
  const dT = change(from, to)
  const turned = negative(dT)
  const perMole: Way = [['*', M], ['/', grams]]
  const q = solutionHeat(grams, water, dT)
  const n = molesOf(s, grams)
  const dH = solutionHeat(grams, water, turned, ...perMole)
  const name = nameOfFormula(s.formula)
  return {
    title: 'The coffee cup',
    prompt: [
      `You stir ${grams} g of ${name}, ${F}, into ${water} g of water in a foam cup. While it dissolves, the temperature goes from ${from} °C to ${to} °C.`,
      `A foam cup holds ${water} g of water at ${from} °C. When ${grams} g of ${name}, ${F}, has dissolved in it, the thermometer shows ${to} °C.`,
      `${grams} g of ${name}, ${F}, dissolves in ${water} g of water in a foam cup. The thermometer reads ${from} °C before and ${to} °C after.`,
    ][wording]!,
    givens: [
      `Specific heat of the liquid in the cup = ${C.text} J/(g·°C)`,
      'The liquid in the cup is the solution: its mass is the mass of the water and the solid together.',
      `Atomic masses in g/mol: ${atomicMassList(s.formula)}`,
    ],
    parts: [
      numberPart(
        {
          id: 'a',
          label: 'q of the liquid in the cup',
          ask: 'What is q for the liquid in the cup, in kJ? Give it with its sign.',
          unit: 'kJ',
          signed: true,
          hint: SIGNED_HINT,
          nudge: 'The thermometer sits in the liquid. Did the liquid gain heat or lose it, and how much of it is there?',
          ruleCard: 'th-dissolve',
          reveal: [
            `ΔT = ${to} °C − ${from} °C = ${say(dT)} °C`,
            `q = (${water} g + ${grams} g) × ${C.text} J/(g·°C) × ${inside(dT, '°C')} ÷ 1000 J/kJ = ${told(q)} kJ`,
          ],
          wrongNote: 'Multiply the mass of all the liquid in the cup, the specific heat and the temperature change. Then look at the unit and the sign.',
        },
        q,
        [
          { id: 'th_sign_flipped', task: solutionHeat(grams, water, turned), witness: 'The size is right, but the sign is turned. This part is about the liquid in the cup: did it get warmer or colder?' },
          { id: 'th_solute_mass_left_out', task: chainTask(water, ['*', C], ['*', dT], ['/', KJ]), witness: `You used the ${water} g of water alone. The dissolved solid changes its temperature too.` },
          { id: 'th_joules_for_kj', task: chainTask(solution(grams, water), ['*', C], ['*', dT]), witness: 'That is the number of joules. The question asks for kilojoules.' },
          { id: 'th_temperature_for_change', task: solutionHeat(grams, water, to), witness: `You multiplied by the final temperature, ${to} °C. The formula needs how far the temperature moved.` },
        ],
      ),
      numberPart(
        {
          id: 'b',
          label: `Moles of ${F}`,
          ask: `How many moles of ${F} dissolved?`,
          unit: 'mol',
          nudge: 'The scale gave you grams. What does one mole of the solid weigh?',
          ruleCard: 'th-dissolve',
          reveal: [`Molar mass of ${F}: ${massSum(s.formula)}.`, `${grams} g ÷ ${M} g/mol = ${told(n)} mol`],
          wrongNote: `Add up the molar mass of ${F} from the atomic masses, and divide the grams of solid by it.`,
        },
        n,
        [{ id: 'mo_molar_mass_inverted', task: chainTask(grams, ['*', M]), witness: 'You multiplied the grams by the molar mass.' }],
      ),
      numberPart(
        {
          id: 'c',
          label: 'ΔH of dissolving',
          ask: `What is ΔH for dissolving ${F}, in kJ/mol? Give it with its sign.`,
          unit: 'kJ/mol',
          signed: true,
          hint: SIGNED_HINT,
          nudge: 'The first part was about the liquid in the cup. Now it is the dissolving itself. Where did the heat for the first part come from, or go to?',
          ruleCard: 'th-dissolve',
          reveal: [
            `The liquid ${dT.startsWith('-') ? 'lost heat, and dissolving took it in' : 'gained heat, and dissolving gave it out'}, so ΔH is ${dT.startsWith('-') ? 'positive' : 'negative'}.`,
            `ΔH = −${inside(answerText(q), dT.startsWith('-') ? 'kJ' : '')}${dT.startsWith('-') ? '' : ' kJ'} ÷ ${told(n)} mol = ${told(dH)} kJ/mol`,
          ],
          wrongNote: 'Take q of the liquid in the cup, think about its sign, and divide it by the moles of solid.',
        },
        dH,
        [
          { id: 'th_sign_flipped', task: solutionHeat(grams, water, dT, ...perMole), witness: 'The size is right, but that is the sign for the liquid in the cup. The heat that one side gains is lost by the other.' },
          { id: 'th_per_gram', task: solutionHeat(grams, water, turned, ['/', grams]), witness: 'You divided by the grams of solid. That gives kilojoules for each gram.' },
          { id: 'th_per_gram', task: solutionHeat(grams, water, dT, ['/', grams]), witness: 'You divided by the grams of solid, which gives kilojoules for each gram. The sign still belongs to the liquid in the cup, too.' },
        ],
      ),
    ],
    params: { variant: 'dissolve', solid: s.formula, grams, water, from, to },
  }
}

function drawSolid(rng: Rng, warmer: boolean): PartsDraft | null {
  const s = rng.pick(SOLIDS.filter((x) => x.heat < 0 === warmer))
  const M = Number(molar(s.formula))
  for (let k = 0; k < 150; k++) {
    const water = givenNumber(rng, 3, 75.5, 245)
    const [W, perGram] = [Number(water), Math.abs(s.heat) * 1000 / M]
    // Grams of solid that move this much water and solid by ten degrees; from there up to a warm cup or a cold one.
    const gramsFor = (degreesWanted: number) => (W * 4.18 * degreesWanted) / (perGram - 4.18 * degreesWanted)
    const most = Math.min(s.most * W, gramsFor(warmer ? 45 : 20))
    const least = gramsFor(10.1)
    if (most <= least * 1.01) return null
    const grams = givenNumber(rng, 3, least, most)
    const from = warmer ? degrees(rng, 18, 26) : degrees(rng, 21, 28)
    const step = (Number(grams) * perGram) / ((W + Number(grams)) * 4.18)
    const to = (Number(from) + (warmer ? step : -step)).toFixed(1)
    const dT = change(from, to)
    if (Number(size(dT)) < 10 || Number(to) < 2) continue
    const heat = ((W + Number(grams)) * 4.18 * Number(size(dT))) / 1000
    const moles = Number(grams) / M
    if (!steady(heat, heat * MORE) || !steady(moles) || !steady(heat / moles, (heat / moles) * MORE, Number(heat.toPrecision(3)) / Number(moles.toPrecision(3)))) continue
    const [q, n] = [solutionHeat(grams, water, dT), molesOf(s, grams)]
    const dH = solutionHeat(grams, water, negative(dT), ['*', molar(s.formula)], ['/', grams])
    if (![q, n, dH].every(clear)) continue
    const again = carried(q).flatMap((kJ) => carried(n).map((mol) => chainTask(negative(kJ), ['/', mol])))
    const fair =
      agreeing(q, honestRoutes(q, { constants: [C] })) &&
      agreeing(n, honestRoutes(n, { masses: [s.formula] })) &&
      agreeing(dH, [...honestRoutes(dH, { constants: [C], masses: [s.formula] }), ...again])
    if (fair) return dissolveDraft(s, grams, water, from, to, rng.int(0, 2))
  }
  return null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  return planOf(seed, { metal: 55, dissolve: 45 }) === 'metal' ? drawMetal(rng) : drawSolid(rng, coin(seed, 1, 0.45))
}

export const CALORIMETER: PartsTemplate = {
  id: 'th.calorimeter',
  title: 'The coffee cup',
  description: 'Follow the heat between a hot metal and water, or between water and a solid that dissolves in it.',
  draw,
}
