/** gb.entropy: which way entropy goes in an everyday change and in a reaction, and what tells it. */
import { equationText, productsOf, reactantsOf, type ChemReaction } from '@/content/chemistry/equations'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { gasCount, rowOf, ROWS } from './table'
import { choose } from './write'

type Way = 'up' | 'down'
export type Clue = 'reaction' | 'state' | 'solution' | 'warmth' | 'room'

export interface Physical {
  clue: Exclude<Clue, 'reaction'>
  way: Way
  /** The change, in one sentence that never uses the words of a choice. */
  told: string
  /** Why, for the worked answer. It fits the sentence and the equation. */
  why: string
  /** The same change as an equation, where there is one. An arrow alone then does not say that it is a reaction. */
  written?: string
}
const physical = (clue: Physical['clue'], way: Way, told: string, why: string, written?: string): Physical => ({ clue, way, told, why, ...(written ? { written } : {}) })

/** Table salt and sugar only: a few other salts order the water around them so much that dissolving them lowers S. */
export const PHYSICAL: readonly Physical[] = [
  physical('state', 'up', 'Ice cubes melt in a warm kitchen.', 'In the liquid, the water molecules can move past each other. In the ice, each one kept its place.', 'H₂O(s) → H₂O(l)'),
  physical('state', 'up', 'Water boils away in an open pot.', 'As a vapor, the water molecules are far apart and fly about freely. In the liquid they stayed together.', 'H₂O(l) → H₂O(g)'),
  physical('state', 'up', 'Crystals of iodine turn straight into a purple vapor.', 'In the vapor the iodine molecules fly about freely. In the crystal, each one kept its place.', 'I₂(s) → I₂(g)'),
  physical('state', 'up', 'A block of dry ice shrinks away and leaves no puddle.', 'The carbon dioxide goes from a solid straight to a gas, and its molecules fly about freely.', 'CO₂(s) → CO₂(g)'),
  physical('state', 'down', 'Steam condenses on a cold window.', 'The water molecules were far apart in the vapor. In the liquid they stay together.', 'H₂O(g) → H₂O(l)'),
  physical('state', 'down', 'A pond freezes over in January.', 'The water molecules moved past each other in the liquid. In the ice, each one has its place.', 'H₂O(l) → H₂O(s)'),
  physical('state', 'down', 'Frost grows on a car during a cold, clear night.', 'Water vapor becomes ice. Its molecules flew about freely, and now each one has its place in a crystal.', 'H₂O(g) → H₂O(s)'),
  physical('state', 'down', 'Melted lead hardens in a mold.', 'The lead atoms moved past each other in the liquid. In the solid, each one has its place.', 'Pb(l) → Pb(s)'),
  physical('solution', 'up', 'A spoonful of table salt dissolves in a glass of water.', 'The ions sat in the rows of a crystal. Now they are scattered all through the water.', 'NaCl(s) → Na⁺(aq) + Cl⁻(aq)'),
  physical('solution', 'up', 'A sugar cube dissolves in a cup of tea.', 'The sugar molecules sat in a crystal. Now they are scattered all through the liquid.', 'C₁₂H₂₂O₁₁(s) → C₁₂H₂₂O₁₁(aq)'),
  physical('solution', 'down', 'Rock candy grows on a string in a jar of very sweet syrup.', 'Sugar molecules that were scattered through the liquid line up in a crystal.', 'C₁₂H₂₂O₁₁(aq) → C₁₂H₂₂O₁₁(s)'),
  physical('solution', 'down', 'Grains of table salt settle out of a very salty brine.', 'Ions that were scattered through the water line up in a crystal.', 'Na⁺(aq) + Cl⁻(aq) → NaCl(s)'),
  physical('warmth', 'up', 'A sealed steel tank of helium heats up in the sun.', 'The volume of the tank stays the same, but the helium atoms now share more energy, and it can be spread over them in more ways.'),
  physical('warmth', 'up', 'An iron skillet heats up on a stove.', 'The iron atoms share more energy than before, and it can be spread over them in more ways.'),
  physical('warmth', 'down', 'A sealed steel tank of nitrogen cools overnight.', 'The volume of the tank stays the same, but the nitrogen molecules now share less energy, and it can be spread over them in fewer ways.'),
  physical('warmth', 'down', 'A hot copper pan cools in the sink.', 'The copper atoms share less energy than before, and it can be spread over them in fewer ways.'),
  physical('room', 'up', 'A valve is opened, and the neon in one flask flows into an empty second flask as well.', 'The neon atoms now have two flasks to be in, so there are many more ways to arrange them.'),
  physical('room', 'up', 'A piston is pulled out slowly, and the argon behind it fills the whole cylinder. Its temperature stays the same.', 'The argon atoms have more places to be in, so there are more ways to arrange them.'),
  physical('room', 'down', 'A piston is pushed in slowly until the argon fills only half of the cylinder. Its temperature stays the same.', 'The argon atoms have fewer places to be in, so there are fewer ways to arrange them.'),
  physical('room', 'down', 'Air is pumped from a room into a small tank, and its temperature ends up the same as before.', 'The molecules of the air have fewer places to be in, so there are fewer ways to arrange them.'),
]

