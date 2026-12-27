/**
 * SAT practice items: the contract between the item writers (content/sat/items) and the screens.
 * A writer describes a question; the letter of a choice is never in the data, because the registry orders the choices.
 * How to write one: items/README.md.
 */
import type { PartsFigure } from '../parts/types'
import type { Rng } from '../rng'

export type SatSection = 'math' | 'rw'
/** 1 easy, 2 medium, 3 hard. */
export type SatLevel = 1 | 2 | 3
export type SatFormat = 'mc' | 'typed'
/** Practice uses up nothing a full test needs: an item (or a sentence behind a generated one) is in one pool only. */
export type SatPool = 'test' | 'practice'

export type SatMathSkillId =
  | 'alg.linear-eq-1v'
  | 'alg.linear-functions'
  | 'alg.linear-eq-2v'
  | 'alg.systems-linear'
  | 'alg.linear-inequalities'
  | 'adv.equivalent-expressions'
  | 'adv.nonlinear-equations'
  | 'adv.nonlinear-functions'
  | 'psda.ratios-rates'
  | 'psda.percentages'
  | 'psda.one-var-data'
  | 'psda.two-var-data'
  | 'psda.probability'
  | 'psda.inference'
  | 'psda.claims'
  | 'geo.area-volume'
  | 'geo.lines-angles-triangles'
  | 'geo.right-triangles-trig'
  | 'geo.circles'

export type SatRwSkillId =
  | 'rw.wic'
  | 'rw.tsp'
  | 'rw.ctc'
  | 'rw.cid'
  | 'rw.coe-text'
  | 'rw.coe-data'
  | 'rw.inf'
  | 'rw.boundaries'
  | 'rw.form'
  | 'rw.rs'
  | 'rw.trans'

export type SatSkillId = SatMathSkillId | SatRwSkillId

/**
 * Plain text with a little markup: $tex$, {u}underlined{/u}, {i}italic{/i}, {blank} for the gap she fills, and {$} for a
 * dollar sign ("{$}12.50"). Read by rich.ts.
 */
export type Rich = string

export type SatStimulus =
  /** A passage; two of them, labelled "Text 1" and "Text 2", for a pair. `lead` is the line that sets the scene. */
  | { kind: 'text'; text: Rich; label?: string; lead?: Rich }
  /** A student's notes. */
  | { kind: 'notes'; intro: Rich; bullets: Rich[] }
  /** Given equations, one centred line each. TeX without dollar signs. */
  | { kind: 'equation'; tex: string[] }
  /**
   * A graph, chart, table or geometry figure, in the app's shared figure data. `toScale: false` prints "Figure not drawn
   * to scale" under it.
   */
  | { kind: 'figure'; figure: PartsFigure; toScale?: boolean }

export interface SatWrong {
  text: Rich
  /** Catalog id of the named mistake that leads to this choice. */
  slip: string
  /** One or two short sentences about THIS choice, 220 characters at most. Never a letter ("choice B"). */
  why: Rich
}

export interface SatTrap {
  /** What the slip gives, typed exactly: "-3", "7/2", "0.125". */
  value: string
  slip: string
  why: Rich
}

interface DraftBase {
  /** 0 to 2, in reading order. */
  stimulus: SatStimulus[]
  question: Rich
  /** 2 to 5 short steps; the last one states the answer. */
  solution: Rich[]
  /** The passage or sentence it is built on. Never twice in one run, nor in two tests in a row. */
  family?: string
}

export type SatMcDraft = DraftBase & {
  format: 'mc'
  right: { text: Rich; why: Rich }
  wrong: [SatWrong, SatWrong, SatWrong]
  /** Number choices go smallest first; words and equations are shuffled (the default). */
  order?: 'shuffle' | 'ascending'
  /**
   * The question asks for a FORM ("Which form shows the zeros as constants?"), so choices of equal value are meant. Without
   * it, two choices that are equal, such as 0.5 and 1/2 or 2x + 6 and 2(x + 3), are refused.
   */
  forms?: true
}

export type SatTypedDraft = DraftBase & {
  format: 'typed'
  /** Every right answer, exact: "7/2", "-3", "0.125". Equal forms (14/4, 3.5) are accepted without listing them. */
  accept: string[]
  /** 1 to 4 wrong values a named slip gives. */
  traps: SatTrap[]
}

