/** kr.factors: one reaction, run twice with one thing changed. Does it go faster, why, and does the barrier move? */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

/** What is changed. */
export type Lever = 'heat' | 'concentration' | 'surface' | 'volume' | 'catalyst'
/** Why that matters: more or fewer hits, harder or softer hits, a lower or higher barrier. */
type Reason = 'often' | 'seldom' | 'hard' | 'soft' | 'lower' | 'higher'

const REASONS: readonly { id: Reason; text: string }[] = [
  { id: 'often', text: 'More frequent collisions' },
  { id: 'seldom', text: 'Less frequent collisions' },
  { id: 'hard', text: 'More energetic collisions' },
  { id: 'soft', text: 'Less energetic collisions' },
  { id: 'lower', text: 'A lower energy barrier' },
  { id: 'higher', text: 'A higher energy barrier' },
]

export interface Change {
  /** The reaction, in one sentence. */
  setting: string
  /** What is different the second time, in the middle of a sentence (math). */
  change: string
  lever: Lever
  /** Does the change speed the reaction up? */
  faster: boolean
  /** What the change does, one sentence for the worked answer of part b. */
  why: string
}

const slip = (id: PartTrap['id'], answer: string, witness: string): PartTrap => ({ id, answer, witness })

/** The worked line of part a: which way the change pushes, without the reason. */
const PUSH: Record<Lever, readonly [string, string]> = {
  heat: ['Heating a reaction mixture speeds the reaction up.', 'Cooling a reaction mixture slows the reaction down.'],
  concentration: ['A higher concentration speeds this reaction up.', 'A lower concentration slows this reaction down.'],
  surface: ['Grinding a solid finer speeds its reaction up.', 'One big piece of a solid reacts more slowly than many small ones.'],
  volume: ['Squeezing gases into less space speeds their reaction up.', 'Giving gases more space slows their reaction down.'],
  catalyst: ['The added substance speeds the reaction up, although none of it is used up.', ''],
}

function reasonSlips(lever: Lever, faster: boolean): PartTrap[] {
  // Whether the barrier moves is the next question, so this note must leave it open.
  const barrier = slip('kr_barrier_for_hits', faster ? 'lower' : 'higher', 'You picked the barrier. Think first about what the change does to the particles: how often they hit, and how hard.')
  const wayRound = (answer: Reason, answerToo: Reason) => [answer, answerToo].map((a) => slip('kr_direction', a, 'That would push the reaction the other way. Check it against your answer to the first question.'))
  if (lever === 'catalyst') {
    const push = 'You gave the added substance a push to hand out. It does not touch how fast the particles move or how often they meet.'
    return [slip('kr_catalyst_adds_energy', 'hard', push), slip('kr_catalyst_adds_energy', 'often', push), ...wayRound('soft', 'seldom'), slip('kr_direction', 'higher', 'That would push the reaction the other way. Check it against your answer to the first question.')]
  }
  if (lever === 'heat') {
    return [
      slip('kr_collisions_for_energy', faster ? 'often' : 'seldom', 'How often the particles meet does change a little with the temperature, but that is the small part of it. Think about how fast they move when they meet.'),
      barrier,
      ...wayRound(faster ? 'soft' : 'hard', faster ? 'seldom' : 'often'),
      slip('kr_direction', faster ? 'higher' : 'lower', 'That would push the reaction the other way. Check it against your answer to the first question.'),
    ]
  }
  return [
    slip('kr_energy_for_collisions', faster ? 'hard' : 'soft', 'You changed how hard the particles hit. That depends on the temperature, and the temperature is the same both times.'),
    barrier,
    ...wayRound(faster ? 'seldom' : 'often', faster ? 'soft' : 'hard'),
    slip('kr_direction', faster ? 'higher' : 'lower', 'That would push the reaction the other way. Check it against your answer to the first question.'),
  ]
}

