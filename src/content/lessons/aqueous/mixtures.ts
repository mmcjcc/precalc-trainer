/** aq.mixtures: solution, colloid or suspension from what can be observed; then which solvent a solute goes with, and why. */
import { formulaDisplay } from '@/engine'
import { coin } from '@/content/lessons/stoichiometry/write'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

// ---------------------------------------------------------------------------
// Mixtures
// ---------------------------------------------------------------------------

export type MixtureKind = 'solution' | 'colloid' | 'suspension'
/** What was tried: a beam of light, filter paper, letting it stand, measuring the particles. */
export type Test = 'beam' | 'filter' | 'stand' | 'size'

export interface Mixture {
  /** As it stands in a sentence: "a glass of milk". */
  name: string
  /** At the start of the worked line: "Milk". */
  short: string
  kind: MixtureKind
  /** Only the observations that make sense for it. `{n}` is a particle size, drawn. */
  tests: Partial<Record<Test, string>>
  sizes?: readonly number[]
}

const CLEAR_BEAM = 'A beam of light goes through it without leaving a visible path.'
const BRIGHT_BEAM = 'A beam of light shows up in it as a bright path.'
const NOTHING_CAUGHT = 'All of it runs through filter paper, and nothing stays behind.'
const TINY = 'The pieces in it are smaller than 1 nm.'
const ACROSS = 'Its particles are about {n} nm across.'

export const MIXTURES_TABLE: readonly Mixture[] = [
  { name: 'salt water', short: 'Salt water', kind: 'solution', tests: { beam: CLEAR_BEAM, filter: NOTHING_CAUGHT, stand: 'After a week on the shelf nothing has settled out.', size: TINY } },
  { name: 'white vinegar', short: 'White vinegar', kind: 'solution', tests: { beam: CLEAR_BEAM, filter: NOTHING_CAUGHT, stand: 'After months in the bottle there is still nothing at the bottom.' } },
  { name: 'clear sugar syrup', short: 'Clear sugar syrup', kind: 'solution', tests: { beam: CLEAR_BEAM, filter: NOTHING_CAUGHT, stand: 'After a week in a closed jar no layer has formed.', size: TINY } },
  { name: 'milk', short: 'Milk', kind: 'colloid', tests: { beam: 'With a little of it in a glass of water, a beam of light shows up as a bright path.', filter: NOTHING_CAUGHT, stand: 'After days in the refrigerator there is still no layer at the bottom.', size: ACROSS }, sizes: [120, 150, 180, 250, 300, 350, 400, 450] },
  { name: 'fog', short: 'Fog', kind: 'colloid', tests: { beam: 'The beams of a car’s headlights show up in it as bright paths.', stand: 'It hangs in the air for hours.' } },
  { name: 'gelatin dessert', short: 'Gelatin dessert', kind: 'colloid', tests: { beam: BRIGHT_BEAM, stand: 'After days in the refrigerator it is still the same from top to bottom.' } },
  { name: 'smoke caught in a glass jar', short: 'Smoke', kind: 'colloid', tests: { beam: BRIGHT_BEAM, stand: 'It hangs in the jar for a long time without a layer forming.', size: ACROSS }, sizes: [120, 150, 200, 250, 300, 350, 400, 450] },
  { name: 'mayonnaise', short: 'Mayonnaise', kind: 'colloid', tests: { beam: 'A thin smear of it on glass scatters light and looks white.', stand: 'It keeps for weeks without separating into layers.' } },
  { name: 'muddy water', short: 'Muddy water', kind: 'suspension', tests: { beam: BRIGHT_BEAM, filter: 'Filter paper holds back something brown.', stand: 'After an hour there is a layer at the bottom.' } },
  { name: 'sand shaken up with water', short: 'Sand in water', kind: 'suspension', tests: { filter: 'Filter paper holds back the grains.', stand: 'Within a minute the grains are lying at the bottom.' } },
  { name: 'chalk dust shaken up with water', short: 'Chalk dust in water', kind: 'suspension', tests: { beam: BRIGHT_BEAM, filter: 'Filter paper holds back a white powder.', stand: 'By the next morning a white layer has formed at the bottom.' } },
  { name: 'orange juice with pulp', short: 'Orange juice with pulp', kind: 'suspension', tests: { filter: 'Filter paper holds back the pulp.', stand: 'When it is left alone, the pulp sinks.' } },
]
export const mixtureOf = (name: string): Mixture => MIXTURES_TABLE.find((m) => m.name === name)!

