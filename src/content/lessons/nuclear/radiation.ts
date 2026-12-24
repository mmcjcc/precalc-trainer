/** nu.radiation: two clues, each about one kind of radiation, and which kind is stopped first. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

export type Ray = 'alpha' | 'beta' | 'gamma'
export type Topic = 'made' | 'charge' | 'stop' | 'nucleus' | 'mass' | 'plates'
export const TOPICS: readonly Topic[] = ['made', 'charge', 'stop', 'nucleus', 'mass', 'plates']

/** The clue as she reads it, and the same fact told of a kind she picked by mistake. */
export const CLUES: Record<Topic, Record<Ray, { clue: string; said: string }>> = {
  made: {
    alpha: { clue: 'It is made of two protons and two neutrons.', said: 'is made of protons and neutrons' },
    beta: { clue: 'It is a single fast electron that was made inside a nucleus.', said: 'is a single electron' },
    gamma: { clue: 'It is a burst of energy, much like an X-ray, and not a piece of matter.', said: 'is pure energy' },
  },
  charge: {
    alpha: { clue: 'It has a charge of 2+.', said: 'has a charge of 2+' },
    beta: { clue: 'It has a charge of 1−.', said: 'has a charge of 1−' },
    gamma: { clue: 'It has no charge at all.', said: 'has no charge' },
  },
  stop: {
    alpha: { clue: 'A sheet of paper is enough to stop it.', said: 'is stopped by a sheet of paper' },
    beta: { clue: 'It goes right through paper, but a thin sheet of aluminum stops it.', said: 'goes through paper and is stopped by a thin sheet of aluminum' },
    gamma: { clue: 'It takes thick lead or concrete to stop most of it.', said: 'goes through paper and through a thin sheet of aluminum' },
  },
  nucleus: {
    alpha: { clue: 'The nucleus that sends it out loses two protons and two neutrons.', said: 'takes protons and neutrons away from the nucleus' },
    beta: { clue: 'The nucleus that sends it out keeps its mass number, but its atomic number goes up by one.', said: 'leaves the nucleus with one proton more' },
    gamma: { clue: 'The nucleus that sends it out keeps both its mass number and its atomic number.', said: 'changes neither of the nucleus’s two numbers' },
  },
  mass: {
    alpha: { clue: 'It is by far the heaviest of the three.', said: 'is the heaviest of the three' },
    beta: { clue: 'It has a mass, but almost two thousand times less than a proton.', said: 'has a tiny mass, much less than a proton' },
    gamma: { clue: 'It has no mass at all.', said: 'has no mass' },
  },
  plates: {
    alpha: { clue: 'Between two charged plates, it bends toward the negative plate.', said: 'bends toward the negative plate' },
    beta: { clue: 'Between two charged plates, it bends toward the positive plate.', said: 'bends toward the positive plate' },
    gamma: { clue: 'Between two charged plates, it goes straight on.', said: 'goes straight on between charged plates' },
  },
}

const RAYS: readonly PartChoice[] = [
  { id: 'alpha', text: 'Alpha' },
  { id: 'beta', text: 'Beta' },
  { id: 'gamma', text: 'Gamma' },
]
const WHY: Record<Exclude<Topic, 'stop'>, string> = {
  made: 'Alpha is a helium nucleus, beta is an electron, and gamma is energy.',
  charge: 'Alpha carries 2+, beta carries 1−, and gamma carries nothing.',
  nucleus: 'Alpha takes two protons and two neutrons with it. Beta appears when a neutron turns into a proton. Gamma takes only energy away.',
  mass: 'Alpha is as heavy as a helium nucleus, beta is as light as an electron, and gamma has no mass.',
  plates: 'Opposite charges attract: alpha is positive, beta is negative, and gamma has no charge.',
}
/** One kind only: what stops all three is the question of part c. */
const WHY_STOP: Record<Ray, string> = {
  alpha: 'Alpha is heavy and has the most charge. It bumps into so many atoms that a sheet of paper is enough.',
  beta: 'Beta is a light electron. It slips through paper, but not through a sheet of metal.',
  gamma: 'Gamma has no mass and no charge to slow it down, so it takes something thick and dense.',
}
const NUDGE: Record<Topic, string> = {
  made: 'One kind is a small nucleus, one is a lighter particle, and one is no particle at all.',
  charge: 'What is each of the three made of, and what charge does that have?',
  stop: 'The heavier it is and the more charge it has, the sooner it gets stuck.',
  nucleus: 'What does each of the three take out of the nucleus?',
  mass: 'What is each of the three made of? Compare how heavy those are.',
  plates: 'A charge is pulled toward the opposite charge. What charge does each of the three have?',
}

function cluePart(id: 'a' | 'b', topic: Topic, ray: Ray): Part {
  return makePart(
    {
      id,
      label: id === 'a' ? 'Clue 1' : 'Clue 2',
      ask: `Which kind does clue ${id === 'a' ? 1 : 2} describe?`,
      kind: 'choice',
      answer: ray,
      choices: [...RAYS],
      layout: 'row',
      nudge: NUDGE[topic],
      ruleCard: 'nu-rays',
      // No name of its own here: when both clues are about one kind, it would be the answer to the second. (With a clue about
      // stopping first, the two kinds always differ.)
      reveal: topic === 'stop' ? [WHY_STOP[ray]] : [WHY[topic], `This clue is about the kind that ${CLUES[topic][ray].said}.`],
      wrongNote: 'Read the clue again, and compare it with each of the three.',
    },
    // The name of the kind she picked is left out: it may be the answer to the other clue. What stops it is left out too.
    RAYS.filter((r) => r.id !== ray).map((r) => ({
      id: 'nu_particle_mixed',
      answer: r.id,
      witness: topic === 'stop' ? 'Think of how heavy the kind you chose is, and how much charge it has. Would it get just as far as the clue says?' : `The kind you chose ${CLUES[topic][r.id as Ray].said}. That is not what the clue says.`,
    })),
  )
}

