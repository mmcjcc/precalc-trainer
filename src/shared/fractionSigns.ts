/** A character for each one-glyph fraction on a phone or in a word processor. */
const SIGNS: Record<string, string> = {
  '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
  '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8',
}

/** ½ is (1/2), and right after a digit it belongs to a mixed number: 4½ and 4 ½ are "4 1/2", never 4 times 1/2. ⁄ is /. */
export function spellFractions(text: string): string {
  return text.replace(/(\d?)\s*([½⅓⅔¼¾⅕-⅞])/g, (all, before: string, sign: string) => (before ? `${before} ${SIGNS[sign]}` : `${/^\s/.test(all) ? ' ' : ''}(${SIGNS[sign]})`)).replace(/[⁄∕]/g, '/')
}
