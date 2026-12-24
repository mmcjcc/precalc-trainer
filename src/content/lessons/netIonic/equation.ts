/** ni.equation: two solutions are mixed. What falls out, which ions only watch, and what is the net ionic equation? */
import { ionLatex } from '@/engine'
import type { NmIon } from '@/engine/nomenclature/types'
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { called, GONE_AGAIN, ion, MIXES, mixOf, pair, ruleText, saltNamed, turned, type Mix, type Salt } from './solubility'
import { ACIDS, acidText, BASES, H, type Acid } from './acids'

const PROMPTS: readonly ((a: string, b: string) => string)[] = [
  (a, b) => `A solution of ${a}, is poured into a solution of ${b}.`,
  (a, b) => `Two solutions are mixed in a beaker: one of ${a}, and one of ${b}.`,
  (a, b) => `A test tube holds a solution of ${a}. You add a solution of ${b}, drop by drop.`,
]

/** Choices are formulas and ion pairs, so an id is a formula, or two ions with a bar between them. */
export const pairId = (a: NmIon, b: NmIon): string => `${a.text}|${b.text}`
const pairChoice = (a: NmIon, b: NmIon): PartChoice => ({ id: pairId(a, b), text: pair(a, b) })

// ---------------------------------------------------------------------------
// The equations
// ---------------------------------------------------------------------------

/** One species of an ionic equation, drawn on its own so that a long equation can break between two of them. */
const species = (n: number, i: NmIon, struck = false): string => {
  const tex = `${n === 1 ? '' : `${n}\\,`}${ionLatex(i)}`
  return struck ? `$\\cancel{${tex}}$` : `$${tex}$`
}

/** The smallest numbers of formula units of the two salts that use both reacting ions up. */
function units(m: { one: Salt; two: Salt }, solid: Salt): { one: number; two: number; solid: number } {
  const [c, a] = solid.cation === m.one.cation ? [m.one.cations, m.two.anions] : [m.two.cations, m.one.anions]
  // `first` brings the cation of the solid, `second` its anion.
  for (let n = 1; ; n++) {
    const first = (n * solid.cations) / c
    const second = (n * solid.anions) / a
    if (Number.isInteger(first) && Number.isInteger(second)) return solid.cation === m.one.cation ? { one: first, two: second, solid: n } : { one: second, two: first, solid: n }
  }
}

/** The worked lines of the net ionic equation: everything written as ions, the spectators struck out, then what is left. */
function ionicLines(m: Mix & { solid: Salt }): string[] {
  const n = units(m, m.solid)
  const { solid } = m
  const reacts = (i: NmIon) => i === solid.cation || i === solid.anion
  const count = (s: Salt, k: number): [number, NmIon][] => [[k * s.cations, s.cation], [k * s.anions, s.anion]]
  const left = [...count(m.one, n.one), ...count(m.two, n.two)]
  const watching = left.filter(([, i]) => !reacts(i))
  const lowest = `${solid.cations === 1 ? '' : solid.cations}${ion(solid.cation)}(aq) + ${solid.anions === 1 ? '' : solid.anions}${ion(solid.anion)}(aq) → ${solid.text}(s)`
  return [
    `All ions: ${left.map(([k, i]) => species(k, i, !reacts(i))).join(' + ')} → ${n.solid === 1 ? '' : n.solid}${solid.text}(s) + ${watching.map(([k, i]) => species(k, i, true)).join(' + ')}`,
    `${watching.map(([, i]) => ion(i)).join(' and ')} are the same on both sides and are struck out.${n.solid === 1 ? '' : ` Every number that is left divides by ${n.solid}.`} What stays is ${lowest}.`,
  ]
}

