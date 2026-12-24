/**
 * gts.centroid: the two pieces of a median.
 *
 * What the words always hold: "A median is AM" with the vertex first, the centroid's letter, and "AG = 32" or "AG = 5x + 7".
 */
import { makePart, planOf } from '@/content/parts/build'
import { frac, pretty } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { GeoSegment } from '@/shared/types'
import { clearFigure } from './figures'
import { fit } from './segments'
import { at, bar, freeLetter, lin, linTex, linText, meet, pickNames, pickX, putIn, signSlips, solveSteps, times, triangle, triangleWords, type Lin, type Names } from './write'

export interface Median {
  /** The foot of the names is the midpoint. */
  names: Names
  center: string
  opening: number
  look: number
  /** The angle between the median and the side, in degrees. */
  lean: number
}

const LENGTH = 'Type a length, like 43 or 43/2.'

function telling(m: Median): { AG: string; GM: string; AM: string; opening: string } {
  const { apex, foot } = m.names
  const [G, AM, tri] = [m.center, apex + foot, triangle(m.names)]
  return {
    AG: apex + G,
    GM: G + foot,
    AM,
    opening: [`$${G}$ is the centroid of $${tri}$, and $${bar(AM)}$ is a median.`, `The medians of $${tri}$ meet at $${G}$. One of them is $${bar(AM)}$.`, `In $${tri}$, the median $${bar(AM)}$ passes through the centroid $${G}$.`][m.opening % 3]!,
  }
}

function figureOf(m: Median, gm: number, labels: { AG?: string; GM?: string }) {
  const { apex, left, right, foot } = m.names
  const angle = (m.lean * Math.PI) / 180
  const up = { x: Math.cos(angle), y: Math.sin(angle) }
  const half = 1.7 * gm
  const segments: GeoSegment[] = [
    { from: apex, to: left },
    { from: apex, to: right },
    { from: left, to: foot, ticks: 1 },
    { from: foot, to: right, ticks: 1 },
    { from: apex, to: m.center, ...(labels.AG ? { label: labels.AG } : {}) },
    { from: m.center, to: foot, ...(labels.GM ? { label: labels.GM } : {}) },
  ]
  const figure = clearFigure(
    [
      {
        points: { [apex]: { x: 3 * gm * up.x, y: 3 * gm * up.y }, [left]: { x: -half, y: 0 }, [right]: { x: half, y: 0 }, [foot]: { x: 0, y: 0 }, [m.center]: { x: gm * up.x, y: gm * up.y } },
        segments,
        outline: [apex, left, right],
        // Expressions in x fit beside the median only when it lies nearly flat.
        ...(labels.AG && labels.GM ? { turns: [0, 6, -6, 12, -12].flatMap((t) => [t - m.lean, t + 180 - m.lean]) } : {}),
        aria: `${triangleWords(m.names)} with median ${apex}${foot} to side ${left}${right}, and point ${m.center} on the median.`,
      },
    ],
    m.look,
  )
  return figure ? { figures: [figure] } : {}
}

const NUDGE = 'The centroid is not in the middle of the median. Which piece is longer, the one at the vertex or the one at the side?'

const halves = (answer: string, witness: string, given = false): PartTrap => ({ id: 'gts_centroid_halves', answer, witness, ...(given ? { given: true as const } : {}) })
const reversed = (answer: string, witness: string): PartTrap => ({ id: 'gts_centroid_reversed', answer, witness })

