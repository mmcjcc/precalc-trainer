/** nu.reaction: fission, fusion, artificial transmutation and decay. The gap in the equation, a count, and the kind of reaction. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { acrossOf, BY_MASS_NUMBER, chargeTotal, decaySlips, decaySymbolSlips, equationTex, massTotal, matesOf, missingOf, numbersPart, SWAPPED, symbolLine, symbolSlip, total, type Equation, type Gap, type NuclideSlip, type Term } from './balance'
import { decayEquation, gapOf } from './decay'
import { DECAYS, GAP, NEUTRON, same, speciesTex, symbolOfZ, type Mode, type Species } from './facts'
import { BOMBARDMENTS, FUSIONS, gapsOf, PROTON, splitEquation, SPLITS, type Kind, type Split } from './reactions'
import { symbolPart } from './symbol'

/** What goes on around it. The equation and these words together settle the kind; no word names one. */
const REACTOR = [
  'A large nucleus in a reactor takes in a slow neutron. This is one of the things that can happen next.',
  'In a power plant, a neutron meets a large nucleus. Here is one way it can go.',
]
const STORIES: Record<Kind, readonly string[]> = {
  fission: REACTOR,
  fusion: [
    'Deep inside a star, at millions of degrees, two small nuclei meet.',
    'In a test chamber, a thin gas is heated to more than a hundred million degrees. Then this happens.',
    'Two small nuclei run into each other in a gas that is hotter than the center of the sun.',
  ],
  bombardment: ['In a lab, a beam of fast particles is aimed at a target. This happens to some of the nuclei in it.', 'Researchers shoot small particles at a thin piece of material, and one of them hits a nucleus.'],
  decay: ['A sample lies in a closed lead box, and nobody touches it. Now and then, one of its nuclei does this.', 'Nothing is done to the sample. Even so, this happens in it many times a second.'],
}
/** Neutrons come from other sources than a beam. */
const NEUTRON_STORIES = ['A piece of material lies next to a strong source of neutrons. This happens to some of its nuclei.', 'Researchers let a stream of neutrons fall on a target. Some of its nuclei take one in.']
const AIR_STORY = 'High up in the air, neutrons that were set free by cosmic rays keep hitting other nuclei.'

export function storiesFor(kind: Kind, eq: Equation): readonly string[] {
  if (kind !== 'bombardment' || !eq.left.some((t) => same(t.species, NEUTRON))) return STORIES[kind]
  return eq.left[0]!.species.symbol === 'N' ? [AIR_STORY, NEUTRON_STORIES[1]!] : NEUTRON_STORIES
}

const KINDS: readonly PartChoice[] = [
  { id: 'fission', text: 'Nuclear fission' },
  { id: 'fusion', text: 'Nuclear fusion' },
  { id: 'bombardment', text: 'Artificial transmutation' },
  { id: 'decay', text: 'Radioactive decay' },
]
const KIND_NOTE: Record<Kind, string> = {
  fission: 'In the kind you chose, a heavy nucleus breaks into two middle-sized ones.',
  fusion: 'In the kind you chose, great heat drives two light nuclei together, and they join.',
  bombardment: 'In the kind you chose, a small particle is sent into a nucleus and turns it into one nucleus of another element, about the same size.',
  decay: 'In the kind you chose, nothing goes in: a single nucleus changes without any help.',
}
const KIND_LINE: Record<Kind, string[]> = {
  fission: ['A neutron goes in, and a heavy nucleus breaks into two middle-sized ones.', 'That is nuclear fission.'],
  fusion: ['Two light nuclei join at a very high temperature and make a heavier one.', 'That is nuclear fusion.'],
  bombardment: ['A small particle is sent into a nucleus, and one new nucleus of another element comes out, about the same size.', 'That is artificial transmutation.'],
  decay: ['Nothing goes in. One nucleus changes by itself and sends out a small particle.', 'That is radioactive decay.'],
}

const kindPart = (kind: Kind): Part =>
  makePart(
    {
      id: 'd',
      label: 'The kind of reaction',
      ask: 'Which name fits this reaction best?',
      kind: 'choice',
      answer: kind,
      choices: [...KINDS],
      layout: 'stack',
      nudge: 'Does something go in, and what makes it go in? Then compare the sizes of the nuclei before and after.',
      ruleCard: 'nu-kinds',
      reveal: KIND_LINE[kind],
      wrongNote: 'Look at the left side first, and then at the sizes of the nuclei on both sides.',
    },
    KINDS.filter((k) => k.id !== kind).map((k) => ({
      id: (kind === 'fission' && k.id === 'fusion') || (kind === 'fusion' && k.id === 'fission') ? ('nu_fission_fusion_swapped' as const) : ('nu_reaction_kind' as const),
      answer: k.id,
      witness: KIND_NOTE[k.id as Kind],
    })),
  )

