/** he.hess: ΔH of a target equation from two or three others that are turned around, multiplied, or used as they stand. */
import { coin } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import type { ChemReaction } from '@/content/chemistry/equations'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { canTurn, line, thermo, type Thermo } from './equations'
import { inside, say, TENTH_HINT, tenthsAnswer, tenthsSlip } from './write'

// ---------------------------------------------------------------------------
// Which equations lead to which target
// ---------------------------------------------------------------------------

/** "target: the equations it is built from". What each one is multiplied by is worked out, never typed. */
export const SETS: readonly string[] = [
  'co: co2 o.co', 'co: co2 r.c.co2', 'o.co: co2 co', 'r.c.co2: co2 o.co', 'r.c.co2: co o.co',
  'no2: no o.no', 'no: no2 o.no', 'o.no: no no2', 'so3: so2 o.so2', 'so2: so3 o.so2', 'o.so2: so2 so3',
  'r.fe2o3.co: fe2o3 o.co', 'r.fe2o3.al: fe2o3 al2o3', 'r.fe2o3.h2: steam fe2o3', 'r.fe2o3.c.co: co fe2o3', 'fe2o3: al2o3 r.fe2o3.al',
  'r.mg.co2: co2 mgo', 'r.shift: steam o.co', 'r.c.steam: co steam', 'r.ch4.steam: ch4 r.c.steam',
  'o.hcl: steam hcl', 'hcl: steam o.hcl', 'nh3: steam o.nh3.n2', 'no: o.nh3 o.nh3.n2', 'o.nh3.n2: no o.nh3', 'r.co.no: no o.co', 'r.so2.co: so2 o.co',
  'r.c2h4: c2h4 c2h6', 'c2h6: c2h4 r.c2h4', 'r.c2h2: c2h2 c2h6',
  'ch4: co2 h2o b.ch4', 'c2h2: co2 h2o b.c2h2', 'c2h4: co2 h2o b.c2h4', 'c2h6: co2 h2o b.c2h6', 'b.ch4: co2 h2o ch4', 'b.c2h4: co2 h2o c2h4', 'b.ch4.g: co2 steam ch4',
  'r.c2h4: h2o b.c2h4 b.c2h6', 'r.c2h2: h2o b.c2h2 b.c2h6', 'r.ch4.steam: steam b.ch4.g o.co', 'r.ch4.steam: co steam ch4',
  'caco3: co2 cao r.caco3', 'r.caco3: co2 cao caco3', 'r.fe2o3.c: co fe2o3 o.co', 'r.fe2o3.co: steam o.co r.fe2o3.h2', 'r.fe2o3.al: steam al2o3 r.fe2o3.h2',
  'r.shift: co2 co steam', 'r.c.steam: co2 steam o.co', 'r.co.no: co2 co no', 'r.so2.co: co2 co so2', 'nh3: steam no o.nh3', 'c2h4: c2h2 r.c2h4 r.c2h2',
  'c2h2: co2 steam b.c2h2.g', 'c2h4: co2 steam b.c2h4.g', 'c2h6: co2 steam b.c2h6.g', 'b.c2h4.g: co2 steam c2h4', 'r.c2h2: steam b.c2h2.g b.c2h6.g',
  'r.ch4.co2: co co2 ch4', 'r.ch4.co2: b.ch4.g steam o.co', 'r.co.no2: no2 no o.co', 'r.so2.no2: so2 so3 o.no', 'r.no.h2: steam no', 'r.c3h8: c3h8 c2h4 ch4',
]

/** What an equation may be multiplied by, in halves: ±½, ±1, ±3/2, ±2. */
const HALVES = [1, -1, 2, -2, 3, -3, 4, -4]

/** Moles of each substance made (+) or used (−) by the equation. */
export function net(r: ChemReaction): Map<string, number> {
  const out = new Map<string, number>()
  for (const s of r.species) out.set(`${s.formula}(${s.state})`, (out.get(`${s.formula}(${s.state})`) ?? 0) + (s.side === 'product' ? 1 : -1) * s.coefficient)
  return out
}

/** The one set of multipliers, in halves, that turns these equations into the target. Throws when there is none. */
function halvesFor(target: Thermo, given: readonly Thermo[]): number[] {
  const wanted = net(target.r)
  const nets = given.map((e) => net(e.r))
  const names = [...new Set([wanted, ...nets].flatMap((m) => [...m.keys()]))]
  const works = (hs: readonly number[]) => names.every((x) => nets.reduce((sum, m, i) => sum + hs[i]! * (m.get(x) ?? 0), 0) === 2 * (wanted.get(x) ?? 0))
  const all = given.reduce<number[][]>((lists) => lists.flatMap((l) => HALVES.map((h) => [...l, h])), [[]])
  const found = all.find(works)
  if (!found) throw new Error(`enthalpy: ${given.map((e) => e.r.id).join(', ')} do not lead to ${target.r.id}`)
  return found
}

/** One way to print a set: each equation and the target forwards or turned around, with what each one is multiplied by. */
export interface HessCase {
  target: Thermo
  given: readonly Thermo[]
  halves: readonly number[]
}
export const hessCase = (target: Thermo, given: readonly Thermo[]): HessCase => ({ target, given, halves: halvesFor(target, given) })