function countsPart(cation: string, anion: string, product: string, counts: readonly [number, number], charges: readonly [number, number], reveal: string[]): Part {
  const [c, a] = counts
  const [p, n] = charges
  return makePart(
    {
      id: 'c',
      label: 'Net ionic equation',
      ask: 'Balance the net ionic equation with the lowest whole numbers.',
      kind: 'boxes',
      layout: 'inline',
      multiples: 'lowest',
      boxes: [
        { id: 'cation', label: `number of ${cation}`, after: `${cation}(aq) +` },
        { id: 'anion', label: `number of ${anion}`, after: `${anion}(aq) →` },
        { id: 'product', label: `number of ${product.replace(/\(\w\)$/, '')}`, after: product },
      ],
      answer: `${c}; ${a}; 1`,
      hint: 'Type a whole number in each box, also when it is 1.',
      nudge: 'The product has no charge. How many of each ion does it take for plus and minus to cancel?',
      ruleCard: 'ni-charge',
      reveal,
      wrongNote: 'Check two things: the atoms on both sides, and whether the charges on the left add up to zero.',
    },
    [
      { id: 'nm_charges_unbalanced', answer: '1; 1; 1', witness: `You took one ion of each. Their charges, ${p}+ and ${n}−, do not cancel that way.` },
      p !== n && { id: 'nm_crisscross_reversed', answer: `${a}; ${c}; 1`, witness: 'You gave each ion its own charge as its number, or swapped the two numbers. The charges do not cancel that way.' },
      p === n && p > 1 && { id: 'nm_not_lowest_ratio', answer: `${n}; ${p}; 1`, witness: 'You gave each ion the charge of the other one as its number, and did not reduce. The atoms do not match the product.' },
    ],
  )
}

// ---------------------------------------------------------------------------
// Two salts
// ---------------------------------------------------------------------------

/** The rule of a salt, to go on after a colon. */
const midSentence = (s: Salt): string => ruleText(s.rule).replace(/^[A-Z]/, (c) => c.toLowerCase())

function whatForms(m: Mix, second: boolean): Part {
  const products = second ? [m.products[1], m.products[0]] : [...m.products]
  const why = (s: Salt): string => `${s.text} ${s.soluble ? 'dissolves' : 'stays solid'}: ${midSentence(s)}`
  return makePart(
    {
      id: 'a',
      label: 'What falls out?',
      ask: 'Does a solid form? If so, which one?',
      kind: 'choice',
      layout: 'stack',
      choices: [...products.map((s) => ({ id: s.formula, text: s.text })), { id: 'none', text: 'No precipitate' }],
      answer: m.solid?.formula ?? 'none',
      nudge: 'All four ions are in the same water now. Which two new pairs can they make? Take each new pair to the solubility rules.',
      ruleCard: 'ni-rules',
      reveal: [`The two new pairs are ${products[0]!.text} and ${products[1]!.text}.`, ...products.map((s) => why(s))],
      wrongNote: 'Swap partners: the cation of each compound goes with the anion of the other. Then look both new pairs up.',
    },
    [
      ...m.products.filter((s) => s !== m.solid).map((s) => ({
        id: 'ni_wrong_solid' as const,
        answer: s.formula,
        witness: `You let ${s.text} fall out. Take ${ion(s.cation)} and ${ion(s.anion)} to the solubility rules.`,
      })),
      m.solid && { id: 'ni_everything_dissolves', answer: 'none', witness: 'You let all four ions stay apart in the water. Look up both new pairs.' },
    ],
  )
}

export function equationDraft(m: Mix, wording = 0, flip = false, order: (list: PartChoice[]) => PartChoice[] = (l) => l): PartsDraft {
  const { one, two, solid } = m
  const draft = { title: 'Mixing two solutions', prompt: PROMPTS[wording]!(called(one), called(two)), countAfter: 'a' }
  const starting = (s: Salt) => ({ id: 'ni_starting_pair' as const, answer: pairId(s.cation, s.anion), witness: `${ion(s.cation)} and ${ion(s.anion)} came in the same solution. In the water they no longer belong together.` })
  if (!solid) {
    const start = flip ? one : two
    const none: Part = makePart(
      {
        id: 'b',
        label: 'Which ions react?',
        ask: 'Which ions react with each other in the mixture?',
        kind: 'choice',
        layout: 'stack',
        choices: [...order([...m.products, start].map((s) => pairChoice(s.cation, s.anion))), { id: 'none', text: 'None of them' }],
        answer: 'none',
        nudge: 'Compare the ions that were in the water before the mixing with the ones that are there now.',
        ruleCard: 'ni-three',
        reveal: [`${[one, two].flatMap((s) => [ion(s.cation), ion(s.anion)]).join(', ')}: all four are still in the water, as they were before. There is no net ionic equation to write.`],
        wrongNote: 'If two ions react, something new has to come of it. Compare this with your answer before.',
      },
      [
        ...m.products.map((s) => ({ id: 'ni_wrong_solid' as const, answer: pairId(s.cation, s.anion), witness: `You let ${ion(s.cation)} and ${ion(s.anion)} react, but ${s.text} dissolves.` })),
        starting(start),
      ],
    )
    return { ...draft, parts: [whatForms(m, flip), none], params: { variant: 'nothing forms', one: one.formula, two: two.formula } }
  }
  const other = m.products.find((s) => s !== solid)!
  const parts = [
    whatForms(m, flip),
    spectatorsPart(m, solid, other, order, starting),
    countsPart(ion(solid.cation), ion(solid.anion), `${solid.text}(s)`, [solid.cations, solid.anions], [solid.cation.charge, -solid.anion.charge], ionicLines({ ...m, solid })),
  ]
  return { ...draft, parts, params: { variant: 'precipitate', one: one.formula, two: two.formula, solid: solid.formula } }
}