const isNeutron = (s: Species): boolean => same(s, NEUTRON)
const NEUTRON_CHARGED = 'The bottom number is off. Did you count a neutron there as one? Look at what stands at the bottom of its symbol.'

/** The slips on the two numbers of a missing nucleus or particle in a reaction. */
function gapSlips(eq: Equation, gap: Gap): NuclideSlip[] {
  const m = missingOf(eq, gap)
  const [across, mates] = [acrossOf(eq, gap), matesOf(eq, gap)]
  const out: (NuclideSlip | false)[] = [{ id: 'at_swapped_a_z', a: m.z, z: m.a, witness: m.a > m.z ? SWAPPED : 'You put the two numbers in each other’s boxes. The top row gives the mass number.' }]
  if (isNeutron(m)) out.push({ id: 'nu_neutron_no_charge', a: 1, z: 1, witness: 'The top numbers add up now. With one at the bottom, the bottom numbers do not.' })
  if (same(m, PROTON)) out.push({ id: 'nu_neutron_no_charge', a: 1, z: 0, witness: 'The top numbers add up now. With zero at the bottom, the bottom numbers do not.' })
  for (const [terms, sign] of [[across, -1], [mates, 1]] as const) {
    // The largest one across the arrow is the one nobody forgets.
    const largest = sign < 0 ? Math.max(...terms.map((t) => t.species.a)) : Infinity
    for (const { species, count } of terms) {
      if (species.a === largest) continue
      const goesIn = isNeutron(species) && sign < 0 && gap.side === 'right'
      out.push({
        id: goesIn ? 'nu_neutron_in_forgotten' : 'nu_particle_left_out',
        a: m.a + sign * count * species.a,
        z: m.z + sign * count * species.z,
        witness: goesIn ? 'You left out the neutron that goes in. It adds to the top row of the left side.' : sign < 0 ? 'Not everything on the other side of the arrow is in your sums yet.' : 'Not everything that stands beside the box is in your sums yet.',
      })
      if (count > 1) out.push({ id: 'nu_particle_left_out', a: m.a + sign * (count - 1) * species.a, z: m.z + sign * (count - 1) * species.z, witness: isNeutron(species) ? 'Not every neutron is in your sums yet. Look at both sides, and at the number in front.' : 'The number in front of a particle says how many there are. Count every one of them.' })
    }
    if (sign > 0 && terms.length > 0) {
      out.push({ id: 'nu_alpha_wrong_way', a: m.a + 2 * total(terms, 'a'), z: m.z + 2 * total(terms, 'z'), witness: 'You added what stands beside the box. It is on the same side already, so it has to be taken away from the total.' })
    }
  }
  // Every free neutron counted as one at the bottom: those across the arrow, those beside the box, or all of them.
  const free = (terms: readonly Term[]) => terms.reduce((sum, t) => sum + (isNeutron(t.species) ? t.count : 0), 0)
  const [there, here] = [free(across), free(mates)]
  for (const z of [there, -here, there - here]) if (z !== 0) out.push({ id: 'nu_neutron_no_charge', a: m.a, z: m.z + z, witness: NEUTRON_CHARGED })
  // Nobody writes down a nucleus with fewer particles than none.
  return out.filter((s): s is NuclideSlip => s !== false && (s.a ?? 0) >= 0 && (s.z ?? 0) >= 0)
}

const OTHER_NUMBER = 'That symbol belongs to a different atomic number. Compare it with the bottom number that you found.'

function gapSymbolSlips(eq: Equation, gap: Gap): (PartTrap | false)[] {
  const m = missingOf(eq, gap)
  if (same(m, PROTON)) return [{ id: 'nu_neutron_no_charge', answer: 'n', witness: 'That particle has a zero at the bottom.' }]
  const printed = [...eq.left, ...eq.right].map((t) => t.species).filter((s) => s.z >= 1 && s.symbol !== m.symbol)
  return [symbolSlip(m.a, 'at_swapped_a_z', BY_MASS_NUMBER), symbolSlip(m.z + 1, 'nu_neutron_no_charge', OTHER_NUMBER), ...printed.map((s): PartTrap => ({ id: 'nu_element_kept', answer: s.symbol, witness: 'That one is already in the equation. Look up the bottom number that you found.' }))]
}

const symbolWords = (target: Species) => ({
  id: 'b',
  label: 'Its symbol',
  ask: 'What is its symbol?',
  nudge: 'Which of the two numbers counts protons? That one decides what it is.',
  ruleCard: 'nu-balance',
  reveal: [symbolLine(target)],
  wrongNote: 'Look up the atomic number again. If it is zero, it is not an element at all.',
})

export type Count = 'total' | 'neutrons'

