/**
 * Hand-written parts-kit problems for the screen's tests: one problem type per kind of answer, with the right entry, a
 * named slip's entry and an unreadable one. Imported only by tests; no lesson, no class and no build contains it.
 */
import { registerChecker } from '@/content/parts/checkers'
import type { Part, PartEntries, PartsAnswer, PartsFigure } from '@/content/parts/types'
import { registerModule } from '@/content/registry'
import type { ProblemInstance, RuleCard } from '@/content/types'
import type { PlotSpec } from '@/shared/plot'
import type { ModuleId } from '@/shared/types'

export const TEST_MODULE = 'partsFixture' as ModuleId

const CARDS: RuleCard[] = [
  { id: 'fx.first', title: 'The first rule', body: 'Square each part, add, then take the root.' },
  { id: 'fx.second', title: 'The second rule', body: 'Divide by the size to get a length of one.' },
]

type Bare<T> = T extends Part ? Omit<T, 'id' | 'hint' | 'nudge' | 'ruleCard' | 'reveal' | 'wrongNote' | 'traps' | 'label'> & Partial<Pick<T, 'hint' | 'nudge' | 'reveal' | 'wrongNote' | 'traps' | 'ruleCard'>> : never

/** A part with the words every part needs, so a fixture says only what is its own. */
export function fixturePart(id: string, label: string, own: Bare<Part>): Part {
  return {
    id,
    label,
    hint: 'Type it in the usual form.',
    nudge: `Think about the ${label.toLowerCase()} first.`,
    ruleCard: 'fx.first',
    reveal: [`Worked line for the ${label.toLowerCase()}: $\\frac{3}{4}$.`],
    wrongNote: 'Go back to the rule and try once more.',
    traps: [],
    ...own,
  } as Part
}

export function plot(ariaLabel: string): PartsFigure {
  const spec: PlotSpec = {
    x: [-5, 5],
    y: [-5, 5],
    items: [{ kind: 'vector', from: [0, 0], to: [3, 4], label: 'v' }],
    ariaLabel,
  }
  return { kind: 'plot', spec }
}

const slip = { id: 'no_sign_flip' as const, witness: 'You kept the sign where it had to change.' }

export interface KindFixture {
  part: Part
  right: PartEntries
  slip?: PartEntries
  /** Not an attempt: unreadable or not finished. */
  unreadable?: PartEntries
}

const part = (own: Bare<Part>) => fixturePart('a', 'Answer', own)