const isPrinted = (h: number): boolean => h === 2
const isTurned = (h: number): boolean => h < 0
const isScaled = (h: number): boolean => Math.abs(h) !== 2

let cases: { set: string; all: HessCase[] }[] | undefined
/** Every way to print every set that asks for something: at least one equation is turned, and at most one is used as it stands. */
function allCases(): { set: string; all: HessCase[] }[] {
  return (cases ??= SETS.map((set) => {
    const [goal, list] = set.split(': ') as [string, string]
    const ids = list.split(' ')
    const base = halvesFor(thermo(goal), ids.map((id) => thermo(id)))
    const ways = [goal, ...ids].reduce<boolean[][]>((lists, id) => lists.flatMap((l) => (canTurn(id) ? [[...l, false], [...l, true]] : [[...l, false]])), [[]])
    const all = ways.map(([back, ...backs]): HessCase => ({
      target: thermo(goal, back),
      given: ids.map((id, i) => thermo(id, backs[i])),
      halves: base.map((h, i) => h * (back ? -1 : 1) * (backs[i] ? -1 : 1)),
    }))
    return { set, all: all.filter((c) => c.halves.some(isTurned) && c.halves.filter(isPrinted).length <= 1) }
  }))
}

// ---------------------------------------------------------------------------
// The problem
// ---------------------------------------------------------------------------

const TIMES: Record<number, string> = { 1: '½', 2: '1', 3: '3/2', 4: '2' }
const timesOf = (h: number): string => `${h < 0 ? '−' : ''}${TIMES[Math.abs(h)]!}`
const product = (h: number, dH: number): number => (h * dH) / 2
const howOf = (h: number): string => [isTurned(h) ? 'turned around' : '', isScaled(h) ? `times ${TIMES[Math.abs(h)]!}` : ''].filter(Boolean).join(' and ')

const TODO = [
  { id: 'use', text: 'Use it as printed' },
  { id: 'reverse', text: 'Reverse it' },
  { id: 'multiply', text: 'Multiply it' },
  { id: 'both', text: 'Reverse and multiply it' },
]
const todoOf = (h: number): string => (isTurned(h) ? (isScaled(h) ? 'both' : 'reverse') : isScaled(h) ? 'multiply' : 'use')

const FORGOT_TURN = 'The equation has to run the other way here, and you kept its sign.'
const FORGOT_SCALE = 'The equation has to be multiplied here, and its ΔH with it. You left the size of ΔH as it was.'

function choicePart(id: string, n: number, h: number, dH: number): Part {
  const answer = todoOf(h)
  const slips: PartTrap[] = []
  // Only what the choice itself shows: a step that is needed and is not in it.
  for (const c of TODO) {
    if (c.id === answer) continue
    const turns = c.id === 'reverse' || c.id === 'both'
    const scales = c.id === 'multiply' || c.id === 'both'
    if (isTurned(h) && !turns) slips.push({ id: 'he_not_reversed', answer: c.id, witness: 'Look at the sides again. Are the substances of this equation on the side where the target needs them?' })
    else if (isScaled(h) && !scales) slips.push({ id: 'he_not_scaled', answer: c.id, witness: 'Look at the coefficients again. Does this equation give the moles that the target needs?' })
  }
  return makePart(
    {
      id,
      label: `Equation ${n}`,
      ask: `What has to be done to equation ${n}?`,
      kind: 'choice',
      answer,
      choices: TODO,
      hint: 'Choose one. Multiplying by a fraction counts as multiplying.',
      nudge: 'Pick a substance of this equation. Compare its side and its number of moles with what the target needs, or with what has to cancel.',
      ruleCard: 'he-hess',
      reveal: [
        isPrinted(h)
          ? `Equation ${n} already has its substances on the sides and in the amounts that are needed. It adds ${say(dH)} kJ.`
          : `Equation ${n} is needed ${howOf(h)}: ${timesOf(h)} × ${inside(dH, 'kJ')} = ${say(product(h, dH))} kJ.`,
      ],
      wrongNote: 'Compare the sides first, and then the number of moles.',
    },
    slips,
  )
}

function numberPartOf(id: string, n: number, h: number, dH: number): Part {
  const value = product(h, dH)
  const size = (Math.abs(h) * dH) / 2
  return makePart(
    {
      id,
      label: `What equation ${n} contributes`,
      ask: `How many kilojoules does equation ${n} contribute to ΔH of the target? Give the number with its sign.`,
      ...tenthsAnswer(value),
      unit: 'kJ',
      hint: TENTH_HINT,
      nudge: 'Pick a substance of this equation. Compare its side and its number of moles with what the target needs, or with what has to cancel.',
      ruleCard: 'he-hess',
      reveal: [`Equation ${n} is needed ${howOf(h)}: ${timesOf(h)} × ${inside(dH, 'kJ')} = ${say(value)} kJ`],
      wrongNote: 'Decide whether the equation has to be turned around, and what it has to be multiplied by. Do the same to its ΔH.',
    },
    [
      isTurned(h) && tenthsSlip('he_not_reversed', size, FORGOT_TURN),
      isScaled(h) && tenthsSlip('he_not_scaled', isTurned(h) ? -dH : dH, FORGOT_SCALE),
      isTurned(h) && isScaled(h) && tenthsSlip('he_not_reversed', dH, 'That is the printed ΔH. The equation has to be turned around and multiplied here, and its ΔH with it.'),
      tenthsSlip('th_sign_flipped', -value, 'The size is right, but the sign is not. Is the equation really needed the other way round?'),
    ],
  )
}

