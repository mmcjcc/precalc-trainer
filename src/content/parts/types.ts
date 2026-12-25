/**
 * The parts kit: the one shape every lesson built from December 2026 on uses for a problem answered in parts.
 *
 * A lesson only describes its problems (what is given, what each part asks, the right answer, and what each named slip
 * gives on these numbers). Everything else is shared: reading and grading her answer (parts/grade.ts), the screen
 * (pages/flows/PartsFlow.tsx), hints, the worked example, the tutor's context, registration (parts/define.ts) and the
 * standard tests every template must pass (parts/testing.ts).
 *
 * Text fields marked "math" may hold KaTeX between dollar signs. All other text is plain.
 */
import type { Drawing } from '@/engine/plot'
import type { ChartSpec, PlotSpec, TableSpec } from '@/shared/plot'
import type { CalcPanels, ErrorPatternId, GeoFigureSpec, ModuleId, SigFigTask } from '@/shared/types'
import type { Rng } from '../rng'
import type { RuleCard, RuleCardId } from '../types'

export type PartsFigure =
  | { kind: 'plot'; spec: PlotSpec }
  | { kind: 'chart'; spec: ChartSpec }
  | { kind: 'table'; spec: TableSpec }
  | { kind: 'geo'; spec: GeoFigureSpec }
  /** Anything the kinds above cannot draw (an electrochemical cell): the lesson lays out the shapes and labels itself. */
  | { kind: 'drawing'; spec: DrawingSpec }

/**
 * A picture laid out by the lesson, in the units of its own width: 340 for a full figure, 160 for one in a choice button.
 * `engine/plot` has the shapes, the type sizes and `drawingIssues`, which the gate runs on it as on every other figure.
 */
export interface DrawingSpec {
  drawing: Drawing
  ariaLabel: string
}

/**
 * One slip a student really makes on this part, with exactly what it gives on THIS problem. It never equals the right
 * answer, and the kit refuses a problem where two slips give the same thing or a slip gives a later part's answer.
 */
export interface PartTrap {
  id: ErrorPatternId
  /**
   * What the slip gives, written the way the part's answer is written (a choice's id on a choice part). On `boxes` a
   * box written "*" matches anything, for a slip that shows in some of the boxes only.
   */
  answer: string
  /** decimal and reading parts: the slip before rounding, so a differently rounded entry still matches. */
  value?: number
  /** Rounded point parts: every coordinate of the slip before rounding (`answer` alone is enough for entries to the asked place). */
  values?: number[]
  /**
   * The slip IS copying a number the problem prints (the undiluted molarity, the height of the peak). Without this, a slip
   * that lands on a printed number is taken for an accident and the problem is drawn again.
   */
  given?: true
  /** One or two sentences about her answer: what she did. It never states the right answer. */
  witness: string
}

/** Answers that are words, offered as buttons beside the box on every seed of a template that can have one. */
export type AnswerWord = '∞' | '-∞' | 'does not exist' | 'undefined' | 'no solution' | 'no real solution' | 'infinitely many'

export interface PartChoice {
  id: string
  /** math */
  text: string
  /** A graph or table to choose between. */
  figure?: PartsFigure
}

/** One box of a `boxes` part. Every box takes an exact number with its sign. */
export interface PartBox {
  /** Unique in the part: 'x', 'r1c2', 'A'. */
  id: string
  /** Read out by a screen reader, and shown beside the box unless the layout is a matrix: "x", "row 1, column 2". */
  label: string
  /** Printed before and after the box when the boxes sit inside an equation: "", "x² +". math */
  before?: string
  after?: string
}

/** An exact number as it is typed: "-7/3", "2√5", "(3√11)/2", "10π", "4π - 8". */
export type ExactText = string