const gases = (r: ChemReaction): [number, number] => [gasCount(reactantsOf(r)), gasCount(productsOf(r))]
export const wayOf = (r: ChemReaction): Way => (gases(r)[1] > gases(r)[0] ? 'up' : 'down')

/** Reactions told in words, so that a sentence alone does not say that it is none. The molecules are counted where she could not know. */
export const TOLD: readonly { r: ChemReaction; told: string }[] = [
  { r: rowOf('water').forward, told: 'A spark sets off a mixture of hydrogen and oxygen, and drops of water run down the glass.' },
  { r: rowOf('water').back, told: 'An electric current splits water into hydrogen and oxygen, which bubble up.' },
  { r: rowOf('lime').forward, told: 'Limestone is heated in a kiln. It breaks down into solid lime and carbon dioxide.' },
  { r: rowOf('lime').back, told: 'Solid lime takes up carbon dioxide from the air and becomes limestone.' },
  { r: rowOf('mgo').forward, told: 'A strip of magnesium burns in oxygen and leaves a white powder, magnesium oxide.' },
  { r: rowOf('rust').forward, told: 'Iron powder glows in a jar of oxygen until only solid iron oxide is left.' },
  { r: rowOf('nh3').forward, told: 'In a factory, one molecule of nitrogen and three of hydrogen at a time join and become two molecules of ammonia.' },
  { r: rowOf('watergas').forward, told: 'Steam is blown over white-hot coke, which is carbon. For every molecule of steam that goes in, one molecule of carbon monoxide and one of hydrogen come out.' },
  { r: rowOf('boudouard').forward, told: 'Carbon dioxide is blown through glowing charcoal. For every molecule of it that goes in, two molecules of carbon monoxide come out.' },
]

/** One of the two changes of a problem, as it is printed. */
export interface Change {
  clue: Clue
  way: Way
  /** The line in the problem. */
  line: string
  /** Whether that line is an equation. */
  equation: boolean
  /** The worked answer before its last sentence. */
  why: string[]
}
export const asSentence = (p: Physical): Change => ({ clue: p.clue, way: p.way, line: p.told, equation: false, why: [p.why] })
export const asEquation = (p: Physical): Change => ({ ...asSentence(p), line: p.written!, equation: true })
/** A reaction as its equation, or in the words given. */
export function asReaction(r: ChemReaction, told?: string): Change {
  const [left, right] = gases(r)
  const more = right > left ? 'more' : 'fewer'
  return {
    clue: 'reaction',
    way: wayOf(r),
    line: told ?? equationText(r),
    equation: told === undefined,
    why: [
      ...(told === undefined ? [] : [`As an equation: ${equationText(r)}`]),
      `Gas particles in the equation: $${left}$ on the left, $${right}$ on the right.`,
      `${more === 'more' ? 'More' : 'Fewer'} gas particles can be arranged in ${more} ways.`,
    ],
  }
}

/** What to compare in each kind of change. A gas that only gets more room moves as freely as before. */
const COMPARE: Readonly<Record<Clue, string>> = {
  reaction: 'Count the gas particles before and after, and ask when they can be arranged in more ways.',
  state: 'Compare how freely the particles move at the start and at the end.',
  solution: 'Compare how freely the particles move at the start and at the end.',
  warmth: 'Compare how much energy the particles share at the start and at the end.',
  room: 'Compare how much space the gas has at the start and at the end.',
}

const CLUES: readonly { id: Clue; text: string }[] = [
  { id: 'reaction', text: 'A reaction makes or uses up gas particles' },
  { id: 'state', text: 'A substance goes from one state to another' },
  { id: 'solution', text: 'A solid goes into a solution or comes out of it' },
  { id: 'warmth', text: 'A sample ends up warmer or colder' },
  { id: 'room', text: 'A gas ends up with more room or less room' },
]

function wayPart(id: 'a' | 'c', n: 1 | 2, c: Change): Part {
  const { way } = c
  const last = way === 'up' ? 'The entropy increases.' : 'The entropy decreases.'
  return makePart(
    {
      id,
      label: `Change ${n}`,
      ask: `What happens to the entropy of the system in change ${n}?`,
      kind: 'choice',
      answer: way,
      choices: [
        { id: 'up', text: 'It increases' },
        { id: 'down', text: 'It decreases' },
      ],
      layout: 'row',
      nudge: 'Picture the particles before and after. When could they, and their energy, be arranged in more ways?',
      ruleCard: 'gb-entropy',
      reveal: [...c.why.slice(0, -1), `${c.why[c.why.length - 1]} ${last}`],
      wrongNote: COMPARE[c.clue],
    },
    [
      {
        id: 'gb_entropy_backwards',
        answer: way === 'up' ? 'down' : 'up',
        witness: `You sent the entropy the other way. ${COMPARE[c.clue]}`,
      },
    ],
  )
}

