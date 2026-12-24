/** co.rank: three solutions in water; which one freezes lowest, freezes highest, boils highest, or has the lowest vapor pressure? */
import { makePart, planOf } from '@/content/parts/build'
import { fixed } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { atomSlip, comesApart, soluteOf, SOLUTES, SPLITS, type Solute } from './write'

export type Question = 'lowFreeze' | 'highFreeze' | 'highBoil' | 'lowVapor'

interface Asked {
  /** The end of the row of particle counts that answers the question. */
  end: 'most' | 'fewest'
  label: string
  ask: string
  nudge: string
  card: string
  why: string
  prompts: readonly ((list: string) => string)[]
}
const SHELF = (list: string): string => `Three solutions in water stand on a shelf: ${list}.`
const ASKED: Record<Question, Asked> = {
  lowFreeze: {
    end: 'most',
    label: 'Lowest freezing point',
    ask: 'Which solution has the lowest freezing point?',
    nudge: 'What do dissolved particles do to a freezing point? Then find out which solution holds the most of them for each kilogram of water.',
    card: 'co-shift',
    why: 'The most particles push the freezing point down the furthest',
    prompts: [SHELF, (list) => `Three bottles are cooled slowly in a freezer. They hold ${list}, all dissolved in water.`],
  },
  highFreeze: {
    end: 'fewest',
    label: 'Highest freezing point',
    ask: 'Which solution has the highest freezing point?',
    nudge: 'What do dissolved particles do to a freezing point? Then think about which solution would stay closest to pure water.',
    card: 'co-shift',
    why: 'The fewest particles push the freezing point down the least',
    prompts: [SHELF, (list) => `Three bottles are cooled slowly in a freezer. They hold ${list}, all dissolved in water.`],
  },
  highBoil: {
    end: 'most',
    label: 'Highest boiling point',
    ask: 'Which solution has the highest boiling point?',
    nudge: 'What do dissolved particles do to a boiling point? Then find out which solution holds the most of them for each kilogram of water.',
    card: 'co-shift',
    why: 'The most particles push the boiling point up the furthest',
    prompts: [SHELF, (list) => `Three beakers are heated on hot plates. They hold ${list}, all dissolved in water.`],
  },
  lowVapor: {
    end: 'most',
    label: 'Lowest vapor pressure',
    ask: 'All three are at the same temperature. Which solution has the lowest vapor pressure?',
    nudge: 'Dissolved particles take up room at the surface. What does that do to the number of water molecules that get away?',
    card: 'co-vapor',
    why: 'The most particles hold back the most water molecules',
    prompts: [SHELF, (list) => `Three jars with tight lids hold ${list}, all dissolved in water. Water vapor collects above each of them.`],
  },
}

export interface Row {
  solute: Solute
  /** mol/kg, as it is printed. */
  m: string
}
export const row = (formula: string, m: string): Row => ({ solute: soluteOf(formula), m })
const phrase = (r: Row): string => `${r.m} mol/kg ${r.solute.short}`
const hundredths = (r: Row): number => Math.round(Number(r.m) * 100)
const particles = (r: Row): number => hundredths(r) * r.solute.i

/** The row at one end of a list of sizes, or null when two share it. */
function atEnd(rows: readonly Row[], size: (r: Row) => number, end: Asked['end']): Row | null {
  const sorted = [...rows].sort((a, b) => (end === 'most' ? size(b) - size(a) : size(a) - size(b)))
  return size(sorted[0]!) === size(sorted[1]!) ? null : sorted[0]!
}