function spectatorsPart(m: Mix, solid: Salt, other: Salt, order: (list: PartChoice[]) => PartChoice[], starting: (s: Salt) => { id: 'ni_starting_pair'; answer: string; witness: string }): Part {
  return makePart(
    {
      id: 'b',
      label: 'Spectator ions',
      ask: 'Which two ions are only spectators?',
      kind: 'choice',
      layout: 'stack',
      choices: order([solid, other, m.one, m.two].map((s) => pairChoice(s.cation, s.anion))),
      answer: pairId(other.cation, other.anion),
      nudge: 'Four kinds of ions were in the water before. Which of them are still there afterwards, unchanged?',
      ruleCard: 'ni-three',
      reveal: [`${ion(solid.cation)} and ${ion(solid.anion)} leave the water as ${solid.text}. The other two stay dissolved: ${ion(other.cation)} from ${other.cation === m.one.cation ? m.one.text : m.two.text}, and ${ion(other.anion)} from ${other.anion === m.one.anion ? m.one.text : m.two.text}.`],
      wrongNote: 'Cross out the two ions that went into the solid. What is left?',
    },
    [
      { id: 'ni_reactors_as_spectators', answer: pairId(solid.cation, solid.anion), witness: `${ion(solid.cation)} and ${ion(solid.anion)} are the two that react: they leave the water together.` },
      starting(m.one),
      starting(m.two),
    ],
  )
}

// ---------------------------------------------------------------------------
// An acid and a base
// ---------------------------------------------------------------------------

