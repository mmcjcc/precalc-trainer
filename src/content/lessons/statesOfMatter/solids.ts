/** sm.solids: which of the four kinds of crystalline solid it is, from three clues or from its name, and what holds it together. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

export type Kind = 'ionic' | 'molecular' | 'network' | 'metallic'
const KINDS: readonly Kind[] = ['ionic', 'molecular', 'network', 'metallic']

const NAMES: Record<Kind, string> = { ionic: 'Ionic', molecular: 'Molecular', network: 'Covalent network', metallic: 'Metallic' }
const HELD: Record<Kind, string> = {
  ionic: 'Attraction between ions of opposite charge',
  molecular: 'Weak attractions between whole molecules',
  network: 'Shared pairs running through the whole crystal',
  metallic: 'Positive centers in a sea of shared electrons',
}

/**
 * What can be said of a solid, and every kind it could be true of. The lists are generous on purpose (some metals melt
 * easily, some molecular solids make a conducting solution, and ice is hard and brittle), so that the one kind left over is left over for certain.
 */
const CLUES = {
  solidNo: { text: 'It does not conduct electricity as a solid.', fits: ['ionic', 'molecular', 'network'] },
  solidYes: { text: 'It conducts electricity as a solid.', fits: ['metallic'] },
  meltedYes: { text: 'It conducts electricity when it is melted.', fits: ['ionic', 'metallic'] },
  meltedNo: { text: 'It does not conduct electricity even when it is melted.', fits: ['molecular', 'network'] },
  waterYes: { text: 'It dissolves in water, and the solution conducts electricity.', fits: ['ionic', 'molecular'] },
  waterNo: { text: 'It dissolves in water, and the solution does not conduct electricity.', fits: ['molecular'] },
  low: { text: 'It melts or turns to gas below 200 °C.', fits: ['molecular', 'metallic'] },
  high: { text: 'It does not melt below 700 °C.', fits: ['ionic', 'network', 'metallic'] },
  veryHigh: { text: 'It does not melt below 1500 °C.', fits: ['ionic', 'network', 'metallic'] },
  soft: { text: 'It is soft and easy to crush.', fits: ['molecular', 'metallic'] },
  brittle: { text: 'It is hard, but a hammer blow shatters it.', fits: ['ionic', 'molecular', 'network'] },
  scratches: { text: 'It is hard enough to scratch glass.', fits: ['ionic', 'network', 'metallic'] },
  bends: { text: 'It can be bent and hammered flat without breaking.', fits: ['metallic', 'molecular'] },
  charged: { text: 'The particles at its lattice points carry a charge.', fits: ['ionic', 'metallic'] },
  neutral: { text: 'The particles at its lattice points carry no charge.', fits: ['molecular', 'network'] },
} as const satisfies Record<string, { text: string; fits: readonly Kind[] }>
export type Clue = keyof typeof CLUES

const fits = (clue: Clue): readonly Kind[] => CLUES[clue].fits
/** The kinds that all of the clues allow. */
export const allowed = (clues: readonly Clue[]): Kind[] => KINDS.filter((k) => clues.every((c) => fits(c).includes(k)))

export interface Solid {
  /** In a sentence: 'dry ice (solid CO₂)'. */
  name: string
  kind: Kind
  clues: readonly Clue[]
  /** How its name tells the kind, without the words of part b. */
  why: string
}

