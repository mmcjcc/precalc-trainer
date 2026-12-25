/**
 * Between what is stored, what is typed and what she reads.
 *
 * Her entries for a part are one string under the part's id, except for two kinds with several inputs: `boxes` keeps
 * "<part id>.<box id>" and `fraction` keeps "<part id>.<species id>" as "t2" (top, exponent 2), "b" (bottom, exponent left
 * blank), "o" (left out) or "" (not placed yet). As ONE string, the way `answer` and the slips are written, boxes are
 * joined with "; ", a fraction is "N2=b1;H2=b3;NH3=t2;C=o", and picked ids are joined with ",".
 */
import { formulaDisplay, prettySigFig, readChemicalFormula, readIonFormula } from '@/engine'
import { mathWords } from '@/shared/mathText'
import { getChecker } from './checkers'
import { plainSigns } from './expr'
import { pretty, topLevel } from './format'
import { dropName, dropTypedUnit, readWord } from './number'
import type { AnswerWord, Part, PartEntries, PartTrap } from './types'

type PartOf<K extends Part['kind']> = Extract<Part, { kind: K }>

// ---------------------------------------------------------------------------
// Entries and one string
// ---------------------------------------------------------------------------

/** One box's text. A semicolon typed in it would read as the end of the box and push her other answers one box on. */
const inBox = (text: string | undefined): string => dropFullStop((text ?? '').replace(/;/g, ',').trim())

/**
 * The full stop that a phone types after two spaces, or that ends her sentence. Behind a plain whole number it stays:
 * "200." says that the zeros count, and every reader knows it.
 */
export function dropFullStop(text: string): string {
  if (!/[^.…\s]\s*\.$/.test(text) || /(?:^|[=≈~])\s*[-+−–]?\s*[\d,\s]+\.$/.test(text)) return text
  return text.slice(0, -1).trimEnd()
}

/** Her answer to one part as one string, the way the part's `answer` and slips are written. "" when she has typed nothing. */
export function entryText(part: Part, entries: PartEntries): string {
  const whole = entries[part.id]
  if (part.kind === 'boxes') {
    const each = part.boxes.map((b) => inBox(entries[`${part.id}.${b.id}`]))
    if (each.every((t) => t === '')) return whole?.trim() ?? ''
    return each.join('; ')
  }
  if (part.kind === 'fraction') {
    const each = part.species.map((s) => [s.id, inBox(entries[`${part.id}.${s.id}`])] as const)
    if (each.every(([, t]) => t === '')) return whole?.trim() ?? ''
    return each.map(([id, t]) => `${id}=${t}`).join(';')
  }
  return whole?.trim() ?? ''
}

/** One string back as entries: the opposite of `entryText`. */
export function entriesOf(part: Part, text: string): PartEntries {
  if (part.kind === 'boxes') {
    const each = splitBoxes(text)
    return Object.fromEntries(part.boxes.map((b, i) => [`${part.id}.${b.id}`, each[i] ?? '']))
  }
  if (part.kind === 'fraction') {
    const rows = fractionRows(text)
    return Object.fromEntries(part.species.map((s) => [`${part.id}.${s.id}`, rows.get(s.id) ?? '']))
  }
  return { [part.id]: text }
}

export function splitBoxes(text: string): string[] {
  return text.split(';').map((t) => t.trim())
}

/** "N2=b1;H2=b3" as species id to place and exponent. */
export function fractionRows(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const row of text.split(';')) {
    const at = row.lastIndexOf('=')
    if (at > 0) out.set(row.slice(0, at).trim(), row.slice(at + 1).trim())
  }
  return out
}

/** The right answer as one string, typed. */
export function answerText(part: Part): string {
  switch (part.kind) {
    case 'point':
      return part.as === 'vector' ? `⟨${part.answer.join(', ')}⟩` : `(${part.answer.join(', ')})`
    case 'values':
      return part.answer.length === 0 ? noneWord(part) : part.answer.join(', ')
    case 'complex':
      return part.answer.join(', ')
    case 'multi':
    case 'order':
      return part.answer.join(',')
    default:
      return part.answer
  }
}

/** The word an empty list stands for on this part: the one its buttons offer. */
export function noneWord(part: PartOf<'values'>): AnswerWord {
  return part.words?.includes('no real solution') && !part.words.includes('no solution') ? 'no real solution' : 'no solution'
}

/** The right answer as entries. */
export function answerEntries(part: Part): PartEntries {
  return entriesOf(part, answerText(part))
}