/** The whole median is given: both pieces in one part, because each is what mixing them up gives for the other. */
export function wholeDraft(m: Median, am: number): PartsDraft {
  const t = telling(m)
  const gm = am / 3
  const half = frac(am, 2)
  const { apex, foot } = m.names
  const equal = 'You cut the median into two equal pieces.'
  return {
    title: 'The pieces of a median',
    prompt: `${t.opening} The whole median is $${t.AM} = ${am}$.`,
    ...figureOf(m, gm, {}),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The two pieces',
          ask: `Find $${t.AG}$ and $${t.GM}$.`,
          kind: 'boxes',
          layout: 'row',
          boxes: [
            { id: 'long', label: t.AG },
            { id: 'short', label: t.GM },
          ],
          answer: `${2 * gm}; ${gm}`,
          hint: 'Type a length in each box, like 43 or 43/2.',
          nudge: NUDGE,
          ruleCard: 'gts-centroid',
          reveal: [`${t.AG} is twice as long as ${t.GM}, so ${t.AM} is as long as three pieces like ${t.GM}.`, `$${t.GM} = ${am} \\div 3 = ${gm}$`, `$${t.AG} = 2 \\cdot ${gm} = ${2 * gm}$`],
          wrongNote: `Your two pieces have to add up to ${t.AM}, and one of them is twice as long as the other.`,
        },
        [
          halves(`${half}; ${half}`, equal),
          reversed(`${gm}; ${2 * gm}`, `You put the short piece at the vertex ${apex} and the long piece at the side.`),
          halves(`${half}; *`, `For ${t.AG} you took half of the median.`),
          halves(`*; ${half}`, `For ${t.GM} you took half of the median.`),
          reversed(`${gm}; *`, `For ${t.AG} you gave the length of the short piece, but that piece ends at the side.`),
          reversed(`*; ${2 * gm}`, `For ${t.GM} you gave the length of the long piece, but that piece ends at the vertex ${apex}.`),
        ],
      ),
    ],
    params: { variant: 'whole', am, foot },
  }
}

/** One piece is given: the other one, then the whole. */
export function pieceDraft(m: Median, given: 'long' | 'short', length: number): PartsDraft {
  const t = telling(m)
  const gm = given === 'long' ? length / 2 : length
  const long = given === 'long'
  const [mine, other] = long ? [t.AG, t.GM] : [t.GM, t.AG]
  const { apex } = m.names
  return {
    title: 'The pieces of a median',
    prompt: `${t.opening} You know that $${mine} = ${length}$.`,
    ...figureOf(m, gm, long ? { AG: `${length}` } : { GM: `${length}` }),
    parts: [
      makePart(
        {
          id: 'a',
          label: `Length of ${other}`,
          ask: `Find $${other}$.`,
          kind: 'exact',
          answer: `${long ? gm : 2 * gm}`,
          hint: LENGTH,
          nudge: NUDGE,
          ruleCard: 'gts-centroid',
          reveal: [`The piece at the vertex, ${t.AG}, is twice as long as ${t.GM}.`, long ? `$${t.GM} = ${length} \\div 2 = ${gm}$` : `$${t.AG} = 2 \\cdot ${length} = ${2 * gm}$`],
          wrongNote: `One piece is twice as long as the other. Decide which one ${t.AG} is, and compare ${t.AG} with ${t.GM}, not with the whole median.`,
        },
        [
          halves(`${length}`, `You made ${t.AG} and ${t.GM} the same length, as if ${m.center} were the middle of the median.`, true),
          long
            ? reversed(`${2 * length}`, `You made the piece at the side twice as long as the piece at the vertex ${apex}.`)
            : reversed(frac(length, 2), `You made the piece at the vertex ${apex} half as long as the piece at the side.`),
          long && { id: 'gts_centroid_piece', answer: frac(length, 3), witness: `You took a third of ${t.AG}. ${t.AG} is only a piece of the median.` },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: `Length of ${t.AM}`,
          ask: `Find $${t.AM}$, the whole median.`,
          kind: 'exact',
          answer: `${3 * gm}`,
          hint: LENGTH,
          nudge: 'How do the two pieces make up the whole median?',
          ruleCard: 'gts-centroid',
          reveal: [`$${t.AM} = ${t.AG} + ${t.GM} = ${2 * gm} + ${gm} = ${3 * gm}$`],
          wrongNote: `${t.AM} is made of ${t.AG} and ${t.GM}. Use both lengths.`,
        },
        [
          { id: 'geo_part_equals_whole', answer: `${length}`, given: true, witness: `That is ${mine} alone, one piece of the median.` },
          { id: 'geo_part_equals_whole', answer: `${long ? gm : 2 * gm}`, witness: `That is ${other} alone, one piece of the median.` },
          // From the short piece, twice its length is the long piece she has just found.
          long && halves(`${2 * length}`, `That is two times ${mine}. It would be the whole median only if ${m.center} were its middle.`),
          reversed(long ? `${3 * length}` : frac(3 * length, 2), long ? `That is three times ${t.AG}. It fits a median whose piece at the vertex is the short one.` : `That is one and a half times ${t.GM}. It fits a median whose piece at the side is the long one.`),
        ],
      ),
    ],
    params: { variant: given, length },
  }
}

