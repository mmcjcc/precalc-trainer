/** ms.density: density, mass or volume, with the volume first found from the water level or from three edges. */
import { answerText, chainTask, foldSum, givenNumber, sumTask, type Step } from '@/content/chemistry/measure'
import { makePart, planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'
import { part, qty, shownText, sound, type Slip } from './write'

export interface Material {
  name: string
  /** In g/cm³ for a solid and g/mL for a liquid, three figures. */
  density: string
  liquid?: true
}

/** Densities as the tables print them. */
export const MATERIALS = {
  aluminum: { name: 'aluminum', density: '2.70' },
  iron: { name: 'iron', density: '7.87' },
  copper: { name: 'copper', density: '8.96' },
  silver: { name: 'silver', density: '10.5' },
  lead: { name: 'lead', density: '11.3' },
  gold: { name: 'gold', density: '19.3' },
  ice: { name: 'ice', density: '0.917' },
  ethanol: { name: 'ethanol', density: '0.789', liquid: true },
} as const satisfies Record<string, Material>

/** How the volume of the object becomes known. */
export type Volume = { by: 'water'; before: string; after: string } | { by: 'edges'; edges: readonly [string, string, string] }

const WATER = '1.00'
const HELD = 'held just under the water in'
const HINT = 'Type the number with the right significant figures.'

/** The volume as the steps that divide or multiply by it: one number after the water, three for a box. */
function volumeSteps(v: Volume, op: '*' | '/'): Step<'*' | '/'>[] {
  return v.by === 'water' ? [[op, foldSum([v.after, `-${v.before}`])]] : v.edges.map((e): Step<'*' | '/'> => [op, e])
}

function volumeTask(v: Volume): SigFigTask {
  return v.by === 'water' ? sumTask(v.after, ['-', v.before]) : chainTask(v.edges[0], ['*', v.edges[1]], ['*', v.edges[2]])
}

/** What a student takes for the volume when she makes the slip of this kind of problem. */
const wrongVolume = (v: Volume): string => (v.by === 'water' ? v.after : foldSum(v.edges))

function volumeSlip(v: Volume, gives: { task: SigFigTask } | { value: number }): Slip {
  return v.by === 'water'
    ? { id: 'ms_total_volume', ...gives, witness: 'You used the final water level. That counts the water that was there before, too.' }
    : { id: 'ms_sides_added', ...gives, witness: 'You added the three edges. That gives a length, not a volume.' }
}

const unitOf = (v: Volume): 'mL' | 'cm³' => (v.by === 'water' ? 'mL' : 'cm³')

/** `noun` is what the object is called in the question. */
function volumePart(v: Volume, noun: string): Part {
  const task = volumeTask(v)
  const unit = unitOf(v)
  const work = v.by === 'water' ? `${qty(v.after, unit)} - ${qty(v.before, unit)} = ` : `${v.edges.map((e) => qty(e, 'cm')).join(' \\times ')} \\approx `
  return part(
    {
      id: 'a',
      label: 'Volume',
      ask: `Find the volume of the ${noun}.`,
      hint: HINT,
      unit,
      nudge: v.by === 'water' ? 'The object pushes the water up. How much room did it take?' : 'How many little cubes fill one layer, and how many layers are there?',
      ruleCard: 'ms-density',
      reveal: [`$${work}${qty(shownText(task), unit)}$`],
      wrongNote: v.by === 'water' ? 'Compare the water level after with the water level before.' : 'All three edges go into the volume of a block.',
    },
    task,
    [{ ...volumeSlip(v, { value: Number(wrongVolume(v)) }), ...(v.by === 'water' ? { given: true as const } : {}) }],
  )
}

/** `into` is how the object gets under the water: held there when that must not tell whether it floats. */
const measureOf = (v: Volume, into: string): string =>
  v.by === 'water'
    ? `is ${into} a graduated cylinder, and the water rises from $${v.before}$ mL to $${v.after}$ mL`
    : `measures $${v.edges[0]}$ cm by $${v.edges[1]}$ cm by $${v.edges[2]}$ cm`

/** An object of something unknown: its volume, its density and whether it floats. */
export function densityDraft(thing: string, mass: string, v: Volume, float: boolean): PartsDraft {
  const unit = `g/${unitOf(v)}`
  const task = chainTask(mass, ...volumeSteps(v, '/'))
  const [first, ...rest] = volumeSteps(v, '*')
  const volume = answerText(volumeTask(v))
  const density = shownText(task)
  const floats = Number(density) < Number(WATER)
  const noun = v.by === 'water' ? 'object' : 'block'
  return {
    title: 'Density',
    prompt: `${thing} has a mass of $${mass}$ g. It ${measureOf(v, HELD)}.`,
    parts: [
      volumePart(v, noun),
      part(
        {
          id: 'b',
          label: 'Density',
          ask: `Find its density in ${unit}.`,
          hint: HINT,
          unit,
          nudge: 'The unit tells you what to divide by what.',
          ruleCard: 'ms-density',
          reveal: [`$\\dfrac{${qty(mass, 'g')}}{${qty(volume, unitOf(v))}} \\approx ${qty(density, unit)}$`],
          wrongNote: 'Look at which number goes on top, and check the volume you used.',
        },
        task,
        [
          { id: 'ms_density_inverted', task: chainTask(first![1], ...rest, ['/', mass]), witness: 'You divided the volume by the mass. Look at the unit you were asked for: which of the two is on top?' },
          volumeSlip(v, { task: chainTask(mass, ['/', wrongVolume(v)]) }),
        ],
      ),
      ...(float ? [floatPart(noun, density, floats, unit)] : []),
    ],
    params: { mass, density, variant: `${v.by === 'water' ? 'water level' : 'edges'}, then density` },
  }
}

function floatPart(noun: string, density: string, floats: boolean, unit: string): Part {
  return makePart({
    id: 'c',
    label: 'In water',
    ask: `Water has a density of $${WATER}$ ${unit}. Let go in a tub of water, does the ${noun} float or sink?`,
    kind: 'choice',
    answer: floats ? 'floats' : 'sinks',
    choices: [
      { id: 'floats', text: 'It floats' },
      { id: 'sinks', text: 'It sinks' },
    ],
    layout: 'row',
    nudge: 'Compare the density you found with the density of water. Which of the two has more mass in the same space?',
    ruleCard: 'ms-density',
    reveal: [`$${density}$ is ${floats ? 'less' : 'more'} than $${WATER}$, so the ${noun} is ${floats ? 'lighter' : 'heavier'} than the same volume of water. It ${floats ? 'floats' : 'sinks'}.`],
    wrongNote: 'The heavier of two equal volumes ends up at the bottom.',
  })
}

/** The mass of a known material, from its volume: found first, or given. */
export function massDraft(m: Material, v: Volume | { by: 'given'; volume: string }): PartsDraft {
  const volumeUnit = v.by === 'given' ? (m.liquid ? 'mL' : 'cm³') : unitOf(v)
  const unit = `g/${volumeUnit}`
  const density = `${m.name[0]!.toUpperCase()}${m.name.slice(1)} has a density of $${m.density}$ ${unit}.`
  const steps: Step<'*' | '/'>[] = v.by === 'given' ? [['*', v.volume]] : volumeSteps(v, '*')
  const [first, ...rest] = steps
  const task = chainTask(m.density, ...steps)
  const volume = v.by === 'given' ? v.volume : answerText(volumeTask(v))
  return {
    title: 'Mass from density',
    prompt: v.by === 'given' ? `${density} You have $${v.volume}$ ${volumeUnit} of it.` : `${v.by === 'water' ? 'A piece' : 'A block'} of ${m.name} ${measureOf(v, 'lowered into')}. ${density}`,
    parts: [
      ...(v.by === 'given' ? [] : [volumePart(v, v.by === 'water' ? 'piece' : 'block')]),
      part(
        {
          id: v.by === 'given' ? 'a' : 'b',
          label: 'Mass',
          ask: `Find the mass of the ${m.name} in grams (g).`,
          hint: HINT,
          unit: 'g',
          nudge: 'The density tells you the mass of one unit of volume. How many units of volume are there?',
          ruleCard: 'ms-density',
          reveal: [`$${qty(m.density, unit)} \\times ${qty(volume, volumeUnit)} \\approx ${qty(shownText(task), 'g')}$`],
          wrongNote: 'Write the units next to the numbers. The unit of volume has to cancel.',
        },
        task,
        [
          { id: 'ms_density_inverted', task: chainTask(first![1], ...rest, ['/', m.density]), witness: 'You divided by the density. Check the units: that does not leave grams.' },
          v.by !== 'given' && volumeSlip(v, { task: chainTask(m.density, ['*', wrongVolume(v)]) }),
        ],
      ),
    ],
    params: { material: m.name, volume, variant: v.by === 'given' ? 'mass' : `${v.by === 'water' ? 'water level' : 'edges'}, then mass` },
  }
}

/** The volume of a known material, from its mass. */
export function volumeDraft(m: Material, mass: string): PartsDraft {
  const unit = m.liquid ? 'mL' : 'cm³'
  const task = chainTask(mass, ['/', m.density])
  return {
    title: 'Volume from density',
    prompt: `${m.name[0]!.toUpperCase()}${m.name.slice(1)} has a density of $${m.density}$ g/${unit}. You need $${mass}$ g of it.`,
    parts: [
      part(
        {
          id: 'a',
          label: 'Volume',
          ask: `Find the volume of the ${m.name} in ${unit}.`,
          hint: HINT,
          unit,
          nudge: 'The density tells you the mass of one unit of volume. How many of those make up the mass you need?',
          ruleCard: 'ms-density',
          reveal: [`$${qty(mass, 'g')} \\div ${qty(m.density, `g/${unit}`)} \\approx ${qty(shownText(task), unit)}$`],
          wrongNote: 'Write the units next to the numbers. The grams have to cancel.',
        },
        task,
        [{ id: 'ms_density_inverted', task: chainTask(mass, ['*', m.density]), witness: 'You multiplied by the density. Check the units: the grams do not cancel that way.' }],
      ),
    ],
    params: { material: m.name, mass, variant: 'volume' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Names that say nothing about whether the object floats. */
const LUMPS = ['A solid toy figure', 'A lump of an unknown material', 'A carved game piece', 'A solid chess knight', 'A large solid bead']
const BLOCKS = ['A block of an unknown material', 'A solid toy brick', 'A solid block from a puzzle', 'A solid block from a game', 'A sample block from a workshop']

/** The water stands at a tenth of a milliliter before and after. */
function levels(rng: Rng, lo: number, hi: number): Volume {
  const before = rng.int(200, 450)
  const rise = rng.int(lo * 10, hi * 10)
  return { by: 'water', before: (before / 10).toFixed(1), after: ((before + rise) / 10).toFixed(1) }
}

const edges = (rng: Rng): Volume => ({ by: 'edges', edges: [givenNumber(rng, 3, 1.21, 6.89), givenNumber(rng, 3, 1.21, 6.89), givenNumber(rng, 3, 1.21, 4.89)] })

const sizeOf = (v: Volume): number => (v.by === 'water' ? Number(v.after) - Number(v.before) : v.edges.reduce((p, e) => p * Number(e), 1))

/** Whether a rounded volume, or one with a digit more, leads to the same answer as the full one. */
function fair(v: Volume, task: SigFigTask, withVolume: (volume: string) => SigFigTask): boolean {
  return agreeing(task, [0, 1].map((guard) => withVolume(answerText(volumeTask(v), guard))))
}

function drawDensity(rng: Rng, v: Volume, light: boolean): PartsDraft | null {
  const target = light ? 0.52 + rng.next() * 0.42 : 1.06 + rng.next() * 1.8
  const mass = String(Math.round(sizeOf(v) * target * 10) / 10)
  if (!/^\d\d\.[1-9]$/.test(mass)) return null
  const task = chainTask(mass, ...volumeSteps(v, '/'))
  if (Math.abs(Number(answerText(task)) - 1) < 0.05 || !fair(v, task, (volume) => chainTask(mass, ['/', volume]))) return null
  return densityDraft(rng.pick(v.by === 'water' ? LUMPS : BLOCKS), mass, v, true)
}

function drawMass(rng: Rng, v: Volume): PartsDraft | null {
  const { aluminum, iron, copper, silver, lead, gold, ice } = MATERIALS
  const m = rng.pick<Material>(v.by === 'water' ? [aluminum, iron, copper, silver, lead, gold] : [aluminum, iron, copper, silver, lead, ice])
  return fair(v, chainTask(m.density, ...volumeSteps(v, '*')), (volume) => chainTask(m.density, ['*', volume])) ? massDraft(m, v) : null
}

const draw = (rng: Rng, seed: number): PartsDraft | null => sound(drawn(rng, seed))

function drawn(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { waterLight: 10, waterHeavy: 10, edgesLight: 10, edgesHeavy: 10, waterMass: 14, edgesMass: 12, mass: 8, volume: 26 })
  const all: readonly Material[] = Object.values(MATERIALS)
  switch (plan) {
    case 'waterLight':
    case 'waterHeavy':
      return drawDensity(rng, levels(rng, 11, 38), plan === 'waterLight')
    case 'edgesLight':
    case 'edgesHeavy':
      return drawDensity(rng, edges(rng), plan === 'edgesLight')
    case 'waterMass':
      return drawMass(rng, levels(rng, 10.1, 22))
    case 'edgesMass':
      return drawMass(rng, edges(rng))
    case 'mass':
      return massDraft(rng.pick(all), { by: 'given', volume: givenNumber(rng, 3, 10.1, 99.9) })
    default:
      return volumeDraft(rng.pick(all), givenNumber(rng, 3, 10.1, 999))
  }
}

export const DENSITY: PartsTemplate = {
  id: 'ms.density',
  title: 'Density',
  description: 'Find a volume from the water level or from three edges, then a density, a mass or a volume, and say whether the object floats.',
  draw,
}