/** What a slip gives, as entries. A box the slip says nothing about ("*") gets the right number. */
export function trapEntries(part: Part, trap: PartTrap): PartEntries {
  if (part.kind !== 'boxes') return entriesOf(part, trap.answer)
  const right = splitBoxes(part.answer)
  return entriesOf(part, splitBoxes(trap.answer).map((t, i) => (t === '*' ? (right[i] ?? '') : t)).join('; '))
}

// ---------------------------------------------------------------------------
// Written for her
// ---------------------------------------------------------------------------

/** An answer (hers, or a slip's) written for her to read. Plain text, no KaTeX; for a choice, its own words. */
export function showEntry(part: Part, text: string): string {
  const t = text.trim()
  if (t === '') return ''
  switch (part.kind) {
    case 'choice':
    case 'multi':
    case 'order': {
      const list = part.kind === 'order' ? part.items : part.choices
      return t
        .split(',')
        .map((id) => {
          const choice = list.find((c) => c.id === id.trim())
          return choice ? mathWords(choice.text) || choice.id : id.trim()
        })
        .join(', ')
    }
    case 'measured':
    case 'decimal':
    case 'reading':
      return showWord(t) ?? pretty(prettySigFig(t))
    case 'formula':
      return showFormula(t, [part.answer, ...(part.accept ?? []), ...part.traps.map((trap) => trap.answer)])
    case 'point': {
      const read = readTuple(t, part.as, part.answer.length)
      if (!read.ok) return pretty(t)
      const inside = read.items.map((i) => pretty(dropTypedUnit(dropName(i), part.unit))).join(', ')
      return part.as === 'vector' ? `⟨${inside}⟩` : `(${inside})`
    }
    case 'values':
    case 'complex':
      return showWord(t) ?? pretty(t).replace(/\s*,\s*/g, ', ')
    case 'boxes':
      return showBoxes(part, splitBoxes(t))
    case 'fraction':
      return showFraction(part, t)
    case 'custom': {
      const show = getChecker(part.checker).show
      return show ? show(part.data, t) : pretty(t)
    }
    default:
      return showWord(t) ?? pretty(t)
  }
}

/** The right answer written for her to read. Plain text, no KaTeX. */
export function showAnswer(part: Part): string {
  return showEntry(part, answerText(part))
}

function showWord(text: string): string | null {
  const word = readWord(text)
  return word === '-∞' ? '−∞' : word
}

/** C2H3O2- has two readings; the one that is an answer or a slip of the part is the one she means. */
function showFormula(text: string, known: readonly string[]): string {
  const ion = readIonFormula(text)
  if (ion.ok) {
    const forms = known.flatMap((k) => {
      const r = readIonFormula(k)
      return r.ok ? [r.value[0]!.text] : []
    })
    return formulaDisplay((ion.value.find((v) => forms.includes(v.text)) ?? ion.value[0]!).text)
  }
  const read = readChemicalFormula(text)
  return read.ok ? formulaDisplay(read.value.text) : text
}

function showBoxes(part: PartOf<'boxes'>, each: readonly string[]): string {
  const shown = part.boxes.map((_, i) => pretty(each[i] ?? '') || '…')
  if (part.layout === 'matrix' && part.matrix) {
    const [rows, columns] = part.matrix
    return `[${Array.from({ length: rows }, (_, r) => shown.slice(r * columns, (r + 1) * columns).join(', ')).join('; ')}]`
  }
  const labels = part.boxes.map((b) => mathWords(b.label).trim())
  // "x = 3, y = 4", but "Na⁺: 2, SO₄²⁻: 1": one sign for all the boxes of a part.
  const sign = labels.every((label) => [...label].length <= 3) ? ' = ' : ': '
  return labels.map((label, i) => `${label}${sign}${shown[i]}`).join(', ')
}

function showFraction(part: PartOf<'fraction'>, text: string): string {
  const rows = fractionRows(text)
  const side = (place: 't' | 'b') =>
    part.species.flatMap((s) => {
      const row = rows.get(s.id) ?? ''
      if (row[0] !== place) return []
      const e = row.slice(1).trim()
      return [`${mathWords(s.text)}${e === '' || e === '1' ? '' : pretty(`^(${e})`)}`]
    })
  const top = side('t').join('')
  if (part.topOnly) return `${mathWords(part.symbol)} = k${top}`
  const bottom = side('b')
  const under = bottom.join('')
  return `${mathWords(part.symbol)} = ${top || '1'}${under === '' ? '' : ` / ${bottom.length > 1 ? `(${under})` : under}`}`
}

// ---------------------------------------------------------------------------
// Ordered pairs and vectors
// ---------------------------------------------------------------------------

export type ItemsRead = { ok: true; items: string[] } | { ok: false; message: string }

const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six']
const countWord = (n: number): string => COUNT_WORDS[n] ?? String(n)

