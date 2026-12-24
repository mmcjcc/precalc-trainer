/** nu.decay: the equation of a radioactive decay with one species missing. Its numbers, its name, and the name of the change. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { capitalized } from '@/engine/nomenclature/text'
import { decaySlips, decaySymbolSlips, equationTex, numbersPart, one, symbolLine, type Equation, type Gap, type NuclideSlip } from './balance'
import { daughterOf, DECAYS, nameOf, PARTICLE, type Mode, type Species } from './facts'
import { symbolPart } from './symbol'

export type Missing = 'daughter' | 'parent' | 'particle'

export function decayEquation(parent: Species, mode: Mode): Equation {
  const { species, goesIn } = PARTICLE[mode]
  const daughter = one(daughterOf(parent, mode))
  return goesIn ? { left: [one(parent), one(species)], right: [daughter] } : { left: [one(parent)], right: [daughter, one(species)] }
}

export function gapOf(missing: Missing, mode: Mode): Gap {
  if (missing === 'parent') return { side: 'left', index: 0 }
  if (missing === 'daughter') return { side: 'right', index: 0 }
  return PARTICLE[mode].goesIn ? { side: 'left', index: 1 } : { side: 'right', index: 1 }
}

/** The start of a sentence without the thing that the box stands for. */
const STORIES: Record<Missing, readonly ((parent: string, daughter: string) => string)[]> = {
  daughter: [
    (p) => `The nuclei of ${p} are not stable. Every now and then, one of them changes like this. The box stands for the nuclide that forms.`,
    (p) => `A sample of ${p} slowly turns into something else. Here is what happens to one nucleus. The box stands for the new nuclide.`,
    (p) => `One nucleus of ${p} has just changed. What has it become? The new nuclide belongs in the box.`,
  ],
  parent: [
    (_, d) => `An unstable nucleus has turned into ${d}. The box stands for the nuclide that it was before.`,
    (_, d) => `In a closed container, ${d} has started to appear. It comes from the nuclide that belongs in the box.`,
    (_, d) => `A lab finds ${d} where there was none before, and works back to the nuclide that it came from. That nuclide belongs in the box.`,
  ],
  particle: [
    (p, d) => `${capitalized(p)} turns into ${d}. The box stands for the small particle that takes part.`,
    (p, d) => `A detector shows that ${p} is changing into ${d}. Which small particle takes part? It belongs in the box.`,
    (p, d) => `A nucleus of ${p} becomes a nucleus of ${d}. The small particle in this change is missing.`,
  ],
}

const SMALL: readonly PartChoice[] = [
  { id: 'helium', text: 'A helium nucleus' },
  { id: 'electron', text: 'An electron' },
  { id: 'positron', text: 'A positron' },
]
const SMALL_OF: Record<Mode, { id: string; line: string }> = {
  alpha: { id: 'helium', line: 'Four on top and two at the bottom: two protons and two neutrons, as in helium.' },
  beta: { id: 'electron', line: 'No mass number and one negative charge: that fits an electron.' },
  positron: { id: 'positron', line: 'No mass number and one positive charge: that fits a positron.' },
  capture: { id: 'electron', line: 'No mass number and one negative charge: that fits an electron.' },
}
/** What is true of the particle she picked. */
const SMALL_NOTE: Record<string, string> = {
  helium: 'The one you chose holds protons and neutrons, so its mass number is not zero.',
  electron: 'The one you chose has a negative charge and no mass number. Compare that with your two numbers.',
  positron: 'The one you chose has a positive charge and no mass number. Compare that with your two numbers.',
}

const KINDS: readonly PartChoice[] = [
  { id: 'alpha', text: 'Alpha decay' },
  { id: 'beta', text: 'Beta decay' },
  { id: 'positron', text: 'Positron emission' },
  { id: 'capture', text: 'Electron capture' },
]
const KIND_NOTE: Record<Mode, string> = {
  alpha: 'In the kind you chose, a helium nucleus comes out.',
  beta: 'In the kind you chose, an electron comes out, on the right of the arrow.',
  positron: 'In the kind you chose, a particle with a positive charge and no mass number comes out.',
  capture: 'In the kind you chose, an electron goes in, on the left of the arrow.',
}
const KIND_LINE: Record<Mode, string> = {
  alpha: 'A helium nucleus stands on the right: it comes out. That is alpha decay.',
  beta: 'An electron stands on the right: it comes out. That is beta decay.',
  positron: 'A positron stands on the right: it comes out. That is positron emission.',
  capture: 'An electron stands on the left: the nucleus takes it in. That is electron capture.',
}