/** The observations that settle it, each set enough on its own. */
export const ENOUGH: Record<MixtureKind, readonly (readonly Test[])[]> = {
  solution: [['beam', 'filter'], ['beam', 'stand'], ['size', 'filter'], ['size', 'stand'], ['beam', 'filter', 'stand']],
  // Always with the beam: without it nothing tells her that this is no solution, except a size.
  colloid: [['beam', 'stand'], ['beam', 'filter'], ['beam', 'size'], ['beam', 'filter', 'stand'], ['beam', 'stand', 'size']],
  suspension: [['stand', 'filter'], ['beam', 'stand'], ['beam', 'filter'], ['beam', 'filter', 'stand']],
}
const setsFor = (m: Mixture) => ENOUGH[m.kind].filter((set) => set.every((t) => m.tests[t] !== undefined))

const MIXTURE_CHOICES = [
  { id: 'solution', text: 'Solution' },
  { id: 'colloid', text: 'Colloid' },
  { id: 'suspension', text: 'Suspension' },
]

/** What an observation says about the size of the pieces. */
function meaning(m: Mixture, t: Test): string {
  if (t === 'beam') return m.kind === 'solution' ? 'no light is scattered, so the pieces are single ions or molecules' : 'light is scattered, so the pieces are bigger than single molecules'
  if (t === 'size') return m.kind === 'solution' ? 'under 1 nm means single ions or molecules' : 'more than a hundred nanometers is far bigger than a small molecule, and still too small to settle'
  if (t === 'filter') return m.kind === 'suspension' ? 'filter paper catches the pieces, so they are big' : 'the pieces fit through filter paper'
  return m.kind === 'suspension' ? 'the pieces are heavy enough to settle' : 'nothing settles'
}

function mixturePart(m: Mixture, tests: readonly Test[]): Part {
  const seen = tests.map((t) => meaning(m, t)).join('; ')
  const settles = tests.includes('stand')
  return makePart(
    {
      id: 'a',
      label: 'Kind of mixture',
      ask: 'What kind of mixture is it?',
      kind: 'choice',
      layout: 'stack',
      choices: MIXTURE_CHOICES,
      answer: m.kind,
      nudge: 'Every observation says something about how big the pieces in the mixture are. What does each one say?',
      ruleCard: 'aq-mixtures',
      reveal: [`${seen.charAt(0).toUpperCase()}${seen.slice(1)}. ${m.short} is a ${m.kind}.`],
      wrongNote: 'Take the observations one at a time: does light scatter, does anything settle, does a filter catch anything, how big are the pieces?',
    },
    m.kind === 'solution'
      ? []
      : [
          m.kind === 'colloid'
            ? { id: 'aq_colloid_suspension', answer: 'suspension', witness: 'You went for the mixture with the biggest pieces. Those sink when they are left alone, and filter paper catches them. Is that what was seen here?' }
            : { id: 'aq_colloid_suspension', answer: 'colloid', witness: `You went for pieces that stay up and slip through a filter. Here ${settles ? 'they sink' : 'the filter paper caught them'}.` },
          tests.includes('beam') && { id: 'aq_cloudy_solution', answer: 'solution', witness: 'You called it a solution, although it scatters light. Single ions and molecules are too small to do that.' },
        ],
  )
}

// ---------------------------------------------------------------------------
// Solutes
// ---------------------------------------------------------------------------

