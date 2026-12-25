import { readMath } from './powers'

/**
 * For tests: finds the element whose whole text is this sentence as the page writes it, its raised and lowered parts
 * (proseMath) included. `getByText(readMath(text))` finds only a sentence that stayed one piece of text.
 */
export function asWritten(text: string): (content: string, el: Element | null) => boolean {
  const written = readMath(text)
  return (_, el) => el !== null && el.textContent === written && ![...el.children].some((child) => child.textContent === written)
}