export const KINDS: Record<string, KindFixture> = {
  exact: {
    part: part({ kind: 'exact', answer: '(3√5)/2', unit: 'cm', words: ['∞', 'does not exist'], traps: [{ ...slip, answer: '-(3√5)/2' }] }),
    right: { a: '3sqrt(5)/2' },
    slip: { a: '-3√5/2' },
    unreadable: { a: '3 +* 5' },
  },
  word: {
    part: part({ kind: 'exact', answer: 'does not exist', words: ['∞', 'does not exist'], traps: [{ ...slip, answer: '∞' }] }),
    right: { a: 'does not exist' },
    slip: { a: '∞' },
  },
  decimal: {
    part: part({ kind: 'decimal', answer: '12.35', value: 12.3456, places: 2, unit: '°', traps: [{ ...slip, answer: '77.65', value: 77.6544 }] }),
    right: { a: '12.35' },
    slip: { a: '77.65' },
    unreadable: { a: 'twelve?' },
  },
  reading: {
    part: part({ kind: 'reading', answer: '62', value: 62, tol: 2, traps: [{ ...slip, answer: '20', value: 20 }] }),
    right: { a: '61' },
    slip: { a: '20' },
    unreadable: { a: 'high' },
  },
  point: {
    part: part({ kind: 'point', as: 'vector', answer: ['3', '-4'], traps: [{ ...slip, answer: '⟨3, 4⟩' }] }),
    right: { a: '3i - 4j' },
    slip: { a: '<3, 4>' },
    unreadable: { a: '3' },
  },
  expression: {
    part: part({ kind: 'expression', answer: 'x^2 - 5x + 6', vars: ['x'], traps: [{ ...slip, answer: 'x^2 + 5x + 6' }] }),
    right: { a: '(x-2)(x-3)' },
    slip: { a: 'x^2+5x+6' },
    unreadable: { a: 'x^^2' },
  },
  equation: {
    part: part({ kind: 'equation', answer: 'y = 2x - 1', vars: ['x', 'y'], traps: [{ ...slip, answer: 'y = 2x + 1' }] }),
    right: { a: '2x - y = 1' },
    slip: { a: 'y = 2x + 1' },
    unreadable: { a: '2x - 1' },
  },
  interval: {
    part: part({ kind: 'interval', answer: '(-∞, 2]', traps: [{ ...slip, answer: '[2, ∞)' }] }),
    right: { a: '(-inf, 2]' },
    slip: { a: '[2, inf)' },
    unreadable: { a: '(2' },
  },
  values: {
    part: part({ kind: 'values', what: 'solutions', answer: ['2', '-3'], words: ['no solution'], traps: [{ ...slip, answer: '-2, 3' }] }),
    right: { a: '-3, 2' },
    slip: { a: '3, -2' },
    unreadable: { a: '2, three?' },
  },
  complex: {
    part: part({ kind: 'complex', answer: ['2 + 3i'], traps: [{ ...slip, answer: '2 - 3i' }] }),
    right: { a: '3i + 2' },
    slip: { a: '2 - 3i' },
    unreadable: { a: '2 + 3k' },
  },
  measured: {
    part: part({
      kind: 'measured',
      signed: true,
      unit: 'kJ',
      answer: '-24',
      task: { kind: 'muldiv', terms: [{ text: '-6.0' }, { text: '4.0' }], ops: ['*'] },
      traps: [{ ...slip, answer: '24' }],
    }),
    right: { a: '-24' },
    slip: { a: '24' },
    unreadable: { a: 'abc' },
  },
  choice: {
    part: part({
      kind: 'choice',
      answer: 'up',
      choices: [{ id: 'up', text: 'It opens up: $y = x^2$' }, { id: 'down', text: 'It opens down: $y = -x^2$' }],
      traps: [{ ...slip, answer: 'down' }],
    }),
    right: { a: 'up' },
    slip: { a: 'down' },
    unreadable: {},
  },
  multi: {
    part: part({
      kind: 'multi',
      answer: ['p', 'r'],
      choices: [{ id: 'p', text: 'red' }, { id: 'q', text: 'green' }, { id: 'r', text: 'blue' }],
      traps: [{ ...slip, answer: 'q,r' }],
    }),
    right: { a: 'p,r' },
    slip: { a: 'q,r' },
    unreadable: {},
  },
  order: {
    part: part({
      kind: 'order',
      answer: ['s', 'm', 'l'],
      items: [{ id: 'l', text: 'largest' }, { id: 's', text: 'smallest' }, { id: 'm', text: 'middle' }],
      traps: [{ ...slip, answer: 'l,m,s' }],
    }),
    right: { a: 's,m,l' },
    slip: { a: 'l,m,s' },
    unreadable: { a: 's' },
  },
  boxes: {
    part: part({
      kind: 'boxes',
      layout: 'row',
      answer: '2; -3/2',
      boxes: [{ id: 'x', label: 'x' }, { id: 'y', label: 'y' }],
      traps: [{ ...slip, answer: '*; 3/2' }],
    }),
    right: { 'a.x': '2', 'a.y': '-3/2' },
    slip: { 'a.x': '2', 'a.y': '3/2' },
    unreadable: { 'a.x': '2' },
  },
  matrix: {
    part: part({
      kind: 'boxes',
      layout: 'matrix',
      matrix: [2, 2],
      answer: '1; 2; 3; 4',
      boxes: [1, 2].flatMap((r) => [1, 2].map((c) => ({ id: `r${r}c${c}`, label: `row ${r}, column ${c}` }))),
      traps: [{ ...slip, answer: '1; 3; 2; 4' }],
    }),
    right: { 'a.r1c1': '1', 'a.r1c2': '2', 'a.r2c1': '3', 'a.r2c2': '4' },
    slip: { 'a.r1c1': '1', 'a.r1c2': '3', 'a.r2c1': '2', 'a.r2c2': '4' },
    unreadable: { 'a.r1c1': '1', 'a.r1c2': '2', 'a.r2c1': '3' },
  },
  coefficients: {
    part: part({
      kind: 'boxes',
      layout: 'inline',
      multiples: 'lowest',
      answer: '2; 1; 2',
      boxes: [{ id: 'h', label: 'coefficient of H₂', after: 'H₂ +' }, { id: 'o', label: 'coefficient of O₂', after: 'O₂ →' }, { id: 'w', label: 'coefficient of H₂O', after: 'H₂O' }],
      traps: [{ ...slip, answer: '1; 1; 1' }],
    }),
    right: { 'a.h': '2', 'a.o': '1', 'a.w': '2' },
    slip: { 'a.h': '1', 'a.o': '1', 'a.w': '1' },
    unreadable: { 'a.h': '2', 'a.w': '2' },
  },
  formula: {
    part: part({ kind: 'formula', answer: 'SO4^2-', ion: true, traps: [{ ...slip, answer: 'SO3^2-' }] }),
    right: { a: 'SO4^2-' },
    slip: { a: 'SO3^2-' },
    unreadable: { a: 'So4!' },
  },
  fraction: {
    part: part({
      kind: 'fraction',
      symbol: '$K_c$',
      answer: 'N2=b1;H2=b3;NH3=t2;C=o',
      species: [{ id: 'N2', text: '[N₂]' }, { id: 'H2', text: '[H₂]' }, { id: 'NH3', text: '[NH₃]' }, { id: 'C', text: '[C]' }],
      traps: [{ ...slip, answer: 'N2=t1;H2=t3;NH3=b2;C=o' }],
    }),
    right: { 'a.N2': 'b', 'a.H2': 'b3', 'a.NH3': 't2', 'a.C': 'o' },
    slip: { 'a.N2': 't', 'a.H2': 't3', 'a.NH3': 'b2', 'a.C': 'o' },
    unreadable: { 'a.N2': 'b', 'a.H2': 'b3', 'a.NH3': 't2' },
  },
}