export function rankDraft(question: Question, rows: readonly [Row, Row, Row], wording = 0): PartsDraft {
  const q = ASKED[question]
  const answer = atEnd(rows, particles, q.end)!
  const back = atEnd(rows, particles, q.end === 'most' ? 'fewest' : 'most')!
  const byMolality = atEnd(rows, hundredths, q.end)
  const phrases = rows.map(phrase)
  const boxes = (values: readonly (string | number)[]) => values.join('; ')
  const onlyBox = (at: number, value: number) => boxes(rows.map((_, k) => (k === at ? value : '*')))
  return {
    title: 'Comparing solutions',
    prompt: `${q.prompts[wording]!(`${phrases[0]}, ${phrases[1]} and ${phrases[2]}`)} ${SPLITS}`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Particles from one unit',
          ask: 'When one unit of each solute dissolves, how many particles does it turn into?',
          kind: 'boxes',
          layout: 'row',
          boxes: rows.map((r) => ({ id: r.solute.formula, label: r.solute.short })),
          answer: boxes(rows.map((r) => r.solute.i)),
          hint: 'Type a whole number in each box.',
          nudge: 'Go one solute at a time: is it a molecule or a salt? If it is a salt, which ions does it come apart into, and how many of each?',
          ruleCard: 'co-count',
          reveal: rows.map((r) => `${comesApart(r.solute)}: ${r.solute.i}`),
          wrongNote: 'First ask of each one whether it is a salt or a molecule. Then write out the ions of the salts. The small numbers in the formula of a salt tell you how many of each there are.',
        },
        [
          { id: 'co_particles_left_out', answer: '1; 1; 1', witness: 'You counted each salt as one particle. In water its ions go their own ways.' },
          ...rows.flatMap((r, k) => {
            const slip = atomSlip(r.solute)
            return slip ? [{ ...slip, answer: onlyBox(k, r.solute.atoms) }] : []
          }),
        ],
      ),
      makePart(
        {
          id: 'b',
          label: q.label,
          ask: q.ask,
          kind: 'choice',
          layout: 'stack',
          choices: rows.map((r) => ({ id: r.solute.formula, text: phrase(r) })),
          answer: answer.solute.formula,
          nudge: q.nudge,
          ruleCard: q.card,
          reveal: [
            `Molality × particles: ${rows.map((r) => `${r.solute.short} ${r.m} × ${r.solute.i} = ${fixed(particles(r) / 100, 2)}`).join('; ')} (all in mol/kg).`,
            `${q.why}, so it is the ${answer.solute.short} solution.`,
          ],
          wrongNote: 'Multiply each molality by the particles you just counted. Then compare the three products.',
        },
        [
          byMolality && { id: 'co_rank_by_molality', answer: byMolality.solute.formula, witness: `You went by the molality alone. The ${byMolality.solute.short} solution has the ${q.end === 'most' ? 'largest' : 'smallest'} one, but the particles from each unit count too.` },
          { id: 'co_point_reversed', answer: back.solute.formula, witness: `You picked the solution with the ${q.end === 'most' ? 'fewest' : 'most'} particles. That is the other end of the row.` },
        ],
      ),
    ],
    params: { variant: question, solutes: rows.map((r) => r.solute.formula).join(' '), molalities: rows.map((r) => r.m).join(' ') },
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** What a short cut would find: the right one by its ions alone, by its molality alone, or by neither. */
const SHORT_CUTS = { ions: 48, molality: 24, neither: 28 } as const
const QUESTIONS = { lowFreeze: 34, highFreeze: 24, highBoil: 28, lowVapor: 14 } as const
type Plan = `${Question} ${keyof typeof SHORT_CUTS}`
const PLANS = Object.fromEntries(
  Object.entries(QUESTIONS).flatMap(([q, a]) => Object.entries(SHORT_CUTS).map(([s, b]) => [`${q} ${s}`, a * b])),
) as Record<Plan, number>

function fits(rows: readonly Row[], end: Asked['end'], how: keyof typeof SHORT_CUTS): boolean {
  const sizes = rows.map(particles).sort((a, b) => a - b)
  if (sizes[1]! - sizes[0]! < 4 || sizes[2]! - sizes[1]! < 4) return false
  if (new Set(rows.map(hundredths)).size < 3) return false
  const answer = atEnd(rows, particles, end)
  const byIons = atEnd(rows, (r) => r.solute.i, end)
  const byMolality = atEnd(rows, hundredths, end)
  if (!byIons) return false
  return (answer === byIons) === (how === 'ions') && (answer === byMolality) === (how === 'molality')
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const [question, how] = planOf(seed, PLANS).split(' ') as [Question, keyof typeof SHORT_CUTS]
  for (let k = 0; k < 60; k++) {
    const rows = rng.shuffle([...SOLUTES]).slice(0, 3).map((solute): Row => ({ solute, m: fixed(rng.int(8, Math.round(100 * Math.min(0.6, solute.cold))) / 100, 2) }))
    if (fits(rows, ASKED[question].end, how)) return rankDraft(question, rows as [Row, Row, Row], rng.int(0, 1))
  }
  return null
}

export const RANK: PartsTemplate = {
  id: 'co.rank',
  title: 'Which one freezes lowest?',
  description: 'Count the dissolved particles in three solutions, and compare their freezing points, boiling points or vapor pressures.',
  draw,
}