const INTROS: readonly string[] = [
  'Each clue describes one of the three common kinds of nuclear radiation. Both clues may be about the same kind.',
  'Someone has written two notes about nuclear radiation, but not which kind each one is about. It may be the same kind twice.',
  'Radiation from radioactive samples comes in three common kinds. Here are two clues, and they may or may not be about the same kind.',
]

interface Clue {
  topic: Topic
  ray: Ray
}

export type Order = readonly [Ray, Ray, Ray]
export type From = 'easiest' | 'hardest'
const EASIEST: Order = ['alpha', 'beta', 'gamma']
const orderId = (o: Order): string => o.join('-')

/** `third` is the kind that ends up out of place in the third choice; the other two keep their order. */
export function radiationDraft(first: Clue, second: Clue, from: From, third: 'front' | 'back' = 'back', shuffled: readonly number[] = [0, 1, 2], intro = 0): PartsDraft {
  const right: Order = from === 'easiest' ? EASIEST : ['gamma', 'beta', 'alpha']
  const [x, y, z] = right
  const reverse: Order = [z, y, x]
  const mixed: Order = third === 'back' ? [x, z, y] : [y, x, z]
  const offered = [right, reverse, mixed].map((o) => ({ id: orderId(o), text: o.join(', ') }))
  return {
    title: 'Three kinds of radiation',
    prompt: `${INTROS[intro]}\nClue 1: ${CLUES[first.topic][first.ray].clue}\nClue 2: ${CLUES[second.topic][second.ray].clue}`,
    parts: [
      cluePart('a', first.topic, first.ray),
      cluePart('b', second.topic, second.ray),
      makePart(
        {
          id: 'c',
          label: 'What it takes to stop them',
          ask: from === 'easiest' ? 'Put the three kinds in order, starting with the one that is easiest to stop.' : 'Put the three kinds in order, starting with the one that is hardest to stop.',
          kind: 'choice',
          answer: orderId(right),
          choices: shuffled.map((i) => offered[i]!),
          layout: 'stack',
          nudge: 'Something heavy with a lot of charge bumps into atoms all the time. Something with no charge and no mass hardly notices them.',
          // The card nu-stop has the whole order on it, and every card of a problem is on offer from the first part on. This one
          // says how heavy and how charged each kind is, and the order follows from that.
          ruleCard: 'nu-rays',
          reveal: ['Paper stops alpha. Thin metal stops beta. Gamma needs thick lead or concrete.', from === 'easiest' ? 'So alpha is the easiest to stop and gamma the hardest.' : 'So gamma is the hardest to stop and alpha the easiest.'],
          wrongNote: 'Think of what each kind can go through: paper, thin metal, thick lead.',
        },
        [
          { id: 'nu_stop_order', answer: orderId(reverse), witness: `Your order starts at the other end. The question asks for the ${from} one first.` },
          { id: 'nu_stop_order', answer: orderId(mixed), witness: 'Two of them have changed places. Think of paper, a thin sheet of metal and a block of lead: which kinds get through each?' },
        ],
      ),
    ],
    params: { first: `${first.topic} ${first.ray}`, second: `${second.topic} ${second.ray}`, from, variant: from },
  }
}

const THREE = ['alpha', 'beta', 'gamma'] as const
/** Two topics of one group say almost the same thing: the worked line of the first would settle the second. */
const MATTER: readonly Topic[] = ['made', 'nucleus', 'mass']
const ELECTRIC: readonly Topic[] = ['charge', 'plates']

function draw(rng: Rng, seed: number): PartsDraft | null {
  const from = planOf(seed, { easiest: 50, hardest: 50 })
  const pair: readonly Topic[] = rng.chance(0.3) ? ['stop', rng.pick([...MATTER, ...ELECTRIC])] : [rng.pick(MATTER), rng.pick(ELECTRIC)]
  const [t1, t2] = rng.shuffle(pair) as [Topic, Topic]
  const first: Clue = { topic: t1, ray: rng.pick(THREE) }
  const second: Clue = { topic: t2, ray: rng.pick(THREE) }
  // Its worked line names the kind.
  if (first.topic === 'stop' && first.ray === second.ray) return null
  // A clue about paper or lead says which kind stands at one end. The third choice then has it at the same end.
  const told = [first, second].find((c) => c.topic === 'stop')?.ray
  const third = told === 'alpha' || told === 'gamma' ? ((told === 'alpha') === (from === 'easiest') ? 'back' : 'front') : rng.pick(['back', 'front'] as const)
  return radiationDraft(first, second, from, third, rng.shuffle([0, 1, 2]), rng.int(0, INTROS.length - 1))
}

export const RADIATION: PartsTemplate = {
  id: 'nu.radiation',
  title: 'Which kind of radiation?',
  description: 'Tell alpha, beta and gamma apart by what they are made of, their charge, and what stops them.',
  draw,
}