interface PartBase {
  /** 'a', 'b', 'c' ... in order. Her entries are stored under it. */
  id: string
  /** Heading and box label, plain and short: "Magnitude". */
  label: string
  /** The part's question in one sentence (math). Left out when the prompt already asks it. */
  ask?: string
  /** Under the box: what form the answer takes. Example numbers come from the kit's reserved set. */
  hint: string
  /** Hint 1: the idea, in words, without this problem's numbers or answer. */
  nudge: string
  /** Hint 2: the rule card to open. */
  ruleCard: RuleCardId
  /** Hint 3 and the worked answer (math): one or two short lines that show the computation with this problem's numbers. */
  reveal: string[]
  /** Said after a wrong answer that matches no slip: where to look, never the answer. */
  wrongNote: string
  traps: PartTrap[]
  /**
   * Why the answer may stand in the prompt or in a figure: "the median is one of the listed values". Without it, a problem
   * that prints an answer is drawn again. Hints, notes and rule cards may never show it, with or without this.
   */
  printed?: string
  /** Printed after the box: "cm", "mol/L", "°". She does not have to type it. */
  unit?: string
  /** A picture that belongs to this part and opens with it. It may show answers of EARLIER parts only. */
  figure?: PartsFigure
  /** Takes the place of the problem's first figure once this part is right (the vector just found is drawn in). */
  figureAfter?: PartsFigure
}