/** ⟨ ⟩ in every spelling a keyboard gives, one kind of minus, and an arrow or a hat over a letter dropped. */
function tidyBrackets(text: string): string {
  return text
    .replace(/;/g, ',')
    .replace(/[〈‹❬]/g, '⟨')
    .replace(/[〉›❭]/g, '⟩')
    .replace(/<([^<>=]*,[^<>=]*)>/g, '⟨$1⟩')
    // One of the two forgotten: "<2, 8" and "2, 8>".
    .replace(/<(?=[^<>=]*,[^<>=]*$)/, '⟨')
    .replace(/(?<=^[^<>=]*,[^<>=]*)>(?=\s*$)/, '⟩')
    .replace(/[\u20d7\u0302\u0305]/g, '')
    .replace(/î/g, 'i')
    .replace(/ĵ/g, 'j')
    .replace(/[−–—‒]/g, '-')
    .replace(/([)⟩\]}])\s*\.\s*$/, '$1')
    .trim()
}

/** Which half of a pair of brackets is missing, if one is. */
function unmatched(t: string): 'opening' | 'closing' | null {
  let depth = 0
  for (const c of t) {
    if ('([{⟨'.includes(c)) depth++
    else if (')]}⟩'.includes(c) && --depth < 0) return 'opening'
  }
  return depth > 0 ? 'closing' : null
}

/** The bracketed list in an entry, and what stands around it: "1/5" before ⟨3, −4⟩. Null when no brackets hold a comma. */
function bracketedList(t: string): { before: string; after: string; several: boolean } | null {
  const found: [number, number][] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < t.length; i++) {
    if ('([{⟨'.includes(t[i]!) && depth++ === 0) from = i
    else if (')]}⟩'.includes(t[i]!) && --depth === 0 && topLevel(t.slice(from + 1, i)).length > 1) found.push([from, i + 1])
  }
  // "2, (3, 4)" is a list of its own, and the count of its items says what is wrong with it.
  if (found.length === 0 || topLevel(t).length > 1) return null
  return { before: t.slice(0, found[0]![0]).trim(), after: t.slice(found[found.length - 1]![1]).trim(), several: found.length > 1 }
}