export function factorsDraft({ setting, change, lever, faster, why }: Change): PartsDraft {
  const catalyst = lever === 'catalyst'
  const reason: Reason = catalyst ? 'lower' : lever === 'heat' ? (faster ? 'hard' : 'soft') : faster ? 'often' : 'seldom'
  return {
    title: 'What changes the rate',
    prompt: `${setting} The reaction is run a second time with one difference: ${change}. Everything else is the same.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Speed',
          ask: 'How does the reaction go the second time?',
          kind: 'choice',
          answer: faster ? 'faster' : 'slower',
          choices: [
            { id: 'faster', text: 'Faster' },
            { id: 'slower', text: 'Slower' },
          ],
          layout: 'row',
          nudge: 'Picture the particles. What does the change do to their chances of meeting and reacting?',
          ruleCard: 'kr-collide',
          reveal: [PUSH[lever][faster ? 0 : 1]],
          wrongNote: 'Read again what is different the second time, and picture what it does to the particles.',
        },
        [slip('kr_direction', faster ? 'slower' : 'faster', 'You turned the effect around. Say first what is different the second time, and then picture the particles in it.')],
      ),
      makePart(
        {
          id: 'b',
          label: 'Main reason',
          ask: 'What is the main reason?',
          kind: 'choice',
          answer: reason,
          choices: REASONS.map(({ id, text }) => ({ id, text })),
          nudge: 'Three things can change: how often the particles hit, how hard they hit, and how much energy a hit needs. Which one did the change touch most?',
          ruleCard: 'kr-collide',
          reveal: [why],
          wrongNote: 'Ask what the change does to the particles themselves: their number in the same space, their speed, or the path the reaction takes.',
        },
        reasonSlips(lever, faster),
      ),
      makePart(
        {
          id: 'c',
          label: 'Activation energy',
          ask: 'Is the activation energy different the second time?',
          kind: 'choice',
          answer: catalyst ? 'yes' : 'no',
          choices: [
            { id: 'yes', text: 'Yes' },
            { id: 'no', text: 'No' },
          ],
          layout: 'row',
          nudge: 'The activation energy belongs to the path from reactants to products. Is there a new path the second time?',
          ruleCard: 'kr-catalyst',
          reveal: [catalyst ? 'The added substance is a catalyst. It opens a new path, and that path has an activation energy of its own.' : 'Only a catalyst opens a new path. Here the reaction takes the same path both times, so its activation energy is the same.'],
          wrongNote: 'Think about the path the reaction takes, not about how many particles get through.',
        },
        [
          catalyst
            ? slip('kr_catalyst_same_barrier', 'no', 'You kept the old path. But something was added that speeds the reaction up without being used up, and it has to do that somehow.')
            : slip('kr_barrier_changes', 'yes', 'You said the barrier moved. The change affects how many particles get over it, not how high it is.'),
        ],
      ),
    ],
    params: { setting, lever, faster, variant: `${lever}, ${faster ? 'faster' : 'slower'}` },
  }
}

// --- the settings --------------------------------------------------------------------------------------------

interface Setting {
  text: string
  /** What is warmed or cooled, and between which temperatures, °C (multiples of 5). */
  heat?: { what: string; lo: number; hi: number }
  /** What is made stronger or weaker, and its concentrations. */
  strong?: { what: string; unit: string; values: readonly number[]; particles: string }
  /** The solid: grams, and how it looks when it is finer or coarser than usual. */
  solid?: { what: string; finer: string; coarser: string }
  gas?: boolean
  /** Things that speed it up and are still there at the end. Each says what was added, with its amount. */
  helpers?: readonly { what: string; unit: string; where: string }[]
}

const ACID = { what: 'the acid', unit: 'mol/L', values: [0.5, 1, 1.5, 2, 3, 4], particles: 'acid particles' }

const SETTINGS: readonly Setting[] = [
  {
    text: 'A strip of magnesium ribbon reacts with hydrochloric acid.',
    heat: { what: 'the acid is', lo: 5, hi: 60 },
    strong: ACID,
    solid: { what: 'magnesium', finer: 'is a fine powder instead of a ribbon', coarser: 'is one solid cube instead of a thin ribbon' },
  },
  {
    text: 'A fizzy tablet reacts in a glass of water.',
    heat: { what: 'the water is', lo: 5, hi: 60 },
    solid: { what: 'tablet', finer: 'is crushed to a powder first', coarser: 'is dropped in whole instead of in small pieces' },
  },
  {
    text: 'Hydrogen peroxide in a bottle slowly breaks down into water and oxygen.',
    heat: { what: 'the bottle is kept', lo: 5, hi: 50 },
    strong: { what: 'the solution', unit: 'mol/L', values: [0.5, 1, 1.5, 2, 3, 4], particles: 'hydrogen peroxide molecules' },
    helpers: [
      { what: 'manganese dioxide powder', unit: 'g', where: 'is stirred in' },
      { what: 'platinum foil', unit: 'g', where: 'is put into the bottle' },
    ],
  },
  { text: 'Milk turns sour as its sugar changes into an acid.', heat: { what: 'the milk is kept', lo: 5, hi: 30 } },
  {
    text: 'Marble chips react with hydrochloric acid.',
    heat: { what: 'the acid is', lo: 5, hi: 60 },
    strong: ACID,
    solid: { what: 'marble', finer: 'is ground to a powder first', coarser: 'is one large lump instead of small chips' },
  },
  {
    text: 'Hot iron filings react with oxygen in a jar.',
    strong: { what: 'the gas in the jar', unit: '%', values: [10, 20, 30, 50, 60, 80, 90], particles: 'oxygen molecules' },
    solid: { what: 'iron', finer: 'is a much finer powder', coarser: 'is one thick nail instead of loose filings' },
  },
  {
    text: 'Two gases react slowly in a gas syringe.',
    heat: { what: 'the syringe is kept', lo: 20, hi: 120 },
    gas: true,
    helpers: [{ what: 'platinum gauze', unit: 'g', where: 'is put into the syringe' }],
  },
  {
    text: 'A blue dye slowly fades in bleach.',
    heat: { what: 'the bleach is', lo: 5, hi: 50 },
    strong: { what: 'the bleach', unit: 'mol/L', values: [0.1, 0.2, 0.3, 0.4, 0.6, 0.8], particles: 'bleach particles' },
  },
  {
    text: 'Sulfur dioxide and oxygen react to form sulfur trioxide in a hot steel tank.',
    gas: true,
    helpers: [{ what: 'vanadium oxide', unit: 'kg', where: 'is put into the tank' }],
  },
  {
    text: 'Starch in warm water slowly breaks down into sugar.',
    helpers: [{ what: 'the enzyme amylase', unit: 'mg', where: 'is stirred in' }],
  },
]

const HELPED = SETTINGS.filter((s) => s.helpers)

/** The ratio between the two runs: at least twice, so that the change is a clear one. */
const twoOf = (rng: Rng, values: readonly number[]): [number, number] => {
  const pairs = values.flatMap((lo) => values.filter((hi) => hi >= 2 * lo).map((hi): [number, number] => [lo, hi]))
  return rng.pick(pairs)
}

function heatOf(rng: Rng, s: Setting, faster: boolean): Change {
  const { what, lo, hi } = s.heat!
  const cool = 5 * rng.int(lo / 5, hi / 5 - 3)
  const warm = 5 * rng.int(cool / 5 + 3, hi / 5)
  const [now, before] = faster ? [warm, cool] : [cool, warm]
  return {
    setting: s.text,
    change: `${what} at $${now}$ °C instead of $${before}$ °C`,
    lever: 'heat',
    faster,
    why: faster
      ? `At $${now}$ °C the particles move faster, so many more of their hits have enough energy to react. They also meet a little more often, but that counts for much less.`
      : `At $${now}$ °C the particles move more slowly, so far fewer of their hits have enough energy to react. They also meet a little less often, but that counts for much less.`,
  }
}

function strongOf(rng: Rng, s: Setting, faster: boolean): Change {
  const { what, unit, values, particles } = s.strong!
  const [lo, hi] = twoOf(rng, values)
  const [now, before] = faster ? [hi, lo] : [lo, hi]
  return {
    setting: s.text,
    change: unit === '%' ? `${what} is $${now}$% oxygen instead of $${before}$%` : `${what} is $${now}$ ${unit} instead of $${before}$ ${unit}`,
    lever: 'concentration',
    faster,
    why: `There are ${faster ? 'more' : 'fewer'} ${particles} in the same space, so they hit ${faster ? 'more' : 'less'} often. They hit as hard as before, because the temperature is the same.`,
  }
}

function solidOf(rng: Rng, s: Setting, faster: boolean): Change {
  const { what, finer, coarser } = s.solid!
  const grams = rng.int(2, 9)
  return {
    setting: s.text,
    change: what === 'tablet' ? `the $${grams}$ g tablet ${faster ? finer : coarser}` : `the same $${grams}$ g of ${what} ${faster ? finer : coarser}`,
    lever: 'surface',
    faster,
    why: faster ? 'A powder has much more surface, and only at the surface can the solid be hit. So there are more hits in every second.' : 'One big piece has much less surface, and only at the surface can the solid be hit. So there are fewer hits in every second.',
  }
}

function volumeOf(rng: Rng, s: Setting, faster: boolean): Change {
  const tank = s.text.includes('tank')
  const [lo, hi] = twoOf(rng, tank ? [100, 150, 200, 300, 400, 600] : [10, 15, 20, 30, 40, 60])
  const unit = tank ? 'L' : 'mL'
  const [now, before] = faster ? [lo, hi] : [hi, lo]
  return {
    setting: s.text,
    change: `the same amount of gas fills $${now}$ ${unit} instead of $${before}$ ${unit}`,
    lever: 'volume',
    faster,
    why: faster ? `The same molecules share $${now}$ ${unit} instead of $${before}$ ${unit}. They are closer together, so they hit more often.` : `The same molecules are spread over $${now}$ ${unit} instead of $${before}$ ${unit}. They are farther apart, so they hit less often.`,
  }
}

function helperOf(rng: Rng, s: Setting): Change {
  const { what, unit, where } = rng.pick(s.helpers!)
  const amount = rng.int(2, 9)
  return {
    setting: s.text,
    change: `$${amount}$ ${unit} of ${what} ${where}, and all $${amount}$ ${unit} of it is still there at the end`,
    lever: 'catalyst',
    faster: true,
    why: 'What was added is a catalyst, because none of it is used up. It opens a path on which a hit needs less energy.',
  }
}

/** A catalyst always speeds things up, so most of the other changes slow the reaction down: 55 % faster in all. */
const PLAN = { 'catalyst up': 30, 'heat up': 8, 'strong up': 6, 'solid up': 6, 'volume up': 5, 'heat down': 14, 'strong down': 13, 'solid down': 9, 'volume down': 9 }

function draw(rng: Rng, seed: number): PartsDraft {
  const [lever, way] = planOf(seed, PLAN).split(' ') as ['catalyst' | 'heat' | 'strong' | 'solid' | 'volume', 'up' | 'down']
  const up = way === 'up'
  if (lever === 'catalyst') return factorsDraft(helperOf(rng, rng.pick(HELPED)))
  if (lever === 'heat') return factorsDraft(heatOf(rng, rng.pick(SETTINGS.filter((s) => s.heat)), up))
  if (lever === 'strong') return factorsDraft(strongOf(rng, rng.pick(SETTINGS.filter((s) => s.strong)), up))
  if (lever === 'solid') return factorsDraft(solidOf(rng, rng.pick(SETTINGS.filter((s) => s.solid)), up))
  return factorsDraft(volumeOf(rng, rng.pick(SETTINGS.filter((s) => s.gas)), up))
}

export const FACTORS: PartsTemplate = {
  id: 'kr.factors',
  title: 'What changes the rate',
  description: 'Decide whether a change makes a reaction faster or slower, why, and whether it moves the activation energy.',
  draw,
}