export type Pull = 'ions' | 'polar' | 'nonpolar'
export interface Dissolver {
  name: string
  formula: string
  pull: Pull
}
export const DISSOLVERS: readonly Dissolver[] = [
  { name: 'sodium chloride', formula: 'NaCl', pull: 'ions' },
  { name: 'potassium nitrate', formula: 'KNO3', pull: 'ions' },
  { name: 'glucose', formula: 'C6H12O6', pull: 'polar' },
  { name: 'ammonia', formula: 'NH3', pull: 'polar' },
  { name: 'methanol', formula: 'CH3OH', pull: 'polar' },
  { name: 'iodine', formula: 'I2', pull: 'nonpolar' },
  { name: 'octane', formula: 'C8H18', pull: 'nonpolar' },
  { name: 'naphthalene', formula: 'C10H8', pull: 'nonpolar' },
  { name: 'candle wax', formula: 'C25H52', pull: 'nonpolar' },
  { name: 'carbon tetrachloride', formula: 'CCl4', pull: 'nonpolar' },
]
export const dissolverOf = (formula: string): Dissolver => DISSOLVERS.find((d) => d.formula === formula)!

/** Wax is a mixture: C₂₅H₅₂ is one of its molecules, not a formula for it. */
const known = (d: Dissolver): string => (d.name === 'candle wax' ? 'candle wax (molecules like C₂₅H₅₂)' : `${d.name}, ${formulaDisplay(d.formula)},`)

function solventPart(d: Dissolver): Part {
  const water = d.pull !== 'nonpolar'
  return makePart(
    {
      id: 'b',
      label: 'Better solvent',
      ask: `A new question: a bit of ${known(d)} is shaken with water in one tube and with hexane, an oily liquid, in another. Which one dissolves it better?`,
      kind: 'choice',
      layout: 'stack',
      choices: [
        { id: 'water', text: 'Water, H₂O' },
        { id: 'hexane', text: 'Hexane, C₆H₁₄' },
      ],
      answer: water ? 'water' : 'hexane',
      nudge: 'One of the two liquids is polar and the other is not. Which of them is the solute more like?',
      ruleCard: 'aq-like',
      reveal: [`Like dissolves like: water is polar and hexane is not. ${sentence(d.name)} goes with ${water ? 'water' : 'hexane'}.`],
      wrongNote: 'Think about what the solute is made of, and which liquid is made of something like it.',
    },
    [
      water
        ? { id: 'aq_unlike_dissolves', answer: 'hexane', witness: `You put ${d.name} into a liquid whose molecules have no charged ends. Does ${d.name} have charges that would miss a partner there?` }
        : { id: 'aq_unlike_dissolves', answer: 'water', witness: `You put ${d.name} into a liquid whose molecules hold on to each other by their charged ends. Does ${d.name} have anything for them to hold on to?` },
    ],
  )
}

const REASONS = [
  { id: 'ions', text: 'It is made of ions, which the charged ends of the solvent pull on.' },
  { id: 'polar', text: 'It has polar molecules, which the charged ends of the solvent pull on.' },
  { id: 'nonpolar', text: 'It has nonpolar molecules, which mix with others of the same kind.' },
  { id: 'size', text: 'It has small particles, which slip into the gaps of the solvent.' },
]

const WHY: Record<string, string> = {
  NaCl: 'Sodium is a metal and chlorine a nonmetal, so NaCl is made of Na⁺ and Cl⁻ ions.',
  KNO3: 'KNO₃ is a salt, made of K⁺ and NO₃⁻ ions.',
  C6H12O6: 'Glucose has no metal in it, so it is made of molecules. Their many O–H groups have charged ends, which makes them polar.',
  NH3: 'NH₃ is a molecule with a lone pair on one side and three N–H bonds on the other, so it is polar.',
  CH3OH: 'Methanol is made of molecules, and the O–H group at one end makes them polar.',
  I2: 'The two atoms of I₂ are the same and share their electrons evenly, so the molecule is nonpolar.',
  C8H18: 'Octane is only carbon and hydrogen, whose bonds hardly have charged ends, so its molecules are nonpolar.',
  C10H8: 'Naphthalene is only carbon and hydrogen, whose bonds hardly have charged ends, so its molecules are nonpolar.',
  C25H52: 'Wax is only carbon and hydrogen, whose bonds hardly have charged ends, so its molecules are nonpolar.',
  CCl4: 'The four C–Cl bonds of CCl₄ point evenly to all sides and cancel, so the molecule is nonpolar.',
}

