/**
 * What a rule card may say when the answer is a word from a short closed list (alkali metals, halogens, ...;
 * converse, inverse, contrapositive; s, p, d, f).
 *
 * Those words are what the student has to learn, so a card that never uses them cannot teach the rule. A card may
 * use them all: naming every word on the list tells nobody which one this problem wants. It leaks when it
 *  - singles the answer out: it uses the answer's word and leaves out another word of the list, or
 *  - pairs the answer with this problem's own subject, in one sentence ("Chlorine is a halogen", "Cl is a halogen")
 *    or in two that follow each other ("Look at chlorine. It is a halogen.").
 */

const norm = (s: string) => s.replace(/−/g, '-').replace(/\s+/g, ' ').trim().toLowerCase()
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Is this word or phrase in the text, whole, in the singular or the plural? */
export function usesTerm(text: string, term: string): boolean {
  const stem = norm(term).replace(/(?<=[a-z]{3})s$/, '')
  if (!stem) return false
  return new RegExp(`(?<![a-z0-9])${escape(stem)}s?(?![a-z0-9])`).test(norm(text))
}

/** True when the text uses the answer's word but not every word of the list. */
export function singlesOut(text: string, answer: string, vocabulary: readonly string[]): boolean {
  return usesTerm(text, answer) && !vocabulary.every((term) => usesTerm(text, term))
}

/**
 * True when this problem's subject (any of its names, or its symbol written with its own capitals) and the answer are
 * in one sentence of the text, or in two that follow each other.
 */
export function pairsWith(text: string, subject: { names: readonly string[]; symbol?: string }, answer: string): boolean {
  const symbol = subject.symbol ? new RegExp(`(?<![A-Za-z0-9])${escape(subject.symbol)}(?![A-Za-z0-9])`) : null
  const sentences = text.split(/(?<=[.!?])\s+/)
  return sentences.some((sentence, i) => {
    if (!symbol?.test(sentence) && !subject.names.some((name) => usesTerm(sentence, name))) return false
    return [sentences[i - 1], sentence, sentences[i + 1]].some((near) => near !== undefined && usesTerm(near, answer))
  })
}
