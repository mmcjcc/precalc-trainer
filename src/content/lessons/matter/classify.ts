/** mt.classify: a pure substance or a mixture, the four classes, and how to pull a mixture apart. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { SAMPLES, SEPARATIONS, type MatterClass, type Method, type Sample, type Separation } from './facts'

const PURE: PartChoice[] = [
  { id: 'pure', text: 'Pure substance' },
  { id: 'mixture', text: 'Mixture' },
]

const CLASSES: PartChoice[] = [
  { id: 'element', text: 'Element' },
  { id: 'compound', text: 'Compound' },
  { id: 'homogeneous', text: 'Homogeneous mixture' },
  { id: 'heterogeneous', text: 'Heterogeneous mixture' },
]

const METHODS: PartChoice[] = [
  { id: 'filtration', text: 'Filtration' },
  { id: 'evaporation', text: 'Evaporation' },
  { id: 'distillation', text: 'Distillation' },
  { id: 'magnet', text: 'A magnet' },
  { id: 'chromatography', text: 'Chromatography' },
]

const JOINED = 'You counted the elements in it. They are joined into one kind of particle, not just stirred together.'
const LOOKS = 'It looks the same all through, but that does not mean there is only one substance in it.'

/** Each conclusion names two of the choices, so that it says nothing about a part that is still open. */
const SO: Record<MatterClass, string> = {
  element: 'One kind of atom: it is an element, not a compound.',
  compound: 'Several elements joined in a fixed ratio: it is a compound, not an element.',
  homogeneous: 'Several substances, the same all through: it is a homogeneous mixture, not a heterogeneous mixture.',
  heterogeneous: 'Several substances, and you can see the parts: it is a heterogeneous mixture, not a homogeneous mixture.',
}

const isPure = (s: Sample): boolean => s.class === 'element' || s.class === 'compound'

function purePart(s: Sample): Part {
  return makePart(
    {
      id: 'a',
      label: 'The first sample',
      ask: `Is this a pure substance or a mixture: ${s.name}?`,
      kind: 'choice',
      answer: isPure(s) ? 'pure' : 'mixture',
      choices: PURE,
      layout: 'row',
      nudge: 'How many kinds of particle are in it? Atoms that are joined together count as one kind.',
      ruleCard: 'mt-matter',
      reveal: [s.why, isPure(s) ? 'One kind of particle all through: it is a pure substance, not a mixture.' : 'More than one kind of particle: it is a mixture, not a pure substance.'],
      wrongNote: 'Think about what it is made of, not about how it looks.',
    },
    [
      s.class === 'compound' && { id: 'mt_compound_as_mixture', answer: 'mixture', witness: JOINED },
      s.class === 'homogeneous' && { id: 'mt_uniform_is_pure', answer: 'pure', witness: LOOKS },
    ],
  )
}

function classPart(id: string, label: string, s: Sample): Part {
  return makePart(
    {
      id,
      label,
      ask: `Which of the four fits this sample best: ${s.name}?`,
      kind: 'choice',
      answer: s.class,
      choices: CLASSES,
      nudge: 'First: is there one substance in it, or more than one? Then: is there one kind of atom, or can you see different parts?',
      ruleCard: 'mt-matter',
      reveal: [s.why, SO[s.class]],
      wrongNote: 'Ask two questions, one after the other: how many substances are in it, and what are they like?',
    },
    [
      s.class === 'compound' && { id: 'mt_compound_as_mixture', answer: 'homogeneous', witness: JOINED },
      s.class === 'homogeneous' && { id: 'mt_uniform_is_pure', answer: 'compound', witness: LOOKS },
      s.class === 'homogeneous' && { id: 'mt_uniform_is_pure', answer: 'element', witness: LOOKS },
      s.class === 'element' && { id: 'mt_element_compound', answer: 'compound', witness: 'You have the two kinds of pure substance the wrong way around. Count the kinds of atom in it.' },
      s.class === 'compound' && { id: 'mt_element_compound', answer: 'element', witness: 'You have the two kinds of pure substance the wrong way around. Count the kinds of atom in it.' },
    ],
  )
}