/** Three parts in a row, with a picture that changes and a graph for afterwards. The numbers follow the seed. */
export function threeParts(seed: number): PartsAnswer {
  const k = (seed % 7) + 2
  return {
    type: 'parts',
    prompt: `Let $\\vec{v} = \\langle ${3 * k}, ${4 * k}\\rangle$. A tile costs \\$9.`,
    display: [`$x^2 + ${k}$`],
    givens: ['Use $g = 9.8$ m/s².'],
    figures: [plot(`A vector from the origin, drawing ${k}.`)],
    parts: [
      fixturePart('a', 'Magnitude', {
        kind: 'exact',
        answer: String(5 * k),
        ask: 'How long is $\\vec{v}$?',
        figureAfter: plot(`The vector with its length marked, drawing ${k}.`),
        traps: [{ ...slip, answer: String(7 * k) }],
      }),
      fixturePart('b', 'Direction', {
        kind: 'choice',
        answer: 'q1',
        ruleCard: 'fx.second',
        choices: [{ id: 'q1', text: 'Up and right' }, { id: 'q3', text: 'Down and left' }],
        traps: [{ ...slip, answer: 'q3' }],
      }),
      fixturePart('c', 'Unit vector', { kind: 'point', as: 'vector', answer: ['3/5', '4/5'] }),
    ],
    ruleCards: ['fx.first', 'fx.second'],
    expectedDisplay: `Magnitude: ${5 * k}; Direction: Up and right; Unit vector: ⟨3/5, 4/5⟩`,
    graphIt: 'x^2',
    trap: 'no_sign_flip',
    trapPart: 'a',
    trapAnswer: String(7 * k),
  }
}