/** Part c when the equation is complete: a total that both sides share, or the neutrons inside what was missing. */
function countPart(eq: Equation, m: Species, count: Count): Part {
  if (count === 'neutrons') {
    return makePart(
      {
        id: 'c',
        label: 'Neutrons inside it',
        ask: 'How many neutrons are in one nucleus of the nuclide that was missing?',
        kind: 'exact',
        answer: String(m.a - m.z),
        hint: 'Type a whole number.',
        unit: 'neutrons',
        nudge: 'The mass number counts protons and neutrons together.',
        ruleCard: 'nu-neutrons',
        reveal: [`$${m.a} - ${m.z} = ${m.a - m.z}$`],
        wrongNote: 'You need both of its numbers for this.',
      },
      [
        { id: 'at_neutrons_as_mass_number', answer: String(m.a), given: true, witness: 'That is the mass number. It counts the protons too.' },
        { id: 'at_swapped_a_z', answer: String(m.z), given: true, witness: 'That is the atomic number, so it counts the protons.' },
        { id: 'at_neutrons_as_mass_number', answer: String(m.a + m.z), witness: 'You added its two numbers. The protons are in the mass number already.' },
      ],
    )
  }
  const sum = massTotal(eq)
  const side = (terms: Equation['left']) => terms.map((t) => (t.count > 1 ? `${t.count} \\cdot ${t.species.a}` : `${t.species.a}`)).join(' + ')
  const goesIn = eq.left.find((t) => isNeutron(t.species))
  const ahead = eq.right.find((t) => t.count > 1)
  return makePart(
    {
      id: 'c',
      label: 'Total mass number',
      ask: 'What do the mass numbers on one side of the arrow add up to?',
      kind: 'exact',
      answer: String(sum),
      hint: 'Type a whole number.',
      nudge: 'Pick a side and add its top row. A number in front counts that particle more than once.',
      ruleCard: 'nu-balance',
      reveal: [`Left: $${side(eq.left)} = ${sum}$`, `Right: $${side(eq.right)} = ${sum}$`],
      wrongNote: 'Add the top numbers of everything on one side. The other side has to give the same.',
    },
    [
      goesIn !== undefined && { id: 'nu_neutron_in_forgotten', answer: String(sum - 1), given: true, witness: 'You left out the neutron that goes in. It has a mass number too.' },
      { id: 'at_swapped_a_z', answer: String(chargeTotal(eq)), given: true, witness: 'You added the bottom row. That is the total of the atomic numbers.' },
      ahead !== undefined && { id: 'nu_particle_left_out', answer: String(sum - (ahead.count - 1) * ahead.species.a), given: true, witness: 'The number in front of a particle says how many there are. Count every one of them.' },
      { id: 'nu_particle_left_out', answer: String(2 * sum), given: true, witness: 'You added both sides together. One side is enough.' },
    ],
  )
}

export function reactionDraft(kind: Kind, eq: Equation, gap: Gap, count: Count, story = 0, decay?: { parent: Species; mode: Mode }): PartsDraft {
  const m = missingOf(eq, gap)
  const stories = storiesFor(kind, eq)
  const missing = gap.side === 'left' ? 'parent' : 'daughter'
  return {
    title: 'What is missing?',
    prompt: `${stories[story % stories.length]} The box stands for what is missing.`,
    display: [equationTex(eq, gap)],
    parts: [
      numbersPart(eq, gap, decay ? decaySlips(decay.parent, decay.mode, missing) : gapSlips(eq, gap)),
      symbolPart(symbolWords(m), m, decay ? decaySymbolSlips(decay.parent, decay.mode, missing) : gapSymbolSlips(eq, gap)),
      countPart(eq, m, count),
      kindPart(kind),
    ],
    params: { kind, equation: equationTex(eq, gap), variant: count },
  }
}

export type Fragment = 'heavy' | 'light'