/** `asked` is the equation whose part is the question what to do with it. An equation used as printed always gets that question. */
export function hessDraft(c: HessCase, asked?: number): PartsDraft {
  const { target, given, halves } = c
  const values = given.map((e, i) => product(halves[i]!, e.dH))
  const total = values.reduce((a, b) => a + b, 0)
  const sumOf = (f: (h: number, dH: number, i: number) => number): number => given.reduce((sum, e, i) => sum + f(halves[i]!, e.dH, i), 0)
  const kept = (h: number, dH: number) => (Math.abs(h) * dH) / 2
  const unscaled = (h: number, dH: number) => Math.sign(h) * dH
  const each = (which: (h: number) => boolean, id: 'he_not_reversed' | 'he_not_scaled', f: (h: number, dH: number) => number, what: string): PartTrap[] =>
    halves.flatMap((h, k) => (which(h) && halves.filter(which).length > 1 ? [tenthsSlip(id, sumOf((x, dH, i) => (i === k ? f(x, dH) : product(x, dH))), `Your sum has equation ${k + 1} in it without ${what}.`)] : []))
  const letters = 'abcd'
  return {
    title: 'Hess’s law',
    prompt: `Find ΔH for the target equation from the ${given.length === 2 ? 'two' : 'three'} numbered equations in the table. The target is:`,
    display: [line(target)],
    figures: [{ kind: 'table', spec: { head: ['', 'Equation', 'ΔH in kJ'], rows: given.map((e, i) => [String(i + 1), line(e), say(e.dH)]), rowHeads: true } }],
    parts: [
      ...given.map((e, i) => (isPrinted(halves[i]!) || asked === i ? choicePart : numberPartOf)(letters[i]!, i + 1, halves[i]!, e.dH)),
      makePart(
        {
          id: letters[given.length]!,
          label: 'ΔH of the target',
          ask: 'What is ΔH for the target equation? Give it with its sign.',
          ...tenthsAnswer(total),
          unit: 'kJ',
          hint: TENTH_HINT,
          nudge: 'The equations add up to the target. What do their heats do?',
          ruleCard: 'he-hess',
          reveal: [`${values.map((v, i) => (i === 0 ? say(v) : inside(v))).join(' + ')} = ${say(total)} kJ`],
          wrongNote: 'Add what every equation contributes, each with its own sign.',
        },
        [
          tenthsSlip('he_not_reversed', sumOf(kept), `In your sum, ${halves.filter(isTurned).length > 1 ? 'the equations that are turned around have' : 'the equation that is turned around has'} kept the printed sign.`),
          halves.some(isScaled) && tenthsSlip('he_not_scaled', sumOf(unscaled), 'In your sum, no ΔH was multiplied along with its equation.'),
          tenthsSlip('he_not_reversed', sumOf((_h, dH) => dH), 'You added the printed heats as they stand. First each equation has to be fitted to the target.'),
          ...each(isTurned, 'he_not_reversed', kept, 'its sign turned'),
          ...each(isScaled, 'he_not_scaled', unscaled, 'being multiplied'),
          tenthsSlip('th_sign_flipped', -total, 'The size is right, but the sign is turned. Check it against what each equation contributes.'),
        ],
      ),
    ],
    params: { variant: `${given.length} equations`, target: target.r.id, given: given.map((e) => e.r.id).join(' '), halves: halves.join(' '), printed: halves.some(isPrinted), asked: asked ?? -1 },
  }
}

// --- drawing ---------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const size = planOf(seed, { two: 60, three: 40 }) === 'two' ? 2 : 3
  const scaled = coin(seed, 1, 0.7)
  // About as often as an equation goes in as printed, another one gets the same question, so the question alone tells nothing.
  const [printed, asks] = [coin(seed, 2, 0.35), coin(seed, 3, 0.55)]
  const fits = (c: HessCase) => c.given.length === size && c.halves.some(isScaled) === scaled && c.halves.some(isPrinted) === printed
  const sets = allCases().map((s) => s.all.filter(fits)).filter((all) => all.length > 0)
  const found = rng.pick(rng.pick(sets))
  const order = rng.shuffle(found.given.map((_, i) => i))
  const c: HessCase = { target: found.target, given: order.map((i) => found.given[i]!), halves: order.map((i) => found.halves[i]!) }
  return hessDraft(c, !printed && asks ? rng.int(0, size - 1) : undefined)
}

export const HESS: PartsTemplate = {
  id: 'he.hess',
  title: 'Hess’s law',
  description: 'Turn equations around, multiply them, and add their heats to get ΔH of another reaction.',
  draw,
}