function onePart(p: Part): PartsAnswer {
  return { type: 'parts', prompt: 'Find the answer.', parts: [p], ruleCards: ['fx.first'], expectedDisplay: 'the answer' }
}

registerChecker('fixture.word', { grade: () => ({ verdict: 'wrong', message: 'Look again.' }) })

const WORDS = ['tin', 'zinc', 'gold', 'iron', 'lead'] as const
/** Two different words from the seed. */
const twoWords = (seed: number): [string, string] => [WORDS[seed % 5]!, WORDS[(seed + 1 + (Math.floor(seed / 5) % 4)) % 5]!]

const REPEATS: Record<string, (seed: number) => PartsAnswer> = {
  three: threeParts,
  // The number of parts would be a hint until the second one is right.
  untold: (seed) => ({ ...threeParts(seed), countAfter: 'b' }),
  // The picture never changes, the numbers do.
  sameFigure: (seed) => ({ ...threeParts(seed), figures: [plot('The one chart of this lesson.')] }),
  // Two sorts of problem, one of them rare, and only a few answers to go round (`params.variant` says which it is).
  variants: (seed) => {
    const rare = seed % 11 === 3
    const answer = (seed % 4) + 2
    const size = (seed % 97) + 100
    return { ...onePart(fixturePart('a', 'Answer', { kind: 'exact', answer: String(answer) })), prompt: rare ? `A rare problem about ${size}.` : `A common problem about ${size}.`, expectedDisplay: String(answer) }
  },
  // The only digits are the list's own: "1." and "2.".
  list: (seed) => ({ ...onePart(KINDS.choice!.part), prompt: `Here are two metals.\n1. ${twoWords(seed)[0]}\n2. ${twoWords(seed)[1]}` }),
  // Two words to type, read from the picture.
  words: (seed) => {
    const [a, b] = twoWords(seed)
    const word = (id: string, answer: string) => fixturePart(id, `Metal ${id}`, { kind: 'custom', checker: 'fixture.word', data: null, input: 'text', answer })
    return { ...onePart(word('a', a)), figures: [plot(`Two bars, ${a} and ${b}.`)], parts: [word('a', a), word('b', b)], expectedDisplay: `${a}; ${b}` }
  },
  // Nothing changes: no sibling is a different problem.
  sameNumbers: () => threeParts(1),
}

function instanceOf(templateId: string, seed: number): ProblemInstance {
  const name = templateId.slice('fx.'.length)
  const answer = REPEATS[name]?.(seed) ?? onePart(KINDS[name]!.part)
  return {
    id: `${TEST_MODULE}/${templateId}@1/${(seed >>> 0).toString(36)}`,
    moduleId: TEST_MODULE,
    templateId,
    skill: templateId,
    genVersion: 1,
    seed,
    knobs: {},
    kind: 'parts',
    title: `Fixture: ${name}`,
    instructions: 'Answer one part at a time.',
    statementText: answer.prompt,
    vars: [],
    start: null,
    canonical: [],
    answer,
    graph: { kind: 'none' },
    calc: { ti84: [], nspire: [] },
    params: name === 'variants' ? { variant: answer.prompt.split(' ')[1]! } : {},
  }
}

/** Registers the fixture module; its templates are "fx.<kind>", "fx.three" and the worked-example cases. */
export function registerTestLesson(): void {
  registerModule({
    id: TEST_MODULE,
    title: 'Parts fixture',
    blurb: 'Only for tests.',
    order: 9999,
    templates: [...Object.keys(KINDS), ...Object.keys(REPEATS)].map((name) => ({
      id: `fx.${name}`,
      title: `Fixture ${name}`,
      description: 'Only for tests.',
      version: 1,
      knobs: [],
      generate: (seed) => instanceOf(`fx.${name}`, seed),
    })),
    ruleCards: CARDS,
    progress: () => ({ stage: 0, total: 1, label: '', anchorIndex: -1, path: 'none' }),
    nextStep: () => null,
  })
}