function particleSlips(mode: Mode): (NuclideSlip | false)[] {
  if (mode === 'alpha') {
    return [
      { id: 'at_swapped_a_z', a: 2, z: 4, witness: 'You put the two numbers in each other’s boxes. The top row gives the mass number, the bottom row the atomic number.' },
      { id: 'nu_alpha_mass_only', a: 4, z: 0, witness: 'The top numbers add up now, but the bottom numbers do not.' },
      { id: 'nu_alpha_mass_only', a: 0, z: 2, witness: 'The bottom numbers add up now, but the top numbers do not.' },
      { id: 'nu_alpha_wrong_way', a: -4, z: -2, witness: 'You found how much smaller the right side is. The box has to make up for that, so that both sides are equal.' },
    ]
  }
  const { z } = PARTICLE[mode].species
  return [
    { id: 'nu_beta_backwards', a: 0, z: -z, witness: 'The size is right, but not the sign. Put your number into the bottom row and add up both sides.' },
    // That mistake's lesson says that the mass number is the bigger one, and for a positron it is not. Its entry is then the last slip here.
    mode !== 'positron' && { id: 'at_swapped_a_z', a: z, z: 0, witness: 'You put the two numbers in each other’s boxes. Look at which row already adds up without the box.' },
    { id: 'nu_element_kept', a: 0, z: 0, witness: 'With zero at the bottom, the bottom numbers do not add up. The two nuclides are different elements.' },
    { id: 'nu_mass_changed', a: 1, z: null, witness: 'Compare the top numbers of the two nuclides. How much mass number is there left to find?' },
  ]
}

export function decayDraft(parent: Species, mode: Mode, missing: Missing, story = 0): PartsDraft {
  const daughter = daughterOf(parent, mode)
  const eq = decayEquation(parent, mode)
  const gap = gapOf(missing, mode)
  const target = missing === 'daughter' ? daughter : parent
  const second =
    missing === 'particle'
      ? makePart(
          {
            id: 'b',
            label: 'Its name',
            ask: 'Which particle is it?',
            kind: 'choice',
            answer: SMALL_OF[mode].id,
            choices: [...SMALL],
            layout: 'stack',
            nudge: 'The bottom number is the charge of a small particle. The top number says whether it holds any protons or neutrons.',
            ruleCard: 'nu-particles',
            reveal: [SMALL_OF[mode].line],
            wrongNote: 'Compare your two numbers with each of these.',
          },
          SMALL.filter((c) => c.id !== SMALL_OF[mode].id).map((c) => ({ id: 'nu_particle_mixed', answer: c.id, witness: SMALL_NOTE[c.id]! })),
        )
      : symbolPart(
          {
            id: 'b',
            label: 'Its symbol',
            ask: 'What is its symbol?',
            nudge: 'Which of the two numbers counts protons? That one decides the element. Look it up in the periodic table.',
            ruleCard: 'nu-balance',
            reveal: [symbolLine(target)],
            wrongNote: 'Look up the atomic number in the periodic table again.',
          },
          target,
          decaySymbolSlips(parent, mode, missing),
        )
  return {
    title: 'A gap in the equation',
    prompt: STORIES[missing][story]!(nameOf(parent), nameOf(daughter)),
    display: [equationTex(eq, gap)],
    parts: [
      numbersPart(eq, gap, missing === 'particle' ? particleSlips(mode) : decaySlips(parent, mode, missing)),
      second,
      makePart(
        {
          id: 'c',
          label: 'The kind of change',
          ask: 'What is this kind of change called?',
          kind: 'choice',
          answer: mode,
          choices: [...KINDS],
          layout: 'stack',
          nudge: 'Look at the small particle. Which one is it, and does it go in or come out?',
          ruleCard: 'nu-particles',
          reveal: [KIND_LINE[mode]],
          wrongNote: 'Look at the small particle, and at the side of the arrow where it stands.',
        },
        KINDS.filter((k) => k.id !== mode).map((k) => ({ id: 'nu_particle_mixed', answer: k.id, witness: KIND_NOTE[k.id as Mode] })),
      ),
    ],
    params: { parent: nameOf(parent), mode, missing, variant: missing },
  }
}

function draw(rng: Rng, seed: number): PartsDraft {
  // The particle has only three pairs of numbers, so it is asked for a little less often than the nuclides.
  const [missing, mode] = planOf(seed, {
    'daughter alpha': 21, 'daughter beta': 21, 'daughter positron': 6, 'daughter capture': 4,
    'parent alpha': 13, 'parent beta': 13, 'parent positron': 4, 'parent capture': 3,
    'particle alpha': 6, 'particle beta': 5, 'particle positron': 2, 'particle capture': 2,
  }).split(' ') as [Missing, Mode]
  return decayDraft(rng.pick(DECAYS[mode]), mode, missing, rng.int(0, STORIES[missing].length - 1))
}

export const DECAY: PartsTemplate = {
  id: 'nu.decay',
  title: 'Finish the decay equation',
  description: 'One nuclide or particle is missing. Find its two numbers and its name, and say what kind of decay it is.',
  draw,
}