export type SatDraft = SatMcDraft | SatTypedDraft

export interface SatTemplate {
  /** 'st.pc-change' in math, 'rw.<skill>.<name>' in reading; unique in the app. No '/' in it. */
  id: string
  /** Bump when the same seed would give another item. */
  version: number
  title: string
  /** Every pair of a level and a format must work. */
  levels: SatLevel[]
  formats: SatFormat[]
  /** Never used in a test. */
  practiceOnly?: true
  /** Same arguments, same item. A language template draws its sentence from `pool`; a math template ignores it. */
  make: (rng: Rng, level: SatLevel, format: SatFormat, pool: SatPool) => SatDraft
}

export type SatBankItem = { id: string; version: number; level: SatLevel; pool: SatPool } & SatDraft

export interface SatItemsDef {
  skill: SatSkillId
  templates?: SatTemplate[]
  bank?: SatBankItem[]
}

// ---------------------------------------------------------------------------------------------------------------
// What the screens receive
// ---------------------------------------------------------------------------------------------------------------

export type SatChoiceId = 'A' | 'B' | 'C' | 'D'

export interface SatChoice {
  id: SatChoiceId
  text: Rich
  right: boolean
  /** Absent on the right choice. */
  slip?: string
  why: Rich
}

interface ItemBase extends DraftBase {
  /** The only thing a run saves (build.ts): a template's seed or a bank item's id, with the version. */
  ref: string
  /** A hash of the question, the ordered choices and the right answer: another one means the item was changed. */
  sig: string
  section: SatSection
  skill: SatSkillId
  level: SatLevel
  pool: SatPool
  /** The template's or the bank item's id. */
  sourceId: string
}

export type SatMcItem = ItemBase & { format: 'mc'; choices: SatChoice[]; forms?: true }
export type SatTypedItem = ItemBase & { format: 'typed'; accept: string[]; traps: SatTrap[] }
export type SatItem = SatMcItem | SatTypedItem

// ---------------------------------------------------------------------------------------------------------------
// Named mistakes
// ---------------------------------------------------------------------------------------------------------------

/** The monsters a new mistake can belong to (components/monsters/species.ts; a test keeps the two lists equal). */
export type SatSpeciesId =
  | 'sign' // The Sign Flipper
  | 'bracket' // Bracket Gremlin
  | 'shortcut' // The Corner Cutter: something left out
  | 'balance' // The Scale Tipper
  | 'radical' // The Radical
  | 'upside' // The Upside-Downer
  | 'power' // The Power Grabber
  | 'log' // Log Splitter
  | 'base' // The Base Bandit
  | 'interest' // The Interest Eater: percents and growth
  | 'tangle' // The Tangler: the wrong operation
  | 'fence' // The Fence Jumper: limits and inequalities
  | 'squint' // The Squinter: misread the question or the graph
  | 'shifty' // Shifty: directions
  | 'patch' // The Patchwork
  | 'slope' // The Slope Slider
  | 'phantom' // The Answer Ghost
  | 'crunch' // The Coefficient Cruncher: arithmetic and unfinished steps
  | 'hole' // The Hole Digger
  | 'imag' // The Imaginary Friend
  | 'mismeasure' // The Mismeasurer: units, counts and measures
  | 'angle' // The Angle Swapper
  | 'ifthen' // The If-Then Twister: conclusions
  | 'reason' // The Reason Thief
  | 'quad' // The Shape Faker: parts of a figure
  | 'spin' // The Spinner: trigonometry and circles
  | 'clause' // The Clause Splicer: every reading and language slip

export interface SatSlip {
  /** 'st_...' in math, 'rw_...' in reading. */
  id: string
  species: SatSpeciesId
  title: string
  /** One or two sentences in a coach's voice: the rule, not a scolding, and not this question's numbers. */
  lesson: string
  /** wrong ✗ → right */
  example: string
}

export interface SatSlipsDef {
  /**
   * The release these mistakes first ship in. A monster's look depends on the ones listed before it, so mistakes added
   * after a release take the next number and the monsters she has already caught keep their looks.
   */
  wave: number
  slips: SatSlip[]
}
