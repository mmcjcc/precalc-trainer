/**
 * The symbol keys each kind of part offers: the strip under the box on a computer, the keypad's extra row on a touch
 * screen. The keys follow the KIND, not this problem's answer: a √ that only appears when the answer has one would be a
 * hint. A kind whose answer can never hold a symbol does not offer it.
 */
import { KEYPAD_SETS, keysWith, letterKey } from '@/components/keypadKeys'
import type { StripKey } from '@/components/symbolStrip'
import type { AnswerWord, Part } from '@/content/parts/types'

const DEGREE: StripKey = { label: '°', insert: '°', caret: 0, name: 'degrees' }
const VECTOR: StripKey = { label: '⟨ ⟩', insert: '⟨⟩', caret: -1, name: 'vector brackets' }
const COMMA: StripKey = { label: ',', insert: ', ', caret: 0, name: 'comma' }
const THETA: StripKey = { label: 'θ', insert: 'θ', caret: 0, name: 'theta' }
const TIMES_TEN: StripKey = { label: '×10ⁿ', insert: ' x 10^', caret: 0, name: 'times ten to a power' }
const fn = (label: string, name: string): StripKey => ({ label, insert: `${label}()`, caret: -1, name })
const TRIG = [fn('sin', 'sine'), fn('cos', 'cosine'), fn('tan', 'tangent')]
const LOGS: StripKey[] = [fn('ln', 'natural log'), fn('log', 'log base 10'), { label: 'e^', insert: 'e^()', caret: -1, name: 'e to a power' }]

const letter = (v: string): StripKey => (v === 'θ' ? THETA : letterKey(v))
const angleKeys = (angle: 'deg' | 'rad' | undefined): StripKey[] => (angle === 'deg' ? [DEGREE] : [])

/**
 * A formula's functions. They are offered by family, and only to a part whose answer or slips are written with one of
 * them (or in θ): sixteen keys under "x² − 5x + 6" would be noise.
 */
function functionKeys(part: Extract<Part, { kind: 'expression' | 'equation' }>): StripKey[] {
  const texts = [part.answer, ...part.traps.map((t) => t.answer)].join(' ')
  const out: StripKey[] = []
  if (part.vars.includes('θ') || /sin|cos|tan|sec|csc|cot/.test(texts)) out.push(...TRIG)
  if (/ln|log|(?:^|[^a-z])e\^/.test(texts)) out.push(...LOGS)
  return out
}

export function keysFor(part: Part): readonly StripKey[] {
  switch (part.kind) {
    case 'exact':
      return [...keysWith(['√', 'π']), ...angleKeys(part.angle)]
    case 'values':
      return [...keysWith(['√', 'π']), COMMA, ...angleKeys(part.angle)]
    case 'decimal':
      return [...(part.figs !== undefined ? [TIMES_TEN] : []), ...angleKeys(part.angle)]
    case 'point': {
      const exact = part.places === undefined ? keysWith(['√', 'π']) : []
      if (part.as === 'vector') return [letterKey('i'), letterKey('j'), VECTOR, COMMA, ...exact]
      return [...keysWith(['(', ')']), COMMA, ...exact, ...(part.as === 'polar' ? angleKeys(part.angle) : [])]
    }
    case 'expression':
      return [...part.vars.map(letter), ...keysWith(['^', '(', ')', '/', '√']), ...(part.vars.includes('θ') ? keysWith(['π']) : []), ...functionKeys(part)]
    case 'equation':
      return [...part.vars.map(letter), ...keysWith(['=', '^', '(', ')', '/', '√']), ...functionKeys(part)]
    case 'interval':
      return keysWith(['x', '(', ')', '[', ']', '∞', '∪', '{ }', '|', '<', '≤', '>', '≥', '≠', 'or'])
    case 'complex':
      return [letterKey('i'), ...keysWith(['√']), ...(part.answer.length > 1 ? [COMMA] : [])]
    case 'boxes':
      // A reaction's coefficients are whole numbers.
      return part.multiples === 'lowest' ? KEYPAD_SETS.number : keysWith(['√', 'π'])
    case 'custom':
      return part.input === 'math' ? keysWith(['x', 'y', '^', '(', ')', '/', '=', '√', 'π']) : []
    default:
      return []
  }
}

/**
 * Kinds typed on the phone's own keyboard, not the math keypad: a formula needs capital letters, and a checker of a
 * lesson's own may read words.
 */
export function usesKeypad(part: Part): boolean {
  return part.kind !== 'formula' && !(part.kind === 'custom' && part.input === 'text')
}

/** The answers that are words, as buttons: what the button shows, and how it is read out. */
export function wordButton(word: AnswerWord): { label: string; name: string } {
  switch (word) {
    case '∞':
      return { label: '∞', name: 'infinity' }
    case '-∞':
      return { label: '−∞', name: 'negative infinity' }
    default:
      return { label: word[0]!.toUpperCase() + word.slice(1), name: word }
  }
}

/** The word answers this part offers beside its box. */
export function wordsOf(part: Part): readonly AnswerWord[] {
  return part.kind === 'exact' || part.kind === 'decimal' || part.kind === 'values' ? (part.words ?? []) : []
}