export function algebraDraft(m: Median, ag: Lin, gm: Lin): PartsDraft {
  const t = telling(m)
  const x = meet(ag, times(2, gm))
  if (!x || x[1] !== 1) throw new Error('gts.centroid: x is not whole')
  const [long, short] = [at(ag, x[0]), at(gm, x[0])]
  const from = (p: Lin, q: Lin): string | null => {
    const v = meet(p, q)
    return v && frac(...v)
  }
  const [equal, turned, first] = [from(ag, gm), from(times(2, ag), gm), from(ag, lin(2 * gm.a, gm.b))]
  return {
    title: 'The pieces of a median',
    prompt: `${t.opening} You know that $${t.AG} = ${linTex(ag)}$ and $${t.GM} = ${linTex(gm)}$.`,
    ...figureOf(m, short, { AG: pretty(linText(ag)), GM: pretty(linText(gm)) }),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Value of x',
          ask: 'Find $x$.',
          kind: 'exact',
          answer: `${x[0]}`,
          hint: 'Type the number, like 43 or x = 43.',
          nudge: NUDGE,
          ruleCard: 'gts-centroid',
          reveal: [`The piece at the vertex is twice as long as the other one, so $${t.AG} = 2 \\cdot ${t.GM}$.`, `$${linTex(ag)} = 2(${linTex(gm)})$`, ...solveSteps(ag, times(2, gm))],
          wrongNote: `Put your x back into both expressions. ${t.AG} has to come out twice as long as ${t.GM}.`,
        },
        [
          equal !== null && halves(equal, `You set ${t.AG} equal to ${t.GM}, as if ${m.center} were the middle of the median.`),
          turned !== null && reversed(turned, `You made ${t.GM} twice as long as ${t.AG}. The long piece is the one at the vertex.`),
          first !== null && { id: 'partial_distribute', answer: first, witness: `You doubled only the first term of the expression for ${t.GM}. The 2 multiplies all of it.` },
          ...signSlips(ag, times(2, gm)),
        ],
      ),
      makePart(
        {
          id: 'b',
          label: `Length of ${t.AM}`,
          ask: `Find $${t.AM}$, the whole median.`,
          kind: 'exact',
          answer: `${long + short}`,
          hint: LENGTH,
          nudge: 'Put your x into both expressions. How do the two pieces make up the whole median?',
          ruleCard: 'gts-centroid',
          reveal: [`$${t.AG} = ${putIn(ag, x[0])} = ${long}$ and $${t.GM} = ${putIn(gm, x[0])} = ${short}$`, `$${t.AM} = ${long} + ${short} = ${long + short}$`],
          wrongNote: `${t.AM} is made of ${t.AG} and ${t.GM}. Work out both with your x, then put them together.`,
        },
        [
          { id: 'geo_part_equals_whole', answer: `${long}`, witness: `That is ${t.AG} alone, one piece of the median.` },
          { id: 'geo_part_equals_whole', answer: `${short}`, witness: `That is ${t.GM} alone, one piece of the median.` },
          { id: 'geo_answered_x', answer: `${x[0]}`, witness: 'That is x itself. Put it back into the expressions to get lengths.' },
        ],
      ),
    ],
    params: { variant: 'algebra', ag: linText(ag), gm: linText(gm) },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { whole: 25, long: 25, short: 25, algebra: 25 })
  const names = pickNames(rng, 'GM')
  const taken = [names.apex, names.left, names.right]
  const foot = freeLetter(rng, taken, 'M')
  const center = freeLetter(rng, [...taken, foot], rng.chance(0.75) ? 'G' : undefined)
  const m: Median = { names: { ...names, foot }, center, opening: rng.int(0, 2), look: rng.int(0, 15), lean: 90 + rng.sign() * rng.int(12, 34) }
  const gm = rng.int(5, 40)
  if (plan === 'whole') return wholeDraft(m, 3 * gm)
  if (plan !== 'algebra') return pieceDraft(m, plan, plan === 'long' ? 2 * gm : gm)
  const x = pickX(seed)
  const [long, short] = [fit(rng, x, 2 * gm), fit(rng, x, gm)]
  if (!long || !short || long.a === 2 * short.a) return null
  // Setting the pieces equal has to give an x she would believe.
  const equal = meet(long, short)
  return equal && equal[0] > 0 ? algebraDraft(m, long, short) : null
}

export const CENTROID: PartsTemplate = {
  id: 'gts.centroid',
  title: 'The centroid',
  description: 'Find the two pieces that the centroid cuts a median into, or the whole median from one piece.',
  draw,
}