export function acidDraft(acid: Acid, base: Salt, wording = 0, flip = false, order: (list: PartChoice[]) => PartChoice[] = (l) => l): PartsDraft {
  const salt = acid.saltWith(base)
  const [X, M] = [ion(acid.anion), ion(base.cation)]
  const OH = ion(base.anion)
  const names = [acidText(acid), called(base)]
  const water = { id: 'H2O', text: 'H₂O' }
  const dry = { id: salt.formula, text: salt.text }
  // Whole formulas: so many of the acid and of the base make so many waters.
  const n = base.anions
  const of = (k: number, i: NmIon, struck = false) => species(k, i, struck)
  const k = (x: number) => (x === 1 ? '' : String(x))
  const pairs: PartChoice[] = [pairChoice(base.cation, acid.anion), { id: `H+|${base.anion.text}`, text: `${H} and ${OH}` }, { id: `H+|${acid.anion.text}`, text: `${H} and ${X}` }, pairChoice(base.cation, base.anion)]
  return {
    title: 'Mixing two solutions',
    prompt: PROMPTS[wording]!(...(flip ? [names[1]!, names[0]!] : names) as [string, string]),
    countAfter: 'a',
    parts: [
      makePart(
        {
          id: 'a',
          label: 'What forms?',
          ask: 'Do two of the ions join to form something new? If so, what?',
          kind: 'choice',
          layout: 'stack',
          choices: [...(flip ? [dry, water] : [water, dry]), { id: 'none', text: 'Nothing new' }],
          answer: 'H2O',
          nudge: 'All the ions are in the same water now. Which two new pairs can they make, and which of these holds together?',
          ruleCard: 'ni-three',
          reveal: [`The two new pairs are ${H} with ${OH}, and ${M} with ${X}.`, `${H} and ${OH} join to make water, H₂O. ${salt.text} dissolves: ${midSentence(salt)}`],
          wrongNote: 'Swap partners: which ion does the acid bring that the base has a use for?',
        },
        [
          { id: 'ni_wrong_solid', answer: salt.formula, witness: `You let ${M} and ${X} join up. Take them to the solubility rules.` },
          { id: 'ni_everything_dissolves', answer: 'none', witness: 'You let all the ions stay apart. This is an acid and a base.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Spectator ions',
          ask: 'Which two ions are only spectators?',
          kind: 'choice',
          layout: 'stack',
          choices: order(pairs),
          answer: pairId(base.cation, acid.anion),
          nudge: 'Four kinds of ions were in the water before. Which of them are still there afterwards, unchanged?',
          ruleCard: 'ni-three',
          reveal: [`${H} and ${OH} are used up, because they make water. The other two stay dissolved: ${M} from the base, and ${X} from the acid.`],
          wrongNote: 'Cross out the two ions that went into the new molecule. What is left?',
        },
        [
          { id: 'ni_reactors_as_spectators', answer: `H+|${base.anion.text}`, witness: `${H} and ${OH} are the two that react: they join into one molecule.` },
          { id: 'ni_starting_pair', answer: `H+|${acid.anion.text}`, witness: `${H} and ${X} came in the same solution, the acid. In the water they no longer belong together.` },
          { id: 'ni_starting_pair', answer: pairId(base.cation, base.anion), witness: `${M} and ${OH} came in the same solution, the base. In the water they no longer belong together.` },
        ],
      ),
      countsPart(H, OH, 'H₂O(l)', [1, 1], [1, 1], [
        `All ions: ${n === 1 ? '' : n}${H} + ${of(n, acid.anion, true)} + ${of(1, base.cation, true)} + ${of(n, base.anion)} → ${k(n)}H₂O(l) + ${of(1, base.cation, true)} + ${of(n, acid.anion, true)}`,
        `${M} and ${X} are the same on both sides and are struck out.${n === 1 ? '' : ` Every number that is left divides by ${n}.`} What stays is ${H}(aq) + ${OH}(aq) → H₂O(l).`,
      ]),
    ],
    params: { variant: 'acid and base', one: acid.formula, two: base.formula },
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const ratio = (s: Salt): string => `${s.cations}:${s.anions}`
const SOLID_MIXES = MIXES.filter((m): m is Mix & { solid: Salt } => m.solid !== null)
const byRatio = (r: string) => SOLID_MIXES.filter((m) => ratio(m.solid) === r)
const CLEAR_MIXES = MIXES.filter((m) => m.solid === null)

/** Of the precipitates, four in five have charges of two sizes: with equal charges the last part is 1, 1, 1. */
const PLANS = { '1:1': 15, '1:2': 17, '2:1': 11, '1:3': 11, '3:1': 5, '3:2': 14, clear: 15, acid: 12 } as const

/** Each solid as often as any other of its ratio, not each pair of bottles: silver has only its nitrate, sodium goes with everything. */
function pickMix(rng: Rng, list: readonly (Mix & { solid: Salt })[]): Mix {
  const solid = rng.pick([...new Set(list.map((m) => m.solid.formula))])
  return rng.pick(list.filter((m) => m.solid.formula === solid))
}

/** These three solids dissolve again in an excess of hydroxide, so there the hydroxide is what goes into the metal salt. */
function poured(m: Mix, wording: number): Mix {
  if (!m.solid || !GONE_AGAIN.includes(m.solid.formula)) return m
  // The first wording pours `one` into `two`; in the last one `two` drips into `one`.
  const [into, from] = wording === 0 ? [m.two, m.one] : [m.one, m.two]
  return into.anion === m.solid.anion && from.cation === m.solid.cation ? turned(m) : m
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, PLANS)
  const [wording, flip] = [rng.int(0, 2), rng.chance(0.5)]
  const order = (l: PartChoice[]) => rng.shuffle(l)
  if (plan === 'acid') return acidDraft(rng.pick(ACIDS), rng.pick(BASES), wording, flip, order)
  const m = plan === 'clear' ? rng.pick(CLEAR_MIXES) : pickMix(rng, byRatio(plan))
  return equationDraft(poured(rng.chance(0.5) ? turned(m) : m, wording), wording, flip, order)
}

/** For the hand-worked cases: the two salts by their formulas. */
export function mixNamed(one: string, two: string): Mix {
  const m = mixOf(saltNamed(one), saltNamed(two))
  if (!m) throw new Error(`netIonic: ${one} and ${two} are never mixed`)
  return m
}

export const EQUATION: PartsTemplate = {
  id: 'ni.equation',
  title: 'Net ionic equations',
  description: 'Mix two solutions: find the solid that forms, if any, name the spectator ions, and balance the net ionic equation.',
  draw,
}
