/**
 * Worked examples for precalculus Unit 1 (number line, reading a graph, composition, operations, transformations,
 * piecewise and rate of change, even and odd, the inverse that does not exist) and for vertex form. Every answer comes
 * from the sibling problem's own answer, so nothing is worked twice; the reasons say what to do on a problem like it.
 */
import { raisePowers } from '@/components/powers'
import type { AnswerSpec, ProblemInstance, RuleCard } from '@/content/types'
import { checkSquareLine, evaluateExpr } from '@/engine'
import { pretty } from '@/engine/functions/text'
import type { Endpoint, GraphSpec, Piece } from '@/shared/types'
import type { WorkedPartItem, WorkedPartsExample, WorkedStepsExample } from './workedExample'

/** What stands in place of the sibling's statement: a picture and what to read in it, or the statement as read on screen. */
type Shown = Pick<WorkedPartsExample, 'statement' | 'graph'>

/** As read on screen: a true minus, ±, ∞, ≤, √, |x| and raised powers. A hyphen in a word ("y-axis") stays one. */
export function show(text: string): string {
  const words = text
    .replace(/\+-/g, '±')
    .replace(/(?<=[A-Za-z])-(?=(?!sqrt|cbrt|abs|ln|log)[a-z]{2,})/g, '\u2010')
    .replace(/sqrt\(/g, '√(')
    .replace(/cbrt\(/g, '∛(')
    .replace(/abs\(([^()]*)\)/g, '|$1|')
    .replace(/\*/g, '·')
  return raisePowers(pretty(words)).replace(/\u2010/g, '-')
}
/** A capital for a word, not for a function: "shift left 1", but g(x) stays g(x). */
const cap = (s: string) => (/^[a-z]{2,}/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s)

function ruleOf(cards: readonly RuleCard[], id: string | undefined): Pick<WorkedPartItem, 'ruleTitle' | 'ruleBody'> {
  const rule = id ? cards.find((c) => c.id === id) : undefined
  return rule ? { ruleTitle: rule.title, ruleBody: rule.body } : {}
}

/** A value for a sentence: a whole number, a small fraction, or three decimals. */
function valueText(v: number): string {
  for (let d = 1; d <= 12; d++) {
    const n = Math.round(v * d)
    if (Math.abs(v * d - n) < 1e-9) return show(d === 1 ? `${n === 0 ? 0 : n}` : `${n}/${d}`)
  }
  return show(`${Number(v.toFixed(3))}`)
}

const at = (f: string, x: number) => evaluateExpr(f, { x })
const said = (v: number | 'undef') => (v === 'undef' ? 'undefined' : valueText(v))

function endText(e: Endpoint): string {
  return typeof e === 'object' ? show(e.d === 1 ? `${e.n}` : `${e.n}/${e.d}`) : e === 'inf' ? '∞' : '−∞'
}

/** What one shaded piece of a number line shows, and what that is in interval notation. */
function pieceLine(p: Piece): string {
  const lo = endText(p.lo)
  const hi = endText(p.hi)
  const dot = (closed: boolean) => (closed ? 'filled dot' : 'open dot')
  const text = `${p.loClosed ? '[' : '('}${lo}, ${hi}${p.hiClosed ? ']' : ')'}`
  if (p.lo === '-inf' && p.hi === 'inf') return `The whole line is shaded: ${text}.`
  if (p.lo === '-inf') return `Shaded from the left up to the ${dot(p.hiClosed)} at ${hi}: ${text}.`
  if (p.hi === 'inf') return `Shaded from the ${dot(p.loClosed)} at ${lo} to the right, with no end: ${text}.`
  return `Shaded from the ${dot(p.loClosed)} at ${lo} to the ${dot(p.hiClosed)} at ${hi}: ${text}.`
}

function numberLineParts(ans: Extract<AnswerSpec, { type: 'set' }>, cards: readonly RuleCard[]): WorkedPartItem[] {
  const lone = ans.set.points.map((p) => `The dot by itself at ${endText(p)} is one number: {${endText(p)}}.`)
  return [
    {
      id: 'interval',
      label: 'Interval notation',
      answer: show(ans.interval),
      why: 'Go from left to right, one shaded piece at a time. A filled dot is included, so it gets a bracket. An open dot is not, so it gets a parenthesis. Join the pieces with ∪.',
      ...ruleOf(cards, 'brackets'),
      details: [...ans.set.pieces.map(pieceLine), ...lone],
    },
    {
      id: 'setBuilder',
      label: 'Set-builder notation',
      answer: show(ans.setBuilder),
      why: 'Say the same pieces with x: a filled dot is ≤ or ≥, an open dot is < or >. Put “or” between the pieces.',
      ...ruleOf(cards, 'set-builder'),
    },
  ]
}

function graphFeatureParts(ans: Extract<AnswerSpec, { type: 'graphFeatures' }>, cards: readonly RuleCard[]): WorkedPartItem[] {
  // Decimals, as the labels on the graph have them.
  const turns = ans.turns.map((t) => `x = ${show(String(t.x))}`).join(', ').replace(/, (?=[^,]*$)/, ' and ')
  const up = ans.leftEnd === 'up' || ans.rightEnd === 'up'
  const down = ans.leftEnd === 'down' || ans.rightEnd === 'down'
  const both = ans.leftEnd === ans.rightEnd
  const ends = both ? `Both ends go ${ans.leftEnd}` : `One end goes up and the other goes down`
  return [
    { id: 'increasing', label: 'Increasing', answer: show(ans.increasing), why: `Trace the curve from left to right. It climbs over these x-values, and the direction changes at ${turns}.`, ...ruleOf(cards, 'gf-x-values') },
    { id: 'decreasing', label: 'Decreasing', answer: show(ans.decreasing), why: 'These are the x-values where the curve falls. At a turn it does neither, so both sides get a parenthesis there.', ...ruleOf(cards, 'gf-open') },
    { id: 'globalMax', label: 'Global maximum', answer: show(ans.globalMax), why: up ? `${ends}, so the graph keeps climbing and there is no highest point.` : `${ends}, so the higher turn is the highest point of the whole graph.`, ...ruleOf(cards, 'gf-unbounded') },
    { id: 'globalMin', label: 'Global minimum', answer: show(ans.globalMin), why: down ? `${ends}, so the graph keeps falling and there is no lowest point.` : `${ends}, so the lower turn is the lowest point of the whole graph.`, ...ruleOf(cards, 'gf-unbounded') },
    { id: 'localMax', label: 'Local maximum', answer: show(ans.localMax), why: 'A local maximum is a turn where the curve goes from climbing to falling. A global maximum the graph reaches is on this list too.', ...ruleOf(cards, 'gf-global-local') },
    { id: 'localMin', label: 'Local minimum', answer: show(ans.localMin), why: 'A local minimum is a turn where the curve goes from falling to climbing. A global minimum the graph reaches is on this list too.', ...ruleOf(cards, 'gf-global-local') },
  ]
}

function parityParts(ans: Extract<AnswerSpec, { type: 'parity' }>, cards: readonly RuleCard[]): WorkedPartItem[] {
  const { f, k } = ans
  const fNeg = ans.fNegX[ans.fNegX.length - 1]!
  const neg = ans.negF[ans.negF.length - 1]!
  const [plus, minus] = [at(f, k), at(f, -k)]
  const domain = plus === 'undef' || minus === 'undef'
  const verdict = {
    even: `f(−x) comes out the same as f(x), so the function is even: its graph is a mirror image across the y-axis.`,
    odd: `f(−x) comes out the same as −f(x), so the function is odd: turning its graph halfway around the origin gives it back.`,
    neither: domain
      ? 'f has a value at one of these inputs and none at the other, so the domain is not the same on both sides of 0. The function can be neither even nor odd.'
      : 'f(−x) is not f(x), and it is not −f(x) either, so the function is neither.',
  }[ans.verdict]
  return [
    {
      id: 'fNegX',
      label: 'f(−x)',
      answer: show(fNeg),
      why: 'Replace every x with (−x), then simplify. An even power drops the minus sign, an odd power keeps it.',
      ...ruleOf(cards, 'f-neg-x'),
      details: ans.fNegX.map((line, i) => `${i === 0 ? 'Put (−x) in' : 'Simplify'}: f(−x) = ${show(line)}.`),
    },
    {
      id: 'negF',
      label: '−f(x)',
      answer: show(neg),
      why: 'Put a minus sign in front of all of f(x), in parentheses, so every term changes sign.',
      details: ans.negF.map((line) => `−f(x) = ${show(line)}.`),
    },
    {
      id: 'check',
      label: `Check with x = ${valueText(k)}`,
      answer: `f(${valueText(k)}) = ${said(plus)} and f(${valueText(-k)}) = ${said(minus)}`,
      why: 'One pair of numbers cannot prove even or odd, but it catches a slip: the two values are equal for an even function and opposite for an odd one.',
    },
    { id: 'verdict', label: 'Even, odd, or neither', answer: cap(ans.verdict), why: verdict, ...ruleOf(cards, domain ? 'domain-first' : 'verdict') },
  ]
}

function notOneToOneParts(sibling: ProblemInstance, ans: Extract<AnswerSpec, { type: 'inverse' }>, cards: readonly RuleCard[]): WorkedPartItem[] | null {
  const f = sibling.statementText.replace(/^y\s*=\s*/, '')
  const h = Number(sibling.params.h)
  const k = Number(sibling.params.k)
  const twin = Number(sibling.params.twin)
  const [a, b] = [at(f, k), at(f, twin)]
  // The pair has to be a real pair of twins on both sides of the middle, or there is nothing to show.
  if (!Number.isFinite(h) || k === twin || a === 'undef' || a !== b || k + twin !== 2 * h || !ans.bonusInverse) return null
  const lines = sibling.canonical.map((s) => `${show(s.text)}`)
  return [
    {
      id: 'oneToOne',
      label: 'Is f one-to-one?',
      answer: 'No',
      why: `The x is squared, so two inputs the same distance from x = ${valueText(h)} give the same output. A horizontal line meets the graph twice.`,
    },
    {
      id: 'twins',
      label: 'Two inputs, one output',
      answer: `f(${valueText(k)}) = f(${valueText(twin)}) = ${said(a)}`,
      why: `Pick any input, then go the same distance to the other side of x = ${valueText(h)}. If both give the same output, f has no inverse function.`,
    },
    {
      id: 'restricted',
      label: `Inverse on x ≥ ${valueText(h)}`,
      answer: `y = ${show(ans.bonusInverse)}`,
      why: 'Swap x and y, then undo the operations one at a time. The square root gives ±, and keeping only one side of the graph keeps only the +.',
      ...ruleOf(cards, 'swap-xy'),
      details: lines,
    },
  ]
}

function transformationPart(ans: Extract<AnswerSpec, { type: 'transformations' }>, cards: readonly RuleCard[]): WorkedPartItem {
  const label = { describe: 'Transformations from f to g', point: 'Point on the graph of g', equation: 'Formula for g' }[ans.question]
  const answer =
    ans.question === 'describe' ? cap(ans.sentences.join('; ')) : ans.question === 'point' ? (ans.imagePoint ?? '') : `g(x) = ${ans.formula}`
  return {
    id: ans.question,
    label,
    answer: show(answer),
    why: ans.nudge,
    ...ruleOf(cards, ans.ruleCard),
    details: ans.reveal.map((line) => show(cap(line.replace(/^Correct: /, '')))),
  }
}

function compositionPart(sibling: ProblemInstance, ans: Extract<AnswerSpec, { type: 'composition' }>, cards: readonly RuleCard[]): WorkedPartItem {
  const label = { expr: '(f ∘ g)(x)', value: `(f ∘ g)(${show(String(ans.a ?? ''))})`, domain: 'Domain of f ∘ g', decompose: 'One pair that works' }[ans.question]
  const answer =
    ans.question === 'expr'
      ? (ans.simplified ?? '')
      : ans.question === 'value'
        ? (ans.valueText ?? '')
        : ans.question === 'domain'
          ? (ans.interval ?? '')
          : `f(x) = ${ans.f} and g(x) = ${ans.g}`
  return {
    id: ans.question,
    label,
    ask: `${sibling.title}.`,
    answer: show(answer),
    why: ans.nudge,
    ...ruleOf(cards, ans.ruleCard),
    details: ans.reveal.map(show),
  }
}

type Piecewise = Extract<AnswerSpec, { type: 'piecewiseRate' }>

/** "f(x) = −2x + k for −6 ≤ x ≤ 2; x² for 2 < x < 3" */
function piecesLine(ans: Piecewise): string {
  const k = ans.question === 'continuous'
  const rows = (ans.pieces ?? []).map((p, i) => `${(k && (i === 0 ? ans.leftFormula : ans.rightFormula)) || p.formula} for ${p.condition}`)
  return show(`f(x) = ${rows.join('; ')}`)
}

/** How high each piece runs, from its two ends (and the bottom of x^2 or |x| when 0 is inside). */
function heightLines(ans: Piecewise): string[] {
  const out: string[] = []
  for (const p of ans.pieces ?? []) {
    const [lo, hi] = [p.lo, p.hi].map((e) => (e.includes('inf') ? null : at(e, 0)))
    if (typeof lo !== 'number' || typeof hi !== 'number') return []
    const [a, b] = [at(p.formula, lo), at(p.formula, hi)]
    if (typeof a !== 'number' || typeof b !== 'number') return []
    const kind = p.expr?.kind
    const reached = (closed: boolean) => (closed ? 'included' : 'not included')
    const where = show(`On ${p.condition}, ${p.formula}`)
    if (kind === 'const') out.push(`${where} stays at height ${valueText(a)}.`)
    else {
      const turn = (kind === 'square' || kind === 'abs') && lo < 0 && hi > 0 ? ', and dips to 0 at x = 0' : ''
      out.push(`${where} goes from height ${valueText(a)} (${reached(p.loClosed)}) to height ${valueText(b)} (${reached(p.hiClosed)})${turn}.`)
    }
  }
  return out
}

/** Finding k: the height the finished piece reaches where they meet, then the other piece made to reach it. */
function continuousLines(ans: Piecewise): string[] {
  const b = ans.boundary === undefined ? 'undef' : at(ans.boundary, 0)
  const withK = ans.kSide === 'left' ? ans.leftFormula : ans.rightFormula
  const without = ans.kSide === 'left' ? ans.rightFormula : ans.leftFormula
  const height = typeof b === 'number' && without ? at(without, b) : 'undef'
  if (typeof b !== 'number' || typeof height !== 'number' || !withK || !without) return []
  return [
    `The pieces meet at x = ${valueText(b)}.`,
    `${show(without)} has no k in it. At x = ${valueText(b)} it reaches height ${valueText(height)}.`,
    `So ${show(withK)} has to equal ${valueText(height)} when x = ${valueText(b)}. That gives k = ${show(ans.kText ?? '')}.`,
  ]
}

function piecewiseParts(ans: Piecewise, cards: readonly RuleCard[]): WorkedPartItem[] {
  if (ans.question === 'evaluate' || ans.question === 'rate') {
    const rate = ans.question === 'rate'
    return [
      {
        id: ans.question,
        label: rate ? `Average rate of change on [${show(ans.a ?? '')}, ${show(ans.b ?? '')}]` : `f(${show(ans.x ?? '')})`,
        answer: show((rate ? ans.rateText : ans.valueText) ?? ''),
        why: ans.nudge,
        ...ruleOf(cards, ans.ruleCard),
        details: ans.reveal.map(show),
      },
    ]
  }
  return (ans.parts ?? []).map((part) => ({
    id: part.key,
    label: show(part.label),
    answer: ans.question === 'write' ? (ans.rows ?? []).map((r) => show(`${r.formula} for ${r.condition}`)).join('; ') : show(part.answerText),
    why: part.nudge,
    ...ruleOf(cards, part.ruleCard),
    details:
      part.key === 'range'
        ? heightLines(ans)
        : ans.question === 'continuous'
          ? continuousLines(ans)
          : ans.question === 'write' || part.key === 'domain'
            ? []
            : part.reveal.map(show),
  }))
}

function piecewiseShown(sibling: ProblemInstance, ans: Piecewise): Shown {
  if (ans.question === 'graph') return { statement: `Read the graph: find ${(ans.asks ?? []).map((a) => `f(${show(a.x)})`).join(' and ')}.`, ...(ans.sketch ? { graph: ans.sketch } : {}) }
  if (ans.question === 'write') return { statement: 'Write the piecewise function shown in the graph.', ...(ans.sketch ? { graph: ans.sketch } : {}) }
  if (ans.question === 'domain' || ans.question === 'continuous') return { statement: piecesLine(ans) }
  return { statement: show(sibling.statementText) }
}

/** The Unit 1 sibling as parts, or null when the problem is not one of these types. */
export function unit1Parts(sibling: ProblemInstance, cards: readonly RuleCard[]): WorkedPartsExample | null {
  const ans = sibling.answer
  const made = (parts: WorkedPartItem[], shown: Shown = {}, prompt?: string): WorkedPartsExample => ({ kind: 'parts', sibling, ...shown, ...(prompt ? { prompt } : {}), parts })
  const drawn = (graph: GraphSpec): Pick<Shown, 'graph'> => (graph.kind === 'none' ? {} : { graph })
  switch (ans.type) {
    case 'set':
      return sibling.templateId === 'nl.read' ? made(numberLineParts(ans, cards), { statement: 'Write the shaded set two ways.', ...drawn(sibling.graph) }) : null
    case 'graphFeatures':
      return made(graphFeatureParts(ans, cards), { statement: 'Read these features off the graph.', ...drawn(sibling.graph) })
    case 'parity':
      return made(parityParts(ans, cards))
    case 'inverse': {
      if (ans.oneToOne) return null
      const parts = notOneToOneParts(sibling, ans, cards)
      return parts && made(parts, {}, 'Is f one-to-one? If it is not, show two inputs with the same output, then find the inverse of one half of the graph.')
    }
    case 'transformations':
      return made([transformationPart(ans, cards)], { statement: show(sibling.statementText) })
    case 'composition':
      return made([compositionPart(sibling, ans, cards)])
    case 'functionOps':
      return made(
        [{ id: ans.question, label: show(sibling.title), answer: show(ans.answerText), why: show(ans.nudge), ...ruleOf(cards, ans.ruleCard), details: ans.reveal.map(show) }],
        ans.question === 'graph' ? { statement: ans.prompt, ...drawn(sibling.graph) } : {},
      )
    case 'piecewiseRate': {
      const shown = piecewiseShown(sibling, ans)
      return made(piecewiseParts(ans, cards), shown, ans.question === 'domain' || ans.question === 'continuous' ? ans.prompt : undefined)
    }
    default:
      return null
  }
}

/** Vertex form, one line at a time: the engine's own path, each line checked the way a typed line is. */
export function vertexFormSteps(sibling: ProblemInstance): WorkedStepsExample | null {
  const ans = sibling.answer
  if (ans.type !== 'quadratics' || ans.question !== 'form' || ans.path.length < 2) return null
  const lines = ans.path.slice(1).map((line, i) => ({
    index: i + 1,
    text: line.text,
    displayText: line.text,
    stage: `line-${i + 1}`,
    nudge: raisePowers(line.reason),
    checked: checkSquareLine(ans.f, line.text).verdict === 'correct',
  }))
  if (lines.some((l) => !l.checked)) return null
  return {
    kind: 'steps',
    sibling,
    startLine: `f(x) = ${ans.f}`,
    lines,
    conclusion: { label: 'Vertex form', items: [{ label: 'f(x)', value: ans.vertexForm }] },
    everyLineChecked: true,
  }
}