export const SOLIDS: readonly Solid[] = [
  { name: 'table salt (NaCl)', kind: 'ionic', clues: ['solidNo', 'meltedYes', 'waterYes', 'high', 'brittle', 'charged'], why: 'Sodium is a metal and chlorine is a nonmetal.' },
  { name: 'magnesium oxide (MgO)', kind: 'ionic', clues: ['solidNo', 'meltedYes', 'high', 'veryHigh', 'brittle', 'charged'], why: 'Magnesium is a metal and oxygen is a nonmetal.' },
  { name: 'calcium fluoride (CaF₂)', kind: 'ionic', clues: ['solidNo', 'meltedYes', 'high', 'brittle', 'charged'], why: 'Calcium is a metal and fluorine is a nonmetal.' },
  { name: 'iodine (I₂)', kind: 'molecular', clues: ['solidNo', 'low', 'soft', 'neutral'], why: 'Iodine is a nonmetal, and its atoms come in separate pairs, I₂.' },
  { name: 'dry ice (solid CO₂)', kind: 'molecular', clues: ['solidNo', 'low', 'soft', 'neutral'], why: 'Carbon and oxygen are nonmetals, and they form separate small units, CO₂.' },
  { name: 'table sugar (sucrose, C₁₂H₂₂O₁₁)', kind: 'molecular', clues: ['solidNo', 'low', 'soft', 'neutral', 'waterNo'], why: 'All three elements are nonmetals, and they form separate units, C₁₂H₂₂O₁₁.' },
  { name: 'ice (solid H₂O)', kind: 'molecular', clues: ['solidNo', 'low', 'neutral'], why: 'Hydrogen and oxygen are nonmetals, and they form separate small units, H₂O.' },
  { name: 'diamond (C)', kind: 'network', clues: ['solidNo', 'high', 'veryHigh', 'brittle', 'scratches', 'neutral'], why: 'Carbon is a nonmetal, and in diamond every atom is bonded to four neighbors, without end.' },
  { name: 'quartz (SiO₂)', kind: 'network', clues: ['solidNo', 'meltedNo', 'high', 'veryHigh', 'brittle', 'scratches', 'neutral'], why: 'Silicon and oxygen are not metals, and in quartz every atom is bonded to its neighbors, without end.' },
  { name: 'silicon carbide (SiC)', kind: 'network', clues: ['high', 'veryHigh', 'brittle', 'scratches', 'neutral'], why: 'Silicon and carbon are not metals, and every atom is bonded to four neighbors, without end.' },
  { name: 'iron (Fe)', kind: 'metallic', clues: ['solidYes', 'meltedYes', 'high', 'veryHigh', 'bends', 'charged'], why: 'Iron is a metal, and there is nothing else in it.' },
  { name: 'copper (Cu)', kind: 'metallic', clues: ['solidYes', 'meltedYes', 'high', 'bends', 'charged'], why: 'Copper is a metal, and there is nothing else in it.' },
]

/** Every three clues of a solid that leave only its own kind, and do not say one thing twice. */
const SAME: readonly (readonly [Clue, Clue])[] = [['high', 'veryHigh'], ['brittle', 'scratches'], ['solidNo', 'meltedNo']]
export function clueSets(solid: Solid): Clue[][] {
  const c = solid.clues
  const sets = c.flatMap((x, i) => c.slice(i + 1).flatMap((y, j) => c.slice(i + j + 2).map((z): Clue[] => [x, y, z])))
  return sets.filter((set) => allowed(set).length === 1 && !SAME.some(([p, q]) => set.includes(p) && set.includes(q)))
}

const lower = (k: Kind): string => NAMES[k].toLowerCase()
const listed = (words: readonly string[]): string => (words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)

/** "Clue 1 rules out metallic." for every clue that rules out a kind still in the running. */
function crossedOut(clues: readonly Clue[], kind: Kind): string {
  let left: Kind[] = [...KINDS]
  const lines = clues.flatMap((c, i) => {
    const out = left.filter((k) => !fits(c).includes(k))
    left = left.filter((k) => fits(c).includes(k))
    return out.length === 0 ? [] : [`Clue ${i + 1} rules out ${listed(out.map(lower))}.`]
  })
  return `${lines.join(' ')} That leaves ${lower(kind)}.`
}

const SO: Record<Kind, string> = {
  ionic: 'A metal with a nonmetal makes an ionic solid, not a metallic one.',
  molecular: 'Nonmetals in separate units make a molecular solid, not a covalent network.',
  network: 'Nonmetals bonded without end make a covalent network, not a molecular solid.',
  metallic: 'A metal alone makes a metallic solid, not an ionic one.',
}
const HOLDS: Record<Kind, string> = {
  ionic: 'Ions sit at the lattice points, positive ones next to negative ones, and opposite charges attract.',
  molecular: 'Whole molecules sit at the lattice points. The bonds inside each one are strong, but only weak attractions act from one to the next.',
  network: 'Atoms sit at the lattice points, and each one shares electron pairs with its neighbors, from one end of the crystal to the other.',
  metallic: 'Metal atoms without their outer electrons sit at the lattice points, and those electrons move freely among them all.',
}