/** Fission with the number of free neutrons unknown. The missing fragment's mass number is printed, or nothing would settle the count. */
export function splitDraft(split: Split, missing: Fragment, story = 0): PartsDraft {
  const { target, neutrons } = split
  const m = split[missing]
  const printed = split[missing === 'heavy' ? 'light' : 'heavy']
  const before = target.a + 1
  const known = printed.a + m.a
  return {
    title: 'What is missing?',
    prompt: `${REACTOR[story % REACTOR.length]} The mass number of the second nuclide on the right is known, but its atomic number and its symbol are missing. So is the number of neutrons that come out.`,
    display: [`$${speciesTex(NEUTRON)} + ${speciesTex(target)} \\to ${speciesTex(printed)} + {}^{${m.a}}_{\\,?}${GAP} + ${GAP}\\,${speciesTex(NEUTRON)}$`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Its atomic number',
          ask: 'What is the atomic number of the missing nuclide?',
          kind: 'exact',
          answer: String(m.z),
          hint: 'Type a whole number.',
          nudge: 'The bottom numbers have to add up to the same total on both sides. What does a neutron add to that row?',
          ruleCard: 'nu-balance',
          reveal: [`Bottom numbers: $0 + ${target.z} - ${printed.z} = ${m.z}$. The neutrons add nothing to this row, however many there are.`],
          wrongNote: 'Add up the bottom row on both sides of the arrow.',
        },
        [
          { id: 'at_swapped_a_z', answer: String(m.a), given: true, witness: 'That is its mass number, which is printed at the top. The atomic number is the bottom one.' },
          { id: 'nu_neutron_no_charge', answer: String(m.z + 1), witness: NEUTRON_CHARGED },
          { id: 'nu_element_kept', answer: String(printed.z), given: true, witness: 'That is the atomic number of the nuclide that is printed. The two together have to match the left side.' },
          { id: 'at_swapped_a_z', answer: String(target.a - printed.a), witness: 'You worked with the top row. This part asks for the bottom number.' },
        ],
      ),
      symbolPart(symbolWords(m), m, [
        symbolSlip(m.a, 'at_swapped_a_z', BY_MASS_NUMBER),
        symbolSlip(m.z + 1, 'nu_neutron_no_charge', OTHER_NUMBER),
        { id: 'nu_element_kept', answer: printed.symbol, witness: 'That one is already in the equation. Look up the atomic number that you found.' },
      ]),
      makePart(
        {
          id: 'c',
          label: 'Neutrons that come out',
          ask: 'How many neutrons come out?',
          kind: 'exact',
          answer: String(neutrons),
          hint: 'Type a whole number.',
          unit: 'neutrons',
          nudge: 'Now the top row. What is the total on the left, and how much of it do the two nuclides on the right use up?',
          ruleCard: 'nu-neutrons',
          reveal: [`Left: $1 + ${target.a} = ${before}$. The two nuclides on the right: $${printed.a} + ${m.a} = ${known}$.`, `$${before} - ${known} = ${neutrons}$, and each neutron has a mass number of 1.`],
          wrongNote: 'Compare the top row on the left with the two nuclides on the right.',
        },
        [
          { id: 'nu_neutron_in_forgotten', answer: String(neutrons - 1), witness: 'You left out the neutron that goes in on the left. It adds to the top row as well.' },
          { id: 'nu_particle_left_out', answer: String(before - printed.a), witness: 'Only one of the two nuclides on the right is in your sum.' },
          { id: 'nu_particle_left_out', answer: String(before - m.a), witness: 'Only one of the two nuclides on the right is in your sum.' },
          { id: 'at_swapped_a_z', answer: '0', witness: 'With the bottom row you get nothing, because neutrons have no charge. Use the top row.' },
        ],
      ),
      kindPart('fission'),
    ],
    params: { target: target.symbol, printed: `${printed.symbol}-${printed.a}`, missing: `${symbolOfZ(m.z)}-${m.a}`, neutrons, kind: 'fission', variant: 'count' },
  }
}

const withNeutrons = (n: number, fuel: string) => SPLITS.filter((s) => s.neutrons === n && s.target.symbol === fuel)

function draw(rng: Rng, seed: number): PartsDraft {
  const plan = planOf(seed, { count: 27, fission: 18, fusion: 20, bombardment: 25, decay: 10 })
  const story = rng.int(0, 5)
  if (plan === 'count' || plan === 'fission') {
    const split = rng.pick(withNeutrons(rng.int(2, 4), rng.pick(['U', 'U', 'Pu'])))
    const missing = rng.pick(['heavy', 'light'] as const)
    if (plan === 'count') return splitDraft(split, missing, story)
    return reactionDraft('fission', splitEquation(split), { side: 'right', index: missing === 'heavy' ? 0 : 1 }, rng.pick(['total', 'neutrons'] as const), story)
  }
  if (plan === 'decay') {
    const mode = rng.pick(['alpha', 'beta'] as const)
    const parent = rng.pick(DECAYS[mode].filter((s) => s.a > 4))
    // With one nuclide alone on the left, its mass number would be the total: nothing to work out.
    return reactionDraft('decay', decayEquation(parent, mode), gapOf(rng.pick(['daughter', 'parent'] as const), mode), 'neutrons', story, { parent, mode })
  }
  const eq = rng.pick(plan === 'fusion' ? FUSIONS : BOMBARDMENTS)
  const gap = rng.pick(gapsOf(eq, plan))
  return reactionDraft(plan, eq, gap, missingOf(eq, gap).a > 4 && rng.chance(0.6) ? 'neutrons' : 'total', story)
}

export const REACTION: PartsTemplate = {
  id: 'nu.reaction',
  title: 'Fission, fusion and new nuclides',
  description: 'Complete the equation of a nuclear reaction, count its neutrons, and say what kind of reaction it is.',
  draw,
}
