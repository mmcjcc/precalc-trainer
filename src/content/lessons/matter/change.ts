/** mt.change: two changes to sort into physical and chemical, and one property. */
import { makePart } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { CHANGES, PROPERTIES, type Change, type Property, type PropertyKind } from './facts'

const KINDS: PartChoice[] = [
  { id: 'physical', text: 'Physical' },
  { id: 'chemical', text: 'Chemical' },
]

const PROPERTY_KINDS: PartChoice[] = [
  { id: 'extensive', text: 'Extensive physical property' },
  { id: 'intensive', text: 'Intensive physical property' },
  { id: 'chemical', text: 'Chemical property' },
]

function changePart(id: string, label: string, c: Change): Part {
  return makePart(
    {
      id,
      label,
      ask: `Is this a physical or a chemical change: ${c.text}?`,
      kind: 'choice',
      answer: c.kind,
      choices: KINDS,
      layout: 'row',
      nudge: 'Ask what is there afterwards. Is it still the same substance as before?',
      ruleCard: 'mt-change',
      reveal: [c.why, c.kind === 'physical' ? 'The same substance is still there, so the change is physical, not chemical.' : 'A new substance has formed, so the change is chemical, not physical.'],
      wrongNote: 'Do not go by how big the change looks. Compare the substance before and after.',
    },
    [
      c.state && { id: 'mt_dissolving_chemical', answer: 'chemical', witness: `You took it for a change into something new. ${c.state} only spreads the particles out differently.` },
      c.kind === 'chemical' && { id: 'mt_new_substance_missed', answer: 'physical', witness: 'You missed that something new has formed. What is there at the end is not what was there at the start.' },
    ],
  )
}

const SWAPPED = 'You have the two kinds the wrong way around. Cut the sample in half in your mind, and see whether the property changes.'

const SO: Record<PropertyKind, string> = {
  extensive: 'So it is an extensive physical property.',
  intensive: 'So it is an intensive physical property.',
  chemical: 'So it is a chemical property.',
}

function propertyPart(p: Property): Part {
  return makePart(
    {
      id: 'c',
      label: 'The property',
      ask: `What kind of property is this: ${p.text}?`,
      kind: 'choice',
      answer: p.kind,
      choices: PROPERTY_KINDS,
      nudge: 'Two questions help. Must the sample turn into something else before you can see the property? And would half of the sample give the same result?',
      ruleCard: 'mt-property',
      reveal: [p.why, SO[p.kind]],
      wrongNote: 'Think of how you would find it out, and what is left of the sample afterwards.',
    },
    [
      p.kind === 'extensive' && { id: 'mt_intensive_extensive', answer: 'intensive', witness: SWAPPED },
      p.kind === 'intensive' && { id: 'mt_intensive_extensive', answer: 'extensive', witness: SWAPPED },
    ],
  )
}

export function changeDraft(first: Change, second: Change, property: Property): PartsDraft {
  return {
    title: 'Physical or chemical?',
    prompt: `Here are two changes and one property.\n1. ${upper(first.text)}.\n2. ${upper(second.text)}.\n3. The property: ${property.text}.`,
    parts: [changePart('a', 'The first change', first), changePart('b', 'The second change', second), propertyPart(property)],
    params: { first: first.text, second: second.text, property: property.text, variant: 'two changes and a property' },
  }
}

const upper = (text: string): string => text[0]!.toUpperCase() + text.slice(1)

// --- the draw ------------------------------------------------------------------------------------------------

/** Events of one kind: what she learns about one (salt dissolves, iron rusts) would answer the other (sugar dissolves, silver tarnishes). */
const ALIKE = [/rusts|tarnishes/, /fizzes/]
const alike = (c: Change, d: Change): boolean => (c.state !== undefined && d.state !== undefined) || ALIKE.some((t) => t.test(c.text) && t.test(d.text))

/** Physical or chemical with equal chances, and the changes students miss come up twice as often as the others. */
function change(rng: Rng, taken?: Change): Change {
  const kind = rng.chance(0.5) ? 'physical' : 'chemical'
  return rng.pick(CHANGES.filter((c) => c.kind === kind && c !== taken && !(taken && alike(c, taken))).flatMap((c) => (c.missed ? [c, c] : [c])))
}

/** Words that a change and a property share: what a part has settled must not answer the last one. */
const TOPICS = [/rust/, /tarnish/, /sour/, /acid/, /melt/, /boil/, /burn/]
const together = (c: Change, p: Property): boolean => TOPICS.some((t) => t.test(c.text) && t.test(p.text))

function draw(rng: Rng): PartsDraft | null {
  const first = change(rng)
  const second = change(rng, first)
  const kind = rng.pick<PropertyKind>(['extensive', 'intensive', 'chemical'])
  const property = rng.pick(PROPERTIES.filter((p) => p.kind === kind && !together(first, p) && !together(second, p)))
  return changeDraft(first, second, property)
}

export const CHANGE: PartsTemplate = {
  id: 'mt.change',
  title: 'Physical or chemical?',
  description: 'Sort changes into physical and chemical, and say what kind of property a property is.',
  draw,
}