/** What the kind she picked is like: enough to see that it does not fit, without naming the one that does. */
const PICKED: Record<Kind, string> = {
  ionic: 'You picked the kind whose ions are locked in place. Such a solid shatters, and it conducts only when it is melted or dissolved.',
  molecular: 'You picked the kind that is built of separate molecules. They hardly hold on to each other, so such a solid is soft and melts easily.',
  network: 'You picked the kind whose bonds never stop from one end to the other. Such a solid is very hard and melts only at a very high temperature.',
  metallic: 'You picked the kind whose electrons move freely. Such a solid conducts even before it melts, and it bends where others shatter.',
}
/** The slip that takes this kind for another, the same in both parts. */
const SWAP: Record<Kind, { id: 'sm_network_molecular' | 'sm_ionic_metallic'; answer: Kind; witness: string }> = {
  ionic: { id: 'sm_ionic_metallic', answer: 'metallic', witness: PICKED.metallic },
  metallic: { id: 'sm_ionic_metallic', answer: 'ionic', witness: PICKED.ionic },
  molecular: { id: 'sm_network_molecular', answer: 'network', witness: PICKED.network },
  network: { id: 'sm_network_molecular', answer: 'molecular', witness: PICKED.molecular },
}

function kindPart(solid: Solid, clues: readonly Clue[] | null): Part {
  return makePart(
    {
      id: 'a',
      label: 'Kind of solid',
      ask: 'Which kind of crystalline solid is it?',
      kind: 'choice',
      answer: solid.kind,
      choices: KINDS.map((id) => ({ id, text: NAMES[id] })),
      nudge: clues ? 'Take the clues one at a time. After each one, cross out the kinds it cannot be.' : 'Start with the elements in it: metals, nonmetals, or both? Then ask whether the atoms form separate small units.',
      ruleCard: 'sm-solids',
      reveal: clues ? [crossedOut(clues, solid.kind), `${solid.name[0]!.toUpperCase()}${solid.name.slice(1)} is one solid like this.`] : [solid.why, SO[solid.kind]],
      wrongNote: clues ? 'One of the clues does not fit the kind you chose. Go through them again, one at a time.' : 'Look at which elements it is made of, and at whether they form separate small units.',
    },
    [SWAP[solid.kind]],
  )
}

function heldPart(solid: Solid, order: readonly Kind[]): Part {
  const choices: PartChoice[] = order.map((id) => ({ id, text: HELD[id] }))
  return makePart(
    {
      id: 'b',
      label: 'What holds it together',
      ask: 'What holds the crystal together?',
      kind: 'choice',
      answer: solid.kind,
      choices,
      nudge: 'What sits at the lattice points of this kind of solid? Then ask what keeps those particles next to each other.',
      ruleCard: 'sm-solids',
      reveal: [HOLDS[solid.kind]],
      wrongNote: 'Go back to the kind of solid you found, and think of the particles it is built from.',
    },
    [SWAP[solid.kind]],
  )
}

export function solidsDraft(solid: Solid, clues: readonly Clue[] | null, order: readonly Kind[] = KINDS): PartsDraft {
  const prompt = clues ? ['Three clues describe a crystalline solid.', ...clues.map((c, i) => `${i + 1}. ${CLUES[c].text}`)].join('\n') : `Think of a crystal of ${solid.name}.`
  return {
    title: 'Kinds of crystalline solid',
    prompt,
    parts: [kindPart(solid, clues), heldPart(solid, order)],
    params: { solid: solid.name, clues: clues?.join(', ') ?? '', variant: `${solid.kind}, ${clues ? 'clues' : 'named'}` },
  }
}

function draw(rng: Rng, seed: number): PartsDraft {
  const plan = planOf(seed, { ionic: 21, molecular: 21, network: 21, metallic: 21, 'ionic named': 4, 'molecular named': 4, 'network named': 4, 'metallic named': 4 })
  const kind = plan.split(' ')[0] as Kind
  const solid = rng.pick(SOLIDS.filter((s) => s.kind === kind))
  // Mostly clues that settle it only together. One that settles it alone (it conducts as a solid) comes now and then.
  const sets = clueSets(solid)
  const together = sets.filter((set) => set.every((c) => fits(c).length > 1))
  const clues = rng.shuffle(rng.pick(rng.chance(0.7) ? together : sets))
  return solidsDraft(solid, plan.endsWith('named') ? null : clues, rng.shuffle(KINDS))
}

export const SOLID: PartsTemplate = {
  id: 'sm.solids',
  title: 'Kinds of crystalline solid',
  description: 'Tell ionic, molecular, covalent network and metallic solids apart, and say what holds each one together.',
  draw,
}
