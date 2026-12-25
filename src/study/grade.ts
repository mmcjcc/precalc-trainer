/**
 * How a typed test answer is graded. She types the short side of a card (testAnswerSide), and the
 * check forgives what is not knowledge: capitals, spacing, closing punctuation, a leading article,
 * the note on a card ("Wavelength (λ)" takes "wavelength", "logₐ(xy) - product rule" takes "logₐ(xy)"),
 * signs typed on a plain keyboard (key.ts), and one slipped letter in a word answer (slip.ts). Anything
 * with a digit or a math sign in it must say the same thing: "-1" is not "1".
 */
import { answerKeys, cardAnswers, withoutHerAside, wordKey } from './key'
import { isSpellingSlip } from './slip'

export function normalizeStudyAnswer(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase()
}

export type StudyGrade = 'right' | 'close' | 'wrong'

/**
 * 'close' is right with a spelling slip: it counts, and the page shows her the exact answer. `others` are the answers
 * of the set's other cards: a word that is one of them, or as near to one of them, is that answer and not a slip.
 */
export function gradeStudyAnswer(given: string, expected: string, others: readonly string[] = []): StudyGrade {
  const grade = gradeWhole(given, expected, others)
  // An aside of the card's own must not be contradicted: "speed (vector)" is not "speed (scalar)".
  if (grade !== 'wrong' || cardAnswers(expected).length > 1) return grade
  const bare = withoutHerAside(given, others.flatMap(cardAnswers))
  return bare ? gradeWhole(bare, expected, others) : grade
}

function gradeWhole(given: string, expected: string, others: readonly string[]): StudyGrade {
  const mine = answerKeys(given)
  if (mine.length === 0) return 'wrong'
  const targets = cardAnswers(expected)
  if (targets.some((t) => answerKeys(t, true).some((k) => mine.includes(k)))) return 'right'
  const words = wordKey(given)
  if (words === null) return 'wrong'
  const rivals = others.flatMap(cardAnswers).flatMap((t) => wordKey(t) ?? [])
  return targets.some((t) => {
    const target = wordKey(t)
    return target !== null && isSpellingSlip(words, target, rivals.filter((r) => r !== target))
  })
    ? 'close'
    : 'wrong'
}

export function studyAnswersMatch(given: string, expected: string): boolean {
  return gradeStudyAnswer(given, expected) !== 'wrong'
}

/**
 * The side she types in a test: the shorter one across the set, since nobody can retype a
 * sentence word for word. A tie goes to the term.
 */
export function testAnswerSide(cards: readonly { term: string; definition: string }[]): 'term' | 'definition' {
  let terms = 0
  let definitions = 0
  for (const card of cards) {
    terms += card.term.trim().length
    definitions += card.definition.trim().length
  }
  return terms <= definitions ? 'term' : 'definition'
}

/** Up to `n` cards, in a shuffled order. A smaller set is the whole set, still shuffled. */
export function pickTestCards<T>(cards: readonly T[], rng: () => number, n = 10): T[] {
  const order = cards.slice()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const a = order[i] as T
    order[i] = order[j] as T
    order[j] = a
  }
  return order.slice(0, Math.min(n, order.length))
}