/** `offered` are the four methods on the buttons; the one left out must not give the right one away, so it varies. */
function separatePart(s: Separation, offered: readonly Method[]): Part {
  return makePart(
    {
      id: 'c',
      label: 'Pulling the third sample apart',
      ask: s.ask,
      kind: 'choice',
      answer: s.method,
      choices: METHODS.filter((m) => offered.includes(m.id as Method)),
      nudge: 'Look for a difference between the two that you can use: the size of the bits, how easily they boil, what a wet paper does with them.',
      ruleCard: 'mt-separate',
      reveal: [s.why],
      wrongNote: 'Ask what each method leaves behind and what it carries away, and whether that is what you want to keep.',
    },
    [s.dissolved && { id: 'mt_filter_dissolved', answer: 'filtration', witness: 'You tried to catch it in a filter. What is dissolved is much too small for that and runs through with the liquid.' }],
  )
}

export function classifyDraft(first: Sample, second: Sample, third: Sample | { separate: Separation; offered: readonly Method[] }): PartsDraft {
  const apart = 'separate' in third
  const name = apart ? third.separate.name : third.name
  return {
    title: 'What kind of matter?',
    prompt: `Here are three samples.\n1. ${upper(first.name)}\n2. ${upper(second.name)}\n3. ${upper(name)}`,
    parts: [purePart(first), classPart('b', 'The second sample', second), apart ? separatePart(third.separate, third.offered) : classPart('c', 'The third sample', third)],
    params: { first: first.name, second: second.name, third: name, variant: apart ? 'pull one apart' : 'sort all three' },
  }
}

const upper = (text: string): string => text[0]!.toUpperCase() + text.slice(1)

// --- the draw ------------------------------------------------------------------------------------------------

/** The right method and three others that do not work here. */
function offer(rng: Rng, s: Separation): Method[] {
  const all = METHODS.map((m) => m.id as Method)
  // Pouring a solution through a filter is the slip to catch, so it is always on offer there.
  const keep = (m: Method) => m === s.method || (s.dissolved && m === 'filtration')
  const others = all.filter((m) => !keep(m) && !s.alsoWorks.includes(m))
  return [...all.filter(keep), ...rng.shuffle(others)].slice(0, 4)
}

/** A class first and then one of its six samples, so that every answer comes up as often as the others. */
function sample(rng: Rng, taken: readonly string[]): Sample {
  const cls = rng.pick<MatterClass>(['element', 'compound', 'homogeneous', 'heterogeneous'])
  return rng.pick(SAMPLES.filter((s) => s.class === cls && !taken.includes(s.name)))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { apart: 60, sort: 40 })
  const first = sample(rng, [])
  const second = sample(rng, [first.name])
  if (plan === 'sort') return classifyDraft(first, second, sample(rng, [first.name, second.name]))
  const method = rng.pick<Method>(['filtration', 'evaporation', 'distillation', 'magnet', 'chromatography'])
  const separate = rng.pick(SEPARATIONS.filter((s) => s.method === method))
  // "Sand in water" twice, once to sort and once to pull apart, is one answer less to think about.
  const same = [first, second].some((s) => /sand|sea|sugar water/.test(s.name) && /sand|sea|sugar/.test(separate.name))
  // "Distilled water" on the list names the method for sea water, and "filtered clear" the one for sand.
  const word = { distillation: /distill/, filtration: /filter/, evaporation: null, magnet: null, chromatography: null }[method]
  const told = word !== null && [first, second].some((s) => word.test(s.name))
  return same || told ? null : classifyDraft(first, second, { separate, offered: offer(rng, separate) })
}

export const CLASSIFY: PartsTemplate = {
  id: 'mt.classify',
  title: 'What kind of matter?',
  description: 'Tell pure substances from mixtures, elements from compounds, and choose a way to pull a mixture apart.',
  draw,
}