function cluePart(c: Change): Part {
  const { clue, equation } = c
  const WHY: Readonly<Record<Clue, string>> = {
    reaction: 'New substances form, so this is a reaction, and the number of gas particles is not the same before and after.',
    state: equation ? 'The formula is the same on both sides of the arrow. Only the letter for the state is different.' : 'It is the same substance before and after, but in another state.',
    solution: equation
      ? 'One side is a solid, (s), and the other side is dissolved in water, (aq). A solid and a solution trade particles, and no gas takes part.'
      : 'Nothing new forms and nothing boils or freezes here. A solid and a solution trade particles.',
    warmth: 'The substance, its state and its volume stay the same. Only the temperature is different.',
    room: 'The gas stays the same gas at the same temperature. Only its volume is different.',
  }
  const mixedUp = (to: Clue): PartTrap => ({
    id: 'gb_new_substance',
    answer: to,
    witness:
      to !== 'reaction'
        ? 'You took this for a change without a reaction. Compare the substances before and after: are they still the same ones?'
        : clue === 'solution' && equation
          ? 'You called this a reaction with gases. Is there a gas on either side of the arrow?'
          : 'You called this a reaction. Compare the substances before and after: is any of them new?',
  })
  const meltOrDissolve = (right: 'state' | 'solution'): PartTrap => {
    const read = right === 'state' ? 'You read this as a change with a solution.' : 'You read this as melting, freezing or something like it.'
    const look = equation
      ? right === 'state' ? 'Look at the letters in parentheses: does any of them stand for a solution?' : 'Look at the letters in parentheses: what does (aq) stand for?'
      : right === 'state' ? 'Count the substances that take part: is there a second one?' : 'Count the substances that take part: is there only one?'
    return { id: 'gb_melt_or_dissolve', answer: right === 'state' ? 'solution' : 'state', witness: `${read} ${look}` }
  }
  return makePart(
    {
      id: 'b',
      label: 'The clue in change 2',
      ask: 'Before you decide about change 2: what is the best clue to its entropy?',
      kind: 'choice',
      answer: clue,
      choices: CLUES.map((x) => ({ ...x })),
      layout: 'stack',
      nudge: 'Ask first whether any new substance forms. If not, ask what about the old one is different at the end.',
      ruleCard: 'gb-entropy',
      reveal: [WHY[clue]],
      wrongNote: 'Say in your own words what is different at the end of change 2. Which line describes that?',
    },
    clue === 'reaction' ? (['state', 'solution', 'warmth', 'room'] as const).map(mixedUp) : [mixedUp('reaction'), (clue === 'state' || clue === 'solution') && meltOrDissolve(clue)],
  )
}

const TELLINGS = [
  'Here are two changes. In each one, the system is whatever takes part in the change, without its surroundings.',
  'Think about two changes, one at a time. The system is what changes, not the room or the air around it.',
  'Two things happen, each on its own. Look only at the substances that change, which are the system, and not at what is around them.',
] as const

export function entropyDraft(first: Change, second: Change, telling = 0): PartsDraft {
  return {
    title: 'More spread out, or less?',
    prompt: TELLINGS[telling % TELLINGS.length]!,
    display: [`Change 1: ${first.line}`, `Change 2: ${second.line}`],
    parts: [wayPart('a', 1, first), cluePart(second), wayPart('c', 2, second)],
    params: { first: first.line, second: second.line, variant: second.clue === 'reaction' ? 'reaction second' : 'reaction first' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Reactions that really run this way and change the number of gas particles. */
export const HAPPENING: readonly ChemReaction[] = ROWS.flatMap((x) => (x.bothWays ? [x.forward, x.back] : [x.forward])).filter((r) => gases(r)[0] !== gases(r)[1])

function draw(rng: Rng, seed: number): PartsDraft {
  const order = planOf(seed, { second: 50, first: 50 })
  const [one, two] = [1, 2].map((q) => choose(seed, q, { up: 50, down: 50 })) as [Way, Way]
  const clue = choose(seed, 3, { state: 40, solution: 20, warmth: 20, room: 20 })
  const [everyday, chemical] = order === 'second' ? [one, two] : [two, one]
  // Either kind can be an equation or a sentence, in about the same shares: that has to tell nothing about the clue.
  const chemicalLine = choose(seed, 4, { equation: 50, words: 50 })
  const everydayLine = choose(seed, 5, { equation: 70, words: 30 })
  const change = rng.pick(PHYSICAL.filter((p) => p.clue === clue && p.way === everyday))
  const plain = change.written && everydayLine === 'equation' ? asEquation(change) : asSentence(change)
  const told = rng.pick(TOLD.filter((x) => wayOf(x.r) === chemical))
  const r = chemicalLine === 'words' ? asReaction(told.r, told.told) : asReaction(rng.pick(HAPPENING.filter((x) => wayOf(x) === chemical)))
  const telling = rng.int(0, TELLINGS.length - 1)
  return order === 'second' ? entropyDraft(plain, r, telling) : entropyDraft(r, plain, telling)
}

export const ENTROPY_WAY: PartsTemplate = {
  id: 'gb.entropy',
  title: 'More spread out, or less?',
  description: 'Say whether entropy goes up or down in an everyday change and in a reaction, and which clue tells you.',
  draw,
}
