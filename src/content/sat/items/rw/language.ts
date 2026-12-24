/**
 * What the three generated language skills share (Boundaries, Form, Transitions). A frame is one written passage with its
 * four choices; the frame files (rw.boundaries.frames.ts, rw.form.frames.ts, rw.trans.frames.ts) are read by the SAT items
 * and by the class lessons (content/modules/satrw). A seed picks a frame and the order of the choices, never new words
 * around them, so what a reader has passed is what she sees.
 *
 * Markup as in the bank: ______ (six) is the gap, *stars* are italics. When a visible word changes, raise `v`: the frame
 * then needs a new reading. Topics, sources of the facts and reviews: review/<skill id>.frames.json, under the key.
 */
import { bankText } from '../../bankJson'
import type { SatFrameTag } from '../../testkit'
import type { Rng } from '../../../rng'
import type { SatDraft, SatLevel, SatPool, SatTemplate, SatWrong } from '../../types'

export const CONVENTIONS_QUESTION = 'Which choice makes the text correct in standard written English?'
export const TRANSITIONS_QUESTION = 'Which transition fits the way these ideas connect?'

export interface FrameMiss {
  text: string
  slip: string
  why: string
}

/** The tag (key, v, pool) with everything the question shows. */
export interface LanguageFrame extends SatFrameTag {
  /** The question type: the last part of its template's id. */
  kind: string
  level: SatLevel
  text: string
  right: string
  wrong: readonly [FrameMiss, FrameMiss, FrameMiss]
  /** Two or three steps. The last one says why the right choice is right. */
  solution: readonly string[]
  /** The four choices without their words, for the count of what the choices alone give away (language.test.ts). */
  shape: { right: string; all: readonly string[] }
}

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

export function frameDraft(frame: LanguageFrame, question: string): SatDraft {
  return {
    format: 'mc',
    family: frame.key,
    stimulus: [{ kind: 'text', text: bankText(frame.text) }],
    question,
    right: { text: bankText(frame.right), why: bankText(frame.solution[frame.solution.length - 1]!) },
    wrong: frame.wrong.map((w): SatWrong => ({ text: bankText(w.text), slip: w.slip, why: bankText(w.why) })) as [SatWrong, SatWrong, SatWrong],
    solution: frame.solution.map(bankText),
  }
}

/**
 * One of a list that will grow: each entry gets a number from the seed and its own key, and the largest wins. A new entry
 * changes only the draws that it wins, so a saved question nearly always opens again after the list has grown; with
 * rng.pick every draw would move.
 */
export function pickByKey<T extends { key: string }>(list: readonly T[], rng: Rng): T {
  if (list.length === 0) throw new Error('pickByKey: empty list')
  const seed = Math.floor(rng.next() * 4294967296)
  const weight = (key: string) => {
    let h = seed ^ 0x811c9dc5
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193)
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    return (h ^ (h >>> 16)) >>> 0
  }
  return list.reduce((best, x) => (weight(x.key) > weight(best.key) ? x : best))
}

export function pickFrame<F extends { level: SatLevel; pool: SatPool }>(frames: readonly F[], rng: Rng, level: SatLevel, pool: SatPool): F {
  return rng.pick(frames.filter((f) => f.pool === pool && f.level === level))
}

export function languageTemplate(spec: { id: string; version: number; title: string; levels: SatLevel[]; frames: readonly LanguageFrame[] }): SatTemplate {
  const mine = spec.frames.filter((f) => f.kind === spec.id.slice(spec.id.lastIndexOf('.') + 1))
  return {
    id: spec.id,
    version: spec.version,
    title: spec.title,
    levels: spec.levels,
    formats: ['mc'],
    make: (rng, level, _format, pool) => frameDraft(pickFrame(mine, rng, level, pool), CONVENTIONS_QUESTION),
  }
}