/** A part and how its answer is read. `answer` is always written the way she would type it. */
export type Part = PartBase &
  (
    /**
     * One exact number. `sum` also reads unlike terms (4π - 8). `words` puts word answers beside the box. `ratio` reads
     * "2:3" as 2/3. `angle` names the unit asked for (° is welcome only for degrees; the same angle in the other unit is a
     * note); with `oneTurn` a coterminal angle is a note, not a wrong answer.
     */
    | { kind: 'exact'; answer: ExactText | AnswerWord; sum?: boolean; words?: AnswerWord[]; ratio?: boolean; angle?: 'deg' | 'rad'; oneTurn?: boolean }
    /**
     * A rounded number: `value` is the full-precision answer, asked to `places` decimals (0 = whole) or to `figs`
     * significant figures (exactly one of the two; the part's words say which). `alt` lists other honest values (another
     * accepted constant or method). `slack` 1 also takes one unit of the last place either way, for a part that carries a
     * rounded number from an earlier part. `early` lists what rounding too soon gives: a note, not a wrong answer.
     * `exact` says that `value` ends at the place asked (a sum or a difference of table values): nothing is rounded, so a
     * last digit that is off is a wrong answer with a word about the arithmetic, not a note about rounding.
     */
    | {
        kind: 'decimal'
        answer: string
        value: number
        places?: number
        figs?: number
        alt?: number[]
        slack?: 0 | 1
        early?: number[]
        exact?: boolean
        angle?: 'deg' | 'rad'
        /** With `angle`: the same direction a whole number of turns away is a note, not a wrong answer. */
        oneTurn?: boolean
        money?: boolean
        words?: AnswerWord[]
      }
    /** A number read off a graph, right within `tol`. How many digits she gives is not judged. */
    | { kind: 'reading'; answer: string; value: number; tol: number }
    /**
     * A measured quantity with significant figures, worked by the sig-fig engine from the printed numbers. `signed` shows
     * a ± button (a phone's number pad has no minus): set it whenever the template can have a negative answer.
     * Without it, the right size typed with a minus sign gets a note about the sign. `moreTraps` are slips that are named
     * too, but that no draw may look at (see `measuredPart`).
     */
    | { kind: 'measured'; answer: string; task: SigFigTask; signed?: boolean; moreTraps?: PartTrap[] }
    /**
     * An ordered pair or triple. 'vector' also reads ⟨a, b⟩ and ai + bj; 'polar' is (r, θ) and any name of the same point
     * is right. With `places` each coordinate is a rounded number and `values` holds the full-precision ones.
     */
    | { kind: 'point'; answer: ExactText[]; as: 'point' | 'vector' | 'polar'; angle?: 'deg' | 'rad'; places?: number; values?: number[] }
    /**
     * A formula in the listed variables, right when it is equal wherever both are defined. `form` is what the part asks
     * for besides equality; an equal answer in another form gets a note and is not an attempt. A name on the left
     * ("a_n =", "f'(x) =", "r =") is dropped. `integers` compares at 1, 2, 3 ... (a formula in n). θ is written `θ`.
     */
    | {
        kind: 'expression'
        answer: string
        vars: string[]
        form?: 'any' | 'expanded' | 'factored' | 'simplified'
        sample?: Record<string, [number, number]>
        integers?: boolean
        /**
         * Where the formula must have a value, { x: 0 }: an equal one that is still 0/0 there (the prompt's own quotient
         * retyped) is a note, not a right answer.
         */
        at?: Record<string, number>
      }
    /** An equation in the listed variables, right when it has the same solutions (either side, any multiple). */
    | { kind: 'equation'; answer: string; vars: string[]; form?: 'any' | 'standard'; sample?: Record<string, [number, number]> }
    /**
     * A set of real numbers: interval notation, an inequality or set-builder, in any one letter. Endpoints must be whole
     * numbers, fractions or decimals: the set reader knows no radicals and no π, so such a set takes another kind of part.
     * A trap may have π in it ("[0, 2π]", the interval of the angle).
     */
    | { kind: 'interval'; answer: string }
    /**
     * Several exact values, or points written "(a, b)", in any order unless `ordered`. `what` names them in the notes
     * ("solutions", "terms"). An empty list is "no solution". "a ± b" is read as two values. With `angle` and `oneTurn`, a
     * list whose angles are all right up to whole turns is a note, not a wrong answer.
     */
    | { kind: 'values'; answer: ExactText[]; what: string; ordered?: boolean; angle?: 'deg' | 'rad'; oneTurn?: boolean; words?: AnswerWord[] }
    /** One complex number, or several in any order: "2√3 + 2i". */
    | { kind: 'complex'; answer: string[] }
    /** One choice. The traps of the wrong choices use the choice's id. `accept` lists other ids that are right too. */
    | { kind: 'choice'; answer: string; choices: PartChoice[]; accept?: string[]; layout?: 'stack' | 'row' | 'grid' }
    /** Every choice that applies. A trap's answer is ids joined with commas in the order shown. */
    | { kind: 'multi'; answer: string[]; choices: PartChoice[] }
    /**
     * Several exact numbers entered together: x, y and z; the entries of a matrix; the coefficients of an equation.
     * `answer` and every trap list the boxes in order, joined with "; ". `matrix` gives the shape [rows, columns].
     * `multiples` says what a common multiple of the answer is: 'wrong' (default), 'right' (a ratio), or 'lowest' (a
     * reaction's coefficients: the existing slip rx_not_lowest).
     */
    | {
        kind: 'boxes'
        answer: string
        boxes: PartBox[]
        layout: 'row' | 'matrix' | 'inline'
        matrix?: [number, number]
        multiples?: 'wrong' | 'right' | 'lowest'
      }
    /**
     * A chemical formula, or with `ion` one that must carry its charge ("Ca(OH)2", "SO4^2-"), read by the nomenclature
     * engine. `accept` lists other right spellings.
     */
    | { kind: 'formula'; answer: string; ion?: boolean; accept?: string[] }
    /**
     * A product of powers over a product of powers, built by saying for each species whether it goes on top, on the bottom
     * or is left out, and its exponent (an equilibrium expression; with `topOnly` a rate law, whose k
     * the kit writes itself). Written "N2=b1;H2=b3;NH3=t2;C=o".
     */
    | { kind: 'fraction'; answer: string; species: { id: string; text: string }[]; symbol: string; topOnly?: boolean }
    /** Put the cards in order. `answer` is the ids in order; a trap joins ids with commas. */
    | { kind: 'order'; answer: string[]; items: PartChoice[] }
    /** Anything the kinds above cannot read: a checker the lesson registers by name (parts/checkers.ts), given `data`. */
    | { kind: 'custom'; checker: string; data: unknown; answer: string; input: 'text' | 'math' }
  )

export type PartKind = Part['kind']

/** The `AnswerSpec` arm. Built by the kit from a PartsDraft; a lesson never writes this itself. */
export interface PartsAnswer {
  type: 'parts'
  /** The problem in one to four sentences (math). */
  prompt: string
  /** Given equations, expressions or reactions, each drawn on its own line under the prompt (math). */
  display?: string[]
  /** Constants and facts she may use, printed in small type: "Use R = 0.08206 L·atm/(mol·K)". math */
  givens?: string[]
  figures?: PartsFigure[]
  parts: Part[]
  /** Every card a part or a slip of this problem can open. */
  ruleCards: RuleCardId[]
  expectedDisplay: string
  /** A function of x in app syntax for "Graph it", offered only once the problem's answers are out. */
  graphIt?: string
  /** The slip this seed promises (tests grade it), the part it is on, and what it gives. */
  trap?: ErrorPatternId
  trapPart?: string
  trapAnswer?: string
  /** Until this part is right, nothing says how many parts there are ("Part 1", not "Part 1 of 3"). */
  countAfter?: string
}