function reasonPart(d: Dissolver, order: readonly number[]): Part {
  const slips = {
    ions: [
      { id: 'aq_salt_stays_whole' as const, answer: 'polar', witness: `You took ${formulaDisplay(d.formula)} for molecules. Look at the elements in the formula: is there a metal?` },
      { id: 'aq_unlike_dissolves' as const, answer: 'nonpolar', witness: `You took ${d.name} for nonpolar. The liquid that dissolves it has charged ends, and those need something to pull on.` },
    ],
    polar: [
      { id: 'aq_molecule_splits' as const, answer: 'ions', witness: `You took ${d.name} for a salt. There is no metal in ${formulaDisplay(d.formula)}, and no polyatomic ion.` },
      { id: 'aq_unlike_dissolves' as const, answer: 'nonpolar', witness: `You took ${d.name} for nonpolar. The liquid that dissolves it has charged ends, and those need something to pull on.` },
    ],
    nonpolar: [
      { id: 'aq_unlike_dissolves' as const, answer: 'polar', witness: `You gave ${d.name} charged ends. The liquid that dissolves it has none, so nothing in it would pull on them.` },
      { id: 'aq_molecule_splits' as const, answer: 'ions', witness: `You took ${d.name} for a salt. There is no metal in ${formulaDisplay(d.formula)}, and no polyatomic ion.` },
    ],
  }
  return makePart(
    {
      id: 'c',
      label: 'The reason',
      ask: `Why does ${d.name} dissolve in that liquid?`,
      kind: 'choice',
      layout: 'stack',
      choices: order.map((i) => REASONS[i]!),
      answer: d.pull,
      nudge: 'Look at the formula. Which elements are in it, and how do they hold together?',
      ruleCard: 'aq-like',
      reveal: [WHY[d.formula]!],
      wrongNote: 'Size does not settle it: small things can refuse to mix, and big ones can dissolve. Look for charges in the solute.',
    },
    slips[d.pull],
  )
}

const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

// ---------------------------------------------------------------------------
// The problem
// ---------------------------------------------------------------------------

const INTROS: readonly ((name: string) => string)[] = [
  (name) => `Here is what you can find out about ${name}.`,
  (name) => `You look closely at ${name}.`,
  (name) => `A class has written down what it saw with ${name}.`,
]

export function mixturesDraft(m: Mixture, tests: readonly Test[], d: Dissolver, order: readonly number[] = [0, 1, 2, 3], size = 0, intro = INTROS[0]!): PartsDraft {
  return {
    title: 'Mixtures and solvents',
    prompt: `${intro(m.name)} ${tests.map((t) => m.tests[t]!.replace('{n}', String(size))).join(' ')}`,
    parts: [mixturePart(m, tests), solventPart(d), reasonPart(d, order)],
    params: { variant: m.kind, mixture: m.name, tests: tests.join(','), solute: d.formula },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const kind = planOf(seed, { solution: 30, colloid: 38, suspension: 32 })
  const m = rng.pick(MIXTURES_TABLE.filter((x) => x.kind === kind))
  const pull = coin(seed, 1, 0.5) ? 'nonpolar' : coin(seed, 2, 0.45) ? 'ions' : 'polar'
  // Salt water already says where sodium chloride dissolves, and sugar syrup where glucose does.
  const told = m.name === 'salt water' ? 'NaCl' : m.name === 'clear sugar syrup' ? 'C6H12O6' : ''
  const d = rng.pick(DISSOLVERS.filter((x) => x.pull === pull && x.formula !== told))
  return mixturesDraft(m, rng.shuffle(rng.pick(setsFor(m))), d, rng.shuffle([0, 1, 2, 3]), m.sizes ? rng.pick(m.sizes) : 0, rng.pick(INTROS))
}

export const MIXTURES: PartsTemplate = {
  id: 'aq.mixtures',
  title: 'What kind of mixture, and will it mix?',
  description: 'Tell a solution, a colloid and a suspension apart by what you can observe, and decide which solvent a substance goes with.',
  draw,
}