/** The coordinates she typed, as strings, in order. */
export function readTuple(raw: string, as: 'point' | 'vector' | 'polar', count: number): ItemsRead {
  let t = tidyBrackets(raw)
  if (t === '') return { ok: false, message: 'Type your answer first.' }
  // "(x, y) = (3, 4)" and "v = ⟨3, 4⟩", but not "x = 3, y = 4", where each name belongs to its own number.
  t = t.replace(/^[(⟨]\s*[a-zθ]\w*(?:\s*,\s*[a-zθ]\w*)+\s*[)⟩]\s*=\s*/i, '')
  if (topLevel(t).length === 1) t = dropName(t)
  if (as !== 'vector') t = t.replace(/^[A-Z]['′″]*\s*(?=\()/, '')
  if (t === '') return { ok: false, message: 'Type the numbers after the equals sign.' }

  const missing = unmatched(t)
  // ⟨ ⟩ are brackets, ( ) are parentheses.
  const pointed = /[⟨⟩]/.test(t)
  const one = pointed ? 'bracket' : 'parenthesis'
  if (missing) return { ok: false, message: `${missing === 'closing' ? 'A closing' : 'An opening'} ${one} is missing.` }
  const list = bracketedList(t)
  // v⟨3, 4⟩: its name.
  if (list && /^[A-Za-z]$/.test(list.before)) t = t.slice(t.indexOf(list.before) + 1).trim()
  else if (list && list.several) return { ok: false, message: `Finish the arithmetic, so that one ${as === 'vector' ? 'vector' : 'point'} is left.` }
  else if (list && (list.before !== '' || /^[*/·×÷]/.test(list.after))) {
    return { ok: false, message: `Multiply the number in front into each component, then type the ${as === 'vector' ? 'vector' : 'point'}.`.replace('in front', list.before === '' ? `behind the ${pointed ? 'brackets' : 'parentheses'}` : 'in front') }
  } else if (list && list.after !== '') return { ok: false, message: `There is something after the closing ${one}. Take it out.` }

  if (as === 'vector' && !list && topLevel(t).length === 1 && /[ijk]/i.test(t.replace(/pi/gi, ''))) return readUnitVectors(t, count)

  const wanted = `This needs ${countWord(count)} numbers, with a comma between them.`
  let inner = t
  if (list) {
    if (as !== 'vector' && /^⟨|⟩$/.test(t)) return { ok: false, message: 'Pointed brackets mean a vector. Write a point in parentheses.' }
    if (as !== 'vector' && !/^\(.*\)$/.test(t)) return { ok: false, message: 'Write a point in parentheses.' }
    inner = t.slice(1, -1)
  }
  const items = topLevel(inner)
  if (items.length !== count) return { ok: false, message: wanted }
  if (items.some((i) => i === '')) return { ok: false, message: `One of the numbers is missing. ${wanted}` }
  return { ok: true, items: inNamedOrder(items, as) }
}

/** "y = 4, x = 3" is the point (3, 4). */
function inNamedOrder(items: string[], as: 'point' | 'vector' | 'polar'): string[] {
  const order = as === 'polar' ? ['r', 'θ'] : ['x', 'y', 'z']
  const at = items.map((i) => order.indexOf(/^\s*([a-zθ]|theta)\s*=/i.exec(i)?.[1]?.toLowerCase().replace('theta', 'θ') ?? ''))
  if (at.some((n) => n < 0 || n >= items.length) || new Set(at).size !== items.length) return items
  return items.map((_, n) => items[at.indexOf(n)]!)
}

/** "4i - 3j", "-j", "(3/5)i + (4/5)j", "3i/2": a number times i, j or k in each term, a missing letter being 0. */
function readUnitVectors(text: string, count: number): ItemsRead {
  const letters = ['i', 'j', 'k'].slice(0, count)
  const shape =
    count === 3
      ? 'Write it as a number times i, plus a number times j, plus a number times k, or as ⟨a, b, c⟩.'
      : 'Write it as a number times i plus a number times j, or as ⟨a, b⟩.'
  const s = plainSigns(text).replace(/pi/gi, 'π').replace(/\s+/g, '').replace(/\.$/, '')
  const terms: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!
    if (c === '(') depth++
    else if (c === ')') depth--
    else if ((c === '+' || c === '-') && depth === 0 && i > from && !/[+\-*/^]/.test(s[i - 1]!)) {
      terms.push(s.slice(from, i))
      from = i
    }
  }
  terms.push(s.slice(from))
  const found = new Map<string, string>()
  for (const t of terms) {
    const sign = /^[+-]*/.exec(t)![0]
    const body = t.slice(sign.length)
    const names = body.match(/[ijk]/gi) ?? []
    // One letter, outside any brackets: 3(i + j) and (3i)/5 are not read.
    if (names.length !== 1 || /\([^)]*[ijk][^)]*\)/i.test(body)) return { ok: false, message: shape }
    const name = names[0]!.toLowerCase()
    if (!letters.includes(name)) return { ok: false, message: `This vector has ${countWord(count)} components, so there is no ${name} in it.` }
    if (found.has(name)) return { ok: false, message: `Combine the ${name} terms into one.` }
    const rest = body.replace(/\*?[ijk]\*?/i, '')
    const size = rest === '' || rest.startsWith('/') ? `1${rest}` : rest
    found.set(name, `${(sign.match(/-/g) ?? []).length % 2 ? '-' : ''}${size}`)
  }
  return { ok: true, items: letters.map((l) => found.get(l) ?? '0') }
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/** "a ± b" as the two values it stands for; anything else as itself. */
export function expandPlusMinus(item: string): string[] {
  const s = item.replace(/\+\s*\/\s*-|\+-/g, '±')
  if (!/[±∓]/.test(s)) return [item]
  const pick = (upper: boolean) => {
    const sign = { '±': upper ? '+' : '-', '∓': upper ? '-' : '+' } as Record<string, string>
    return (
      s
        // At the front of a number a plus sign is not written.
        .replace(/(^|[(,=*/])(\s*)([±∓])/g, (_m, before: string, gap: string, c: string) => `${before}${gap}${sign[c] === '-' ? '-' : ''}`)
        .replace(/[±∓]/g, (c) => sign[c]!)
    )
  }
  return [pick(true), pick(false)]
}

/** The items of a list: "2, 5", "x = 2 or x = 5", "{2, 5}", "3 ± √5", "(1, 2), (3, 4)", "(3 ± √5, -2)". */
export function readItems(raw: string, points: boolean): string[] {
  let t = tidyBrackets(raw).replace(/^\{(.*)\}$/, '$1')
  if (!points) t = t.replace(/^\[(.*)\]$/, '$1')
  t = t.replace(/\b(?:and|or)\b|&/gi, ',').replace(/,?\s*(?:…|\.{3})\s*$/, '')
  if (points) t = t.replace(/\)\s*\(/g, '), (')
  let items = topLevel(t).filter((i) => i !== '')
  // One point without its brackets.
  if (points && items.length === 2 && !items.some((i) => topLevel(i.replace(/^[^(]*\(|\)$/g, '')).length > 1)) items = [`(${items.join(', ')})`]
  return items.flatMap(expandPlusMinus)
}