/** What a template hands the kit for one seed. */
export interface PartsDraft {
  /** The problem's title on screen: "Resultant of two forces". */
  title: string
  /** One plain sentence above the problem. Left out, the kit says how to answer. */
  instructions?: string
  prompt: string
  display?: string[]
  givens?: string[]
  figures?: PartsFigure[]
  parts: Part[]
  /** Related cards to list under the parts' own. */
  cards?: RuleCardId[]
  calc?: CalcPanels
  graphIt?: string
  /**
   * The id of the part after which the number of parts may be known, when the count itself is a hint: "how many triangles?"
   * with one part for each. Give it on every seed of the template, or its absence is the hint.
   */
  countAfter?: string
  /** Slips to promise, most wanted first. Left out, the kit picks one from the seed so every slip comes up. */
  promise?: ErrorPatternId[]
  /** The variant and the numbers, for tests and debugging. */
  params?: Record<string, number | string | boolean>
}

export interface PartsTemplate {
  /** "<prefix>.<name>", unique in the app. */
  id: string
  title: string
  /** One sentence for the module page. */
  description: string
  /** Bump when the same seed draws a different problem. Default 1. */
  version?: number
  /** One problem from this seed's random stream, or null when these numbers are no good (the kit draws again). */
  draw: (rng: Rng, seed: number) => PartsDraft | null
}

/** A named mistake a lesson adds: its catalog entry and where its monster lives. */
export interface LessonMistake {
  title: string
  /** One or two sentences in a coach's voice: the rule, not a scolding. Letters, not this problem's numbers. */
  lesson: string
  /** wrong ✗ → right, in letters or reserved numbers. */
  example: string
  /** An existing species id (components/monsters/species.ts). */
  species: string
  /** The rule card this slip opens. Left out, the part's own card opens. */
  card?: RuleCardId
}

export interface LessonDef {
  /** A module id listed in shared/lessons.ts. */
  id: string
  /** Absent = precalculus, as on ModuleDef. */
  subject?: 'Geometry' | 'Chemistry' | 'English'
  title: string
  blurb: string
  order: number
  templates: PartsTemplate[]
  cards: RuleCard[]
  /** New mistake ids, "<prefix>_<name>". Reused ids are not listed here. */
  mistakes: Record<string, LessonMistake>
  /** The card a REUSED mistake id opens in this lesson, when the part's own card is not the right one. */
  cardFor?: Partial<Record<ErrorPatternId, RuleCardId>>
}

/**
 * Problem types a lesson folder adds to a module that already exists (`extendModule`). They follow the module's own
 * templates; its old templates, order, progress and ids stay as they are.
 */
export interface ModuleExtension {
  /** The folder's id in shared/lessons.ts, whose entry says `extends`. */
  id: string
  /** The module that gains them. */
  module: ModuleId
  templates: PartsTemplate[]
  /** New cards. The parts may open the module's own cards too, by id. */
  cards: RuleCard[]
  mistakes: Record<string, LessonMistake>
  cardFor?: Partial<Record<ErrorPatternId, RuleCardId>>
  /** Takes the place of the module's blurb. */
  blurb?: string
}

/** Her entries for one problem, as stored: the part id, or "<part id>.<box id>". */
export type PartEntries = Record<string, string>

export type PartGrade =
  | { verdict: 'correct'; message: string; note?: string }
  /** A named slip. */
  | { verdict: 'mistake'; mistake: ErrorPatternId; witness: string; message: string }
  /** Wrong, and no slip explains it. */
  | { verdict: 'wrong'; message: string }
  /**
   * Not an attempt: unreadable, empty, or right but not in the form asked for. The message says what to change. On a part
   * with several boxes `box` is the id of the one to look at, so that the screen can mark it and go there.
   */
  | { verdict: 'invalid'; message: string; box?: string }
