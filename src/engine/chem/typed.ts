/** Small repairs of typed text that every chemistry box needs. */

/** Without a full stop at the end: a phone adds one after two spaces. What is in front keeps its positions. */
export function withoutFullStop(text: string): string {
  return text.replace(/(\S)\s*\.\s*$/, '$1')
}
